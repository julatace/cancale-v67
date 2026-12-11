// ── src/decisions/regle.js — « VRM A DÉCIDÉ » : QUELLES DÉCISIONS DIRE, UNE FOIS (11 déc. 2026, lot decisions-expliquees) ─────
// Julien (11 déc.) : « je veux un pop-up quand l'app pense que j'ai expédié les colis » ; « Il ne doit pas forcément y avoir
// d'action sans avoir de pop-up. Qu'il informe un peu de ce que l'application fait, réfléchit toute seule. On doit pouvoir
// comprendre les décisions de l'application quand elle supprime quelque chose ou pas. »
//
// UNE SEULE SOURCE : le journal « Ce que VRM a fait » (Réglages → Journal : `/api/compte?mode=journal` + src/journalVrmPlus.js).
// Ce module ne crée AUCUN second registre de décisions : il TRIE les événements du journal (la même forme : { at, type, site,
// compte, cle: { item, sku, tx, lbc }, resultat, auto, prix, num, de, … }) et dit lesquels annoncer. Le seul mémo qu'il tient
// est « déjà montré » (`CLE_DECISIONS_VUES`, dans SYNC_KEYS : vu ici, vu partout), comme `vrm_ventes_montrees`.
// Module PUR (aucune lecture, aucune écriture) : exécuté tel quel par scripts/audit-decisions-expliquees.cjs.
//
// LES RÈGLES :
//   · seulement un geste FAIT (`resultat` 'ok') et automatique (une famille de `FAMILLES`) ; un refus, un « en cours » : rien ;
//   · daté et récent (48 h) : un geste ancien ou sans heure se tait (« pas su » ne vaut pas « récent ») ;
//   · jamais deux fois (mémo par clé d'identité de l'événement) ; un colis « à vérifier » puis confirmé « parti » : une fois chacun ;
//   · le réglage (Réglages → Notifications → « Me dire ce que VRM décide ») éteint tout, ou une famille ;
//   · ce n'est PAS une confirmation (§2.10) : la décision est déjà prise, la feuille la DIT (quoi, ce que VRM a fait, pourquoi).
export const CLE_DECISIONS_VUES = 'vrm_decisions_vues';
export const CLE_REGLAGE_DECISIONS = 'vrm_decisions_pop';
export const FENETRE_MS = 48 * 3600 * 1000;
export const AVANCE_MS = 10 * 60 * 1000;
export const GARDE_MS = 30 * 86400000;
export const MEMO_MAX = 500;

// Les types du journal BRANCHÉS, et leur famille (un réglage fin par famille). Tout ce qui SUPPRIME, RETIRE ou MASQUE, les N°
// réattribués et les colis partis. Le reste du journal (offres, baisses, republications, factures, e-mails rangés…) n'est pas
// encore annoncé : docs/passation/2026-12-11-decisions-expliquees.md, « à brancher ».
export const FAMILLES = Object.freeze({
  colis_parti: 'colis',
  colis_a_verifier: 'colis',
  annonce_masquee: 'retraits',
  annonce_demasquee: 'retraits',
  ebay_retrait: 'retraits',
  lbc_pause_auto: 'retraits',
  numero_reattribue: 'numeros',
});
export const NOMS_FAMILLES = Object.freeze(['colis', 'retraits', 'numeros']);
// Les types qui ENLÈVENT quelque chose de quelque part (une liste, un site) : l'audit exige que chacun soit branché.
export const TYPES_QUI_ENLEVENT = Object.freeze(['colis_parti', 'annonce_masquee', 'ebay_retrait', 'lbc_pause_auto', 'numero_reattribue']);

const estObjet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : /^\d+$/.test(String(v)) ? Number(v) : Date.parse(String(v)); return Number.isFinite(n) && n > 0 ? n : null; };
const s = (v) => (v == null ? '' : String(v).trim());

