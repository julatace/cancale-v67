// BANC : LA LOUPE DANS LE DÉSORDRE (1er janv. 2027, v20-stock — risque de mauvais article)
//        node scripts/bancs/loupe-desordre.cjs   (BANC_DIST, BANC_PORT, BANC_CAPTURE)
// Sous la charge, le champ disait « 40 » et le panneau montrait encore le N°128 — et se touchait. Ici rien n'est une question de
// vitesse : ce qui doit tarder est TENU (les messages du planificateur de React, les réponses de la base, celles des e-mails) puis
// relâché quand le banc le dit, dans le désordre. À tout instant, un résultat VISIBLE et TOUCHABLE est celui du texte tapé :
//   A. rendu tenu, 128 → 40 : aucun article du N°128 touchable, l'attente nomme le N°40 ; relâché ⇒ le N°40 ;
//   B. Entrée pendant l'attente : ouvre le N°40, jamais le N°128 ;
//   C. rendu tenu, 128 → « adidas » puis « adidas » → 41 : même règle quand un seul des deux est un N° ;
//   D. 128 → 40 → 41 → 40 tapés d'affilée, relâchés un message à la fois : jamais un autre N° que le tapé ;
//   E. réponses de la base tenues (ventes, transactions, bordereaux) et rendues de la dernière à la première ;
//   F. e-mails : la réponse du mot d'avant, rendue APRÈS celle du mot tapé, ne s'affiche pas.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 8467;

const IL_Y_A = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: IL_Y_A(1), created_at: '2026-07-01T00:00:00Z' }];
const FICHES = {
  5128: { numero: '128', title: 'Nike Air Max 1 noir taille 42', numberedAt: '2026-10-12T10:00:00Z' },
  51280: { numero: '1280', title: 'Adidas Samba taille 40', numberedAt: '2026-10-12T10:00:00Z' },
  5012: { numero: '12', title: 'Salomon XT-6 taille 41', numberedAt: '2026-10-12T10:00:00Z' },
  5999: { numero: 'B128', title: 'Vieille paire taille 39', numberedAt: '2026-08-01T10:00:00Z' },
  5040: { numero: '40', title: 'Adidas Spezial noir taille 35,5', numberedAt: '2026-10-12T10:00:00Z' },
  5041: { numero: '41', title: 'Adidas Spezial noir taille 35,5', numberedAt: '2026-10-13T10:00:00Z' },
  5050: { numero: '50', title: 'Nike Dunk Low taille 40', numberedAt: '2026-10-12T10:00:00Z' },
  // Un VRAI conflit (25 oct.) : deux annonces différentes en ligne sous le N°60, et
  // une vente annulée sous le même N° — l'app ne devine rien (vente annulée en jeu),
  // le rouge reste.
  5060: { numero: '60', title: 'New Balance 550 taille 42', numberedAt: '2026-10-12T10:00:00Z' },
  5061: { numero: '60', title: 'Puma Suede taille 39', numberedAt: '2026-10-13T10:00:00Z' },
};
const item = (id, title) => ({ id: Number(id), title, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor(Date.parse('2026-10-12T10:00:00Z') / 1000) });
const LISTINGS = [item(5128, FICHES[5128].title), item(51280, FICHES[51280].title), item(5012, FICHES[5012].title), item(5041, FICHES[5041].title), item(5050, FICHES[5050].title), item(5060, FICHES[5060].title), item(5061, FICHES[5061].title)];
const vente = (tx, title, status, h) => ({ transaction_id: tx, title, status, price: { amount: '60.0', currency_code: 'EUR' }, date: IL_Y_A(h) });
const VENTES = [
  vente(9040, FICHES[5040].title, 'Commande finalisée', 120),
  vente(9041, FICHES[5041].title, 'Bordereau envoyé au vendeur', 20),
  vente(9128, FICHES[5128].title, 'Bordereau envoyé au vendeur', 10),
  // Une AUTRE paire, vente annulée avant l'envoi, corrigée sous le N°50. Décision de
  // Julien du 25 oct. (#701) : une vente annulée ne part jamais, elle ne fait PLUS
  // le rouge — le N°50 n'est pas un double.
  vente(9050, 'Asics Gel Lyte taille 43', 'Commande annulée', 30),
  vente(9060, 'Vans Old Skool taille 44', 'Commande annulée', 30),
];
const txn = (tx, it, s) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: IL_Y_A(1), payload: { transaction: { id: tx, item_id: it, status: s, status_title: 'x' } } } });
const PLAN = { rooms: [{ id: 'r1', name: 'Garage', room: { w: 8, h: 6, wallH: 3 }, items: [
  { id: 'm1', type: 'metal', name: 'Étagère du fond', x: 1, y: 0, w: 1.2, h: 0.5, rows: 5, cols: 2, h3d: 1.25, slots: { '4_0': ['128'] } },
] }], active: 'r1' };
const MAIN = {
  vinted_annonce_numeros: FICHES,
  vinted_used_numeros: [12, 40, 41, 50, 60, 128, 200, 1280, 'B128'],
  vinted_sale_overrides: { 9050: { numero: '50' }, 9060: { numero: '60' } },
  vinted_bords_printed: { 9041: { at: IL_Y_A(5) } },
  vinted_ship_done: {},
  vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z', appliqueLe: '2026-10-11T14:58:07Z' },
};
// (4 déc., lot parite-app) Vestiaire et Leboncoin sous les N°70 et 71 — TOUS au même titre.
const T_AUTRE = 'Nike Dunk Low Panda taille 42';
const ROWS_AUTRES = [
  { id: 'vc_ventes', data: { ventes: { 7700: { productId: 'P70', titre: T_AUTRE, etat: 'shipped', date: IL_Y_A(30) }, 7701: { productId: 'P71', titre: T_AUTRE, aExpedier: true, date: IL_Y_A(3) } } } },
  { id: 'vc_listings', data: { items: { P70: { titre: T_AUTRE, statut: 'sold' }, P71: { titre: T_AUTRE, statut: 'sold' }, P72: { titre: T_AUTRE, statut: 'online' } }, liens: { P70: '70', P71: '71', P72: '70' } } },
  { id: 'lbc_listings', data: { items: { 3170: { id: 3170, subject: T_AUTRE, status: 'active' }, 3171: { id: 3171, subject: T_AUTRE, status: 'paused' } }, lectures: {} } },
  { id: 'lbc_publiees', data: { publiees: { 3170: { numero: '70' }, 3171: { numero: '71' } } } },
];
const ROWS = [
  ...ROWS_AUTRES,
  { id: 'main', data: MAIN },
  { id: 'vrm_room', data: PLAN },
  { id: 'harvest_111_listings', data: { capturedAt: IL_Y_A(0.2), payload: { items: LISTINGS, pagination: { total_entries: LISTINGS.length } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: IL_Y_A(0.2), payload: { my_orders: VENTES } } },
  txn(9040, 5040, 450), txn(9041, 5041, 230), txn(9128, 5128, 230),
  { id: 'email_bord_9128', data: { transaction: '9128', filename: 'b9128.pdf', pdfB64: 'JVBERi0x' } },
  { id: 'email_bord_9041', data: { transaction: '9041', filename: 'b9041.pdf', pdfB64: 'JVBERi0x' } },
  { id: 'email_bord_9040', data: { transaction: '9040', filename: 'b9040.pdf', pdfB64: 'JVBERi0x' } },
];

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
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT)'); process.exit(1); });
srv.listen(PORT);
// La projection `select=` de PostgREST, appliquée pour de vrai (§6.3). Le
// témoin `_pdf` de la base vaut 'true' : on rend la même forme.
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (/pdfB64$/.test(src)) v = v ? 'true' : null;
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

