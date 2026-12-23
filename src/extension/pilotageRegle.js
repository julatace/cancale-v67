// ════════════════════════════════════════════════════════════════════════════
//  LE PILOTAGE DE L'EXTENSION CHEZ LES CLIENTS — LA RÈGLE (23 déc. 2026, « Lance les 8 idées », idées 2 à 5)
// ════════════════════════════════════════════════════════════════════════════
// Pure : aucune lecture, aucune écriture. La MÊME règle sert le serveur (api/_lib/pilotage-extension.js), l'Administration
// (src/admin/BlocExtension.jsx) et la proposition de mise à jour de l'app (src/MajExtension.jsx). Récit :
// docs/passation/2026-12-23-ext-pilotage.md.
//
//  2. INTERRUPTEURS : une fonction de l'extension « coupée pour tous » (raison courte, heure). Ce qui n'est pas lu ne coupe
//     rien ; une coupure ne fait que COUPER (jamais allumer, jamais monter un plafond).
//  3. NOUVELLE VERSION D'ABORD POUR LE PROPRIÉTAIRE : `tous` = la version proposée à tous ; le propriétaire se voit proposer
//     celle de l'app (`build` = EXT_ATTENDUE). Par défaut, `tous` n'avance que sur SON clic « Proposer à tous » ; s'il a
//     choisi « automatique », elle avance après 24 h sans aucune panne signalée sur la nouvelle version (« pas su » ⇒ rien).
//  4. REVENIR À LA VERSION D'AVANT : `retour` = la version proposée à TOUS (lui compris) à la place ; jamais de boucle :
//     une fois la version cible installée, plus rien n'est proposé (`cibleExtension`).
//  5. PANNES ANONYMES : la forme d'un signal (`normaliserPannes`) — fonction, version, type, champ, nombre ; aucun nom,
//     aucun article, aucun identifiant Vinted, aucun e-mail.

export const VERSION_RE = /^\d{1,4}\.\d{1,5}\.\d{1,6}$/;
export const versionOk = (v) => VERSION_RE.test(String(v == null ? '' : v));
export function cmpVersion(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}

// Les fonctions de l'extension qu'un interrupteur peut couper : les CODES que l'extension 5.774 lit (`rafraichirCoupees`,
// portes Vinted `garde`/`gardeStricte` ; docs/passation/2026-12-23-ext-solide.md §6). « tout » arrête chaque geste Vinted.
// Ne jamais en renommer un. (23 déc. soir, branche ext-solide, ext. 5.774) `lbc` et `vestiaire` : TOUS les gestes de Leboncoin /
// de Vestiaire Collective (lus par la porte de sécurité de leurs gestes, `secuGeste`) ; « tout » est l'ARRÊT D'URGENCE : il coupe
// TOUTES les écritures (Vinted, Leboncoin, Vestiaire), les lectures continuent — la même liste que `COUPABLES` de
// src/extSolide.js (audit-ext-solide L5). Son libellé : « Tout (toutes plateformes) » (`LIBELLES_FR`, à reprendre dans
// `ep.f.*` de src/i18n/langues/*/extPilotage.js).
export const FONCTIONS_EXT = Object.freeze(['tout', 'republier', 'publier', 'favoris', 'offres', 'modifier', 'baisse', 'masquer', 'messages', 'evaluation', 'bordereau', 'lbc', 'vestiaire']);
// Les libellés que l'Administration montre passent par tr() : `ep.f.<code>` (src/i18n/langues/*/extPilotage.js, branche
// ext-pilotage) — pour les codes du 23 déc. soir : tout « Tout (toutes plateformes) », lbc « Leboncoin (tous les gestes) »,
// vestiaire « Vestiaire (tous les gestes) ». (Train ext 16 : la constante en français, lue par personne, est retirée —
// audit-traduction-restes, plafond 0 de ce module.)
// La liste signée servie à l'extension : valable 72 h au plus (au-delà, l'extension l'ignore).
export const COUPEES_DUREE_MS = 72 * 3600 * 1000;
export const COUPEES_NOM = 'vrm-ext-coupees';
export const RAISON_MAX = 80;
// Une raison courte, écrite par lui : une ligne, sans caractère de contrôle, 80 signes au plus. Vide ⇒ ''.
export function raisonCourte(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, RAISON_MAX);
}

