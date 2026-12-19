// ── LE PARTAGE AVEC LE PROPRIÉTAIRE DU GROUPE, CÔTÉ SERVEUR (19 déc., brouillon 070) ──
// Actions `partage-…` de `api/compte.js?mode=communaute` (aucune fonction api/ ajoutée) :
//   partage-etat    { groupe }                                   (jeton de l'appelant)
//   partage-decider { groupe, autorise, portee, marques, champs, version }  (jeton de l'appelant)
//   partage-arreter { groupe }                                   (jeton de l'appelant)
//   partage-publier { ventes, achats }                           (jeton de l'appelant)
//   partage-membres { groupe, page }  LA SEULE lecture du propriétaire : clé de service, avec l'identité
//                   VÉRIFIÉE de la session (`utilisateur.id`, jamais un champ du corps) ; la base revérifie
//                   propriétaire, membre accepté, consentement pour LUI, puis projette (marques et champs
//                   masqués retirés). Ici, une seconde barrière en liste blanche (`projeterMembre`) et la
//                   progression calculée par la règle de « Mes chiffres ». Aucune écriture, aucune action.
// TROIS ÉTATS : 200 lu/fait · 503 `non-installe` (le 070 manque) · 503 `pas-su` · 4xx un refus RÉEL.
import { rpcEquipe } from './equipe.js';
import { sbCle } from './cle.js';
import { projeterMembre, CHAMPS, PORTEES, VERSION_TEXTE } from '../../src/communaute/partageGroupe.js';

export const PARTAGE_NON_INSTALLE = "Le partage avec le propriétaire du groupe n'est pas encore activé sur ta base.";
const PAS_SU = "Je n'ai pas pu joindre la base — rien n'a changé. Réessaie dans un instant.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const RAISONS_PARTAGE = {
  session: 'Reconnecte-toi pour continuer.',
  abonnement: 'Ton abonnement est nécessaire pour voir les chiffres de tes membres.',
  groupe: "Ce groupe n'existe plus ou il est fermé.",
  'pas-membre': "Tu ne fais pas partie de ce groupe.",
  'pas-proprietaire': 'Seul le propriétaire du groupe voit les chiffres de ses membres.',
  proprietaire: "C'est ton groupe : tu n'as rien à partager avec toi-même.",
  version: "Le texte a changé : relis-le avant de choisir.",
  portee: 'Choisis : la liste et les chiffres, ou les chiffres seulement.',
  champs: 'Information inconnue.',
  marques: '50 marques au plus.',
  decision: 'Choisis : Autoriser ou Ne pas partager.',
  forme: "Ce que l'app a envoyé n'a pas la bonne forme : rien n'a été rangé.",
  'rien-a-partager': "Tu ne partages rien : rien n'a été envoyé.",
};
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export async function routeGroupePartage(req, res, { corps, qui, action, utilisateur, service = process.env.SUPABASE_SERVICE_KEY || '', maintenant = Date.now() }) {
  const dire = (code, c) => res.status(code).json(c);
  const nonInstalle = () => dire(503, { ok: false, erreur: 'non-installe', message: PARTAGE_NON_INSTALLE });
  const pasSu = () => dire(503, { ok: false, erreur: 'pas-su', message: PAS_SU });
  const refus = (raison, code = 400) => dire(raison === 'session' ? 401 : raison === 'abonnement' ? 403 : code,
    { ok: false, erreur: raison, message: RAISONS_PARTAGE[raison] || `La base a refusé (${raison}).` });
  const c = corps || {};
  const groupe = String(c.groupe || '');
  if (!utilisateur || !utilisateur.id) return refus('session');
  const appel = async (nom, args, auth = qui) => {
    const r = await rpcEquipe(nom, args, auth);
    if (r.etat === 'absent') { nonInstalle(); return undefined; }
    const d = r.etat === 'ok' ? objet(r.data) : null;
    if (!d) { pasSu(); return undefined; }
    if (d.ok !== true) { refus(String(d.raison || 'inconnue'), ['groupe', 'pas-membre', 'pas-proprietaire'].includes(d.raison) ? 404 : 400); return undefined; }
    return d;
  };
  const besoinGroupe = () => (UUID_RE.test(groupe) ? true : (refus('groupe', 404), false));

  if (action === 'partage-etat') {
    if (!besoinGroupe()) return;
    const d = await appel('vrm_gp_etat', { p_groupe: groupe });
    if (!d) return;
    const cs = objet(d.consentement);
    return dire(200, { ok: true, proprietaire: d.proprietaire === true, groupe: String(d.groupe || ''), proprietaireNom: String(d.proprietaire_nom || ''),
      version: String(d.version || VERSION_TEXTE), statut: d.statut || null, aDemander: d.a_demander === true, actif: d.actif === true,
      consentement: cs ? { decision: cs.decision, portee: cs.portee, marques: Array.isArray(cs.marques) ? cs.marques : [], champs: Array.isArray(cs.champs) ? cs.champs : [], decideLe: cs.decide_le || null } : null });
  }
  if (action === 'partage-decider') {
    if (!besoinGroupe()) return;
    if (typeof c.autorise !== 'boolean') return refus('decision');
    const portee = PORTEES.includes(c.portee) ? c.portee : null;
    if (!portee) return refus('portee');
    const champs = Array.isArray(c.champs) ? c.champs.map(String) : [];
    if (champs.some((x) => !CHAMPS.includes(x))) return refus('champs');
    const marques = Array.isArray(c.marques) ? c.marques.map((x) => String(x).slice(0, 41)) : [];
    if (marques.length > 50) return refus('marques');
    const d = await appel('vrm_gp_decider', { p_groupe: groupe, p_autorise: c.autorise, p_portee: portee, p_marques: marques, p_champs: champs, p_version: String(c.version || '') });
    if (!d) return;
    return dire(200, { ok: true, decision: d.decision, portee: d.portee, marques: d.marques || [], champs: d.champs || [] });
  }
  if (action === 'partage-arreter') {
    if (!besoinGroupe()) return;
    const d = await appel('vrm_gp_arreter', { p_groupe: groupe });
    if (!d) return;
    return dire(200, { ok: true, arrete: d.arrete === true });
  }
  if (action === 'partage-publier') {
    const v = c.ventes == null ? null : c.ventes, a = c.achats == null ? null : c.achats;
    if ((v !== null && !Array.isArray(v)) || (a !== null && !Array.isArray(a))) return refus('forme');
    if (JSON.stringify([v, a]).length > 1048576) return refus('forme', 413);
    const d = await appel('vrm_gp_publier', { p_ventes: v, p_achats: a });
    if (!d) return;
    return dire(200, { ok: true, ventes: d.ventes, achats: d.achats });
  }
  if (action === 'partage-membres') {
    if (!besoinGroupe()) return;
    if (!service) return pasSu();
    const page = Math.max(0, Math.min(1000, Math.floor(Number(c.page) || 0)));
    const d = await appel('vrm_gp_lire_proprietaire', { p_demandeur: utilisateur.id, p_groupe: groupe, p_page: page }, sbCle(service));
    if (!d) return;
    const membres = Array.isArray(d.membres) ? d.membres.map((m) => projeterMembre(m, maintenant)).filter(Boolean) : null;
    if (!membres) return pasSu();
    return dire(200, { ok: true, groupe: String(d.groupe || ''), page, n: Number(d.n) || 0, partagent: Number(d.partagent) || 0, membres });
  }
  return refus('inconnue');
}
