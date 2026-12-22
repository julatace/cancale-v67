// ══════════════════════════════════════════════════════════════════════════════
//  « NOUVEAU » — TOUT CE QUI EST CAPTÉ EST EN SURBRILLANCE TANT QU'IL N'A PAS ÉTÉ VU (21 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « chaque nouvelle chose qui est captée par l'extension, les mails, peu importe par où ça vient, ça doit être
// mis en surbrillance, tant qu'on ne l'a pas vue » ; « les mails, les achats à retirer, vraiment mets l'accent sur ça ».
//
// UNE règle, pour toutes les listes nourries par une capture (ventes, achats, annonces, colis, retraits, messages,
// favoris, e-mails, Leboncoin, Vestiaire, eBay, litiges) — chaque liste est un GENRE (`genre`), chaque ligne une IDENTITÉ
// (`id` : n° de transaction, id d'annonce, id d'e-mail… jamais un titre, CLAUDE.md §5) et un TEMPS DE CAPTURE (`t`) :
//   · `t` vient de la DONNÉE (capturedAt / harvestTs, l'heure de réception d'un e-mail, la date de la transaction, d'un
//     message) — JAMAIS `updated_at`, qui garde la date de création (CLAUDE.md §4.3) : `tempsCapture` l'ignore ;
//   · « pas su » (aucun temps lisible, ou un temps impossible) ⇒ PAS de surbrillance (on n'allume pas sur un doute) ;
//   · la PREMIÈRE fois qu'un genre est rencontré (nuage lu), le registre est AMORCÉ à « maintenant » : tout ce qui existe
//     déjà est vu — il n'est pas inondé ;
//   · ensuite une ligne est NOUVELLE quand son temps de capture est APRÈS l'amorce du genre ET après la dernière fois qu'il
//     l'a VUE (une conversation qui reçoit un nouveau message se rallume : son temps avance) ;
//   · VUE = sa rangée est restée à l'écran ≥ 1 s (IntersectionObserver), ou il l'a ouverte ;
//   · le registre est un réglage SYNCHRONISÉ du compte (SYNC_KEYS) : vu sur l'iPhone, éteint sur l'ordinateur. Petit et
//     borné : au plus `MAX_PAR_GENRE` identités par genre ; les plus anciennes vues sont élaguées et l'amorce du genre
//     monte à la plus récente élaguée (une ligne élaguée, déjà vue, ne se rallume jamais).
// Forme : `vrm_captes_vus` = { v: 1, depuis: { [genre]: ms }, vus: { [genre]: { [id]: ms } } } (fusion champ par champ
// entre appareils : src/fusionNuage.js `fusion3`).
// Module PUR (le stockage est passé par l'appelant) : exécuté par scripts/audit-nouveautes-captees.cjs.

export const CLE_CAPTES_VUS = 'vrm_captes_vus';
export const MAX_PAR_GENRE = 2000;
export const VU_APRES_MS = 1000;   // une rangée visible 1 s est vue
const AVENIR_TOLERE_MS = 36 * 3600e3;   // un temps plus loin dans l'avenir est faux ⇒ « pas su »
const PLANCHER_MS = Date.UTC(2015, 0, 1);

// Les genres « forts » (Julien : « vraiment mets l'accent sur ça ») : la variante visible (arrivée animée, compteur au menu).
export const GENRES_FORTS = Object.freeze(['emails', 'retraits', 'bordereaux']);   // (22 déc.) un bordereau capté = un colis à faire partir
// Le genre → l'entrée de navigation qui porte le compteur (une diode avec le nombre).
export const ECRAN_DU_GENRE = Object.freeze({
  ventes: 'ventes', expedier: 'ventes', annonces: 'annonces', achats: 'achats', retraits: 'achats',
  messages: 'messages', favoris: 'messages', emails: 'emails', leboncoin: 'leboncoin', vestiaire: 'vestiaire',
  // (22 déc., nouveau-fin) « Retours et litiges » s'ouvre depuis Ventes (aucune entrée de menu à lui) ; un bordereau capté
  // allume la rangée de SA vente « À envoyer ».
  ebay: 'ebay', litiges: 'ventes', bordereaux: 'ventes',
});

