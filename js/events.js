'use strict';
/* =========================================================
   EVENTI
   ========================================================= */
/* =========================================================
   AZIONI: registro per nome (data-a="nome"). Le azioni nuove si aggiungono qui;
   quelle storiche sono nello switch più sotto e vengono spostate qui un po' alla volta.
   ========================================================= */
const ACT={
  rvweek:({v})=>{const w=UI.rvw||defaultReviewWeek(),n=+v>0?nextWeek(w):prevWeek(w);if(n<=weekOf(today()))UI.rvw=n;paint(true)},
  iam:({v})=>{setIdentity(v);paint(true)},
  iamreset:()=>{setIdentity('');paint(true)},
  qcreate:({v})=>{const p=parseQuick(v);if(!p.title)return;const id=create('tasks',{title:p.title,due:p.due||'',time:p.time||'',owner:p.owner||me,area:p.area||'generale',prio:p.prio||2,status:'todo'});if(id){$('#sd').close();toast('Attività creata'+(p.due?' per '+rel(p.due):''),'Apri');lastUndo={fn:()=>openP('tasks',id),until:Date.now()+6500,open:true}}},
  qcreateany:({b,v})=>{const c=b.dataset.c,p=parseQuick(v),t=p.title||v,o=p.owner||me;let id=null;
    if(c==='events'){const f=p.time||'10:00',m=tmin(f);id=create('events',{title:t,date:p.due||today(),from:f,to:mtt(Math.min(m+60,1439)),owner:o,area:p.area||'generale'})}
    else if(c==='properties')id=create('properties',{name:t,stage:'nuovo',owner:o,firstContact:today()});
    else if(c==='partners')id=create('partners',{name:t,stage:'individuato',owner:o});
    else if(c==='contents')id=create('contents',{title:t,pubDate:p.due||'',pubTime:p.time||'',platform:'instagram',status:p.due?'programmato':'idea',owner:o});
    else if(c==='obligations')id=create('obligations',{title:t,due:p.due||'',cat:'azienda',freq:'once',owner:o,status:'todo',docs:[]});
    if(id){$('#sd').close();openP(c,id)}},
  go:({v})=>{$('#sd').close();location.hash=v},
  expub:({v})=>{UI.ex.pub=v;paint(true)},
  /* obiettivi ↔ attività in un clic: crea un'attività già collegata all'obiettivo e apre la scheda */
  goaltask:({id,e})=>{e.stopPropagation();const g=G('goals',id);if(!g)return;const nid=create('tasks',{title:'',status:'todo',prio:2,owner:g.owner&&g.owner!=='E'?g.owner:me,area:AREA[g.category]?g.category:'generale',linkType:'goals',linkId:id,due:''});nid&&openP('tasks',nid,true)},
  projtasksgoal:({id,e})=>{e.stopPropagation();openP('goals',id)},
  dtab:({v})=>{UI.dtab=v;paint(true)},
  undo:()=>{runUndo();$('#toast').classList.remove('on')},
  fold:()=>{UI.fold=!UI.fold;ls.set('nidu-fold',UI.fold?'1':'0');paintNav()},
  /* telefono: menu con tutte le sezioni, raggruppate come nella barra laterale */
  mmenu:()=>{const r=route();dlg(`<div class="mmenu"><h3 class="dt">Sezioni</h3>${NAV.map(([g,items])=>`<div class="grp">${g}</div>`+items.map(([h,l,ic])=>`<a href="#${h}" data-a="mgo" data-v="${h}" class="${r===h?'on':''}">${ICON[ic]}<span>${l}</span>${navBadge(h)}</a>`).join('')).join('')}<div class="mfoot"><div class="ident">${$('#ident-m').innerHTML}</div>${window.__niduLogout?'<div class="macct"><button type="button" onclick="window.__niduExport()">Scarica una copia dei dati</button><button type="button" onclick="window.__niduLogout()">Esci</button></div>':''}</div></div>`)},
  mgo:({v,e})=>{e.preventDefault();$('#dlg').close();location.hash=v},
};
/* un doppio tocco veloce non deve creare due schede o annullare una spunta */
const ONCE=new Set(['newprop','newowner','qcontent','tt','tr','trd','nextstage','delok','closereview','qcreate','addone']);
let lastTap={k:'',t:0};
document.addEventListener('click',e=>{
  if(e.target.closest('summary'))return;
  {const h=e.target.closest('#panel .sec>h4[data-sec]');if(h&&!e.target.closest('button,a,input,select')){const k=h.dataset.sec;PCLOSED.has(k)?PCLOSED.delete(k):PCLOSED.add(k);decoratePanel($('#panel'));return}}
  const b=e.target.closest('[data-a],[data-open]');if(!b)return;
  if(b.dataset.a&&ONCE.has(b.dataset.a)){const k=b.dataset.a+':'+(b.dataset.id||b.dataset.v||''),t=Date.now();if(lastTap.k===k&&t-lastTap.t<450)return;lastTap={k,t}}
  if(b.dataset.a&&ACT[b.dataset.a]){ACT[b.dataset.a]({b,id:b.dataset.id,v:b.dataset.v,e});return}
  if(b.dataset.open&&!b.dataset.a){const [c,id]=b.dataset.open.split(':');if($('#sd').open)$('#sd').close();if($('#dlg').open)$('#dlg').close();openP(c,id);return}
  const {a,id,v}=b.dataset;
  switch(a){
    case'tt':toggleTask(id);break;
    case'tr':{const r=G('routines',id);r&&toggleRoutine(r);break}
    case'trd':{const r=G('routines',id);r&&toggleRoutine(r,b.dataset.day||today());$('#dlg').close();break}
    case'close':closeP();break;
    case'me':me=v;ls.set('nidu-me',v);seenPrev=ls.get(seenKey(),'');paint(true);break;
    case'dwho':UI.dwho=v;paint(true);break;
    case'seen':seenPrev=nowISO();ls.set(seenKey(),seenPrev);paint(true);break;
    case'quick':quick();break;
    case'qkind':{const f=$('#qcf'),t=f&&f.title.value;quick({kind:v});if(t)$('#qcf').title.value=t;break}
    case'dclose':$('#dlg').close();break;
    case'search':$('#sd').showModal();$('#sq').value='';paintSearch();$('#sq').focus();break;
    case'pill':if([...pend.values()].some(x=>x.state==='failed'))retryFailed();else if(conn!=='live')location.reload();break;
    case'retry':retryFailed();break;
    case'discard':discardFailed();break;
    case'reload':location.reload();break;
    case'cmode':UI.cal.mode=v;paint(true);break;
    case'cnav':{const C=UI.cal;if(+v===0)C.date=today();else{const n=+v;if(C.mode==='month'){const d=pd(C.date);C.date=ymd(new Date(d.getFullYear(),d.getMonth()+n,1))}else C.date=addD(C.date,n*(C.mode==='week'?7:C.mode==='agenda'?30:1))}paint(true);break}
    case'carea':{const s=UI.cal.areas;s.has(v)?s.delete(v):s.add(v);if(!s.size)Object.keys(AREA).forEach(k=>s.add(k));paint(true);break}
    case'cwho':UI.cal.who=v;paint(true);break;
    case'goday':UI.cal.date=v;UI.cal.mode='day';paint(true);break;
    case'qday':if(e.target===b||e.target.classList.contains('dn'))quick({kind:'tasks',date:v});break;
    case'nextstage':{const c=b.dataset.c||'properties',p=G(c,id),st=STAGESOF[c];if(p){const f=STAGEF(c),i=st.findIndex(x=>x[0]===(p[f]||st[0][0]));if(st[i+1])setStage(p,st[i+1][0],c)}break}
    case'pview':UI.pview=v;ls.set('nidu-pview',v);paint(true);break;
    case'pwho':UI.pf.who=v;paint(true);break;
    case'parch':UI.pf.arch=b.checked;paint(true);break;
    case'newprop':{const id2=create('properties',{name:'',stage:v||'nuovo',owner:me,firstContact:today()});id2&&openP('properties',id2,true);break}
    case'newowner':{if(!panel)break;const oid=create('owners',{name:'',phone:'',email:''});if(oid){patch('properties',panel.id,{ownerId:oid});setTimeout(()=>{renderPanel(true);const i=$('[data-of=name]');i&&i.focus()},30)}break}
    case'unowner':if(panel)patch('properties',panel.id,{ownerId:''});break;
    case'tsub':UI.tsub=v;paint(true);break;
    case'extab':UI.ex.tab=v;paint(true);break;
    case'exview':UI.ex.view=v;ls.set('nidu-exview',v);paint(true);break;
    case'exwho':UI.ex.who=v;paint(true);break;
    case'exarch':UI.ex.arch=b.checked;paint(true);break;
    case'new_partners':{const nid=create('partners',{name:'',stage:v||'individuato',owner:me});nid&&openP('partners',nid,true);break}
    case'new_experiences':{const pid=v||(panel&&panel.c==='partners'?panel.id:'');const nid=create('experiences',{name:'',partnerId:pid,pubStatus:'bozza',locality:pid?(G('partners',pid)||{}).locality||'':'',category:pid?(G('partners',pid)||{}).category||'':''});nid&&openP('experiences',nid,true);break}
    case'new_contents':{const nid=create('contents',{title:'',status:v||'idea',owner:me,platform:'instagram'});nid&&openP('contents',nid,true);break}
    case'qcontent':if(e.target===b||e.target.classList.contains('dn')){const nid=create('contents',{title:'',status:'programmato',owner:me,platform:'instagram',pubDate:v});nid&&openP('contents',nid,true)}break;
    case'mkview':UI.mk.view=v;paint(true);break;
    case'mkwho':UI.mk.who=v;paint(true);break;
    case'mknav':{const d=pd(UI.mk.date);UI.mk.date=+v===0?today():ymd(new Date(d.getFullYear(),d.getMonth()+(+v),1));paint(true);break}
    case'adcat':UI.ad.cat=v;paint(true);break;
    case'adwho':UI.ad.who=v;paint(true);break;
    case'addone':UI.ad.done=b.type==='checkbox'?b.checked:b.dataset.v==='1';paint(true);break;
    case'to':toggleObligation(id);break;
    case'gtab':UI.gtab=v;paint(true);break;
    case'push7':{const x=G('tasks',id);if(x){const nd=addD(x.due&&x.due>today()?x.due:today(),7);patch('tasks',id,{due:nd});toast('Spostata a '+fmt(nd))}break}
    case'closereview':{const snap={};L('goals').forEach(g=>snap[g.id]=gval(g));upsertReview(UI.rvw||defaultReviewWeek(),{closed:true,closedBy:me,closedAt:nowISO(),snap});toast('Revisione salvata: le priorità compariranno in Dashboard la settimana prossima');break}
    case'linkevent':{const c2=b.dataset.c,x=G(c2,id);if(!x)break;const eid=create('events',{title:(c2==='properties'?'Sopralluogo ':'Incontro ')+(x.name||''),date:x.nextDate&&x.nextDate>=today()?x.nextDate:today(),from:'10:00',to:'11:00',owner:x.owner||me,area:c2==='properties'?'property':'esperienze',linkType:c2,linkId:id});eid&&openP('events',eid,true);break}
    case'linkcontent':{const c2=b.dataset.c,nid=create('contents',{title:'Contenuto su '+entName(c2,id),status:'idea',owner:me,platform:'instagram',linkType:c2,linkId:id});nid&&openP('contents',nid,true);break}
    case'deldoc':{const o=panel&&G('obligations',panel.id);if(!o)break;const [k,x]=String(v).split(/:(.*)/);
      if(k==='a'){const a=G('attachments',x);remove('attachments',x);if(a)offerUndo('Documento rimosso',()=>{const {_rev,...rest}=a;create('attachments',rest)})}
      else{const d=[...(o.docs||[])],rm=d.splice(+x,1)[0];patch('obligations',o.id,{docs:d});if(rm)offerUndo('Documento rimosso',()=>{const n=G('obligations',o.id);if(n)patch('obligations',o.id,{docs:[...(n.docs||[]),rm]})})}
      renderPanel(true);break}
    case'tarea':{const s=UI.tf.areas;s.has(v)?s.delete(v):s.add(v);paint(true);break}
    case'areatasks':UI.tsub='list';UI.tf.areas=new Set([v]);UI.tf.status='open';UI.tf.proj='';break;
    case'twho':UI.tf.who=v;paint(true);break;
    case'newroutine':formDlg('routines');break;
    case'editroutine':if(!e.target.closest('.chk'))formDlg('routines',id,b.dataset.rday);break;
    case'newproject':formDlg('projects');break;
    case'editproject':e.stopPropagation();formDlg('projects',id);break;
    case'projtasks':if(e.target.closest('[data-a=editproject]'))break;if($('#sd').open)$('#sd').close();UI.tsub='list';UI.tf.proj=id;UI.tf.status='open';UI.tf.group='due';location.hash='attivita';paint(true);break;
    case'gsel':UI.gsel=v;paint(true);break;
    case'newgoal':{const gid=create('goals',{title:'',horizon:UI.gsel in HOR?UI.gsel:'breve',source:'manual',initial:0,current:0,owner:'E',status:'active',category:'generale'});gid&&openP('goals',gid,true);break}
    case'pin':{const g=G('goals',id);if(!g)break;if(!g.pinned&&L('goals').filter(x=>x.pinned).length>=3){toast('Massimo 3 obiettivi prioritari: togli prima una stella');break}patch('goals',id,{pinned:!g.pinned});break}
    case'pin2':{const g=panel&&G('goals',panel.id);if(!g)break;if(b.checked&&L('goals').filter(x=>x.pinned).length>=3){b.checked=false;toast('Massimo 3 obiettivi prioritari');break}patch('goals',g.id,{pinned:b.checked});break}
    case'inc':{const g=G('goals',id);g&&patch('goals',id,{current:Math.max(0,(+g.current||0)+(+v))});break}
    case'del':confirmDel(v,id);break;
    case'delok':$('#dlg').close();doDelete(v,id);break;
    case'delnote':remove('notes',id);break;
  }
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='ff_freq')whenHint();
  if(el.dataset.f&&panel){let k=el.dataset.f,val=el.value;if(el.dataset.num)val=val===''?'':+val;if(k==='prio')val=+val;if(typeof val==='string'&&k!=='notes'&&k!=='desc'&&k!=='why')val=val.trim();
    const ch={[k]:val},x=G(panel.c,panel.id);if(!x)return;
    if(panel.c==='tasks'&&k==='status')ch.doneAt=val==='done'?today():'';
    if(k==='linkType')ch.linkId='';
    if(panel.c==='tasks'&&k==='project')subs(panel.id).forEach(s=>patch('tasks',s.id,{project:val}));
    if((panel.c==='properties'||panel.c==='partners')&&k==='stage'){setStage(x,val,panel.c);renderPanel(true);return}
    if(panel.c==='contents'&&k==='status'){setStage(x,val,'contents');renderPanel(true);return}
    if(panel.c==='obligations'&&k==='status'&&val==='done'&&x.status!=='done'){toggleObligation(x.id);renderPanel(true);return}
    if(panel.c==='obligations'&&k==='cat')ch.sub='';
    if(panel.c==='goals'&&k==='horizon')ch.period='';
    if(panel.c==='events'&&k==='from'&&x.to&&tmin(val)!=null&&tmin(x.to)<=tmin(val))ch.to=mtt(Math.min(tmin(val)+60,1439));
    {const bad=validate(panel.c,ch,x);if(bad){toast(bad);renderPanel(true);return}}
    patch(panel.c,panel.id,ch);if(el.tagName==='SELECT'||el.type==='date'||el.type==='time')renderPanel(true);return}
  if(el.dataset.a==='mvstage'&&el.value){const c=el.dataset.c,x=G(c,el.dataset.id);if(x)setStage(x,el.value,c);return}
  if(el.dataset.of&&panel){const p=G('properties',panel.id);p&&p.ownerId&&patch('owners',p.ownerId,{[el.dataset.of]:el.value.trim()});return}
  if(el.dataset.a==='pickowner'&&panel&&el.value){patch('properties',panel.id,{ownerId:el.value});renderPanel(true);return}
  if(el.dataset.tf){UI.tf[el.dataset.tf]=el.value;paint(true);return}
  if(el.dataset.ef){UI.ex[el.dataset.ef]=el.value;paint(true);return}
  if(el.dataset.mf){UI.mk[el.dataset.mf]=el.value;paint(true);return}
  if(el.dataset.rp){upsertReview(UI.rvw||defaultReviewWeek(),{['p'+el.dataset.rp+(+el.dataset.i)]:el.value.trim()});return}
  if(el.dataset.rn){upsertReview(UI.rvw||defaultReviewWeek(),{notes:el.value});return}
  if(el.id==='docup'&&el.files&&el.files[0]&&panel){const f=el.files[0],oid=panel.id;if(!assets){toast('Caricamento non disponibile');return}if(f.size>32*1024*1024){toast('File troppo grande (massimo 32 MB)');el.value='';return}if(!canWrite())return;toast('Caricamento di '+f.name+'…');
    assets.upload(f).then(a=>{const o=G('obligations',oid);if(o){create('attachments',{obligationId:oid,assetId:a.id,name:f.name,type:a.contentType||f.type||''});toast('File caricato');renderPanel(true)}}).catch(err=>toast('Caricamento non riuscito: '+String(err&&err.message||err)));el.value='';return}
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='sq')paintSearch();
  if(el.id==='qtitle'){const pv=parsePreview(parseQuick(el.value)),box=$('#qprev');if(box)box.innerHTML=pv.map(x=>`<span>${esc(x)}</span>`).join('')}
  if(el.id==='ptitle')fitTitle();
  if(el.id==='tfq'){UI.tf.q=el.value;clearTimeout(el._t);el._t=setTimeout(()=>{paint(true);const i=$('#tfq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},200)}
  if(el.id==='exq'){UI.ex.q=el.value;clearTimeout(el._t);el._t=setTimeout(()=>paint(true),200)}
  if(el.id==='mkq'){UI.mk.q=el.value;clearTimeout(el._t);el._t=setTimeout(()=>paint(true),200)}
  if(el.id==='pfq'){UI.pf.q=el.value;clearTimeout(el._t);el._t=setTimeout(()=>{paint(true);const i=$('#pfq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},200)}
});
document.addEventListener('keydown',e=>{
  if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&!$('#dlg').open&&!$('#sd').open)){e.preventDefault();$('#sd').showModal();$('#sq').value='';paintSearch();$('#sq').focus();return}
  if(e.target.id==='ptitle'&&e.key==='Enter'){e.preventDefault();e.target.blur();return}
  if(e.target.id==='sq'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();const bs=$$('#sres button'),i=bs.findIndex(x=>x.classList.contains('sel'));if(!bs.length)return;bs.forEach(x=>x.classList.remove('sel'));const n=bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length];n.classList.add('sel');n.scrollIntoView({block:'nearest'});return}
  if(e.target.id==='sq'&&e.key==='Enter'){const f=$('#sres button.sel')||$('#sres button');f&&f.click();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-open]:not(button):not(a):not(input):not(select):not(textarea),[data-a]:not(button):not(a):not(input):not(select):not(textarea):not(label),#panel h4[data-sec]')&&e.target===document.activeElement){e.preventDefault();e.target.click();return}
  if(e.key==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&!$('#dlg').open&&!$('#sd').open){e.preventDefault();quick();return}
  if(e.key==='Escape'&&panel&&!$('#dlg').open&&!$('#sd').open){blurPanelField();closeP()}
});
document.addEventListener('submit',e=>{
  const f=e.target,fd=new FormData(f),s=k=>String(fd.get(k)||'').trim();
  if(f.id==='qadd'){e.preventDefault();const raw=s('title');if(!raw)return;const p=parseQuick(raw),t=p.title||raw;
    /* «Chiamare Rossi domani @gimmi !alta»: data, persona, priorità e area si leggono dal testo; altrimenti valgono i menu */
    if(create('tasks',{title:t,area:p.area||s('area'),owner:p.owner||s('owner'),due:p.due||s('due'),time:p.time||'',status:'todo',prio:p.prio||2,project:UI.tf.proj||''})){paint(true);const i=$('#qtitle');i&&i.focus();const pv=parsePreview(p);if(pv.length)toast('Creata: '+t+' · '+pv.join(' · '))}return}
  if(f.id==='mkadd'){e.preventDefault();const t=s('title');if(t&&create('tasks',{title:t,area:'marketing',owner:s('owner'),due:s('due'),status:'todo',prio:2})){paint(true);const i=$('#mktitle');i&&i.focus()}return}
  if(f.id==='adadd'){e.preventDefault();const t=s('title');if(t&&create('obligations',{title:t,cat:s('cat'),due:s('due'),freq:s('freq')||'once',owner:s('owner'),status:'todo',docs:[]})){paint(true);const i=$('#adtitle');i&&i.focus()}return}
  if(f.dataset.doclink){e.preventDefault();const u=s('url'),o=panel&&G('obligations',panel.id);if(!safeUrl(u)){toast('Il link deve iniziare con https://');return}if(o){let nm=u;try{nm=new URL(u).hostname.replace(/^www\./,'')}catch(x){}create('attachments',{obligationId:o.id,url:u,name:nm});renderPanel(true)}return}
  if(f.dataset.sub){e.preventDefault();const t=s('title'),par=G('tasks',f.dataset.sub);if(t&&par)create('tasks',{title:t,parent:par.id,owner:par.owner,area:areaOf(par),project:par.project||'',status:'todo',prio:2,due:''});renderPanel(true);setTimeout(()=>{const i=$(`[data-sub="${CSS.escape(f.dataset.sub)}"] input`);i&&i.focus()},30);return}
  if(f.dataset.note){e.preventDefault();const t=s('text');if(t){const d=new Date();create('notes',{target:f.dataset.note,kind:s('kind')||'nota',text:t,by:me,at:today(),time:pad(d.getHours())+':'+pad(d.getMinutes())})}renderPanel(true);return}
  if(f.dataset.ltask){e.preventDefault();const [c,id]=f.dataset.ltask.split(':'),t=s('title');if(t)create('tasks',{title:t,linkType:c,linkId:id,owner:me,area:({properties:'property',partners:'esperienze',experiences:'esperienze',contents:'marketing',obligations:'amministrazione'})[c]||(G('goals',id)?.category||'generale'),due:s('due'),status:'todo',prio:2});renderPanel(true);return}
  if(f.id==='qcf'){if(!live()){e.preventDefault();canWrite();return}
    if(s('kind')==='events'&&s('from')&&s('to')&&tmin(s('to'))<=tmin(s('from'))){e.preventDefault();toast('L\'ora di fine deve essere dopo l\'inizio');return}
    const go=e.submitter&&e.submitter.value,k=s('kind'),t=s('title'),o=s('owner');let id=null;
    if(k==='tasks')id=create('tasks',{title:t,due:s('date'),time:s('from'),owner:o,area:s('area'),status:'todo',prio:2});
    else if(k==='events')id=create('events',{title:t,date:s('date')||today(),from:s('from'),to:s('to'),owner:o,area:s('area')});
    else if(k==='properties')id=create('properties',{name:t,locality:s('locality'),stage:s('stage')||'nuovo',owner:o,firstContact:today()});
    else if(k==='partners')id=create('partners',{name:t,locality:s('locality'),category:s('category'),stage:'individuato',owner:o});
    else if(k==='contents')id=create('contents',{title:t,pubDate:s('date'),platform:s('platform'),format:s('format'),status:s('date')?'programmato':'idea',owner:o});
    else if(k==='obligations')id=create('obligations',{title:t,due:s('date'),cat:s('cat'),freq:s('freq')||'once',owner:o,status:'todo',docs:[]});
    else if(k==='goals')id=create('goals',{title:t,horizon:s('horizon'),target:fd.get('target')===''?'':+fd.get('target'),initial:0,current:0,source:'manual',owner:o,category:s('area'),status:'active'});
    if(id&&go==='more')setTimeout(()=>openP(k,id),20);return}
  if(f.id==='ff'){if(!live()){e.preventDefault();canWrite();return}const c=f.dataset.c,id=f.dataset.id,o={};FORMS[c].forEach(([k,,t])=>{let v=fd.get(k);if(t==='number')v=v===''||v==null?'':+v;else if(k==='check')v=String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);else v=String(v??'').trim();o[k]=v});
    if(id){const init=formDlg.init||{},ch={};Object.keys(o).forEach(k=>{if(JSON.stringify(o[k])!==JSON.stringify(init[k]))ch[k]=o[k]});if(Object.keys(ch).length)patch(c,id,ch)}else create(c,o);return}
});
/* trascinamento (computer): calendario e pipeline */
let dragKey=null;
let dragOff=0;
document.addEventListener('dragstart',e=>{const k=e.target.closest('[data-drag]');if(!k)return;dragKey=k.dataset.drag;dragOff=k.classList.contains('blk')?Math.max(0,e.clientY-k.getBoundingClientRect().top):0;e.dataTransfer.setData('text/plain',dragKey);e.dataTransfer.effectAllowed='move'});
document.addEventListener('dragend',()=>{dragKey=null;$$('.over').forEach(x=>x.classList.remove('over'));ptr=false;setTimeout(flushStale,0)});
document.addEventListener('dragover',e=>{const t=e.target.closest('[data-day],[data-stage]');if(!t||!dragKey)return;e.preventDefault();$$('.over').forEach(x=>x!==t&&x.classList.remove('over'));t.classList.add('over')});
document.addEventListener('drop',e=>{
  const t=e.target.closest('[data-day],[data-stage]');if(!t||!dragKey)return;e.preventDefault();t.classList.remove('over');
  const [c,id]=dragKey.split(':'),x=G(c,id);dragKey=null;if(!x)return;
  if(t.dataset.stage){if(t.dataset.c===c&&STAGESOF[c]&&x[STAGEF(c)]!==t.dataset.stage)setStage(x,t.dataset.stage,c);return}
  const day=t.dataset.day;let tm=null;
  if(t.dataset.hcol){const y=e.clientY-dragOff-t.getBoundingClientRect().top;tm=Math.max(CAL_H0*60,Math.min(CAL_H1*60-15,CAL_H0*60+Math.round(y/CAL_HPX*60/15)*15))}
  let ch=null;
  if(c==='events'){ch={date:day};if(tm!=null){const dur=x.from&&x.to&&tmin(x.to)>tmin(x.from)?tmin(x.to)-tmin(x.from):60;ch.from=mtt(tm);ch.to=mtt(Math.min(tm+dur,1439))}}
  else if(c==='tasks'){ch={due:day};if(tm!=null)ch.time=mtt(tm);else if(t.classList.contains('wad'))ch.time=''}
  else if(c==='properties'||c==='partners')ch={nextDate:day};
  else if(c==='contents'){ch={pubDate:day};if(tm!=null)ch.pubTime=mtt(tm)}
  else if(c==='obligations')ch={due:day};
  if(!ch)return;
  /* niente da cambiare (rilasciato dove già stava): nessuna scrittura */
  if(Object.keys(ch).every(k=>String(x[k]||'')===String(ch[k]||'')))return;
  moveWithUndo(c,id,ch,'Spostato a '+rel(day)+(tm!=null?' alle '+mtt(tm):''));
});
/* clic su una fascia oraria vuota = crea */
document.addEventListener('click',e=>{const col=e.target.closest('[data-hcol]');if(!col||e.target.closest('.blk'))return;const y=e.clientY-col.getBoundingClientRect().top,m=Math.min(CAL_H1*60-30,CAL_H0*60+Math.floor(y/CAL_HPX*2)*30);quick({kind:'events',date:col.dataset.day,from:mtt(m),to:mtt(Math.min(m+60,1439))})});
document.addEventListener('click',e=>{const w=e.target.closest('.wad');if(w&&e.target===w)quick({kind:'tasks',date:w.dataset.day})});
/* cambiando sezione (anche col tasto Indietro) salva prima il campo che si stava scrivendo */
function flushFocused(){const a=document.activeElement;if(a&&a!==document.body&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&($('#view').contains(a)||$('#panel').contains(a)))a.blur()}
window.addEventListener('hashchange',()=>{flushFocused();paint(true);scrollTo(0,0)});
window.addEventListener('pagehide',flushFocused);
window.addEventListener('beforeunload',e=>{if(unsaved()){e.preventDefault();e.returnValue=''}});
/* disconnessione e ritorno della rete: riaggancia subito gli ascolti caduti e fa ripartire la coda */
window.addEventListener('offline',()=>{paintPill();toast('Sei offline: le modifiche non possono essere salvate finché non torna la rete')});
window.addEventListener('online',()=>{if(!db)return;COLS.forEach(c=>{if(colState[c]==='error'){retryN[c]=0;listen(c)}});resumeAll();paintPill()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&db){COLS.forEach(c=>{if(colState[c]==='error'){retryN[c]=0;listen(c)}});resumeAll()}});
/* errori imprevisti: avvisa senza bloccare l'app */
window.addEventListener('error',e=>{console.error('[Nidu OS]',e.error||e.message);if(!/ResizeObserver|Script error/.test(String(e.message)))toast('Qualcosa non ha funzionato. Se ripeti l\'azione e succede ancora, ricarica la pagina.')});
window.addEventListener('unhandledrejection',e=>{const m=String(e.reason&&e.reason.message||e.reason||'');if(/offline|deleted/.test(m))return;console.error('[Nidu OS]',e.reason)});
$('#sd').addEventListener('click',e=>{if(e.target===$('#sd'))$('#sd').close()});
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg'))$('#dlg').close()});
