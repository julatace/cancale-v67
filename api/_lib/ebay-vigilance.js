// ── api/_lib/ebay-vigilance.js — eBAY QUI RETIRE UNE ANNONCE, UNE ÉVALUATION NÉGATIVE (24 déc. 2026, lot ebay-europe-24dec) ──
// Julien a validé le 24 déc. (propositions 67 et 68) :
//
// 67 · « Prévenir quand eBay retire lui-même une annonce, avec la raison et quoi faire. »
//   VRM ne connaissait que les annonces que LUI a retirées (src/ebay/annoncesRetirees.js). Une annonce disparue sans
//   explication, c'est une vente perdue.
//   LA RÈGLE (rien n'est deviné) :
//     · une annonce présente dans la liste COMPLÈTE d'avant (`ebay_listings`) et absente de la liste COMPLÈTE relue à
//       l'instant (ni en ligne, ni programmée) est une CANDIDATE — une liste incomplète ne prouve aucune absence ;
//     · chaque candidate est relue chez eBay (Trading `GetItem`, 5 au plus par relecture) : SEUL
//       `SellingStatus.AdminEnded = true` (« la fin a été décidée par eBay ») la range « retirée par eBay ». Vendue,
//       finie par le vendeur (`EndingReason`), encore en ligne : rien. Une lecture ratée la garde « à vérifier »
//       (3 essais au plus), jamais conclue ;
//     · la RAISON : eBay ne la donne pas dans son API (elle est dans le message qu'il envoie au vendeur). VRM dit ce
//       qu'eBay a constaté (« fin décidée par eBay ») et, si la Conformité d'eBay avait signalé l'annonce
//       (`listing_violation`, lue À CE MOMENT), le motif signalé tel qu'eBay l'écrit. Quoi faire : lire le message
//       d'eBay, corriger, remettre en vente (ou faire appel depuis ce message) ;
//     · rangé dans `ebay_retirees_ebay{suffixe}` (lisible par l'app, écrit par la route) : n° d'annonce, titre, SKU,
//       date, motif — aucun acheteur. Gardé 30 jours ; une annonce revenue en ligne en sort.
//
// 68 · « Une évaluation négative ou neutre sur eBay est signalée, et le vendeur peut y répondre depuis VRM (sur SON clic). »
//   · LECTURE : Trading `GetFeedback` (FeedbackReceivedAsSeller, 25 dernières) ; signalées : Negative et Neutral SANS
//     réponse du vendeur (`FeedbackResponse` vide), des 90 derniers jours ;
//   · RÉPONDRE : SON toucher, `confirme:true` exigé AVANT le jeton ; l'évaluation est RELUE chez eBay juste avant
//     (même n°, même auteur, négative ou neutre, pas encore répondue — sinon rien ne part) ; Trading
//     `RespondToFeedback` (`ResponseType` Reply, 80 caractères au plus : la limite d'eBay) ; « fait » seulement relu
//     (la réponse apparaît chez eBay) ; envoyé mais pas encore relu ⇒ `envoye:true, fait:false` ; pas de réponse ⇒
//     `incertain` (jamais « fait » ni « refusé »). Une réponse publique ne se retire pas : l'écran le dit avant.
// ⚠️ NON MESURÉ : formes de la documentation d'eBay (GetItem `AdminEnded`, GetFeedback, RespondToFeedback) ; aucune
//    réponse réelle vue (developer.ebay.com n'est pas joignable depuis la session).

export const LIGNE_RETIREES = 'ebay_retirees_ebay';
export const MAX_VERIF = 5;
export const ESSAIS_MAX = 3;
export const GARDE_RETIREES_MS = 30 * 86400000;
export const AVIS_JOURS = 90;
export const REPONSE_MAX = 80;
const ID = /^\d{6,19}$/;
const ID_AVIS = /^\d{1,20}$/;
const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v)).trim();
const xml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });

