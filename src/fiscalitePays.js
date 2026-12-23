// ═══════════════════════════════════════════════════════════════════════════
//  LA COMPTA PAR PAYS — LES SEUILS VÉRIFIÉS (23 déc. 2026, lot international-ebay-23dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22-23 déc.) : « un Allemand pourra utiliser VRM avec la fiscalité allemande, un Américain pareil ? » ;
// « pareil pour la fiscalité Vinted […] pour tous les pays que VRM propose ».
//
// LE MODÈLE est src/profilFiscal.js (la France, INCHANGÉE : URSSAF, micro, TVA, rien d'ici ne la touche). Le pays est
// celui que le vendeur a CHOISI (src/pays.js, `vrm_pays`, inscription ou Paramètres) — jamais deviné.
//
// ⚠️ CHAQUE CHIFFRE CI-DESSOUS A ÉTÉ RELU SUR SA PAGE OFFICIELLE LE 23/12/2026 : l'adresse est dans `source.url`, la
//    phrase lue dans `source.cite` (mot pour mot). Un pays dont la page n'a pas pu être lue n'a AUCUN chiffre : `regles`
//    est vide et l'écran dit « pas trouvé » avec le lien officiel. Détail : docs/passation/2026-12-23-international-ebay.md.
//
// CE QUE VRM COMPARE : ce qu'il SAIT — l'argent REÇU (la ligne publiée par Ventes `vinted_urssaf_mois`, en euros, datée
// au versement, `caAnnee`), et pour un compte eBay hors euro l'argent reçu dans SA devise (src/ebay/argentDevise.js).
// Un seuil fiscal se compte sur le chiffre d'affaires BRUT (prix de vente), et VRM compte le reçu (frais des plateformes
// retirés) : le chiffre de VRM est donc un MINIMUM. VRM peut dire « dépassé » (au moins X > seuil) ; il ne dit JAMAIS
// « en dessous » d'un seuil de montant — il dit « au moins X » (§5 : un total partiel ne se présente jamais complet).
// Un seuil à DEUX conditions (1099-K : plus de 20 000 $ ET plus de 200 transactions) pourrait se dire « non atteint » si le
// NOMBRE de ventes de l'année était connu en entier ; il ne l'est pas (VRM ne lit que les commandes qu'eBay lui rend, pas
// forcément toute l'année) : `nombreComplet: false`, donc « au moins » là aussi.
//
// VRM n'est pas un conseiller fiscal : chaque carte le dit, avec le lien officiel.
// Module PUR (aucune lecture, aucun React) : scripts/audit-fiscalite-pays.cjs l'exécute.

export const LU_LE = '2026-12-23';

