'use strict';
const CACHE='cortex-shell-v053',ROOT=new URL('./',self.registration.scope),ASSETS=['index.html','app.js?v=053','styles.css?v=050','manifest.webmanifest','icon-192.png','icon-512.svg','config.js'];
const abs=p=>new URL(p,ROOT).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const p of ASSETS){const u=abs(p),r=await fetch(new Request(u,{cache:'reload'}));if(!r.ok)throw Error('shell unavailable');await c.put(u,r)}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('cortex-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==ROOT.origin)return;if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match(abs('index.html')).then(x=>x||Response.error())));return}if(ASSETS.some(p=>abs(p)===u.href))e.respondWith(fetch(r).catch(()=>caches.match(r).then(x=>x||Response.error())))});
self.addEventListener('push',e=>{let p={};try{p=e.data.json()||{}}catch{};let id=String(p.report_id||'');if(!/^[A-Za-z0-9_-]{1,128}$/.test(id))id='';const title=typeof p.title==='string'?p.title.slice(0,100):'CORTEX – Neuigkeiten',body=typeof p.body==='string'?p.body.slice(0,150):'Tippe zum Öffnen der Meldung.';e.waitUntil((async()=>{try{await self.registration.showNotification(title,{body,icon:abs('icon-192.png'),tag:id||'cortex-news',data:{report_id:id,remote:true}})}catch{}try{const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of list){if(c.url.startsWith(ROOT.href)){try{c.postMessage({type:'CORTEX_REPORT_AVAILABLE'})}catch{}}}}catch{}})())});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 const d=e.notification.data||{},u=new URL(ROOT.href);
 u.searchParams.set('view','News');
 if(typeof d.report_id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(d.report_id))u.searchParams.set('report',d.report_id);
 if(d.remote)u.searchParams.set('via','push');
 e.waitUntil((async()=>{
  let list=[];try{list=await self.clients.matchAll({type:'window',includeUncontrolled:true})}catch{}
  const candidates=list.filter(c=>c.url.startsWith(ROOT.href));
  for(const c of candidates){
   try{const n=await c.navigate(u.href);if(n){try{await n.focus()}catch{};return}}catch{}
  }
  try{const w=await self.clients.openWindow(u.href);if(w)return}catch{}
  for(const c of candidates){try{await c.focus();c.postMessage({type:'CORTEX_OPEN',url:u.href});return}catch{}}
 })());
});