// ═══ 67 · LES CANDIDATES ════════════════════════════════════════════════════════════════════════════════
// `avant` : la ligne `ebay_listings` relue AVANT l'écriture ; `liste` : listeVendeur() de cette relecture.
export function candidatesDisparues(avant, liste) {
  if (!avant || typeof avant !== 'object' || avant.complet !== true || !Array.isArray(avant.items)) return [];
  if (!liste || liste.ok !== true || liste.complet !== true || !Array.isArray(liste.actives)) return [];
  const encore = new Set([...(liste.actives || []), ...(liste.programmees || [])].map((x) => String((x && x.itemId) || '')));
  return avant.items.filter((x) => x && ID.test(String(x.itemId || '')) && !encore.has(String(x.itemId)))
    .map((x) => ({ itemId: String(x.itemId), titre: String(x.title || '').slice(0, 120), sku: String(x.sku || '').slice(0, 60) }));
}
// La relecture d'UNE annonce (`GetItem`, racine lue) : 'en-ligne' · 'par-ebay' · 'autre' · null (illisible).
export function finDecidee(root) {
  if (!root || typeof root !== 'object' || !root.Item || typeof root.Item !== 'object') return null;
  const it = root.Item;
  const ss = it.SellingStatus || {};
  const statut = texte(ss.ListingStatus);
  if (!statut) return null;
  if (/^Active$/i.test(statut)) return { etat: 'en-ligne' };
  const fin = texte(it.ListingDetails && it.ListingDetails.EndTime);
  if (/^true$/i.test(texte(ss.AdminEnded))) return { etat: 'par-ebay', fin: Number.isFinite(Date.parse(fin)) ? new Date(Date.parse(fin)).toISOString() : null };
  return { etat: 'autre' };
}
// Le motif signalé par la Conformité d'eBay pour CETTE annonce (réponse `listing_violation`), tel qu'eBay l'écrit.
export function motifConformite(data, itemId) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.listingViolations)) return '';
  const l = data.listingViolations.find((x) => x && String(x.listingId || '') === String(itemId));
  const v = l && Array.isArray(l.violations) ? l.violations.find((x) => x && x.message) : null;
  return v ? String(v.message).replace(/\s+/g, ' ').trim().slice(0, 200) : '';
}
// La ligne après une relecture. `verifs` : [{ itemId, titre, sku, issue: 'par-ebay'|'en-ligne'|'autre'|null, fin, motif }].
// `actives` : les n° en ligne (une annonce revenue sort de la liste).
export function ligneRetireesApres(avant, { verifs = [], actives = [], maintenant = Date.now() }) {
  const a = avant && typeof avant === 'object' ? avant : {};
  const items = { ...(a.items && typeof a.items === 'object' ? a.items : {}) };
  const aVerifier = { ...(a.aVerifier && typeof a.aVerifier === 'object' ? a.aVerifier : {}) };
  const enLigne = new Set((actives || []).map(String));
  for (const v of verifs) {
    if (!ID.test(String(v.itemId || ''))) continue;
    if (v.issue === 'par-ebay') {
      items[v.itemId] = { itemId: v.itemId, titre: v.titre || '', sku: v.sku || '', fin: v.fin || null, vuA: maintenant, motif: v.motif || '' };
      delete aVerifier[v.itemId];
    } else if (v.issue === 'en-ligne' || v.issue === 'autre') {
      delete aVerifier[v.itemId];
    } else {
      const e = (aVerifier[v.itemId] && Number(aVerifier[v.itemId].essais)) || 0;
      if (e + 1 >= ESSAIS_MAX) delete aVerifier[v.itemId];
      else aVerifier[v.itemId] = { itemId: v.itemId, titre: v.titre || '', sku: v.sku || '', essais: e + 1 };
    }
  }
  for (const id of Object.keys(items)) if (enLigne.has(id) || !(Number(items[id].vuA) > maintenant - GARDE_RETIREES_MS)) delete items[id];
  return { v: 1, items, aVerifier, luA: maintenant };
}

