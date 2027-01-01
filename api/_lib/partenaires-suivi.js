// ═══════════════════════════════════════════════════════════════════════════
// LES CRÉATEURS PARTENAIRES — LA RÈGLE DU SUIVI, DE L'ACCÈS ET DU VERSEMENT (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Décisions de Julien du 22 déc. (au téléphone, puis « Ouais » écrit ; puis écrites) :
//   1. Les créateurs (YouTube, TikTok…) : Julien les démarche ; un geste dans l'Administration crée le partenaire,
//      son lien et son code ; le créateur a un ACCÈS VRM GRATUIT (tout, comme « Toutes les plateformes »), décidé par
//      le serveur (et par la base : `vrm_acces_pour`, migration 069).
//   2. LA RÈGLE DU PREMIER MOIS : si, à l'échéance (création + `partenaire_acces_mois`, 1 mois par défaut), AUCUN
//      abonné PAYANT n'est venu par son code — même règle de facture payée que la commission (pas l'essai, pas une
//      facture remboursée ou en litige) — l'accès se ferme seul et le code passe en pause. Prévenu 7 jours avant, puis
//      le jour même. Ses clients restent à lui ; ce qu'il a gagné reste dû. Julien rouvre d'un geste.
//   3. LE VERSEMENT AUTOMATIQUE : dès que le DÛ atteint le seuil (`partenaire_seuil_versement`, 50 € par défaut),
//      Stripe Connect (compte Express, transfert depuis le solde de la plateforme) — SEULEMENT si Julien a allumé
//      `partenaire_versement_auto` (ÉTEINT par défaut) et que le compte Express est prêt. Une clé d'idempotence par
//      versement ; un versement « en suspens » (préparé sans réponse, refusé) bloque tout nouveau versement auto de ce
//      bénéficiaire jusqu'au geste de Julien : RIEN n'est retenté en boucle.
//   4. LES PARTENAIRES INTERNES (les codes de Julien, un par réseau ou langue) : même suivi, commission 0, aucun
//      versement, aucun accès gratuit, aucune règle du premier mois.
//   5. Le suivi « hyper détaillé » : une ligne par abonné, ANONYME (« Abonné n° 7 ») — jamais un nom, un e-mail, un
//      pseudo, un identifiant. Chaque chiffre vient des commissions rangées (la même règle que la commission).
// Ce fichier ne lit RIEN et n'écrit RIEN : des fonctions pures, exécutées par les audits (audit-partenaires-createurs).
// Trois états partout : une valeur lue · `null` pas su (l'écran dit « — ») · jamais un 0 pour « pas su ».
// ═══════════════════════════════════════════════════════════════════════════
import { champCsv } from './cellule-csv.js';
import { commissionNette, etatCommission, moisParis, RE_MOIS, typePartenaire } from './partenaires-regle.js';
import { REGLAGES_AFFILIATION } from './affiliation-reglages.js';

const JOUR_MS = 86400000;

// ── LES RÉGLAGES DU PROPRIÉTAIRE ────────────────────────────────────────────
export const CLE_ACCES_MOIS = 'partenaire_acces_mois';
export const ACCES_MOIS_DEFAUT = REGLAGES_AFFILIATION.accesGratuitMois;   // (23 déc.) affiliation-reglages.js
export const ACCES_MOIS_MAX = 12;
export function moisAccesDe(v) {
  const t = String(v == null ? '' : v).trim();
  if (!/^\d{1,2}$/.test(t)) return ACCES_MOIS_DEFAUT;
  const n = Number(t);
  return n >= 1 && n <= ACCES_MOIS_MAX ? n : ACCES_MOIS_DEFAUT;
}
export const CLE_SEUIL = 'partenaire_seuil_versement';
export const SEUIL_DEFAUT_CENTIMES = REGLAGES_AFFILIATION.seuilVersementCentimes;   // (23 déc.) affiliation-reglages.js
export function seuilDe(v) {
  const t = String(v == null ? '' : v).trim();
  if (!/^\d{1,7}$/.test(t)) return SEUIL_DEFAUT_CENTIMES;
  const n = Number(t);
  return n >= 1000 && n <= 1000000 ? n : SEUIL_DEFAUT_CENTIMES;
}
// L'interrupteur du versement automatique : ALLUMÉ seulement si la valeur est exactement '1'. Absent, vide, illisible ⇒ éteint.
export const CLE_VERSEMENT_AUTO = 'partenaire_versement_auto';
export const versementAutoAllume = (v) => String(v == null ? '' : v).trim() === '1';
export const PREVENIR_JOURS = 7;
// La version des conditions partenaires (public/legal/partenaires.html porte la même, `audit-partenaires-createurs`).
export const CONDITIONS_VERSION = '2026-12-23';   // (23 déc.) affiliation : 30 jours, premier lien, paliers, virement mensuel sur IBAN, accès à l'offre complète

