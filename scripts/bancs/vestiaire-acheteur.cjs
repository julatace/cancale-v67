// BANC : vestiaire-acheteur (11 déc., lot vestiaire-egalite-11dec, ext. 5.610.0) — après la construction (BANC_PORT ; SHOTS=dossier).
// Julien (vente du sac, 7 déc.) : « la pp de l'acheteur n'apparaît pas ». Données INVENTÉES (dépôt public).
// 390 tactile clair, 390 sombre, 1512 clair, 1512 sombre.
//   A. Messages : la conversation dont la personne est connue PAR SON IDENTIFIANT (`vc_personnes`, clé `{personne}-{article}`)
//      porte SA photo de profil ; une personne sans photo (« missing_avatar ») : ses INITIALES ; une personne inconnue : comme
//      avant (la photo de l'article), jamais un faux visage.
//   B. Ventes : la vente Vestiaire dont la frise a donné l'acheteur (`acheteurId`) montre sa photo et son pseudo dans la fiche ;
//      une vente sans identifiant : « — », sans visage.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 8094;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || '';
const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const MOI = '11112222', AUTRE = '99998888';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const PHOTO = (n) => `https://images.vestiairecollective.com/produit/${n}-1_3.jpg`;
const conv = (id, compte, h, apercu, titre, art) => [id, { productId: art, ref: '', nonLu: false, date: ilYaH(h), apercu, apercuDeMoi: false, compte, titre, photo: PHOTO(art), source: 'notifications' }];
const PROFIL = (id) => `https://images.vestiairecollective.com/profil/${id}-0123456789abcdef0123456789abcdef.jpg`;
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
    conv('77778888-71000003', MOI, 0.5, 'Envoi rapide ?', 'Escarpins tressés', '71000003'),
    // la clé désigne la personne 33334444, mais un AUTRE article que la conversation : jamais sa photo.
    conv('33334444-71000005', MOI, 8, 'Et en 39 ?', 'Mocassins inventés', '71000004'),
  ]) } },
  { id: 'vc_personnes', data: { capturedAt: ilYaH(0.1), personnes: {
    33334444: { photo: PROFIL(33334444), pseudo: 'lucie_b', at: ilYaH(0.1) },
    55556666: { photo: '', pseudo: 'marc.d', at: ilYaH(0.1) },
  } } },
  { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: ilYaH(0.3), complet: true }, ventes: { at: ilYaH(0.3) } }, ventes: {
    V1: { productId: '71000009', aExpedier: true, date: ilYaH(5), titre: 'Gucci Ace blanche', photo: PHOTO(71000009), etat: 'ACTION_NEEDED', compte: MOI,
      montant: { valeur: 180.5, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost', acheteurId: '33334444' },
    V2: { productId: '71000010', aExpedier: true, date: ilYaH(6), titre: 'Sac seau inventé', photo: PHOTO(71000010), etat: 'ACTION_NEEDED', compte: MOI,
      montant: { valeur: 90, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost' },
    // (Julien, le sac du 7 déc.) la FORME mesurée de sa vente : partie (« shipmentInProgress »), bordereau et suivi, photo
    // `…/produit/{id}-1_2.jpg` rangée sur la vente ; « à envoyer » faux. Sa photo d'article doit se voir.
    71000011: { productId: '71000011', aExpedier: false, date: ilYaH(30), titre: 'Sac porté épaule inventé', photo: 'https://images.vestiairecollective.com/produit/71000011-1_2.jpg', etat: 'ACTION_NEEDED',
      statutVc: 'shipmentInProgress', etapesVc: { sellerShipment: 'inProgress' }, compte: MOI, suivi: 'XY123456789FR', transporteur: 'Colissimo', bordereau: { id: 'vc_label_71000011' }, sources: ['ventes'] },
    // une vente connue sans photo : la vignette vide de Vinted, jamais une image cassée.
    71000012: { productId: '71000012', aExpedier: false, date: ilYaH(40), titre: 'Ceinture sans photo inventée', etat: 'ACTION_NEEDED', statutVc: 'paymentComplete', compte: MOI, sources: ['ventes'] },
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
    if (/images\.vestiairecollective\.com\/profil\//.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#8FA9C4"/><circle cx="48" cy="38" r="18" fill="#F1E3D3"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="#F1E3D3"/></svg>' });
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

const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, 'vca-' + nom + '.png'), fullPage: false }); };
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
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]].filter(([vp]) => !process.env.LARGEURS || process.env.LARGEURS.split(',').includes(String(vp.width)))) {
      const nomVp = `${vp.width}${sombre ? '-sombre' : '-clair'}`;
      console.log(`── ${nomVp}`);
      LIGNES = lignes();
      const { ctx, pg, errs } = await preparer(b, vp, sombre);
      const profils = []; pg.on('request', (q) => { if (/images\.vestiairecollective\.com\/profil\//.test(q.url())) profils.push(q.url()); });
      await essaie('A. Messages', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-msg-groupe^="vestiaire:"] [data-fil]', { timeout: 25000 });
        await pg.waitForTimeout(1500);
        const f = await pg.evaluate(() => [...document.querySelectorAll('[data-msg-groupe^="vestiaire:"] [data-fil]')].map((b) => {
          const av = b.querySelector('[data-avatar]'); const img = av && av.querySelector('img');
          return { t: b.innerText.replace(/\s+/g, ' ').trim(), tuile: (b.querySelector('[data-fil-tuile]') || { getAttribute: () => '' }).getAttribute('data-fil-tuile'),
            av: av ? av.getAttribute('data-avatar') : '', src: img ? img.getAttribute('src') || '' : '', ini: ((av && av.querySelector('.vrm-av-ini')) || {}).textContent || '' };
        }));
        const de = (...mots) => f.find((x) => mots.some((m) => x.t.includes(m))) || {};
        const sal = de('Salomon', 'lucie_b'), sac = de('Sac cabas', 'marc.d'), esc = de('Escarpins'), moc = de('Mocassins');
        dit(sal.av === 'photo' && /profil/.test(sal.src) && /lucie_b/.test(sal.t), 'A1 la personne connue par SON identifiant : sa photo de profil et son pseudo', JSON.stringify(sal));
        dit(sac.av === 'initiale' && /^MD?$/.test(sac.ini) && /marc\.d/.test(sac.t), 'A2 Vestiaire dit « pas de photo » : ses initiales (MD), jamais un visage', JSON.stringify(sac));
        dit(esc.tuile === 'paire' && !/lucie_b|marc\.d/.test(esc.t), 'A3 une personne inconnue : la photo de l’article, comme avant (rien d’inventé)', JSON.stringify(esc));
        dit(moc.tuile === 'paire' && !/lucie_b/.test(moc.t), 'A4 la clé nomme une personne mais un AUTRE article : jamais sa photo', JSON.stringify(moc));
        await sain(pg, 'Messages');
        await capture(pg, 'messages-' + nomVp);
      });
      await essaie('B. Ventes', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => /Gucci Ace blanche/.test(document.body.innerText), null, { timeout: 25000 });
        await pg.waitForTimeout(1000);
        const ouvrir = async (titre) => {
          const r = pg.locator(`text=${titre}`).first();
          await r.scrollIntoViewIfNeeded().catch(() => {});
          await r.click({ timeout: 8000 });
          await pg.waitForTimeout(1500);
        };
        // C. LA PHOTO DE L'ARTICLE de chaque vente Vestiaire (par SA vente, jamais par le titre) : le sac parti la montre.
        const enCours = pg.locator('[data-vq-case="envoyer"]').first();
        if (await enCours.isVisible().catch(() => false)) { await enCours.click().catch(() => {}); await pg.waitForTimeout(1200); }
        await pg.waitForFunction(() => /Sac porté épaule/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const ph = await pg.evaluate(() => {
          const ligne = (mot) => { const c = [...document.querySelectorAll('[role="listitem"], [role="row"], tr, li, button')].filter((e) => e.innerText && e.innerText.includes(mot) && e.innerText.length < 400).sort((a, b) => a.innerText.length - b.innerText.length)[0];
            if (!c) return { vue: false };
            const img = [...c.querySelectorAll('img')].map((i) => i.getAttribute('src') || '');
            return { vue: true, img, casse: [...c.querySelectorAll('img')].some((i) => i.complete && i.naturalWidth === 0) }; };
          return { sac: ligne('Sac porté épaule'), sans: ligne('Ceinture sans photo') };
        });
        dit(ph.sac.vue && ph.sac.img.some((u) => /71000011-1_2/.test(u)), 'C1 la vente partie (le sac) montre la photo de SON article', JSON.stringify(ph.sac));
        dit(!ph.sans.vue || (!ph.sans.img.some((u) => /produit\//.test(u)) && !ph.sans.casse), 'C2 une vente sans photo : aucune image d’un autre article, aucune image cassée', JSON.stringify(ph.sans));
        await capture(pg, 'en-cours-' + nomVp);
        await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => /Gucci Ace blanche/.test(document.body.innerText), null, { timeout: 25000 });
        await pg.waitForTimeout(1000);
        await ouvrir('Gucci Ace blanche');
        const a = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-vn-acheteur-av]')].find((x) => x.offsetParent !== null); const img = e && e.querySelector('img');
          return { av: e ? e.getAttribute('data-vn-acheteur-av') : '', src: img ? img.getAttribute('src') || '' : '', t: document.body.innerText.includes('lucie_b') }; });
        dit(a.av === 'photo' && /profil/.test(a.src) && a.t, 'B1 la vente dont la frise a donné l’acheteur : sa photo et son pseudo dans la fiche', JSON.stringify(a));

        // D. LA FICHE (téléphone, v4) : aucun « — » seul, aucune rangée vide, « Imprimer » actif quand le bordereau existe.
        const ficheV4 = () => pg.evaluate(() => {
          const f = [...document.querySelectorAll('[data-vn-v4-fiche]')].find((x) => x.offsetParent !== null);
          if (!f) return null;
          const vis = (e) => e && e.offsetParent !== null;
          const tiretSeul = [...f.querySelectorAll('[data-v4-inconnu]')].filter(vis).length;
          const lignesVides = [...f.querySelectorAll('[data-vn-v4-faits] .n-v3-ligne')].filter(vis).filter((l) => { const v = l.querySelector('.n-v3-ligne-valeur'); const t = v ? v.textContent.trim() : ''; return (!t || t === '—') && !l.querySelector('[data-vn-acheteur-av]'); }).map((l) => l.textContent.trim());
          const bouton = f.querySelector('button[data-vn-v4-imprimer]');
          return { tiretSeul, lignesVides, bouton: bouton ? { actif: !bouton.disabled, n: bouton.getAttribute('data-vn-v4-imprimer') } : null, sansBord: !!f.querySelector('[data-vn-v4-sans-bordereau]'),
            montant: (f.querySelector('[data-vn-v4-montant]') || {}).textContent || '', suivi: [...f.querySelectorAll('[data-vn-v4-suivi]')].map((x) => x.textContent.trim()) };
        });
        const fA = vp.width < 600 ? await ficheV4() : null;
        if (vp.width < 600) {
          dit(fA && fA.tiretSeul === 0 && /pas encore lu/i.test(fA.montant), 'D1 montant pas lu : une ligne courte, aucun « — » géant', JSON.stringify(fA));
          dit(fA && !fA.bouton && fA.sansBord, 'D2 sans bordereau : pas de bouton éteint, la raison en une ligne', JSON.stringify(fA));
          dit(fA && fA.lignesVides.length === 0, 'D3 aucune rangée vide (date limite, suivi) dans la fiche', JSON.stringify(fA));
        }
        await sain(pg, 'Ventes');
        await capture(pg, 'vente-' + nomVp);
        if (vp.width < 600) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => /Sac seau/.test(document.body.innerText), null, { timeout: 25000 }); await pg.waitForTimeout(800); }
        await ouvrir('Sac seau inventé');
        const b2 = await pg.evaluate(() => ({ av: [...document.querySelectorAll('[data-vn-acheteur-av]')].filter((x) => x.offsetParent !== null).length, lucie: /lucie_b/.test(document.body.innerText) }));
        dit(b2.av === 0 && !b2.lucie, 'B2 une vente sans identifiant d’acheteur : « — », aucun visage, aucun pseudo d’une autre vente', JSON.stringify(b2));
        await capture(pg, 'vente-sans-' + nomVp);
        // D4. Le sac (bordereau rangé, suivi lu) : « Imprimer » ACTIF, le n° de suivi montré.
        if (vp.width < 600) { await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => /Sac porté épaule/.test(document.body.innerText), null, { timeout: 25000 }); await pg.waitForTimeout(800); }
        await ouvrir('Sac porté épaule inventé');
        if (vp.width < 600) {
          const fS = await ficheV4();
          dit(fS && fS.bouton && fS.bouton.actif && fS.bouton.n === '1' && !fS.sansBord, 'D4 bordereau rangé : « Imprimer le bordereau » actif', JSON.stringify(fS));
          dit(fS && fS.suivi.some((t) => /XY123456789FR/.test(t)) && fS.lignesVides.length === 0 && fS.tiretSeul === 0, 'D5 le n° de suivi lu est montré ; aucune rangée vide', JSON.stringify(fS));
        }
        if (vp.width >= 600) {
          // D6. À l'ordinateur (le volet de la vente) : aucune case « — » seule, « Imprimer » présent quand le bordereau existe.
          const v = await pg.evaluate(() => { const vis = (e) => e && e.offsetParent !== null;
            const tirets = [...document.querySelectorAll('.n-fait-valeur[data-n-vide="1"]')].filter(vis).map((e) => (e.closest('.n-fait') || e).textContent.trim());
            return { tirets, montant: !!document.querySelector('[data-vn-montant="pas-lu"]'), imprimer: [...document.querySelectorAll('[data-vn-geste="imprimer"]')].some(vis) }; });
          dit(v.tirets.length === 0 && v.montant && v.imprimer, 'D6 volet (ordinateur) : aucune case « — », montant dit en clair, « Imprimer » présent', JSON.stringify(v));
        }
        await capture(pg, 'vente-sac-' + nomVp);
      });
      dit(profils.every((u) => /\/profil\/33334444-/.test(u)), `${nomVp} : seule la photo prouvée est demandée`, profils.join(' '));
      dit(errs.length === 0, `${nomVp} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ banc vestiaire-acheteur : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ banc vestiaire-acheteur : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
