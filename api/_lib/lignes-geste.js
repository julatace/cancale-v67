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
//   · ⚠️⚠️ (22 déc., Julien, « gratuits légers ») CE QUE CHAQUE PLAN RANGE : api/_lib/gratuits-legers.js (`FAMILLES_PLAN`).
//     Gratuit : ses annonces ACTUELLES, le travail de ses gestes, ses NOUVELLES ventes (détail de moins de 30 jours) —
//     plus la liste de ses ventes (historique), ni achat, ni bordereau ; ses LECTURES seulement pendant la fenêtre ouverte
//     par l'ouverture de l'app ou du panneau (`hors-fenetre` sinon, 429 dit). Extension 10 € : + ventes, bordereaux,
//     colis achetés. Plafonds de taille et d'écritures par heure du plan. Le paragraphe du 21 déc. ci-dessous est
//     remplacé là où il le contredit ;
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
// (22 déc., « gratuits légers ») Ce que CHAQUE plan range, la fenêtre de lecture du Gratuit, les plafonds : la règle pure.
import { famillePermise, decisionFenetre, ligneTropGrosse, plafondsDuPlan, decisionEcritures } from './gratuits-legers.js';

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
  // ⚠️ (22 déc., Julien) Plus pour le GRATUIT (aucun historique) : l'offre Extension seule (`FAMILLES_PLAN`).
  { nom: 'ventes', re: new RegExp(`^harvest_${UID}_orders_sold$`) },
  // (22 déc.) L'offre Extension (10 €) imprime ses bordereaux et voit ses colis achetés (codes de retrait) : le PDF d'une
  // vente (`harvest_{uid}_label_{tx}`, jamais `label_latest`) et la liste des achats (ce que l'écran des colis montre).
  { nom: 'bordereau', re: new RegExp(`^harvest_${UID}_label_${UID}$`) },
  { nom: 'achats-colis', re: new RegExp(`^harvest_${UID}_orders_purchased$`) },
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
// (22 déc.) `fenetreJusqua` : la fenêtre de lecture du Gratuit (ms, null, undefined = pas su). Chaque ligne refusée porte
// SA raison (`raisons[id]`) : 'famille' (hors de l'offre : un Gratuit n'écrit jamais d'historique) · 'hors-fenetre'
// (une lecture de fond du Gratuit) · 'trop-gros' (plafond de taille du plan). Rien n'est tronqué ni deviné.
export function decisionLignesGeste({ acc, plan, lignes, fenetreJusqua, maintenant = Date.now() }) {
  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!Array.isArray(lignes) || !lignes.length || lignes.length > Math.min(LIGNES_MAX, plafondsDuPlan(plan).lignesEnvoi)) return { ok: false, status: 400, raison: 'demande' };
  const acceptees = [], refusees = [], raisons = {};
  for (const l of lignes) {
    const id = l && typeof l === 'object' ? String(l.id || '') : '';
    const forme = id && l.data && typeof l.data === 'object' && !Array.isArray(l.data);
    const fam = forme ? familleGeste(id, l.data) : null;
    let raison = null;
    if (!fam) raison = 'demande';
    else if (!famillePermise(plan, fam, l.data, maintenant)) raison = 'famille';
    else if (ligneTropGrosse(plan, l.data)) raison = 'trop-gros';
    else { const f = decisionFenetre({ plan, famille: fam, fenetreJusqua, maintenant }); if (!f.ok) raison = f.raison; }
    if (raison) { refusees.push(id); if (id) raisons[id] = raison; } else acceptees.push(id);
  }
  return { ok: true, status: 200, acceptees, refusees, raisons };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// La fenêtre de lecture du Gratuit, lue en base (`activite_gratuits`, migration 068). `undefined` = pas su (table absente,
// base muette) ⇒ la règle laisse passer, comme avant ; `null` = jamais ouverte.
export async function lireFenetreServeur(owner, S, fetcher = fetchAvecDelai) {
  if (!S || !UUID_RE.test(String(owner || ''))) return undefined;
  try {
    const r = await fetcher(`${SUPABASE_URL}/rest/v1/activite_gratuits?owner=eq.${encodeURIComponent(owner)}&select=fenetre_jusqua`, { headers: sbCle(S) }, 6000);
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    if (!j.length) return null;
    const t = Date.parse(j[0].fenetre_jusqua || '');
    return Number.isFinite(t) ? t : null;
  } catch (_) { return undefined; }
}
// Le compteur d'écritures par heure (`vrm_ecritures_prendre`, migration 068) : le nouveau total, -1 au plafond,
// `undefined` pas su (fonction absente ⇒ le débit en mémoire de la route reste la seule borne, comme avant).
export async function compterEcrituresServeur(owner, n, plafond, S, fetcher = fetchAvecDelai) {
  if (!S || !UUID_RE.test(String(owner || ''))) return undefined;
  try {
    const r = await fetcher(`${SUPABASE_URL}/rest/v1/rpc/vrm_ecritures_prendre`, { method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_owner: owner, p_n: n, p_plafond: plafond }) }, 6000);
    if (!r.ok) return undefined;
    const v = await r.json();
    return Number.isInteger(v) ? v : undefined;
  } catch (_) { return undefined; }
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
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  // (22 déc.) La fenêtre de lecture : lue seulement pour un Gratuit (les autres n'en ont pas).
  const fenetreJusqua = p.plan === PLAN_GRATUIT ? await (deps.lireFenetre || ((o) => lireFenetreServeur(o, S)))(u.id) : undefined;
  const d = decisionLignesGeste({ acc, plan: p.plan, lignes: corps.lignes, fenetreJusqua });
  if (!d.ok) return repondre(d.status, { ok: false, raison: d.raison });
  // Tout refusé parce que c'est une lecture de fond du Gratuit : 429 DIT (l'extension se tait jusqu'à la prochaine
  // ouverture, rien n'est perdu : ses lignes d'avant restent, Vinted garde l'original).
  if (!d.acceptees.length) {
    const fond = d.refusees.length && d.refusees.every((id) => d.raisons[id] === 'hors-fenetre');
    if (fond) { try { res.setHeader('Retry-After', '600'); } catch (_) {} return repondre(429, { ok: false, raison: 'hors-fenetre', acceptees: [], refusees: d.refusees, raisons: d.raisons }); }
    return repondre(200, { ok: true, acceptees: [], refusees: d.refusees, raisons: d.raisons });
  }
  if (!S) return repondre(503, { ok: false, raison: 'pas-su' });
  // (22 déc.) Le plafond d'écritures par heure du plan, compté EN BASE (toutes instances) avant d'écrire : au plafond,
  // 429 dit, RIEN n'est écrit (ni perdu : l'extension garde ses lignes et les renvoie plus tard).
  const ce = decisionEcritures(await (deps.compterEcritures || ((o, n, pl) => compterEcrituresServeur(o, n, pl, S)))(u.id, d.acceptees.length, plafondsDuPlan(p.plan).ecrituresHeure));
  if (!ce.ok) { try { res.setHeader('Retry-After', '3600'); } catch (_) {} return repondre(429, { ok: false, raison: ce.raison }); }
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
  return repondre(200, { ok: true, acceptees: d.acceptees, refusees: d.refusees, raisons: d.raisons });
}
