// ═══════════════════════════════════════════════════════════════════════════
// LE LIEN D'UN PARTENAIRE (15 nov.) — `https://vrm.center/p/LEO` (vercel.json →
// `/?partenaire=LEO`). (22 déc.) Le code n'est GARDÉ sur l'appareil qu'avec SON accord
// (bandeau), 60 jours au plus, jusqu'à ce qu'un compte connecté le présente au serveur,
// UNE fois ; le serveur décide tout (api/_lib/partenaires.js `rattacherPartenaire`).
// Un refus définitif l'efface ; « pas su » (5xx, pas de session) le garde.
// (`?code=` est pris par le retour d'une connexion Google : jamais utilisé ici.)
// ═══════════════════════════════════════════════════════════════════════════
export const CLE_PARTENAIRE = 'vrm_partenaire_code';
export const CODE_PARTENAIRE_RE = /^[A-Z0-9]{3,20}$/;   // (23 déc.) un code choisi va jusqu'à 20
export const canon = (c) => { const t = String(c == null ? '' : c).trim().toUpperCase(); return CODE_PARTENAIRE_RE.test(t) ? t : ''; };

export function codePartenaireDe(search) {
  try { return canon(new URLSearchParams(search || '').get('partenaire')); } catch (_) { return ''; }
}
// `/p/LEO` ouvert sans la redirection (copie d'adresse, aperçu local).
export function codePartenaireDuChemin(chemin) {
  const m = /^\/p\/([A-Za-z0-9]{3,16})\/?$/.exec(String(chemin || ''));
  return m ? canon(m[1]) : '';
}
// ── (22 déc.) LA GARDE DU CODE : 60 JOURS, ET SEULEMENT AVEC SON ACCORD ─────────────────────────────────────
// Un traceur qui sert à rémunérer un partenaire n'est PAS exempté de consentement (CNIL, art. 82 de la loi
// Informatique et Libertés, lignes directrices du 17 sept. 2020). Donc :
//  · arrivée par `/p/CODE` ou `?partenaire=` ⇒ un bandeau (Accepter / Refuser, aussi simples l'un que l'autre) ;
//    jamais de bandeau sans code ;
//  · « Accepter » ⇒ { code, arrive_le } rangé ; « Refuser » ⇒ RIEN n'est rangé (sauf le choix lui-même, 6 mois) ;
//  · le code est oublié 60 jours après l'arrivée (`ATTRIBUTION_JOURS`, le serveur revérifie la date) ;
//  · (23 déc., Julien) le PREMIER lien cliqué gagne (60 jours) ; un compte déjà rattaché ne change jamais (le serveur) ;
//  · l'ancien format (le code seul, rangé sans accord ni date) est effacé à la première lecture ;
//  · sans traceur, le code se tape à la main à l'inscription ou dans Abonnement (« Code créateur »).
export const ATTRIBUTION_JOURS = 60;
export const CONSENTEMENT_JOURS = 183;   // 6 mois
export const CLE_CONSENTEMENT = 'vrm_partenaire_consentement';
const JOUR_MS = 86400000;
const lireJson = (stock, cle) => { try { return JSON.parse(stock.getItem(cle) || 'null'); } catch (_) { return undefined; } };
const effacer = (stock, cle) => { try { stock.removeItem(cle); } catch (_) {} };

// Le choix rangé : 'oui' · 'non' · null (jamais demandé, ou plus vieux que 6 mois ⇒ oublié).
export function lireConsentement(stock, maintenant = Date.now()) {
  if (!stock) return null;
  const v = lireJson(stock, CLE_CONSENTEMENT);
  const t = v && Date.parse(v.le);
  if (!v || (v.choix !== 'oui' && v.choix !== 'non') || !Number.isFinite(t) || t > maintenant + JOUR_MS || maintenant - t > CONSENTEMENT_JOURS * JOUR_MS) {
    if (v !== null) effacer(stock, CLE_CONSENTEMENT);
    return null;
  }
  return v.choix;
}
function noterConsentement(stock, choix, maintenant) {
  try { stock.setItem(CLE_CONSENTEMENT, JSON.stringify({ choix, le: new Date(maintenant).toISOString() })); } catch (_) {}
}

