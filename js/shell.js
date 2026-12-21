'use strict';
/* =========================================================
   NAVIGAZIONE E DISEGNO
   ========================================================= */
const ROUTES={dashboard:'Dashboard',calendario:'Calendario',property:'Property',esperienze:'Esperienze',marketing:'Marketing',attivita:'Attività e progetti',amministrazione:'Amministrazione',obiettivi:'Obiettivi e performance'};
/* struttura della navigazione: aree → voci (i percorsi # restano quelli di sempre) */
const NAV=[['Panoramica',[['dashboard','Dashboard','dash']]],['Business',[['property','Property','home'],['esperienze','Esperienze','star']]],['Operatività',[['calendario','Calendario','cal'],['attivita','Attività e progetti','task'],['marketing','Marketing','mkt'],['amministrazione','Amministrazione','doc']]],['Direzione',[['obiettivi','Obiettivi e performance','goal']]]];
const route=()=>{const h=location.hash.slice(1);return ROUTES[h]?h:'dashboard'};
const ICON={dash:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
 cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
 biz:'<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
 mkt:'<svg viewBox="0 0 24 24"><path d="M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6"/></svg>',
 task:'<svg viewBox="0 0 24 24"><path d="m4 12 4 4 8-9"/><path d="M14 18h6M14 13h6"/></svg>',
 goal:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/></svg>',
 home:'<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
 doc:'<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
 menu:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 fold:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>'};
function navBadge(h){
  if(h==='attivita'){const n=L('tasks').filter(t=>!isDone(t)&&(t.owner===me||t.owner==='E')&&t.due&&t.due<today()).length;return n?`<small title="${n} in ritardo">${n}</small>`:''}
  if(h==='amministrazione'){const n=L('obligations').filter(o=>o.status!=='done'&&o.due&&o.due<today()).length;return n?`<small title="${n} ${n===1?'scaduta':'scadute'}">${n}</small>`:''}
  return ''}
function paintNav(){
  const r=route();
  setHTML($('#nav'),NAV.map(([g,items])=>`<div class="grp">${g}</div>`+items.map(([h,l,ic])=>`<a href="#${h}" class="${r===h?'on':''}" title="${esc(l)}" ${r===h?'aria-current="page"':''}>${ICON[ic]}<span class="nl">${l}</span>${navBadge(h)}</a>`).join('')).join('')+`<button class="nfold" data-a="fold" title="${UI.fold?'Espandi':'Riduci'} la barra" aria-label="${UI.fold?'Espandi':'Riduci'} la barra">${ICON.fold}<span class="nl">Riduci</span></button>`);
  document.documentElement.classList.toggle('folded',!!UI.fold);
  const b=(h,l,ic,act)=>`<a href="#${h}" class="${act.includes(r)?'on':''}">${ICON[ic]}<span>${l}</span></a>`;
  setHTML($('#bnav'),b('dashboard','Home','dash',['dashboard'])+b('calendario','Calendario','cal',['calendario'])+`<button class="fab" data-a="quick" aria-label="Nuovo"><span><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></button>`+b('attivita','Attività','task',['attivita'])+`<button data-a="mmenu" class="${['property','esperienze','marketing','amministrazione','obiettivi'].includes(r)?'on':''}" aria-label="Tutte le sezioni">${ICON.menu}<span>Menu</span></button>`);
  const id=identityLocked?`<b class="me-l">${WHO[me]}</b><button class="me-x" data-a="iamreset" title="Cambia associazione dell'account">cambia</button>`:['T','G'].map(k=>`<button data-a="me" data-v="${k}" class="${me===k?'on':''}">${WHO[k]}</button>`).join('');
  setHTML($('#ident'),'<span>Sei</span>'+id);setHTML($('#ident-m'),id);
  setHTML($('#iam'),askIdentity()?`<div class="iam"><span>Questo account Claude è di…</span><button data-a="iam" data-v="T">Teo</button><button data-a="iam" data-v="G">Gimmi</button><button data-a="iam" data-v="shared" class="g">Lo usiamo in due</button></div>`:'');
  setText($('#ttl'),ROUTES[r]);document.title='Nidu OS · '+ROUTES[r].split(' · ').pop();
}
function paintPill(){
  const pc=pendCount(),sv=pc.s,fl=pc.f+pc.g;
  let cls='',txt='';
  if(conn==='connecting'){cls='saving';txt='Connessione…'}
  else if(conn!=='live'){cls='off';txt='Non connesso'}
  else if(fl){cls='err';txt=`${fl} ${fl===1?'modifica non salvata':'modifiche non salvate'} · Riprova`}
  else if(sv){cls='saving';txt='Salvataggio…'}
  else txt='Tutto salvato';
  for(const p of [$('#pill'),$('#pill-m')]){if(p.className!=='pill '+cls)p.className='pill '+cls;setHTML(p,`<i></i><b>${esc(txt)}</b>`);p.title=txt}
  const bn=$('#banner');let bh='';
  if(conn==='error'||conn==='none')bh=`<span>${conn==='none'?'Il database condiviso non è disponibile in questa vista: le modifiche non possono essere salvate.':'Connessione al database persa: le modifiche non vengono salvate finché non torna.'}${connErr?' ('+esc(connErr)+')':''}</span><button data-a="reload">Ricarica</button>`;
  else if(fl)bh=`<span>${fl===1?'1 modifica non è stata salvata e non è visibile':fl+' modifiche non sono state salvate e non sono visibili'} all'altro socio.</span><button data-a="retry">Riprova</button><button data-a="discard" style="background:none;color:inherit;text-decoration:underline">Scarta</button>`;
  setHTML(bn,bh);
}
let mainStale=false;
/* se una vista va in errore, mostra un avviso al suo posto invece di una pagina vuota */
function safeRender(f,what){try{return f()}catch(err){console.error('[Nidu OS] errore nel disegnare '+what,err);return `<div class="card"><h2>Non riesco a mostrare ${esc(what)}</h2><p class="muted">I dati sono al sicuro. Prova a ricaricare la pagina; se il problema resta, segnalalo.</p><button class="btn g" data-a="reload">Ricarica</button></div>`}}
function paint(force){
  paintNav();paintPill();
  const v=$('#view'),a=document.activeElement;
  if(!force&&(ptr||(v.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox'))){mainStale=true}
  else{
    const r=route(),tg=$('#tgrid'),ts=tg?tg.scrollTop:null,sx=scrollX,sy=scrollY,fid=v.contains(a)&&a.id?a.id:null,fval=fid?a.value:null,fsel=fid&&a.setSelectionRange&&a.type!=='date'?[a.selectionStart,a.selectionEnd]:null;
    let h;
    if(!loaded.size&&conn!=='none'&&conn!=='error')h='<p class="muted">Caricamento dei dati condivisi…</p>';
    else h=safeRender(()=>({dashboard:vDashboard,calendario:vCalendar,property:vProperty,attivita:vTasks,obiettivi:vGoals,esperienze:vExperiences,marketing:vMarketing,amministrazione:vAdmin}[r])(),'questa sezione');
    const changed=setHTML(v,h,force);
    if(!changed){mainStale=false;renderPanel();if($('#sd').open)paintSearch();return}
    const ng=$('#tgrid');if(ng)ng.scrollTop=ts!=null?ts:2*CAL_HPX;
    scrollTo(sx,sy);mainStale=false;
    if(fid){const n=document.getElementById(fid);if(n){if(fval!=null&&n.value!==fval)n.value=fval;n.focus({preventScroll:true});if(fsel)try{n.setSelectionRange(fsel[0],fsel[1])}catch(e){}}}
  }
  renderPanel();
  a11y(document);
  if($('#sd').open)paintSearch();
}
function a11y(root){$$('[data-open]:not(button):not(a):not([tabindex]),.row[data-a]:not([tabindex]),.dc[data-a]:not([tabindex])',root).forEach(n=>{n.tabIndex=0;n.setAttribute('role','button')})}
function flushStale(){if(ptr)return;const a=document.activeElement,ed=r=>r.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName);if(mainStale&&!ed($('#view')))paint();if(panel&&panel.stale&&!ed($('#panel')))renderPanel(true)}
document.addEventListener('pointerdown',()=>{ptr=true;clearTimeout(flushStale.t);flushStale.t=setTimeout(()=>{if(ptr){ptr=false;flushStale()}},4000)},true);
window.addEventListener('blur',()=>{ptr=false});
document.addEventListener('pointerup',()=>setTimeout(()=>{ptr=false;flushStale()},0),true);
document.addEventListener('pointercancel',()=>{ptr=false},true);
document.addEventListener('focusout',()=>setTimeout(flushStale,0));
/* avviso in basso; con `act` mostra un pulsante (es. Annulla) per circa 6 secondi */
function toast(s,act){const t=$('#toast');t.innerHTML=`<span>${esc(s)}</span>`+(act?`<button type="button" data-a="undo">${esc(act)}</button>`:'');t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),act?6500:2800)}
/* raggruppa i ridisegni nel prossimo fotogramma; se la scheda è in secondo piano (niente fotogrammi) ridisegna comunque */
let raf=0;function schedule(){if(raf)return;const run=()=>{if(!raf)return;cancelAnimationFrame(raf);raf=0;paint()};raf=requestAnimationFrame(run);setTimeout(run,150)}