// ── 3 et 4 : LA VERSION PROPOSÉE ────────────────────────────────────────────────────────────────────────────────────────
export const AUTO_MS = 24 * 3600 * 1000;
// La version proposée À TOUS, effective : `tous` posé, ou la nouvelle si « automatique » et 24 h passées SANS panne LUE
// (`pannesNouvelle` : nombre lu, `null` = pas su ⇒ pas d'avancée). Rend { tous, retour, auto: bool (avancée automatique) }.
export function deploiementEffectif(dep, { pannesNouvelle = null, maintenant = Date.now() } = {}) {
  const d = dep && typeof dep === 'object' ? dep : {};
  const tous = versionOk(d.tous) ? d.tous : null;
  const retour = versionOk(d.retour) ? d.retour : null;
  const nouvelle = versionOk(d.nouvelle) ? d.nouvelle : null;
  const depuis = Date.parse(String(d.nouvelleDepuis || ''));
  const mur = !!(d.auto === true && nouvelle && tous && cmpVersion(nouvelle, tous) > 0 && Number.isFinite(depuis)
    && maintenant - depuis >= AUTO_MS && pannesNouvelle === 0);
  return { tous: mur ? nouvelle : tous, retour, auto: mur };
}

// Que proposer à CET appareil ? `installee` (version de l'extension ici), `build` (EXT_ATTENDUE de l'app), `dep` (le
// déploiement PUBLIC lu, ou null = pas lu), `proprio` (le propriétaire de l'installation), `archivees` (versions dont le
// zip est gardé, ou null = pas su). Rend { action: 'aucune' | 'maj' | 'revenir', version, raison }.
// RÈGLES : « pas lu » ⇒ comme avant (la version de l'app) ; jamais une version plus haute que l'app ; jamais « revenir »
// hors d'un retour ; la version cible installée ⇒ 'aucune' (aucune boucle).
export function cibleExtension({ installee = '', build = '', dep = null, proprio = false, archivees = null } = {}) {
  const b = versionOk(build) ? build : null;
  const i = versionOk(installee) ? installee : null;
  if (!b || !i) return { action: 'aucune', version: null, raison: 'pas-su' };
  const ok = (v) => versionOk(v) && cmpVersion(v, b) <= 0;
  const retour = dep && ok(dep.retour) ? dep.retour : null;
  const servie = (v) => v === b || (Array.isArray(archivees) && archivees.includes(v));
  if (retour) {
    const c = cmpVersion(i, retour);
    if (c === 0) return { action: 'aucune', version: retour, raison: 'retour-installe' };
    if (!servie(retour)) return { action: 'aucune', version: retour, raison: 'paquet-absent' };
    return { action: c > 0 ? 'revenir' : 'maj', version: retour, raison: 'retour' };
  }
  const cible = proprio ? b : (dep && ok(dep.tous) ? dep.tous : b);
  if (cmpVersion(i, cible) >= 0) return { action: 'aucune', version: cible, raison: 'a-jour' };
  if (!servie(cible)) return { action: 'aucune', version: cible, raison: 'paquet-absent' };
  return { action: 'maj', version: cible, raison: proprio ? 'proprio' : (cible === b ? 'tous' : 'etape') };
}
// Le paquet d'une version : celui de l'app pour la version de l'app, sinon le zip GARDÉ (figé, jamais réécrit).
export const DOSSIER_VERSIONS = '/versions/';
export const lienVersion = (v, build) => (v === build ? '/VRM-extension.zip' : `${DOSSIER_VERSIONS}VRM-extension-${v}.zip`);

