// ═════════════════════════════════════════════════════════════════════════════
//  LE CONSEILLER : LE REÇU D'UN ACHAT (15 déc. 2026, lot mentor-accompagnement)
//
//  Julien : « je peux voir l'achat, le montant, le point relais, le numéro de suivi, mais pas la facture. Montre-le à
//  l'utilisateur pour lui dire de connecter son adresse mail » — puis « les pop-up qui aident doivent être de qualité,
//  pas de boutons qui bougent quand on swipe », « prends le petit robot ».
//
//  Base INVENTÉE (aucune vraie donnée) : deux comptes Vinted, trois achats, un reçu (relié par SON n° de transaction).
//  Deux mondes, 390 tactile (clair, sombre) et 1512 :
//    « sans-boite » : aucune adresse retenue, aucun e-mail jamais reçu ;
//    « reliee »     : la boîte reçoit (le reçu de l'achat 1 est là), les autres reçus pas encore arrivés.
//  Il juge :
//    A. Achats : la ligne d'un achat sans reçu le DIT (« Pas de reçu » / « Reçu attendu »), celle d'un achat
//       avec reçu ne dit rien ; aucune ligne ne change de hauteur ;
//    B. la fiche de l'achat porte le robot, sa phrase (≤ 8 mots), « Recevoir mes reçus » (44 px) qui ouvre E-mails ;
//       avec la boîte reliée, ce n'est plus un problème de connexion : « Reçu pas encore arrivé » ;
//    C. Argent → Factures : UN résumé « 3 achats sans reçu cette année » sans boîte ; rien quand la boîte est reliée ;
//    D. le CLS : l'arrivée du conseiller et son départ ne décalent RIEN (somme des décalages = 0) ;
//    E. un swipe horizontal et un défilement vertical (gestes tactiles synthétisés) : la touche ne bouge pas DANS la bulle
//       pendant le geste (échantillons à chaque image), et la page ne glisse pas de côté ;
//    F. la finition : pas de touche sous une autre (le point au centre de la touche EST la touche), le robot dessiné.
//  `BANC_MUTATION=bouge` (une touche qui suit le défilement) et `BANC_MUTATION=saute` (le conseiller posé en TÊTE de page,
//  qui pousse le reste) : le banc doit rougir (`node scripts/bancs/mentor-conseiller.cjs --prouve`).
//  Captures : scripts/bancs/_captures/mentor-*.png (hors dépôt).
// ═════════════════════════════════════════════════════════════════════════════
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const { spawnSync } = require('child_process');
// `BANC_DIST` : un autre build (le code d'AVANT, pour les captures avant/après) ; ses captures portent « -avant ».
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4391);
const MUTATION = process.env.BANC_MUTATION || '';
const CAPT = path.join(__dirname, '_captures');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const m of ['bouge', 'saute']) {
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 900000, env: { ...process.env, BANC_MUTATION: m, BANC_PORT: String(PORT + 1) } });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » : ${rouge ? 'rouge' : 'VERTE (le banc ne mesure rien)'}`);
    for (const l of String(r.stdout || '').split('\n').filter((x) => /^KO/.test(x)).slice(0, 4)) console.log('     ' + l.slice(0, 180));
    if (rouge) ok++;
  }
  process.exit(ok === 2 ? 0 : 1);
}

const MAINTENANT = Date.now();
const ilYa = (j) => new Date(MAINTENANT - j * 86400000).toISOString();
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'boutique_lune', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() },
  { id: 2, vinted_user_id: '222', login: 'atelier_soleil_tres_long_nom', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() },
];
const achat = (tx, titre, prix, j) => ({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' },
  status: "Commande finalisée - l'acheteur a validé la commande", transaction_user_status: 'completed', date: ilYa(j) });
const A1 = achat(81000001, 'Basket inventee lune 42', 42, 6), A2 = achat(81000002, 'Bottine inventee 39', 35, 5), A3 = achat(81000003, 'Sandale inventee 38', 28, 4);
const recu = (tx, article, montant) => ['Bonjour,', '*Ton paiement a été reçu. *', 'Voici les détails de ta commande :', article,
  `*Montant payé* ${montant} € `, `Article ${montant} € `, '*Mode de paiement* Visa, **********4242', `*N° de transaction* ${tx} `].join('\n');

function lignes(monde) {
  const L = [
    { id: 'main', data: {} },
    { id: 'harvest_111_orders_purchased', data: { capturedAt: new Date(MAINTENANT).toISOString(), payload: { my_orders: [A1, A2] } } },
    { id: 'harvest_222_orders_purchased', data: { capturedAt: new Date(MAINTENANT).toISOString(), payload: { my_orders: [A3] } } },
  ];
  if (monde === 'reliee') {
    L.push({ id: 'email_achat_r1', data: { type: 'achat', subject: 'Ton reçu pour la commande « Basket inventee lune 42 »', article: 'Basket inventee lune 42', prix: '42,00', transaction: '81000001', account: 'boutique_lune', uid: '111', receivedAt: ilYa(6), texte: recu(81000001, 'Basket inventee lune 42', '42,00') } });
    L.push({ id: 'email_track_t1', data: { account: 'atelier_soleil_tres_long_nom', receivedAt: ilYa(3) } });
  }
  return L;
}
const preuvesDe = (monde) => (monde === 'reliee'
  ? { ok: true, cloisonnee: true, adresses: { 'boite@exemple.invalid': { etat: 'prouvee', retenue: true } } }
  : { ok: true, cloisonnee: true, adresses: {} });

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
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
    out[alias] = v == null ? null : v;
  }
  return out;
};

async function preparer(b, vp, monde, sombre = false) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  if (process.env.BANC_TRACE) { pg.on('console', (m) => console.log('   [console] ' + m.text().slice(0, 200))); pg.on('request', (q) => { if (/rest\/v1|\/api\//.test(q.url())) console.log('   [req] ' + decodeURIComponent(q.url()).replace(/^https?:\/\/[^/]+/, '').slice(0, 160)); }); }
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); } catch (_) {} }, sombre);
  // La mesure des décalages : depuis le tout début, chaque entrée datée, AVEC ses nœuds déplacés (pour savoir lesquels suivent
  // l'aide dans la page : ce sont eux, et eux seuls, que l'arrivée ou le départ de l'aide peut pousser). L'instant où l'aide
  // entre dans la page est noté (`__mentorNe`).
  await pg.addInitScript(() => { window.__decalages = []; window.__mentorNe = null; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__decalages.push({ t: e.startTime, v: e.value, noeuds: (e.sources || []).map((s) => s.node).filter(Boolean), n: (e.sources || []).map((s) => (s.node && typeof s.node.className === 'string' && s.node.className) || (s.node && s.node.nodeName) || '').join('|') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
    try { new MutationObserver(() => { if (window.__mentorNe == null && document.querySelector('[data-mentor="recus"]')) window.__mentorNe = performance.now(); }).observe(document, { childList: true, subtree: true }); } catch (_) {} });
  if (MUTATION === 'bouge') await pg.addInitScript(() => { addEventListener('scroll', () => { for (const t of document.querySelectorAll('[data-mentor-touche]')) t.style.transform = `translate(${(scrollY % 13)}px, ${(scrollX % 7)}px)`; }, true); addEventListener('touchmove', () => { for (const t of document.querySelectorAll('[data-mentor-touche]')) t.style.transform = `translateX(${Math.round(performance.now() % 9)}px)`; }, { capture: true, passive: true }); });
  if (MUTATION === 'saute') await pg.addInitScript(() => { new MutationObserver(() => { const m = document.querySelector('[data-mentor="recus"]:not([data-deplace])'); const p = document.querySelector('[data-argent-factures]'); if (m && p) { m.setAttribute('data-deplace', '1'); p.prepend(m); } }).observe(document, { childList: true, subtree: true }); });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  const ROWS = lignes(monde);
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/*` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date(MAINTENANT).toISOString(), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/"/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/email-rattacher\?mode=preuves/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(preuvesDe(monde)) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  return { ctx, pg, errs };
}

