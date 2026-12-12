(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BrowserFence=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const keys=['periodId','handoverId','sessionStart'];
 function capture(c){if(!c||typeof c.periodId!=='string'||!c.periodId||typeof c.handoverId!=='string'||!c.handoverId||!Number.isSafeInteger(c.sessionStart)||c.sessionStart<=0)throw Error('missing-identity');return Object.freeze(Object.fromEntries(keys.map(k=>[k,c[k]])));}
 function same(c,e){return !!c&&!!e&&keys.every(k=>c[k]===e[k]);}
 function stamp(record,e){const identity=capture(e);const n=(record?.writeSeq??0)+1;if(!Number.isSafeInteger(n)||n<1||n>1e9)throw Error('bad-sequence');return {writeSeq:n,writeFence:identity.handoverId+':'+n};}
 function canonical(v){if(v==null)return 'null';if(Array.isArray(v))return '['+Array.from(v,canonical).join(',')+']';if(typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
 const version=v=>canonical(v??null);
 async function digest(v,subtle=globalThis.crypto.subtle){const bytes=new TextEncoder().encode(canonical(v));return Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
 const review=(c,e,subtle)=>digest({clinic:c??null,epoch:e??null},subtle);
 function transaction(ref,expected,mutate){const e=capture(expected);return ref.transaction(data=>{if(!same(data,e))return;const fields=stamp(data,e);const next=mutate(data);if(next===undefined)return;if(!same(next,e))throw Error('period-changed');return {...next,...fields};},undefined,false);}
 async function sideWrite(ref,expected,before,values){const e=capture(expected);const result=await ref.transaction(data=>{if(version(data)!==before)return;return {...values,...stamp(data,e)};},undefined,false);if(!result.committed)throw Error('period-changed');return result;}
 return Object.freeze({capture,same,stamp,version,digest,review,transaction,sideWrite});
});