const TENUES = { base: null };   // null = on répond ; une liste = on garde, le banc relâche
async function rendre(b, vp) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((plan) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_room_plan', JSON.stringify(plan)); } catch (_) {} }, PLAN);
  // Le planificateur de React passe par un MessageChannel : tenu, le rendu DIFFÉRÉ attend ; la frappe (rendu immédiat) passe.
  await pg.addInitScript(() => {
    const vrai = MessagePort.prototype.postMessage; const file = []; window.__tenu = false;
    MessagePort.prototype.postMessage = function (...a) { if (window.__tenu) { file.push([this, a]); return undefined; } return vrai.apply(this, a); };
    window.__tenir = () => { window.__tenu = true; };
    window.__relacherUn = () => { const x = file.shift(); if (x) vrai.apply(x[0], x[1]); return !!x; };
    window.__relacher = () => { window.__tenu = false; while (file.length) window.__relacherUn(); };
  });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (TENUES.base && /orders_sold|_txn_|email_bord/.test(u)) await new Promise((ok) => TENUES.base.push(ok));
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data$/.test(sel) && sel !== 'data') ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || IL_Y_A(1), cap: r.data.capturedAt });
    const dans = /id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) {
      const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
      // La pagination par `Range` : une seule page suffit ici.
      return j(ROWS.filter((r) => re.test(r.id)).map(forme));
    }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(2500);
  return { ctx, pg, errs };
}

