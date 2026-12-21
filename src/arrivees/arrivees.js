// ═══════════════════════════════════════════════════════════════════════════
// « CE QUE L'EXTENSION A RANGÉ » : LES ARRIVÉES (20 déc.) et « PAS ENCORE VU » (21 déc.) — règles PURES et petites mémoires
// ═══════════════════════════════════════════════════════════════════════════
// Julien, mot pour mot : « quand on se reconnecte à l'application, et que l'extension pendant ce temps-là a capté des
// informations, je veux une animation des achats qui sont arrivés […] dès qu'on est dans l'onglet qui correspond, on voit les
// dernières choses qui ont été ajoutées, en surbrillance ». Puis (21 déc.) : « dès qu'on a des nouvelles données qu'on n'avait
// toujours pas vues, ça doit être en surbrillance. Que ce soit nouveau compte Vinted, nouvel achat, nouvelle vente, nouveau
// message, etc. »
// LES SOURCES : le journal de l'extension (`capte_journal_*`, Vinted · Leboncoin · Vestiaire, lu par src/capteNotif/
// FeuilleArrivee.jsx), les lignes Kops et V-Tools que l'app lit DÉJÀ, la liste des comptes (Mes comptes), et les listes d'un
// écran pour ce qu'aucune de ces sources ne dit (les ventes eBay, les achats venus des e-mails). « Nouveau » se PROUVE par
// l'identité (n° de transaction, d'annonce, de conversation, de compte — jamais un titre, jamais une ressemblance, §5) et par
// l'heure ; la PREMIÈRE lecture d'une source sur un appareil pose sa mémoire en silence (jamais une avalanche).
// Les mémoires :
//   · `vrm_arrivees_vu`, `vrm_arrivees_kops`, `vrm_arrivees_listes` : ce que CET appareil a déjà lu (localStorage, try/catch) —
//     elles décident ce qui ARRIVE ;
//   · `vrm_nonvus` (SYNC_KEYS, la ligne `main` : la MÊME sur l'iPhone et l'ordinateur) : ce qui est arrivé et que Julien n'a PAS
//     ENCORE VU, par identité ({ n: { clé: nouveauté }, v: { rangée: heure où il l'a vue } }). Vu = la rangée est restée à l'écran
//     (moitié visible, ~1 s) ou il l'a ouverte (src/arrivees/Arrivees.jsx) ; vu sur l'iPhone, vu sur l'ordinateur. Une
//     identité déjà vue (`v`) ne revient jamais en « Nouveau » (un autre appareil qui la lirait plus tard ne la rallume pas).
import { lienDe, cleEntree } from '../capteNotif/arrivee.js';

export const CLE_VU = 'vrm_arrivees_vu';
export const CLE_NONVUS = 'vrm_nonvus';       // SYNC_KEYS (src/App.jsx) : la même sur tous ses appareils
export const CLE_LISTES = 'vrm_arrivees_listes';
export const EVT_ARRIVEES = 'vrm:arrivees';
// Ce qui ARRIVE (un élément nouveau) : pas les dates de réception, les codes, les numéros ni les refus (ils parlent d'un
// élément déjà là, ou d'aucun).
export const SORTES_ARRIVEES = Object.freeze(['achats', 'annonces', 'bordereaux', 'ventes', 'messages', 'offres', 'comptes']);
// (21 déc.) Un compte d'achat apparu sur Kops arrive dans « Mes comptes » (l'écran `vintedaccounts`).
export const ONGLET_COMPTES = 'vintedaccounts';
export const PAR_ONGLET = 200;
const GARDE_MS = 14 * 864e5;
const _ouvert = Date.now();   // les 20 premières secondes après l'ouverture valent « au retour » (le vol), ensuite « en direct »
const RE_ID = /^[\w:.@+-]{1,120}$/;

// L'onglet d'une nouveauté : celui de SON lien (la même règle que les notifications, api/_lib/lien-notif.js).
export function ongletDe(e) {
  if (e && typeof e.tab === 'string' && /^[a-z_]{2,30}$/.test(e.tab)) return e.tab;   // une nouveauté lue dans une liste d'écran
  if (e && e.s === 'comptes') return ONGLET_COMPTES;
  const m = /[?&]tab=([a-z_]+)/.exec(String(lienDe(e) || ''));
  return m ? m[1] : null;
}

