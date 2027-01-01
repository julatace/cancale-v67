// BANC : vestiaire-messages-comptes (21 nov.) — après la construction (BANC_PORT pour le port ; SHOTS=dossier pour les captures).
// Messages · Vestiaire et Ventes avec Vestiaire (lot vestiaire-messages, extension 5.412.0). Données INVENTÉES (dépôt public).
// 390 tactile clair, 1512 sombre.
//   A. Messages (liste mélangée, FilsTous) : les comptes Vestiaire SÉPARÉS (règle du 12 nov.) — le compte ouvert dans l’onglet d’abord, puis l’autre
//      compte ; dans chaque groupe le plus récent en haut ; un en-tête par groupe ; le fil se lit. Répondre : le champ de
//      l'APP gardé par `peutAgir` (§3 « Agir depuis l'app », 24 nov.) — ici l'extension n'a pas l'onglet Vestiaire de ce
//      compte ⇒ lecture seule, aucun envoi, la raison dite (le cas « porte ouverte » : banc agir-si-connecte, audit-agir-si-connecte).
//   B. Ventes : la vente Vestiaire (lue par l'extension) est dans la liste VISIBLE (« En cours », puis « Toutes »), avec le logo du site.
//   C. (12 déc., vestiaire-finitions) Le pied du fil (le champ, ou sa raison en lecture seule) reste VISIBLE : dans la fenêtre et dans
//      chaque boîte qui coupe ce qui la dépasse — le fil défile, le pied reste posé (à 1512×950 il tombait sous le bas de la carte).
//   E. (12 déc., vestiaire-finitions) Une bulle courte (« Bonjour ! ») tient sur UNE ligne : jamais « Bonj / our ! ».
//   D. (12 déc., vestiaire-finitions) UNE vente, UN montant : la rangée « En cours » et la rangée « Toutes » de la vente V1 disent le
//      même montant (ce que Vestiaire verse, `montantRecuVc`, celui que les totaux comptent) — « — » d'un côté, 180,50 € de l'autre, c'était deux chiffres pour un fait.
process.env.BANC_PROPRIETAIRE = process.env.BANC_PROPRIETAIRE || '1';   // (22 déc.) Leboncoin, Vestiaire, eBay « Bientôt » pour un client : ce banc juge ces sites, il joue le propriétaire (_porte-banc.cjs)
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
// (31 déc.) Vestiaire est caché à l'écran depuis le 30 déc. (Julien : « tu gardes tout dans le code ») : ses écrans se jugent avec
// l'interrupteur vidé (_sites-rouverts.cjs) ; F juge la version LIVRÉE, où ses messages ne se montrent pas.
const LIVRE = path.join(__dirname, '..', '..', 'dist');
const ROUVERT = require('./_sites-rouverts.cjs').distRouvert(LIVRE);
let DIST = ROUVERT;
const PORT = Number(process.env.BANC_PORT) || 8094;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || '';
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const MOI = '11112222', AUTRE = '99998888';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const PHOTO = (n) => `https://images.vestiairecollective.com/produit/${n}-1_3.jpg`;
const conv = (id, compte, h, apercu, titre, art) => [id, { productId: art, ref: '', nonLu: false, date: ilYaH(h), apercu, apercuDeMoi: false, compte, titre, photo: PHOTO(art), source: 'notifications' }];
const lignes = () => [
  { id: 'main', data: { vinted_used_numeros: [1, 2, 3], vinted_annonce_numeros: {} } },
  { id: 'harvest_111_listings', data: { capturedAt: ilYaH(0.1), payload: { items: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [] } } },
  { id: 'vc_session', data: { id: MOI, at: ilYaH(0.1), source: 'stream' } },
  { id: 'vc_listings', data: { capturedAt: ilYaH(0.3), complet: true, liens: {}, items: {
    71000001: { titre: 'Salomon XT-6', photo: PHOTO(71000001), statut: 'published', vuAt: ilYaH(0.3), compte: MOI, prix: { valeur: 220, devise: 'EUR', cle: 'price' } },
  } } },
  { id: 'vc_messages', data: { capturedAt: ilYaH(0.2), compteurs: { [MOI]: { messages: 1, at: ilYaH(0.2) } }, conversations: Object.fromEntries([
    conv('33334444-71000001', MOI, 5, 'Toujours dispo ?', 'Salomon XT-6', '71000001'),
    conv('55556666-71000002', MOI, 1, 'Vous faites un prix ?', 'Sac cabas', '71000002'),
    conv('77778888-71000003', AUTRE, 0.5, 'Envoi rapide ?', 'Escarpins tressés', '71000003'),
  ]) } },
  { id: 'vc_fil_55556666-71000002', data: { conv: '55556666-71000002', compte: MOI, productId: '71000002', n: 2, dernierAt: ilYaH(1), apercu: 'Vous faites un prix ?', dernierDeMoi: false,
    messages: [{ id: 'm1', t: 'Bonjour !', deMoi: false, at: ilYaH(2) }, { id: 'm2', t: 'Vous faites un prix ?', deMoi: false, at: ilYaH(1) }] } },
  { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: ilYaH(0.3), complet: true }, ventes: { at: ilYaH(0.3) } }, ventes: {
    V1: { productId: '71000009', aExpedier: true, date: ilYaH(5), titre: 'Gucci Ace blanche', photo: PHOTO(71000009), etat: 'ACTION_NEEDED', compte: MOI,
      montant: { valeur: 180.5, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost' },
  } } },
];
let LIGNES = lignes();
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 200)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
// Le faux pont de l'extension 5.364 : il note les commandes et répond comme le fond.
const PONT = ({ version }) => {
  window.__cmds = []; window.__VRM_BAISSE_PAUSE = 0;
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: null, cmds: {}, vcOffre: true, vcPrix: true } });
    if (d.__vmr === 'cmd') {
      const c = {}; for (const k of Object.keys(d)) if (!['__vmr', 'reqId'].includes(k)) c[k] = d[k];
      window.__cmds.push(c);
      if (d.cmd === 'vcPrix') { post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, etape: 'fait', ancien: d.avantCents / 100, prixVu: d.apresCents / 100 } }); return; }
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, jobId: 'vc:' + d.id, etape: 'depot' } });
    }
  });
  post({ __vmr: 'ready', version });
};

