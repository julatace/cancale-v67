// ══ LA LECTURE GROUPÉE DU DÉMARRAGE (30 nov., lot S4 — `GET /api/compte?mode=demarrage`) ═════════════════════════
// Récit : `docs/passation/2026-11-30-lecture-demarrage.md` ; diagnostic : `2026-11-30-structure-donnees.md` (S4).
//
// LE PROBLÈME : à l'ouverture, dès que la porte de confidentialité a validé le compte, le magasin (`src/magasin/`)
// lance UNE lecture large par groupe de tête (Vestiaire, Leboncoin, comptes Leboncoin, paires publiées, comptes
// éteints, eBay commandes et annonces par compte) : 7 requêtes et plus, chacune son aller-retour, son `json()`, ses
// couches de `fetch`. Ici : UNE requête, qui rend les MÊMES lectures larges, groupe par groupe.
//
// LES RÈGLES TENUES :
//   · QUI : la lecture part AU NOM DE L'APPELANT — clé publique + SON jeton (`Authorization: Bearer`), donc la RLS
//     de la base (`owner = auth.uid()`, équipe comprise) décide de chaque ligne, exactement comme pour la lecture que
//     le navigateur aurait faite lui-même. Jamais la clé de service : cette route ne peut rien lire que l'appelant
//     ne puisse lire seul ;
//   · QUOI : seulement les lignes des FAMILLES du magasin (`src/magasin/familles.js`, la MÊME règle importée, jamais
//     une copie) ; un id hors famille ⇒ 400, rien n'est lu. La projection est `cheminLarge` (`src/magasin/projection.js`,
//     la même) : jamais `select=data` sur une ligne lourde (§4.4 ; seuls les groupes de lignes LÉGÈRES `entiere`) ;
//   · COMBIEN : chaque groupe est lu page par page (`Range`, §4.5, ordre stable `ordreStable`, 416 de frontière = fin),
//     jamais tronqué à 1 000 lignes sans le dire ;
//   · « PAS SU » : un groupe dont la lecture rate rend `{ erreur }` — jamais `[]` (§4.1) — et le navigateur relit CE
//     groupe comme avant ; le jeton refusé par la base ⇒ 401 (rien de rendu) ; tout raté ⇒ 503 ;
//   · aucune écriture.
import { fetchAvecDelai } from './fetch-delai.js';
import { ordreStable, finALaFrontiere } from './ordre-stable.js';
import { jetonDe } from './session.js';
import { FAMILLES } from '../../src/magasin/familles.js';
import { groupesDe, cheminLarge } from '../../src/magasin/projection.js';
import { FORME_DEMARRAGE } from '../../src/magasin/servir.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const ANON = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';
// Forme de la réponse : `FORME_DEMARRAGE` (src/magasin/servir.js, la même constante) ; une autre ⇒ le navigateur relit.
export { FORME_DEMARRAGE };
const PAGE = 1000;
const MAX_IDS = 40;
const RE_ID = /^[a-z0-9_]{1,80}$/;

// Lit un groupe en entier (pages de 1 000) ⇒ { rows } ou { erreur: statut }.
export async function lireGroupe(base, entetes, groupe, chercher = fetchAvecDelai) {
  const rows = [];
  for (let debut = 0; debut < 100 * PAGE; debut += PAGE) {
    let r;
    try {
      // Un ORDRE stable (`owner, id`) : sans lui, deux pages peuvent se recouvrir ou sauter une ligne.
      r = await chercher(ordreStable(`${base}/rest/v1/${cheminLarge(groupe)}`), { headers: { ...entetes, 'Range-Unit': 'items', Range: `${debut}-${debut + PAGE - 1}` } });
    } catch (_) { return { erreur: 503 }; }
    if (finALaFrontiere(r, debut)) return { rows };   // 416 à une frontière exacte (1 000, 2 000…) = fin de liste
    if (!r || !(r.ok || r.status === 206)) return { erreur: r && r.status ? r.status : 503 };
    let page;
    try { page = await r.json(); } catch (_) { return { erreur: 502 }; }
    if (!Array.isArray(page)) return { erreur: 502 };
    rows.push(...page);
    if (page.length < PAGE) return { rows };
  }
  return { erreur: 507 };   // plus de 100 000 lignes : jamais pour ces groupes ⇒ « pas su », pas un morceau
}

// La route. `opts` (bancs) : `base`, `anon`, `chercher`.
export async function routeDemarrage(req, res, opts = {}) {
  const repondre = (code, corps) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(corps)); };
  if (req.method !== 'GET') return repondre(405, { ok: false, erreur: 'GET seulement' });
  const jeton = jetonDe(req);
  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return repondre(401, { ok: false, raison: 'session' });
  const ids = String((req.query && req.query.ids) || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!ids.length || ids.length > MAX_IDS || ids.some((id) => !RE_ID.test(id))) return repondre(400, { ok: false, erreur: 'ids' });
  const groupes = groupesDe(ids, FAMILLES);
  if (!groupes) return repondre(400, { ok: false, erreur: 'ids hors magasin' });
  const base = String(opts.base || SUPABASE_URL).replace(/\/+$/, '');
  const entetes = { apikey: opts.anon || ANON, Authorization: `Bearer ${jeton}` };
  const lus = await Promise.all(groupes.map((g) => lireGroupe(base, entetes, g, opts.chercher || fetchAvecDelai)));
  // Le jeton refusé par la base (expiré, faux) : rien n'est rendu, le navigateur renouvelle et relit comme avant.
  if (lus.some((x) => x.erreur === 401 || x.erreur === 403)) return repondre(401, { ok: false, raison: 'session' });
  if (lus.every((x) => x.erreur)) return repondre(503, { ok: false, erreur: 'base' });
  const out = {};
  groupes.forEach((g, i) => { out[g.nom] = lus[i].erreur ? { erreur: lus[i].erreur } : { rows: lus[i].rows }; });
  return repondre(200, { ok: true, forme: FORME_DEMARRAGE, groupes: out });
}
