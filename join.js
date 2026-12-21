import {createPublicKey} from 'node:crypto';
import {endpoint,change,hash,keyOk,reject,P} from '../lib/store.js';
export default endpoint('POST',({key,name,token,pub,fp,wk})=>{
  if(!keyOk(key)||typeof name!=='string'||name.trim().length<2||name.length>30||
    typeof token!=='string'||!token||typeof pub!=='string'||hash(pub).slice(0,22)!==fp||
    !wk?.ct||!wk.iv||!wk.salt) reject(400,'Dados inválidos.');
  try {
    const k=createPublicKey({key:Buffer.from(pub,'base64'),type:'spki',format:'der'});
    if(k.asymmetricKeyType!=='rsa'||k.asymmetricKeyDetails.modulusLength!==2048) throw Error();
  } catch {reject(400,'Chave inválida. Atualize e tente novamente.');}
  return change(({cfg,players},write)=>{
    if(cfg.phase!=='cadastro') reject(409,'closed');
    if(players[key]) reject(409,'exists');
    write(P,key,{name:name.trim(),pub,fp,wk,auth:hash(token),opened:null});
    return {ok:true};
  });
});
