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
//     plus la liste de ses ventes (historique), ni achat (le bordereau, obligation d'envoi, passe) ; ses LECTURES seulement pendant la fenêtre ouverte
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
import { PLAN_GRATUIT, PLAN_EXTENSION, droitsDuPlan } from './plan-regle.js';
import { placeLue, decisionPlaceLue } from './offres-serveur.js';
// (22 déc., « gratuits légers ») Ce que CHAQUE plan range, la fenêtre de lecture du Gratuit, les plafonds : la règle pure.
import { famillePermise, decisionFenetre, ligneTropGrosse, plafondsDuPlan, decisionEcritures } from './gratuits-legers.js';
// (23 déc., « À distance » à 9,99 €) La règle d'une commande à distance : la MÊME que l'app et l'extension (src/aDistance.js).
import { adistCommande } from '../../src/aDistance.js';
import { plateformeDansOffre, fluxHorsOffre } from './plan-regle.js';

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
  // (22 déc., QA D2) Le BORDEREAU capté (background.js : `harvest_{uid}_label_{tx}` et `harvest_{uid}_label_latest`) : une
  // obligation d'envoi (l'acheteur a payé, le colis doit partir). Accepté pour TOUTES les offres, sans place de compte (D4).
  { nom: 'bordereau', re: new RegExp(`^harvest_${UID}_label_(?:${UID}|latest)$`) },
  // (23 déc., ext. 5.775 `reglagesext`) Les réglages de l'extension (dernier choix de Republier, « le robot parle », portée de la
  // carte) : une nouvelle installation les retrouve. Aucune donnée de vente, aucun compte Vinted.
  { nom: 'reglages-ext', re: /^vrm_reglages_ext$/ },
  // (23 déc., décision de Julien par le coordinateur : « À distance est inclus à 9,99 €, pas au Gratuit ») UNE commande à
  // distance (`cmd_dist_*`) déposée par l'app ou le panneau : revérifiée ici (`commandeRefus`), écrite SANS jamais écraser
  // une ligne existante ; sa prise et son issue passent par `routeCommandeEtat` (comparer-et-échanger).
  { nom: 'commande', re: /^cmd_dist_[a-z0-9]{8,40}$/ },
]);
export const RE_COMMANDE = /^cmd_dist_[a-z0-9]{8,40}$/;
// La phrase de l'offre, dite au Gratuit qui dépose une commande à distance (403).
export const PHRASE_OFFRE_DISTANCE = 'À distance est inclus dès l’offre à 9,99 € : tes gestes depuis VRM, faits par ton ordinateur.';
// Une commande déposée est-elle recevable ? `null` = oui, sinon la raison. La forme, l'empreinte et la confirmation par la
// règle commune (`adistCommande`) ; au nom de CE vendeur (`pour`) ; neuve (`attente`, jamais prise) ; sur un site de SON offre.
export function commandeRefus(data, owner, offre) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'forme';
  const c = adistCommande(data);
  if (c.refus) return c.refus;
  if (!owner || String(data.pour || '') !== String(owner)) return 'proprietaire';
  if (data.etat !== 'attente' || data.prisLe != null || data.finiLe != null) return 'etat';
  if (!plateformeDansOffre(offre == null ? null : offre, data.site)) return 'plateforme';
  return null;
}
// (22 déc., QA D4) Un bordereau n'est JAMAIS refusé : ni par l'offre, ni par les places de comptes Vinted.
export const estLigneBordereau = (id) => /^harvest_[1-9]\d{0,19}_label_(?:[1-9]\d{0,19}|latest)$/.test(String(id || ''));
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
// (21 déc., décision finale) L'offre Extension (10 €) a « une petite partie de VRM » : ses ventes, ses ACHATS et ses colis
// à envoyer, en lecture. Ses achats Vinted captés se rangent donc aussi — la liste des achats du compte et le détail d'une
// transaction où Vinted dit que le compte est l'ACHETEUR (même n°). Jamais au Gratuit (ses ventes seules, « 1 oui »).
export const FAMILLES_EXTENSION = Object.freeze([
  { nom: 'achats', re: new RegExp(`^harvest_${UID}_orders_purchased$`) },
]);
export const estDetailAchat = (id, data) => {
  const m = TXN_VENTE_RE.exec(String(id || ''));
  const t = m && data && typeof data === 'object' && data.payload && typeof data.payload === 'object' ? data.payload.transaction : null;
  return !!(t && typeof t === 'object' && t.user_side === 'buyer' && String(t.id) === m[1]);
};
export const familleDuPlan = (plan, id, data) => {
  const f = familleGeste(id, data);
  if (f || plan !== PLAN_EXTENSION) return f;
  const s = String(id || ''); const e = FAMILLES_EXTENSION.find((x) => x.re.test(s));
  if (e) return e.nom;
  return estDetailAchat(s, data) ? 'achat' : null;
};
// (21 déc.) LE COMPTE VINTED d'une ligne (l'identifiant que l'id porte), ou `null` (ligne d'aucun compte : présence,
// schéma de catégorie, BROUILLON — `vinted_brouillon_{n°}` porte le n° du brouillon, pas un compte). Une ligne d'un
// compte au-delà des places de l'offre (Gratuit 1, Extension 5) est refusée.
const UID_LIGNE = new RegExp(`^(?:harvest|coffre|repub_trace)_(${UID})_|^vrm_favoris_reglages_(${UID})$`);
export const compteDeLigne = (id) => { const m = UID_LIGNE.exec(String(id || '')); return m ? (m[1] || m[2]) : null; };
// (23 déc.) Une commande à distance Vinted porte SON compte dans la ligne (`data.compte`) : la place de ce compte est jugée.
export const compteDeLigneData = (id, data) => (RE_COMMANDE.test(String(id || '')) ? (data && data.site === 'vinted' && /^[1-9]\d{0,19}$/.test(String(data.compte || '')) ? String(data.compte) : null) : compteDeLigne(id));
export const PLANS_LIGNES_GESTE = Object.freeze([PLAN_GRATUIT, PLAN_EXTENSION]);
export const LIGNES_MAX = 40;
export const OCTETS_MAX = 4 * 1024 * 1024;
export const DEBIT_LIGNES_GESTE = Object.freeze({ parMinute: 30, parHeure: 600 });

