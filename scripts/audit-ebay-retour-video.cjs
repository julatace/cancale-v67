// AUDIT : eBay — le RETOUR CONTRÔLÉ à l'arrivée et la VIDÉO dans l'annonce (9 déc., lot ebay-retour-video).
// La VRAIE route `api/ebay.js` (§4.10) est EXÉCUTÉE contre un FAUX eBay (Post-Order v2, API Media
// `apim.ebay.com/commerce/media/v1_beta`, Trading GetItem / ReviseItem) aux formes de la documentation.
// Aucun appel réel, données inventées.
//   node scripts/audit-ebay-retour-video.cjs            (le dépôt)
//   node scripts/audit-ebay-retour-video.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-retour-video.cjs --avant    (l'arbre d'avant le lot doit rougir)
// On exige :
//   R. `retourcontrole` (lecture) : la retenue dite par SITE puis par COMPTE (options lues chez eBay) ;
//      le SKU de l'annonce (l'identité vers la fiche) ; les photos d'eBay seulement ;
//   P. `rembourserpartiel` : AUCUN remboursement sans SA confirmation (vérifiée avant le jeton) ; la
//      retenue vient de SA saisie, jamais calculée seule (absente ⇒ rien) ; plafond 50 % ; site et compte
//      relus ; montant vu = montant d'eBay ; le montant confirmé = prévu − SA retenue ; 5xx ⇒ incertain ;
//      déjà remboursé ⇒ rien ne repart ; journalisé ;
//   V. vidéo : `videocreer` (confirmation, format / poids / durée jugés AVANT tout appel, classification
//      ITEM, id lu dans Location), `videomorceau` (Content-Range exact), `videostatut` (inconnu ⇒
//      illisible), `videorattacher` (LIVE relu avant, pas de variantes, RELU après : sinon « pas relu »),
//      aucune livraison touchée (§2.8) ;
//   U. l'écran : la retenue part VIDE, et `rembourserpartiel` ne part qu'après `confirm` (src/ebay/ControleRetourEbay.jsx).
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const AVANT_LOT = 'b0342d6b3';
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;
const RID = '5000777', ITEM = '110000000042', VID = 'v_abc12345';

let ROWS = {}, ECRITS = [], APPELS = [], EB = {};
const remettre = (site = 'FR') => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', type: 'particulier', typeLuLe: MAINTENANT, site, ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
  };
  ECRITS = []; APPELS = [];
  EB = { options: null, prevu: '80.00', devise: 'EUR', rembourse: null, etat: 'ITEM_DELIVERED', refund: 200, statutVideo: 'LIVE', applique: true, variantes: false, video: '', creation: 201 };
};
const json = (o, st = 200, h = {}) => new Response(o === undefined || o === null ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json', ...h } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const resume = () => ({ returnId: RID, orderId: '12-34567-89012', buyerLoginName: 'acheteur_banc', state: EB.etat, status: EB.etat,
  creationInfo: { item: { itemId: ITEM, itemTitle: 'Paire inventée 42', returnQuantity: 1 }, reason: 'NOT_AS_DESCRIBED', creationDate: { value: '2026-12-01T10:00:00.000Z' } },
  sellerTotalRefund: { estimatedRefundAmount: { value: EB.prevu, currency: EB.devise }, ...(EB.rembourse ? { actualRefundAmount: { value: EB.rembourse, currency: EB.devise } } : {}) },
  ...(EB.options ? { sellerAvailableOptions: EB.options.map((a) => ({ actionType: a, actionURL: 'https://api.ebay.com/x' })) } : {}) });
