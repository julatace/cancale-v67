// Banc : L'INVENTAIRE DU STOCK (6 nov. 2026, src/InventaireStock.jsx, src/inventaire.js)
//
// Rendu réel, données INVENTÉES (dépôt public), 390 tactile et 1512 souris, clair et sombre :
//   A  Stock → « Inventaire » → « Commencer » ; « 1 » + Entrée ⇒ « ✓ Attendu » à l'ENCRE (neutre) ;
//      « 007 » + OK ⇒ à l'ACCENT « vendu — à sortir » (N°7 prouvée vendue) ; « 125 » ⇒ neutre
//      « pas su » (B125 ≠ 125, et un compte n'est pas lu : jamais « en trop ») ; « 60 »
//      (numérotée, plus en annonce) ⇒ à l'ACCENT « en trop » ; « b125 » ⇒ attendu (B125 en ligne) ;
//      et dans toute la feuille, AUCUNE teinte hors des jetons (§7 : neutre, accent teal,
//      plus d'orange depuis le 23 nov. ; le rouge seulement sur un doublon de N°) — jugé sur les couleurs CALCULÉES ;
//      « 2 » ⇒ ROUGE (N°2 portée par deux paires, `vrm_num_doublons`) — le seul rouge ;
//      « Annuler » retire le dernier ; les couleurs sont lues sur le rendu (teinte calculée) ;
//   B  l'inventaire SURVIT : rechargement de la page, puis un AUTRE appareil (stockage
//      vide) le retrouve par la ligne `vrm_inventaire` (écrite avec `rev`, PATCH gardé) ;
//   C  « Terminer » ⇒ le bilan : manque (N°3, N°40), en trop (N°60), vendue rangée (N°7),
//      le compte pas lu NOMMÉ et sa N°30 jamais « manque » ;
//   D  Stock → « À régler » dit « Inventaire en cours » (avant « Terminer ») et y ramène ;
//   E  lecture de `vrm_inventaire` en panne : la saisie reste sur l'appareil, AUCUNE
//      écriture n'est envoyée (« lecture KO, écriture OK » est le cas qui détruit, §5) ;
//   F  aucune erreur de page, aucun défilement horizontal.
//   (9 nov.) G  au doigt, le PAVÉ GÉANT (12 touches, ≥ 56 px, « B », ⌫) ; le clavier du
//      téléphone ne s'ouvre pas (inputmode=none) ; chaque jugement VIBRE (Android) avec
//      sa forme (courte = attendu, longue = doublon) ;
//   H  HORS CONNEXION (`context.setOffline(true)`) pendant le tour : la feuille revient
//      (inventaire hors connexion, liste des paires FIGÉE sur l'appareil, son heure dite),
//      les N° se jugent comme en ligne (60 « à vérifier », 125 « pas su », 40 attendu),
//      rouverte après un rechargement SANS réseau, « Terminer » donne le bilan ; AUCUNE
//      requête vers la base pendant ce temps ; au retour du réseau, les saisies faites hors
//      connexion arrivent dans `vrm_inventaire` (une fois : rejouer ne double rien) ;
//   I  le CONSTAT figé se relit : « Inventaires précédents » → « Revoir » dit ce qui était
//      à chercher / à vérifier CE jour-là, fait hors connexion ;
//   J  AUCUNE écriture de N° sur tout le banc (les requêtes envoyées sont relues : ni
//      `vinted_annonce_numeros`, ni le pool, ni les cases ne changent).
// Lancer : npm run build ; BANC_PORT=103xx SHOT=/chemin/prefixe node scripts/bancs/inventaire.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
// BANC_DIST=<dist d'avant> : le même banc sur l'arbre d'avant (§6.1, il doit rougir).
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10310;
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();
const UID_BANC = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b';   // la session posée par la garde des bancs (_garde-reseau.cjs)
const ts = (iso) => Math.floor(Date.parse(iso) / 1000);

const MAIN = {
  vinted_annonce_numeros: {
    '1001': { numero: '1', title: 'Paire inventée une 42', accountId: '111' },
    '1002': { numero: '2', title: 'Paire inventée deux 40', accountId: '111' },
    '1003': { numero: '3', title: 'Paire inventée trois 43', accountId: '111' },
    '1007': { numero: '7', title: 'Paire inventée sept 41', accountId: '111' },
    '1125': { numero: 'B125', title: 'Vieille paire inventée', accountId: '111' },
    '2030': { numero: '30', title: 'Paire du compte pas lu', accountId: '222' },
    // N°40 : en ligne sur eBay (SKU « VRM-40 ») ; N°60 : numérotée, plus en annonce nulle part.
    '3040': { numero: '40', title: 'Paire inventée sur eBay', accountId: '111', numberedAt: '2026-10-01T10:00:00Z' },
    '1060': { numero: '60', title: 'Paire inventée plus en ligne', accountId: '111' },
  },
  vinted_used_numeros: [1, 2, 3, 7, 30, 40, 60, 'B125'],
  vrm_meubles: [{ id: 'mA', name: 'Étagère banc', cols: 3, rows: 2 }],
  vrm_slots: { '1': { m: 'mA', i: 0 }, '7': { m: 'mA', i: 1 }, '30': { m: 'mA', i: 2 } },
  vrm_stock_vendus: { nums: ['7'], at: AUJ },
  vinted_nums_physiques: { nums: ['1', '2', '3', '7', 'B125'], at: AUJ },
  vrm_num_doublons: { nums: ['2'], at: AUJ },
};
const ann = (id, title) => ({ id, title, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photo: null, brand_title: 'Marque', size_title: '42', status: 'Très bon état', created_at_ts: ts('2026-10-10T10:00:00Z') });
const ROWS = () => [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), nItems: 4, payload: { items: [ann(1001, 'Paire inventée une 42'), ann(1002, 'Paire inventée deux 40'), ann(1003, 'Paire inventée trois 43'), ann(1125, 'Vieille paire inventée')] } } },
  { id: 'ebay_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), items: [{ itemId: '9040', sku: 'VRM-40', title: 'Paire inventée sur eBay', photo: null, depuis: '2026-10-02T10:00:00Z' }] } },
  // Vestiaire lu (frais, complet, aucune annonce) : sinon rien ne serait « jugeable ».
  { id: 'vc_listings', data: { capturedAt: new Date(AUJ - 3600000).toISOString(), items: {}, liens: {}, complet: true } },
  // (1er janv. 2027) Ventes, achats et messages LUS (rien dedans), pour les deux comptes : sans eux, Aujourd'hui dit « pas su » et,
  // c'est voulu, ne publie rien à « À régler » (D). Le compte 222 reste pas lu pour ses ANNONCES, la seule lecture que juge A-C.
  ...['111', '222'].flatMap((u) => [
    { id: `harvest_${u}_orders_sold`, data: { capturedAt: new Date(AUJ - 600000).toISOString(), nItems: 0, payload: { my_orders: [] } } },
    { id: `harvest_${u}_orders_purchased`, data: { capturedAt: new Date(AUJ - 600000).toISOString(), nItems: 0, payload: { my_orders: [] } } },
    { id: `harvest_${u}_inbox`, data: { capturedAt: new Date(AUJ - 600000).toISOString(), nItems: 0, payload: { conversations: [] } } },
  ]),
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) && typeof v === 'object' ? JSON.stringify(v) : (/->>[^>]*$/.test(src) ? String(v) : v));
  }
  return out;
};