// Les nouveautés nées APRÈS `vu` (une heure de capture), d'une sorte qui arrive, d'un compte non exclu. `vu` absent ⇒ rien.
export function nouvellesDepuis(entrees, vu, exclu = () => false) {
  if (!Array.isArray(entrees) || !(Number(vu) > 0)) return [];
  return entrees.filter((e) => e && SORTES_ARRIVEES.includes(e.s) && Number(e.t) > Number(vu) && RE_ID.test(String(e.id)) && !exclu(e.p, e.c))
    .sort((a, b) => b.t - a.t);
}
export function plusRecente(entrees, avant = 0) {
  let m = Number(avant) || 0;
  for (const e of entrees || []) if (Number(e && e.t) > m) m = Number(e.t);
  return m || null;
}

// Les attributs d'identité qui désignent l'élément d'une nouveauté dans SON écran (par identité seulement) :
//   · un achat : sa tuile ou sa rangée d'Achats, ou la rangée de SON colis au point relais, par SON n° de transaction
//     (`data-av-tuile`, `data-av-rangee-tx`, src/natif/ecrans/AchatsV3.jsx) ;
//   · une annonce : l'article d'Annonces par SON site et SON identifiant (`data-eg-article="vinted#123"`, src/articles/modele.js) ;
//   · une vente, un bordereau : la rangée de Ventes de CETTE transaction (`data-vn-rang`, src/natif/ecrans/Ventes.jsx).
// Les identités sont filtrées par RE_ID (lettres, chiffres, « :.@+- ») : jamais un guillemet dans un sélecteur.
const PREFIXE_VENTE = { vinted: 'v', kops: 'v', vtools: 'v', vestiaire: 'vc', leboncoin: 'lbc' };
export function selecteursDe(e) {
  const id = String(e && e.id || '');
  if (!RE_ID.test(id)) return [];
  if ((e.p === 'kops' || e.p === 'vtools') && e.s === 'messages') return [`[data-kops-conv="${id}"]`];
  // Une conversation (un message, une offre) : SA rangée dans Messages, par site (`data-conv` Vinted, src/App.jsx ;
  // `data-lbc-conv` src/leboncoin/MessagesLeboncoin.jsx ; `data-vc-conv` src/vestiaire/Vestiaire.jsx).
  if (e.s === 'messages' || e.s === 'offres') {
    const conv = id.split(/[@:]/)[0]; if (!/^[\w.-]{1,60}$/.test(conv)) return [];
    if (e.p === 'vinted') return [`[data-conv="${conv}"]`];
    if (e.p === 'leboncoin') return [`[data-lbc-conv="${conv}"]`];
    if (e.p === 'vestiaire') return [`[data-vc-conv="${conv}"]`];
    return [];
  }
  // Un compte : SA rangée de Mes comptes (`data-adist-compte="site:id"`, src/aDistance/EcranADistance.jsx) ; un compte d'achat de
  // Kops ou de V-Tools est un compte Vinted.
  if (e.s === 'comptes') return [`[data-adist-compte="${e.p === 'kops' || e.p === 'vtools' ? 'vinted' : e.p}:${id}"]`];
  if (e.s === 'achats' && /^item:/.test(id)) return [`[data-av-tuile="${id}"]`];
  if (e.s === 'achats') return [`[data-av-tuile="${id}"]`, `[data-av-rangee-tx="${id}"]`];
  if (e.s === 'annonces') return [`[data-eg-article="${e.p}#${id}"]`];
  if ((e.s === 'ventes' || e.s === 'bordereaux') && e.tab) return [`[data-vn-rang="${id}"]`];   // lue dans la liste : SA clé exacte
  // La rangée d'une vente porte la clé de la liste : « v:{tx} » (Vinted), « vc:{id} » (Vestiaire), « lbc:{id} » (Leboncoin).
  if (e.s === 'ventes' || e.s === 'bordereaux') { const tx = id.split(':')[0]; const pre = PREFIXE_VENTE[e.p] || 'v';
    return [...new Set([`[data-vn-rang="${id}"]`, `[data-vn-rang="${pre}:${tx}"]`, `[data-vn-rang="${tx}"]`, `[data-vn-rang="${e.p}:${tx}"]`])]; }
  return [];
}
// LA rangée d'une nouveauté, pour compter une fois ce qui se montre une fois : un bordereau et SA vente, une offre et SA
// conversation, un achat lu par Kops ET par l'extension (le même n° de transaction) sont UNE rangée.
export function rangeeDe(e) {
  const id = String(e && e.id || '');
  if (e.s === 'messages' || e.s === 'offres') return `${e.p === 'vtools' ? 'kops' : e.p}|conv|${id.split(/[@:]/)[0]}`;
  if (e.s === 'ventes' || e.s === 'bordereaux') return `ventes|${e.tab ? id : id.split(':')[0]}`;
  if (e.s === 'achats') return `achats|${id}`;
  if (e.s === 'comptes') return `comptes|${e.p === 'kops' || e.p === 'vtools' ? 'vinted' : e.p}|${id}`;
  return `${e.s}|${e.p}|${id}`;
}

