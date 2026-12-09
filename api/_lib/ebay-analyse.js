// ── eBAY · ANALYSE (9 déc., lot ebay-analyse) ─────────────────────────────────────────────────
// Les trois blocs de l'espace eBay (règles PURES : src/ebay/analyse.js) :
//   · `entonnoir`  (LECTURE) : getTrafficReport, 30 jours jusqu'à hier, par annonce, les métriques de
//     METRIQUES_ENTONNOIR lues par CLÉ ; enrichi par la ligne rangée `ebay_listings` (photo, SKU, mise
//     en ligne), par le n° d'annonce — jamais par le titre ;
//   · `niveauvendeur` (LECTURE) : findSellerStandardsProfiles + getCustomerServiceMetric (« pas conforme »,
//     « pas reçu »), chaque partie avec son état (une partie ratée ne vide pas l'autre) ;
//   · `aspectsannonces` (LECTURE) : pour 10 annonces au plus, GetItem (catégorie, caractéristiques) puis
//     getItemAspectsForCategory de SA catégorie (une lecture par catégorie) ;
//   · `completeraspects` (ÉCRITURE, sur SON toucher) : ajoute des caractéristiques manquantes — chaque valeur
//     validée contre la catégorie relue chez eBay juste avant, jamais une caractéristique remplie écrasée
//     (sauf `remplacements` dont la valeur d'AVANT vue à l'écran est encore celle d'eBay), toutes les autres
//     renvoyées telles quelles (ReviseItem remplace l'ensemble), RELU après. AUCUN prix, aucune quantité,
//     aucune livraison : une demande qui en porte est refusée avant eBay (`champInterdit`) et le XML envoyé
//     ne contient que `<ItemID>` et `<ItemSpecifics>`.
// Droit manquant (jeton accordé avant `sell.analytics.readonly`) ⇒ reason 'scope' : l'app dit « Reconnecte eBay ».
// ⚠️ NON MESURÉ : formes de la documentation officielle (pages citées dans src/ebay/analyse.js et
// api/_lib/ebay-gestes.js) ; aucune réponse réelle n'a été vue.
import { fetchAvecDelai } from './fetch-delai.js';
import { annonceLue, xmlSpecs } from './ebay-gestes.js';
import { lireAspects } from './ebay-parametres.js';
import { validerAspects } from '../../src/ebay/aspectsPublication.js';
import { METRIQUES_ENTONNOIR, lireEntonnoir, lireNiveauVendeur, lireServiceClient, champInterdit } from '../../src/ebay/analyse.js';

const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const ID = /^\d{1,19}$/;
const CAT = /^\d{1,10}$/;
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const memes = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
export const ANNONCES_PAR_LECTURE = 10;

