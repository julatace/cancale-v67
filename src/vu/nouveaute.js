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
export const GENRES_FORTS = Object.freeze(['emails', 'retraits']);
// Le genre → l'entrée de navigation qui porte le compteur (une diode avec le nombre).
// (23 déc.) `offres` (une offre reçue sans réponse, Messages → Favoris & offres) et `favenvois` (un message aux favoris
// ENVOYÉ — relu, état `envoye` de la file — dont l'heure d'envoi est après son dernier regard) rejoignent Messages.
export const ECRAN_DU_GENRE = Object.freeze({
  ventes: 'ventes', expedier: 'ventes', annonces: 'annonces', achats: 'achats', retraits: 'achats',
  messages: 'messages', favoris: 'messages', offres: 'messages', favenvois: 'messages', emails: 'emails', leboncoin: 'leboncoin', vestiaire: 'vestiaire',
  ebay: 'ebay', litiges: 'litiges',
  // (24 déc., litiges-sites) Un nouveau litige ou retour est une nouveauté de l'onglet Ventes (Commandes · Retours sur eBay) ou Achats
  // de SON site : un genre par site et par sens (`genreLitige`), posé par src/litiges/LitigesSite.jsx.
  litiges_vinted_vente: 'ventes', litiges_vinted_achat: 'achats', litiges_ebay_vente: 'ebay',
  litiges_leboncoin_vente: 'leboncoin', litiges_leboncoin_achat: 'achats', litiges_vestiaire_vente: 'vestiaire', litiges_vestiaire_achat: 'achats',
});
// Le genre « nouveau » d'un litige ou retour de CE site et de CE sens ('' : aucun genre — un site ou un sens inconnu ne s'allume pas).
export const genreLitige = (site, sens) => { const g = `litiges_${String(site || '')}_${String(sens || '')}`; return Object.prototype.hasOwnProperty.call(ECRAN_DU_GENRE, g) ? g : ''; };
// (23 déc.) L'identifiant d'une entrée de navigation qui n'est pas celui de l'écran : l'onglet « Annonces » de la barre du bas
// garde l'identifiant « paires » (App.jsx `ONGLET_PAIRES`) — sa diode restait muette (aucun genre n'y menait).
export const ALIAS_ECRAN = Object.freeze({ paires: 'annonces', retraits: 'achats', colis: 'ventes' });

// ── UN SEUL POINT DANS TOUTE L'APP (22 déc., nouveau-fin) ────────────────────
// Le petit point (diode 6 px, accent) veut dire UNE chose : « Nouveau » — capté, pas encore vu dans VRM. « Non lu » (l'état que
// Vinted, Leboncoin, Vestiaire ou la boîte donnent à une conversation / un e-mail) n'est PLUS un point : c'est le texte en GRAS
// (nom, aperçu, sujet), dit au lecteur d'écran. Une rangée ne porte jamais deux points.
export const SENS_DU_POINT = 'nouveau';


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
  // (27 déc., vitesse) Lu DIRECTEMENT : `lireRegistre` recopiait tout le registre à chaque ligne (30 000 copies à l'ouverture d'Achats).
  const r = brut && typeof brut === 'object' && !Array.isArray(brut) && brut.v === 1 ? brut : null; if (!r) return false;
  const depuis = r.depuis && typeof r.depuis === 'object' ? r.depuis[genre] : undefined; if (!Number.isFinite(depuis)) return false;
  if (t <= depuis) return false;
  const g = r.vus && typeof r.vus === 'object' ? r.vus[genre] : null, vu = g && typeof g === 'object' ? g[String(id)] : undefined;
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

// Le compteur d'une entrée de navigation à partir des comptes par genre ({ genre: n }).
export function compteEcran(comptes, ecran) {
  const cible = ALIAS_ECRAN[ecran] || ecran;
  let n = 0, connu = false;
  for (const [g, e] of Object.entries(ECRAN_DU_GENRE)) if (e === cible && comptes && Number.isFinite(comptes[g])) { n += comptes[g]; connu = true; }
  return connu ? n : null;
}

