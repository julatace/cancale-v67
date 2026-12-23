// Banc : PUBLIER SUR eBAY — livraison choisie, récapitulatif avant « Publier », publication automatique, série
// (11 déc., lot ebay-publier). Rendu réel (dist/), FAUX eBay (/api/ebay), données INVENTÉES (aucune ligne réelle,
// §2.3). 390 px tactile et 1512 px, clair ET sombre ; captures scripts/bancs/captures/ebay-publier-*.png (à REGARDER, §6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-publier.cjs
// On exige :
//   L. la livraison : « Gérée par eBay » par défaut et ce que verra l'acheteur ; « Mes règles eBay » lit SES règles
//      chez eBay, n'en choisit AUCUNE seule, puis dit « L'acheteur choisit : … » ; règles « pas su » ⇒ bloqué, dit ;
//   R. le récapitulatif : complet ⇒ « Publier » allumé (un seul bouton plein), le publish part UNE fois sans autre
//      confirmation, avec SA règle et sans port ; incomplet ⇒ blocages en haut, « Publier » éteint et sa raison ;
//      toucher un blocage mène au bloc à corriger ;
//   A. Réglages eBay : « Publier seul sur eBay les nouveaux articles » éteint par défaut ; « À compléter pour eBay · N » ;
//   S. Publier les brouillons en série : un refus d'eBay au milieu, la suite part, chaque résultat dit ;
//   G. 390 : aucun défilement horizontal ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const CAPT = path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7967;
const MAINTENANT = Date.parse('2026-12-11T09:00:00.000Z');
const iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: 'u1', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');

// L'article à vendre : sa fiche N° + ses photos captées (inventées).
const NUMS = { '111': { numero: '401', title: 'Veste en laine bleue', photo: 'https://img.example/cover.jpg', numberedAt: MAINTENANT } };
const DETAILS = { '111': { description: 'Veste en laine, portée deux fois.', photos: ['https://img.example/1.jpg', 'https://img.example/2.jpg', 'https://img.example/3.jpg'] } };
const LISTINGS = { id: 'harvest_u1_listings', data: { capturedAt: iso(MAINTENANT), payload: { items: [{ id: '111', is_closed: false, nPhotos: 3, status: 'Très bon état', price: { amount: '87.0', currency_code: 'EUR' } }] } } };
// SES règles d'expédition, telles que la route `parametres` les rend (api/_lib/ebay-parametres.js `lirePolitiques`).
const REGLES = [
  { id: '6100000001', nom: 'Relais et domicile', delai: 2, services: [{ code: 'FR_MondialRelay', nom: 'Mondial Relay', international: false, prixC: 490, offert: false, relais: true }, { code: 'FR_ColissimoLabel', nom: 'Colissimo Label', international: false, prixC: 750, offert: false, relais: false }, { code: 'FR_ColissimoInternational', nom: 'Colissimo International', international: true, prixC: 1900, offert: false, relais: false }], international: true, relais: true, portOffert: false, calcule: false },
  { id: '6100000002', nom: 'Port offert', delai: 1, services: [{ code: 'FR_ColissimoLabel', nom: 'Colissimo Label', international: false, prixC: 0, offert: true, relais: false }], international: false, relais: false, portOffert: true, calcule: false },
];
// Le journal de la publication automatique : deux articles attendent un geste, un est parti.
const JOURNAL = [
  { at: MAINTENANT - 3600000, moteur: 'vinted', vinted: '9001', num: '412', etat: 'saute', raison: 'a-completer', compte: 'principal' },
  { at: MAINTENANT - 7200000, moteur: 'vinted', vinted: '9002', num: '415', etat: 'refuse', raison: 'La catégorie 15709 n’accepte pas cet état.', compte: 'principal' },
  { at: MAINTENANT - 9000000, moteur: 'vinted', vinted: '9003', num: '409', etat: 'fait', itemId: '110000000409', compte: 'principal' },
];
const BROUILLON = (id, num, titre, prix) => ({ id, pairId: '80' + num, numero: num, titre, prix, quantite: '1', etat: '3000', description: titre + ', bon état.', photos: ['https://img.example/' + id + '.jpg'],
  categorie: { id: '57988', nom: 'Manteaux, vestes', requis: [] }, aspects: { Marque: 'Maison inventée', Couleur: 'Bleu' }, cover: 'https://img.example/' + id + '.jpg', creeLe: MAINTENANT - 3600000, majLe: MAINTENANT - 3600000, etatBrouillon: 'brouillon', verif: null, envoi: null });

