// ════════════════════════════════════════════════════════════════════════════
//  LE RÉSUMÉ DES VENTES VESTIAIRE (1er déc. 2026, « Vestiaire nickel »)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je veux voir les ventes annulées, en cours, finalisées, les vrais bénéfices, le total des ventes et
// l'argent à venir ». La carte « Tes ventes Vestiaire » disait chaque vente, jamais le tout. Ce module PUR compte,
// avec les règles PARTAGÉES (api/_lib/vestiaire-regle.js, les mêmes que le reçu, l'argent à venir et le bénéfice) :
//   · annulée  = `vcVenteAnnulee` ;  finalisée = `vcArgentVerse` (liste OU frise « paiement fait ») ;  en cours = le reste ;
//   · vendu    = ce que Vestiaire te verse (`montantRecuVc`, commission retirée), annulées exclues — comme « Vendu » ;
//   · bénéfice = versé − prix d'achat de SA fiche (par N°), finalisées seulement ; couverture dite (« sur N ») ;
//   · à venir  = versé attendu des ventes en cours ; la date (estimée par Vestiaire) n'est dite que si CHAQUE vente l'a.
// Un montant pas sûr n'est jamais 0 : il est compté à part (`manque`) et l'écran dit « au moins ». Centimes entiers.
// Exécuté par scripts/audit-vestiaire-argent.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { vcVenteAnnulee, vcArgentVerse, montantRecuVc, dateEcriteVc } from '../api/_lib/vestiaire-regle.js';

export function resumeVentesVc(liste, { achat = () => null } = {}) {
  const r = { n: 0, enCours: 0, finalisees: 0, annulees: 0 };
  const vendu = { c: 0, n: 0, manque: 0 }, benefice = { c: 0, n: 0, sur: 0 }, aVenir = { c: 0, n: 0, manque: 0, prevu: 0, sansDate: 0 };
  for (const v of Array.isArray(liste) ? liste : []) {
    if (!v || typeof v !== 'object') continue;
    r.n += 1;
    if (vcVenteAnnulee(v)) { r.annulees += 1; continue; }
    const verse = montantRecuVc(v).eur;
    const cVerse = verse == null ? null : Math.round(verse * 100);
    if (cVerse == null) vendu.manque += 1; else { vendu.c += cVerse; vendu.n += 1; }
    if (vcArgentVerse(v)) {
      r.finalisees += 1;
      benefice.sur += 1;
      const a = v.num ? achat(v.num) : null;
      if (cVerse != null && a != null && Number.isFinite(Number(a))) { benefice.c += cVerse - Math.round(Number(a) * 100); benefice.n += 1; }
    } else {
      r.enCours += 1;
      if (cVerse == null) { aVenir.manque += 1; continue; }
      aVenir.c += cVerse; aVenir.n += 1;
      const t = dateEcriteVc(v.paiementEstime);
      if (t > 0) aVenir.prevu = Math.max(aVenir.prevu, t); else aVenir.sansDate += 1;
    }
  }
  return {
    ...r,
    vendu: { eur: vendu.c / 100, n: vendu.n, manque: vendu.manque },
    benefice: { eur: benefice.n ? benefice.c / 100 : null, n: benefice.n, sur: benefice.sur },
    aVenir: { eur: aVenir.c / 100, n: aVenir.n, manque: aVenir.manque, prevu: aVenir.n && !aVenir.sansDate && aVenir.prevu ? aVenir.prevu : null },
  };
}
