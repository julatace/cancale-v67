// ════════════════════════════════════════════════════════════════════════════
//  TRÉSORERIE ET CAS PARTICULIERS DU MICRO-ENTREPRENEUR (24 déc. 2026, lot tresorerie-cas-24dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien a validé le 24 déc. (propositions 184, 185, 187, 188, 189, 193, 200). VRM sert des MICRO-ENTREPRENEURS
// revendeurs (sa décision du même jour) : ni FEC, ni associé, ni dépôt-vente (190, 194, 195 retirés).
// Écran : Argent (onglet `compta`), réservé à 19,99 € et plus par `porteCompta` (src/abonnement/comptaOffre.js).
//
// Module PUR : aucune lecture de la base, aucun React, aucun texte affiché (l'écran src/TresorerieCas.jsx met les
// mots, par `tr()`). `scripts/audit-tresorerie-cas.cjs` exécute CES fonctions.
//
// Règles tenues partout (CLAUDE.md §5 « Les chiffres ») :
//   · « pas su » = null (l'écran écrit « — ») ; jamais 0 pour « on ne sait pas » ;
//   · un total partiel se dit partiel (`partiel`, le manque compté) ;
//   · aucune écriture sans SON clic : les fonctions qui changent `vrm_compta` RENDENT la ligne nouvelle, l'écran
//     l'écrit par `ecrireCompta` (lire-fusionner-réécrire : une lecture ratée n'écrit RIEN) ;
//   · aucune identité par ressemblance : la vente ↔ son prix mini passe par transaction → annonce → fiche (§5).
// ════════════════════════════════════════════════════════════════════════════
import { pmMiniDe } from './prixMiniPose.js';
import { jourParis } from './dateParis.js';

const objet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const cents = (v) => Math.round(Number(v) * 100);
const eur = (c) => Math.round(c) / 100;
const JOUR_RE = /^\d{4}-\d{2}-\d{2}$/;
const ANNEE_RE = /^\d{4}$/;
const jourLocal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ymDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

// Un montant tapé (« 12,50 », « 1 234 », « 12.5 € ») ⇒ euros (2 décimales) ; vide, illisible, nul ou négatif ⇒ null.
export function lireEuros(txt) {
  if (typeof txt === 'number') return Number.isFinite(txt) && txt > 0 && txt < 1e7 ? Math.round(txt * 100) / 100 : null;
  const s = String(txt == null ? '' : txt).replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(s)) return null;
  const v = Math.round(Number(s) * 100) / 100;
  return Number.isFinite(v) && v > 0 ? v : null;
}

// ── L'ÉCRITURE (§5 « Lectures et écritures ») ─────────────────────────────────
// `pret()` : le nuage est arrivé ; `lire()` : la ligne `vrm_compta` la plus fraîche (objet, ou null) — lève si elle est
// illisible ; `ecrire(v)` : la sauvegarde ; `changer(compta)` rend la ligne nouvelle ou null (rien à écrire).
export function ecrireCompta({ pret, lire, ecrire }, changer) {
  if (typeof pret === 'function' && !pret()) return { ok: false, raison: 'pas-lu' };
  let cur;
  try { cur = lire(); } catch (_) { return { ok: false, raison: 'lecture' }; }
  if (cur !== null && !objet(cur)) return { ok: false, raison: 'lecture' };
  const v = changer(cur || {});
  if (!v) return { ok: false, raison: 'refus' };
  try { ecrire(v); } catch (_) { return { ok: false, raison: 'ecriture' }; }
  return { ok: true, v };
}

