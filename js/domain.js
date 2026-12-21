'use strict';
/* =========================================================
   Nidu OS · regole di business
   Stati, scadenze, routine, obiettivi, eliminazioni a cascata,
   ricorrenze, revisione settimanale, inserimento rapido, annulla.
   ========================================================= */
const isDone=t=>t.status==='done';
const mine=(o,w)=>w==='all'||!o||o===w||o==='E';
const byDue=(a,b)=>(a.due||'9').localeCompare(b.due||'9')||((a.time||'99').localeCompare(b.time||'99'));
const subs=id=>IX.by('tasks','parent',id);
const notesOf=(c,id)=>[...IX.by('notes','target',c+':'+id),...(c==='tasks'?IX.by('comments','task',id).map(n=>({...n,kind:'commento',legacy:1})):[])].sort((a,b)=>String(a.createdAt||a.at).localeCompare(String(b.createdAt||b.at)));
const blocker=t=>{const b=G('tasks',t.blocked);return b&&!isDone(b)?b:null};
const propOwner=p=>G('owners',p.ownerId);
function tState(t){if(isDone(t))return'done';if(!t.due)return'nodate';const d=today();return t.due<d?'late':t.due===d?'today':t.due<=addD(d,7)?'week':t.due<=addD(d,14)?'w2':t.due<=addD(d,31)?'m1':'later'}
function entName(c,id){const x=G(c,id);if(!x)return'';switch(c){case'properties':return x.name||'Immobile senza nome';case'partners':return x.name||'Partner senza nome';case'experiences':return x.name||'Esperienza senza nome';case'owners':return x.name||'Proprietario senza nome';case'projects':return x.name||'';case'contents':case'obligations':case'goals':case'events':case'tasks':return x.title||'Senza titolo'}return''}
const projProg=pid=>{const ts=IX.by('tasks','project',pid).filter(t=>!t.parent);return [ts.filter(isDone).length,ts.length]};

/* ---------- routine ---------- */
const rDone=(r,dateStr)=>!!G('done',r.id+'__'+period(r.freq,pd(dateStr)));
/* giorno del mese effettivo: «il 31» diventa l'ultimo giorno nei mesi più corti */
const lastDay=d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
const mDay=(w,d)=>Math.min(Math.max(1,w),lastDay(d));
function rOccurs(r,s){const d=pd(s),w=+r.when||1;switch(r.freq){case'd':return true;case'w':return dowI(s)+1===Math.min(Math.max(w,1),7);case'm':return d.getDate()===mDay(w,d);case'q':return d.getMonth()%3===0&&d.getDate()===mDay(w,d);case'y':return d.getMonth()+1===w&&d.getDate()===1}return false}
function rstate(r){if(rDone(r,today()))return'done';const d=new Date(),w=+r.when||1;let p=0;
  if(r.freq==='w')p=((d.getDay()+6)%7+1)-Math.min(Math.max(w,1),7);else if(r.freq==='m')p=d.getDate()-mDay(w,d);else if(r.freq==='q')p=d.getMonth()%3>0?1:d.getDate()-mDay(w,d);else if(r.freq==='y')p=d.getMonth()+1-w;
  return p<0?'later':p===0?'today':'late'}
function whenLabel(r){const w=+r.when||1;return r.freq==='d'?'Ogni giorno':r.freq==='w'?'Ogni '+(DAYS[w-1]||'lunedì'):r.freq==='m'?`Ogni mese, il ${w}`:r.freq==='q'?`Ogni trimestre, il ${w} del primo mese`:`Ogni anno, a ${MONTHS[w-1]||'gennaio'}`}
/* F3: la spunta va sul periodo della data indicata (di default oggi) */
function toggleRoutine(r,dateStr){const d=pd(dateStr||today()),k=r.id+'__'+period(r.freq,d);
  if(G('done',k)){remove('done',k);toast('Routine riaperta')}else{create('done',{id:k,r:r.id,p:period(r.freq,d),at:dateStr||today(),by:me});toast('Routine fatta'+(dateStr&&dateStr!==today()?' per il periodo del '+fmt(dateStr):''))}}