// Une relecture : les candidates (et celles restées « à vérifier ») relues, 5 au plus ; la ligne rangée.
// deps : { tradingCall(token, appel, inner), lireXml(xml, appel), json(url, token) (Conformité, facultatif),
//          lireDonnee(id, owner), modifierDonnee(id, owner, fn), apiOrigin }
export async function noterRetireesParEbay({ owner, suffixe = '', token, avant, liste, maintenant = Date.now() }, deps) {
  const cand = candidatesDisparues(avant, liste);
  const id = LIGNE_RETIREES + (suffixe || '');
  const ligne = await deps.lireDonnee(id, owner);
  if (ligne === undefined) return { fait: false, raison: 'base' };
  const enAttente = Object.values((ligne && ligne.aVerifier) || {}).filter((x) => x && ID.test(String(x.itemId || '')));
  const vus = new Set();
  const aLire = [...cand, ...enAttente].filter((x) => (vus.has(x.itemId) ? false : (vus.add(x.itemId), true))).slice(0, MAX_VERIF);
  const actives = liste && liste.ok === true && Array.isArray(liste.actives) ? liste.actives.map((x) => String(x.itemId || '')) : [];
  if (!aLire.length && !(ligne && ligne.items && Object.keys(ligne.items).some((k) => actives.includes(k)))) return { fait: true, verifiees: 0, nouvelles: 0 };
  const verifs = [];
  for (const c of aLire) {
    let issue = null, fin = null, motif = '';
    try {
      const r = await deps.tradingCall(token, 'GetItem', `<ItemID>${c.itemId}</ItemID><OutputSelector>Item.ItemID,Item.SellingStatus,Item.ListingDetails.EndTime</OutputSelector>`);
      const d = r && r.ok ? finDecidee(deps.lireXml(r.xml, 'GetItem')) : null;
      if (d) { issue = d.etat; fin = d.fin || null; }
      if (issue === 'par-ebay' && deps.json) {
        const types = ['PRODUCT_SAFETY', 'OUTSIDE_EBAY_BUYING_AND_SELLING', 'PRODUCT_ADOPTION'];   // un événement rare : 3 lectures au plus, la première qui parle gagne
        for (const t of types) {
          const v = await deps.json(`${deps.apiOrigin || 'https://api.ebay.com'}/sell/compliance/v1/listing_violation?compliance_type=${t}&listing_id=${c.itemId}&limit=5`, token).catch(() => null);
          motif = v && v.ok ? motifConformite(v.data, c.itemId) : '';
          if (motif) break;
        }
      }
    } catch (_) { issue = null; }
    verifs.push({ ...c, issue, fin, motif });
  }
  const w = await deps.modifierDonnee(id, owner, (d) => ligneRetireesApres(d, { verifs, actives, maintenant }));
  return { fait: w === true, verifiees: verifs.length, nouvelles: verifs.filter((v) => v.issue === 'par-ebay').length };
}

// ═══ 68 · LES ÉVALUATIONS ═════════════════════════════════════════════════════════════════════════════════
// La racine `GetFeedback` ⇒ les évaluations reçues (avec ce qu'il faut pour répondre). null = illisible.
export function evaluationsDetail(root) {
  if (!root || typeof root !== 'object') return null;
  if (!root.FeedbackDetailArray && !root.FeedbackSummary && texte(root.Ack) === '') return null;
  return liste(root.FeedbackDetailArray && root.FeedbackDetailArray.FeedbackDetail).map((f) => ({
    id: texte(f.FeedbackID),
    type: texte(f.CommentType),
    texte: texte(f.CommentText).replace(/\s+/g, ' ').slice(0, 500),
    date: Number.isFinite(Date.parse(texte(f.CommentTime))) ? new Date(Date.parse(texte(f.CommentTime))).toISOString() : null,
    itemId: /^\d{1,19}$/.test(texte(f.ItemID)) ? texte(f.ItemID) : '',
    transactionId: /^\d{1,24}$/.test(texte(f.TransactionID)) ? texte(f.TransactionID) : '',
    titre: texte(f.ItemTitle).slice(0, 120),
    de: texte(f.CommentingUser).slice(0, 64),
    reponse: texte(f.FeedbackResponse).slice(0, 200),
    role: texte(f.Role),
  })).filter((f) => ID_AVIS.test(f.id) && /^(Positive|Neutral|Negative)$/.test(f.type));
}
// Celles à signaler : négatives et neutres, sans réponse, des 90 derniers jours (date illisible ⇒ gardée : mieux vaut la voir).
export function avisASignaler(evals, maintenant = Date.now()) {
  if (!Array.isArray(evals)) return null;
  return evals.filter((f) => (f.type === 'Negative' || f.type === 'Neutral') && !f.reponse && f.de
    && (!f.date || Date.parse(f.date) > maintenant - AVIS_JOURS * 86400000))
    .map((f) => ({ id: f.id, type: f.type, texte: f.texte, date: f.date, itemId: f.itemId, titre: f.titre, de: f.de }));
}
// Le texte de SA réponse : 1 à 80 caractères, une ligne. '' = refusé.
export function reponsePropre(t) {
  const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  return s && s.length <= REPONSE_MAX ? s : '';
}