// Ajoute `n` mois civils (UTC) ; le jour est ramené au dernier du mois si besoin (31 janv. + 1 mois = 28/29 févr.).
export function ajouterMois(ms, n) {
  if (!Number.isFinite(ms) || !Number.isInteger(n)) return NaN;
  const d = new Date(ms);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  const dernier = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), dernier), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
}

// Une commission qui PROUVE un abonné payant : rangée, pas annulée (ni remboursée en entier, ni litige), nette > 0.
export const commissionPayante = (c) => !!c && !c.annulee_le && Number(c.facture_centimes) > 0
  && (Number(c.rembourse_centimes) || 0) < Number(c.facture_centimes) && Number.isFinite(Date.parse(c.paye_le || ''));

// ── L'ACCÈS GRATUIT D'UN CRÉATEUR ───────────────────────────────────────────
// `p` : { id, type, acces_echeance, acces_ferme_le, acces_raison, acces_compte, pause_le } ; `commissions` : les SIENNES.
// Rend { etat, echeance, joursRestants, prevenir, qualifie, raison } :
//   'interne'  un code interne (aucun accès à gérer) ;
//   'aucun'    pas d'accès gratuit (partenaire d'avant le 22 déc., jamais ouvert) ;
//   'ouvert'   avant l'échéance, aucun payant encore ; `prevenir` = 'j7' dans les 7 derniers jours ;
//   'confirme' un abonné payant est venu AVANT l'échéance : l'accès reste ouvert ;
//   'a-fermer' échéance passée, aucun payant : la base ne donne déjà plus l'accès, le passage du matin le ferme ;
//   'ferme'    fermé (par la règle ou par Julien).
// ⚠️ La MÊME condition vit dans la base (`vrm_partenaire_acces`, migration 069) : un payant compte s'il a payé AVANT
//    l'échéance et que sa commission n'est pas annulée. `audit-partenaires-createurs` les exécute toutes deux.
export function etatAcces(p, commissions = [], maintenant = Date.now()) {
  if (!p) return { etat: 'aucun', echeance: null, joursRestants: null, prevenir: null, qualifie: false, raison: null };
  if (typePartenaire(p) === 'interne') return { etat: 'interne', echeance: null, joursRestants: null, prevenir: null, qualifie: false, raison: null };
  const ech = Date.parse(p.acces_echeance || '');
  if (!Number.isFinite(ech)) return { etat: 'aucun', echeance: null, joursRestants: null, prevenir: null, qualifie: false, raison: null };
  const echeance = new Date(ech).toISOString();
  // (23 déc.) « Au moins 1 client payant » : le nombre est un réglage (affiliation-reglages.js, `createurMinClients`) ;
  // des CLIENTS distincts (pas des factures), chacun payé, non remboursé, avant l'échéance.
  const clients = new Set((Array.isArray(commissions) ? commissions : []).filter((c) => c && String(c.partenaire) === String(p.id)
    && commissionPayante(c) && commissionNette(c) > 0 && Date.parse(c.paye_le) < ech).map((c) => String(c.filleul || c.facture)));
  const qualifie = clients.size >= REGLAGES_AFFILIATION.createurMinClients;
  if (p.acces_ferme_le) return { etat: 'ferme', echeance, joursRestants: null, prevenir: null, qualifie, raison: p.acces_raison === 'proprietaire' ? 'proprietaire' : 'premier-mois' };
  if (qualifie) return { etat: 'confirme', echeance, joursRestants: null, prevenir: null, qualifie, raison: null };
  if (maintenant < ech) {
    const j = Math.ceil((ech - maintenant) / JOUR_MS);
    return { etat: 'ouvert', echeance, joursRestants: j, prevenir: j <= PREVENIR_JOURS ? 'j7' : null, qualifie, raison: null, clients: clients.size, clientsMin: REGLAGES_AFFILIATION.createurMinClients };
  }
  return { etat: 'a-fermer', echeance, joursRestants: 0, prevenir: 'j0', qualifie, raison: 'premier-mois' };
}

// LE PASSAGE DU MATIN, pour UN créateur : ce qu'il faut écrire et dire. Rend
//   { fermer: true } (échéance passée sans payant : fermer l'accès + pause du code + prévenir « aujourd'hui »)
//   { prevenir: 'j7' } (une fois, dans les 7 derniers jours) · { rien: raison }.
export function decisionPassageAcces(p, commissions = [], maintenant = Date.now()) {
  const a = etatAcces(p, commissions, maintenant);
  if (a.etat === 'a-fermer') return { fermer: true, prevenir: p.prevenu_j0_le ? null : 'j0' };
  if (a.etat === 'ouvert' && a.prevenir === 'j7' && !p.prevenu_j7_le) return { prevenir: 'j7' };
  return { rien: a.etat };
}
// Les phrases sobres (le texte du créateur ; le même que sa page) — rendues par la clé, traduites par l'écran.
export const PHRASES_PREVENIR = Object.freeze({
  j7: 'Ton accès VRM offert se ferme le {date} si aucun abonné payant n’est venu par ton code d’ici là.',
  j0: 'Ton accès VRM offert est fermé aujourd’hui : aucun abonné payant n’est venu par ton code. Ce que tu as gagné reste dû.',
});

