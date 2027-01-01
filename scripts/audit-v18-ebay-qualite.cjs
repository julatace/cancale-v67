// AUDIT : LE CONTRÔLE eBAY (28 déc. 2026, lot v18-ebay2 — Julien : « sur eBay, essaye d'améliorer tout ça »).
// Les cinq règles de src/ebay/controleEbay.js, la VRAIE route api/ebay.js (§4.10) contre un FAUX eBay aux formes de la
// documentation Trading (GetItem, ReviseItem : les photos fournies remplacent l'ensemble), et leur branchement dans l'écran.
// Données inventées, aucun appel réel.
//   node scripts/audit-v18-ebay-qualite.cjs            (le dépôt)
//   node scripts/audit-v18-ebay-qualite.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-v18-ebay-qualite.cjs --avant    (le point de départ du lot sur claude/v18-suite-28dec doit rougir)
// On exige :
//   A. avant l'envoi : 1 photo sur 14 ⇒ BLOQUÉ (raison + geste) ; 14/14 ⇒ part ; retirées à la main ⇒ pas un manque ;
//      SON choix ⇒ part ; nombre pas su ⇒ pas bloqué, dit ; l'écran bloque « Publier » et le brouillon garde le total ;
//   B. après : relu chez eBay (`photoslues`, la route) ; il en manque et l'envoi était le début de la liste ⇒ SEULES les
//      manquantes, DANS L'ORDRE, à la suite (relu : 14) ; « pas su lesquelles » ⇒ rien ne part ; le renvoi part d'un toucher ;
//   C. Vinted ≠ eBay : 50 articles au MÊME titre, chacun relié à SON annonce par le N° (SKU VRM-…), jamais par le titre ; un N°
//      en double ou absent ⇒ écarté ; la correction est un PLAN (prix vu / titre vu exigés), envoyée sur un onClick seulement ;
//   D. les caractéristiques obligatoires qui manquent : TOUTES nommées, avant l'envoi (buildItem) ;
//   E. « Publier les N prêts » : les complets seulement, livraison payée par l'acheteur (§2.8), quota et série bornés.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
// L'arbre d'avant : le point où ce lot a quitté claude/v18-suite-28dec (la branche avance pendant ce temps).
const BASE = process.env.BASE_AVANT || (() => { try { return execFileSync('git', ['merge-base', 'HEAD', 'origin/claude/v18-suite-28dec'], { cwd: RACINE }).toString().trim(); } catch (_) { return 'origin/claude/v18-suite-28dec'; } })();
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;

