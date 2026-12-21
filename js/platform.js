'use strict';
/* =========================================================
   Nidu OS · piattaforma web (GitHub Pages + Supabase)
   Fornisce window.claude.use('db' | 'assets' | 'user') con la STESSA interfaccia
   del database di Claude, così il resto dell'app non cambia:
     db.collection(c).onSnapshot(cb, errCb) · db.collection(c).doc(id).set/update/delete
   Dati: tabella `docs` (collection, id, data jsonb). Allegati: archivio privato «attachments».
   Accesso: un'unica utenza di Nidu (email + password); chi sta usando l'app si sceglie
   col selettore Teo/Gimmi, come nella versione dentro Claude.
   Dentro Claude (o nei test) window.claude esiste già e questo file non fa nulla.
   ========================================================= */
(function(){
  if(window.claude&&window.claude.use)return;
  const CFG=window.NIDU_CONFIG||{};
  const ready=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey&&window.supabase);
  let sb=null,session=null,authWait=null;
  const BUCKET='attachments';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ---------- schermata di accesso ---------- */
  function gate(html){let g=document.getElementById('gate');if(!g){g=document.createElement('div');g.id='gate';document.body.appendChild(g)}g.innerHTML=`<div class="gcard"><svg class="glogo" viewBox="0 0 673 234" aria-label="nidu"><use href="#nlogo"/></svg>${html}</div>`;return g}
  function closeGate(){const g=document.getElementById('gate');if(g)g.remove()}
  function loginForm(msg){
    const g=gate(`<h1>Nidu OS</h1><p class="gsub">Accedi con l'account di Nidu</p>
      <form id="gform" autocomplete="on"><label>Email<input name="email" type="email" autocomplete="username" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="gbtn">Entra</button><p class="gmsg" role="alert">${esc(msg||'')}</p></form>
      <button class="glink" id="gforgot" type="button">Password dimenticata?</button>`);
    g.querySelector('#gform').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;b.textContent='Accesso…';
      const {error}=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.password.value});
      if(error){b.disabled=false;b.textContent='Entra';f.querySelector('.gmsg').textContent=/invalid/i.test(error.message)?'Email o password non corrette.':'Accesso non riuscito: '+error.message}};
    g.querySelector('#gforgot').onclick=async()=>{const em=g.querySelector('[name=email]').value.trim();const m=g.querySelector('.gmsg');
      if(!em){m.textContent='Scrivi prima la tua email qui sopra.';return}
      const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});
      m.textContent=error?'Invio non riuscito: '+error.message:'Ti ho mandato un\'email con il link per scegliere una nuova password.'};
  }
  function newPasswordForm(){
    const g=gate(`<h1>Nuova password</h1><form id="gpw"><label>Nuova password (almeno 8 caratteri)<input name="p" type="password" minlength="8" autocomplete="new-password" required></label><button class="gbtn">Salva</button><p class="gmsg" role="alert"></p></form>`);
    g.querySelector('#gpw').onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.updateUser({password:e.target.p.value});
      if(error)g.querySelector('.gmsg').textContent='Non salvata: '+error.message;else{closeGate();history.replaceState(null,'',location.pathname+'#dashboard');location.reload()}};
  }

  /* ---------- database con l'interfaccia di Claude ---------- */
  const listeners=new Map();      // collection -> Set<{cb,err}>
  const cache=new Map();          // collection -> Map(id -> data)
  /* un solo collegamento in tempo reale: non si riapre mentre si sta ancora aprendo,
     e gli avvisi dei collegamenti vecchi (già chiusi) vengono ignorati */
  let channel=null,chanState='idle',chanGen=0,chanRetry=null,pendingFail=null,hadGap=false;
  const GRACE_MS=5000;  /* uno scollegamento più breve di così (tipico all'apertura) non viene mostrato */
  const snapOf=c=>{const m=cache.get(c)||new Map();return {docs:[...m.entries()].map(([id,d])=>({id,data:()=>d}))}};
  const emit=c=>{const s=listeners.get(c);if(s)for(const l of s)try{l.cb(snapOf(c))}catch(e){console.error(e)}};
  const fail=(c,err)=>{const s=listeners.get(c);if(s)for(const l of s)try{l.err&&l.err(err)}catch(e){}};
  function resync(){for(const c of [...listeners.keys()])loadCollection(c).then(()=>emit(c)).catch(()=>{})}
  function ensureChannel(force){
    if(!force&&channel&&(chanState==='ok'||chanState==='connecting'))return;
    if(chanRetry){clearTimeout(chanRetry);chanRetry=null}
    if(channel){const old=channel;channel=null;try{sb.removeChannel(old)}catch(e){}}
    const gen=++chanGen;chanState='connecting';
    channel=sb.channel('nidu-docs-'+gen).on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{
      if(gen!==chanGen)return;
      const row=p.eventType==='DELETE'?p.old:p.new;if(!row||!row.collection)return;
      const m=cache.get(row.collection);if(!m)return;
      if(p.eventType==='DELETE')m.delete(row.id);else m.set(row.id,Object.freeze({...(row.data||{})}));
      emit(row.collection);
    }).subscribe(st=>{
      if(gen!==chanGen)return;
      if(st==='SUBSCRIBED'){
        chanState='ok';
        if(pendingFail){clearTimeout(pendingFail);pendingFail=null}
        if(hadGap){hadGap=false;resync()}  /* recupera le modifiche arrivate durante lo scollegamento */
        return;
      }
      if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'){
        if(chanState==='error')return;
        chanState='error';hadGap=true;
        if(!pendingFail)pendingFail=setTimeout(()=>{pendingFail=null;if(chanState!=='ok'){const e=new Error('connessione in tempo reale persa ('+st+')');for(const c of listeners.keys())fail(c,e)}},GRACE_MS);
        chanRetry=setTimeout(()=>{chanRetry=null;if(chanState==='error')ensureChannel(true)},1500);
      }
    });
  }
  async function loadCollection(c){
    const m=new Map();let from=0;
    for(;;){const {data,error}=await sb.from('docs').select('id,data').eq('collection',c).range(from,from+999);
      if(error)throw error;for(const r of data)m.set(r.id,Object.freeze({...(r.data||{})}));if(data.length<1000)break;from+=1000}
    cache.set(c,m);
  }
  const db={collection(c){return {
    onSnapshot(cb,err){
      let s=listeners.get(c);if(!s)listeners.set(c,s=new Set());const l={cb,err};s.add(l);
      ensureChannel();
      /* il canale viene aperto prima del caricamento: le modifiche arrivate nel frattempo non si perdono */
      loadCollection(c).then(()=>{if(s.has(l))cb(snapOf(c))}).catch(e=>{if(s.has(l)&&err)err(e)});
      return ()=>{s.delete(l)};
    },
    doc(id){return {
      async set(data){const {error}=await sb.from('docs').upsert({collection:c,id,data,updated_at:new Date().toISOString()});if(error)throw new Error(error.message)},
      async update(patch){const {error}=await sb.rpc('doc_update',{p_collection:c,p_id:id,p_patch:patch});if(error)throw new Error(/not found|P0002/i.test(error.message+error.code)?'not found':error.message)},
      async delete(){const {error}=await sb.from('docs').delete().eq('collection',c).eq('id',id);if(error)throw new Error(error.message)}
    }}
  }}};

  /* ---------- allegati: archivio privato, apertura con link temporaneo ---------- */
  const assets={async upload(file){
    const safe=String(file.name||'file').normalize('NFKD').replace(/[^\w.-]+/g,'_').slice(-80);
    const path=`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}-${safe}`;
    const {error}=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
    if(error)throw new Error(error.message);
    return {id:path,url:'#blob:'+path,contentType:file.type||''};
  }};
  window.__niduBlobUrl=id=>'#blob:'+encodeURIComponent(id);
  document.addEventListener('click',async e=>{
    const a=e.target.closest&&e.target.closest('a[href^="#blob:"]');if(!a)return;e.preventDefault();e.stopPropagation();
    const path=decodeURIComponent(a.getAttribute('href').slice(6));const w=window.open('','_blank');
    const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(path,300);
    if(error||!data){if(w)w.close();alertBox('Non riesco ad aprire il documento: '+(error?error.message:''));return}
    if(w)w.location=data.signedUrl;else location.href=data.signedUrl;
  },true);
  function alertBox(t){try{toast(t)}catch(e){console.warn(t)}}

  /* ---------- utente ---------- */
  /* accesso unico condiviso: nessun id per persona, chi usa l'app si sceglie col selettore Teo/Gimmi */
  const user={id:async()=>null,me:async()=>session&&session.user?{id:session.user.id}:null,isOwner:async()=>true,canEdit:async()=>true,can:async()=>true};

  /* ---------- account: esci, scarica una copia, importa ---------- */
  window.__niduLogout=async()=>{await sb.auth.signOut();location.reload()};
  window.__niduExport=async()=>{
    const {data,error}=await sb.from('docs').select('collection,id,data,updated_at').range(0,49999);if(error){alertBox('Copia non riuscita: '+error.message);return}
    const out={app:'Nidu OS',date:new Date().toISOString().slice(0,10),collections:{}};
    for(const r of data)(out.collections[r.collection]=out.collections[r.collection]||[]).push({id:r.id,data:r.data,updatedAt:r.updated_at});
    const blob=new Blob([JSON.stringify(out,null,1)],{type:'application/json'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=`NiduOS-dati-${out.date}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  };
  /* importazione del backup (formato delle copie di sicurezza di Nidu OS): solo se il database è vuoto */
  async function importPrompt(){
    const g=gate(`<h1>Benvenuti nella nuova Nidu OS</h1><p class="gsub">Il database è vuoto. Carica la copia dei dati della versione in Claude (file <b>NiduOS-dati-….json</b>) per ritrovare tutto com'era.</p>
      <label class="gfile">Scegli il file<input type="file" id="gimp" accept="application/json,.json"></label><p class="gmsg" role="alert"></p>
      <button class="glink" id="gskip" type="button">Inizia senza dati</button>`);
    return new Promise(res=>{
      g.querySelector('#gskip').onclick=()=>{closeGate();res()};
      g.querySelector('#gimp').onchange=async e=>{const m=g.querySelector('.gmsg');try{
        const j=JSON.parse(await e.target.files[0].text()),cols=j.collections||{};const rows=[];
        for(const [c,list] of Object.entries(cols))for(const d of list||[]){const id=d.id||(d.data&&d.data.id);if(id&&d.data)rows.push({collection:c,id,data:d.data})}
        if(!rows.length){m.textContent='Il file non contiene dati di Nidu OS.';return}
        for(let i=0;i<rows.length;i+=200){m.textContent=`Importo… ${Math.min(i+200,rows.length)} di ${rows.length}`;const {error}=await sb.from('docs').upsert(rows.slice(i,i+200));if(error)throw error}
        m.textContent=`Fatto: ${rows.length} schede importate.`;setTimeout(()=>{closeGate();res()},700);
      }catch(err){m.textContent='Importazione non riuscita: '+(err.message||err)}};
    });
  }

  function paintAcct(){const a=document.getElementById('acct');if(a)a.innerHTML=`<button type="button" onclick="window.__niduExport()">Scarica una copia dei dati</button><button type="button" onclick="window.__niduLogout()">Esci</button>`}
  /* ---------- avvio ---------- */
  function startAuth(){
    if(authWait)return authWait;
    authWait=new Promise(async resolve=>{
      if(!ready){gate(`<h1>Nidu OS</h1><p class="gsub">Configurazione mancante: inserisci l'indirizzo e la chiave pubblica di Supabase in <b>js/nidu-config.js</b>.</p>`);return}
      sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},realtime:{params:{eventsPerSecond:20}}});
      let done=false;
      const go=async s=>{if(done||!s)return;done=true;session=s;sb.realtime.setAuth(s.access_token);
        const {count,error}=await sb.from('docs').select('id',{count:'exact',head:true});
        if(error&&/permission|policy|denied|rls/i.test(error.message)){gate(`<h1>Accesso non autorizzato</h1><p class="gsub">L'account ${esc(s.user.email)} non è tra quelli abilitati a Nidu OS.</p><button class="gbtn" onclick="window.__niduLogout()">Esci</button>`);return}
        if(!error&&count===0)await importPrompt();
        closeGate();paintAcct();resolve();};
      sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY'){newPasswordForm();return}if(s){session=s;if(s.access_token)sb.realtime.setAuth(s.access_token);go(s)}});
      const {data}=await sb.auth.getSession();if(data.session)go(data.session);else if(!/type=recovery/.test(location.hash))loginForm();
      window.addEventListener('online',()=>ensureChannel(true));
    });
    return authWait;
  }
  window.claude={use:async name=>{
    if(name==='db'){await startAuth();return db}
    if(name==='assets'){await startAuth();return assets}
    if(name==='user'){await startAuth();return user}
    return null;
  }};
  /* service worker: l'app si apre al volo e funziona come app installata */
  if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
