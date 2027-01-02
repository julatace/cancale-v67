// ════════════════════════════════════════════════════════════════════════════
//  E8 · CHAQUE NOUVELLE ANNONCE VINTED PUBLIÉE AUSSI SUR eBAY, CÔTÉ SERVEUR (9 déc. 2026, lot vinted-vers-ebay)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « que ça puisse être automatique, dès qu'on passe sur Vinted, ça poste sur eBay ».
// Une étape du passage des automatismes eBay (`passageCompte`, api/_lib/ebay-automatismes.js) : le passage horaire
// (api/ship-reminders.js?moment=ebayauto) et « Lancer maintenant » (son clic). Aucune 13e fonction, aucune extension :
// eBay est une API, et l'annonce Vinted se lit dans les lignes que l'extension range déjà (dressings, fiches).
// Les RÈGLES sont pures (src/ebay/vintedVersEbay.js) ; ce module LIT, publie, NOTE.
//
// CE QUI NE CHANGE JAMAIS (scripts/audit-vinted-vers-ebay.cjs, faux eBay, mutations) :
//   · ÉTEINT par défaut, un réglage par compte eBay ; l'allumer exige SA confirmation (la route `autoregler`) ;
//   · « PAS SU » ⇒ RIEN : dressings, fiches, présence sur eBay (TOUS ses comptes, en ligne ET programmées), ventes,
//     planchers, mémoire de publication pas relus ⇒ aucune annonce ne part ;
//   · JAMAIS DEUX : marqué « en cours » AVANT l'envoi (une note ratée ⇒ rien ne part), puis « fait », « incertain » ou
//     « refusé » — par l'identifiant Vinted ET par le N°, sur tous ses comptes eBay ; jamais repris seul ;
//   · un N° déjà sur eBay (SKU `VRM-{n°}`) est laissé tel quel (noté « déjà là ») ;
//   · LE PLANCHER n'est jamais franchi (`prixPourEbay` : garde commune) ; sans plancher, rien ;
//   · §2.8 : AUCUN bloc de livraison (`ShippingDetails`) — livraison gérée par eBay, l'acheteur paie le port ; aucune
//     politique d'expédition, jamais « livraison gratuite », aucune étiquette achetée ;
//   · la catégorie eBay vient de SES réponses passées, sinon de CE QU'eBAY PROPOSE pour la catégorie Vinted et pour le titre
//     (1er janv. 2027, src/ebay/versEbay.js : accord, ou la plus proche, dite « à vérifier » ; une question seulement si eBay n'a rien à proposer) —
//     jamais un identifiant inventé ; un article sans état, sans description lue ou sans photo est SAUTÉ, avec le geste ;
//   · VÉRIFIÉ À BLANC chez eBay d'abord (VerifyAddFixedPriceItem) ; refus ⇒ dit, rien n'est créé ; frais > 0 ⇒ rien
//     (réglage « seulement sans frais », allumé par défaut) ;
//   · PLAFONDS : `VVE_PAR_PASSAGE` par compte et par passage, `VVE_PAR_JOUR` sur 24 h, dans le temps du passage ;
//   · eBay.fr seulement (la catégorie apprise est celle d'eBay.fr) ; l'argent en euros.
// ⚠️ NON MESURÉ sur son compte : la forme des appels vient des modules en place (itemXml d'api/ebay.js, la remise en
//    vente E4) et de la documentation Trading ; le banc sert un faux eBay.
// ════════════════════════════════════════════════════════════════════════════
import { enLigneDesLignes } from './enligne-regle.js';
import { venduDepuis } from './ventes-serveur.js';
import { optionsPublication, xmlOptions } from './ebay-parametres.js';
import { choisirVve, prixPourEbay, publieesDuJour, VVE_PAR_PASSAGE, VVE_PAR_JOUR } from '../../src/ebay/vintedVersEbay.js';
import { ficheArticle, lireMemoireAgent } from '../../src/publier/agent.js';
import { parametresServeur, defautsDepuis } from '../../src/ebay/parametres.js';
import { livraisonCompte, livraisonAuto } from '../../src/ebay/livraisonEbay.js';
import { titreRobotVve, vveNormal } from '../../src/ebay/vintedVersEbay.js';   // (22 déc., lot ebay-poli)
// (1er janv. 2027, v22-vers-ebay) TOUTE catégorie Vinted : la recherche, le choix, les caractéristiques, l'état — les mêmes règles que l'app.
import { trouverCategorieEbay, completerAspects, etatPourCategorie, lireReponses, cleReponse, plat, cheminDuCatalogue } from '../../src/ebay/versEbay.js';
import { planEbay, envoiEbay } from '../../src/ebay/planVersEbay.js';
import { cheminArbreVinted } from '../../src/ebay/arbreVinted.js';
import { lireMemoire as lireCorrespondances } from '../../src/correspondances.js';
import { photosAnnonce, completerPhotosFiches } from '../../src/photosAnnonce.js';   // (27 déc., vers-ebay)
import { lireAspects } from './ebay-parametres.js';
import { identiteParLien, liensDesBrouillons, Q_BROUILLONS_EBAY } from '../../src/ebay/liensEbayVinted.js';   // (1er janv. 2027) jamais recréer sur eBay ce qui en vient
import { copiesMarqueesEbay, lecteurPhotos } from './ebay-copie-marquee.js';

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const json = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (_) { return undefined; } };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cdata = (s) => String(s == null ? '' : s).split(']]>').join(']]]]><![CDATA[>');
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };
const ID_ANNONCE = /^\d{9,19}$/;
const ID_VINTED = /^\d{1,15}$/;

