// ════════════════════════════════════════════════════════════════════════════
// « CE TYPE DE DONNÉES EST-IL LU ? » — l'état d'une lecture, dit à l'écran (1er déc.)
// ════════════════════════════════════════════════════════════════════════════
// Un nouveau client a relié son compte et a vu Ventes, Achats et Argent VIDES, sans
// un mot : « Aucune vente pour l'instant » alors que rien n'avait encore été lu (et,
// depuis le 23 nov., que Vinted avait retiré l'adresse des commandes). « Rien lu » ne
// vaut pas « rien » (§5). Cette règle dit, pour un écran, la VRAIE raison :
//   · 'panne'  : la sonde des captures du serveur (api/_lib/sonde-captures.js, projetée
//                par /api/sante → `captures`) dit ce type muet sur TOUS les comptes actifs
//                ⇒ « Lecture des ventes indisponible depuis le 23 nov. On s'en occupe. »
//                (vrai pour tous les clients : c'est VRM, pas leur compte) ;
//   · 'jamais' : un compte relié dont la ligne de ce type n'existe pas encore (jamais
//                écrite par l'extension) ⇒ « Ventes en cours de lecture : ouvre Vinted
//                sur ce compte. » (le geste de la ligne de fraîcheur, `gesteCourt`) ;
//   · null     : rien à dire (tout est lu, aucun compte relié — l'écran le dit déjà —,
//                ou « pas su » : l'écran dit déjà « pas lu », on n'ajoute pas un faux motif).
// Une projection périmée (`perime`) ou absente ne dit RIEN (ni panne, ni feu vert).
// Pur : aucune lecture. La forme : src/EtatLecture.jsx.
// ════════════════════════════════════════════════════════════════════════════
export const SUFFIXES = Object.freeze({ ventes: 'orders_sold', achats: 'orders_purchased', argent: 'billing', favoris: 'notifications', boite: 'inbox' });
// Les types que chaque écran attend (le premier qui a quelque chose à dire parle).
export const TYPES_ECRAN = Object.freeze({ ventes: ['ventes'], achats: ['achats'], compta: ['ventes', 'argent'], argent: ['ventes', 'argent'], messages: ['boite', 'favoris'], favoris: ['favoris'] });

const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };

// `lus` : { uid → ms } des lignes PRÉSENTES de ce type (une ligne sans date compte comme
// présente : elle a été écrite) · null (pas su).
export function lusDeLignes(lignes, type) {
  if (!Array.isArray(lignes)) return null;
  const suf = SUFFIXES[type]; if (!suf) return null;
  const re = new RegExp(`^harvest_(\\d+)_${suf}$`);
  const out = {};
  for (const r of lignes) { const m = re.exec(String((r && r.id) || '')); if (m) out[m[1]] = ms(r.cap) || out[m[1]] || 0; }
  return out;
}

//   comptes  : [{ uid, nom }] des comptes Vinted reliés (gardés dans les totaux)
//   lus      : lusDeLignes(...) · null
//   captures : la projection publique de /api/sante (`captures`) · null
// (19 déc.) Une panne vue sur l'ensemble des comptes n'est pas dite à un vendeur dont un compte a reçu ce type depuis moins
// de 24 h (ses données à lui arrivent : l'extension a repris par une autre route) — il ne reçoit que ce qui le concerne.
export const FRAIS_MS = 24 * 3600e3;
export function etatLecture({ type, comptes, lus, captures, maintenant = Date.now() } = {}) {
  const c = Array.isArray(comptes) ? comptes.filter((x) => x && /^\d+$/.test(String(x.uid || ''))) : [];
  if (!c.length || !SUFFIXES[type]) return null;
  if (captures && typeof captures === 'object' && captures.perime === false && Array.isArray(captures.pannes)) {
    const p = captures.pannes.find((x) => x && x.type === type);
    const lesSiens = lus && typeof lus === 'object' && c.some((x) => { const t = Number(lus[String(x.uid)]) || 0; return t > 0 && maintenant - t >= 0 && maintenant - t < FRAIS_MS; });
    if (p && !lesSiens) return { cle: 'panne', type, depuis: ms(p.depuis) };
  }
  if (!lus || typeof lus !== 'object') return null;
  const manquants = c.filter((x) => !(String(x.uid) in lus));
  if (manquants.length) return { cle: 'jamais', type, comptes: manquants.map((x) => String(x.nom || `n° ${x.uid}`)) };
  return null;
}

// Le premier état à dire pour un écran.
export function etatEcran({ ecran, comptes, lusParType, captures }) {
  for (const type of TYPES_ECRAN[ecran] || []) {
    const e = etatLecture({ type, comptes, lus: lusParType ? lusParType[type] : null, captures });
    if (e) return e;
  }
  return null;
}
