// ════════════════════════════════════════════════════════════════════════════
// AUDIT — eBay : VENDRE UN LOT · BOÎTE ET ACCESSOIRES · DÉFAUTS (9 déc., lot ebay-lot-boite-defauts)
//   node scripts/audit-ebay-lot-boite-defauts.cjs [--mutation=NOM | --prouve]
//
// Exécute les VRAIES règles (src/ebay/lotDetails.js), la VRAIE route (api/ebay.js, fausse base,
// faux eBay de la forme de la documentation Trading) et le VRAI chemin « vendu » d'App.jsx
// (`numerosLigneEbay`, `numerosVendusEbay`, extraits et exécutés). Données INVENTÉES, aucune ligne
// en base, aucun appel réseau (le dépôt est public).
//
// L · le lot : SKU `VRM-LOT-…` par identité (N°), aller-retour sans perte ; doublon, un seul article,
//     N° illisible, SKU trop long ⇒ rien ; 50 articles au même titre ⇒ seuls les N° touchés ;
//     photos de CHAQUE article ; plancher = somme des prix mini, couverture dite (« pas su » ≠ 0).
// A · boîte et accessoires : seule une case COCHÉE est dite ; la caractéristique eBay n'est posée
//     que si la catégorie l'a ET porte « oui » ; jamais par-dessus SON choix ; un lot : tous cochés.
// D · défauts : aucun ⇒ la description d'avant AU CARACTÈRE PRÈS, aucune ConditionDescription,
//     jamais « sans défaut » ; sinon un bloc EN TÊTE, SES mots, sa photo (son n° dans l'annonce),
//     et ConditionDescription = ses défauts (borne 1000).
// S · la route : un lot part sous `VRM-LOT-12-15`, quantité 1, ConditionDescription émise (jamais
//     pour du neuf) ; lot + N° seul, lot illisible, quantité 2 ⇒ refusés AVANT eBay ; un N° déjà en
//     vente seul bloque le lot, un N° dans un lot en vente bloque l'article seul ; sans
//     confirmation ⇒ rien ; aucune livraison posée (§2.8).
// V · vendu : une commande eBay du lot vend CHAQUE N° (les chemins « vendu » d'App.jsx) ; un N°
//     « pas su » n'est pas vendu ; un SKU simple inchangé.
// B · branchement : le formulaire compose la description par la règle, la confirmation du lot
//     nomme chaque N°, textes par tr() en 5 langues sans « paire » ni « pointure ».
//
// --mutation=NOM réaffaiblit une règle dans une COPIE de l'arbre : l'audit DOIT sortir rouge.
// --prouve lance chaque mutation et exige le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
let R = path.join(__dirname, '..');