// (24 déc.) LA NAVIGATION PAR ESPACES (src/navigation/espaces.js, ab4562d) : à l'ordinateur, la tête de la colonne porte les SITES
// (Ventes, Annonces, Achats de Vinted sont DANS l'espace Vinted) — les genres d'un onglet d'espace, et d'un site entier. Le site
// entier ne recompte pas Favoris. (31 déc., v19 — Julien : « enlève le logo avec les messages en haut, on a déjà nos messages dans
// chaque plateforme ») La bulle Messages de la tête est retirée : les conversations nouvelles comptent maintenant dans LEUR site.
export const GENRES_ESPACE = Object.freeze({
  vinted: Object.freeze({ annonces: ['annonces'], ventes: ['ventes', 'expedier', 'litiges_vinted_vente'], achats: ['achats', 'retraits', 'litiges_vinted_achat'], messages: ['messages', 'offres', 'favenvois'], favoris: ['favoris'] }),
  leboncoin: Object.freeze({ ventes: ['leboncoin', 'litiges_leboncoin_vente'], achats: ['litiges_leboncoin_achat'] }),
  vestiaire: Object.freeze({ ventes: ['vestiaire', 'litiges_vestiaire_vente'], achats: ['litiges_vestiaire_achat'] }),
  ebay: Object.freeze({ commandes: ['ebay'], retours: ['litiges_ebay_vente'] }),
});
const HORS_SITE = new Set(['favoris']);
const GENRES_MESSAGES_SITE = ['messages'];   // ni les offres (leur conversation compte déjà) ni ses propres envois aux favoris
export function compteEspace(comptes, site, onglet = null) {
  const g = GENRES_ESPACE[site]; if (!g) return null;
  const genres = onglet ? (g[onglet] || []) : Object.entries(g).filter(([o]) => !HORS_SITE.has(o)).flatMap(([o, l]) => (o === 'messages' ? GENRES_MESSAGES_SITE : l));
  let n = 0, connu = false;
  for (const x of genres) if (comptes && Number.isFinite(comptes[x])) { n += comptes[x]; connu = true; }
  return connu ? n : null;
}