/* ---------- obiettivi ---------- */
function gval(g){
  const P=L('properties');
  switch(g.source){
    case'prop_managed':return P.filter(p=>p.stage==='acquisita').length;
    case'prop_acquired':return P.filter(p=>p.stage==='acquisita'&&(!g.from||(p.acquiredAt||'')>=g.from)).length;
    case'prop_pipeline':return P.filter(p=>OPEN_ST.includes(p.stage)).length;
    case'partners_active':return L('partners').filter(p=>p.stage==='attivo').length;
    case'partners_acquired':return L('partners').filter(p=>p.acquiredAt&&(!g.from||p.acquiredAt>=g.from)).length;
    case'experiences_published':return L('experiences').filter(x=>x.pubStatus==='pubblicata').length;
    case'contents_published':return L('contents').filter(c=>c.status==='pubblicato'&&(!g.from||(c.pubDate||'')>=g.from)).length;
    case'tasks_done':return goalTasks(g).filter(isDone).length;
    default:return +g.current||0}}
/* attività che contano per un obiettivo: quelle collegate direttamente + quelle (principali) dei progetti dell'obiettivo, senza doppioni */
function goalTasks(g){const m=new Map();IX.link('tasks','goals',g.id).forEach(t=>m.set(t.id,t));L('projects').filter(p=>p.goal===g.id).forEach(p=>IX.by('tasks','project',p.id).filter(t=>!t.parent).forEach(t=>m.set(t.id,t)));return [...m.values()]}
function gtarget(g){if(g.source==='tasks_done'&&(g.target===''||g.target==null))return goalTasks(g).length;return g.target===''||g.target==null?null:+g.target}
function gpct(g){const v=gval(g),a=+g.initial||0,b=gtarget(g);if(b==null)return null;if(b===a)return v>=b?100:0;return Math.max(0,Math.min(100,(v-a)/(b-a)*100))}

/* ---------- azioni con Annulla (U5) ---------- */
let lastUndo=null;
function offerUndo(label,fn){lastUndo={fn,until:Date.now()+6500};toast(label,'Annulla')}
function runUndo(){if(lastUndo&&Date.now()<lastUndo.until){const u=lastUndo;lastUndo=null;u.fn();if(!u.open)toast('Annullato')}}
/* annulla solo se nel frattempo la scheda non è cambiata (nessuno ha modificato dopo) */
function guardedPatch(c,id,before,revAfter){const x=G(c,id);if(!x)return;if(revAfter&&x._rev&&x._rev!==revAfter&&x.updatedBy!==me){toast('Non annullabile: la scheda è stata modificata nel frattempo');return}patch(c,id,before)}
function snapshotFields(x,keys){const o={};keys.forEach(k=>o[k]=x[k]===undefined?'':x[k]);return o}

function toggleTask(id){const t=G('tasks',id);if(!t)return;const d=isDone(t),before=snapshotFields(t,['status','doneAt']);
  patch('tasks',id,{status:d?'todo':'done',doneAt:d?'':today()});
  if(!d)offerUndo('Fatta: '+(t.title||'attività'),()=>guardedPatch('tasks',id,before));}
function moveWithUndo(c,id,ch,label){const x=G(c,id);if(!x)return;const before=snapshotFields(x,Object.keys(ch));patch(c,id,ch);offerUndo(label,()=>guardedPatch(c,id,before))}

/* ---------- fasi CRM ---------- */
function setStage(p,st,c='properties',undoable=true){
  const f=STAGEF(c);if(p[f]===st)return;
  const ch={[f]:st};
  if(c==='contents'){if(st==='pubblicato'&&!p.pubDate)ch.pubDate=today()}
  else if(c==='properties'){if(st==='acquisita'&&!p.acquiredAt)ch.acquiredAt=today();if(st!=='acquisita'&&p.acquiredAt&&p.stage==='acquisita')ch.acquiredAt=''}
  else if(c==='partners'){if(['accordo','onboarding','attivo'].includes(st)&&!p.acquiredAt)ch.acquiredAt=today()}
  const before=snapshotFields(p,Object.keys(ch));
  patch(c,p.id,ch);
  const lbl=(STAGESOF[c].find(x=>x[0]===st)||[])[1]||st;
  const extra=c==='properties'&&st==='acquisita'?' · obiettivi aggiornati':c==='partners'&&st==='attivo'?' · obiettivi aggiornati':(st==='persa'||st==='archiviato')?' · indica il motivo nella scheda':'';
  if(undoable)offerUndo('Spostato in «'+lbl+'»'+extra,()=>guardedPatch(c,p.id,before));
}