const MUTS = {
  doublon: ['src/ebay/skuLot.js', "  if (new Set(l).size !== l.length) return '';\n  const s = PREFIXE_LOT", "  const s = PREFIXE_LOT"],
  inconnu: ['src/ebay/lotDetails.js', 'for (const k of ACCESSOIRES) if (a[k] === true) acc[k] = true;', 'for (const k of ACCESSOIRES) if (k in a) acc[k] = true;'],
  oui: ['src/ebay/lotDetails.js', 'if (oui) { out[k] = { nom, valeur: String(oui) }; break; }', 'out[k] = { nom, valeur: String(oui || \'Oui\') }; break;'],
  tete: ['src/ebay/lotDetails.js', "if (base.trim()) h.push('<p>'", "if (base.trim()) h.unshift('<p>'"],
  invente: ['src/ebay/lotDetails.js', "if (!lot && !defauts.length && !unAcc) return { description: base, conditionDescription: '', ajoute: false };", "if (!lot && !defauts.length && !unAcc) return { description: base + ' Aucun défaut.', conditionDescription: '', ajoute: false };"],
  cond: ['api/ebay.js', '(it.conditionDescription && String(', '(false && String('],
  deja: ['api/ebay.js', 'const voulus=new Set(numerosDeSkuLot(sku)||', 'const voulus=new Set(null||'],
  vendu: ['src/App.jsx', "  const lot = numerosDeSkuLot(li && li.sku);\n  if (lot) {", "  const lot = numerosDeSkuLot(li && li.sku);\n  if (false) {"],
  confirmation: ['src/ecrans/Ebay.jsx', 'if (b.item.lot && !(opts && opts.dejaConfirme)) {', 'if (false) {'],
};
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let restes = 0;
  for (const nom of Object.keys(MUTS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1;
    if (!rouge) restes++;
    console.log((rouge ? '✅ ' : '❌ ') + 'mutation « ' + nom + ' » ⇒ ' + (rouge ? 'ROUGE' : 'pas rouge (code ' + r.status + ')'));
  }
  console.log(restes ? `\n❌ --prouve : ${restes} mutation(s) restée(s) verte(s)` : '\n✅ --prouve : chaque mutation rend l\'audit rouge');
  process.exit(restes ? 1 : 0);
}
let copie = '';
if (MUT) {
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  copie = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-eblot-'));
  for (const d of ['api', 'src']) fs.cpSync(path.join(R, d), path.join(copie, d), { recursive: true });
  fs.copyFileSync(path.join(R, 'package.json'), path.join(copie, 'package.json'));
  try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(copie, 'node_modules')); } catch (_) {}
  const f = path.join(copie, m[0]);
  const src = fs.readFileSync(f, 'utf8');
  if (!src.includes(m[1])) { console.log('mutation « ' + MUT + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, src.replace(m[1], m[2]));
  R = copie;
  console.log('⚠️  MUTATION « ' + MUT + ' » — cet audit DOIT sortir rouge.');
}
const imp = (p) => import(pathToFileURL(path.join(R, p)).href);
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.message) || e).slice(0, 180)); } };

