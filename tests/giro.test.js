import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,privateDecrypt,randomUUID,createHash} from 'node:crypto';
// O teste isola a base em memória, inclusive quando existem variáveis de produção.
for(const key of Object.keys(process.env)) if(/POSTGRES_URL|DATABASE_URL|SUPABASE_DB_URL|KV_REST_API|UPSTASH_REDIS_REST|^VERCEL$|^NODE_ENV$/.test(key)) delete process.env[key];
const password=process.env.ADMIN_PASSWORD=randomUUID();
const handlers={};
for(const route of ['state','join','login','admin','opened']) handlers[route]=(await import('../api/'+route+'.js')).default;
async function call(route,body){
  let status,result;
  const response={setHeader(){},status(code){status=code;return this},json(data){result=data},end(){}};
  await handlers[route]({method:route==='state'?'GET':'POST',body},response);
  return {status,...result};
}
function participant(name){
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const pub=publicKey.export({type:'spki',format:'der'}).toString('base64');
  const fp=createHash('sha256').update(pub).digest('base64').slice(0,22);
  return {data:{token:randomUUID(),name,key:name.toLowerCase(),pub,fp,wk:{ct:'abc',iv:'x',salt:'y'}},
    open:ct=>privateDecrypt({key:privateKey,oaepHash:'sha256'},Buffer.from(ct,'base64')).toString()};
}
test('Rodadas, reserva atômica e consulta privada',async t=>{
  const people=['Bia','Julia','Luan','Mila'].map(participant);
  const a=people[0].data;
  const admin=(action,drawId=null)=>call('admin',{action,password,drawId});
  for(const p of people) assert.equal((await call('join',p.data)).status,200);
  assert.equal((await call('opened',{...a,drawId:'x'})).status,409);
  const {drawId}=await admin('draw');
  assert.ok(drawId);
  await t.test('sem envelope antes do giro, sem inscrição tardia e sem giro com senha inválida',async()=>{
    assert.equal((await call('login',a)).sealed,null);
    assert.equal((await call('join',a)).status,409);
    assert.equal((await call('opened',{...a,drawId,token:'invalido'})).status,401);
    assert.equal((await call('opened',a)).status,409);
  });
  await t.test('20 tentativas simultâneas por participante, um único giro e um único destinatário',async()=>{
    const results=await Promise.all(people.map(async ({data,open})=>{
      const tries=await Promise.all(Array.from({length:20},()=>call('opened',{...data,drawId})));
      const wins=tries.filter(x=>x.status===200);
      assert.equal(wins.length,1);
      assert.equal(tries.filter(x=>x.error==='already_opened').length,19);
      const who=open(wins[0].sealed);
      assert.notEqual(who,data.name);
      const after=await call('login',data);
      assert.equal(after.sealed,wins[0].sealed);
      assert.equal((await call('opened',{...data,drawId})).status,409);
      return who;
    }));
    assert.deepEqual(results.sort(),people.map(p=>p.data.name).sort());
    const {players}=await call('state');
    assert.ok(players.every(p=>p.opened && !p.sealed && !p.auth && !p.wk));
  });
  await t.test('só o organizador refaz e uma aba desatualizada não consome a nova rodada',async()=>{
    assert.equal((await call('admin',{password:'errada',action:'redraw',drawId})).status,401);
    assert.equal((await admin('draw',drawId)).status,409);
    const attempts=await Promise.all([admin('redraw',drawId),admin('redraw',drawId)]);
    assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409]);
    const next=attempts.find(x=>x.ok).drawId;
    assert.notEqual(next,drawId);
    assert.equal((await call('opened',{...a,drawId})).error,'stale_draw');
    assert.ok((await call('state')).players.every(p=>!p.opened));
    assert.equal((await call('login',a)).sealed,null);
    assert.equal((await call('opened',{...a,drawId:next})).status,200);
    assert.equal((await admin('reopen',next)).status,200);
    assert.equal((await call('opened',{...a,drawId:next})).status,409);
    assert.equal((await call('login',a)).sealed,null);
  });
});