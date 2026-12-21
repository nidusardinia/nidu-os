'use strict';
/* =========================================================
   PANNELLO DI DETTAGLIO
   ========================================================= */
const fI=(k,l,v,t='text',x='')=>`<label class="fl ${x.includes('w')?'w':''}"><span>${esc(l)}${t==='date'&&v?`<b class="dl">${esc(fmtShort(v))}</b>`:''}</span><input data-f="${k}" type="${t}" value="${esc(v??'')}" ${t==='number'?'step="any" data-num="1"':''}></label>`;
const fS=(k,l,v,o,empty,x='')=>`<label class="fl ${x.includes('w')?'w':''}"><span>${esc(l)}</span><select data-f="${k}">${opts(o,v,empty)}</select></label>`;
const fT=(k,l,v,ph='')=>`<label class="fl w"><span>${esc(l)}</span><textarea data-f="${k}" placeholder="${esc(ph)}">${esc(v??'')}</textarea></label>`;
const AREAO=()=>Object.fromEntries(Object.entries(AREA).map(([k,[n]])=>[k,n]));
function notesBlock(c,id,label){const ns=notesOf(c,id);
  return `<div class="sec"><h4>${label}</h4>${ns.map(n=>`<div class="nt">${av(n.by)}<div style="flex:1"><div class="mt"><b style="color:var(--ink)">${esc(WHO[n.by]||'')}</b><span>${esc(NKIND[n.kind]||'Commento')}</span><span>${esc(fmt(String(n.at||n.createdAt||'').slice(0,10)))} ${esc(String(n.time||'').slice(0,5))}</span>${n.by===me&&n.target?`<button class="crumb" style="color:var(--mut);font-weight:500" data-a="delnote" data-id="${esc(n.id)}">elimina</button>`:''}</div><p>${esc(n.text)}</p></div></div>`).join('')||'<div class="empty" style="padding-left:0">Ancora niente.</div>'}
   <form class="nf" data-note="${c}:${esc(id)}">${c==='tasks'?'<input type="hidden" name="kind" value="nota">':`<select name="kind" aria-label="Tipo">${opts(NKIND,'chiamata')}</select>`}<textarea name="text" placeholder="${c==='tasks'?'Scrivi un commento…':'Cosa è successo? (es. chiamato, interessato, richiamare lunedì)'}" aria-label="Testo" required ${c==='tasks'?'style="grid-column:1/3"':''}></textarea><button class="btn">Aggiungi</button></form></div>`}
function linkedTasks(c,id){const ts=L('tasks').filter(t=>t.linkType===c&&t.linkId===id).sort(byDue);
  return `<div class="sec"><h4>Attività collegate</h4><div class="list">${ts.map(t=>taskRow(t)).join('')||'<div class="empty" style="padding-left:0">Nessuna.</div>'}</div><form class="qadd" style="padding:6px 0;margin:0" data-ltask="${c}:${esc(id)}"><input name="title" placeholder="+ Nuova attività collegata" aria-label="Nuova attività collegata" required><input type="date" name="due" aria-label="Scadenza"><button class="btn g">Aggiungi</button></form></div>`}
