/* Nidu OS · configurazione della versione web.
   Valori da Supabase → Project Settings → API:
   - supabaseUrl: «Project URL»
   - supabaseAnonKey: chiave «anon public» (è pubblica per natura: i dati sono protetti
     dalle regole del database, che permettono l'accesso solo all'account di Nidu).
   NON inserire mai qui la chiave «service_role». */
window.NIDU_CONFIG=window.NIDU_CONFIG||{
  supabaseUrl:'https://dgupxqeewttwhhszwagy.supabase.co',
  supabaseAnonKey:'sb_publishable_OaHzvMVMFrtSOXDPl3rAqg_8aoXPp5X'
};
