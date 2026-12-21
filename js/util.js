'use strict';
/* Nidu OS · utilità: DOM, testo sicuro, memoria locale, date */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const safeUrl=u=>/^https:\/\//i.test(String(u||'').trim())?String(u).trim():'';

/* ---------- date ---------- */
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const today=()=>ymd(new Date());
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const dowI=s=>(pd(s).getDay()+6)%7;
const fmt=s=>{if(!s)return'';const d=pd(s);return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}${d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():''}`};
const rel=s=>{if(!s)return'';const t=today();return s===t?'Oggi':s===addD(t,1)?'Domani':s===addD(t,-1)?'Ieri':fmt(s)};
const fmtLong=s=>{const d=pd(s);return `${DAYS[dowI(s)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`};
const tmin=t=>{if(!t||!/^\d\d?:\d\d$/.test(t))return null;const [h,m]=t.split(':').map(Number);return h*60+m};
const mtt=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const nowISO=()=>new Date().toISOString();
function isoWeek(d){const t=new Date(d.getFullYear(),d.getMonth(),d.getDate());t.setDate(t.getDate()-((t.getDay()+6)%7)+3);const f=new Date(t.getFullYear(),0,4);return t.getFullYear()+'-W'+pad(1+Math.round(((t-f)/864e5-3+((f.getDay()+6)%7))/7))}
function period(f,d){return f==='d'?ymd(d):f==='w'?isoWeek(d):f==='m'?d.getFullYear()+'-'+pad(d.getMonth()+1):f==='q'?d.getFullYear()+'-Q'+(Math.floor(d.getMonth()/3)+1):''+d.getFullYear()}

function addMonths(s,n){const d=pd(s),day=d.getDate(),t=new Date(d.getFullYear(),d.getMonth()+n,1),last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(day,last));return ymd(t)}
const weekStart=s=>addD(s,-dowI(s));
const weekOf=s=>isoWeek(pd(s));
const fmtShort=s=>{if(!s)return'';const d=pd(s);return `${DSH[dowI(s)].toLowerCase()} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`};
const plural=(n,one,many)=>n===1?one:many;
/* aggiorna il DOM solo se il contenuto è davvero cambiato (meno lavoro e niente perdita di focus) */
function setHTML(el,h,force){if(!el)return false;if(!force&&el._h===h)return false;el.innerHTML=h;el._h=h;return true}
const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t};
/* indirizzo di un file caricato: dentro Claude è /_blob/<id>; nella versione web lo fornisce la piattaforma */
const blobUrl=id=>window.__niduBlobUrl?window.__niduBlobUrl(id):'/_blob/'+encodeURIComponent(id);
