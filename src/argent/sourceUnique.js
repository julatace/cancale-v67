// ── UNE SEULE SOURCE PAR PAGE (27 déc. 2026, audit « chiffres ») ────────────────────────────────────────────────────
// La ligne publiée `vinted_urssaf_mois` porte le REÇU par mois de Paris (`recu`, propriétaire : l'écran Ventes). Un écran qui refait le
// même calcul sur ses propres lectures compare ICI, au centime et mois par mois. Module PUR (scripts/audit-chiffres-vrais.cjs).
const cents = (v) => Math.round((Number(v) || 0) * 100);

// Les lignes de `ventesDeclarables` ⇒ { 'AAAA-MM': euros } au jour du versement ; une ligne sans date n'est dans aucun mois.
export function recuParMois(lignes, ymDe) {
  const m = {};
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    if (!l || !l.ts) continue;
    const k = ymDe(l.ts); if (!k) continue;
    m[k] = (m[k] || 0) + (Number(l.eur) || 0);
  }
  for (const k of Object.keys(m)) m[k] = Math.round(m[k] * 100) / 100;
  return m;
}
// true : la ligne publiée ne dit plus ce que dit le calcul frais. Pas de ligne, ou une ligne d'avant `recu` ⇒ false (rien à comparer).
export function recuDiffere(frais, publie) {
  if (!frais || !publie || typeof publie !== 'object') return false;
  for (const k of new Set([...Object.keys(frais), ...Object.keys(publie)])) if (Math.abs(cents(frais[k]) - cents(publie[k])) > 1) return true;
  return false;
}

// Combien de ventes VENDUES dans le mois `ym` sont déjà finalisées : `jours` de `vrm_benefice_jours` (au jour de la VENTE), jamais
// `versees` (au jour de l'argent reçu : une autre population). Publication absente ⇒ null (pas su).
export function finaliseesDuMoisVendu(pub, ym) {
  if (!pub || !pub.jours || typeof pub.jours !== 'object') return null;
  return Object.entries(pub.jours).reduce((n, [j, c]) => n + (j.slice(0, 7) === ym && Array.isArray(c) ? Number(c[0]) || 0 : 0), 0);
}