/* ---------- adempimenti ricorrenti ---------- */
/* prossima scadenza: +n mesi mantenendo il giorno di riferimento (31 gen → 28 feb → 31 mar, non 28 mar) */
function nextDue(due,n,anchor){const d=pd(due),t=new Date(d.getFullYear(),d.getMonth()+n,1);t.setDate(Math.min(anchor||d.getDate(),lastDay(t)));return ymd(t)}
function toggleObligation(id){
  const o=G('obligations',id);if(!o)return;
  if(o.status==='done'){patch('obligations',id,{status:'todo',doneAt:''});toast('Adempimento riaperto');return}
  const before=snapshotFields(o,['status','doneAt']);
  patch('obligations',id,{status:'done',doneAt:today()});
  let nid=null,nd=null;
  if(OSTEP[o.freq]&&o.due){const anchor=+o.anchorDay||pd(o.due).getDate();nd=nextDue(o.due,OSTEP[o.freq],anchor);const series=o.series||o.id;nid=(series+'_'+nd).replace(/[^\w-]/g,'_');
    if(!G('obligations',nid)){const {id:_i,_rev,createdAt,createdBy,updatedAt,updatedBy,doneAt,docs,...rest}=o;create('obligations',{...rest,id:nid,series,anchorDay:anchor,due:nd,status:'todo',doneAt:'',docs:[]})}else nid=null}
  offerUndo(nid?'Fatto. Prossima scadenza creata: '+fmt(nd):'Adempimento completato',()=>{guardedPatch('obligations',id,before);if(nid){const n=G('obligations',nid);if(n&&n.status!=='done'&&n.createdBy===me&&!IX.by('attachments','obligationId',nid).length)remove('obligations',nid)}});
}
/* C2: allegati come documenti propri; il vecchio elenco `docs` resta e viene letto */
function attachmentsOf(o){const a=IX.by('attachments','obligationId',o.id).map(x=>({...x,kind:'att'}));const legacy=(o.docs||[]).map((d,i)=>({...d,kind:'legacy',i}));return [...legacy,...a].sort((x,y)=>String(x.createdAt||'').localeCompare(String(y.createdAt||'')))}

/* ---------- eliminazioni a cascata (C5) ---------- */
async function doDelete(c,id){
  const ops=[];const unl=(cc,iid)=>['contents','events','tasks'].forEach(k=>IX.link(k,cc,iid).forEach(x=>ops.push(()=>patch(k,x.id,{linkType:'',linkId:''}))));
  if(c==='tasks'){const all=[];const walk=tid=>{subs(tid).forEach(s=>walk(s.id));all.push(tid)};walk(id);
    all.forEach(tid=>notesOf('tasks',tid).forEach(n=>ops.push(()=>remove(n.legacy?'comments':'notes',n.id))));
    all.filter(x=>x!==id).forEach(tid=>ops.push(()=>remove('tasks',tid)));
    L('tasks').filter(t=>t.blocked&&all.includes(t.blocked)&&!all.includes(t.id)).forEach(t=>ops.push(()=>patch('tasks',t.id,{blocked:''})))}
  else if(c==='projects')IX.by('tasks','project',id).forEach(t=>ops.push(()=>patch('tasks',t.id,{project:''})));
  else if(c==='properties'){notesOf('properties',id).forEach(n=>ops.push(()=>remove('notes',n.id)));unl('properties',id);L('obligations').filter(o=>o.propertyId===id).forEach(o=>ops.push(()=>patch('obligations',o.id,{propertyId:''})))}
  else if(c==='partners'){IX.by('experiences','partnerId',id).forEach(x=>{unl('experiences',x.id);ops.push(()=>remove('experiences',x.id))});notesOf('partners',id).forEach(n=>ops.push(()=>remove('notes',n.id)));unl('partners',id)}
  else if(c==='experiences'||c==='contents'||c==='obligations'||c==='events'){unl(c,id);if(c==='obligations')IX.by('attachments','obligationId',id).forEach(a=>ops.push(()=>remove('attachments',a.id)))}
  else if(c==='goals'){L('goals').filter(g=>g.parent===id).forEach(g=>ops.push(()=>patch('goals',g.id,{parent:''})));L('projects').filter(p=>p.goal===id).forEach(p=>ops.push(()=>patch('projects',p.id,{goal:''})));unl('goals',id)}
  else if(c==='routines')L('done').filter(d=>d.r===id).forEach(d=>ops.push(()=>remove('done',d.id)));
  else if(c==='owners'){L('properties').filter(p=>p.ownerId===id).forEach(p=>ops.push(()=>patch('properties',p.id,{ownerId:''})))}
  if(panel&&panel.id===id){panel=null;$('#panel').classList.remove('open')}
  try{await Promise.all(ops.map(f=>f()));}catch(err){toast('Eliminazione interrotta: alcuni collegamenti non sono stati aggiornati. Riprova.');return false}
  try{await remove(c,id)}catch(err){toast('Eliminazione non riuscita: riprova');return false}
  toast('Eliminato');return true;
}

