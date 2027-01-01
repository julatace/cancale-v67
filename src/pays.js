// ═══════════════════════════════════════════════════════════════════════════
//  LE PAYS DU VENDEUR (22 déc. 2026, lot international-22dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « VRM doit être PARFAIT pour les revendeurs de France, du Royaume-Uni, d'Allemagne, d'Espagne
// et d'Italie. » Étude : docs/passation/2026-12-22-fiscalite-pays.md (chaque chiffre, sa source, sa date).
//
// UNE notion, UN propriétaire (§5 « Les chiffres ») : le pays où le vendeur DÉCLARE. Il règle :
//   · ce que VRM montre de la France : URSSAF, micro-entreprise, statut français — SEULEMENT pour 'FR' ;
//   · les numéros de « Mon entreprise » (SIRET en France, NIF en Espagne, Partita IVA en Italie…) ;
//   · les mentions de facture du pays (et si VRM émet la facture : la France seule, décision du 11 nov.) ;
//   · l'explication « Déclarer » de son pays, avec le lien officiel.
// AUCUN calcul fiscal étranger n'est fait ici (l'étude ne suffit pas, §2.3) : hors de France, VRM montre ce qu'il
// sait déjà (vendu, reçu, DAC7) et le dit.
//
// LE PAYS N'EST JAMAIS POSÉ EN SILENCE. Rangé dans `vrm_pays` (SYNC_KEYS : la ligne `main`, côté serveur) =
// { pays: 'ES', at, source: 'inscription' | 'configuration' | 'parametres' | 'argent' }, écrit sur SA réponse seulement. Deviné
// du navigateur (`paysDevine`) pour PRÉ-REMPLIR le champ, toujours montré et confirmé par lui. Sans réponse : la
// France (tous les comptes d'avant le 22 déc. sont français ; c'est le défaut demandé par Julien).
//
// Module PUR (aucune lecture, aucun React) : scripts/audit-pays.cjs l'exécute.

export const CLE_PAYS = 'vrm_pays';
export const PAYS_DEFAUT = 'FR';
// Les pays où Vinted est présent et où VRM peut servir un vendeur (l'euro, sauf GB : voir `devise`).
// (23 déc., international-ebay) + les pays où VRM ouvre Vinted en euros (FI, GR, SK, LT, HR — train ext 16) et les États-Unis
// (eBay.com : Julien, « un Américain pareil ? »).
export const PAYS = Object.freeze(['FR', 'BE', 'LU', 'ES', 'IT', 'DE', 'AT', 'NL', 'PT', 'GB', 'IE', 'FI', 'GR', 'SK', 'LT', 'HR', 'US']);
// Les cinq pays de la demande de Julien (en tête de la liste, dans cet ordre).
export const PAYS_PRINCIPAUX = Object.freeze(['FR', 'GB', 'DE', 'ES', 'IT']);
export const estPays = (p) => PAYS.includes(p);
// Une valeur rangée (objet ou ancienne chaîne) ⇒ le code, ou null.
export const paysLu = (v) => {
  const p = v && typeof v === 'object' ? v.pays : v;
  const c = typeof p === 'string' ? p.trim().toUpperCase() : '';
  return estPays(c) ? c : null;
};
// Le pays EFFECTIF : sa réponse rangée, sinon celle de l'inscription (`user_metadata.pays`), sinon la France.
export const paysEffectif = (range, meta) => paysLu(range) || paysLu(meta) || PAYS_DEFAUT;
export const valeurPays = (pays, source, at = new Date().toISOString()) => (estPays(pays) ? { pays, at, source: String(source || 'parametres') } : null);

