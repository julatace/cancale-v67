// ── BANC : « TOUT SUPPRIMER » UN COMPTE VINTED (1er déc.) ───────────────────────
// Julien : « en plus de la fonction désactiver un compte, tout supprimer (pour un compte
// Vinted) ». Données INVENTÉES, deux comptes (« 35 » et « 352 », le piège du préfixe).
// Le vrai écran (dist/), Paramètres → Comptes liés → Gérer → « Tout supprimer », sur une base
// à ÉTAT qui rend les lignes effacées (DELETE return=representation). Exige, à 390 px tactile
// et 1512 px, en clair et en sombre :
//   · la feuille dit les nombres LUS (95 annonces, 40 conversations…) et ce qui reste ;
//   · « Continuer » ⇒ « C'est définitif » ; le bouton attend le NOM exact (un autre nom : rien) ;
//   · « Tout supprimer » ⇒ « Tout est supprimé », la carte du compte quitte la liste ;
//   · en base : ses lignes parties sauf sa compta (gardée par défaut), « 352 » intact octet
//     pour octet, le compte écarté (vrm_blocked_accounts) AVANT le premier effacement ;
//   · un DELETE refusé (500) ⇒ « Pas tout supprimé », « Réessayer » ⇒ fini.
// Captures : $BANC_CAPTURES (défaut : scripts/bancs/captures/compte-tout-supprimer).
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4477);
const CAP = process.env.BANC_CAPTURES || path.join(__dirname, 'captures', 'compte-tout-supprimer');
fs.mkdirSync(CAP, { recursive: true });
const MAINTENANT = Date.now(), ISO = new Date(MAINTENANT).toISOString();

function fabriquer() {
  const L = [];
  const a = (id, data) => L.push({ id, data });
  for (const u of ['35', '352']) {
    a(`harvest_${u}_listings`, { capturedAt: ISO, nItems: 95, payload: { items: [{ id: Number(u) * 10, title: 'Nike Dunk ' + u, price: { amount: '60' } }], pagination: { total_entries: 1 } } });
    a(`harvest_${u}_orders_sold`, { capturedAt: ISO, nItems: 412, payload: { my_orders: [] } });
    a(`harvest_${u}_orders_purchased`, { capturedAt: ISO, nItems: 380, payload: { my_orders: [] } });
    a(`harvest_${u}_label_123456789`, { x: 1 });
    a(`coffre_${u}_7001`, { x: 1 });
    a(`vrm_favoris_reglages_${u}`, { uid: u });
  }
  for (let i = 0; i < 40; i++) a(`harvest_35_conv_${500 + i}`, { c: i });
  for (let i = 0; i < 12; i++) a(`harvest_35_txn_${100000 + i}`, { t: i });
  a('main', { vinted_account_labels: { '35': 'Boutique A', '352': 'Boutique B' }, vinted_used_numeros: ['1', '2'], vinted_annonce_numeros: { '350': { numero: '1', accountId: '35' } } });
  a('vrm_blocked_accounts', { uids: [], logins: [] });
  a('panel_accounts_off', {});
  return L;
}

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const reLike = (motif) => { let re = '^'; for (let i = 0; i < motif.length; i++) { const c = motif[i]; if (c === '\\' && i + 1 < motif.length) { re += motif[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; } if (c === '*' || c === '%') re += '[\\s\\S]*'; else if (c === '_') re += '[\\s\\S]'; else re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); } return new RegExp(re + '$'); };
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = ISO; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};

