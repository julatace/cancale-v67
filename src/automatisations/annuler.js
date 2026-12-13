// ── src/automatisations/annuler.js — « ANNULER UN GESTE » (13 déc., apercu-annuler) ─────────────────────────────
// Julien (13 déc., « oui ») : depuis « Ce que VRM a fait », un bouton « Annuler » sur les gestes RÉVERSIBLES seulement.
// Règle PURE (exécutée par scripts/audit-annuler-geste.cjs) :
//   · baisse de prix Vinted ⇒ remettre l'ANCIEN prix LU DANS L'ENTRÉE (`prix.de`), jamais deviné ; la commande part avec le
//     prix VU = le prix posé par la baisse (`prix.vers`) : s'il a changé chez Vinted, l'extension ne touche à rien
//     (`prixAvant`, code « prix-change ») ; un geste plus récent sur la même annonce (baisse, modification) ⇒ refusé ICI,
//     avant tout envoi (« le prix a bougé depuis, rien fait ») ;
//   · annonce masquée par VRM (vendue ailleurs) ⇒ la remettre en vue (`afficher`) ; déjà remise en vue ⇒ rien ;
//   · offre acceptée ou refusée, contre-offre, message, favori, bordereau, publication, republication, facture ⇒
//     IRRÉVERSIBLE : aucun bouton, une phrase « ne s'annule pas » sous « Pourquoi ? » ;
//   · tout le reste (constaté chez Vinted, numéros, e-mails, colis…) : ni bouton ni phrase.
// L'envoi passe par le chemin existant (`envoyerGeste` : la porte `peutAgir`, la file exécutée par l'extension, les
// gardes de l'extension) après SA confirmation. SA demande est notée (`vrm_annulations`, ligne `main`) : le journal la
// montre comme SON geste (« Annulé par toi »), liée à l'entrée d'origine par sa clé, avec l'issue relue de la commande.

export const CLE_ANNULATIONS = 'vrm_annulations';
export const ANNULATIONS_MAX = 200;

// Les gestes qui ne se reprennent pas sur le site.
export const IRREVERSIBLES = Object.freeze(['offre_acceptee', 'offre_refusee', 'offre_faite', 'message_envoye', 'favori', 'favori_offre',
  'bordereau', 'bordereau_demande', 'lbc_publication', 'republication', 'facture_envoyee']);
// Ce qui change le prix d'une annonce après coup (alors l'ancien prix n'est plus « celui d'avant »).
const TOUCHE_PRIX = ['baisse_prix', 'annonce_modifiee'];

const idOk = (v) => (v != null && /^\d{4,15}$/.test(String(v)) ? String(v) : null);
const uidOk = (v) => (v != null && /^\d{1,20}$/.test(String(v)) ? String(v) : null);
const cents = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };

// La clé STABLE d'une entrée du journal : sa source, son compte, son heure, sa sorte, son annonce.
export function cleEntree(e) {
  if (!e || typeof e !== 'object' || !Number.isFinite(Number(e.at))) return null;
  const c = e.cle || {};
  return [String(e.source || ''), String(e.compte || ''), String(Math.round(Number(e.at))), String(e.type || ''), String(c.item || c.tx || '')].join('|').slice(0, 160);
}

// Ce que le bouton « Annuler » peut faire pour l'entrée `e`, vu TOUT le journal (`tous`) et les annulations déjà demandées.
// Rend :
//   { ok: true, geste, distGeste, compte, args, deC?, versC?, id }   — un bouton ;
//   { non: 'irreversible' }                                          — pas de bouton, la phrase sous « Pourquoi ? » ;
//   { non: 'a-bouge' | 'deja' | 'incomplet' }                        — pas de bouton, la raison dite ;
//   null                                                             — rien (ce n'est pas un geste de VRM à reprendre).
export function annulation(e, tous, annulations) {
  if (!e || typeof e !== 'object') return null;
  if (IRREVERSIBLES.includes(e.type)) return { non: 'irreversible' };
  if (e.type !== 'baisse_prix' && e.type !== 'annonce_masquee') return null;
  if (e.resultat !== 'ok' || (e.site && e.site !== 'vinted')) return null;   // un geste pas fait (refusé, en attente) n'a rien à reprendre
  const id = idOk(e.cle && e.cle.item), compte = uidOk(e.compte), cle = cleEntree(e);
  if (!id || !compte || !cle) return { non: 'incomplet' };
  const reg = annulations && typeof annulations === 'object' ? annulations : {};
  if (reg[cle]) return { non: 'deja' };
  const t = Number(e.at);
  const apres = (types) => (Array.isArray(tous) ? tous : []).some((x) => x && x !== e && types.includes(x.type) && Number(x.at) > t
    && String(x.compte || '') === compte && idOk(x.cle && x.cle.item) === id);
  if (e.type === 'annonce_masquee') {
    if (apres(['annonce_demasquee'])) return { non: 'deja' };
    return { ok: true, geste: 'masquer', distGeste: 'afficher', compte, id, args: { id } };
  }
  const deC = cents(e.prix && e.prix.de), versC = cents(e.prix && e.prix.vers);
  if (!Number.isInteger(deC) || !Number.isInteger(versC) || !(deC > versC)) return { non: 'incomplet' };
  if (apres(TOUCHE_PRIX)) return { non: 'a-bouge' };
  return { ok: true, geste: 'modifier', distGeste: 'modifier', compte, id, deC, versC, args: { id, prixAvant: versC / 100, prix: deC / 100 } };
}

// La demande notée après SON « Oui » (et seulement si la commande est déposée) : le registre, borné, le plus récent gardé.
export function avecAnnulation(reg, cle, { at, cmd, type, id, compte }) {
  const r = reg && typeof reg === 'object' ? { ...reg } : {};
  if (!cle) return r;
  r[cle] = { at: Math.round(Number(at) || Date.now()), cmd: String(cmd || '').slice(0, 80), type: String(type || '').slice(0, 30), id: String(id || '').slice(0, 15), compte: String(compte || '').slice(0, 20) };
  const ks = Object.keys(r).sort((a, b) => (r[b].at || 0) - (r[a].at || 0));
  for (const k of ks.slice(ANNULATIONS_MAX)) delete r[k];
  return r;
}

// SES annulations comme lignes du journal (type `annulation`, liées à l'entrée d'origine par `origine`).
export function evenementsAnnulations(reg) {
  if (!reg || typeof reg !== 'object') return [];
  const out = [];
  for (const [cle, a] of Object.entries(reg)) {
    if (!a || !Number.isFinite(Number(a.at))) continue;
    out.push({ at: Number(a.at), type: 'annulation', site: 'vinted', compte: uidOk(a.compte), cle: { item: idOk(a.id) }, origine: cle, origineType: a.type, cmd: a.cmd || null, resultat: 'demande', source: 'annulations' });
  }
  return out;
}
