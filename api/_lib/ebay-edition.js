// api/_lib/ebay-edition.js
// ════════════════════════════════════════════════════════════════════════════
//  eBAY : MODIFIER TOUTE L'ANNONCE, ET PLUSIEURS TAILLES DANS UNE ANNONCE (4 déc. 2026, lot ebay-temps-reel)
// ════════════════════════════════════════════════════════════════════════════
// Julien veut gérer tout eBay dans VRM. Jusqu'ici VRM changeait le prix, le stock, le titre, la description
// (`modifierannonce`) et AJOUTAIT des photos (`ajouterphotos`). Il manquait :
//   1. `edition` (Trading ReviseItem) : remettre les photos dans un autre ordre ou en retirer, changer la
//      catégorie, changer l'état. Les photos ne viennent QUE de l'annonce relue chez eBay (une adresse inconnue
//      ne part jamais : ajouter reste `ajouterphotos`) ; au moins une photo reste.
//   2. `variantesverif` / `variantespublier` (Trading VerifyAddFixedPriceItem / AddFixedPriceItem) : UNE annonce,
//      plusieurs tailles. Chaque taille est UNE paire : son SKU `VRM-{n°}` vient de SON numéro (`skuDe`, la règle
//      de la route) — jamais un SKU tapé, jamais deux tailles sous le même N° (§5 : l'identité, jamais une
//      ressemblance). Chaque SKU est cherché sur TOUS ses comptes eBay avant (`dejaChezEbay`) ;
//   3. `variantesmodifier` (Trading ReviseFixedPriceItem) : changer le prix ou le stock d'une taille, en ajouter
//      une, en retirer une (seulement si elle n'a jamais vendu — sinon stock 0, eBay garde l'historique).
// Les règles d'argent (§2.8, §5 « L'argent sur eBay ») :
//   · le prix ENVOYÉ est le prix TAPÉ, lu strictement (`prixLu`) ; un prix CHANGÉ exige le prix VU (`prixVu`) :
//     relu chez eBay, il doit être celui que l'écran montrait, au centime — sinon rien ne part (409) ; un prix
//     suspect (×10, ÷10, 40 % sous) passe par la garde (`gardePrix`, sa confirmation au centime) ;
//   · AUCUN de ces appels ne porte de bloc livraison (<ShippingDetails>, <ShippingServiceCost>, « FreeShipping ») :
//     la livraison reste gérée par eBay (l'acheteur paie le bordereau). L'audit le vérifie sur chaque corps.
// Chaque écriture : `confirme:true` exigé AVANT tout appel (SON clic) ; l'annonce RELUE avant (elle doit être
// celle que l'écran montrait : sinon 409, rien n'est écrit) et APRÈS (« fait » seulement si eBay le montre).
// ⚠️ NON MESURÉ sur son compte : formes de la documentation officielle (developer.ebay.com/devzone/xml/docs/reference/
// ebay/ReviseItem.html, ReviseFixedPriceItem.html, AddFixedPriceItem.html — VariationsType, VariationType.Delete).
// ════════════════════════════════════════════════════════════════════════════

