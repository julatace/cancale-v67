require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « REPUBLIER » D'UNE ANNONCE LEBONCOIN : SES PHOTOS RETOUCHÉES DANS VRM (21 déc. 2026, repub-lbc-photos,
//  ext. `repubretoucheslbc`). Julien a validé que SES retouches (tourner, recadrer, retirer, réordonner) valent aussi sur Leboncoin.
//  La vraie app construite (dist/), base INVENTÉE (la fiche du N°3201 de gestes-partout.cjs), photos INVENTÉES, aucune donnée réelle.
//  « Connecté » = l'extension de CE navigateur (le protocole de bridge.js : `ready`, puis `etat:result`) dont l'onglet porte le
//  compte Leboncoin L1 (sa présence `presence_aaaaaaaaaaaaaaaa`) — Leboncoin republie par le panneau de CE navigateur seulement.
//    L1 la fiche → « Republier » → la rangée Leboncoin ouvre la feuille « Republier » de l'app pour Leboncoin
//       (`data-choix-site="leboncoin"`, écran `data-rs-lbc`), l'ordre coffre → suppression → mise en ligne, SES photos
//       (celles de l'annonce Leboncoin : l'annonce Vinted n'est pas en ligne), « Continuer sur Leboncoin » ;
//    L2 ouvrir la feuille n'écrit rien et n'ouvre pas le panneau ;
//    L3 une photo retirée dans l'éditeur : la tuile le dit ;
//    L4 « Continuer » : SON plan (la photo retirée) est RANGÉ dans `vrm_repub_photos_lbc` sous l'identifiant de l'annonce
//       Leboncoin, PUIS le panneau s'ouvre (jamais avant l'écriture) ; la feuille se ferme ;
//    L5 rien touché ⇒ aucun plan ne voyage (la ligne n'est pas écrite), le panneau s'ouvre ;
//    L6 l'article a UNE annonce Vinted en ligne ⇒ la feuille montre les photos de la fiche Vinted (ce que la remise publiera) ;
//    L7 rien ne déborde, cibles 44 px au doigt, contrastes, aucune erreur de page.
//  390 tactile et 1512, clair et sombre. `VUES=390` `THEMES=clair` `SHOTS=<dossier>`.
//  Captures : republier-lbc-{390|1512}-{clair|sombre}-{1-feuille,2-retiree,3-vinted}.png.
//  §6.1 : sur le code d'avant (claude/repub-photos-20dec), la rangée Leboncoin ouvre le panneau tout de suite : L1–L5 rouges.
//  Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const FD = require('./fiche-directe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-republier-lbc-photos');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const J = 86400000;
const VER = '5.741.0';   // la version qui sait `repubretoucheslbc` (EXT_CAPACITES) — renumérotée par le train
const ID_LBC = '2900003201', ID_V = 7699993201;
const LBC_PH = [0, 1, 2, 3].map((i) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/ab/cd/ef/banc3201${i}.jpg?rule=ad-large`);
const V_PH = [0, 1, 2].map((i) => `https://images1.vinted.net/t/01_00a${i}_BancVintedPhoto3201x${i}/f800/1.jpeg?s=abc`);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const sansToasts = (pg) => pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
const cliquer = async (pg, sel) => { try { await pg.locator(sel).first().click({ timeout: 4000 }); } catch (_) { await pg.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); }, sel); } };

