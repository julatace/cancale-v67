// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE PILOTAGE D'UN COUP D'ŒIL — LES CALCULS (22 déc. 2026, demande de Julien : « améliore les statistiques de l'admin,
// pour l'instant c'est pas exceptionnel, améliore tout »)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Des fonctions PURES, partagées par le serveur (api/_lib/admin-stats.js, bloc `fondateur` de `quoi=stats`) et par
// l'audit (scripts/audit-stats-fondateur.cjs, une mutation par calcul). Aucune lecture ici, aucune date « maintenant »
// cachée : tout arrive en argument.
//
// LES RÈGLES (CLAUDE.md §5) :
//   · rien n'est inventé : un champ Stripe illisible (autre devise, prix absent) écarte l'abonnement du total, et le
//     total se dit « au moins » (`borne: 'auMoins'`) avec le nombre écarté ; une remise posée mais pas lisible (Stripe
//     n'a pas rendu le coupon) laisse le revenu NET « au plus » (`borne: 'auPlus'`), jamais deviné ;
//   · « pas su » vaut `null`, jamais 0 : un taux sans dénominateur (aucun payant en début de mois) est `null` ;
//   · un PAYANT = un abonnement actif ou impayé (`active`, `past_due`) ; un essai ne paie pas ; les abonnements du
//     propriétaire et des comptes de test (`livemode: false` quand Stripe est en mode réel) sont écartés par l'appelant ;
//   · un PASSAGE en payant = la fin de l'essai s'il y en a eu un, sinon le début ; un essai résilié avant sa fin n'est
//     PAS un passage ; un DÉPART = un abonnement payé qui a pris fin (la règle de api/_lib/pilotage.js `datesAbonnement`) ;
//   · les mois sont ceux de PARIS ; la courbe sur 12 mois est REFAITE depuis les dates Stripe avec le prix d'aujourd'hui
//     de chaque abonnement (un changement de prix passé ne se lit pas : la courbe le dit, « refaite »).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const STATUTS_PAYANTS = Object.freeze(['active', 'past_due']);
const PAYANT = new Set(STATUTS_PAYANTS);
const MOIS_PAR = { month: 1, year: 12, week: 12 / 52, day: 12 / 365 };
const JOUR_MS = 864e5;
const MOIS_MOYEN_MS = 30.4375 * JOUR_MS;

const objet = (x) => (x && typeof x === 'object' ? x : {});
const sec = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) * 1000 : null);
export const clientDe = (s) => (typeof (s && s.customer) === 'string' ? s.customer : (s && s.customer && s.customer.id) || '');

