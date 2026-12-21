import {endpoint,snapshot,authenticate} from '../lib/store.js';
export default endpoint('POST',async ({key,token})=>{
  const db=await snapshot();
  const {p,drawId,ready,opened}=authenticate(db,key,token);
  return {key,name:p.name,fp:p.fp,wk:p.wk,drawId,ready,opened,sealed:opened?db.sealed[key].ct:null};
});
