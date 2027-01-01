/* guarda tudo neste aparelho, sem servidor: documentos e fotos ficam no banco do navegador (IndexedDB) */
(()=>{
const abre=new Promise((ok,er)=>{let q;try{q=indexedDB.open('controle-financeiro',1)}catch(e){return er(e)}q.onupgradeneeded=()=>{q.result.createObjectStore('docs');q.result.createObjectStore('fotos')};q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();ok(q.result)};q.onerror=()=>er(q.error);q.onblocked=()=>er(new Error('bloqueado'))});abre.catch(()=>{});
/* só avisa que salvou depois que a gravação terminou de verdade */
const faz=async(loja,modo,f)=>{const d=await abre;return new Promise((ok,er)=>{const t=d.transaction(loja,modo,modo==='readwrite'?{durability:'strict'}:undefined);let r;t.oncomplete=()=>ok(r);t.onerror=t.onabort=()=>{const e=t.error;er(Object.assign(new Error(e?.message||'falha'),{code:e?.name==='QuotaExceededError'?'quota_exceeded':'falha'}))};f(t.objectStore(loja),v=>{r=v},t)})};
const le=(loja,k)=>faz(loja,'readonly',(s,dv)=>{const q=s.get(k);q.onsuccess=()=>dv(q.result)});
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),junta=(a,b)=>{const o={...a};for(const k of Object.keys(b))Object.defineProperty(o,k,{value:obj(b[k])&&obj(o[k])?junta(o[k],b[k]):b[k],enumerable:true,writable:true,configurable:true});return o};
const ouve=new Set,canal=window.BroadcastChannel?new BroadcastChannel('controle-financeiro'):null,avisa=k=>{for(const o of ouve)if(o.k===k||k.startsWith(o.k+'/'))o.f()};if(canal)canal.onmessage=e=>avisa(String(e.data));
const mudou=k=>{avisa(k);canal?.postMessage(k)},foto=(k,d)=>({id:k.slice(k.indexOf('/')+1),exists:d!==undefined,data:()=>d===undefined?undefined:structuredClone(d),metadata:{fromCache:false}});
const ver=(k,ler,n,er)=>{let fim=false,v=0;const o={k,f:()=>{const m=++v;ler().then(s=>{if(!fim&&m===v)n(s)},e=>{if(!fim)er?.(e)})}};ouve.add(o);o.f();return()=>{fim=true;ouve.delete(o)}};
const doc=k=>({get:async()=>foto(k,await le('docs',k)),set:async d=>{d=structuredClone(d);await faz('docs','readwrite',s=>s.put(d,k));mudou(k)},update:async p=>{p=structuredClone(p);await faz('docs','readwrite',(s,_,t)=>{const q=s.get(k);q.onsuccess=()=>{if(q.result===undefined)t.abort();else s.put(junta(q.result,p),k)}});mudou(k)},delete:async()=>{await faz('docs','readwrite',s=>s.delete(k));mudou(k)},onSnapshot(n,er){return ver(k,()=>this.get(),n,er)}});
const collection=c=>({onSnapshot:(n,er)=>ver(c,async()=>{const L=await faz('docs','readonly',(s,dv)=>{const o=[],q=s.openCursor(IDBKeyRange.bound(c+'/',c+'/\uffff'));q.onsuccess=()=>{const z=q.result;if(z){o.push(foto(z.key,z.value));z.continue()}else dv(o)}});return{docs:L,metadata:{fromCache:false}}},n,er)});
/* as fotos ficam como bytes: alguns iPhones perdem o arquivo guardado de outro jeito */
const urls=new Map,assets={upload:async b=>{const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,10),by=await b.arrayBuffer();await faz('fotos','readwrite',s=>s.put({b:by,t:b.type},id));return{id}},delete:async id=>{await faz('fotos','readwrite',s=>s.delete(id));const u=urls.get(id);if(u){URL.revokeObjectURL(u);urls.delete(id)}}};
const blob=async id=>{const x=await le('fotos',id);if(!x)throw new Error('sem foto');return new Blob([x.b],{type:x.t})};
const arq=(b,n)=>new File([b],n,{type:b.type||'text/plain'});
const local={blob,url:async id=>{if(!urls.has(id))urls.set(id,URL.createObjectURL(await blob(id)));return urls.get(id)},podeEnviar:(b,n)=>{try{return!!navigator.canShare?.({files:[arq(b,n)]})}catch{return false}},envia:(b,n)=>navigator.share({files:[arq(b,n)]})};
const downloads={save:async({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}};
window.claude={local,use:async n=>{if(n==='db'){try{await abre}catch{return null}return{doc,collection}}return n==='assets'?assets:n==='downloads'?downloads:null}};
/* pede para o aparelho não apagar os dados sozinho */
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
})();
