// ════════════════════════════════════════════════════════════════════════════
//  Banc « temps réel » (11 nov., src/tempsReel.js) — demande de Julien : « quand
//  l'extension capte de nouvelles infos, pas besoin de recharger VRM ».
//  node scripts/bancs/temps-reel.cjs [dist] [port]
//  L'app est ouverte et VISIBLE ; pendant ce temps, « l'extension » (le banc)
//  écrit une ligne dans la base inventée (_base-volume, aucune donnée réelle),
//  sans aucun signal dans la page (une extension d'un AUTRE navigateur). On juge :
//   V  Ventes : la vente neuve est à l'écran en < 30 s, sans rechargement ;
//   A  Annonces : l'annonce neuve est à l'écran en < 30 s ;
//   J  Ma journée : la ligne changée est relue en < 30 s (et la vente montrée
//      quand l'écran la montre) ;
//   B  budget : entre l'écriture et l'écran, seule la ligne du compte touché est
//      relue (pas toute la famille), et au calme la veille ne lit que des
//      versions (quelques Ko) ;
//   P  la pastille « Mis à jour à hh:mm » s'affiche, flottante (rien ne saute) ;
//   K  versions illisibles (503) ⇒ rien n'est vidé, l'écran garde ce qu'il montre.
//  Deux passes : 390 px tactile (clair) et 1512 px (sombre). Captures dans
//  scripts/bancs/captures/temps-reel-*.png. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const DIST = process.argv[2] || path.join(RACINE, 'dist');
const PORT = +(process.argv[3] || process.env.BANC_PORT || 9650);
const CAPT = path.join(__dirname, 'captures'); try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream'; const b = fs.readFileSync(p);
  if (/javascript|css|html|json|svg/.test(t)) { r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); r.end(zlib.gzipSync(b)); }
  else { r.writeHead(200, { 'content-type': t }); r.end(b); }
}).listen(PORT);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let verts = 0, rouges = 0;
const juge = (ok, nom, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✓' : '✗ ROUGE'} ${nom}${detail ? ' — ' + detail : ''}`); };
// (v25) un filtre `like` s'écrit désormais `harvest\_315…\_orders\_*d` (tirets bas échappés) : même lecture, même ligne.
const dec = (u) => { try { return decodeURIComponent(u).replace(/\\_/g, '_'); } catch (_) { return u; } };
const LOURDE = /harvest_(\d+|\*)_(orders_(sold|purchased|\*d|\*)|listings|inbox)\b/;
const estLourde = (u) => { const d = dec(u); return LOURDE.test(d.split('&select=')[0]) && /payload/.test(d.split('&select=')[1] || ''); };
const estVeille = (u) => /owner=eq\./.test(dec(u)) && /rev:meta->>rev/.test(dec(u));
const idsDe = (u) => { const d = dec(u); const m = /[?&]id=in\.\(([^)]*)\)/.exec(d); if (m) return m[1].split(','); const e = /[?&]id=(?:eq|like)\.([^&]+)/.exec(d); return e ? [e[1]] : ['*']; };
const UID_V = '3150000000';
const MAX_MS = 30000;