// L'identité d'un événement : son type et ce qu'il désigne (jamais un titre). Un colis : par SA transaction ; une annonce :
// site + identifiant ; un N° : l'annonce et le N° donné ; à défaut l'heure.
export function cleDecision(e) {
  if (!e || typeof e !== 'object') return '';
  const c = estObjet(e.cle) ? e.cle : {};
  if (e.type === 'colis_parti') return `colis:${s(c.tx)}:p`;
  if (e.type === 'colis_a_verifier') return `colis:${s(c.tx)}:v`;
  if (e.type === 'numero_reattribue') return `num:${s(c.item)}:${s(e.num)}`;
  const id = s(c.item) || s(c.sku) || s(c.lbc) || s(c.tx);
  return id ? `${e.type}:${s(e.site)}:${id}:${ms(e.at) || ''}` : `${e.type}:${ms(e.at) || ''}`;
}

// Le réglage : `{ actif, familles: { colis, retraits, numeros } }` — allumé par défaut ; seul un `false` EXACT éteint.
export function reglageDecisions(v) {
  const o = estObjet(v) ? v : (v === false ? { actif: false } : {});
  const f = estObjet(o.familles) ? o.familles : {};
  return { actif: o.actif !== false, familles: Object.fromEntries(NOMS_FAMILLES.map((n) => [n, f[n] !== false])) };
}

// Ce qu'il faut dire maintenant : [{ cle, famille, …événement }] du plus récent au plus ancien. `vus` illisible (null) ⇒ rien
// (on ne redit pas plutôt qu'une fois de trop).
export function aDire(evenements, vus, reglage, maintenant = Date.now()) {
  const r = reglageDecisions(reglage);
  if (!r.actif || !Array.isArray(evenements) || !estObjet(vus)) return [];
  const out = []; const deja = new Set();
  for (const e of evenements) {
    if (!e || typeof e !== 'object') continue;
    const famille = FAMILLES[e.type];
    if (!famille || !r.familles[famille]) continue;
    if (e.resultat !== 'ok') continue;
    const at = ms(e.at);
    if (at == null || at < maintenant - FENETRE_MS || at > maintenant + AVANCE_MS) continue;
    const cle = cleDecision(e);
    if (!cle || deja.has(cle) || vus[cle]) continue;
    // Un colis déjà dit « parti » ne revient jamais « à vérifier ».
    if (e.type === 'colis_a_verifier' && vus[cle.replace(/:v$/, ':p')]) continue;
    deja.add(cle);
    out.push({ ...e, at, cle: e.cle, cleDecision: cle, famille });
  }
  // Un colis dit « parti » dans la même feuille : sa ligne « à vérifier » ne s'y ajoute pas.
  const partis = new Set(out.filter((x) => x.type === 'colis_parti').map((x) => x.cleDecision.replace(/:p$/, '')));
  return out.filter((x) => !(x.type === 'colis_a_verifier' && partis.has(x.cleDecision.replace(/:v$/, '')))).sort((a, b) => b.at - a.at);
}

// Le mémo après une feuille : chaque clé montrée, à l'heure ; > 30 jours oublié ; 500 au plus (les plus récentes).
export function marquerDites(vus, dites, maintenant = Date.now()) {
  const o = {};
  for (const [k, t] of Object.entries(estObjet(vus) ? vus : {})) { const n = Number(t); if (k && Number.isFinite(n) && n > maintenant - GARDE_MS) o[k] = n; }
  for (const d of Array.isArray(dites) ? dites : []) { const k = d && (d.cleDecision || cleDecision(d)); if (k) o[k] = maintenant; }
  return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, MEMO_MAX));
}

// Les groupes de la feuille, dans l'ordre : colis partis · retirés ailleurs · N° changés · à vérifier.
export const ORDRE_GROUPES = ['colis_parti', 'retraits', 'numeros', 'a_verifier'];
export function grouper(dites) {
  const g = { colis_parti: [], retraits: [], numeros: [], a_verifier: [] };
  for (const d of Array.isArray(dites) ? dites : []) {
    if (d.type === 'colis_parti') g.colis_parti.push(d);
    else if (d.type === 'colis_a_verifier') g.a_verifier.push(d);
    else if (d.famille === 'retraits') g.retraits.push(d);
    else if (d.famille === 'numeros') g.numeros.push(d);
  }
  return ORDRE_GROUPES.filter((k) => g[k].length).map((k) => ({ id: k, lignes: g[k] }));
}
