'use strict';
/* =========================================================
   Nidu OS · dati e sincronizzazione
   S      = documenti confermati dal server, per collezione
   pend   = modifiche inviate e non ancora confermate (o fallite)
   La vista mostra S + modifiche in corso. Le modifiche fallite NON sono mostrate come salvate.
   Ogni collezione ha il suo ascolto, che riparte da solo dopo un errore (C4).
   ========================================================= */
let S={};COLS.forEach(c=>S[c]={});
let db=null,assets=null,userApi=null;
let conn='connecting',connErr='';
const colState={};COLS.forEach(c=>colState[c]='connecting');
const unsub={},retryN={},loaded=new Set();
/* coda per documento: chiave 'collezione/id' → {c,id,ops:[op…]}
   op = {op:'set'|'update'|'delete', data, rev, state, tries, err, done}
   state: queued (in attesa) · saving (inviata) · ok (confermata dal server) · failed (non salvata) · gone (scheda eliminata da altri)
   Per ogni documento parte UNA richiesta alla volta, nell'ordine in cui le modifiche sono state fatte:
   una richiesta vecchia non può arrivare dopo una nuova e sovrascriverla. */
const docQ=new Map();
/* vista compatibile: un elemento per operazione (usata da pillola, banner, avviso di uscita) */
const pend={values:()=>[...docQ.values()].flatMap(q=>q.ops.map(o=>({...o,c:q.c,id:q.id}))),get size(){let n=0;for(const q of docQ.values())n+=q.ops.length;return n}};
let V=null,VER=0;               // vista unita e suo numero di versione
const dirty=new Set();          // collezioni cambiate dall'ultimo disegno (ridisegno mirato)
let ptr=false;                  // un clic è in corso: rimanda i ridisegni

function build(){const o={};for(const c of COLS)o[c]={...S[c]};
  for(const q of docQ.values()){const b=o[q.c];if(!b)continue;
    for(const e of q.ops){if(e.state==='failed'||e.state==='gone')break; /* dopo un errore niente viene mostrato come salvato */
      if(e.op==='delete')delete b[q.id];else if(e.op==='set')b[q.id]=e.data;else if(b[q.id])b[q.id]={...b[q.id],...e.data}}}
  return o}
const data=()=>V||(V=build());
const L=c=>IX.list(c);
const G=(c,id)=>id?(data()[c]||{})[id]:undefined;
function touch(c){V=null;VER++;IX.reset();if(c)dirty.add(c);else COLS.forEach(x=>dirty.add(x))}

/* ---------- indici: calcolati una volta per versione dei dati (S3) ---------- */
const IX={
  _v:-1,_c:{},
  reset(){this._c={}},
  get(k,f){if(this._v!==VER){this._c={};this._v=VER}return this._c[k]||(this._c[k]=f())},
  list(c){return this.get('L:'+c,()=>Object.values(data()[c]||{}))},
  group(c,key){return this.get('G:'+c+':'+key,()=>{const m=new Map();for(const x of this.list(c)){const k=typeof key==='function'?key(x):x[key];if(k==null||k==='')continue;let a=m.get(k);if(!a)m.set(k,a=[]);a.push(x)}return m})},
  by(c,key,val){return this.group(c,key).get(val)||[]},
  link(c,lt,lid){return this.by(c,x=>x.linkType&&x.linkId?x.linkType+':'+x.linkId:'',lt+':'+lid)}
};

/* ---------- stato di connessione ---------- */
const live=()=>!!db&&conn==='live';
function recomputeConn(){
  if(!db)return;
  const st=COLS.map(c=>colState[c]);
  if(st.every(x=>x==='live')){conn='live';connErr=''}
  else if(st.some(x=>x==='error')){conn='error';connErr=COLS.filter(c=>colState[c]==='error').map(c=>COL_LABEL[c]||c).join(', ')}
  else conn='connecting';
}
const COL_LABEL={tasks:'attività',events:'eventi',properties:'immobili',owners:'proprietari',notes:'note',goals:'obiettivi',routines:'routine',done:'spunte routine',projects:'progetti',comments:'commenti',partners:'partner',experiences:'esperienze',contents:'contenuti',obligations:'adempimenti',reviews:'revisioni',attachments:'allegati',people:'persone'};
function canWrite(silent){if(!live()){if(!silent)toast(!db?'Non connesso: la modifica non può essere salvata':conn==='connecting'?'Connessione in corso: riprova tra un attimo':'Connessione interrotta: sto riprovando da solo. La modifica non è stata salvata.');return false}return true}
const rejected=()=>{const p=Promise.reject(new Error('offline'));p.catch(()=>{});return p};

