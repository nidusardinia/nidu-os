'use strict';
/* =========================================================
   DIALOGHI: creazione rapida, routine, progetti, conferme
   ========================================================= */
function dlg(html){const d=$('#dlg');d.innerHTML=html;if(!d.open)d.showModal();const f=d.querySelector('input:not([type=hidden]),textarea');f&&setTimeout(()=>f.focus(),30)}
function quick(pre={}){
  const k=pre.kind||'tasks';
  dlg(`<form class="dlg" id="qcf" method="dialog"><h2>Nuovo</h2><div class="seg" style="margin-bottom:12px">${[['tasks','Attività'],['events','Evento'],['properties','Immobile'],['partners','Partner'],['contents','Contenuto'],['obligations','Scadenza']].map(([v,l])=>`<button type="button" data-a="qkind" data-v="${v}" class="${k===v?'on':''}">${l}</button>`).join('')}</div>
  <input type="hidden" name="kind" value="${k}"><div class="fg" style="margin:0">
  <label class="fl w"><span>${k==='properties'||k==='partners'?'Nome':'Titolo'}</span><input name="title" required placeholder="${({tasks:'es. Chiamare il proprietario',events:'es. Sopralluogo Pula',properties:'es. Trilocale Villasimius',partners:'es. Cantina Su Entu',contents:'es. Reel tramonto Villasimius',obligations:'es. Versamento IVA trimestrale',goals:'es. Acquisire 10 nuovi immobili'})[k]}"></label>
  ${['tasks','events','contents','obligations'].includes(k)?`<label class="fl"><span>${k==='events'?'Data':k==='contents'?'Pubblicazione':'Scadenza'}</span><input type="date" name="date" value="${esc(pre.date||(k==='events'?today():''))}"></label>`:''}
  ${k==='events'?`<label class="fl"><span>Dalle – alle</span><span style="display:flex;gap:6px"><input type="time" name="from" value="${esc(pre.from||'10:00')}"><input type="time" name="to" value="${esc(pre.to||(pre.from?mtt(Math.min(tmin(pre.from)+60,1439)):'11:00'))}"></span></label>`:''}
  ${k==='tasks'&&pre.from?`<label class="fl"><span>Ora</span><input type="time" name="from" value="${esc(pre.from)}"></label>`:''}
  ${k==='properties'?`<label class="fl"><span>Località</span><input name="locality"></label><label class="fl"><span>Fase</span><select name="stage">${opts(STAGE,pre.stage||'nuovo')}</select></label>`:''}
  ${k==='partners'?`<label class="fl"><span>Località</span><input name="locality"></label><label class="fl"><span>Categoria</span><select name="category">${opts(XCAT,'enogastronomia')}</select></label>`:''}
  ${k==='contents'?`<label class="fl"><span>Piattaforma</span><select name="platform">${opts(PLAT,'instagram')}</select></label><label class="fl"><span>Formato</span><select name="format">${opts(CFMT,'reel')}</select></label>`:''}
  ${k==='obligations'?`<label class="fl"><span>Categoria</span><select name="cat">${opts(OCAT,'azienda')}</select></label><label class="fl"><span>Frequenza</span><select name="freq">${opts(OFREQ,'once')}</select></label>`:''}
  ${k==='goals'?`<label class="fl"><span>Orizzonte</span><select name="horizon">${opts(HOR,'breve')}</select></label><label class="fl"><span>Target</span><input type="number" name="target" step="any"></label>`:''}
  <label class="fl"><span>${k==='properties'?'Responsabile':'Chi'}</span><select name="owner">${opts(WHO,me)}</select></label>
  ${['tasks','events','goals'].includes(k)?`<label class="fl"><span>${k==='goals'?'Categoria':'Area'}</span><select name="area">${areaOpts(pre.area||'generale')}</select></label>`:''}</div>
  <div class="dacts"><button type="button" class="btn g" data-a="dclose">Annulla</button><button class="btn g" value="more" name="go">Crea e aggiungi dettagli</button><button class="btn" value="ok" name="go">Crea</button></div></form>`);
}
const FORMS={
  routines:[['name','Routine','text'],['owner','Chi','owner'],['area','Area','area'],['freq','Frequenza','freq'],['when','Quando','number'],['mins','Durata (minuti)','number'],['result','Risultato atteso','text'],['check','Checklist (una voce per riga)','textarea']],
  projects:[['name','Progetto','text'],['owner','Responsabile','owner'],['area','Area','area'],['status','Stato','pstatus'],['start','Inizio','date'],['due','Scadenza','date'],['goal','Obiettivo collegato','goal'],['budget','Budget (€)','number'],['result','Risultato finale atteso','textarea']]};