let rows = [], envois = [], drap = {};
const remettre = (o = {}) => {
  drap = o;
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_orders', data: { orders: [], capturedAt: MAINTENANT } },
    { id: 'ebay_messages', data: { nonLus: 0, complet: true, capturedAt: MAINTENANT } },
    { id: 'ebay_brouillons', data: { items: o.serie ? { 'b-1': BROUILLON('b-1', '421', 'Veste en jean', '45'), 'b-2': BROUILLON('b-2', '422', 'Manteau long', '80'), 'b-3': BROUILLON('b-3', '423', 'Blouson cuir', '120') } : {}, majAt: MAINTENANT } },
    LISTINGS,
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, nums]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['401']));
    localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
  } catch (_) {} }, [!!sombre, NUMS]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const brut = metaVersData(route.request().url());
    const u = decodeURIComponent(brut);
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    const m = route.request().method();
    if (m === 'PATCH') {
      // PostgREST : PATCH gardé par `data->>rev` (comparer-et-échanger) ; la ligne rendue si `return=representation`.
      let corps = {}; try { corps = JSON.parse(route.request().postData() || '{}'); } catch (_) {}
      const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1];
      const g = /data->>rev=(eq\.(\d+)|is\.null)/.exec(u);
      const i = rows.findIndex((r) => r.id === id);
      const revLigne = i >= 0 && rows[i].data && Number.isSafeInteger(rows[i].data.rev) ? rows[i].data.rev : null;
      const tient = !g || (g[1] === 'is.null' ? revLigne === null : revLigne === Number(g[2]));
      if (i < 0 || !tient || !corps.data) return j([]);
      rows[i] = { id, data: corps.data };
      return j(/return=representation/.test(route.request().headers().prefer || '') ? [{ id }] : []);
    }
    if (m !== 'GET') {
      try { for (const l of [].concat(JSON.parse(route.request().postData() || 'null') || [])) { if (!l || !l.id || !l.data) continue; const i = rows.findIndex((r) => r.id === l.id); if (i >= 0) rows[i] = { id: l.id, data: l.data }; else rows.push({ id: l.id, data: l.data }); } } catch (_) {}
      let lignes = []; try { lignes = [].concat(JSON.parse(route.request().postData() || 'null') || []).filter((l) => l && l.id).map((l) => ({ id: l.id })); } catch (_) { lignes = []; }
      return j(/return=representation/.test(route.request().headers().prefer || '') ? lignes : []);
    }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if (/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(brut, DETAILS));
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\_/g, '_').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { ko: { raison: 'scope', erreur: 'x' } }, trafic: { ko: { raison: 'scope', erreur: 'x' } }, sante: { ko: { raison: 'scope', erreur: 'x' } }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'parametres') return drap.passu ? j({ ok: false, error: 'eBay muet' }, 502) : j({ ok: true, compte: { expedition: REGLES, paiement: [], retour: [] } });
    if (body.action === 'pubverify') return j({ ok: true, fees: 0.35, frais: { total: 0.35, parNom: { ListingFee: 0.35 } }, avertissements: [] });
    if (body.action === 'publish') {
      if (body.item && /Manteau long/.test(body.item.title || '')) return j({ ok: false, error: 'La catégorie 57988 n’accepte pas cet état.', erreurs: [{ code: 21916883, message: 'La catégorie 57988 n’accepte pas cet état.' }] }, 400);
      return j({ ok: true, itemId: '1100000000' + String(envois.filter((x) => x.action === 'publish').length).padStart(2, '0'), url: 'https://www.ebay.fr/itm/110000000001', sku: 'VRM-401', compte: '', avertissements: [] });
    }
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: '57988', suggeree: { categoryId: '57988', categoryName: 'Manteaux, vestes' } },
      categories: [{ categoryId: '57988', categoryName: 'Manteaux, vestes' }],
      conditions: [{ id: '1000', label: 'Neuf' }, { id: '3000', label: "D'occasion" }],
      attributs: [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }, { nom: 'Couleur', requis: true, mode: 'FREE_TEXT', valeurs: [] }],
      attributsObligatoires: ['Marque', 'Couleur'] });
    if (body.action === 'autolire') return j({ ok: true, reglages: null, dernier: { at: MAINTENANT - 1800000, gestes: 1 }, journal: JOURNAL, planchers: { etat: 'ok', at: MAINTENANT - 2 * 3600000, n: 12 }, majoration: 0, annonces: null });
    return j({ ok: true });
  });
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  return { ctx, pg, errs };
}
const capt = async (pg, nom, plein) => { try { await pg.waitForTimeout(600); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-publier-${nom}.png`), fullPage: !!plein }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const horiz = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const vu = (pg, q) => pg.locator(q).filter({ visible: true }).first();

// L'écran eBay complet (même chemin que ebay-heure-delai.cjs).
async function ecranEbay(pg) {
  await aller(pg, 'tab=annonces');
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  if ((pg.viewportSize() || { width: 1512 }).width < 700 && !(await vu(pg, '[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) {
    await vu(pg, '[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(500);
  }
  if (!(await vu(pg, '[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) {
    await vu(pg, '[data-eg-actions]').click({ timeout: 15000 }).catch(() => {});
    await vu(pg, '[data-eg-avance]').click({ timeout: 5000 }).catch(() => {});
  }
  await vu(pg, '[data-eg-ecran-site="ebay"]').click({ timeout: 15000 }).catch(() => {});
}
async function ouvrirFormulaire(pg, { couleur = 'Bleu' } = {}) {
  await ecranEbay(pg);
  try { await attendre(pg, '[data-poster="ebay"]'); } catch (e) { await capt(pg, 'echec-formulaire'); throw e; }
  await pg.waitForTimeout(800);
  await pg.click('[data-poster="ebay"]');
  await attendre(pg, 'text=N°401', 15000);
  await pg.click('text=N°401');
  await pg.waitForTimeout(1500);
  await pg.evaluate((couleur) => { const labs = [...document.querySelectorAll('label')];
    const set = (re, v) => { const l = labs.find((x) => re.test(x.textContent.trim())); const box = l && l.parentElement; const el = box && (box.querySelector('select') || box.querySelector('input')); if (!el) return; const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    set(/^marque/i, 'Maison inventée'); set(/^couleur/i, couleur); set(/^état/i, '3000'); }, couleur);
  await pg.waitForTimeout(400);
}
const etatLiv = (pg) => pg.$eval('[data-ebay-livraison-choix]', (x) => ({ mode: x.getAttribute('data-ebay-livraison-choix'), etat: x.getAttribute('data-ebay-livraison-etat'), regles: x.querySelectorAll('[data-ebay-liv-regle]').length, acheteur: ((x.querySelector('[data-ebay-liv-acheteur]') || [...x.querySelectorAll('[data-ebay-liv-regle]')].find((r) => r.matches('[aria-pressed="true"]') || r.querySelector('[aria-pressed="true"]')) || {}).innerText || '').replace(/\s+/g, ' '), bloque: (x.querySelector('[data-ebay-liv-bloque]') || { getAttribute: () => '' }).getAttribute('data-ebay-liv-bloque') }));
const pleins = (pg, racine) => pg.evaluate((r) => [...document.querySelectorAll((r ? r + ' ' : '') + '.sb-btn-plein, ' + (r ? r + ' ' : '') + '[data-variante="plein"]')].filter((b) => b.getBoundingClientRect().width > 0).length, racine);

async function livraisonEtRecap(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`L/R ${nom}`, async () => {
    await ouvrirFormulaire(pg);
    await attendre(pg, '[data-ebay-livraison-choix]', 15000);
    let l = await etatLiv(pg);
    dit(l.mode === 'geree' && l.etat === 'pret' && /eBay/.test(l.acheteur), `L1 ${nom}. par défaut : « Gérée par eBay », la ligne de l'acheteur dite`, JSON.stringify(l));
    await pg.$eval('[data-ebay-livraison-choix]', (x) => x.scrollIntoView({ block: 'start' }));
    await capt(pg, `${nom}-livraison-geree`);
    await vu(pg, '[data-ebay-liv-mode="politique"]').click();
    await pg.waitForSelector('[data-ebay-liv-regle]', { timeout: 10000 });
    l = await etatLiv(pg);
    // (23 déc.) Décision de Julien du 11 déc. (src/ebay/livraisonEbay.js `choixLivraison`) : sans SON choix, SA PREMIÈRE règle est prise par
    // défaut (dite à l'écran), jamais une règle qui offre le port. Ce contrôle exigeait encore « aucune choisie » (rouge sur main aussi).
    dit(l.mode === 'politique' && l.regles === 2 && l.etat === 'pret' && !l.bloque, `L2 ${nom}. « Mes règles eBay » : SES 2 règles lues, SA première règle par défaut (décision du 11 déc.)`, JSON.stringify(l));
    dit(envois.some((x) => x.action === 'parametres' && x.avecCompte === true), `L3 ${nom}. les règles sont LUES chez eBay (route parametres)`);
    dit((await pg.$eval('[data-ebay-liv-regle="6100000002"]', (x) => x.getAttribute('data-ebay-liv-offert'))) === '1', `L4 ${nom}. la règle qui offre le port est marquée telle qu'eBay la décrit`);
    await vu(pg, '[data-ebay-liv-regle="6100000001"]').click();
    await pg.waitForTimeout(300);
    l = await etatLiv(pg);
    dit(l.etat === 'pret' && /Mondial Relay/.test(l.acheteur) && /4,90/.test(l.acheteur) && /point relais|relais/i.test(l.acheteur), `L5 ${nom}. la règle cochée dit « Mondial Relay relais 4,90 € … »`, l.acheteur);
    // L7–L10 (11 déc., « Tes règles d'expédition » refait) : une ligne courte par règle, des noms lisibles, aucun doublon
    //  sous la liste, « Garder pour ce compte » en interrupteur, le bloc aligné sur les autres.
    const v = await pg.evaluate(() => {
      const bloc = document.querySelector('[data-ebay-livraison-choix]');
      const regles = [...bloc.querySelectorAll('[data-ebay-liv-regle]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
      const g = bloc.querySelector('[data-ebay-liv-regles]'); const seg = bloc.querySelector('[role="radiogroup"], .n-segmente') || bloc.firstElementChild;
      const garde = bloc.querySelector('[data-ebay-liv-garder]');
      return { regles, doublon: !!bloc.querySelector('[data-ebay-liv-acheteur]'),
        interrupteur: !!(garde && (garde.getAttribute('role') === 'switch' || garde.querySelector('[role="switch"]') || garde.closest('[role="switch"]') || garde.type === 'checkbox')),
        gauche: (() => { const t = g && g.querySelector('.n-groupe-titre, .n-groupe-tete'); const r1 = bloc.querySelector('[data-ebay-liv-regle] .n-rangee-titre'); return t && r1 && seg ? Math.max(Math.abs(Math.round(r1.getBoundingClientRect().left - t.getBoundingClientRect().left)), Math.abs(Math.round(g.getBoundingClientRect().left - seg.getBoundingClientRect().left))) : null; })() };
    });
    const brut = v.regles.filter((t) => /L[’']acheteur choisit|étranger :|—|Colissimo Label|\(point relais\)/.test(t));
    dit(v.regles.length === 2 && !brut.length && v.regles.some((t) => /Mondial Relay relais 4,90/.test(t) && /Colissimo domicile 7,50/.test(t) && /\+ étranger/.test(t) && /2 j/.test(t)), `L7 ${nom}. une ligne courte par règle, noms lisibles (« Colissimo domicile »), « + étranger »`, JSON.stringify(v.regles));
    dit(!v.doublon, `L8 ${nom}. aucun paragraphe ne répète la règle choisie sous la liste`);
    dit(v.interrupteur, `L9 ${nom}. « Garder pour ce compte » : un interrupteur`);
    dit(v.gauche !== null && Math.abs(v.gauche) <= 2, `L10 ${nom}. le texte des règles aligné sur le titre du bloc, le bloc sur le choix du mode`, String(v.gauche));
    await pg.$eval('[data-ebay-livraison-choix]', (x) => x.scrollIntoView({ block: 'start' }));
    await pg.mouse.move(2, 2).catch(() => {}); await pg.waitForTimeout(200);   // pas de survol figé sur la capture
    await capt(pg, `${nom}-livraison-regles`);
    if (vp.width < 600) dit((await horiz(pg)) <= 0, `G1 ${nom}. formulaire : aucun défilement horizontal`);
    // F1–F2 (11 déc.) Le bas du formulaire : UN bouton plein (« Publier sur eBay »), « Vérifier sans publier » en lien ;
    //  la meilleure heure dit ce qui manque, jamais « il en faut 20 ».
    const f = await pg.evaluate(() => { const v = document.querySelector('[data-ebay-bloc="verif"]'); const p = document.querySelector('[data-publier-ebay="1"]'); const ve = document.querySelector('[data-ebay-verifier]');
      const r = document.querySelector('[data-ebh-rien]');
      return { pleins: v ? v.querySelectorAll('[data-n-variante="plein"]').length : -1, pub: p && p.getAttribute('data-n-variante'), ver: ve && ve.getAttribute('data-n-variante'), heure: r ? r.innerText : '' }; });
    dit(f.pleins === 1 && f.pub === 'plein' && f.ver === 'texte', `F1 ${nom}. un seul bouton plein (« Publier sur eBay »), « Vérifier » en lien`, JSON.stringify(f));
    dit(!/il en faut/.test(f.heure), `F2 ${nom}. la meilleure heure dit ce qui manque, pas « il en faut N »`, f.heure);
    // Le récapitulatif.
    const n0 = envois.filter((x) => x.action === 'publish').length;
    await vu(pg, '[data-publier-ebay="1"]').click();
    await pg.waitForSelector('[data-ebay-recap="pret"]', { timeout: 15000 });
    const r = await pg.evaluate(() => ({ lignes: [...document.querySelectorAll('[data-ebay-recap-ligne]')].map((x) => x.getAttribute('data-ebay-recap-ligne')), pub: (document.querySelector('[data-ebay-recap-publier]') || { getAttribute: () => '' }).getAttribute('data-ebay-recap-publier'),
      liv: ((document.querySelector('[data-ebay-recap-ligne="livraison"]') || {}).innerText || '').replace(/\s+/g, ' '), acheteur: ((document.querySelector('[data-ebay-recap-acheteur]') || {}).innerText || '').replace(/\s+/g, ' ') }));
    dit(r.pub === '1' && ['photos', 'titre', 'prix', 'etat', 'categorie', 'aspects', 'livraison', 'site', 'numero'].every((k) => r.lignes.includes(k)), `R1 ${nom}. récap complet : chaque ligne, « Publier » allumé`, JSON.stringify(r));
    dit(/Relais et domicile/.test(r.liv) && /Mondial Relay/.test(r.acheteur), `R2 ${nom}. la livraison et ce que verra l'acheteur, dans le récap`, r.liv + ' | ' + r.acheteur);
    dit(envois.filter((x) => x.action === 'publish').length === n0 && envois.some((x) => x.action === 'pubverify'), `R3 ${nom}. ouvrir le récap vérifie à blanc chez eBay, rien n'est publié`);
    dit((await pleins(pg, '[data-ebay-recap]')) <= 1, `R4 ${nom}. un seul bouton plein dans le récap`);
    await capt(pg, `${nom}-recap-pret`);
    if (vp.width < 600) dit((await horiz(pg)) <= 0, `G2 ${nom}. récap : aucun défilement horizontal`);
    if (nom === '1512-clair' || nom === '390-clair') {
      await vu(pg, '[data-ebay-recap-publier="1"]').click();
      await pg.waitForTimeout(2500);
      const pubs = envois.filter((x) => x.action === 'publish');
      const conf = await pg.locator('.vrm-confirmation').filter({ visible: true }).count();
      const it = pubs.length ? pubs[pubs.length - 1].item || {} : {};
      dit(pubs.length === n0 + 1 && conf === 0, `R5 ${nom}. « Publier » : UN publish, aucune confirmation en plus`, `${pubs.length - n0} publish · ${conf} confirmation`);
      dit(it.livraison === 'politique' && it.politiqueExpedition === '6100000001' && !it.shippingCost && !/free/i.test(JSON.stringify(it)), `R6 ${nom}. le publish porte SA règle, aucun port, jamais « gratuite »`, JSON.stringify({ l: it.livraison, p: it.politiqueExpedition, c: it.shippingCost }));
    }
  });
  dit(errs.length === 0, `G3 ${nom}. aucune erreur de page (livraison, récap)`, errs.slice(0, 1).join(''));
  await ctx.close();
}

async function recapBloque(b, vp, sombre, nom) {
  remettre({ passu: true });
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`R bloqué ${nom}`, async () => {
    await ouvrirFormulaire(pg, { couleur: '' });
    await attendre(pg, '[data-ebay-livraison-choix]', 15000);
    await vu(pg, '[data-ebay-liv-mode="politique"]').click();
    await pg.waitForSelector('[data-ebay-livraison-choix][data-ebay-livraison-etat="pas-su"]', { timeout: 10000 });
    const l = await etatLiv(pg);
    dit(l.etat === 'pas-su' && l.bloque === 'passu' && l.regles === 0, `L6 ${nom}. règles « pas su » : rien d'inventé, bloqué avec son geste`, JSON.stringify(l));
    await pg.$eval('[data-ebay-livraison-choix]', (x) => x.scrollIntoView({ block: 'start' }));
    await capt(pg, `${nom}-livraison-passu`);
    const n0 = envois.filter((x) => x.action === 'publish').length;
    await vu(pg, '[data-publier-ebay="1"]').click();
    await pg.waitForSelector('[data-ebay-recap="bloque"]', { timeout: 15000 });
    const r = await pg.evaluate(() => ({ bl: [...document.querySelectorAll('[data-ebay-recap-bloque]')].map((x) => x.getAttribute('data-ebay-recap-bloque')), pub: document.querySelector('[data-ebay-recap-publier]').getAttribute('data-ebay-recap-publier'),
      dis: (() => { const x = document.querySelector('[data-ebay-recap-publier]'); return !!(x.disabled || x.getAttribute('aria-disabled') === 'true'); })(),
      premier: (() => { const g = document.querySelector('[data-ebay-recap-groupe="blocages"]'); const lg = document.querySelector('[data-ebay-recap-ligne]'); return !!(g && lg && (g.compareDocumentPosition(lg) & Node.DOCUMENT_POSITION_FOLLOWING)); })() }));
    dit(r.pub === '0' && r.dis && r.bl.includes('livraison') && r.bl.includes('aspectManque') && r.premier, `R7 ${nom}. récap bloqué : blocages EN HAUT (couleur, livraison), « Publier » éteint`, JSON.stringify(r));
    // R7b (11 déc.) « Publier » éteint se LIT éteint : aucun aplat (contour seul), en clair comme en sombre — le plein des
    //  feuilles (v4.css) le peignait comme un bouton allumé (aplat blanc la nuit).
    const fond = await pg.$eval('[data-ebay-recap-publier="0"]', (x) => getComputedStyle(x).backgroundColor);
    const alpha = (() => { const m = /rgba?\(([^)]+)\)/.exec(fond); if (!m) return fond === 'transparent' ? 0 : 1; const p = m[1].split(',').map((t) => parseFloat(t)); return p.length > 3 ? p[3] : 1; })();
    dit(alpha === 0, `R7b ${nom}. « Publier » éteint n'a pas d'aplat (il ne se lit pas allumé)`, fond);
    const raison = await pg.evaluate(() => (document.querySelector('[data-ebay-recap]') || {}).innerText || '');
    dit(/Règle|règles|Couleur/.test(raison), `R8 ${nom}. la raison est dite`, raison.replace(/\s+/g, ' ').slice(0, 200));
    await capt(pg, `${nom}-recap-bloque`);
    await vu(pg, '[data-ebay-recap-publier]').click({ force: true }).catch(() => {});
    await pg.waitForTimeout(600);
    dit(envois.filter((x) => x.action === 'publish').length === n0, `R9 ${nom}. « Publier » éteint ne publie rien, même touché`);
    await vu(pg, '[data-ebay-recap-bloque="aspectManque"]').click();
    await pg.waitForTimeout(900);
    const vue = await pg.evaluate(() => { const r = document.querySelector('[data-ebay-recap]'); const blk = document.querySelector('[data-ebay-bloc="aspects"]'); const bb = blk && blk.getBoundingClientRect(); return { ferme: !r || r.getBoundingClientRect().height === 0, visible: !!bb && bb.top < window.innerHeight && bb.bottom > 0 }; });
    dit(vue.ferme && vue.visible, `R10 ${nom}. toucher un blocage mène au bloc à corriger`, JSON.stringify(vue));
  });
  dit(errs.length === 0, `G4 ${nom}. aucune erreur de page (bloqué)`, errs.slice(0, 1).join(''));
  await ctx.close();
}

async function automatismes(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`A ${nom}`, async () => {
    await aller(pg, 'tab=settings');
    await pg.waitForTimeout(2500);
    // L'écouteur se monte avec la coque : l'évènement est redit jusqu'à ce que la page s'ouvre.
    for (let i = 0; i < 20 && !(await pg.$('[data-ebay-automatismes]')); i++) { await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-automatismes'))); await pg.waitForTimeout(1000); }
    try { await pg.waitForSelector('[data-eauto="pret"]', { timeout: 30000 }); } catch (e) {
      await capt(pg, `${nom}-echec-auto`);
      console.log('    (écran : ' + (await pg.evaluate(() => (document.querySelector('[data-eauto]') || {}).outerHTML || document.body.innerText.replace(/\s+/g, ' ').slice(0, 300))).slice(0, 400) + ')');
      throw e;
    }
    const a = await pg.evaluate(() => { const m = document.querySelector('[data-eauto-moteur="vinted"]'); const g = document.querySelector('[data-eauto-groupe="completer"]');
      return { actif: m && m.getAttribute('data-eauto-actif'), lib: m ? m.innerText.replace(/\s+/g, ' ') : '', n: g ? g.querySelectorAll('[data-eauto-completer-ligne]').length : -1, t: g ? g.innerText.replace(/\s+/g, ' ') : '' }; });
    dit(a.actif === '0', `A1 ${nom}. « Vinted → eBay » ÉTEINT par défaut (22 déc. soir : un interrupteur par compte Vinted, tous éteints)`, a.lib.slice(0, 120));
    dit(a.n === 2 && /412/.test(a.t) && /415/.test(a.t) && !/409/.test(a.t) && /2/.test(a.t), `A2 ${nom}. « À compléter pour eBay · 2 » : les deux qui attendent un geste, pas celle partie`, a.t.slice(0, 200));
    await pg.$eval('[data-eauto-groupe="completer"]', (x) => x.scrollIntoView({ block: 'center' }));
    await capt(pg, `${nom}-auto`);
    if (vp.width < 600) dit((await horiz(pg)) <= 0, `G5 ${nom}. réglages : aucun défilement horizontal`);
  });
  dit(errs.length === 0, `G6 ${nom}. aucune erreur de page (réglages)`, errs.slice(0, 1).join(''));
  await ctx.close();
}

async function serie(b, vp, sombre, nom) {
  remettre({ serie: true });
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`S ${nom}`, async () => {
    await ecranEbay(pg);
    await pg.waitForSelector('[data-brouillon-choix]', { timeout: 25000 });
    for (const id of ['b-1', 'b-2', 'b-3']) { await pg.$eval(`[data-brouillon-choix="${id}"]`, (x) => { if (!x.checked) x.click(); }); await pg.waitForTimeout(150); }
    await pg.waitForSelector('[data-brouillons-publier="3"]', { timeout: 5000 });
    await vu(pg, '[data-brouillons-publier="3"]').click();
    await pg.locator('.vrm-confirmation button', { hasText: 'Oui, publier' }).first().click({ timeout: 8000 });
    await pg.waitForSelector('[data-brouillons-pub-bilan]', { timeout: 25000 });
    await pg.waitForTimeout(500);
    const s = await pg.$eval('[data-brouillons-pub-bilan]', (x) => ({ n: x.getAttribute('data-brouillons-pub-bilan'), arret: x.getAttribute('data-arret'), refus: [...x.querySelectorAll('[data-brouillons-pub-refus]')].map((r) => r.getAttribute('data-brouillons-pub-refus')), t: x.innerText.replace(/\s+/g, ' ') }));
    const pubs = envois.filter((x) => x.action === 'publish');
    dit(pubs.length === 3 && s.n === '2' && s.arret === '' && s.refus.join() === 'b-2' && /Manteau long/.test(s.t) && /57988/.test(s.t), `S1 ${nom}. en série : un refus au milieu, la suite part ; 2 publiées, le refus dit avec le message d'eBay`, JSON.stringify(s));
    await pg.$eval('[data-brouillons-pub-bilan]', (x) => x.scrollIntoView({ block: 'center' }));
    await capt(pg, `${nom}-serie`);
  });
  dit(errs.length === 0, `G7 ${nom}. aucune erreur de page (série)`, errs.slice(0, 1).join(''));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const VP = [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 1000 }, false, '1512-clair'], [{ width: 1512, height: 1000 }, true, '1512-sombre']];
  const seul = process.env.BANC_SEUL || '';
  try {
    for (const [vp, sombre, nom] of VP) {
      if (!seul || seul === 'recap') await livraisonEtRecap(b, vp, sombre, nom);
      if (!seul || seul === 'bloque') await recapBloque(b, vp, sombre, nom);
      if (!seul || seul === 'auto') await automatismes(b, vp, sombre, nom);
      if (!seul || seul === 'serie') await serie(b, vp, sombre, nom);
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  console.log(ko ? `${ko} contrôle(s) non conforme(s).` : 'Livraison choisie, récapitulatif avant « Publier », publication automatique et série : conformes.');
  process.exit(ko ? 1 : 0);
})();