// ── LIRE (sans dépendance) ──────────────────────────────────────────────────
const dexml = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;|&gt;|&quot;|&apos;|&#39;|&amp;/g, (m) => ({ '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&amp;': '&' })[m]);
const reB = (t, g) => new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, g ? 'g' : '');
const balise = (x, t) => { const m = reB(t).exec(String(x || '')); return m ? dexml(m[1]).trim() : ''; };
const bloc = (x, t) => { const m = reB(t).exec(String(x || '')); return m ? m[1] : ''; };
const tous = (x, t) => [...String(x || '').matchAll(reB(t, true))].map((m) => m[1]);
const attr = (x, t, a) => { const m = new RegExp(`<${t}\\b[^>]*\\b${a}="([^"]*)"`).exec(String(x || '')); return m ? m[1] : ''; };
export const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cents = (n) => Math.round(Number(n) * 100);
const ID = /^\d{1,19}$/;
// Les états d'eBay (ConditionID) qu'une annonce de vêtement ou de chaussures peut porter.
export const ETATS = Object.freeze(['1000', '1500', '1750', '2750', '3000', '4000', '5000', '6000', '7000']);
export const PHOTOS_MAX = 24;
export const VARIANTES_MAX = 60;
const NOMS_VARIATION = /^[\p{L}\p{N} ._'’()-]{1,40}$/u;
const VALEUR = /^[\p{L}\p{N} .,_/'’()+-]{1,50}$/u;

// GetItem ⇒ ce que l'écran d'édition montre. null : illisible.
export function annonceLue(xml) {
  const s = String(xml || '');
  if (!/<Ack>\s*(Success|Warning)\s*<\/Ack>/.test(s)) return null;
  const item = bloc(s, 'Item');
  if (!item) return null;
  const vars = bloc(item, 'Variations');
  const hors = item.replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  const itemId = balise(hors, 'ItemID');
  if (!ID.test(itemId)) return null;
  const photos = tous(bloc(hors, 'PictureDetails'), 'PictureURL').map((u) => dexml(u).trim()).filter(Boolean);
  const nomSet = balise(bloc(vars, 'VariationSpecificsSet'), 'Name');
  const variantes = tous(vars, 'Variation').map((v) => {
    const spec = bloc(v, 'VariationSpecifics');
    const prix = Number(balise(v, 'StartPrice'));
    const total = Number(balise(v, 'Quantity'));
    const vendues = Number(balise(bloc(v, 'SellingStatus'), 'QuantitySold') || 0);
    return { sku: balise(v, 'SKU'), nom: balise(spec, 'Name'), valeur: balise(spec, 'Value'), prix: Number.isFinite(prix) ? prix : null, devise: attr(v, 'StartPrice', 'currencyID'),
      vendues: Number.isInteger(vendues) && vendues >= 0 ? vendues : null, dispo: Number.isInteger(total) && Number.isInteger(vendues) ? total - vendues : null };
  });
  return { itemId, titre: balise(hors, 'Title'), type: balise(hors, 'ListingType'), statut: balise(bloc(hors, 'SellingStatus'), 'ListingStatus'),
    devise: attr(hors, 'StartPrice', 'currencyID') || attr(hors, 'CurrentPrice', 'currencyID') || balise(hors, 'Currency'),
    categoryId: balise(bloc(hors, 'PrimaryCategory'), 'CategoryID'), conditionId: balise(hors, 'ConditionID'), photos, sku: balise(hors, 'SKU'),
    variantes: vars ? variantes : null, nomVariation: nomSet || (variantes[0] && variantes[0].nom) || '' };
}

// ── 1. L'ÉDITION : PHOTOS, CATÉGORIE, ÉTAT ──────────────────────────────────
// Le corps <Item> de ReviseItem : ce qui CHANGE seulement. Jamais un prix, jamais une livraison.
export function xmlEdition({ itemId, photos, categoryId, conditionId }) {
  let x = `<Item><ItemID>${esc(itemId)}</ItemID>`;
  if (photos) x += `<PictureDetails>${photos.map((u) => `<PictureURL>${esc(u)}</PictureURL>`).join('')}</PictureDetails>`;
  if (categoryId) x += `<PrimaryCategory><CategoryID>${esc(categoryId)}</CategoryID></PrimaryCategory>`;
  if (conditionId) x += `<ConditionID>${esc(conditionId)}</ConditionID>`;
  return x + '</Item>';
}
const memes = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]);
// Ce que demande l'écran, jugé contre l'annonce relue. `{ok, changes}` · `{ok:false, status, reason, error}`.
export function jugerEdition(b, a) {
  const non = (status, reason, error) => ({ ok: false, status, reason, error });
  const veut = {};
  if (b.photos != null) {
    if (!Array.isArray(b.photos) || !b.photos.length || b.photos.length > PHOTOS_MAX || b.photos.some((u) => typeof u !== 'string')) return non(400, 'photos', 'Garde au moins une photo (24 au plus) — rien n\'a été envoyé à eBay.');
    if (new Set(b.photos).size !== b.photos.length) return non(400, 'photos', 'Une photo est en double — rien n\'a été envoyé à eBay.');
    veut.photos = b.photos;
  }
  if (b.categoryId != null && b.categoryId !== '') { if (!/^\d{1,10}$/.test(String(b.categoryId))) return non(400, 'categorie', 'Catégorie eBay illisible — rien n\'a été envoyé.'); veut.categoryId = String(b.categoryId); }
  if (b.conditionId != null && b.conditionId !== '') { if (!ETATS.includes(String(b.conditionId))) return non(400, 'etat', 'État inconnu d\'eBay — rien n\'a été envoyé.'); veut.conditionId = String(b.conditionId); }
  if (!a) return non(503, 'pas-su', 'eBay n\'a pas rendu l\'annonce — rien n\'a été changé.');
  // L'annonce doit être CELLE que l'écran montrait.
  const at = b.attendu && typeof b.attendu === 'object' ? b.attendu : null;
  if (!at || !memes(at.photos, a.photos) || String(at.categoryId || '') !== a.categoryId || String(at.conditionId || '') !== a.conditionId) return non(409, 'change', 'L\'annonce a changé sur eBay depuis que tu l\'as ouverte — recharge-la. Rien n\'a été envoyé.');
  if (veut.photos && veut.photos.some((u) => !a.photos.includes(u))) return non(400, 'photos', 'Une photo ne vient pas de cette annonce — pour en ajouter, utilise « Ajouter des photos ». Rien n\'a été envoyé.');
  const changes = {};
  if (veut.photos && !memes(veut.photos, a.photos)) changes.photos = veut.photos;
  if (veut.categoryId && veut.categoryId !== a.categoryId) changes.categoryId = veut.categoryId;
  if (veut.conditionId && veut.conditionId !== a.conditionId) changes.conditionId = veut.conditionId;
  if (!Object.keys(changes).length) return non(400, 'rien', 'Rien n\'a changé.');
  return { ok: true, changes };
}