// ── LES VERSEMENTS AFFECTÉS AUX COMMISSIONS (par mois, dans l'ordre des paiements) ──
// Un versement (noté par Julien ou envoyé par Connect) vaut pour SON mois ; il couvre les commissions dues de ce mois
// dans l'ordre de leur paiement. Rend Map facture → { verseCentimes, verseLe } (verseLe : le jour du versement qui la
// solde ; null si pas soldée).
export function affecterVersements(commissions = [], versements = [], maintenant = Date.now()) {
  const out = new Map();
  const parMois = new Map();
  for (const v of versements) {
    if (!v || !RE_MOIS.test(String(v.mois || ''))) continue;
    if (!parMois.has(v.mois)) parMois.set(v.mois, []);
    parMois.get(v.mois).push({ reste: Number(v.montant_centimes) || 0, le: String(v.verse_le || '').slice(0, 10) || null });
  }
  for (const l of parMois.values()) l.sort((a, b) => String(a.le).localeCompare(String(b.le)));
  const tri = [...commissions].filter((c) => c && c.facture).sort((a, b) => String(a.paye_le).localeCompare(String(b.paye_le)) || String(a.facture).localeCompare(String(b.facture)));
  for (const c of tri) {
    const n = commissionNette(c);
    const e = etatCommission(c, maintenant);
    if (e !== 'due' || n <= 0) { out.set(c.facture, { verseCentimes: 0, verseLe: null }); continue; }
    const pool = parMois.get(c.mois) || [];
    let manque = n, couvert = 0, le = null;
    for (const v of pool) {
      if (manque <= 0) break;
      if (v.reste <= 0) continue;
      const pris = Math.min(v.reste, manque);
      v.reste -= pris; manque -= pris; couvert += pris;
      if (manque === 0) le = v.le;
    }
    out.set(c.facture, { verseCentimes: couvert, verseLe: manque === 0 ? le : null });
  }
  return out;
}

// L'état d'UNE commission pour la page : 'annulee' · 'attente' (pas encore due) · 'due' · 'partielle' (en partie
// versée) · 'versee'.
export function etatDetaille(c, aff, maintenant = Date.now()) {
  const e = etatCommission(c, maintenant);
  if (e !== 'due') return e;
  const n = commissionNette(c);
  if (n <= 0) return 'annulee';
  const a = aff && aff.get(c.facture);
  if (a && a.verseCentimes >= n) return 'versee';
  if (a && a.verseCentimes > 0) return 'partielle';
  return 'due';
}

// ── L'ÉTAT D'UN ABONNÉ (des faits, jamais un nom) ──────────────────────────
// `ab` : sa ligne `abonnements` { statut, plan, fin_periode, annule_fin_periode } · null (aucune) · undefined (pas su).
// `essai` : sa ligne `essais_sans_carte` { debut, fin } · null · undefined (pas su).
// `coms` : SES commissions. Rend { etat, joursEssai, fin } ; `etat` null = pas su.
//   'inscrit' (rattaché, jamais abonné) · 'essai' · 'payant' · 'echec' (paiement échoué) · 'resilie' (fin le …) ·
//   'rembourse' (sa dernière facture rendue en entier) · 'litige'.
export function etatAbonne({ ab, essai, coms = [], maintenant = Date.now() }) {
  const derniere = [...coms].filter(Boolean).sort((a, b) => String(b.paye_le).localeCompare(String(a.paye_le)))[0] || null;
  if (derniere && derniere.annulee_le && derniere.annulee_raison !== 'soi-meme') return { etat: derniere.annulee_raison === 'litige' ? 'litige' : 'rembourse', joursEssai: null, fin: null };
  if (ab === undefined) return { etat: null, joursEssai: null, fin: null };
  const fin = ab && Number.isFinite(Date.parse(ab.fin_periode || '')) ? new Date(Date.parse(ab.fin_periode)).toISOString() : null;
  const st = ab ? String(ab.statut || '') : '';
  const jours = (f) => { const t = Date.parse(f || ''); return Number.isFinite(t) ? Math.max(0, Math.ceil((t - maintenant) / JOUR_MS)) : null; };
  if (st === 'trialing') return { etat: 'essai', joursEssai: jours(fin), fin };
  if (st === 'past_due' || st === 'unpaid') return { etat: 'echec', joursEssai: null, fin };
  if (st === 'active') return ab.annule_fin_periode ? { etat: 'resilie', joursEssai: null, fin } : { etat: 'payant', joursEssai: null, fin };
  const d = essai ? Date.parse(essai.debut || '') : NaN, f = essai ? Date.parse(essai.fin || '') : NaN;
  if (Number.isFinite(d) && Number.isFinite(f) && d <= maintenant && maintenant < f) return { etat: 'essai', joursEssai: jours(essai.fin), fin: new Date(f).toISOString() };
  if (st) return { etat: 'resilie', joursEssai: null, fin };
  if (essai === undefined && !coms.length) return { etat: null, joursEssai: null, fin: null };
  return { etat: coms.length ? 'resilie' : 'inscrit', joursEssai: null, fin };
}