const itemXml = () => `<Item><ItemID>${ITEM}</ItemID><Title>Paire inventée 42</Title><SKU>VRM-42</SKU><SellingStatus><ListingStatus>Active</ListingStatus><CurrentPrice currencyID="EUR">90.00</CurrentPrice></SellingStatus><PictureDetails><PictureURL>https://i.ebayimg.com/images/a1.jpg</PictureURL><PictureURL>https://exemple.test/pas-ebay.jpg</PictureURL></PictureDetails>${EB.video ? `<VideoDetails><VideoID>${EB.video}</VideoID></VideoDetails>` : ''}${EB.variantes ? '<Variations><Variation><SKU>x</SKU></Variation></Variations>' : ''}</Item>`;
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) { APPELS.push({ hote: 'jeton' }); return json({ access_token: 'AT', expires_in: 7200 }); }
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      ECRITS.push({ id: lid, data: ligne && ligne.data }); if (lid && ligne && ligne.data) ROWS[lid] = ligne.data;
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of decodeURIComponent(sel).split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = ROWS[id][m[2]] == null ? null : String(ROWS[id][m[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (u.includes('/ws/api.dll')) {
    const nom = h['X-EBAY-API-CALL-NAME'] || '', corps = String(opts.body || '');
    APPELS.push({ hote: 'trading', nom, corps });
    if (nom === 'GetItem') return xml(`<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${itemXml()}</GetItemResponse>`);
    if (nom === 'ReviseItem') {
      const v = (/<VideoID>([^<]+)<\/VideoID>/.exec(corps) || [])[1];
      if (v && EB.applique) EB.video = v;
      return xml(`<ReviseItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${ITEM}</ItemID></ReviseItemResponse>`);
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/api[mz]?\.ebay\.com\//.test(u)) {
    const U = new URL(u), m = (opts.method || 'GET').toUpperCase();
    let corps; try { corps = typeof opts.body === 'string' ? JSON.parse(opts.body) : undefined; } catch (_) { corps = undefined; }
    APPELS.push({ hote: U.host, chemin: U.pathname, methode: m, jeton: String(h.Authorization || ''), entetes: h, corps, octets: opts.body && typeof opts.body !== 'string' ? opts.body.length : null });
    if (U.pathname === `/post-order/v2/return/${RID}` && m === 'GET') return json({ summary: resume(), detail: {} });
    if (U.pathname === `/post-order/v2/return/${RID}/issue_refund`) return EB.refund === 200 ? json({ refundStatus: 'SUCCESS' }) : json({ errors: [{}] }, EB.refund);
    if (U.pathname === '/commerce/media/v1_beta/video' && m === 'POST') return EB.creation === 201 ? json(null, 201, { location: `https://apim.ebay.com/commerce/media/v1_beta/video/${VID}` }) : json({ errors: [{ errorId: 190003 }] }, EB.creation);
    if (U.pathname === `/commerce/media/v1_beta/video/${VID}/upload`) return json(null, 200);
    if (U.pathname === `/commerce/media/v1_beta/video/${VID}`) return json({ videoId: VID, status: EB.statutVideo, size: 20 });
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function charger(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const postOrder = () => APPELS.filter((a) => a.chemin && a.chemin.startsWith('/post-order/'));
const remboursements = () => APPELS.filter((a) => a.chemin && a.chemin.endsWith('/issue_refund'));
const media = () => APPELS.filter((a) => a.hote === 'apim.ebay.com');
const revisions = () => APPELS.filter((a) => a.nom === 'ReviseItem');
const base = { action: 'rembourserpartiel', returnId: RID, montantVu: '80.00', devise: 'EUR', retenue: '10.00', montantAttendu: '70.00', confirme: true };
const VIDEO = { action: 'videocreer', itemId: ITEM, titre: 'Paire', taille: 20, duree: 30, type: 'video/mp4', nom: 'p.mp4', confirme: true };

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  let route; try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  let R = null; try { R = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'retourControle.js')).href + '?t=' + Math.random()); } catch (_) { R = null; }

  // ── Règles pures ────────────────────────────────────────────────────────
  await essai('pures', async () => {
    dit(!!R, 'src/ebay/retourControle.js existe');
    if (!R) return;
    dit(R.remboursementAvecRetenue('80.00', '').ok === false && R.remboursementAvecRetenue('80.00', null).ok === false, 'sans SA saisie, aucune retenue (jamais calculée seule)');
    const c = R.remboursementAvecRetenue('80.00', '12,50');
    dit(c.ok && c.montant === '67.50' && c.retenue === '12.50', 'prévu − SA retenue, au centime', JSON.stringify(c));
    dit(R.remboursementAvecRetenue('80.00', '40.01').raison === 'retenue-max' && R.remboursementAvecRetenue('80.00', '40.00').ok, 'plafond : la moitié (eBay), pas un centime de plus');
    dit(R.retenuePermise({ marketplace: 'EBAY_FR', options: ['SELLER_PARTIAL_REFUND'] }).raison === 'site', 'eBay.fr : pas proposé pour ton site, même si le compte l’aurait');
    dit(R.retenuePermise({ marketplace: 'EBAY_GB', options: null }).etat === 'pas-su', 'options pas lues ⇒ pas su (jamais « oui »)');
    dit(R.retenuePermise({ marketplace: 'EBAY_GB', options: ['SELLER_ISSUE_REFUND'] }).raison === 'compte', 'options sans retenue ⇒ pas proposé pour ton compte');
    dit(R.verdictControle({ numero: 'non' }) === 'pas-ma-paire' && R.verdictControle({ numero: 'oui', taille: 'oui', boite: 'oui' }) === 'a-finir' && R.verdictControle({ numero: 'oui', taille: 'oui', boite: 'oui', etat: 'non' }) === 'abimee', 'verdict tiré de SES cases, aucune remplie à sa place');
  });

  // ── R : lecture ─────────────────────────────────────────────────────────
  await essai('R', async () => {
    remettre('FR');
    const r = await route({ action: 'retourcontrole', returnId: RID });
    const b = r.corps || {};
    dit(b.ok && b.retenue && b.retenue.etat === 'non' && b.retenue.raison === 'site', 'R1 eBay.fr : la retenue est dite « pas proposée pour ton site »', JSON.stringify(b).slice(0, 200));
    dit(b.annonce && b.annonce.sku === 'VRM-42', 'R2 le SKU de l’annonce est rendu (l’identité vers SA fiche)', JSON.stringify(b.annonce));
    dit(b.annonce && b.annonce.photos.length === 1 && b.annonce.photos[0].startsWith('https://i.ebayimg.com/'), 'R3 seules les photos hébergées par eBay sont rendues');
    dit(!remboursements().length, 'R4 une lecture ne rembourse rien');
    remettre('GB'); EB.options = ['SELLER_ISSUE_REFUND', 'SELLER_PARTIAL_REFUND'];
    const r2 = await route({ action: 'retourcontrole', returnId: RID });
    dit(r2.corps && r2.corps.retenue && r2.corps.retenue.etat === 'oui', 'R5 eBay.co.uk + option lue chez eBay ⇒ retenue proposée', JSON.stringify(r2.corps && r2.corps.retenue));
  });

  // ── P : rembourser avec retenue ─────────────────────────────────────────
  await essai('P', async () => {
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND'];
    let r = await route({ ...base, confirme: undefined });
    dit(r.code === 400 && !postOrder().length && !APPELS.some((a) => a.hote === 'jeton'), 'P1 sans SA confirmation : rien ne part, pas même le jeton', `${r.code} ${JSON.stringify(r.corps)}`);
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND'];
    r = await route({ ...base, retenue: '', montantAttendu: '80.00' });
    dit(r.code === 400 && !remboursements().length, 'P2 sans retenue saisie : aucun remboursement partiel (jamais une retenue devinée)', `${r.code} ${JSON.stringify(r.corps)}`);
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND'];
    r = await route({ ...base, retenue: '50.00', montantAttendu: '30.00' });
    dit(r.code === 400 && !remboursements().length, 'P3 retenue au-delà de la moitié : rien ne part');
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND'];
    r = await route({ ...base, montantAttendu: '75.00' });
    dit(r.code === 400 && !remboursements().length, 'P4 le montant confirmé doit être prévu − SA retenue');
    remettre('FR'); EB.options = ['SELLER_PARTIAL_REFUND'];
    r = await route(base);
    dit(r.code === 409 && r.corps.reason === 'retenue-site' && !remboursements().length, 'P5 eBay.fr : « pas proposé par eBay pour ton site », rien ne part', `${r.code} ${JSON.stringify(r.corps)}`);
    remettre('GB'); EB.options = null;
    r = await route(base);
    dit(r.code === 409 && !remboursements().length, 'P6 options pas rendues par eBay : rien ne part');
    remettre('GB'); EB.options = ['SELLER_ISSUE_REFUND'];
    r = await route(base);
    dit(r.code === 409 && r.corps.reason === 'retenue-compte' && !remboursements().length, 'P7 compte sans l’option : « pas proposé par eBay pour ton compte »');
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND']; EB.prevu = '90.00';
    r = await route(base);
    dit(r.code === 409 && !remboursements().length, 'P8 montant changé chez eBay : rien ne part');
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND']; EB.rembourse = '80.00';
    r = await route(base);
    dit(r.corps && r.corps.deja === true && !remboursements().length, 'P9 déjà remboursé : rien ne repart');
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND'];
    r = await route(base);
    const w = remboursements()[0];
    const d = w && w.corps && w.corps.refundDetail;
    dit(r.corps && r.corps.ok && w && d && d.totalAmount.value === '70.00' && d.itemizedRefundDetail.length === 1 && d.itemizedRefundDetail[0].refundAmount.value === '70.00' && /^IAF /.test(w.jeton), 'P10 eBay reçoit prévu − SA retenue (70,00 sur 80,00), en-tête IAF', JSON.stringify(w && w.corps));
    dit(w && /10\.00/.test(String(w.corps.comments && w.corps.comments.content)), 'P11 la retenue est dite à eBay dans le commentaire');
    dit(ECRITS.some((e) => /ebay_agent_journal/.test(String(e.id))), 'P12 le geste est journalisé (« Ce que VRM a fait »)');
    remettre('GB'); EB.options = ['SELLER_PARTIAL_REFUND']; EB.refund = 503;
    r = await route(base);
    dit(r.code === 504 && r.corps.reason === 'incertain', 'P13 5xx après l’envoi ⇒ incertain, jamais « fait » ni « refusé »');
  });

  // ── V : vidéo ───────────────────────────────────────────────────────────
  await essai('V', async () => {
    remettre('GB');
    let r = await route({ ...VIDEO, confirme: undefined });
    dit(r.code === 400 && !media().length, 'V1 sans SA confirmation : aucune vidéo créée');
    for (const [k, v, m] of [['taille', 150 * 1024 * 1024 + 1, 'plus de 150 Mo'], ['duree', 61, 'plus d’une minute'], ['duree', null, 'durée pas lue'], ['type', 'video/quicktime', '.mov']]) {
      remettre('GB'); r = await route({ ...VIDEO, [k]: v, nom: k === 'type' ? 'p.mov' : 'p.mp4' });
      dit(r.code === 400 && !media().length, `V2 ${m} : refusé AVANT tout appel à eBay`, `${r.code} ${JSON.stringify(r.corps)}`);
    }
    remettre('GB'); r = await route(VIDEO);
    const c = media().find((a) => a.chemin === '/commerce/media/v1_beta/video');
    dit(r.corps && r.corps.ok && r.corps.videoId === VID, 'V3 la vidéo est créée, son id lu dans Location', JSON.stringify(r.corps));
    dit(c && c.corps && c.corps.size === 20 && JSON.stringify(c.corps.classification) === '["ITEM"]' && /^Bearer /.test(c.jeton), 'V4 création : taille exacte, classification ITEM, jeton Bearer', JSON.stringify(c && c.corps));
    remettre('GB');
    r = await route({ action: 'videomorceau', videoId: VID, debut: 0, fin: 9, total: 20, donnees: Buffer.from('0123456789').toString('base64'), confirme: true });
    const up = media().find((a) => a.chemin.endsWith('/upload'));
    dit(r.corps && r.corps.ok && up && up.entetes['Content-Range'] === 'bytes 0-9/20' && up.entetes['Content-Type'] === 'application/octet-stream' && up.octets === 10, 'V5 morceau : Content-Range exact, octets bruts', JSON.stringify(up && up.entetes));
    remettre('GB');
    r = await route({ action: 'videomorceau', videoId: VID, debut: 0, fin: 9, total: 20, donnees: Buffer.from('01234').toString('base64'), confirme: true });
    dit(r.code === 400 && !media().length, 'V6 morceau incomplet : rien ne part');
    remettre('GB'); EB.statutVideo = 'QUELQUE_CHOSE';
    r = await route({ action: 'videostatut', videoId: VID });
    dit(r.corps && r.corps.ok === false && r.corps.reason === 'illisible', 'V7 un état inconnu ⇒ illisible, jamais « prête »');
    remettre('GB'); EB.statutVideo = 'PROCESSING';
    r = await route({ action: 'videorattacher', itemId: ITEM, videoId: VID, confirme: true });
    dit(r.code === 409 && !revisions().length, 'V8 vidéo pas prête (PROCESSING) : rien n’est rattaché', `${r.code} ${JSON.stringify(r.corps)}`);
    remettre('GB'); EB.variantes = true;
    r = await route({ action: 'videorattacher', itemId: ITEM, videoId: VID, confirme: true });
    dit(r.code === 409 && !revisions().length, 'V9 annonce à variantes : rien n’est rattaché');
    remettre('GB');
    r = await route({ action: 'videorattacher', itemId: ITEM, videoId: VID, confirme: true });
    const rv = revisions()[0];
    dit(r.corps && r.corps.ok && r.corps.relu === true && rv && rv.corps.includes(`<VideoID>${VID}</VideoID>`), 'V10 LIVE : ReviseItem porte le VideoID, puis l’annonce est RELUE', JSON.stringify(r.corps));
    dit(rv && !/ShippingDetails|FreeShipping/.test(rv.corps), 'V11 §2.8 : aucune livraison touchée');
    remettre('GB'); EB.applique = false;
    r = await route({ action: 'videorattacher', itemId: ITEM, videoId: VID, confirme: true });
    dit(r.corps && r.corps.ok === false && r.corps.reason === 'pas-relu', 'V12 eBay accepte sans appliquer ⇒ « pas relu », jamais « fait »');
    remettre('GB');
    r = await route({ action: 'videorattacher', itemId: ITEM, videoId: VID });
    dit(r.code === 400 && !media().length && !revisions().length, 'V13 rattacher sans confirmation : rien');
  });

  // ── U : l'écran ─────────────────────────────────────────────────────────
  await essai('U', async () => {
    const f = path.join(racine, 'src', 'ebay', 'ControleRetourEbay.jsx');
    const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '') : '';
    dit(/const \[retenue, setRetenue\] = React\.useState\(''\)/.test(t), 'U1 le champ de la retenue part VIDE');
    const sets = [...t.matchAll(/setRetenue\(([^)]*)\)/g)].map((m) => m[1]);
    dit(t && sets.every((s) => /e\.target\.value/.test(s)), 'U2 seule SA saisie remplit la retenue', sets.join(' | '));
    const i = t.indexOf("appel('rembourserpartiel'"), j = t.lastIndexOf('await confirm(', i), k = t.lastIndexOf('if (!ok) return;', i);
    dit(i > 0 && j > 0 && k > j && k < i, 'U3 `rembourserpartiel` ne part qu’après SA confirmation');
    const i2 = t.indexOf("appel('rembourserretour'"), j2 = t.lastIndexOf('await confirm(', i2), k2 = t.lastIndexOf('if (!ok) return;', i2);
    dit(i2 > 0 && j2 > 0 && k2 > j2 && k2 < i2, 'U4 le remboursement entier aussi');
  });
  return { ko, out };
}