// ── 5 : LES SIGNAUX DE PANNE ─────────────────────────────────────────────────────────────────────────────────────────────
export const TYPES_PANNE = Object.freeze(['champ-manquant', 'forme-changee', 'statut-http', 'refus', 'delai', 'exception', 'selecteur-absent', 'autre']);
export const PANNES_PAR_ENVOI = 20;
export const PANNES_PAR_HEURE = 30;   // lignes par vendeur et par heure (la base le tient aussi, migration 070)
export const N_MAX = 100;
const CLES = new Set(['fonction', 'version', 'type', 'champ', 'n']);
const RE_FONCTION = /^[a-z][a-z0-9_-]{1,31}$/;
// Un champ : un CHEMIN technique (`item.price.amount`, `items[].photos`) — jamais un texte, jamais un identifiant.
const RE_CHAMP = /^[A-Za-z_][A-Za-z0-9_.[\]-]{0,59}$/;
const sansIdentifiant = (s) => !/\d{4,}/.test(s) && !/@/.test(s);
// Le lot reçu ⇒ les lignes rangeables, ou null (mal formé : TOUT est refusé, rien n'est rangé).
export function normaliserPannes(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return null;
  if (Object.keys(corps).some((k) => k !== 'pannes')) return null;
  const l = corps.pannes;
  if (!Array.isArray(l) || !l.length || l.length > PANNES_PAR_ENVOI) return null;
  const out = [];
  for (const x of l) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).some((k) => !CLES.has(k))) return null;
    const fonction = String(x.fonction || ''), version = String(x.version || ''), type = String(x.type || '');
    const champ = x.champ == null ? '' : String(x.champ);
    const n = x.n == null ? 1 : Number(x.n);
    if (!RE_FONCTION.test(fonction) || !sansIdentifiant(fonction)) return null;
    if (!versionOk(version) || !TYPES_PANNE.includes(type)) return null;
    if (champ && (!RE_CHAMP.test(champ) || !sansIdentifiant(champ))) return null;
    if (!Number.isInteger(n) || n < 1) return null;
    out.push({ fonction, version, type, champ, n: Math.min(n, N_MAX) });
  }
  return out;
}

// Les lignes de la base (7 jours) ⇒ les pannes GROUPÉES (fonction, version, type, champ), vendeurs touchés comptés par
// empreinte (jamais rendue). Trié : le plus de vendeurs d'abord, puis le plus de signaux.
export function grouperPannes(lignes, { maintenant = Date.now(), jours = 7 } = {}) {
  const depuis = maintenant - jours * 864e5;
  const g = new Map();
  for (const x of Array.isArray(lignes) ? lignes : []) {
    const t = Date.parse(String(x && x.heure || ''));
    if (!Number.isFinite(t) || t < depuis - 3600e3 || !x.vendeur) continue;
    const k = [x.fonction, x.version, x.type, x.champ || ''].join('|');
    const e = g.get(k) || { fonction: x.fonction, version: x.version, type: x.type, champ: x.champ || '', n: 0, vendeurs: new Set(), premier: t, dernier: t };
    e.n += Math.max(0, Number(x.n) || 0); e.vendeurs.add(String(x.vendeur));
    e.premier = Math.min(e.premier, t); e.dernier = Math.max(e.dernier, t);
    g.set(k, e);
  }
  return [...g.values()].map((e) => ({ fonction: e.fonction, version: e.version, type: e.type, champ: e.champ, n: e.n, vendeurs: e.vendeurs.size, premier: new Date(e.premier).toISOString(), dernier: new Date(e.dernier).toISOString() }))
    .sort((a, b) => b.vendeurs - a.vendeurs || b.n - a.n || (a.dernier < b.dernier ? 1 : -1)).slice(0, 100);
}