/* ---------- schede nuove lasciate vuote (F5) ---------- */
const EMPTYKEY={tasks:'title',properties:'name',partners:'name',experiences:'name',contents:'title',goals:'title',obligations:'title',events:'title',owners:'name'};
function isEmptyNew(c,x){const k=EMPTYKEY[c];if(!k||!x||x[k]||x.createdBy!==me)return false;
  if(c==='tasks')return !x.notes&&!subs(x.id).length&&!notesOf('tasks',x.id).length;
  if(c==='properties'||c==='partners')return !notesOf(c,x.id).length&&!IX.link('tasks',c,x.id).length&&!(c==='partners'&&IX.by('experiences','partnerId',x.id).length);
  if(c==='obligations')return !IX.by('attachments','obligationId',x.id).length&&!(x.docs||[]).length;
  return true}

/* ---------- revisione settimanale (F1, C2) ---------- */
const weekRange=w=>{const [y,n]=String(w).split('-W').map(Number);const j4=new Date(y,0,4),mon=new Date(j4);mon.setDate(j4.getDate()-((j4.getDay()+6)%7)+(n-1)*7);const s=ymd(mon);return [s,addD(s,6)]};
const nextWeek=w=>weekOf(addD(weekRange(w)[0],7));
const prevWeek=w=>weekOf(addD(weekRange(w)[0],-7));
/* di lunedì e martedì si rivede la settimana appena chiusa */
const defaultReviewWeek=()=>dowI(today())<=1?prevWeek(weekOf(today())):weekOf(today());
const reviewIdOf=w=>'W'+w;
function reviewPriorities(r){const out={T:['','',''],G:['','','']};if(!r)return out;
  ['T','G'].forEach(k=>[0,1,2].forEach(i=>{const f=r['p'+k+i];out[k][i]=f!==undefined?f:(((r.priorities||{})[k]||[])[i]||'')}));return out}
function upsertReview(week,ch){const id=reviewIdOf(week),r=G('reviews',id);if(r)return patch('reviews',id,ch);create('reviews',{id,week,forWeek:nextWeek(week),notes:'',...ch})}
function weekPriorities(){const w=weekOf(today());return L('reviews').filter(r=>r.forWeek===w).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))[0]}