// ── LA DEVINETTE (pré-remplissage seulement) ─────────────────────────────────
// La région de la langue du navigateur d'abord (« es-ES » ⇒ ES, « de-AT » ⇒ AT, « en-GB » ⇒ GB), puis la langue
// seule (fr ⇒ FR, es ⇒ ES, it ⇒ IT, de ⇒ DE, nl ⇒ NL, pt ⇒ PT, en ⇒ GB). « pt-BR » : rien de la région ; « en-US » ⇒ US (23 déc.).
const PAYS_DE_LANGUE = { fr: 'FR', es: 'ES', it: 'IT', de: 'DE', nl: 'NL', pt: 'PT', en: 'GB' };
export function paysDevine(nav = (typeof navigator !== 'undefined' ? navigator : null)) {
  const liste = [];
  try { if (nav && Array.isArray(nav.languages)) liste.push(...nav.languages); } catch (_) {}
  try { if (nav && nav.language) liste.push(nav.language); } catch (_) {}
  for (const x of liste) {
    const m = String(x || '').split(/[-_]/);
    const region = (m[1] || '').toUpperCase();
    if (estPays(region)) return region;
  }
  for (const x of liste) {
    const l = String(x || '').toLowerCase().split(/[-_]/)[0];
    if (PAYS_DE_LANGUE[l]) return PAYS_DE_LANGUE[l];
  }
  return PAYS_DEFAUT;
}

// ── DEMANDÉ AU BON MOMENT (1er janv. 2027, Julien : « applique tout ») ───────
// L'inscription ne demande plus le pays : au premier passage dans Argent, VRM le demande UNE fois (prérempli, confirmé par lui). Seulement à un
// compte créé depuis ce jour et qui n'a RIEN répondu : les comptes d'avant gardent ce qu'ils ont (la France par défaut), sans carte neuve.
export const PAYS_PLUS_TARD_DEPUIS = Date.parse('2027-01-01T00:00:00Z');
export function paysADemander({ range = null, meta = null, creeLe = null } = {}) {
  const t = Date.parse(creeLe || '');
  return !paysLu(range) && !paysLu(meta) && Number.isFinite(t) && t >= PAYS_PLUS_TARD_DEPUIS;
}

// ── CE QUE LE PAYS CHANGE ────────────────────────────────────────────────────
// L'URSSAF, la micro-entreprise, le statut français et ses rappels : la France seule.
export const urssafPour = (pays) => (paysLu(pays) || PAYS_DEFAUT) === 'FR';
export const horsFrance = (pays) => !urssafPour(pays);
// La devise des ventes : VRM ne compte qu'en euros (CLAUDE.md §3) — une vente en livres est écartée et dite.
// (23 déc.) Les États-Unis comptent en dollars (eBay.com). La devise d'un compte eBay est celle de SON marché (src/ebay/argentDevise.js).
export const devise = (pays) => (paysLu(pays) === 'GB' ? 'GBP' : paysLu(pays) === 'US' ? 'USD' : 'EUR');
// Le nom d'un pays dans la langue affichée (Intl, aucune table à traduire) ; repli : le code.
export function nomPays(code, locale = 'fr-FR') {
  try { const n = new Intl.DisplayNames([locale], { type: 'region' }).of(code); if (n && n !== code) return n; } catch (_) {}
  return code;
}
// L'ordre de la liste : les cinq pays de la demande, puis les autres par nom dans la langue affichée.
export function paysOrdonnes(locale = 'fr-FR') {
  const reste = PAYS.filter((p) => !PAYS_PRINCIPAUX.includes(p)).sort((a, b) => nomPays(a, locale).localeCompare(nomPays(b, locale), locale));
  return [...PAYS_PRINCIPAUX, ...reste];
}
export const drapeau = (code) => (estPays(code) ? String.fromCodePoint(...[...code].map((c) => 0x1F1E6 + c.charCodeAt(0) - 65)) : '');

