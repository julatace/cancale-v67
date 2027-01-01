import {normAdresse,estAdresseCollectrice,sansEtiquette} from './proprietaire-email.js';
import {filtreBoite,rubriqueConnue,rubriqueEmail,filtreRang,rangEmail,RANGS_TRI,RUBRIQUES_BOITE,PIECES_MAX} from './boite-email.js';
import {TEXTE_MAX} from './resume-email.js';
import {LUS_ID,etatLus,estLu} from './emails-lus.js';
import {origineLue,PREFIXE_HTML} from './email-html.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { annoterAchatsKops } from './kops-emails.js';   // (29 déc., lot kops-achats) « Achat via Kops », par identité   // (11 nov.) chaque appel sortant a un délai
// Une règle (§11) : à quel compte Vinted une adresse de réception appartient.
// Lue par la réception ET par le journal — l'adresse décide, jamais le texte.
function reglesComptes({registre,main,comptes,etats}){
 if(comptes.length>500)throw Error('comptes-trop-nombreux');
 const correspondances=main[0]?.emails||{},labels=main[0]?.labels||{};
 const declarees=[...new Set(Object.keys(registre[0]?.data?.adresses||{}).map(normAdresse))].filter(a=>!estAdresseCollectrice(a));
 const etatsComptes=etats[0]?.data?.comptes||{};
 const associes=adresse=>Object.entries(correspondances).filter(([,em])=>normAdresse(em)===adresse).map(([id])=>({id,nom:String(comptes.find(c=>String(c.vinted_user_id)===id)?.login||labels[id]||'Compte Vinted').slice(0,100),existe:comptes.some(c=>String(c.vinted_user_id)===id),bloque:etatsComptes[id]?.etat==='banni',etatLuLe:etatsComptes[id]?.at||null}));
 const adresseSuivie=a=>declarees.includes(normAdresse(a))?normAdresse(a):declarees.includes(sansEtiquette(a))?sansEtiquette(a):normAdresse(a);
 return {correspondances,declarees,associes,adresseSuivie};
}
const lecteur=({url,headers,fetcher})=>async(query,table='app_data')=>{
 const r=await fetcher(`${url}/rest/v1/${table}?${query}`,{headers});
 if(!r.ok)throw Error('reception-indisponible');
 const j=await r.json();if(!Array.isArray(j))throw Error('reception-indisponible');return j;
};
const lectureComptes=(lire,owner)=>Promise.all([
 lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.vrm_email_owners&select=data&limit=1`),
 lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.main&select=emails:data->vinted_account_emails,labels:data->vinted_account_labels&limit=1`),
 lire(`owner=eq.${encodeURIComponent(owner)}&select=vinted_user_id,login&limit=501`,'vinted_accounts'),
 lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.panel_comptes_etat&select=data&limit=1`),
]);

// ── LE JOURNAL « TES EMAILS, CE QUE VRM EN A FAIT » (31 oct.) ───────────────
// Une PAGE de 20 emails, du plus récent au plus ancien, en colonnes projetées
// (jamais `select=data`, §4.4) : ni corps, ni texte, ni pièce jointe. Le texte
// d'un email se lit à part (`lireTexteEmail`), un email à la fois.
// Les compteurs portent sur les JOURNAL_COMPTES derniers emails (deux
// scalaires par ligne) et le disent (`sur`).
export const JOURNAL_PAGE=20, JOURNAL_COMPTES=200;
export const JOURNAL_TYPES={colis:['suivi'],bordereau:['bordereau'],vente:['vente','finalisation','vente-vestiaire'],achat:['achat'],messages:['offre','message','favori','action'],incompris:['ignoré'],autre:['connu-sans-action','information']};
const PROJECTION='id,at:data->>at,etat:data->>etat,type:data->>type,subject:data->>subject,from:data->>from,sourceDate:data->>sourceDate,adresses:data->adresses,resume:data->resume,pieces:data->pieces';
// (6 nov., onglets C) LA RECHERCHE de la boîte : quelques mots cherchés dans ce que
// la ligne de suivi porte déjà (sujet, expéditeur, article lu, code de retrait, n°
// de suivi) — côté base, sur TOUTES ses lignes (jamais « dans les 20 chargées »).
// Le texte est réduit à des lettres, chiffres, espaces et `@ . _ - '` (aucune
// virgule, parenthèse ni guillemet), puis mis entre guillemets : rien ne peut sortir
// du filtre PostgREST. Moins de 2 caractères ⇒ aucun filtre.
export function motsRecherche(q){
 return String(q||'').normalize('NFC').replace(/[^\p{L}\p{N} @._'’-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,60);
}
export function filtreRecherche(q){
 const m=motsRecherche(q);if(m.length<2)return '';
 const motif='*'+m.split(' ').join('*')+'*';
 return 'or='+encodeURIComponent('('+['data->>subject','data->>from','data->resume->>a','data->resume->>code','data->resume->>s'].map(c=>`${c}.ilike."${motif}"`).join(',')+')');
}
// (6 nov., v36) La boîte : `nonlus=1` (seulement les non-lus, la règle
// api/_lib/emails-lus.js) et `parPage` (20 ou 50 : la boîte charge 50 lignes par
// page, le journal de Réglages garde 20). Chaque ligne porte `lu` (true · false ·
// null = la ligne des lus n'a pas pu être lue — jamais « lu » par défaut).
export const PAGES_PERMISES=[20,50];
// (29 déc., revue e-mails #31) La dernière page servie, DITE : au-delà, `suite` est faux et `plafond` vrai (jamais la même page redonnée
// comme une suite, ce qui faisait boucler le défilement sans fin).
export const PAGE_MAX_JOURNAL=50;
const lireLus=async(lire,o)=>{try{const l=await lire(`owner=eq.${o}&id=eq.${LUS_ID}&select=data&limit=1`);return etatLus(l[0]&&l[0].data&&typeof l[0].data==='object'?l[0].data:undefined);}catch(_){return null;}};
export async function lireJournalEmail({owner,url,headers,fetcher=fetchAvecDelai,page=0,etat='',type='',adresse='',boite='',cherche='',compteSeul=false,nonlus=false,parPage=JOURNAL_PAGE,tri=''}){
 if(!owner || owner==='00000000-0000-0000-0000-000000000000')throw Error('connexion-requise');
 const lire=lecteur({url,headers,fetcher}),o=encodeURIComponent(owner);
 const p=Math.max(0,Math.min(PAGE_MAX_JOURNAL,Number.parseInt(page,10)||0));
 const filtres=[];
 if(etat==='a-verifier'||etat==='erreur'||etat==='integre')filtres.push(`data->>etat=eq.${etat}`);
 if(JOURNAL_TYPES[type])filtres.push(`data->>type=in.(${JOURNAL_TYPES[type].map(t=>encodeURIComponent(t)).join(',')})`);
 // (5 nov.) La boîte de réception : une rubrique (api/_lib/boite-email.js, une règle).
 if(boite&&!rubriqueConnue(boite))throw Error('rubrique');
 if(boite)filtres.push(filtreBoite(boite));
 // (26 déc.) Le tri fin de l'extension (`tri` : un rang, ou « tout » pour les seuls nombres par rang).
 if(tri&&tri!=='tout'&&!RANGS_TRI.includes(tri))throw Error('rubrique');
 if(tri&&tri!=='tout')filtres.push(filtreRang(tri));
 const adr=normAdresse(adresse);
 const parAdresse=adr&&adr.includes('@')&&adr.length<=254?`data->adresses=cs.${encodeURIComponent(JSON.stringify([adr]))}`:'';
 if(parAdresse)filtres.push(parAdresse);
 const parMots=filtreRecherche(cherche);
 if(parMots)filtres.push(parMots);
 const f=filtres.length?'&'+filtres.join('&'):'';
 // (revue du 5 nov.) Les compteurs suivent le COMPTE choisi (adresse de
 // réception) : sinon « Ventes 7 » s'affichait à côté d'une liste filtrée sur une
 // adresse qui n'en a que 3. Ils ne suivent NI l'état NI la rubrique (ce sont
 // eux qui les comptent). `compteurs.adresse` dit sur quelle adresse ils portent.
 const etats=lire(`owner=eq.${o}&id=like.email_reception_*${parAdresse?'&'+parAdresse:''}&select=${compteSeul?'':'id,at:data->>at,'}etat:data->>etat,type:data->>type,code:data->resume->>code${tri?',st:data->resume->>st,sens:data->resume->>sens,f:data->resume->>f':''}&order=data->>at.desc,id.asc&limit=${JOURNAL_COMPTES+1}`);
 const portee=c=>parAdresse?{...c,adresse:adr}:c;
 // Les compteurs seuls (Colis) : deux scalaires par ligne, sans les lus (une lecture).
 if(compteSeul){const l=await etats;const c=compter(l,null);delete c.nonLus;return {ok:true,compteurs:portee(c)};}
 const lus=lireLus(lire,o);
 const pp=PAGES_PERMISES.includes(Number(parPage))?Number(parPage):JOURNAL_PAGE;
 // « Non lus » : les lignes rangées APRÈS `jusqua` (bornées) + celles qu'il a remises
 // non lues, filtrées par la même règle ; la page est découpée ici. État pas su ⇒ 503 côté route.
 const lireNonLus=async()=>{
  const el=await lus;if(!el)throw Error('lus-indisponibles');
  const iso=new Date(el.jusqua).toISOString();
  const ats=[...el.nonlus.values()].sort((a,b)=>b-a).slice(0,60).map(t=>new Date(t).toISOString());
  const [apres,remis]=await Promise.all([
   lire(`owner=eq.${o}&id=like.email_reception_*${f}&data->>at=gt.${encodeURIComponent(iso)}&select=${PROJECTION}&order=data->>at.desc,id.asc&limit=600`),
   ats.length?lire(`owner=eq.${o}&id=like.email_reception_*${f}&data->>at=in.(${ats.map(a=>encodeURIComponent('"'+a+'"')).join(',')})&select=${PROJECTION}&limit=60`):Promise.resolve([]),
  ]);
  const vus=new Set(),tous=[];for(const x of [...apres,...remis]){if(vus.has(x.id))continue;vus.add(x.id);if(estLu({id:x.id,at:x.at},el)===false)tous.push(x);}
  tous.sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))||String(a.id).localeCompare(String(b.id)));
  return tous.slice(p*pp,p*pp+pp+1);
 };
 const [lignes,l,[registre,main,comptes,etatsC],el]=await Promise.all([
  nonlus?lireNonLus():lire(`owner=eq.${o}&id=like.email_reception_*${f}&select=${PROJECTION}&order=data->>at.desc,id.asc&limit=${pp+1}&offset=${p*pp}`),
  etats,lectureComptes(lire,owner),lus,
 ]);
 const {correspondances,declarees,associes,adresseSuivie}=reglesComptes({registre,main,comptes,etats:etatsC});
 const date=v=>Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const emails=lignes.slice(0,pp).map(x=>{
  const adresses=[...new Set((Array.isArray(x.adresses)?x.adresses:[]).map(adresseSuivie))].slice(0,5);
  const lies=[...new Map(adresses.flatMap(associes).map(c=>[c.id,c])).values()];
  const r=x.resume&&typeof x.resume==='object'&&!Array.isArray(x.resume)?x.resume:null;
  return {id:String(x.id),at:date(x.at),sourceDate:date(x.sourceDate),etat:['integre','a-verifier','erreur'].includes(x.etat)?x.etat:'a-verifier',type:String(x.type||'information').slice(0,40),subject:String(x.subject||'').slice(0,200),from:String(x.from||'').slice(0,160),adresses,compte:lies.length===1?{id:lies[0].id,nom:lies[0].nom}:null,compteAmbigu:lies.length>1,resume:r&&JSON.stringify(r).length<=600?r:null,pj:Array.isArray(x.pieces)?Math.min(x.pieces.length,PIECES_MAX):null,lu:estLu({id:x.id,at:x.at},el)};
 });
 await annoterAchatsKops(emails,{lire,owner});   // (29 déc.) l'achat Kops de CHAQUE e-mail, par SON n° (une lecture, scalaires ; ratée ⇒ rien)
 const adresses=[...new Set([...declarees,...Object.values(correspondances).map(normAdresse).filter(a=>a.includes('@')&&!estAdresseCollectrice(a))])].map(a=>{const c=associes(a);return {adresse:a,nom:c.length===1?c[0].nom:'',comptes:c.map(x=>({id:x.id,nom:x.nom,existe:x.existe}))};});   // (4 déc.) le choix de compte relie PAR IDENTITÉ (src/choixCompte.js)
 return {ok:true,page:p,parPage:pp,suite:lignes.length>pp&&p<PAGE_MAX_JOURNAL,plafond:lignes.length>pp&&p>=PAGE_MAX_JOURNAL,emails,compteurs:portee(compter(l,el,tri)),adresses,cherche:parMots?motsRecherche(cherche):'',nonlus:!!nonlus,lus:el?'lu':'pas-su',dernierAt:!parAdresse&&l[0]&&Number.isFinite(Date.parse(l[0].at))?new Date(l[0].at).toISOString():null};
}
function compter(l,el,tri){
 const lignes=l.slice(0,JOURNAL_COMPTES);
 const n=k=>lignes.filter(k).length;
 // (5 nov.) Par rubrique de la boîte : la même règle que l'étiquette (`rubriqueEmail`).
 const parRubrique={};for(const {id} of RUBRIQUES_BOITE)if(id)parRubrique[id]=0;
 for(const x of lignes){const r=rubriqueEmail({type:x.type,resume:x.code?{code:String(x.code)}:null});parRubrique[r]++;if(r==='codes')parRubrique.colis++;}
 // (6 nov., v36) Les non-lus parmi ces mêmes lignes (`null` si l'état des lus n'est pas su).
 const nonLus=el?lignes.filter(x=>estLu({id:x.id,at:x.at},el)===false).length:null;
 // (26 déc.) Par rang du tri fin : la même règle que son filtre (`rangEmail`).
 let parRang;if(tri){parRang=Object.fromEntries(RANGS_TRI.map(k=>[k,0]));for(const x of lignes)parRang[rangEmail({type:x.type,resume:{st:x.st,sens:x.sens,f:x.f}})]++;}
 return {...(parRang?{parRang}:{}),sur:lignes.length,plus:l.length>JOURNAL_COMPTES,nonLus,integre:n(x=>x.etat==='integre'),aVerifier:n(x=>x.etat!=='integre'&&x.etat!=='erreur'),erreur:n(x=>x.etat==='erreur'),incompris:n(x=>x.type==='ignoré'),parRubrique};
}
// Le texte gardé d'UN email (sur son clic). L'id est celui de SA ligne de
// suivi ; la lecture est filtrée par son propriétaire. Absent ⇒ null (classé
// avant le 31 oct., ou email sans texte) — jamais un texte inventé.
export async function lireTexteEmail({owner,url,headers,fetcher=fetchAvecDelai,id}){
 if(!owner || owner==='00000000-0000-0000-0000-000000000000')throw Error('connexion-requise');
 const m=/^email_reception_([0-9a-f]{16,64})$/.exec(String(id||''));
 if(!m)throw Error('identifiant');
 const lire=lecteur({url,headers,fetcher});
 const r=await lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.email_texte_${m[1]}&select=texte:data->>texte&limit=1`);
 const t=r[0]&&typeof r[0].texte==='string'?r[0].texte.slice(0,2000):null;
 return {ok:true,id:m[0],texte:t};
}

// (5 nov.) LIRE UN EMAIL dans la boîte de réception : sa ligne de suivi en
// scalaires projetés (jamais `select=data`, §4.4) + son texte gardé + la liste
// de ses pièces jointes. Filtré par SON owner. Les pièces : `null` = liste non
// gardée (email classé avant le 5 nov.), `[]` = aucune pièce lue.
// (6 nov.) `html` : le HTML d'origine ASSAINI (api/_lib/email-html.js), lu dans SA
// ligne `email_html_*` et RÉ-ASSAINI ici — demandé seulement par la lecture d'UN
// e-mail (jamais par une liste), pas en mode stream. Lecture ratée ⇒ `origine:null`
// (pas su) : l'e-mail s'ouvre quand même, avec son texte.
const PROJECTION_HTML='html:data->>html,trop:data->>trop,octets:data->>octets,pixels:data->>pixels,at:data->>at';
export async function lireEmailBoite({owner,url,headers,fetcher=fetchAvecDelai,id,html=false,maintenant=Date.now()}){
 if(!owner || owner==='00000000-0000-0000-0000-000000000000')throw Error('connexion-requise');
 const m=/^email_reception_([0-9a-f]{16,64})$/.exec(String(id||''));
 if(!m)throw Error('identifiant');
 const lire=lecteur({url,headers,fetcher}),o=encodeURIComponent(owner);
 const [lignes,textes,[registre,main,comptes,etatsC]]=await Promise.all([
  lire(`owner=eq.${o}&id=eq.${m[0]}&select=${PROJECTION},receivedAt:data->>receivedAt&limit=1`),
  lire(`owner=eq.${o}&id=eq.email_texte_${m[1]}&select=texte:data->>texte&limit=1`),
  lectureComptes(lire,owner),
 ]);
 const x=lignes[0];
 if(!x)return {ok:true,id:m[0],email:null};
 let origine;
 if(html){try{const h=await lire(`owner=eq.${o}&id=eq.${PREFIXE_HTML}${m[1]}&select=${PROJECTION_HTML}&limit=1`);origine=origineLue(h[0]||null,{type:x.type,resume:x.resume,at:x.at},maintenant);}catch(_){origine=null;}}
 const {associes,adresseSuivie}=reglesComptes({registre,main,comptes,etats:etatsC});
 const date=v=>Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const adresses=[...new Set((Array.isArray(x.adresses)?x.adresses:[]).map(adresseSuivie))].slice(0,5);
 const lies=[...new Map(adresses.flatMap(associes).map(c=>[c.id,c])).values()];
 const r=x.resume&&typeof x.resume==='object'&&!Array.isArray(x.resume)?x.resume:null;
 const pieces=Array.isArray(x.pieces)?x.pieces.slice(0,PIECES_MAX).map(p=>({n:String(p&&p.n||'sans nom').slice(0,120),t:String(p&&p.t||'').slice(0,60),o:Number.isFinite(p&&p.o)?p.o:null})):null;
 const texte=textes[0]&&typeof textes[0].texte==='string'?textes[0].texte.slice(0,2000):null;
 // (revue du 5 nov.) La réception ne garde que TEXTE_MAX caractères (+ « … ») :
 // un texte coupé est un EXTRAIT, et l'écran le dit (jamais présenté comme entier).
 const texteCoupe=texte==null?null:texte.length>TEXTE_MAX&&texte.endsWith('…');
 const email={id:m[0],at:date(x.at),sourceDate:date(x.sourceDate),receivedAt:date(x.receivedAt),etat:['integre','a-verifier','erreur'].includes(x.etat)?x.etat:'a-verifier',type:String(x.type||'information').slice(0,40),subject:String(x.subject||'').slice(0,300),from:String(x.from||'').slice(0,200),adresses,compte:lies.length===1?{id:lies[0].id,nom:lies[0].nom}:null,compteAmbigu:lies.length>1,resume:r&&JSON.stringify(r).length<=600?r:null,pieces,texte,texteCoupe,...(html?{origine}:{})};
 await annoterAchatsKops([email],{lire,owner});   // (29 déc.) « Achat via Kops », par SON n°
 return {ok:true,id:m[0],email};
}

// Lecture exclusivement sous le propriétaire authentifié. Aucun corps d’email,
// document ou compteur d’un autre utilisateur ne quitte cette projection.
export async function lireReceptionEmail({owner,url,headers,fetcher=fetchAvecDelai}) {
 if(!owner || owner==='00000000-0000-0000-0000-000000000000')throw Error('connexion-requise');
 const lire=async(query,table='app_data')=>{
  const r=await fetcher(`${url}/rest/v1/${table}?${query}`,{headers});
  if(!r.ok)throw Error('reception-indisponible');
  const j=await r.json();if(!Array.isArray(j))throw Error('reception-indisponible');return j;
 };
 const [lignes,journal,passages,registre,main,comptes,etats]=await Promise.all([
  lire(`owner=eq.${encodeURIComponent(owner)}&id=like.email_reception_*&select=id,data&order=data->>at.desc,id.asc&limit=101`),
  lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.email_journal&select=data&limit=1`),
  lire('owner=eq.00000000-0000-0000-0000-000000000000&id=in.(vrm_email_collecteur_passage,vrm_email_collecteur_succes)&select=id,data&limit=2'),
  lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.vrm_email_owners&select=data&limit=1`),
  lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.main&select=emails:data->vinted_account_emails,labels:data->vinted_account_labels&limit=1`),
  lire(`owner=eq.${encodeURIComponent(owner)}&select=vinted_user_id,login&limit=501`,'vinted_accounts'),
  lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.panel_comptes_etat&select=data&limit=1`),
 ]);
 // (1er nov.) Les codes de validation Gmail rendus À CE vendeur (api/_lib/transfert-gmail.js) :
 // trois scalaires, filtrés par SON identifiant. Lecture ratée ⇒ rien d'affirmé (`null`).
 let codesGmail=null;
 try{codesGmail=await lire(`owner=eq.${encodeURIComponent(owner)}&id=like.vrm_gmail_transfert_*&select=adresse:data->>adresse,code:data->>code,recuLe:data->>recuLe&limit=50`);}catch(_){codesGmail=null;}
 const {correspondances,declarees,associes,adresseSuivie}=reglesComptes({registre,main,comptes,etats});
 const date=v=>Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const codeDe=a=>{if(!Array.isArray(codesGmail))return undefined;const l=codesGmail.filter(c=>c&&normAdresse(c.adresse)===a&&/^\d{6,12}$/.test(String(c.code||''))).sort((x,y)=>String(y.recuLe||'').localeCompare(String(x.recuLe||'')))[0];return l?{code:String(l.code),recuLe:date(l.recuLe)}:null;};
 const emails=lignes.slice(0,100).map(({id,data:d={}})=>({id,adresses:[...new Set((Array.isArray(d.adresses)?d.adresses:[]).map(adresseSuivie))],subject:String(d.subject||'Email sans objet').slice(0,300),from:String(d.from||'').slice(0,200),at:date(d.at),sourceDate:date(d.sourceDate),etat:['integre','a-verifier','erreur'].includes(d.etat)?d.etat:'a-verifier',type:String(d.type||'information').slice(0,60),raison:String(d.raison||'').slice(0,300),documentsVerifies:false,suppressionAutorisee:false}));
 for(const email of emails){const associesMail=[...new Map(email.adresses.flatMap(associes).map(c=>[c.id,c])).values()];email.compte=associesMail.length===1?associesMail[0]:null;email.compteAmbigu=associesMail.length>1;}
 const dates=(journal[0]?.data?.entries||[]).map(e=>date(e.at)).filter(Boolean).sort().reverse();
 const adresses=[...new Set([...declarees,...Object.values(correspondances).map(normAdresse).filter(a=>a.includes('@')&&!estAdresseCollectrice(a))])].map(adresse=>({adresse,declaree:declarees.includes(adresse),comptes:associes(adresse),derniereReception:emails.filter(x=>x.adresses.includes(adresse)).map(x=>date(x.at)).filter(Boolean).sort().at(-1)||null,codeGmail:codeDe(adresse)}));
 const succes=passages.find(p=>p.id==='vrm_email_collecteur_succes')?.data;
 const passage=passages.find(p=>p.id==='vrm_email_collecteur_passage')?.data;
 return {ok:true,emails,adresses,plus:lignes.length>100,limite:100,dernierEmail:[emails[0]?.at,dates[0]].filter(Boolean).sort().at(-1)||null,collecteur:{dernierSucces:date(succes?.at),dernierPassage:date(passage?.at),etat:['debut','succes','erreur'].includes(passage?.etat)?passage.etat:null},attenteMesurable:false};
}
