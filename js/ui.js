'use strict';
/* ---------- identità e stato interfaccia ---------- */
let panel=null;
const UI={fold:ls.get('nidu-fold','0')==='1',dwho:'me',cal:{mode:innerWidth<700?'day':'week',date:today(),areas:new Set(Object.keys(AREA)),who:'all'},
  tsub:'list',tf:{q:'',areas:new Set(),who:'all',status:'open',prio:'',proj:'',group:'due'},
  pview:ls.get('nidu-pview','board'),pf:{q:'',who:'all',arch:false},gsel:'all',gtab:'goals',
  ex:{tab:'partners',view:ls.get('nidu-exview','board'),q:'',who:'all',arch:false,pub:'',cat:''},
  mk:{view:'board',q:'',plat:'',fmt:'',who:'all',date:today()},ad:{cat:'all',who:'all',done:false}};

/* ---------- componenti ---------- */
const av=o=>`<span class="av ${esc(o)}" title="${esc(WHO[o]||'Nessuno')}">${esc(INI[o]||'?')}</span>`;
const adot=a=>`<span class="ad" style="--a:${acol(a)}" title="${esc((AREA[a]||AREA.generale)[0])}"></span>`;
const opts=(o,v,empty)=>(empty!=null?`<option value="">${esc(empty)}</option>`:'')+Object.entries(o).map(([k,l])=>`<option value="${esc(k)}" ${String(v??'')===k?'selected':''}>${esc(l)}</option>`).join('');
const areaOpts=v=>opts(Object.fromEntries(Object.entries(AREA).map(([k,[n]])=>[k,n])),v);
function dueHtml(t){if(!t.due)return'';const s=tState(t);return `<span class="${s==='late'?'late':s==='today'?'tod':''}">${rel(t.due)}${t.time?' '+esc(t.time):''}</span>`}
function taskRow(t,o={}){
  const ss=subs(t.id),sd=ss.filter(isDone).length,nc=notesOf('tasks',t.id).length,b=blocker(t),p=G('projects',t.project),ln=t.linkType&&entName(t.linkType,t.linkId);
  return `<div class="row ${isDone(t)?'done':''}" data-open="tasks:${esc(t.id)}">
  <button class="chk ${isDone(t)?'on':''}" data-a="tt" data-id="${esc(t.id)}" aria-label="${isDone(t)?'Riapri':'Completa'}"></button>
  ${adot(areaOf(t))}<div class="rt"><span class="n">${esc(t.title||'Senza titolo')}</span>
  <span class="mt">${t.status==='doing'?'<span class="tag">In corso</span>':''}${t.status==='waiting'?'<span class="tag">In attesa</span>':''}${ss.length?`<span>${sd}/${ss.length} sott.</span>`:''}${nc?`<span>${nc} note</span>`:''}${b?`<span class="tag warn" title="In attesa di: ${esc(b.title||'')}">Bloccata da «${esc(String(b.title||'attività').slice(0,28))}»</span>`:''}${+t.prio===1&&!isDone(t)?'<span class="tag hi">Alta</span>':''}${ln?`<span>↳ ${esc(ln)}</span>`:''}${o.proj!==false&&p?`<span class="tag">${esc(p.name)}</span>`:''}</span></div>
  <span class="mt">${dueHtml(t)}</span>${av(t.owner)}</div>`;
}
function routineRow(r,showWhen){const st=rstate(r);
  return `<div class="row ${st==='done'?'done':''}" data-a="editroutine" data-id="${esc(r.id)}"><button class="chk sq ${st==='done'?'on':''}" data-a="tr" data-id="${esc(r.id)}" aria-label="Segna fatta per questo periodo"></button>${adot(areaOf(r))}
  <div class="rt"><span class="n">${esc(r.name)}</span><span class="mt">${st==='late'?'<span class="late">Da recuperare</span>':''}${showWhen?`<span>${esc(whenLabel(r))}</span>`:'<span>Routine</span>'}${r.mins?`<span>${esc(r.mins)} min</span>`:''}</span></div>${av(r.owner)}</div>`}
function eventRow(e){return `<div class="row" data-open="events:${esc(e.id)}"><span class="mt" style="width:88px;flex:none;font-weight:600;color:var(--ink)">${e.from?esc(e.from)+(e.to?'–'+esc(e.to):''):'Tutto il giorno'}</span>${adot(areaOf(e))}<div class="rt"><span class="n">${esc(e.title||'Evento')}</span>${e.place?`<span class="mt">${esc(e.place)}</span>`:''}</div>${av(e.owner)}</div>`}
const whoChips=(cur,act)=>`<div class="seg">${[['all','Tutti'],['T','Teo'],['G','Gimmi']].map(([k,l])=>`<button data-a="${act}" data-v="${k}" class="${cur===k?'on':''}">${l}</button>`).join('')}</div>`;
