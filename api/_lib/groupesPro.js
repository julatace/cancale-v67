// ── LES GROUPES « PRO », CÔTÉ SERVEUR (1er déc.) ─────────────────────────────
// Migration 051 (supabase/migrations/051-communaute-groupes-pro.sql), PAS APPLIQUÉE
// tant que Julien ne l'a pas collée. Toutes les garanties vivent dans la BASE
// (identité tirée du jeton, rôles, partage choisi par le membre, vitrine éteinte
// par défaut, analyses agrégées à partir de 3 vendeurs, effacement par
// déclencheurs). Cette route RELAIE, avec le JETON DE L'APPELANT (jamais la clé de
// service), dans `api/compte.js?mode=communaute` (aucune fonction api/ ajoutée) :
//   pro-lire · pro-creer · pro-reglages · pro-apercu · pro-demander · pro-decider ·
//   pro-retirer · pro-role · pro-membres · pro-vue · pro-vu · pro-vitrine ·
//   pro-publier · pro-classement · pro-courbes · pro-analyses
// TROIS ÉTATS : 200 lu/fait · 503 `non-installe` (la 051 manque : l'écran garde
// l'ancien parcours et le dit) · 503 `pas-su` · 4xx un refus RÉEL, dit en clair.
import { rpcEquipe } from './equipe.js';
import { sbCle } from './cle.js';
import { RAISONS_ACCOMP, PARTAGES, codeLu, CODE_RE } from './accompagnement.js';

export const PRO_NON_INSTALLE = "Le tableau de bord des groupes n'est pas encore activé sur ta base.";
const PAS_SU = "Je n'ai pas pu joindre la base — rien n'a changé. Réessaie dans un instant.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLE_RE = /^[0-9]{4}(-W[0-9]{2}|-[0-9]{2})?$/;
export const VISIBILITES = ['invitation', 'public'];
export const FILTRES = ['tous', 'attente', 'accepte', 'coachs', 'partagent', 'silencieux'];
export const TRIS = ['recent', 'nom', 'actif'];
const POIDS_MAX = 262144;

export const RAISONS_PRO = {
  ...RAISONS_ACCOMP,
  visibilite: "Choisis qui peut entrer : sur invitation, ou public.",
  regles: 'Les règles font 2 000 caractères au plus, sans « < » ni « > ».',
  'pas-equipe': 'Seuls le propriétaire et les coachs du groupe peuvent faire ça.',
  'pas-proprietaire': 'Seul le propriétaire du groupe peut faire ça.',
  'pas-membre': "Tu ne fais pas partie de ce groupe.",
  role: 'Rôle inconnu : coach ou membre.',
  'trop-coachs': 'Ce groupe a déjà 50 coachs.',
  'groupe-plein': 'Ce groupe est complet.',
  'trop-demandes': 'Ce groupe a déjà 2 000 demandes en attente : réessaie plus tard.',
  periode: 'Période inconnue.',
};

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const texte = (v, max) => String(v == null ? '' : v).trim().slice(0, max + 1);