async function preparer(b, vp, sombre, etat) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair')); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), meth = req.method();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    etat.journal.push(meth + ' ' + u);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) {
      if (meth === 'DELETE') { const m = /vinted_user_id=eq\.(\d+)/.exec(u); etat.comptes = etat.comptes.filter((c) => c.vinted_user_id !== (m && m[1])); return j([]); }
      if (/select=owner/.test(u) && !/owner,/.test(u)) return j({ m: 1 }, 400);
      return j(etat.comptes);
    }
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const q = u.split('?')[1] || '';
    const ps = q.split('&').map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; });
    let L = [...etat.m.values()];
    for (const [k, v] of ps) {
      if (k !== 'id') continue;
      let mm;
      if ((mm = /^eq\.(.*)$/.exec(v))) L = L.filter((r) => r.id === mm[1]);
      else if ((mm = /^like\.(.*)$/.exec(v))) { const re = reLike(mm[1]); L = L.filter((r) => re.test(r.id)); }
      else if ((mm = /^in\.\((.*)\)$/.exec(v))) { const s = new Set(mm[1].split(',').map((x) => x.replace(/^"|"$/g, ''))); L = L.filter((r) => s.has(r.id)); }
    }
    const orx = /(?:^|&)or=\((.*)\)/.exec(q);
    if (orx) { const res = [...orx[1].matchAll(/id\.like\.([^,)]+)/g)].map((m) => reLike(m[1])); if (res.length) L = L.filter((r) => res.some((re) => re.test(r.id))); }
    L.sort((x, y) => (x.id < y.id ? -1 : 1));
    if (meth === 'DELETE') {
      if (etat.panneDelete) return j({ message: 'panne' }, 500);
      for (const r of L) etat.m.delete(r.id);
      return j(L.map((r) => ({ id: r.id })));
    }
    if (meth === 'POST' || meth === 'PATCH') {
      if (etat.panneDelete && /"supprime":true/.test(req.postData() || '')) return j({ message: 'panne' }, 500);   // le repli « vider » refusé aussi
      try { const body = JSON.parse(req.postData() || '[]'); for (const r of (Array.isArray(body) ? body : [body])) if (r && r.id) etat.m.set(r.id, { id: r.id, data: r.data }); } catch (_) {}
      return j([], 201);
    }
    const range = req.headers()['range'] || '';
    // La page par `Range` OU par l'adresse (`limit=`/`offset=`, lireTout du 5 déc.), comme PostgREST.
    const mr = /^(\d+)-(\d+)$/.exec(range);
    const off = (ps.find(([k]) => k === 'offset') || [])[1];
    const from = mr ? Number(mr[1]) : off != null ? Number(off) || 0 : 0;
    if ((mr || off != null) && from > 0 && from >= L.length) return route.fulfill({ status: 416, headers: { 'content-range': `*/${L.length}`, 'access-control-allow-origin': '*' }, body: '{}' });
    const sel = (ps.find(([k]) => k === 'select') || [])[1] || null;
    return j(L.slice(from, from + 1000).map((r) => (sel ? projette(r, sel) : r)));
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}

