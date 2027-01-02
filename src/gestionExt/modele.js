// ════════════════════════════════════════════════════════════════════════════
//  CE QUE LES PAGES « GESTION » DE L'EXTENSION MONTRENT (26 déc., ro-gestion) — module PUR
//  Julien : « Compta c'est que ça » ; « il y a des personnes qui auront que l'extension ».
//  AUCUNE RÈGLE ICI (§5) : ce module APPELLE celles de l'app (le même texte, recopié par scripts/gestion-extension.cjs) sur les
//  MÊMES lignes que l'app — ses publications (`vinted_urssaf_mois`, `vrm_benefice_jours`), ses réglages, ses charges, et la ligne
//  `vrm_gestion` (src/gestionExt/publication.js) pour le détail des ventes. L'égalité écran de l'app = panneau est jugée par
//  scripts/audit-gestion-egalite.cjs. « Pas su » ⇒ null (l'écran écrit « — »), jamais 0.
// ════════════════════════════════════════════════════════════════════════════
import { poserDonnees, beneficeDe, beneficeDuMoisPub, beneficePeriode, joursAuVersement, tauxUrssaf, regimeFiscal, comptaChargesAnnee, urssafConcerne, montantPeriodeUrssaf, nextUrssafDeadline, moisPeriodeUrssaf, moisDeclare, aPayerUrssaf, suiviUrssaf } from 'app-regles';
import { previsionUrssaf } from '../previsionUrssaf.js';
import { precomptePour, lireReleve, CLE_RETENUES, precompteDeDeclaration } from '../urssafPrecompte.js';
import { jaugeSeuils, caAnnee, cotisationsAnnee } from '../microEntreprise.js';
import { dac7ParPlateforme, DAC7 } from '../seuilsAnnee.js';
import { ligneDatesVersement } from '../versementRaisons.js';
import { poserFraisHorsVente } from '../ebay/fraisHorsVente.js';
import { CLE_PAYS } from '../pays.js';
import { finDuMois } from '../beneficeNoms.js';
import { livreDesRecettes } from '../registres.js';
import { cascadeDe } from '../argent/reste.js';
import { porteMonnaieParCompte } from '../porteMonnaie.js';
import { moisLu, zeroPasSuPeriode } from '../periodeLue.js';
import { comptesHorsTotaux } from '../rolesComptes.js';
import { jourVente } from '../ventesJours.js';
import { donneesExportComptable, csvExportComptable, csvImportComptable, nomFichierExport, nomFichierImport, bornesPeriode } from '../exportComptable.js';
import { favorisEtVente } from '../statsVendeur.js';
import { delaisPar } from '../statsVentes.js';
import { superposerDeltas } from './deltas.js';
export { statsDuCompte } from './deltas.js';
import { declDuMois, relevesDuMois, ventesDeStats, triTop, triMarge } from './publication.js';
import * as K from '../graphes/calculs.js';
import { coupDoeil } from '../coupDoeil.js';

const deuxChiffres = (n) => String(n).padStart(2, '0');
const nombre = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Number(x));
const fin23 = (annee) => new Date(annee, 11, 31, 23, 59, 59).getTime();
const REGLE = { nextUrssafDeadline, moisPeriodeUrssaf, montantPeriodeUrssaf, moisDeclare, aPayerUrssaf };