// Les mois payés : Σ (12 par facture annuelle, 1 par facture mensuelle) des commissions payantes ; un intervalle pas
// su ⇒ null (« — »), jamais deviné.
export function moisPayes(coms = []) {
  let n = 0;
  for (const c of coms) {
    if (!commissionPayante(c)) continue;
    if (c.intervalle === 'year') n += 12; else if (c.intervalle === 'month') n += 1; else return null;
  }
  return n;
}

// ── LA PAGE DU PARTENAIRE : LE SUIVI DÉTAILLÉ ───────────────────────────────
// Entrées (toutes lues par le serveur) :
//   partenaire  { id, type, cree, acces_* } ;
//   filleuls    [{ filleul, inscrit }] (ses rattachements) ;
//   commissions [lignes de partenaire_commissions] (les siennes) ;
//   versements  [{ mois, montant_centimes, verse_le }] ;
//   abonnements Map filleul → ligne | null · null (pas lu) ;
//   essais      Map filleul → ligne | null · null (pas lu) ;
//   clics       [{ jour, n }] · null (pas mesuré / pas lu) ;
//   seuilCentimes, maintenant.
// Les filleuls ne sortent JAMAIS : un rang (« Abonné n° 3 »), dans l'ordre d'arrivée.
export function suiviPartenaire({ partenaire, filleuls = [], commissions = [], versements = [], abonnements = null, essais = null, clics = null, seuilCentimes = SEUIL_DEFAUT_CENTIMES, maintenant = Date.now() }) {
  const interne = typePartenaire(partenaire) === 'interne';
  const aff = affecterVersements(commissions, versements, maintenant);
  const parFilleul = new Map();
  for (const c of commissions) { if (!c) continue; const k = String(c.filleul || ''); if (!parFilleul.has(k)) parFilleul.set(k, []); parFilleul.get(k).push(c); }
  // L'ordre d'arrivée : les rattachements, puis (comptes supprimés depuis) les filleuls qui n'ont plus de ligne.
  const ordre = [...filleuls].filter((f) => f && f.filleul).sort((a, b) => String(a.inscrit).localeCompare(String(b.inscrit)) || String(a.filleul).localeCompare(String(b.filleul)));
  const vus = new Set(ordre.map((f) => String(f.filleul)));
  const orphelins = [...parFilleul.keys()].filter((k) => !vus.has(k)).sort();
  const lignes = [...ordre.map((f) => ({ id: String(f.filleul), inscrit: f.inscrit || null })), ...orphelins.map((k) => ({ id: k, inscrit: null }))];
  let essaisN = 0, essaisPayants = 0, payants = 0, resilies = 0, essaisSus = essais instanceof Map && abonnements instanceof Map;
  const abonnes = lignes.map((l, i) => {
    const coms = (parFilleul.get(l.id) || []).sort((a, b) => String(a.paye_le).localeCompare(String(b.paye_le)));
    const ab = abonnements instanceof Map ? (abonnements.has(l.id) ? abonnements.get(l.id) : null) : undefined;
    const es = essais instanceof Map ? (essais.has(l.id) ? essais.get(l.id) : null) : undefined;
    const e = etatAbonne({ ab, essai: es, coms, maintenant });
    const aPaye = coms.some(commissionPayante);
    const aEssaye = !!es || (ab && String(ab.statut) === 'trialing');
    if (aEssaye) { essaisN++; if (aPaye) essaisPayants++; }
    if (e.etat === 'payant') payants++;
    if (e.etat === 'resilie') resilies++;
    const derniere = coms[coms.length - 1] || null;
    return {
      rang: i + 1,
      arrivee: l.inscrit ? String(l.inscrit) : null,
      plan: ab && ab.plan ? String(ab.plan) : null,
      intervalle: derniere && derniere.intervalle ? derniere.intervalle : null,
      derniereFactureCentimes: derniere ? Number(derniere.facture_centimes) || null : null,
      etat: e.etat, joursEssai: e.joursEssai, fin: e.fin,
      moisPayes: moisPayes(coms),
      commissions: coms.map((c) => {
        const a = aff.get(c.facture) || { verseCentimes: 0, verseLe: null };
        return {
          payeLe: String(c.paye_le || '').slice(0, 10) || null,
          factureCentimes: Number(c.facture_centimes) || 0,
          rembourseCentimes: Number(c.rembourse_centimes) || 0,
          taux: c.taux_pourcent == null ? null : Number(c.taux_pourcent),
          montantCentimes: commissionNette(c),
          dueLe: String(c.due_le || '').slice(0, 10) || null,
          etat: etatDetaille(c, aff, maintenant),
          verseCentimes: a.verseCentimes, verseLe: a.verseLe,
          raison: c.annulee_raison || (Number(c.rembourse_centimes) > 0 ? 'partiel' : null),
        };
      }),
      cumulCentimes: coms.reduce((s, c) => s + commissionNette(c), 0),
    };
  });
  // Les totaux, sur LES MÊMES commissions.
  const moisCourant = moisParis(maintenant);
  let total = 0, duBrut = 0, avenir = 0, mois = 0;
  for (const c of commissions) {
    if (!c) continue;
    const n = commissionNette(c), e = etatCommission(c, maintenant);
    if (e === 'annulee') continue;
    total += n;
    if (c.mois === moisCourant) mois += n;
    if (e === 'due') duBrut += n; else avenir += n;
  }
  const verse = versements.reduce((s, v) => s + (Number(v && v.montant_centimes) || 0), 0);
  const du = duBrut - verse;   // négatif = trop versé (dit, jamais caché)
  let clicsBloc = null;
  if (Array.isArray(clics)) { let t = 0, j30 = 0; const seuil = maintenant - 30 * JOUR_MS; for (const c of clics) { const n = Number(c && c.n) || 0; t += n; const d = Date.parse(String(c && c.jour) + 'T12:00:00Z'); if (Number.isFinite(d) && d >= seuil) j30 += n; } clicsBloc = { total: t, j30 }; }
  return {
    interne,
    tete: {
      clics: clicsBloc,
      inscrits: lignes.length,
      essais: essaisSus ? essaisN : null,
      essaisPayants: essaisSus ? essaisPayants : null,
      tauxEssaiPayant: essaisSus && essaisN > 0 ? Math.round((essaisPayants / essaisN) * 1000) / 10 : null,
      payants: abonnements instanceof Map ? payants : null,
      resilies: abonnements instanceof Map ? resilies : null,
      moisCentimes: mois, totalCentimes: total,
      duCentimes: du, avenirCentimes: avenir, verseCentimes: verse,
      seuilCentimes: interne ? null : seuilCentimes,
      progression: interne ? null : Math.max(0, Math.min(1, du / seuilCentimes)),
      acces: etatAcces(partenaire, commissions, maintenant),
    },
    abonnes,
    courbe: courbeMois(commissions, maintenant),
  };
}

