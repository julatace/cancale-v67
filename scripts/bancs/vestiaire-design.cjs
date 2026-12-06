// Banc : LE DESSIN DES ANNONCES VESTIAIRE (30 nov., lot vestiaire-design)
//
// Julien, mot pour mot : « le design notamment aussi des annonces Vestiaire Collective qui sont pas très
// belles. Je veux que tu améliores ça. » Récit : docs/passation/2026-11-30-vestiaire-design.md.
//
// Données INVENTÉES (le dépôt est public) : une boutique Vestiaire, huit annonces qui couvrent chaque état
// (en ligne boostée, en ligne sans favori, à corriger, refusée par Vestiaire, en attente de validation,
// vendue — prouvée par une vente —, plus vue depuis 3 j, sans photo ni prix), les compteurs de Vestiaire.
// 390 px tactile et 1512 px, clair et sombre. Il juge des data-* et des mesures (jamais un libellé seul) :
//   D1 chaque annonce : la PHOTO d'abord (≥ 56 px, entière, à gauche), le titre, le prix à droite ;
//   D2 l'ÉTAT en étiquette (`data-vcx-etat` + son ton) : vert = en ligne, encre = à corriger (le geste),
//      gris = en attente / refusée / à confirmer, neutre = vendue — jamais de rouge, jamais d'orange ;
//   D3 le N° en PLAQUE (le composant natif `.n-plaque`), « N° en attente » sinon — jamais un N° deviné ;
//   D4 « pas su » : un prix pas lu s'écrit « — » avec sa raison (title), jamais 0 ; refusée sans motif lu ⇒
//      « motif pas dit par Vestiaire » (`data-vcx-raison="pas-dit"`), jamais un motif inventé ;
//   D5 UN geste au plus par rangée (`data-vcx-geste`), ≥ 44 px au doigt, dans la rangée ;
//      à corriger ⇒ « Corriger » vers Vestiaire ;
//   D6 rien ne déborde (page, rangée, titre long, prix à 4 chiffres) ; contrastes du texte ≥ 4,5:1 ;
//   D7 la carte « Ta clé Photoroom » reste sur l'écran Vestiaire, dans SON groupe titré (`data-vcx-outils`), son contenu à
//      12 px au moins du bord de sa carte (une règle globale des `.vrm-surface` le collait au bord) ;
//   D8 aucune erreur de page.
// `BANC_CAPTURES=/dossier` : les captures (vestiaire-{390,1512}-{clair,sombre}.png). `--court` : 390 clair. `FORMES=1512-clair,…`.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = path.resolve(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'));
const PORT = Number(process.env.BANC_PORT) || 8591;
const CAPTURES = process.env.BANC_CAPTURES || '';
const COURT = process.argv.includes('--court');