// ── les mémoires ─────────────────────────────────────────────
const lire = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* rien : la page marche sans */ } };
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const lireVu = () => { const v = Number(lire(CLE_VU)); return Number.isFinite(v) && v > 0 ? v : null; };
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* rien */ } } };
export function abonnerArrivees(f) { abonnes.add(f); return () => abonnes.delete(f); }

// ═══ « PAS ENCORE VU » (21 déc.) ═══════════════════════════════════════════════════════════════════════════════════════════
const NONVUS_MAX = 800;            // nouveautés pas vues gardées (les plus récentes)
const VUS_MAX = 3000;              // identités vues gardées (les plus récentes) : de quoi ne jamais rallumer ce qui a été vu
const GARDE_VUS_MS = 30 * 864e5;   // une identité vue est oubliée après 30 j (une nouveauté de plus de 14 j n'arrive plus)
// La forme sûre (tout ce qui ne la respecte pas est jeté, jamais une erreur). Pur : exporté pour les bancs et l'audit.
export function nonVusPropres(o, maintenant = Date.now()) {
  const n = {}, v = {};
  const src = estObjet(o) ? o : {};
  for (const [k, t] of Object.entries(estObjet(src.v) ? src.v : {})) if (typeof k === 'string' && k.length < 200 && Number(t) > maintenant - GARDE_VUS_MS) v[k] = Math.round(Number(t));
  for (const [k, e] of Object.entries(estObjet(src.n) ? src.n : {})) {
    if (!estObjet(e) || !SORTES_ARRIVEES.includes(e.s) || !RE_ID.test(String(e.id)) || !(Number(e.t) > maintenant - GARDE_MS)) continue;
    const x = { p: String(e.p || ''), c: String(e.c || ''), s: e.s, id: String(e.id), t: Math.round(Number(e.t)) };
    if (typeof e.tab === 'string' && /^[a-z_]{2,30}$/.test(e.tab)) x.tab = e.tab;
    if (cleEntree(x) !== k || rangeeDe(x) in v || !ongletDe(x) || !selecteursDe(x).length) continue;
    n[k] = x;
  }
  const garder = (o2, max, t) => { const l = Object.entries(o2); if (l.length <= max) return o2; return Object.fromEntries(l.sort((a, b) => t(b[1]) - t(a[1])).slice(0, max)); };
  return { n: garder(n, NONVUS_MAX, (e) => e.t), v: garder(v, VUS_MAX, (t) => t) };
}
// Ajoute des nouveautés : une identité déjà là, ou déjà VUE (sur n'importe quel appareil), ne change rien ; une nouveauté
// qu'aucune rangée ne peut montrer (pas d'identité d'écran) n'entre pas — elle resterait « pas vue » pour toujours.
export function ajouterNonVus(o, neuves, maintenant = Date.now()) {
  const r = nonVusPropres(o, maintenant);
  let change = false;
  for (const e of neuves || []) {
    if (!e || !SORTES_ARRIVEES.includes(e.s) || !RE_ID.test(String(e.id))) continue;
    const x = { p: String(e.p || ''), c: String(e.c || ''), s: e.s, id: String(e.id), t: Math.round(Number(e.t) || maintenant) };
    if (typeof e.tab === 'string') x.tab = e.tab;
    const k = cleEntree(x);
    if (k in r.n || rangeeDe(x) in r.v || !ongletDe(x) || !selecteursDe(x).length) continue;
    r.n[k] = x; change = true;
  }
  return change ? nonVusPropres(r, maintenant) : null;
}
// Vues : elles quittent `n` ; leur RANGÉE rejoint `v` (l'heure du regard).
export function marquerVusDans(o, cles, maintenant = Date.now()) {
  const r = nonVusPropres(o, maintenant);
  let change = false;
  // Vue = la RANGÉE vue (`rangeeDe`) : le même achat lu ensuite par une autre source (Kops, la liste d'Achats) ne revient pas.
  for (const k of cles || []) { const e = typeof k === 'string' ? r.n[k] : null; if (!e) continue; delete r.n[k]; change = true; const rg = rangeeDe(e); if (!(rg in r.v)) r.v[rg] = maintenant; }
  return change ? nonVusPropres(r, maintenant) : null;
}
// Le nombre de chaque onglet : les RANGÉES pas vues (un bordereau et sa vente comptent une fois).
export function compteNonVus(o) {
  const par = {};
  for (const e of Object.values((o && o.n) || {})) { const tab = ongletDe(e); if (!tab) continue; (par[tab] = par[tab] || new Set()).add(rangeeDe(e)); }
  return Object.fromEntries(Object.entries(par).map(([k, s]) => [k, s.size]).filter(([, n]) => n > 0));
}