async function ouvrirFeuille(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=vintedaccounts`, { waitUntil: 'domcontentloaded' });
  // « Mes comptes » (brancher-vrm, 1er déc.) : une rangée par compte ; la carte « Gérer » vit dans la FICHE du compte.
  await pg.locator('[data-adist-compte="vinted:35"]').first().click({ timeout: 30000 });
  const carte = pg.locator('[data-compte-lie="vinted"][data-compte-id="35"]');
  await carte.waitFor({ timeout: 20000 });
  await carte.locator('[data-gerer-compte] > summary').click();
  await pg.locator('[data-tout-supprimer-ouvrir="35"]').click();
  await pg.locator('[data-tsc-etape="choix"]').waitFor({ timeout: 15000 });
}

async function main() {
  srv.listen(PORT);
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const T = `${vp.width}px ${sombre ? 'sombre' : 'clair'}`;
      const nomF = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      const etat = { m: new Map(fabriquer().map((r) => [r.id, r])), journal: [], comptes: [{ id: 1, vinted_user_id: '35', login: 'boutique_a', domain: 'www.vinted.fr', updated_at: ISO }, { id: 2, vinted_user_id: '352', login: 'boutique_b', domain: 'www.vinted.fr', updated_at: ISO }] };
      const avant352 = JSON.stringify([...etat.m.values()].filter((r) => /_352(_|$)/.test(r.id)));
      let pgD = null;   // la page, pour la capture d'un échec
      try {
        const { ctx, pg, errs } = await preparer(b, vp, sombre, etat); pgD = pg;
        await ouvrirFeuille(pg);
        const n = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-tsc-ligne]')].map((e) => [e.getAttribute('data-tsc-ligne'), e.getAttribute('data-tsc-n')])));
        dit(n.annonces === '95' && n.conversations === '40' && n.bordereaux === '1' && !('ventes' in n), `${T} étape 1 : les nombres LUS, la compta gardée par défaut`, JSON.stringify(n));
        const reste = await pg.evaluate(() => ['numeros', 'legal'].every((k) => document.querySelector(`[data-tsc-garde="${k}"]`)) && document.querySelector('[data-tsc-garder-compta]').getAttribute('data-tsc-garder-compta'));
        dit(reste === 'oui', `${T} étape 1 : « Gardé » nomme les N°, les déclarations et factures, la compta`);
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(CAP, `${nomF}-1-ce-qui-part.png`) });
        await pg.locator('[data-tsc-continuer]').click();
        await pg.locator('[data-tsc-etape="confirmer"]').waitFor({ timeout: 5000 });
        await pg.locator('[data-tsc-nom]').fill('Boutique B');
        const attend = await pg.locator('[data-tsc-supprimer]').getAttribute('data-tsc-supprimer');
        await pg.locator('[data-tsc-supprimer]').click({ force: true });   // il touche quand même : rien ne doit partir
        await pg.waitForTimeout(300);
        dit(attend === 'attend' && !etat.journal.some((l) => /^DELETE/.test(l)), `${T} étape 2 : un autre nom ⇒ le bouton attend, rien n'est effacé`);
        await pg.locator('[data-tsc-nom]').fill('boutique a ');
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(CAP, `${nomF}-2-confirmer.png`) });
        dit(await pg.locator('[data-tsc-supprimer]').getAttribute('data-tsc-supprimer') === 'pret', `${T} étape 2 : le nom tapé (casse et espaces ignorés) arme le bouton`);
        if (vp.width === 1512 && !sombre) etat.panneDelete = true;   // une fois : le DELETE refusé
        await pg.locator('[data-tsc-supprimer]').click();
        await pg.locator('[data-tsc-etape="fin"]').waitFor({ timeout: 20000 });
        if (etat.panneDelete) {
          const ok1 = await pg.locator('[data-tsc-etape="fin"]').getAttribute('data-tsc-ok');
          await pg.screenshot({ path: path.join(CAP, `${nomF}-3a-pas-tout.png`) });
          dit(ok1 === 'non' && await pg.locator('[data-tsc-reessayer]').count() === 1, `${T} DELETE refusé ⇒ « Pas tout supprimé » et « Réessayer », jamais « tout est supprimé »`);
          etat.panneDelete = false;
          await pg.locator('[data-tsc-reessayer]').click();
          await pg.locator('[data-tsc-etape="fin"][data-tsc-ok="oui"]').waitFor({ timeout: 20000 });
        }
        const fin = await pg.evaluate(() => { const e = document.querySelector('[data-tsc-etape="fin"]'); return { ok: e.getAttribute('data-tsc-ok'), r: e.getAttribute('data-tsc-restantes'), g: e.getAttribute('data-tsc-gardees') }; });
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(CAP, `${nomF}-3-fini.png`) });
        dit(fin.ok === 'oui' && fin.r === '0' && Number(fin.g) > 0, `${T} « Tout est supprimé », la compta gardée comptée`, JSON.stringify(fin));
        const siens = [...etat.m.keys()].filter((id) => /_35(_|$)/.test(id));
        dit(siens.every((id) => /^harvest_35_(orders_sold|orders_purchased|txn_)/.test(id)) && siens.length === 14, `${T} en base : seules ses ventes et achats restent`, siens.join(','));
        dit(JSON.stringify([...etat.m.values()].filter((r) => /_352(_|$)/.test(r.id))) === avant352, `${T} en base : « 352 » intact octet pour octet`);
        const noire = etat.m.get('vrm_blocked_accounts').data;
        const iExcl = etat.journal.findIndex((l) => /^POST/.test(l) && /app_data/.test(l)), iDel = etat.journal.findIndex((l) => /^DELETE .*app_data/.test(l));
        dit(noire.uids.includes('35') && iExcl >= 0 && iExcl < iDel, `${T} écarté (l'extension ne le reprend plus) AVANT le premier effacement`);
        dit(JSON.stringify(etat.m.get('main').data.vinted_used_numeros) === '["1","2"]', `${T} le pool de N° n'a pas bougé`);
        await pg.locator('[data-tsc-fermer]').click();
        // « Fermer » ramène sur « Mes comptes » (la fiche d'un compte écarté n'a plus rien) : sa rangée partie, l'autre là.
        await pg.locator('[data-adist-compte="vinted:352"]').first().waitFor({ timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(600);
        dit(await pg.locator('[data-adist-reglages="vinted:35"]').count() === 0, `${T} « Fermer » quitte la fiche du compte supprimé`);
        dit(await pg.locator('[data-adist-compte="vinted:35"]').count() === 0 && await pg.locator('[data-adist-compte="vinted:352"]').count() === 1, `${T} « Mes comptes » : sa rangée partie, l'autre reste`);
        await pg.screenshot({ path: path.join(CAP, `${nomF}-4-mes-comptes.png`) });
        dit(!errs.length, `${T} aucune erreur d'app`, errs[0]);
        await ctx.close();
      } catch (e) { try { if (pgD) await pgD.screenshot({ path: path.join(CAP, `${T.replace(/\s+/g, '-')}-echec.png`) }); } catch (_) {} dit(false, `${T} le parcours a pu s'exécuter`, String(e && e.message).split('\n')[0].slice(0, 160)); }
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ tout supprimer : ${ko} rouge(s).` : '\n✅ tout supprimer : deux temps, le nom tapé, seulement ce compte, la compta gardée');
  process.exit(ko ? 1 : 0);
}
main();
