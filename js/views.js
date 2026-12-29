'use strict';
/* =========================================================
   VISTE
   ========================================================= */
function goalMini(g){const v=gval(g),tg=gtarget(g),pc=gpct(g);
  return `<div class="row" data-open="goals:${esc(g.id)}" style="display:block"><div style="display:flex;gap:8px;align-items:center">${adot(g.category||'generale')}<span style="flex:1;font-weight:600">${esc(g.title)}</span><span class="small muted">${esc(v)}${tg!=null?' / '+esc(tg):''} ${esc(g.unit||'')}</span></div>${pc!=null?`<div class="bar" style="margin-top:7px"><i style="width:${pc}%"></i></div>`:''}</div>`}

/* ---------- Calendario ---------- */
function calItems(from,to){
  const C=UI.cal,inA=x=>C.areas.has(areaOf(x)),inW=o=>C.who==='all'||o===C.who||o==='E'||!o,out=[];
  L('events').forEach(e=>{if(e.date>=from&&e.date<=to&&inA(e)&&inW(e.owner))out.push({k:'events',id:e.id,date:e.date,from:e.from,to:e.to,title:e.title||'Evento',a:areaOf(e),drag:1})});
  L('tasks').forEach(x=>{if(x.due&&x.due>=from&&x.due<=to&&inA(x)&&inW(x.owner))out.push({k:'tasks',id:x.id,date:x.due,from:x.time,to:x.time?mtt(Math.min(tmin(x.time)+30,1439)):'',title:x.title||'Senza titolo',a:areaOf(x),done:isDone(x),drag:1})});
  L('properties').forEach(p=>{if(OPEN_ST.includes(p.stage)&&p.nextDate&&p.nextDate>=from&&p.nextDate<=to&&C.areas.has('property')&&inW(p.owner))out.push({k:'properties',id:p.id,date:p.nextDate,title:(p.name||'immobile'),a:'property',fu:1,drag:1})});
  L('partners').forEach(p=>{if(XOPEN.includes(p.stage||'individuato')&&p.nextDate&&p.nextDate>=from&&p.nextDate<=to&&C.areas.has('esperienze')&&inW(p.owner))out.push({k:'partners',id:p.id,date:p.nextDate,title:(p.name||'partner'),a:'esperienze',fu:1,drag:1})});
  L('contents').forEach(c=>{if(c.pubDate&&c.pubDate>=from&&c.pubDate<=to&&C.areas.has('marketing')&&inW(c.owner))out.push({k:'contents',id:c.id,date:c.pubDate,from:c.pubTime,to:c.pubTime?mtt(Math.min(tmin(c.pubTime)+30,1439)):'',title:(c.title||'contenuto'),a:'marketing',done:c.status==='pubblicato',drag:1})});
  L('obligations').forEach(o=>{if(o.due&&o.due>=from&&o.due<=to&&C.areas.has('amministrazione')&&inW(o.owner))out.push({k:'obligations',id:o.id,date:o.due,title:(o.title||'adempimento'),a:'amministrazione',done:o.status==='done',drag:1})});
  for(let d=from;d<=to;d=addD(d,1))L('routines').forEach(r=>{if((r.freq!=='d'||UI.cal.mode==='day'||(UI.cal.mode==='agenda'&&d===today()))&&rOccurs(r,d)&&inA(r)&&inW(r.owner))out.push({k:'routines',id:r.id,date:d,title:r.name,a:areaOf(r),done:rDone(r,d)})});
  return out;
}
/* calendario: colori vivaci per area e tre tipi ben distinti
   - appuntamento (eventi): blocco pieno colorato
   - promemoria (attività, scadenze, follow-up, pubblicazioni): icona + testo, senza riempimento
   - routine: discrete */
const CAL_COL={property:'#0B8043',esperienze:'#F4511E',marketing:'#8E24AA',amministrazione:'#3F51B5',generale:'#616161'};
const CAL_COL_D={property:'#33B679',esperienze:'#FF7043',marketing:'#BA68C8',amministrazione:'#7986CB',generale:'#9E9E9E'};
const ccol=a=>(isDark()?CAL_COL_D:CAL_COL)[a]||(isDark()?CAL_COL_D:CAL_COL).generale;
const ckind=i=>i.k==='events'?'ev':i.k==='routines'?'rt':'rem';
const cico=i=>i.k==='tasks'?(i.done?'✓':'○'):i.k==='obligations'?'⚑':i.fu?'☎':i.k==='contents'?'✎':i.k==='routines'?'↻':'';
const corder=(a,b)=>(ckind(a)==='ev'?0:ckind(a)==='rem'?1:2)-(ckind(b)==='ev'?0:ckind(b)==='rem'?1:2)||(a.from||'00').localeCompare(b.from||'00');
const chip=i=>{const k=ckind(i),ic=cico(i);return `<button class="ci c-${k} ${i.done?'d':''}" style="--a:${ccol(i.a)}" title="${esc(({ev:'Appuntamento',rem:'Promemoria',rt:'Routine'})[k]+': '+i.title)}" ${i.k==='routines'?`data-a="editroutine" data-id="${esc(i.id)}" data-rday="${esc(i.date)}"`:`data-open="${i.k}:${esc(i.id)}"`} ${i.drag?`draggable="true" data-drag="${i.k}:${esc(i.id)}"`:''}>${ic?`<span class="cic">${ic}</span>`:''}${i.from?`<span class="ctm">${esc(i.from)}</span>`:''}<span class="ctx">${esc(i.title)}</span></button>`};
function calRange(){const C=UI.cal;if(C.mode==='day')return [C.date,C.date];if(C.mode==='week'){const s=addD(C.date,-dowI(C.date));return [s,addD(s,6)]}
  if(C.mode==='month'){const d=pd(C.date),f=ymd(new Date(d.getFullYear(),d.getMonth(),1)),s=addD(f,-dowI(f));return [s,addD(s,41)]}return [C.date,addD(C.date,30)]}