// ════════════════════════════════════════════════════════════════════════════
// 184 · LES FRAIS FIXES D'UN COMPTE VENDEUR
// ════════════════════════════════════════════════════════════════════════════
// Les frais fixes du mois `ym` (abonnements à leurs échéances, coûts fixes mensuels — la ligne des charges, `vrm_compta`).
// `chargeAbo(a, ym)` : la règle de l'app (`chargeAbonnement`), PASSÉE, jamais recopiée. Rend [{ id, libelle, eur, sorte }].
export function fraisFixesDuMois(compta, ym, chargeAbo) {
  const c = objet(compta) ? compta : {};
  const out = [];
  for (const a of (Array.isArray(c.abonnements) ? c.abonnements : [])) {
    if (!a || a.id == null) continue;
    const v = typeof chargeAbo === 'function' ? Number(chargeAbo(a, ym)) : NaN;
    if (Number.isFinite(v) && v > 0) out.push({ id: String(a.id), libelle: String(a.libelle || a.label || ''), eur: eur(cents(v)), sorte: 'abonnement' });
  }
  for (const f of (Array.isArray(c.fixes) ? c.fixes : [])) {
    if (!f || f.id == null) continue;
    const v = Number(f.montant);
    if (Number.isFinite(v) && v > 0) out.push({ id: String(f.id), libelle: String(f.libelle || f.label || ''), eur: eur(cents(v)), sorte: 'fixe' });
  }
  return out;
}

// SON choix « ce frais est celui de ce compte » (`vrm_compta.fraisCompte` : { [id du frais]: clé du compte }). `cle` vide ⇒
// le frais redevient « pas réparti ». Jamais une répartition devinée ni partagée au hasard entre les comptes.
export function affecterFrais(compta, id, cle) {
  const c = objet(compta) ? compta : {};
  if (id == null || String(id) === '') return null;
  const m = objet(c.fraisCompte) ? { ...c.fraisCompte } : {};
  if (cle == null || String(cle) === '') delete m[String(id)]; else m[String(id)] = String(cle);
  return { ...c, fraisCompte: m };
}

// Le bénéfice de chaque compte NET DE SES frais fixes. `parCompte` : la règle de l'app (`beneficePeriode().parCompte`,
// net = ventes − achats − frais de vente − URSSAF de ces ventes) ; null ⇒ pas publiée ⇒ null (rien affirmé).
// Un compte au bénéfice « pas su » (net null) reste « pas su » après ses frais (jamais « − frais »).
export function fraisParCompte({ frais, affectation, parCompte }) {
  if (!Array.isArray(parCompte)) return null;
  const aff = objet(affectation) ? affectation : {};
  const L = Array.isArray(frais) ? frais : [];
  const lignes = new Map();
  for (const x of parCompte) {
    if (!x || !x.cle) continue;
    lignes.set(String(x.cle), { cle: String(x.cle), site: x.site || '', compte: x.compte || '', n: Number(x.n) || 0, nCout: Number(x.nCout) || 0,
      net: x.net == null ? null : Number(x.net), fraisC: 0, frais: [] });
  }
  const non = [];
  for (const f of L) {
    const cle = aff[f.id];
    if (!cle) { non.push(f); continue; }
    if (!lignes.has(cle)) lignes.set(cle, { cle, site: '', compte: '', n: 0, nCout: 0, net: null, fraisC: 0, frais: [], sansVente: true });
    const g = lignes.get(cle); g.fraisC += cents(f.eur); g.frais.push(f);
  }
  const comptes = [...lignes.values()].map((g) => ({ ...g, frais: g.frais, fraisEur: eur(g.fraisC),
    netApres: g.net == null ? null : eur(cents(g.net) - g.fraisC), complet: g.n > 0 && g.nCout === g.n }));
  return { comptes, nonReparti: { n: non.length, eur: eur(non.reduce((t, f) => t + cents(f.eur), 0)), lignes: non } };
}

