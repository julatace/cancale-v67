// ════════════════════════════════════════════════════════════════════════════
// LA RÉTRACTATION EN LIGNE (26 déc. 2026) — « Renoncer au contrat ici »
// ════════════════════════════════════════════════════════════════════════════
// La règle de Julien ne change pas : PAS DE REMBOURSEMENT. Résilier arrête l'abonnement à la fin de la période payée, l'accès
// reste jusque-là (`cancel_at_period_end`, api/compte.js `resilier`). La seule exception est la loi : un CONSOMMATEUR qui se
// rétracte dans les 14 jours (art. L221-18) paie les jours utilisés et retrouve la part NON écoulée (art. L221-25 : il a demandé
// l'accès immédiat avant de payer). Depuis le 19 juin 2026, il doit pouvoir le faire en ligne : art. L221-21 et D221-5
// (ordonnance n° 2026-2 et décret n° 2026-3 du 5 janv. 2026 ; directive 2023/2673, art. 11 bis de la directive 2011/83) :
//   · une fonction nommée « renoncer au contrat ici », visible et accessible pendant TOUT le délai ;
//   · une déclaration où il donne ou confirme son nom, le contrat, l'adresse de l'accusé ;
//   · un second bouton, « Confirmer la rétractation » ;
//   · un accusé de réception sur support durable, avec le contenu de la déclaration, la date et l'HEURE.
// CE QUE FAIT VRM : la demande est RANGÉE d'abord (ligne NEUTRE, aucune session ne la lit ni ne l'écrit), à l'heure du serveur ;
// puis l'abonnement est arrêté tout de suite chez Stripe, SANS remboursement ni prorata automatique ; puis l'accusé part.
// Le montant (jours restants) est CALCULÉ et montré. ⛔ Le remboursement n'est JAMAIS automatique : c'est le toucher de Julien
// dans Administration → Demandes, au montant vu, une seule fois par facture.
// « Pas su » n'enlève jamais un droit : Stripe muet ⇒ la demande est rangée quand même (`calcul: null`, à calculer par Julien).
// Professionnel : hors champ comme aux CGV (art. 5) — il le dit lui-même, rien n'est deviné.
// Audit : scripts/audit-retractation-en-ligne.cjs (horloge et Stripe simulés).
import { modifierNeutre } from './neutre-cas.js';
import { sbCle } from './cle.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const JOURS_RETRACTATION = 14;
export const JOURS_POUR_RENDRE = 14;   // art. L221-24 : au plus tard 14 jours après la rétractation
const JOUR = 86400e3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const idRetractation = (owner) => `retractation_${String(owner || '').toLowerCase().replace(/-/g, '')}`;