function pTask(t){
  const ss=subs(t.id),par=G('tasks',t.parent),b=blocker(t),other=t.owner==='T'||t.owner==='G'?t.owner:null;
  const linkOpts=t.linkType?Object.fromEntries(L(t.linkType).map(x=>[x.id,entName(t.linkType,x.id)])):{};
  const wa=other&&other!==me?`https://wa.me/?text=${encodeURIComponent(`Ciao ${WHO[other]}, ti ho assegnato: "${t.title||'attività'}"${t.due?' – scadenza '+fmt(t.due):''}. Trovi tutto su Nidu OS.`)}`:'';
  return `<div class="pbar"><button class="mk ${isDone(t)?'on':''}" data-a="tt" data-id="${esc(t.id)}">${isDone(t)?'✓ Fatta':'Segna come fatta'}</button>${wa?`<a class="mk" style="text-decoration:none;color:inherit" href="${esc(wa)}" target="_blank" rel="noopener">Avvisa ${esc(WHO[other])} su WhatsApp</a>`:''}<button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb">${par?`<button class="crumb" data-open="tasks:${esc(par.id)}">↑ ${esc(par.title||'Attività principale')}</button>`:''}<div class="pkind">Attività</div>
  <textarea class="ptitle" id="ptitle" data-f="title" rows="1" placeholder="Nome dell'attività">${esc(t.title)}</textarea>${b?`<div class="conf">In attesa di: ${esc(b.title)}</div>`:''}
  <div class="fg">${fS('owner','Responsabile',t.owner,WHO)}${fS('status','Stato',t.status||'todo',TST)}${fI('due','Scadenza',t.due,'date')}${fI('time','Ora (facoltativa)',t.time,'time')}
  ${fS('area','Area',areaOf(t),AREAO())}${fS('prio','Priorità',t.prio||2,PRIO)}
  ${par?'':fS('project','Progetto',t.project,Object.fromEntries(L('projects').map(p=>[p.id,p.name])),'— Nessuno —')}
  ${par?'':fS('linkType','Collegata a',t.linkType,LINKT,'— Niente —')}${t.linkType&&!par?fS('linkId',LINKT[t.linkType]||'Elemento',t.linkId,linkOpts,'— Scegli —'):''}
  ${par?'':fS('blocked','Bloccata da',t.blocked,Object.fromEntries(L('tasks').filter(x=>x.id!==t.id&&!isDone(x)&&!x.parent&&(!t.project||x.project===t.project)).map(x=>[x.id,x.title||'Senza titolo'])),'— Nessuna —')}
  ${fT('notes','Descrizione',t.notes,'Dettagli, link, contatti…')}</div>
  <div class="sec"><h4>Sottoattività ${ss.length?`<span class="muted small">${ss.filter(isDone).length}/${ss.length}</span>`:''}</h4><div class="list">${ss.map(s=>taskRow(s,{proj:false})).join('')}</div><form class="qadd" style="padding:6px 0;margin:0" data-sub="${esc(t.id)}"><input name="title" placeholder="+ Aggiungi sottoattività" aria-label="Nuova sottoattività" required></form></div>
  ${notesBlock('tasks',t.id,'Commenti')}
  <div class="sec small muted">Creata ${t.createdAt?'il '+fmt(String(t.createdAt).slice(0,10)):''}${t.createdBy?' da '+esc(WHO[t.createdBy]):''}</div>
  <button class="btn danger" data-a="del" data-v="tasks" data-id="${esc(t.id)}">Elimina attività</button></div>`}
function pEvent(e){
  return `<div class="pbar"><span class="pkind">Evento · non compare tra le attività da completare</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="title" rows="1" placeholder="Titolo dell'evento">${esc(e.title)}</textarea>
  <div class="fg">${fI('date','Data',e.date,'date')}${fS('owner','Chi partecipa',e.owner,WHO)}${fI('from','Inizio',e.from,'time')}${fI('to','Fine',e.to,'time')}
  ${fS('area','Area',areaOf(e),AREAO())}${fI('place','Luogo',e.place)}
  ${fS('linkType','Collegato a',e.linkType,{properties:'Immobile / trattativa',partners:'Partner'},'— Niente —')}${e.linkType?fS('linkId',LINKT[e.linkType]||'Elemento',e.linkId,Object.fromEntries(L(e.linkType).map(p=>[p.id,entName(e.linkType,p.id)])),'— Scegli —'):''}
  ${fT('notes','Note',e.notes)}</div>
  ${e.linkType&&G(e.linkType,e.linkId)?`<button class="crumb" data-open="${esc(e.linkType)}:${esc(e.linkId)}">Apri ${esc(entName(e.linkType,e.linkId))} →</button>`:''}
  <div class="sec"></div><button class="btn danger" data-a="del" data-v="events" data-id="${esc(e.id)}">Elimina evento</button></div>`}