async function passe(b, { nom, largeur, hauteur, mobile, sombre }) {
  const base = fabriquer({ volumeReel: true });
  const etat = { panneVeille: false };
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: hauteur }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
  await ctx.addInitScript((sombre) => {
    try { if (!localStorage.getItem('vrm_acces_direct')) localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); if (sombre) localStorage.setItem('vinted_dark', 'true'); } catch (_) {}
  }, !!sombre);
  async function ouvrir(onglet) {
    const pg = await ctx.newPage();
    const reqs = []; const t0 = Date.now();
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    await pg.route('**/rest/v1/**', async (route) => {
      const rq = route.request(); const rec = { t: Date.now(), m: rq.method(), u: rq.url(), o: 0 };
      reqs.push(rec);
      if (rq.method() !== 'GET') { rec.corps = rq.postData() || ''; return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); }
      if (etat.panneVeille && estVeille(rq.url())) { rec.panne = true; return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"banc : panne"}' }); }
      const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base);
      const body = JSON.stringify(rep.body); rec.o = Buffer.byteLength(body);
      await attendre(30);
      return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body });
    });
    await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await pg.goto(`http://localhost:${PORT}/?tab=${onglet}`, { waitUntil: 'commit' });
    const fin = Date.now() + 60000;
    while (Date.now() < fin) {
      const e = await pg.evaluate(() => { const ae = document.querySelector('[data-attente]'); return ae ? ae.getAttribute('data-attente') : '-'; }).catch(() => '?');
      if (e === 'pret' || e === 'plafond') break;
      await attendre(100);
    }
    // Calme : plus aucune lecture pendant 3 s (le montage est fini).
    let n = reqs.length, calme = Date.now();
    while (Date.now() - calme < 3000 && Date.now() < fin + 20000) { await attendre(250); if (reqs.length !== n) { n = reqs.length; calme = Date.now(); } }
    await pg.waitForTimeout(4500);   // la veille a fait sa 1re lecture (base)
    return { pg, reqs, navs: await pg.evaluate(() => performance.getEntriesByType('navigation').length) };
  }
  const texte = (pg) => pg.evaluate(() => document.body.innerText || '');
  const bilan = (reqs, depuis) => { const l = reqs.filter((r) => r.m === 'GET' && r.t >= depuis); const lourdes = l.filter((r) => estLourde(r.u)); return { n: l.length, Ko: Math.round(l.reduce((a, r) => a + r.o, 0) / 1024), lourdes, lourdesKo: Math.round(lourdes.reduce((a, r) => a + r.o, 0) / 1024), veille: l.filter((r) => estVeille(r.u)) }; };
  // « L'extension » écrit : la ligne change de version (rev + 1, capture maintenant).
  const ecrireLigne = (id, f) => { const row = base.rows.find((r) => r.id === id); const now = new Date().toISOString(); row.data = f({ ...row.data, rev: (Number(row.data.rev) || 0) + 1, capturedAt: now }); row.updated_at = now; return row; };
  const attendreTexte = async (pg, t, depuis) => { while (Date.now() - depuis < MAX_MS + 5000) { if ((await texte(pg)).includes(t)) return Date.now() - depuis; await attendre(250); } return null; };

  // ── V : Ventes ──────────────────────────────────────────────────────────
  {
    const TITRE = `Vente NEUVE ${nom} 4242`;
    const o = await ouvrir('ventes');
    // (16 nov., vitesse-lectures) Ventes s'ouvre sur « À envoyer » depuis la refonte (g1, VentesVerre) :
    // la vente écrite plus bas (copie d'une vente déjà finie) est dans « Toutes ». Le banc y va d'abord.
    // (v25) « Toutes » range par étape et déroule : une vente finie y est tout en bas, hors de l'écran. Elle est EN TÊTE de « Terminées » : le banc
    // ouvre ce tri, et le nombre du tri doit monter avec elle.
    const nTerm = () => o.pg.evaluate(() => { const b = document.querySelector('[data-colis-onglet-choix="terminees"]'); return b ? Number(b.getAttribute('data-colis-onglet-n')) : null; });
    await o.pg.waitForSelector('[data-colis-onglet-choix="terminees"]', { timeout: 20000 }).catch(() => {});
    await o.pg.evaluate(() => { const b = document.querySelector('[data-colis-onglet-choix="terminees"]'); if (b) b.click(); });
    await o.pg.waitForTimeout(1500);
    const n0 = await nTerm();
    juge(n0 > 0, `[${nom}] V : le tri « Terminées » est ouvert, compté`, `${n0}`);
    juge(!(await texte(o.pg)).includes(TITRE), `[${nom}] V : la vente n'est pas là avant l'écriture`);
    // Au calme : la veille ne lit que des versions.
    // (v25) changer de tri relit une fois ce que ce tri montre : et l'app précharge UNE fois les bordereaux prêts (≈ 27 s après l'ouverture). Le calme
    // commence quand plus rien ne se lit depuis 15 s (mesuré sur 190 s : rien ne revient ensuite).
    { let n = o.reqs.length, d = Date.now(); const fin = Date.now() + 70000; while (Date.now() - d < 15000 && Date.now() < fin) { await attendre(250); const l = o.reqs.filter((r) => !estVeille(r.u)).length; if (l !== n) { n = l; d = Date.now(); } } }
    const tCalme = Date.now(); await o.pg.waitForTimeout(28000); const calme = bilan(o.reqs, tCalme);
    juge(calme.veille.length >= 1 && calme.lourdes.length === 0, `[${nom}] B : au calme (28 s), la veille ne lit que des versions`, `${calme.veille.length} lecture(s) de versions, ${calme.n} lectures, ${calme.Ko} Ko, ${calme.lourdes.length} lourde(s)`);
    const t1 = Date.now();
    ecrireLigne(`harvest_${UID_V}_orders_sold`, (d) => { const v0 = d.payload.my_orders[0]; return { ...d, payload: { ...d.payload, my_orders: [{ ...v0, transaction_id: 22099999901, item_id: 7099999901, title: TITRE, date: new Date().toISOString(), status: 'Le paiement a été validé' }, ...d.payload.my_orders] } }; });
    // La pastille, saisie à son apparition (elle s'efface après 6 s).
    const vuPastille = o.pg.waitForSelector('[data-temps-reel-neuf]', { timeout: MAX_MS + 5000 }).then(async () => { const info = await o.pg.evaluate(() => { const e = document.querySelector('[data-temps-reel-neuf]'); if (!e) return null; const s = getComputedStyle(e.parentElement); return { t: e.innerText, pos: s.position }; }); await o.pg.screenshot({ path: path.join(CAPT, `temps-reel-${nom}-pastille.png`) }); return info; }).catch(() => null);
    const ms = await attendreTexte(o.pg, TITRE, t1);
    const pastille = await vuPastille;
    juge(ms != null && ms < MAX_MS, `[${nom}] V : la vente neuve est à l'écran sans recharger`, ms != null ? `${(ms / 1000).toFixed(1)} s` : 'jamais (35 s)');
    const n1 = await nTerm(); juge(n1 === n0 + 1, `[${nom}] V : le nombre monte avec elle, d'une seule vente`, `${n0} → ${n1}`);
    const navs = await o.pg.evaluate(() => performance.getEntriesByType('navigation').length);
    juge(navs === o.navs, `[${nom}] V : aucun rechargement de la page`);
    // (12 déc., une-verite) Au téléphone, l'île « Mis à jour » se tait (elle couvrait le titre de l'écran) ; à l'ordinateur elle reste.
    if (largeur <= 743) juge(!pastille, `[${nom}] P : au téléphone, aucune île « Mis à jour » sur le titre`, pastille ? `${pastille.t}` : 'absente');
    else juge(!!pastille && /^Mis à jour à \d{2}:\d{2}$/.test(pastille.t) && pastille.pos === 'fixed', `[${nom}] P : pastille « Mis à jour à hh:mm », flottante`, pastille ? `${pastille.t} · ${pastille.pos}` : 'absente');
    await o.pg.screenshot({ path: path.join(CAPT, `temps-reel-${nom}-ventes.png`) });
    const apres = bilan(o.reqs, t1);
    const ids = [...new Set(apres.lourdes.flatMap((r) => idsDe(r.u)))];
    juge(apres.lourdes.length > 0 && ids.every((i) => i.includes(UID_V)), `[${nom}] B : seules les lignes du compte touché sont relues`, `${apres.lourdes.length} lecture(s) lourde(s) : ${ids.join(',')} · ${apres.lourdesKo} Ko lourds, ${apres.Ko} Ko en tout`);
    juge(apres.Ko < 600, `[${nom}] B : pas d'explosion (< 600 Ko entre l'écriture et l'écran)`, `${apres.n} lectures, ${apres.Ko} Ko`);
    // K : versions illisibles ⇒ rien n'est vidé.
    etat.panneVeille = true;
    const tk = Date.now(); await o.pg.waitForTimeout(30000);
    const k = bilan(o.reqs, tk);
    juge(k.veille.some((r) => r.panne) && (await texte(o.pg)).includes(TITRE), `[${nom}] K : versions en panne ⇒ l'écran garde ce qu'il montre`, `${k.veille.length} lecture(s) en panne`);
    juge(!o.reqs.some((r) => r.m !== 'GET' && /harvest_/.test(r.u + (r.corps || ''))), `[${nom}] aucune écriture de moisson ne part de la veille`);
    etat.panneVeille = false;
    await o.pg.close();
  }

  // ── A : Annonces ────────────────────────────────────────────────────────
  {
    const TITRE = `Annonce NEUVE ${nom} 777`;
    const o = await ouvrir('annonces');
    juge(!(await texte(o.pg)).includes(TITRE), `[${nom}] A : l'annonce n'est pas là avant l'écriture`);
    const t1 = Date.now();
    ecrireLigne(`harvest_${UID_V}_listings`, (d) => { const i0 = d.payload.items[0]; const neuve = JSON.parse(JSON.stringify(i0).replace(/("(?:url|full_size_url|photo)":")(https?:[^"]+)/g, (_m, c, u) => c + u.replace(/\/([^/?]+)(\?|$)/, '/neuve-$1$2').replace(/\/t\/[^/]+/, '/t/neuve_7099999902'))); if (neuve.photo && neuve.photo.high_resolution) neuve.photo.high_resolution.timestamp = Math.floor(Date.now() / 1000); const items = [{ ...neuve, id: 7099999902, title: TITRE, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: new Date().toISOString() }, ...d.payload.items]; return { ...d, nItems: items.length, payload: { ...d.payload, items, pagination: { ...(d.payload.pagination || {}), total_entries: items.length } } }; });
    // (v25) SA photo à elle : une copie au même fichier photo est, à raison, regroupée comme le même article (§5).
    const ms = await attendreTexte(o.pg, TITRE, t1);
    juge(ms != null && ms < MAX_MS, `[${nom}] A : l'annonce neuve est à l'écran sans recharger`, ms != null ? `${(ms / 1000).toFixed(1)} s` : 'jamais (35 s)');
    const apres = bilan(o.reqs, t1);
    const ids = [...new Set(apres.lourdes.flatMap((r) => idsDe(r.u)))];
    juge(ids.every((i) => i.includes(UID_V)), `[${nom}] B : Annonces relit la seule ligne touchée`, `${ids.join(',') || '—'} · ${apres.Ko} Ko`);
    await o.pg.screenshot({ path: path.join(CAPT, `temps-reel-${nom}-annonces.png`) });
    await o.pg.close();
  }

  // ── J : Ma journée ──────────────────────────────────────────────────────
  {
    const TITRE = `Vente JOURNEE ${nom} 5151`;
    const o = await ouvrir('journee');
    const t1 = Date.now();
    ecrireLigne(`harvest_${UID_V}_orders_sold`, (d) => { const v0 = d.payload.my_orders[0]; return { ...d, payload: { ...d.payload, my_orders: [{ ...v0, transaction_id: 22099999903, item_id: 7099999903, title: TITRE, date: new Date().toISOString(), status: 'Le paiement a été validé' }, ...d.payload.my_orders] } }; });
    let relue = null;
    while (Date.now() - t1 < MAX_MS + 5000) { const l = bilan(o.reqs, t1).lourdes.filter((r) => idsDe(r.u).some((i) => i.includes(UID_V))); if (l.length) { relue = l[0].t - t1; break; } await attendre(250); }
    juge(relue != null && relue < MAX_MS, `[${nom}] J : Ma journée relit la ligne changée sans recharger`, relue != null ? `${(relue / 1000).toFixed(1)} s` : 'jamais');
    await o.pg.waitForTimeout(2500);
    const vu = (await texte(o.pg)).includes(TITRE);
    console.log(`  [${nom}] J : la vente ${vu ? 'est montrée' : "n'est pas listée par Ma journée (l'écran montre des compteurs)"}`);
    await o.pg.screenshot({ path: path.join(CAPT, `temps-reel-${nom}-journee.png`) });
    await o.pg.close();
  }

  // ── F : les familles ajoutées le 16 nov. (lot vitesse-lectures) ──────────
  // Messages (la boîte Vinted d'UN compte), Leboncoin, Vestiaire, e-mails : écrites SANS aucun signal
  // de l'extension dans la page. Attendu : la boîte du seul compte touché relue (Ma journée compte les
  // non-lus), le signal Leboncoin rejoué UNE fois pour ses écrans (`source:'veille'`), Vestiaire idem,
  // et l'e-mail prévenu (`vrm:neuf` · emails) sans aucune lecture de la route des e-mails.
  {
    const o = await ouvrir('journee');
    await o.pg.evaluate(() => { window.__f = { ext: [], neuf: [] }; window.addEventListener('vrm:ext', (e) => window.__f.ext.push(e.detail || {})); window.addEventListener('vrm:neuf', (e) => window.__f.neuf.push(((e.detail || {}).quoi || []).map((q) => q.quoi))); });
    const t1 = Date.now(); const now = new Date().toISOString();
    ecrireLigne(`harvest_${UID_V}_inbox`, (d) => ({ ...d, payload: { ...d.payload, conversations: [{ ...(d.payload.conversations[0] || {}), id: 99099999, unread: true, updated_at: now }, ...(d.payload.conversations || [])] } }));
    base.rows.push({ id: 'lbc_ventes', updated_at: now, data: { capturedAt: now, ventes: {} } });
    base.rows.push({ id: 'vc_ventes', updated_at: now, data: { capturedAt: now, ventes: {} } });
    base.rows.push({ id: 'email_reception_0123456789abcdef0123', updated_at: now, data: { at: now, etat: 'integre' } });
    let f = null;
    while (Date.now() - t1 < MAX_MS + 5000) {
      f = await o.pg.evaluate(() => window.__f).catch(() => null);
      const inbox = bilan(o.reqs, t1).lourdes.some((r) => /_inbox/.test(dec(r.u)));
      if (f && inbox && f.ext.some((x) => x.quoi === 'lbc') && f.ext.some((x) => x.quoi === 'vestiaire') && f.neuf.some((q) => q.includes('emails'))) break;
      await attendre(250);
    }
    const apres = bilan(o.reqs, t1);
    const boites = apres.lourdes.filter((r) => /_inbox/.test(dec(r.u)));
    const idsBoites = [...new Set(boites.flatMap((r) => idsDe(r.u)))];
    juge(boites.length > 0 && idsBoites.every((i) => i.includes(UID_V)), `[${nom}] F : la boîte Vinted du seul compte touché est relue`, `${boites.length} lecture(s) : ${idsBoites.join(',') || '—'}`);
    const lbc = (f && f.ext || []).filter((x) => x.quoi === 'lbc'), vc = (f && f.ext || []).filter((x) => x.quoi === 'vestiaire');
    juge(lbc.length === 1 && lbc[0].source === 'veille', `[${nom}] F : Leboncoin — le signal de ses écrans rejoué une fois, par la veille`, JSON.stringify(lbc));
    juge(vc.length === 1 && vc[0].source === 'veille', `[${nom}] F : Vestiaire — le signal de ses écrans rejoué une fois, par la veille`, JSON.stringify(vc));
    juge(!!f && f.neuf.some((q) => q.includes('emails')), `[${nom}] F : un e-mail rangé est signalé (« Actualiser » de la boîte)`, JSON.stringify(f && f.neuf));
    juge(!o.reqs.some((r) => r.t >= t1 && r.m !== 'GET'), `[${nom}] F : aucune écriture`);
    await o.pg.close();
  }
  await ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const passes = (process.env.PASSES || '390,1512').split(',');
  for (const p of passes) {
    if (p === '390') await passe(b, { nom: '390', largeur: 390, hauteur: 844, mobile: true, sombre: false });
    if (p === '1512') await passe(b, { nom: '1512', largeur: 1512, hauteur: 945, mobile: false, sombre: true });
    if (p === '390s') await passe(b, { nom: '390s', largeur: 390, hauteur: 844, mobile: true, sombre: true });
    if (p === '1512c') await passe(b, { nom: '1512c', largeur: 1512, hauteur: 945, mobile: false, sombre: false });
  }
  await b.close(); srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); try { srv.close(); } catch (_) {} process.exit(2); });