// ── LA LECTURE (lecture seule, projetée : jamais `select=data` sur une ligne lourde, §4.4) ──
// `lireP(chemin)` : les lignes de CE vendeur (le filtre `owner` est posé par l'appelant) ou `undefined` (pas su).
export async function lectureVinted(lireP, maintenant = Date.now()) {
  if (typeof lireP !== 'function') return undefined;
  const [L, P, S, M, RF, BR] = await Promise.all([
    lireP('app_data?id=like.harvest_%25_listings&select=id,cap:data->>capturedAt,items:data->payload->items'),
    lireP('app_data?id=like.harvest_%25_enligne&select=id,cap:data->>capturedAt,complet:data->complet,ids:data->ids,items:data->items'),
    lireP('app_data?id=like.harvest_%25_supprimees&select=id,ids:data->ids'),
    lireP('app_data?id=eq.main&select=fiches:data->vinted_annonce_numeros,liens:data->vrm_ebay_liens,masques:data->vinted_accounts_hidden,agent:data->vrm_agent_publier,corr:data->vrm_correspondances,rep:data->vrm_ebay_reponses,defaut:data->vrm_ebay_publication_defaut,liv:data->vrm_ebay_livraison,cleMarque:data->vrm_cle_marque->>cle'),
    Promise.resolve().then(() => lireP('app_data?id=eq.vrm_prix_ref&select=refs:data->refs')).catch(() => null),   // (23 déc.) le prix de référence (base de SA règle générale)
    lireP('app_data?' + Q_BROUILLONS_EBAY.replace(/\*/g, '%25')),   // (1er janv. 2027) les annonces Vinted créées DEPUIS eBay
  ]);
  if (!Array.isArray(L) || !Array.isArray(S) || !Array.isArray(M) || !Array.isArray(BR)) return undefined;
  const m0 = M[0] || {};
  const fiches = m0.fiches == null ? null : json(m0.fiches);
  if (fiches === undefined) return undefined;
  const items = (x) => { const y = json(x); return Array.isArray(y) ? y : null; };
  const lignesL = [];
  for (const r of L) {
    const k = /^harvest_(\d+)_listings$/.exec(String((r && r.id) || ''));
    const it = items(r && r.items);
    if (!k) continue;
    if (r.items != null && !it) return undefined;                  // forme inattendue : pas su
    lignesL.push({ id: r.id, data: { uid: k[1], capturedAt: r.cap, payload: { items: it || [] } } });
  }
  const lignesP = Array.isArray(P) ? P.filter((r) => /^harvest_\d+_enligne$/.test(String((r && r.id) || ''))).map((r) => ({ ...r, ids: json(r.ids), items: json(r.items) })) : null;
  const supp = new Map();
  for (const r of S) { const k = /^harvest_(\d+)_supprimees$/.exec(String((r && r.id) || '')); const ids = obj(json(r && r.ids)); if (k && ids) supp.set(k[1], ids); }
  const { parCompte } = enLigneDesLignes(lignesL, lignesP, supp, maintenant);
  const masques = json(m0.masques);
  let catalogue;
  return {
    comptes: [...parCompte.entries()].map(([uid, res]) => ({ uid, res })),
    prixRefs: Array.isArray(RF) && RF[0] && RF[0].refs && typeof RF[0].refs === 'object' ? json(RF[0].refs) : null,
    fiches: fiches || {},
    // (1er janv. 2027, v25-deux-sens) L'identité entre les deux sites : une annonce née d'eBay n'y est jamais recréée.
    lien: identiteParLien(json(m0.liens) || {}, { brouillons: liensDesBrouillons(BR), fiches: fiches || {} }),
    masques: Array.isArray(masques) ? masques.map(String) : [],
    agent: m0.agent == null ? null : json(m0.agent),
    corr: m0.corr == null ? null : json(m0.corr),
    reponses: m0.rep == null ? null : json(m0.rep),          // SES réponses aux caractéristiques d'eBay (src/ebay/versEbay.js)
    // Le chemin d'une catégorie Vinted : l'arbre embarqué, sinon (une catégorie plus récente que lui) celui que l'extension a rangé.
    chemin: async (id) => {
      const c = cheminArbreVinted(id);
      if (c || !/^\d{1,7}$/.test(String(id || ''))) return c;
      if (catalogue === undefined) { const l = await Promise.resolve().then(() => lireP('app_data?id=eq.vinted_catalogue&select=c:data->>corps')).catch(() => null); catalogue = Array.isArray(l) && l[0] && l[0].c ? json(l[0].c) || null : null; }
      return catalogue ? cheminDuCatalogue(catalogue, id) : '';
    },
    defaut: m0.defaut == null ? null : json(m0.defaut),
    // (11 déc., lot ebay-publier) SON choix de livraison par compte eBay (`vrm_ebay_livraison`) ; absent = livraison gérée.
    livraison: m0.liv == null ? null : json(m0.liv),
    // (22 déc., lot ebay-poli) SA clé de marque (projetée seule) : la copie eBay porte SA marque quand la fiche a son identifiant.
    cleMarque: typeof m0.cleMarque === 'string' ? m0.cleMarque : null,
    // Les fiches des pages Vinted (description, photos, codes) des SEULES annonces candidates, une clé chacune.
    details: async (ids) => {
      const l = [...new Set(ids.map(String).filter((i) => ID_VINTED.test(i)))].slice(0, 20);
      if (!l.length) return {};
      const rows = await lireP('app_data?id=eq.vinted_item_details&select=' + l.map((id, i) => `f${i}:data->${encodeURIComponent('"' + id + '"')}`).join(','));
      if (!Array.isArray(rows)) return undefined;
      const r0 = rows[0] || {};
      const out = {};
      l.forEach((id, i) => { const f = json(r0['f' + i]); if (obj(f)) out[id] = f; });
      // (27 déc., vers-ebay) TOUTES les photos : l'annonce enregistrée (`coffre_{compte}_{id}`, ses photos seules) complète la fiche de la
      // page (mesuré : 82 annonces en ligne sur 84 n'avaient que la couverture). Pas répondu ⇒ la fiche telle quelle.
      const refs = lignesL.flatMap((r) => r.data.payload.items.filter((x) => x && l.includes(String(x.id))).map((x) => ({ id: String(x.id), uid: r.data.uid, nPhotos: x.nPhotos, couverture: photoDe(x) })));
      return completerPhotosFiches(out, refs, lireP);
    },
  };
}