function pProperty(p){
  const o=propOwner(p),others=o?L('properties').filter(x=>x.ownerId===o.id&&x.id!==p.id):[];
  const evs=L('events').filter(e=>e.linkType==='properties'&&e.linkId===p.id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const photo=safeUrl(p.link);
  return `<div class="pbar"><span class="pkind">Immobile · CRM Property</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="name" rows="1" placeholder="Nome identificativo (es. Bilocale Marina)">${esc(p.name)}</textarea>
  <div class="fg">${fS('stage','Fase della trattativa',p.stage||'nuovo',STAGE)}${fS('owner','Responsabile commerciale',p.owner,WHO,'— Nessuno —')}
  ${p.stage==='persa'?fI('lostReason','Motivo della perdita',p.lostReason,'text','w'):''}</div>
  <div class="sec"><h4>Follow-up</h4><div class="fg">${fI('nextAction','Prossima azione',p.nextAction)}${fI('nextDate','Data prossimo contatto',p.nextDate,'date')}</div></div>
  <div class="sec"><h4>Immobile</h4><div class="fg">${fS('type','Tipologia',p.type,PTYPE,'—')}${fI('locality','Località',p.locality)}${fI('address','Indirizzo',p.address)}${fI('province','Provincia',p.province)}${fI('rooms','Camere',p.rooms,'number')}${fI('beds','Posti letto',p.beds,'number')}${fT('desc','Descrizione',p.desc)}${fI('link','Link a foto e documenti (https://…)',p.link,'url','w')}</div>${photo?`<a class="lnk" href="${esc(photo)}" target="_blank" rel="noopener">Apri foto e documenti ↗</a>`:''}</div>
  <div class="sec"><h4>Proprietario</h4>${o?`<div class="fg"><label class="fl"><span>Nome e cognome</span><input data-of="name" value="${esc(o.name)}"></label><label class="fl"><span>Telefono</span><input data-of="phone" type="tel" value="${esc(o.phone)}"></label><label class="fl w"><span>Email</span><input data-of="email" type="email" value="${esc(o.email)}"></label></div>
   ${others.length?`<div class="mt">Altri immobili di questo proprietario: ${others.map(x=>`<button class="crumb" data-open="properties:${esc(x.id)}">${esc(x.name||'Senza nome')}</button>`).join(' ')}</div>`:''}
   <div class="mt" style="margin-top:6px">${o.phone?`<a class="crumb" href="tel:${esc(String(o.phone).replace(/[^\d+]/g,''))}">Chiama ${esc(o.phone)}</a>`:''}${o.email?`<a class="crumb" href="mailto:${esc(o.email)}">Scrivi email</a>`:''}<button class="crumb" data-open="owners:${esc(o.id)}">Scheda proprietario ›</button><button class="crumb" style="color:var(--mut);font-weight:500" data-a="unowner">Scollega proprietario</button></div>`
   :`<div class="fg"><label class="fl"><span>Proprietario già presente</span><select data-a="pickowner">${opts(Object.fromEntries(L('owners').map(x=>[x.id,x.name||'Senza nome'])),'','— Scegli —')}</select></label><label class="fl" style="align-self:end"><button class="btn g" data-a="newowner">+ Nuovo proprietario</button></label></div>`}</div>
  <div class="sec"><h4>Informazioni commerciali</h4><div class="fg">${fS('channel','Canale di provenienza',p.channel,CHANNEL,'—')}${fS('collab','Collaborazione',p.collab,COLLAB,'—')}${p.collab==='pm'?fI('pmName','Property Manager partner',p.pmName):''}${fI('commission','Commissione concordata (%)',p.commission,'number')}${fI('value','Valore potenziale (€ / anno)',p.value,'number')}${fI('firstContact','Data primo contatto',p.firstContact,'date')}${p.acquiredAt?`<div class="fl"><span>Acquisita il</span><div>${fmt(p.acquiredAt)}</div></div>`:''}</div></div>
  ${notesBlock('properties',p.id,'Storico interazioni')}
  ${linkedTasks('properties',p.id)}
  ${linkedEvents('properties',p.id)}${linkedContents('properties',p.id)}
  <div class="sec"></div><button class="btn danger" data-a="del" data-v="properties" data-id="${esc(p.id)}">Elimina immobile</button></div>`}
function pGoal(g){
  const h=horOf(g),src=g.source||'manual',lt=L('tasks').filter(t=>t.linkType==='goals'&&t.linkId===g.id),kids=L('goals').filter(x=>x.parent===g.id);
  return `<div class="pbar"><span class="pkind">Obiettivo</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="title" rows="1" placeholder="Obiettivo (es. Acquisire 10 nuovi immobili)">${esc(g.title)}</textarea>
  <div class="fg">${fS('horizon','Orizzonte',h,HOR)}${fS('period','Periodo',g.period,Object.fromEntries(PERIOD[h].map(x=>[x,x])),'—')}${fS('category','Categoria',g.category||'generale',AREAO())}${fS('owner','Responsabile',g.owner,WHO)}
  ${fI('start','Inizio',g.start,'date')}${fI('due','Scadenza',g.due,'date')}${fS('status','Stato',g.status||'active',GST)}${fS('parent','Sotto-obiettivo di',g.parent,Object.fromEntries(L('goals').filter(x=>x.id!==g.id&&x.parent!==g.id).map(x=>[x.id,x.title])),'— Nessuno —')}
  ${fT('why','Descrizione / perché conta',g.why)}</div>
  <div class="sec"><h4>Misura</h4><div class="fg">${fS('source','Come si misura',src,GSRC,null,'w')}
  ${['prop_acquired','partners_acquired','contents_published'].includes(src)?fI('from','Conta dal',g.from,'date'):''}
  ${fI('metric','Indicatore',g.metric)}${fI('unit','Unità',g.unit)}${fI('initial','Valore iniziale',g.initial,'number')}${fI('target','Valore target',g.target,'number')}
  ${src==='manual'?fI('current','Valore attuale',g.current,'number'):`<div class="fl"><span>Valore attuale (automatico)</span><div class="big" style="font-size:22px">${esc(gval(g))}</div></div>`}</div>
  ${src==='manual'&&/fatturato|ricav/i.test(g.title+' '+(g.metric||''))?'<p class="small muted">Il fatturato non passa da Nidu OS: aggiornalo a mano ogni mese.</p>':''}
  ${src!=='manual'?'<p class="small muted">Si aggiorna da solo dai dati di Nidu OS: non serve modificarlo a mano.</p>':''}</div>
  ${kids.length?`<div class="sec"><h4>Sotto-obiettivi</h4><div class="list">${kids.map(goalMini).join('')}</div></div>`:''}
  ${linkedTasks('goals',g.id)}
  <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:18px"><input type="checkbox" data-a="pin2" ${g.pinned?'checked':''} style="width:18px;min-height:18px"> Prioritario: mostra nella Dashboard</label>
  <div class="sec"></div><button class="btn danger" data-a="del" data-v="goals" data-id="${esc(g.id)}">Elimina obiettivo</button></div>`}
function renderPanel(force){
  const pn=$('#panel');if(!panel){pn.classList.remove('open');return}
  const x=G(panel.c,panel.id);if(!x){if(panel.wasLoaded){panel=null;pn.classList.remove('open');toast('Elemento eliminato')}return}
  panel.wasLoaded=true;
  const a=document.activeElement;if(!force&&(ptr||(pn.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))){panel.stale=true;return}
  const st=pn.scrollTop;
  const conf=panel.conflict?`<div class="conf" style="margin:10px 20px 0">${esc(WHO[panel.conflict]||'Il socio')} ha appena modificato questa scheda: vedi la versione aggiornata.</div>`:'';
  const ph=safeRender(()=>({owners:pOwner,tasks:pTask,events:pEvent,properties:pProperty,goals:pGoal,partners:pPartner,experiences:pExperience,contents:pContent,obligations:pObligation}[panel.c]||(()=>''))(x).replace('</div>\n  <div class="pb">',`</div>${conf}\n  <div class="pb">`),'la scheda');
  const ph2=ph.replace(/(<textarea[^>]*id="ptitle"[^>]*>[\s\S]*?<\/textarea>)/,m=>m+panelSummary(panel.c,x));
  const keep=draftSnapshot(pn);
  if(!setHTML(pn,ph2,force)){panel.stale=false;return}
  draftRestore(pn,keep);
  decoratePanel(pn);
  pn.scrollTop=st;panel.stale=false;fitTitle();a11y(pn);
}
function fitTitle(){const t=$('#ptitle');if(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}}
/* C1: salva il campo in modifica prima di cambiare o chiudere la scheda */
function blurPanelField(){const a=document.activeElement;if(a&&a!==document.body&&$('#panel').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))a.blur()}
function openP(c,id,focus){blurPanelField();if(panel&&panel.id!==id)cleanupEmpty();panel={c,id,openedAt:nowISO(),conflict:null};renderPanel(true);$('#panel').classList.add('open');if(focus)setTimeout(()=>{const t=$('#ptitle');t&&t.focus()},80)}
/* F5: una scheda creata da me e lasciata vuota viene tolta quando chiudo il pannello */
function cleanupEmpty(){if(!panel||!live())return;const x=G(panel.c,panel.id);if(x&&createdHere.has(panel.c+'/'+panel.id)&&isEmptyNew(panel.c,x))remove(panel.c,panel.id)}
function closeP(){blurPanelField();cleanupEmpty();panel=null;$('#panel').classList.remove('open')}

