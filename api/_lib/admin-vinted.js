// ═══════════════════════════════════════════════════════════════════════════
// « VINTED A CHANGÉ ? » — L'ADMINISTRATION, BLOC « VINTED » (22 déc. 2026)
// `/api/compte?mode=pilotage&quoi=vinted`
// ═══════════════════════════════════════════════════════════════════════════
// Julien : voir, dans SON Administration et nulle part ailleurs, qu'une adresse de Vinted dont VRM dépend a changé
// (404/410, une clé disparue, un genre changé, un paramètre exigé, une page HTML au lieu du JSON), en quelques heures,
// avant les vendeurs. ⚠️ AUCUN e-mail, AUCUNE notification : il avait reçu la même alerte 4 ou 5 fois. Cette route ne
// fait que LIRE et additionner ; elle n'écrit rien, n'envoie rien.
//
// D'OÙ ÇA VIENT : la vigie de l'extension (`vinted-sync-extension/background.js`, « LA VIGIE DES ADRESSES DE VINTED »)
// pose dans la fiche de chaque navigateur (`ext_appareil_{id}`, champ `vc`) les écarts qu'elle a vus : le point
// surveillé, son adresse en gabarit, le code du changement, les NOMS des clés vues, la version, les heures, et
// « revenu » quand la forme attendue est revue. Jamais une valeur, un identifiant, un pseudo, un montant, un texte.
//
// CE QUI EN SORT : une ligne par (point, changement) : premier vu, dernier vu, nombre de COMPTES VRM touchés (des
// propriétaires de fiche distincts — jamais lesquels), versions, état (`en-cours` · `revenu` · `plus-vu` : plus revu depuis
// 7 jours sans retour confirmé — « pas su » ne vaut pas « revenu »). Tout est re-validé ici (liste fermée des points, code
// du changement par motif, clés par motif) : une fiche écrite par n'importe quel navigateur ne fait passer aucun texte.
//
// QUI : le PROPRIÉTAIRE de l'installation seul, la MÊME porte que `quoi=tableau` (`proprietaireInstallation`) ; un autre
// compte ⇒ 403 et RIEN n'est lu ; la mémoire de 3 minutes est derrière la porte.
// ═══════════════════════════════════════════════════════════════════════════
import { lireTout } from './pilotage.js';
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const CACHE_MS = 3 * 60 * 1000;
export const JOURS_VINTED = 30;
export const PLUS_VU_MS = 7 * 864e5;
// La liste fermée des points surveillés : la MÊME que `VIGIE_POINTS` de l'extension (audit-vigie-vinted la compare).
export const POINTS_VINTED = Object.freeze([
  { p: 'boite', c: '/api/v2/inbox' },
  { p: 'conversation', c: '/api/v2/conversations/:id' },
  { p: 'transaction', c: '/api/v2/transactions/:id' },
  // (24 déc., train ext 19, bulle-forme) `commandes` (/api/v2/my_orders, 404 connu depuis le 23 nov.) retiré, comme dans l'extension :
  //   un événement qu'une extension d'avant publie encore pour lui n'est plus compté (fausse alerte).
  { p: 'commandes_escrow', c: '/escrow-orders/api/v2/current-user/escrow-orders' },
  { p: 'annonces', c: '/api/v2/wardrobe/:id/items' },
  { p: 'annonce', c: '/api/v2/items/:id' },
  { p: 'profil', c: '/api/v2/users/current' },
  { p: 'favoris', c: '/inbox-notifications/v1/notifications' },
  { p: 'avis', c: '/api/v2/user_feedbacks' },
  // 23 déc. (ext. 5.774, `formeporte`) : la modification, la création (brouillon) et la demande d'un favori.
  { p: 'edition', c: '/api/v2/item_upload/items/:id' },
  { p: 'brouillon', c: '/api/v2/item_upload/drafts' },
  { p: 'favori_demande', c: '/messaging/main/inquiries' },
]);
// Le code d'un changement : le même motif que `RE_VIGIE_CH` de l'extension.
export const RE_CHANGEMENT = /^(?:statut:(?:400|404|410)|pas-json|cle-disparue:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?|type-change:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?:[a-z]{2,10}>[a-z]{2,10})$/;
const RE_CLE = /^(?:\(liste\)|[a-z_][a-z0-9_]{0,39})$/i;
const RE_VERSION = /^\d{1,4}(?:\.\d{1,5}){1,3}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ service: env.SUPABASE_SERVICE_KEY || '' });
const ms = (x) => { const n = Number(x); return Number.isFinite(n) && n > 1e11 && n < 1e14 ? n : null; };