// La fiche du N°3201 (la base de gestes-partout.cjs) : Vinted (en ligne ou masquée), Leboncoin relié à la main, eBay par SKU.
function baseLbc({ vintedEnLigne }) {
  const b = FD.baseDirecte();
  const m = b.main[0].data, num = m.vinted_annonce_numeros;
  const uid = b.accounts[0].vinted_user_id;
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  const lst = b.rows.find((r) => r.id === `harvest_${uid}_listings`);
  const enl = b.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  const lbc = b.rows.find((r) => r.id === 'lbc_listings');
  const eb = b.rows.find((r) => r.id === 'ebay_listings');
  lst.data.payload.items.push({ id: ID_V, title: 'Nike Air Max 1 rouge taille 42', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '85.0', currency_code: 'EUR' },
    is_closed: false, is_hidden: !vintedEnLigne, is_draft: false, favourite_count: 7, view_count: 112, created_at_ts: iso(12), photo: { url: V_PH[0], high_resolution: { timestamp: Math.floor((Date.now() - 12 * J) / 1000) } } });
  num[ID_V] = { numero: '3201', num: '3201', accountId: String(uid), numberedAt: iso(12), title: 'Nike Air Max 1 rouge taille 42', photo: V_PH[0], price: { amount: '85.0', currency_code: 'EUR' }, buyPrice: '40' };
  if (enl && vintedEnLigne) { enl.data.ids.push(ID_V); enl.data.items.push({ id: ID_V, title: 'Nike Air Max 1 rouge taille 42' }); enl.data.n = enl.data.ids.length; }
  m.vinted_used_nums.push(3201);
  lst.data.nItems = lst.data.payload.items.length; lst.data.payload.pagination = { total_entries: lst.data.payload.items.length };
  lbc.data.items[ID_LBC] = { subject: 'Nike Air Max 1 rouge 42', price: 90, status: 'active', url: `https://www.leboncoin.fr/ad/chaussures/${ID_LBC}`, images: LBC_PH, publieeLe: iso(5), stats: { favoris: 4 }, accountName: 'boutique_lbc', account: 'lbc-account:L1' };
  m.vrm_lbc_liens[ID_LBC] = '3201';
  eb.data.items.push({ itemId: '5553201', sku: 'VRM-3201', price: '95.00', currency: 'EUR', title: 'Nike Air Max 1 rouge taille 42', depuis: iso(8), photo: V_PH[0], observateurs: 3 });
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: new Date().toISOString() };
  // Les photos de la fiche Vinted (ce que la remise Leboncoin reprend quand l'annonce Vinted est en ligne) : `vinted_item_details`.
  const det = b.rows.find((r) => r.id === 'vinted_item_details');
  if (det) det.data[ID_V] = { photos: V_PH }; else b.rows.push({ id: 'vinted_item_details', data: { [ID_V]: { photos: V_PH } } });
  b.rows.push({ id: 'presence_aaaaaaaaaaaaaaaa', data: { v: 1, at: iso(0), atMs: Date.now(), ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: String(uid), nom: 'vendeur_1' }, { site: 'leboncoin', id: 'L1', nom: 'boutique_lbc' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  return { b, uid };
}

// L'extension de CE navigateur (le protocole de bridge.js) : son onglet porte le compte Leboncoin L1. Chaque message reçu est
// noté (`window.__vmrMsgs`) avec l'heure : l'ouverture du panneau se juge par rapport à l'écriture du plan.
async function extensionIci(pg, uid) {
  await pg.addInitScript(({ VER, owner, uid }) => {
    window.__vmrMsgs = []; window.__ouverts = []; window.__plans = [];
    // Le panneau s'ouvre par un onglet (src/ouvrirPanneau.js, `window.open`) : noté, avec l'heure, jamais ouvert pour de vrai.
    window.open = (u) => { window.__ouverts.push({ t: performance.now(), u: String(u) }); return {}; };
    // L'écriture du plan (`vrm_repub_photos_lbc`), notée avec l'heure : le panneau ne s'ouvre qu'APRÈS elle.
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => { const m = String((o && o.method) || 'GET').toUpperCase(), corps = o && typeof o.body === 'string' ? o.body : '';
      if (m !== 'GET' && /app_data/.test(String(u)) && /vrm_repub_photos_lbc/.test(String(u) + corps)) window.__plans.push({ t: performance.now(), m, corps });
      return f0(u, o); };
    const etat = { ok: true, version: VER, code: VER, ext: 'abcdefghijklmnopabcdefghijklmnop', vrm: { ok: true, connecte: true, expiree: false, email: 'vendeur.exemple@exemple.test', user_id: owner, cloisonne: true },
      vinted: { uid: String(uid), login: 'vendeur_1' }, cmds: {}, fileReseau: [], rapport: true, origine: 'zip', capte: { coupe: false },
      ici: { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: 1, leboncoin: 1, vestiaire: 0 }, comptesOnglets: [String(uid)], vus: { vinted: { [String(uid)]: Date.now() - 60000 } }, verrou: null, ouverture: null } };
    window.addEventListener('message', (e) => {
      const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object' || typeof d.__vmr !== 'string' || /:result$|^ready$/.test(d.__vmr)) return;
      if (d.__vmr !== 'ping' && d.__vmr !== 'etat') window.__vmrMsgs.push({ t: performance.now(), m: d.__vmr, d: JSON.stringify(d).slice(0, 400) });
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: VER, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat }, '*');
      else if (d.reqId) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: { ok: true } }, '*');
    });
  }, { VER, owner: P.UID, uid });
}