// ════════════════════════════════════════════════════════════════════════════
// 185 · LES VENTES CONCLUES SOUS LE PRIX MINI
// ════════════════════════════════════════════════════════════════════════════
// `ventes` : les lignes du « vendu » (`ventesFaites`, Vinted : `tx`, `eur`, `ts`) ; `itemDeTx` : transaction → annonce
// (lue) ; `fiches` : `vinted_annonce_numeros` (le prix mini rangé à côté du N°, `min` + `minAt`, règle `pmMiniDe`).
// Une vente n'est JUGÉE que si son prix mini était posé AVANT elle (daté) : un prix mini posé après, ou jamais daté, ne
// dit rien d'une vente passée (compté à part). `itemDeTx` pas lu ⇒ null.
export function ventesSousMini({ ventes, itemDeTx, fiches, de = -Infinity, a = Infinity }) {
  if (!Array.isArray(ventes) || !objet(itemDeTx)) return null;
  const F = objet(fiches) ? fiches : {};
  const r = { n: 0, jugees: 0, nonReliees: 0, sansMini: 0, miniNonDate: 0, miniApres: 0, sous: [], ecartEur: 0 };
  let ecartC = 0;
  for (const v of ventes) {
    if (!v || v.plateforme !== 'Vinted' || !v.tx) continue;
    const ts = Number(v.ts);
    if (!(ts >= de && ts < a)) continue;
    r.n += 1;
    const item = itemDeTx[String(v.tx)];
    const fiche = item ? F[String(item)] : null;
    if (!item || !objet(fiche)) { r.nonReliees += 1; continue; }
    const m = pmMiniDe(fiche, item, null, (x) => String(x));
    if (m.min == null) { r.sansMini += 1; continue; }
    if (!(m.at > 0)) { r.miniNonDate += 1; continue; }
    if (m.at > ts) { r.miniApres += 1; continue; }
    r.jugees += 1;
    const pc = cents(v.eur), mc = cents(m.min);
    if (Number.isFinite(pc) && pc < mc) {
      ecartC += mc - pc;
      r.sous.push({ tx: String(v.tx), item: String(item), numero: fiche.numero != null ? String(fiche.numero) : '', titre: String(fiche.title || ''), eur: eur(pc), min: eur(mc), ecart: eur(mc - pc), ts });
    }
  }
  r.sous.sort((x, y) => y.ecart - x.ecart || y.ts - x.ts);
  r.ecartEur = eur(ecartC);
  return r;
}

// ════════════════════════════════════════════════════════════════════════════
// 187 · LES 30 PROCHAINS JOURS, EN TROIS LIGNES SÉPARÉES
// ════════════════════════════════════════════════════════════════════════════
// L'ancienne « Trésorerie » mélangeait des sources : ici, TROIS lignes, chacune de SA règle, jamais additionnées
// (aucun total n'est rendu). 1 · l'argent à venir aux dates ÉCRITES par le site (`argentAVenir`) ; 2 · la prochaine
// échéance URSSAF (`previsionUrssaf`), si elle tombe dans les 30 jours ; 3 · les frais fixes d'un mois (abonnements et
// coûts fixes notés, `fraisFixesDuMois` du mois de la fin de la fenêtre).
export const FENETRE_JOURS = 30;
export function prevision30({ aVenir, prevision, fraisMois, maintenant = Date.now() }) {
  const fin = maintenant + FENETRE_JOURS * 864e5;
  // 1 · L'argent à venir.
  let venir;
  if (aVenir === undefined) venir = { etat: 'encours' };
  else if (!aVenir || !Array.isArray(aVenir.lignes)) venir = { etat: 'passu' };
  else if (aVenir.enCours) venir = { etat: 'encours' };
  else {
    let c = 0, n = 0, sansDateN = 0, sansDateC = 0, plusTard = 0;
    for (const l of aVenir.lignes) {
      const p = l && l.prevu;
      if (p == null || !Number.isFinite(p)) { sansDateN += 1; sansDateC += cents(l.eur); continue; }
      if (p <= fin) { c += cents(l.eur); n += 1; } else plusTard += 1;
    }
    const partiel = !!aVenir.partiel;
    // Rien de daté ET rien de sûr : « — », jamais « 0 € » qui voudrait dire « rien n'arrive ».
    venir = n === 0 && (sansDateN > 0 || partiel)
      ? { etat: 'passu', sansDate: { n: sansDateN, eur: eur(sansDateC) }, plusTard, partiel }
      : { etat: 'lu', eur: eur(c), n, sansDate: { n: sansDateN, eur: eur(sansDateC) }, plusTard, partiel };
  }
  // 2 · L'URSSAF.
  let urssaf;
  const P = prevision;
  if (!P || P.etat === 'encours') urssaf = { etat: 'encours' };
  else if (P.etat === 'horsMicro' || P.etat === 'aucune') urssaf = { etat: P.etat };
  else if (P.etat === 'statut' || P.etat === 'rythme') urssaf = { etat: P.etat };
  else {
    const due = P.dueDate ? new Date(P.dueDate).getTime() : NaN;
    if (!Number.isFinite(due)) urssaf = { etat: 'passu' };
    else if (due > fin) urssaf = { etat: 'horsFenetre', date: due, label: P.label || '' };
    else if (P.etat === 'lu' && P.apayer != null) urssaf = { etat: 'lu', eur: Number(P.apayer), partiel: !!P.partiel, date: due, label: P.label || '' };
    else urssaf = { etat: 'passu', date: due, label: P.label || '' };
  }
  // 3 · Les frais fixes d'un mois.
  let frais;
  if (!Array.isArray(fraisMois)) frais = { etat: 'passu' };
  else if (!fraisMois.length) frais = { etat: 'aucun' };
  else frais = { etat: 'lu', eur: eur(fraisMois.reduce((t, f) => t + cents(f.eur), 0)), n: fraisMois.length, ym: ymDe(fin) };
  return { fin, lignes: { venir, urssaf, frais } };
}