// ── UN SEUL POINT DANS TOUTE L'APP (22 déc., nouveau-fin) ────────────────────
// Le petit point (diode 6 px, accent) veut dire UNE chose : « Nouveau » — capté, pas encore vu dans VRM. « Non lu » (l'état que
// Vinted, Leboncoin, Vestiaire ou la boîte donnent à une conversation / un e-mail) n'est PLUS un point : c'est le texte en GRAS
// (nom, aperçu, sujet), dit au lecteur d'écran. Une rangée ne porte jamais deux points.
export const SENS_DU_POINT = 'nouveau';

// Plusieurs identités sur UNE rangée (la vente ET son bordereau) : une seule marque, nouvelle si l'une l'est.
// `entrees` = [{ genre, id, t }] ⇒ celles qui sont nouvelles (dans l'ordre donné).
export function nouvellesEntrees(brut, entrees) {
  if (!Array.isArray(entrees)) return [];
  return entrees.filter((e) => e && estNouveau(brut, e.genre, e.id, versMs(e.t)));
}

// ── Le temps de capture d'une donnée ─────────────────────────────────────────
// Un nombre (secondes ou millisecondes) ou une date lisible ⇒ ms ; sinon `null` (« pas su »).
export function versMs(x, maintenant = Date.now()) {
  if (x == null || x === '' || typeof x === 'boolean') return null;
  let ms = null;
  if (typeof x === 'number') ms = x;
  else if (x instanceof Date) ms = x.getTime();
  else if (typeof x === 'string') { const s = x.trim(); ms = /^\d{9,13}$/.test(s) ? Number(s) : Date.parse(s); }
  if (!Number.isFinite(ms) || ms <= 0) return null;
  if (ms < 1e11) ms *= 1000;   // des secondes (Vinted, eBay)
  if (ms < PLANCHER_MS || ms > maintenant + AVENIR_TOLERE_MS) return null;
  return ms;
}
// Les champs lus, dans l'ordre ; `updated_at` / `updatedAt` n'y sont JAMAIS (la colonne ment, §4.3).
export const CHAMPS_TEMPS = Object.freeze(['capturedAt', 'captured_at', 'receivedAt', 'received_at', 'recuLe', 'date_recu',
  'last_message_at', 'lastMessageAt', 'created_at_ts', 'date', 'ts', 't', 'created_at', 'createdAt']);
export function tempsCapture(o, champs = CHAMPS_TEMPS, maintenant = Date.now()) {
  if (o == null) return null;
  if (typeof o !== 'object') return versMs(o, maintenant);
  const sources = [o, o.data, o.data && o.data.payload, o.payload];
  for (const c of champs) {
    if (c === 'updated_at' || c === 'updatedAt') continue;
    for (const s of sources) if (s && typeof s === 'object' && s[c] != null) { const v = versMs(s[c], maintenant); if (v != null) return v; }
  }
  return null;
}

// ── Le registre ─────────────────────────────────────────────────────────────
export function lireRegistre(brut) {
  const o = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : null;
  if (!o || o.v !== 1) return null;
  const depuis = {}, vus = {};
  if (o.depuis && typeof o.depuis === 'object') for (const [g, v] of Object.entries(o.depuis)) if (Number.isFinite(v)) depuis[g] = v;
  if (o.vus && typeof o.vus === 'object') for (const [g, m] of Object.entries(o.vus)) {
    if (!m || typeof m !== 'object') continue;
    const mm = {}; for (const [id, v] of Object.entries(m)) if (Number.isFinite(v)) mm[id] = v;
    vus[g] = mm;
  }
  return { v: 1, depuis, vus };
}
const vide = () => ({ v: 1, depuis: {}, vus: {} });

// Le genre est-il amorcé ? (sinon rien n'est nouveau, et `amorcer` le fait.)
export const estAmorce = (brut, genre) => { const r = lireRegistre(brut); return !!(r && Number.isFinite(r.depuis[genre])); };

// La PREMIÈRE rencontre d'un genre : tout ce qui existe est vu. Rend le registre à écrire, ou `null` si déjà amorcé.
export function amorcer(brut, genre, maintenant = Date.now()) {
  if (!genre) return null;
  const r = lireRegistre(brut) || vide();
  if (Number.isFinite(r.depuis[genre])) return null;
  return { ...r, depuis: { ...r.depuis, [genre]: maintenant }, vus: { ...r.vus } };
}

