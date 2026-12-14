// ═══════════════════════════════════════════════════════════════════════════
// L'ADMINISTRATION — TOUT CE QUI SE PASSE DANS VRM (7 déc. 2026, lot 3)
// `/api/compte?mode=pilotage&quoi=tableau`
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « je devrais avoir un tableau de bord pour le compte administrateur
// sur tout ce qui se passe dans l'application, avec toutes les statistiques des
// utilisateurs. Je veux absolument tout. »
// Le tableau « Ton entreprise » (api/_lib/pilotage.js) donne inscrits, actifs, abonnés,
// revenus, incidents ouverts, plantages, satisfaction ; la liste des comptes et la santé
// des e-mails sont dans api/_lib/admin-comptes.js. ICI, ce qui manquait :
//   · l'ACTIVITÉ captée : transactions Vinted par jour (ventes / achats, finalisées, en
//     cours, annulées) et le volume d'argent (prix de vente, euros seulement), annonces en
//     ligne, dernière lecture des autres sites ;
//   · la GARDE de l'extension : captchas, refus 403/429, pauses, prudence, par jour ;
//   · les SONDES de /api/sante (état de chaque composant) et l'HISTORIQUE des incidents ;
//   · les DÉSINSCRITS (journal anonyme des suppressions de compte) ;
//   · le SUPPORT (signalements, demandes d'aide : des nombres) ;
//   · la COMMUNAUTÉ (profils, conversations, messages, groupes, signalements : des nombres) ;
//   · les QUOTAS (fonctions serverless ; l'egress et les erreurs serveur ne se lisent pas
//     d'ici : « — » avec la raison).
//
// QUI : le PROPRIÉTAIRE de l'installation seul, la MÊME porte que le lot 1
// (`proprietaireInstallation` : `VRM_OWNER_UID`, sinon `vrm_reglages.proprietaire`) ; le
// jeton est vérifié AVANT par `vendeurExige` (api/compte.js), la clé de service n'est
// utilisée qu'APRÈS. Un autre compte ⇒ 403 et RIEN n'est lu ; propriétaire pas su ⇒ 503.
//
// VIE PRIVÉE : que des AGRÉGATS. Aucun e-mail, aucun identifiant de vendeur, aucun titre
// d'article, aucun acheteur, aucun texte de message ne sort d'ici (le banc le vérifie :
// scripts/tests/admin-tableau.test.mjs). Les lectures projettent des SCALAIRES (§4.4) —
// jamais `select=data` —, paginent (`lireTout`), et la réponse est gardée 3 minutes en
// mémoire de la fonction (jamais dans le navigateur : `no-store`).
//
// TROIS ÉTATS, BLOC PAR BLOC (§5) : la valeur lue, ou `null` avec sa raison dans
// `raisons` — jamais 0 à la place de « pas su ».
// ═══════════════════════════════════════════════════════════════════════════
import { lireTout } from './pilotage.js';
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { classifyOrderStatus } from './ventes-regle.js';
import { jourParis } from '../../src/mesuresTerrain.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const JOURS_TABLEAU = 30;
export const CACHE_MS = 3 * 60 * 1000;
// Les 12 fonctions serverless du plan Hobby (scripts/tests/admin-tableau.test.mjs vérifie
// que cette liste EST le dossier api/ : un nom de plus ou de moins y est rouge).
export const FONCTIONS_API = Object.freeze(['ai', 'compte', 'ebay', 'email-inbound', 'email-rattacher', 'push', 'relais', 'ship-reminders', 'vinted-connect', 'vinted-proxy', 'vinted-refresh', 'widget']);
export const PLAFOND_FONCTIONS = 12;
// Les sortes du carnet de l'extension (vinted-sync-extension/background.js `CARNET_SORTES`) que le tableau compte.
export const SORTES_GARDE = Object.freeze(['captcha', '403', '429', 'pause', 'prudence', 'moderation', 'deconnecte', 'refus']);
const JOUR_MS = 864e5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const ms = (x) => { if (x == null || x === '') return null; const n = Number(x); if (Number.isFinite(n) && n > 1e11) return n; const t = Date.parse(String(x)); return Number.isFinite(t) ? t : null; };

