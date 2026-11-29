'use strict';
(() => {
 const ENDPOINT='https://unfvednmrbsenhnplxkn.supabase.co/functions/v1/cortex-pwa-v1', KEY='cortex.remote.device.v1';
 let token='',reports=[],publicKey='',subscribed=false,loaded=false,busy=false,error='',info='',view='Home',hasMore=false,acknowledged=false;
 try{token=localStorage.getItem(KEY)||'';}catch{}
 if(!/^[a-f0-9]{64}$/.test(token))token='';
 const $=s=>document.querySelector(s), names={office:'Office',finance:'Finance',security:'Security'};
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const fmt=v=>new Date(v).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'});
 const errors={unauthorized:'Gerät nicht mehr autorisiert. Neu koppeln.',pair_invalid:'Kopplungscode ungültig, abgelaufen oder bereits genutzt.',device_limit:'Gerätelimit erreicht.',not_subscribed:'Zuerst Server-Push aktivieren.',test_rate_limit:'Ein Test ist bereits gestartet. Bitte nicht wiederholt auslösen.',invalid_subscription:'Push-Dienst dieses Browsers wird nicht unterstützt.'};
 async function api(action,data={},useToken=true){
  const res=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action,...(useToken?{token}:{}),...data}),signal:AbortSignal.timeout(20000)});
  const v=await res.json();if(!res.ok||v.error)throw Error(errors[v.error]||'Server nicht erreichbar oder Anfrage fehlgeschlagen (HTTP '+res.status+').');return v;
 }
 const button=(label,fn)=>{const b=node('button',label,'button');b.type='button';b.disabled=busy;b.addEventListener('click',fn);return b};
 const base64=s=>{const p=s+'='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(p.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
 async function refresh(more=false){
  if(!token)return;
  const last=reports[reports.length-1],r=await api('read',more&&last?{before:last.created_at,before_id:last.report_id}:{});
  if(!Array.isArray(r.reports))throw Error('Ungültige Archivantwort.');
  reports=more?[...reports,...r.reports.filter(x=>!reports.some(y=>y.report_id===x.report_id))]:r.reports;
  subscribed=r.subscribed===true;publicKey=r.publicKey||'';hasMore=r.reports.length===100;loaded=true;
  const q=new URLSearchParams(location.search),rid=q.get('report');
  if(!acknowledged&&q.get('via')==='push'&&rid&&reports.some(x=>x.report_id===rid)){
   const a=await api('open',{report_id:rid});if(a.updated===1){const x=reports.find(x=>x.report_id===rid);x.opened_at=new Date().toISOString();acknowledged=true;q.delete('via');history.replaceState(null,'',location.pathname+'?'+q.toString());}
  }
 }
 async function act(fn){if(busy)return;busy=true;error='';info='';render(view);try{await fn()}catch(e){error=e?.message||'Verbindung fehlgeschlagen.'}finally{busy=false;render(view)}}
 async function pair(code){const r=await api('pair',{code},false);if(!/^[a-f0-9]{64}$/.test(r.token||''))throw Error('Keine gültige Geräteanmeldung.');token=r.token;try{localStorage.setItem(KEY,token)}catch{try{await api('revoke')}catch{};token='';throw Error('Gerätespeicher blockiert.')}await refresh();info='Gerät sicher gekoppelt. Jetzt Server-Push aktivieren.'}
 async function enable(){
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('Web Push wird auf diesem Gerät nicht unterstützt.');
  if(await Notification.requestPermission()!=='granted')throw Error('Android-Benachrichtigungsfreigabe fehlt.');
  if(!publicKey)await refresh();if(!publicKey)throw Error('Push-Schlüssel fehlt.');
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();const wanted=base64(publicKey);
  if(sub){const k=sub.options?.applicationServerKey;const got=k?new Uint8Array(k):[];if(got.length!==wanted.length||!wanted.every((v,n)=>v===got[n])){await sub.unsubscribe();sub=null}}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:wanted});
  await api('subscribe',{subscription:sub.toJSON()});await refresh();info='Server-Push registriert. Zustellung erst nach Remote-Test bestätigt.';
 }
 async function disable(){await api('unsubscribe');try{const reg=await navigator.serviceWorker.getRegistration();const sub=await reg?.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch{}await refresh();info='Server-Push deaktiviert.'}
 async function remoteTest(){const r=await api('test');info='Server-Test '+r.test_id+' · '+r.queued+' Meldungen eingeplant. Du kannst die App jetzt schließen.';await refresh()}
 async function unlink(){if(!confirm('Dieses Gerät wirklich trennen? Das Serverarchiv bleibt erhalten.'))return;await api('revoke');try{const reg=await navigator.serviceWorker.getRegistration();await (await reg?.pushManager.getSubscription())?.unsubscribe()}catch{};try{localStorage.removeItem(KEY)}catch{};token='';reports=[];loaded=false;subscribed=false;info='Gerät getrennt.'}
 function statusText(r){return r.opened_at?'Über Push geöffnet':r.push_state==='accepted'?'Vom Push-Dienst angenommen – Geräteempfang offen':r.push_state==='failed'?'Zustellversuch fehlgeschlagen':r.push_state==='cancelled'?'Zustellung beendet':r.push_state?'Zustellung eingeplant':'Keine Push-Registrierung beim Bericht';}
 function render(v){view=v;document.getElementById('cortex-remote')?.remove();const main=$('#main');if(!main||!['Settings','News','Home'].includes(v))return;
  const section=node('section','','panel');section.id='cortex-remote';section.append(node('h2','CORTEX · Serverkanal'));
  if(!token){
   section.append(node('p','Privater Serverkanal. Lokale Testberichte bleiben separat. Geräte einmalig mit einem persönlichen Kopplungscode verbinden.','muted'));
   if(v==='Settings'){
    const form=node('form','','panel'),label=node('label','Einmaliger Kopplungscode'),input=document.createElement('input');input.type='password';input.autocomplete='off';input.spellcheck=false;input.maxLength=24;input.required=true;label.append(input);form.append(label);const submit=node('button','Gerät koppeln','button primary');submit.type='submit';submit.disabled=busy;form.append(submit);form.addEventListener('submit',e=>{e.preventDefault();const code=input.value.trim();act(()=>pair(code))});section.append(form);
   }else section.append(button('Gerät in Einstellungen koppeln',()=>document.querySelector('[data-tab="Settings"]')?.click()));
  }else{
   section.append(node('p',loaded?'Serverarchiv erreichbar · '+(subscribed?'Push registriert':'Push noch nicht registriert'):'Gerät gekoppelt · Serverstatus wird geprüft.','muted'));
   if(v==='Settings'){
    section.append(button('Serverstatus aktualisieren',()=>act(async()=>{await refresh();info='Serverarchiv abgefragt.'})));
    section.append(button(subscribed?'Push deaktivieren':'Server-Push aktivieren',()=>act(subscribed?disable:enable)));
    if(subscribed)section.append(button('3 Agenten – Remote-Push testen',()=>act(remoteTest)));
    section.append(button('Gerät trennen',()=>act(unlink)));
   }
   if(v==='News'||v==='Home'){
    section.append(button('Serverberichte aktualisieren',()=>act(()=>refresh())));
    const list=v==='Home'?reports.slice(0,3):reports;
    if(!list.length)section.append(node('p',loaded?'Noch keine Serverberichte.':'Serverberichte werden geladen.','muted'));
    for(const r of list){const card=node('article','','panel'),label=node('div',(names[r.agent]||r.agent)+' · '+fmt(r.created_at),'muted tiny');card.id='remote-'+r.report_id;card.append(label,node('h2',r.title),node('p',r.body,'reporttext'),node('p','Referenz: '+r.run_ref,'muted tiny'),node('p',(r.source==='remote_test'?'Server-Test · ':'Agenten-Selbstauskunft · ')+statusText(r),'muted tiny'));section.append(card);}
    if(v==='News'&&hasMore)section.append(button('Ältere Serverberichte laden',()=>act(()=>refresh(true))));
   }
  }
  if(error)section.append(node('p',error,'orange'));if(info)section.append(node('p',info,'muted'));if(busy)section.append(node('p','Anfrage läuft …','muted tiny'));
  main.prepend(section);const rid=new URLSearchParams(location.search).get('report');if(v==='News'&&rid){const e=document.getElementById('remote-'+rid);if(e)e.scrollIntoView({block:'start'});}
 }
 window.CORTEX_REMOTE={render};
 if(token)act(()=>refresh());
 document.addEventListener('visibilitychange',()=>{if(token&&!document.hidden&&!busy)act(()=>refresh())});
 setInterval(()=>{if(token&&!document.hidden&&!busy&&['Home','News','Settings'].includes(view)){refresh().then(()=>{error='';render(view)}).catch(e=>{error=e.message;render(view)})}},45000);
})();