// La lecture : une projection, jamais `data` entier (§4.4).
export const REQ_VINTED = 'app_data?id=like.ext_appareil_*&select=owner,vc:data->vc';

// Un événement d'une fiche, re-validé : tout champ hors motif est écarté, un événement douteux est jeté.
export function normaliserEvenement(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const pt = POINTS_VINTED.find((y) => y.p === x.p);
  if (!pt || typeof x.ch !== 'string' || !RE_CHANGEMENT.test(x.ch)) return null;
  const prem = ms(x.prem), dern = ms(x.dern);
  if (!prem || !dern || dern < prem) return null;
  const rev = x.rev == null ? null : ms(x.rev);
  const cl = (l) => (Array.isArray(l) ? [...new Set(l.filter((k) => typeof k === 'string' && RE_CLE.test(k)))].slice(0, 20) : []);
  const ver = typeof x.ver === 'string' && RE_VERSION.test(x.ver) ? x.ver : null;
  const n = Number.isInteger(x.n) && x.n > 0 ? Math.min(x.n, 1e6) : 1;
  const cles = x.cles && typeof x.cles === 'object' ? { tete: cl(x.cles.tete), dedans: cl(x.cles.dedans) } : null;
  return { p: pt.p, c: pt.c, ch: x.ch, prem, dern, rev: rev && rev >= prem ? rev : null, ver, n, cles };
}

// L'addition : une ligne par (point, changement), sur les 30 derniers jours. `null` = pas su (la base n'a pas répondu).
export function assemblerVinted(lignes, { maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes)) return null;
  const groupes = new Map();
  let fiches = 0;
  for (const l of lignes) {
    const owner = String((l && l.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === NEUTRE) continue;
    fiches++;
    if (!Array.isArray(l.vc)) continue;
    for (const brut of l.vc.slice(0, 30)) {
      const e = normaliserEvenement(brut);
      if (!e || maintenant - e.dern > JOURS_VINTED * 864e5) continue;
      const k = `${e.p}|${e.ch}`;
      const g = groupes.get(k) || { p: e.p, c: e.c, ch: e.ch, prem: e.prem, dern: e.dern, comptes: new Set(), ouverts: new Set(), versions: new Set(), revenus: [], vus: 0, cles: null, clesAt: 0 };
      g.prem = Math.min(g.prem, e.prem); g.dern = Math.max(g.dern, e.dern);
      g.comptes.add(owner); g.vus += e.n;
      if (e.ver) g.versions.add(e.ver);
      if (e.rev) g.revenus.push(e.rev);
      else if (maintenant - e.dern <= PLUS_VU_MS) g.ouverts.add(owner);
      if (e.cles && e.dern >= g.clesAt) { g.cles = e.cles; g.clesAt = e.dern; }
      groupes.set(k, g);
    }
  }
  const cmpVer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 4; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  const sortie = [...groupes.values()].map((g) => {
    const etat = g.ouverts.size ? 'en-cours' : g.revenus.length ? 'revenu' : 'plus-vu';
    return { p: g.p, c: g.c, ch: g.ch, premier: new Date(g.prem).toISOString(), dernier: new Date(g.dern).toISOString(), comptes: g.comptes.size,
      encore: g.ouverts.size, versions: [...g.versions].sort(cmpVer), vus: g.vus, etat,
      revenuLe: etat === 'revenu' ? new Date(Math.max(...g.revenus)).toISOString() : null, cles: g.cles };
  });
  const rang = { 'en-cours': 0, 'plus-vu': 1, revenu: 2 };
  sortie.sort((a, b) => rang[a.etat] - rang[b.etat] || b.dernier.localeCompare(a.dernier));
  return { lignes: sortie, ouverts: sortie.filter((x) => x.etat === 'en-cours').length, fiches };
}

export async function calculerVinted({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const lu = await lireTout(env, fetcher, REQ_VINTED);
  const v = assemblerVinted(lu, { maintenant });
  return { ok: true, at: new Date(maintenant).toISOString(), vinted: v, raisons: v ? {} : { vinted: 'base' } };
}

// ── LA ROUTE (la porte d'abord, puis la mémoire de 3 minutes) ──────────────
const memoire = new Map();
export function viderMemoireVinted() { memoire.clear(); }
export async function routeVintedAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), frais = false }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const m = memoire.get(proprio);
  if (!frais && m && maintenant - m.t >= 0 && maintenant - m.t < CACHE_MS) return { code: 200, corps: { ...m.corps, memoire: true } };
  const corps = await calculerVinted({ env, fetcher, maintenant });
  memoire.set(proprio, { t: maintenant, corps });
  return { code: 200, corps: { ...corps, memoire: false } };
}