// `main` : les clés lues de la ligne `main` ; `pub` : la ligne `vrm_gestion` (projetée) ou null ; `ext` : ce que le panneau a posé
// (`vrm_gestion_ext`) et que l'app n'a pas encore repris.
export function preparer({ main, pub, ext } = {}) {
  const m = superposerDeltas(main || {}, ext);
  const p = pub && typeof pub === 'object' ? pub : null;
  poserDonnees({ ...m, __vrm_types_comptes: p && p.pc ? p.pc : {}, [CLE_PAYS]: p && p.pays ? p.pays : m[CLE_PAYS] });
  const fe = p && p.fe && Array.isArray(p.fe.lus) ? p.fe : null;
  poserFraisHorsVente(fe ? fe.lus.map((x) => (x ? { ligne: { m: x.mois } } : null)) : []);
  return m;
}
// LES QUATRE CARRÉS (27 déc.) : Vendu et Reçu du mois `ym` (ou de l'année 'AAAA'), En attente et Disponible LUS chez Vinted. Les sources sont
// celles de l'app : la liste VENDU publiée (`s.v`), la ligne `vinted_urssaf_mois` (`recu`, `caAnnee`), les soldes de chaque compte
// (`porteMonnaieParCompte`) moins les comptes écartés. Pas lu ⇒ null.
export function quatreCarres({ main, pub, ext, s = null, pm = null, periode, maintenant = Date.now() } = {}) {
  const m = preparer({ main, pub, ext }), ligne = ligneDe(m), p = String(periode), an = p.length === 4, T = ventesDeStats(s), dans = (l) => jourVente(l.ts).slice(0, p.length) === p;
  const V = T ? T.filter(dans) : null, hors = comptesHorsTotaux(Array.isArray(m.vinted_accounts_hidden) ? m.vinted_accounts_hidden : [], m.vrm_roles_comptes);
  const A = an ? caAnnee(ligne, Number(p)) : null, x = !an && ligne ? ligne.mois.find((q) => q && q.ym === p) : null, r0 = !ligne ? null : an ? (A ? A.ca : null) : ligne.recu && ligne.recu[p] != null ? nombre(ligne.recu[p]) : 0;
  // (1er janv. 2027) Une période publiée AVANT son début, ou sans lecture des ventes depuis : son 0 n'est pas su ⇒ « — », comme l'app
  // (src/periodeLue.js). Le 1er janvier, le panneau disait « 0,00 € » quand l'app et le widget disaient « — ».
  const avant = (t) => Number(t) > 0 && moisLu(t).slice(0, p.length) < p, luDepuis = ligne && ligne.luDepuis;
  // (2 janv. 2027) UN compte (`s.seul`) : son reçu publié au jour du versement (`s.rj`) ; pas encore publié par compte ⇒ « — », jamais celui de tous.
  const rj = s && s.seul ? s.rj || null : undefined, recuSeul = !rj ? null : Object.entries(rj).filter(([j]) => j.slice(0, p.length) === p).reduce((q, [, e]) => ({ c: q.c + e[0], n: q.n + e[1] }), { c: 0, n: 0 });
  const r = rj !== undefined ? (!recuSeul || (!recuSeul.n && (avant(pub && pub.at) || zeroPasSuPeriode(0, luDepuis, p))) ? null : recuSeul.c / 100) : r0 === 0 && ligne && (avant(ligne.at) || zeroPasSuPeriode(0, luDepuis, p)) ? null : r0;
  const v0 = V && !V.length && (avant(pub && pub.at) || zeroPasSuPeriode(0, luDepuis, p));
  const P = pm && Array.isArray(pm.lignes) ? porteMonnaieParCompte({ billing: pm.lignes, releves: [], comptes: (pm.comptes || []).map((c) => ({ uid: c.uid, nom: c.login })), ecarte: (u) => hors.has(String(u)), maintenant }) : null, t = P && P.etat === 'lu' ? P.total : null;
  const ats = P && P.lignes ? P.lignes.filter((l) => !l.exclu && !l.jamais && l.at).map((l) => l.at) : [];
  const J = an ? null : Array.from({ length: new Date(Number(p.slice(0, 4)), Number(p.slice(5)), 0).getDate() }, (_, i) => { const j = `${p}-${deuxChiffres(i + 1)}`; return { j, v: V ? V.filter((l) => jourVente(l.ts) === j).reduce((q, l) => q + Math.round(l.eur * 100), 0) : null, r: rj !== undefined ? (rj ? (rj[j] || [0])[0] : null) : ligne && ligne.recuJours ? Math.round((Number(ligne.recuJours[j]) || 0) * 100) : null, futur: j > jourVente(maintenant) }; });
  return { periode: p, vendu: V && !v0 ? { v: V.reduce((q, l) => q + Math.round(l.eur * 100), 0) / 100, n: V.length, L: V.slice().sort((a, b) => b.ts - a.ts) } : null,
    recu: r == null ? null : { v: r, n: recuSeul ? recuSeul.n : an ? A.n : x ? Number(x.n) || 0 : 0, partiel: an ? !!(A && A.partiel) : !!(ligne && ligne.aDater && ligne.aDater.parMois && ligne.aDater.parMois[p]) },
    attente: t && t.attente != null ? { v: t.attente } : null, dispo: t && t.dispo != null ? { v: t.dispo } : null, pm: t ? { lus: t.lus, sur: t.sur, at: ats.length ? Math.min(...ats) : null, L: P.lignes.filter((l) => !l.exclu && !l.jamais) } : null, jours: J };
}
const ligneDe = (m) => (m.vinted_urssaf_mois && Array.isArray(m.vinted_urssaf_mois.mois) ? m.vinted_urssaf_mois : null);
const benefDe = (m) => (m.vrm_benefice_jours && m.vrm_benefice_jours.jours ? m.vrm_benefice_jours : null);

