// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES RÈGLES PAR ARTICLE (1er janv. 2027, v25-publier ; docs/passation/2027-01-01-publier-regles-filigrane.md)
//  Julien : « on doit pouvoir publier comme on veut, quand on veut. Appliquer des règles sur des articles et pas sur d'autres. »
//  Un réglage GÉNÉRAL (la colonne « Pour tous »), puis une EXCEPTION sur un ou plusieurs articles COCHÉS, portée par l'article :
//    filigrane { reco?, visible? } · fond · destination (en ligne, brouillon, plus tard) · quand (SON heure) · compte · sites ·
//    prixRegle { type, v, avant } (le prix posé par SON geste sur des articles cochés).
//  Absente ⇒ l'article suit le général, qui peut changer ensuite. Chaque exception se lit sur la carte ; « Comme les autres » les
//  retire toutes. Module PUR : scripts/audit-regles-article.cjs l'exécute.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { exceptionFiligrane } from '../filigraneRegle.js';

export const PRIX_TYPES = Object.freeze(['fixe', 'moins', 'plus', 'marge']);
export const PRIX_BORNES = Object.freeze({ fixe: [1, 99999], moins: [1, 80], plus: [1, 200], marge: [1, 10] });
export const QUAND_MIN_MS = 60000, QUAND_MAX_MS = 7 * 86400000;   // les bornes de la publication programmée (src/serie/programme.js)
const nombre = (v) => { const n = Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

// LE PRIX selon SA règle. 'marge' : le prix PAYÉ (saisi par lui, jamais deviné) × SA marge. null : pas calculable (rien n'est posé).
export function prixSelon(regle, { prix, achat } = {}) {
  const r = regle || {}, v = nombre(r.v), b = PRIX_BORNES[r.type];
  if (!b || !(v >= b[0] && v <= b[1])) return null;
  if (r.type === 'fixe') return Math.round(v * 100) / 100;
  const base = nombre(r.type === 'marge' ? achat : prix); if (!(base > 0)) return null;
  const p = r.type === 'marge' ? base * v : r.type === 'moins' ? base * (1 - v / 100) : base * (1 + v / 100);
  return Math.max(1, Math.round(p));
}
export const quandValide = (ms, maintenant) => Number(ms) >= Number(maintenant) + QUAND_MIN_MS && Number(ms) <= Number(maintenant) + QUAND_MAX_MS;

// Les exceptions d'un article FACE au réglage général (celles qui disent la même chose que lui ne se montrent pas).
// `general` : { reco, visible (booléens), fond, destination, compte, sites }. Rend [{ cle, valeur }], dans l'ordre de la feuille.
export function exceptionsDe(x, general = {}) {
  const a = x || {}, out = [];
  const f = exceptionFiligrane(a.filigrane);
  if (f && f.reco && (f.reco === 'avec') !== !!general.reco) out.push({ cle: 'reco', valeur: f.reco });
  if (f && f.visible && (f.visible === 'avec') !== !!general.visible) out.push({ cle: 'visible', valeur: f.visible });
  if (a.fond && a.fond !== (general.fond || 'origine')) out.push({ cle: 'fond', valeur: a.fond });
  if (a.prixRegle && PRIX_TYPES.includes(a.prixRegle.type)) out.push({ cle: 'prix', valeur: a.prixRegle });
  if (Number(a.quand) > 0) out.push({ cle: 'quand', valeur: Number(a.quand) });
  else if (a.destination && a.destination !== general.destination) out.push({ cle: 'destination', valeur: a.destination });
  if (a.compte && String(a.compte) !== String(general.compte || '')) out.push({ cle: 'compte', valeur: String(a.compte) });
  const s = (l) => [...new Set(l || [])].sort().join('+');
  if (Array.isArray(a.sites) && a.sites.length && s(a.sites) !== s(general.sites)) out.push({ cle: 'sites', valeur: a.sites });
  return out;
}

// POSER SES choix sur UN article. `choix` : seulement ce qu'il a touché ; une valeur '' (« Comme les autres ») retire cette exception.
// Rend { article, prixKo } : `prixKo` quand la règle de prix n'a pas pu se calculer (pas de prix, pas de prix payé) — rien n'est posé.
export function poserRegles(x, choix = {}, maintenant = Date.now()) {
  const a = { ...x, maj: maintenant }; let prixKo = false;
  const a2 = (k) => Object.prototype.hasOwnProperty.call(choix, k);
  if (a2('reco') || a2('visible')) {
    const f = { ...(exceptionFiligrane(a.filigrane) || {}) };
    for (const k of ['reco', 'visible']) if (a2(k)) { if (choix[k]) f[k] = choix[k]; else delete f[k]; }
    a.filigrane = exceptionFiligrane(f);
  }
  if (a2('fond')) a.fond = choix.fond || '';
  if (a2('compte')) a.compte = choix.compte ? String(choix.compte) : '';
  if (a2('sites')) a.sites = Array.isArray(choix.sites) && choix.sites.length ? choix.sites.slice() : null;
  if (a2('destination')) { a.destination = choix.destination || ''; a.quand = 0; }
  if (a2('quand')) { a.quand = Number(choix.quand) || 0; if (a.quand) a.destination = 'ligne'; }
  if (a2('achat') && nombre(choix.achat) > 0) a.achat = nombre(choix.achat);
  if (a2('prix')) {
    const avant = (a.prixRegle && a.prixRegle.avant) || { prix: (a.champs && a.champs.prix) || '', par: a.prixPar || '', accord: a.prixAccord || null, marque: (a.marques && a.marques.prix) || '' };
    if (!choix.prix) { if (a.prixRegle) rendrePrix(a, avant); }
    else {
      const p = prixSelon(choix.prix, { prix: avant.prix, achat: a.achat });
      if (p == null) prixKo = true;
      else { const m = { ...a.marques }; delete m.prix; a.marques = m; a.champs = { ...a.champs, prix: String(p).replace('.', ',') }; a.prixPar = 'saisi'; a.prixRegle = { type: choix.prix.type, v: nombre(choix.prix.v), avant }; }
    }
  }
  return { article: a, prixKo };
}
function rendrePrix(a, avant) {
  a.champs = { ...a.champs, prix: avant.prix || '' }; a.prixPar = avant.par || ''; a.prixAccord = avant.accord || null;
  if (avant.marque) a.marques = { ...a.marques, prix: avant.marque };
  a.prixRegle = null;
}
// « COMME LES AUTRES » : toutes les exceptions retirées d'un toucher, le prix d'avant la règle rendu.
export const commeLesAutres = (x, maintenant = Date.now()) => poserRegles(x, { reco: '', visible: '', fond: '', compte: '', sites: null, destination: '', prix: null }, maintenant).article;

// La forme gardée (journal, autre appareil) : seulement ces champs, propres.
export function reglesPropres(a) {
  const o = {}; const f = exceptionFiligrane(a && a.filigrane);
  if (f) o.filigrane = f;
  if (a && /^[A-Za-z0-9_-]{1,40}$/.test(String(a.compte || ''))) o.compte = String(a.compte);
  if (Number(a && a.quand) > 0) o.quand = Number(a.quand);
  if (Number(a && a.achat) > 0) o.achat = Number(a.achat);
  const r = a && a.prixRegle;
  if (r && PRIX_TYPES.includes(r.type) && Number(r.v) > 0) { const v = r.avant || {}; o.prixRegle = { type: r.type, v: Number(r.v), avant: { prix: String(v.prix || '').slice(0, 12), par: ['saisi', 'ia', 'regle'].includes(v.par) ? v.par : '', accord: Number(v.accord) > 0 ? Number(v.accord) : null, marque: v.marque === 'verifier' ? 'verifier' : '' } }; }
  return o;
}