const mesureFeuille = () => {
  const f = document.querySelector('[data-choix-site]');
  if (!f) return null;
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const ecran = f.querySelector('[data-rs-lbc]');
  const bande = f.querySelector('[data-rt-bande]');
  const tuiles = [...f.querySelectorAll('[data-rt-tuile]')];
  const cont = f.querySelector('[data-rs-lbc-continuer]');
  return { site: f.getAttribute('data-choix-site'), lbc: !!ecran, ordre: [...f.querySelectorAll('[data-rs-ordre-pas]')].map((x) => x.getAttribute('data-rs-ordre-pas')),
    bande: bande ? bande.getAttribute('data-rt-bande') : null, tuiles: tuiles.length, retirees: tuiles.filter((t) => t.getAttribute('data-rt-tuile-retiree') === '1').map((t) => t.getAttribute('data-rt-tuile')),
    tuilesOk: tuiles.filter((t) => { const b = t.querySelector('button'); return b && !b.disabled; }).length,
    etat: (f.querySelector('[data-rt-article-etat]') || {}).getAttribute ? f.querySelector('[data-rt-article-etat]').getAttribute('data-rt-article-etat') : null,
    continuer: cont && vis(cont) ? cont.innerText.trim() : null, phrase: vis(f.querySelector('[data-rs-phrase-lbc]')), erreur: !!f.querySelector('[data-rs-lbc-erreur]'),
    pleins: [...f.querySelectorAll('.sb-btn-plein, .n-bouton-plein, [data-variante="plein"]')].filter(vis).length,
    deborde: document.documentElement.scrollWidth - innerWidth };
};