async function preparer(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sombre) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_visite_vue', 'true'); } catch (_) {} }, sombre);
  await pg.addInitScript(PONT, { version: '5.412.0' });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    if (/images\.vestiairecollective\.com|img\.test|vinted\.net/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#c8b08a"/></svg>' });
    return r.fulfill({ status: 404, body: '' });
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}

const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, 'vcm-' + nom + '.png'), fullPage: false }); };
const sain = async (pg, ecran) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${ecran} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined|vcMsg\./.exec(r.t);
  dit(!m, `${ecran} : ni garde-fou ni clé de traduction affichée`, m && m[0]);
};
(async () => {
  let b;
  try {
    srv.listen(PORT);
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, true]]) {
      const nomVp = `${vp.width}${sombre ? '-sombre' : ''}`;
      console.log(`── ${nomVp}`);
      LIGNES = lignes();
      const { ctx, pg, errs } = await preparer(b, vp, sombre);
      await essaie('A. Messages · Vestiaire', async () => {
        // (20 nov. soir, plus de sélecteur de plateforme) Messages = la liste MÉLANGÉE (FilsTous, l'écran monté) :
        // les conversations Vestiaire y sont groupées PAR COMPTE, le compte ouvert dans l'onglet Vestiaire d'abord.
        await pg.goto(`http://localhost:${PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-msg-groupe^="vestiaire:"]', { timeout: 60000 });
        await pg.waitForTimeout(800);
        const v = await pg.evaluate(() => [...document.querySelectorAll('[data-msg-groupe]')].map((g) => ({ cle: g.getAttribute('data-msg-groupe'), onglet: g.getAttribute('data-msg-groupe-onglet') === '1',
          titre: (g.querySelector('h3') || {}).innerText || '', fils: [...g.querySelectorAll('[data-fil]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()) })));
        const vc = v.filter((g) => g.cle.startsWith('vestiaire:'));
        dit(vc.length === 2 && vc[0].cle === 'vestiaire:11112222' && vc[0].onglet && vc[1].cle === 'vestiaire:99998888' && !vc[1].onglet, 'A · Vestiaire : le compte ouvert dans l’onglet d’abord, puis l’AUTRE compte (groupes séparés) — même si l’autre a la conversation la plus récente', JSON.stringify(vc.map((g) => [g.cle, g.onglet, g.titre])));
        dit(/Autre compte Vestiaire/.test(vc[1] ? vc[1].titre : ''), 'A · l’autre compte est nommé (« Autre compte Vestiaire »), jamais confondu', vc[1] && vc[1].titre);
        dit(vc[0] && vc[0].fils.length === 2 && /Sac cabas/.test(vc[0].fils[0]) && /Salomon/.test(vc[0].fils[1]), 'A · dans le compte ouvert, le plus récent en haut — et la conversation dont le fil n’est pas encore lu est MONTRÉE (Salomon, vue dans la liste Vestiaire)', JSON.stringify(vc[0] && vc[0].fils));
        await capture(pg, 'messages-' + nomVp);
        await pg.click('[data-msg-groupe="vestiaire:11112222"] [data-fil] >> text=Sac cabas');
        await pg.waitForSelector('[data-vc-fil-ouvert="55556666-71000002"]', { timeout: 15000 });
        await pg.waitForTimeout(800);
        // (11 déc.) Depuis le 24 nov. (CLAUDE.md §3 « Agir depuis l'app », f5c3b4e14d) le pied du fil est le champ de l'APP
        // (`data-vc-repondre="app"`, src/agir/Agir.jsx `ComposerReponse`), gardé par la porte `peutAgir` : l'ancien pied
        // « panneau » n'existe plus. Ici l'extension (5.412, faux pont) ne déclare AUCUN onglet Vestiaire pour 11112222 :
        // la porte dit non ⇒ LECTURE SEULE — aucun envoi possible, la raison « ouvre Vestiaire Collective » dite.
        const f = await pg.evaluate(() => { const c = document.querySelector('[data-vc-fil-ouvert="55556666-71000002"]'); const p = document.querySelector('[data-vc-repondre]');
          const comp = p && p.querySelector('[data-agir-composer="vestiaire"]');
          const envoi = p ? [...p.querySelectorAll('[data-agir-envoyer], button')].filter((x) => x.hasAttribute('data-agir-envoyer') || /^Envoyer$/i.test(x.innerText.trim())) : [];
          const champs = p ? [...p.querySelectorAll('textarea, input[type="text"]')] : [];
          return { t: c ? c.innerText : '', pied: p ? p.getAttribute('data-vc-repondre') : '',
            agir: comp ? comp.getAttribute('data-agir') : '', compte: comp ? comp.getAttribute('data-agir-compte') : '',
            envoyerActifs: envoi.filter((x) => !x.disabled && x.getAttribute('aria-disabled') !== 'true').length,
            champsActifs: champs.filter((x) => !x.disabled && !x.readOnly).length,
            // la raison : dite (ordinateur) ou portée par le champ éteint + lue au lecteur d'écran (téléphone v4, 9 déc.)
            raison: p ? [...p.querySelectorAll('[data-mp-raison], .vrm-sr')].map((x) => (x.textContent || '') + ' ' + (x.getAttribute('title') || '')).join(' ').trim() : '',
            envoyer: c ? [...c.querySelectorAll('button')].filter((x) => /^Envoyer$/i.test(x.innerText.trim())).length : -1 }; });
        dit(/Bonjour !/.test(f.t) && /Vous faites un prix/.test(f.t), 'A · le fil se lit (2 messages)', f.t.slice(0, 160));
        dit(f.pied === 'app' && f.agir === 'lecture' && f.compte === '11112222', 'A · le pied est le champ de l’app, gardé par peutAgir : extension SANS onglet Vestiaire de ce compte ⇒ lecture seule', JSON.stringify({ pied: f.pied, agir: f.agir, compte: f.compte }));
        dit(f.envoyerActifs === 0 && f.champsActifs === 0 && f.envoyer === 0, 'A · porte fermée ⇒ aucun envoi depuis l’app (ni bouton d’envoi actif, ni champ à remplir)', JSON.stringify({ envoyerActifs: f.envoyerActifs, champsActifs: f.champsActifs, envoyer: f.envoyer }));
        dit(/ouvre Vestiaire Collective/i.test(f.raison), 'A · la raison dit le geste (« Pour répondre, ouvre Vestiaire Collective… »)', f.raison.slice(0, 120));
        // C · le pied VISIBLE, avant et après avoir fait défiler le fil jusqu'en haut (le fil défile, le pied reste posé).
        const piedVu = () => pg.evaluate(() => {
          const p = document.querySelector('[data-vc-repondre]'); if (!p || !p.getClientRects().length) return { ok: false, raison: 'pas de pied' };
          const r = p.getBoundingClientRect(); const coupe = [];
          if (r.bottom > innerHeight + 1 || r.top < -1) coupe.push('fenêtre ' + Math.round(r.top) + '–' + Math.round(r.bottom) + ' / ' + innerHeight);
          for (let a = p.parentElement; a && a !== document.documentElement; a = a.parentElement) {
            const cs = getComputedStyle(a); if (!/hidden|auto|scroll|clip/.test(cs.overflowY + cs.overflow)) continue;
            const b = a.getBoundingClientRect(); if (r.bottom > b.bottom + 1 || r.top < b.top - 1) coupe.push((a.className && String(a.className).slice(0, 40) || a.tagName) + ' ' + Math.round(b.top) + '–' + Math.round(b.bottom));
          }
          return { ok: coupe.length === 0 && r.height > 0, pied: [Math.round(r.top), Math.round(r.bottom)], coupe };
        });
        // E · (12 déc., vestiaire-finitions — « Bonj / our ! ») une bulle courte tient sur UNE ligne : jamais un mot coupé au milieu.
        const bulle = await pg.evaluate(() => {
          const h = document.querySelector('[data-vc-fil-ouvert] .vrm-chat-history'); if (!h) return null;
          const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/Bonjour !/.test(n.nodeValue)) break;
          if (!n) return null; const r = document.createRange(); r.selectNodeContents(n);
          const lignes = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
          const b = n.parentElement.closest('.vrm-bulle'); return { lignes: lignes.size, largeur: b ? Math.round(b.getBoundingClientRect().width) : null };
        });
        dit(bulle && bulle.lignes === 1, `E · ${nomVp} : la bulle « Bonjour ! » tient sur UNE ligne (aucun mot coupé)`, JSON.stringify(bulle));
        const c1 = await piedVu();
        dit(c1.ok, `C · ${nomVp} : le pied du fil (lecture seule, sa raison) est VISIBLE, jamais sous le bas de la carte`, JSON.stringify(c1));
        await pg.evaluate(() => { const c = document.querySelector('[data-vc-fil-ouvert="55556666-71000002"]'); for (let a = c; a; a = a.parentElement) { if (a.scrollHeight > a.clientHeight + 2) { a.scrollTop = 0; } } });
        await pg.waitForTimeout(300);
        const c2 = await piedVu();
        dit(c2.ok, `C · ${nomVp} : fil remonté en haut, le pied reste posé et visible`, JSON.stringify(c2));
        // C · un LONG fil (40 bulles recopiées dans la page, aucune donnée) : l'historique défile DANS la carte, le pied reste visible.
        await pg.evaluate(() => { const h = document.querySelector('[data-vc-fil-ouvert] .vrm-chat-history'); const b = h && h.lastElementChild; if (b) for (let i = 0; i < 40; i++) h.appendChild(b.cloneNode(true)); });
        await pg.waitForTimeout(300);
        const c3 = await piedVu();
        const defile = await pg.evaluate(() => { const h = document.querySelector('[data-vc-fil-ouvert] .vrm-chat-history'); return h ? { ch: h.clientHeight, sh: h.scrollHeight } : null; });
        dit(c3.ok && defile && defile.sh > defile.ch + 50 && defile.ch >= 120, `C · ${nomVp} : long fil ⇒ l'historique défile dans la carte, le pied reste visible`, JSON.stringify({ ...c3, defile }));
        await sain(pg, 'Messages · Vestiaire');
        await capture(pg, 'fil-' + nomVp);
      });
      await essaie('B. Ventes', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => /Gucci Ace blanche/.test(document.body.innerText), null, { timeout: 60000 });
        await pg.waitForTimeout(800);
        // (11 déc.) La rangée JUGÉE est la rangée VUE (identité de la vente V1, visible) : la liste « Toutes » reste montée,
        // cachée, sous la case « En cours » — la juger, c'était mesurer une rangée que personne ne voit.
        const rangee = (avecPrix) => pg.evaluate((avecPrix) => {
          const r = [...document.querySelectorAll('[data-vn-rang$=":V1"], [data-vt-rang$=":V1"], [data-tt-ligne$=":V1"]')].filter((e) => e.getClientRects().length > 0 && /Gucci Ace\s+blanche/.test(e.innerText) && (!avecPrix || /180,50/.test(e.innerText)));
          const e = r[0];
          const logo = (x) => !!(x && x.querySelector('[data-logo-site="vestiaire"], [data-site="vestiaire"], svg[aria-label*="Vestiaire" i], img[alt*="Vestiaire" i]')) || /Vestiaire/.test(x ? x.innerText : '');
          // (12 déc., D) le MONTANT affiché sur la rangée vue : sa cellule de valeur (jamais le N° gravé ni la date) ; aucune ⇒ « — ».
          //    = l'élément (feuille) dont TOUT le texte est un montant en euros, au téléphone comme dans le tableau de l'ordinateur.
          const val = e ? [...e.querySelectorAll('*')].find((x) => !x.children.length && x.getClientRects().length && /^\s*\d[\d\s\u00a0\u202f]*,\d{2}\s*€\s*$/.test(x.textContent || '')) : null;
          return { n: r.length, t: e ? e.innerText.replace(/\s+/g, ' ') : '', logo: r.length > 0 && r.every(logo), montant: val ? val.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : '' };
        }, avecPrix);
        // (31 déc.) SA rangée « à envoyer » arrive avec la lecture des départs Vestiaire ; avant, la vente attend sous « Autres en cours »
        // (`data-vq-autre`, 10 déc.) : l'état posé se juge, 20 s au plus — jamais là ⇒ rouge (§6.5).
        await pg.waitForFunction(() => [...document.querySelectorAll('[data-vn-rang$=":V1"], [data-tt-ligne$=":V1"]')].some((e) => e.getClientRects().length), null, { timeout: 20000 }).catch(() => {});
        const v = await rangee(false);
        dit(v.n > 0, 'B · la vente Vestiaire est dans Ventes (rangée visible de « En cours »)', v.t);
        dit(v.logo, 'B · avec le site (logo ou nom Vestiaire) sur sa rangée visible', v.t);
        await pg.evaluate(() => { const e = document.querySelector('[data-vt-rang$=":V1"], [data-vn-rang$=":V1"], [data-tt-ligne$=":V1"]'); if (e && e.getClientRects().length) e.scrollIntoView({ block: 'center' }); });
        await capture(pg, 'ventes-' + nomVp);
        // « Toutes » : la même vente, son montant (180,50 €) et son site, sur la rangée VISIBLE.
        await pg.click('[data-vq-toutes]');
        await pg.waitForFunction(() => [...document.querySelectorAll('[data-vt-rang$=":V1"], [data-tt-ligne$=":V1"]')].some((e) => e.getClientRects().length > 0 && /180,50/.test(e.innerText)), null, { timeout: 15000 });
        await pg.waitForTimeout(400);
        const vt = await rangee(true);
        dit(vt.n > 0, 'B · « Toutes » : la vente Vestiaire avec son montant (180,50 €), visible', vt.t);
        dit(vt.logo, 'B · « Toutes » : avec le site (logo ou nom Vestiaire) sur sa rangée visible', vt.t);
        dit(/\d,\d{2}\s*€/.test(vt.montant) && v.montant === vt.montant, 'D · une vente, UN montant : « En cours » et « Toutes » disent le même (' + vt.montant + ')', JSON.stringify({ enCours: v.montant || '—', toutes: vt.montant || '—' }));
        await sain(pg, 'Ventes');
        await capture(pg, 'ventes-toutes-' + nomVp);
      });
      await essaie('F. la version livrée', async () => {
        DIST = LIVRE; const l = await preparer(b, vp, sombre);
        try {
          await l.pg.goto(`http://localhost:${PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' });
          await l.pg.waitForFunction(() => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran') === 'messages' && m.innerText.trim().length > 20; }, null, { timeout: 60000 });
          await l.pg.waitForTimeout(4000);
          const v = await l.pg.evaluate(() => ({ groupes: document.querySelectorAll('[data-msg-groupe^="vestiaire:"]').length, nomme: /vestiaire|Sac cabas/i.test(document.body.innerText) }));
          dit(v.groupes === 0 && !v.nomme, `F · ${nomVp} : version livrée, Vestiaire caché ⇒ Messages s’affiche sans ses conversations ni son nom`, JSON.stringify(v));
          dit(l.errs.length === 0, `F · ${nomVp} : aucune erreur d’app`, l.errs.join(' | ').slice(0, 200));
          await capture(l.pg, 'livre-' + nomVp);
        } finally { DIST = ROUVERT; await l.ctx.close(); }
      });
      dit(errs.length === 0, `${nomVp} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ banc vestiaire-messages-comptes : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ banc vestiaire-messages-comptes : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
