// ── BANC : LA BOÎTE LEBONCOIN DANS MESSAGES (13 déc., extension 5.643)
// Julien : « les messages … tout capter bien sur Le Bon Coin ». Avant, Messages ne montrait que les
// conversations OUVERTES sur leboncoin.fr (`lbc_fil_*`). L'extension range maintenant la LISTE de la
// messagerie (`lbc_boite`) ; l'app la fond dans les fils (src/leboncoin/boiteLbc.js). Exige, à 390 px tactile
// et 1512 px, clair ET sombre :
//   · les conversations jamais ouvertes apparaissent (titre de l'annonce, aperçu, point « non lu ») ;
//   · un fil rangé prend le message plus récent de la boîte ; l'ordre est du plus récent au plus ancien ;
//   · une conversation pas encore lue s'ouvre sur son dernier message et « Ouvrir sur Leboncoin » (CE fil), jamais « — » ;
//   · boîte illisible ⇒ le fil rangé seul, tel quel ; « Tous » montre aussi la boîte ;
//   · aucun nom d'interlocuteur, aucun débordement, aucune erreur.
// Données INVENTÉES (dépôt public).
process.env.BANC_PROPRIETAIRE = process.env.BANC_PROPRIETAIRE || '1';   // (22 déc.) Leboncoin, Vestiaire, eBay « Bientôt » pour un client : ce banc juge ces sites, il joue le propriétaire (_porte-banc.cjs)
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
// (31 déc.) Leboncoin est caché à l'écran depuis le 30 déc. (Julien : « tu gardes tout dans le code ») : sa boîte se juge avec
// l'interrupteur vidé (_sites-rouverts.cjs) ; le dernier passage juge la version LIVRÉE, où elle ne se montre pas.
const LIVRE = path.join(__dirname, '..', '..', 'dist');
const ROUVERT = require('./_sites-rouverts.cjs').distRouvert(LIVRE);
let DIST = ROUVERT;
const PORT = Number(process.env.BANC_PORT || 4398);
const CAP = process.env.SHOTS || path.join(require('os').tmpdir(), 'vrm-bancs');
const auj = Date.now();
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);


const U1 = 'aaaa1111-0000-4000-8000-000000000001';
const OUVERTE = 'c0c0c0c0-1111-4222-8333-944455556666';
const NEUVE = 'd1d1d1d1-1111-4222-8333-944455556666';
const LUE = 'e2e2e2e2-1111-4222-8333-944455556666';
const iso = (h) => new Date(auj - h * 3600e3).toISOString();
// Données INVENTÉES, à la forme que range l'extension 5.643 (`lbc_boite.conversations`, lu par `select=c:data->conversations`).
const BOITE = {
  [OUVERTE]: { compte: U1, date: iso(0.5), apercu: 'Je peux passer ce soir ?', nonLu: true, titre: 'Air Max 90 blanches', annonce: '2345678901' },
  [NEUVE]: { compte: U1, date: iso(2), apercu: 'Bonjour, la veste est-elle encore dispo ?', nonLu: true, titre: 'Veste en jean', annonce: '2345678902' },
  [LUE]: { compte: U1, date: iso(30), apercu: 'Merci, bonne journée !', nonLu: false, titre: 'Lampe de bureau', annonce: '2345678903' },
};
async function ouvrir(b, vp, { sombre = false, boite = 'ok', onglet = 'leboncoin' } = {}) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/id=in\.\(lbc_listings/.test(u) && /select=id(&|$)/.test(u)) return j([{ id: 'lbc_accounts' }]);
    if (/id=eq\.lbc_messages/.test(u)) return j([{ compteurs: { [U1]: { unread: 2, at: iso(0.2) } }, comptes: { [U1]: { name: 'Magasinxb', pro: false, at: iso(0) } } }]);
    if (/id=eq\.lbc_accounts/.test(u)) return j([{ a: { ['lbc-account:' + U1]: { id: 'lbc-account:' + U1, name: 'Magasinxb', type: 'particulier', sessionAt: iso(0) } } }]);
    if (/id=eq\.lbc_boite/.test(u)) {
      if (boite === 'panne') return route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":"panne"}' });
      // La forme RÉELLE de la lecture : une projection, jamais `select=data`.
      if (!/select=c:data->conversations/.test(u)) return j([{ erreur: 'projection inattendue' }]);
      return j([{ c: BOITE }]);
    }
    if (/id=like\.lbc_fil_/.test(u)) return j([{ id: 'lbc_fil_' + OUVERTE, n: '2', da: iso(3), ap: 'Oui, toujours !', dm: 'true', compte: U1 }]);
    if (/id=eq\.lbc_fil_/.test(u)) { const id = /id=eq\.lbc_fil_([\w-]+)/.exec(u); return j(id && id[1] === OUVERTE ? [{ messages: [{ id: 'm1', t: 'Bonjour, dispo ?', deMoi: false, at: iso(4) }, { id: 'm2', t: 'Oui, toujours !', deMoi: true, at: iso(3) }], page: '/messages/id/' + OUVERTE }] : []); }
    if (/id=eq\.lbc_envoi/.test(u)) return j([]);
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=messages${onglet ? '&site=' + onglet : ''}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
// (v4) `?site=leboncoin` ouvre la liste unifiée de Messages : une rangée `data-fil="leboncoin:{compte}:{conv}"`, `data-nonlu`.
const lignes = (pg) => pg.evaluate(() => [...document.querySelectorAll('button[data-fil^="leboncoin:"]')].map((e) => ({ conv: String(e.getAttribute('data-fil')).split(':').pop(), t: e.innerText.replace(/\s+/g, ' '), point: e.getAttribute('data-nonlu') === '1' })));
const SEL_LIGNE = (c) => `button[data-fil^="leboncoin:"][data-fil$=":${c}"]`;