// ══════════════════════════════════════════════════════════════════════════════
//  (23 déc.) LE NOMBRE DU MENU SE CALCULE SUR LE REGISTRE DU NUAGE — jamais un nombre gardé par l'appareil
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « je suis sur mon téléphone, je l'éteins, je rallume sur mon ordi 1 h après : toutes les nouvelles choses doivent être
// mises en avant ». MESURÉ (banc nouveau-deux-appareils) : le menu lisait un NOMBRE rangé dans CET appareil (`vrm_captes_n`) au
// dernier passage sur l'écran — vu sur le téléphone, la diode de l'ordinateur restait allumée ; arrivé pendant l'absence, elle
// restait éteinte tant qu'il n'ouvrait pas l'écran ; nuage illisible, elle montrait le nombre d'hier.
// Désormais :
//   · l'appareil garde la LISTE (identité + temps) de ce qui pouvait être nouveau au dernier calcul de l'écran (`listeACacher`),
//     et le nombre se recalcule à chaque changement du registre synchronisé : vu ailleurs ⇒ éteint ici ;
//   · ce que l'extension a rangé APRÈS ce calcul (le journal `capte_journal_*`, une ligne par Chrome, lu à l'ouverture et à
//     chaque signal de la veille) compte aussi (`journalVersGenres`), tant qu'il n'est pas plus ancien que le dernier regard
//     posé sur ce genre (sur n'importe quel appareil) — la règle préfère se taire qu'allumer sur un doute ;
//   · registre pas lu (nuage illisible) ⇒ `null` : aucune diode.
export const LISTE_MAX = 300;
// La liste gardée d'un genre : seulement ce qui peut encore être nouveau (après l'amorce), les plus récents, bornée.
export function listeACacher(brut, genre, items, at, max = LISTE_MAX) {
  const r = lireRegistre(brut); if (!r || !Array.isArray(items)) return null;
  const depuis = Number(r.depuis[genre]) || 0;
  const l = [];
  for (const x of items) { const t = Number(x && x.t); if (x && x.id != null && x.id !== '' && Number.isFinite(t) && t > depuis) l.push([String(x.id), t]); }
  l.sort((a, b) => b[1] - a[1]);
  return { at: Number(at) || 0, items: l.slice(0, max) };
}
// Le dernier regard posé sur un genre (le plus récent « vu », tous appareils) : 0 si aucun.
export function dernierVu(brut, genre) {
  const r = lireRegistre(brut); const m = r && r.vus[genre]; let v = 0;
  if (m) for (const x of Object.values(m)) if (x > v) v = x;
  return v;
}
// Le journal de l'extension (src/capteNotif/arrivee.js `fusionner` : { p, c, s, id, t }) ⇒ [{ genre, id, t }]. Une identité
// par élément (une conversation = une ligne, même si trois messages y sont arrivés) ; une sorte sans écran « Nouveau » est
// laissée (refus, numéros, versements).
// ⚠️ (29 déc., revue coque) Les genres `ventes`, `messages`, `achats`, `retraits`, `expedier`, `annonces` sont ceux de l'espace VINTED
// (GENRES_ESPACE.vinted) : une entrée d'un AUTRE site (message Leboncoin, achat Vestiaire, vente eBay…) n'y entre jamais — elle
// allumait « Vinted · Messages 1 » pour un message Leboncoin. Seules les ventes Leboncoin et Vestiaire ont un genre de leur site ;
// le reste d'un autre site se tait (la règle préfère se taire qu'allumer sur un doute).
export function genreDuJournal(e) {
  if (!e || typeof e !== 'object') return null;
  if (e.s === 'ventes') return e.p === 'leboncoin' ? 'leboncoin' : e.p === 'vestiaire' ? 'vestiaire' : e.p === 'vinted' ? 'ventes' : null;
  if (e.p !== 'vinted') return null;
  return ({ codes: 'retraits', bordereaux: 'expedier', achats: 'achats', messages: 'messages', offres: 'messages', annonces: 'annonces' })[e.s] || null;
}
export function journalVersGenres(entrees) {
  if (!Array.isArray(entrees)) return null;
  const m = new Map();
  for (const e of entrees) {
    const g = genreDuJournal(e); const t = Number(e && e.t);
    if (!g || !Number.isFinite(t) || t <= 0) continue;
    const id = String(e.id == null ? '' : e.id); if (!id) continue;
    // Une offre et un message d'une MÊME conversation = la même ligne (une conversation : 1 « nouveau », jamais 2).
    const ident = e.s === 'codes' ? id.split(':')[0] : (e.s === 'messages' || e.s === 'offres') ? id.split(/[@:]/)[0] : id;
    const k = g + '|' + e.p + '|' + e.c + '|' + ident;
    const a = m.get(k); if (!a || t > a.t) m.set(k, { genre: g, id: k, ident, c: String(e.c == null ? '' : e.c), t });
  }
  return [...m.values()];
}
// Les morceaux d'une identité d'écran (« v:3150000000:8800000001 » ⇒ 3150000000, 8800000001) : une entrée du journal dont l'identité
// est l'un d'eux désigne la MÊME ligne (jamais par ressemblance : égalité exacte d'un identifiant, 4 caractères au moins).
const morceaux = (id) => String(id).split(/[^A-Za-z0-9_-]+/).filter((x) => x.length >= 4);
// LE nombre d'un genre : `liste` = { at, items: [[id, t]] } (gardée par l'appareil) ou null ; `journal` = journalVersGenres(…)
// ou null (pas lu). `soeurs` = les listes des autres genres du MÊME écran (une offre listée dans « offres » et rangée par le journal
// en « messages » ne compte qu'une fois). Registre pas lu ⇒ null. Ni liste ni journal ⇒ null (pas su).
// L'UNION par identité : un élément listé ET rangé de nouveau par le journal (un nouveau message dans une conversation déjà listée)
// compte UNE fois.
export function compteGenre(brut, genre, liste, journal, soeurs = []) {
  const r = lireRegistre(brut); if (!r || !Number.isFinite(r.depuis[genre])) return null;
  const aListe = !!(liste && Array.isArray(liste.items));
  if (!aListe && !Array.isArray(journal)) return null;
  const comptes = new Set();   // identités d'écran déjà comptées
  if (aListe) for (const [id, t] of liste.items) if (estNouveau(r, genre, id, t)) comptes.add(genre + '#' + id);
  let n = comptes.size;
  if (Array.isArray(journal)) {
    const plancher = Math.max(Number(r.depuis[genre]) || 0, aListe ? Number(liste.at) || 0 : 0, dernierVu(r, genre));
    // Index : morceau d'identité ⇒ lignes listées (ce genre et ses sœurs), avec « déjà nouvelle là-bas ».
    const index = new Map();
    const indexer = (g, l) => { if (!l || !Array.isArray(l.items)) return; for (const [id, t] of l.items) { const cle = g + '#' + id; const neuf = g === genre ? comptes.has(cle) : estNouveau(r, g, id, t); for (const x of morceaux(id)) { if (!index.has(x)) index.set(x, []); index.get(x).push({ cle, neuf }); } } };
    indexer(genre, liste);
    for (const [g, l] of soeurs) indexer(g, l);
    // Un morceau porté par PLUSIEURS lignes n'est pas une identité (le n° d'un compte, ici ou d'un autre compte) : il ne relie rien.
    for (const [x, l] of [...index]) if (new Set(l.map((y) => y.cle)).size > 1) index.delete(x);
    for (const e of journal) {
      if (e.genre !== genre || !(e.t > plancher)) continue;
      // Jamais le n° du COMPTE (commun à toutes ses lignes) : seule l'identité de l'élément relie.
      const lignes = e.ident && String(e.ident).length >= 4 && String(e.ident) !== String(e.c) ? index.get(String(e.ident)) : null;
      if (lignes && lignes.length) {
        if (lignes.some((x) => x.neuf || comptes.has(x.cle))) continue;   // déjà comptée (ici ou dans une sœur)
        comptes.add(lignes[0].cle); for (const x of lignes) x.neuf = true; n++;
      } else n++;
    }
  }
  return n;
}
export function comptesGenres(brut, listes, journal) {
  const out = {};
  for (const g of Object.keys(ECRAN_DU_GENRE)) {
    const soeurs = Object.keys(ECRAN_DU_GENRE).filter((h) => h !== g && ECRAN_DU_GENRE[h] === ECRAN_DU_GENRE[g]).map((h) => [h, listes ? listes[h] : null]);
    const n = compteGenre(brut, g, listes ? listes[g] : null, journal, soeurs); if (n != null) out[g] = n;
  }
  return out;
}
export const estFort = (genre) => GENRES_FORTS.includes(genre);