/* ---------- coda di salvataggio ---------- */
const MAX_TRIES=4,RETRY_MS=[0,1000,2500,5000];
const isTransient=msg=>!/permission|denied|not.?allowed|invalid|too large|quota/i.test(msg);
function newOp(op,data){const rev=uid(),o={op,data:data?{...data,_rev:rev}:null,rev,state:'queued',tries:0,at:Date.now()};o.done=new Promise((res,rej)=>{o.res=res;o.rej=rej});o.done.catch(()=>{});return o}
function queue(c,id,op,d){
  const k=c+'/'+id;let q=docQ.get(k);if(!q)docQ.set(k,q={c,id,ops:[],busy:false});
  const last=q.ops[q.ops.length-1];let target;
  if(op==='delete'){
    /* le modifiche non ancora partite non servono più */
    q.ops=q.ops.filter(o=>o.state!=='queued'||(o.res(),false));
    target=newOp('delete',null);q.ops.push(target);
  }else if(last&&last.state==='queued'&&last.op!=='delete'){
    /* unisce alla modifica in attesa sullo stesso documento (create + modifiche rapide = una sola richiesta in più) */
    last.data={...last.data,...d,_rev:last.rev};target=last;
  }else if(op==='update'&&last&&last.op==='delete'&&last.state!=='failed'){
    const p=Promise.reject(new Error('deleted'));p.catch(()=>{});return p;
  }else{target=newOp(op,d);q.ops.push(target)}
  touch(c);paint();pump(q);
  return target.done;
}
async function pump(q){
  if(q.busy)return;
  const e=q.ops.find(o=>o.state==='queued'||o.state==='saving');
  if(!e||e.state==='saving')return;
  if(!live()){return}                         /* senza connessione resta in coda: riparte da solo al ritorno */
  q.busy=true;e.state='saving';e.tries++;paintPill();
  const sent=e.op==='delete'?null:{...e.data};
  try{
    const ref=db.collection(q.c).doc(q.id);
    if(e.op==='set')await ref.set(sent);else if(e.op==='update')await ref.update(sent);else await ref.delete();
    e.state='ok';e.res();
    setTimeout(()=>{const i=q.ops.indexOf(e);if(i>=0&&e.state==='ok'){q.ops.splice(0,i+1);cleanQ(q);touch(q.c);schedule()}},10000);
  }catch(err){
    const msg=String(err&&err.message||err||'errore');e.err=msg;
    const gone=e.op==='update'&&(/not.?found|no document|does not exist|non esiste/i.test(msg)||!S[q.c][q.id]);
    if(gone){e.state='gone';blockAfter(q,e,'gone');e.rej(err);report('Questa scheda è stata eliminata dall\'altro socio: la modifica non è stata salvata')}
    else if(isTransient(msg)&&e.tries<MAX_TRIES){e.state='queued';q.busy=false;setTimeout(()=>pump(q),RETRY_MS[e.tries]||9000);paintPill();return}
    else{e.state='failed';blockAfter(q,e,'failed');e.rej(err);report('Modifica non salvata: controlla la connessione e premi Riprova',err)}
    touch(q.c);paint(true);
  }finally{if(q.busy){q.busy=false;paintPill();pump(q)}}
}
/* se una modifica fallisce, quelle successive sullo stesso documento non partono (dipendono da lei) */
function blockAfter(q,e,st){let after=false;for(const o of q.ops){if(o===e){after=true;continue}if(after&&o.state==='queued'){o.state=st;o.err='bloccata da una modifica precedente non salvata';o.rej(new Error(o.err))}}}
function cleanQ(q){if(!q.ops.length)docQ.delete(q.c+'/'+q.id)}
const createdHere=new Set();
function create(c,obj){if(!canWrite())return null;const bad=validate(c,obj,null);if(bad){report(bad);return null}const id=obj.id||uid(),t=nowISO();createdHere.add(c+'/'+id);queue(c,id,'set',{...obj,id,createdBy:me,createdAt:t,updatedBy:me,updatedAt:t});return id}
function patch(c,id,ch){if(!id||!canWrite())return rejected();const bad=validate(c,ch,G(c,id));if(bad){report(bad);return rejected()}return queue(c,id,'update',{...ch,updatedBy:me,updatedAt:nowISO()})}
function remove(c,id){if(!id||!canWrite())return rejected();return queue(c,id,'delete',null)}
function retryFailed(){for(const q of docQ.values()){let any=false;for(const o of q.ops)if(o.state==='failed'){o.state='queued';o.tries=0;o.done=new Promise((res,rej)=>{o.res=res;o.rej=rej});o.done.catch(()=>{});any=true}if(any){touch(q.c);pump(q)}}paint(true)}
function discardFailed(){for(const q of [...docQ.values()]){const n=q.ops.length;q.ops=q.ops.filter(o=>o.state!=='failed'&&o.state!=='gone');if(q.ops.length!==n)touch(q.c);cleanQ(q)}paint(true)}
const pendCount=()=>{let s=0,f=0,g=0;for(const q of docQ.values())for(const o of q.ops){if(o.state==='saving'||o.state==='queued')s++;else if(o.state==='failed')f++;else if(o.state==='gone')g++}return {s,f,g}};
const myRevs=()=>{const r=new Set();for(const q of docQ.values())for(const o of q.ops)r.add(o.rev);return r};
const unsaved=()=>{for(const q of docQ.values())for(const o of q.ops)if(o.state!=='ok')return true;return false};
/* al ritorno della connessione: riparte tutto ciò che era in coda e ritenta ciò che era fallito per la rete */
function resumeAll(){for(const q of docQ.values()){for(const o of q.ops)if(o.state==='failed'&&isTransient(o.err||'')&&!/bloccata/.test(o.err||'')){o.state='queued';o.tries=0;o.done=new Promise((res,rej)=>{o.res=res;o.rej=rej});o.done.catch(()=>{})}else if(o.state==='failed'&&/bloccata/.test(o.err||'')){o.state='queued';o.done=new Promise((res,rej)=>{o.res=res;o.rej=rej});o.done.catch(()=>{})}pump(q)}}