async function scenario(nav, W, th, { vintedEnLigne, retirer }) {
  const sombre = th === 'sombre', tel = W < 600;
  const suf = `${W}-${th}`, nomS = vintedEnLigne ? 'vinted' : retirer ? 'retiree' : 'intact';
  const { b, uid } = baseLbc({ vintedEnLigne });
  const o = await P.ouvrir(nav, { W: tel ? 390 : 1512, sombre, b, url: '/?tab=journee', api: B.apiVolume, dsf: DSF });
  const ecrits = [];
  try {
    await extensionIci(o.pg, uid);
    // Les photos Leboncoin (un autre domaine, avec CORS) : de vraies images, la retouche les lit.
    const img = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
    const servirImg = (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: img });
    // La ligne `vrm_repub_photos_lbc` comme la vraie base : lue projetée, créée par un POST `return=representation` qui rend la
    // ligne écrite (modifierLigneCas, src/ligneCas.js), gardée pour la relecture.
    const plansLigne = [];
    await o.pg.route(/\/rest\/v1\/app_data/, (r) => {
      const u = decodeURIComponent(r.request().url()), m = r.request().method();
      const corps = r.request().postData() || '';
      if (!/vrm_repub_photos_lbc/.test(u + corps)) return r.fallback();
      if (m === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(plansLigne.map((x) => ({ data: x.data }))) });
      let l = null; try { l = JSON.parse(corps); } catch (_) {}
      l = Array.isArray(l) ? l[0] : l;
      if (m === 'POST' && l && l.data) { plansLigne.length = 0; plansLigne.push(l); return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([l]) }); }
      if (m === 'PATCH' && l && l.data && plansLigne[0]) { plansLigne[0].data = l.data; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([plansLigne[0]]) }); }
      return r.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"banc : forme inattendue"}' });
    });
    await o.ctx.route(/img\.leboncoin\.fr/, servirImg);   // le service worker de l'app va les chercher lui-même (routes du contexte)
    await o.pg.route(/img\.leboncoin\.fr/, servirImg);
    o.pg.on('request', (r) => { const u = decodeURIComponent(r.url()); if (r.method() !== 'GET' && /rest\/v1\/app_data/.test(u) && /vrm_repub_photos_lbc/.test(u + (r.postData() || ''))) ecrits.push({ t: Date.now(), body: r.postData() || '' }); });
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1500); await sansToasts(o.pg);
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '3201' })));
    await o.pg.waitForSelector('[data-fiche-paire="3201"]', { timeout: 12000 }).catch(() => {});
    // Au téléphone, « Partout » vit sous « ⋯ » → « Plus » (la feuille du reste de la fiche, src/natif/ecrans/Fiche.jsx).
    if (tel) {
      await attendre(o.pg, () => !!document.querySelector('[data-fd-v4-plus]'), 15000);
      await o.pg.waitForTimeout(1500);
      await cliquer(o.pg, '[data-fd-v4-plus]');
      await attendre(o.pg, () => !!document.querySelector('[data-fd-v4-reste]'), 8000);
      await o.pg.waitForTimeout(500);
      await cliquer(o.pg, '[data-fd-v4-reste]');
    }
    await attendre(o.pg, () => { const s = document.querySelector('section[data-gp]'); return !!s && /leboncoin/.test(s.getAttribute('data-gp-sites') || ''); }, 20000);
    const pret = await attendre(o.pg, () => { const p = document.querySelector('[data-gp-site="leboncoin"][data-gp-geste="republier"]'); return !!p && p.getAttribute('data-gp-cellule') === 'action'; }, 20000);
    const raison = await o.pg.evaluate(() => { const p = document.querySelector('[data-gp-site="leboncoin"][data-gp-geste="republier"]'); return p ? [p.getAttribute('data-gp-cellule'), p.getAttribute('data-gp-raison')] : null; });
    if (!pret) await o.pg.screenshot({ path: path.join(SHOTS, `republier-lbc-${suf}-0-${nomS}-pas-pret.png`) });
    const gp = await o.pg.evaluate(() => { const s = document.querySelector('section[data-gp]'); return s ? { sites: s.getAttribute('data-gp-sites'), c: [...s.querySelectorAll('[data-gp-cellule]')].map((c) => c.getAttribute('data-gp-site') + ':' + c.getAttribute('data-gp-geste') + ':' + c.getAttribute('data-gp-cellule') + ':' + (c.getAttribute('data-gp-raison') || '')) } : { fiche: !!document.querySelector('[data-fiche-paire]') }; });
    if (!dit(pret, `L0 ${suf} ${nomS} : l'extension d'ici porte Leboncoin ⇒ « Republier » Leboncoin disponible`, { raison, gp })) return;
    await cliquer(o.pg, '[data-gp-groupe="republier"]');
    await attendre(o.pg, () => !!document.querySelector('[data-gp-feuille="republier"] [data-gp-site="leboncoin"]'), 8000);
    await o.pg.waitForTimeout(500);
    const avantMsgs = await o.pg.evaluate(() => window.__vmrMsgs.length);
    await cliquer(o.pg, '[data-gp-feuille="republier"] [data-gp-site="leboncoin"]');
    const ouverte = await attendre(o.pg, () => !!document.querySelector('[data-choix-site]'), 10000);
    await attendre(o.pg, () => { const e = document.querySelector('[data-rt-article-etat]'); return !!e && e.getAttribute('data-rt-article-etat') !== 'attente'; }, 12000);
    await o.pg.waitForTimeout(1200);
    const f = await o.pg.evaluate(mesureFeuille);
    const msgs0 = await o.pg.evaluate((n) => window.__vmrMsgs.slice(n), avantMsgs);
    await o.pg.screenshot({ path: path.join(SHOTS, `republier-lbc-${suf}-${vintedEnLigne ? '3-vinted' : retirer ? '2-avant' : '1-feuille'}.png`) });
    if (!dit(ouverte && !!f && f.site === 'leboncoin' && f.lbc, `L1 ${suf} ${nomS} : la rangée Leboncoin ouvre la feuille « Republier » de l'app pour Leboncoin`, { f, msgs0 })) return;
    dit(f.ordre.join(',') === 'coffre,suppression,enligne', `L1 ${suf} ${nomS} : l'ordre coffre → suppression → mise en ligne`, f.ordre);
    const voulu = (vintedEnLigne ? V_PH : LBC_PH).length;
    dit(f.tuiles === voulu && f.tuilesOk === voulu && f.etat === 'intact', `L${vintedEnLigne ? 6 : 1} ${suf} ${nomS} : SES ${voulu} photos (${vintedEnLigne ? 'la fiche Vinted, en ligne' : "l'annonce Leboncoin"}), retouchables`, f);
    if (vintedEnLigne) dit(/BancVintedPhoto3201/.test(f.bande || '') && !/banc3201/.test(f.bande || ''), `L6 ${suf} : les photos de la fiche Vinted, pas celles de l'annonce Leboncoin`, f.bande);
    else dit(/banc32010/.test(f.bande || ''), `L1 ${suf} ${nomS} : les photos de l'annonce Leboncoin`, f.bande);
    dit(!!f.continuer && /Leboncoin/.test(f.continuer) && f.phrase && f.pleins <= 1, `L1 ${suf} ${nomS} : « Continuer sur Leboncoin », la phrase « tu confirmes dans le panneau », un plein au plus`, f);
    const ouv0 = await o.pg.evaluate(() => window.__ouverts.length);
    dit(!ecrits.length && !ouv0, `L2 ${suf} ${nomS} : ouvrir la feuille n'écrit rien et n'ouvre pas le panneau`, { ecrits: ecrits.length, ouv0 });
    if (retirer) {
      await cliquer(o.pg, '[data-rt-tuile] button');
      await attendre(o.pg, () => !!document.querySelector('[data-rt-retirer]'), 10000);
      await o.pg.waitForTimeout(600);
      // L'éditeur garde SA mise en page même quand les cartes des retours (`vrm-rt-*`, styles-retours-cartes.css) sont chargées :
      // une grille plein écran, les barres centrées, « Annuler » lisible sur le noir.
      const ed = await o.pg.evaluate(() => { const e = document.querySelector('[data-rt]'); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        const b = e.querySelector('[data-rt-annuler]').closest('div'), rb = b.getBoundingClientRect(), a = e.querySelector('[data-rt-annuler]');
        const lum = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
        const regles = []; const fouiller = (rs) => { for (const x of rs) { if (x.cssRules && !x.selectorText) { try { fouiller(x.cssRules); } catch (_) {} continue; } try { if (x.selectorText && x.style.color && a.matches(x.selectorText)) regles.push((x.style.getPropertyPriority('color') ? '!' : '') + x.selectorText.slice(0, 200) + ' => ' + x.style.color); } catch (_) {} } };
        for (const sh of document.styleSheets) { try { fouiller(sh.cssRules); } catch (_) {} }
        return { regles: true ? regles : undefined, disp: cs.display, plein: Math.round(r.top) === 0 && Math.round(r.height) === innerHeight && Math.round(r.width) === innerWidth, centre: Math.abs(rb.left + rb.right - innerWidth) <= 2, annuler: lum(getComputedStyle(a).color), fond: cs.backgroundColor }; });
      await o.pg.screenshot({ path: path.join(SHOTS, `republier-lbc-${suf}-2-editeur.png`) });
      dit(!!ed && ed.disp === 'grid' && ed.plein && ed.centre, `L3 ${suf} : l'éditeur, plein écran, ses barres centrées (même avec les cartes des retours chargées)`, ed);
      dit(!!ed && ed.annuler > 0.7, `L3 ${suf} : « Annuler » lisible sur le noir de l'éditeur`, ed);
      await cliquer(o.pg, '[data-rt-mode="ordre"]');
      await attendre(o.pg, () => !!document.querySelector('[data-rt-retirer="retirer"]'), 6000);
      await cliquer(o.pg, '[data-rt-retirer="retirer"]');
      await o.pg.waitForTimeout(300);
      await cliquer(o.pg, '[data-rt-ok]');
      await attendre(o.pg, () => !document.querySelector('[data-rt-ok]'), 8000);
      await o.pg.waitForTimeout(800);
      const g = await o.pg.evaluate(mesureFeuille);
      await o.pg.screenshot({ path: path.join(SHOTS, `republier-lbc-${suf}-2-retiree.png`) });
      dit(!!g && g.retirees.length === 1 && g.etat === 'retouche', `L3 ${suf} : une photo retirée ⇒ la tuile le dit`, g);
      var retiree = g && g.retirees[0];
    }
    // La mesure de la feuille (cibles, contrastes) avant de partir.
    const q = await o.pg.evaluate(P.mesurer, { tactile: tel, sombre, racines: ['[data-choix-site]'] });
    dit(!q.cibles.length, `L7 ${suf} ${nomS} : cibles ≥ ${tel ? 44 : 32} px (${q.nCibles})`, q.cibles.slice(0, 4));
    dit(!q.contraste.length, `L7 ${suf} ${nomS} : contrastes ≥ 4,5:1 (${q.nTextes} textes)`, q.contraste.slice(0, 4));
    dit(f.deborde <= 0, `L7 ${suf} ${nomS} : rien ne déborde`, f.deborde);
    const n0 = await o.pg.evaluate(() => window.__ouverts.length);
    await cliquer(o.pg, '[data-rs-lbc-continuer]');
    await attendre(o.pg, () => !document.querySelector('[data-choix-site]'), 10000);
    await o.pg.waitForTimeout(1500);
    const apres = await o.pg.evaluate((n) => ({ ouverts: window.__ouverts.slice(n), plans: window.__plans, feuille: !!document.querySelector('[data-choix-site]') }), n0);
    const ouv = apres.ouverts[0];
    if (retirer) {
      const corps = apres.plans.map((x) => x.corps).join('\n');
      dit(apres.plans.length >= 1 && corps.includes(`"${ID_LBC}"`) && !!retiree && corps.includes(retiree), `L4 ${suf} : SON plan (la photo retirée) rangé sous l'annonce Leboncoin ${ID_LBC}`, corps.slice(0, 500));
      dit(!!ouv && apres.plans.length >= 1 && apres.plans[apres.plans.length - 1].t < ouv.t, `L4 ${suf} : le plan est écrit AVANT que le panneau s'ouvre`, apres);
    } else dit(!apres.plans.length && !ecrits.length, `L5 ${suf} ${nomS} : rien touché ⇒ aucun plan écrit`, apres.plans);
    dit(apres.ouverts.length === 1 && /leboncoin/i.test(ouv.u) && !apres.feuille, `L4 ${suf} ${nomS} : « Continuer » ferme la feuille et ouvre le panneau Leboncoin de l'extension, une fois`, apres.ouverts);
    if (retirer) await o.pg.screenshot({ path: path.join(SHOTS, `republier-lbc-${suf}-4-apres.png`) });
    dit(!o.erreurs.length, `L7 ${suf} ${nomS} : aucune erreur de page`, o.erreurs.slice(0, 3));
  } catch (err) { dit(false, `L ${suf} ${nomS} : le banc a rencontré une erreur`, String(err && err.stack || err)); }
  finally { await o.ctx.close().catch(() => {}); }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Republier Leboncoin, SES photos · ${W} · ${th}`);
      await scenario(nav, W, th, { vintedEnLigne: false, retirer: true });
      if (W === LARG[0] && th === THEMES[0]) { await scenario(nav, W, th, { vintedEnLigne: false, retirer: false }); await scenario(nav, W, th, { vintedEnLigne: true, retirer: false }); }
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