function vCalendar(){
  const C=UI.cal,[from,to]=calRange(),items=calItems(from,to),d=pd(C.date);
  const title=C.mode==='month'?`${MONTHS[d.getMonth()]} ${d.getFullYear()}`:C.mode==='week'?`${fmt(from)} – ${fmt(to)}`:C.mode==='day'?fmtLong(C.date):`Da ${fmt(from)}`;
  let body='';
  if(C.mode==='month'){const m=d.getMonth();let cells='';
    for(let i=0;i<42;i++){const k=addD(from,i),dd=pd(k);if(i===35&&dd.getMonth()!==m)break;const it=items.filter(x=>x.date===k).sort(corder);
      cells+=`<div class="dc ${dd.getMonth()!==m?'out':''} ${k===today()?'now':''}" data-day="${k}" data-a="qday" data-v="${k}"><span class="dn">${dd.getDate()}</span>${it.slice(0,4).map(chip).join('')}${it.length>4?`<button class="ci" style="--a:#999" data-a="goday" data-v="${k}">+${it.length-4} altri</button>`:''}</div>`}
    body=`<div class="calwrap"><div class="mgrid">${DSH.map(x=>`<div class="dh">${x}</div>`).join('')}${cells}</div></div>`}
  else if(C.mode==='agenda'){const days=[];for(let k=from;k<=to;k=addD(k,1)){const it=items.filter(x=>x.date===k).sort(corder);if(it.length)days.push([k,it])}
    body=`<div class="card agenda">${days.map(([k,it])=>`<h3 style="text-transform:capitalize">${fmtLong(k)}</h3><div style="display:grid;gap:4px">${it.map(chip).join('')}</div>`).join('')||'<div class="empty">Nessun elemento nei prossimi 30 giorni.</div>'}</div>`}
  else{const n=C.mode==='day'?1:7,days=[...Array(n)].map((_,i)=>addD(from,i)),H0=CAL_H0,H1=CAL_H1;
    const head=`<div></div>`+days.map(k=>`<div class="wh ${k===today()?'now':''}" data-a="goday" data-v="${k}">${DSH[dowI(k)]}<b><span class="dn">${pd(k).getDate()}</span></b></div>`).join('');
    const allday=`<div class="hlab" style="transform:none;height:auto;padding-top:9px;font-size:10px">giorno</div>`+days.map(k=>`<div class="wad" data-day="${k}">${items.filter(x=>x.date===k&&!x.from).sort(corder).map(chip).join('')}</div>`).join('');
    const labels=`<div>${[...Array(H1-H0)].map((_,i)=>`<div class="hlab">${i?pad(H0+i)+':00':''}</div>`).join('')}</div>`;
    const nowM=new Date().getHours()*60+new Date().getMinutes();
    const cols=days.map(k=>{const ev=items.filter(x=>x.date===k&&x.from).map(x=>({...x,s:tmin(x.from),e:Math.max(tmin(x.to)||tmin(x.from)+60,tmin(x.from)+20)})).sort((a,b)=>a.s-b.s);
      const lanes=[];ev.forEach(x=>{let l=lanes.findIndex(end=>end<=x.s);if(l<0){l=lanes.length;lanes.push(0)}lanes[l]=x.e;x.l=l});const nl=Math.max(1,lanes.length);
      const blocks=ev.map(x=>{const top=Math.max(0,(x.s-H0*60)/60*48),hgt=Math.max(20,(x.e-x.s)/60*48);return `<button class="blk ${ckind(x)==='ev'?'':'tk'} ${x.done?'d':''}" style="--a:${ccol(x.a)};top:${top}px;height:${hgt}px;left:calc(${x.l/nl*100}% + 2px);width:calc(${100/nl}% - 4px)" data-open="${x.k}:${esc(x.id)}" ${x.drag?`draggable="true" data-drag="${x.k}:${esc(x.id)}"`:''}>${cico(x)?cico(x)+' ':''}${esc(x.title)}<small>${esc(x.from)}${x.k==='events'&&x.to?'–'+esc(x.to):''}</small></button>`}).join('');
      return `<div class="hcol" data-day="${k}" data-hcol="1">${[...Array(H1-H0)].map(()=>'<div class="hl"></div>').join('')}${blocks}${k===today()&&nowM>H0*60&&nowM<H1*60?`<div class="nowline" style="top:${(nowM-H0*60)/60*CAL_HPX}px"></div>`:''}</div>`}).join('');
    body=`<div class="calwrap"><div class="week" style="--n:${n}">${head}${allday}</div><div class="tgrid" id="tgrid"><div class="week" style="--n:${n}">${labels}${cols}</div></div></div>`}
  return `<div class="cal-top"><div class="seg">${[['day','Giorno'],['week','Settimana'],['month','Mese'],['agenda','Agenda']].map(([k,l])=>`<button data-a="cmode" data-v="${k}" class="${C.mode===k?'on':''}">${l}</button>`).join('')}</div>
   <button class="ibtn" data-a="cnav" data-v="-1" aria-label="Precedente">‹</button><button class="ibtn" data-a="cnav" data-v="0">Oggi</button><button class="ibtn" data-a="cnav" data-v="1" aria-label="Successivo">›</button><b>${esc(title)}</b></div>
  <div class="tools"><div class="chips">${Object.entries(AREA).map(([k,[n]])=>`<button data-a="carea" data-v="${k}" class="${C.areas.has(k)?'on':''}"><span class="ad" style="--a:${ccol(k)}"></span>${n}</button>`).join('')}</div>${whoChips(C.who,'cwho')}</div>
  ${body}<div class="clegend"><span><i class="lg-ev"></i>Appuntamento</span><span><b>○</b>Attività</span><span><b>⚑</b>Scadenza</span><span><b>☎</b>Follow-up</span><span><b>✎</b>Pubblicazione</span><span><b>↻</b>Routine</span></div>
  <p class="muted small" style="margin-top:6px">Clicca su un giorno o su un orario per creare. Trascina per spostare: cambia la scadenza anche nelle Attività.</p>`;
}