export function creerAnalyseEbay({ accessToken, tradingCall, lireXml, apiOrigin = 'https://api.ebay.com', marketplace = 'EBAY_FR', langue = 'fr-FR', fetcher = (...a) => fetchAvecDelai(...a), lire = null, maintenant = () => Date.now() }) {
  const mk = () => (typeof marketplace === 'function' ? marketplace() : marketplace);
  const lg = () => (typeof langue === 'function' ? langue() : langue);
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  async function json(url, token) {
    try {
      const r = await fetcher(url, { method: 'GET', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'X-EBAY-C-MARKETPLACE-ID': mk(), 'Accept-Language': lg() }, signal: AbortSignal.timeout(10000) });
      const raw = await r.text().catch(() => ''); let data = null; try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const raison = (r, quoi) => (r.status === 401 || r.status === 403 ? { raison: 'scope', erreur: `eBay n'a pas autorisé VRM à lire ${quoi}. Reconnecte ton compte eBay pour donner ce droit.` }
    : r.status === 0 ? { raison: 'injoignable', erreur: 'eBay injoignable.' } : { raison: 'pas-su', erreur: `eBay n'a pas rendu ${quoi}.` });
  const lu = (r, f, quoi) => {
    if (!r.ok) return { ko: raison(r, quoi) };
    const v = f(r.status === 204 ? {} : r.data);
    return v == null ? { ko: { raison: 'illisible', erreur: `Réponse d'eBay illisible pour ${quoi}.` } } : v;
  };
  const jour = (t) => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
  const getItem = async (token, itemId) => {
    const r = await tradingCall(token, 'GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`);
    if (!r || !r.ok) return null;
    return annonceLue(lireXml(r.xml, 'GetItem'));
  };
  // L'arbre de catégories du marché, puis les caractéristiques d'UNE catégorie (`null` = pas su).
  async function arbre(token) {
    const t = await json(`${apiOrigin}/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${mk()}`, token);
    const id = t.ok && t.data && /^\d{1,6}$/.test(String(t.data.categoryTreeId || '')) ? String(t.data.categoryTreeId) : '';
    return id ? { id } : { ko: raison(t, 'les catégories d’eBay') };
  }
  async function aspectsCategorie(token, treeId, categorie) {
    if (!CAT.test(String(categorie || ''))) return null;
    const r = await json(`${apiOrigin}/commerce/taxonomy/v1/category_tree/${treeId}/get_item_aspects_for_category?category_id=${categorie}`, token);
    return r.ok && r.data && Array.isArray(r.data.aspects) ? lireAspects(r.data) : null;
  }

  // ── 1. L'entonnoir sur 30 jours (jusqu'à hier : eBay compte avec un jour de retard).
  async function entonnoir(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const fin = maintenant() - 86400000, debut = fin - 29 * 86400000;
    const f = `marketplace_ids:{${mk()}},date_range:[${jour(debut)}..${jour(fin)}]`;
    const r = await json(`${apiOrigin}/sell/analytics/v1/traffic_report?dimension=LISTING&filter=${encodeURIComponent(f)}&metric=${METRIQUES_ENTONNOIR.join(',')}&sort=-LISTING_IMPRESSION_TOTAL`, a.token);
    const t = lu(r, lireEntonnoir, 'le trafic de tes annonces');
    if (t.ko) return { status: 200, body: { ok: false, reason: t.ko.raison, error: t.ko.erreur } };
    const enLigne = lire ? await lire(ctx).catch(() => undefined) : undefined;
    const par = new Map(Array.isArray(enLigne) ? enLigne.filter((x) => x && ID.test(String(x.itemId || ''))).map((x) => [String(x.itemId), x]) : []);
    const annonces = t.annonces.map((x) => { const e = par.get(x.itemId); return e ? { ...x, enLigne: true, titre: x.titre || String(e.titre || '').slice(0, 120), photo: /^https:\/\/i\.ebayimg\.com\//.test(String(e.photo || '')) ? e.photo : '', sku: String(e.sku || '').slice(0, 40), debut: e.debut || '' } : { ...x, enLigne: Array.isArray(enLigne) ? false : null }; });
    // Une annonce en ligne ABSENTE du rapport n'est pas « 0 » : elle est dite « pas de chiffres ».
    const absentes = Array.isArray(enLigne) ? enLigne.filter((x) => x && ID.test(String(x.itemId || '')) && !t.annonces.some((y) => y.itemId === String(x.itemId))).map((x) => String(x.itemId)) : null;
    return { status: 200, body: { ok: true, debut: t.debut, fin: t.fin, majLe: t.majLe, annonces, absentes, luLe: maintenant() } };
  }

  // ── 2. Le niveau vendeur et les réclamations comparées.
  async function niveauvendeur(b, ctx) {
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const [p, inad, inr] = await Promise.all([
      json(`${apiOrigin}/sell/analytics/v1/seller_standards_profile`, a.token),
      json(`${apiOrigin}/sell/analytics/v1/customer_service_metric/ITEM_NOT_AS_DESCRIBED/CURRENT?evaluation_marketplace_id=${mk()}`, a.token),
      json(`${apiOrigin}/sell/analytics/v1/customer_service_metric/ITEM_NOT_RECEIVED/CURRENT?evaluation_marketplace_id=${mk()}`, a.token),
    ]);
    return { status: 200, body: { ok: true, niveau: lu(p, lireNiveauVendeur, 'ton niveau de vendeur'), nonConforme: lu(inad, lireServiceClient, 'les réclamations « pas conforme »'), nonRecu: lu(inr, lireServiceClient, 'les réclamations « pas reçu »'), luLe: maintenant() } };
  }

  // ── 3. Les caractéristiques : 10 annonces par lecture (les rangées en ligne, à partir de `depuis`).
  async function aspectsannonces(b, ctx) {
    let ids = [...new Set(liste(b.itemIds).map(String))].filter((x) => ID.test(x));
    let total = null, suite = null;
    const enLigne = lire ? await lire(ctx).catch(() => undefined) : undefined;
    const rangee = new Map(Array.isArray(enLigne) ? enLigne.filter((x) => x && ID.test(String(x.itemId || ''))).map((x) => [String(x.itemId), x]) : []);
    if (!ids.length) {
      if (!Array.isArray(enLigne)) return echec("Tes annonces eBay ne sont pas encore lues — ouvre Annonces · eBay d'abord.", 409, 'pas-lu');
      const tous = enLigne.map((x) => String((x && x.itemId) || '')).filter((x) => ID.test(x));
      const d = Math.max(0, Number.isInteger(b.depuis) ? b.depuis : 0);
      ids = tous.slice(d, d + ANNONCES_PAR_LECTURE); total = tous.length; suite = d + ids.length < tous.length ? d + ids.length : null;
    }
    ids = ids.slice(0, ANNONCES_PAR_LECTURE);
    const a = await jeton(ctx); if (a.ko) return a.ko;
    if (!ids.length) return { status: 200, body: { ok: true, annonces: [], total: total ?? 0, suite: null } };
    const ar = await arbre(a.token);
    if (ar.ko) return { status: 200, body: { ok: false, reason: ar.ko.raison, error: ar.ko.erreur } };
    const lues = [];
    for (let i = 0; i < ids.length; i += 5) lues.push(...await Promise.all(ids.slice(i, i + 5).map((id) => getItem(a.token, id).then((x) => [id, x]))));
    const cats = new Map();
    for (const [, x] of lues) if (x && CAT.test(x.categorie) && !cats.has(x.categorie)) cats.set(x.categorie, null);
    await Promise.all([...cats.keys()].map(async (c) => cats.set(c, await aspectsCategorie(a.token, ar.id, c))));
    const annonces = lues.map(([id, x]) => {
      if (!x) return { itemId: id, ko: 'annonce' };
      const attributs = cats.get(x.categorie) || null;
      const e = rangee.get(id) || {};
      return { itemId: id, titre: x.titre, sku: String(e.sku || '').slice(0, 40), photo: /^https:\/\/i\.ebayimg\.com\//.test(String(e.photo || '')) ? e.photo : '', categorie: x.categorie, statut: x.statut, variantes: x.variantes, specs: x.specs, attributs, ...(attributs ? {} : { ko: 'categorie' }) };
    });
    return { status: 200, body: { ok: true, annonces, total, suite, luLe: maintenant() } };
  }

  // ── ÉCRITURE : compléter les caractéristiques d'UNE annonce (SON toucher, confirmé).
  async function completeraspects(b, ctx) {
    const interdit = champInterdit(b);
    if (interdit) return echec(`VRM ne change ici que les caractéristiques (« ${interdit} » refusé) — rien n'a été envoyé.`, 400, 'hors-champ');
    if (b.confirme !== true) return echec("Confirme l'ajout des caractéristiques : rien n'a été envoyé.", 400, 'confirmation');
    const itemId = String(b.itemId || '');
    const ajouts = b.ajouts && typeof b.ajouts === 'object' ? Object.entries(b.ajouts).filter(([n, v]) => typeof n === 'string' && n.trim() && typeof v === 'string' && v.trim()).map(([n, v]) => [n.trim(), v.trim()]).slice(0, 15) : [];
    const remp = b.remplacements && typeof b.remplacements === 'object' ? Object.entries(b.remplacements).filter(([n, x]) => typeof n === 'string' && n.trim() && x && typeof x.valeur === 'string' && x.valeur.trim() && Array.isArray(x.avant)).map(([n, x]) => [n.trim(), { valeur: x.valeur.trim(), avant: x.avant.map(String) }]).slice(0, 5) : [];
    if (!ID.test(itemId) || (!ajouts.length && !remp.length)) return echec('Annonce ou caractéristiques invalides.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const avant = await getItem(a.token, itemId);
    if (!avant) return echec("eBay n'a pas rendu l'annonce — rien n'a été envoyé.", 503, 'pas-su');
    if (avant.statut && avant.statut !== 'Active') return echec("Cette annonce n'est plus en ligne — rien n'a été envoyé.", 409, 'pas-en-ligne');
    if (avant.variantes) return echec('Annonce à variantes : ses caractéristiques se complètent sur eBay.', 409, 'variantes');
    const ar = await arbre(a.token);
    const attributs = ar.ko ? null : await aspectsCategorie(a.token, ar.id, avant.categorie);
    if (!attributs) return echec("eBay n'a pas rendu les caractéristiques de cette catégorie — rien n'a été envoyé.", 503, 'pas-su');
    const par = new Map(attributs.map((x) => [x.nom, x]));
    const specs = { ...avant.specs };
    for (const [n, v] of ajouts) {
      if (!par.has(n)) return echec(`« ${n} » n'est pas une caractéristique de cette catégorie eBay — rien n'a été envoyé.`, 409, 'hors-categorie');
      if (liste(specs[n]).some((x) => String(x).trim())) return echec(`${n} est déjà rempli sur eBay — VRM n'écrase rien. Actualise.`, 409, 'deja-rempli');
      specs[n] = [v];
    }
    for (const [n, x] of remp) {
      if (!par.has(n)) return echec(`« ${n} » n'est pas une caractéristique de cette catégorie eBay — rien n'a été envoyé.`, 409, 'hors-categorie');
      if (!memes(liste(avant.specs[n]).map(String), x.avant)) return echec(`${n} a changé sur eBay depuis que tu l'as ouvert — rien n'a été envoyé. Actualise.`, 409, 'change');
      specs[n] = [x.valeur];
    }
    const touchees = [...ajouts.map(([n]) => n), ...remp.map(([n]) => n)];
    const pbs = validerAspects(touchees.map((n) => par.get(n)), specs).filter((p) => p.cle !== 'manque');
    if (pbs.length) return echec(`${pbs[0].nom} : « ${pbs[0].valeur || ''} » n'est pas accepté par eBay pour cette catégorie — rien n'a été envoyé.`, 409, 'refus-valeur');
    // Le XML envoyé : l'identifiant et les caractéristiques, RIEN d'autre (ni prix, ni quantité, ni livraison).
    const r = await tradingCall(a.token, 'ReviseItem', `<Item><ItemID>${itemId}</ItemID>${xmlSpecs(specs)}</Item>`);
    if (!r || r.status === 0 || !r.ack) return echec("eBay n'a pas répondu clairement — je ne sais pas si les caractéristiques ont été ajoutées. Regarde l'annonce sur eBay avant de recommencer.", 504, 'incertain');
    if (!r.ok) return echec(String(r.err || "eBay a refusé la modification.").slice(0, 300), 422, 'refus');
    const apres = await getItem(a.token, itemId);
    const manquent = apres ? touchees.filter((n) => !liste(apres.specs[n]).includes(specs[n][0])) : touchees;
    const perdues = apres ? Object.keys(avant.specs).filter((n) => liste(avant.specs[n]).length && !liste(apres.specs[n]).length) : [];
    if (!apres || manquent.length || perdues.length) return { status: 200, body: { ok: false, reason: 'pas-relu', error: "eBay a accepté, mais l'annonce relue ne montre pas tout — regarde-la sur eBay.", manquent, perdues } };
    return { status: 200, body: { ok: true, itemId, ecrites: Object.fromEntries(touchees.map((n) => [n, specs[n][0]])), relu: true, avertissements: r.avertissements || [] } };
  }
  return { entonnoir, niveauvendeur, aspectsannonces, completeraspects };
}