// ── « MON ENTREPRISE » : LES NUMÉROS DU PAYS ─────────────────────────────────
// Chaque champ : la clé rangée dans la fiche (`vrm_pro_facture`), la clé de son libellé et de son aide (tr), sa forme
// (vérifiée sans réseau, jamais « corrigée » à sa place), obligatoire ou non. La France garde son SIRET et sa recherche
// au registre (src/FacturePro.jsx, inchangés).
// Formes (sources : étude du 22 déc. §3 à §7, et les pages Vinted Pro de chaque pays) :
//   ES NIF/CIF : 9 caractères (lettre ou chiffre, 7 chiffres, lettre ou chiffre) ;
//   IT Partita IVA : 11 chiffres ; codice fiscale : 16 caractères (personne) ou 11 chiffres ;
//   DE Steuernummer : 10 à 13 chiffres (barres et espaces permis) ; USt-IdNr. : DE + 9 chiffres ;
//   GB UTR : 10 chiffres ; VAT : GB + 9 ou 12 chiffres ;
//   BE n° d'entreprise (BCE) : 10 chiffres commençant par 0 ou 1 ; NL KvK : 8 chiffres ; PT NIF : 9 chiffres.
const sans = (v) => String(v == null ? '' : v).replace(/[\s./-]/g, '').toUpperCase();
export const CHAMPS_ENTREPRISE = Object.freeze({
  FR: Object.freeze([{ k: 'siret', cle: 'pays.champ.siret', obligatoire: true, forme: /^(\d{9}|\d{14})$/ }]),
  ES: Object.freeze([{ k: 'nif', cle: 'pays.champ.nif', obligatoire: true, forme: /^[A-Z0-9]\d{7}[A-Z0-9]$/ }]),
  IT: Object.freeze([
    { k: 'partitaIva', cle: 'pays.champ.partitaIva', obligatoire: true, forme: /^(IT)?\d{11}$/ },
    { k: 'codiceFiscale', cle: 'pays.champ.codiceFiscale', obligatoire: true, forme: /^([A-Z0-9]{16}|\d{11})$/ },
    { k: 'rea', cle: 'pays.champ.rea', obligatoire: false, forme: /^[A-Z]{2}\d{1,7}$/ },
  ]),
  DE: Object.freeze([
    { k: 'steuernummer', cle: 'pays.champ.steuernummer', obligatoire: true, forme: /^\d{10,13}$/ },
    { k: 'ustIdNr', cle: 'pays.champ.ustIdNr', obligatoire: false, forme: /^DE\d{9}$/ },
  ]),
  GB: Object.freeze([
    { k: 'utr', cle: 'pays.champ.utr', obligatoire: true, forme: /^\d{10}$/ },
    { k: 'vatGb', cle: 'pays.champ.vatGb', obligatoire: false, forme: /^GB(\d{9}|\d{12})$/ },
  ]),
  BE: Object.freeze([{ k: 'bce', cle: 'pays.champ.bce', obligatoire: true, forme: /^(BE)?[01]\d{9}$/ }]),
  NL: Object.freeze([
    { k: 'kvk', cle: 'pays.champ.kvk', obligatoire: true, forme: /^\d{8}$/ },
    { k: 'btwNl', cle: 'pays.champ.btwNl', obligatoire: false, forme: /^NL\d{9}B\d{2}$/ },
  ]),
  PT: Object.freeze([{ k: 'nifPt', cle: 'pays.champ.nifPt', obligatoire: true, forme: /^\d{9}$/ }]),
  LU: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^LU\d{8}$/ }]),
  AT: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^ATU\d{8}$/ }]),
  IE: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^IE\d{7}[A-Z]{1,2}$/ }]),
  // (23 déc.) Les numéros de TVA intracommunautaire (formes VIES) ; aux États-Unis, l'EIN (9 chiffres, facultatif : un sole
  // proprietor peut déclarer sous son SSN, que VRM ne demande jamais).
  FI: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^FI\d{8}$/ }]),
  GR: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^EL\d{9}$/ }]),
  SK: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^SK\d{10}$/ }]),
  LT: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^LT(\d{9}|\d{12})$/ }]),
  HR: Object.freeze([{ k: 'tvaIntra', cle: 'pays.champ.tvaIntra', obligatoire: false, forme: /^HR\d{11}$/ }]),
  US: Object.freeze([{ k: 'ein', cle: 'pays.champ.ein', obligatoire: false, forme: /^\d{9}$/ }]),
});
export const champsEntreprise = (pays) => CHAMPS_ENTREPRISE[paysLu(pays) || PAYS_DEFAUT] || [];
// 'vide' · 'ok' · 'invalide' (la forme seulement : un numéro bien formé n'est pas pour autant vérifié au registre).
export function verifierChamp(champ, valeur) {
  const v = sans(valeur);
  if (!v) return 'vide';
  return champ && champ.forme && champ.forme.test(v) ? 'ok' : 'invalide';
}
// Ce qui manque à la fiche d'un vendeur hors de France : [{ champ, cle }] (vide = complète).
export function manquantsPays(pays, cfg) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const out = [];
  if (!String(c.nom || '').trim()) out.push({ champ: 'nom', cle: 'pays.manque.nom' });
  if (!String(c.adresse || '').trim()) out.push({ champ: 'adresse', cle: 'pays.manque.adresse' });
  for (const ch of champsEntreprise(pays)) {
    const e = verifierChamp(ch, c[ch.k]);
    if ((e === 'vide' && ch.obligatoire) || e === 'invalide') out.push({ champ: ch.k, cle: ch.cle + '.l', etat: e });
  }
  return out;
}