// LA DÉCISION, pure : `acc` = { obligatoire } lu de la base, `plan` = celui du serveur, `lignes` = le corps.
// (22 déc.) `fenetreJusqua` : la fenêtre de lecture du Gratuit (ms, null, undefined = pas su). Chaque ligne refusée porte
// SA raison (`raisons[id]`) : 'famille' (hors de l'offre : un Gratuit n'écrit jamais d'historique) · 'hors-fenetre'
// (une lecture de fond du Gratuit) · 'trop-gros' (plafond de taille du plan). Rien n'est tronqué ni deviné.
export function decisionLignesGeste({ acc, plan, lignes, fenetreJusqua, owner = null, offre, maintenant = Date.now() }) {
  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!Array.isArray(lignes) || !lignes.length || lignes.length > Math.min(LIGNES_MAX, plafondsDuPlan(plan).lignesEnvoi)) return { ok: false, status: 400, raison: 'demande' };
  const acceptees = [], refusees = [], raisons = {};
  for (const l of lignes) {
    const id = l && typeof l === 'object' ? String(l.id || '') : '';
    const forme = id && l.data && typeof l.data === 'object' && !Array.isArray(l.data);
    const fam = forme ? familleDuPlan(plan, id, l.data) : null;
    let raison = null;
    // (23 déc., essentiel-leger) Un flux de compta ou de santé détaillée hors de l'offre : refusé, DIT (`flux-hors-offre`),
    // jamais écrit — la ligne d'avant reste telle quelle (api/_lib/plan-regle.js `fluxHorsOffre`).
    if (id && fluxHorsOffre(plan, id)) raison = 'flux-hors-offre';
    else if (!fam) raison = 'demande';
    else if (!famillePermise(plan, fam, l.data, maintenant)) raison = 'famille';
    else if (ligneTropGrosse(plan, l.data)) raison = 'trop-gros';
    else if (fam === 'commande') { if (commandeRefus(l.data, owner, offre === undefined ? plan : offre)) raison = 'commande'; }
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
  const d = decisionLignesGeste({ acc, plan: p.plan, lignes: corps.lignes, fenetreJusqua, owner: u.id,
    offre: p.regle && p.regle.plan ? p.regle : p });   // (26 déc., acces-matrice) la RÈGLE (plan + SON site) : `p` seul n'a pas le site, une offre eBay y passait pour Vinted
  if (!d.ok) return repondre(d.status, { ok: false, raison: d.raison });
  // (23 déc.) Le Gratuit qui dépose une commande à distance : 403 DIT, avec la phrase de l'offre (rien d'écrit pour elles).
  const cmdHorsOffre = d.refusees.filter((id) => RE_COMMANDE.test(id) && d.raisons[id] === 'famille');
  if (cmdHorsOffre.length && !d.acceptees.length && cmdHorsOffre.length === d.refusees.length) return repondre(403, { ok: false, raison: 'offre', phrase: PHRASE_OFFRE_DISTANCE, refusees: d.refusees });
  // Tout refusé parce que c'est une lecture de fond du Gratuit : 429 DIT (l'extension se tait jusqu'à la prochaine
  // ouverture, rien n'est perdu : ses lignes d'avant restent, Vinted garde l'original).
  if (!d.acceptees.length) {
    const fond = d.refusees.length && d.refusees.every((id) => d.raisons[id] === 'hors-fenetre');
    if (fond) { try { res.setHeader('Retry-After', '600'); } catch (_) {} return repondre(429, { ok: false, raison: 'hors-fenetre', acceptees: [], refusees: d.refusees, raisons: d.raisons }); }
    return repondre(200, { ok: true, acceptees: [], refusees: d.refusees, raisons: d.raisons });
  }
  if (!S) return repondre(503, { ok: false, raison: 'pas-su' });
  // (21 déc.) Les comptes Vinted des lignes : dans les places de l'offre (rang pas lu ⇒ la ligne est refusée, jamais écrite).
  const max = droitsDuPlan(p.plan).comptesVinted;
  if (max != null) {
    // (22 déc., QA D3) Une ligne captée LIT la place, sans jamais la prendre : seul un vrai geste (porte `permis`) en prend une.
    const lirePlace = deps.placeLue || placeLue;
    const verdict = new Map();
    // (22 déc., QA D3/D4) Un bordereau ne prend ni ne demande de place : il passe toujours.
    const aJuger = d.acceptees.filter((id) => !estLigneBordereau(id));
    const dataDe = new Map(corps.lignes.map((l) => [String(l && l.id), l && l.data]));
    const compteDe = (id) => compteDeLigneData(id, dataDe.get(id));
    for (const id of aJuger) { const c = compteDe(id); if (c && !verdict.has(c)) verdict.set(c, decisionPlaceLue(p.plan, await lirePlace(u.id, 'vinted', c, max))); }
    // Un rang PAS LU (064 absente, base muette) : 503, rien d'écrit — l'extension réessaiera ; jamais « ok » par défaut.
    if ([...verdict.values()].includes('pas-su')) return repondre(503, { ok: false, raison: 'pas-su' });
    const horsOffre = aJuger.filter((id) => { const c = compteDe(id); return c && verdict.get(c) !== 'ok'; });
    if (horsOffre.length) { d.acceptees = d.acceptees.filter((id) => !horsOffre.includes(id)); d.refusees.push(...horsOffre); }
    if (!d.acceptees.length) return repondre(200, { ok: true, acceptees: [], refusees: d.refusees, comptes: { plafond: max } });
  }
  // (22 déc.) Le plafond d'écritures par heure du plan, compté EN BASE (toutes instances) avant d'écrire : au plafond,
  // 429 dit, RIEN n'est écrit (ni perdu : l'extension garde ses lignes et les renvoie plus tard).
  const ce = decisionEcritures(await (deps.compterEcritures || ((o, n, pl) => compterEcrituresServeur(o, n, pl, S)))(u.id, d.acceptees.length, plafondsDuPlan(p.plan).ecrituresHeure));
  if (!ce.ok) { try { res.setHeader('Retry-After', '3600'); } catch (_) {} return repondre(429, { ok: false, raison: ce.raison }); }
  const garder = new Set(d.acceptees);
  const rangs = corps.lignes.filter((l) => garder.has(String(l.id))).map((l) => ({ owner: u.id, id: String(l.id), data: l.data }));
  // (23 déc.) Une commande à distance n'ÉCRASE JAMAIS une ligne existante (une commande prise ou finie ne redevient pas
  // « en attente ») : écrite à part, `ignore-duplicates`.
  const ecrire = deps.ecrire || (async (lignes, sansEcraser) => {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: `resolution=${sansEcraser ? 'ignore' : 'merge'}-duplicates,return=minimal` },
      body: JSON.stringify(lignes),
    }, 15000);
    return r.ok;
  });
  const cmds = rangs.filter((l) => RE_COMMANDE.test(l.id)), autres = rangs.filter((l) => !RE_COMMANDE.test(l.id));
  let ok = true;
  try {
    if (autres.length) ok = await ecrire(autres, false);
    if (ok && cmds.length) ok = await ecrire(cmds, true);
  } catch (_) { ok = false; }
  if (!ok) return repondre(503, { ok: false, raison: 'ecriture' });
  return repondre(200, { ok: true, acceptees: d.acceptees, refusees: d.refusees, raisons: d.raisons });
}