// type 'seuil'   : un montant d'une période ; `periode` : 'annee' (civile) · 'anneePrec' (civile d'avant) ·
//                  'anneeFiscaleGb' (6 avril → 5 avril) · 'douzeMois' (12 mois glissants) ;
// type 'deux'    : montant ET nombre (les deux doivent être dépassés) — par plateforme ;
// type 'ouNombre': nombre OU montant (comme DAC7) — le montant dans une autre devise que celle des ventes ne se
//                  compare pas (« VRM ne convertit pas ») ;
// type 'info'    : une règle sans jauge (un taux, une collecte faite par la plateforme).
export const FISCALITE_PAYS = Object.freeze({
  GB: Object.freeze({
    devise: 'GBP',
    regles: Object.freeze([
      { id: 'gb.trading', type: 'seuil', periode: 'anneeFiscaleGb', devise: 'GBP', montant: 1000, cle: 'fisc.gb.trading',
        source: { nom: 'GOV.UK — Tax-free allowances on property and trading income', url: 'https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income',
          cite: 'If your annual gross trading income is £1,000 or less, from one or more trades you may not have to tell HMRC' } },
      { id: 'gb.plateformes', type: 'ouNombre', periode: 'annee', devise: 'EUR', montant: 2000, ventes: 30, approx: { devise: 'GBP', montant: 1700 }, cle: 'fisc.gb.plateformes',
        source: { nom: 'GOV.UK — Reporting rules for digital platforms', url: 'https://www.gov.uk/guidance/reporting-rules-for-digital-platforms',
          cite: 'You do not need to report sellers getting a total of 2,000 euros or less (approximately £1,700) for fewer than 30 sales of goods in a year.' } },
      { id: 'gb.tva', type: 'seuil', periode: 'douzeMois', devise: 'GBP', montant: 90000, cle: 'fisc.gb.tva',
        source: { nom: 'GOV.UK — Register for VAT', url: 'https://www.gov.uk/register-for-vat',
          cite: 'your total taxable turnover for the last 12 months goes over £90,000 (the VAT threshold)' } },
    ]),
    declarer: { nom: 'GOV.UK — Selling online and paying tax', url: 'https://www.gov.uk/guidance/check-if-you-need-to-tell-hmrc-about-your-income-from-online-platforms',
      cite: 'If your total income is more than the £1,000 trading allowance for the tax year (6 April to 5 April), you’ll need to tell us about it.' },
  }),
  DE: Object.freeze({
    devise: 'EUR',
    regles: Object.freeze([
      { id: 'de.klein.prec', type: 'seuil', periode: 'anneePrec', devise: 'EUR', montant: 25000, cle: 'fisc.de.kleinPrec',
        source: { nom: '§ 19 UStG (gesetze-im-internet.de)', url: 'https://www.gesetze-im-internet.de/ustg_1980/__19.html',
          cite: 'wenn der Gesamtumsatz nach Absatz 2 im vorangegangenen Kalenderjahr 25 000 Euro nicht überschritten hat und im laufenden Kalenderjahr 100 000 Euro nicht überschreitet' } },
      { id: 'de.klein.annee', type: 'seuil', periode: 'annee', devise: 'EUR', montant: 100000, cle: 'fisc.de.kleinAnnee',
        source: { nom: '§ 19 UStG (gesetze-im-internet.de)', url: 'https://www.gesetze-im-internet.de/ustg_1980/__19.html',
          cite: 'wenn der Gesamtumsatz nach Absatz 2 im vorangegangenen Kalenderjahr 25 000 Euro nicht überschritten hat und im laufenden Kalenderjahr 100 000 Euro nicht überschreitet' } },
    ]),
    declarer: { nom: '§ 19 UStG — Kleinunternehmer', url: 'https://www.gesetze-im-internet.de/ustg_1980/__19.html' },
  }),
  IT: Object.freeze({
    devise: 'EUR',
    regles: Object.freeze([
      { id: 'it.forfettario', type: 'seuil', periode: 'annee', devise: 'EUR', montant: 85000, cle: 'fisc.it.forfettario',
        source: { nom: 'Agenzia delle Entrate — Regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-',
          cite: 'conseguito ricavi o percepito compensi, ragguagliati ad anno, non superiori a 85.000 euro' } },
      { id: 'it.uscita', type: 'seuil', periode: 'annee', devise: 'EUR', montant: 100000, cle: 'fisc.it.uscita',
        source: { nom: 'Agenzia delle Entrate — Regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-',
          cite: 'se però si va oltre i 100.000 euro di ricavi/compensi, non è più applicabile dallo stesso anno in cui quella soglia viene superata' } },
      { id: 'it.imposta', type: 'info', cle: 'fisc.it.imposta',
        source: { nom: 'Agenzia delle Entrate — Regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-',
          cite: 'Al reddito imponibile si applica un’unica imposta, nella misura del 15%' } },
    ]),
    declarer: { nom: 'Agenzia delle Entrate — Regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-' },
  }),
  NL: Object.freeze({
    devise: 'EUR',
    regles: Object.freeze([
      { id: 'nl.kor.annee', type: 'seuil', periode: 'annee', devise: 'EUR', montant: 20000, cle: 'fisc.nl.korAnnee',
        source: { nom: 'Belastingdienst — Voorwaarden KOR', url: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden',
          cite: 'Per kalenderjaar hebt u een omzet van maximaal € 20.000. De maximale omzet van € 20.000 geldt voor het kalenderjaar waarin u zich aanmeldt, én voor het kalenderjaar daarvóór.' } },
      { id: 'nl.kor.prec', type: 'seuil', periode: 'anneePrec', devise: 'EUR', montant: 20000, cle: 'fisc.nl.korPrec',
        source: { nom: 'Belastingdienst — Voorwaarden KOR', url: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden',
          cite: 'De maximale omzet van € 20.000 geldt voor het kalenderjaar waarin u zich aanmeldt, én voor het kalenderjaar daarvóór.' } },
    ]),
    declarer: { nom: 'Belastingdienst — KOR', url: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden' },
  }),
  US: Object.freeze({
    devise: 'USD',
    regles: Object.freeze([
      { id: 'us.1099k', type: 'deux', periode: 'annee', devise: 'USD', montant: 20000, ventes: 200, cle: 'fisc.us.1099k',
        source: { nom: 'IRS — Understanding your Form 1099-K', url: 'https://www.irs.gov/businesses/understanding-your-form-1099-k',
          cite: 'A payment app or online marketplace is required to send you a Form 1099-K if the payments you received for goods or services total more than $20,000 and more than 200 transactions.' } },
      { id: 'us.salesTax', type: 'info', cle: 'fisc.us.salesTax',
        source: { nom: 'eBay — Taxes and import charges', url: 'https://www.ebay.com/help/selling/fees-credits-invoices/taxes-import-charges?id=4121',
          cite: 'Based on applicable tax laws, eBay calculates, collects, and remits sales tax on behalf of sellers for items shipped to customers in the states and territories listed below.' } },
    ]),
    declarer: { nom: 'IRS — Understanding your Form 1099-K', url: 'https://www.irs.gov/businesses/understanding-your-form-1099-k',
      cite: 'No matter the amount of reported payments, if you receive payments for selling goods or services, you must report all income on your tax return.' },
  }),
});

// Les pays où la page officielle n'a PAS pu être relue le 23/12/2026 : aucun chiffre, le lien seul (« pas trouvé »).
// `raison` : ce qui s'est passé (dit dans la passation). Liens : la page d'accueil de l'administration fiscale.
export const PAS_TROUVE = Object.freeze({
  ES: { raison: 'pas-de-page', lien: { nom: 'Agencia Tributaria', url: 'https://sede.agenciatributaria.gob.es/' } },
  BE: { raison: 'page-protegee', lien: { nom: 'SPF Finances — Régime de la franchise', url: 'https://finances.belgium.be/fr/entreprises/tva/assujettissement-tva/regime-franchise-taxe' } },
  PT: { raison: 'hote-ferme', lien: { nom: 'Portal das Finanças', url: 'https://info.portaldasfinancas.gov.pt/' } },
  LU: { raison: 'hote-ferme', lien: { nom: 'Administration de l’enregistrement (AED)', url: 'https://pfi.public.lu/' } },
  AT: { raison: 'hote-ferme', lien: { nom: 'Bundesministerium für Finanzen (AT)', url: 'https://www.bmf.gv.at/' } },
  IE: { raison: 'hote-ferme', lien: { nom: 'Revenue (IE)', url: 'https://www.revenue.ie/' } },
  FI: { raison: 'hote-ferme', lien: { nom: 'Verohallinto (Vero)', url: 'https://www.vero.fi/' } },
  GR: { raison: 'hote-ferme', lien: { nom: 'ΑΑΔΕ (AADE)', url: 'https://www.aade.gr/' } },
  SK: { raison: 'hote-ferme', lien: { nom: 'Finančná správa', url: 'https://www.financnasprava.sk/' } },
  LT: { raison: 'hote-ferme', lien: { nom: 'VMI', url: 'https://www.vmi.lt/' } },
  HR: { raison: 'hote-ferme', lien: { nom: 'Porezna uprava', url: 'https://www.porezna-uprava.gov.hr/' } },
});

export const fiscalitePays = (pays) => FISCALITE_PAYS[pays] || null;
export const pasTrouve = (pays) => (FISCALITE_PAYS[pays] ? null : PAS_TROUVE[pays] || null);

// ── LES PÉRIODES ────────────────────────────────────────────────────────────
// Bornes en millisecondes [debut, fin[ ; l'année fiscale britannique va du 6 avril au 5 avril (gov.uk, cité plus haut),
// heure de Londres approchée par minuit UTC (l'écart d'une heure ne change aucune vente de période, à une minute près).
export function bornes(periode, now = Date.now()) {
  const d = new Date(now), a = d.getUTCFullYear();
  if (periode === 'annee') return { debut: Date.UTC(a, 0, 1), fin: Date.UTC(a + 1, 0, 1), annee: a };
  if (periode === 'anneePrec') return { debut: Date.UTC(a - 1, 0, 1), fin: Date.UTC(a, 0, 1), annee: a - 1 };
  if (periode === 'douzeMois') return { debut: now - 365 * 864e5, fin: now + 1 };
  if (periode === 'anneeFiscaleGb') {
    const debutCetteAnnee = Date.UTC(a, 3, 6);
    const debut = now >= debutCetteAnnee ? debutCetteAnnee : Date.UTC(a - 1, 3, 6);
    const ad = new Date(debut).getUTCFullYear();
    return { debut, fin: Date.UTC(ad + 1, 3, 6), anneeFiscale: `${ad}-${String((ad + 1) % 100).padStart(2, '0')}` };
  }
  return null;
}

// ── LE VERDICT D'UNE JAUGE ─────────────────────────────────────────────────
// `valeur` : le MINIMUM connu (reçu, frais retirés) ou null (pas su) ; `seuil` : le montant officiel.
//   'atteint' : au moins `valeur` > `seuil` (sûr : le brut est plus grand) ;
//   'auMoins' : en dessous sur le minimum — on ne sait pas si le brut passe (jamais « en dessous ») ;
//   'passu'   : rien de lu.
// « Plus de » : `seuil` pile n'est pas dépassé — comparé en centimes entiers.
const c = (x) => Math.round(Number(x) * 100);
export function verdictSeuil(valeur, seuil) {
  if (valeur == null || !Number.isFinite(Number(valeur))) return 'passu';
  return c(valeur) > c(seuil) ? 'atteint' : 'auMoins';
}
// Deux conditions (montant ET nombre) : 'atteint' si les deux sont dépassées ; 'sous' si le nombre — connu en entier
// (`nombreComplet`) — ne passe pas ; sinon 'auMoins'.
export function verdictDeux({ valeur, n, nombreComplet }, regle) {
  if (n == null) return 'passu';
  if (n > regle.ventes && valeur != null && c(valeur) > c(regle.montant)) return 'atteint';
  if (nombreComplet && n <= regle.ventes) return 'sous';
  return valeur == null && !(n > regle.ventes) ? 'passu' : 'auMoins';
}
// Nombre OU montant (DAC7, reporting britannique) : 'atteint' dès `ventes` ventes, ou plus de `montant` dans la MÊME devise ;
// sinon 'auMoins' (le montant d'une autre devise ne se compare pas : `devise` est rendu pour le dire).
export function verdictOuNombre({ valeur, n, devise }, regle) {
  if (n == null) return 'passu';
  if (n >= regle.ventes) return 'atteint';
  if (valeur != null && devise === regle.devise && c(valeur) > c(regle.montant)) return 'atteint';
  return devise && devise !== regle.devise ? 'devise' : 'auMoins';
}

// ── LES JAUGES D'UN PAYS ────────────────────────────────────────────────────
// Entrées (toutes LUES par l'appelant, jamais calculées ici) :
//   · `eurAnnee`, `eurAnneePrec` : `caAnnee(ligne, an)` de src/microEntreprise.js (`{ ca, partiel }` ou null) — le reçu en
//     euros, toutes plateformes, comptes exclus retirés ;
//   · `horsEuro` : les lignes de `ventesEbayHorsEuro` (src/ebay/argentDevise.js) — { ts, montant, devise } ;
//   · `horsEuroManques` : ses `nonComptees` (ventes dont l'argent ne se lit pas : le total devient « au moins ») ;
//   · `now`.
// Rend [{ id, type, cle, devise, seuil, valeur, n, etat, periode, source, approx }] — l'écran les dit, avec leur lien.
const sommeDevise = (lignes, devise, b) => {
  let s = 0, n = 0;
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    if (!l || l.devise !== devise || !(l.ts >= b.debut && l.ts < b.fin) || !Number.isFinite(l.montant)) continue;
    s += c(l.montant); n += 1;
  }
  return { montant: s / 100, n };
};
const manqueDevise = (manques, devise, b) => (Array.isArray(manques) ? manques : [])
  .filter((x) => x && x.devise === devise && (x.ts == null || (x.ts >= b.debut && x.ts < b.fin))).length;