(async () => {
  let b;
  try {
    fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
    for (const sombre of [false, true]) for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 900 }]) {
      const L = `${vp.width} px ${sombre ? 'sombre' : 'clair'}`;
      console.log(`── ${L}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, { sombre });
      await pg.waitForSelector('button[data-fil^="leboncoin:"]', { timeout: 45000 }).catch(() => {});
      const l = await lignes(pg);
      const d = (c) => l.find((x) => x.conv === c);
      dit(l.length === 3, `${L} : les TROIS conversations de la boîte, dont deux jamais ouvertes`, JSON.stringify(l.map((x) => x.conv.slice(0, 4))));
      dit(l.map((x) => x.conv).join() === [OUVERTE, NEUVE, LUE].join(), `${L} : de la plus récente à la plus ancienne`);
      dit(d(NEUVE) && /Veste en jean/.test(d(NEUVE).t) && /la veste est-elle encore dispo/.test(d(NEUVE).t) && d(NEUVE).point, `${L} : une conversation jamais ouverte : titre de l'annonce, aperçu, point « non lu »`, d(NEUVE) && d(NEUVE).t);
      dit(d(OUVERTE) && /Je peux passer ce soir/.test(d(OUVERTE).t) && d(OUVERTE).point, `${L} : la conversation ouverte prend le message plus récent de la boîte`, d(OUVERTE) && d(OUVERTE).t);
      dit(d(LUE) && !d(LUE).point, `${L} : une conversation lue ne porte pas le point`);
      const noms = await pg.evaluate(() => document.body.innerText);
      dit(!/Inventé|partenaire/i.test(noms), `${L} : aucun nom d'interlocuteur (Leboncoin ne le donne pas, VRM n'en invente pas)`);
      await pg.screenshot({ path: path.join(CAP, `lbc-boite-liste-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false });
      await pg.click(SEL_LIGNE(NEUVE));
      // « charge » est l'état d'un INSTANT (le fil se lit) : on attend l'état rendu ensuite, sinon la mesure tombe sur « … »
      // selon la vitesse du poste (CI, 24 déc. : 1512 sombre lu en « charge »). Resté en « charge » 8 s ⇒ toujours rouge.
      await pg.waitForSelector('[data-lbc-fil-etat]:not([data-lbc-fil-etat="charge"])', { timeout: 8000 }).catch(() => {});
      const etat = await pg.evaluate(() => { const e = document.querySelector('[data-lbc-fil-etat]'); const o = document.querySelector('[data-lbc-boite-ouvrir]'); return e ? { etat: e.getAttribute('data-lbc-fil-etat'), t: e.innerText, lien: o ? o.getAttribute('href') : '', h: o ? o.getBoundingClientRect().height : 0 } : null; });
      dit(etat && etat.etat === 'boite' && /la veste est-elle encore dispo/.test(etat.t), `${L} : ouverte, elle montre son dernier message (celui de la liste), jamais « — »`, JSON.stringify(etat && { e: etat.etat, t: etat.t.slice(0, 80) }));
      dit(etat && etat.lien === 'https://www.leboncoin.fr/messages/id/' + NEUVE && etat.h >= 44, `${L} : « Ouvrir sur Leboncoin » mène à CE fil (44 px) — l'ouvrir fait lire le fil entier`, etat && etat.lien);
      await pg.screenshot({ path: path.join(CAP, `lbc-boite-fil-${vp.width}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: false });
      const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      dit(r.sw <= r.cw + 1, `${L} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
      dit(errs.length === 0, `${L} : aucune erreur d’app`, errs.join(' | ').slice(0, 160));
      await ctx.close();
    }
    {
      console.log('── 390 px — boîte illisible');
      const { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, { boite: 'panne' });
      await pg.waitForSelector('button[data-fil^="leboncoin:"]', { timeout: 45000 }).catch(() => {});
      const l = await lignes(pg);
      dit(l.length === 1 && l[0].conv === OUVERTE && /Oui, toujours/.test(l[0].t), 'boîte illisible : le fil rangé reste, tel quel (rien d\'inventé, rien de perdu)', JSON.stringify(l));
      dit(errs.length === 0, 'boîte illisible : aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    }
    {
      console.log('── 1512 px — Messages « Tous »');
      const { ctx, pg, errs } = await ouvrir(b, { width: 1512, height: 900 }, { onglet: '' });
      await pg.waitForFunction(() => document.body.innerText.includes('la veste est-elle encore dispo'), null, { timeout: 15000 }).catch(() => {});
      const t = await pg.evaluate(() => document.body.innerText);
      dit(/la veste est-elle encore dispo/.test(t) && /Je peux passer ce soir/.test(t), '« Tous » : les conversations de la boîte Leboncoin y sont aussi');
      await pg.screenshot({ path: path.join(CAP, 'lbc-boite-tous-1512.png'), fullPage: false });
      dit(errs.length === 0, '« Tous » : aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    }
    {
      console.log('── 390 et 1512 px — la version livrée : Leboncoin caché');
      DIST = LIVRE;
      for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 900 }]) {
        const { ctx, pg, errs } = await ouvrir(b, vp, {});
        await pg.waitForFunction(() => { const m = document.querySelector('.vrm-main'); return m && m.innerText.trim().length > 20; }, null, { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(4000);
        // (30 déc.) Un lien vers un site caché ramène à Ma journée (App.jsx `plateformeCachee(siteBientot)`), jamais à un écran de ce site.
        const v = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'), t = document.body.innerText, k = t.search(/leboncoin/i); return { ecran: m ? m.getAttribute('data-ecran') : '', n: m ? m.innerText.trim().length : 0, fils: document.querySelectorAll('button[data-fil^="leboncoin:"]').length, nomme: k < 0 ? '' : t.slice(Math.max(0, k - 60), k + 60) }; });
        dit(v.ecran === 'journee' && v.n > 20 && v.fils === 0, `${vp.width} px, version livrée : l’ancien lien « Messages · Leboncoin » ramène à Ma journée, aucune de ses conversations`, JSON.stringify(v));
        await pg.screenshot({ path: path.join(CAP, `lbc-boite-livre-${vp.width}.png`), fullPage: false });
        dit(errs.length === 0, `${vp.width} px, version livrée : aucune erreur d’app`, errs.join(' | ').slice(0, 160));
        await ctx.close();
      }
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ boîte Leboncoin : ${ko} rouge(s)` : '\n✅ boîte Leboncoin : tout est vert');
  process.exit(ko ? 1 : 0);
})();