/* ---------- pannelli nuovi ---------- */
function followAndOwner(x,stages,stageLbl,lost){
  return `<div class="fg">${fS('stage',stageLbl,x.stage||stages[0][0],Object.fromEntries(stages))}${fS('owner','Responsabile',x.owner,WHO,'— Nessuno —')}${(x.stage===lost)?fI('lostReason','Motivo',x.lostReason,'text','w'):''}</div>
  <div class="sec"><h4>Follow-up</h4><div class="fg">${fI('nextAction','Prossima azione',x.nextAction)}${fI('nextDate','Data prossimo contatto',x.nextDate,'date')}</div></div>`}
function linkedEvents(c,id){const evs=L('events').filter(e=>e.linkType===c&&e.linkId===id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  return `<div class="sec"><h4>Eventi collegati</h4><div class="list">${evs.map(e=>`<div class="row" data-open="events:${esc(e.id)}"><span class="mt" style="width:80px">${fmt(e.date)}</span><div class="rt"><span class="n">${esc(e.title)}</span></div></div>`).join('')||'<div class="empty" style="padding-left:0">Nessuno.</div>'}</div><button class="btn g" data-a="linkevent" data-c="${c}" data-id="${esc(id)}">+ Fissa un appuntamento</button></div>`}
function linkedContents(c,id){const cs=L('contents').filter(x=>x.linkType===c&&x.linkId===id);
  return `<div class="sec"><h4>Contenuti marketing collegati</h4><div class="list">${cs.map(x=>`<div class="row" data-open="contents:${esc(x.id)}">${adot('marketing')}<div class="rt"><span class="n">${esc(x.title||'Contenuto')}</span><span class="mt"><span>${esc(CST[x.status]||'')}</span>${x.pubDate?`<span>${fmt(x.pubDate)}</span>`:''}</span></div></div>`).join('')||'<div class="empty" style="padding-left:0">Nessuno.</div>'}</div><button class="btn g" data-a="linkcontent" data-c="${c}" data-id="${esc(id)}">+ Crea un contenuto su questo</button></div>`}
function pPartner(p){
  const xs=L('experiences').filter(x=>x.partnerId===p.id);
  return `<div class="pbar"><span class="pkind">Partner · CRM Esperienze</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="name" rows="1" placeholder="Nome dell'attività (es. Cantina Su Entu)">${esc(p.name)}</textarea>
  ${followAndOwner(p,XSTAGES,'Fase della trattativa','archiviato')}
  <div class="sec"><h4>Esperienze di questo partner <span class="muted small">${xs.length}</span></h4><div class="list">${xs.map(x=>`<div class="row" data-open="experiences:${esc(x.id)}">${adot('esperienze')}<div class="rt"><span class="n">${esc(x.name||'Senza nome')}</span><span class="mt">${x.duration?`<span>${esc(x.duration)}</span>`:''}${x.price!==''&&x.price!=null?`<span>${esc(x.price)} €</span>`:''}<span>${esc(XPUB[x.pubStatus]||'Bozza')}</span></span></div></div>`).join('')||'<div class="empty" style="padding-left:0">Nessuna esperienza ancora.</div>'}</div><button class="btn g" data-a="new_experiences" data-v="${esc(p.id)}">+ Aggiungi esperienza</button></div>
  <div class="sec"><h4>Partner</h4><div class="fg">${fI('contact','Referente',p.contact)}${fI('phone','Telefono',p.phone,'tel')}${fI('email','Email',p.email,'email')}${fI('locality','Località',p.locality)}${fI('website','Sito web (https://…)',p.website,'url')}${fI('instagram','Instagram',p.instagram)}${fS('category','Categoria',p.category,XCAT,'—')}${fS('channel','Canale di acquisizione',p.channel,CHANNEL,'—')}${fT('desc','Descrizione',p.desc)}</div>${safeUrl(p.website)?`<a class="lnk" href="${esc(safeUrl(p.website))}" target="_blank" rel="noopener">Apri il sito ↗</a>`:''}</div>
  <div class="sec"><h4>Informazioni commerciali</h4><div class="fg">${fS('collab','Tipologia collaborazione',p.collab,XCOLLAB,'—')}${fI('commission','Commissione Nidu (%)',p.commission,'number')}${fI('acquiredAt','Data acquisizione',p.acquiredAt,'date')}${fT('conditions','Condizioni economiche',p.conditions,'Prezzi netti, pagamenti, cancellazioni…')}</div></div>
  ${notesBlock('partners',p.id,'Storico interazioni')}${linkedTasks('partners',p.id)}${linkedEvents('partners',p.id)}${linkedContents('partners',p.id)}
  <div class="sec"></div><button class="btn danger" data-a="del" data-v="partners" data-id="${esc(p.id)}">Elimina partner</button></div>`}
function pExperience(x){
  const p=G('partners',x.partnerId);
  return `<div class="pbar"><span class="pkind">Esperienza</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb">${p?`<button class="crumb" data-open="partners:${esc(p.id)}">↑ ${esc(p.name||'Partner')}</button>`:''}<textarea class="ptitle" id="ptitle" data-f="name" rows="1" placeholder="Nome dell'esperienza (es. Degustazione in cantina)">${esc(x.name)}</textarea>
  <div class="fg">${fS('partnerId','Partner',x.partnerId,Object.fromEntries(L('partners').map(z=>[z.id,z.name||'Senza nome'])),'— Scegli —')}${fS('pubStatus','Stato di pubblicazione',x.pubStatus||'bozza',XPUB)}${fS('category','Categoria',x.category,XCAT,'—')}${fI('locality','Località',x.locality)}${fI('duration','Durata (es. 2 ore)',x.duration)}${fI('price','Prezzo a persona (€)',x.price,'number')}${fI('capacity','Capacità (persone)',x.capacity,'number')}${fS('booking','Modalità di prenotazione',x.booking,XBOOK,'—')}${fT('desc','Descrizione',x.desc)}</div>
  ${linkedContents('experiences',x.id)}${linkedTasks('experiences',x.id)}
  <div class="sec"></div><button class="btn danger" data-a="del" data-v="experiences" data-id="${esc(x.id)}">Elimina esperienza</button></div>`}
function pContent(c){
  const lt={properties:'Immobile',partners:'Partner',experiences:'Esperienza'};
  return `<div class="pbar"><span class="pkind">Contenuto · Marketing</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="title" rows="1" placeholder="Titolo del contenuto">${esc(c.title)}</textarea>
  <div class="fg">${fS('status','Stato',c.status||'idea',CST)}${fS('owner','Responsabile',c.owner,WHO)}${fS('platform','Piattaforma',c.platform,PLAT,'—')}${fS('format','Formato',c.format,CFMT,'—')}${fI('topic','Argomento',c.topic)}${fI('goal','Obiettivo del contenuto',c.goal)}${fI('prodDate','Data di produzione',c.prodDate,'date')}${fI('pubDate','Data di pubblicazione',c.pubDate,'date')}${fI('pubTime','Ora di pubblicazione',c.pubTime,'time')}
  ${fS('linkType','Collegato a',c.linkType,lt,'— Niente —')}${c.linkType?fS('linkId',lt[c.linkType]||'Elemento',c.linkId,Object.fromEntries(L(c.linkType).map(z=>[z.id,entName(c.linkType,z.id)])),'— Scegli —'):''}
  <label class="fl w"><span>Copy (testo del post)</span><textarea data-f="copy" style="min-height:150px">${esc(c.copy||'')}</textarea></label>
  ${fI('files','Link a materiali e file (https://…)',c.files,'url','w')}${fT('notes','Note',c.notes)}</div>
  ${safeUrl(c.files)?`<a class="lnk" href="${esc(safeUrl(c.files))}" target="_blank" rel="noopener">Apri i materiali ↗</a>`:''}
  ${c.linkType&&G(c.linkType,c.linkId)?`<div style="margin-top:8px"><button class="crumb" data-open="${esc(c.linkType)}:${esc(c.linkId)}">Apri ${esc(entName(c.linkType,c.linkId))} →</button></div>`:''}
  ${linkedTasks('contents',c.id)}<div class="sec"></div><button class="btn danger" data-a="del" data-v="contents" data-id="${esc(c.id)}">Elimina contenuto</button></div>`}
function pObligation(o){
  const cat=o.cat||'azienda',docs=attachmentsOf(o);
  return `<div class="pbar"><button class="mk ${o.status==='done'?'on':''}" data-a="to" data-id="${esc(o.id)}">${o.status==='done'?'✓ Fatto':'Segna come fatto'}</button><span class="pkind">Adempimento</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="title" rows="1" placeholder="Adempimento (es. Versamento IVA trimestrale)">${esc(o.title)}</textarea>
  <div class="fg">${fS('cat','Categoria',cat,OCAT)}${fS('sub','Tipo',o.sub,Object.fromEntries(OSUB[cat].map(x=>[x,x])),'—')}${fI('due','Scadenza',o.due,'date')}${fS('freq','Frequenza',o.freq||'once',OFREQ)}${fS('owner','Responsabile',o.owner,WHO)}${fS('status','Stato',o.status||'todo',OST)}${fS('propertyId','Immobile collegato',o.propertyId,Object.fromEntries(L('properties').map(p=>[p.id,p.name||'Senza nome'])),'— Nessuno —')}${fI('ente','Ente di riferimento',o.ente)}${fT('notes','Note',o.notes,'Portale, credenziali (non scrivere password), importi…')}</div>
  ${OSTEP[o.freq]?`<p class="small muted">Quando lo segni fatto, Nidu OS crea da solo la scadenza successiva (${esc(OFREQ[o.freq].toLowerCase())}).</p>`:''}
  <div class="sec"><h4>Documenti</h4><div class="list">${docs.map(d=>{const bid=d.kind==='att'?d.assetId:d.id,u=bid?blobUrl(bid):safeUrl(d.url);return `<div class="row" style="cursor:default"><div class="rt">${u?`<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener">${esc(d.name||'Documento')}</a>`:esc(d.name||'Documento')}<span class="mt">${bid?'<span>File caricato</span>':'<span>Link</span>'}${d.createdBy?`<span>${esc(WHO[d.createdBy]||'')}</span>`:''}</span></div><button class="crumb" style="color:var(--mut);font-weight:500" data-a="deldoc" data-v="${d.kind==='att'?'a:'+esc(d.id):'l:'+d.i}">rimuovi</button></div>`}).join('')||'<div class="empty" style="padding-left:0">Nessun documento.</div>'}</div>
  <div class="fg">${assets?`<label class="fl"><span>Carica un file (PDF, immagine…)</span><input type="file" id="docup" accept="application/pdf,image/*,text/plain,text/csv"></label>`:'<p class="small muted">Il caricamento dei file è disponibile solo per chi ha i permessi di modifica dell\'app.</p>'}<form class="fl" data-doclink="1"><span>Oppure aggiungi un link (Drive, PEC…)</span><span style="display:flex;gap:6px"><input name="url" type="url" placeholder="https://…" required aria-label="Link"><button class="btn g">Aggiungi</button></span></form></div></div>
  ${linkedTasks('obligations',o.id)}<div class="sec"></div><button class="btn danger" data-a="del" data-v="obligations" data-id="${esc(o.id)}">Elimina adempimento</button></div>`}


function pOwner(o){
  const ps=L('properties').filter(p=>p.ownerId===o.id);
  return `<div class="pbar"><span class="pkind">Proprietario</span><button class="x" data-a="close" aria-label="Chiudi">×</button></div>
  <div class="pb"><textarea class="ptitle" id="ptitle" data-f="name" rows="1" placeholder="Nome e cognome">${esc(o.name)}</textarea>
  <div class="fg">${fI('phone','Telefono',o.phone,'tel')}${fI('email','Email',o.email,'email')}${fT('notes','Note',o.notes,'Preferenze, come contattarlo, accordi…')}</div>
  <div class="sec"><h4>Immobili · ${ps.length}</h4><div class="list">${ps.map(p=>`<div class="row" data-open="properties:${esc(p.id)}">${adot('property')}<div class="rt"><span class="n">${esc(p.name||'Senza nome')}</span><span class="mt"><span>${esc(STAGE[p.stage]||'')}</span>${p.locality?`<span>${esc(p.locality)}</span>`:''}</span></div></div>`).join('')||'<div class="empty" style="padding-left:0">Nessun immobile collegato.</div>'}</div></div>
  <div class="sec"></div>${ps.length?'<p class="small muted">Per eliminarlo, scollegalo prima dai suoi immobili.</p>':`<button class="btn danger" data-a="del" data-v="owners" data-id="${esc(o.id)}">Elimina proprietario</button>`}</div>`}

/* ---------- riga di stato sotto il titolo: stato, data principale, responsabile, area (sola lettura, i campi restano sotto) ---------- */
function panelSummary(c,x){
  const st={tasks:TST[x.status||'todo'],properties:STAGE[x.stage],partners:XSTAGE[x.stage||'individuato'],experiences:XPUB[x.pubStatus],contents:CST[x.status],obligations:OST[x.status||'todo'],goals:GST[x.status||'active']}[c];
  const dk={tasks:'due',events:'date',properties:'nextDate',partners:'nextDate',contents:'pubDate',obligations:'due',goals:'due'}[c],dv=dk&&x[dk];
  const dl={properties:'Prossimo contatto',partners:'Prossimo contatto',contents:'Pubblicazione',events:'Data'}[c]||'Scadenza';
  const late=dv&&dv<today()&&!(c==='tasks'&&isDone(x))&&!(c==='obligations'&&x.status==='done');
  const area=c==='tasks'||c==='goals'?areaOf(x):{properties:'property',partners:'esperienze',experiences:'esperienze',contents:'marketing',obligations:'amministrazione'}[c];
  const parts=[st?`<span class="bdg">${esc(st)}</span>`:'',dv?`<span class="bdg ${late?'late':''}" title="${dl}">${esc(dl)}: ${esc(rel(dv))}${c==='events'&&x.from?' · '+esc(x.from)+(x.to?'–'+esc(x.to):''):''}</span>`:'',area&&AREA[area]?`<span class="bdg">${adot(area)}${esc(AREA[area][0])}</span>`:'',x.owner?`<span class="bdg">${av(x.owner)}${esc(WHO[x.owner]||'')}</span>`:''].filter(Boolean);
  return parts.length?`<div class="psum">${parts.join('')}</div>`:'';
}
/* sezioni del pannello richiudibili: lo stato resta finché l'app è aperta */
const PCLOSED=new Set();
/* collegamenti tra moduli: accanto a ogni campo che punta a un'altra scheda, «Apri ›» la apre in un clic */
const RELF={project:'projects',partnerId:'partners',propertyId:'properties',parent:'tasks',blocked:'tasks'};
function decoratePanel(pn){
  $$('select[data-f]',pn).forEach(sel=>{const f=sel.dataset.f,x=G(panel.c,panel.id)||{};const c=f==='linkId'?x.linkType:RELF[f];if(!c||!sel.value||!G(c,sel.value))return;
    const lab=sel.closest('label');if(!lab||lab.querySelector('.relopen'))return;const sp=lab.querySelector('span');if(!sp)return;
    const btn=document.createElement('button');btn.type='button';btn.className='relopen';btn.textContent='Apri ›';
    if(c==='projects'){btn.dataset.a='editproject';btn.dataset.id=sel.value}else btn.dataset.open=c+':'+sel.value;
    btn.setAttribute('aria-label','Apri '+(LINKT[c]||KIND_LABEL[c]||'scheda collegata'));sp.appendChild(btn)});
  $$('.sec',pn).forEach(sec=>{const h=sec.querySelector(':scope>h4');if(!h)return;const key=panel.c+':'+h.textContent.replace(/[·\d]+/g,'').trim();
    h.setAttribute('role','button');h.tabIndex=0;h.dataset.sec=key;const closed=PCLOSED.has(key);sec.classList.toggle('closed',closed);h.setAttribute('aria-expanded',String(!closed))});
}

/* testo scritto nei moduli della scheda non ancora inviati (nota, sottoattività, link, attività collegata):
   sopravvive a qualsiasi ridisegno, insieme al cursore */
function formKey(el){const f=el.form;if(!f)return '';const d=Object.entries(f.dataset).map(([k,v])=>k+'='+v).join('&');return d?d+'|'+(el.name||''):''}
function draftSnapshot(pn){const out={},a=document.activeElement;
  $$('form [name]',pn).forEach(el=>{if(el.type==='hidden'||el.type==='file'||el.dataset.f)return;const k=formKey(el);if(!k)return;
    if(el.value&&el.tagName!=='SELECT')out[k]={v:el.value};else if(el.tagName==='SELECT'&&el.value)out[k]={v:el.value,sel:1};
    if(el===a){out[k]=out[k]||{v:el.value};out[k].focus=1;try{out[k].ss=[el.selectionStart,el.selectionEnd]}catch(e){}}});
  return out}
function draftRestore(pn,keep){for(const el of $$('form [name]',pn)){const k=formKey(el),d=k&&keep[k];if(!d)continue;
  if(d.v!=null&&el.value!==d.v)el.value=d.v;if(d.focus){el.focus({preventScroll:true});if(d.ss)try{el.setSelectionRange(d.ss[0],d.ss[1])}catch(e){}}}}