// ── LES DATES (Paris) ───────────────────────────────────────────────────────
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const plus = (jour, n) => new Date(Date.parse(jour + 'T12:00:00Z') + n * JOUR).toISOString().slice(0, 10);
// Les jours fériés de France (art. L3133-1 du code du travail) : fixes, et ceux qui suivent Pâques.
function paques(a) { const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44), d = l + 28 - 31 * Math.floor(m / 4); return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
export function estFerie(jour) {
  if (['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].includes(jour.slice(5))) return true;
  const p = paques(Number(jour.slice(0, 4)));
  return [1, 39, 50].some((n) => plus(p, n) === jour);
}
// Le DERNIER JOUR (inclus) : le jour de la souscription ne compte pas ; un délai qui finit un samedi, un dimanche ou un jour
// férié va jusqu'au premier jour ouvrable suivant (art. L221-19).
export function dernierJour(souscritMs) {
  if (!Number.isFinite(souscritMs)) return null;
  let j = plus(jourParis(souscritMs), JOURS_RETRACTATION);
  for (let n = 0; n < 10; n++) { const s = new Date(j + 'T12:00:00Z').getUTCDay(); if (s !== 0 && s !== 6 && !estFerie(j)) break; j = plus(j, 1); }
  return j;
}
// La souscription PAYANTE : la fin d'un essai Stripe s'il y en a eu un, sinon le début de l'abonnement (jamais un changement d'offre).
export function souscriptionDe(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const s = Number(sub.start_date || sub.created), e = Number(sub.trial_end);
  const t = e > 0 && e > s ? e : s;
  return t > 0 ? t * 1000 : null;
}
// { possible, raison, limite, souscrit } — `raison` : 'jamais' (rien de payé) · 'essai' · 'fini' (délai passé) · 'arrete'.
export function etatDelai(sub, maintenant = Date.now()) {
  if (!sub || !sub.id) return { possible: false, raison: 'jamais', limite: null, souscrit: null };
  const souscrit = souscriptionDe(sub), limite = dernierJour(souscrit);
  if (sub.status === 'trialing') return { possible: false, raison: 'essai', limite: null, souscrit };
  if (!['active', 'past_due'].includes(sub.status)) return { possible: false, raison: 'arrete', limite, souscrit };
  return limite && jourParis(maintenant) <= limite ? { possible: true, raison: null, limite, souscrit } : { possible: false, raison: 'fini', limite, souscrit };
}

// ── LE MONTANT (pur) ────────────────────────────────────────────────────────
// Facture par facture (un passage à l'offre du dessus en a une seconde) : le prix PAYÉ (remises comprises) × jours restants ÷
// jours de la période de CETTE facture. Un jour commencé est un jour utilisé. Une autre monnaie, une période illisible ou des
// périodes qui ne finissent pas le même jour (passage à l'année) ⇒ `null` : pas de chiffre deviné, Julien calcule.
export function calculRestant(factures, maintenant = Date.now()) {
  const payees = (Array.isArray(factures) ? factures : []).filter((f) => f && Number(f.amount_paid) > 0);
  if (!payees.length) return null;
  const l = [], fins = new Set();
  for (const f of payees) {
    if (String(f.currency || '').toLowerCase() !== 'eur' || !Number.isSafeInteger(f.amount_paid)) return null;
    const lignes = (f.lines && Array.isArray(f.lines.data) ? f.lines.data : []).filter((x) => x && Number(x.amount) > 0 && x.period && x.period.end > x.period.start);
    if (!lignes.length) return null;
    const de = Math.min(...lignes.map((x) => x.period.start)) * 1000, a = Math.max(...lignes.map((x) => x.period.end)) * 1000;
    const total = Math.round((a - de) / JOUR);
    if (total < 1 || maintenant < de - JOUR) return null;
    const utilises = Math.min(total, Math.max(1, Math.floor((maintenant - de) / JOUR) + 1)), restants = total - utilises;
    fins.add(jourParis(a));
    l.push({ facture: String(f.id), paye: f.amount_paid, total, utilises, restants, rendre: Math.round(f.amount_paid * restants / total) });
  }
  if (fins.size !== 1) return null;
  const p = l.reduce((x, y) => (y.total > x.total ? y : x));
  return { devise: 'eur', paye: l.reduce((s, x) => s + x.paye, 0), rendre: l.reduce((s, x) => s + x.rendre, 0), jours: p.total, utilises: p.utilises, restants: p.restants, factures: l };
}

const nomPropre = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
// Ce que l'écran du client reçoit : jamais un identifiant Stripe.
const vueCalcul = (c) => (c ? { devise: c.devise, paye: c.paye, rendre: c.rendre, jours: c.jours, utilises: c.utilises, restants: c.restants } : null);
export const vueDemande = (d) => (d ? { at: d.at, nom: d.nom, email: d.email, offre: d.offre, souscrit: d.souscrit, calcul: vueCalcul(d.calcul), etat: d.rendu ? 'rendu' : 'recue', renduLe: d.rendu ? d.rendu.at : null, accuse: !!(d.accuse && d.accuse.issue === 'envoye') } : null);

// ── LES LECTURES ────────────────────────────────────────────────────────────
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
async function lire(chemin) {
  const k = process.env.SUPABASE_SERVICE_KEY || ''; if (!k) return undefined;
  try { const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(k) }); if (!r.ok) return undefined; const j = await r.json(); return Array.isArray(j) ? j : undefined; } catch (_) { return undefined; }
}
const lireLigne = async (owner) => { const r = await lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${idRetractation(owner)}&select=data&limit=1`); return r === undefined ? undefined : (r[0] && r[0].data) || null; };
const demandesDe = (d) => (d && Array.isArray(d.demandes) ? d.demandes : []);
export async function listerDemandes() {
  const r = await lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.retractation_*&select=data&limit=1000`);
  return r === undefined ? undefined : r.flatMap((x) => demandesDe(x.data).map((d) => ({ ...d, owner: x.data.owner }))).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