const MUTATIONS = {
  'sans-confirmation': ['api/_lib/ebay-retour-controle.js', "    if (b.confirme !== true) return echec('Confirme le remboursement", "    if (false) return echec('Confirme le remboursement"],
  'retenue-devinee': ['src/ebay/retourControle.js', "  if (retenueSaisie == null || String(retenueSaisie).trim() === '') return { ok: false, raison: 'pas-saisie' };", "  if (retenueSaisie == null || String(retenueSaisie).trim() === '') retenueSaisie = (p / 500).toFixed(2);"],
  'site-ignore': ['src/ebay/retourControle.js', "  if (!RETENUE_MARCHES.includes(m)) return { etat: 'non', raison: 'site' };", ''],
  'compte-ignore': ['src/ebay/retourControle.js', "  if (!Array.isArray(options)) return { etat: 'pas-su', raison: 'pas-lu' };", "  return { etat: 'oui', raison: '' };"],
  'plafond-retire': ['src/ebay/retourControle.js', '  if (r > Math.floor(p * RETENUE_PART_MAX)) return', '  if (false) return'],
  'montant-non-relu': ['api/_lib/ebay-retour-controle.js', '    if (enCentimes(m.value) !== enCentimes(b.montantVu) || m.currency !== b.devise) return', '    if (false) return'],
  'confirme-non-verifie': ['api/_lib/ebay-retour-controle.js', '    if (enCentimes(b.montantAttendu) !== enCentimes(calc.montant)) return', '    if (false) return'],
  'video-sans-confirmation': ['api/_lib/ebay-video.js', "    if (b.confirme !== true) return echec('Confirme l’envoi de la vidéo : rien n’a été envoyé.', 400, 'confirmation');\n    if (!idItem(b.itemId)) return echec('Annonce invalide.');", "    if (!idItem(b.itemId)) return echec('Annonce invalide.');"],
  'video-poids': ['src/ebay/videoEbay.js', "  if (t > VIDEO_MAX_OCTETS) return { ok: false, raison: 'trop-lourde' };", ''],
  'video-duree': ['src/ebay/videoEbay.js', "  if (d > VIDEO_MAX_SECONDES + 0.5) return { ok: false, raison: 'trop-longue' };", ''],
  'video-pas-prete': ['api/_lib/ebay-video.js', "    if (st !== 'LIVE') return", '    if (false) return'],
  'video-pas-relue': ['api/_lib/ebay-video.js', '    if (!apres || !apres.videos.includes(String(b.videoId))) return', '    if (false) return'],
  'ui-retenue-preremplie': ['src/ebay/ControleRetourEbay.jsx', "const [retenue, setRetenue] = React.useState('');", "const [retenue, setRetenue] = React.useState('10.00');"],
  'ui-sans-confirm': ['src/ebay/ControleRetourEbay.jsx', "    if (!ok) return;\n    setMsg({ t: '', ok: false });\n    try { const j = await appel('rembourserpartiel'", "    setMsg({ t: '', ok: false });\n    try { const j = await appel('rembourserpartiel'"],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-rv-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  if (process.env.AVANT) return process.env.AVANT;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-rv-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', AVANT_LOT, 'api', 'src', 'package.json'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) { const { ko, out } = await verifier(arbreAvant()); out.forEach((l) => console.log(l)); console.log(`\nArbre d'avant le lot : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