// ══════════════════════════════════════════════════════════════════════════════
//  (24 déc.) LA VISITE D'UN ONGLET — LA règle de vie de la pastille ET de la surbrillance (une fois, ici)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « comme sur iPhone, des pastilles rouges avec un 1 pour savoir le nombre de nouveautés » ; « quand j'appuie sur
// Annonces une fois, la pastille disparaît ; les nouveautés restent en surbrillance pendant que je suis sur l'onglet ; si je passe sur
// Messages et que je reviens sur Annonces, là la surbrillance s'enlève » ; « tu peux faire ça pour tous les onglets » ; (correction)
// une arrivée PENDANT la visite ne reste pas nouvelle (« pourquoi ça reste nouveau ? bah non » ; « c'est juste une fois, ça reste le
// temps que tu es sur la page »).
// `visite` = { cle, genres, debut } : l'onglet montré (sa clé), les genres qu'il porte, l'heure d'entrée.
//   · PENDANT la visite, la pastille de ses genres vaut 0 (`comptesEnVisite`) — et la somme de l'onglet de site parent baisse d'autant ;
//     une capture qui arrive EN DIRECT pour un AUTRE onglet incrémente la pastille de celui-ci (le journal de l'extension, déjà lu
//     en direct) ;
//   · la surbrillance de ses lignes reste allumée toute la visite, arrivées comprises (la note « vu après 1 s » est suspendue :
//     `genreEnVisite`) ;
//   · en QUITTANT (`fin`), TOUT ce qui était sur l'onglet, arrivées pendant la visite comprises, est noté vu à l'heure de la sortie
//     (`marquesFinVisite`) : au retour, plus rien ne brille.
export const SENTINELLE_VISITE = '__visite';
export const genreEnVisite = (visite, genre) => !!(visite && Array.isArray(visite.genres) && visite.genres.includes(genre));
// Les comptes à montrer pendant la visite : les genres de l'onglet montré valent 0 (la pastille s'efface au toucher ; ce qui arrive
// pendant la visite brille à l'écran et sera noté vu à la sortie) ; un genre « pas su » reste pas su.
export function comptesEnVisite(comptes, visite) {
  if (!visite || !comptes) return comptes;
  const out = { ...comptes };
  for (const g of visite.genres) if (Number.isFinite(out[g])) out[g] = 0;
  return out;
}
export function marquesFinVisite(brut, listes, visite, fin = Date.now()) {
  let r = lireRegistre(brut); if (!r || !visite) return null;
  let change = false;
  for (const g of visite.genres) {
    if (!Number.isFinite(r.depuis[g])) continue;
    const l = listes && listes[g] && Array.isArray(listes[g].items) ? listes[g].items : [];
    const items = l.filter(([, t]) => Number(t) <= fin).map(([id, t]) => ({ id, t: Number(t) }));
    items.push({ id: SENTINELLE_VISITE, t: fin });   // le dernier regard sur ce genre = la sortie : le journal de la visite s'éteint aussi
    const n = marquerVus(r, g, items, fin);
    if (n) { r = n; change = true; }
  }
  return change ? r : null;
}
// Les genres d'un onglet : dans l'espace d'un site, ceux de SON onglet (`GENRES_ESPACE`) ; ailleurs, ceux de l'écran (`ECRAN_DU_GENRE`).
export function genresOnglet({ tab, site = '', onglet = '' } = {}) {
  if (site && onglet) return (GENRES_ESPACE[site] && GENRES_ESPACE[site][onglet]) ? [...GENRES_ESPACE[site][onglet]] : [];
  const cible = ALIAS_ECRAN[tab] || tab;
  return Object.keys(ECRAN_DU_GENRE).filter((g) => ECRAN_DU_GENRE[g] === cible);
}
