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
// ── (16 déc., securite-connexion) LES RÉGLAGES DE SÉCURITÉ DE LA CONNEXION ────────────────────────────────
// Julien : « qu'on ne puisse pas hacker VRM ». Ce que l'écran contrôle n'est que du confort ; la barrière est
// ici, chez Supabase. `--securite` les ajoute à l'écriture (relus ensuite, comme le reste). Les noms sont ceux
// de l'API de gestion (`/v1/projects/{ref}/config/auth`). Ce qui n'est PAS ici, exprès :
//   · la clé SECRÈTE Turnstile (`security_captcha_secret`) : jamais dans ce dépôt public — elle est déjà posée
//     dans le tableau de bord (anti-robot allumé le 22 nov.) ; on vérifie seulement qu'il reste allumé ;
//   · `password_hibp_enabled` (mots de passe divulgués) : offre Pro de Supabase seulement ⇒ `--pro` ;
//   · `sessions_timebox` / `sessions_inactivity_timeout` : offre Pro aussi ⇒ `--pro` ;
//   (17 déc., securite-reauth, O1) `security_update_password_require_reauthentication` (« Secure password
//     change ») est maintenant DANS la liste : Réglages → « Changer mon mot de passe » demande le code de
//     `/reauthenticate` et l'envoie (`nonce`) — à n'appliquer qu'une fois cette version de l'app EN LIGNE.
// ⚠️ La longueur doit rester celle de l'écran (src/auth/regleMotDePasse.js, MDP_MIN) : audit-securite-connexion.
export const REGLAGES_SECURITE = {
  mailer_autoconfirm: false,                       // confirmation d'e-mail obligatoire (rend l'inscription muette sur les adresses déjà prises)
  password_min_length: 10,                         // = MDP_MIN
  password_required_characters: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789', // lettres ET chiffres
  mailer_otp_exp: 600,                             // code et lien de l'e-mail : 10 min (défaut 1 h) — 20 déc., codes-anti-robot
  mailer_otp_length: 8,                            // = LONGUEUR_CODE (src/codeEmail/regle.js) : 100 000 000 codes (20 déc., codes-anti-robot)
  mailer_secure_email_change_enabled: true,        // changer d'adresse : confirmer sur l'ancienne ET la nouvelle
  refresh_token_rotation_enabled: true,            // chaque renouvellement donne un nouveau jeton…
  security_refresh_token_reuse_interval: 10,       // …et un ancien rejoué après 10 s ferme toute la famille (vol)
  security_captcha_enabled: true,                  // anti-robot sur inscription, connexion, code, oubli
  security_captcha_provider: 'turnstile',
  rate_limit_verify: 10,                           // vérifications de code / lien : 10 par 5 min et par adresse IP (120/h ; 20 déc.)
  rate_limit_otp: 30,                              // envois de code / lien : 30 par heure et par adresse IP
  rate_limit_token_refresh: 150,                   // renouvellements : 150 par 5 min et par IP
  mfa_totp_enroll_enabled: true,                   // double vérification proposée (jamais imposée)
  mfa_totp_verify_enabled: true,
  mfa_max_enrolled_factors: 10,
  security_update_password_require_reauthentication: true,   // « Secure password change » : code par e-mail (Réglages le demande)
};
export const REGLAGES_SECURITE_PRO = {
  password_hibp_enabled: true,                     // refuse un mot de passe déjà paru dans une fuite (HaveIBeenPwned)
  sessions_inactivity_timeout: 30 * 24,            // heures : 30 jours sans ouvrir VRM ⇒ reconnexion
};
// Le captcha ne s'allume par l'API que s'il a déjà sa clé secrète (posée à la main) : sinon PERSONNE ne se connecte.
export function securiteApplicable(avant, { pro = false } = {}) {
  const r = { ...REGLAGES_SECURITE, ...(pro ? REGLAGES_SECURITE_PRO : {}) };
  if (!(avant && avant.security_captcha_enabled === true)) { delete r.security_captcha_enabled; delete r.security_captcha_provider; }
  return r;
}
const lireSujets=()=>JSON.parse(fs.readFileSync(new URL('../supabase/templates/sujets.json',import.meta.url),'utf8'));
const lireModele=(id)=>fs.readFileSync(new URL(`../supabase/templates/${id}.html`,import.meta.url),'utf8');

async function principal(){
 const changements=changementsAuth({sujets:lireSujets(),lireModele});
 const appliquer=process.argv.includes('--appliquer');
 const securite=process.argv.includes('--securite'),pro=process.argv.includes('--pro');
 const token=process.env.SUPABASE_ACCESS_TOKEN;
 if(!appliquer&&securite){console.log('Aperçu sécurité (rien envoyé) :');for(const [k,v] of Object.entries({...REGLAGES_SECURITE,...(pro?REGLAGES_SECURITE_PRO:{})}))console.log(`  ${k} = ${JSON.stringify(v)}`);}
 if(!appliquer){console.log(`Aperçu : Site URL https://vrm.center, autorisation de retour sur VRM, objets et modèles des e-mails de compte VRM (5 langues), les ${NOTIFICATIONS.length} notifications de sécurité posées ET allumées, nom d’expéditeur VRM. Aucun réglage modifié.`);console.log('L’adresse d’expédition VRM nécessite un SMTP de domaine vérifié ; les paramètres existants seront conservés.');return;}
 if(!token){console.error('Accès administrateur indisponible. Fournir SUPABASE_ACCESS_TOKEN dans l’environnement local, jamais dans le chat. Aucun réglage modifié.');process.exitCode=1;return;}
 const endpoint=`https://api.supabase.com/v1/projects/${projet}/config/auth`;
 try{
  const r=await fetch(endpoint,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Lecture refusée (${r.status})`);
  const avant=await r.json();const urls=String(avant.uri_allow_list||'').split(',').map(s=>s.trim()).filter(Boolean);
  for(const u of [origine,origine+'/**'])if(!urls.includes(u))urls.push(u);
  if(securite)Object.assign(changements,securiteApplicable(avant,{pro}));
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
