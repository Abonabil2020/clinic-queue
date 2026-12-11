/* Stage 2.4 browser bridge: no I/O until explicit confirmation. */
(function(root){
  const rooms=new Set(['301','303','307','308','309','310','311','312','104','105','109','320']);
  function requestFor(source,to,requestId){
    if(!source||!rooms.has(source.from)||!rooms.has(to)||source.from===to||!Number.isSafeInteger(source.sessionStart)||source.sessionStart<=0||typeof source.periodId!=='string'||!source.periodId.trim()||typeof source.handoverId!=='string'||!source.handoverId.trim()||typeof requestId!=='string'||!/^[-A-Za-z0-9_]{16,100}$/.test(requestId))throw Error('invalid-request');
    return {from:source.from,to,periodId:source.periodId,sessionStart:source.sessionStart,handoverId:source.handoverId,requestId};
  }
  function verifyReceipt(r,result,uid){
    if(!result||result.from!==r.from||result.to!==r.to||result.actorUid!==uid||result.periodId!==r.periodId||result.sessionStart!==r.sessionStart||result.previousHandoverId!==r.handoverId||result.handoverId!=='transfer_'+r.requestId)throw Error('uncertain-result');
    return result;
  }
  function nextRooms(rooms,r,result,entry){
    if(!entry||entry.uid!==result.actorUid||entry.sessionStart!==r.sessionStart||entry.handoverId!==r.handoverId)throw Error('uncertain-result');
    const next={...rooms};delete next[r.from];next[r.to]={...entry,handoverId:result.handoverId};return next;
  }
  const api={requestFor,verifyReceipt,nextRooms};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.Transfer24=api;
})(typeof globalThis==='object'?globalThis:this);