// UNE ligne est-elle nouvelle ? `t` = son temps de capture (ms) ; pas su ⇒ non ; genre pas amorcé ⇒ non.
export function estNouveau(brut, genre, id, t) {
  if (!genre || id == null || id === '' || !Number.isFinite(t) || t <= 0) return false;
  const r = lireRegistre(brut); if (!r) return false;
  const depuis = r.depuis[genre]; if (!Number.isFinite(depuis)) return false;
  if (t <= depuis) return false;
  const vu = r.vus[genre] && r.vus[genre][String(id)];
  return !(Number.isFinite(vu) && t <= vu);
}

// Les nouvelles d'une liste : `items` = [{ id, t }] ⇒ Set des id.
export function nouveaux(brut, genre, items) {
  const out = new Set();
  if (!Array.isArray(items)) return out;
  for (const x of items) if (x && estNouveau(brut, genre, x.id, Number(x.t))) out.add(String(x.id));
  return out;
}
export const compter = (brut, genre, items) => nouveaux(brut, genre, items).size;

// Élague un genre à `max` identités (les plus anciennes VUES partent) ; l'amorce monte à la plus récente élaguée.
export function elaguer(r, genre, max = MAX_PAR_GENRE) {
  const m = r.vus[genre]; if (!m) return r;
  const ids = Object.keys(m); if (ids.length <= max) return r;
  ids.sort((a, b) => m[a] - m[b]);
  const partent = ids.slice(0, ids.length - max);
  const garde = {}; for (const id of ids.slice(ids.length - max)) garde[id] = m[id];
  const plafond = Math.max(...partent.map((id) => m[id]));
  const depuis = Math.max(Number(r.depuis[genre]) || 0, plafond);
  return { ...r, depuis: { ...r.depuis, [genre]: depuis }, vus: { ...r.vus, [genre]: garde } };
}

// Des lignes VUES : `items` = [{ id, t }]. Rend le registre à écrire, ou `null` si rien ne change.
// La marque posée est max(maintenant, t) : une horloge en retard sur celle de Vinted ne laisse pas une ligne allumée.
export function marquerVus(brut, genre, items, maintenant = Date.now(), max = MAX_PAR_GENRE) {
  const r = lireRegistre(brut); if (!r || !Number.isFinite(r.depuis[genre]) || !Array.isArray(items)) return null;
  const m = { ...(r.vus[genre] || {}) };
  let n = 0;
  for (const x of items) {
    if (!x || x.id == null || x.id === '') continue;
    const t = Number(x.t);
    if (!estNouveau(r, genre, x.id, t)) continue;
    m[String(x.id)] = Math.max(maintenant, Number.isFinite(t) ? t : 0); n++;
  }
  if (!n) return null;
  return elaguer({ ...r, vus: { ...r.vus, [genre]: m } }, genre, max);
}

// Le compteur d'une entrée de navigation à partir des comptes publiés par genre ({ genre: n }).
export function compteEcran(comptes, ecran) {
  let n = 0, connu = false;
  for (const [g, e] of Object.entries(ECRAN_DU_GENRE)) if (e === ecran && comptes && Number.isFinite(comptes[g])) { n += comptes[g]; connu = true; }
  return connu ? n : null;
}
// (22 déc., nouveau-fin) Le nombre d'une entrée À PARTIR DES LISTES publiées ({ genre: [{ id, t }] }) et du registre du moment : les
// nouveautés DISTINCTES de tous les genres de l'écran — une vente et son bordereau (même identité, une seule marque sur la rangée)
// comptent UNE fois. Aucun genre de l'écran publié ⇒ null (pas su) ; nuage pas lu ⇒ null.
export function compteEcranListes(brut, listes, ecran) {
  if (brut == null || !listes) return null;
  let connu = false; const ids = new Set();
  for (const [g, e] of Object.entries(ECRAN_DU_GENRE)) {
    if (e !== ecran || !Array.isArray(listes[g])) continue;
    connu = true;
    for (const id of nouveaux(brut, g, listes[g])) ids.add(id);
  }
  return connu ? ids.size : null;
}
export const estFort = (genre) => GENRES_FORTS.includes(genre);