// ── LES LECTURES (toutes projetées : un nom ⇒ une requête ; le banc les sert par leur forme) ──
// `depuis` : ISO, un jour de marge (les dates Vinted portent « +01:00 » : la comparaison de
// texte n'est qu'une borne large, le tri fin se fait ici à la milliseconde).
export function requetesTableau({ depuis, proprio }) {
  const d = encodeURIComponent(depuis);
  return {
    // L'identité de la transaction n'est PAS lue : son état, sa date, son sens, son prix.
    transactions: `app_data?id=like.harvest_*_txn_*&meta->>status_updated_at=gte.${d}&select=owner,s:meta->>status,t:meta->>status_title,d:meta->>status_updated_at,sens:data->payload->transaction->>user_side,montant:data->payload->transaction->offer->price->>amount,devise:data->payload->transaction->offer->price->>currency_code`,
    enligne: 'app_data?id=like.harvest_*_enligne&select=owner,total:meta->>total,complet:meta->>complet,at:meta->>capturedAt',
    sites: 'app_data?or=(id.eq.ebay_orders,id.eq.ebay_listings,id.eq.lbc_ventes,id.eq.lbc_listings,id.eq.vc_ventes,id.eq.vc_listings)&select=owner,id,cap:meta->>capturedAt,maj:meta->>updatedAt',
    garde: 'app_data?id=like.actions_compte_*&select=owner,id,ev:data->ev,cap:data->>captcha,arr:data->>arret',
    sondes: `app_data?owner=eq.${NEUTRE}&id=eq.statut_sondes&select=comp:data->composants,inc:data->incidents`,
    suppressions: `app_data?owner=eq.${NEUTRE}&id=like.vrm_suppression_*&select=at:meta->>at,issue:meta->>issue`,
    signalements: `app_data?owner=eq.${proprio}&id=like.signalement_*&select=at:data->>at,traite:data->>traite`,
    aide: 'app_data?id=like.demande_aide_*&select=at:data->>at',
    profils: 'vrm_communaute_profils?select=cree_le&order=owner.asc',
    conversations: 'vrm_communaute_conversations?select=cree_le&order=id.asc',
    messages: 'vrm_communaute_messages?select=envoye_le&order=id.asc',
    groupes: 'vrm_communaute_groupes?select=cree_le&order=id.asc',
    signalementsCommu: 'vrm_communaute_signalements?select=le&order=id.asc',
  };
}

const listeJours = (maintenant, jours) => { const l = []; for (let k = jours - 1; k >= 0; k--) l.push(jourParis(maintenant - k * JOUR_MS)); return l; };
const centimes = (x) => { const n = Number(String(x == null ? '' : x).replace(',', '.')); return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) : null; };
// Combien de dates d'une liste tombent dans les `j` derniers jours (null si la liste n'est pas lue).
function compterDates(lignes, cle, maintenant, j = JOURS_TABLEAU) {
  if (!Array.isArray(lignes)) return null;
  let total = 0, recents = 0;
  for (const l of lignes) { total++; const t = ms(l && l[cle]); if (t != null && t <= maintenant + 6e4 && maintenant - t < j * JOUR_MS) recents++; }
  return { total, recents };
}

