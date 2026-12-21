import {endpoint,change,authenticate,reject,P} from '../lib/store.js';
export default endpoint('POST',({key,token,drawId})=>change((db,write)=>{
  const {p,ready,opened}=authenticate(db,key,token);
  if(!drawId || db.cfg.drawId!==drawId || !ready) reject(409,'stale_draw');
  if(opened) reject(409,'already_opened');
  write(P,key,{...p,opened:drawId});
  // A resposta só é enviada depois de a transação confirmar o giro.
  return {ok:true,drawId,sealed:db.sealed[key].ct};
}));