export function jaugesPays(pays, { eurAnnee = null, eurAnneePrec = null, horsEuro = null, horsEuroManques = null, now = Date.now() } = {}) {
  const f = fiscalitePays(pays);
  if (!f) return [];
  const out = [];
  for (const r of f.regles) {
    const base = { id: r.id, type: r.type, cle: r.cle, source: r.source, devise: r.devise || null, seuil: r.montant != null ? r.montant : null };
    if (r.type === 'info') { out.push({ ...base, etat: 'info' }); continue; }
    const b = bornes(r.periode, now);
    if (r.devise === 'EUR' && r.type === 'seuil') {
      const x = r.periode === 'anneePrec' ? eurAnneePrec : r.periode === 'annee' ? eurAnnee : null;
      const valeur = x && Number.isFinite(Number(x.ca)) ? Number(x.ca) : null;
      out.push({ ...base, periode: b, valeur, etat: verdictSeuil(valeur, r.montant), partiel: !!(x && x.partiel) });
      continue;
    }
    // Les seuils dans la devise d'un compte eBay hors euro : la somme de SES ventes de la période, dans SA devise.
    const devVentes = r.type === 'ouNombre' ? (f.devise || r.devise) : r.devise;
    if (!Array.isArray(horsEuro)) { out.push({ ...base, periode: b, valeur: null, n: null, etat: 'passu' }); continue; }
    const s = sommeDevise(horsEuro, devVentes, b);
    const manque = manqueDevise(horsEuroManques, devVentes, b);
    if (r.type === 'seuil') out.push({ ...base, periode: b, valeur: s.montant, n: s.n, etat: verdictSeuil(s.montant, r.montant), partiel: manque > 0 });
    else if (r.type === 'deux') out.push({ ...base, periode: b, valeur: s.montant, n: s.n + manque, etat: verdictDeux({ valeur: s.montant, n: s.n + manque, nombreComplet: false }, r), partiel: manque > 0 });
    else if (r.type === 'ouNombre') out.push({ ...base, periode: b, valeur: s.montant, n: s.n + manque, deviseVentes: devVentes, approx: r.approx || null, etat: verdictOuNombre({ valeur: s.montant, n: s.n + manque, devise: devVentes }, r), partiel: manque > 0 });
  }
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
// (23 déc., demande de Julien relayée : la feuille « Compte pro détecté » pour un pro espagnol, allemand…) LES POINTS À DIRE
// À UN VENDEUR PRO HORS DE FRANCE — une fonction, une source. Trois questions : à quel organisme il déclare, si la plateforme
// prélève quelque chose pour lui, si une facture est exigée. Seul ce qui a été LU sur une page officielle le 23/12/2026 a une
// valeur ; le reste vaut `null` (inconnu) et l'écran dit le texte neutre (`fisc.pro.neutre`), jamais une supposition.
//   organisme   l'administration qui publie la règle lue (sa page citée) ;
//   prelevement par plateforme : `true` seulement quand la page officielle de la plateforme le dit (eBay.com, sales tax) ;
//               aucune page lue ne dit qu'eBay ou Vinted prélève l'impôt sur le revenu d'un pro hors de France ⇒ `null` ;
//   facture     aucune page lue ne dit si une facture est exigée ⇒ `null` partout.
// La France n'est pas ici : sa feuille (URSSAF prélevé par la plateforme, factures Pro) a ses propres règles.
// ════════════════════════════════════════════════════════════════════════════
const regle = (pays, id) => FISCALITE_PAYS[pays].regles.find((r) => r.id === id);
const ORGANISMES = Object.freeze({
  GB: { nom: 'HMRC', source: regle('GB', 'gb.trading').source },
  IT: { nom: 'Agenzia delle Entrate', source: regle('IT', 'it.forfettario').source },
  NL: { nom: 'Belastingdienst', source: regle('NL', 'nl.kor.annee').source },
  US: { nom: 'IRS', source: FISCALITE_PAYS.US.declarer },
});
const PRELEVEMENTS = Object.freeze({
  US: { ebay: { valeur: true, quoi: 'salesTax', source: regle('US', 'us.salesTax').source } },
});
export function pointsPro(pays, plateforme = null) {
  if (!pays || pays === 'FR') return null;
  const organisme = ORGANISMES[pays] || null;
  const p = plateforme && PRELEVEMENTS[pays] ? PRELEVEMENTS[pays][plateforme] || null : null;
  const prelevement = p ? { valeur: p.valeur, quoi: p.quoi, source: p.source } : { valeur: null, quoi: null, source: null };
  const facture = { valeur: null, source: null };
  const lien = organisme ? organisme.source : (PAS_TROUVE[pays] ? PAS_TROUVE[pays].lien : (FISCALITE_PAYS[pays] ? FISCALITE_PAYS[pays].declarer : null));
  return { pays, organisme, prelevement, facture, lien, neutre: !organisme || prelevement.valeur === null || facture.valeur === null };
}