// La valeur courante. Une écriture par `save` attend 500 ms avant d'atteindre le navigateur : pendant ce temps (et tant qu'un
// regard groupé n'est pas parti) on lit ce qu'on a écrit ; sinon le navigateur fait foi — la ligne `main` relue au chargement
// (ou après un geste fait sur un autre appareil) y est posée par la coque sans toujours le dire.
let _nonVus = null, _brut = undefined, _ecritA = 0;
let _nuage = null;                  // { save } de la coque (src/App.jsx) : sans lui, CET appareil seulement
let _envoi = 0, _aEnvoyer = null;
export function configurerNuage(o) { _nuage = o && typeof o.save === 'function' ? o : null; }
export function lireNonVus() {
  if (_nonVus && (_aEnvoyer || Date.now() - _ecritA < 1500)) return _nonVus;
  const brut = lire(CLE_NONVUS);
  if (_nonVus && brut === _brut) return _nonVus;
  let o = null; try { o = JSON.parse(brut || 'null'); } catch (_) { o = null; }
  _brut = brut; _nonVus = nonVusPropres(o);
  return _nonVus;
}
const pousser = (v) => {
  _ecritA = Date.now();
  if (_nuage) { try { _nuage.save(CLE_NONVUS, v); return; } catch (_) { /* repli : cet appareil */ } }
  ecrire(CLE_NONVUS, JSON.stringify(v));
};
// `bientot` : les regards se groupent (une écriture de `main` pour plusieurs rangées vues d'un coup d'œil, l'égress §4.4).
function poserNonVus(v, { bientot = false } = {}) {
  _nonVus = v; _ecritA = Date.now(); prevenir();
  if (!bientot) { clearTimeout(_envoi); _aEnvoyer = null; pousser(v); return; }
  _aEnvoyer = v; clearTimeout(_envoi);
  _envoi = setTimeout(() => { const x = _aEnvoyer; _aEnvoyer = null; if (x) pousser(x); }, 1500);
}
// Relu du nuage (un autre appareil a vu, ou ajouté) : le navigateur a changé ⇒ les écrans se repassent. Une lecture du
// navigateur toutes les 2 s (une chaîne comparée, rien d'autre) : la coque ne prévient pas toujours.
if (typeof window !== 'undefined') {
  const relu = () => { if (_aEnvoyer || Date.now() - _ecritA < 1500) return; if (lire(CLE_NONVUS) === _brut) return; prevenir(); };
  try {
    window.addEventListener('vrm:save', (ev) => { const d = ev && ev.detail; if (d && d.distant && d.k === CLE_NONVUS) relu(); });
    window.addEventListener('storage', (ev) => { if (ev && ev.key === CLE_NONVUS) relu(); });
    setInterval(() => { if (abonnes.size && document.visibilityState !== 'hidden') relu(); }, 2000);
  } catch (_) { /* rien */ }
}
export const enAttenteDe = (tab) => Object.values(lireNonVus().n).filter((e) => ongletDe(e) === tab).sort((a, b) => b.t - a.t);
export const comptesOnglets = () => compteNonVus(lireNonVus());
export function noterNonVus(neuves, maintenant = Date.now()) { const r = ajouterNonVus(lireNonVus(), neuves, maintenant); if (r) poserNonVus(r); return !!r; }
export function marquerVus(cles, maintenant = Date.now()) { const r = marquerVusDans(lireNonVus(), cles, maintenant); if (r) poserNonVus(r, { bientot: true }); return !!r; }