// ════════════════════════════════════════════════════════════════════════════
// 188 · LES ESPÈCES DU LIVRE DES RECETTES, JUSQU'À LA BANQUE
// ════════════════════════════════════════════════════════════════════════════
// Le livre des recettes du micro-entrepreneur porte, pour chaque recette, son MODE DE RÈGLEMENT. Ce complément suit les
// recettes réglées en ESPÈCES (une vente en main propre « Espèces », `vrm_cycle_decisions[...].paiement`, dit par lui)
// jusqu'au DÉPÔT en banque qu'il note (`vrm_compta.especesDepots`). Ce n'est pas une comptabilité de caisse de société :
// rien d'autre ne s'y écrit, et aucune recette n'y entre qui ne soit déjà au livre des recettes.
//   `ventes`    : les ventes en main propre COMPTÉES (`ventesAilleursPour`, la règle de l'app : une même annonce n'est
//                 jamais comptée deux fois) — [{ id, eur, ts, num }] ;
//   `decisions` : `vrm_cycle_decisions` (pour le mode de règlement) ;
//   `depots`    : `vrm_compta.especesDepots`.
// En caisse = espèces reçues − déposées. Une vente au mode « pas dit » peut avoir été payée en espèces ⇒ le reste en caisse
// est « au moins » (partiel). Plus déposé que reçu ⇒ « à vérifier » (une recette en espèces pas notée), jamais un négatif.
export function caisseEspeces({ ventes, decisions, depots, annee = null }) {
  if (!Array.isArray(ventes) || !objet(decisions)) return null;
  const dansAn = (jour) => annee == null || String(jour).slice(0, 4) === String(annee);
  const recettes = [];
  let sansMode = 0;
  for (const v of ventes) {
    const d = decisions[String(v.id)];
    const mode = d && d.paiement;
    if (!mode) { sansMode += 1; continue; }
    if (mode !== 'especes') continue;
    const jour = v.ts ? jourLocal(v.ts) : '';
    recettes.push({ id: String(v.id), num: String(v.num || ''), eur: eur(cents(v.eur)), jour });
  }
  const deps = (Array.isArray(depots) ? depots : []).filter((x) => x && x.id && JOUR_RE.test(String(x.date || '')) && lireEuros(x.montant) != null)
    .map((x) => ({ id: String(x.id), jour: String(x.date), eur: lireEuros(x.montant) }));
  const recuC = recettes.reduce((t, x) => t + cents(x.eur), 0);
  const deposeC = deps.reduce((t, x) => t + cents(x.eur), 0);
  const resteC = recuC - deposeC;
  const tri = (x, y) => (x.jour < y.jour ? 1 : x.jour > y.jour ? -1 : 0);
  return {
    recettes: recettes.filter((x) => dansAn(x.jour)).sort(tri),
    depots: deps.filter((x) => dansAn(x.jour)).sort(tri),
    recu: eur(recuC), depose: eur(deposeC),
    enCaisse: resteC < 0 ? null : eur(resteC),
    aVerifier: resteC < 0, partiel: sansMode > 0, sansMode,
  };
}
// SON dépôt (le jour, le montant) : { ok, d } ou { ok: false, raison: 'montant' | 'date' }. Un dépôt à venir n'est pas un dépôt.
export function nouveauDepot({ id, date, montant, maintenant = Date.now() }) {
  const m = lireEuros(montant);
  if (m == null) return { ok: false, raison: 'montant' };
  const j = date ? String(date) : jourLocal(maintenant);
  if (!JOUR_RE.test(j) || j > jourLocal(maintenant)) return { ok: false, raison: 'date' };
  return { ok: true, d: { id: String(id), date: j, montant: m } };
}
export function ajouterDepot(compta, d) {
  const c = objet(compta) ? compta : {};
  const L = Array.isArray(c.especesDepots) ? c.especesDepots : [];
  if (!d || !d.id || L.some((x) => x && x.id === d.id)) return null;   // rejoué : un dépôt n'est compté qu'une fois
  return { ...c, especesDepots: [d, ...L] };
}
export function retirerDepot(compta, id) {
  const c = objet(compta) ? compta : {};
  const L = Array.isArray(c.especesDepots) ? c.especesDepots : [];
  if (!L.some((x) => x && x.id === id)) return null;
  return { ...c, especesDepots: L.filter((x) => !(x && x.id === id)) };
}