// La courbe : par mois (Paris), les commissions nettes (annulées exclues) et les abonnés qui ont payé ce mois-là.
// Du premier mois connu au mois courant, 24 mois au plus ; un mois sans rien vaut 0 (il est LU : rien ne s'est passé).
export function courbeMois(commissions = [], maintenant = Date.now(), valeur = (c) => commissionNette(c)) {
  const par = new Map();
  for (const c of commissions) {
    if (!c || c.annulee_le || !RE_MOIS.test(String(c.mois || ''))) continue;
    const x = par.get(c.mois) || { centimes: 0, payants: new Set() };
    x.centimes += valeur(c); x.payants.add(String(c.filleul || c.facture));
    par.set(c.mois, x);
  }
  const fin = moisParis(maintenant);
  if (!par.size || !fin) return [];
  const debut = [...par.keys()].sort()[0];
  const out = [];
  let [y, m] = debut.split('-').map(Number);
  for (let i = 0; i < 400; i++) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    const x = par.get(k);
    out.push({ mois: k, centimes: x ? x.centimes : 0, payants: x ? x.payants.size : 0 });
    if (k >= fin) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return out.slice(-24);
}

// L'export CSV de SES lignes, anonymes. « ; », montants « 1,99 », BOM pour Excel.
const euros = (c) => (Number(c) / 100).toFixed(2).replace('.', ',');
const champ = champCsv;   // (29 déc., revue api-sécurité) neutralisée : jamais une formule (api/_lib/cellule-csv.js)
export function csvSuivi(suivi) {
  const l = [['abonne', 'arrivee', 'offre', 'intervalle', 'etat', 'mois_payes', 'paiement', 'facture_eur', 'rembourse_eur', 'taux_pourcent', 'commission_eur', 'due_le', 'etat_commission', 'verse_le', 'raison'].join(';')];
  for (const a of (suivi && suivi.abonnes) || []) {
    const base = ['Abonné ' + a.rang, String(a.arrivee || '').slice(0, 10), a.plan || '', a.intervalle || '', a.etat || '', a.moisPayes == null ? '' : a.moisPayes];
    if (!a.commissions.length) { l.push([...base, '', '', '', '', '', '', '', '', ''].map(champ).join(';')); continue; }
    for (const c of a.commissions) l.push([...base, c.payeLe || '', euros(c.factureCentimes), euros(c.rembourseCentimes), c.taux == null ? '' : c.taux, euros(c.montantCentimes), c.dueLe || '', c.etat, c.verseLe || '', c.raison || ''].map(champ).join(';'));
  }
  return '\ufeff' + l.join('\r\n') + '\r\n';
}

