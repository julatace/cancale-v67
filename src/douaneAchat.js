// ── DOUANE ET TVA D'IMPORTATION D'UN ACHAT (24 déc. 2026, compta-juste-2, proposition 164 validée par Julien) ───────────
// Julien a validé : « Ajouter au coût d'un achat les droits de douane et la TVA d'importation, lus dans l'e-mail du
// transporteur et reliés par le n° de suivi, ou tapés. » Un achat hors UE coûte plus que son reçu : le bénéfice affiché
// était faux.
//
// CE LOT : les montants TAPÉS par lui (la lecture de l'e-mail du transporteur demande la route des e-mails, `api/` : pas
// faite, dite dans la passation). Ils vivent SUR LA FICHE de l'article, à côté du prix d'achat (`vinted_annonce_numeros`,
// la même identité — son annonce, son N°) : `douaneDroits`, `douaneTva` (texte, euros), posés par SON geste.
// LA RÈGLE : le coût de revient = prix d'achat + droits + TVA d'import, SEULEMENT s'il les a saisis ; rien de saisi ⇒ le
// prix d'achat seul (jamais un pourcentage deviné) ; un montant illisible ⇒ le coût n'est pas su (null), jamais 0 ;
// pas de prix d'achat ⇒ null (la douane seule n'est pas un coût d'achat).
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs ; consommé par Ventes (`achatDe`, src/ecrans/Comptabilite.jsx).
export const CHAMPS_DOUANE = Object.freeze(['douaneDroits', 'douaneTva']);
const vide = (v) => v == null || String(v).trim() === '';
const centimesDe = (v) => {
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return null;
  const [a, b = ''] = s.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
};

// La douane saisie d'une fiche : { centimes, saisie: bool, valide: bool }.
export function douaneDe(e) {
  let c = 0, saisie = false, valide = true;
  for (const k of CHAMPS_DOUANE) {
    const v = e && e[k];
    if (vide(v)) continue;
    saisie = true;
    const x = centimesDe(v);
    if (x == null) valide = false; else c += x;
  }
  return { centimes: c, saisie, valide };
}

// Le coût de revient (euros) : `achat` (euros, déjà net des remboursements) + la douane saisie. null = pas su.
export function avecDouane(e, achat) {
  if (achat == null || !Number.isFinite(Number(achat))) return achat == null ? null : achat;
  const d = douaneDe(e);
  if (!d.saisie) return achat;
  if (!d.valide) return null;
  return Math.round(Number(achat) * 100 + d.centimes) / 100;
}

// Le patch du geste « Enregistrer » (champs de la fiche) ; null = refusé (un montant illisible n'est jamais écrit).
export function patchDouane({ droits = '', tva = '' } = {}) {
  const p = {};
  for (const [k, v] of [['douaneDroits', droits], ['douaneTva', tva]]) {
    if (vide(v)) { p[k] = undefined; continue; }
    if (centimesDe(v) == null) return null;
    p[k] = String(v).trim().replace('.', ',');
  }
  return p;
}