// ════════════════════════════════════════════════════════════════════════
// (23 déc., « À distance » à 9,99 €) LA PRISE ET L'ISSUE D'UNE COMMANDE, PAR LE SERVEUR — `POST /api/compte?mode=commande-etat`
// { id, de, data }. L'ordinateur (et l'app qui annule) d'un compte sans écriture directe (Gratuit, Extension) n'écrit pas
// `cmd_dist_*` lui-même (RLS) : il demande ici le passage d'état, jugé puis fait en COMPARER-ET-ÉCHANGER (la ligne n'est
// réécrite que si elle porte ENCORE l'état `de`, filtre sur `data->>etat`) — deux ordinateurs ne prennent jamais la même.
//   · la ligne relue est celle de CE vendeur (`owner` ET `pour`), une commande valide (règle commune) ;
//   · rien de ce qu'il a déposé ne change : geste, site, compte, arguments, vendeur, heure, empreinte, clé, confirmation ;
//   · seuls les passages de la file : attente → pris · attente (report, raison) · expiree · annulee · refuse ;
//     pris → fait · refuse · incertain · attente (remise) ; jamais depuis une issue ;
//   · l'offre doit ouvrir « À distance » (`famillePermise(plan, 'commande')`) ; les autres offres écrivent elles-mêmes (409).
// Rend { ok, ecrit } : `ecrit: false` = la ligne avait changé entre-temps (un autre l'a prise) — rien n'est écrasé.
// ════════════════════════════════════════════════════════════════════════
export const PASSAGES_COMMANDE = Object.freeze({ attente: Object.freeze(['pris', 'attente', 'expiree', 'annulee', 'refuse']), pris: Object.freeze(['fait', 'refuse', 'incertain', 'attente']) });
export const CHAMPS_FIGES = Object.freeze(['v', 'geste', 'site', 'compte', 'args', 'pour', 'demandeLe', 'expire', 'empreinte', 'cle', 'confirme']);
export const COMMANDE_OCTETS_MAX = 64 * 1024;
export const DEBIT_COMMANDE_ETAT = Object.freeze({ parMinute: 60, parHeure: 1200 });
const stable = (v) => (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v));
// LA DÉCISION, pure : `actuelle` = la `data` relue (null = absente), `de`, `data` = la nouvelle.
export function decisionCommandeEtat({ plan, owner, id, de, actuelle, data }) {
  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!famillePermise(plan, 'commande', data)) return { ok: false, status: 403, raison: 'offre', phrase: PHRASE_OFFRE_DISTANCE };
  if (!RE_COMMANDE.test(String(id || '')) || !PASSAGES_COMMANDE[de] || !data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, status: 400, raison: 'demande' };
  let octets = Infinity; try { octets = Buffer.byteLength(JSON.stringify(data)); } catch (_) {}
  if (!(octets <= COMMANDE_OCTETS_MAX)) return { ok: false, status: 413, raison: 'trop-gros' };
  if (!actuelle) return { ok: false, status: 404, raison: 'absente' };
  if (String(actuelle.pour || '') !== String(owner) || adistCommande(actuelle).refus) return { ok: false, status: 403, raison: 'proprietaire' };
  if (actuelle.etat !== de) return { ok: true, status: 200, ecrit: false, raison: 'change' };
  if (!PASSAGES_COMMANDE[de].includes(String(data.etat || ''))) return { ok: false, status: 400, raison: 'passage' };
  for (const k of CHAMPS_FIGES) if (stable(actuelle[k]) !== stable(data[k])) return { ok: false, status: 400, raison: 'fige:' + k };
  return { ok: true, status: 200, ecrire: true };
}
export async function routeCommandeEtat(req, res, corps, deps) {
  const repondre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(401, { ok: false, raison: 'session' });
  const d0 = prendreDebit('commande-etat', u.id, { regles: { 'commande-etat': DEBIT_COMMANDE_ETAT } });
  if (!d0.ok) return refuserTropVite(res, d0);
  if (!corps || typeof corps !== 'object') return repondre(400, { ok: false, raison: 'demande' });
  const acc = await deps.accesDe(req);
  if (acc === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (acc.obligatoire !== true) return repondre(409, { ok: false, raison: 'ecriture-directe' });
  const p = await deps.planDe(u.id, acc);
  if (!p || p.plan === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const id = String(corps.id || ''), de = String(corps.de || '');
  // Juger d'abord tout ce qui ne demande aucune lecture (offre, forme), puis relire la ligne.
  const pre = decisionCommandeEtat({ plan: p.plan, owner: u.id, id, de, actuelle: { etat: '\u0000' }, data: corps.data });
  if (!pre.ok && pre.raison !== 'proprietaire') return repondre(pre.status, { ok: false, raison: pre.raison, ...(pre.phrase ? { phrase: pre.phrase } : {}) });
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S && !(deps.lire && deps.echanger)) return repondre(503, { ok: false, raison: 'pas-su' });
  const lire = deps.lire || (async (owner, idL) => {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(idL)}&owner=eq.${encodeURIComponent(owner)}&select=data`, { headers: sbCle(S) }, 8000);
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? (j[0] ? j[0].data : null) : undefined;
  });
  let actuelle; try { actuelle = await lire(u.id, id); } catch (_) { actuelle = undefined; }
  if (actuelle === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const d = decisionCommandeEtat({ plan: p.plan, owner: u.id, id, de, actuelle, data: corps.data });
  if (!d.ok) return repondre(d.status, { ok: false, raison: d.raison, ...(d.phrase ? { phrase: d.phrase } : {}) });
  if (!d.ecrire) return repondre(200, { ok: true, ecrit: false, raison: d.raison });
  // COMPARER-ET-ÉCHANGER : la ligne n'est réécrite que si elle porte ENCORE l'état lu.
  const echanger = deps.echanger || (async (owner, idL, deL, data) => {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(idL)}&owner=eq.${encodeURIComponent(owner)}&data->>etat=eq.${encodeURIComponent(deL)}&select=id`, {
      method: 'PATCH', headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
    }, 10000);
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? j.length > 0 : undefined;
  });
  let e; try { e = await echanger(u.id, id, de, corps.data); } catch (_) { e = undefined; }
  if (e === undefined) return repondre(503, { ok: false, raison: 'ecriture' });
  return repondre(200, { ok: true, ecrit: e === true, ...(e ? {} : { raison: 'change' }) });
}