// Le dernier lot annoncé : la couche (chargée à la demande) qui arrive APRÈS l'annonce le prend encore (15 s), une fois.
let _dernier = null;
export function prendreDernierLot(maintenant = Date.now()) { const d = _dernier; _dernier = null; return d && maintenant - d.at < 15000 ? d : null; }
// Le journal vient d'être lu (toutes les entrées, tous les Chrome) : ce qui est né depuis la dernière visite de CET appareil
// rejoint les « pas vus », la mémoire avance, et l'événement `vrm:arrivees` annonce le lot (le vol le montre). Mémoire absente ⇒
// posée en silence, rien n'est nouveau. Rend les nouveautés (pour les bancs).
export function noterJournal(entrees, { exclu = () => false, direct = false, maintenant = Date.now() } = {}) {
  if (!Array.isArray(entrees)) return [];                 // lecture ratée : rien ne bouge
  const vu = lireVu();
  const toutes = entrees.filter((e) => e && Number(e.t) > 0);
  if (!vu) { ecrire(CLE_VU, String(Math.round(plusRecente(toutes) || maintenant))); return []; }
  const neuves = nouvellesDepuis(toutes, vu, exclu).filter((e) => Number(e.t) > maintenant - GARDE_MS);
  const fin = plusRecente(toutes.filter((e) => Number(e.t) > vu), vu);
  if (fin && fin > vu) ecrire(CLE_VU, String(Math.round(fin)));
  return annoncer(neuves, { direct: !!direct, maintenant });
}
// Une nouveauté déjà VUE ailleurs (un autre appareil l'a lue et regardée avant celui-ci) ne vole pas : elle n'est plus neuve.
function annoncer(neuves, { direct, kops = false, maintenant }) {
  if (!neuves.length) return [];
  const vus = lireNonVus().v;
  const vraies = neuves.filter((e) => !(rangeeDe(e) in vus));
  if (!vraies.length) return [];
  noterNonVus(vraies, maintenant);
  _dernier = { neuves: vraies, direct, kops, at: maintenant };
  try { window.dispatchEvent(new CustomEvent(EVT_ARRIVEES, { detail: { neuves: vraies, direct, kops } })); } catch (_) { /* rien */ }
  return vraies;
}