export async function routeGroupesPro(req, res, { corps, qui, action }) {
  const dire = (code, c) => res.status(code).json(c);
  const nonInstalle = () => dire(503, { ok: false, erreur: 'non-installe', message: PRO_NON_INSTALLE });
  const pasSu = () => dire(503, { ok: false, erreur: 'pas-su', message: PAS_SU });
  const refus = (raison, code = 400) => dire(raison === 'session' ? 401 : raison === 'abonnement' ? 403 : code,
    { ok: false, erreur: raison, message: RAISONS_PRO[raison] || `La base a refusé (${raison}).` });
  const c = corps || {};
  const uuid = (k, raison) => { const v = String(c[k] || ''); return UUID_RE.test(v) ? v : (refus(raison, 404), null); };

  // ── LES LECTURES (la forme est vérifiée, jamais supposée) ──
  const lecture = async (nom, args, forme) => {
    const r = await rpcEquipe(nom, args, qui);
    if (r.etat === 'absent') return nonInstalle();
    if (r.etat !== 'ok') return pasSu();
    const d = objet(r.data);
    if (!d) return refus('session');
    if (d.acces === false) return refus('abonnement');
    if (d.erreur) return refus(String(d.erreur), d.erreur === 'periode' ? 400 : 404);
    const sortie = forme(d);
    return sortie ? dire(200, { ok: true, ...sortie }) : pasSu();
  };
  if (action === 'pro-lire') return lecture('vrm_accomp_pro_lire', {}, (d) => (Array.isArray(d.equipe) && Array.isArray(d.rejoints)
    ? { pro: { equipe: d.equipe, rejoints: d.rejoints, niveau: Number(d.niveau) || 0, analyses: d.analyses === true, publie: objet(d.publie) } } : null));
  if (action === 'pro-membres') {
    const g = uuid('groupe', 'pas-equipe'); if (!g) return;
    const f = FILTRES.includes(c.filtre) ? c.filtre : 'tous', t = TRIS.includes(c.tri) ? c.tri : 'recent';
    const page = Math.max(0, Math.min(10000, Math.floor(Number(c.page) || 0))), taille = Math.max(1, Math.min(100, Math.floor(Number(c.taille) || 50)));
    return lecture('vrm_accomp_pro_membres', { p_groupe: g, p_recherche: texte(c.recherche, 40).slice(0, 40), p_filtre: f, p_tri: t, p_page: page, p_taille: taille },
      (d) => (Array.isArray(d.lignes) ? { total: Number(d.total) || 0, page: d.page, taille: d.taille, lignes: d.lignes, compte: objet(d.compte) } : null));
  }
  if (action === 'pro-vue' || action === 'pro-vu') {
    const k = action === 'pro-vue' ? 'membre' : 'adhesion';
    const id = uuid(k, action === 'pro-vue' ? 'pas-equipe' : 'adhesion'); if (!id) return;
    return lecture(action === 'pro-vue' ? 'vrm_accomp_pro_vue' : 'vrm_accomp_pro_ce_que_voit', action === 'pro-vue' ? { p_membre: id } : { p_adhesion: id },
      (d) => (objet(d.vue) ? { vue: d.vue } : null));
  }
  if (action === 'pro-classement') {
    const g = uuid('groupe', 'pas-membre'); if (!g) return;
    const cle = String(c.cle || ''); if (!CLE_RE.test(cle)) return refus('periode');
    return lecture('vrm_accomp_pro_classement', { p_groupe: g, p_cle: cle },
      (d) => (Array.isArray(d.lignes) ? { classement: { role: d.role, cle: d.cle, membres: Number(d.membres) || 0, partagent: Number(d.partagent) || 0, lignes: d.lignes } } : null));
  }
  if (action === 'pro-courbes') {
    const g = uuid('groupe', 'pas-membre'); if (!g) return;
    const cles = Array.isArray(c.cles) ? c.cles.map(String) : [];
    const ids = Array.isArray(c.membres) ? c.membres.map(String) : [];
    if (!cles.length || cles.length > 12 || !cles.every((k) => CLE_RE.test(k)) || ids.length > 8 || !ids.every((x) => UUID_RE.test(x))) return refus('periode');
    return lecture('vrm_accomp_pro_courbes', { p_groupe: g, p_cles: cles, p_membres: ids },
      (d) => (Array.isArray(d.series) ? { courbes: { series: d.series, mediane: Array.isArray(d.mediane) ? d.mediane : null } } : null));
  }
  if (action === 'pro-analyses') {
    const g = uuid('groupe', 'pas-membre'); if (!g) return;
    const axe = c.axe === 'modele' ? 'modele' : c.axe === 'marque' ? 'marque' : null;
    const de = Math.floor(Number(c.debut)), a = Math.floor(Number(c.fin));
    if (!axe || !Number.isFinite(de) || !Number.isFinite(a) || de < 0 || a < de || a > 100000) return refus('periode');
    return lecture('vrm_accomp_pro_analyses', { p_groupe: g, p_axe: axe, p_debut: de, p_fin: a },
      (d) => (Array.isArray(d.lignes) ? { analyses: d } : null));
  }

  // ── LES ÉCRITURES ──
  let nom, args;
  if (action === 'pro-creer' || action === 'pro-reglages') {
    const n = texte(c.nom, 60), d = texte(c.description, 500), vis = String(c.visibilite || ''), reg = texte(c.regles, 2000);
    if (n.length < 2 || n.length > 60 || /[@<>]/.test(n)) return refus('nom-groupe');
    if (d.length > 500 || /[<>]/.test(d)) return refus('description');
    if (!VISIBILITES.includes(vis)) return refus('visibilite');
    if (reg.length > 2000 || /[<>]/.test(reg)) return refus('regles');
    if (action === 'pro-creer') {
      const q = texte(c.createur, 40); if (q.length < 2 || q.length > 40 || /[@<>]/.test(q)) return refus('nom');
      nom = 'vrm_accomp_pro_creer'; args = { p_nom: n, p_description: d, p_createur: q, p_visibilite: vis, p_regles: reg };
    } else {
      const g = uuid('groupe', 'pas-proprietaire'); if (!g) return;
      nom = 'vrm_accomp_pro_reglages'; args = { p_groupe: g, p_nom: n, p_description: d, p_visibilite: vis, p_regles: reg };
    }
  } else if (action === 'pro-apercu' || action === 'pro-demander') {
    const code = codeLu(c.code); if (!CODE_RE.test(code)) return refus('code', 404);
    if (action === 'pro-apercu') { nom = 'vrm_accomp_pro_apercu'; args = { p_code: code }; }
    else {
      const q = texte(c.nom, 40); if (q.length < 2 || q.length > 40 || /[@<>]/.test(q)) return refus('nom');
      const p = c.partage == null ? 'rien' : String(c.partage);   // PAR DÉFAUT RIEN
      if (!PARTAGES.includes(p)) return refus('partage');
      nom = 'vrm_accomp_pro_demander'; args = { p_code: code, p_nom: q, p_partage: p };
    }
  } else if (action === 'pro-decider' || action === 'pro-retirer') {
    const m = uuid('membre', 'pas-equipe'); if (!m) return;
    nom = action === 'pro-decider' ? 'vrm_accomp_pro_decider' : 'vrm_accomp_pro_retirer';
    args = action === 'pro-decider' ? { p_membre: m, p_oui: c.oui === true } : { p_membre: m };
  } else if (action === 'pro-role') {
    const m = uuid('membre', 'pas-proprietaire'); if (!m) return;
    if (c.role !== 'coach' && c.role !== 'membre') return refus('role');
    nom = 'vrm_accomp_pro_role'; args = { p_membre: m, p_role: c.role };
  } else if (action === 'pro-vitrine') {
    const a = uuid('adhesion', 'adhesion'); if (!a) return;
    // Seul un `true` explicite allume : tout le reste éteint.
    nom = 'vrm_accomp_pro_vitrine'; args = { p_adhesion: a, p_classement: c.classement === true, p_analyses: c.analyses === true };
  } else if (action === 'pro-publier') {
    const pe = c.perf == null ? null : objet(c.perf), an = c.analyses == null ? null : objet(c.analyses);
    if ((c.perf != null && !pe) || (c.analyses != null && !an)) return refus('forme');
    if (JSON.stringify(pe || '').length + JSON.stringify(an || '').length > POIDS_MAX) return refus('trop-lourd', 413);
    nom = 'vrm_accomp_pro_publier'; args = { p_perf: pe, p_analyses: an };
  } else return dire(400, { ok: false, erreur: 'action', message: 'Action inconnue.' });

  const r = await rpcEquipe(nom, args, qui);
  if (r.etat === 'absent') return nonInstalle();
  if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
  if (r.data.ok !== true) {
    const raison = String(r.data.raison || 'inconnue');
    return refus(raison, raison === 'code' || raison === 'adhesion' ? 404 : raison === 'trop-lourd' ? 413 : 409);
  }
  const { ok: _ok, ...reste } = r.data;
  return dire(200, { ok: true, ...reste });
}

// « Fermer mon compte » (clé de service) — AVANT `vrm_accomp_effacer` : 0 si la base
// n'a pas la 051, `null` si elle n'a pas répondu.
export async function effacerGroupesPro(owner, SERVICE) {
  if (!UUID_RE.test(String(owner || '')) || !SERVICE) return null;
  const r = await rpcEquipe('vrm_accomp_pro_effacer', { p_owner: owner }, sbCle(SERVICE));
  if (r.etat === 'absent') return 0;
  if (r.etat !== 'ok') return null;
  const n = Number(r.data);
  return Number.isFinite(n) ? n : null;
}