// ── LA RENTABILITÉ D'UN PARTENAIRE (l'Administration de Julien) ─────────────
// L'argent AMENÉ = ce que ses abonnés ont payé (factures rangées) − ce qui leur a été rendu ; une facture annulée
// (rendue en entier, litige) n'amène rien. Les FRAIS Stripe : lus sur la balance transaction au paiement
// (`frais_centimes`) ; une facture aux frais pas lus ⇒ le net est « au plus » (un frais inconnu ne peut que baisser
// le net). Le COÛT des commissions : le plus grand de (dû total, versé total). Le coût de l'accès gratuit : l'IA
// consommée par son compte ; AUCUNE IA ne passe par le serveur (CLAUDE.md §2.9, `audit-ia-sans-cle`) ⇒ 0, CONNU ;
// le serveur passe `coutIaCentimes` (null = pas su ⇒ « au plus »). Le résultat n'est « exact » que si tout est connu ;
// sinon c'est un « au plus » (jamais un « au moins » : un coût qui manque ne peut que faire baisser le résultat).
// L'hébergement (Vercel, Supabase) n'est compté pour personne : dit à l'écran.
export function rentabilitePartenaire({ partenaire, commissions = [], versements = [], coutIaCentimes = null, maintenant = Date.now() }) {
  const interne = typePartenaire(partenaire) === 'interne';
  let brut = 0, rendu = 0, frais = 0, fraisInconnus = 0, comTotal = 0, du = 0, avenir = 0;
  const payants = new Set();
  for (const c of commissions) {
    if (!c) continue;
    const f = Number(c.facture_centimes) || 0;
    brut += f;
    const e = etatCommission(c, maintenant);
    if (c.annulee_le) rendu += f;
    else rendu += Math.min(f, Number(c.rembourse_centimes) || 0);
    if (c.frais_centimes == null || !Number.isInteger(Number(c.frais_centimes))) fraisInconnus++; else frais += Number(c.frais_centimes);
    if (c.annulee_raison === 'litige') fraisInconnus++;   // les frais d'un litige ne sont jamais lus ici
    if (commissionPayante(c)) payants.add(String(c.filleul || c.facture));
    if (e === 'annulee') continue;
    const n = commissionNette(c);
    comTotal += n;
    if (e === 'due') du += n; else avenir += n;
  }
  const verse = versements.reduce((s, v) => s + (Number(v && v.montant_centimes) || 0), 0);
  const coutCommissions = Math.max(du, verse) + avenir;
  const net = brut - rendu - frais;
  const coutIa = Number.isInteger(coutIaCentimes) && coutIaCentimes >= 0 ? coutIaCentimes : null;
  const complet = fraisInconnus === 0 && coutIa !== null;
  const resultat = net - coutCommissions - (coutIa || 0);
  const acces = etatAcces(partenaire, commissions, maintenant);
  let verdict;
  if (interne) verdict = 'interne';
  else if (acces.etat === 'a-fermer' || (acces.etat === 'ferme' && !acces.qualifie)) verdict = 'a-fermer';
  else if (!complet) verdict = null;            // pas su ⇒ « — » et la raison (frais pas lus)
  else if (resultat > 0) verdict = 'rentable';
  else verdict = 'pas-encore';
  return {
    interne, depuis: partenaire && partenaire.cree ? String(partenaire.cree) : null, acces,
    payants: payants.size,
    brutCentimes: brut, renduCentimes: rendu, fraisCentimes: frais, fraisInconnus,
    netCentimes: net, netComplet: fraisInconnus === 0,
    commissions: { duCentimes: Math.max(0, du - verse), verseCentimes: verse, avenirCentimes: avenir, totalCentimes: comTotal },
    coutIaCentimes: coutIa,
    resultatCentimes: resultat, resultatComplet: complet,
    verdict,
    courbe: courbeMois(commissions, maintenant, (c) => (Number(c.facture_centimes) || 0) - Math.min(Number(c.facture_centimes) || 0, Number(c.rembourse_centimes) || 0) - (Number(c.frais_centimes) || 0) - commissionNette(c)),
  };
}