// ── L'ACTIVITÉ (fonction PURE) ─────────────────────────────────────────────
// Une transaction Vinted lue = un état (`status_title`) : vide ⇒ une conversation, PAS une
// vente (CLAUDE.md §5) ; sinon `classifyOrderStatus` (la règle de l'app, copie serveur) :
// finalisée / en cours / annulée. Le jour est celui de son DERNIER état (heure de Paris) :
// une vente finalisée tombe le jour où l'acheteur l'a validée. L'argent : le prix de
// l'offre des transactions finalisées, EN EUROS seulement (une autre devise est écartée
// et comptée, jamais convertie — §3 International) ; un prix illisible est compté à part.
export function assemblerActivite(lu, { maintenant = Date.now(), jours = JOURS_TABLEAU } = {}) {
  const raisons = {};
  const liste = listeJours(maintenant, jours);
  let vinted = null;
  if (Array.isArray(lu.transactions)) {
    const debut = maintenant - jours * JOUR_MS;
    const vide = () => ({ finalisees: 0, enCours: 0, annulees: 0, centimes: 0 });
    const parJour = Object.fromEntries(liste.map((j) => [j, { jour: j, ventes: vide(), achats: vide(), sensInconnu: 0 }]));
    const totaux = { ventes: vide(), achats: vide(), sensInconnu: 0, autresDevises: 0, prixIllisibles: 0, conversations: 0, vendeurs: 0 };
    const vendeurs = new Set();
    for (const r of lu.transactions) {
      const t = ms(r && r.d);
      if (t == null || t < debut || t > maintenant + 6e4) continue;
      const titre = String((r && r.t) || '').trim();
      if (!titre) { totaux.conversations++; continue; }
      const jour = parJour[jourParis(t)]; if (!jour) continue;
      const cls = classifyOrderStatus(titre);
      const cle = cls === 'completed' ? 'finalisees' : cls === 'cancelled' ? 'annulees' : 'enCours';
      const sens = r.sens === 'seller' ? 'ventes' : r.sens === 'buyer' ? 'achats' : null;
      if (!sens) { jour.sensInconnu++; totaux.sensInconnu++; continue; }
      jour[sens][cle]++; totaux[sens][cle]++;
      if (sens === 'ventes' && r.owner) vendeurs.add(String(r.owner));
      if (cle === 'finalisees') {
        if (String(r.devise || '').toUpperCase() !== 'EUR') { totaux.autresDevises++; continue; }
        const c = centimes(r.montant);
        if (c == null) { totaux.prixIllisibles++; continue; }
        jour[sens].centimes += c; totaux[sens].centimes += c;
      }
    }
    totaux.vendeurs = vendeurs.size;
    vinted = { jours: liste.map((j) => parJour[j]), totaux };
  } else raisons.activite = 'base';

  let annonces = null;
  if (Array.isArray(lu.enligne)) {
    let total = 0, comptes = 0, incomplets = 0, plusAncienne = null;
    for (const r of lu.enligne) {
      const n = Number(r && r.total); if (!Number.isFinite(n) || n < 0) continue;
      comptes++; total += n; if (String(r.complet) !== 'true') incomplets++;
      const t = ms(r.at); if (t != null && (plusAncienne == null || t < plusAncienne)) plusAncienne = t;
    }
    annonces = { total, comptes, incomplets, plusAncienne: plusAncienne == null ? null : new Date(plusAncienne).toISOString() };
  } else raisons.annonces = 'base';

  let sites = null;
  if (Array.isArray(lu.sites)) {
    const out = {};
    for (const r of lu.sites) {
      const m = /^(ebay|lbc|vc)_(orders|ventes|listings)$/.exec(String((r && r.id) || '')); if (!m) continue;
      const site = m[1], quoi = m[2] === 'listings' ? 'annonces' : 'ventes';
      const e = out[site] || (out[site] = { vendeurs: new Set(), ventes: null, annonces: null });
      if (r.owner) e.vendeurs.add(String(r.owner));
      const t = ms(r.cap) ?? ms(r.maj);
      if (t != null && (e[quoi] == null || t > e[quoi])) e[quoi] = t;
    }
    sites = ['ebay', 'lbc', 'vc'].map((s) => { const e = out[s]; return { site: s, vendeurs: e ? e.vendeurs.size : 0, ventesLues: e && e.ventes ? new Date(e.ventes).toISOString() : null, annoncesLues: e && e.annonces ? new Date(e.annonces).toISOString() : null }; });
  } else raisons.sites = 'base';
  return { jours: liste, vinted, annonces, sites, raisons };
}