// ── LES MOIS DE PARIS ──
export const moisParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7);
export function moisSuivant(ym) { const [a, m] = ym.split('-').map(Number); return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`; }
export function moisPrecedent(ym) { const [a, m] = ym.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; }
// Le premier instant (ms) du mois `ym` à Paris (heure d'hiver ou d'été : celle qui tombe juste).
export function debutMois(ym) {
  for (const dec of ['+01:00', '+02:00']) {
    const t = Date.parse(`${ym}-01T00:00:00${dec}`);
    if (moisParis(t) === ym && moisParis(t - 1) !== ym) return t;
  }
  return Date.parse(`${ym}-01T00:00:00+01:00`);
}
// Les `n` derniers mois, du plus ancien au mois de `maintenant`.
export function derniersMois(maintenant, n) {
  const out = [moisParis(maintenant)];
  while (out.length < n) out.unshift(moisPrecedent(out[0]));
  return out;
}

// ── L'OFFRE D'UN PRIX (clé Stripe `lookup_key`, sinon le surnom) ──
// 'extension' · 'solo' (une plateforme, ancienne) · 'pro' (tout VRM) · 'autre' ; la période : 'mois' · 'an' · null.
export function offreDuPrix(price) {
  const p = objet(price);
  const c = String(p.lookup_key || p.nickname || '').toLowerCase().trim();
  const rec = objet(p.recurring);
  const periode = rec.interval === 'year' ? 'an' : rec.interval === 'month' ? 'mois' : /annuel|year/.test(c) ? 'an' : c ? 'mois' : null;
  let offre = 'autre';
  if (/extension/.test(c)) offre = 'extension';
  else if (/solo/.test(c) || c === 'vrm_mensuel') offre = 'solo';
  else if (/toutes|^vrm_pro|^pro\b|illimite/.test(c)) offre = 'pro';
  return { offre, periode };
}

// ── LA REMISE D'UN ABONNEMENT ──
// Stripe (version 2026) rend `discounts` : des identifiants, ou des objets quand la liste est demandée avec
// `expand[]=data.discounts`. Rend [] (aucune), ou [{ lue, pct, offCentimes, nom, fin }] ; `lue: false` = posée mais
// pas lisible. Une remise finie (`end` passé) ne compte plus.
export function remisesDe(s, maintenant) {
  const brutes = [];
  if (Array.isArray(s && s.discounts)) brutes.push(...s.discounts);
  if (s && s.discount && !brutes.length) brutes.push(s.discount);
  const out = [];
  for (const d of brutes) {
    if (!d) continue;
    if (typeof d === 'string') { out.push({ lue: false }); continue; }
    const fin = sec(d.end);
    if (fin != null && fin <= maintenant) continue;
    const c = objet(d.coupon || (d.source && d.source.coupon));
    const pct = Number(c.percent_off);
    const off = Number(c.amount_off);
    if (Number.isFinite(pct) && pct > 0) out.push({ lue: true, pct, offCentimes: null, nom: String(c.name || c.id || '').slice(0, 40), fin });
    else if (Number.isFinite(off) && off > 0 && String(c.currency || 'eur').toLowerCase() === 'eur') out.push({ lue: true, pct: null, offCentimes: off, nom: String(c.name || c.id || '').slice(0, 40), fin });
    else out.push({ lue: false });
  }
  return out;
}

// ── UN ABONNEMENT, LU ──
// brutMois : centimes par mois avant remise (`null` = illisible : autre devise, prix absent) ; netMois : après les
// remises LUES ; remiseInconnue : une remise posée mais illisible (le net est alors « au plus »).
export function abonnementLu(s, maintenant) {
  const items = s && s.items && Array.isArray(s.items.data) ? s.items.data : [];
  let brut = items.length ? 0 : null, periodeMois = null;
  for (const it of items) {
    const price = objet(it.price), rec = objet(price.recurring);
    const unite = Number(price.unit_amount), q = Number.isFinite(Number(it.quantity)) ? Number(it.quantity) : 1;
    const parMois = MOIS_PAR[rec.interval], n = Number(rec.interval_count) || 1;
    const dev = String(price.currency || s.currency || '').toLowerCase();
    if (dev !== 'eur' || !Number.isFinite(unite) || !parMois) { brut = null; break; }
    brut += (unite * q) / (parMois * n);
    if (periodeMois == null) periodeMois = parMois * n;
  }
  const { offre, periode } = offreDuPrix(items[0] && items[0].price);
  const remises = remisesDe(s, maintenant);
  let net = brut;
  if (net != null) {
    for (const r of remises) {
      if (!r.lue) continue;
      if (r.pct != null) net = net * (1 - r.pct / 100);
      else net = net - r.offCentimes / (periodeMois || 1);
    }
    net = Math.max(0, net);
  }
  const debut = sec(s && s.start_date) ?? sec(s && s.created);
  const finEssai = sec(s && s.trial_end);
  const statut = String((s && s.status) || '');
  const fin = sec(s && s.ended_at) ?? (statut === 'canceled' ? sec(s && s.canceled_at) : null);
  return {
    client: clientDe(s), statut, offre, periode,
    brutMois: brut == null ? null : Math.round(brut), netMois: net == null ? null : Math.round(net),
    remises, remiseInconnue: remises.some((r) => !r.lue),
    debut, passage: finEssai != null ? finEssai : debut, fin,
  };
}

// A-t-il PAYÉ un jour (la règle des passages) ? Essai résilié avant sa fin, ou essai pas encore fini ⇒ non.
export function aPaye(a, maintenant) {
  if (!a || a.passage == null || a.passage > maintenant) return false;
  if (a.fin != null && a.fin <= a.passage) return false;
  return PAYANT.has(a.statut) || a.statut === 'canceled' || a.statut === 'unpaid';
}
// Payant À l'instant `t` (passé, pas encore parti).
export const payantA = (a, t, maintenant) => aPaye(a, maintenant) && a.passage <= t && (a.fin == null || a.fin > t);

// ── LE REVENU D'AUJOURD'HUI (MRR, ARR, par offre, par période, remises) ──
export function revenusDetailles(lus) {
  const payants = lus.filter((a) => PAYANT.has(a.statut));
  let brut = 0, net = 0, n = 0, ecartes = 0, remiseInconnue = 0;
  const parOffre = new Map(), parPeriode = new Map(), remises = new Map();
  for (const a of payants) {
    if (a.brutMois == null) { ecartes += 1; continue; }
    n += 1; brut += a.brutMois; net += a.netMois;
    if (a.remiseInconnue) remiseInconnue += 1;
    const o = parOffre.get(a.offre) || { offre: a.offre, n: 0, mrr: 0 }; o.n += 1; o.mrr += a.netMois; parOffre.set(a.offre, o);
    const pk = a.periode || 'inconnue';
    const p = parPeriode.get(pk) || { periode: pk, n: 0, mrr: 0 }; p.n += 1; p.mrr += a.netMois; parPeriode.set(pk, p);
    for (const r of a.remises) {
      if (!r.lue) continue;
      const cle = r.pct != null ? `pct:${r.pct}` : `eur:${r.offCentimes}`;
      const x = remises.get(cle) || { cle, pct: r.pct, offCentimes: r.offCentimes, nom: r.nom, n: 0, perteMois: 0 };
      x.n += 1; remises.set(cle, x);
    }
    if (a.remises.some((r) => r.lue)) {
      // La perte d'un abonnement est répartie sur sa première remise lue (une seule remise par abonnement le plus souvent).
      const r = a.remises.find((z) => z.lue);
      const cle = r.pct != null ? `pct:${r.pct}` : `eur:${r.offCentimes}`;
      remises.get(cle).perteMois += a.brutMois - a.netMois;
    }
  }
  const borne = ecartes ? 'auMoins' : remiseInconnue ? 'auPlus' : null;
  return {
    mrrCentimes: n || !ecartes ? net : null, mrrBrutCentimes: n || !ecartes ? brut : null, arrCentimes: n || !ecartes ? net * 12 : null,
    payants: n, ecartes, remiseInconnue, borne,
    arpuCentimes: n ? Math.round(net / n) : null,
    remiseMoisCentimes: brut - net,
    parOffre: [...parOffre.values()].sort((a, b) => b.mrr - a.mrr),
    parPeriode: [...parPeriode.values()].sort((a, b) => b.mrr - a.mrr),
    remises: [...remises.values()].sort((a, b) => b.n - a.n),
  };
}

// ── LES 12 DERNIERS MOIS (refaits depuis les dates Stripe) ──
// Par mois : payants et MRR à la FIN du mois (le mois en cours : maintenant), nouveaux payants, départs, MRR gagné et
// perdu, churn = départs ÷ payants au DÉBUT du mois (`null` sans payant au début). Un abonnement illisible compte
// dans les nombres, pas dans les montants (« au moins », `ecartes`).
export function historiqueMensuel(lus, { maintenant, mois = 12 }) {
  const liste = derniersMois(maintenant, mois);
  return liste.map((ym) => {
    const d = debutMois(ym), f = Math.min(debutMois(moisSuivant(ym)), maintenant + 1);
    let payantsDebut = 0, payantsFin = 0, mrrFin = 0, nouveaux = 0, departs = 0, mrrGagne = 0, mrrPerdu = 0, ecartes = 0;
    for (const a of lus) {
      if (!aPaye(a, maintenant)) continue;
      const net = a.netMois;
      if (payantA(a, d - 1, maintenant)) payantsDebut += 1;
      if (payantA(a, f - 1, maintenant)) { payantsFin += 1; if (net == null) ecartes += 1; else mrrFin += net; }
      if (a.passage >= d && a.passage < f) { nouveaux += 1; if (net != null) mrrGagne += net; }
      if (a.fin != null && a.fin >= d && a.fin < f && a.fin > a.passage) { departs += 1; if (net != null) mrrPerdu += net; }
    }
    return { ym, payantsDebut, payants: payantsFin, mrrCentimes: mrrFin, nouveaux, departs, mrrGagneCentimes: mrrGagne, mrrPerduCentimes: mrrPerdu, ecartes,
      churn: payantsDebut ? Math.round((departs / payantsDebut) * 1000) / 10 : null };
  });
}

// ── LA COMPARAISON AU MOIS D'AVANT ──
// { delta, pct } ; `pct` null si l'avant vaut 0 ou n'est pas su ; tout `null` si l'un des deux n'est pas su.
export function comparer(actuel, avant) {
  if (actuel == null || avant == null || !Number.isFinite(Number(actuel)) || !Number.isFinite(Number(avant))) return null;
  const delta = Number(actuel) - Number(avant);
  return { delta, pct: Number(avant) ? Math.round((delta / Math.abs(Number(avant))) * 1000) / 10 : null };
}

// ── LA DURÉE DE VIE ET LE REVENU PAR CLIENT ──
// mesureeMois : la durée moyenne des abonnements payés FINIS (passage → fin), en mois ; `null` sans départ.
// estimeeMois : 1 ÷ churn mensuel moyen des 3 derniers mois FINIS qui en ont un ; `null` si ce churn est nul ou pas su.
// valeurClientCentimes : revenu par client × durée estimée (ESTIMÉ, dit à l'écran) ; `null` si l'un manque.
export function dureeDeVie(lus, historique, arpuCentimes, maintenant) {
  const finis = lus.filter((a) => aPaye(a, maintenant) && a.fin != null && a.fin <= maintenant && a.fin > a.passage);
  const mesureeMois = finis.length ? Math.round((finis.reduce((s, a) => s + (a.fin - a.passage), 0) / finis.length / MOIS_MOYEN_MS) * 10) / 10 : null;
  const passes = (historique || []).slice(0, -1).filter((m) => m.churn != null).slice(-3);
  const churnMoyen = passes.length ? passes.reduce((s, m) => s + m.churn, 0) / passes.length : null;
  const estimeeMois = churnMoyen ? Math.round((100 / churnMoyen) * 10) / 10 : null;
  return { mesureeMois, departsMesures: finis.length, churnMoyen: churnMoyen == null ? null : Math.round(churnMoyen * 10) / 10, estimeeMois,
    valeurClientCentimes: estimeeMois != null && arpuCentimes != null ? Math.round(arpuCentimes * estimeeMois) : null };
}

// ── LES COHORTES PAR MOIS D'INSCRIPTION ──
// comptes : [{ id, cree (ms) }] (le propriétaire déjà écarté) ; clients : Map owner → [client Stripe] (table
// `abonnements`) ; `null` ⇒ rien (on ne sait pas relier un compte à Stripe). Par mois : inscrits, devenus payants (un
// abonnement payé un jour), encore payants (payant maintenant), et les deux taux (`null` sans inscrit).
export function cohortes(comptes, clients, lus, { maintenant, mois = 6 }) {
  if (!Array.isArray(comptes) || !(clients instanceof Map)) return null;
  const parClient = new Map();
  for (const a of lus) { if (!a.client) continue; const l = parClient.get(a.client) || []; l.push(a); parClient.set(a.client, l); }
  const liste = derniersMois(maintenant, mois);
  const out = new Map(liste.map((ym) => [ym, { ym, inscrits: 0, devenusPayants: 0, encorePayants: 0 }]));
  for (const c of comptes) {
    if (!c || c.cree == null) continue;
    const m = out.get(moisParis(c.cree)); if (!m) continue;
    m.inscrits += 1;
    const abos = (clients.get(String(c.id).toLowerCase()) || []).flatMap((cl) => parClient.get(cl) || []);
    if (abos.some((a) => aPaye(a, maintenant))) m.devenusPayants += 1;
    if (abos.some((a) => PAYANT.has(a.statut) && payantA(a, maintenant, maintenant))) m.encorePayants += 1;
  }
  return [...out.values()].map((m) => ({ ...m,
    tauxPayant: m.inscrits ? Math.round((m.devenusPayants / m.inscrits) * 1000) / 10 : null,
    tauxGarde: m.devenusPayants ? Math.round((m.encorePayants / m.devenusPayants) * 1000) / 10 : null }));
}

// ── L'ENTONNOIR DU FONDATEUR ── inscrits → extension installée → essai → payant (dont essai devenu payant).
// Chaque étape vaut `null` quand elle n'est pas lue (jamais 0) ; le taux d'une étape = elle ÷ la précédente LUE.
export function entonnoirFondateur({ inscrits, extension, essais, essaisPayants, payants }) {
  const etapes = [['inscrits', inscrits], ['extension', extension], ['essais', essais], ['payants', payants]].map(([cle, n]) => ({ cle, n: Number.isFinite(n) ? n : null }));
  let avant = null;
  for (const e of etapes) { e.taux = e.n != null && avant ? Math.round((e.n / avant) * 1000) / 10 : null; if (e.n != null) avant = e.n; }
  const essaiPayant = Number.isFinite(essais) && Number.isFinite(essaisPayants) && essais ? Math.round((essaisPayants / essais) * 1000) / 10 : null;
  return { etapes, essaiPayant };
}

// ── LE BLOC ENTIER (le serveur l'appelle avec ce qu'il a lu) ──
// subs : abonnements Stripe (status=all), ou null (pas lu) ; exclusClients : clients du propriétaire ; comptes / clients :
// pour les cohortes ; testExclus : en mode réel, un abonnement `livemode:false` est écarté.
export function blocFondateur({ subs, exclusClients = new Set(), comptes = null, clients = null, maintenant, testExclus = true }) {
  if (!Array.isArray(subs)) return null;
  const lus = subs.filter((s) => s && !exclusClients.has(clientDe(s)) && !(testExclus && s.livemode === false)).map((s) => abonnementLu(s, maintenant));
  const revenus = revenusDetailles(lus);
  const historique = historiqueMensuel(lus, { maintenant, mois: 12 });
  const ce = historique[historique.length - 1], avant = historique[historique.length - 2];
  return {
    revenus,
    historique,
    comparaison: {
      mrr: comparer(ce.mrrCentimes, avant.mrrCentimes), payants: comparer(ce.payants, avant.payants),
      nouveaux: comparer(ce.nouveaux, avant.nouveaux), departs: comparer(ce.departs, avant.departs), churn: comparer(ce.churn, avant.churn),
    },
    duree: dureeDeVie(lus, historique, revenus.arpuCentimes, maintenant),
    cohortes: cohortes(comptes, clients, lus, { maintenant, mois: 6 }),
    essais: (() => {
      // Les essais d'après Stripe : commencés (un `trial_end`), finis, devenus payants.
      const avecEssai = lus.filter((a) => a.passage != null && a.debut != null && a.passage > a.debut);
      const finis = avecEssai.filter((a) => a.passage <= maintenant);
      return { total: avecEssai.length, enCours: avecEssai.length - finis.length, finis: finis.length, payants: finis.filter((a) => aPaye(a, maintenant)).length };
    })(),
  };
}