// Le code gardé et sa date d'arrivée — `null` si rien, plus de 60 jours, sans date ou sans accord encore valable.
export function arriveeCodePartenaire(stock, maintenant = Date.now()) {
  if (!stock) return null;
  let brut = null; try { brut = stock.getItem(CLE_PARTENAIRE); } catch (_) { return null; }
  if (brut == null) return null;
  const v = lireJson(stock, CLE_PARTENAIRE);
  const code = v && typeof v === 'object' ? canon(v.code) : '';
  const t = v && typeof v === 'object' ? Date.parse(v.arrive_le) : NaN;
  if (!code || !Number.isFinite(t) || t > maintenant + JOUR_MS || maintenant - t > ATTRIBUTION_JOURS * JOUR_MS || lireConsentement(stock, maintenant) !== 'oui') {
    effacer(stock, CLE_PARTENAIRE);
    return null;
  }
  return { code, arrive_le: new Date(t).toISOString() };
}
export function codePartenaireGarde(stock, maintenant = Date.now()) {
  const a = arriveeCodePartenaire(stock, maintenant);
  return a ? a.code : '';
}
const ranger = (stock, code, maintenant) => { if (arriveeCodePartenaire(stock, maintenant)) return; try { stock.setItem(CLE_PARTENAIRE, JSON.stringify({ code, arrive_le: new Date(maintenant).toISOString() })); } catch (_) {} };

// L'arrivée par un lien : rangé SEULEMENT si l'accord est déjà donné (le PREMIER lien gardé reste, 23 déc. ; sinon ce code, daté d’
// aujourd'hui). Sinon rien n'est rangé : le bandeau demande. Rend le code du lien (l'app ouvre l'inscription).
export function garderCodePartenaire(stock, search, chemin, maintenant = Date.now()) {
  const c = codePartenaireDe(search) || codePartenaireDuChemin(chemin);
  if (!c) return '';
  if (stock && lireConsentement(stock, maintenant) === 'oui') ranger(stock, c, maintenant);
  return c;
}
// Le bandeau : seulement à l'arrivée par un lien, et seulement si aucun choix n'est rangé.
export function bandeauCodePartenaire(stock, search, chemin, maintenant = Date.now()) {
  const c = codePartenaireDe(search) || codePartenaireDuChemin(chemin);
  if (!c) return '';
  return lireConsentement(stock, maintenant) === null ? c : '';
}
export function accepterCodePartenaire(stock, code, maintenant = Date.now()) {
  const c = canon(code);
  if (!stock || !c) return false;
  noterConsentement(stock, 'oui', maintenant);
  ranger(stock, c, maintenant);
  return true;
}
export function refuserCodePartenaire(stock, maintenant = Date.now()) {
  if (!stock) return;
  noterConsentement(stock, 'non', maintenant);
  effacer(stock, CLE_PARTENAIRE);
}

// (16 nov., lot vitesse-lectures) Présenter le code au serveur : src/partenaires/presenter.js (l'app seule ;
// ce fichier-ci est lu dès le démarrage par la page d'accueil, il reste minuscule).

// (1er déc., lot partenaires-2) LE CLIC : l'arrivée par le lien d'un partenaire est comptée (rien d'autre n'est
// envoyé : ni adresse, ni appareil, ni compte). (22 déc.) RIEN n'est rangé sur l'appareil pour ça (pas de traceur
// sans accord) : une fois par chargement de page. Les clics ne rapportent rien au partenaire (seul un client
// payant rapporte) : les gonfler ne paie personne.
const clicsEnvoyes = new Set();
export function clicAEnvoyer(_stock, code, jour) {
  const c = canon(code);
  if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(String(jour || ''))) return false;
  const marque = c + '|' + jour;
  if (clicsEnvoyes.has(marque)) return false;
  clicsEnvoyes.add(marque);
  return true;
}
export function envoyerClicPartenaire(stock, search, chemin, maintenant = Date.now(), envoyer = (corps) => fetch('/api/compte?mode=partenaire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), keepalive: true, credentials: 'omit' })) {
  const c = codePartenaireDe(search) || codePartenaireDuChemin(chemin);   // l'ARRIVÉE par le lien, pas un code gardé
  if (!c) return false;
  let jour = '';
  try { jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(maintenant)); } catch (_) { return false; }
  if (!clicAEnvoyer(stock, c, jour)) return false;
  try { Promise.resolve(envoyer({ action: 'clic', code: c })).catch(() => {}); } catch (_) {}
  return true;
}
