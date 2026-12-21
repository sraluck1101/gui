import {snapshot,endpoint} from '../lib/store.js';
export default endpoint('GET',async ()=>{
  const {cfg:{phase,drawId},players,sealed}=await snapshot();
  return {cfg:{phase,drawId},players:Object.entries(players).map(([key,p])=>({
    key,name:p.name,opened:!!drawId&&p.opened===drawId,
    ready:!!drawId&&!!sealed[key]?.ct&&sealed[key].fp===p.fp
  }))};
});