// ── L'ANNONCE eBAY (Trading XML) ───────────────────────────────────────────
// La forme d'`itemXml` (api/ebay.js) pour ce qui sert ici, et RIEN d'autre : AUCUN `<ShippingDetails>` (§2.8, livraison
// gérée par eBay, mesuré le 27 sept. : son compte refuse tout bloc de livraison), aucun seuil d'offre, prix fixe.
export function itemXmlVve(it, marche, options, uuid = '') {
  const X = xmlOptions(options || null, marche.devise);
  const pics = (it.photos || []).filter((u) => /^https:\/\//.test(String(u))).slice(0, 24).map((u) => `<PictureURL>${esc(u)}</PictureURL>`).join('');
  const specs = Object.entries(it.aspects || {}).filter(([, v]) => String(v == null ? '' : v).trim()).map(([n, v]) => `<NameValueList><Name>${esc(n)}</Name><Value>${esc(v)}</Value></NameValueList>`).join('');
  return '<Item>'
    + `<Title>${esc(String(it.title || '').slice(0, 80))}</Title>`
    + `<SKU>${esc(it.sku)}</SKU>`
    + `<Description><![CDATA[${cdata(it.description)}]]></Description>`
    + `<PrimaryCategory><CategoryID>${esc(it.categoryId)}</CategoryID></PrimaryCategory>`
    + `<StartPrice>${(it.prixC / 100).toFixed(2)}</StartPrice><Quantity>1</Quantity>`
    + '<ListingType>FixedPriceItem</ListingType><ListingDuration>GTC</ListingDuration>'
    + `<Currency>${marche.devise}</Currency><Country>${marche.pays}</Country>`
    + `<Location>${esc(X.lieu || marche.lieu)}</Location>` + X.codePostal
    + `<ConditionID>${esc(it.conditionId)}</ConditionID>` + X.apresEtat
    + (pics ? `<PictureDetails>${pics}</PictureDetails>` : '')
    + (specs ? `<ItemSpecifics>${specs}</ItemSpecifics>` : '')
    + `<DispatchTimeMax>${X.delai != null ? X.delai : 3}</DispatchTimeMax>` + (X.colis || '')
    + (X.retour != null ? X.retour : '<ReturnPolicy><ReturnsAcceptedOption>ReturnsAccepted</ReturnsAcceptedOption><ReturnsWithinOption>Days_14</ReturnsWithinOption><ShippingCostPaidByOption>Buyer</ShippingCostPaidByOption></ReturnPolicy>')
    + X.fin
    + (uuid ? `<UUID>${esc(uuid)}</UUID>` : '')
    + '</Item>';
}
// Ses réglages de publication par défaut (Paramètres › eBay), en prix fixe : une enchère ne part jamais seule.
// `expedition` (11 déc.) : SA règle d'expédition (« Mes règles eBay », déjà vérifiée par `livraisonAuto`) ; vide ⇒ livraison
// gérée par eBay, aucune règle d'expédition envoyée (§2.8).
export function optionsVve(defaut, compte, categoryId, prixC, expedition = '') {
  const p = parametresServeur(defautsDepuis(defaut), compte || {});
  const q = p ? { ...p } : null;
  if (q) { delete q.format; delete q.dureeJours; delete q.achatImmediat; delete q.prixReserve; delete q.categorie2; delete q.sousTitre; }
  const regle = /^\d{6,19}$/.test(String(expedition || '')) ? String(expedition) : '';
  if (q && q.politiques) { q.politiques = { ...q.politiques }; delete q.politiques.expedition; }
  if (regle && q) q.politiques = { ...(q.politiques || {}), expedition: regle };
  const q2 = regle && !q ? { politiques: { expedition: regle } } : q;
  const o = optionsPublication({ parametres: q2 && Object.keys(q2).length ? q2 : null, price: (prixC / 100).toFixed(2), categoryId, ebayGere: !regle }, compte || {});
  if (o.err) return { err: o.err };
  if (!regle && o.options && o.options.politiques) delete o.options.politiques.expedition;   // §2.8, deux fois plutôt qu'une
  if (regle && !(o.options && o.options.politiques && o.options.politiques.expedition === regle)) return { err: 'regle-expedition' };
  return { options: o.options };
}
// Les frais annoncés par la vérification : `ListingFee` (le total), en centimes ; null = pas dit.
export function fraisVerif(xml) {
  const bloc = balise(xml, 'Fees');
  if (!bloc) return null;
  const re = /<Fee>([\s\S]*?)<\/Fee>/g; let m;
  while ((m = re.exec(bloc))) {
    if (!/^ListingFee$/i.test(balise(m[1], 'Name'))) continue;
    const n = Number((/<Fee\b[^>]*>\s*([\d.]+)/.exec(m[1]) || [])[1]);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
  }
  return null;
}
// La relecture d'une annonce juste ajoutée (GetItem) : son SKU est celui envoyé, son prix celui envoyé. Rend { ok, raison }.
export function relueApresAjout(g, it) {
  if (!g || !g.ok || !g.xml) return { ok: false, raison: 'pas-relu' };
  const sku = balise(g.xml, 'SKU');
  const px = /<(?:CurrentPrice|StartPrice)\b[^>]*>\s*([\d.]+)\s*</.exec(String(g.xml));
  const c = px ? Math.round(Number(px[1]) * 100) : null;
  if (sku !== String(it.sku)) return { ok: false, raison: 'annonce-changee' };
  if (c !== it.prixC) return { ok: false, raison: 'prix-change' };
  return { ok: true };
}
const photoDe = (it) => { const p = it && (it.photo || (Array.isArray(it.photos) && it.photos[0])); const u = p && (typeof p === 'string' ? p : p.url || p.full_size_url); return typeof u === 'string' && /^https:\/\//.test(u) ? u : ''; };

// ── L'ÉTAPE DU PASSAGE ─────────────────────────────────────────────────────
// `k` : le contexte de `passageCompte` (+ `lireVinted()`, `vvesAutres`, `compte`, `uuid()`) ; `h` : ses outils
// { R, t, noter, saute, fin, peut, tente, bilan }. Ne rend rien : le bilan et le journal disent tout.
export async function etapeVintedVersEbay(k, h) {
  const { R, t, noter, saute, fin, peut, tente } = h;
  if (!R.vinted.actif || typeof k.lireVinted !== 'function') return;
  if (!k.marche || k.marche.marketplace !== 'EBAY_FR' || k.marche.devise !== 'EUR') { await saute('vinted', '', '', 'marche-hors-fr'); return; }
  const lu = await k.lireVinted();
  if (!lu) { await saute('vinted', '', '', 'annonces-pas-sues'); return; }
  const vve = (k.etat && k.etat.vve) || null;
  // (22 déc. soir) LES COMPTES SOURCES : seuls ceux qu'il a allumés ; aucun ⇒ rien (jamais « tous » côté serveur).
  const ch = choisirVve({ comptes: lu.comptes, fiches: lu.fiches, masques: lu.masques, depuis: R.vinted.depuis, vve, vves: k.vvesAutres || [], maintenant: t,
    sources: new Set(Object.keys(R.vinted.sources || {})), sourcesDepuis: R.vinted.sourcesDepuis || {}, stock: R.vinted.stock || {} });
  if (h.bilan && ch.resteStock) h.bilan.stockAttente = ch.resteStock;
  if (ch.pasSu) { await saute('vinted', '', '', ch.pasSu); return; }
  if (ch.base && !(await noter((c) => { c.vve = { ...(c.vve || {}), base: ch.base }; }))) return;
  for (const s of ch.sautes) await saute('vinted', s.id, s.num, s.raison);
  if (!ch.candidats.length) return;
  let reste = Math.min(VVE_PAR_PASSAGE, VVE_PAR_JOUR - publieesDuJour(k.etat && k.etat.vve, t));
  if (reste <= 0) { await saute('vinted', '', '', 'plafond-jour'); return; }
  // Toutes les lectures AVANT le premier geste : une seule ratée ⇒ rien ne part.
  const presEbay = typeof k.presenceEbay === 'function' ? await k.presenceEbay() : undefined;
  if (!(presEbay instanceof Set)) { await saute('vinted', '', '', 'presence-ebay-pas-sue'); return; }
  const ventes = typeof k.lireVentesServeur === 'function' ? await k.lireVentesServeur() : undefined;
  if (ventes === undefined) { await saute('vinted', '', '', 'ventes-pas-sues'); return; }
  if (lu.agent === undefined || lu.corr === undefined || lu.reponses === undefined || lu.defaut === undefined) { await saute('vinted', '', '', 'memoire-pas-sue'); return; }
  const details = await lu.details(ch.candidats.map((c) => c.id));
  if (details === undefined) { await saute('vinted', '', '', 'fiches-pas-sues'); return; }
  // (11 déc., lot ebay-publier) SA livraison par défaut sur CE compte. Livraison gérée par eBay : rien de plus.
  // (11 déc., choix de Julien) « Mes règles eBay » : l'annonce part avec SA règle (choisie par lui, sinon SA PREMIÈRE
  // règle telle qu'eBay la liste) — LUE chez eBay avant le premier geste. Pas lue ⇒ rien ; une règle qui offre le port
  // n'est jamais prise seule (§2.8 : jamais « livraison gratuite » sans son geste). Illisible ⇒ rien.
  if (lu.livraison === undefined) { await saute('vinted', '', '', 'memoire-pas-sue'); return; }
  const livC = livraisonCompte(lu.livraison, k.ref || 'principal');
  let expedition = '';
  if (livC.mode !== 'geree') {
    const pols = k.client && typeof k.client.politiquesExpedition === 'function' ? await k.client.politiquesExpedition() : null;
    const la = livraisonAuto(livC, pols);
    if (!la.ok || la.mode !== 'politique' || !la.politique) { await saute('vinted', '', '', la.raison || 'livraison-politique'); return; }
    expedition = la.politique;
  }
  const memoire = lireMemoireAgent(lu.agent), corr = lireCorrespondances(lu.corr), reponses = lireReponses(lu.reponses);
  // Les questions qui attendent encore : une catégorie RÉPONDUE, ou une annonce qui n'est plus en ligne, sort de la liste.
  const present = new Set(lu.comptes.flatMap((c) => (c.res ? [...(c.res.enLigne || []), ...(c.res.aConfirmer || [])] : []).map((x) => String(x && x.id))));
  const attente = new Map(Object.entries(vveNormal(vve).questions));
  for (const [id, q] of [...attente]) {
    const restent = [id, ...q.autres].filter((i) => present.has(i));
    // (2 janv. 2027) Une ancienne question de catégorie qui portait des propositions n'attend plus : VRM prend la plus proche.
    const repondue = q.champ === 'categorie' ? !!(q.candidats.length || (q.catalogId && corr.cat[q.catalogId] && corr.cat[q.catalogId].ebay))
      : !!q.ebay && q.manquants.length > 0 && q.manquants.every((n) => { const k = q.cles[n]; const c = reponses.asp[q.ebay.id] || {}; return !!((reponses.art[id] || {})[n] || (k && (c[plat(n)] || {})[k])); });
    if (!restent.length || repondue) { attente.delete(id); if (!(await noter((c) => { const x = { ...((c.vve && c.vve.questions) || {}) }; delete x[id]; c.vve = { ...(c.vve || {}), questions: x }; }))) return; }
  }
  const luDe = new Map(lu.comptes.map((c) => [String(c.uid), c.res && c.res.lu]));
  for (const cand of ch.candidats) {
    if (reste <= 0 || !peut('vinted')) break;
    const { id, num, item } = cand;
    if (h.bilan && cand.stock) h.bilan.stockAttente = Math.max(0, (h.bilan.stockAttente || 0) - 1);
    const surEbayParLien = lu.lien ? lu.lien.ebayDe(id).length > 0 : false;
    if (presEbay.has(num) || surEbayParLien) {
      // Déjà sur eBay (SKU VRM-{n°}) : laissée telle quelle, et jamais publiée seule ensuite.
      if (!(await noter((c, j) => { c.vve = { ...(c.vve || {}), faits: { ...((c.vve && c.vve.faits) || {}), [id]: { num, etat: 'deja', at: t } } }; j({ at: t, moteur: 'vinted', vinted: id, num, etat: 'saute', raison: 'deja-sur-ebay' }); }))) return;
      continue;
    }
    const vd = venduDepuis(ventes, num, luDe.get(String(cand.uid)));
    if (vd !== false) { await saute('vinted', id, num, vd === undefined ? 'ventes-pas-sues' : 'vendue-depuis'); continue; }
    const px = prixPourEbay({ prix: item.price, pct: R.vinted.pct, planchers: k.planchers, num, maintenant: t, choix: k.choixPrix || null, prixRefs: lu.prixRefs, cleRef: 'vinted:' + String(id) });   // (22 déc.) SON choix de prix eBay
    if (!px.ok) { await saute('vinted', id, num, px.raison, { plancherC: px.plancherC }); continue; }
    const det = obj(details[id]) || null;
    if (!det || !String(det.description || '').trim()) { await saute('vinted', id, num, 'description-pas-lue'); continue; }
    const codes = { ...(obj(det.codes) || {}) };
    if (codes.catalog_id == null && item.catalog_id != null) codes.catalog_id = item.catalog_id;
    const fiche = ficheArticle({ cle: 'vinted:' + id, numero: num, prix: px.prixC / 100,
      annonces: [{ site: 'vinted', id, etat: 'enligne', titre: item.title || '', marque: item.brand_title || (typeof item.brand === 'string' ? item.brand : ''), taille: item.size_title || (typeof item.size === 'string' ? item.size : ''), condition: item.status || '', photo: photoDe(item) }] },
    { vinted: { [id]: { ...det, codes } } }, memoire);
    // (1er janv. 2027, v22-vers-ebay) TOUTE catégorie que Vinted connaît passe : le chemin de la catégorie dit quoi chercher chez eBay.
    const idCat = codes.catalog_id == null ? '' : String(codes.catalog_id);
    const chemin = String((await lu.chemin(idCat)) || det.chemin || '');
    let plan = planEbay(fiche, memoire, { corr: lu.corr }, { catalogId: idCat, chemin });
    const titreV = String(item.title || '').slice(0, 80);
    const qCat = plan.etat !== 'refus' && (plan.questions || []).find((q) => q.champ === 'categorieEbay');
    // Une question déjà posée ATTEND sa réponse : aucune nouvelle lecture chez eBay à chaque passage. UNE question par catégorie
    // Vinted : les autres annonces de cette catégorie s'y ajoutent, et sa réponse (`vrm_correspondances`) les fait toutes partir.
    const memeCat = qCat && plan.catalogId ? [...attente].find(([, q]) => q.champ === 'categorie' && q.catalogId === plan.catalogId) : null;
    const qAvant = attente.get(id);
    if (memeCat && memeCat[0] !== id && !memeCat[1].autres.includes(id)) {
      const q = { ...memeCat[1], autres: [...memeCat[1].autres, id] }; attente.set(memeCat[0], q);
      if (!(await noter((c) => { c.vve = { ...(c.vve || {}), questions: { ...((c.vve && c.vve.questions) || {}), [memeCat[0]]: q } }; }))) return;
    }
    if (memeCat || (qAvant && (qAvant.champ === 'aspect' || qCat))) { await saute('vinted', id, num, 'question-en-attente'); continue; }
    let proche = null;
    if (qCat) {
      tente('vinted');
      const autres = (plan.questions || []).filter((q) => q !== qCat && q.bloque);
      if (autres.length) { await saute('vinted', id, num, 'a-completer'); continue; }
      // Accord des deux avis (la catégorie Vinted, le titre) ⇒ sûre ; deux catégories de la même famille ⇒ la plus proche, dite au
      // journal ; familles différentes, ou un avis muet ⇒ UNE question, l'annonce attend (src/ebay/versEbay.js `jugerCategories`).
      const chercher = k.client && typeof k.client.suggestions === 'function' ? (q) => k.client.suggestions(q) : async () => null;
      const t0 = await trouverCategorieEbay({ catalogId: plan.catalogId, chemin: plan.chemin, titre: titreV, chercher,
        ...(typeof k.iaCategorie === 'function' ? { second: (regle) => k.iaCategorie({ titre: titreV, chemin: plan.chemin || '', regle }) } : {}) });
      if (t0.etat === 'passu') { await saute('vinted', id, num, 'categorie-pas-lue'); continue; }
      // (2 janv. 2027, Julien : « Ça me demande de trouver la catégorie. Donc ce n'est pas à moi de faire ça. ») Familles différentes : la
      // mieux notée de celles qu'eBay propose est prise, dite « à vérifier » au journal (un toucher la change). Une des deux lectures a
      // manqué : rien n'est décidé, le passage suivant relit. Seul « eBay n'a aucune catégorie à proposer » reste une question.
      const devinee = t0.etat === 'question' && !!t0.choix;
      if (devinee && t0.incomplet) { await saute('vinted', id, num, 'categorie-pas-lue'); continue; }
      if (t0.etat !== 'exact' && t0.etat !== 'proche' && !devinee) {
        const q = { num, champ: 'categorie', titre: titreV, catalogId: plan.catalogId, chemin: plan.chemin, autres: [], candidats: [t0.choix, ...t0.candidats].filter(Boolean).slice(0, 3) };
        attente.set(id, { ...q, cles: {}, manquants: [] });
        await noterQuestion(noter, id, q, t);
        await saute('vinted', id, num, 'question-categorie'); continue;
      }
      if (t0.etat === 'proche' || devinee) proche = { id: t0.choix.id, nom: t0.choix.nom };
      plan = { ...plan, valeurs: { ...plan.valeurs, categorie: t0.choix }, origine: { ...(plan.origine || {}), categorie: devinee ? 'proche' : t0.etat }, questions: (plan.questions || []).filter((q) => q !== qCat), etat: 'pret' };
    }
    const env = plan.etat === 'pret' ? envoiEbay(fiche, plan) : null;
    if (!env || !env.categorie || !/^\d{1,9}$/.test(String(env.categorie.id || ''))) {
      await saute('vinted', id, num, plan.etat === 'refus' && plan.refus ? 'agent-' + plan.refus.code : 'a-completer'); continue;
    }
    const photosV = (env.p.photos || []).filter((u) => /^https:\/\//.test(String(u)));
    if (!photosV.length) { await saute('vinted', id, num, 'sans-photo'); continue; }
    // (27 déc.) Vinted en annonce plus que VRM n'en a lu : elle ATTEND, jamais une annonce à 1 photo sur 14.
    if (photosAnnonce({ page: photosV, attendu: item.nPhotos }).complete === false) { await saute('vinted', id, num, 'photos-pas-lues'); continue; }
    // (22 déc., lot ebay-poli) LES CARACTÉRISTIQUES OBLIGATOIRES de CETTE catégorie, lues chez eBay, remplies depuis la fiche.
    // Pas lues ⇒ rien ne part (pas su) ; une obligatoire sans fait ⇒ UNE question, l'annonce attend.
    const brutAsp = k.client && typeof k.client.aspects === 'function' ? await k.client.aspects(env.categorie.id) : null;
    if (!brutAsp) { await saute('vinted', id, num, 'aspects-pas-lus'); continue; }
    const faits = { marque: env.p.marque, taille: env.p.taille, couleur: env.p.couleur, couleurs: env.p.couleurs, matiere: env.p.matiere || det.matiere || '', genre: (fiche.champs && fiche.champs.genre && fiche.champs.genre.v) || '' };
    const ax = completerAspects(lireAspects(brutAsp), { faits, chemin: plan.chemin, categorie: env.categorie.id, memoire: lu.reponses, articles: reponses.art[id] });
    if (ax.questions.length) {
      const noms = ax.questions.map((x) => x.nom);
      await noterQuestion(noter, id, { num, champ: 'aspect', titre: titreV, manquants: noms, ebay: { id: env.categorie.id, nom: env.categorie.nom }, cles: Object.fromEntries(noms.map((n) => [n, cleReponse(n, faits)])) }, t);
      await saute('vinted', id, num, 'question-aspect'); continue;
    }
    const aspects = ax.aspects;
    // L'état : un de ceux que CETTE catégorie accepte, jamais meilleur que le vrai (liste pas lue ⇒ l'état général, eBay vérifie).
    const et = etatPourCategorie((fiche.champs.etat && fiche.champs.etat.v) || '', k.client && typeof k.client.etats === 'function' ? await k.client.etats(env.categorie.id) : null);
    if (!et) { await saute('vinted', id, num, 'etat-pas-accepte'); continue; }
    // (22 déc., lot ebay-poli) LES PHOTOS : une COPIE marquée de chaque photo Vinted, envoyée chez eBay, dans l'ordre. Une
    // seule ratée ⇒ rien ne part ; jamais l'adresse Vinted d'origine en repli.
    const fv = obj(lu.fiches[id]) || {};
    const cm = await copiesMarqueesEbay({ photos: photosV, num, cle: lu.cleMarque, marqueId: fv.marqueId, lire: typeof k.lirePhoto === 'function' ? k.lirePhoto : lecteurPhotos(k.fetcher),
      televerser: k.client && typeof k.client.televerser === 'function' ? k.client.televerser : null });
    if (!cm.ok) { await saute('vinted', id, num, cm.raison); continue; }
    const photos = cm.urls;
    const op = optionsVve(lu.defaut, k.compte, env.categorie.id, px.prixC, expedition);
    if (op.err) { await saute('vinted', id, num, 'parametres'); continue; }
    const it = { title: env.p.title, description: env.p.desc, categoryId: String(env.categorie.id), conditionId: et.id, prixC: px.prixC, sku: 'VRM-' + num, photos, aspects };
    tente('vinted');
    const v = await k.client.trading('VerifyAddFixedPriceItem', itemXmlVve(it, k.marche, op.options, ''));
    if (!v.ok) {
      if (v.refus) {
        // eBay refuserait : dit, et jamais retenté seul (il complète la fiche, puis la publie d'un clic).
        if (!(await noter((c, j) => { c.vve = { ...(c.vve || {}), faits: { ...((c.vve && c.vve.faits) || {}), [id]: { num, etat: 'refuse', at: t, raison: v.err || 'refus' } } }; j({ at: t, moteur: 'vinted', vinted: id, num, apresC: px.prixC, etat: 'refuse', raison: v.err || 'refus' }); }))) return;
        await fin('vinted', id, num, 'refuse');
      } else await saute('vinted', id, num, 'verification-sans-reponse');
      continue;
    }
    if (R.vinted.gratuitSeul) {
      const frais = fraisVerif(v.xml);
      if (frais == null) { await saute('vinted', id, num, 'frais-pas-sus'); continue; }
      if (frais > 0) { await saute('vinted', id, num, 'frais'); continue; }
    }
    const uuid = typeof k.uuid === 'function' ? k.uuid() : '';
    // MARQUÉ AVANT : une note ratée ⇒ rien ne part (et le passage s'arrête).
    if (!(await noter((c) => { c.vve = { ...(c.vve || {}), faits: { ...((c.vve && c.vve.faits) || {}), [id]: { num, etat: 'en-cours', at: t } } }; }))) return;
    reste--;
    const w = await k.client.trading('AddFixedPriceItem', itemXmlVve(it, k.marche, op.options, uuid), true);
    const itemId = w.ok ? balise(w.xml, 'ItemID') : '';
    let etat = w.ok && ID_ANNONCE.test(itemId) ? 'fait' : w.refus ? 'refuse' : 'incertain';
    let raison = etat === 'refuse' ? (w.err || 'refus') : etat === 'incertain' ? 'sans-reponse' : '';
    // (11 déc., lot ebay-publier) « PUBLIÉE » SEULEMENT RELUE chez eBay : la MÊME annonce (son SKU `VRM-{n°}`) au prix
    // envoyé. Pas relue, ou autre chose ⇒ « à relire » (jamais « publiée » sur la seule réponse de l'ajout).
    if (etat === 'fait') {
      const rl = relueApresAjout(await k.client.trading('GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`), it);
      if (!rl.ok) { etat = 'incertain'; raison = rl.raison; }
    }
    await noter((c, j) => {
      c.vve = { ...(c.vve || {}), faits: { ...((c.vve && c.vve.faits) || {}), [id]: { num, etat, at: t, ...(itemId ? { itemId } : {}), ...(raison ? { raison } : {}) } } };
      j({ at: t, moteur: 'vinted', vinted: id, itemId: itemId || null, num, avantC: px.vintedC, apresC: px.prixC, plancherC: px.plancherC, sku: it.sku, etat, raison, titre: titreRobotVve(titreV, num), marque: cm.marque, ...(proche ? { proche, catalogId: plan.catalogId || '' } : {}) });
      if (c.vve && c.vve.questions && c.vve.questions[id]) { const q = { ...c.vve.questions }; delete q[id]; c.vve = { ...c.vve, questions: q }; }
    });
    await fin('vinted', id, num, etat, raison);
    if (etat !== 'refuse') presEbay.add(num);
  }
}

// (22 déc., lot ebay-poli) UNE question en attente (catégorie pas sûre, caractéristique obligatoire sans fait) : notée une
// fois (la plus récente remplace), jamais « tentée » — la réponse de Julien la fait partir au passage suivant.
async function noterQuestion(noter, id, q, t) {
  return noter((c, j) => {
    const avant = c.vve && c.vve.questions && c.vve.questions[id];
    c.vve = { ...(c.vve || {}), questions: { ...((c.vve && c.vve.questions) || {}), [id]: { ...q, at: t } } };
    if (!avant) j({ at: t, moteur: 'vinted', vinted: id, num: q.num, etat: 'question', raison: q.champ === 'categorie' ? 'question-categorie' : 'question-aspect', titre: q.titre ? titreRobotVve(q.titre, q.num) : undefined });
  });
}