const maintenant = Date.now();
const ilYaH = (h) => new Date(maintenant - h * 3600e3).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'boutique_test', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const PH = (n) => `https://images.vestiairecollective.com/produit/banc-${n}.jpg`;
const COULEURS = { P1: '#C9D6E3', P2: '#E8D9C8', P3: '#D8D8D8', P5: '#D7E5D3', P6: '#E9D3DA', P7: '#DCD6EC' };
const items = () => ({
  P1: { boost: true, ref: '41', titre: 'Nike Dunk Low Panda', photo: PH('P1'), prix: { valeur: 129, devise: 'EUR', cle: 'price.cents' }, statut: 'published', compte: 'boutique', favoris: 12, vuAt: ilYaH(2), misEnLigne: ilYaH(24 * 9) },
  P2: { ref: '42', titre: 'Adidas Samba OG blanche', photo: PH('P2'), prix: { valeur: 95, devise: 'EUR', cle: 'price' }, statut: 'waiting_picture', compte: 'boutique', vuAt: ilYaH(2) },
  P3: { ref: '43', titre: 'Jordan 1 Mid gris', photo: PH('P3'), prix: { valeur: 160, devise: 'EUR', cle: 'price' }, statut: 'refused', compte: 'boutique', vuAt: ilYaH(2), moderation: { de: 'pending', vers: 'refusee', at: ilYaH(30) } },
  P4: { ref: '', titre: 'New Balance 550 vert', photo: '', prix: { valeur: 110, devise: 'EUR', cle: 'price' }, statut: 'waiting_validation', compte: 'boutique', vuAt: ilYaH(2) },
  P5: { ref: '45', titre: 'Asics Gel-Lyte III', photo: PH('P5'), prix: { valeur: 85, devise: 'EUR', cle: 'price' }, statut: 'published', compte: 'boutique', vuAt: ilYaH(2) },
  P6: { ref: '46', titre: 'Salomon XT-6 Advanced noir et gris anthracite, semelle Contagrip, taille 44 2/3 — état neuf', photo: PH('P6'), prix: { valeur: 1249.5, devise: 'EUR', cle: 'price' }, statut: 'published', compte: 'boutique', favoris: 0, vuAt: ilYaH(2), vueDepuis: ilYaH(24 * 20) },
  P7: { ref: '47', titre: 'Vans Old Skool', photo: PH('P7'), prix: { valeur: 60, devise: 'EUR', cle: 'price' }, statut: 'published', compte: 'boutique', vuAt: ilYaH(74) },
  P8: { ref: '48', titre: '', photo: '', prix: null, statut: 'published', compte: 'boutique', vuAt: ilYaH(2) },
});
const lignes = () => [
  { id: 'main', data: { vinted_annonce_numeros: {} } },
  { id: 'vc_listings', data: { capturedAt: ilYaH(2), complet: true, total: 8, liens: {}, items: items(),
    compteurs: { boutique: { enVente: 4, attenteValidation: 1, attentePhoto: 1, refusees: 1, vendues: 1, at: ilYaH(2) } } } },
  { id: 'vc_ventes', data: { lectures: { ventes: { at: ilYaH(1), total: 1, complet: true } }, ventes: {
    V5: { productId: 'P5', ref: '45', etat: 'to_ship', date: ilYaH(20), montant: { valeur: 71.4, devise: 'EUR', cle: 'earnings' }, aExpedier: true, compte: 'boutique' },
  } } },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 700) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    const texte = /->>[^>]*$/.test(src);
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (texte && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
// Une basket dessinée (pas une photo réelle) : la silhouette sur fond clair, une teinte par annonce.
const basket = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F4F4F2"/><path d="M60 200 C70 150 120 140 150 120 C180 100 200 110 220 140 C250 170 300 170 340 180 C360 186 362 210 340 214 L80 216 C64 216 58 210 60 200Z" fill="${c}" stroke="#555" stroke-width="3"/><path d="M70 214 L340 214 L338 232 L76 232Z" fill="#fff" stroke="#555" stroke-width="3"/></svg>`;

async function ouvrir(b, { mobile, sombre }) {
  const rows = lignes();
  const ctx = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris',
    ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sombre) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const m = /banc-(P\d)\.jpg/.exec(r.request().url());
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: basket(COULEURS[m[1]] || '#ccc') });
    return ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: ilYaH(0), cap: (r.data || {}).capturedAt });
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=annonces&site=vestiaire`, { waitUntil: 'domcontentloaded' });
  // Annonces est la liste de TOUS les sites (19 nov.) ; l'écran Vestiaire entier s'ouvre par « ⋯ › Tout l'écran Vestiaire »,
  // la liste filtrée sur Vestiaire (le chemin de Julien).
  await pg.waitForSelector('[data-eg-actions], [data-vc-annonces]', { timeout: 25000 }).catch(() => {});
  const t0 = Date.now();
  while (Date.now() - t0 < 25000 && !(await pg.$('[data-vc-annonces="lu"]'))) {
    await pg.evaluate(() => {
      const ecran = document.querySelector('[data-eg-ecran-site="vestiaire"]'); if (ecran) { (ecran.querySelector('button, [role="button"]') || ecran).click(); return; }
      const fp = document.querySelector('[data-fp-site="vestiaire"]'); if (fp && fp.getAttribute('aria-pressed') !== 'true') { fp.click(); return; }
      const av = document.querySelector('[data-eg-avance]'); if (av) { (av.querySelector('button, [role="button"]') || av).click(); return; }   // (1er déc.) « Avancé »
      const ac = document.querySelector('[data-eg-actions]'); if (ac) ac.click();
    }).catch(() => {});
    await pg.waitForTimeout(700);
  }
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}

// Ce que la page rend de chaque annonce (mesures et data-*).
const RELEVE = () => {
  const lum = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return { l: 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]), a: p.length > 3 ? p[3] : 1 }; };
  const fondDe = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; const L = lum(c); if (L && L.a > 0.6) return L.l; } return 1; };
  const contraste = (e) => { const L = lum(getComputedStyle(e).color); if (!L) return 21; const F = fondDe(e); const [a, b] = [L.l, F].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
  const rouge = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return false; const [r, g, bl] = m[1].split(/[ ,/]+/).map(Number); return r > 150 && g < 90 && bl < 90; };
  const orange = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return false; const [r, g, bl] = m[1].split(/[ ,/]+/).map(Number); return r > 180 && g > 80 && g < 170 && bl < 60; };
  return [...document.querySelectorAll('[data-vc-annonce]')].map((li) => {
    const rl = li.getBoundingClientRect();
    const ph = li.querySelector('[data-vcx-photo]'), rp = ph ? ph.getBoundingClientRect() : null;
    const img = ph ? ph.querySelector('img') : null;
    const ti = li.querySelector('[data-vcx-titre]'), rt = ti ? ti.getBoundingClientRect() : null;
    const pr = li.querySelector('[data-vcx-prix]'), rpr = pr ? pr.getBoundingClientRect() : null;
    const et = li.querySelector('[data-vcx-etat]');
    const pl = li.querySelector('.n-plaque');
    const gestes = [...li.querySelectorAll('[data-vcx-geste]')].filter((g) => g.getBoundingClientRect().width > 0);
    const textes = [...li.querySelectorAll('[data-vcx-titre],[data-vcx-prix],[data-vcx-etat],[data-vcx-meta],[data-vcx-geste]')].filter((e) => e.getBoundingClientRect().width > 0);
    const couleurs = [...li.querySelectorAll('*')].flatMap((e) => { const cs = getComputedStyle(e); return [cs.color, cs.backgroundColor, cs.borderTopColor]; });
    return {
      id: li.getAttribute('data-vc-annonce'), etatAnnonce: li.getAttribute('data-vc-annonce-etat'), num: li.getAttribute('data-vc-annonce-num'), h: Math.round(rl.height), w: Math.round(rl.width),
      photo: rp ? { w: Math.round(rp.width), h: Math.round(rp.height), gauche: rp.left - rl.left < 30, fit: img ? getComputedStyle(img).objectFit : '', img: !!img } : null,
      titre: ti ? { txt: ti.textContent, deborde: ti.scrollWidth > ti.clientWidth + 1 && getComputedStyle(ti).textOverflow !== 'ellipsis' && !/clamp/.test(getComputedStyle(ti).webkitLineClamp || ''), droite: rt.right } : null,
      prix: pr ? { txt: pr.textContent.trim(), title: pr.getAttribute('title') || '', coupe: pr.scrollWidth > pr.clientWidth + 1, dedans: rpr.right <= rl.right + 0.5, gauche: rpr.left } : null,
      etat: et ? { cle: et.getAttribute('data-vcx-etat'), ton: et.getAttribute('data-vcx-ton'), txt: et.textContent.trim(), fond: getComputedStyle(et).backgroundColor } : null,
      plaque: pl ? pl.textContent.replace(/\s+/g, '') : '',
      attenteNum: !!li.querySelector('[data-vcx-num-attente]'),
      raison: (li.querySelector('[data-vcx-raison]') || { getAttribute: () => null }).getAttribute('data-vcx-raison'),
      gestes: gestes.map((g) => { const r = g.getBoundingClientRect(); return { cle: g.getAttribute('data-vcx-geste'), h: Math.round(r.height), dedans: r.top >= rl.top - 1 && r.bottom <= rl.bottom + 1 && r.right <= rl.right + 1, href: g.getAttribute('href') || '' }; }),
      contrasteMin: textes.length ? Math.min(...textes.map(contraste)) : 0,
      rouge: couleurs.some(rouge), orange: couleurs.some(orange),
    };
  });
};

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); });
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const FORMES = String(process.env.FORMES || '').split(',').filter(Boolean);   // ex. FORMES=1512-clair,1512-sombre
    const formes = (COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]])
      .filter(([m, s]) => !FORMES.length || FORMES.includes(`${m ? '390' : '1512'}-${s ? 'sombre' : 'clair'}`));
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      const o = await ouvrir(b, { mobile, sombre });
      const L = await o.pg.evaluate(RELEVE);
      const A = (id) => L.find((x) => x.id === id) || {};
      dit(L.length === 8, `${nom} : les huit annonces sont rendues`, L.map((x) => x.id).join(','));
      // D1
      const sansPhoto = L.filter((x) => !(x.photo && x.photo.w >= 56 && x.photo.h >= 56 && x.photo.gauche));
      dit(!sansPhoto.length, `${nom} D1 : la photo d'abord, à gauche, ≥ 56 px`, JSON.stringify(sansPhoto.map((x) => [x.id, x.photo])));
      dit(A('P1').photo && A('P1').photo.img && A('P1').photo.fit === 'contain', `${nom} D1 : la photo Vestiaire entière (contain), jamais recadrée`, JSON.stringify(A('P1').photo));
      dit(L.every((x) => x.titre && x.prix), `${nom} D1 : chaque rangée a un titre et un prix`, JSON.stringify(L.filter((x) => !(x.titre && x.prix)).map((x) => x.id)));
      // D2
      const tons = Object.fromEntries(L.map((x) => [x.id, x.etat && `${x.etat.cle}:${x.etat.ton}`]));
      dit(tons.P1 === 'en-ligne:vert' && tons.P6 === 'en-ligne:vert' && tons.P2 === 'corriger:geste' && tons.P3 === 'refusee:gris' && tons.P4 === 'attente:gris' && tons.P5 === 'vendue:neutre' && tons.P7 === 'a-confirmer:gris',
        `${nom} D2 : l'état en étiquette, son ton par la règle (vert en ligne, encre à corriger, gris attente / refusée / à confirmer, neutre vendue)`, JSON.stringify(tons));
      dit(L.every((x) => x.etat && x.etat.txt.length > 0 && x.etat.txt.length <= 24), `${nom} D2 : l'étiquette dit l'état en peu de mots (≤ 24 signes)`, JSON.stringify(L.map((x) => x.etat && x.etat.txt)));
      dit(A('P1').etat && A('P1').etat.fond !== 'rgba(0, 0, 0, 0)' && A('P1').etat.fond !== A('P4').etat.fond, `${nom} D2 : « en ligne » et « en attente » ne se ressemblent pas (fond d'étiquette différent)`, JSON.stringify([A('P1').etat, A('P4').etat]));
      dit(L.every((x) => !x.rouge && !x.orange), `${nom} D2 : ni rouge ni orange dans une rangée`, JSON.stringify(L.filter((x) => x.rouge || x.orange).map((x) => x.id)));
      // D3
      dit(A('P1').plaque === 'N°41' && A('P2').plaque === 'N°42' && A('P6').plaque === 'N°46', `${nom} D3 : le N° en plaque (composant natif), relié par la référence`, JSON.stringify(L.map((x) => [x.id, x.plaque])));
      dit(L.every((x) => (x.num ? x.plaque === 'N°' + x.num : x.attenteNum && !x.plaque)), `${nom} D3 : sans N° lu, « N° en attente » — jamais une plaque devinée`, JSON.stringify(L.map((x) => [x.id, x.num, x.plaque, x.attenteNum])));
      // D4
      dit(A('P8').prix && A('P8').prix.txt === '—' && A('P8').prix.title.length > 5, `${nom} D4 : prix pas lu ⇒ « — » avec sa raison`, JSON.stringify(A('P8').prix));
      dit(A('P3').raison === 'pas-dit', `${nom} D4 : refusée, motif jamais lu ⇒ « motif pas dit par Vestiaire »`, JSON.stringify(A('P3')));
      // D5
      dit(L.every((x) => x.gestes.length <= 1), `${nom} D5 : un geste au plus par rangée`, JSON.stringify(L.filter((x) => x.gestes.length > 1).map((x) => [x.id, x.gestes])));
      const g2 = A('P2').gestes || [];
      dit(g2.length === 1 && g2[0].cle === 'corriger' && /vestiairecollective\.com/.test(g2[0].href), `${nom} D5 : à corriger ⇒ « Corriger » vers Vestiaire`, JSON.stringify(g2));
      dit(L.every((x) => x.gestes.every((g) => g.h >= 44 && g.dedans)), `${nom} D5 : le geste fait 44 px au doigt, dans sa rangée`, JSON.stringify(L.map((x) => [x.id, x.gestes])));
      // D6
      const deb = await o.pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(deb <= 1, `${nom} D6 : la page ne déborde pas`, String(deb));
      dit(A('P6').prix && !A('P6').prix.coupe && A('P6').prix.dedans && /1\s?249/.test(A('P6').prix.txt.replace(/ | /g, ' ')), `${nom} D6 : un prix à 4 chiffres tient entier dans sa rangée`, JSON.stringify(A('P6').prix));
      dit(A('P6').titre && !A('P6').titre.deborde && A('P6').titre.droite <= A('P6').prix.gauche + 1, `${nom} D6 : un titre très long est coupé proprement, sans toucher le prix`, JSON.stringify([A('P6').titre, A('P6').prix]));
      const bas = L.filter((x) => x.contrasteMin < 4.5);
      dit(!bas.length, `${nom} D6 : le texte des rangées ≥ 4,5:1 sur son fond`, JSON.stringify(bas.map((x) => [x.id, x.contrasteMin.toFixed(2)])));
      // D7
      const outils = await o.pg.evaluate(() => { const g = document.querySelector('[data-vcx-outils]'); const c = document.querySelector('[data-photoroom-cle]'); const k = c && c.parentElement; const marge = c && k ? c.getBoundingClientRect().left - k.getBoundingClientRect().left : 0;
        return { groupe: !!g, dedans: !!(g && c && g.contains(c)), titre: g ? (g.querySelector('[data-vcx-outils-titre]') || {}).textContent || '' : '', marge: Math.round(marge) }; });
      dit(outils.groupe && outils.dedans && outils.titre.length > 0 && outils.marge >= 12, `${nom} D7 : la clé Photoroom dans le groupe titré des outils Vestiaire`, JSON.stringify(outils));
      dit(o.errs.length === 0, `${nom} D8 : aucune erreur de page`, o.errs.join(' | '));
      if (CAPTURES) {
        fs.mkdirSync(CAPTURES, { recursive: true });
        await o.pg.evaluate(() => { const e = document.querySelector('[data-pf-vc]'); if (e) e.scrollIntoView({ block: 'start' }); });
        await o.pg.waitForTimeout(500);
        await o.pg.screenshot({ path: path.join(CAPTURES, `vestiaire-${nom}.png`) }).catch(() => {});
        await o.pg.evaluate(() => { const e = document.querySelector('[data-vcx-outils]') || document.querySelector('[data-photoroom-cle]'); if (e) e.scrollIntoView({ block: 'start' }); });
        await o.pg.waitForTimeout(400);
        await o.pg.screenshot({ path: path.join(CAPTURES, `vestiaire-outils-${nom}.png`) }).catch(() => {});
      }
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.stack).slice(0, 300)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  console.log(ko ? '❌ Vestiaire, dessin des annonces : rouge' : '✅ Vestiaire, dessin des annonces : tout est vert');
  process.exit(ko ? 1 : 0);
})();