// ── LES MENTIONS DE FACTURE DU PAYS ──────────────────────────────────────────
// `mentions` : les clés (tr) de ce qu'une facture du pays doit porter, d'après la source citée (lue le 22 déc. par une
// recherche limitée au site officiel, voir l'étude). `emission` : VRM émet-il la facture ? La France SEULE — décision
// de Julien du 11 nov. (aucune facture étrangère émise par VRM tant qu'un expert du pays n'a pas relu), et deux pays
// l'interdisent en PDF (IT : XML par le SdI depuis le 1/1/2024 ; ES : logiciel Verifactu dès le 1/7/2027).
// `null` = pas étudié : l'écran le dit, sans liste inventée.
export const FACTURE_PAYS = Object.freeze({
  FR: Object.freeze({ emission: true, mentions: null, source: null }),
  ES: Object.freeze({ emission: false, raison: 'pays.facture.raison.es',
    mentions: ['pays.m.es.numero', 'pays.m.es.date', 'pays.m.es.nif', 'pays.m.es.description', 'pays.m.es.tipo', 'pays.m.es.simplificada', 'pays.m.es.rebu'],
    source: { nom: 'Real Decreto 1619/2012 (BOE-A-2012-14696)', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2012-14696' } }),
  IT: Object.freeze({ emission: false, raison: 'pays.facture.raison.it',
    mentions: ['pays.m.it.numero', 'pays.m.it.venditore', 'pays.m.it.piva', 'pays.m.it.cliente', 'pays.m.it.beni', 'pays.m.it.forfettario', 'pays.m.it.bollo', 'pays.m.it.sdi'],
    source: { nom: 'DPR 633/1972, art. 21', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.presidente.repubblica:1972-10-26;633~art21' } }),
  DE: Object.freeze({ emission: false, raison: 'pays.facture.raison.de',
    mentions: ['pays.m.de.namen', 'pays.m.de.steuernummer', 'pays.m.de.datumNummer', 'pays.m.de.leistung', 'pays.m.de.betrag', 'pays.m.de.klein', 'pays.m.de.p19'],
    source: { nom: '§ 14 UStG', url: 'https://www.gesetze-im-internet.de/ustg_1980/__14.html' } }),
  GB: Object.freeze({ emission: false, raison: 'pays.facture.raison.gb',
    mentions: ['pays.m.gb.sansTva', 'pays.m.gb.tva', 'pays.m.gb.simplifiee'],
    source: { nom: 'VAT Notice 700/21 (HMRC)', url: 'https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021' } }),
  BE: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  LU: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  NL: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  PT: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  AT: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  IE: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  FI: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  GR: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  SK: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  LT: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  HR: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
  US: Object.freeze({ emission: false, raison: 'pays.facture.raison.autre', mentions: null, source: null }),
});
export const facturePays = (pays) => FACTURE_PAYS[paysLu(pays) || PAYS_DEFAUT];
export const factureEmise = (pays) => !!(facturePays(pays) && facturePays(pays).emission);

// ── « DÉCLARER » HORS DE FRANCE ──────────────────────────────────────────────
// Le statut du petit revendeur du pays (« Bientôt » dans VRM), l'explication courte (tr) et les pages officielles.
// Les chiffres de l'explication sont ceux de l'étude, sources citées ; aucun n'entre dans un calcul.
export const DECLARER_PAYS = Object.freeze({
  ES: Object.freeze({ statut: 'pays.st.es', texte: ['pays.d.es.1', 'pays.d.es.2', 'pays.d.es.3'], sources: [
    { nom: 'Agencia Tributaria — IVA, REBU', url: 'https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-bienes-usados.html' },
    { nom: 'Seguridad Social — Autónomos', url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10724/1320/1322' }] }),
  IT: Object.freeze({ statut: 'pays.st.it', texte: ['pays.d.it.1', 'pays.d.it.2', 'pays.d.it.3'], sources: [
    { nom: 'Agenzia delle Entrate — Regime forfetario', url: 'https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-' },
    { nom: 'INPS — Artigiani e commercianti 2026', url: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html' }] }),
  DE: Object.freeze({ statut: 'pays.st.de', texte: ['pays.d.de.1', 'pays.d.de.2', 'pays.d.de.3'], sources: [
    { nom: '§ 19 UStG — Kleinunternehmer', url: 'https://www.gesetze-im-internet.de/ustg_1980/__19.html' },
    { nom: 'BZSt — DAC7 (PStTG)', url: 'https://www.bzst.de/DE/Unternehmen/Intern_Informationsaustausch/DAC7/FAQ/faq_node.html' }] }),
  GB: Object.freeze({ statut: 'pays.st.gb', texte: ['pays.d.gb.1', 'pays.d.gb.2', 'pays.d.gb.3'], sources: [
    { nom: 'GOV.UK — Selling online and paying tax', url: 'https://www.gov.uk/guidance/check-if-you-need-to-tell-hmrc-about-your-income-from-online-platforms' },
    { nom: 'GOV.UK — Set up as a sole trader', url: 'https://www.gov.uk/set-up-sole-trader' }] }),
  BE: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.be.2'], sources: [
    { nom: 'SPF Finances — Franchise de taxe', url: 'https://finances.belgium.be/fr/entreprises/tva/assujettissement-tva/regime-franchise-taxe' }] }),
  NL: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.nl.2'], sources: [
    { nom: 'Belastingdienst — KOR', url: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden' }] }),
  PT: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.pt.2'], sources: [
    { nom: 'Portal das Finanças — art. 53.º CIVA', url: 'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/questoes_frequentes/Pages/faqs-01001.aspx' }] }),
  LU: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  AT: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  IE: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  FI: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  GR: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  SK: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  LT: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  HR: Object.freeze({ statut: null, texte: ['pays.d.ue.1', 'pays.d.autre.2'], sources: [] }),
  US: Object.freeze({ statut: 'pays.st.us', texte: ['pays.d.us.1', 'pays.d.us.2'], sources: [
    { nom: 'IRS — Understanding your Form 1099-K', url: 'https://www.irs.gov/businesses/understanding-your-form-1099-k' }] }),
});
export const declarerPays = (pays) => (horsFrance(pays) ? DECLARER_PAYS[paysLu(pays)] || null : null);
// La source commune de DAC7 (UE) et de son équivalent britannique.
export const SOURCE_DAC7 = Object.freeze({ nom: 'Directive (UE) 2021/514 (DAC7)', url: 'https://eur-lex.europa.eu/eli/dir/2021/514/oj' });
export const SOURCE_DAC7_GB = Object.freeze({ nom: 'GOV.UK — Reporting rules for digital platforms', url: 'https://www.gov.uk/guidance/reporting-rules-for-digital-platforms' });
// (23 déc.) Les États-Unis n'ont pas DAC7 : leur déclaration par la plateforme est le 1099-K (src/fiscalitePays.js).
export const SOURCE_1099K = Object.freeze({ nom: 'IRS — Understanding your Form 1099-K', url: 'https://www.irs.gov/businesses/understanding-your-form-1099-k' });
export const sourceDac7 = (pays) => (paysLu(pays) === 'GB' ? SOURCE_DAC7_GB : paysLu(pays) === 'US' ? SOURCE_1099K : SOURCE_DAC7);
export const sousDac7 = (pays) => paysLu(pays) !== 'US';