// ── le faux eBay et la fausse base ──────────────────────────────────────────────────────────────────────────────────
let ROWS = {}, APPELS = [], ITEMS = {};
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
  };
  // eBay héberge chaque photo sous SA propre adresse : une seule partie (la couverture) sur 14.
  ITEMS = { '110000000001': { titre: 'Nike Air Max 90 blanche', specs: { Marque: ['Nike'] }, photos: ['https://i.ebayimg.com/images/g/eps0/s-l1600.jpg'], prix: '89.00', cat: '15709', etat: '3000' } };
  APPELS = [];
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const itemXml = (id) => { const it = ITEMS[id]; if (!it) return '';
  return `<Item><ItemID>${id}</ItemID><Title>${esc(it.titre)}</Title><ListingType>FixedPriceItem</ListingType><PrimaryCategory><CategoryID>${it.cat}</CategoryID></PrimaryCategory><ConditionID>${it.etat}</ConditionID>`
    + `<SellingStatus><CurrentPrice currencyID="EUR">${it.prix}</CurrentPrice><ListingStatus>Active</ListingStatus></SellingStatus>`
    + `<PictureDetails>${it.photos.map((u) => `<PictureURL>${esc(u)}</PictureURL>`).join('')}</PictureDetails>`
    + `<ItemSpecifics>${Object.entries(it.specs).map(([n, vs]) => `<NameValueList><Name>${esc(n)}</Name>${vs.map((v) => `<Value>${esc(v)}</Value>`).join('')}</NameValueList>`).join('')}</ItemSpecifics></Item>`; };
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: /client_credentials/.test(String(opts.body)) ? 'APP' : 'AT', expires_in: 7200 });
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      if (lid && ligne && ligne.data) ROWS[lid] = ligne.data;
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
    APPELS.push({ nom, corps });
    const id = (/<ItemID>(\d+)<\/ItemID>/.exec(corps) || [])[1];
    if (nom === 'GetItem') return ITEMS[id] ? xml(`<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${itemXml(id)}</GetItemResponse>`)
      : xml('<GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>Item not found</ShortMessage><ErrorCode>17</ErrorCode><SeverityCode>Error</SeverityCode></Errors></GetItemResponse>');
    if (nom === 'ReviseItem') {
      const it = ITEMS[id];
      const pd = /<PictureDetails>([\s\S]*?)<\/PictureDetails>/.exec(corps);
      // eBay copie chaque adresse extérieure chez lui (une adresse i.ebayimg.com neuve), dans l'ordre fourni.
      if (it && pd) it.photos = [...pd[1].matchAll(/<PictureURL>([\s\S]*?)<\/PictureURL>/g)].map((x, i) => { const a = dexml(x[1]); return /i\.ebayimg\.com/.test(a) ? a : `https://i.ebayimg.com/images/g/eps${i}/s-l1600.jpg#${a}`; });
      return xml(`<ReviseItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>${id}</ItemID></ReviseItemResponse>`);
    }
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function chargerRoute(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── les contrôles ───────────────────────────────────────────────────────────────────────────────────────────────────
const VINTED = Array.from({ length: 14 }, (_, i) => `https://images1.vinted.net/t/demo/f800/p${i + 1}.jpeg`);
async function verifier(racine, racineRoute = racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d == null ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  let M = null;
  try { M = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'controleEbay.js')).href + '?t=' + Math.random()); } catch (e) { dit(false, 'src/ebay/controleEbay.js se charge', e.message); }
  const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(racine, f), 'utf8')); } catch (_) { return ''; } };
  const ecran = lire('src/ecrans/Ebay.jsx'), vue = lire('src/ebay/ControleEbay.jsx');

  // A ─ avant l'envoi
  await essai('A', async () => {
    if (!M) { dit(false, 'A. règles absentes'); return; }
    const a1 = M.bilanPhotosEnvoi({ total: 14, envoi: VINTED.slice(0, 1) });
    dit(a1.cle === 'manque' && a1.bloque === true && a1.manque === 13 && a1.n === 1 && a1.total === 14, 'A1. 1 photo sur 14 : BLOQUÉ, il en manque 13', JSON.stringify(a1));
    const a2 = M.bilanPhotosEnvoi({ total: 14, envoi: VINTED });
    dit(a2.cle === 'complet' && !a2.bloque && a2.n === 14 && a2.total === 14 && a2.photos.every((u, i) => u === VINTED[i]), 'A2. 14 sur 14 : part, les vignettes dans l’ordre', JSON.stringify({ ...a2, photos: a2.photos.length }));
    const a3 = M.bilanPhotosEnvoi({ total: 14, envoi: VINTED.slice(0, 12), retirees: 2 });
    dit(a3.cle === 'complet' && !a3.bloque, 'A3. 2 photos retirées par LUI : pas un manque', JSON.stringify(a3.cle));
    const a3b = M.bilanPhotosEnvoi({ total: 14, envoi: VINTED.slice(0, 11), retirees: 2 });
    dit(a3b.cle === 'manque' && a3b.manque === 1, 'A3b. 11 sur 14 dont 2 retirées : il en manque 1', JSON.stringify(a3b));
    const a4 = M.bilanPhotosEnvoi({ total: 14, envoi: VINTED.slice(0, 3), choix: true });
    dit(a4.cle === 'choisi' && !a4.bloque, 'A4. SON choix « Publier avec 3 » : part', a4.cle);
    const a5 = M.bilanPhotosEnvoi({ total: null, envoi: VINTED.slice(0, 3) });
    dit(a5.cle === 'pas-su' && !a5.bloque && a5.total === null, 'A5. nombre Vinted pas su : dit « pas su », jamais « sur 3 »', JSON.stringify(a5.cle));
    const a6 = M.bilanPhotosEnvoi({ total: 30, envoi: Array.from({ length: 24 }, (_, i) => `https://x.test/p${i}.jpg`) });
    dit(a6.cle === 'complet', 'A6. plafond d’eBay (24) : 24 sur 30 est complet', a6.cle);
    dit(/if \(photosManquent\) return \{ k: 'photos-manquent'/.test(ecran) && /const photosManquent = !enLot && bilanPhotos\.cle === 'manque'/.test(ecran) && /bilanPhotosEnvoi\(\{ total: totalVintedPhotos/.test(ecran),
      'A7. l’écran : « Publier » refusé tant qu’il manque des photos (gardePublier)');
    dit(/photosTotal: photosPartielles \? photosPartielles\.total : \(photosManquent \? bilanPhotos\.total : undefined\)/.test(ecran) && /Number\(d\.photosTotal\) > urls\.length\) return \{ err:/.test(ecran),
      'A8. le brouillon garde le nombre de Vinted : jamais « prêt » avec 1 sur 14');
    dit(/<BilanPhotosEbay compact plafond=\{PHOTOS_EBAY_MAX\} bilan=\{bilanPhotos\}/.test(ecran) && /data-ebay-bilan-photos=\{cle\}/.test(vue) && /data-ebay-photo-rang=\{i \+ 1\}/.test(ecran) && /tr\('ebq\.photos\.bloc'/.test(ecran), 'A9. le bilan (le manque) et la rangée numérotée qu’il modifie sont à l’écran ; un seul compte, celui de Vinted');
  });

  // B ─ après l'envoi
  await essai('B', async () => {
    if (!M) { dit(false, 'B. règles absentes'); return; }
    const b1 = M.planRenvoiPhotos({ voulues: VINTED, envoyees: VINTED.slice(0, 1), lues: ['https://i.ebayimg.com/images/g/eps0/s-l1600.jpg'] });
    dit(b1.cle === 'renvoyer' && b1.manquantes.length === 13 && b1.manquantes.every((u, i) => u === VINTED[i + 1]) && b1.nVu === 1, 'B1. 1 sur 14 sur eBay : les 13 MANQUANTES seulement, dans l’ordre', JSON.stringify(b1).slice(0, 200));
    const b2 = M.planRenvoiPhotos({ voulues: VINTED, envoyees: VINTED, lues: 3 });
    dit(b2.cle === 'pas-su-lesquelles' && b2.manquantes.length === 0, 'B2. 14 envoyées, 3 relues : « pas su lesquelles », rien ne part', b2.cle);
    const b2b = M.planRenvoiPhotos({ voulues: VINTED, envoyees: null, lues: 1 });
    dit(b2b.cle === 'pas-su-lesquelles' && !M.corpsRenvoi(b2b, '110000000001'), 'B2b. l’envoi pas su : rien ne part', b2b.cle);
    const b2c = M.planRenvoiPhotos({ voulues: VINTED, envoyees: [VINTED[1]], lues: 1 });
    dit(b2c.cle === 'pas-su-lesquelles', 'B2c. l’envoi n’était pas le début de la liste : rien ne part', b2c.cle);
    dit(M.planRenvoiPhotos({ voulues: VINTED, envoyees: VINTED, lues: 14 }).cle === 'complet', 'B3. 14 relues : complet');
    dit(M.planRenvoiPhotos({ voulues: VINTED, envoyees: VINTED, lues: null }).cle === 'pas-su', 'B4. relecture ratée : « pas su », jamais 0');
    let route; try { route = await chargerRoute(racineRoute); } catch (e) { dit(false, 'B. la route se charge', e.message); return; }
    remettre();
    const r1 = await route({ action: 'photoslues', itemId: '110000000001' });
    dit(r1.corps && r1.corps.ok === true && r1.corps.n === 1 && APPELS.every((a) => a.nom === 'GetItem'), 'B5. `photoslues` relit chez eBay (GetItem seul, rien écrit) : 1', JSON.stringify(r1.corps).slice(0, 160));
    const corps = M.corpsRenvoi(M.planRenvoiPhotos({ voulues: VINTED, envoyees: VINTED.slice(0, 1), lues: r1.corps && r1.corps.photos }), '110000000001');
    dit(corps && corps.action === 'ajouterphotos' && corps.confirme === true && corps.nVu === 1 && corps.photos.length === 13, 'B6. le corps du renvoi : `ajouterphotos`, le nombre vu, les 13', JSON.stringify(corps).slice(0, 160));
    APPELS = [];
    const r2 = corps ? await route(corps) : { corps: null };
    const rev = APPELS.filter((a) => a.nom === 'ReviseItem');
    const envoyees = rev.length ? [...rev[0].corps.matchAll(/<PictureURL>([\s\S]*?)<\/PictureURL>/g)].map((x) => dexml(x[1])) : [];
    dit(rev.length === 1 && envoyees.length === 14 && envoyees[0] === 'https://i.ebayimg.com/images/g/eps0/s-l1600.jpg' && envoyees.slice(1).every((u, i) => u === VINTED[i + 1]),
      'B7. eBay reçoit sa photo + les 13 manquantes À LA SUITE, dans l’ordre (aucune en double)', envoyees.length + ' ' + JSON.stringify(r2.corps).slice(0, 120));
    const r3 = await route({ action: 'photoslues', itemId: '110000000001' });
    dit(r2.corps && r2.corps.ok === true && r3.corps && r3.corps.n === 14, 'B8. relu après : 14 sur eBay', JSON.stringify(r3.corps && r3.corps.n));
    remettre(); ITEMS = {};
    const r4 = await route({ action: 'photoslues', itemId: '110000000009' });
    dit(r4.code === 503 && r4.corps && r4.corps.ok === false && r4.corps.reason === 'pas-su' && r4.corps.n === undefined, 'B9. eBay ne rend pas l’annonce : 503 « pas su », jamais n = 0', JSON.stringify(r4.corps).slice(0, 120));
    const ren = /const renvoyer = async \(\) => \{\s*const c = corpsRenvoi\(plan, itemId\);/.test(vue) && (vue.match(/corpsRenvoi\(/g) || []).length === 1 && /onClick=\{renvoyer\}/.test(vue);
    dit(ren, 'B10. le renvoi part d’un toucher (« Renvoyer les photos manquantes »), jamais tout seul');
    dit(/<PhotosApresPublication itemId=\{res\.itemId\}/.test(ecran) && /photosEnvoyees: \(b\.item && Array\.isArray\(b\.item\.photos\)\)/.test(ecran), 'B11. l’écran de fin relit les photos de l’annonce publiée');
  });

  // C ─ Vinted et eBay différents
  await essai('C', async () => {
    if (!M) { dit(false, 'C. règles absentes'); return; }
    const titre = 'Nike Air Max 90 blanche taille 42';
    const articles = Array.from({ length: 50 }, (_, i) => ({ id: String(5000000 + i), uid: '111', num: String(i + 1), titre, prix: 80 + i, photos: VINTED.slice(0, 1 + (i % 5)) }));
    const annonces = Array.from({ length: 50 }, (_, i) => ({ itemId: String(110000000100 + i), title: titre, price: String(80 + ((i * 7) % 50) + (i % 3 === 0 ? 5 : 0)), currency: 'EUR', sku: 'VRM-' + (((i * 7) % 50) + 1), photos: ['https://i.ebayimg.com/x.jpg'] }));
    annonces.push({ itemId: '110000009999', title: titre, price: '1.00', currency: 'EUR', sku: '', photos: [] });   // même titre, aucune identité
    const d = M.differencesVintedEbay({ articles, annonces });
    const justes = d.lignes.every((l) => { const ann = annonces.find((x) => x.itemId === l.itemId); const art = articles.find((a) => a.id === l.articleId); return ann && art && ann.sku === 'VRM-' + art.num && l.num === art.num; });
    dit(justes && d.lignes.length >= 17, 'C1. 50 articles au MÊME titre : chaque annonce reliée à SON article par le N° du SKU', d.lignes.length + ' lignes');
    const prixOk = d.lignes.every((l) => { const c = l.champs.find((x) => x.champ === 'prix'); const art = articles.find((a) => a.id === l.articleId), ann = annonces.find((x) => x.itemId === l.itemId); return !c || (c.vinted === art.prix && c.ebay === Number(ann.price)); });
    dit(prixOk, 'C2. les prix comparés sont ceux de CET article et de CETTE annonce');
    dit(!d.lignes.some((l) => l.itemId === '110000009999') && d.ecartees.some((x) => x.itemId === '110000009999' && x.raison === 'sans-identite'), 'C3. une annonce au même titre sans N° : jamais rapprochée (écartée, dite)');
    const dd = M.differencesVintedEbay({ articles: [...articles, { id: '5999999', uid: '111', num: '7', titre: 'autre', prix: 1 }], annonces });
    dit(!dd.lignes.some((l) => l.num === '7') && dd.ecartees.some((x) => x.raison === 'numero-double-vinted' && x.num === '7'), 'C4. un N° porté par deux annonces Vinted : écarté (« mieux vaut un blanc qu’un faux »)');
    const de = M.differencesVintedEbay({ articles, annonces: [...annonces, { itemId: '110000008888', title: titre, price: '10', currency: 'EUR', sku: 'VRM-3' }] });
    dit(!de.lignes.some((l) => l.num === '3') && de.ecartees.filter((x) => x.raison === 'numero-double-ebay').length === 2, 'C5. un N° sur deux annonces eBay : écarté');
    const lie = M.differencesVintedEbay({ articles, annonces: [{ itemId: '110000007777', title: 'Autre titre', price: '99', currency: 'EUR', sku: '' }], liens: { '110000007777': '5000004' } });
    dit(lie.lignes.length === 1 && lie.lignes[0].articleId === '5000004' && lie.lignes[0].par === 'lien', 'C6. le lien posé (itemId → annonce Vinted) relie aussi', JSON.stringify(lie.lignes[0] && lie.lignes[0].par));
    const l0 = d.lignes.find((l) => l.champs.some((c) => c.champ === 'prix'));
    const p1 = l0 && M.correctionDe(l0, 'prix', 'versEbay');
    const cp = l0 && l0.champs.find((c) => c.champ === 'prix');
    dit(p1 && p1.site === 'ebay' && p1.corps.action === 'modifierannonce' && p1.corps.expectedPrice === cp.ebay.toFixed(2) && p1.corps.price === cp.vinted.toFixed(2) && p1.corps.confirme === true,
      'C7. corriger le prix vers eBay : le prix VU exigé (`expectedPrice`), le prix de Vinted envoyé', JSON.stringify(p1));
    const p2 = l0 && M.correctionDe(l0, 'prix', 'versVinted');
    dit(p2 && p2.site === 'vinted' && p2.geste === 'modifier' && p2.args.id === l0.articleId && p2.args.prix === cp.ebay && p2.args.prixAvant === cp.vinted, 'C8. vers Vinted : la commande `modifier` de CETTE annonce, au nom de SON compte', JSON.stringify(p2));
    const lt = { itemId: '110000000100', articleId: '5000000', uid: '111', champs: [{ champ: 'titre', vinted: 'A', ebay: 'B' }, { champ: 'photos', vinted: 5, ebay: 1 }] };
    const t1 = M.correctionDe(lt, 'titre', 'versEbay');
    dit(t1.corps && t1.corps.title === 'A' && t1.corps.expectedTitle === 'B', 'C9. le titre vers eBay : le titre VU exigé (`expectedTitle`)');
    dit(M.correctionDe(lt, 'photos', 'versVinted').refus === 'photos-vers-vinted' && M.correctionDe(lt, 'photos', 'versEbay', { plan: null }).refus, 'C10. photos : jamais vers Vinted ; sans plan prouvé, rien');
    const fn = Object.values(d).some((v) => typeof v === 'function') || d.lignes.some((l) => Object.values(l).some((v) => typeof v === 'function'));
    dit(!fn, 'C11. la comparaison ne rend que des données (rien n’est corrigé en la calculant)');
    const effets = [...vue.matchAll(/React\.useEffect\(\(\) => \{([\s\S]*?)\}, \[/g)].map((m) => m[1]);
    const auto = effets.some((e) => /corriger\(|correctionDe\(|envoyerGeste\(|corpsRenvoi\(/.test(e));
    const corrigerOnClick = (vue.match(/corriger\(l, c\.champ, '(versEbay|versVinted)'\)/g) || []).length === 2 && (vue.match(/\bcorriger\(/g) || []).length === 2;
    dit(!auto && corrigerOnClick, 'C12. aucune correction automatique : `corriger` n’est appelé que par ses deux touches');
    dit(/<DifferencesVintedEbay articles=\{articlesDiff\}/.test(ecran) && /numDe=\{numDeAnnonceEbay\}/.test(ecran) && /const numDeAnnonceEbay = \(x\) => numEbayLu\(/.test(ecran), 'C13. l’écran compare par `numEbayLu` (lien posé, SKU), jamais par le titre');
  });

  // D ─ les caractéristiques obligatoires
  await essai('D', async () => {
    if (!M) { dit(false, 'D. règles absentes'); return; }
    const at = [{ nom: 'Marque', requis: true }, { nom: 'Pointure', requis: true }, { nom: 'Couleur', requis: true }, { nom: 'Matière', requis: false }];
    const d1 = M.controleAspects(at, { Marque: 'Nike' });
    dit(d1.manquent.length === 2 && d1.manquent[0] === 'Pointure' && d1.manquent[1] === 'Couleur' && !d1.pret, 'D1. les DEUX obligatoires manquantes nommées, dans l’ordre d’eBay', JSON.stringify(d1.manquent));
    const d2 = M.controleAspects(at, { Marque: 'Nike', Pointure: '42', Couleur: 'Blanc' });
    dit(d2.manquent.length === 0 && d2.pret, 'D2. toutes remplies : prêt (une facultative vide ne bloque pas)');
    dit(M.controleAspects([], {}).pret === false, 'D3. catégorie pas lue : jamais « prêt »');
    dit(/const ca = controleAspects\(cat \? cat\.attributs \|\| \[\] : \[\], asp\); if \(ca\.manquent\.length\) return \{ err: tr\('ebq\.asp\.manquent', \{ liste: ca\.manquent\.join\(', '\) \}\)/.test(ecran),
      'D4. buildItem refuse l’envoi en les nommant TOUTES (avant tout appel à eBay)');
    dit(/<AspectsAvantEnvoi controle=\{controleAspects\(cat\.attributs \|\| \[\], asp\)\} \/>/.test(ecran) && /data-noms=\{controle\.manquent\.join\('\|'\)\}/.test(vue), 'D5. elles sont dites à l’écran, au bloc des caractéristiques');
  });

  // E ─ les brouillons prêts
  await essai('E', async () => {
    if (!M) { dit(false, 'E. règles absentes'); return; }
    const cat = { id: '15709', requis: ['Marque'] };
    const ph = (n) => Array.from({ length: n }, (_, i) => `https://i.ebayimg.com/p${i}.jpg`);
    const complet = (id, x = {}) => ({ id, titre: 'T ' + id, prix: '50', etat: '3000', categorie: cat, aspects: { Marque: 'Nike' }, photos: ph(4), majLe: 1, ...x });
    const lot = [complet('ok1'), complet('ok2', { livraison: { mode: 'politique', politique: '123456789' } }), complet('photos', { photosTotal: 14 }), complet('gratuit', { livraison: { mode: 'politique', politique: '123456789', gratuite: true } }),
      complet('vide', { prix: '' }), complet('asp', { aspects: {} }), complet('parti', { etatBrouillon: 'en-ligne' }), complet('incertain', { envoi: { incertain: true } })];
    const p = M.planPublierPrets(lot, { quota: { niveau: 'ok' } });
    const ids = p.lot.map((d) => d.id).sort().join(',');
    dit(ids === 'ok1,ok2', 'E1. seuls les complets partent (photos, livraison gratuite, prix, caractéristiques, déjà parti, incertain : écartés)', ids);
    dit(p.lot.every((d) => M.livraisonPayeeParAcheteur(d)) && !M.livraisonPayeeParAcheteur(lot[3]) && !M.livraisonPayeeParAcheteur({ freeShipping: true }) && M.livraisonPayeeParAcheteur({}),
      'E2. §2.8 : la livraison reste payée par l’acheteur (gérée par eBay ou SA règle) ; « gratuite » n’est jamais prête');
    const tri = M.trierParCompletude(lot.slice(0, 6)).map((x) => x.d.id);
    dit(tri.indexOf('ok1') < tri.indexOf('vide') && tri.indexOf('ok2') < tri.indexOf('photos'), 'E3. rangés par complétude (les plus complets en haut)', tri.join(','));
    const r = M.planPublierPrets([complet('a'), complet('b')], { quota: { niveau: 'ok' }, estPret: (d) => d.id === 'a' });
    dit(r.lot.length === 1 && r.lot[0].id === 'a', 'E4. la règle entière de la page (`itemDeBrouillon`) a le dernier mot');
    const beaucoup = Array.from({ length: 30 }, (_, i) => complet('n' + i));
    dit(M.planPublierPrets(beaucoup, { quota: { niveau: 'ok' } }).lot.length === 20, 'E5. une série d’un toucher : 20 au plus');
    dit(M.planPublierPrets(beaucoup, { quota: undefined }).lot.length === 5 && M.planPublierPrets(beaucoup, { quota: { niveau: 'proche' } }).lot.length === 5, 'E6. quota eBay pas su ou proche : 5 au plus');
    const ep = M.planPublierPrets(beaucoup, { quota: { niveau: 'epuise' } });
    dit(ep.lot.length === 0 && ep.raison === 'quota', 'E7. quota épuisé : rien ne part, la raison dite');
    dit(/const planPrets = planPublierPrets\(liste, \{ quota: quotaCourant\(\), estPret: \(d\) => !itemDeBrouillon\(d\)\.err \}\);/.test(ecran) && /onPublier=\{\(lot\) => publierBrouillons\(lot\)\}/.test(ecran) || /const planPrets = planPublierPrets\(liste, \{[^\n]*estPret:[^\n]*\}\);/.test(ecran) && /onPublier=\{\(lot\) => publierBrouillons\(lot\)\}/.test(ecran),
      'E8. l’écran : « Publier les N prêts » passe par `publierBrouillons` (confirmation, plancher, un à la fois)');
    dit(/ebayGere: true/.test(ecran) && !/freeShipping\s*:\s*true|livraisonGratuite\s*:\s*true/.test(ecran), 'E9. l’annonce part en livraison gérée par eBay (l’acheteur paie), jamais « gratuite »');
  });
  return { ko, out };
}

// ── mutations ──────────────────────────────────────────────────────────────────────────────────────────────────────
const MUTATIONS = {
  'a-toujours-complet': ['src/ebay/controleEbay.js', '  if (n >= attendu) return', '  if (n >= 1) return'],
  'a-garde-retiree': ['src/ecrans/Ebay.jsx', "    if (photosManquent) return { k: 'photos-manquent'", "    if (false) return { k: 'photos-manquent'"],
  'b-sans-preuve': ['src/ebay/controleEbay.js', "  if (!prefixe) return { cle: 'pas-su-lesquelles'", "  if (false) return { cle: 'pas-su-lesquelles'"],
  'b-desordre': ['src/ebay/controleEbay.js', 'manquantes: vo.slice(k), nVu: k', 'manquantes: vo.slice(k).reverse(), nVu: k'],
  'b-tout-renvoye': ['src/ebay/controleEbay.js', 'manquantes: vo.slice(k), nVu: k', 'manquantes: vo.slice(0), nVu: k'],
  'b-lecture-zero': ['api/_lib/ebay-gestes.js', "    if (!lu) return echec(\"eBay n'a pas rendu l'annonce — le nombre de photos n'est pas su.\", 503, 'pas-su');", "    if (!lu) return { status: 200, body: { ok: true, itemId, n: 0, photos: [] } };"],
  'c-par-titre': ['src/ebay/controleEbay.js', '      const a = parNum.get(k);', '      const a = arts.find((y) => titreNet(y.titre) === titreNet(x.title));'],
  'c-doublon': ['src/ebay/controleEbay.js', 'parNum.set(k, parNum.has(k) ? null : a);', 'parNum.set(k, a);'],
  'c-auto': ['src/ebay/ControleEbay.jsx', "  const nChamps = d.lignes.reduce(", "  React.useEffect(() => { d.lignes.forEach((l) => l.champs.forEach((c) => corriger(l, c.champ, 'versEbay'))); }, [d]);   // eslint-disable-line\n  const nChamps = d.lignes.reduce("],
  'c-prix-pas-vu': ['src/ebay/controleEbay.js', "expectedPrice: c.ebay.toFixed(2), confirme: true", "confirme: true"],
  'd-un-seul': ['src/ebay/controleEbay.js', "  const manquent = pb.filter((p) => p.cle === 'manque').map((p) => p.nom);", "  const manquent = pb.filter((p) => p.cle === 'manque').map((p) => p.nom).slice(0, 1);"],
  'd-garde-retiree': ['src/ecrans/Ebay.jsx', "if (ca.manquent.length) return { err: tr('ebq.asp.manquent'", "if (false) return { err: tr('ebq.asp.manquent'"],
  'e-incomplet': ['src/ebay/controleEbay.js', '    if (!c.complet) { ecartes.push', '    if (false) { ecartes.push'],
  'e-livraison-gratuite': ['src/ebay/controleEbay.js', "  if (!livraisonPayeeParAcheteur(d)) manque.push('livraison');", ''],
  'e-quota': ['src/ebay/controleEbay.js', "  if (q && (q.niveau === 'epuise' || q.panne === true)) return", '  if (false) return'],
  'e-plafond': ['src/ebay/controleEbay.js', 'lot: prets.slice(0, plafond)', 'lot: prets.slice(0)'],
};
// Une mutation de l'écran ou des règles : seuls src/ebay et l'écran sont copiés (la route reste celle du dépôt) ; une mutation
// de la route : api et src entiers.
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-qualite-'));
  const [f0] = MUTATIONS[mut];
  const parts = f0.startsWith('api/') ? ['api', 'src'] : ['src/ebay', 'src/ecrans/Ebay.jsx', 'src/i18n', 'src/photosEbayAjout.js'];
  for (const sous of parts) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  try { fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-qualite-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', BASE, 'api', 'src', 'package.json'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const effacer = (d) => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} };
(async () => {
  if (process.argv.includes('--avant')) { const d = arbreAvant(); const { ko, out } = await verifier(d); effacer(d); out.forEach((l) => console.log(l)); console.log(`\n${BASE} : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d, MUTATIONS[m][0].startsWith('api/') ? d : RACINE);
    effacer(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