const changer = (owner, id, f) => modifierNeutre(idRetractation(owner), (d) => { const l = demandesDe(d); const i = l.findIndex((x) => x.id === id); if (i < 0) return { valeur: null }; const n = f(l[i]); if (!n) return { valeur: null }; const dem = l.slice(); dem[i] = n; return { data: { ...d, demandes: dem }, valeur: n }; });

// L'arrêt chez Stripe : tout de suite, `prorate: false`, `invoice_now: false` — Stripe ne rend RIEN de lui-même.
async function arreter(d, deps) {
  const lu = await deps.stripeApi('GET', `subscriptions/${encodeURIComponent(d.sub)}`);
  if (!lu.ok || !lu.data || lu.data.customer !== d.client) return false;
  if (lu.data.status === 'canceled') return true;
  const sch = typeof lu.data.schedule === 'string' ? lu.data.schedule : (lu.data.schedule && lu.data.schedule.id) || '';
  if (sch) await deps.stripeApi('POST', `subscription_schedules/${encodeURIComponent(sch)}/release`, {}, `vrm-retr-rel-${d.id}`);
  const r = await deps.stripeApi('DELETE', `subscriptions/${encodeURIComponent(d.sub)}`, { invoice_now: 'false', prorate: 'false' }, `vrm-retr-${d.id}`);
  if (!r.ok || !r.data || r.data.status !== 'canceled') return false;
  await deps.ecrireStatut(d.owner, deps.ligneDeLAbonnement(r.data, !!r.data.livemode), Math.floor(deps.maintenant() / 1000), { provisoire: true }).catch(() => {});
  return true;
}
// Ce qui suit la demande rangée : l'arrêt et l'accusé. Rejouable (le cron du matin reprend ce qui a manqué).
export async function suivre(owner, d, deps) {
  let out = d;
  if (!d.arret) { if (await arreter({ ...d, owner }, deps)) { const r = await changer(owner, d.id, (x) => ({ ...x, arret: { at: new Date(deps.maintenant()).toISOString() } })); if (r && r.valeur) out = r.valeur; } }
  if (!(out.accuse && ['envoye', 'incertain'].includes(out.accuse.issue))) {
    const issue = await deps.envoyerAccuse(owner, out).catch(() => 'incertain');
    const r = await changer(owner, d.id, (x) => ({ ...x, accuse: { issue: ['envoye', 'déjà envoyé'].includes(issue) ? 'envoye' : issue === 'incertain' ? 'incertain' : 'attend', at: new Date(deps.maintenant()).toISOString() } }));
    if (r && r.valeur) out = r.valeur;
  }
  return out;
}
export async function reprendreRetractations(deps) {
  const l = await listerDemandes(); if (l === undefined) return { lu: false };
  let repris = 0;
  for (const d of l) if (!d.arret || !(d.accuse && ['envoye', 'incertain'].includes(d.accuse.issue))) { await suivre(d.owner, d, deps); repris++; }
  return { lu: true, demandes: l.length, repris };
}

