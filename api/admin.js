import { publicEncrypt, constants, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { endpoint, change, reject, P, SE, keyOk } from '../lib/store.js';

const ADMIN_PW = process.env.ADMIN_PASSWORD;

function same(a, b) {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

// Tranca o nome sorteado com a chave pública de quem tirou: só a senha dele abre.
function seal(pub, text) {
  return publicEncrypt(
    { key: Buffer.from(pub, 'base64'), format: 'der', type: 'spki', padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(text, 'utf8')
  ).toString('base64');
}


export default endpoint('POST', ({password,action,key,drawId})=>{
  if(!ADMIN_PW) reject(503,'Configure a senha do organizador.');
  if(typeof password!=='string'||!same(password,ADMIN_PW)) reject(401,'Senha do organizador incorreta.');
  if(action==='check') return {ok:true};
  return change(({players,cfg},write)=>{
    if(drawId!==cfg.drawId) reject(409,'O sorteio mudou. Confira a rodada atual.');
    if(action==='remove') {
      if(cfg.phase!=='cadastro') reject(409,'Reabra as inscrições antes de excluir alguém.');
      if(!keyOk(key)||!players[key]) reject(400,'Participante inválido.');
      write(P,key); write(SE,key);
    } else if(action==='reopen') {
      if(cfg.phase!=='sorteado') reject(409,'As inscrições já estão abertas.');
      write(SE);
      Object.assign(cfg,{phase:'cadastro',drawId:null});
    } else if(action==='draw'||action==='redraw') {
      if((action==='draw')!==(cfg.phase==='cadastro')) reject(409,'Confira a rodada antes de sortear.');
      const pl=Object.entries(players);
      if(pl.length<3) reject(400,'São necessárias pelo menos 3 pessoas.');
      for(let i=pl.length-1;i>0;i--) {
        const j=randomInt(i+1);
        [pl[i],pl[j]]=[pl[j],pl[i]];
      }
      // Um ciclo único, sem autoatribuições. Nenhum par em texto aberto é salvo.
      write(SE);
      pl.forEach(([k,p],i)=>write(SE,k,{ct:seal(p.pub,pl[(i+1)%pl.length][1].name),fp:p.fp}));
      Object.assign(cfg,{phase:'sorteado',drawId:randomUUID()});
    } else reject(400,'Ação desconhecida.');
    return {ok:true,drawId:cfg.drawId};
  });
});