// ── 2. LES TAILLES (Variations) ─────────────────────────────────────────────
// Le bloc <Variations>. `variantes` : [{ sku, valeur, prix (nombre), quantite (total, vendues comprises), supprimer }].
// `valeurs` : l'ensemble des valeurs de l'annonce (VariationSpecificsSet).
export function xmlVariations({ nom, valeurs, variantes, devise }) {
  const spec = (v) => `<VariationSpecifics><NameValueList><Name>${esc(nom)}</Name><Value>${esc(v)}</Value></NameValueList></VariationSpecifics>`;
  const set = `<VariationSpecificsSet><NameValueList><Name>${esc(nom)}</Name>${valeurs.map((v) => `<Value>${esc(v)}</Value>`).join('')}</NameValueList></VariationSpecificsSet>`;
  const un = (v) => v.supprimer
    ? `<Variation><Delete>true</Delete><SKU>${esc(v.sku)}</SKU>${spec(v.valeur)}</Variation>`
    : `<Variation><SKU>${esc(v.sku)}</SKU><StartPrice currencyID="${esc(devise)}">${Number(v.prix).toFixed(2)}</StartPrice><Quantity>${parseInt(v.quantite, 10)}</Quantity>${spec(v.valeur)}</Variation>`;
  return `<Variations>${set}${variantes.map(un).join('')}</Variations>`;
}
// Les tailles d'une NOUVELLE annonce, relues une à une. `{ok, nom, variantes}` · `{ok:false, …}`.
export function variantesNeuves(b, { skuDe, prixLu }) {
  const non = (error, reason = 'variantes') => ({ ok: false, status: 400, reason, error });
  const nom = String(b.nomVariation || '').trim();
  if (!NOMS_VARIATION.test(nom)) return non('Le nom de la variation (par exemple « Pointure ») manque — rien n\'a été envoyé.');
  const l = Array.isArray(b.variantes) ? b.variantes : [];
  if (l.length < 2 || l.length > VARIANTES_MAX) return non(`De 2 à ${VARIANTES_MAX} tailles dans une annonce — rien n'a été envoyé.`);
  const out = [], skus = new Set(), vals = new Set();
  for (const x of l) {
    const u = uneVariante(x, { skuDe, prixLu });
    if (!u.ok) return u;
    const { sku, valeur } = u.v;
    if (skus.has(sku)) return non(`Deux tailles sous le même numéro (${sku}) : une taille est une paire — rien n'a été envoyé.`, 'numero');
    if (vals.has(valeur.toLowerCase())) return non(`La taille « ${valeur} » est en double — rien n'a été envoyé.`);
    skus.add(sku); vals.add(valeur.toLowerCase());
    out.push(u.v);
  }
  return { ok: true, nom, variantes: out };
}
// UNE taille : `{ok, v:{sku, valeur, prix, quantite}}` · `{ok:false, …}`.
export function uneVariante(v, { skuDe, prixLu }) {
  const non = (error, reason = 'variantes') => ({ ok: false, status: 400, reason, error });
  if (!v || typeof v !== 'object') return non('Une taille est mal formée — rien n\'a été envoyé.');
  if (v.sku != null) return non('Le SKU d\'une taille vient de SON numéro, jamais d\'un champ — rien n\'a été envoyé.', 'numero');
  const sku = skuDe(v.numero);
  if (!sku) return non('Chaque taille est une paire : son numéro manque ou est illisible — rien n\'a été envoyé.', 'numero');
  const valeur = String(v.valeur == null ? '' : v.valeur).trim();
  if (!VALEUR.test(valeur)) return non('Une taille est vide ou illisible — rien n\'a été envoyé.');
  const prix = prixLu(v.prix);
  if (prix == null) return non('Un prix en euros, par exemple 74 ou 74,50 — rien n\'a été envoyé à eBay.', 'prix');
  const q = v.quantite == null || v.quantite === '' ? 1 : Number(v.quantite);
  if (!Number.isInteger(q) || q < 1 || q > 99) return non('Le stock d\'une taille : un nombre entier de 1 à 99 — rien n\'a été envoyé.', 'quantite');
  return { ok: true, v: { sku, valeur, prix, quantite: q } };
}
// Le <Item> d'une annonce SIMPLE (fait par `itemXml` de la route : mêmes réglages, même livraison gérée par eBay)
// devient une annonce À TAILLES : plus de SKU, de prix ni de stock au niveau de l'annonce, plus la caractéristique
// qui varie dans <ItemSpecifics> (eBay la refuse aux deux endroits), puis le bloc <Variations>.
export function enVariantes(itemXmlSimple, { nom, variantes, devise }) {
  let x = String(itemXmlSimple || '');
  if (!/^<Item>[\s\S]*<\/Item>$/.test(x)) return null;
  x = x.replace(/<SKU>[\s\S]*?<\/SKU>/g, '').replace(/<StartPrice\b[^>]*>[\s\S]*?<\/StartPrice>/g, '').replace(/<Quantity>[\s\S]*?<\/Quantity>/g, '');
  const n = nom.toLowerCase();
  x = x.replace(/<NameValueList><Name>([\s\S]*?)<\/Name>[\s\S]*?<\/NameValueList>/g, (m, k) => (dexml(k).trim().toLowerCase() === n ? '' : m)).replace(/<ItemSpecifics><\/ItemSpecifics>/g, '');
  if (/<ListingType>(?!FixedPriceItem<)/.test(x)) return null;
  return x.replace(/<\/Item>$/, xmlVariations({ nom, valeurs: variantes.map((v) => v.valeur), variantes, devise }) + '</Item>');
}
// Les changements d'une annonce À TAILLES EXISTANTE, jugés contre l'annonce relue.
// b.changements : [{ sku, prix?, prixVu?, quantite?, supprimer? }] — `sku` doit être celui d'eBay (relu) ;
// b.ajouts      : [{ numero, valeur, prix, quantite? }].
export function jugerVariantes(b, a, { skuDe, prixLu, gardePrix }) {
  const non = (status, reason, error, plus) => ({ ok: false, status, reason, error, ...(plus || {}) });
  if (!a) return non(503, 'pas-su', 'eBay n\'a pas rendu l\'annonce — rien n\'a été changé.');
  if (!Array.isArray(a.variantes) || !a.variantes.length) return non(409, 'sans-tailles', 'Cette annonce n\'a pas de tailles — rien n\'a été envoyé.');
  if (!a.nomVariation || a.variantes.some((v) => v.nom && v.nom !== a.nomVariation)) return non(409, 'tailles-multiples', 'Cette annonce varie sur plusieurs critères : modifie-la sur eBay. Rien n\'a été envoyé.');
  const devise = a.devise || (a.variantes[0] && a.variantes[0].devise) || '';
  if (!/^[A-Z]{3}$/.test(devise)) return non(502, 'devise', 'La devise de cette annonce n\'a pas pu être vérifiée — rien n\'a été envoyé.');
  const parSku = new Map(a.variantes.map((v) => [v.sku, v]));
  const sortie = new Map();
  for (const c of Array.isArray(b.changements) ? b.changements : []) {
    const v = c && parSku.get(String(c.sku || ''));
    if (!v || !v.sku) return non(409, 'change', 'Une taille n\'est plus sur l\'annonce eBay — recharge-la. Rien n\'a été envoyé.');
    if (sortie.has(v.sku)) return non(400, 'double', 'Une taille est modifiée deux fois — rien n\'a été envoyé.');
    if (v.prix == null || !Number.isInteger(v.vendues) || !Number.isInteger(v.dispo)) return non(502, 'pas-su', 'eBay n\'a pas rendu le prix ou le stock d\'une taille — rien n\'a été envoyé.');
    const neuf = { sku: v.sku, valeur: v.valeur, prix: v.prix, quantite: v.vendues + v.dispo };
    if (c.supprimer === true) {
      if (v.vendues > 0) return non(409, 'deja-vendue', `La taille « ${v.valeur} » a déjà vendu : eBay garde son historique. Mets son stock à 0. Rien n'a été envoyé.`);
      sortie.set(v.sku, { ...neuf, supprimer: true }); continue;
    }
    if (c.prix != null && c.prix !== '') {
      const px = prixLu(c.prix);
      if (px == null) return non(400, 'prix', 'Un prix en euros, par exemple 74 ou 74,50 — rien n\'a été envoyé à eBay.');
      const vu = prixLu(c.prixVu);
      if (vu == null) return non(400, 'prix-vu', 'Le prix que tu as vu manque — recharge l\'annonce. Rien n\'a été envoyé.');
      if (cents(vu) !== cents(v.prix)) return non(409, 'prix-change', `Le prix de la taille « ${v.valeur} » a changé sur eBay — recharge l'annonce. Rien n'a été envoyé.`, { prixActuel: v.prix });
      const gp = gardePrix ? gardePrix({ prixC: cents(px), actuelC: cents(v.prix), confirmeC: Number.isInteger(c.gardeConfirmeC) ? c.gardeConfirmeC : null }) : { ok: true };
      if (!gp.ok) return non(409, 'garde-prix', 'Ce prix est inhabituel : confirme-le pour qu\'il parte. Rien n\'a été envoyé.', { garde: gp, sku: v.sku });
      neuf.prix = px;
    }
    if (c.quantite != null && c.quantite !== '') {
      const q = Number(c.quantite);
      if (!Number.isInteger(q) || q < 0 || q > 99) return non(400, 'quantite', 'Le stock : un nombre entier de 0 à 99 — rien n\'a été envoyé.');
      neuf.quantite = v.vendues + q;
    }
    if (neuf.prix === v.prix && neuf.quantite === v.vendues + v.dispo) continue;
    sortie.set(v.sku, neuf);
  }
  const valeursLues = new Set(a.variantes.map((v) => v.valeur.toLowerCase()));
  const ajouts = [];
  for (const x of Array.isArray(b.ajouts) ? b.ajouts : []) {
    const u = uneVariante(x, { skuDe, prixLu });
    if (!u.ok) return u;
    const v = u.v;
    if (parSku.has(v.sku) || ajouts.some((y) => y.sku === v.sku)) return non(409, 'numero', `Le numéro ${v.sku} est déjà une taille de cette annonce — rien n'a été envoyé.`);
    if (valeursLues.has(v.valeur.toLowerCase()) || ajouts.some((y) => y.valeur.toLowerCase() === v.valeur.toLowerCase())) return non(409, 'double', `La taille « ${v.valeur} » est déjà sur l'annonce — rien n'a été envoyé.`);
    ajouts.push(v);
  }
  if (!sortie.size && !ajouts.length) return non(400, 'rien', 'Rien n\'a changé.');
  const variantes = [...sortie.values(), ...ajouts];
  const valeurs = [...a.variantes.map((v) => v.valeur), ...ajouts.map((v) => v.valeur)];
  return { ok: true, devise, nom: a.nomVariation, variantes, ajouts, valeurs, xml: `<Item><ItemID>${esc(a.itemId)}</ItemID>${xmlVariations({ nom: a.nomVariation, valeurs, variantes, devise })}</Item>` };
}