function formDlg(c,id,day){
  const o=id?G(c,id):{owner:'E',area:'generale',freq:'w',when:1,status:'on'};if(!o)return;
  /* C3: valori all'apertura, per salvare solo i campi cambiati */
  formDlg.init={};FORMS[c].forEach(([k,,t])=>{let v=k==='area'?areaOf(o):o[k];if(t==='number')v=v===''||v==null?'':+v;else if(k==='check')v=Array.isArray(v)?v.map(x=>String(x).trim()).filter(Boolean):String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);else v=String(v??'').trim();formDlg.init[k]=v});
  const rday=day||today(),rlbl=rday===today()?'':' ('+fmt(rday)+')',rdone=id&&c==='routines'&&rDone(o,rday);
  const sel=t=>({owner:WHO,area:AREAO(),freq:FREQ,pstatus:PST,goal:{'':'— Nessuno —',...Object.fromEntries(L('goals').map(g=>[g.id,g.title]))}})[t];
  const f=FORMS[c].map(([k,l,t])=>{const v=k==='area'?areaOf(o):o[k];const s=sel(t);
    const inp=s?`<select name="${k}" id="ff_${k}">${opts(s,v??'')}</select>`:t==='textarea'?`<textarea name="${k}" id="ff_${k}">${esc(Array.isArray(v)?v.join('\n'):v)}</textarea>`:`<input name="${k}" id="ff_${k}" type="${t}" value="${esc(v)}" ${k==='name'?'required':''} ${t==='number'?'step="any"':''}>`;
    return `<label class="fl ${t==='textarea'||k==='name'?'w':''}"><span>${esc(l)}</span>${inp}${k==='when'?'<small class="muted" id="whenhint"></small>':''}</label>`}).join('');
  dlg(`<form class="dlg" id="ff" data-c="${c}" data-id="${esc(id||'')}" method="dialog"><h2>${id?'Modifica':'Nuovo'} ${c==='routines'?'routine':'progetto'}</h2><div class="fg">${f}</div>
   <div class="dacts">${id?`<button type="button" class="btn danger" data-a="del" data-v="${c}" data-id="${esc(id)}">Elimina</button>`:''}${id&&c==='routines'?`<button type="button" class="btn g" data-a="trd" data-id="${esc(id)}" data-day="${esc(rday)}">${rdone?'Segna da fare'+rlbl:'Segna fatta'+(rlbl||' ora')}</button>`:''}<button type="button" class="btn g" data-a="dclose">Annulla</button><button class="btn">Salva</button></div></form>`);
  whenHint();
}
function whenHint(){const f=$('#ff_freq'),h=$('#whenhint');if(f&&h)h.textContent={d:'Non serve per le giornaliere',w:'1 = lunedì … 7 = domenica',m:'Giorno del mese (1–28)',q:'Giorno del primo mese del trimestre',y:'Mese (1–12)'}[f.value]}
function confirmDel(c,id){
  const x=G(c,id);if(!x)return;const nm=entName(c,id)||x.name||'questo elemento';
  let extra='';
  if(c==='projects'){const n=L('tasks').filter(t=>t.project===id).length;extra=n?`<p>Le sue ${n} attività restano, senza progetto.</p>`:''}
  if(c==='tasks'){const n=subs(id).length;extra=n?`<p>Verranno eliminate anche ${n} sottoattività e i commenti.</p>`:''}
  if(c==='properties'){const n=L('tasks').filter(t=>t.linkType==='properties'&&t.linkId===id).length;extra=`<p>Lo storico delle interazioni viene eliminato.${n?` Le ${n} attività collegate restano, scollegate.`:''} Se la trattativa è solo finita male, meglio spostarla in «Persa / archiviata».</p>`}
  if(c==='goals'){const n=L('goals').filter(g=>g.parent===id).length;extra=n?`<p>I ${n} sotto-obiettivi restano, senza obiettivo padre.</p>`:''}
  if(c==='partners'){const n=L('experiences').filter(x=>x.partnerId===id).length;extra=`<p>${n?`Verranno eliminate anche le sue ${n} esperienze e lo storico delle interazioni. `:'Lo storico delle interazioni viene eliminato. '}Se la trattativa è solo finita, meglio spostarlo in «Non concluso / Archiviato».</p>`}
  if(c==='obligations'&&(x.docs||[]).length)extra='<p>I file caricati restano nello spazio dell\'app, ma non saranno più collegati.</p>';
  dlg(`<form class="dlg" method="dialog"><h2>Eliminare «${esc(nm)}»?</h2>${extra}<p class="muted">L'operazione non si può annullare.</p><div class="dacts"><button type="button" class="btn g" data-a="dclose">Annulla</button><button type="button" class="btn" style="background:var(--err)" data-a="delok" data-v="${c}" data-id="${esc(id)}">Elimina</button></div></form>`);
}

/* =========================================================
   RICERCA
   ========================================================= */