// ── D'OÙ VIENNENT LES ABONNÉS (l'Administration) ────────────────────────────
// Groupes : 'interne' (les codes de Julien) · 'createur' · 'parrainage' · 'sans-code'. Un abonné = un compte dont
// l'abonnement est PAYANT et vivant (`active`, `past_due`). Le revenu et le net : des factures rangées (commissions,
// gains de parrainage) ; « sans code » n'a aucune facture rangée ⇒ revenu « — » (pas su), jamais 0.
//   payants      Set des comptes payants vivants · null (pas lu ⇒ tout « — ») ;
//   partenaires  Map id → { type } ; rattaches Map filleul → partenaire id ; parraines Set des filleuls parrainés ;
//   commissions  lignes partenaire_commissions ; gains  lignes parrainage_gains (même forme : facture_centimes,
//   rembourse_centimes, annulee_le, montant_centimes…).
export function statsSources({ payants = null, partenaires = new Map(), rattaches = new Map(), parraines = new Set(), commissions = [], gains = [] }) {
  const G = ['interne', 'createur', 'parrainage', 'sans-code'];
  const out = Object.fromEntries(G.map((g) => [g, { nombre: null, part: null, revenuCentimes: g === 'sans-code' ? null : 0, coutCentimes: g === 'sans-code' ? null : 0, netCentimes: null }]));
  const groupe = (owner) => {
    const pid = rattaches.get(String(owner));
    if (pid) return typePartenaire(partenaires.get(String(pid))) === 'interne' ? 'interne' : 'createur';
    if (parraines.has(String(owner))) return 'parrainage';
    return 'sans-code';
  };
  const ajouter = (g, c) => {
    const f = Number(c.facture_centimes) || 0;
    const rendu = c.annulee_le ? f : Math.min(f, Number(c.rembourse_centimes) || 0);
    out[g].revenuCentimes += f - rendu;
    out[g].coutCentimes += commissionNette(c);
  };
  for (const c of commissions) if (c && c.partenaire) ajouter(typePartenaire(partenaires.get(String(c.partenaire))) === 'interne' ? 'interne' : 'createur', c);
  for (const c of gains) if (c) ajouter('parrainage', c);
  for (const g of G) if (out[g].revenuCentimes != null) out[g].netCentimes = out[g].revenuCentimes - out[g].coutCentimes;
  if (payants instanceof Set) {
    const n = Object.fromEntries(G.map((g) => [g, 0]));
    for (const o of payants) n[groupe(o)]++;
    const tot = payants.size;
    for (const g of G) { out[g].nombre = n[g]; out[g].part = tot > 0 ? Math.round((n[g] / tot) * 1000) / 10 : null; }
  }
  return out;
}

// ── LE VERSEMENT AUTOMATIQUE (Stripe Connect) — LA DÉCISION ─────────────────
// Entrées :
//   allume      l'interrupteur `partenaire_versement_auto` (true seulement s'il vaut '1') ;
//   stripe      la clé Stripe du serveur est posée ;
//   beneficiaire { type ('createur' | 'interne' | 'parrain'), id, connect_compte, connect_pret } ;
//   mois        [{ mois, resteCentimes }] (le reste dû par mois, la MÊME règle que la page : dû − versé) · null (pas lu) ;
//   transferts  [{ cle, etat }] ses versements automatiques déjà préparés · null (pas lu) ;
//   seuilCentimes.
// Rend { verser: { centimes, mois: [{ mois, centimes }], cle } } ou { rien: raison }. Aucun euro ne part si :
// l'interrupteur est éteint · la clé Stripe manque · c'est un interne · pas de compte Express · compte pas prêt · une
// lecture a raté · un versement auto est en suspens (préparé sans réponse, refusé, à vérifier) · un mois est trop
// versé (Julien règle) · le dû est sous le seuil.
export const ETATS_SUSPENS = ['prepare', 'refuse', 'a-verifier'];
// (23 déc., Julien : « à partir de 50 € et ça peut être des virements automatiques ») :
//   · UN virement par bénéficiaire et par MOIS (heure de Paris) au plus : la clé d'idempotence porte le mois
//     (`vrm-pt-<id>-<AAAAMM>-<n>`, n = l'essai du mois : 1, puis 2 si Julien a réglé un refus) ; un virement déjà
//     ENVOYÉ ce mois-ci ⇒ rien (« deja-ce-mois »), même si le passage est rejoué ;
//   · une commission annulée APRÈS avoir été versée (remboursement, litige) n'arrête plus tout : elle est DÉDUITE du
//     solde suivant (le net de tous les mois) ; un net négatif n'est jamais « versé » : il est dit (« a-reprendre »,
//     avec le montant), et repris sur les commissions des mois suivants ;
//   · sous le seuil (50 € par défaut) ⇒ reporté au mois suivant (« sous-seuil », le montant dit).
export const cleMoisVersement = (cle) => { const m = /^vrm-p[tr]-[A-Za-z0-9]{1,32}-(\d{6})-\d{1,9}$/.exec(String(cle || '')); return m ? m[1] : ''; };
export function decisionVersementAuto({ allume = false, stripe = false, beneficiaire = null, mois = null, transferts = null, seuilCentimes = SEUIL_DEFAUT_CENTIMES, maintenant = Date.now() }) {
  if (allume !== true) return { rien: 'eteint' };
  if (stripe !== true) return { rien: 'stripe' };
  if (!beneficiaire || !beneficiaire.id) return { rien: 'inconnu' };
  if (beneficiaire.type === 'interne') return { rien: 'interne' };
  if (!/^acct_[A-Za-z0-9]+$/.test(String(beneficiaire.connect_compte || ''))) return { rien: 'sans-compte' };
  if (beneficiaire.connect_pret !== true) return { rien: 'compte-pas-pret' };
  if (!Array.isArray(mois) || !Array.isArray(transferts)) return { rien: 'pas-su' };
  if (transferts.some((t) => t && ETATS_SUSPENS.includes(t.etat))) return { rien: 'en-suspens' };
  const ceMois = moisParis(maintenant).replace('-', '');
  if (!ceMois) return { rien: 'pas-su' };
  if (transferts.some((t) => t && t.etat === 'envoye' && cleMoisVersement(t.cle) === ceMois)) return { rien: 'deja-ce-mois' };
  const propres = mois.filter((m) => m && RE_MOIS.test(String(m.mois || '')) && Number.isInteger(Number(m.resteCentimes)));
  const net = propres.reduce((s, m) => s + Number(m.resteCentimes), 0);
  if (net < 0) return { rien: 'a-reprendre', centimes: net };
  if (net < seuilCentimes) return { rien: 'sous-seuil', centimes: net };
  // Le net est réparti sur les mois positifs, du plus ancien au plus récent (« Versé » noté mois par mois) ; le mois
  // négatif reste dit, compensé par la part non versée du dernier mois couvert.
  let reste = net;
  const lignes = [];
  for (const m of propres.filter((x) => Number(x.resteCentimes) > 0).sort((a, b) => a.mois.localeCompare(b.mois))) {
    if (reste <= 0) break;
    const c = Math.min(reste, Number(m.resteCentimes));
    lignes.push({ mois: m.mois, centimes: c });
    reste -= c;
  }
  const n = transferts.filter((t) => t && cleMoisVersement(t.cle) === ceMois).length + 1;
  const cle = `vrm-${beneficiaire.type === 'parrain' ? 'pr' : 'pt'}-${String(beneficiaire.id).replace(/[^A-Za-z0-9]/g, '').slice(0, 32)}-${ceMois}-${n}`;
  return { verser: { centimes: net, mois: lignes, cle } };
}
// La réponse de Stripe à un transfert ⇒ l'état rangé. 'envoye' (un `tr_…`) · 'refuse' (une erreur 4xx dite) ·
// 'a-verifier' (aucune réponse sûre : coupure, 5xx — on NE RETENTE PAS, Julien regarde).
export function issueTransfert(r) {
  if (r && r.ok && r.data && /^tr_[A-Za-z0-9]+$/.test(String(r.data.id || ''))) return { etat: 'envoye', transfert: r.data.id };
  if (r && Number(r.status) >= 400 && Number(r.status) < 500) return { etat: 'refuse', erreur: String((r.data && r.data.error && (r.data.error.code || r.data.error.message)) || 'refus').slice(0, 160) };
  return { etat: 'a-verifier', erreur: 'sans-reponse' };
}
// Un compte Express est-il prêt à recevoir ? (`capabilities.transfers` actif et `payouts_enabled`).
export const connectPret = (acct) => !!(acct && acct.capabilities && acct.capabilities.transfers === 'active' && acct.payouts_enabled === true);