// ── LA GARDE DE L'EXTENSION (fonction PURE) ────────────────────────────────
// Le carnet `ev` de chaque ligne `actions_compte_{uid}_{navigateur}` : { t, s } sur 7 jours
// (heure + sorte, rien de personnel). Un même événement porté par deux lignes est compté une fois.
// `enVerification` : comptes Vinted dont la vérification (captcha / modération) est posée MAINTENANT.
export function assemblerGarde(lignes, { maintenant = Date.now(), jours = 7 } = {}) {
  if (!Array.isArray(lignes)) return null;
  const liste = listeJours(maintenant, jours);
  const parJour = Object.fromEntries(liste.map((j) => [j, Object.fromEntries([['jour', j], ...SORTES_GARDE.map((s) => [s, 0])])]));
  const vus = new Set(), comptesTouches = new Set(), enVerif = new Set();
  for (const r of lignes) {
    const m = /^actions_compte_(\d{1,20})_[0-9a-f]{16}$/.exec(String((r && r.id) || '')); if (!m) continue;
    const uid = m[1];
    const cap = Number(r.cap); if (Number.isFinite(cap) && cap > 0 && cap <= maintenant + 6e4) enVerif.add(uid);
    for (const e of (Array.isArray(r.ev) ? r.ev : [])) {
      const t = Number(e && e.t), s = String((e && e.s) || '');
      if (!Number.isFinite(t) || !SORTES_GARDE.includes(s) || t > maintenant + 6e4 || maintenant - t >= jours * JOUR_MS) continue;
      const cle = `${uid}|${s}|${t}`; if (vus.has(cle)) continue; vus.add(cle);
      const d = parJour[jourParis(t)]; if (!d) continue;
      d[s]++; comptesTouches.add(uid);
    }
  }
  const totaux = Object.fromEntries(SORTES_GARDE.map((s) => [s, liste.reduce((x, j) => x + parJour[j][s], 0)]));
  return { jours: liste.map((j) => parJour[j]), totaux, comptesTouches: comptesTouches.size, enVerification: enVerif.size };
}

// ── LES SONDES ET LES INCIDENTS (fonction PURE) ────────────────────────────
const NOMS_COMPOSANTS = ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'];
export function assemblerSondes(lignes, { maintenant = Date.now(), jours = JOURS_TABLEAU } = {}) {
  if (!Array.isArray(lignes)) return null;
  const l = lignes[0];
  if (!l) return { composants: [], incidents: [], absentes: true };
  const comp = l.comp && typeof l.comp === 'object' ? l.comp : {};
  const composants = Object.keys(comp).filter((k) => NOMS_COMPOSANTS.includes(k)).sort((a, b) => NOMS_COMPOSANTS.indexOf(a) - NOMS_COMPOSANTS.indexOf(b)).map((k) => {
    const c = comp[k] || {};
    return { composant: k, etat: ['ok', 'degrade', 'panne'].includes(c.etat) ? c.etat : 'inconnu', at: ms(c.at) ? new Date(ms(c.at)).toISOString() : null, echecs: Number.isFinite(Number(c.echecs)) ? Number(c.echecs) : null, incident: !!c.incident };
  });
  const incidents = (Array.isArray(l.inc) ? l.inc : []).map((x) => ({ composant: String((x && x.composant) || ''), debut: ms(x && x.debut), fin: ms(x && x.fin), dureeMin: Number.isFinite(Number(x && x.dureeMin)) ? Number(x.dureeMin) : null }))
    .filter((x) => NOMS_COMPOSANTS.includes(x.composant) && x.debut != null && maintenant - x.debut < jours * JOUR_MS)
    .sort((a, b) => b.debut - a.debut).slice(0, 50)
    .map((x) => ({ ...x, debut: new Date(x.debut).toISOString(), fin: x.fin == null ? null : new Date(x.fin).toISOString() }));
  return { composants, incidents, absentes: false };
}