// ════════════════════════════════════════════════════════════════════════════
// 189 · L'ATTESTATION DE CHIFFRE D'AFFAIRES
// ════════════════════════════════════════════════════════════════════════════
// Tirée de la ligne PUBLIÉE du CA déclaré (`vinted_urssaf_mois` : par mois, toutes plateformes, DATÉ AU JOUR DU
// VERSEMENT — §5, la même que l'URSSAF et le livre des recettes). Aucun CA recalculé ici.
// Périodes : les 12 derniers mois COMPLETS, ou une année civile (en cours : jusqu'au dernier mois complet).
// Partiel (« au moins ») quand : des ventes sans date de versement, des ventes au montant illisible, une plateforme pas
// lue, un mois au chiffre illisible, ou une ligne publiée avant la fin de la période. Rien de publié ⇒ null.
const ymPlus = (ym, k) => { let [y, m] = ym.split('-').map(Number); m += k; while (m > 12) { m -= 12; y += 1; } while (m < 1) { m += 12; y -= 1; } return `${y}-${String(m).padStart(2, '0')}`; };
export function periodeAttestation(sorte, maintenant = Date.now(), annee = null) {
  const dernier = ymPlus(ymDe(maintenant), -1);   // le dernier mois complet
  if (sorte === 'annee') {
    const y = ANNEE_RE.test(String(annee)) ? Number(annee) : new Date(maintenant).getFullYear() - 1;
    const fin = `${y}-12` <= dernier ? `${y}-12` : dernier;
    if (fin < `${y}-01`) return null;
    return { sorte, debut: `${y}-01`, fin, annee: y, complete: fin === `${y}-12` };
  }
  return { sorte: 'douze', debut: ymPlus(dernier, -11), fin: dernier, complete: true };
}
export function attestationCa({ ligne, periode }) {
  if (!periode || !ligne || !Array.isArray(ligne.mois)) return null;
  const par = new Map();
  for (const m of ligne.mois) if (m && typeof m.ym === 'string') par.set(m.ym, m.ca);
  const mois = [];
  let totalC = 0, illisibles = 0;
  for (let ym = periode.debut; ym <= periode.fin; ym = ymPlus(ym, 1)) {
    const brut = par.has(ym) ? par.get(ym) : 0;
    const v = Number(brut);
    if (brut == null || brut === '' || !Number.isFinite(v)) { illisibles += 1; mois.push({ ym, eur: null }); continue; }
    totalC += cents(v); mois.push({ ym, eur: eur(cents(v)) });
  }
  const at = typeof ligne.at === 'number' ? ligne.at : Date.parse(ligne.at || '');
  const [fy, fm] = periode.fin.split('-').map(Number);
  const finPeriode = new Date(fy, fm, 1).getTime();
  const raisons = [];
  if (!(at >= finPeriode)) raisons.push('publieAvant');
  if (ligne.aDater && Number(ligne.aDater.n) > 0) raisons.push('aDater');
  if (ligne.nonComptees && Number(ligne.nonComptees.n) > 0) raisons.push('nonComptees');
  if (objet(ligne.sources) && Object.values(ligne.sources).some((e) => e === 'pasSu')) raisons.push('sourcePasSu');
  if (illisibles) raisons.push('illisible');
  return { periode, mois, total: eur(totalC), partiel: raisons.length > 0, raisons, aDater: ligne.aDater ? Number(ligne.aDater.n) || 0 : 0, publieLe: Number.isFinite(at) ? at : null };
}
// Le PDF. `t(cle, vars)` : la traduction de l'écran (le document suit la langue de VRM) ; `ident` : sa fiche de
// facturation (nom, SIRET, adresse — « — » si vide) ; `montant(eur)` : le format de l'écran ; `jourLong(t)` : le jour
// (heure de Paris) dans la langue de l'écran — par défaut AAAA-MM-JJ de Paris, jamais figé en français.
const CLE_RAISON = { publieAvant: 'treso.att.raison.publieAvant', aDater: 'treso.att.raison.aDater', nonComptees: 'treso.att.raison.nonComptees', sourcePasSu: 'treso.att.raison.sourcePasSu', illisible: 'treso.att.raison.illisible' };
export async function pdfAttestation(d, { t, ident = {}, montant, libelleMois, jourLong = jourParis, maintenant = Date.now(), PDFLib = null } = {}) {
  const PL = PDFLib || await import('pdf-lib');
  const { PDFDocument, StandardFonts, rgb } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(t('treso.att.pdfTitre')); doc.setCreator('VRM'); doc.setProducer('VRM');
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const ENCRE = rgb(0.11, 0.11, 0.12), GRIS = rgb(0.43, 0.43, 0.46), FILET = rgb(0.87, 0.87, 0.89);
  const W = 595.28, H = 841.89, M = 56;
  const propre = (s) => { let o = ''; for (const ch of String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[−–—]/g, '-')) { try { f.encodeText(ch); o += ch; } catch (_) { const b = ch.normalize('NFD')[0]; try { f.encodeText(b); o += b; } catch (__) { /* hors police */ } } } return o; };
  const page = doc.addPage([W, H]);
  let y = H - M;
  const txt = (s, x, { font = f, size = 10, c = ENCRE, droite = false } = {}) => { const v = propre(s); const w = font.widthOfTextAtSize(v, size); page.drawText(v, { x: droite ? x - w : x, y, size, font, color: c }); };
  const coupe = (s, size, max) => { const mots = propre(s).split(' '); const out = []; let cur = ''; for (const m of mots) { const e = cur ? cur + ' ' + m : m; if (f.widthOfTextAtSize(e, size) <= max || !cur) cur = e; else { out.push(cur); cur = m; } } if (cur) out.push(cur); return out; };
  txt(t('treso.att.pdfTitre'), M, { font: fb, size: 18 }); y -= 30;
  const champ = (cle, v) => { txt(t(cle), M, { c: GRIS, size: 9.5 }); txt(String(v || '').trim() || '—', M + 120, { size: 10 }); y -= 16; };
  champ('treso.att.nom', ident.nom); champ('treso.att.siret', ident.siret); champ('treso.att.adresse', ident.adresse);
  y -= 8;
  const per = d.periode.sorte === 'annee' ? t('treso.att.periodeAnnee', { annee: d.periode.annee, debut: libelleMois(d.periode.debut), fin: libelleMois(d.periode.fin) })
    : t('treso.att.periodeDouze', { debut: libelleMois(d.periode.debut), fin: libelleMois(d.periode.fin) });
  for (const l of coupe(per, 10.5, W - 2 * M)) { txt(l, M, { size: 10.5 }); y -= 15; }
  y -= 10;
  page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 0.6, color: FILET });
  y -= 10;
  for (const m of d.mois) { txt(libelleMois(m.ym), M, { size: 10 }); txt(m.eur == null ? '—' : montant(m.eur), W - M, { size: 10, droite: true }); y -= 15; }
  page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 0.6, color: FILET });
  y -= 12;
  txt(t(d.partiel ? 'treso.att.totalAuMoins' : 'treso.att.total'), M, { font: fb, size: 11.5 }); txt(montant(d.total), W - M, { font: fb, size: 11.5, droite: true }); y -= 26;
  const notes = [t('treso.att.noteVersement'), ...(d.partiel ? d.raisons.map((r) => t(CLE_RAISON[r], { n: d.aDater })) : []), t('treso.att.noteHonneur')];
  for (const n of notes) { for (const l of coupe(n, 9, W - 2 * M)) { txt(l, M, { size: 9, c: GRIS }); y -= 12.5; } y -= 4; }
  y -= 20;
  txt(t('treso.att.faitLe', { date: jourLong(maintenant) }), M, { size: 10 }); y -= 16;
  txt(t('treso.att.signature'), M, { size: 10, c: GRIS });
  return doc.save();
}