const nom = (vp, monde, sombre) => `${vp.width}${sombre ? '-sombre' : ''}-${monde}${MUTATION ? '-mutation-' + MUTATION : ''}${process.env.BANC_DIST ? '-avant' : ''}`;
const attendre = (pg, sel, ms = 15000) => pg.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);

async function achats(b, vp, monde, sombre) {
  const T = (vp.width < 600 ? '📱' : '🖥️') + (sombre ? '🌙' : '') + ' ' + monde;
  const { ctx, pg, errs } = await preparer(b, vp, monde, sombre);
  await pg.goto(`http://localhost:${PORT}/?tab=cat_achats`, { waitUntil: 'domcontentloaded' });
  const vu = await attendre(pg, '[data-achat-tx="81000002"], [data-av-tuile="81000002"]');
  dit(vu, `${T} Achats : l’achat sans reçu est listé`);
  await pg.waitForTimeout(2500);
  const m = await pg.evaluate(() => {
    const de = (tx) => { const el = document.querySelector(`[data-av-tuile="${tx}"], [data-tt-ligne="${tx}"], [data-achat-tx="${tx}"]`); if (!el) return null; const z = el.closest('[data-mentor-mention]') || el.querySelector('[data-mentor-mention]') || (el.hasAttribute('data-mentor-mention') ? el : null); // La mention se LIT en entier : son texte n'est pas coupé par les points de suspension de sa ligne.
      const lisible = (() => { const mots = ['Pas de reçu', 'Reçu attendu']; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { for (const m2 of mots) { const i = n.data.indexOf(m2); if (i < 0) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + m2.length);
          const rr = r.getBoundingClientRect(); let p = n.parentElement; while (p && p !== el && getComputedStyle(p).overflow === 'visible') p = p.parentElement; const rp = (p || el).getBoundingClientRect();
          return rr.right <= rp.right + 1 && rr.width > 0; } } return null; })();
      return { etat: z ? z.getAttribute('data-mentor-mention') : '', lisible, texte: (el.textContent || '').replace(/\s+/g, ' '), h: Math.round(el.getBoundingClientRect().height) }; };
    return { a1: de('81000001'), a2: de('81000002'), a3: de('81000003') };
  });
  if (monde === 'sans-boite') {
    dit(m.a2 && m.a2.etat === 'sansBoite' && /Pas de reçu/.test(m.a2.texte) && m.a2.lisible === true, `${T} A la ligne d’un achat sans reçu dit « Pas de reçu », en entier`, JSON.stringify(m.a2));
  } else {
    dit(m.a1 && m.a1.etat === '' && !/Pas de reçu|Reçu attendu/.test(m.a1.texte), `${T} A l’achat dont le reçu est là ne dit rien`, JSON.stringify(m.a1));
    dit(m.a2 && m.a2.etat === 'attendu' && /Reçu attendu/.test(m.a2.texte) && m.a2.lisible === true, `${T} A boîte reliée : « Reçu attendu » (pas un problème de connexion)`, JSON.stringify(m.a2));
    dit(m.a1 && m.a2 && m.a1.h === m.a2.h, `${T} A la mention ne change pas la hauteur de la ligne`, `${m.a1 && m.a1.h} / ${m.a2 && m.a2.h}`);
  }
  await pg.evaluate(() => { const el = document.querySelector('[data-av-tuile="81000002"], [data-tt-ligne="81000002"], [data-achat-tx="81000002"]'); if (el) el.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(CAPT, `mentor-achats-${nom(vp, monde, sombre)}.png`) });
  // B. La fiche de l'achat 2.
  const ligne = pg.locator('[data-av-tuile="81000002"], [data-tt-ligne="81000002"] .n-ct-ouvrir, [data-achat-tx="81000002"]').first();
  if (await ligne.count()) {
    await ligne.click();
    const ok = await attendre(pg, '[data-mentor="recu"]', 8000);
    dit(ok, `${T} B la fiche de l’achat porte le conseiller`);
    if (!ok && process.env.BANC_DIST) { await pg.waitForTimeout(1200); await pg.screenshot({ path: path.join(CAPT, `mentor-fiche-${nom(vp, monde, sombre)}.png`) }); }
    if (ok) {
      // La feuille de la fiche finit d'entrer (aucune animation en cours, la touche immobile sur 3 images), puis la touche
      // est amenée à l'écran : on juge la touche POSÉE, jamais une image de la feuille en train de glisser.
      await pg.evaluate(() => new Promise((ok) => { const t0 = performance.now(); let der = '', stable = 0;
        const pas = () => { const t = document.querySelector('[data-mentor="recu"] [data-mentor-touche]'); const r = t && t.getBoundingClientRect(); const k = r ? `${Math.round(r.left)},${Math.round(r.top)}` : '';
          const anim = document.getAnimations().filter((a) => a.playState === 'running' && !(a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity)).length;
          stable = (k === der && !anim) ? stable + 1 : 0; der = k; if (stable >= 3 || performance.now() - t0 > 4000) ok(); else requestAnimationFrame(pas); }; requestAnimationFrame(pas); }));
      await pg.evaluate(() => { const t = document.querySelector('[data-mentor="recu"] [data-mentor-touche]'); if (t) t.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(350);
      if (process.env.BANC_TRACE === 'cadre') console.log('   [cadres] ' + await pg.evaluate(() => { const out = []; let e = document.querySelector('[data-mentor="recu"]'); for (let i = 0; e && i < 10; i++, e = e.parentElement) { const c = getComputedStyle(e); out.push((e.className || e.tagName).toString().slice(0, 60) + ' bg=' + c.backgroundColor + ' pad=' + c.padding + ' sh=' + c.boxShadow.slice(0, 30) + ' r=' + c.borderRadius); } const p = document.querySelector('[data-mentor-pourquoi]'); const pc = p && getComputedStyle(p); out.push('pourquoi ' + (p && p.tagName + '.' + p.className) + ' pad=' + (pc && pc.padding) + ' marg=' + (pc && pc.margin) + ' x=' + (p && Math.round(p.getBoundingClientRect().left)) + ' phrase x=' + Math.round(document.querySelector('.mentor-phrase').getBoundingClientRect().left)); const b = document.querySelector('.mentor-bulle'); out.push('bulle ' + JSON.stringify(b.getBoundingClientRect()) + ' pied ' + JSON.stringify(document.querySelector('.mentor-pied').getBoundingClientRect()) + ' pq ' + (p && JSON.stringify(p.getBoundingClientRect()))); return out.join('\n      '); }));
      if (process.env.BANC_TRACE) console.log('   [mise en page] ' + await pg.evaluate(() => { const m = document.querySelector('[data-mentor="recu"]'); const cs = getComputedStyle(m); return [m.tagName, m.parentElement.className, cs.display, cs.flexDirection, cs.flexWrap, JSON.stringify(m.querySelector('.mentor-tete').getBoundingClientRect()), JSON.stringify(m.querySelector('.mentor-bulle').getBoundingClientRect())].join(' | '); }));
      const f = await pg.evaluate(() => {
        const m = document.querySelector('[data-mentor="recu"]'); const t = m.querySelector('[data-mentor-touche]'); const r = t ? t.getBoundingClientRect() : null;
        const dessus = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
        return { etat: m.getAttribute('data-mentor-etat'), phrase: (m.querySelector('[data-mentor-phrase]') || {}).textContent || '', robot: !!m.querySelector('svg[data-mentor-robot] rect'), touche: t ? t.textContent.trim() : '', h: r ? Math.round(r.height) : 0, libre: !!(dessus && t && t.contains(dessus)), pourquoi: !!m.querySelector('[data-mentor-pourquoi]'), contour: (() => { const t2 = m.querySelector('[data-mentor-touche]'); const c = t2 && getComputedStyle(t2); return !!c && (/inset/.test(c.boxShadow) || parseFloat(c.borderTopWidth) >= 1 || (c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 1)); })(), cote: (() => { const a = m.querySelector('.mentor-tete').getBoundingClientRect(), z = m.querySelector('[data-mentor-bulle]').getBoundingClientRect(); return a.right <= z.left + 0.5 && a.top < z.bottom && z.top < a.bottom; })() };
      });
      const mots = f.phrase.trim().split(/\s+/).length;
      dit(mots <= 8 && f.robot && f.pourquoi && f.cote, `${T} B la bulle : le robot À CÔTÉ, une phrase de ${mots} mots, « Pourquoi ? »`, JSON.stringify(f));
      // (16 déc., revue) UNE surface : de la bulle jusqu'au corps de la fiche, au plus un fond plein (pas de carte qui contient
      // une bulle) ; le vide sous le dernier geste = le vide au-dessus de la phrase (± 2 px) ; « Pourquoi ? » commence au même
      // x que la phrase et que la touche (± 1 px, mesuré sur le TEXTE, pas sur la boîte).
      const s = await pg.evaluate(() => {
        const m = document.querySelector('[data-mentor="recu"]'); const bulle = m.querySelector('[data-mentor-bulle]');
        const plein = (e) => { const c = getComputedStyle(e).backgroundColor; return !/rgba\(0, 0, 0, 0\)|transparent/.test(c); };
        const surfaces = []; for (let e = bulle; e && !e.matches('.n-fiche, .n-v4f-corps, main') && e !== document.body; e = e.parentElement) if (plein(e)) surfaces.push(e);
        const surf = surfaces[0] || bulle; const S = surf.getBoundingClientRect();   // la surface la plus proche du texte
        const ph = m.querySelector('[data-mentor-phrase]'); const rg = document.createRange(); rg.selectNodeContents(ph); const P = rg.getClientRects()[0];
        const pied = m.querySelector('.mentor-pied').getBoundingClientRect();
        const sum = m.querySelector('[data-mentor-pourquoi] summary') || m.querySelector('[data-mentor-pourquoi]');
        const tn = [...sum.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || sum; const r2 = document.createRange(); r2.selectNodeContents(tn); const Q = r2.getClientRects()[0] || sum.getBoundingClientRect();
        const T = m.querySelector('[data-mentor-touche]').getBoundingClientRect();
        const pq = m.querySelector('[data-mentor-pourquoi]').getBoundingClientRect(); const enDessous = pq.top >= T.bottom - 1;
        const bas = Math.max(T.bottom, sum.getBoundingClientRect().bottom);   // le dernier geste (sa cible de 44 px)
        return { surfaces: surfaces.length, haut: Math.round(ph.getBoundingClientRect().top - S.top), bas: Math.round(S.bottom - bas), pied: Math.round(pied.bottom), xPhrase: Math.round(P.left), xPourquoi: Math.round(Q.left), xTouche: Math.round(T.left), enDessous };
      });
      dit(s.surfaces <= 1, `${T} B une seule surface (pas de carte qui contient une bulle)`, JSON.stringify(s));
      dit(Math.abs(s.haut - s.bas) <= 3, `${T} B le vide sous le dernier geste = le vide au-dessus de la phrase`, JSON.stringify(s));
      dit(!s.enDessous || (Math.abs(s.xPourquoi - s.xPhrase) <= 1 && Math.abs(s.xPourquoi - s.xTouche) <= 1), `${T} B « Pourquoi ? » (sous la touche) aligné sur la phrase et la touche`, JSON.stringify(s));
      if (monde === 'sans-boite') {
        dit(f.touche === 'Recevoir mes reçus' && f.h >= 44 && f.libre && f.contour, `${T} B « Recevoir mes reçus » : 44 px, son contour se voit, rien par-dessus`, JSON.stringify(f));
        await pg.screenshot({ path: path.join(CAPT, `mentor-fiche-${nom(vp, monde, sombre)}.png`) });
        await pg.locator('[data-mentor="recu"] [data-mentor-touche]').click();
        const emails = await attendre(pg, '[data-relier-ma-boite], [data-rmb], [data-emails-ecran], [data-tab="emails"], [data-ecran="emails"]', 6000);
        const url = pg.url();
        dit(emails || /emails/.test(url), `${T} B la touche mène à E-mails → Relier ma boîte`, url);
      } else {
        dit(f.etat === 'attendu', `${T} B boîte reliée : « Reçu pas encore arrivé »`, JSON.stringify(f));
        await pg.screenshot({ path: path.join(CAPT, `mentor-fiche-${nom(vp, monde, sombre)}.png`) });
      }
    }
  } else dit(false, `${T} B la ligne de l’achat se touche`);
  dit(!errs.length, `${T} aucune erreur de page`, errs.join(' | ').slice(0, 200));
  await ctx.close();
}

async function factures(b, vp, monde, sombre) {
  const T = (vp.width < 600 ? '📱' : '🖥️') + (sombre ? '🌙' : '') + ' ' + monde;
  const { ctx, pg, errs } = await preparer(b, vp, monde, sombre);
  await pg.goto(`http://localhost:${PORT}/?tab=invoices`, { waitUntil: 'domcontentloaded' });
  await attendre(pg, '[data-argent-factures]');
  const vu = await attendre(pg, '[data-mentor="recus"]', monde === 'sans-boite' ? 15000 : 9000);
  await pg.waitForTimeout(1200);
  // F. L'en-tête de Factures, là où l'aide se pose : le titre, chaque action et les commandes flottantes du haut (loupe,
  // cloche, île) ne se chevauchent pas, et aucun libellé d'action n'est coupé.
  const tete = await pg.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
    const page = document.querySelector('[data-argent-factures]'); if (!page) return null;
    const titre = [...page.querySelectorAll('.vrm-screen-head h1, .vrm-screen-head h2')].find(vis);
    const actions = [...page.querySelectorAll('.vrm-screen-head .vrm-screen-actions button')].filter(vis);
    // Les commandes flottantes : tout bouton visible hors de la page, posé (fixe, collant ou absolu : la barre du haut, l'île)
    // dans le haut de l'écran.
    const fixe = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) if (/fixed|sticky|absolute/.test(getComputedStyle(p).position)) return true; return false; };
    const flottants = [...document.querySelectorAll('button, a')].filter((e) => vis(e) && !page.contains(e) && fixe(e) && e.getBoundingClientRect().top < 140 && e.getBoundingClientRect().left > 260);
    const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, n: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 24) }; };
    const croise = (a, b2) => a.l < b2.r - 1 && b2.l < a.r - 1 && a.t < b2.b - 1 && b2.t < a.b - 1;
    // Le titre : la boîte de son TEXTE (un h1 qui s'étire sur la ligne n'est pas un chevauchement).
    let rt = null; if (titre) { const g = document.createRange(); g.selectNodeContents(titre); const q = g.getBoundingClientRect(); rt = { l: q.left, t: q.top, r: q.right, b: q.bottom, n: 'titre « ' + titre.textContent.trim() + ' »' }; }
    const boites = [...(rt ? [rt] : []), ...actions.map(R), ...flottants.map(R)];
    const chevauche = []; for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) if (croise(boites[i], boites[j])) chevauche.push(boites[i].n + ' × ' + boites[j].n);
    const coupes = actions.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent.trim());
    const titreCoupe = !!titre && titre.scrollWidth > titre.clientWidth + 1;
    const pleins = [...page.querySelectorAll('.sb-btn-plein')].filter(vis).length;
    return { titre: titre ? titre.textContent.trim() : '', actions: actions.length, flottants: flottants.length, chevauche, coupes, titreCoupe, pleins };
  });
  dit(!!tete && !tete.chevauche.length && !tete.coupes.length && !tete.titreCoupe && tete.pleins <= 1, `${T} F l’en-tête de Factures : titre, actions et commandes du haut ne se chevauchent pas, rien de coupé`, JSON.stringify(tete));
  if (process.env.BANC_TRACE) console.log('   [branche] ' + await pg.evaluate(() => [...document.querySelectorAll('[data-argent-factures]')].map((e) => e.className + ' v4=' + e.hasAttribute('data-fac-v4')).join(' ; ')));
  if (monde === 'reliee') {
    dit(!vu, `${T} C boîte reliée : aucun résumé sur Factures (rien ne manque côté connexion)`);
    await pg.screenshot({ path: path.join(CAPT, `mentor-factures-${nom(vp, monde, sombre)}.png`), fullPage: true });
    await ctx.close(); return;
  }
  dit(vu, `${T} C Factures : LE résumé des achats sans reçu`);
  if (!vu) { await pg.screenshot({ path: path.join(CAPT, `mentor-factures-${nom(vp, monde, sombre)}.png`), fullPage: true }); await ctx.close(); return; }
  const r = await pg.evaluate(() => { const m = document.querySelector('[data-mentor="recus"]'); const t = m.querySelector('[data-mentor-touche]'); const c = t && getComputedStyle(t); return { contour: !!c && (/inset/.test(c.boxShadow) || parseFloat(c.borderTopWidth) >= 1 || (c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 1)), h: t ? Math.round(t.getBoundingClientRect().height) : 0, n: m.getAttribute('data-mentor-n'), phrase: m.querySelector('[data-mentor-phrase]').textContent, combien: document.querySelectorAll('[data-mentor]').length }; });
  dit(r.n === '3' && /3 achats sans reçu cette année/.test(r.phrase) && r.combien === 1, `${T} C « 3 achats sans reçu cette année », une seule fois`, JSON.stringify(r));
  dit(r.contour && r.h >= 44, `${T} C la touche : 44 px, son contour se voit`, JSON.stringify(r));
  // D. CLS : l'arrivée de l'aide, puis son départ.
  // Ce que l'aide POUSSE : les décalages, depuis son entrée, des nœuds qui la SUIVENT dans la page (ce qui la précède ne peut
  // pas être poussé par elle ; les décalages de la page elle-même pendant ses lectures sont dits à part, jamais cachés).
  const arr = await pg.evaluate(() => { const aide = document.querySelector('[data-mentor="recus"]'); const t0 = window.__mentorNe || 0;
    const suit = (n) => n && n.isConnected && n !== aide && !aide.contains(n) && !n.contains(aide) && (aide.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
    const apres = window.__decalages.filter((e) => e.t >= t0 - 16 && e.noeuds.some(suit));
    return { cls: apres.reduce((s2, e) => s2 + e.v, 0), detail: apres.slice(0, 3).map((e) => ({ t: Math.round(e.t), v: e.v, n: e.n })), page: window.__decalages.reduce((s2, e) => s2 + e.v, 0) }; });
  await pg.evaluate(() => { window.__decalages.length = 0; const aide = document.querySelector('[data-mentor="recus"]'); window.__marque = document.createComment('aide'); aide.before(window.__marque); aide.remove(); });
  await pg.waitForTimeout(700);
  const dep = await pg.evaluate(() => { const m = window.__marque; const suit = (n) => n && n.isConnected && !n.contains(m) && (m.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
    const apres = window.__decalages.filter((e) => e.noeuds.some(suit));
    return { cls: apres.reduce((s2, e) => s2 + e.v, 0), detail: apres.slice(0, 3).map((e) => ({ t: Math.round(e.t), v: e.v, n: e.n })), page: window.__decalages.reduce((s2, e) => s2 + e.v, 0) }; });
  dit(arr.cls < 0.001, `${T} D l’arrivée de l’aide ne pousse rien (CLS ${arr.cls.toFixed(4)} ; la page seule, pendant ses lectures : ${arr.page.toFixed(4)})`, JSON.stringify(arr.detail));
  dit(dep.cls < 0.001, `${T} D son départ ne pousse rien (CLS ${dep.cls.toFixed(4)} ; la page seule : ${dep.page.toFixed(4)})`, JSON.stringify(dep.detail));
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await attendre(pg, '[data-mentor="recus"]', 15000);
  await pg.waitForTimeout(800);
  await pg.evaluate(() => { const m = document.querySelector('[data-mentor="recus"]'); if (m) m.scrollIntoView({ block: 'center' }); });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(CAPT, `mentor-factures-${nom(vp, monde, sombre)}.png`) });
  // E. Un swipe horizontal puis un défilement vertical, échantillonnés à chaque image. À l'ordinateur, Factures tient sur un
  // écran de 950 px : la fenêtre est ramenée à 560 px de haut (un petit portable) pour que la page défile vraiment.
  if (vp.width >= 600) { await pg.setViewportSize({ width: vp.width, height: 560 }); await pg.waitForTimeout(300);
    await pg.evaluate(() => { const m = document.querySelector('[data-mentor="recus"]'); if (m) m.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); }
  const pos = () => pg.evaluate(() => { const b = document.querySelector('[data-mentor="recus"] [data-mentor-bulle]'), t = document.querySelector('[data-mentor="recus"] [data-mentor-touche]'); if (!b || !t) return null; const rb = b.getBoundingClientRect(), rt = t.getBoundingClientRect(); return { dx: Math.round((rt.left - rb.left) * 10) / 10, dy: Math.round((rt.top - rb.top) * 10) / 10, x: Math.round(rt.left * 10) / 10, sx: scrollX }; });
  const debut = await pos();
  await pg.evaluate(() => { window.__echantillons = []; const b = document.querySelector('[data-mentor="recus"] [data-mentor-bulle]'), t = document.querySelector('[data-mentor="recus"] [data-mentor-touche]');
    const pas = () => { const rb = b.getBoundingClientRect(), rt = t.getBoundingClientRect(); window.__echantillons.push([Math.round((rt.left - rb.left) * 10) / 10, Math.round((rt.top - rb.top) * 10) / 10, Math.round(rt.left * 10) / 10, Math.round(rb.top)]); if (window.__echantillons.length < 400) requestAnimationFrame(pas); }; requestAnimationFrame(pas); });
  const cdp = await ctx.newCDPSession(pg);
  const bulle = await pg.locator('[data-mentor="recus"] [data-mentor-bulle]').boundingBox();
  const x = Math.round(bulle.x + bulle.width / 2), y = Math.round(bulle.y + Math.min(bulle.height / 2, 30));
  // De VRAIS gestes posés SUR la bulle : au téléphone un doigt (CDP `Input.dispatchTouchEvent`, glissé par pas de 12 px :
  // le compositeur fait défiler comme sous un vrai doigt — `synthesizeScrollGesture` au doigt ne défile pas dans ce Chromium
  // sans écran, cf. entete-fixe.cjs) ; à l'ordinateur la molette (verticale et horizontale) au-dessus de la bulle.
  const doigt = async (dx, dy) => {
    const n = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 12));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= n; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / n, y: y + dy * i / n }] });
    await pg.waitForTimeout(120);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await pg.waitForTimeout(250);
  };
  if (vp.width < 600) {
    await doigt(-160, 0);           // swipe horizontal (vers la gauche) sur la bulle
    await doigt(0, 200);            // le contenu descend : la page remonte
    await doigt(0, -200);           // et revient
  } else {
    await pg.mouse.move(x, y);
    // La molette verticale d'abord (vers le haut, puis retour), l'horizontale ensuite : après une molette horizontale, ce
    // Chromium sans écran n'applique plus la molette verticale du même pointeur (mesuré PARTOUT dans la page, aide ou pas).
    await pg.mouse.wheel(0, -260); await pg.waitForTimeout(350);
    await pg.mouse.wheel(0, 260); await pg.waitForTimeout(350);
    await pg.mouse.wheel(220, 0); await pg.waitForTimeout(350);
  }
  await pg.waitForTimeout(300);
  if (process.env.BANC_TRACE) console.log('   [défilement] ' + await pg.evaluate(() => { const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => (e.className || e.tagName) + ':' + e.scrollTop + '/' + (e.scrollHeight - e.clientHeight)).slice(0, 6).join(' ; '); return 'fenêtre ' + scrollY + '/' + (document.documentElement.scrollHeight - innerHeight) + ' ; ' + sc + ' ; images ' + window.__echantillons.length; }));
  const ech = await pg.evaluate(() => window.__echantillons.slice());
  const fin2 = await pos();
  const bouge = ech.filter((e) => e[0] !== debut.dx || e[1] !== debut.dy);
  // Le geste a VRAIMENT fait défiler la page (sinon la mesure ne prouve rien) : la bulle a parcouru l'écran.
  const course = ech.length ? Math.max(...ech.map((e) => e[3])) - Math.min(...ech.map((e) => e[3])) : 0;
  dit(course >= 60, `${T} E le défilement a eu lieu (la bulle a parcouru ${course} px à l’écran)`);
  dit(ech.length > 10 && !bouge.length, `${T} E pendant le swipe et le défilement, la touche ne bouge pas dans la bulle (${ech.length} images)`, bouge.slice(0, 3).map((e) => e.join(',')).join(' | '));
  dit(fin2 && fin2.dx === debut.dx && fin2.dy === debut.dy && fin2.sx === 0 && fin2.x === debut.x, `${T} E après les gestes : même place, la page n’a pas glissé de côté`, JSON.stringify({ debut, fin2 }));
  dit(!errs.length, `${T} aucune erreur de page`, errs.join(' | ').slice(0, 200));
  await ctx.close();
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const vues = MUTATION ? [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, false]] : [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]];
    for (const [vp, sombre] of vues.filter(([v, so]) => !process.env.BANC_VUE || process.env.BANC_VUE === `${v.width}${so ? '-sombre' : ''}`)) {
      for (const monde of ['sans-boite', 'reliee']) {
        if (!MUTATION && process.env.BANC_TRACE !== 'factures') await essaie(`achats ${vp.width} ${monde}`, () => achats(b, vp, monde, sombre));
        await essaie(`factures ${vp.width} ${monde}`, () => factures(b, vp, monde, sombre));
      }
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ conseiller : ${ko} rouge(s).` : '\n✅ conseiller : tout est vert');
  process.exit(ko ? 1 : 0);
})();
