// ═══════════════════════════════════════════════════════════════════════════
// LES LIGNES D'UN GESTE DE L'EXTENSION, RANGÉES PAR LE SERVEUR (21 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : le Gratuit et l'offre Extension (10 €) n'ont que l'extension (messages aux favoris, republication,
// automatismes, sous leurs quotas) ; VRM leur reste en aperçu flouté (« pas les ventes, pas les achats »). La base
// n'écrit donc rien au nom de ces comptes (RLS, `vrm_acces_ok`). Mais un geste a besoin de SES lignes de travail :
// la republication range l'annonce dans le coffre AVANT de la retirer (sans coffre, rien n'est supprimé) ; la file des
// messages aux favoris relit les notifications, les conversations et le dressing. Ces lignes-là, et elles seules,
// passent ici : `POST /api/compte?mode=lignes-geste { lignes: [{ id, data }] }`, au nom du vendeur, avec la clé de
// service, après la même décision que les gestes (`planServeur`).
//
//   · seulement quand l'abonnement est obligatoire et que l'offre est Gratuit ou Extension (les autres écrivent
//     eux-mêmes ; « pas su » ⇒ rien) ;
//   · seulement les familles de `FAMILLES_GESTE` — jamais les achats, `main`, ni une ligne qui ne porte pas un
//     identifiant Vinted ;
//   · ⚠️ (21 déc., décision de Julien, « 1 oui ») UN COMPTE GRATUIT GARDE L'ENREGISTREMENT DE SES NOUVELLES VENTES VINTED :
//     ce que l'extension capte sur Vinted (dans ses budgets de lecture) se range. Les VENTES seules : la liste des ventes
//     (`harvest_{uid}_orders_sold`) et le détail d'une transaction où Vinted dit que le compte est le VENDEUR
//     (`payload.transaction.user_side` = 'seller', même n° que la ligne) — « pas su » (côté absent, acheteur, autre n°)
//     ⇒ refusée. L'offre Extension (10 €) au moins autant que le Gratuit. L'app les montre en aperçu (flou), rien de plus ;
//   · bornées : 40 lignes, 4 Mo par envoi, un débit par vendeur.
// Rend `{ ok, acceptees: [id], refusees: [id] }`. L'extension n'y passe qu'après un refus de la base (403).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { prendreDebit, refuserTropVite } from './debit-vendeur.js';
import { PLAN_GRATUIT, PLAN_EXTENSION } from './plan-regle.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UID = '[1-9]\\d{0,19}';
const NAV = '[A-Za-z0-9_-]{1,64}';

