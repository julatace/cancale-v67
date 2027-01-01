// ════════════════════════════════════════════════════════════════════════════
//  « COMBIEN JE PAIE SI JE CHANGE ? » — la demande et les phrases (26 déc. 2026 — Julien : « mets aussi le prorata, si une personne
//  change l'abonnement »). Le dessin : ApercuProrata.jsx. Récit : docs/passation/2026-12-26-prorata.md.
// ════════════════════════════════════════════════════════════════════════════
//  Chaque montant vient du SERVEUR, qui le lit chez Stripe (api/_lib/apercu-changement.js) : rien n'est calculé ici.
//  Aperçu illisible ⇒ on le dit et RIEN n'est proposé à confirmer. Règles pures (réseau injecté) : scripts/audit-prorata-ecran.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';
const entier = (n) => Number.isInteger(n) && n >= 0;

// (29 déc., revue api) Le refus du serveur dit DANS LA LANGUE choisie, par son code stable (`erreur`) — jamais sa phrase
// française quand le code est connu ; code inconnu ⇒ la phrase du serveur (repli).
const ERREURS_OFFRE = { 'base-injoignable': 'offreErr.base', stripe: 'offreErr.stripe', aucun: 'offreErr.aucun', pause: 'offreErr.pause', cgv: 'offreErr.cgv',
  'pro-ferme': 'offreErr.fermee', 'extension-ferme': 'offreErr.fermee', 'illimite-ferme': 'offreErr.fermee', 'annuel-ferme': 'offreErr.fermee', bientot: 'offreErr.fermee', ferme: 'ab29.err.ferme',
  proprietaire: 'offreErr.proprietaire', plan: 'offreErr.inconnue' };
export function messageRefusOffre(j) {
  const code = j && typeof j.erreur === 'string' ? j.erreur : '';
  return ERREURS_OFFRE[code] ? tr(ERREURS_OFFRE[code]) : (j && j.message) || '';
}

// Un aperçu montrable : tous ses montants sont lus. Un seul manque ⇒ false (jamais un « 0 € » par défaut).
export function apercuLisible(a) {
  if (!a || typeof a !== 'object' || !entier(a.aujourdhui)) return false;
  if (a.sens === 'monte') return entier(a.montantVu) && Number.isInteger(a.dateProrata) && (a.prochain ? entier(a.prochain.centimes) && !!a.prochain.le : !!a.arretLe);
  if (a.sens === 'descend') return a.aujourdhui === 0 && !!a.gardeJusquau && !!a.prochain && entier(a.prochain.centimes);
  if (a.sens === 'site') return a.aujourdhui === 0 && (a.prochain ? entier(a.prochain.centimes) && !!a.prochain.le : !!a.arretLe);
  return false;
}

// LA phrase : { cle, v } — v en valeurs brutes (centimes, dates ISO), mises en forme par l'écran.
export function phraseApercu(a) {
  if (!apercuLisible(a)) return null;
  const p = a.prochain || {};
  if (a.sens === 'descend') return { cle: a.plan === a.planActuel ? 'prorata.descendRythme' : 'prorata.descend', v: { puis: p.centimes, date: a.gardeJusquau, plan: a.planActuel } };
  if (a.sens === 'site') return a.prochain ? { cle: 'prorata.site', v: { puis: p.centimes, date: p.le } } : { cle: 'prorata.rienArret', v: { date: a.arretLe } };
  const rien = a.aujourdhui === 0;
  if (!a.prochain) return { cle: rien ? 'prorata.rienArret' : 'prorata.payeArret', v: { du: a.aujourdhui, date: a.arretLe } };
  return { cle: rien ? 'prorata.rien' : 'prorata.paye', v: { du: a.aujourdhui, puis: p.centimes, date: p.le } };
}

