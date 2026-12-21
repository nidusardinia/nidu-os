'use strict';
/* =========================================================
   Nidu OS · app per Mac (capability «desktop»)
   - Fuori dall'app installata: pulsante «Installa sul Mac» (compare solo nell'app Claude per Mac).
   - Nell'app installata: icona propria, numero di cose in ritardo sul Dock, avvisi del Mac.
   Gli avvisi non scrivono nulla nel database: leggono i dati e ricordano su questo computer cosa è già stato avvisato.
   ========================================================= */
let desk=null,deskState='',notifState='';
const NOTIF_OFF=()=>ls.get('nidu-notif','on')==='off';

/* icona: il simbolo Nidu bianco e ambra su verde petrolio */
function drawAppIcon(){
  return new Promise(res=>{
    try{
      const sym=document.getElementById('nlogo');if(!sym){res(null);return}
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox')}" width="673" height="234" style="color:#fff">${sym.innerHTML.replace(/currentColor/g,'#FFFFFF')}</svg>`;
      const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
        x.fillStyle='#2B5550';x.beginPath();x.roundRect?x.roundRect(0,0,512,512,112):x.rect(0,0,512,512);x.fill();
        const w=380,h=w*234/673;x.drawImage(img,(512-w)/2,(512-h)/2,w,h);res(c.toDataURL('image/png'))};
      img.onerror=()=>res(null);img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    }catch(e){res(null)}
  });
}

/* ---------- cosa avvisare (solo lettura dei dati) ---------- */
function myDayDigest(){
  const t=today(),mineX=o=>mine(o,me);
  const tasks=L('tasks').filter(x=>!isDone(x)&&mineX(x.owner)&&x.due&&x.due<=t);
  const late=tasks.filter(x=>x.due<t).length;
  const evs=L('events').filter(e=>e.date===t&&mineX(e.owner));
  const fu=[...L('properties').filter(p=>OPEN_ST.includes(p.stage)),...L('partners').filter(p=>XOPEN.includes(p.stage||'individuato'))].filter(p=>p.nextDate&&p.nextDate<=t&&mineX(p.owner));
  const obl=L('obligations').filter(o=>o.status!=='done'&&o.due&&o.due<=addD(t,1)&&mineX(o.owner));
  const parts=[tasks.length?`${tasks.length} attività${late?` (${late} in ritardo)`:''}`:'',evs.length?`${evs.length} ${evs.length===1?'appuntamento':'appuntamenti'}`:'',fu.length?`${fu.length} follow-up`:'',obl.length?`${obl.length} ${obl.length===1?'scadenza':'scadenze'} entro domani`:''].filter(Boolean);
  return parts.length?`Buongiorno ${WHO[me]}. Oggi: ${parts.join(', ')}.`:'';
}
function lateCount(){const t=today();return L('tasks').filter(x=>!isDone(x)&&mine(x.owner,me)&&x.due&&x.due<t).length+L('obligations').filter(o=>o.status!=='done'&&o.due&&o.due<t&&mine(o.owner,me)).length}
function upcomingSoon(){ /* appuntamenti e attività con orario che iniziano tra 0 e 15 minuti */
  const t=today(),d=new Date(),now=d.getHours()*60+d.getMinutes(),out=[];
  L('events').forEach(e=>{if(e.date===t&&mine(e.owner,me)&&e.from){const m=tmin(e.from);if(m!=null&&m-now>=0&&m-now<=15)out.push(['events',e.id,`Tra ${m-now} min: ${e.title||'appuntamento'} (${e.from})`])}});
  L('tasks').forEach(x=>{if(!isDone(x)&&x.due===t&&x.time&&mine(x.owner,me)){const m=tmin(x.time);if(m!=null&&m-now>=0&&m-now<=15)out.push(['tasks',x.id,`Tra ${m-now} min: ${x.title||'attività'} (${x.time})`])}});
  L('contents').forEach(c=>{if(c.status!=='pubblicato'&&c.pubDate===t&&c.pubTime&&mine(c.owner,me)){const m=tmin(c.pubTime);if(m!=null&&m-now>=0&&m-now<=15)out.push(['contents',c.id,`Tra ${m-now} min da pubblicare: ${c.title||'contenuto'}`])}});
  return out;
}
async function notify(body){if(!desk||!desk.notification||NOTIF_OFF()||notifState!=='granted')return false;try{await desk.notification.show({body:String(body).slice(0,300)});return true}catch(e){console.warn('[Nidu OS] avviso non mostrato',e);return false}}
async function deskTick(){
  if(!desk||!desk.app||!loaded.size)return;
  try{const n=lateCount();await desk.app.dock.setBadge(n?String(n):'')}catch(e){}
  if(notifState!=='granted'||NOTIF_OFF())return;
  const t=today(),h=new Date().getHours(),dk='nidu-notif-day-'+me;
  if(h>=8&&ls.get(dk,'')!==t){const msg=myDayDigest();ls.set(dk,t);if(msg)await notify(msg)}
  const sentKey='nidu-notif-sent',sent=new Set(String(ls.get(sentKey,'')).split(',').filter(x=>x.endsWith('@'+t)));
  for(const [c,id,msg] of upcomingSoon()){const k=c+':'+id+'@'+t;if(sent.has(k))continue;if(await notify(msg))sent.add(k)}
  ls.set(sentKey,[...sent].slice(-60).join(','));
}