const ouvrirLoupe = async (pg) => {
  const champ = await pg.$('[data-recherche-champ]');
  if (!champ || !(await champ.isVisible())) { const l = pg.locator('button[data-recherche-loupe]:visible').first(); if (await l.count()) await l.click(); else await pg.keyboard.press('Control+k'); await pg.waitForSelector('[data-recherche-champ]', { timeout: 8000 }); }
};
// Ce qui se voit ET se touche vraiment : le centre de chaque ligne, rendu par le navigateur lui-même (`elementFromPoint`).
const ETAT = () => {
  const champ = document.querySelector('[data-recherche-champ]'), p = document.querySelector('.vrm-global-search'), t = document.querySelector('[data-tout-num]');
  const touche = (e) => { const r = e.getBoundingClientRect(); if (!r.width) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < 0 || y > innerHeight) return false; const d = document.elementFromPoint(x, y); return !!d && (e === d || e.contains(d)); };
  const vus = p ? [...p.querySelectorAll('button')].filter(touche).filter((e) => !e.hasAttribute('data-recherche-recent')) : [];
  const c = p && p.querySelector('[data-recherche-cherche]');
  return { champ: champ ? champ.value : null, bloc: t ? t.getAttribute('data-tout-num') : null, blocVu: !!(t && getComputedStyle(t).visibility !== 'hidden' && t.getBoundingClientRect().height > 0), pret: t ? t.getAttribute('data-tout-lecture') : null,
    touchables: vus.length, tx: vus.map((e) => e.getAttribute('data-tout-tx') || e.getAttribute('data-tout-annonce') || '').filter(Boolean), cherche: c ? c.textContent.trim() : '' };
};
const attendre = async (pg, k) => { for (let i = 0; i < 60; i++) { const e = await pg.evaluate(ETAT); if (e.champ === k && e.bloc === k && e.pret === '0' && e.blocVu) return e; await pg.waitForTimeout(100); } return pg.evaluate(ETAT); };
const court = (e) => JSON.stringify(e).slice(0, 210);
// LA RÈGLE, à tout instant : rien de touchable quand le bloc n'est pas celui du N° tapé ; le bloc d'un autre N° ne se voit pas.
const juste = (e, tape) => (e.bloc === tape || !e.blocVu) && (e.bloc === tape || e.touchables === 0);

