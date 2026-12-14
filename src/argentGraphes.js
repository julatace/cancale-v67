// ══════════════════════════════════════════════════════════════════════════════
//  ARGENT · LES SÉRIES DES GRAPHIQUES (10 déc. 2026, Julien : « des graphiques dans Argent, hyper simples à comprendre »)
// ══════════════════════════════════════════════════════════════════════════════
// UNE source : la publication `vrm_benefice_jours` de l'écran Ventes (`jours` : 'AAAA-MM-JJ' de Paris → cumul du jour, les
// ventes FINALISÉES au jour de la vente ; case 0 = nombre, case 1 = centimes vendus). Aucune règle ici : on RANGE ces jours
// en barres (par jour d'un mois, par mois d'une année). Le total écrit à côté du graphique vient de la même publication
// par `beneficePeriode` (App.jsx) : `totalCents` doit lui être égal au centime (audit et banc `argent-graphiques`).
// Module PUR (aucune lecture, aucun React) : scripts/audit-argent-graphiques.cjs l'exécute.
// Un point : { cle, c (centimes), n (ventes), futur (jour ou mois pas encore arrivé : pas de barre), courant }.
const lire = (b, i) => { const v = Number(Array.isArray(b) ? b[i] : b && b[i ? 'ca' : 'n']); return Number.isFinite(v) ? v : 0; };
const p2 = (n) => String(n).padStart(2, '0');

// Les jours d'un mois ('AAAA-MM'). `auj` : 'AAAA-MM-JJ' du jour de Paris.
export function serieJours(jours, ym, auj) {
  const [y, m] = String(ym).split('-').map(Number);
  if (!y || !m) return [];
  const n = new Date(y, m, 0).getDate();
  const out = [];
  for (let j = 1; j <= n; j++) {
    const cle = `${ym}-${p2(j)}`, b = jours && jours[cle];
    out.push({ cle, j, c: lire(b, 1), n: lire(b, 0), futur: cle > auj, courant: cle === auj });
  }
  return out;
}

// Les douze mois d'une année.
export function serieMois(jours, an, auj) {
  const out = [];
  const ymAuj = String(auj).slice(0, 7);
  for (let i = 1; i <= 12; i++) { const cle = `${an}-${p2(i)}`; out.push({ cle, j: i, c: 0, n: 0, futur: cle > ymAuj, courant: cle === ymAuj }); }
  for (const [k, b] of Object.entries(jours || {})) {
    if (k.slice(0, 4) !== String(an)) continue;
    const x = out[Number(k.slice(5, 7)) - 1]; if (!x) continue;
    x.c += lire(b, 1); x.n += lire(b, 0);
  }
  return out;
}

export const totalCents = (S) => (S || []).reduce((t, x) => t + x.c, 0);
export const totalVentes = (S) => (S || []).reduce((t, x) => t + x.n, 0);

// La marge : le bénéfice sur SA base (les ventes qu'il compte). Pas su, ou base nulle ⇒ null (jamais 0 %).
export const margeDe = (benef, base) => (benef != null && Number.isFinite(Number(benef)) && Number(base) > 0 ? Number(benef) / Number(base) : null);

// L'échelle commune des barres (ventes) et de la courbe (bénéfice), en centimes : de min(0, plus bas) au plus haut.
// `y(c)` rend la hauteur (0…1) d'une valeur ; `zero` celle de la ligne de base.
export function echelle(S, courbe) {
  const vals = [...(S || []).filter((x) => !x.futur).map((x) => x.c), ...(courbe || []).filter((x) => x != null)];
  const max = Math.max(0, ...vals), min = Math.min(0, ...vals);
  const e = max - min;
  return { max, min, zero: e > 0 ? -min / e : 0, y: (c) => (e > 0 ? (c - min) / e : 0) };
}

// LE BÉNÉFICE MIS EN AVANT (le héros d'Argent) — la règle des rangées d'hier, rien de neuf : `B` = `beneficePeriode` (App.jsx)
// de la période. Tout connu ⇒ `netFinal` (notion « benefice ») ; des prix d'achat manquent ⇒ le bénéfice des ventes connues
// `netConnu` (notion « connu », JAMAIS un minimum : une paire au prix inconnu peut être à perte) et le manque NOMMÉ (`manque`
// = n − nCout) ; sinon le brut des ventes au prix connu (notion « brut », son nom à l'écran) ; rien ⇒ `valeur: null` (« — »)
// et la raison de la règle. La marge = bénéfice ÷ SA base (toutes les ventes, ou celles au prix connu).
export function herosBenefice(B) {
  if (!B) return { notion: 'benefice', valeur: null, raison: 'publication', manque: 0, marge: null, base: null };
  const manque = B.n > B.nCout ? B.n - B.nCout : 0;
  if (B.netFinal != null) return { notion: 'benefice', valeur: B.netFinal, raison: '', manque: 0, base: B.ca, marge: margeDe(B.netFinal, B.ca) };
  if (manque > 0 && B.netConnu != null) return { notion: 'connu', valeur: B.netConnu, raison: '', manque, base: B.caCouvert, marge: margeDe(B.netConnu, B.caCouvert) };
  if (manque > 0 && B.nCout > 0 && B.brut != null) return { notion: 'brut', valeur: B.brut, raison: '', manque, base: B.caCouvert, marge: margeDe(B.brut, B.caCouvert) };
  return { notion: 'benefice', valeur: null, raison: B.raison || (manque ? 'achats' : 'rien'), manque, base: null, marge: null };
}

// LES VENTES ANNULÉES OU RETOURNÉES d'une période (mois 'AAAA-MM' listés) : la publication `annulees` de Ventes ([nombre,
// centimes lus, nombre au montant pas lu] par mois). Jamais dans le CA. `null` = la publication ne les porte pas encore
// (publiée avant le 10 déc.) : « pas su », jamais 0.
export function annuleesPeriode(annulees, yms) {
  if (!annulees || typeof annulees !== 'object') return null;
  let n = 0, c = 0, pasLu = 0;
  for (const ym of yms || []) { const x = annulees[ym]; if (Array.isArray(x)) { n += Number(x[0]) || 0; c += Number(x[1]) || 0; pasLu += Number(x[2]) || 0; } }
  return { n, c, pasLu };
}

// Les graduations de l'axe des jours : le 1er, puis tous les 7 jours, et le dernier (jamais deux étiquettes collées).
export function etiquettesJours(n) {
  const out = [1];
  for (let j = 8; j < n - 2; j += 7) out.push(j);
  if (n > 1) out.push(n);
  return out;
}