// ── LA REMISE DU PREMIER PAIEMENT (22 déc.) : jamais deux à la fois, la meilleure gagne ──
// Candidats : [{ coupon, pourcent, duree ('once' | 'repeating' | 'forever'), mois }] (les coupons vérifiés chez Stripe).
// La valeur d'une remise : pourcent × mois couverts (once = 1, repeating = mois, forever = 120). Égalité ⇒ le premier
// candidat (l'ordre de l'appelant). Rend UN coupon ou null.
export function meilleureRemise(candidats = []) {
  let meilleur = null, v0 = -1;
  for (const c of candidats) {
    if (!c || !/^[A-Za-z0-9_-]{1,64}$/.test(String(c.coupon || ''))) continue;
    const p = Number(c.pourcent);
    if (!(p > 0 && p <= 100)) continue;
    const mois = c.duree === 'forever' ? 120 : c.duree === 'repeating' ? Math.max(1, Number(c.mois) || 1) : 1;
    const v = p * mois;
    if (v > v0) { v0 = v; meilleur = c.coupon; }
  }
  return meilleur;
}

// ── PAS SOI-MÊME, AU MOMENT DE LA COMMISSION (22 déc., conditions partenaires §5) ─────────────────────────────
// Julien : « se parrainer soi-même (même compte, même carte ou même e-mail) ⇒ aucune commission, et c'est dit ».
// Le rattachement le refuse déjà ; ceci le revérifie quand la facture est payée (un créateur peut ouvrir son accès
// APRÈS qu'un de ses comptes a pris son code). Les e-mails arrivent déjà ramenés à leur forme canonique (un point ou
// un « + » près, `emailCanon`) ; `undefined` = pas lu. Rend 'compte' · 'email' · 'carte' (refus, la raison rangée) ·
// null (rien à redire) · 'pas-su' (une lecture a manqué : rien n'est créé, Stripe rejoue).
export function verdictSoiMeme({ filleul, comptesPartenaire = [], emailFilleul, emailsPartenaire = [], memeCarte = false } = {}) {
  const f = String(filleul || '');
  if (f && comptesPartenaire.some((x) => x && String(x) === f)) return 'compte';
  if (emailFilleul === undefined || emailsPartenaire.some((x) => x === undefined)) return 'pas-su';
  if (emailFilleul && emailsPartenaire.some((x) => x && x === emailFilleul)) return 'email';
  if (memeCarte === null) return 'pas-su';
  if (memeCarte === true) return 'carte';
  return null;
}