(async () => {
  let b = null;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const W = vp.width + ' ';
      const { ctx, pg, errs } = await rendre(b, vp);
      const taper = (q) => pg.fill('[data-recherche-champ]', q);
      const pret128 = async () => { await ouvrirLoupe(pg); await taper('128'); return attendre(pg, '128'); };
      await essaie(W + 'A', async () => {
        const e0 = await pret128(); dit(e0.bloc === '128' && e0.touchables > 0, W + 'A : au repos, le N°128 est là et se touche', court(e0));
        await pg.evaluate(() => window.__tenir()); await taper('40');
        const e = await pg.evaluate(ETAT);
        if (process.env.BANC_CAPTURE) await pg.screenshot({ path: path.join(process.env.BANC_CAPTURE, `loupe-attente-${vp.width}.png`) });
        dit(e.champ === '40' && juste(e, '40'), W + 'A : « 40 » tapé, rendu tenu ⇒ rien du N°128 ne se voit ni ne se touche', court(e));
        dit(/40/.test(e.cherche), W + 'A : l’attente nomme le N°40', e.cherche);
        await pg.evaluate(() => window.__relacher()); const f = await attendre(pg, '40');
        dit(f.bloc === '40' && f.tx.includes('9040') && !f.tx.includes('9128') && !f.cherche, W + 'A : relâché ⇒ le N°40 et SA vente', court(f));
      });
      await essaie(W + 'B', async () => {
        await pret128(); await pg.evaluate(() => window.__tenir()); await taper('40'); await pg.keyboard.press('Enter');
        await pg.evaluate(() => window.__relacher()); await pg.waitForTimeout(1500);
        const t = await pg.evaluate(() => { const f = document.querySelector('[data-fiche-num], [data-fiche-paire]'); return { fiche: f ? (f.getAttribute('data-fiche-num') || f.getAttribute('data-fiche-paire')) : null, txt: document.body.innerText, loupe: !!document.querySelector('.vrm-global-search') }; });
        dit(!/Air Max 1/.test(t.txt) && /Spezial/.test(t.txt) && !t.loupe, W + 'B : Entrée avant le résultat ⇒ le N°40 s’ouvre, jamais le N°128', `fiche ${t.fiche} · Air Max ${/Air Max 1/.test(t.txt)} · Spezial ${/Spezial/.test(t.txt)} · loupe ${t.loupe}`);
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2000);
      });
      await essaie(W + 'C', async () => {
        await pret128(); await pg.evaluate(() => window.__tenir()); await taper('adidas');
        const e = await pg.evaluate(ETAT); dit(!e.blocVu && e.touchables === 0, W + 'C : 128 → « adidas » ⇒ le N°128 disparaît', court(e));
        await pg.evaluate(() => window.__relacher()); await pg.waitForFunction(() => document.querySelector('[data-recherche-q="adidas"]:not([data-recherche-perimee])') && !document.querySelector('[data-tout-num]'), null, { timeout: 6000 });
        await pg.evaluate(() => window.__tenir()); await taper('41');
        const g = await pg.evaluate(ETAT); dit(g.touchables === 0 && /41/.test(g.cherche), W + 'C : « adidas » → 41 ⇒ la liste d’avant ne se touche pas', court(g));
        await pg.evaluate(() => window.__relacher()); const h = await attendre(pg, '41'); dit(h.bloc === '41' && h.tx.includes('9041'), W + 'C : puis le N°41', court(h));
      });
      await essaie(W + 'D', async () => {
        await pret128(); await pg.evaluate(() => window.__tenir());
        const faux = []; let vu = 0;
        for (const q of ['40', '41', '40']) { await taper(q); for (let i = 0; i < 7; i++) { if (i) await pg.evaluate(() => window.__relacherUn()); const e = await pg.evaluate(ETAT); vu++; if (!juste(e, q)) faux.push(q + '≠' + e.bloc); } }
        dit(!faux.length, W + `D : tapés d’affilée, un message à la fois (${vu} relevés) ⇒ jamais un autre N°`, faux.slice(0, 6).join(' '));
        await pg.evaluate(() => window.__relacher()); const f = await attendre(pg, '40'); dit(f.bloc === '40' && f.tx.includes('9040'), W + 'D : au bout, le N°40', court(f));
      });
      dit(errs.length === 0, W + 'aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
      // E — la base : ses réponses TENUES, rendues de la dernière à la première, le N° changé entre deux.
      await essaie(W + 'E', async () => {
        TENUES.base = [];
        const k = await rendre(b, vp); await ouvrirLoupe(k.pg); await k.pg.fill('[data-recherche-champ]', '128'); await k.pg.waitForTimeout(1200);
        dit(TENUES.base.length > 1, W + 'E : des réponses de la base sont bien tenues', String(TENUES.base.length));
        const faux = []; const suite = ['40', '41', '128', '40']; let i = 0, q = '128';
        for (let tour = 0; tour < 40; tour++) {
          if (tour % 4 === 0 && i < suite.length) { q = suite[i++]; await k.pg.fill('[data-recherche-champ]', q); }
          const r = TENUES.base.pop(); if (r) r(); await k.pg.waitForTimeout(40);
          const e = await k.pg.evaluate(ETAT); if (!juste(e, q)) faux.push(q + '≠' + e.bloc);
          const autres = { 40: '9040', 41: '9041', 128: '9128' }; for (const [n, tx] of Object.entries(autres)) if (n !== q && e.tx.includes(tx)) faux.push(q + ' montre ' + tx);
          if (!r && i >= suite.length) break;
        }
        const reste = TENUES.base; TENUES.base = null; reste.reverse().forEach((f) => f());
        dit(!faux.length, W + 'E : réponses rendues à l’envers ⇒ jamais la vente d’un autre N°', faux.slice(0, 6).join(' '));
        const f = await attendre(k.pg, '40'); dit(f.bloc === '40' && f.tx.includes('9040'), W + 'E : au bout, le N°40 et SA vente', court(f));
        await k.ctx.close();
      });
      TENUES.base = null;
    }
    // F — les e-mails : la vraie règle (`piloterEmails`) exécutée, deux réponses tenues, la plus ancienne rendue en dernier.
    await essaie('F', async () => {
      const { creerFil, piloterEmails } = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'rechercheEcran.js')).href);
      const fil = creerFil({ q: '', emails: null }); const att = {};
      const stop = piloterEmails({ fil, delai: 0, chercher: (m) => new Promise((ok) => { att[m] = ok; }) });
      const rep = (n) => ({ ok: true, emails: [{ id: 'email_reception_' + n.repeat(16) }] });
      fil.poser({ q: 'delta' }); await new Promise((r) => setTimeout(r, 20)); fil.poser({ q: 'echo' }); await new Promise((r) => setTimeout(r, 20));
      dit(!!att.delta && !!att.echo, 'F : deux recherches d’e-mails en vol');
      att.echo(rep('e')); await new Promise((r) => setTimeout(r, 20)); att.delta(rep('d')); await new Promise((r) => setTimeout(r, 20)); stop();
      const m = fil.lire().emails; dit(m && m.q === 'echo' && m.liste.length === 1 && /e{16}/.test(m.liste[0].id), 'F : la réponse d’avant, arrivée après, ne remplace rien', JSON.stringify(m).slice(0, 120));
    });
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ la loupe dans le désordre : ${ko} rouge(s)` : '\n✅ la loupe dans le désordre : tout est vert');
  process.exit(ko ? 1 : 0);
})();