// ═══ LES LISTES D'UN ÉCRAN (21 déc.) ═══════════════════════════════════════════════════════════════════════════════════════
// Ce qu'aucun journal ne dit : les ventes eBay (Ventes), les achats venus des e-mails ou d'un autre site (Achats), les comptes
// de chaque site (Mes comptes). L'écran passe la liste COMPLÈTE qu'il vient de lire (jamais une lecture partielle : l'appelant
// le garantit) ; la première liste d'une source sur cet appareil pose la mémoire en silence ; ensuite, une identité jamais vue
// ici est nouvelle. Une relecture identique ne change rien.
// `ids` : des identités, ou des { id, t } quand la liste porte la date de l'élément (un achat) : alors une identité jamais vue
// n'est nouvelle que si SA date suit le jour où cet appareil a commencé à regarder (une source lue plus tard, pleine d'anciens
// achats — les e-mails après les commandes —, ne fait rien surligner).
export function diffListe(memoire, source, ids, maintenant = Date.now()) {
  const mem = estObjet(memoire) ? { ...memoire } : {};
  const avant = estObjet(mem[source]) ? mem[source] : null;
  const depuis = avant && Number(avant.depuis) > 0 ? Number(avant.depuis) : maintenant;
  const vus = { ...((avant && avant.ids) || {}) };
  const neufs = [];
  for (const x of ids) {
    const k = String(x && typeof x === 'object' ? x.id : x); if (!RE_ID.test(k)) continue;
    const t = x && typeof x === 'object' ? Number(x.t) : NaN;
    if (!(k in vus) && avant && (!(x && typeof x === 'object') || (Number.isFinite(t) && t >= depuis - 10 * 60000))) neufs.push(k);
    delete vus[k]; vus[k] = 1;
  }
  const l = Object.keys(vus); const garde = l.length > KOPS_MAX ? l.slice(l.length - KOPS_MAX) : l;
  mem[source] = { depuis, ids: Object.fromEntries(garde.map((k) => [k, 1])) };
  return { neufs, memoire: mem };
}
export function noterListe({ sorte, site, tab, ids, compte = '' }, { maintenant = Date.now() } = {}) {
  if (!Array.isArray(ids) || !SORTES_ARRIVEES.includes(sorte) || !/^[a-z]{2,20}$/.test(String(site || ''))) return [];
  let mem = {}; try { const o = JSON.parse(lire(CLE_LISTES) || 'null'); if (estObjet(o)) mem = o; } catch (_) { mem = {}; }
  const avant = JSON.stringify(mem[`${sorte}|${site}`] || null);
  const { neufs, memoire } = diffListe(mem, `${sorte}|${site}`, ids, maintenant);
  if (JSON.stringify(memoire[`${sorte}|${site}`]) !== avant) ecrire(CLE_LISTES, JSON.stringify(memoire));
  const neuves = neufs.map((id) => ({ p: site, c: String(compte || site), s: sorte, id, t: maintenant, ...(tab ? { tab } : {}) }));
  // L'écran est ouvert sous ses yeux : aucun vol, le nombre et « Nouveau » seulement (`direct`).
  return annoncer(neuves, { direct: true, maintenant });
}

