'use strict';
/* Nidu OS · costanti di dominio (aree, fasi, stati, etichette). Convenzione: `owner` = responsabile (T/G/E); `ownerId` = proprietario (collezione owners). */
/* ---------- costanti ---------- */
const AREA={property:['Property','#2B5550'],esperienze:['Esperienze','#C98325'],marketing:['Marketing','#9A5A8E'],amministrazione:['Amministrazione','#3E6EA8'],generale:['Generale','#7C8986']};
const OLDAREA={ops:'generale',fin:'amministrazione',com:'property',exp:'esperienze',par:'esperienze',mkt:'marketing'};
const areaOf=x=>AREA[x&&x.area]?x.area:(OLDAREA[x&&x.area]||'generale');
const acol=a=>isDark()?(AREA_DARK[a]||AREA_DARK.generale):(AREA[a]||AREA.generale)[1];
const WHO={T:'Teo',G:'Gimmi',E:'Entrambi'},INI={T:'T',G:'G',E:'T+G'};
const TST={todo:'Da fare',doing:'In corso',waiting:'In attesa',done:'Fatto'};
const PRIO={1:'Alta',2:'Media',3:'Bassa'};
const STAGES=[['nuovo','Nuovo contatto'],['dacontattare','Da contattare'],['contattato','Primo contatto effettuato'],['appuntamento','Appuntamento / sopralluogo'],['proposta','Proposta commerciale'],['negoziazione','Negoziazione'],['acquisita','Acquisita'],['persa','Persa / archiviata']];
const STAGE=Object.fromEntries(STAGES);
const OPEN_ST=['nuovo','dacontattare','contattato','appuntamento','proposta','negoziazione'];
const CHANNEL={instagram:'Instagram',passaparola:'Passaparola',sito:'Sito',diretto:'Contatto diretto',portali:'Portali immobiliari',pm:'Altro Property Manager',amministratore:'Amministratore di condominio',agenzia:'Agenzia immobiliare',altro:'Altro'};
const PTYPE={appartamento:'Appartamento',villa:'Villa',villetta:'Villetta / casa indipendente',bb:'B&B / affittacamere',residence:'Residence / villaggio',altro:'Altro'};
const COLLAB={diretta:'Diretta con il proprietario',pm:'Tramite altro Property Manager'};
const NKIND={nota:'Nota',chiamata:'Chiamata',email:'Email',whatsapp:'WhatsApp',incontro:'Incontro'};
const HOR={breve:'Breve termine',medio:'Medio termine',lungo:'Lungo termine'};
const OLDHOR={'3m':'breve','12m':'medio','36m':'lungo'};
const horOf=g=>HOR[g.horizon]?g.horizon:(OLDHOR[g.horizon]||'breve');
const PERIOD={breve:['Mensile','Trimestrale','Traguardo operativo'],medio:['Semestrale','Annuale','Traguardo commerciale'],lungo:['Visione 3-5 anni','Posizionamento','Dimensione aziendale','Sviluppo territoriale','Risultati economici']};
const GSRC={manual:'Valore inserito a mano',prop_managed:'Immobili in gestione (dal CRM)',prop_acquired:'Immobili acquisiti da una data (dal CRM)',prop_pipeline:'Trattative aperte (dal CRM)',partners_active:'Partner attivi (CRM Esperienze)',partners_acquired:'Partner acquisiti da una data (CRM Esperienze)',experiences_published:'Esperienze pubblicate',contents_published:'Contenuti pubblicati da una data',tasks_done:'Attività completate (collegate o nei progetti dell\'obiettivo)'};
const GST={active:'Attivo',reached:'Raggiunto',paused:'In pausa',missed:'Non raggiunto'};
const FREQ={d:'Giornaliera',w:'Settimanale',m:'Mensile',q:'Trimestrale',y:'Annuale'};
const PST={on:'Attivo',wait:'In attesa',done:'Concluso'};
const DAYS=['lunedì','martedì','mercoledì','giovedì','venerdì','sabato','domenica'],DSH=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
const MONTHS=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const COLS=['tasks','events','properties','owners','notes','goals','routines','done','projects','comments','partners','experiences','contents','obligations','reviews','attachments','people'];
const KIND_LABEL={tasks:'Attività',events:'Evento',properties:'Immobile',goals:'Obiettivo',partners:'Partner',experiences:'Esperienza',contents:'Contenuto',obligations:'Adempimento',owners:'Proprietario',projects:'Progetto'};
/* --- Rilascio 2: Esperienze, Marketing, Amministrazione, Revisione --- */
const XSTAGES=[['individuato','Partner individuato'],['dacontattare','Da contattare'],['contattato','Contattato'],['trattativa','In trattativa'],['accordo','Accordo commerciale'],['onboarding','Onboarding'],['attivo','Pubblicato / Attivo'],['archiviato','Non concluso / Archiviato']];
const XSTAGE=Object.fromEntries(XSTAGES);
const XOPEN=['individuato','dacontattare','contattato','trattativa','accordo','onboarding'];
const XCAT={enogastronomia:'Enogastronomia',cultura:'Cultura e storia',artigianato:'Artigianato',natura:'Natura e outdoor',mare:'Mare',benessere:'Benessere',eventi:'Eventi',altro:'Altro'};
const XCOLLAB={commissione:'Commissione sulle prenotazioni',fee:'Fee fissa / consulenza',pacchetto:'Inserimento in pacchetti',promozione:'Promozione reciproca',altro:'Altro'};
const XPUB={bozza:'Bozza',preparazione:'In preparazione',pubblicata:'Pubblicata',sospesa:'Sospesa'};
const XBOOK={nidu:'Tramite Nidu',diretta:'Diretta con il partner',ota:'Piattaforme (GetYourGuide, Airbnb…)',richiesta:'Su richiesta'};
const CSTS=[['idea','Idea'],['darealizzare','Da realizzare'],['produzione','In produzione'],['revisione','In revisione'],['programmato','Programmato'],['pubblicato','Pubblicato']];
const CST=Object.fromEntries(CSTS);
const PLAT={instagram:'Instagram',facebook:'Facebook',tiktok:'TikTok',linkedin:'LinkedIn',youtube:'YouTube',sito:'Sito / blog',newsletter:'Newsletter',altro:'Altro'};
const CFMT={reel:'Reel',post:'Post',carosello:'Carosello',stories:'Stories',video:'Video',articolo:'Articolo',altro:'Altro'};
const OCAT={immobili:'Adempimenti immobili',ospiti:'Obblighi ospiti',azienda:'Amministrazione aziendale'};
const OSUB={immobili:['CIN e BDSR','SCIA e pratiche','Documentazione immobile','Controlli e rinnovi'],ospiti:['Alloggiati Web','Statistiche (ROSS1000)','Tassa di soggiorno','Rendicontazioni comunali'],azienda:['Fatture','Pagamenti','IVA','INPS','Imposte e scadenze fiscali','Commercialista','PEC','Documentazione societaria']};
const OFREQ={once:'Una tantum',m:'Mensile',q:'Trimestrale',s:'Semestrale',y:'Annuale'};
const OST={todo:'Da fare',doing:'In corso',done:'Fatto'};
const STAGEF=c=>c==='contents'?'status':'stage';
const STAGESOF={properties:STAGES,partners:XSTAGES,contents:CSTS};


const OSTEP={m:1,q:3,s:6,y:12};
/* griglia oraria del calendario: un solo posto per ora di inizio, fine e altezza di un'ora */
const CAL_H0=6,CAL_H1=23,CAL_HPX=48;
const LINKT={properties:'Immobile',partners:'Partner',experiences:'Esperienza',contents:'Contenuto marketing',obligations:'Adempimento',goals:'Obiettivo',events:'Evento'};
/* colori area più chiari per il tema scuro */
const AREA_DARK={property:'#6AA39A',esperienze:'#E3A34E',marketing:'#C58BBA',amministrazione:'#7FA6DA',generale:'#9AA8A4'};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)};
