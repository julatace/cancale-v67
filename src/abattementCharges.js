// ── TES CHARGES RÉELLES FACE À L'ABATTEMENT DE 71 % (24 déc. 2026, compta-juste-2, proposition 157 validée par Julien) ───
// Julien a validé : « Comparer ses charges réelles à l'abattement de 71 % : “tes achats et frais = 82 % de ton CA, les
// impôts n'en comptent que 71 %”, puis “parles-en à un comptable”. Le calcul porte sur les prix d'achat reliés, avec la
// couverture dite. » À TITRE D'INFORMATION : VRM ne conseille aucun régime, il montre un rapport et renvoie au comptable.
//
// LA SOURCE DU 71 % : CGI art. 50-0, 1 (régime micro-BIC, entreprises dont le commerce principal est de vendre des
// marchandises : abattement forfaitaire de 71 % du chiffre d'affaires, minimum 305 €) ; la notice 2042-C-PRO 2026, relue
// le 29 oct. (src/microEntreprise.js, « l'abattement de 71 % est appliqué par les impôts »). Le minimum de 305 € n'est
// pas utilisé ici (il ne change rien au rapport au-dessus de 430 € de CA). Texte non rouvert depuis la session : à relire.
//
// LA RÈGLE :
//   · les ventes = les lignes du relevé de Ventes (`vrm_stats_ventes`, `termesReleve`, src/vraiBenefice.js) de l'année,
//     datées comme l'export (versement Vinted, vente ailleurs) ; une vente au prix illisible est écartée et comptée ;
//   · CA = la somme de leurs ventes ; charges = prix d'achat RELIÉS (par identité, jamais devinés) + frais notés de la
//     vente + les charges de Comptabilité de l'année (`comptaChargesAnnee`, dépenses, abonnements datés, packs, fixes) ;
//   · une vente SANS prix d'achat rend le rapport PARTIEL : les charges connues sont un PLANCHER ⇒ « au moins 64 % ».
//     Au moins 71 % ⇒ « tes charges dépassent » est SÛR ; sous 71 % avec un manque ⇒ on ne conclut pas (« pas su »).
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs.
import { termesReleve } from './vraiBenefice.js';

export const ABATTEMENT_VENTE = 71;   // CGI art. 50-0, 1 — ventes de marchandises

// releve : lignes `vrm_stats_ventes`.l (null = pas lu) ; annee : 2026 ; chargesAnnee : euros (nombre) ou null (pas lues).
// Rend null (rien à comparer) ou { annee, n, nAchat, sansAchat, ecartees, ca, achats, frais, charges (centimes),
//   pct (entier, charges / CA), partiel, verdict: 'depasse' | 'sous' | 'passu' }.
export function chargesFaceAbattement(releve, { annee, chargesAnnee = null } = {}) {
  if (!Array.isArray(releve) || !Number.isInteger(annee)) return null;
  const pre = String(annee) + '-';
  let n = 0, nAchat = 0, ecartees = 0, ca = 0, achats = 0, frais = 0;
  for (const r of releve) {
    const t = termesReleve(r);
    if (!t || !t.ym || !t.ym.startsWith(pre)) continue;
    if (t.vente == null) { ecartees += 1; continue; }
    n += 1; ca += t.vente;
    if (t.frais != null) frais += t.frais;
    if (t.achat == null) continue;
    nAchat += 1; achats += t.achat;
  }
  if (!n || ca <= 0) return null;
  const fixes = chargesAnnee != null && Number.isFinite(Number(chargesAnnee)) ? Math.round(Number(chargesAnnee) * 100) : null;
  const charges = achats + frais + (fixes || 0);
  const pct = Math.floor((charges * 100) / ca);
  const partiel = nAchat < n || fixes == null;
  const verdict = pct >= ABATTEMENT_VENTE ? 'depasse' : partiel ? 'passu' : 'sous';
  return { annee, n, nAchat, sansAchat: n - nAchat, ecartees, ca, achats, frais, fixes, charges, pct, partiel, verdict };
}