/* ---------- Property (CRM) ---------- */
function vProperty(){
  const F=UI.pf,q=F.q.toLowerCase();
  const P=L('properties').filter(p=>mine(p.owner,F.who)&&(!q||[p.name,p.locality,p.address,propOwner(p)?.name].join(' ').toLowerCase().includes(q)));
  const stages=STAGES.filter(([s])=>s!=='persa'||F.arch);
  const tools=`<div class="tools"><div class="seg"><button data-a="pview" data-v="board" class="${UI.pview==='board'?'on':''}">Pipeline</button><button data-a="pview" data-v="table" class="${UI.pview==='table'?'on':''}">Tabella</button><button data-a="pview" data-v="owners" class="${UI.pview==='owners'?'on':''}">Proprietari</button></div>
   <input type="search" id="pfq" placeholder="Cerca immobile, località, proprietario" value="${esc(F.q)}" style="max-width:280px">${whoChips(F.who,'pwho')}
   <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="parch" ${F.arch?'checked':''} style="width:18px;min-height:18px"> Mostra perse / archiviate</label><span class="grow"></span><button class="btn" data-a="newprop">+ Immobile</button></div>`;
  if(!L('properties').length&&UI.pview!=='owners')return `<div class="tabs"><a href="#property" class="on">Property</a><a href="#esperienze">Esperienze</a></div>${tools}<div class="card"><h2>Il CRM è vuoto</h2><p class="muted">Inserisci qui ogni immobile: dai contatti appena nati fino a quelli che gestite già (fase «Acquisita»). L'obiettivo «case in gestione» si aggiornerà da solo.</p><button class="btn" data-a="newprop">+ Aggiungi il primo immobile</button></div>`;
  let body;
  if(UI.pview==='owners')body=ownersTable(q);
  else if(UI.pview==='board')body=`<div class="board">${stages.map(([s,l])=>{const cs=P.filter(p=>(p.stage||'nuovo')===s).sort((a,b)=>(a.nextDate||'9').localeCompare(b.nextDate||'9'));
    return `<div class="col" data-stage="${s}" data-c="properties">${colHead(l,cs,'properties',s,OPEN_ST)}${cs.map(p=>{const o=propOwner(p),fs=fuState(p,s,OPEN_ST);return `<div class="kc ${fs?'fu-'+fs:''}" draggable="true" data-drag="properties:${esc(p.id)}" data-open="properties:${esc(p.id)}"><b>${esc(p.name||'Senza nome')}</b><div class="mt">${p.locality?`<span>${esc(p.locality)}</span>`:''}${o?`<span>${esc(o.name)}</span>`:''}</div>${p.nextDate&&OPEN_ST.includes(s)?`<div class="ft"><span class="mt"><span class="${p.nextDate<today()?'late':p.nextDate===today()?'tod':''}">${rel(p.nextDate)}</span><span>${esc(p.nextAction||'')}</span></span>${av(p.owner)}</div>`:`<div class="ft"><span class="mt">${OPEN_ST.includes(s)?'<span class="noact">Nessuna prossima azione</span>':s==='persa'&&p.lostReason?esc(p.lostReason):''}</span>${av(p.owner)}</div>`}${OPEN_ST.includes(s)?`<button class="adv" data-a="nextstage" data-c="properties" data-id="${esc(p.id)}" title="Sposta alla fase successiva">${esc(STAGES[STAGES.findIndex(x=>x[0]===s)+1][1])} ›</button>`:''}${moveSel('properties',p,s)}</div>`}).join('')}<button class="btn g" style="width:100%" data-a="newprop" data-v="${s}">+ Aggiungi</button></div>`}).join('')}</div>`;
  else body=`<div class="tbw"><table class="tb stack"><thead><tr><th>Immobile</th><th>Località</th><th>Fase</th><th>Proprietario</th><th>Prossimo contatto</th><th>Valore potenziale</th><th>Resp.</th></tr></thead><tbody>${P.filter(p=>F.arch||p.stage!=='persa').sort((a,b)=>STAGES.findIndex(x=>x[0]===a.stage)-STAGES.findIndex(x=>x[0]===b.stage)).map(p=>`<tr data-open="properties:${esc(p.id)}"><td data-l="Immobile"><b>${esc(p.name||'Senza nome')}</b></td><td data-l="Località">${esc(p.locality||'')}${p.province?' ('+esc(p.province)+')':''}</td><td data-l="Fase">${esc(STAGE[p.stage]||'')}</td><td data-l="Proprietario">${esc(propOwner(p)?.name||'')}</td><td data-l="Prossimo contatto">${p.nextDate&&OPEN_ST.includes(p.stage)?`<span class="${p.nextDate<today()?'late':''}">${rel(p.nextDate)}</span>`:''}</td><td data-l="Valore">${p.value?esc(Number(p.value).toLocaleString('it-IT'))+' €':''}</td><td data-l="Resp.">${p.owner?av(p.owner):''}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="tabs"><a href="#property" class="on">Property</a><a href="#esperienze">Esperienze</a></div>${tools}${body}`;
}

/* ---------- Attività ---------- */
function vTasks(){
  const sub=UI.tsub;
  const tabs=`<div class="tabs">${[['list','Attività'],['routine','Routine'],['projects','Progetti']].map(([k,l])=>`<button data-a="tsub" data-v="${k}" class="${sub===k?'on':''}">${l}</button>`).join('')}</div>`;
  if(sub==='routine'){const rs=L('routines');
    return tabs+`<div class="tools"><span class="muted small grow">Le routine si spuntano per il periodo in corso e tornano da fare da sole al periodo successivo.</span><button class="btn" data-a="newroutine">+ Routine</button></div>`+(Object.entries(FREQ).map(([f,l])=>{const g=rs.filter(r=>r.freq===f).sort((a,b)=>(+a.when||0)-(+b.when||0));return g.length?`<div class="card" style="margin-bottom:16px"><h2>${l}</h2><div class="list">${g.map(r=>routineRow(r,true)).join('')}</div></div>`:''}).join('')||'<div class="card"><div class="empty">Nessuna routine.</div></div>')}
  if(sub==='projects'){const ps=L('projects').sort((a,b)=>(a.status==='done')-(b.status==='done')||String(a.name).localeCompare(String(b.name)));
    return tabs+`<div class="tools"><span class="muted small grow">I progetti raggruppano le attività. Aprine uno per vederne le attività.</span><button class="btn" data-a="newproject">+ Progetto</button></div>
    <div class="tbw"><table class="tb stack"><thead><tr><th>Progetto</th><th>Area</th><th>Resp.</th><th>Stato</th><th>Scadenza</th><th>Avanzamento</th><th></th></tr></thead><tbody>${ps.map(p=>{const [d,n]=projProg(p.id);return `<tr data-a="projtasks" data-id="${esc(p.id)}"><td data-l="Progetto"><b>${esc(p.name)}</b></td><td data-l="Area">${adot(areaOf(p))} ${esc(AREA[areaOf(p)][0])}</td><td data-l="Resp.">${av(p.owner)}</td><td data-l="Stato">${esc(PST[p.status]||'Attivo')}</td><td data-l="Scadenza">${fmt(p.due)}</td><td data-l="Avanzamento" style="min-width:120px"><div class="bar"><i style="width:${n?d/n*100:0}%"></i></div><span class="small muted">${d}/${n}</span></td><td><button class="btn g" data-a="editproject" data-id="${esc(p.id)}">Modifica</button></td></tr>`}).join('')||'<tr><td colspan="7" class="empty">Nessun progetto.</td></tr>'}</tbody></table></div>`}
  const F=UI.tf,q=F.q.toLowerCase();
  let ts=L('tasks').filter(t=>!t.parent||F.q).filter(t=>(F.status==='open'?!isDone(t):F.status==='all'?true:t.status===F.status)&&mine(t.owner,F.who)&&(!F.areas.size||F.areas.has(areaOf(t)))&&(!F.prio||String(t.prio)===F.prio)&&(!F.proj||t.project===F.proj)&&(!q||(t.title+' '+(t.notes||'')).toLowerCase().includes(q))).sort(byDue);
  let groups;
  if(F.group==='area')groups=Object.entries(AREA).map(([k,[n]])=>[n,ts.filter(t=>areaOf(t)===k)]);
  else if(F.group==='who')groups=Object.entries(WHO).map(([k,n])=>[n,ts.filter(t=>t.owner===k)]);
  else if(F.group==='project')groups=[...L('projects').map(p=>[p.name,ts.filter(t=>t.project===p.id)]),['Senza progetto',ts.filter(t=>!G('projects',t.project))]];
  else if(F.group==='status')groups=Object.entries(TST).map(([k,n])=>[n,ts.filter(t=>(t.status||'todo')===k)]);
  else groups=[['late','In ritardo'],['today','Oggi'],['week','Prossimi 7 giorni'],['w2','Prossime 2 settimane'],['m1','Entro un mese'],['later','Più avanti'],['nodate','Senza scadenza'],['done','Completate']].map(([k,n])=>[n,ts.filter(t=>tState(t)===k)]);
  return tabs+`<form class="qadd card" id="qadd"><input name="title" id="qtitle" placeholder="Nuova attività… es. «Chiamare Rossi domani @gimmi !alta»" aria-label="Titolo nuova attività" required>
   <select name="area" aria-label="Area">${areaOpts(F.areas.size===1?[...F.areas][0]:'generale')}</select><select name="owner" aria-label="Responsabile">${opts(WHO,me)}</select><input type="date" name="due" aria-label="Scadenza"><button class="btn">Aggiungi</button><div class="qprev" id="qprev" aria-live="polite"></div></form>
  <div class="tools"><input type="search" id="tfq" placeholder="Cerca" value="${esc(F.q)}" style="max-width:200px">
   <div class="chips ${F.areas.size?'':'none'}">${Object.entries(AREA).map(([k,[n]])=>`<button data-a="tarea" data-v="${k}" class="${F.areas.has(k)?'on':''}">${adot(k)}${n}</button>`).join('')}</div></div>
  <div class="tools">${whoChips(F.who,'twho')}
   <select data-tf="status" aria-label="Stato">${opts({open:'Aperte',todo:'Da fare',doing:'In corso',waiting:'In attesa',done:'Fatte',all:'Tutte'},F.status)}</select>
   <select data-tf="prio" aria-label="Priorità">${opts(PRIO,F.prio,'Ogni priorità')}</select>
   <select data-tf="proj" aria-label="Progetto">${opts(Object.fromEntries(L('projects').map(p=>[p.id,p.name])),F.proj,'Tutti i progetti')}</select>
   <span class="grow"></span><label class="small muted">Raggruppa per</label><select data-tf="group" aria-label="Raggruppa per">${opts({due:'Scadenza',area:'Area',who:'Responsabile',project:'Progetto',status:'Stato'},F.group)}</select></div>
  <div class="card">${groups.filter(g=>g[1].length).map(([n,g])=>`<h3>${esc(n)} · ${g.length}</h3><div class="list">${g.map(t=>taskRow(t)).join('')}</div>`).join('')||'<div class="empty">Nessuna attività con questi filtri.</div>'}</div>`;
}

/* ---------- Obiettivi ---------- */
function goalCard(g,kids){const v=gval(g),tg=gtarget(g),pc=gpct(g),lt=L('tasks').filter(t=>t.linkType==='goals'&&t.linkId===g.id),pr=L('projects').filter(p=>p.goal===g.id);
  return `<div class="card gcard"><div style="display:flex;gap:8px;align-items:flex-start"><button class="star ${g.pinned?'on':''}" data-a="pin" data-id="${esc(g.id)}" aria-label="Prioritario" title="Mostra in Dashboard">★</button>
   <div style="flex:1;cursor:pointer" data-open="goals:${esc(g.id)}"><div style="font-weight:700;font-size:16px">${esc(g.title)}</div><div class="mt">${adot(g.category||'generale')}<span>${esc(g.period||HOR[horOf(g)])}</span>${g.due?`<span>Entro ${fmt(g.due)}</span>`:''}<span>${esc(GST[g.status]||'Attivo')}</span>${g.source&&g.source!=='manual'?'<span class="tag">Automatico</span>':''}</div></div>${av(g.owner)}</div>
   <div style="display:flex;align-items:flex-end;gap:14px;margin-top:12px;flex-wrap:wrap"><div class="big">${esc(v)} <small>${tg!=null?'/ '+esc(tg)+' ':''}${esc(g.unit||'')}${tg==null?' · target da definire':''}</small></div>${pc!=null?`<div style="flex:1;min-width:140px"><div class="bar"><i style="width:${pc}%"></i></div><div class="small muted" style="margin-top:3px">${Math.round(pc)}%${+g.initial?` · partenza ${esc(g.initial)}`:''}</div></div>`:''}
   ${(!g.source||g.source==='manual')?`<span style="display:flex;gap:6px"><button class="btn g" data-a="inc" data-id="${esc(g.id)}" data-v="-1" aria-label="Diminuisci">−</button><button class="btn g" data-a="inc" data-id="${esc(g.id)}" data-v="1" aria-label="Aumenta">+</button></span>`:''}</div>
   <div class="mt glinks">${pr.map(p=>{const [d,n]=projProg(p.id);return `<button class="tag" data-a="editproject" data-id="${esc(p.id)}" title="Apri il progetto">Progetto: ${esc(p.name)} · ${d}/${n}</button>`}).join('')}${(gt=>gt.length?`<button class="crumb" data-a="projtasksgoal" data-id="${esc(g.id)}">${gt.filter(isDone).length}/${gt.length} attività fatte ›</button>`:'')(goalTasks(g))}<button class="crumb" data-a="goaltask" data-id="${esc(g.id)}">+ Attività</button></div>
   ${kids.length?`<div class="gsub">${kids.map(k=>goalCard(k,[])).join('')}</div>`:''}</div>`}
function vGoals(){
  if(UI.gtab==='review')return vReview();
  const gs=L('goals'),sel=UI.gsel;
  const tabs=`<div class="tabs"><button data-a="gtab" data-v="goals" class="on">Obiettivi</button><button data-a="gtab" data-v="review">Revisione settimanale</button></div><div class="tabs" style="border:0;margin-top:-10px">${[['all','Tutti'],...Object.entries(HOR)].map(([k,l])=>`<button data-a="gsel" data-v="${k}" class="${sel===k?'on':''}">${l}</button>`).join('')}<span style="flex:1"></span><button class="btn" data-a="newgoal" style="align-self:center">+ Obiettivo</button></div>`;
  const tops=gs.filter(g=>!g.parent||!G('goals',g.parent));
  return tabs+`<p class="muted small" style="margin-top:-6px">★ = prioritario, compare nella Dashboard (massimo 3). Gli obiettivi «Automatici» si aggiornano dai dati del CRM o delle attività.</p>`+Object.entries(HOR).filter(([h])=>sel==='all'||sel===h).map(([h,l])=>{const g=tops.filter(x=>horOf(x)===h);return `<h2 style="margin-top:22px">${l}</h2>${g.length?g.map(x=>goalCard(x,gs.filter(k=>k.parent===x.id))).join(''):'<div class="empty">Nessun obiettivo.</div>'}`}).join('');
}

/* ---------- Dashboard (rilascio 2) ---------- */
function vDashboard(){
  const t=today(),w=UI.dwho==='me'?me:'all';
  const evs=L('events').filter(e=>e.date===t&&mine(e.owner,w)).sort((a,b)=>(a.from||'').localeCompare(b.from||''));
  const open=L('tasks').filter(x=>!isDone(x)&&mine(x.owner,w));
  const now=open.filter(x=>x.due&&x.due<=t).sort(byDue);
  const rts=L('routines').filter(r=>mine(r.owner,w)&&['today','late'].includes(rstate(r)));
  const next=open.filter(x=>x.due>t&&x.due<=addD(t,7)).sort(byDue);
  const fu=[...L('properties').filter(p=>OPEN_ST.includes(p.stage)).map(p=>['properties',p,'property']),...L('partners').filter(p=>XOPEN.includes(p.stage||'individuato')).map(p=>['partners',p,'esperienze'])].filter(([,p])=>p.nextDate&&p.nextDate<=addD(t,2)&&mine(p.owner,w)).sort((a,b)=>a[1].nextDate.localeCompare(b[1].nextDate));
  const obl=L('obligations').filter(o=>o.status!=='done'&&o.due&&o.due<=addD(t,7)&&mine(o.owner,w)).sort((a,b)=>a.due.localeCompare(b.due));
  const pubs=L('contents').filter(c=>c.status!=='pubblicato'&&c.pubDate&&c.pubDate>=t&&c.pubDate<=addD(t,7)&&mine(c.owner,w)).sort((a,b)=>(a.pubDate+(a.pubTime||'')).localeCompare(b.pubDate+(b.pubTime||'')));
  const goals=L('goals').filter(g=>g.pinned&&g.status!=='reached').slice(0,3);
  const P=L('properties'),X=L('partners');
  const rv=weekPriorities(),pr=rv?Object.entries(reviewPriorities(rv)).filter(([k])=>w==='all'||k===w).flatMap(([k,a])=>a.filter(Boolean).map(x=>[k,x])):[];
  const nov=[];
  if(seenPrev){
    const push=(at,html,open)=>nov.push([at,html,open]);
    L('tasks').forEach(x=>{if(x.updatedBy&&x.updatedBy!==me&&x.updatedAt>seenPrev&&(x.owner===me||x.owner==='E'))push(x.updatedAt,`${WHO[x.updatedBy]||'Il socio'} ha ${x.createdAt===x.updatedAt?'creato':'aggiornato'} <b>${esc(x.title||'un\'attività')}</b>`,'tasks:'+x.id)});
    L('notes').forEach(n=>{if(n.by&&n.by!==me&&(n.createdAt||'')>seenPrev){const [c,id]=String(n.target).split(':');const nm=entName(c,id);if(nm)push(n.createdAt,`${WHO[n.by]} ha scritto su <b>${esc(nm)}</b>: “${esc(String(n.text).slice(0,70))}”`,c+':'+id)}});
    [['properties','l\'immobile'],['partners','il partner'],['contents','il contenuto'],['obligations','l\'adempimento']].forEach(([c,l])=>L(c).forEach(p=>{if(p.createdBy&&p.createdBy!==me&&(p.createdAt||'')>seenPrev)push(p.createdAt,`${WHO[p.createdBy]} ha aggiunto ${l} <b>${esc(entName(c,p.id)||'senza nome')}</b>`,c+':'+p.id)}));
    nov.sort((a,b)=>String(b[0]).localeCompare(String(a[0])));
  }
  const groups=Object.keys(AREA).map(a=>[a,now.filter(x=>areaOf(x)===a),rts.filter(r=>areaOf(r)===a)]).filter(g=>g[1].length||g[2].length);
  const h=new Date().getHours();
  /* «In arrivo»: follow-up, scadenze e pubblicazioni in un'unica scheda a schede (meno scorrimento) */
  const dact=UI.dtab||(fu.length?'fu':obl.length?'obl':pubs.length?'pub':'fu');
  const tabp=(k,_t,body)=>k===dact?body:'';
  const card=(title,body,extra='')=>`<div class="card" ${extra}><h2>${title}</h2>${body}</div>`;
  const listOr=(rows,empty)=>`<div class="list">${rows.join('')||`<div class="empty">${empty}</div>`}</div>`;
  /* ---- testata: riepilogo e indicatori (tutti cliccabili) ---- */
  const late=open.filter(x=>x.due&&x.due<t).length,dueToday=open.filter(x=>x.due===t).length,rtsToday=rts.length;
  const nextEv=evs.find(e=>!e.from||e.from>=mtt(new Date().getHours()*60+new Date().getMinutes()));
  const sum=[dueToday?`${dueToday} ${plural(dueToday,'attività','attività')} in scadenza`:'',late?`<span class="late">${late} in ritardo</span>`:'',evs.length?`${evs.length} ${plural(evs.length,'appuntamento','appuntamenti')}`:'',rtsToday?`${rtsToday} ${plural(rtsToday,'routine','routine')}`:''].filter(Boolean);
  const kpi=(n,l,href,cls='',a='')=>`<a class="kpi ${cls}" href="${href}" ${a}><b>${n}</b><span>${l}</span></a>`;
  const managed=P.filter(p=>p.stage==='acquisita').length;
  /* ---- andamento operativo: attività completate negli ultimi 7 giorni (dati reali) ---- */
  const days=[...Array(7)].map((_,i)=>addD(t,i-6)),doneBy=days.map(d=>L('tasks').filter(x=>isDone(x)&&x.doneAt===d&&mine(x.owner,w)).length),maxD=Math.max(1,...doneBy);
  const rDoneWeek=L('done').filter(d=>(d.at||'')>=days[0]&&(d.at||'')<=t&&(w==='all'||!d.by||d.by===w)).length;
  const areas=Object.keys(AREA).map(a=>{const ts=open.filter(x=>areaOf(x)===a);return [a,ts.length,ts.filter(x=>x.due&&x.due<t).length]});
  return `<section class="dhead"><div class="dh-l"><div class="muted small dh-date">${fmtLong(t)}</div><h2 class="greet">${h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera'}, ${WHO[me]}</h2>
    <p class="dsum">${sum.length?sum.join(' · '):'Niente in scadenza oggi.'}${nextEv?` · Prossimo: <b>${esc(nextEv.from||'')} ${esc(nextEv.title||'')}</b>`:''}</p></div>
   <div class="seg"><button data-a="dwho" data-v="me" class="${UI.dwho==='me'?'on':''}">Il mio giorno</button><button data-a="dwho" data-v="all" class="${UI.dwho==='all'?'on':''}">Tutti e due</button></div></section>
  <div class="kpis">${kpi(now.length,'Da fare oggi','#attivita')}${kpi(late,'In ritardo','#attivita',late?'warn':'')}${kpi(evs.length,'Appuntamenti oggi','#calendario')}${kpi(fu.length,'Follow-up 48 ore','#property')}${kpi(obl.length,'Scadenze 7 giorni','#amministrazione',obl.some(o=>o.due<t)?'warn':'')}${kpi(managed,'Case in gestione','#property')}</div>
  ${nov.length?`<div class="card nov" style="margin-bottom:20px"><div style="display:flex;align-items:center;gap:10px"><h2 style="margin:0;flex:1">Novità da ${WHO[me==='T'?'G':'T']}</h2><button class="btn g" data-a="seen">Segna come viste</button></div><div class="list">${nov.slice(0,6).map(n=>`<div class="row" data-open="${esc(n[2])}"><div class="rt small">${n[1]}</div></div>`).join('')}</div></div>`:''}
  <div class="dgrid"><div class="stack">
   ${pr.length?`<div class="card prio"><h2>Priorità della settimana</h2><div class="list">${pr.map(([k,x])=>`<div class="row" style="cursor:default">${av(k)}<div class="rt"><span class="n">${esc(x)}</span></div></div>`).join('')}</div></div>`:''}
   <div class="card"><h2>Oggi</h2>
    ${evs.length?`<h3>Appuntamenti</h3><div class="list">${evs.map(eventRow).join('')}</div>`:''}
    ${groups.map(([a,ts,rs])=>{const all=[...ts.map(x=>taskRow(x)),...rs.map(r=>routineRow(r,false))],more=all.length-4;return `<h3 style="display:flex;align-items:center;gap:7px">${adot(a)}${esc(AREA[a][0])}<span style="font-weight:500">${all.length}</span></h3><div class="list">${all.slice(0,4).join('')}${more>0?`<a class="row small lnk" href="#attivita" data-a="areatasks" data-v="${a}" style="justify-content:flex-end">Altre ${more} in Attività →</a>`:''}</div>`}).join('')}
    ${!evs.length&&!groups.length?'<div class="empty">Niente in programma per oggi: buon momento per lavorare sulla crescita.</div>':''}</div>
${card('Prossimi 7 giorni',listOr(next.slice(0,8).map(x=>taskRow(x)),'Nessuna scadenza nei prossimi 7 giorni.')+(next.length>8?`<a class="row small lnk" href="#attivita" style="justify-content:flex-end">Tutte le ${next.length} →</a>`:''))}
  </div><div class="stack">
   <div class="card"><div class="dtabs">${[['fu','Follow-up',fu.length],['obl','Scadenze',obl.length],['pub','Pubblicazioni',pubs.length]].map(([k,l,n])=>`<button data-a="dtab" data-v="${k}" class="${dact===k?'on':''}">${l}${n?` <span>${n}</span>`:''}</button>`).join('')}</div>${tabp('fu','Follow-up commerciali',listOr(fu.map(([c,p,a])=>`<div class="row" data-open="${c}:${esc(p.id)}">${adot(a)}<div class="rt"><span class="n">${esc(entName(c,p.id))}</span><span class="mt"><span>${esc(p.nextAction||'Ricontattare')}</span></span></div><span class="mt"><span class="${p.nextDate<t?'late':p.nextDate===t?'tod':''}">${rel(p.nextDate)}</span></span>${av(p.owner)}</div>`),'Nessun follow-up nei prossimi 2 giorni.'))}
${tabp('obl','Scadenze amministrative',listOr(obl.map(o=>`<div class="row" data-open="obligations:${esc(o.id)}">${adot('amministrazione')}<div class="rt"><span class="n">${esc(o.title)}</span><span class="mt">${o.sub?`<span>${esc(o.sub)}</span>`:''}${o.propertyId&&G('properties',o.propertyId)?`<span>${esc(entName('properties',o.propertyId))}</span>`:''}</span></div><span class="mt"><span class="${o.due<t?'late':o.due===t?'tod':''}">${rel(o.due)}</span></span>${av(o.owner)}</div>`),'Nessuna scadenza nei prossimi 7 giorni.'))}
${tabp('pub','Pubblicazioni programmate',listOr(pubs.map(c=>`<div class="row" data-open="contents:${esc(c.id)}">${adot('marketing')}<div class="rt"><span class="n">${esc(c.title||'Contenuto')}</span><span class="mt"><span>${esc([PLAT[c.platform],CFMT[c.format]].filter(Boolean).join(' · '))}</span><span>${esc(CST[c.status]||'')}</span></span></div><span class="mt"><span>${rel(c.pubDate)}${c.pubTime?' '+esc(c.pubTime):''}</span></span>${av(c.owner)}</div>`),'Nessuna pubblicazione nei prossimi 7 giorni.'))}</div>
  </div></div>
  <h3 class="dsec">Andamento</h3>
  <div class="dgrid3">
   ${card('Obiettivi prioritari',goals.map(goalMini).join('')||'<div class="empty">Segna con la stella fino a 3 obiettivi prioritari nella sezione Obiettivi.</div>')}
   <div class="card"><h2>Andamento operativo</h2><div class="spark" role="img" aria-label="Attività completate negli ultimi 7 giorni">${days.map((d,i)=>`<div class="sb" title="${fmt(d)}: ${doneBy[i]}"><i style="height:${Math.round(doneBy[i]/maxD*100)}%"></i><span>${DSH[dowI(d)].slice(0,1)}</span></div>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0"><b style="color:var(--ink)">${doneBy.reduce((a,b)=>a+b,0)}</b> attività completate negli ultimi 7 giorni · <b style="color:var(--ink)">${rDoneWeek}</b> routine fatte</p></div>
   <div class="card"><h2>Aree aziendali</h2><div class="list">${areas.map(([a,n,l])=>`<a class="row" href="#attivita" data-a="areatasks" data-v="${a}">${adot(a)}<div class="rt"><span class="n">${esc(AREA[a][0])}</span></div><span class="mt"><span>${n} ${n===1?"aperta":"aperte"}</span>${l?`<span class="late">${l} in ritardo</span>`:''}</span></a>`).join('')}</div></div>
  </div>
  <details class="dmore"><summary>Altri indicatori</summary><div class="dgrid3" style="margin-top:12px">${card('Business',`<div class="stat"><a href="#property" style="color:inherit;text-decoration:none"><b>${P.filter(p=>p.stage==='acquisita').length}</b><span class="muted small">Case in gestione</span></a><a href="#property" style="color:inherit;text-decoration:none"><b>${P.filter(p=>OPEN_ST.includes(p.stage)).length}</b><span class="muted small">Trattative case</span></a><a href="#esperienze" style="color:inherit;text-decoration:none"><b>${X.filter(p=>p.stage==='attivo').length}</b><span class="muted small">Partner attivi</span></a><a href="#esperienze" style="color:inherit;text-decoration:none"><b>${X.filter(p=>XOPEN.includes(p.stage||'individuato')).length}</b><span class="muted small">Partner in corso</span></a><a href="#esperienze" style="color:inherit;text-decoration:none"><b>${L('experiences').filter(e=>e.pubStatus==='pubblicata').length}</b><span class="muted small">Esperienze pubblicate</span></a></div>`)}</div></details>`;
}
function monthHtml(dateStr,items,cellAct){
  const d=pd(dateStr),m=d.getMonth(),f=ymd(new Date(d.getFullYear(),m,1)),from=addD(f,-dowI(f));let cells='';
  for(let i=0;i<42;i++){const k=addD(from,i),dd=pd(k);if(i===35&&dd.getMonth()!==m)break;const it=items.filter(x=>x.date===k).sort((a,b)=>(a.from||'00').localeCompare(b.from||'00'));
    cells+=`<div class="dc ${dd.getMonth()!==m?'out':''} ${k===today()?'now':''}" data-day="${k}" data-a="${cellAct}" data-v="${k}"><span class="dn">${dd.getDate()}</span>${it.slice(0,4).map(chip).join('')}${it.length>4?`<button class="ci" style="--a:#999" data-a="goday" data-v="${k}">+${it.length-4} altri</button>`:''}</div>`}
  return `<div class="calwrap"><div class="mgrid">${DSH.map(x=>`<div class="dh">${x}</div>`).join('')}${cells}</div></div>`;
}

/* ---------- CRM generico (partner, contenuti) ---------- */
function nextBtn(c,x,s){const st=STAGESOF[c],i=st.findIndex(z=>z[0]===s),n=st[i+1];return (n?`<button class="adv" data-a="nextstage" data-c="${c}" data-id="${esc(x.id)}">${esc(n[1])} ›</button>`:'')+moveSel(c,x,s)}
/* U6: «Sposta in…» — cambia fase senza trascinare (utile su telefono) */
function moveSel(c,x,s){return `<label class="mv mvb" title="Sposta in un'altra fase">Sposta in…<select data-a="mvstage" data-c="${c}" data-id="${esc(x.id)}" aria-label="Sposta in un'altra fase"><option value="">Sposta in…</option>${STAGESOF[c].filter(z=>z[0]!==s).map(z=>`<option value="${z[0]}">${esc(z[1])}</option>`).join('')}</select></label>`}
/* stato del follow-up di una trattativa aperta: in ritardo, oggi, senza prossima azione */
function fuState(x,s,open){if(!open.includes(s))return '';if(!x.nextDate)return 'none';return x.nextDate<today()?'late':x.nextDate===today()?'today':''}
function colHead(l,cs,c,s,open){const due=c==='contents'?0:cs.filter(x=>['late','today'].includes(fuState(x,s,open))).length;return `<h4>${esc(l)} <span>${cs.length}</span>${due?`<em class="fu" title="Follow-up scaduti o di oggi">${due} da ricontattare</em>`:''}</h4>`}
function crmBoard(c,items,stages,openSt,card){
  const f=STAGEF(c);
  return `<div class="board">${stages.map(([s,l])=>{const cs=items.filter(x=>(x[f]||stages[0][0])===s);
    return `<div class="col" data-stage="${s}" data-c="${c}">${colHead(l,cs,c,s,openSt)}${cs.map(x=>{const fs=c==='contents'?'':fuState(x,s,openSt),nx=c==='partners'?IX.by('experiences','partnerId',x.id):null;
      return `<div class="kc ${fs?'fu-'+fs:''}" draggable="true" data-drag="${c}:${esc(x.id)}" data-open="${c}:${esc(x.id)}">${card(x,s)}${nx&&nx.length?`<div class="mt"><span class="tag">${nx.length} ${nx.length===1?'esperienza':'esperienze'} · ${nx.filter(e=>e.pubStatus==='pubblicata').length} pubbl.</span></div>`:nx&&['accordo','onboarding','attivo'].includes(s)?`<div class="mt"><button class="crumb" data-a="new_experiences" data-v="${esc(x.id)}">+ Crea la sua esperienza</button></div>`:''}${openSt.includes(s)?nextBtn(c,x,s):''}</div>`}).join('')}<button class="btn g" style="width:100%" data-a="new_${c}" data-v="${s}">+ Aggiungi</button></div>`}).join('')}</div>`;
}
const fuLine=(p,s,open)=>p.nextDate&&open.includes(s)?`<div class="ft"><span class="mt"><span class="${p.nextDate<today()?'late':p.nextDate===today()?'tod':''}">${rel(p.nextDate)}</span><span>${esc(p.nextAction||'')}</span></span>${av(p.owner)}</div>`:`<div class="ft"><span class="mt">${open.includes(s)?'<span class="noact">Nessuna prossima azione</span>':p.lostReason?esc(p.lostReason):''}</span>${av(p.owner)}</div>`;

/* ---------- Esperienze ---------- */
function vExperiences(){
  const E=UI.ex,q=E.q.toLowerCase();
  const head=`<div class="tabs"><a href="#property">Property</a><a href="#esperienze" class="on">Esperienze</a></div>
   <div class="tools"><div class="seg"><button data-a="extab" data-v="partners" class="${E.tab==='partners'?'on':''}">Partner</button><button data-a="extab" data-v="catalog" class="${E.tab==='catalog'?'on':''}">Catalogo esperienze</button></div>
   <input type="search" id="exq" placeholder="Cerca" value="${esc(E.q)}" style="max-width:240px">
   ${E.tab==='partners'?`<div class="seg"><button data-a="exview" data-v="board" class="${E.view==='board'?'on':''}">Pipeline</button><button data-a="exview" data-v="table" class="${E.view==='table'?'on':''}">Tabella</button></div>${whoChips(E.who,'exwho')}<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="exarch" ${E.arch?'checked':''} style="width:18px;min-height:18px"> Mostra archiviati</label>`:`<select data-ef="pub" aria-label="Stato">${opts({...XPUB,todo:'Da completare'},E.pub,'Ogni stato')}</select><select data-ef="cat" aria-label="Categoria">${opts(XCAT,E.cat,'Ogni categoria')}</select>`}
   <span class="grow"></span><button class="btn" data-a="${E.tab==='partners'?'new_partners':'new_experiences'}">${E.tab==='partners'?'+ Partner':'+ Esperienza'}</button></div>`;
  if(E.tab==='catalog'){
    /* da completare = non pubblicata e non sospesa; mancanze = campi essenziali vuoti */
    const XALL=L('experiences'),isTodo=x=>!['pubblicata','sospesa'].includes(x.pubStatus||'bozza'),miss=x=>[!x.partnerId&&'partner',(x.price===''||x.price==null)&&'prezzo',!x.duration&&'durata',!x.desc&&'descrizione'].filter(Boolean);
    const nPub=XALL.filter(x=>x.pubStatus==='pubblicata').length,nTodo=XALL.filter(isTodo).length;
    const xs=L('experiences').filter(x=>(!E.pub||(E.pub==='todo'?isTodo(x):x.pubStatus===E.pub))&&(!E.cat||x.category===E.cat)&&(!q||[x.name,x.locality,entName('partners',x.partnerId)].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    const sumx=`<div class="chips xsum"><button data-a="expub" data-v="" class="${!E.pub?'on':''}">Tutte <b>${XALL.length}</b></button><button data-a="expub" data-v="pubblicata" class="${E.pub==='pubblicata'?'on':''}">Pubblicate <b>${nPub}</b></button><button data-a="expub" data-v="todo" class="${E.pub==='todo'?'on':''}">Da completare <b>${nTodo}</b></button></div>`;
    return head+sumx+(xs.length?`<div class="tbw"><table class="tb stack"><thead><tr><th>Esperienza</th><th>Partner</th><th>Categoria</th><th>Località</th><th>Durata</th><th>Prezzo</th><th>Stato</th></tr></thead><tbody>${xs.map(x=>`<tr data-open="experiences:${esc(x.id)}"><td data-l="Esperienza"><b>${esc(x.name||'Senza nome')}</b></td><td data-l="Partner">${esc(entName('partners',x.partnerId))}</td><td data-l="Categoria">${esc(XCAT[x.category]||'')}</td><td data-l="Località">${esc(x.locality||'')}</td><td data-l="Durata">${esc(x.duration||'')}</td><td data-l="Prezzo">${x.price!==''&&x.price!=null?esc(x.price)+' €':''}</td><td data-l="Stato"><span class="bdg">${esc(XPUB[x.pubStatus]||'Bozza')}</span>${isTodo(x)&&miss(x).length?`<div class="small late" style="margin-top:4px">Manca: ${esc(miss(x).join(', '))}</div>`:''}</td></tr>`).join('')}</tbody></table></div>`:`<div class="card"><div class="empty">Nessuna esperienza${E.pub||E.cat||q?' con questi filtri':''}. Le esperienze si aggiungono dalla scheda del partner che le propone.</div></div>`);
  }
  const X=L('partners').filter(p=>mine(p.owner,E.who)&&(!q||[p.name,p.locality,p.contact,XCAT[p.category]].join(' ').toLowerCase().includes(q)));
  if(!L('partners').length)return head+`<div class="card"><h2>Nessun partner ancora</h2><p class="muted">Aggiungi produttori, guide, artigiani e realtà locali. Ogni partner può avere più esperienze, senza schede doppie.</p><button class="btn" data-a="new_partners">+ Aggiungi il primo partner</button></div>`;
  const stages=XSTAGES.filter(([s])=>s!=='archiviato'||E.arch);
  if(E.view==='board')return head+crmBoard('partners',X,stages,XOPEN,(p,s)=>{const n=L('experiences').filter(x=>x.partnerId===p.id).length;return `<b>${esc(p.name||'Senza nome')}</b><div class="mt">${p.locality?`<span>${esc(p.locality)}</span>`:''}${p.category?`<span>${esc(XCAT[p.category]||'')}</span>`:''}${n?`<span>${n} esperienz${n===1?'a':'e'}</span>`:''}</div>${fuLine(p,s,XOPEN)}`});
  return head+`<div class="tbw"><table class="tb stack"><thead><tr><th>Partner</th><th>Referente</th><th>Località</th><th>Categoria</th><th>Fase</th><th>Esperienze</th><th>Prossimo contatto</th><th>Resp.</th></tr></thead><tbody>${X.filter(p=>E.arch||p.stage!=='archiviato').map(p=>`<tr data-open="partners:${esc(p.id)}"><td data-l="Partner"><b>${esc(p.name||'Senza nome')}</b></td><td data-l="Referente">${esc(p.contact||'')}</td><td data-l="Località">${esc(p.locality||'')}</td><td data-l="Categoria">${esc(XCAT[p.category]||'')}</td><td data-l="Fase">${esc(XSTAGE[p.stage||'individuato'])}</td><td data-l="Esperienze">${L('experiences').filter(x=>x.partnerId===p.id).length}</td><td data-l="Prossimo contatto">${p.nextDate&&XOPEN.includes(p.stage||'individuato')?`<span class="${p.nextDate<today()?'late':''}">${rel(p.nextDate)}</span>`:''}</td><td data-l="Resp.">${p.owner?av(p.owner):''}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- Marketing ---------- */
function vMarketing(){
  const M=UI.mk,q=M.q.toLowerCase();
  const cs=L('contents').filter(c=>(!M.plat||c.platform===M.plat)&&(!M.fmt||c.format===M.fmt)&&mine(c.owner,M.who)&&(!q||[c.title,c.topic,c.copy].join(' ').toLowerCase().includes(q)));
  const head=`<div class="tabs">${[['board','Piano editoriale'],['cal','Calendario contenuti'],['list','Elenco'],['tasks','Attività marketing']].map(([k,l])=>`<button data-a="mkview" data-v="${k}" class="${M.view===k?'on':''}">${l}</button>`).join('')}</div>`;
  if(M.view==='tasks'){const ts=L('tasks').filter(t=>areaOf(t)==='marketing'&&!t.parent&&(UI.tf.status==='all'||!isDone(t))).sort(byDue);
    return head+`<p class="muted small">Le attività di marketing (rubriche, riprese, montaggio, campagne…) sono normali attività con area Marketing: le trovi anche in Gestione → Attività.</p><form class="qadd card" id="mkadd"><input name="title" id="mktitle" placeholder="Nuova attività marketing… (es. Montaggio reel Villasimius)" required aria-label="Titolo"><select name="owner" aria-label="Responsabile">${opts(WHO,me)}</select><input type="date" name="due" aria-label="Scadenza"><button class="btn">Aggiungi</button></form><div class="card"><div class="list">${ts.map(t=>taskRow(t)).join('')||'<div class="empty">Nessuna attività marketing aperta.</div>'}</div></div>`}
  const tools=`<div class="tools"><input type="search" id="mkq" placeholder="Cerca contenuto" value="${esc(M.q)}" style="max-width:220px"><select data-mf="plat" aria-label="Piattaforma">${opts(PLAT,M.plat,'Tutte le piattaforme')}</select><select data-mf="fmt" aria-label="Formato">${opts(CFMT,M.fmt,'Tutti i formati')}</select>${whoChips(M.who,'mkwho')}<span class="grow"></span><button class="btn" data-a="new_contents">+ Contenuto</button></div>`;
  if(M.view==='board')return head+tools+crmBoard('contents',cs,CSTS,CSTS.slice(0,5).map(x=>x[0]),(c,s)=>`<b>${esc(c.title||'Senza titolo')}</b><div class="mt">${c.platform?`<span>${esc(PLAT[c.platform])}</span>`:''}${c.format?`<span>${esc(CFMT[c.format])}</span>`:''}${c.linkType&&entName(c.linkType,c.linkId)?`<span>↳ ${esc(entName(c.linkType,c.linkId))}</span>`:''}</div><div class="ft"><span class="mt">${c.pubDate?`<span>Pubbl. ${rel(c.pubDate)}${c.pubTime?' '+esc(c.pubTime):''}</span>`:c.prodDate?`<span>Prod. ${rel(c.prodDate)}</span>`:''}</span>${av(c.owner)}</div>`);
  if(M.view==='cal'){const d=pd(M.date);
    const items=cs.filter(c=>c.pubDate).map(c=>({k:'contents',id:c.id,date:c.pubDate,from:c.pubTime,title:(PLAT[c.platform]?PLAT[c.platform]+' · ':'')+(c.title||'Contenuto'),a:'marketing',done:c.status==='pubblicato',drag:1}));
    return head+tools+`<div class="cal-top"><button class="ibtn" data-a="mknav" data-v="-1" aria-label="Mese precedente">‹</button><button class="ibtn" data-a="mknav" data-v="0">Oggi</button><button class="ibtn" data-a="mknav" data-v="1" aria-label="Mese successivo">›</button><b>${MONTHS[d.getMonth()]} ${d.getFullYear()}</b></div>${monthHtml(M.date,items,'qcontent')}<p class="muted small" style="margin-top:8px">Clicca su un giorno per programmare un contenuto. Trascina per cambiare la data di pubblicazione.</p>`}
  const rows=cs.sort((a,b)=>(a.pubDate||'9').localeCompare(b.pubDate||'9'));
  return head+tools+(rows.length?`<div class="tbw"><table class="tb stack"><thead><tr><th>Contenuto</th><th>Piattaforma</th><th>Formato</th><th>Stato</th><th>Produzione</th><th>Pubblicazione</th><th>Collegato a</th><th>Resp.</th></tr></thead><tbody>${rows.map(c=>`<tr data-open="contents:${esc(c.id)}"><td data-l="Contenuto"><b>${esc(c.title||'Senza titolo')}</b></td><td data-l="Piattaforma">${esc(PLAT[c.platform]||'')}</td><td data-l="Formato">${esc(CFMT[c.format]||'')}</td><td data-l="Stato">${esc(CST[c.status]||'Idea')}</td><td data-l="Produzione">${fmt(c.prodDate)}</td><td data-l="Pubblicazione">${fmt(c.pubDate)}${c.pubTime?' '+esc(c.pubTime):''}</td><td data-l="Collegato a">${esc(c.linkType?entName(c.linkType,c.linkId):'')}</td><td data-l="Resp.">${c.owner?av(c.owner):''}</td></tr>`).join('')}</tbody></table></div>`:'<div class="card"><div class="empty">Nessun contenuto con questi filtri.</div></div>');
}

/* ---------- Amministrazione ---------- */
function oblRow(o){const t=today(),late=o.status!=='done'&&o.due&&o.due<t,pn=o.propertyId&&entName('properties',o.propertyId),nd=attachmentsOf(o).length;
  return `<div class="row ${o.status==='done'?'done':''}" data-open="obligations:${esc(o.id)}"><button class="chk sq ${o.status==='done'?'on':''}" data-a="to" data-id="${esc(o.id)}" aria-label="Segna fatto"></button>${adot('amministrazione')}
  <div class="rt"><span class="n">${esc(o.title||'Senza titolo')}</span><span class="mt">${o.sub?`<span class="tag">${esc(o.sub)}</span>`:''}${pn?`<span>${esc(pn)}</span>`:''}${o.ente?`<span>${esc(o.ente)}</span>`:''}${OSTEP[o.freq]?`<span>↻ ${esc(OFREQ[o.freq])}</span>`:''}${nd?`<span class="tag" title="Documenti">📎 ${nd}</span>`:''}${o.status==='doing'?'<span class="tag">In corso</span>':''}</span></div>
  <span class="mt">${o.due?`<span class="${late?'late':o.due===t?'tod':''}">${rel(o.due)}</span>`:''}</span>${av(o.owner)}</div>`}
function vAdmin(){
  const A=UI.ad,t=today();
  const os=L('obligations').filter(o=>(A.cat==='all'||o.cat===A.cat)&&mine(o.owner,A.who)&&(A.done||o.status!=='done')).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const g=[['In ritardo',o=>o.status!=='done'&&o.due&&o.due<t],['Prossimi 7 giorni',o=>o.status!=='done'&&o.due>=t&&o.due<=addD(t,7)],['Entro un mese',o=>o.status!=='done'&&o.due>addD(t,7)&&o.due<=addD(t,31)],['Più avanti',o=>o.status!=='done'&&o.due>addD(t,31)],['Senza scadenza',o=>o.status!=='done'&&!o.due],['Fatti',o=>o.status==='done']];
  return `  <div class="tools"><div class="seg">${[['all','Tutti'],...Object.entries(OCAT)].map(([k,l])=>`<button data-a="adcat" data-v="${k}" class="${A.cat===k?'on':''}">${esc(k==='all'?l:l.split(' ')[0]==='Adempimenti'?'Immobili':l.split(' ')[0]==='Obblighi'?'Ospiti':'Azienda')}</button>`).join('')}</div>${whoChips(A.who,'adwho')}
   <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-a="addone" ${A.done?'checked':''} style="width:18px;min-height:18px"> Mostra fatti</label></div>
  <form class="qadd card" id="adadd"><input name="title" id="adtitle" placeholder="Nuovo adempimento… (es. Versamento tassa di soggiorno Pula)" required aria-label="Titolo"><select name="cat" aria-label="Categoria">${opts(OCAT,A.cat==='all'?'azienda':A.cat)}</select><input type="date" name="due" aria-label="Scadenza"><select name="freq" aria-label="Frequenza">${opts(OFREQ,'once')}</select><select name="owner" aria-label="Responsabile">${opts(WHO,me)}</select><button class="btn">Aggiungi</button></form>
  ${(()=>{const all=L('obligations').filter(o=>(A.cat==='all'||o.cat===A.cat)&&mine(o.owner,A.who)),op=all.filter(o=>o.status!=='done'),lt=op.filter(o=>o.due&&o.due<t).length,wk=op.filter(o=>o.due>=t&&o.due<=addD(t,7)).length,dn=all.length-op.length;
    return all.length?`<div class="osum"><span class="${lt?'late':''}"><b>${lt}</b> in ritardo</span><span><b>${wk}</b> nei prossimi 7 giorni</span><span><b>${op.length}</b> aperti</span><button class="crumb" data-a="addone" data-v="${A.done?'0':'1'}"><b>${dn}</b> completati ${A.done?'· nascondi':'· mostra'}</button></div>`:''})()}
  <div class="card">${g.map(([l,f])=>{const x=os.filter(f);return x.length?`<h3 class="${l==='In ritardo'?'late':l==='Fatti'?'muted':''}">${l} · ${x.length}</h3><div class="list">${x.map(oblRow).join('')}</div>`:''}).join('')||'<div class="empty">Nessun adempimento. Aggiungi le scadenze ricorrenti (IVA, tassa di soggiorno, Alloggiati, rinnovi CIN…): quando ne segni uno fatto, si crea da solo il successivo.</div>'}</div>`;
}

/* ---------- Revisione settimanale ---------- */
function vReview(){
  const t=today(),week=UI.rvw||defaultReviewWeek(),[ws,we]=weekRange(week),id=reviewIdOf(week),r=G('reviews',id)||{},cur=weekOf(t);
  const inW=d=>d&&String(d).slice(0,10)>=ws&&String(d).slice(0,10)<=we;
  const done=L('tasks').filter(x=>isDone(x)&&inW(x.doneAt));
  const acq=L('properties').filter(p=>inW(p.acquiredAt)),pacq=L('partners').filter(p=>inW(p.acquiredAt));
  const pub=L('contents').filter(c=>c.status==='pubblicato'&&inW(c.pubDate)),obl=L('obligations').filter(o=>inW(o.doneAt));
  const prev=L('reviews').filter(x=>x.id!==id&&x.closed&&String(x.week)<week).sort((a,b)=>String(b.week).localeCompare(String(a.week)))[0];
  const goals=L('goals').filter(g=>g.status!=='reached'&&g.status!=='missed');
  const lateT=L('tasks').filter(x=>!isDone(x)&&x.due&&x.due<t).sort(byDue);
  const lateF=[...L('properties').filter(p=>OPEN_ST.includes(p.stage)&&p.nextDate&&p.nextDate<t).map(p=>['properties',p]),...L('partners').filter(p=>XOPEN.includes(p.stage||'individuato')&&p.nextDate&&p.nextDate<t).map(p=>['partners',p])];
  const lateO=L('obligations').filter(o=>o.status!=='done'&&o.due&&o.due<t);
  const pr=reviewPriorities(r);
  const step=(n,title,body)=>`<div class="card" style="margin-bottom:16px"><h2><span class="av" style="width:26px;height:26px;margin-right:8px;background:var(--amber);color:#1E1A12">${n}</span>${title}</h2>${body}</div>`;
  return `<div class="tabs"><button data-a="gtab" data-v="goals">Obiettivi</button><button data-a="gtab" data-v="review" class="on">Revisione settimanale</button></div>
  <div class="wknav"><button class="btn g" data-a="rvweek" data-v="-1" aria-label="Settimana precedente">‹</button><b>Settimana dal ${fmt(ws)} al ${fmt(we)}</b><button class="btn g" data-a="rvweek" data-v="1" aria-label="Settimana successiva" ${week>=cur?'disabled':''}>›</button>${week===cur?'<span class="tag">in corso</span>':week===prevWeek(cur)?'<span class="tag">appena chiusa</span>':''}</div>
  <p class="muted">Fatela insieme, idealmente il venerdì o il lunedì mattina: bastano 20 minuti.${r.closed?` <b style="color:var(--ok)">Revisione conclusa${r.closedBy?' da '+esc(WHO[r.closedBy]):''}.</b>`:''}</p>
  ${step(1,'Cosa abbiamo chiuso',`<div class="stat" style="margin-bottom:10px"><div><b>${done.length}</b><span class="muted small">Attività fatte</span></div><div><b>${acq.length}</b><span class="muted small">Case acquisite</span></div><div><b>${pacq.length}</b><span class="muted small">Partner acquisiti</span></div><div><b>${pub.length}</b><span class="muted small">Contenuti pubblicati</span></div><div><b>${obl.length}</b><span class="muted small">Adempimenti fatti</span></div></div><div class="list">${done.slice(0,8).map(x=>taskRow(x)).join('')}</div>${done.length>8?`<p class="small muted">…e altre ${done.length-8}.</p>`:''}`)}
  ${step(2,'Obiettivi: cosa è avanzato',`<div class="list">${goals.map(g=>{const v=gval(g),pv=prev&&prev.snap?prev.snap[g.id]:undefined,dl=pv==null?null:v-pv;return `<div class="row" data-open="goals:${esc(g.id)}">${adot(g.category||'generale')}<div class="rt"><span class="n">${esc(g.title)}</span><span class="mt"><span>${esc(v)}${gtarget(g)!=null?' / '+esc(gtarget(g)):''} ${esc(g.unit||'')}</span></span></div><span class="mt">${dl==null?'<span>prima revisione</span>':dl>0?`<span class="tod">+${esc(dl)} dalla scorsa</span>`:dl<0?`<span class="late">${esc(dl)} dalla scorsa</span>`:'<span>fermo</span>'}</span></div>`}).join('')||'<div class="empty">Nessun obiettivo attivo.</div>'}</div>`)}
  ${step(3,'Cosa è rimasto indietro',`${lateT.length?`<h3>Attività in ritardo · ${lateT.length}</h3><div class="list">${lateT.slice(0,10).map(x=>`<div style="display:flex;align-items:center;gap:6px"><div style="flex:1">${taskRow(x)}</div><button class="btn g" data-a="push7" data-id="${esc(x.id)}" title="Sposta di una settimana">+7 gg</button></div>`).join('')}</div>`:''}
   ${lateF.length?`<h3>Follow-up scaduti · ${lateF.length}</h3><div class="list">${lateF.map(([c,p])=>`<div class="row" data-open="${c}:${esc(p.id)}">${adot(c==='properties'?'property':'esperienze')}<div class="rt"><span class="n">${esc(entName(c,p.id))}</span><span class="mt"><span>${esc(p.nextAction||'')}</span></span></div><span class="mt"><span class="late">${rel(p.nextDate)}</span></span>${av(p.owner)}</div>`).join('')}</div>`:''}
   ${lateO.length?`<h3>Adempimenti scaduti · ${lateO.length}</h3><div class="list">${lateO.map(oblRow).join('')}</div>`:''}
   ${!lateT.length&&!lateF.length&&!lateO.length?'<div class="empty">Niente in ritardo. Ottimo.</div>':''}`)}
  ${step(4,'Priorità della prossima settimana',`<p class="muted small">Massimo 3 a testa: compariranno in cima alla Dashboard la settimana prossima.</p><div class="fg">${['T','G'].map(k=>`<div class="fl"><span style="display:flex;align-items:center;gap:6px">${av(k)} ${WHO[k]}</span>${[0,1,2].map(i=>`<input data-rp="${k}" data-i="${i}" id="rp_${k}_${i}" value="${esc((pr[k]||[])[i]||'')}" placeholder="Priorità ${i+1}" aria-label="Priorità ${i+1} di ${WHO[k]}">`).join('')}</div>`).join('')}
   <label class="fl w"><span>Note della settimana (decisioni, problemi, idee)</span><textarea id="rnotes" data-rn="1">${esc(r.notes||'')}</textarea></label></div>
   <div class="dacts" style="justify-content:flex-start"><button class="btn" data-a="closereview">${r.closed?'Aggiorna e salva la fotografia degli obiettivi':'Concludi la revisione'}</button></div>`)}
  ${L('reviews').filter(x=>x.id!==id&&x.closed).length?`<details class="card"><summary style="font-size:15px;color:var(--ink);font-weight:600">Revisioni precedenti</summary>${L('reviews').filter(x=>x.id!==id&&x.closed).sort((a,b)=>String(b.week).localeCompare(String(a.week))).map(x=>`<div class="sec"><h4>Settimana ${esc(String(x.week).split('-W')[1]||x.week)} · ${esc(String(x.week).slice(0,4))}</h4>${x.notes?`<p style="white-space:pre-wrap;margin:4px 0">${esc(x.notes)}</p>`:''}${(xp=>['T','G'].map(k=>xp[k].filter(Boolean).length?`<div class="mt">${av(k)} ${xp[k].filter(Boolean).map(esc).join(' · ')}</div>`:'').join(''))(reviewPriorities(x))}</div>`).join('')}</details>`:''}`;
}


/* F10: elenco proprietari (prima visibili solo dentro la scheda immobile) */
function ownersTable(q){
  const O=L('owners').filter(o=>!q||[o.name,o.phone,o.email,o.notes].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(a.name||'~').localeCompare(String(b.name||'~'),'it'));
  const props=o=>L('properties').filter(p=>p.ownerId===o.id);
  if(!O.length)return `<div class="card"><div class="empty">${q?'Nessun proprietario trovato.':'Nessun proprietario ancora. Si aggiungono dalla scheda di un immobile («+ Nuovo proprietario»).'}</div></div>`;
  return `<div class="tbw"><table class="tb stack"><thead><tr><th>Proprietario</th><th>Telefono</th><th>Email</th><th>Immobili</th></tr></thead><tbody>${O.map(o=>{const ps=props(o);return `<tr data-open="owners:${esc(o.id)}"><td data-l="Proprietario"><b>${esc(o.name||'Senza nome')}</b></td><td data-l="Telefono">${o.phone?`<a class="lnk" href="tel:${esc(o.phone.replace(/[^\d+]/g,''))}">${esc(o.phone)}</a>`:'—'}</td><td data-l="Email">${o.email?`<a class="lnk" href="mailto:${esc(o.email)}">${esc(o.email)}</a>`:'—'}</td><td data-l="Immobili">${ps.map(p=>esc(p.name||'Senza nome')).join(', ')||'<span class="muted">nessuno</span>'}</td></tr>`}).join('')}</tbody></table></div>`;
}
