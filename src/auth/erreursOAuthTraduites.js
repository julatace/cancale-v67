// ═══════════════════════════════════════════════════════════════════════════
// LES REFUS DE CONNEXION (Google, Discord, Supabase) DANS LA LANGUE CHOISIE (30 déc. 2026, revue onboarding)
// ═══════════════════════════════════════════════════════════════════════════
// La règle reste UNE : src/auth/erreursOAuth.js (bloc recopié tel quel dans l'extension, qui parle français) rend la phrase
// française. L'app la dit dans la langue de l'écran AU MOMENT DE L'AFFICHER : chaque forme que la règle peut rendre a sa clé
// (`oauth.err.*`, cinq langues), ses variables reprises de la phrase (le nom du fournisseur). Une phrase qu'aucune forme ne
// reconnaît reste telle quelle (jamais vide). scripts/audit-revue-onboarding.cjs EXÉCUTE la règle sur tous ses codes, ses
// fournisseurs et ses contextes, et exige qu'aucune phrase ne reste en français dans les quatre autres langues.
// ═══════════════════════════════════════════════════════════════════════════
import { tr, langueCourante } from '../i18n/index.js';

// Les fins de phrase (le geste « recommence », l'issue par e-mail), d'abord.
const FINS = [
  [/ Ou connecte-toi avec ton e-mail VRM\.$/, () => ['oauth.err.parEmail', {}]],
];
const RECOMMENCER = [
  [/Reclique « Relier (.+) »\.$/, (m) => ['oauth.err.recLier', { nom: m[1] }]],
  [/Reclique « Continuer avec (.+) »\.$/, (m) => ['oauth.err.recContinuer', { nom: m[1] }]],
  [/Recommence depuis Mon compte\.$/, () => ['oauth.err.recCompte', {}]],
  [/Recommence depuis le logo VRM\.$/, () => ['oauth.err.recLogo', {}]],
  [/Recommence depuis la connexion\.$/, () => ['oauth.err.recConnexion', {}]],
];
// Les phrases (ancrées au début ; « {reste} » = la fin traduite à part).
export const FORMES_OAUTH = [
  [/^Ce lien e-mail a expiré ou a déjà servi\. Redemande un e-mail depuis la connexion\.$/, () => ['oauth.err.lienExpire', {}]],
  [/^Un e-mail de confirmation est parti vers ton adresse (.+)\. Ouvre-le, puis reviens te connecter\.$/, (m) => ['oauth.err.confirmation', { nom: m[1] }]],
  [/^Ton adresse e-mail (.+) n’est pas vérifiée\. Vérifie-la chez (.+), puis réessaie\.$/, (m) => ['oauth.err.nonVerifiee', { nom: m[2] }]],
  [/^(.+) n’a pas donné d’adresse e-mail\. Ajoute une adresse vérifiée chez (.+), puis réessaie\.$/, (m) => ['oauth.err.sansEmail', { nom: m[2] }]],
  [/^(.+) est déjà relié à ton compte VRM\. Rien à faire\.$/, (m) => ['oauth.err.dejaRelie', { nom: m[1] }]],
  [/^Ce (.+) a déjà son propre compte VRM\. 1\./, (m) => ['oauth.err.autreCompte', { nom: m[1] }]],
  [/^La liaison n’est pas encore activée sur VRM\. Ton compte reste inchangé\.$/, () => ['oauth.err.liaisonFermee', {}]],
  [/^Cette adresse a déjà un compte VRM\. Connecte-toi avec elle, puis relie (.+) dans ton profil\.$/, (m) => ['oauth.err.adresseExiste', { nom: m[1] }]],
  [/^Les inscriptions sont fermées sur VRM pour le moment\. Aucun compte n’a été créé\.$/, () => ['oauth.err.inscriptionsFermees', {}]],
  [/^Ce compte VRM est suspendu\. Écris au support de VRM\.$/, () => ['oauth.err.suspendu', {}]],
  [/^Cette connexion a expiré ou a déjà servi\. $/, () => ['oauth.err.expiree', {}]],
  [/^Connexion avec (.+) annulée\. Rien n’a changé\.$/, (m) => ['oauth.err.annuleeAvec', { nom: m[1] }]],
  [/^Connexion annulée\. Rien n’a changé\.$/, () => ['oauth.err.annulee', {}]],
  [/^La connexion avec (.+) n’a pas pu aboutir\. Réessaie dans un instant\. $/, (m) => ['oauth.err.echecAvec', { nom: m[1] }]],
  [/^La connexion n’a pas pu aboutir\. Réessaie dans un instant\. $/, () => ['oauth.err.echec', {}]],
];
// « ce compte » (aucun fournisseur connu) : le mot traduit.
const nomTraduit = (n) => (n === 'ce compte' || n === 'Ce compte' ? tr('oauth.err.ceCompte') : n);

// Rend { cle, vars, fin: [[cle, vars]…] } ou null (phrase inconnue). Pur, à la traduction près des noms.
export function formeErreurOAuth(msg) {
  let reste = String(msg || '');
  const fin = [];
  for (const [re, f] of FINS) { const m = re.exec(reste); if (m) { fin.unshift(f(m)); reste = reste.slice(0, m.index); } }
  for (const [re, f] of RECOMMENCER) { const m = re.exec(reste); if (m) { fin.unshift(f(m)); reste = reste.slice(0, m.index); break; } }
  for (const [re, f] of FORMES_OAUTH) { const m = re.exec(reste); if (m) { const [cle, vars] = f(m); return { cle, vars, fin }; } }
  return null;
}
export function traduireErreurOAuth(msg) {
  const s = String(msg || '');
  if (!s || langueCourante() === 'fr') return s;
  const f = formeErreurOAuth(s);
  if (!f) return s;
  const v = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, nomTraduit(x)]));
  return [tr(f.cle, v(f.vars)), ...f.fin.map(([c, x]) => tr(c, v(x)))].join(' ');
}