// ═══ KOPS (21 déc.) ══════════════════════════════════════════════════════════════════════════════════════════════════════
// Kops ne laisse AUCUNE entrée dans le journal : l'app compare les IDENTITÉS des lignes qu'elle lit DÉJÀ (aucune lecture de
// plus) à celles déjà vues sur CET appareil :
//   · achats  — `harvest_*_achats_tiers_t3` → `achats` : la clé `tx:N` / `item:N` (n° de transaction, sinon d'article). Nouveau
//               = une clé jamais vue, OU un achat déjà vu dont la date « disponible au point » vient d'apparaître (il est arrivé) ;
//   · comptes — même ligne → `comptes` : un compte d'achat par SON identifiant Vinted (un pseudo seul ne désigne rien à l'écran) ;
//   · messages— `harvest_*_messages_tiers_t3` → `conversations` : l'identifiant de la conversation ; nouveau = jamais vue, ou SA
//               date du dernier message (`maj`) plus récente que celle vue ici.
// Une relecture identique ne change rien (mêmes clés, mêmes dates) ; une lecture ratée (pas un tableau) ne touche à rien ;
// la PREMIÈRE lecture d'une sorte sur cet appareil pose la mémoire en silence (rien n'est « nouveau » d'office).
// (21 déc., « tout ce qu'on n'a pas vu ») V-Tools (`_t2`) aussi, à la même forme : ses nouveautés portent `p: 'vtools'`.
export const CLE_KOPS = 'vrm_arrivees_kops';
const KOPS_MAX = 4000;
const estKops = (id) => /_tiers_t[23]$/.test(String(id || ''));
const outilDe = (id) => (/_t2$/.test(String(id || '')) ? 'vtools' : 'kops');
const RE_TX = /^\d{5,20}$/;
function lireKops() {
  try { const o = JSON.parse(lire(CLE_KOPS) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
}
// Ne garde que les KOPS_MAX identités les plus récemment vues (une liste de 3 000 achats tient).
function borne(m) { const e = Object.entries(m || {}); return e.length <= KOPS_MAX ? m : Object.fromEntries(e.slice(e.length - KOPS_MAX)); }
const dateMs = (v) => { const ms = Date.parse(String(v || '')); return Number.isFinite(ms) ? ms : 0; };

// Pur : les lignes lues + la mémoire ⇒ { neuves, memoire }. Exporté pour les bancs.
export function diffKops({ achats = undefined, messages = undefined } = {}, memoire = {}, maintenant = Date.now()) {
  const mem = { a: { ...(memoire.a || {}) }, c: { ...(memoire.c || {}) }, m: { ...(memoire.m || {}) }, init: { ...(memoire.init || {}) } };
  const neuves = [];
  if (Array.isArray(achats)) {
    const premierA = !mem.init.a, premierC = !mem.init.c;
    for (const l of achats) {
      if (!l || !estKops(l.id)) continue;
      const recs = l.achats && typeof l.achats === 'object' && !Array.isArray(l.achats) ? l.achats : {};
      for (const [k, r] of Object.entries(recs)) {
        const m = /^(tx|item):(\d{4,20})$/.exec(k); if (!m || !r || typeof r !== 'object') continue;
        const id = m[1] === 'tx' ? (RE_TX.test(m[2]) ? m[2] : null) : 'item:' + m[2]; if (!id) continue;
        const dispo = dateMs(r.disponible) ? 1 : 0;
        const avant = mem.a[id];
        delete mem.a[id]; mem.a[id] = dispo;       // réinséré : le plus récemment vu passe en dernier (borne)
        if (premierA) continue;
        if (avant === undefined || (dispo && !avant)) {
          const d = {};
          if (typeof r.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(r.photo)) d.photo = r.photo;
          if (typeof r.titre === 'string' && r.titre.trim()) d.titre = r.titre.trim().slice(0, 120);
          neuves.push({ p: outilDe(l.id), c: /^\d{1,20}$/.test(String(r.compteId || '')) ? String(r.compteId) : 'kops', s: 'achats', id, t: maintenant, d });
        }
      }
      const comptes = l.comptes && typeof l.comptes === 'object' && !Array.isArray(l.comptes) ? l.comptes : {};
      for (const c of Object.values(comptes)) {
        const id = c && /^\d{1,20}$/.test(String(c.id || '')) ? String(c.id) : null; if (!id) continue;
        const deja = id in mem.c; mem.c[id] = 1;
        if (!premierC && !deja) neuves.push({ p: outilDe(l.id), c: id, s: 'comptes', id, t: maintenant, d: typeof c.pseudo === 'string' ? { nom: c.pseudo.slice(0, 40) } : {} });
      }
    }
    mem.init.a = 1; mem.init.c = 1;
  }
  if (Array.isArray(messages)) {
    const premier = !mem.init.m;
    for (const l of messages) {
      if (!l || !estKops(l.id)) continue;
      const cs = l.conversations && typeof l.conversations === 'object' && !Array.isArray(l.conversations) ? l.conversations : {};
      for (const [id, c] of Object.entries(cs)) {
        if (!/^\d{3,20}$/.test(id) || !c || typeof c !== 'object') continue;
        const maj = dateMs(c.maj), avant = mem.m[id];
        delete mem.m[id]; mem.m[id] = Math.max(maj, Number(avant) || 0);
        if (premier) continue;
        if (avant === undefined || maj > Number(avant)) {
          const d = {};
          if (typeof c.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(c.photo)) d.photo = c.photo;
          if (typeof c.autre === 'string' && c.autre.trim()) d.nom = c.autre.trim().slice(0, 40);
          neuves.push({ p: outilDe(l.id), c: typeof c.compte === 'string' && /^[\w.\-]{1,40}$/.test(c.compte) ? c.compte : 'kops', s: 'messages', id, t: maintenant, d });
        }
      }
    }
    mem.init.m = 1;
  }
  mem.a = borne(mem.a); mem.c = borne(mem.c); mem.m = borne(mem.m);
  return { neuves, memoire: mem };
}

// Les lignes Kops viennent d'être LUES (par la coque ou par Messages) : les nouveautés rejoignent leurs onglets et le lot est
// annoncé (`kops: true` : ni robot, ni fête — Kops, c'est de la captation, sa demande). Les 20 premières secondes après
// l'ouverture valent « au retour » (le vol) ; ensuite, « en direct » (les nombres et le pouls seuls).
export function noterKops(lignes = {}, { maintenant = Date.now(), direct = undefined } = {}) {
  if (!Array.isArray(lignes.achats) && !Array.isArray(lignes.messages)) return [];
  const { neuves, memoire } = diffKops(lignes, lireKops(), maintenant);
  ecrire(CLE_KOPS, JSON.stringify(memoire));
  const dir = direct === undefined ? maintenant - _ouvert > 20000 : !!direct;
  return annoncer(neuves, { direct: dir, kops: true, maintenant });
}
