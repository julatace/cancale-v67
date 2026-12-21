// ══════════════════════════════════════════════════════════════════════════════
//  CE QUI EST NOUVEAU — EN SURBRILLANCE JUSQU'À CE QU'IL AIT ÉTÉ VU (21 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « chaque nouvelle chose qui est captée par l'extension, les mails, peu importe par où ça vient, ça doit être mis en
// surbrillance, tant qu'on voit pas ». Le même mécanisme que les achats nouveaux (src/achats/achatsNouveaux.js, branche
// numeros-achats-21dec), rendu GÉNÉRIQUE : un registre par ESPACE ('bordereaux', 'achats'…), clé = une IDENTITÉ (id de la ligne
// du bordereau, n° de transaction — jamais un titre, §5).
//   · la première fois, sur une liste COMPLÈTE, tout ce qui est là est « vu » (rien ne s'allume d'un coup) ;
//   · une liste incomplète ne pose RIEN (« pas su » ≠ « rien de neuf ») ;
//   · ensuite, une identité absente du registre est NOUVELLE, sauf si elle est DATÉE d'avant le registre (moins une marge) ;
//   · une nouvelle reste allumée tant qu'elle n'a pas été VUE (à l'écran) ; vue, elle est notée et s'éteint à la PROCHAINE
//     ouverture (pendant cette visite, elle reste allumée pour qu'on la voie).
// Le registre vit sur l'appareil (commodité d'affichage, jamais une donnée) : `vrm_vu_<espace>` = { v:1, owner, depuis, vus }.
// Lecture ratée (stockage bloqué) ⇒ rien n'est allumé ni écrit. Module PUR (le stockage est passé) : scripts/audit-nouveaute-vu.cjs.
// L'ARRIVÉE (« moment 8 » : mail → bordereau → liste) : `annoncerArrivees(espace, ids)` émet l'événement `vrm:arrivee`
// ({ espace, ids }) une fois par visite ; l'animation s'y branche et respecte `prefers-reduced-motion` (rien ne bouge alors).

export const MARGE_CAPTURE_MS = 2 * 24 * 3600e3;
const MAX_VUS = 6000;
export const cleRegistre = (espace) => 'vrm_vu_' + String(espace || 'divers');

export const lireRegistre = (stock, espace, owner) => {
  let t; try { t = stock.getItem(cleRegistre(espace)); } catch (_) { return undefined; }   // pas su
  if (t == null) return null;
  let o; try { o = JSON.parse(t); } catch (_) { return null; }
  if (!o || o.v !== 1 || typeof o.vus !== 'object' || !o.vus || !Number.isFinite(o.depuis)) return null;
  if (owner && o.owner && o.owner !== owner) return null;
  return o;
};
const ecrire = (stock, espace, r) => {
  try {
    const ks = Object.keys(r.vus);
    if (ks.length > MAX_VUS) { ks.sort((a, b) => r.vus[a] - r.vus[b]); for (const k of ks.slice(0, ks.length - MAX_VUS)) delete r.vus[k]; }
    stock.setItem(cleRegistre(espace), JSON.stringify(r)); return true;
  } catch (_) { return false; }
};

// Ce qui a été allumé PENDANT CETTE VISITE (la page) : vu et noté, il reste allumé jusqu'à la prochaine ouverture.
const _visites = new Map();
export const visiteDe = (espace) => { const k = String(espace || 'divers'); if (!_visites.has(k)) _visites.set(k, new Set()); return _visites.get(k); };

// `elements` : [{ id, t }] (t = date de capture/création en ms, 0 si inconnue). Rend le Set des id NOUVEAUX.
// `visite` : le Set des id allumés pendant cette visite (par défaut, celui de la page) — ils restent allumés une fois notés « vus ».
export const nouveaux = (stock, espace, owner, elements, { complet = false, maintenant = Date.now(), visite = visiteDe(espace) } = {}) => {
  const out = new Set();
  if (!stock || !owner || !Array.isArray(elements)) return out;
  const allume = (id) => { out.add(id); if (visite) visite.add(id); };
  if (visite && visite.size) for (const a of elements) if (a && a.id && visite.has(String(a.id))) out.add(String(a.id));
  const r = lireRegistre(stock, espace, owner);
  if (r === undefined) return out;
  if (r === null) {
    if (!complet || !elements.length) return out;
    const vus = {}; for (const a of elements) if (a && a.id) vus[String(a.id)] = maintenant;
    ecrire(stock, espace, { v: 1, owner, depuis: maintenant, vus });
    return out;
  }
  const seuil = r.depuis - MARGE_CAPTURE_MS;
  for (const a of elements) {
    if (!a || !a.id) continue;
    const id = String(a.id);
    if (r.vus[id]) continue;
    const t = Number(a.t);
    if (Number.isFinite(t) && t > 0 && t < seuil) continue;
    allume(id);
  }
  return out;
};

// Les éléments VUS (à l'écran) : notés une fois. Rend true si le registre est écrit.
export const noterVus = (stock, espace, owner, ids, maintenant = Date.now()) => {
  if (!stock || !owner || !ids || !ids.length) return false;
  const r = lireRegistre(stock, espace, owner);
  if (!r) return false;
  let n = 0;
  for (const id of ids) { const k = String(id); if (!r.vus[k]) { r.vus[k] = maintenant; n++; } }
  return n ? ecrire(stock, espace, r) : false;
};

// Le stockage de l'appareil, ou null (aperçu, fenêtre privée bloquée).
export const stockAppareil = () => { try { return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null; } catch (_) { return null; } };

// Le point d'accroche du « moment 8 » : une fois par visite et par identité.
const _annonces = new Set();
export const annoncerArrivees = (espace, ids) => {
  const neufs = (ids || []).map(String).filter((id) => !_annonces.has(espace + ':' + id));
  if (!neufs.length || typeof window === 'undefined') return;
  for (const id of neufs) _annonces.add(espace + ':' + id);
  try { window.dispatchEvent(new CustomEvent('vrm:arrivee', { detail: { espace, ids: neufs } })); } catch (_) { /* rien */ }
};