function searchRes(q){q=q.trim().toLowerCase();if(!q)return [];const r=[];
  const add=(c,x,name,hint)=>{if(String(name||'').toLowerCase().includes(q)||String(hint||'').toLowerCase().includes(q))r.push([c,x.id,name,LINKT[c]||KIND_LABEL[c]||c])};
  L('properties').forEach(p=>add('properties',p,p.name||'Immobile',[p.locality,propOwner(p)?.name].join(' ')));
  L('tasks').forEach(t=>add('tasks',t,t.title||'Senza titolo',t.notes));
  L('events').forEach(e=>add('events',e,e.title,e.place));
  L('goals').forEach(g=>add('goals',g,g.title,g.metric));
  L('projects').forEach(p=>add('projects',p,p.name,''));
  L('partners').forEach(p=>add('partners',p,p.name||'Partner',[p.locality,p.contact,XCAT[p.category]].join(' ')));
  L('experiences').forEach(x=>add('experiences',x,x.name||'Esperienza',[x.locality,entName('partners',x.partnerId)].join(' ')));
  L('contents').forEach(c=>add('contents',c,c.title||'Contenuto',[c.topic,PLAT[c.platform]].join(' ')));
  L('obligations').forEach(o=>add('obligations',o,o.title||'Adempimento',[o.sub,o.ente].join(' ')));
  L('owners').forEach(o=>{if([o.name,o.phone,o.email].join(' ').toLowerCase().includes(q)){const p=L('properties').find(x=>x.ownerId===o.id);if(p)r.push(['properties',p.id,o.name+' · '+(p.name||''),'Proprietario'])}});
  return r.slice(0,30)}
/* palette comandi (Ctrl K): creazione rapida in linguaggio naturale + navigazione + ricerca */
const CMDS=[['#dashboard','Vai alla Dashboard'],['#calendario','Vai al Calendario'],['#property','Vai a Property'],['#esperienze','Vai a Esperienze'],['#marketing','Vai a Marketing'],['#attivita','Vai ad Attività'],['#amministrazione','Vai ad Amministrazione'],['#obiettivi','Vai a Obiettivi']];
function paintSearch(){const q=$('#sq').value.trim();if(!q){paintSearchOld();return}
  const res=searchRes(q),ql=q.toLowerCase(),pq=parseQuick(q),pv=parsePreview(pq);
  const cmds=CMDS.filter(([,l])=>l.toLowerCase().includes(ql)).slice(0,3);
  /* ordine: «Vai a» (se il testo è il nome di una sezione) → risultati → creazione di qualsiasi elemento.
     Selezione iniziale: la creazione dell'attività solo se il testo contiene comandi (@ ! # date), altrimenti la prima voce. */
  const nm=esc(pq.title||q),when=pq.due?fmtShort(pq.due)+(pq.time?' '+pq.time:''):'';
  const create=`<div class="hd">Crea</div><button class="qa" data-a="qcreate" data-v="${esc(q)}"><span><b>Nuova attività:</b> ${nm}</span><em>${esc(pv.join(' · ')||'Invio per creare')}</em></button>`
   +`<div class="qmore">`+[['events','Evento',when||'oggi'],['properties','Immobile',''],['partners','Partner',''],['contents','Contenuto',when?'programmato':''],['obligations','Adempimento',when?'scadenza':'']]
    .map(([c,l,hint])=>`<button class="qa qx" data-a="qcreateany" data-c="${c}" data-v="${esc(q)}" title="Crea ${l.toLowerCase()}: ${nm}">+ ${l}${hint?` <em>${esc(hint)}</em>`:''}</button>`).join('')+`</div>`;
  let h='';
  if(cmds.length)h+=`<div class="hd">Vai a</div>`+cmds.map(([hh,l])=>`<button data-a="go" data-v="${hh}"><span>${esc(l)}</span></button>`).join('');
  if(res.length)h+=`<div class="hd">Risultati</div>`+res.map(([c,id,n,k])=>`<button ${c==='projects'?`data-a="projtasks" data-id="${esc(id)}"`:`data-open="${c}:${esc(id)}"`}><span>${esc(n)}</span><small>${esc(c==='projects'?'Progetto':k)}</small></button>`).join('');
  h+=create;
  setHTML($('#sres'),h);
  const cmdish=/[@!#]|\b(oggi|domani|dopodomani)\b|\d{1,2}[:.]\d{2}|\d{1,2}\/\d{1,2}/i.test(q);
  const first=cmdish?$('#sres [data-a=qcreate]'):$('#sres button');first&&first.classList.add('sel')}
function paintSearchOld(){const res=searchRes($('#sq').value);$('#sres')._h=null;$('#sres').innerHTML=res.map(([c,id,n,k],i)=>`<button class="${i===0?'sel':''}" ${c==='projects'?`data-a="projtasks" data-id="${esc(id)}"`:`data-open="${c}:${esc(id)}"`}><span>${esc(n)}</span><small>${esc(c==='projects'?'Progetto':k)}</small></button>`).join('')||($('#sq').value?'<div class="empty" style="padding:12px">Nessun risultato.</div>':'<div class="empty" style="padding:12px">Scrivi per cercare in attività, immobili, proprietari, eventi, obiettivi e progetti.</div>')}

