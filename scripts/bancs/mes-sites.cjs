// Banc « mes-sites » (17 déc., brancher-sites) — docs/passation/2026-12-17-sites-et-vinted.md.
// Julien : « comment les utilisateurs vont savoir qu'il faut qu'ils se connectent à Leboncoin, eBay, Vestiaire ? »
// Le vrai build, la vraie FORME des lignes (lbc_accounts, lbc_listings, vc_session, ebay_comptes) et le vrai pont de
// l'extension (window.postMessage `__vmr`). À 390 tactile et 1512, clair et sombre :
//   S1 « Mes sites » : une rangée par site, même hauteur, ≥ 44, rien ne déborde, ses sites d'abord, UN geste par rangée, S1g 20 px
//      d'air sous le grand titre (ordinateur compris), S1h aucune ligne coupée par « … » (390 compris),
//      aucun bouton plein ; S1i UNE ligne sous le nom (aucune note, la ligne tient sur une ligne), S1j « Pourquoi ? » sur le bord
//      de la carte, S1k nom blanc 17 px 600 et ligne grise ≥ 4,5:1 sur la carte, carte distincte de la page, S1l les quatre
//      marques dans la même tuile de 36 px ; S1m (sept) les phrases attendues ;
//   S2 l'état vient des lectures : pas relié · relié · 7 comptes · à rouvrir (> 24 h) · eBay délié « à relier » ;
//   S3 le geste suit l'extension : absente ⇒ l'installer · ancienne ⇒ la mettre à jour · à jour ⇒ « Ouvrir » (ordinateur) ;
//      au téléphone ⇒ jamais « Ouvrir » (l'extension n'y tourne pas) ; eBay « Relier » sans extension ;
//   S4 un site qui devient relié PAGE OUVERTE (l'extension a lu leboncoin.fr) : la rangée change, rien ne bouge ;
//   S5 Aujourd'hui : l'entrée discrète se montre, son « × » la ferme pour de bon (rechargée : toujours fermée) ;
//   S6 l'onglet d'un site pas relié montre « Relier » au lieu d'un espace vide ;
//   S7 l'entrée du Menu existe (téléphone : Menu ; ordinateur : menu latéral).
// `SHOTS=<dossier>` : captures. `LARGEURS`, `THEMES`, `SCENARIOS` : un morceau.
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design par défaut de l'app (consigne du 17 déc.)
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5600 + Math.floor(Math.random() * 300));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SCENARIOS = liste('SCENARIOS', 'absente,ajour,ancienne,sept,zero,arrive,jour,espace,menu');
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const iso = H.iso, HEURE = 3600e3, T = Date.now();
const isoMs = (ms) => new Date(ms).toISOString();
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const main = (sites) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: { sites, at: iso(0) }, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] } });
const ligne = (id, data) => ({ id, owner: H.UID, updated_at: iso(0), data, meta: {} });
const NOM_LONG = 'atelier_des_baskets_de_collection_numero_';
const lbc = (n, ilYa) => ligne('lbc_accounts', { accounts: Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const id = `8442aaaa-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
  return [id, { id, name: NOM_LONG + (i + 1), type: 'particulier', seenAt: isoMs(T - ilYa), sessionAt: isoMs(T - ilYa) }];
})), updatedAt: iso(0) });
const vcVieux = ligne('vc_session', { id: 'vc123', at: isoMs(T - 30 * HEURE), comptes: { vc123: isoMs(T - 30 * HEURE) } });
const ebayDelie = ligne('ebay_comptes', { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique', type: 'pro', site: 'FR', deconnecteLe: T - 24 * HEURE }] });
// Vinted lu il y a 5 min (la forme de harvest_* : data.capturedAt) ⇒ « 1 compte · à jour ».
const vintedFrais = ligne('harvest_9001_listings', { capturedAt: isoMs(T - 5 * 60e3), nItems: 0, payload: { items: [], pagination: { total_entries: 0 } } });
const TOUS = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];

// Le pont de l'extension (la forme de bridge.js) : `banc_ext` = sa version ; absent ⇒ aucune réponse.
const PONT = ([uid]) => {
  const v = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object' || !v()) return;
    const version = v();
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte: true, expiree: false, email: 'banc@exemple.fr', user_id: uid, cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', user_id: uid }, vinted: null, cmds: {} } });
  });
};
// Le suivi image par image des rangées (S4 : rien ne bouge quand un site devient relié).
const SUIVI = () => {
  const E = window.__ms = { bouge: 0, images: 0, quoi: [] };
  const mesure = () => [...document.querySelectorAll('[data-mes-sites] [data-ms-site]')].map((e) => { const z = e.getBoundingClientRect(); return [Math.round(z.top + scrollY), Math.round(z.height)]; });
  const tour = () => { const m = mesure(); if (m.length) { if (E.r) { E.images++; m.forEach((r, i) => { const a = E.r[i]; if (!a || Math.abs(a[0] - r[0]) > 0.5 || Math.abs(a[1] - r[1]) > 0.5) { E.bouge++; if (E.quoi.length < 5) E.quoi.push(i + ':' + a + '→' + r); } }); } E.r = m; } requestAnimationFrame(tour); };
  requestAnimationFrame(tour);
};

const SC = {
  absente: { tab: 'messites', sites: ['vinted', 'leboncoin', 'vestiaire'], lignes: [], ext: '', attendu: { vinted: 'relie', leboncoin: 'pasrelie', vestiaire: 'pasrelie', ebay: 'pasrelie' }, geste: { leboncoin: 'extension', ebay: 'relier-ebay' } },
  ajour: { tab: 'messites', sites: TOUS, lignes: [], ext: '5.676.0', attendu: { leboncoin: 'pasrelie', vestiaire: 'pasrelie' }, geste: { leboncoin: 'ouvrir', vestiaire: 'ouvrir', ebay: 'relier-ebay' }, gesteTel: { leboncoin: 'extension', vestiaire: 'extension' } },
  ancienne: { tab: 'messites', sites: TOUS, lignes: [], ext: '5.600.0', attendu: { leboncoin: 'pasrelie' }, geste: { leboncoin: 'extension' } },
  sept: { tab: 'messites', sites: TOUS, lignes: [vintedFrais, lbc(7, 2 * HEURE), vcVieux, ebayDelie], ext: '5.676.0', attendu: { leboncoin: 'relie', vestiaire: 'arouvrir', ebay: 'arelier' }, n: { leboncoin: '7' }, geste: { leboncoin: 'comptes', ebay: 'relier-ebay' } },
  zero: { tab: 'messites', sites: TOUS, comptes: [], lignes: [], ext: '', attendu: { vinted: 'pasrelie', leboncoin: 'pasrelie' } },
  arrive: { tab: 'messites', sites: TOUS, lignes: [], ext: '5.676.0', attendu: { leboncoin: 'pasrelie' }, plusTard: lbc(1, 60e3), ensuite: { leboncoin: 'relie' } },
  jour: { tab: 'journee', sites: ['vinted', 'leboncoin'], lignes: [], ext: '' },
  espace: { tab: 'espace_leboncoin', sites: ['vinted', 'leboncoin'], lignes: [], ext: '' },
  menu: { sites: TOUS, lignes: [], ext: '' },
};

const sonde = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-mes-sites]'); if (!p) return null;
  const rangs = [...p.querySelectorAll('[data-ms-site]')].map((r) => { const z = r.getBoundingClientRect();
    const deb = [...r.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').map((e) => e.textContent.slice(0, 40));
    const coupe = [...r.querySelectorAll('*')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 50));
    const sort = [...r.querySelectorAll('*')].some((e) => { const y = e.getBoundingClientRect(); return y.width && (y.right > z.right + 0.5 || y.left < z.left - 0.5); });
    return { coupe, site: r.getAttribute('data-ms-site'), etat: r.getAttribute('data-ms-etat'), geste: r.getAttribute('data-ms-geste'), n: r.getAttribute('data-ms-n'), h: Math.round(z.height), w: Math.round(z.width), groupe: (r.closest('[data-ms-groupe]') || {}).getAttribute ? r.closest('[data-ms-groupe]').getAttribute('data-ms-groupe') : '', boutons: r.querySelectorAll('button').length + (r.matches('button,a,[role=button]') ? 1 : 0), nom: r.getAttribute('aria-label') || r.textContent.trim().slice(0, 60), deb, sort }; });
  const pleins = [...document.querySelectorAll('.vrm-main .sb-btn-plein, .vrm-main [data-n-variante="plein"]')].filter((b) => b.getBoundingClientRect().width > 0).length;
  return { rangs, pleins, ext: p.getAttribute('data-ms-ext'), largeur: innerWidth };
});

async function ouvrirSc(nav, s, W, th) {
  const base = { lignes: [main(s.sites), ...s.lignes], comptes: s.comptes || H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: s.tab || (W < 700 ? 'menu' : 'journee'), local: { banc_ext: s.ext }, creeLe: iso(90) });
  await o.pg.addInitScript(PONT, [H.UID]);
  await o.pg.addInitScript(SUIVI);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  o.base = base;
  return o;
}

async function scenario(nav, nom, W, th) {
  const s = SC[nom]; const T0 = `[${nom} ${W} ${th}]`; const tel = W < 700;
  const o = await ouvrirSc(nav, s, W, th);
  const pg = o.pg;
  if (s.tab === 'messites') {
    await H.attendre(pg, async () => { const x = await sonde(pg); return x && x.rangs.length === 4 && x.rangs.every((r) => r.etat !== 'lecture') && Object.entries(s.attendu).every(([k, e]) => (x.rangs.find((r) => r.site === k) || {}).etat === e); }, 20000);
    await pg.waitForTimeout(1500);   // l'extension a répondu (ou pas) : l'état du geste est posé
    let x = await sonde(pg);
    if (!x) { dit(false, `${T0} S1 « Mes sites » s'affiche`); await capture(pg, `ms-${nom}-${W}-${th}`); await o.ctx.close(); return; }
    const R = x.rangs;
    dit(R.length === 4 && new Set(R.map((r) => r.site)).size === 4, `${T0} S1 une rangée par site (4)`, R.map((r) => r.site));
    dit(new Set(R.map((r) => r.h)).size === 1 && R[0].h >= 44, `${T0} S1b même hauteur, ≥ 44 (${[...new Set(R.map((r) => r.h))]})`, R.map((r) => r.h));
    dit(R.every((r) => !r.coupe.length), `${T0} S1h aucune ligne de rangée coupée par « … »`, R.filter((r) => r.coupe.length).map((r) => r.site + ':' + r.coupe.join('|')));
    dit(R.every((r) => !r.deb.length && !r.sort), `${T0} S1c rien ne déborde`, R.filter((r) => r.deb.length || r.sort).map((r) => r.site + ':' + r.deb.join('|')));
    dit(R.filter((r) => r.groupe === 'siens').map((r) => r.site).join() === ['vinted', 'leboncoin', 'vestiaire', 'ebay'].filter((k) => s.sites.includes(k)).join(), `${T0} S1d ses sites d'abord`, R.map((r) => r.site + ':' + r.groupe));
    dit(R.every((r) => r.boutons <= 1) && x.pleins === 0, `${T0} S1e un seul geste par rangée, aucun bouton plein`, { pleins: x.pleins, b: R.map((r) => r.boutons) });
    const centres = await pg.evaluate(() => [...document.querySelectorAll('[data-mes-sites] [data-ms-site]')].map((r) => { const f = r.querySelector('.n-rangee-fin'); if (!f) return null; const a = r.getBoundingClientRect(), b = f.getBoundingClientRect(); return Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)); }).filter((x) => x != null));
    dit(centres.length && centres.every((d) => d <= 3), `${T0} S1f le verbe ou le chevron est centré dans la hauteur de sa rangée`, centres);
    const ecart = await pg.evaluate(() => { const g = document.querySelector('[data-ms-groupe="siens"]'); if (!g) return null; const gz = g.getBoundingClientRect();
      const t = [...document.querySelectorAll('.vrm-main h1, .vrm-main h2')].map((h) => h.getBoundingClientRect()).filter((z) => z.height > 0 && z.bottom <= gz.top + 1).sort((p, q) => q.bottom - p.bottom)[0];
      return t ? Math.round(gz.top - t.bottom) : null; });
    dit(ecart != null && ecart >= 20, `${T0} S1g de l'air entre le grand titre et le premier groupe (${ecart} px ≥ 20)`, ecart);
    const vu = await pg.evaluate(() => {
      const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map((v) => { v = +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const fondDe = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100; };
      const rangs = [...document.querySelectorAll('[data-mes-sites] [data-ms-site]')].map((r) => {
        const sous = r.querySelectorAll('.n-rangee-sous'), note = r.querySelectorAll('.n-rangee-note'), t = r.querySelector('.n-rangee-titre');
        const s0 = sous[0], cs = s0 && getComputedStyle(s0), ct = t && getComputedStyle(t);
        const logo = r.querySelector('[data-ms-logo]'), lz = logo && logo.getBoundingClientRect();
        return { site: r.getAttribute('data-ms-site'), nSous: sous.length, nNote: [...note].filter((n) => n.textContent.trim()).length,
          uneLigne: !!s0 && s0.getBoundingClientRect().height <= parseFloat(cs.lineHeight) * 1.5, texte: s0 ? s0.textContent : '',
          contraste: s0 ? ratio(cs.color, fondDe(r)) : 0, titre: ct ? { c: ct.color, t: parseFloat(ct.fontSize), p: +ct.fontWeight, ratio: ratio(ct.color, fondDe(r)) } : null,
          logo: lz ? [Math.round(lz.width), Math.round(lz.height)] : null };
      });
      const g = document.querySelector('[data-ms-groupe="siens"] [data-ms-site]'), carte = g && g.closest('[data-ms-groupe]');
      const cz = carte && (carte.querySelector('.n-groupe-liste, .n-groupe-carte') || carte).getBoundingClientRect();
      const pq = document.querySelector('[data-mes-sites] .n-pourquoi summary'), pz = pq && pq.getBoundingClientRect();
      // Le bord du texte de « Pourquoi ? » (et non sa boîte) : un Range sur son premier nœud de texte.
      let pTexte = null; if (pq) { const w = document.createTreeWalker(pq, NodeFilter.SHOW_TEXT); const n = w.nextNode(); if (n) { const rg = document.createRange(); rg.selectNodeContents(n); pTexte = rg.getBoundingClientRect().left; } }
      const fondCarte = g ? fondDe(g) : null, fondPage = fondDe(document.querySelector('[data-mes-sites]').parentElement);
      return { rangs, carteG: cz ? Math.round(g.getBoundingClientRect().left) : null, pourquoi: pTexte != null ? Math.round(pTexte) : pz ? Math.round(pz.left) : null, fondCarte, fondPage, ecartFonds: fondCarte && ratio(fondCarte, fondPage) };
    });
    const V = vu.rangs;
    dit(V.every((r) => r.nSous === 1 && r.nNote === 0 && r.uneLigne), `${T0} S1i UNE ligne sous le nom de chaque site`, V.map((r) => r.site + ':' + r.nSous + '/' + r.nNote + '/' + r.uneLigne + ' ' + r.texte));
    dit(vu.pourquoi != null && vu.carteG != null && Math.abs(vu.pourquoi - vu.carteG) <= 1, `${T0} S1j « Pourquoi ? » sur le bord gauche de la carte (${vu.pourquoi} / ${vu.carteG})`, vu);
    dit(V.every((r) => r.titre && r.titre.t === 17 && r.titre.p >= 600 && r.titre.ratio >= 12 && r.contraste >= 4.5), `${T0} S1k nom 17 px 600 net, ligne grise ≥ 4,5:1 sur la carte`, V.map((r) => r.site + ':' + JSON.stringify(r.titre) + ' sous ' + r.contraste));
    if (th === 'sombre') dit(vu.ecartFonds >= 1.05, `${T0} S1k2 la carte se détache de la page (${vu.fondCarte} sur ${vu.fondPage}, ${vu.ecartFonds}:1)`, vu);
    dit(V.every((r) => r.logo && r.logo[0] === 36 && r.logo[1] === 36), `${T0} S1l les quatre marques dans la même tuile de 36 px`, V.map((r) => r.site + ':' + r.logo));
    if (nom === 'sept') {
      const attendu = tel ? { vinted: '1 compte · à jour', leboncoin: '7 comptes · il y a 2 h', vestiaire: 'À ouvrir sur l’ordinateur', ebay: 'Connexion à refaire' }
        : { vinted: '1 compte · à jour', leboncoin: '7 comptes · il y a 2 h', vestiaire: 'À rouvrir · il y a 30 h', ebay: 'Connexion à refaire' };
      const mal = Object.entries(attendu).filter(([k, t]) => (V.find((r) => r.site === k) || {}).texte !== t);
      dit(!mal.length, `${T0} S1m les phrases d'une ligne`, V.map((r) => r.site + ':' + r.texte));
    }
    const malEtat = Object.entries(s.attendu).filter(([k, e]) => (R.find((r) => r.site === k) || {}).etat !== e);
    dit(!malEtat.length, `${T0} S2 états lus ${JSON.stringify(s.attendu)}`, R.map((r) => r.site + '=' + r.etat));
    for (const [k, n] of Object.entries(s.n || {})) dit((R.find((r) => r.site === k) || {}).n === n, `${T0} S2b ${k} : ${n} comptes`, R.find((r) => r.site === k));
    const gestes = tel && s.gesteTel ? { ...s.geste, ...s.gesteTel } : (s.geste || {});
    for (const [k, g] of Object.entries(gestes)) dit((R.find((r) => r.site === k) || {}).geste === g, `${T0} S3 ${k} : geste « ${g} »`, R.find((r) => r.site === k));
    if (tel) dit(R.every((r) => r.geste !== 'ouvrir'), `${T0} S3b au téléphone, jamais « Ouvrir » (l'extension n'y tourne pas)`, R.map((r) => r.site + ':' + r.geste));
    if (s.plusTard) {
      await pg.evaluate(() => { window.__ms.bouge = 0; window.__ms.images = 0; window.__ms.quoi = []; });
      o.base.lignes.push(s.plusTard);
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'lbc' } })));
      const vu = await H.attendre(pg, async () => { const y = await sonde(pg); return y && Object.entries(s.ensuite).every(([k, e]) => (y.rangs.find((r) => r.site === k) || {}).etat === e); }, 15000);
      await pg.waitForTimeout(800);
      const m = await pg.evaluate(() => window.__ms);
      dit(vu, `${T0} S4 la rangée passe « relié » page ouverte, sans geste`, (await sonde(pg)).rangs.map((r) => r.site + '=' + r.etat));
      dit(m.bouge === 0 && m.images > 10, `${T0} S4b rien ne bouge pendant (${m.images} images)`, m);
    }
    await capture(pg, `ms-${nom}-${W}-${th}`);
  } else if (nom === 'jour') {
    const vu = await H.attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-ms-carte]')), 25000);
    dit(vu, `${T0} S5 Aujourd'hui : l'entrée discrète se montre (Leboncoin choisi, pas relié)`);
    if (vu) {
      const c = await pg.evaluate(() => { const e = document.querySelector('[data-ms-carte]'); const z = e.getBoundingClientRect(); return { sites: e.getAttribute('data-ms-carte'), w: z.width, x: z.left, vw: innerWidth }; });
      dit(c.sites === 'leboncoin' && c.x >= 8 && c.x + c.w <= c.vw - 8, `${T0} S5b elle nomme Leboncoin et garde la marge`, c);
      const al = await pg.evaluate(() => { const t = document.querySelector('[data-ms-carte] .ms-carte-titre'), i = document.querySelector('[data-ms-carte] .n-rangee-icone'); return t && i ? { titre: Math.round(t.getBoundingClientRect().left), marque: Math.round(i.getBoundingClientRect().left) } : null; });
      dit(!!al && Math.abs(al.titre - al.marque) <= 2, `${T0} S5e son titre est sur la verticale de la marque`, al);
      await pg.evaluate(() => document.querySelector('[data-ms-carte]').scrollIntoView({ block: 'center' }));
      await pg.waitForTimeout(300);
      await capture(pg, `ms-jour-${W}-${th}`);
      await pg.click('[data-ms-masquer]');
      const parti = await H.attendre(pg, () => pg.evaluate(() => !document.querySelector('[data-ms-carte]')), 4000);
      dit(parti, `${T0} S5c son « × » la ferme`);
      await pg.waitForTimeout(1500);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(6000);
      const revient = await pg.evaluate(() => !!document.querySelector('[data-ms-carte]'));
      dit(!revient, `${T0} S5d rechargée : toujours fermée (jamais un reproche récurrent)`);
    }
  } else if (nom === 'espace') {
    const vu = await H.attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-ms-relier="leboncoin"] [data-ms-relier-geste]')), 25000);
    dit(vu, `${T0} S6 l'onglet Leboncoin pas relié montre « Relier »`);
    const r = await pg.evaluate(() => { const b = document.querySelector('[data-ms-relier-geste]'); if (!b) return null; const z = b.getBoundingClientRect(); return { h: z.height, w: z.width, t: b.textContent.trim(), vers: !!document.querySelector('[data-ms-vers-mes-sites]') }; });
    dit(!!r && r.h >= 44 && r.t.length > 2 && r.vers, `${T0} S6b son bouton ≥ 44, nommé, et la rangée vers « Mes sites »`, r);
    await capture(pg, `ms-espace-${W}-${th}`);
  } else if (nom === 'menu') {
    // À l'ordinateur, « Mes sites » vit dans le menu du compte (la carte en bas de la barre latérale) : on l'ouvre d'abord.
    if (!tel) { await H.attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-nav-compte]')), 20000); await pg.click('[data-nav-compte]').catch(() => {}); await pg.waitForTimeout(500); }
    const vu = await H.attendre(pg, () => pg.evaluate(() => [...document.querySelectorAll('[data-ms-menu]')].some((e) => e.getBoundingClientRect().width > 0)), 20000);
    dit(vu, `${T0} S7 « Mes sites » est dans le Menu`);
    if (vu) { await pg.evaluate(() => [...document.querySelectorAll('[data-ms-menu]')].find((e) => e.getBoundingClientRect().width > 0).click()); }
    const ouvert = await H.attendre(pg, () => pg.evaluate(() => !!document.querySelector('[data-mes-sites]')), 15000);
    dit(ouvert, `${T0} S7b le toucher ouvre « Mes sites »`);
  }
  if (o.journal.erreurs.length) dit(false, `${T0} aucune erreur de page`, o.journal.erreurs);
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build d’abord'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  let nav = await nav0();
  for (const W of LARGEURS) for (const th of THEMES) for (const s of SCENARIOS) {
    for (let essai = 0; essai < 2; essai++) {
      const avant = ko;
      try { await scenario(nav, s, W, th); break; } catch (e) {
        const m = String(e && e.message || e);
        if (essai === 0 && /crash|closed/i.test(m)) { console.log(`..  [${s} ${W} ${th}] onglet tué (${m.slice(0, 60)}) : rejoué`); ko = avant; try { await nav.close(); } catch (_) {} nav = await nav0(); continue; }
        dit(false, `[${s} ${W} ${th}] le scénario a pu jouer`, m); break;
      }
    }
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO${rouges.length ? '\nRouges : ' + rouges.slice(0, 20).join(' | ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