// ── LES DÉSINSCRITS (fonction PURE) : le journal anonyme des suppressions (api/_lib/suppression-compte.js). ──
export function assemblerDesinscrits(lignes, { maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes)) return null;
  const ok = lignes.filter((l) => l && l.issue === 'supprime');
  const parMois = {};
  for (const l of ok) { const t = ms(l.at); if (t == null) continue; const m = jourParis(t).slice(0, 7); parMois[m] = (parMois[m] || 0) + 1; }
  const c = compterDates(ok, 'at', maintenant);
  return { total: c.total, j30: c.recents, mois: Object.entries(parMois).map(([mois, n]) => ({ mois, n })).sort((a, b) => b.mois.localeCompare(a.mois)).slice(0, 12) };
}

export function assemblerTableau(lu, { maintenant = Date.now() } = {}) {
  const a = assemblerActivite(lu, { maintenant });
  const raisons = { ...a.raisons };
  const garde = assemblerGarde(lu.garde, { maintenant }); if (!garde) raisons.garde = 'base';
  const sondes = assemblerSondes(lu.sondes, { maintenant }); if (!sondes) raisons.sondes = 'base';
  const desinscrits = assemblerDesinscrits(lu.suppressions, { maintenant }); if (!desinscrits) raisons.desinscrits = 'base';
  const sig = compterDates(lu.signalements, 'at', maintenant);
  const support = sig || Array.isArray(lu.aide) ? {
    signalements: sig ? { ...sig, nonTraites: lu.signalements.filter((x) => String(x && x.traite) !== 'true').length } : null,
    aide: compterDates(lu.aide, 'at', maintenant),
  } : null;
  if (!sig) raisons.signalements = 'base';
  if (!Array.isArray(lu.aide)) raisons.aide = 'base';
  if (!support) raisons.support = 'base';
  const communaute = {
    profils: compterDates(lu.profils, 'cree_le', maintenant), conversations: compterDates(lu.conversations, 'cree_le', maintenant),
    messages: compterDates(lu.messages, 'envoye_le', maintenant), groupes: compterDates(lu.groupes, 'cree_le', maintenant),
    signalements: compterDates(lu.signalementsCommu, 'le', maintenant),
  };
  for (const [k, v] of Object.entries(communaute)) if (v === null) raisons['communaute.' + k] = 'base';
  const quotas = { fonctions: FONCTIONS_API.length, plafondFonctions: PLAFOND_FONCTIONS, egress: null, erreursServeur: null };
  raisons.egress = 'egress-illisible';
  raisons.erreursServeur = 'journaux-vercel';
  return { jours: a.jours, activite: { vinted: a.vinted, annonces: a.annonces, sites: a.sites }, garde, sondes, desinscrits, support, communaute, quotas, raisons };
}

// ── LES LECTURES (toutes à la fois) ────────────────────────────────────────
export async function calculerTableau({ proprio, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const depuis = new Date(maintenant - (JOURS_TABLEAU + 1) * JOUR_MS).toISOString();
  const Q = requetesTableau({ depuis, proprio });
  const cles = Object.keys(Q);
  const valeurs = await Promise.all(cles.map((k) => lireTout(env, fetcher, Q[k])));
  const lu = Object.fromEntries(cles.map((k, i) => [k, valeurs[i]]));
  return { ok: true, at: new Date(maintenant).toISOString(), ...assemblerTableau(lu, { maintenant }) };
}

// ── LA ROUTE (la porte d'abord, puis la mémoire de 3 minutes) ──────────────
const memoire = new Map();
export function viderMemoireTableau() { memoire.clear(); }
export async function routeTableauAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), frais = false }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const m = memoire.get(proprio);
  if (!frais && m && maintenant - m.t >= 0 && maintenant - m.t < CACHE_MS) return { code: 200, corps: { ...m.corps, memoire: true } };
  const corps = await calculerTableau({ proprio, env, fetcher, maintenant });
  memoire.set(proprio, { t: maintenant, corps });
  return { code: 200, corps: { ...corps, memoire: false } };
}
