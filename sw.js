/* deixa o app abrir sem internet. Aqui só entram os arquivos do app, nunca os seus dados */
const V='controle-09e096ae9af8',A=['./','index.html','aparelho.js','letras.css','l1.woff2','l2.woff2','l3.woff2','app.webmanifest','icone-180.png','icone-192.png','icone-512.png','pdf.min.js','pdf.worker.min.js'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('controle-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