/* ---------- errori: un solo punto per avvisare e registrare ---------- */
function report(msg,err){if(err)console.warn('[Nidu OS]',msg,err);try{toast(msg)}catch(e){}}

/* ---------- ricezione dal server ---------- */
function onSnap(c,snap){
  const o={};snap.docs.forEach(d=>{const v=d.data()||{};const k=v.id||d.id;o[k]={...v,id:k}});
  /* F7: avviso di conflitto basato sulle versioni, non sugli orologi */
  if(panel&&panel.c===c&&o[panel.id]&&S[c][panel.id]){const n=o[panel.id],old=S[c][panel.id];
    if((n._rev!==old._rev||n.updatedAt!==old.updatedAt)&&n.updatedBy&&n.updatedBy!==me)panel.conflict=n.updatedBy}
  S[c]=o;
  for(const q of [...docQ.values()]){
    if(q.c!==c)continue;const srv=o[q.id];
    /* conferma effettiva: il server mostra la versione scritta da questa modifica (o da una successiva) */
    let idx=-1;q.ops.forEach((e,i)=>{if(e.state==='failed'||e.state==='gone')return;if(e.op==='delete'?!srv&&(e.state==='saving'||e.state==='ok'):srv&&srv._rev===e.rev)idx=i});
    if(idx>=0)q.ops.splice(0,idx+1);
    /* F8: modifiche già confermate ma il server ha una versione più recente scritta da altri: mostra quella */
    while(q.ops.length&&q.ops[0].state==='ok'&&q.ops[0].op!=='delete'&&srv&&srv._rev!==q.ops[0].rev&&!myRevs().has(srv._rev)&&String(srv.updatedAt||'')>String(q.ops[0].data.updatedAt||''))q.ops.shift();
    cleanQ(q);
  }
  const wasLive=conn==='live';
  colState[c]='live';retryN[c]=0;loaded.add(c);recomputeConn();
  touch(c);if(c==='people')applyIdentity();if(!wasLive&&conn==='live')resumeAll();schedule();
}
function listen(c){
  try{unsub[c]&&unsub[c]()}catch(e){}
  try{
    unsub[c]=db.collection(c).onSnapshot(s=>onSnap(c,s),err=>{
      colState[c]='error';recomputeConn();if(!connErr)connErr=String(err&&err.message||'');paint(true);
      /* C4: l'ascolto riparte da solo, con attese crescenti */
      const n=retryN[c]=(retryN[c]||0)+1;setTimeout(()=>{if(colState[c]==='error')listen(c)},Math.min(60000,2000*2**(n-1)));
    });
  }catch(err){colState[c]='error';recomputeConn();paint(true);const n=retryN[c]=(retryN[c]||0)+1;setTimeout(()=>listen(c),Math.min(60000,2000*2**(n-1)))}
}

/* ---------- identità (F2) ---------- */
let me=ls.get('nidu-me','T');if(!['T','G'].includes(me))me='T';
let acct=null,identityLocked=false;
function applyIdentity(){
  if(!acct)return;
  const p=G('people',acct);
  /* versione web: se l'account è nell'elenco dei membri con T o G, l'identità è già nota */
  const who=p&&(p.who==='T'||p.who==='G')?p.who:(!p&&(window.__niduWho==='T'||window.__niduWho==='G')?window.__niduWho:'');
  if(who){if(me!==who){me=who;ls.set('nidu-me',me);seenPrev=ls.get(seenKey(),'')}identityLocked=true}
  else identityLocked=false;
}
/* l'account non è ancora associato a Teo o Gimmi: chiedilo una volta */
const askIdentity=()=>!!acct&&loaded.has('people')&&!(G('people',acct)||{}).who;
function setIdentity(who){if(!acct||!live())return;const p=G('people',acct);if(p)patch('people',acct,{who});else create('people',{id:acct,who});if(who==='T'||who==='G'){me=who;ls.set('nidu-me',me);seenPrev=ls.get(seenKey(),'')}identityLocked=who==='T'||who==='G'
}