export function modeleCompta({ main, pub, ext, maintenant = Date.now(), annee = null } = {}) {
  const m = preparer({ main, pub, ext }), now = new Date(maintenant), ligne = ligneDe(m);
  const regime = regimeFiscal(), rythmeBrut = m.vinted_urssaf_freq, rythme = rythmeBrut === 'mensuel' || rythmeBrut === 'trimestriel' ? rythmeBrut : null;
  const declare = m.vrm_urssaf_declare && typeof m.vrm_urssaf_declare === 'object' && !Array.isArray(m.vrm_urssaf_declare) ? m.vrm_urssaf_declare : {};
  const pc = pub && pub.pc ? pub.pc : {}, an = Number(annee) || now.getFullYear(), micro = urssafConcerne(regime);
  const precompte = precomptePour({ ligne, types: pc.types, typesVinted: pc.typesVinted, releve: lireReleve(m.vrm_urssaf_precompte || null), reglage: m[CLE_RETENUES] || null, taux: tauxUrssaf });
  const prev = previsionUrssaf({ regime, rythme, now, ligne, declare, taux: tauxUrssaf, regle: REGLE, precompte });
  const suivi = micro && rythme ? suiviUrssaf({ freq: rythme, now, declare, ligne, taux: tauxUrssaf, precompte }) : null;
  const ad = ligne && ligne.aDater ? ligne.aDater : null, courant = `${now.getFullYear()}-${deuxChiffres(now.getMonth() + 1)}`;
  const min = !!(ligne && ((ligne.nonComptees && Number(ligne.nonComptees.n) > 0) || Object.values(ligne.sources || {}).some((x) => x === 'pasSu')));
  const mois = (y) => Array.from({ length: 12 }, (_, i) => {
    const ym = `${y}-${deuxChiffres(i + 1)}`, x = ligne ? ligne.mois.find((q) => q && q.ym === ym) : null, futur = ym > courant;
    const nAd = ad && ad.parMois ? Number(ad.parMois[ym]) || 0 : 0, partiel = !futur && (min || nAd > 0 || ym === courant), ca = x ? nombre(x.ca) : null;
    return { ym, futur, courant: ym === courant, n: x ? Number(x.n) || 0 : ca == null && partiel ? null : futur ? null : ligne ? 0 : null,
      ca: ca != null && !(partiel && !(ca > 0)) ? ca : futur || !ligne || partiel ? null : 0, partiel, aDater: nAd, declare: moisDeclare(declare, ym), cotis: micro && ca != null ? aPayerUrssaf(ca, tauxUrssaf(ym)) : null };
  });
  const tot = caAnnee(ligne, an), totAvant = caAnnee(ligne, an - 1);
  const B = benefDe(m), enCours = an === now.getFullYear();
  const pubV = joursAuVersement(B);
  const bAn = !pubV ? null : enCours ? beneficeDe({ pub: B, compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, 'annee')
    : beneficePeriode({ jours: pubV.jours, comptes: pubV.comptes, sansMois: pubV.sansMois, compta: m.vrm_compta || null, ligneUrssaf: ligne, taux: tauxUrssaf(`${an}-12`), periode: 'annee', maintenant: fin23(an), toutes: Number(pubV.v) >= 2, urssaf: micro });
  const J = regime === 'micro' ? jaugeSeuils({ ligne, now, activite: m.vrm_micro_options && m.vrm_micro_options.activite === 'services' ? 'services' : 'vente', debut: m.vrm_debut_activite || null }) : null;
  const D = dac7ParPlateforme({ ligne, annee: now.getFullYear() });
  const cadences = ligneDatesVersement(ad ? { ...ad, total: ad.datees && Number.isInteger(ad.datees.n) ? ad.datees.n + Number(ad.n) : undefined } : null);
  // LES COTISATIONS DE L'ANNÉE, sur la base du « Reçu » : les mois à leur taux, les ventes sans mois au taux de fin d'année.
  const cot = micro ? cotisationsAnnee({ ligne, annee: an, taux: tauxUrssaf, payer: aPayerUrssaf }) : null;
  // LES DÉPENSES DE L'ANNÉE PAR TYPE : les morceaux de `comptaChargesAnnee`, dont la somme est la ligne « Dépenses » de la cascade.
  const ch = m.vrm_compta && an <= now.getFullYear() ? comptaChargesAnnee(m.vrm_compta, an, maintenant) : null, dep = new Map(), aj = (k, v) => { if (v > 0) dep.set(k, Math.round(((dep.get(k) || 0) + v) * 100) / 100); };
  if (ch) { for (const x of ch.depLignes) aj('=' + (String(x.cat || '').trim() || '?'), Number(x.montant) || 0); aj('packs', ch.packTotal); aj('abos', ch.aboTotal); aj('fixes', ch.fixesTotal); aj('ebay', ch.ebayTotal); }
  const at = ligne ? (typeof ligne.at === 'number' ? ligne.at : Date.parse(ligne.at || '') || null) : null;
  return { lu: !!ligne, at, annee: an, annees: ligne ? [...new Set([now.getFullYear(), ...ligne.mois.map((x) => Number(String(x && x.ym).slice(0, 4)))])].filter((y) => y > 2000).sort((a, b) => b - a) : [now.getFullYear()],
    regime, rythme, micro, taux: micro ? tauxUrssaf() : null, prevision: prev, suivi, mois: mois(an), avant: ligne && ligne.mois.some((x) => x && String(x.ym).startsWith(String(an - 1))) ? mois(an - 1) : null,
    total: tot, totalAvant: totAvant && totAvant.mois ? totAvant : null, cotis: cot, cascade: cascadeDe(bAn, tot ? { ca: tot.ca, n: tot.n, cotis: cot ? cot.total : null } : null), cascadeRaison: !B ? 'publication' : !pubV ? 'versements' : '',
    depenses: ch ? { total: Math.round(ch.total * 100) / 100, L: [...dep].map(([k, v]) => ({ k, v })).sort((x, y) => y.v - x.v) } : null,
    seuils: J, dac7: D ? { ventes: DAC7.ventes, centimes: DAC7.centimes, L: D.plateformes } : null, aDater: ad && Number(ad.n) > 0 ? { n: Number(ad.n), ca: nombre(ad.ca), ligne: cadences } : null,
    // Les ventes de l'année sans mois connu (comptées dans l'année) et celles qui peuvent être de cette année (jamais comptées).
    sansMois: tot && tot.aDaterSur ? tot.aDaterSur : null, peut: tot && tot.peut ? tot.peut : null };
}

// UN MOIS : ses ventes (la ligne `vrm_gestion`, les lignes mêmes de `ventesDeclarables`), sa cascade, ses cotisations.
export function modeleMois({ main, pub, ext, ym, maintenant = Date.now() } = {}) {
  const m = preparer({ main, pub, ext }), ligne = ligneDe(m), regime = regimeFiscal(), x = ligne ? ligne.mois.find((q) => q && q.ym === ym) : null;
  const decl = declDuMois(pub, ym), livre = decl ? livreDesRecettes(entreeLivre(pub, decl, ym)) : null;
  const B = benefDe(m) ? beneficeDuMoisPub({ pub: benefDe(m), compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, ym, finDuMois(ym) > maintenant ? maintenant : null) : null;
  const d = m.vrm_urssaf_declare && moisDeclare(m.vrm_urssaf_declare, ym) ? m.vrm_urssaf_declare[ym] : null;
  const somme = livre ? livre.total : null;
  return { ym, ca: x ? nombre(x.ca) : null, n: x ? Number(x.n) || 0 : null, cotis: urssafConcerne(regime) && x && nombre(x.ca) != null ? aPayerUrssaf(nombre(x.ca), tauxUrssaf(ym)) : null, cascade: cascadeDe(B, x && nombre(x.ca) != null ? { ca: nombre(x.ca), n: Number(x.n) || 0, cotis: urssafConcerne(regime) ? aPayerUrssaf(nombre(x.ca), tauxUrssaf(ym)) : null } : null),
    declare: d ? { ca: d.ca, montant: d.montant == null ? null : d.montant, at: d.at || null } : null,
    ventes: livre ? donneesExportComptable({ ...entreeExport(m, pub, ligne, regime, livre, ym, maintenant), periode: ym }).ventes : null, somme,
    // Le détail et le total publié parlent-ils des mêmes ventes ? Sinon rien n'est noté « déclaré » depuis le panneau.
    coherent: somme != null && x && nombre(x.ca) != null ? Math.round(somme * 100) === Math.round(Number(x.ca) * 100) : false };
}
const entreeLivre = (pub, decl, periode) => { const R = new Map(); for (const ym of bornesPeriode(periode).yms) for (const l of relevesDuMois(pub, ym) || []) R.set(l[0] === 'Vinted' ? 'vinted:' + l[2] : String(l[2]), l);
  return { decl, periode, numDe: (id) => { const r = R.get(id); return (r && r[8]) || ''; }, compteDe: (id) => { const r = R.get(id); return (r && r[1]) || (decl.comptes && decl.comptes[id]) || ''; } }; };
const entreeExport = (m, pub, ligne, regime, livre, periode, maintenant) => ({ recettes: livre, ligne, regime, taux: tauxUrssaf(), montantPeriode: montantPeriodeUrssaf, aPayer: aPayerUrssaf, libelleRegime: (r) => (r == null ? '' : { micro: 'Micro-entrepreneur', particulier: 'Particulier', societe: 'Société', marge: 'Régime de la marge' }[r] || String(r)), maintenant,
  compta: m.vrm_compta || null, releve: bornesPeriode(periode).yms.flatMap((ym) => relevesDuMois(pub, ym) || []) });

// L'EXPORT : le fichier « ventes » que l'app donne au comptable (une ligne par vente), sur les mêmes règles.
export function exporter({ main, pub, ext, periode, maintenant = Date.now() } = {}) {
  const m = preparer({ main, pub, ext }), ligne = ligneDe(m), b = bornesPeriode(periode); if (!b) return null;
  const L = b.yms.map((ym) => declDuMois(pub, ym)); if (L.some((x) => !x)) return null;
  const decl = { lignes: L.flatMap((x) => x.lignes), aDater: [], ecartees: [], comptes: Object.assign({}, ...L.map((x) => x.comptes)) };
  const livre = livreDesRecettes(entreeLivre(pub, decl, periode)), d = donneesExportComptable({ ...entreeExport(m, pub, ligne, regimeFiscal(), livre, periode, maintenant), periode });
  return { nom: nomFichierImport(periode), csv: csvImportComptable(d), n: d.nVentes, complet: { nom: nomFichierExport(periode, 'csv'), csv: csvExportComptable(d) } };
}

// « J'AI DÉCLARÉ » : ce que l'app note pour un mois (src/ecrans/Comptabilite.jsx `declarerMois`), sur SON clic. Refusé quand la lecture
// n'est pas complète : un oubli noté comme déclaré serait payé deux fois.
export function noterDeclares({ main, pub, ext, mois, maintenant = Date.now() } = {}) {
  const m = preparer({ main, pub, ext }), ligne = ligneDe(m), out = {};
  if (!ligne) return { ok: false, code: 'pas-lu' };
  if (Object.values(ligne.sources || {}).some((x) => x === 'pasSu')) return { ok: false, code: 'incomplet' };
  for (const ym of mois) {
    if (moisDeclare(m.vrm_urssaf_declare, ym)) continue;
    const fin = finDuMois(ym) + 1, at = typeof ligne.at === 'number' ? ligne.at : Date.parse(ligne.at || '');
    if (!(maintenant >= fin)) return { ok: false, code: 'pas-fini' };
    if (!(at >= fin)) return { ok: false, code: 'vieux' };
    const x = modeleMois({ main, pub, ext, ym, maintenant }), vide = !ligne.mois.some((q) => q && q.ym === ym);
    if (!vide && !x.coherent) return { ok: false, code: 'detail' };
    const D = declDuMois(pub, ym), ids = vide ? [] : D.lignes.map((l) => String(l.id));
    out[ym] = { ids, n: ids.length, ca: vide ? 0 : Math.round(x.ca * 100) / 100, montant: null, paye: null, regle: 'versement', at: maintenant };
  }
  const pcpDe = precomptePour({ ligne, types: pub && pub.pc ? pub.pc.types : undefined, typesVinted: pub && pub.pc ? pub.pc.typesVinted : undefined, releve: lireReleve(m.vrm_urssaf_precompte || null), reglage: m[CLE_RETENUES] || null, taux: tauxUrssaf }), pcp = pcpDe(Object.keys(out));
  // (31 déc., cotisations 2027) Tout est su ⇒ la déclaration garde le reste, mois par mois, comme l'app ; un compte « à vérifier » ⇒ refusé.
  if (pcp && pcp.concerne) {
    if (pcp.etat !== 'lu') return { ok: false, code: 'precompte' };
    for (const ym of Object.keys(out)) { const p = precompteDeDeclaration(pcpDe([ym])); if (p) out[ym].precompte = p; }
  }
  return { ok: true, declare: out };
}


// ── STATISTIQUES : les calculs de l'app (src/graphes/calculs.js), sur les lignes publiées. `P` : { type:'mois'|'annee'|'tout', annee, mois }. ──
export function modeleStats({ s, P, site = '', main = null, ext = null, pub = null, maintenant = Date.now() } = {}) {
  const T = ventesDeStats(s); if (!T) return null;
  const V = K.ventesValides(T, site), b = K.bornesG(P, V, maintenant), L = K.dansG(V, b), A = L.map((l) => ({ ...l }));
  const ch = K.chaleur(L);
  const Y = K.annees(V, maintenant), an = P.type === 'tout' ? Y[Y.length - 1] : P.type === 'plage' ? new Date(b.a - 1).getFullYear() : P.annee, som = K.somme(L), pr = K.prixClasses(L), dl = K.delaisClasses(A), cas = K.cascade(A);
  const TP = Array.isArray(s.top) ? s.top.filter((t) => t[0] >= b.de && t[0] < b.a && (!site || t[5] === site)) : null, D = delaisPar(L, (a) => a.marque), vues = L.map((l) => l.vues).filter((x) => x != null).sort((x, y) => x - y);
  // Les acheteurs LUS sur la transaction (un rang, jamais leur nom) : combien ont acheté plus d'une fois sur la période.
  const parAch = new Map(); for (const l of L) if (l.acheteur != null) parAch.set(l.acheteur, (parAch.get(l.acheteur) || 0) + 1);
  const fois = [...parAch.values()], ymsP = moisDeBornes(b, maintenant), off = s.off ? ymsP.map((ym) => s.off[ym]).filter(Boolean) : [], so = (i) => off.reduce((t, x) => t + (Number(x[i]) || 0), 0);
  // Le bénéfice et les annulations, mois par mois : les publications de l'app (tous sites, daté au versement ; annulées : Vinted).
  const m = main ? preparer({ main, pub, ext }) : null, ligne = m ? ligneDe(m) : null, regime = m ? regimeFiscal() : null, ann = m && benefDe(m) ? m.vrm_benefice_jours.annulees || null : null;
  // (2 janv. 2027) UN compte (`s.seul`) : le bénéfice BRUT de chaque mois, sur SES ventes à l'achat et aux frais connus ; les annulations ne sont pas publiées par compte.
  const benef = s.seul ? ymsP.map((ym) => { const k = K.cascade(A.filter((l) => jourVente(l.ts).slice(0, 7) === ym)); return { ym, v: k && k.k ? k.reste / 100 : null, k: k ? k.k : 0, n: k ? k.n : 0 }; }) : m && benefDe(m) && !site ? ymsP.map((ym) => { const B = beneficeDuMoisPub({ pub: benefDe(m), compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, ym, finDuMois(ym) > maintenant ? maintenant : null); return { ym, v: B ? (B.netFinal != null ? B.netFinal : B.netConnu) : null, k: B ? B.nCout : 0, n: B ? B.n : 0 }; }) : null;
  return { n: som.n, c: som.c, b, sites: s.d.site.slice(), periode: P, precedente: K.voisine(P, -1, V, maintenant), suivante: K.voisine(P, 1, V, maintenant), annees: Y, depuis: K.premiereVente(V),
    cumul: V.length ? K.cumul(V, P, maintenant) : null, colonnes: V.length ? K.colonnesPeriode(V, P, maintenant) : null, comparer: an ? K.comparerAnnees(V, an, maintenant) : null,
    heures: ch ? { n: ch.n, sansHeure: ch.sansHeure, C: Array.from({ length: 8 }, (_, k) => ch.grille.reduce((t, l) => t + l[k], 0)) } : null, semaine: K.semaineVentes(L).jours.map((x) => x.n), prix: pr, delai: dl, marque: K.rangs(A, (a) => a.marque, 5), fichesMarque: (K.rangs(A, (a) => a.marque, 5) || { L: [] }).L.map((g) => K.chiffresMarque(A, A, g.k)), categorie: K.rangs(A, (a) => a.cat, 5), taille: K.rangs(A, (a) => a.taille, 6), pays: K.rangs(A, (a) => a.pays, 5),
    comptes: K.parts(L, (l) => (l.compte ? l.plateforme + '|' + l.compte : ''), 6), cascade: cas,
    top: TP ? triTop(TP) : null, topMarge: TP ? triMarge(TP) : null, points: s.pts || null, transporteurs: s.tr || null, envoi: s.env || null,
    margeMarque: K.margeParMarque(A, 6), margeAchat: K.margeParAchat(A), delaiMarque: D ? D.groupes.filter((g) => g.k && g.mediane != null && g.nDelai >= 3).sort((x, y) => x.mediane - y.mediane).slice(0, 6) : [], favoris: favorisEtVente(L), vues: vues.length ? { n: vues.length, mediane: vues.length % 2 ? vues[(vues.length - 1) / 2] : (vues[vues.length / 2 - 1] + vues[vues.length / 2]) / 2 } : null,
    acheteurs: { lus: fois.reduce((x, y) => x + y, 0), gens: fois.length, reviennent: fois.filter((x) => x > 1).length, C: [1, 2, 3, 4].map((n) => fois.filter((x) => (n === 4 ? x >= 4 : x === n)).length) },
    offres: off.length ? { recues: so(0), acceptees: so(1), parOffre: so(2), cout: so(3) } : null,
    benefice: benef, annulations: !s.seul && ann && (!site || site === 'Vinted') ? ymsP.map((ym) => ({ ym, n: Array.isArray(ann[ym]) ? Number(ann[ym][0]) || 0 : 0 })) : null };
}
// Les mois civils d'une période, jusqu'au mois en cours (24 au plus).
const moisDeBornes = (b, maintenant) => { const out = []; for (let d = new Date(b.de); d.getTime() < b.a && d.getTime() <= maintenant; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(`${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}`); return out.slice(-24); };
export const echelle = K.gradues;
export { cleMois, siteDe } from './publication.js';
// (28 déc.) les dessins du panneau : la courbe à points et le camembert, les mêmes que l'app (src/graphes/lignePoints.js).
export { svgPoints, svgAnneau, sommePoints } from '../graphes/lignePoints.js';
export { serieCases, partsDeRangs, plageDe, RACCOURCIS_DATES } from '../graphes/calculs.js';

// ── (31 déc., stats-simples) « TOUS TES COMPTES » : la règle de l'app (`coupDoeil`) sur ce que l'app a publié (`vrm_gestion.cg`), à la période
//    de la barre du panneau (`bornesG`, la même que les Statistiques ; « Depuis le début » = tout ce que la publication porte). Pas publié ⇒ null.
export function coupDoeilPanneau({ cg, P, maintenant = Date.now() } = {}) {
  if (!cg || typeof cg !== 'object') return null;
  const b = !P || P.type === 'tout' ? { de: 0, a: maintenant + 864e5 } : K.bornesG(P, [], maintenant);
  if (!b || !Number.isFinite(b.de) || !Number.isFinite(b.a)) return null;
  return { ...coupDoeil({ achats: cg.achats || null, retirer: cg.retirer || null, aVenir: cg.aVenir || null, stock: cg.stock || null, de: b.de, a: b.a, comptes: cg.comptes || [] }), at: Number(cg.at) || null };
}