// Les familles de lignes qu'un geste de l'extension écrit, et pourquoi.
export const FAMILLES_GESTE = Object.freeze([
  // Republier : le coffre (l'annonce gardée AVANT la suppression), le brouillon suivi, la trace des requêtes, le schéma
  // de la catégorie (ce que Vinted demandera au brouillon).
  { nom: 'coffre', re: new RegExp(`^coffre_${UID}_${UID}$`) },
  { nom: 'brouillon', re: new RegExp(`^vinted_brouillon_${UID}$`) },
  { nom: 'repub-trace', re: new RegExp(`^repub_trace_${UID}_${NAV}$`) },
  { nom: 'categorie', re: /^vinted_(tailles|champs)_[1-9]\d{0,9}$/ },
  // Messages aux favoris : ce que la file relit (qui a mis en favori, à qui on a déjà écrit, le dressing), ses réglages.
  { nom: 'favoris', re: new RegExp(`^harvest_${UID}_(notifications|favoris_archive|wreq_api_v2_conversations|inbox|listings)$`) },
  { nom: 'conversation', re: new RegExp(`^harvest_${UID}_conv_${UID}$`) },
  { nom: 'favoris-reglages', re: new RegExp(`^vrm_favoris_reglages_${UID}$`) },
  // La présence de l'extension (connectée, à jour, ce que fait le robot) : aucune donnée de vente.
  { nom: 'presence', re: new RegExp(`^presence_${NAV}$`) },
  // (21 déc., « 1 oui ») Les ventes Vinted captées : la liste des ventes du compte.
  { nom: 'ventes', re: new RegExp(`^harvest_${UID}_orders_sold$`) },
]);
// (21 déc.) Le détail d'une transaction n'est une VENTE que si Vinted le dit (`user_side` = 'seller') pour CE n°.
export const TXN_VENTE_RE = new RegExp(`^harvest_${UID}_txn_(${UID})$`);
export const estDetailVente = (id, data) => {
  const m = TXN_VENTE_RE.exec(String(id || ''));
  const t = m && data && typeof data === 'object' && data.payload && typeof data.payload === 'object' ? data.payload.transaction : null;
  return !!(t && typeof t === 'object' && t.user_side === 'seller' && String(t.id) === m[1]);
};
export const familleGeste = (id, data) => {
  const s = String(id || ''); const f = FAMILLES_GESTE.find((x) => x.re.test(s));
  if (f) return f.nom;
  return estDetailVente(s, data) ? 'vente' : null;
};
export const PLANS_LIGNES_GESTE = Object.freeze([PLAN_GRATUIT, PLAN_EXTENSION]);
export const LIGNES_MAX = 40;
export const OCTETS_MAX = 4 * 1024 * 1024;
export const DEBIT_LIGNES_GESTE = Object.freeze({ parMinute: 30, parHeure: 600 });

// LA DÉCISION, pure : `acc` = { obligatoire } lu de la base, `plan` = celui du serveur, `lignes` = le corps.
export function decisionLignesGeste({ acc, plan, lignes }) {
  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!Array.isArray(lignes) || !lignes.length || lignes.length > LIGNES_MAX) return { ok: false, status: 400, raison: 'demande' };
  const acceptees = [], refusees = [];
  for (const l of lignes) {
    const id = l && typeof l === 'object' ? String(l.id || '') : '';
    const bon = id && familleGeste(id, l.data) && l.data && typeof l.data === 'object' && !Array.isArray(l.data);
    (bon ? acceptees : refusees).push(id);
  }
  return { ok: true, status: 200, acceptees, refusees };
}

export async function routeLignesGeste(req, res, corps, deps) {
  const repondre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(401, { ok: false, raison: 'session' });
  const d0 = prendreDebit('lignes-geste', u.id, { regles: { 'lignes-geste': DEBIT_LIGNES_GESTE } });
  if (!d0.ok) return refuserTropVite(res, d0);
  if (!corps || typeof corps !== 'object') return repondre(400, { ok: false, raison: 'demande' });
  let octets = 0; try { octets = Buffer.byteLength(JSON.stringify(corps.lignes || null)); } catch (_) { octets = Infinity; }
  if (!(octets <= OCTETS_MAX)) return repondre(413, { ok: false, raison: 'trop-gros' });
  const acc = await deps.accesDe(req);
  if (acc === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const p = await deps.planDe(u.id, acc);
  if (!p || p.plan === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const d = decisionLignesGeste({ acc, plan: p.plan, lignes: corps.lignes });
  if (!d.ok) return repondre(d.status, { ok: false, raison: d.raison });
  if (!d.acceptees.length) return repondre(200, { ok: true, acceptees: [], refusees: d.refusees });
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S) return repondre(503, { ok: false, raison: 'pas-su' });
  const garder = new Set(d.acceptees);
  const rangs = corps.lignes.filter((l) => garder.has(String(l.id))).map((l) => ({ owner: u.id, id: String(l.id), data: l.data }));
  const ecrire = deps.ecrire || (async (lignes) => {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(lignes),
    }, 15000);
    return r.ok;
  });
  let ok = false; try { ok = await ecrire(rangs); } catch (_) { ok = false; }
  if (!ok) return repondre(503, { ok: false, raison: 'ecriture' });
  return repondre(200, { ok: true, acceptees: d.acceptees, refusees: d.refusees });
}