// ── 3. LA FABRIQUE (dépendances injectées par api/ebay.js ; le banc sert un faux eBay) ─────────────────
//   jeton(ctx) → {ok, token, status, reason, error}
//   tradingCall(token, appel, inner) → {ok, ack, status, err, xml}
//   skuDe(numero), prixLu(v), gardePrix({prixC, actuelC, confirmeC})
//   construireItem(item, ctx) → {xml} (le <Item> SIMPLE, fait par itemXml après prixEtPort + avecSku) · {err, reason, status}
//   dejaChezEbay(ctx, token, sku) → null (absente partout) · {status, body} (refus, ou « pas su »)
//   numerotation(b, ctx) → null · {status, body}
//   devise() → la devise du marché du compte
export function creerEditionEbay({ jeton, tradingCall, skuDe, prixLu, gardePrix, construireItem, dejaChezEbay, numerotation = async () => null, devise = () => 'EUR' }) {
  const rep = (status, body) => ({ status, body });
  const refus = (j) => rep(j.status, { ok: false, reason: j.reason, error: j.error, ...(j.prixActuel != null ? { prixActuel: j.prixActuel } : {}), ...(j.garde ? { garde: j.garde, sku: j.sku } : {}) });
  const tok = async (ctx) => { const a = await jeton(ctx); return a && a.ok && a.token ? a : { ko: rep((a && a.status) || 502, { ok: false, reason: (a && a.reason) || 'jeton', error: (a && a.error) || 'Compte eBay indisponible.' }) }; };
  const lire = async (token, itemId) => { const r = await tradingCall(token, 'GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`); return r && r.ok ? annonceLue(r.xml) : null; };
  const ecrire = async (token, appel, inner) => {
    const r = await tradingCall(token, appel, inner);
    if (!r || !r.ack) return { incertain: true };
    if (!r.ok) return { refus: String(r.err || 'eBay a refusé.').slice(0, 300), erreurs: r.erreurs || [] };
    return { ok: true, xml: r.xml, avertissements: r.avertissements || [] };
  };
  const issue = (w) => (w.incertain ? rep(504, { ok: false, reason: 'incertain', error: 'eBay n\'a pas répondu clairement — je ne sais pas si l\'annonce a changé. Regarde-la sur eBay avant de recommencer.' }) : rep(422, { ok: false, reason: 'refus', error: w.refus, erreurs: w.erreurs }));

  // LECTURE : l'annonce telle qu'eBay la montre (photos, catégorie, état, tailles).
  async function lireAnnonce(b, ctx) {
    const itemId = String(b.itemId || '');
    if (!ID.test(itemId)) return rep(400, { ok: false, error: 'Annonce invalide.' });
    const a = await tok(ctx); if (a.ko) return a.ko;
    const an = await lire(a.token, itemId);
    return an ? rep(200, { ok: true, annonce: an, etats: ETATS }) : rep(503, { ok: false, reason: 'pas-su', error: 'eBay n\'a pas rendu l\'annonce.' });
  }

  async function edition(b, ctx) {
    if (b.confirme !== true) return rep(400, { ok: false, reason: 'confirmation', error: 'Confirme la modification — rien n\'a été envoyé à eBay.' });
    const itemId = String(b.itemId || '');
    if (!ID.test(itemId)) return rep(400, { ok: false, error: 'Annonce invalide.' });
    const a = await tok(ctx); if (a.ko) return a.ko;
    const avant = await lire(a.token, itemId);
    const j = jugerEdition(b, avant);
    if (!j.ok) return refus(j);
    const w = await ecrire(a.token, 'ReviseItem', xmlEdition({ itemId, ...j.changes }));
    if (!w.ok) return issue(w);
    const apres = await lire(a.token, itemId);
    if (!apres) return rep(200, { ok: true, relu: null, avertissements: w.avertissements });
    const vu = (!j.changes.photos || memes(apres.photos, j.changes.photos)) && (!j.changes.categoryId || apres.categoryId === j.changes.categoryId) && (!j.changes.conditionId || apres.conditionId === j.changes.conditionId);
    return vu ? rep(200, { ok: true, relu: true, annonce: apres, avertissements: w.avertissements }) : rep(409, { ok: false, reason: 'pas-relu', error: 'eBay a répondu, mais l\'annonce relue ne montre pas le changement — regarde-la sur eBay.', annonce: apres });
  }

  // Une NOUVELLE annonce à tailles. `verifier:true` ⇒ à blanc (VerifyAddFixedPriceItem), sinon `confirme:true` exigé.
  async function publierVariantes(b, ctx, verifier) {
    if (!verifier && b.confirme !== true) return rep(400, { ok: false, reason: 'confirmation', error: 'Publication non confirmée — rien n\'a été publié.' });
    const v = variantesNeuves(b, { skuDe, prixLu });
    if (!v.ok) return refus(v);
    const item = b.item && typeof b.item === 'object' ? b.item : null;
    if (!item || !item.title || !item.categoryId) return rep(400, { ok: false, error: 'Titre et catégorie requis — rien n\'a été envoyé.' });
    if (item.numero != null && item.numero !== '') return rep(400, { ok: false, reason: 'numero', error: 'Une annonce à tailles porte un numéro PAR taille, pas un pour l\'annonce — rien n\'a été envoyé.' });
    const nr = await numerotation(b, ctx); if (nr) return nr;
    // Le prix de l'annonce simple n'est qu'un gabarit (retiré par `enVariantes`) : le plus bas des prix tapés.
    const base = await construireItem({ ...item, numero: undefined, sku: undefined, price: Math.min(...v.variantes.map((x) => x.prix)).toFixed(2), quantity: 1 }, ctx);
    if (!base || base.err) return rep((base && base.status) || 400, { ok: false, reason: (base && base.reason) || 'item', error: (base && base.err) || 'Annonce illisible — rien n\'a été envoyé.' });
    const xml = enVariantes(base.xml, { nom: v.nom, variantes: v.variantes, devise: devise() });
    if (!xml) return rep(400, { ok: false, reason: 'format', error: 'Une annonce à tailles est à prix fixe (pas une enchère) — rien n\'a été envoyé.' });
    const a = await tok(ctx); if (a.ko) return a.ko;
    for (const x of v.variantes) { const d = await dejaChezEbay(ctx, a.token, x.sku); if (d) return d; }
    const w = await ecrire(a.token, verifier ? 'VerifyAddFixedPriceItem' : 'AddFixedPriceItem', xml);
    if (!w.ok) return issue(w);
    return rep(200, { ok: true, verifie: !!verifier, itemId: verifier ? null : balise(w.xml, 'ItemID') || null, skus: v.variantes.map((x) => x.sku), avertissements: w.avertissements });
  }

  async function modifierVariantes(b, ctx) {
    if (b.confirme !== true) return rep(400, { ok: false, reason: 'confirmation', error: 'Confirme la modification — rien n\'a été envoyé à eBay.' });
    const itemId = String(b.itemId || '');
    if (!ID.test(itemId)) return rep(400, { ok: false, error: 'Annonce invalide.' });
    const a = await tok(ctx); if (a.ko) return a.ko;
    const avant = await lire(a.token, itemId);
    const j = jugerVariantes(b, avant, { skuDe, prixLu, gardePrix });
    if (!j.ok) return refus(j);
    if (j.ajouts.length) { const nr = await numerotation(b, ctx); if (nr) return nr; }
    for (const x of j.ajouts) { const d = await dejaChezEbay(ctx, a.token, x.sku); if (d) return d; }
    const w = await ecrire(a.token, 'ReviseFixedPriceItem', j.xml);
    if (!w.ok) return issue(w);
    const apres = await lire(a.token, itemId);
    if (!apres || !Array.isArray(apres.variantes)) return rep(200, { ok: true, relu: null, avertissements: w.avertissements });
    const lu = new Map(apres.variantes.map((x) => [x.sku, x]));
    const vu = j.variantes.every((x) => (x.supprimer ? !lu.has(x.sku) : lu.has(x.sku) && cents(lu.get(x.sku).prix) === cents(x.prix) && lu.get(x.sku).vendues + lu.get(x.sku).dispo === x.quantite));
    return vu ? rep(200, { ok: true, relu: true, annonce: apres, avertissements: w.avertissements }) : rep(409, { ok: false, reason: 'pas-relu', error: 'eBay a répondu, mais les tailles relues ne montrent pas tout le changement — regarde l\'annonce sur eBay.', annonce: apres });
  }

  return { lireAnnonce, edition, publierVariantes, modifierVariantes };
}