// ── LA FAUSSE BASE ET LE FAUX eBAY (pour la route) ──────────────────────────
const J = '11111111-1111-1111-1111-111111111111', JWT_J = 'eyJh.jeton-de-J.sig';
process.env.VRM_OWNER_UID = J; process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'secret-de-banc';
process.env.EBAY_RUNAME = 'runame-de-banc'; process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
let lignes = [], actives = [], journal = [], prochainId = 120000000100;
const remettre = (act) => { lignes = [{ owner: J, id: 'ebay_tokens', data: { refresh_token: 'rt-de-J', saved_at: 1 } }]; actives = act || []; journal = []; };
const rep = (c, s = 200) => new Response(s === 204 ? null : (typeof c === 'string' ? c : JSON.stringify(c)), { status: s, headers: { 'content-type': 'application/json' } });
const balise = (s, t) => (new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
const itemFake = (a) => `<Item><ItemID>${a.itemId}</ItemID><Title>${a.title}</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<QuantityAvailable>1</QuantityAvailable><SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold></SellingStatus><ListingDetails><StartTime>2026-12-01T10:00:00.000Z</StartTime><ViewItemURL>https://www.ebay.fr/itm/${a.itemId}</ViewItemURL></ListingDetails></Item>`;
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return String(h.Authorization || h.authorization || '') === 'Bearer ' + JWT_J ? rep({ id: J, email: 'j@exemple.test' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('ebay.com')) {
    const appel = h['X-EBAY-API-CALL-NAME'] || ''; const corps = String(opts.body || '');
    journal.push({ ou: 'ebay', appel, corps, u });
    if (u.includes('/identity/v1/oauth2/token')) return rep({ access_token: 'at-J', expires_in: 7200 });
    if (u.includes('/ws/api.dll')) {
      const x = (inner) => new Response(`<?xml version="1.0"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner}</${appel}Response>`, { status: 200, headers: { 'content-type': 'text/xml' } });
      if (appel === 'GetUser') return x('<User><UserID>julien_part</UserID><EIASToken>EIAS-J-1</EIASToken><Status>Confirmed</Status></User>');
      if (appel === 'GetMyeBaySelling') return x((/<ActiveList>/.test(corps) && actives.length ? `<ActiveList><ItemArray>${actives.map(itemFake).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>` : ''));
      if (appel === 'VerifyAddFixedPriceItem') return x('<Fees><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.0</Fee></Fee></Fees>');
      if (appel === 'AddFixedPriceItem') { const id = String(prochainId++); actives.push({ itemId: id, title: balise(corps, 'Title'), sku: balise(corps, 'SKU'), prix: balise(corps, 'StartPrice') }); return x(`<ItemID>${id}</ItemID><StartTime>2026-12-09T10:00:00.000Z</StartTime><EndTime>2027-01-08T10:00:00.000Z</EndTime>`); }
      return x('');
    }
    return rep({ orders: [], total: 0 });
  }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
  if (u.includes('/rest/v1/app_data')) {
    const q = decodeURIComponent(u);
    if (/select=owner&limit=1/.test(q)) return rep([]);
    if (m !== 'GET') { journal.push({ ou: 'base', m, q, corps: String(opts.body || '') }); return rep('', 201); }
    const id = (/[?&]id=eq\.([^&]*)/.exec(q) || [])[1], owner = (/[?&]owner=eq\.([^&]*)/.exec(q) || [])[1];
    const sel = (/[?&]select=([^&]*)/.exec(q) || [])[1];
    return rep(lignes.filter((r) => (!id || r.id === id) && (!owner || r.owner === owner)).map((r) => projette(r, sel)));
  }
  return rep({});
};
// La projection `select=` (alias:data->>champ) telle que PostgREST la rend : `->>` rend du TEXTE (§6.3).
const projette = (r, sel) => {
  if (!sel) return r;
  const out = {};
  for (const part of decodeURIComponent(sel).split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[alias] = r[src]; continue; }
    if (src === 'data') { out[alias] = r.data; continue; }
    let v = r.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (v != null && /->>[^>]*$/.test(src) && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (n) => { x.code = n; return x; }; x.json = (o) => { x.corps = o; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };

// ── extraire une déclaration d'App.jsx (fonction ou const) ──────────────────
function extraire(src, nom) {
  const m = new RegExp(`^(?:async )?function ${nom}\\(|^const ${nom} = `, 'm').exec(src);
  if (!m) return '';
  let i = m.index, prof = 0, vuCorps = false; const estFn = /function/.test(m[0]);
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') { prof++; if (c === '{') vuCorps = true; }
    else if (c === ')' || c === ']' || c === '}') { prof--; if (estFn && vuCorps && prof === 0 && c === '}') return src.slice(m.index, i + 1); if (!estFn && vuCorps && prof === 0 && c === '}' && src[i + 1] === ';') return src.slice(m.index, i + 2); }
    else if (!estFn && c === ';' && prof === 0) return src.slice(m.index, i + 1);
  }
  return '';
}

(async () => {
  let LD = null;
  await essaie('L0 src/ebay/lotDetails.js', async () => { LD = await imp('src/ebay/lotDetails.js'); });
  dit(!!LD, 'L0 la règle du lot, des cases et des défauts existe (src/ebay/lotDetails.js)');
  const fr = await imp('src/i18n/langues/fr/ebayLotDetails.js').then((m) => m.default).catch(() => null);
  const t = (k, v) => { let s = fr && fr[k]; if (s && typeof s === 'object') s = Number(v && v.n) === 1 ? s.one : s.other; return String(s || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : '')); };

  if (LD) {
    // ═══ L · LE LOT ═════════════════════════════════════════════════════════
    dit(LD.skuLot(['12', '015', 'b7']) === 'VRM-LOT-12-15-B7', 'L1 lot N°12, 015, b7 ⇒ SKU VRM-LOT-12-15-B7 (« 015 » = « 15 », « b7 » = « B7 »)', LD.skuLot(['12', '015', 'b7']));
    dit(JSON.stringify(LD.numerosDeSkuLot('VRM-LOT-12-15-B7')) === '["12","15","B7"]' && JSON.stringify(LD.numerosDeSkuLot('vrm-lot-12-15')) === '["12","15"]', 'L2 aller-retour : le SKU relu chez eBay rend les mêmes N°');
    dit(LD.skuLot(['12', '12']) === '' && LD.skuLot(['12', '012']) === '' && LD.numerosDeSkuLot('VRM-LOT-12-12') === null, 'L3 un N° en double ⇒ aucun lot (jamais deux fois le même article)');
    dit(LD.skuLot(['12']) === '' && LD.skuLot(['12', 'zz']) === '' && LD.skuLot([]) === '' && LD.skuLot(null) === '', 'L4 un seul article, un N° illisible ou rien ⇒ aucun lot');
    const treize = Array.from({ length: 13 }, (_, i) => String(i + 1));
    const longs = Array.from({ length: 8 }, (_, i) => String(100000 + i));
    dit(LD.skuLot(treize) === '' && LD.skuLot(longs) === '', 'L5 13 articles, ou un SKU de plus de 50 caractères ⇒ aucun lot (rien ne part coupé)');
    dit(LD.numerosDeSkuLot('VRM-12') === null && LD.numerosDeSkuLot('VRM-LOT-12') === null && LD.numerosDeSkuLot('VRM-LOT-12-15X') === null && LD.numerosDeSkuLot('XVRM-LOT-12-15') === null, 'L6 lecture STRICTE : un SKU simple ou déformé n\'est pas un lot');
    // 50 articles identiques (même titre, même marque) : seuls ceux qu'il a touchés partent.
    const cinquante = Array.from({ length: 50 }, (_, i) => ({ id: String(7100000000 + i), num: String(i + 1), title: 'Veste en jean bleue M', photos: [`https://img.test/${i + 1}-a.jpg`, `https://img.test/${i + 1}-b.jpg`] }));
    const touches = [cinquante[36], cinquante[3]];
    dit(LD.skuLot(touches.map((a) => a.num)) === 'VRM-LOT-37-4', 'L7 50 articles au même titre : le lot porte les N° touchés (37, 4), aucun autre');
    const ph = LD.photosDuLot(touches);
    dit(ph[0] === 'https://img.test/37-a.jpg' && ph[1] === 'https://img.test/4-a.jpg' && ph.length === 4 && ph.every((u) => /\/(37|4)-/.test(u)), 'L8 photos : la 1re de CHAQUE article d\'abord, puis la suite ; aucune d\'un autre', ph.join(' '));
    dit(LD.photosDuLot(Array.from({ length: 6 }, (_, i) => ({ photos: Array.from({ length: 10 }, (_, j) => `https://img.test/${i}-${j}.jpg`) }))).length === 24, 'L9 au plus 24 photos (la borne d\'eBay)');
    const p1 = LD.plancherLot([{ min: '30' }, { min: '25,50' }, { min: 40 }]);
    const p2 = LD.plancherLot([{ min: '30' }, { min: null }, { min: '' }]);
    const p3 = LD.plancherLot([{ min: null }, {}]);
    dit(p1.totalC === 9550 && p1.complet === true, 'L10 plancher = somme des prix mini (30 + 25,50 + 40 = 95,50 €)', JSON.stringify(p1));
    dit(p2.totalC === 3000 && p2.connus === 1 && p2.n === 3 && p2.complet === false, 'L11 un prix mini manque : « au moins », la couverture dite (1 sur 3)', JSON.stringify(p2));
    dit(p3.totalC === null && p3.connus === 0, 'L12 aucun prix mini ⇒ « — » (pas su), jamais 0 €', JSON.stringify(p3));

    // ═══ A · BOÎTE ET ACCESSOIRES ═══════════════════════════════════════════
    const d0 = LD.detailsPropres({ acc: { boite: true, etiquettes: false, facture: 'oui', inconnu: true } });
    dit(JSON.stringify(d0.acc) === '{"boite":true}', 'A1 seule une case COCHÉE compte (décochée, « oui » texte, clé inconnue ⇒ rien)', JSON.stringify(d0.acc));
    const attrs = [{ nom: 'Marque', valeurs: ['Levi\'s'] }, { nom: "Boîte d'origine", valeurs: ['Oui', 'Non'] }, { nom: 'With Papers', valeurs: ['Yes', 'No'] }, { nom: 'Avec étiquettes', valeurs: [] }];
    const corr = LD.aspectsAccessoires(attrs);
    dit(corr.boite && corr.boite.nom === "Boîte d'origine" && corr.boite.valeur === 'Oui' && corr.facture && corr.facture.valeur === 'Yes' && !corr.etiquettes && !corr.accessoires, 'A2 la caractéristique d\'eBay n\'est retenue que si la catégorie l\'a ET porte « oui » (liste vide ⇒ rien)', JSON.stringify(corr));
    dit(Object.keys(LD.aspectsAccessoires([{ nom: 'Couleur', valeurs: ['Oui'] }, { nom: 'Type', valeurs: ['Boîte'] }])).length === 0, 'A3 une catégorie sans elle ⇒ aucune caractéristique (dit dans la description seulement)');
    const det1 = { acc: { boite: true } };
    dit(LD.aspectsAvecAccessoires({ Marque: 'X' }, corr, [det1])["Boîte d'origine"] === 'Oui', 'A4 cochée + catégorie qui l\'a ⇒ « Boîte d\'origine : Oui » (la valeur d\'eBay)');
    dit(LD.aspectsAvecAccessoires({ "Boîte d'origine": 'Non' }, corr, [det1])["Boîte d'origine"] === 'Non', 'A5 jamais par-dessus SON choix');
    dit(!("Boîte d'origine" in LD.aspectsAvecAccessoires({}, corr, [det1, { acc: {} }])) && !("Boîte d'origine" in LD.aspectsAvecAccessoires({}, corr, [{ acc: {} }])), 'A6 un lot : seulement si CHAQUE article l\'a coché ; pas coché ⇒ rien');
    const descAcc = LD.composerDescription({ texte: 'Très propre.', articles: [{ num: '5', details: { acc: { boite: true, facture: true } } }], photos: [], t });
    dit(/Fourni avec : Boîte d'origine, Facture\./.test(descAcc.description) && !/Étiquettes|Accessoires/.test(descAcc.description), 'A7 la description dit ce qui est coché, et rien d\'autre', descAcc.description.slice(0, 160));

    // ═══ D · DÉFAUTS ═══════════════════════════════════════════════════════
    const avant = 'Veste portée deux fois.\nTaille M.';
    const sans = LD.composerDescription({ texte: avant, articles: [{ num: '5', details: {} }], photos: ['https://img.test/1.jpg'], t });
    dit(sans.description === avant && sans.conditionDescription === '' && sans.ajoute === false, 'D1 aucun défaut, aucune case, pas de lot ⇒ la description d\'avant AU CARACTÈRE PRÈS');
    dit(!/aucun d[ée]faut|sans d[ée]faut|no flaw|parfait/i.test(sans.description + sans.conditionDescription), 'D2 jamais « sans défaut » ni « aucun défaut » quand il n\'en a noté aucun');
    const ph3 = ['https://img.test/1.jpg', 'https://img.test/2.jpg', 'https://img.test/3.jpg'];
    const avec = LD.composerDescription({ texte: avant, articles: [{ num: '5', details: { defauts: [{ texte: 'Petite tache au col', photo: 'https://img.test/3.jpg' }, { texte: '  ', photo: '' }, { texte: 'Bouton recousu' }] } }], photos: ph3, t });
    const iBloc = avec.description.indexOf('Défauts'), iTexte = avec.description.indexOf('Veste portée');
    dit(iBloc >= 0 && iTexte > iBloc && avec.description.indexOf('<div') === 0, 'D3 le bloc des défauts est EN TÊTE de la description (avant son texte)', `bloc ${iBloc} · texte ${iTexte}`);
    dit(/<li>Petite tache au col \(photo 3\)<\/li><li>Bouton recousu<\/li>/.test(avec.description) && /<img src="https:\/\/img\.test\/3\.jpg"/.test(avec.description), 'D4 SES mots, la photo choisie montrée et son n° dans l\'annonce ; un défaut vide est jeté');
    dit(avec.conditionDescription === 'Défauts : Petite tache au col (photo 3) ; Bouton recousu', 'D5 ConditionDescription = ses défauts, mot pour mot', avec.conditionDescription);
    const hors = LD.composerDescription({ texte: '', articles: [{ num: '5', details: { defauts: [{ texte: 'Accroc', photo: 'https://img.test/9.jpg' }] } }], photos: ph3, t });
    dit(!/<img/.test(hors.description) && !/photo \d/.test(hors.conditionDescription), 'D6 une photo retirée de l\'annonce n\'est ni montrée ni citée');
    const long = LD.composerDescription({ texte: '', articles: [{ num: '5', details: { defauts: Array.from({ length: 10 }, () => ({ texte: 'x'.repeat(140) })) } }], photos: [], t });
    dit(long.conditionDescription.length <= 1000 && long.conditionDescription.length > 900 && LD.conditionDescriptionPropre('<b>a</b>').indexOf('<') < 0, 'D7 ConditionDescription bornée à 1000, sans balise', String(long.conditionDescription.length));
    const lot = LD.composerDescription({ texte: '', lot: true, photos: [], t, articles: [{ num: '37', titre: 'Veste en jean bleue M', details: { acc: { boite: true }, defauts: [{ texte: 'Accroc manche' }] } }, { num: '4', titre: 'Veste en jean bleue M', details: {} }] });
    dit(/Ce lot contient 2 articles/.test(lot.description) && /N°37 — Veste en jean bleue M · Fourni avec : Boîte/.test(lot.description) && /<li>N°4 — Veste en jean bleue M<\/li>/.test(lot.description), 'D8 un lot liste CHAQUE article avec son N° (et ce qui est coché pour lui seul)');
    dit(/<li>N°37 : Accroc manche<\/li>/.test(lot.description) && lot.conditionDescription === 'Défauts : N°37 : Accroc manche', 'D9 un défaut d\'un lot dit à quel N° il appartient');
    dit(LD.detailsVides(LD.avecDetails({}, '5', { acc: {}, defauts: [] })['5']) && !('5' in LD.avecDetails({ 5: { acc: { boite: true } } }, '005', { acc: {}, defauts: [] })), 'D10 tout retiré ⇒ la fiche du N° est retirée du registre (« 005 » = « 5 »)');
  }

  // ═══ S · LA ROUTE ═════════════════════════════════════════════════════════
  let route = null;
  await essaie('S0 api/ebay.js chargé', async () => { route = await imp('api/ebay.js'); });
  if (route) {
    const app = async (corps) => { journal = []; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + JWT_J }, body: corps }, res); return { code: res.code, corps: res.corps, j: journal.slice() }; };
    const item = { title: 'Lot de 2 articles', categoryId: '57988', price: '90', conditionId: '3000', photos: ['https://img.test/1.jpg'], aspects: { Marque: 'X' }, ebayGere: true };
    const add = (o) => o.j.find((x) => x.appel === 'AddFixedPriceItem');
    await essaie('S1', async () => {
      remettre();
      const o = await app({ action: 'publish', confirme: true, item: { ...item, lot: ['12', '015'], conditionDescription: 'Défauts : N°12 : Accroc' } });
      const a = add(o);
      dit(o.code === 200 && a && /<SKU>VRM-LOT-12-15<\/SKU>/.test(a.corps) && o.corps.sku === 'VRM-LOT-12-15', 'S1 un lot part sous le SKU VRM-LOT-12-15 (ses N°, relus par le serveur)', `HTTP ${o.code} ${o.corps && o.corps.error || ''}`);
      dit(a && /<ConditionDescription>Défauts : N°12 : Accroc<\/ConditionDescription>/.test(a.corps) && /<Quantity>1<\/Quantity>/.test(a.corps), 'S2 ConditionDescription émise, quantité 1');
      dit(a && !/<ShippingDetails>|FreeShipping|<ShippingServiceCost>/.test(a.corps), 'S3 aucune livraison posée par VRM (gérée par eBay, jamais gratuite)');
    });
    await essaie('S4', async () => {
      remettre();
      const o = await app({ action: 'publish', confirme: true, item: { ...item, numero: '22', conditionId: '1000', conditionDescription: 'Défauts : x' } });
      const a = add(o);
      dit(o.code === 200 && a && /<SKU>VRM-22<\/SKU>/.test(a.corps) && !/<ConditionDescription>/.test(a.corps), 'S4 un article seul : SKU VRM-22 inchangé ; neuf ⇒ aucune ConditionDescription');
      const o2 = await app({ action: 'publish', confirme: true, item: { ...item, numero: '23' } });
      dit(o2.code === 200 && add(o2) && !/<ConditionDescription>/.test(add(o2).corps), 'S5 sans défaut saisi ⇒ aucune ConditionDescription (rien n\'est inventé)');
    });
    await essaie('S6', async () => {
      const cas = [
        [{ ...item, lot: ['12', '15'], numero: '12' }, 'lot ET N° seul'],
        [{ ...item, lot: ['12', '12'] }, 'N° en double'],
        [{ ...item, lot: ['12'] }, 'un seul article'],
        [{ ...item, lot: ['12', '15'], quantity: '2' }, 'quantité 2'],
      ];
      const faux = [];
      for (const [it, nom] of cas) { remettre(); const o = await app({ action: 'publish', confirme: true, item: it }); if (!(o.code === 400 && !o.j.some((x) => x.ou === 'ebay' && /ws\/api/.test(x.u)))) faux.push(nom + ' ' + o.code); }
      dit(!faux.length, 'S6 lot + N° seul, doublon, un seul article, quantité 2 ⇒ refusés AVANT eBay', faux.join(' · '));
    });
    await essaie('S7', async () => {
      remettre([{ itemId: '120000000001', title: 'Veste', sku: 'VRM-15', prix: '40.0' }]);
      const o = await app({ action: 'publish', confirme: true, item: { ...item, lot: ['12', '15'] } });
      dit(o.code === 409 && !add(o), 'S7 la N°15 déjà en vente seule sur eBay ⇒ le lot ne part pas', `HTTP ${o.code}`);
      remettre([{ itemId: '120000000002', title: 'Lot', sku: 'VRM-LOT-12-15', prix: '90.0' }]);
      const o2 = await app({ action: 'publish', confirme: true, item: { ...item, numero: '15' } });
      const o3 = await app({ action: 'publish', confirme: true, item: { ...item, lot: ['15', '30'] } });
      dit(o2.code === 409 && !add(o2) && o3.code === 409 && !add(o3), 'S8 la N°15 dans un lot en vente ⇒ ni seule ni dans un autre lot', `HTTP ${o2.code} · ${o3.code}`);
      const o4 = await app({ action: 'publish', confirme: true, item: { ...item, numero: '16' } });
      dit(o4.code === 200 && add(o4), 'S9 un autre N° (16) part normalement');
    });
    await essaie('S10', async () => {
      remettre();
      const o = await app({ action: 'publish', item: { ...item, lot: ['12', '15'] } });
      dit(o.code === 400 && o.corps && o.corps.reason === 'confirmation' && !o.j.some((x) => x.ou === 'ebay'), 'S10 sans SA confirmation ⇒ rien ne part');
    });
  }

  // ═══ V · VENDU : chaque N° du lot passe par les chemins existants ═══════════
  await essaie('V', async () => {
    const APP = require(path.join(__dirname, '_source-app.cjs')).sourceAppDe(path.join(R, 'src', 'App.jsx'));
    const srcs = ['numLotEbay', 'numerosLigneEbay', 'numerosVendusEbay'].map((n) => extraire(APP, n));
    dit(srcs.every(Boolean), 'V0 `numerosLigneEbay` et `numerosVendusEbay` existent dans App.jsx');
    if (!srcs.every(Boolean) || !LD) return;
    const porteurs = { 12: 1, 15: 1, 4: 1, 37: 1, 22: 1 };   // une seule fiche par N° ; la N°99 n'a aucune fiche (« pas su »)
    const ctx = { _depuisEbay: new Map(), numerosDeSkuLot: LD.numerosDeSkuLot, cleNum: LD.cleNum, commandeEbayEngagee: (o) => !!o && o.annulee !== true,
      numEbayLu: (sku) => { const m = /^VRM-(\w+)$/.exec(String(sku || '')); const k = m ? LD.cleNum(m[1]) : ''; return k && porteurs[k] ? k : (k ? null : ''); },
      numLigneEbay: (o, li) => ctx.numEbayLu(li && li.sku) };
    vm.createContext(ctx);
    vm.runInContext(srcs.join('\n') + '\n;this.R = { numerosLigneEbay, numerosVendusEbay };', ctx);
    const cmd = (sku, extra) => ({ orderId: '01-' + sku, creationDate: '2026-12-09T10:00:00Z', lineItems: [{ sku, legacyItemId: '120000000009' }], ...(extra || {}) });
    const v = ctx.R.numerosVendusEbay([cmd('VRM-LOT-12-15'), cmd('VRM-22')]);
    dit(v && [...v].sort().join() === '12,15,22', 'V1 une commande eBay du lot VRM-LOT-12-15 vend la N°12 ET la N°15 (et VRM-22 la N°22)', v && [...v].join());
    dit([...ctx.R.numerosVendusEbay([cmd('VRM-LOT-12-99')])].join() === '12', 'V2 un N° du lot que personne ne porte (99) n\'est pas vendu — « pas su » ≠ vendu');
    dit(ctx.R.numerosVendusEbay([cmd('VRM-LOT-12-15', { annulee: true })]).size === 0, 'V3 commande annulée ⇒ rien de vendu');
    const ap = APP;
    dit(/for \(const n of numerosLigneEbay\(o, li\)\) pose\(n, 'eBay'\)/.test(ap) && /for \(const li of \(Array\.isArray\(o\.lineItems\) \? o\.lineItems : \[\]\)\) for \(const n of numerosLigneEbay\(o, li\)\) \{\n\s+const ids = parNum\.get\(n\)/.test(ap), 'V4 « déjà vendu » (toutes plateformes) et « à retirer de Vinted » passent par la même règle');
  });

  // ═══ B · BRANCHEMENT ═════════════════════════════════════════════════════
  const EB = lire('src/ecrans/Ebay.jsx');
  dit(/composerDescription\(\{ texte: descriptionEbayPropre\(d\.description\)/.test(EB) && /conditionDescription: comp\.conditionDescription/.test(EB) && /lot: lotN/.test(EB), 'B1 le formulaire (vérifier, publier, programmer) compose la description par LA règle et envoie le lot');
  dit(/if \(b\.item\.lot && !\(opts && opts\.dejaConfirme\)\) \{\s*const ok = await askConfirm\(/.test(EB) && /b\.item\.lot\.map\(\(n\) => 'N°(?:\\u00a0| )?' \+ n\)/.test(EB), 'B2 le lot ne part qu\'après SA confirmation, qui nomme chaque N°');
  // (24 déc.) Depuis le récapitulatif « Avant de publier » (`dejaConfirme`), c'est LUI qui nomme chaque N° du lot.
  { const RC = lire('src/ebay/RecapPublierEbay.jsx');
    dit(/case 'lot': return tr\('epubl\.ligne\.lot\.v', \{ liste: \(v\.liste \|\| \[\]\)\.map\(\(n\) => 'N°' \+ n\)/.test(RC), 'B2b le récapitulatif avant de publier (qui vaut confirmation) nomme chaque N° du lot'); }
  dit(/aspectsAvecAccessoires\(asp, cat\.accAspects/.test(EB) && /DetailsArticleEbay/.test(EB) && /PlancherLotEbay/.test(EB), 'B3 cases, défauts et plancher sont à l\'écran et branchés');
  dit(/'vrm_ebay_details',/.test(lire('src/App.jsx')), 'B4 le registre des cases et défauts est synchronisé (SYNC_KEYS), écrit sur SON geste');
  const COMPOSANT = lire('src/ebay/LotDetailsEbay.jsx');
  const enDur = (COMPOSANT.match(/>\s*[A-Za-zÀ-ÿ][^<>{}]{3,}\s*</g) || []).filter((s) => !/^>\s*N°/.test(s));
  dit(COMPOSANT.length > 0 && !enDur.length, 'B5 aucun texte en dur dans les morceaux du formulaire (tout passe par tr())', enDur.slice(0, 3).join(' | '));
  const boutons = (COMPOSANT.match(/<button[^>]*>/g) || []);
  dit(boutons.length > 0 && boutons.every((b) => /className="sb-(touche|lien|rond|btn-plein)"/.test(b)), 'B6 les boutons ont l\'une des quatre formes', String(boutons.filter((b) => !/className="sb-/.test(b)).length));
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const d = await imp(`src/i18n/langues/${lg}/ebayLotDetails.js`).then((m) => m.default).catch(() => null);
    const tout = d ? JSON.stringify(d) : '';
    dit(!!d && Object.keys(d).length === Object.keys(fr || {}).length && !/\bpaires?\b|pointure|sneaker|basket|chaussure|gratuit|free shipping/i.test(tout), `B7 ${lg} : les textes existent, sans « paire », « pointure » ni « gratuit »`);
  }

  if (copie) { try { fs.rmSync(copie, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-lot-boite-defauts : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
