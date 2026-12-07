// Administration Supabase uniquement. Sans --appliquer : aperçu local.
// Ne jamais coller le jeton Supabase ni les identifiants SMTP dans un chat.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const projet='lgonxzrzjcqthjtbdpzo',origine='https://vrm.center';
// (8 nov.) Les modèles et leurs sujets, fabriqués par scripts/modeles-email.cjs (supabase/templates/sujets.json).
// (7 déc., fix-mails-cycle) Les SIX notifications de sécurité (mot de passe, adresse, connexion reliée ou retirée, double
// vérification ajoutée ou retirée) ont d'AUTRES clés dans l'API de Supabase : `mailer_subjects_<id>_notification`,
// `mailer_templates_<id>_notification_content`, et chacune s'ALLUME par `mailer_notifications_<id>_enabled`. Avant, le
// script écrivait `mailer_subjects_password_changed` (clé inconnue) : aucune des six n'était posée ni allumée.
export const NOTIFICATIONS=['password_changed','email_changed','identity_linked','identity_unlinked','mfa_factor_enrolled','mfa_factor_unenrolled'];
export function changementsAuth({sujets,lireModele}){
 const changements={site_url:origine,smtp_sender_name:'VRM'};
 for(const [id,{sujet}] of Object.entries(sujets)){
  const contenu=lireModele(id);
  if(NOTIFICATIONS.includes(id)){changements[`mailer_subjects_${id}_notification`]=sujet;changements[`mailer_templates_${id}_notification_content`]=contenu;changements[`mailer_notifications_${id}_enabled`]=true;}
  else{changements[`mailer_subjects_${id}`]=sujet;changements[`mailer_templates_${id}_content`]=contenu;}
 }
 return changements;
}
const lireSujets=()=>JSON.parse(fs.readFileSync(new URL('../supabase/templates/sujets.json',import.meta.url),'utf8'));
const lireModele=(id)=>fs.readFileSync(new URL(`../supabase/templates/${id}.html`,import.meta.url),'utf8');

async function principal(){
 const changements=changementsAuth({sujets:lireSujets(),lireModele});
 const appliquer=process.argv.includes('--appliquer');
 const token=process.env.SUPABASE_ACCESS_TOKEN;
 if(!appliquer){console.log(`Aperçu : Site URL https://vrm.center, autorisation de retour sur VRM, objets et modèles des e-mails de compte VRM (5 langues), les ${NOTIFICATIONS.length} notifications de sécurité posées ET allumées, nom d’expéditeur VRM. Aucun réglage modifié.`);console.log('L’adresse d’expédition VRM nécessite un SMTP de domaine vérifié ; les paramètres existants seront conservés.');return;}
 if(!token){console.error('Accès administrateur indisponible. Fournir SUPABASE_ACCESS_TOKEN dans l’environnement local, jamais dans le chat. Aucun réglage modifié.');process.exitCode=1;return;}
 const endpoint=`https://api.supabase.com/v1/projects/${projet}/config/auth`;
 try{
  const r=await fetch(endpoint,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Lecture refusée (${r.status})`);
  const avant=await r.json();const urls=String(avant.uri_allow_list||'').split(',').map(s=>s.trim()).filter(Boolean);
  for(const u of [origine,origine+'/**'])if(!urls.includes(u))urls.push(u);
  changements.uri_allow_list=urls.join(',');
  const w=await fetch(endpoint,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(changements),signal:AbortSignal.timeout(15000)});if(!w.ok)throw Error(`Enregistrement refusé (${w.status})`);
  const v=await fetch(endpoint,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});if(!v.ok)throw Error('Vérification indisponible');const apres=await v.json();
  const ok=Object.entries(changements).every(([k,val])=>apres[k]===val);if(!ok)throw Error('Réglages non confirmés après écriture');
  console.log('Redirections, modèles des e-mails de compte et notifications de sécurité VRM enregistrés puis relus avec succès.');
  console.log(apres.smtp_host?'SMTP personnalisé présent : vérifier la délivrabilité avec une demande réelle du propriétaire.':'SMTP personnalisé absent : le domaine d’expédition Supabase reste utilisé. Configurer un expéditeur VRM vérifié avant ouverture large.');
 }catch(e){console.error('Configuration non confirmée : '+e.message);process.exitCode=1;}
}
// Lancé tel quel (node scripts/configurer-auth-production.mjs) : le travail ; importé (audit) : rien ne part.
if(process.argv[1]&&fileURLToPath(import.meta.url)===fs.realpathSync(process.argv[1]))await principal();