/* ---------- riquadro nella barra laterale ---------- */
function paintDesk(){
  const el=$('#deskbox');if(!el)return;let h='';
  if(desk&&desk.notification){ /* siamo nell'app installata */
    if(notifState==='prompt')h=`<button class="dk" data-a="notifon">🔔 Attiva gli avvisi del Mac</button>`;
    else if(notifState==='denied')h=`<button class="dk muted" data-a="notifmanage">Avvisi bloccati · gestisci</button>`;
    else if(notifState==='granted')h=`<button class="dk muted" data-a="notiftoggle">${NOTIF_OFF()?'🔕 Avvisi in pausa · riattiva':'🔔 Avvisi attivi · metti in pausa'}</button>`;
  }else if(deskState==='available')h=`<button class="dk pri" data-a="deskinstall">Installa sul Mac</button>`;
  else if(deskState==='installed'&&desk&&desk.install&&desk.install.open)h=`<button class="dk" data-a="deskopen">Apri l'app Nidu OS</button>`;
  setHTML(el,h);
}
Object.assign(ACT,{
  deskinstall:async()=>{try{const r=await desk.install.request();if(r==='installed')toast('Installazione avviata: trovi Nidu OS tra le tue app');else if(r==='failed')toast('Installazione non riuscita');deskState=await desk.install.state();paintDesk()}catch(e){toast('Installazione non disponibile qui')}},
  deskopen:async()=>{try{await desk.install.open()}catch(e){}},
  notifon:async()=>{try{const r=await desk.permissions.request(['notifications']);notifState=r.notifications;paintDesk();if(notifState==='granted'){ls.set('nidu-notif','on');notify('Avvisi attivi: ti avviserò al mattino e 15 minuti prima di appuntamenti e attività con orario.')}}catch(e){toast('Non riesco a chiedere il permesso adesso: riprova')}},
  notifmanage:async()=>{try{await desk.permissions.manage();notifState=await desk.permissions.state('notifications');paintDesk()}catch(e){}},
  notiftoggle:()=>{ls.set('nidu-notif',NOTIF_OFF()?'on':'off');paintDesk();toast(NOTIF_OFF()?'Avvisi in pausa su questo Mac':'Avvisi riattivati')},
});
(async()=>{
  try{desk=window.claude&&window.claude.use?await window.claude.use('desktop'):null}catch(e){desk=null}
  if(!desk)return;
  if(desk.notification){
    drawAppIcon().then(u=>{if(u)desk.app.dock.setIcon(u).catch(()=>{})});
    try{notifState=await desk.permissions.state('notifications')}catch(e){notifState=''}
    paintDesk();setTimeout(deskTick,6000);setInterval(deskTick,60*1000);
  }else if(desk.install){try{deskState=await desk.install.state()}catch(e){deskState=''}paintDesk()}
})();
