/* Shared pure display/follow helpers. No I/O, listeners or timers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TransferView25=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const ids=['301','303','307','308','309','310','311','312','104','105','109','320'];
const ttl=20*60*1000;
const floor=id=>['104','105','109','320'].includes(id)?'الدور الأرضي':'الدور الثالث';
const valid=m=>!!m&&typeof m.id==='string'&&/^[-A-Za-z0-9_]{16,100}$/.test(m.id)&&ids.includes(m.from)&&ids.includes(m.to)&&m.from!==m.to&&typeof m.periodId==='string'&&!!m.periodId.trim()&&m.periodId.length<=200&&Number.isSafeInteger(m.at)&&m.at>0;
const active=(m,now=Date.now())=>valid(m)&&m.at<=now&&now<m.at+ttl;
const outgoing=(d,id)=>d?.status==='idle'&&Object.keys(d).every(k=>['status','updatedAt','transferOut'].includes(k))&&Number.isSafeInteger(d.updatedAt)&&valid(d.transferOut)&&d.transferOut.from===id&&d.updatedAt===d.transferOut.at?d.transferOut:null;
const incoming=(d,id)=>valid(d?.transferIn)&&d.transferIn.to===id&&d.transferIn.periodId===d.periodId&&!outgoing(d,id)?d.transferIn:null;
const same=(a,b)=>!!a&&!!b&&a.id===b.id&&a.from===b.from&&a.to===b.to&&a.periodId===b.periodId&&a.at===b.at;
function notices(d,id,now=Date.now(),feed=null) {let out=outgoing(d,id);const inc=incoming(d,id);if(out&&feed){const matches=ids.filter(other=>other!==id&&feed[other]?.periodId===out.periodId&&incoming(feed[other],other));if(matches.length===1)out={...out,to:matches[0]};}return {out:active(out,now)?out:null,inc:active(inc,now)?inc:null};}
function changes(previous,next,now=Date.now()){
 const moved=[],skip=new Set();
 for(const id of ids){const m=incoming(next[id],id),o=m&&outgoing(next[m.from],m.from);if(!same(m,o)||same(m,incoming(previous[id],id)))continue;
  // A full atomic clinics snapshot must contain both halves; never infer from a name.
  if(active(m,now))moved.push(m);skip.add(m.from);skip.add(m.to);
 }
 return {moved,skip};
}
function movedBooking(before,after,id,clinics={}){
 const entry=after?.[id];if(entry?.closed!==true||!Number.isSafeInteger(entry.updatedAt)||before?.[id]?.closed===true)return false;
 const m=incoming(clinics[id],id);
 if(m&&entry.updatedAt===m.bookingUpdatedAt&&entry.updatedAt<=m.at)return true;
 // Booking and clinics listeners may deliver in either order. A moved booking retains its exact stamp.
 const matches=ids.filter(from=>from!==id&&before?.[from]?.closed===true&&before[from].updatedAt===entry.updatedAt&&!after?.[from]);
 return matches.length===1;
}
function resolveFollowing(rooms,pins,feed){
 const selected=new Set(),nextPins=Object.create(null);
 for(const id of rooms){if(!ids.includes(id))continue;const d=feed[id]||{},out=outgoing(d,id);let pin=typeof pins?.[id]==='string'?pins[id]:null;
  if(!pin&&out)pin=out.periodId;
  const matches=pin?ids.filter(other=>other!==id&&feed[other]?.periodId===pin&&incoming(feed[other],other)):[];
  // Ambiguous or mismatched destination: keep selection, never pick by doctor name.
  const dest=matches.length===1&&d.periodId!==pin?matches[0]:id;
  selected.add(dest);
  const live=feed[dest]?.periodId;
  if(typeof live==='string'&&live)nextPins[dest]=live;else if(pin)nextPins[dest]=pin;
 }
 return {rooms:[...selected],pins:nextPins};
}
return {ids,ttl,floor,valid,active,outgoing,incoming,same,notices,changes,movedBooking,resolveFollowing};
});