// ════════════════════════════════════════════════════════════════════════════
// 193 · LA CFE, SAISIE UNE FOIS
// ════════════════════════════════════════════════════════════════════════════
// Le calendrier donne la date (15 décembre, `rappelCfe`) ; le MONTANT vient de son avis, tapé par lui. Il devient UNE
// dépense de la ligne des charges (`vrm_compta.depenses`), datée du 15 décembre de l'année de l'avis, identité
// `cfe-AAAA` : elle entre ainsi dans les charges de DÉCEMBRE par LA règle de l'app (`comptaChargesMois`,
// `comptaChargesAnnee`, l'export, le récap) — aucune seconde somme. Une seule par année : la retaper la remplace.
export const idCfe = (annee) => 'cfe-' + String(annee);
export function cfeDe(compta, annee) {
  const L = objet(compta) && Array.isArray(compta.depenses) ? compta.depenses : [];
  const d = L.find((x) => x && x.id === idCfe(annee));
  return d && Number(d.montant) > 0 ? Number(d.montant) : null;
}
export function poserCfe(compta, { annee, montant, maintenant = Date.now() }) {
  const c = objet(compta) ? compta : {};
  const y = Number(annee);
  if (!ANNEE_RE.test(String(annee)) || y > new Date(maintenant).getFullYear() || y < 2000) return null;
  const m = lireEuros(montant);
  if (m == null) return null;
  const L = Array.isArray(c.depenses) ? c.depenses.filter((x) => !(x && x.id === idCfe(y))) : [];
  const d = { id: idCfe(y), date: `${y}-12-15`, libelle: `CFE ${y}`, cat: 'Autre', montant: m, cfe: true };
  return { ...c, depenses: [d, ...L] };
}
export function retirerCfe(compta, annee) {
  const c = objet(compta) ? compta : {};
  const L = Array.isArray(c.depenses) ? c.depenses : [];
  if (!L.some((x) => x && x.id === idCfe(annee))) return null;
  return { ...c, depenses: L.filter((x) => !(x && x.id === idCfe(annee))) };
}