// LA LIGNE `vrm_inventaire`, servie comme PostgREST : GET (select=data ou projeté),
// POST (création ; 409 si elle existe), PATCH gardé par `data->>rev=eq.N` / `is.null`
// (0 ligne rendue = conflit). `panne` : la LECTURE répond 500.
function nouvelleBase() { return { ligne: null, ecritures: 0, lectures: 0, panne: false, autres: [], horsLigne: false, pendantHl: 0 }; }

async function rendre(b, { tel, sombre, tab, base, vide = false, vib = false }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    // (9 nov.) Hors connexion : tout échoue comme sans réseau ; une tentative vers la ligne
    // de l'inventaire, ou une écriture, est comptée (il ne doit y en avoir aucune).
    // (Une écriture d'un AUTRE geste de l'app, rejouée par la file d'envoi, n'est pas de
    // l'inventaire : elle est relevée à part, et jugée par J — aucun N° changé.)
    if (base.horsLigne) { const corps = req.postData() || ''; if (req.method() === 'GET') { if (/vrm_inventaire/.test(u)) base.lecturesHl = (base.lecturesHl || 0) + 1; } else if (/vrm_inventaire/.test(u + corps) || /vinted_annonce_numeros|vinted_used_numeros|vrm_slots/.test(corps)) { base.pendantHl++; base.pendantHlQui = (base.pendantHlQui || []).concat(req.method() + ' ' + u.slice(0, 90)); } else if (req.method() !== 'GET') base.autres.push({ m: req.method(), u, corps }); return route.abort('internetdisconnected'); }
    if (/id=eq\.vrm_inventaire/.test(u) || (req.method() === 'POST' && /vrm_inventaire/.test(req.postData() || ''))) {
      if (req.method() === 'GET') {
        base.lectures++;
        if (base.panne) return j({ message: 'panne' }, 500);
        return j(base.ligne ? [sel && sel !== 'data' ? projette({ id: 'vrm_inventaire', data: base.ligne }, sel) : { data: base.ligne }] : []);
      }
      if (req.method() === 'POST') {
        base.ecritures++;
        if (base.ligne) return j({ message: 'existe' }, 409);
        const rows = JSON.parse(req.postData() || '[]'); base.ligne = rows[0].data; return j([], 201);
      }
      if (req.method() === 'PATCH') {
        base.ecritures++;
        const revAttendu = /data->>rev=is\.null/.test(u) ? null : Number((/data->>rev=eq\.(\d+)/.exec(u) || [])[1]);
        const revLigne = base.ligne && Number.isSafeInteger(base.ligne.rev) ? base.ligne.rev : null;
        if (!base.ligne || revAttendu !== revLigne) return j([]);
        base.ligne = JSON.parse(req.postData() || '{}').data; return j([{ id: 'vrm_inventaire' }]);
      }
    }
    if (req.method() !== 'GET') { base.autres.push({ m: req.method(), u, corps: req.postData() || '' }); return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([
      { id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: 2, vinted_user_id: '222', login: 'compte_pas_lu', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    ]);
    // Le compte 222 : sa lecture RATE (pas su) — sa ligne n'a jamais été captée, et la lire SEULE répond 500.
    // (14 nov., bancs au vert) Depuis le 8 nov., les dressings se lisent par FAMILLE (`id=in.(…)`, src/lectureGroupee.js,
    // `lireDressings`) : PostgREST rend les lignes qui existent, il ne fait pas échouer UNE ligne d'un lot. L'ancien
    // 500 sur toute adresse qui nommait 222 faisait rater le lot ENTIER — compte_banc devenait « lecture ratée » lui
    // aussi, et tout l'inventaire « pas su » (une fiction). Le lot est servi comme PostgREST ; 222 reste pas lu.
    if (/harvest_222_(?!orders|inbox)/.test(u) && !/[?&]id=in\./.test(u)) return j({ message: 'panne' }, 500);
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: new Date(AUJ).toISOString() });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS().filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS().filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS().filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // (14 nov., bancs au vert) L'abonnement servi comme la route réelle (`{ ok: true, acces: true, … }`) : sans lui l'appareil
  // ne connaît pas l'état de l'abonnement de ce compte, et la porte hors ligne (src/porteHorsLigne.js) refuse — H « rechargé
  // SANS réseau » ne pouvait pas se jouer.
  // (1er janv. 2027) Réseau coupé, NOS routes ne répondent pas non plus (elles répondaient 200 « hors ligne » : la porte prenait ça
  // pour un refus du serveur et fermait l'app), et la vérification du compte a la forme de la vraie route (`{ ok, uid }`).
  await pg.route('**/api/**', (r) => base.horsLigne ? r.abort('internetdisconnected').catch(() => {}) : r.fulfill({ status: 200, contentType: 'application/json', body: /mode=confidentialite/.test(r.request().url()) ? JSON.stringify({ ok: true, uid: UID_BANC }) : /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  // (9 nov.) La vibration relevée (le banc n'a pas de moteur) : la forme de chaque appel.
  if (vib) await pg.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: function (p) { (window.__vib = window.__vib || []).push(p); return true; } }); } catch (_) {} });
  await pg.addInitScript(({ m, sombre, vide }) => {
    try {
      if (sessionStorage.getItem('banc_pose')) return;          // un rechargement garde CE stockage
      sessionStorage.setItem('banc_pose', '1');
      localStorage.setItem('vrm_acces_direct', '1');
      // (1er janv. 2027) Le Stock D'AUJOURD'HUI (src/stockV2/) : la garde des bancs rendait le DOM d'avant le 17 nov., que personne ne voit.
      localStorage.setItem('vrm_design_v2', '1'); localStorage.setItem('vrm_banc_dom_ancien', '');
      for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
      localStorage.setItem('vinted_dark', JSON.stringify(!!sombre));
      localStorage.setItem('vinted_garage_view', JSON.stringify('meubles'));
      if (vide) for (const k of Object.keys(localStorage)) if (/^vrm_inventaire_local_/.test(k)) localStorage.removeItem(k);
    } catch (_) {}
  }, { m: MAIN, sombre, vide });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (!process.env.SHOT) return; try { await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png`, fullPage: false, timeout: 90000, animations: 'disabled' }); } catch (e) { dit(false, `capture ${nom}`, String(e && e.message).split('\n')[0]); } };
const toucher = async (pg, tel, sel) => { if (tel) await pg.tap(sel); else await pg.click(sel); };
// La teinte RENDUE (h, s) d'une couleur CSS calculée — on juge la couleur, pas son nom.
const teinte = (rgb) => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return null;
  let [r, g, bb] = [m[1], m[2], m[3]].map((x) => Number(x) / 255);
  const mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - bb) / d + (g < bb ? 6 : 0); else if (mx === g) h = (bb - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
  return { h, s };
};
const famille = (t) => (!t || t.s < 0.3 ? 'neutre' : (t.h >= 90 && t.h <= 160 ? 'vert' : (t.h >= 20 && t.h <= 50 ? 'ambre' : ((t.h >= 345 || t.h <= 12) ? 'rouge' : (t.h >= 170 && t.h < 195 ? 'accent' : (t.h >= 195 && t.h <= 225 ? 'bleu' : 'autre'))))));
// Toutes les couleurs CALCULÉES de la feuille d'inventaire (texte, fond, bords, pas les
// transparentes) : chacune doit être neutre ou l'accent (23 nov. : plus d'orange ; 30 déc. :
// l'accent est teal — CLAUDE.md §3 « Palette », §7), donc ni ambre ni bleu ; le rouge
// seulement dans un doublon de N° (.vrm-inv-double, pastille `doublon`). Rend les fautes.
const horsJetons = (pg) => pg.evaluate(() => {
  const out = [];
  const lire = (c) => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); return m && (m[4] == null || Number(m[4]) > 0.05) ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
  const fam = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
    if (l > 0.9) return 'neutre';   // un blanc à peine teinté (la poignée de nuit, rgba(235,235,245,.3)) : même règle que stock-hors-reseau (15 nov.)
    return s < 0.3 ? 'neutre' : (h >= 20 && h <= 50 ? 'ambre' : ((h >= 345 || h <= 12) ? 'rouge' : (h >= 170 && h < 195 ? 'accent' : 'autre:' + Math.round(h)))); };
  for (const el of document.querySelectorAll('[data-inventaire], [data-inventaire] *')) {
    const cs = getComputedStyle(el);
    for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderLeftColor']) {
      if (prop.startsWith('border') && parseFloat(cs[prop.replace('Color', 'Width')]) === 0) continue;
      const c = lire(cs[prop]); if (!c) continue;
      const f = fam(c);
      const dbl = !!el.closest('.vrm-inv-double, [data-num-etat="doublon"]');
      if (f === 'neutre' || f === 'accent' || (f === 'rouge' && dbl)) continue;
      out.push(`${el.tagName}.${String(el.className).slice(0, 40)} ${prop} ${cs[prop]} (${f})`);
    }
  }
  return out;
});
const lireRetour = (pg) => pg.evaluate(() => {
  const el = document.querySelector('[data-inv-retour]'); if (!el) return null;
  const t = el.querySelector('.vrm-inv-retour-t');
  return { etat: el.getAttribute('data-inv-retour'), couleur: t ? getComputedStyle(t).color : '', texte: el.innerText.replace(/\s+/g, ' ') };
});
async function taper(pg, tel, txt, { ok = false } = {}) {
  await pg.fill('[data-inv-champ]', txt);
  if (ok) await toucher(pg, tel, '[data-inv-valider]'); else await pg.press('[data-inv-champ]', 'Enter');
  await pg.waitForTimeout(250);
}
// Ce qui est sous le centre d'un élément (un geste refusé dit QUI le couvre : un banc rapporte).
const dessous = (pg, sel) => pg.locator(sel).first().evaluate((el) => {
  const vu = getComputedStyle(el); const fs = el.closest(".vrm-fs"); const tf = fs ? getComputedStyle(fs).transform : "";
  const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const h = document.elementFromPoint(x, y);
  return `${Math.round(x)},${Math.round(y)} ⇒ ${h ? (h.tagName + '.' + String(h.className || '').slice(0, 60) + ' ' + [...h.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).join(' ')) : 'rien'}${h && (h === el || el.contains(h)) ? ' (lui-même)' : ''}`
  + ` · vh ${window.innerHeight} · top ${Math.round(r.top)} h ${Math.round(r.height)} · ${vu.visibility}/${vu.pointerEvents} · feuille ${tf}`; }, null, { timeout: 3000 });
async function cliquer(pg, tel, sel, timeout = 30000) {
  try { if (tel) await pg.tap(sel, { timeout }); else await pg.click(sel, { timeout }); }
  catch (e) { throw new Error(`${sel} : ${String(e && e.message).split('\n')[0]} — sous le doigt : ${await dessous(pg, sel).catch(() => '?')}`); }
}
// « ⋯ » puis « Faire l'inventaire » : le chemin d'aujourd'hui (src/stockV2/StockV2.jsx, `FeuillePlus`).
async function ouvrirParPlus(pg, tel, timeout = 30000) {
  const plus = tel ? '[data-v4-rond="menu"]' : '[data-sr-plus-ouvrir]';
  await pg.waitForSelector('[data-sr-ecran]', { timeout });
  await pg.waitForSelector(plus, { timeout });
  await pg.waitForTimeout(800);
  await cliquer(pg, tel, plus, 10000);
  await pg.waitForSelector('[data-stock-inventaire-ouvrir]', { timeout: 10000 });
  await pg.waitForTimeout(500);
  await cliquer(pg, tel, '[data-stock-inventaire-ouvrir]', 10000);
}
// Un inventaire COMMENCÉ peut se rouvrir seul au rechargement (l'écran revient où il en était) : la feuille déjà là, rien à toucher.
const dejaOuvert = (pg, ms = 4000) => pg.waitForSelector('[data-inventaire] [data-inv-vue]', { timeout: ms }).then(() => true, () => false);
async function ouvrirInventaire(pg, tel) {
  await pg.waitForSelector('[data-sr-ecran]', { timeout: 30000 });
  // … et elle peut se rouvrir APRÈS ces 4 s (machine chargée) : un toucher arrêté par la feuille ouverte n'est pas un défaut, elle est là.
  if (!(await dejaOuvert(pg))) await ouvrirParPlus(pg, tel).catch(async (e) => { if (!(await dejaOuvert(pg))) throw e; });
  await pg.waitForSelector('[data-inventaire]', { timeout: 10000 });
}

(async () => {
  let b;
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : le scénario a tourné jusqu’au bout', String(e && e.message).split('\n')[0].slice(0, 300)); } };
  try {
    b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    // BANC_SEUL=390|1512 : une seule largeur (pour chercher un défaut).
    const tailles = process.env.BANC_SEUL === '390' ? [true] : (process.env.BANC_SEUL === '1512' ? [false] : [true, false]);
    // BANC_THEME=clair|sombre : un seul thème.
    for (const tel of tailles) for (const sombre of [false, true].filter((x) => !process.env.BANC_THEME || (process.env.BANC_THEME === 'sombre') === x)) {
      const t = `${tel ? '390 tactile' : '1512 souris'} ${sombre ? 'sombre' : 'clair'}`;
      const nomShot = (x) => (tel ? '390' : '1512') + (sombre ? '-sombre' : '-clair') + '-' + x;
      const base = nouvelleBase();
      // BANC_PHASES=GHIJ : seulement les phases du 9 nov. (pour chercher un défaut).
      const seulNeuf = process.env.BANC_PHASES === 'GHIJ';
      if (!seulNeuf) await essaie(t + ' A-B-C-D', async () => {
        let { ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'garage', base });
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-commencer]:not([disabled])', { timeout: 25000 });
        const att = await pg.evaluate(() => { const el = document.querySelector('[data-inv-lecture]'); return el ? { l: el.getAttribute('data-inv-lecture'), n: el.getAttribute('data-inv-attendus'), txt: el.innerText } : null; });
        dit(att && att.l === 'ok' && /compte_pas_lu/.test(att.txt), `${t} : A — l'accueil dit les paires attendues et NOMME le compte pas lu`, JSON.stringify(att));
        await shot(pg, nomShot('accueil'));
        await toucher(pg, tel, '[data-inv-commencer]');
        await pg.waitForSelector('[data-inv-champ]', { timeout: 8000 });
        const focus = await pg.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-inv-champ'));
        const im = await pg.getAttribute('[data-inv-champ]', 'inputmode');
        // (9 nov.) Au doigt : le pavé GÉANT de VRM, et le clavier du téléphone ne s'ouvre pas par-dessus.
        if (tel) dit(im === 'none' && !!(await pg.$('[data-inv-pave]')), `${t} : A — au doigt, le pavé géant de VRM (inputmode=none : le clavier du téléphone ne le couvre pas)${focus ? ', champ prêt' : ''}`, im);
        else dit(im === 'numeric' && !(await pg.$('[data-inv-pave]')), `${t} : A — à la souris, clavier numérique (inputmode=numeric), pas de pavé dessiné${focus ? ', champ prêt' : ''}`, im);
        await taper(pg, tel, '1');
        let r = await lireRetour(pg);
        const encre = await pg.evaluate(() => { const d = document.createElement('span'); d.style.color = 'var(--vrm-ink)'; document.querySelector('[data-inventaire]').appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
        dit(r && r.etat === 'attendu' && famille(teinte(r.couleur)) === 'neutre' && r.couleur === encre && /✓ Attendu/.test(r.texte), `${t} : A — « 1 » + Entrée ⇒ « ✓ Attendu » à l'encre (neutre, aucune couleur nouvelle)`, JSON.stringify({ r, encre }));
        await taper(pg, tel, '007', { ok: true });
        r = await lireRetour(pg);
        dit(r && r.etat === 'vendu' && famille(teinte(r.couleur)) === 'accent' && /N°7/.test(r.texte), `${t} : A — « 007 » + OK ⇒ N°7, à l'ACCENT (jamais l'ambre) « vendu — à sortir »`, JSON.stringify(r));
        await shot(pg, nomShot('vendu'));
        await taper(pg, tel, '125');
        r = await lireRetour(pg);
        dit(r && r.etat === 'passu' && /N°125/.test(r.texte) && famille(teinte(r.couleur)) === 'neutre', `${t} : A — « 125 » n'est PAS B125 ; un compte n'est pas lu ⇒ « pas su », neutre (jamais « en trop »)`, JSON.stringify(r));
        await taper(pg, tel, '60');
        r = await lireRetour(pg);
        dit(r && r.etat === 'trop' && famille(teinte(r.couleur)) === 'accent', `${t} : A — « 60 » (numérotée, plus en annonce, son compte lu) ⇒ à l'ACCENT « en trop »`, JSON.stringify(r));
        await toucher(pg, tel, '.vrm-inv-abc');
        const im2 = await pg.getAttribute('[data-inv-champ]', 'inputmode');
        await taper(pg, tel, 'b125');
        r = await lireRetour(pg);
        dit(im2 === 'text' && r && r.etat === 'attendu' && /B125/.test(r.texte), `${t} : A — « ABC » puis « b125 » ⇒ B125 attendue`, JSON.stringify({ im2, r }));
        await taper(pg, tel, '2');
        r = await lireRetour(pg);
        dit(r && r.etat === 'doublon' && famille(teinte(r.couleur)) === 'rouge', `${t} : A — « 2 » (portée par deux paires) ⇒ ROUGE, le seul`, JSON.stringify(r));
        await shot(pg, nomShot('doublon'));
        await taper(pg, tel, '9999');
        await toucher(pg, tel, '[data-inv-annuler]');
        await pg.waitForTimeout(300);
        r = await lireRetour(pg);
        const nApres = await pg.getAttribute('[data-inv-vue="saisie"]', 'data-inv-n');
        dit(r && r.etat === 'annule' && nApres === '6', `${t} : A — « Annuler » retire N°9999 (6 N° vus : 1, 7, 125, 60, B125, 2)`, JSON.stringify({ r, nApres }));
        await taper(pg, tel, '1');
        r = await lireRetour(pg);
        dit(r && r.etat === 'deja', `${t} : A — « 1 » une 2ᵉ fois ⇒ « déjà compté », rien de plus`, JSON.stringify(r));
        // Les couleurs des autres états : jamais rouge hors doublon.
        const rouges = await pg.evaluate(() => [...document.querySelectorAll('[data-inv-ligne]')].filter((li) => li.getAttribute('data-inv-etat') !== 'doublon').map((li) => getComputedStyle(li.querySelector('.vrm-inv-point')).backgroundColor));
        dit(rouges.every((c) => famille(teinte(c)) !== 'rouge'), `${t} : A — aucun point rouge hors du doublon`, rouges.join(' '));
        const fautes = await horsJetons(pg);
        dit(fautes.length === 0, `${t} : A — aucune teinte hors des jetons dans la feuille (neutre, accent ; rouge au doublon)`, fautes.slice(0, 4).join(' | '));
        await shot(pg, nomShot('saisie'));
        await pg.waitForFunction(() => { const el = document.querySelector('[data-inv-sync]'); return el && el.getAttribute('data-inv-sync') === 'ok'; }, null, { timeout: 10000 }).catch(() => {});
        const sy = await pg.getAttribute('[data-inv-sync]', 'data-inv-sync');
        dit(sy === 'ok' && base.ligne && base.ligne.courant && Number(base.ligne.rev) >= 1, `${t} : B — enregistré dans la ligne vrm_inventaire (rev ${base.ligne && base.ligne.rev})`, sy);
        const large = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(large <= 1, `${t} : F — pas de défilement horizontal (inventaire)`, String(large));
        // B — rechargement : même appareil.
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-vue="saisie"]', { timeout: 10000 }).catch(() => {});
        const n1 = await pg.getAttribute('[data-inv-vue="saisie"]', 'data-inv-n').catch(() => null);
        dit(n1 === '6', `${t} : B — après rechargement, l'inventaire reprend (6 N° vus)`, String(n1));
        dit(errs.length === 0, `${t} : F — aucune erreur de page (saisie)`, errs.join(' | ').slice(0, 300));
        await ctx.close();
        // D — un AUTRE appareil (stockage vide, la ligne seule). (19 nov., Julien : « ça doit être rangé dans les onglets dédiés »)
        // Aujourd'hui CALCULE « Inventaire en cours » et le publie ; c'est l'onglet Stock qui le montre, dans « À régler »
        // (src/designV2/aRegler.js, 'inventaire-en-cours': 'stock') — plus une carte en plein Aujourd'hui.
        ({ ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'journee', base, vide: true }));
        await pg.waitForFunction(() => /inventaire-en-cours/.test(localStorage.getItem('vrm_a_regler_v1') || ''), null, { timeout: 60000 }).catch(() => {});
        await shot(pg, nomShot('journee'));
        const carte = await pg.evaluate(() => [...document.querySelectorAll('[data-job="inventaire-en-cours"]')].filter((e) => e.getClientRects().length).length);
        dit(carte === 0, `${t} : D — pas de carte « Inventaire en cours » en plein Aujourd'hui`, String(carte));
        const nav = pg.locator('nav button:has-text("Stock"), nav a:has-text("Stock")').first();
        if (tel) await nav.tap({ timeout: 10000 }); else await nav.click({ timeout: 10000 });
        await pg.waitForSelector('[data-sr-ecran]', { timeout: 25000 });
        if (tel) { await pg.waitForTimeout(800); await cliquer(pg, tel, '[data-v4-rond="menu"]', 10000); await pg.waitForSelector('[data-v4st-vers-liste]', { timeout: 8000 }); await pg.waitForTimeout(500); await cliquer(pg, tel, '[data-v4st-vers-liste]', 10000); }
        const bloc = '[data-v2-regler="stock"]', rangee = bloc + ' [data-v2-regler-groupe="inventaire-en-cours"]';
        await pg.waitForSelector(bloc, { timeout: 20000 }).catch(() => {});
        if (await pg.locator(bloc + '[data-v2-regler-ouvert="0"]').count()) { await pg.waitForTimeout(600); const b0 = pg.locator(bloc + ' button').first(); if (tel) await b0.tap({ timeout: 8000 }); else await b0.click({ timeout: 8000 }); }
        await pg.waitForSelector(rangee, { timeout: 8000 }).catch(() => {});
        const job = await pg.evaluate((sel) => { const el = document.querySelector(sel); return el && el.getClientRects().length ? { n: el.getAttribute('data-n'), txt: el.innerText.replace(/\s+/g, ' ') } : null; }, rangee);
        dit(job && job.n === '6' && /Inventaire en cours/.test(job.txt), `${t} : D — Stock → « À régler » (autre appareil) : « Inventaire en cours », 6 N° vus`, JSON.stringify(job));
        await shot(pg, nomShot('a-regler'));
        if (job) {
          await cliquer(pg, tel, rangee, 10000);
          await pg.waitForSelector('[data-inv-vue="saisie"]', { timeout: 25000 }).catch(() => {});
          const n2 = await pg.getAttribute('[data-inv-vue="saisie"]', 'data-inv-n').catch(() => null);
          dit(n2 === '6', `${t} : B+D — « Inventaire en cours » ouvre l'inventaire, retrouvé par la LIGNE (6 N° vus)`, String(n2));
          await shot(pg, nomShot('a-regler-ouvert'));
        }
        dit(errs.length === 0, `${t} : F — aucune erreur de page (Ma journée)`, errs.join(' | ').slice(0, 300));
        await ctx.close();
        // C — Terminer ⇒ le bilan, sur un AUTRE appareil (stockage vide : la ligne seule).
        // (Ma journée republie `vrm_stock_vendus` depuis SES ventes — le banc n'en sert
        // aucune : le bilan se juge sur le Stock, avec les données du banc.)
        ({ ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'garage', base, vide: true }));
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-vue="saisie"]', { timeout: 25000 }).catch(() => {});
        const n3 = await pg.getAttribute('[data-inv-vue="saisie"]', 'data-inv-n').catch(() => null);
        dit(n3 === '6', `${t} : B — un autre appareil (stockage vide) retrouve l'inventaire par la ligne (6 N° vus)`, String(n3));
        await toucher(pg, tel, '[data-inv-terminer]');
        await pg.waitForTimeout(400);
        await pg.waitForSelector('button:has-text("Voir le bilan")', { timeout: 8000 });
        await pg.waitForTimeout(500);
        await cliquer(pg, tel, 'button:has-text("Voir le bilan")');
        await pg.waitForSelector('[data-inv-vue="bilan"]', { timeout: 8000 }).catch(() => {});
        const bil = await pg.evaluate(() => { const el = document.querySelector('[data-inv-vue="bilan"]'); if (!el) return null; const l = (s) => [...el.querySelectorAll(`[data-inv-section="${s}"] [data-inv-bilan]`)].map((x) => x.getAttribute('data-inv-bilan')); return { manque: l('manque'), trop: l('trop'), vendus: l('vendus'), doublons: l('doublons'), passu: l('passu'), lectures: (el.querySelector('[data-inv-lectures-manquent]') || {}).innerText || '' }; });
        dit(bil && bil.manque.join(',') === '3,40', `${t} : C — manquent : N°3 (Vinted) et N°40 (eBay) ; jamais N°30 (compte pas lu)`, JSON.stringify(bil && bil.manque));
        dit(bil && bil.trop.join(',') === '60' && bil.vendus.join(',') === '7' && bil.doublons.join(',') === '2' && bil.passu.join(',') === '125', `${t} : C — en trop : N°60 · vendue rangée : N°7 · deux paires : N°2 · pas su : 125`, JSON.stringify(bil));
        dit(bil && /compte_pas_lu/.test(bil.lectures), `${t} : C — le compte pas lu est NOMMÉ dans le bilan`, bil && bil.lectures);
        const fautesB = await horsJetons(pg);
        dit(fautesB.length === 0, `${t} : C — aucune teinte hors des jetons dans le bilan`, fautesB.slice(0, 4).join(' | '));
        await shot(pg, nomShot('bilan'));
        const sortir = await pg.$('[data-inv-sortir="7"]');
        dit(!!sortir, `${t} : C — N°7 vendue rangée : « Je l'ai sortie » (le geste du Stock)`);
        const large2 = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(large2 <= 1, `${t} : F — pas de défilement horizontal (bilan)`, String(large2));
        dit(errs.length === 0, `${t} : F — aucune erreur de page (bilan)`, errs.join(' | ').slice(0, 300));
        const numsAvant = JSON.stringify(MAIN.vinted_annonce_numeros);
        const numsApres = await pg.evaluate(() => localStorage.getItem('vinted_annonce_numeros'));
        dit(numsApres === numsAvant, `${t} : C — aucun numéro changé par l'inventaire`);
        await ctx.close();
      });
      // ── (9 nov.) G · H · I · J — pavé géant, vibration, HORS CONNEXION, constat figé ──
      await essaie(t + ' G-H-I-J', async () => {
        const bh = nouvelleBase();
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'garage', base: bh, vib: true });
        // Le service worker doit tenir la page (et ses morceaux) pour la rouvrir sans réseau.
        await pg.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready).catch(() => {});
        // Une ouverture EN LIGNE sous son contrôle : il range la page (« / ») pour plus tard.
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 15000 }).catch(() => {});
        // Tous les morceaux de l'app rangés pour le hors ligne (comme stock-hors-reseau O) : un morceau manquant n'est pas l'inventaire.
        const rangs = () => pg.evaluate(async () => { const c = await caches.open('vrm-shell-v6'); const r = await c.match('/hors-ligne-assets.json'); if (!r) return 'liste absente'; const l = (await r.json()).fichiers || []; let n = 0; for (const f of l) if (await c.match(f)) n++; return n === l.length && n > 10 ? 'ok' : n + '/' + l.length; }).catch((e) => String(e).slice(0, 80));
        let rg = ''; for (let i = 0; i < 180 && rg !== 'ok'; i++) { rg = await rangs(); if (rg !== 'ok') await pg.waitForTimeout(500); }
        dit(rg === 'ok', `${t} : H — les morceaux de l'app sont rangés sur l'appareil avant la coupure`, rg);
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-commencer]:not([disabled])', { timeout: 25000 });
        // La liste FIGÉE de ce vendeur (src/inventaireHorsLigne.js), écrite par le Stock qui l'a lue.
        let fig = null;
        for (let i = 0; i < 30 && !fig; i++) { fig = await pg.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^vrm_hl_inventaire_/.test(x)); if (!k) return null; const f = JSON.parse(localStorage.getItem(k)); return { k, uidOk: k === 'vrm_hl_inventaire_' + (JSON.parse(localStorage.getItem('vrm_session') || '{}').user || {}).id && f.uid === (JSON.parse(localStorage.getItem('vrm_session') || '{}').user || {}).id, n: f.articles.length, cles: f.articles.map((a) => a.cle).sort().join(','), manque: f.manque.map((m) => m.nom).join(','), photo: f.articles.some((a) => 'photo' in a) }; }); if (!fig) await pg.waitForTimeout(400); }
        dit(fig && fig.uidOk && fig.cles === '1,2,3,40,B125' && /compte_pas_lu/.test(fig.manque) && !fig.photo, `${t} : H — la liste des paires est FIGÉE sur l'appareil, au nom de CE vendeur (5 attendues, le compte pas lu NOMMÉ, sans photo)`, JSON.stringify(fig));
        await toucher(pg, tel, '[data-inv-commencer]');
        await pg.waitForSelector('[data-inv-champ]', { timeout: 8000 });
        const vibs = () => pg.evaluate(() => JSON.stringify(window.__vib || []));
        if (tel) {
          const pave = await pg.evaluate(() => [...document.querySelectorAll('[data-inv-touche]')].map((x) => { const r = x.getBoundingClientRect(); const cs = getComputedStyle(x); return { t: x.getAttribute('data-inv-touche'), h: Math.round(r.height), w: Math.round(r.width), mh: cs.minHeight, hh: cs.height, gp: Math.round(x.parentElement.getBoundingClientRect().height), gr: getComputedStyle(x.parentElement).gridTemplateRows }; }));
          // Trop petites : le banc dit QUELLE règle fixe la hauteur (CDP, règles appliquées).
          let qui = '';
          if (!pave.every((x) => x.h >= 56)) { try { const cdp = await ctx.newCDPSession(pg); await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); const d = await cdp.send('DOM.getDocument'); const nd = await cdp.send('DOM.querySelector', { nodeId: d.root.nodeId, selector: '[data-inv-touche="1"]' }); const m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId: nd.nodeId }); qui = m.matchedCSSRules.filter((r) => r.rule.style.cssProperties.some((c) => /height/.test(c.name))).map((r) => r.rule.selectorList.text + ' {' + r.rule.style.cssProperties.filter((c) => /height/.test(c.name)).map((c) => c.name + ':' + c.value).join(';') + '}').join(' | '); } catch (e) { qui = 'cdp: ' + e.message; } }
          dit(pave.length === 12 && pave.every((x) => x.h >= 56 && x.w >= 56) && pave.map((x) => x.t).join('') === '123456789B0⌫', `${t} : G — le pavé géant : 12 touches (1-9, B, 0, ⌫), toutes ≥ 56 px`, JSON.stringify(pave.slice(0, 2)) + '… ' + qui.slice(0, 600));
          await toucher(pg, tel, '[data-inv-touche="3"]'); await toucher(pg, tel, '[data-inv-touche="9"]'); await toucher(pg, tel, '[data-inv-touche="⌫"]');
          const v1 = await pg.inputValue('[data-inv-champ]');
          await toucher(pg, tel, '[data-inv-valider]'); await pg.waitForTimeout(250);
          const r3 = await lireRetour(pg);
          dit(v1 === '3' && r3 && r3.etat === 'attendu' && /N°3/.test(r3.texte), `${t} : G — « 3 », « 9 », ⌫ puis OK au pavé ⇒ N°3 attendue`, JSON.stringify({ v1, r3 }));
          await toucher(pg, tel, '[data-inv-touche="2"]'); await toucher(pg, tel, '[data-inv-valider]'); await pg.waitForTimeout(250);
        } else {
          await taper(pg, tel, '3'); await taper(pg, tel, '2');
        }
        const r2 = await lireRetour(pg);
        const vb = JSON.parse(await vibs());
        dit(r2 && r2.etat === 'doublon' && vb.length >= 2 && vb[0] === 18 && Array.isArray(vb[1]) && vb[1].length === 5, `${t} : G — chaque jugement vibre avec SA forme : courte (attendu), longue (deux paires sous un N°)`, JSON.stringify(vb));
        await shot(pg, nomShot('pave'));
        await pg.waitForFunction(() => { const el = document.querySelector('[data-inv-sync]'); return el && el.getAttribute('data-inv-sync') === 'ok'; }, null, { timeout: 10000 }).catch(() => {});
        const ecrEnLigne = bh.ecritures;
        // H — le réseau coupe PENDANT le tour.
        bh.horsLigne = true; await ctx.setOffline(true);
        await pg.waitForSelector('[data-inventaire-hl] [data-inv-vue="saisie"]', { timeout: 20000 }).catch(() => {});
        const hl = await pg.evaluate(() => { const el = document.querySelector('[data-inventaire-hl]'); const v = el && el.querySelector('[data-inv-vue="saisie"]'); const h = el && el.querySelector('[data-inv-hors-ligne]'); return { feuille: !!el, n: v ? v.getAttribute('data-inv-n') : null, tete: h ? h.innerText : '', vue: (document.querySelector('[data-hors-ligne]') || { getAttribute: () => '' }).getAttribute('data-hors-ligne') || (document.querySelector('[data-sr-ecran]') && document.querySelectorAll('[data-hors-ligne-badge]').length === 1 ? 'stock' : '') }; });
        dit(hl.feuille && hl.n === '2' && /^Hors connexion · liste des (paires|articles) du \d{1,2} \S+ à \d{2}:\d{2}\./.test(hl.tete) && hl.vue === 'stock', `${t} : H — réseau coupé pendant le tour : la feuille revient hors connexion, au même point (2 N° vus), l'heure de la liste DITE`, JSON.stringify(hl));
        await shot(pg, nomShot('hors-ligne'));
        for (const [n, attendu] of [['60', 'trop'], ['125', 'passu'], ['40', 'attendu']]) {
          await taper(pg, tel, n);
          const r = await lireRetour(pg);
          dit(r && r.etat === attendu, `${t} : H — hors connexion, « ${n} » se juge comme en ligne : ${attendu}`, JSON.stringify(r));
        }
        await pg.waitForTimeout(1200);
        const syHl = await pg.evaluate(() => { const el = document.querySelector('[data-inv-sync]'); return el ? { s: el.getAttribute('data-inv-sync'), hl: el.hasAttribute('data-inv-sync-hl'), t: el.innerText } : null; });
        const att = await pg.evaluate(() => Object.keys(localStorage).some((k) => /^vrm_inventaire_attente_/.test(k)));
        dit(syHl && syHl.s === 'ko' && syHl.hl && att, `${t} : H — « Hors connexion : N saisies gardées sur cet appareil — envoyées au retour du réseau » (jamais « enregistré »)`, JSON.stringify({ syHl, att }));
        // Rechargement SANS réseau (le service worker sert l'app) : la feuille se rouvre au même point.
        const sw = await pg.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
        if (sw) {
          await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          // (13 nov., lot 45) Le Stock se dessine hors réseau avec son dernier état et porte SON « Faire l'inventaire ».
          await pg.waitForSelector('[data-sr-ecran]', { timeout: 20000 }).catch(() => {});
          await shot(pg, nomShot('recharge-hors-ligne'));
          if (!(await dejaOuvert(pg))) await ouvrirParPlus(pg, tel, 15000).catch((e) => console.log('    ' + String(e && e.message).slice(0, 200)));
          await pg.waitForSelector('[data-inventaire-hl] [data-inv-vue="saisie"]', { timeout: 15000 }).catch(() => {});
          const n5 = await pg.getAttribute('[data-inventaire-hl] [data-inv-vue="saisie"]', 'data-inv-n').catch(() => null);
          dit(n5 === '5', `${t} : H — rechargé SANS réseau : Stock → « Faire l'inventaire » reprend au même point (5 N° vus)`, String(n5));
        } else dit(false, `${t} : H — rechargé sans réseau : le service worker ne contrôle pas la page (le banc ne peut pas le jouer)`);
        await cliquer(pg, tel, '[data-inv-terminer]');
        await pg.waitForSelector('button:has-text("Voir le bilan")', { timeout: 8000 });
        await pg.waitForTimeout(500);
        await cliquer(pg, tel, 'button:has-text("Voir le bilan")');
        await pg.waitForSelector('[data-inventaire-hl] [data-inv-vue="bilan"]', { timeout: 8000 }).catch(() => {});
        const bilHl = await pg.evaluate(() => { const el = document.querySelector('[data-inv-vue="bilan"]'); if (!el) return null; const l = (s) => [...el.querySelectorAll(`[data-inv-section="${s}"] [data-inv-bilan]`)].map((x) => x.getAttribute('data-inv-bilan')); return { manque: l('manque'), trop: l('trop'), doublons: l('doublons'), passu: l('passu'), titres: [...el.querySelectorAll('[data-inv-section] h3')].map((h) => h.innerText) }; });
        dit(bilHl && bilHl.manque.join(',') === '1,B125' && bilHl.trop.join(',') === '60' && bilHl.doublons.join(',') === '2' && bilHl.passu.join(',') === '125', `${t} : H — le bilan HORS CONNEXION : à chercher N°1 et B125 · à vérifier N°60 · deux paires N°2 · pas su 125`, JSON.stringify(bilHl));
        dit(bilHl && bilHl.titres.some((x) => /^À chercher/.test(x)) && bilHl.titres.some((x) => /^À vérifier ·/.test(x)), `${t} : H — le bilan dit « À chercher » et « À vérifier »`, JSON.stringify(bilHl && bilHl.titres));
        const fautesH = await horsJetons(pg);
        dit(fautesH.length === 0, `${t} : H — aucune teinte hors des jetons hors connexion`, fautesH.slice(0, 4).join(' | '));
        await shot(pg, nomShot('bilan-hors-ligne'));
        dit(bh.pendantHl === 0, `${t} : H — hors connexion : l'inventaire ne lit ni n'écrit sa ligne, et rien qui touche un N° n'est envoyé (${bh.pendantHl}) — une lecture tentée (${bh.lecturesHl || 0}, l'écran resté en ligne une seconde) échoue sans rien écrire`, (bh.pendantHlQui || []).join(' | '));
        // Le réseau revient : les saisies faites hors connexion partent, une fois.
        bh.horsLigne = false; await ctx.setOffline(false);
        let arrive = false;
        for (let i = 0; i < 40 && !arrive; i++) { await pg.waitForTimeout(500); const lg = JSON.stringify(bh.ligne || {}); arrive = /"k":"60"/.test(lg) && /"k":"40"/.test(lg) && /"k":"125"/.test(lg) && /"finAt":[1-9]/.test(lg); }
        const saisiesK = bh.ligne && bh.ligne.courant ? Object.values(bh.ligne.courant.saisies || {}).map((x) => x.k).sort().join(',') : '';
        dit(arrive && saisiesK === '125,2,3,40,60' && bh.ecritures > ecrEnLigne, `${t} : H — le réseau revient : l'inventaire fait hors connexion arrive dans vrm_inventaire (rev ${bh.ligne && bh.ligne.rev}), chaque saisie UNE fois`, saisiesK);
        let attApres = true;
        for (let i = 0; i < 20 && attApres; i++) { attApres = await pg.evaluate(() => Object.keys(localStorage).some((k) => /^vrm_inventaire_attente_/.test(k))).catch(() => true); if (attApres) await pg.waitForTimeout(400); }
        dit(!attApres, `${t} : H — plus rien « en attente d'envoi » une fois la ligne acceptée`);
        // Rejouer une 2ᵉ fois ne double rien.
        const revAvant = bh.ligne && bh.ligne.rev;
        await pg.evaluate(() => { const u = (JSON.parse(localStorage.getItem('vrm_session') || '{}').user || {}).id; localStorage.setItem('vrm_inventaire_attente_' + u, '1'); window.dispatchEvent(new Event('online')); });
        await pg.waitForTimeout(2500);
        const saisiesK2 = bh.ligne && bh.ligne.courant ? Object.values(bh.ligne.courant.saisies || {}).map((x) => x.k).sort().join(',') : '';
        dit(saisiesK2 === saisiesK && bh.ligne.rev === revAvant, `${t} : H — rejoué une 2ᵉ fois : rien de doublé, rien de réécrit (rev ${revAvant} → ${bh.ligne && bh.ligne.rev})`, saisiesK2);
        // I — le constat figé se relit.
        await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-nouveau]', { timeout: 20000 });
        await cliquer(pg, tel, '[data-inv-nouveau]');
        await pg.waitForSelector('button:has-text("Commencer")', { timeout: 8000 }); await pg.waitForTimeout(500);
        await cliquer(pg, tel, '.vrm-fs button:has-text("Commencer"), [role="dialog"] button:has-text("Commencer")');
        await pg.waitForSelector('[data-inv-terminer]', { timeout: 8000 });
        await cliquer(pg, tel, '[data-inv-terminer]');
        await pg.waitForSelector('button:has-text("Voir le bilan")', { timeout: 8000 }); await pg.waitForTimeout(500);
        await cliquer(pg, tel, 'button:has-text("Voir le bilan")');
        await pg.waitForSelector('[data-inv-precedents]', { timeout: 8000 }).catch(() => {});
        const prec = await pg.evaluate(() => [...document.querySelectorAll('[data-inv-precedent]')].map((x) => ({ id: x.getAttribute('data-inv-precedent'), c: x.getAttribute('data-inv-precedent-constat'), t: x.innerText.replace(/\s+/g, ' ') })));
        dit(prec.length === 1 && prec[0].c === '1' && /5 N° vus · 2 à chercher · 1 à vérifier · 1 doublon/.test(prec[0].t), `${t} : I — « Inventaires précédents » : celui d'avant, avec SON constat (5 vus · 2 à chercher · 1 à vérifier · 1 doublon)`, JSON.stringify(prec));
        if (prec[0]) await cliquer(pg, tel, `[data-inv-revoir="${prec[0].id}"]`);
        await pg.waitForSelector('[data-inv-vue="revoir"]', { timeout: 8000 }).catch(() => {});
        const rv = await pg.evaluate(() => { const el = document.querySelector('[data-inv-vue="revoir"]'); if (!el) return null; const l = (s) => [...el.querySelectorAll(`[data-inv-constat-section="${s}"] [data-inv-constat-n]`)].map((x) => x.getAttribute('data-inv-constat-n')); return { manque: l('manque'), trop: l('trop'), doublons: l('doublons'), passu: l('passu'), texte: el.innerText.replace(/\s+/g, ' ') }; });
        dit(rv && rv.manque.join(',') === '1,B125' && rv.trop.join(',') === '60' && rv.doublons.join(',') === '2' && rv.passu.join(',') === '125' && /fait hors connexion, avec la liste des (paires|articles) du/.test(rv.texte), `${t} : I — « Revoir » : le constat TEL QU'IL ÉTAIT (à chercher 1, B125 · à vérifier 60 · doublon 2), fait hors connexion`, JSON.stringify(rv && { ...rv, texte: rv.texte.slice(0, 120) }));
        const fautesI = await horsJetons(pg);
        dit(fautesI.length === 0, `${t} : I — aucune teinte hors des jetons dans le constat`, fautesI.slice(0, 4).join(' | '));
        await shot(pg, nomShot('constat'));
        // J — AUCUNE écriture de N° sur tout le banc.
        const NUMS = ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_slots', 'vinted_sale_overrides'];
        const touche = bh.autres.filter((x) => NUMS.some((k) => { try { const c = JSON.parse(x.corps || 'null'); const rows = Array.isArray(c) ? c : [c]; return rows.some((r) => r && r.data && Object.prototype.hasOwnProperty.call(r.data, k) && JSON.stringify(r.data[k]) !== JSON.stringify(MAIN[k])); } catch (_) { return false; } }));
        const local = await pg.evaluate((ks) => ks.map((k) => localStorage.getItem(k)), NUMS);
        dit(touche.length === 0 && local.every((v, i) => v === (MAIN[NUMS[i]] === undefined ? null : JSON.stringify(MAIN[NUMS[i]]))), `${t} : J — AUCUNE écriture de N° (requêtes relues : ${bh.autres.length} envoi(s) hors vrm_inventaire, aucun ne change un N°, un pool ou une case)`, JSON.stringify(touche.slice(0, 2).map((x) => x.u.slice(0, 80))));
        const largeH = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(largeH <= 1, `${t} : F — pas de défilement horizontal (pavé, hors connexion, constat)`, String(largeH));
        dit(errs.length === 0, `${t} : F — aucune erreur de page (G-H-I-J)`, errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
      // E — la lecture de la ligne en panne : rien n'est écrit.
      if (!seulNeuf) await essaie(t + ' E', async () => {
        const bp = nouvelleBase(); bp.panne = true;
        const { ctx, pg, errs } = await rendre(b, { tel, sombre, tab: 'garage', base: bp });
        await ouvrirInventaire(pg, tel);
        await pg.waitForSelector('[data-inv-commencer]:not([disabled])', { timeout: 25000 });
        await toucher(pg, tel, '[data-inv-commencer]');
        await pg.waitForSelector('[data-inv-champ]', { timeout: 8000 });
        await taper(pg, tel, '3');
        await pg.waitForTimeout(1800);
        const sy = await pg.getAttribute('[data-inv-sync]', 'data-inv-sync');
        const local = await pg.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^vrm_inventaire_local_/.test(x)); return k ? localStorage.getItem(k) : null; });
        dit(sy === 'ko' && bp.ecritures === 0 && bp.lectures > 0 && /"k":"3"/.test(local || ''), `${t} : E — lecture en panne : AUCUNE écriture (${bp.ecritures}), la saisie gardée sur l'appareil, dit « pas encore enregistré »`, JSON.stringify({ sy, e: bp.ecritures, l: bp.lectures }));
        await shot(pg, nomShot('panne'));
        dit(errs.length === 0, `${t} : F — aucune erreur de page (panne)`, errs.join(' | ').slice(0, 300));
        await ctx.close();
      });
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
  console.log(ko ? `\n${ko} KO` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