// ── LA ROUTE (`/api/compte?mode=retractation`) ──────────────────────────────
// GET : le client ⇒ son délai, le calcul du jour, sa demande déjà faite. GET `vue=toutes` : le PROPRIÉTAIRE seul.
// POST { action: 'confirmer', nom, consommateur: true } ; POST { action: 'rembourser', client, id, montant } : le PROPRIÉTAIRE seul.
export async function routeRetractation(req, res, corps, deps) {
  const rep = (c, o) => { res.setHeader('Cache-Control', 'no-store'); res.status(c).json(o); };
  const u = await deps.utilisateurDe(req);
  if (!u) return rep(401, { ok: false, raison: 'session' });
  const owner = String(u.id).toLowerCase();
  const post = req.method === 'POST', action = String((corps && corps.action) || '');
  if ((!post && String((req.query && req.query.vue) || '') === 'toutes') || action === 'rembourser') {
    const acc = await deps.accesDe(req);
    if (acc === undefined) return rep(503, { ok: false, raison: 'pas-su' });
    if (!acc.proprietaire) return rep(403, { ok: false, raison: 'proprietaire' });
    if (!post) { const l = await listerDemandes(); return l === undefined ? rep(503, { ok: false, raison: 'pas-su' }) : rep(200, { ok: true, demandes: l.map((d) => ({ ...vueDemande(d), client: d.owner, id: d.id, arret: !!d.arret, avant: plus(jourParis(Date.parse(d.at)), JOURS_POUR_RENDRE) })) }); }
    return rembourser(corps, deps, rep);
  }
  const ligne = await deps.ligneDe(req);
  const range = await lireLigne(owner);
  if (ligne === undefined || range === undefined) return rep(503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton abonnement. Réessaie dans un instant.' });
  const subId = ligne && ligne.abonnement_stripe, client = ligne && ligne.client_stripe;
  const deja = demandesDe(range).find((d) => d.sub === subId) || null;
  if (deja) return rep(200, { ok: true, possible: false, raison: 'deja', demande: vueDemande(deja) });
  if (!subId || !client) return rep(post ? 409 : 200, { ok: !post, possible: false, raison: 'jamais' });
  const lu = await deps.stripeApi('GET', `subscriptions/${encodeURIComponent(subId)}`);
  const sub = lu && lu.ok && lu.data && lu.data.customer === client ? lu.data : null;
  const t = deps.maintenant();
  const delai = sub ? etatDelai(sub, t) : null;
  if (delai && !delai.possible) return rep(post ? 409 : 200, { ok: !post, possible: false, raison: delai.raison, limite: delai.limite });
  const f = sub ? await deps.stripeApi('GET', 'invoices', { subscription: subId, status: 'paid', limit: 20 }) : null;
  const factures = f && f.ok && f.data && Array.isArray(f.data.data) ? f.data.data.filter((x) => x && x.customer === client) : null;
  const calcul = factures ? calculRestant(factures, t) : null;
  if (!post) return delai ? rep(200, { ok: true, possible: true, limite: delai.limite, souscrit: new Date(delai.souscrit).toISOString(), offre: ligne.plan || null, email: u.email || '', calcul: vueCalcul(calcul) }) : rep(503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton abonnement. Réessaie dans un instant.' });
  if (action !== 'confirmer') return rep(400, { ok: false, raison: 'action' });
  if (!corps || corps.consommateur !== true) return rep(409, { ok: false, raison: 'professionnel' });
  const nom = nomPropre(corps.nom);
  if (nom.length < 2) return rep(400, { ok: false, raison: 'nom' });
  // 1. RANGÉE D'ABORD, à l'heure du serveur : c'est elle qui fait foi, même si la suite rate.
  const d = { id: `r${Math.floor(t)}`, at: new Date(t).toISOString(), sub: subId, client, offre: ligne.plan || null, souscrit: delai ? new Date(delai.souscrit).toISOString() : null, limite: delai ? delai.limite : null, nom, email: String(u.email || '').slice(0, 200), calcul, arret: null, accuse: null, rendu: null };
  const r = await modifierNeutre(idRetractation(owner), (x) => { const l = demandesDe(x), v = l.find((y) => y.sub === subId); return v ? { valeur: v } : { data: { v: 1, owner, demandes: [...l, d] }, valeur: d }; });
  if (!r || !r.valeur) return rep(503, { ok: false, raison: 'pas-su', message: 'Ta demande n’a pas été enregistrée. Réessaie dans un instant.' });
  const fini = await suivre(owner, r.valeur, deps);
  if (r.valeur === d && deps.prevenir) await deps.prevenir(fini).catch(() => {});
  return rep(200, { ok: true, possible: false, raison: 'deja', demande: vueDemande(fini) });
}

// LE REMBOURSEMENT, sur le toucher du PROPRIÉTAIRE seul : le montant VU doit être celui qui est rangé ; une facture déjà rendue
// ne l'est pas deux fois (registre par facture, relu avant chaque envoi, et clé d'idempotence chez Stripe).
async function rembourser(corps, deps, rep) {
  const owner = String(corps.client || '').toLowerCase(), id = String(corps.id || '');
  if (!UUID.test(owner) || !/^r\d{10,16}$/.test(id)) return rep(400, { ok: false, raison: 'demande' });
  const l = await lireLigne(owner); if (l === undefined) return rep(503, { ok: false, raison: 'pas-su' });
  let d = demandesDe(l).find((x) => x.id === id);
  if (!d) return rep(404, { ok: false, raison: 'demande' });
  if (d.rendu) return rep(200, { ok: true, deja: true, demande: vueDemande(d) });
  if (!d.calcul) return rep(409, { ok: false, raison: 'sans-montant', message: 'Montant pas calculé : rembourse la part non écoulée dans Stripe.' });
  if (corps.montant !== d.calcul.rendre) return rep(409, { ok: false, raison: 'montant', message: 'Le montant a changé : relis-le.' });
  if (!d.arret) { d = await suivre(owner, d, deps); if (!d.arret) return rep(502, { ok: false, raison: 'arret', message: 'L’abonnement n’est pas encore arrêté chez Stripe : rien n’est remboursé.' }); }
  const faites = { ...(d.rendues || {}) };
  for (const x of d.calcul.factures) {
    if (!(x.rendre > 0) || faites[x.facture]) continue;
    const p = await deps.stripeApi('GET', 'invoice_payments', { invoice: x.facture });
    const ip = p.ok && p.data && Array.isArray(p.data.data) ? p.data.data.find((y) => y && (!y.status || y.status === 'paid') && y.payment && y.payment.payment_intent) : null;
    const pi = ip && (typeof ip.payment.payment_intent === 'string' ? ip.payment.payment_intent : ip.payment.payment_intent.id);
    const r = pi ? await deps.stripeApi('POST', 'refunds', { payment_intent: pi, amount: x.rendre, metadata: { vrm_motif: 'retractation-L221-25', vrm_demande: id } }, `vrm-retr-${id}-${x.facture}`) : null;
    if (!r || !r.ok || !r.data || !r.data.id) return rep(502, { ok: false, raison: 'stripe', message: 'Stripe a refusé le remboursement. Rien n’est marqué rendu : réessaie ou fais-le dans Stripe.', partiel: Object.keys(faites).length > 0 });
    faites[x.facture] = r.data.id;
    if (!(await changer(owner, id, (y) => ({ ...y, rendues: { ...(y.rendues || {}), [x.facture]: r.data.id } })))) return rep(503, { ok: false, raison: 'pas-su', message: 'Remboursé chez Stripe, mais pas noté ici : regarde Stripe avant de recommencer.' });
  }
  const z = await changer(owner, id, (y) => ({ ...y, rendu: { at: new Date(deps.maintenant()).toISOString(), centimes: y.calcul.rendre } }));
  return z && z.valeur ? rep(200, { ok: true, demande: vueDemande(z.valeur) }) : rep(503, { ok: false, raison: 'pas-su' });
}