// ════════════════════════════════════════════════════════════════════════════
// 200 · LA VARIATION DU STOCK D'UNE ANNÉE À L'AUTRE
// ════════════════════════════════════════════════════════════════════════════
// VRM ne reconstitue pas le stock d'un jour passé (lot W) : le stock final d'une année est RETENU sur SON clic, soit
// depuis l'inventaire au 31 décembre publié par le Stock (`vrm_inventaire_annuel`, lu CE jour-là, heure de Paris), soit
// tapé par lui (le chiffre de son comptable pour une année d'avant VRM). Rangé dans `vrm_compta.stocksFinaux[AAAA]`.
// La variation (stock final N − stock final N−1, au prix d'achat) n'est dite que si LES DEUX sont complets : une
// différence de deux minimums n'est ni un minimum ni un maximum ⇒ « — » et la raison.
export function stockDepuisInventaire(inv, annee) {
  if (!objet(inv) || !objet(inv.v)) return { ok: false, raison: 'pasPublie' };
  const jour = Number(inv.at) > 0 ? jourParis(Number(inv.at)) : '';
  if (jour !== `${annee}-12-31`) return { ok: false, raison: 'pasCeJour', jour };
  const c = Number(inv.v.c);
  if (!Number.isSafeInteger(c) || c < 0) return { ok: false, raison: 'pasPublie' };
  const nSans = Number(inv.v.nSans) || 0;
  return { ok: true, valeur: { c, n: Number(inv.v.n) || 0, nSans, partiel: !!inv.partiel || nSans > 0, de: 'inventaire', jour } };
}
export function poserStockFinal(compta, annee, valeur) {
  const c = objet(compta) ? compta : {};
  if (!ANNEE_RE.test(String(annee)) || !objet(valeur) || !Number.isSafeInteger(valeur.c) || valeur.c < 0) return null;
  const S = objet(c.stocksFinaux) ? { ...c.stocksFinaux } : {};
  S[String(annee)] = { ...valeur };
  return { ...c, stocksFinaux: S };
}
export function stockSaisi(montant) {
  const s = String(montant == null ? '' : montant).trim();
  if (s === '0' || s === '0,00' || s === '0.00') return { c: 0, de: 'saisi', partiel: false };
  const m = lireEuros(montant);
  return m == null ? null : { c: cents(m), de: 'saisi', partiel: false };
}
export function retirerStockFinal(compta, annee) {
  const c = objet(compta) ? compta : {};
  if (!objet(c.stocksFinaux) || !c.stocksFinaux[String(annee)]) return null;
  const S = { ...c.stocksFinaux }; delete S[String(annee)];
  return { ...c, stocksFinaux: S };
}
export function variationStock(compta, annee) {
  const S = objet(compta) && objet(compta.stocksFinaux) ? compta.stocksFinaux : {};
  const lit = (y) => { const v = S[String(y)]; return objet(v) && Number.isSafeInteger(v.c) && v.c >= 0 ? v : null; };
  const fin = lit(annee), debut = lit(Number(annee) - 1);
  let raison = '';
  if (!fin) raison = 'finManque';
  else if (!debut) raison = 'debutManque';
  else if (fin.partiel || debut.partiel) raison = 'partiel';
  const variation = raison ? null : eur(fin.c - debut.c);
  return { annee: Number(annee), fin: fin ? { ...fin, eur: eur(fin.c) } : null, debut: debut ? { ...debut, eur: eur(debut.c) } : null, variation, raison };
}