/* ---------- inserimento rapido in linguaggio naturale ---------- */
/* es. «Chiamare Rossi domani @gimmi !alta #property» */
const WEEKDAYS={lunedi:0,lunedì:0,martedi:1,martedì:1,mercoledi:2,mercoledì:2,giovedi:3,giovedì:3,venerdi:4,venerdì:4,sabato:5,domenica:6};
function parseQuick(text){
  let t=' '+String(text||'')+' ';const out={};
  const take=re=>{const m=t.match(re);if(m)t=t.replace(m[0],' ');return m};
  let m;
  if(m=take(/\s@(teo|gimmi|g|t|entrambi|tutti)\b/i)){const v=m[1].toLowerCase();out.owner=v.startsWith('t')&&v!=='tutti'?'T':v.startsWith('g')?'G':'E'}
  if(m=take(/\s!(alta|media|bassa|1|2|3)\b/i)){const v=m[1].toLowerCase();out.prio=v==='alta'||v==='1'?1:v==='bassa'||v==='3'?3:2}
  if(m=take(/\s#(property|immobili|esperienze|marketing|amministrazione|admin|generale)\b/i)){const v=m[1].toLowerCase();out.area=v==='immobili'?'property':v==='admin'?'amministrazione':v}
  if(m=take(/\s(oggi)\b/i))out.due=today();
  else if(m=take(/\s(dopodomani)\b/i))out.due=addD(today(),2);
  else if(m=take(/\s(domani)\b/i))out.due=addD(today(),1);
  else if(m=take(/\s(?:entro\s+)?(lunedì|lunedi|martedì|martedi|mercoledì|mercoledi|giovedì|giovedi|venerdì|venerdi|sabato|domenica)\b/i)){const wd=WEEKDAYS[m[1].toLowerCase()];let d=today(),n=0;do{d=addD(d,1);n++}while(dowI(d)!==wd&&n<8);out.due=d}
  else if(m=take(/\s(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)){const y=m[3]?(m[3].length===2?2000+(+m[3]):+m[3]):new Date().getFullYear();let d=ymd(new Date(y,+m[2]-1,+m[1]));if(!m[3]&&d<today())d=ymd(new Date(y+1,+m[2]-1,+m[1]));out.due=d}
  if(m=take(/\s(?:alle\s+|ore\s+)?(\d{1,2})[:.](\d{2})\b/))out.time=pad(+m[1])+':'+m[2];
  out.title=t.replace(/\s+/g,' ').trim();
  return out;
}
function parsePreview(p){const a=[];if(p.due)a.push(fmtShort(p.due)+(p.time?' '+p.time:''));if(p.owner)a.push(WHO[p.owner]);if(p.prio===1)a.push('priorità alta');if(p.prio===3)a.push('priorità bassa');if(p.area)a.push(AREA[p.area][0]);return a}

/* ---------- novità dall'altro socio ---------- */
const seenKey=()=>'nidu-seen-'+me;
let seenPrev=ls.get(seenKey(),'');
function novelties(){
  const nov=[];if(!seenPrev)return nov;
  const push=(at,html,open)=>nov.push([at,html,open]);
  L('tasks').forEach(x=>{if(x.updatedBy&&x.updatedBy!==me&&x.updatedAt>seenPrev&&(x.owner===me||x.owner==='E'))push(x.updatedAt,`${WHO[x.updatedBy]||'Il socio'} ha ${x.createdAt===x.updatedAt?'creato':'aggiornato'} <b>${esc(x.title||'un\'attività')}</b>`,'tasks:'+x.id)});
  L('notes').forEach(n=>{if(n.by&&n.by!==me&&(n.createdAt||'')>seenPrev){const [c,id]=String(n.target).split(':');const nm=entName(c,id);if(nm)push(n.createdAt,`${WHO[n.by]} ha scritto su <b>${esc(nm)}</b>: “${esc(String(n.text).slice(0,70))}”`,c+':'+id)}});
  [['properties','l\'immobile'],['partners','il partner'],['contents','il contenuto'],['obligations','l\'adempimento'],['events','l\'evento']].forEach(([c,l])=>L(c).forEach(p=>{if(p.createdBy&&p.createdBy!==me&&(p.createdAt||'')>seenPrev)push(p.createdAt,`${WHO[p.createdBy]} ha aggiunto ${l} <b>${esc(entName(c,p.id))}</b>`,c+':'+p.id)}));
  return nov.sort((a,b)=>String(b[0]).localeCompare(String(a[0])));
}

/* ---------- validazione centrale: ogni create/patch passa da qui ----------
   Controlla solo i campi presenti nella modifica, così i dati esistenti non vengono mai bloccati. */
const V_DATE=['due','date','acquiredAt','firstContact','nextDate','prodDate','pubDate','start','doneAt'];
const V_TIME=['time','pubTime'];
/* i campi numerici dipendono dalla collezione (es. `target` di una nota è un collegamento, non un numero) */
const V_NUM={goals:['target','initial','current'],properties:['beds','rooms','commission','value'],partners:['commission'],experiences:['capacity','price'],projects:['budget'],routines:['mins','when']};
const isDateStr=v=>v===''||v==null||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(pd(v))&&ymd(pd(v))===v);
const isTimeStr=v=>v===''||v==null||(tmin(v)!=null&&tmin(v)<24*60&&+String(v).split(':')[1]<60);
const isNumVal=v=>v===''||v==null||(typeof v==='number'?isFinite(v):/^-?\d+([.,]\d+)?$/.test(String(v).trim()));
function validate(c,ch,cur){
  if(!ch)return '';
  for(const k of Object.keys(ch)){const v=ch[k];
    if(V_DATE.includes(k)||(k==='from'&&c==='goals')){if(!isDateStr(v))return 'Data non valida: usa il formato giorno/mese/anno';continue}
    if(V_TIME.includes(k)||((k==='from'||k==='to')&&c==='events')){if(!isTimeStr(v))return 'Ora non valida (es. 09:30)';continue}
    if((V_NUM[c]||[]).includes(k)&&!isNumVal(v))return 'Inserisci un numero';
  }
  if(c==='events'&&('from' in ch||'to' in ch)){const f=('from' in ch?ch.from:cur&&cur.from),t=('to' in ch?ch.to:cur&&cur.to);
    if(f&&t&&tmin(t)<=tmin(f))return 'L\'ora di fine deve essere dopo l\'inizio ('+f+')'}
  if(c==='goals'&&'parent' in ch&&ch.parent&&cur&&ch.parent===cur.id)return 'Un obiettivo non può essere sotto-obiettivo di se stesso';
  if(c==='tasks'&&'parent' in ch&&ch.parent&&cur&&ch.parent===cur.id)return 'Un\'attività non può essere sotto-attività di se stessa';
  if(c==='tasks'&&'blocked' in ch&&ch.blocked&&cur&&ch.blocked===cur.id)return 'Un\'attività non può bloccare se stessa';
  return '';
}