// La route. deps : { accessToken(ctx), tradingCall(token, appel, inner), lireXml(xml, appel), lireDonnee(id, owner), ligneDe(base, ctx) }
export function creerVigilanceEbay(deps) {
  const lireAvis = async (token) => {
    const r = await deps.tradingCall(token, 'GetFeedback', '<FeedbackType>FeedbackReceivedAsSeller</FeedbackType><DetailLevel>ReturnAll</DetailLevel><Pagination><EntriesPerPage>25</EntriesPerPage><PageNumber>1</PageNumber></Pagination>');
    if (!r || !r.ok) return { ko: r && r.status === 0 ? 'injoignable' : 'pas-su' };
    const e = evaluationsDetail(deps.lireXml(r.xml, 'GetFeedback'));
    return e ? { evals: e } : { ko: 'illisible' };
  };
  // Lecture : les annonces retirées par eBay (ligne rangée) ET les évaluations à signaler (lues chez eBay).
  async function vigilance(b, ctx) {
    const d = await deps.lireDonnee(deps.ligneDe(LIGNE_RETIREES, ctx), ctx.owner);
    const retirees = d === undefined ? null : Object.values((d && d.items) || {}).sort((x, y) => (Number(y.vuA) || 0) - (Number(x.vuA) || 0));
    const a = await deps.accessToken(ctx);
    if (!a || !a.ok || !a.token) return succes({ retirees, avis: null, avisRaison: (a && a.reason) || 'jeton' });
    const l = await lireAvis(a.token);
    return succes({ retirees, avis: l.ko ? null : avisASignaler(l.evals), ...(l.ko ? { avisRaison: l.ko } : {}) });
  }
  // SON geste : répondre publiquement à UNE évaluation négative ou neutre.
  async function repondreAvis(b, ctx) {
    if (!b || b.confirme !== true) return echec('Confirme ta réponse : rien n’a été envoyé à eBay.', 400, 'confirmation');
    const id = String(b.feedbackId || '');
    if (!ID_AVIS.test(id)) return echec('Évaluation mal désignée : rien n’a été envoyé.', 400, 'avis');
    const t = reponsePropre(b.texte);
    if (!t) return echec(`Ta réponse doit faire de 1 à ${REPONSE_MAX} caractères (la limite d’eBay) : rien n’a été envoyé.`, 400, 'texte');
    const a = await deps.accessToken(ctx);
    if (!a || !a.ok || !a.token) return echec((a && a.error) || 'Compte eBay indisponible.', (a && a.status) || 502, a && a.reason);
    const l = await lireAvis(a.token);
    if (l.ko) return echec('Je n’ai pas pu relire cette évaluation chez eBay : rien n’a été envoyé.', 503, 'pas-su');
    const f = l.evals.find((x) => x.id === id);
    if (!f) return echec('eBay ne montre plus cette évaluation : rien n’a été envoyé.', 409, 'absente');
    if (f.type !== 'Negative' && f.type !== 'Neutral') return echec('Cette évaluation n’est ni négative ni neutre : rien n’a été envoyé.', 409, 'type');
    if (f.reponse) return succes({ fait: true, deja: true });
    if (!f.de || (b.de != null && String(b.de) !== f.de)) return echec('L’auteur de l’évaluation ne correspond pas : rien n’a été envoyé.', 409, 'auteur');
    const corps = `<FeedbackID>${id}</FeedbackID>${f.itemId ? `<ItemID>${f.itemId}</ItemID>` : ''}${f.transactionId ? `<TransactionID>${f.transactionId}</TransactionID>` : ''}`
      + `<TargetUserID>${xml(f.de)}</TargetUserID><ResponseType>Reply</ResponseType><ResponseText>${xml(t)}</ResponseText>`;
    const r = await deps.tradingCall(a.token, 'RespondToFeedback', corps);
    if (!r || r.status === 0 || !r.ack) return echec('eBay n’a pas répondu — je ne sais pas si ta réponse est partie. Regarde dans un moment : VRM relit avant de recommencer.', 504, 'incertain');
    if (!r.ok) return { status: 422, body: { ok: false, reason: 'refus', error: r.err || 'eBay a refusé la réponse.' } };
    const l2 = await lireAvis(a.token);
    const f2 = l2.evals ? l2.evals.find((x) => x.id === id) : null;
    return succes({ fait: !!(f2 && f2.reponse), envoye: true });
  }
  return { vigilance, repondreAvis };
}