// Le détail, ligne par ligne : ce qui s'additionne pour donner « aujourd'hui ». [{ cle, centimes (signé) }].
export function lignesApercu(a) {
  if (!apercuLisible(a) || a.sens !== 'monte') return [];
  const l = [];
  if (entier(a.nouveau) && a.nouveau > 0 && entier(a.credit) && a.credit > 0) l.push({ cle: 'prorata.l.nouveau', centimes: a.nouveau }, { cle: 'prorata.l.credit', centimes: -a.credit });
  if (entier(a.solde) && a.solde > 0) l.push({ cle: 'prorata.l.solde', centimes: -a.solde });
  if (entier(a.reporte) && a.reporte > 0) l.push({ cle: 'prorata.l.reporte', centimes: -a.reporte });
  return l;
}
export const resteAvoir = (a) => (a && Number.isInteger(a.soldeReste) && a.soldeReste > 0 ? a.soldeReste : 0);

const poster = async (mode, corps, entetes, chercher) => {
  const r = await chercher('/api/compte?mode=' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes ? entetes() : {}) }, body: JSON.stringify(corps) });
  const j = await r.json().catch(() => ({}));
  return { ok: !!(r.ok && j && j.ok), code: r.status, j: j || {} };
};

// Lire l'aperçu (rien n'est écrit). { ok, apercu } · { ok: false, raison: 'reseau' | 'illisible' | <erreur du serveur>, message }.
export async function lireApercu({ mode = 'changer-plan', corps, entetes, chercher = fetch }) {
  try {
    const x = await poster(mode, { ...corps, apercu: true }, entetes, chercher);
    if (!x.ok) return { ok: false, raison: x.j.erreur || 'illisible', message: messageRefusOffre(x.j) };
    if (x.j.inchange || (x.j.apercu && x.j.apercu.sens === 'meme')) return { ok: false, raison: 'inchange', message: '' };
    return apercuLisible(x.j.apercu) ? { ok: true, apercu: x.j.apercu } : { ok: false, raison: 'illisible', message: '' };
  } catch (_) { return { ok: false, raison: 'reseau', message: '' }; }
}

// LE CHANGEMENT : aperçu → SA confirmation → le vrai changement à la date de CET aperçu. L'aperçu a vieilli (10 minutes) ou le montant a
// changé ⇒ il est relu et REDEMANDÉ, jamais confirmé à sa place.
//   demander(apercu, note) → true / false ; note : '' · 'apercu-perime' · 'montant-change'.
//   rend { annule } · { ok: true, j, apercu } · { ok: false, raison, message, j } ; raison 'inconnu' : parti, réponse perdue.
export async function changerAvecApercu({ corps, entetes, demander, chercher = fetch, maintenant = Date.now }) {
  let lu = await lireApercu({ corps, entetes, chercher }), note = '';
  for (let tour = 0; tour < 5; tour++) {
    if (!lu.ok) return lu;
    const a = lu.apercu, vuLe = maintenant();
    if (!(await demander(a, note))) return { annule: true };
    // Dix minutes comptées sur CET appareil (son horloge peut être fausse, pas la durée) ; le serveur revérifie avec la sienne.
    if (maintenant() - vuLe >= (Number(a.valideS) || 600) * 1000) { lu = await lireApercu({ corps, entetes, chercher }); note = 'apercu-perime'; continue; }
    let x;
    try { x = await poster('changer-plan', { ...corps, cgv: true, accesImmediat: true, ...(a.sens === 'monte' ? { dateProrata: a.dateProrata, montantVu: a.montantVu } : {}) }, entetes, chercher); }
    catch (_) { return { ok: false, raison: 'inconnu', message: '', j: {} }; }
    if (x.ok) return { ok: true, j: x.j, apercu: a };
    if (['apercu-perime', 'montant-change'].includes(x.j.erreur)) { note = x.j.erreur; lu = apercuLisible(x.j.apercu) ? { ok: true, apercu: x.j.apercu } : { ok: false, raison: 'illisible', message: '' }; continue; }
    return { ok: false, raison: x.j.erreur || 'autre', message: messageRefusOffre(x.j), j: x.j };
  }
  return { ok: false, raison: 'illisible', message: '' };
}
