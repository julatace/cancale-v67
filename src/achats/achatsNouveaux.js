// ══════════════════════════════════════════════════════════════════════════════
//  LES ACHATS NOUVEAUX — EN SURBRILLANCE JUSQU'À CE QU'IL LES AIT VUS (21 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « tous les nouveaux achats qui ont été captés, ils sont pas en surbrillance… je veux vraiment de la
// surbrillance, sinon ça sert à rien ».
//
// La règle, PAR ACHAT (son n° de transaction, une identité — jamais un titre, §5) :
//   · la première fois, sur une liste COMPLÈTE (lue, aucun compte en panne), tout ce qui est là est « vu » : 1 800 achats
//     ne s'allument pas d'un coup ;
//   · une liste incomplète (en cours, un compte pas lu) ne pose RIEN : « pas su » ≠ « rien de neuf » — sinon les
//     achats d'un compte relu plus tard s'allumaient tous ;
//   · ensuite, un achat absent du registre est NOUVEAU, sauf s'il est DATÉ d'avant la création du registre (moins une marge,
//     le temps que l'extension le capte) : un vieil achat qui arrive tard (compte relu) ne s'allume pas ; sans date lue, il
//     s'allume (une date pas lue n'est pas une vieille date) ;
//   · un nouveau reste allumé tant qu'il n'a pas été VU (sa rangée à l'écran) : vu, il est noté, et s'éteint à la
//     PROCHAINE ouverture (pendant cette visite, il reste allumé pour qu'on le voie).
// Le registre vit sur l'appareil (une commodité d'affichage, pas une donnée) : `vrm_achats_vus` = { v:1, owner,
// depuis, vus: { tx: ms } }. Lecture ratée ⇒ rien n'est allumé ni écrit.
// Module PUR (le stockage est passé) : exécuté par scripts/audit-achats-nouveaux.cjs.

export const CLE_ACHATS_VUS = 'vrm_achats_vus';
export const MARGE_CAPTURE_MS = 2 * 24 * 3600e3;
const MAX_VUS = 6000;

export const lireRegistre = (stock, owner) => {
  let t; try { t = stock.getItem(CLE_ACHATS_VUS); } catch (_) { return undefined; }   // pas su
  if (t == null) return null;
  let o; try { o = JSON.parse(t); } catch (_) { return null; }
  if (!o || o.v !== 1 || typeof o.vus !== 'object' || !Number.isFinite(o.depuis)) return null;
  if (owner && o.owner && o.owner !== owner) return null;
  return o;
};
const ecrire = (stock, r) => {
  try {
    const ks = Object.keys(r.vus);
    if (ks.length > MAX_VUS) { ks.sort((a, b) => r.vus[a] - r.vus[b]); for (const k of ks.slice(0, ks.length - MAX_VUS)) delete r.vus[k]; }
    stock.setItem(CLE_ACHATS_VUS, JSON.stringify(r)); return true;
  } catch (_) { return false; }
};

// `achats` : [{ tx, t }] (t = la date de l'achat en ms, 0 si inconnue). `complet` : la liste est lue en entier.
// Rend un Set des tx NOUVEAUX (vide si rien à dire), et initialise le registre la première fois (liste complète).
export const nouveauxAchats = (stock, owner, achats, { complet = false, maintenant = Date.now() } = {}) => {
  const out = new Set();
  if (!owner || !Array.isArray(achats)) return out;
  const r = lireRegistre(stock, owner);
  if (r === undefined) return out;
  if (r === null) {
    if (!complet || !achats.length) return out;
    const vus = {}; for (const a of achats) if (a && a.tx) vus[String(a.tx)] = maintenant;
    ecrire(stock, { v: 1, owner, depuis: maintenant, vus });
    return out;
  }
  const seuil = r.depuis - MARGE_CAPTURE_MS;
  for (const a of achats) {
    if (!a || !a.tx) continue;
    const tx = String(a.tx);
    if (r.vus[tx]) continue;
    // Daté d'avant le registre : un vieil achat arrivé tard (compte relu), jamais allumé. SANS date lue : il n'est pas « vieux »
    // pour autant (une commande captée par la nouvelle liste de Vinted peut arriver sans date) — absent du registre, il est neuf.
    const t = Number(a.t);
    if (Number.isFinite(t) && t > 0 && t < seuil) continue;
    out.add(tx);
  }
  return out;
};

// Les rangées VUES (à l'écran) : notées une fois. Rend true si le registre est écrit.
export const noterVus = (stock, owner, txs, maintenant = Date.now()) => {
  if (!owner || !txs || !txs.length) return false;
  const r = lireRegistre(stock, owner);
  if (!r) return false;
  let n = 0;
  for (const tx of txs) { const k = String(tx); if (!r.vus[k]) { r.vus[k] = maintenant; n++; } }
  return n ? ecrire(stock, r) : false;
};
