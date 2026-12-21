'use strict';
/* =========================================================
   AVVIO: database condiviso, allegati, identità
   ========================================================= */
paint(true);
setTimeout(()=>{if(!seenPrev)seenPrev=nowISO();ls.set(seenKey(),nowISO())},4000);
(async()=>{
  const giveUp=setTimeout(()=>{if(conn==='connecting'){conn='error';connErr='il database non risponde';paint(true)}},15000);
  let api=null;
  try{api=window.claude&&window.claude.use?await window.claude.use('db'):null}catch(e){api=null}
  if(!api){clearTimeout(giveUp);conn='none';paint(true);return}
  db=api;
  (async()=>{try{assets=await window.claude.use('assets')}catch(e){assets=null}if(panel)renderPanel(true)})();
  (async()=>{try{userApi=await window.claude.use('user');const id=userApi&&userApi.id?await userApi.id():null;acct=id?('u_'+String(id).replace(/[^\w-]/g,'_')).slice(0,120):null;applyIdentity();paint(true)}catch(e){acct=null}})();
  COLS.forEach(listen);
  const stop=setInterval(()=>{if(loaded.size){clearTimeout(giveUp);clearInterval(stop)}},300);
})();
