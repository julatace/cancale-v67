// Banc : VESTIAIRE — OÙ EN EST LA MESURE (4 octobre). Données INVENTÉES.
// Trois états, jamais deux : relevé (le chiffre des pages/appels, la date) ·
// jamais relevé (le geste) · lecture ratée (la phrase de panne). Et JAMAIS un
// chiffre d'affaires Vestiaire : rien n'est capté tant que la forme d'une vente
// n'a pas été vue.
//
// ⚠️ (29 nov., finitions-29) Remis sur l'app d'AUJOURD'HUI, avec la VRAIE forme des lectures (§6.3) :
//   · les lectures Vestiaire passent aussi par `id=in.(vc_ventes,vc_messages,vc_achats,…)` et `or=(…)` (sites présents), en
//     projection `data->…` / `meta->>…` — le banc d'avant ne servait que `id=eq.vc_*` : il sert maintenant chaque forme
//     (eq · in · or · like) avec ses projections ;
//   · un compte Vinted est relié (la base d'un vendeur) : sans lui, Achats et Messages montrent l'accueil « relier un compte » ;
//   · la MESURE vit dans l'écran Vestiaire (Annonces › pastille Vestiaire › « ⋯ » › « Tout l'écran Vestiaire ») ;
//   · les MESSAGES dans Messages › pastille Vestiaire ; les ACHATS dans Achats › pastille Vestiaire (`data-achats-site`) —
//     21 nov. (src/achats/AchatsSite.jsx) : un site « jamais lu » ne prend AUCUNE place dans Achats (son état se dit dans
//     Paramètres › Extension), une lecture RATÉE garde sa ligne (« pas su »).
//        BANC_PORT=… [SHOT=dossier] node scripts/bancs/vestiaire.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4345;
const SHOT = process.env.SHOT || '';
const auj = new Date();
const ilYa = (h) => new Date(auj.getTime() - h * 3600e3).toISOString();
const META = { vuAt: ilYa(2), ver: '5.154.0', nChemins: '23', nPages: '6', nSchemas: '9' };
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 180)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
// Projection PostgREST : `alias:data->champ`, `alias:meta->>champ`, `id`, `data`.
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
// Les lignes Vestiaire de l'état « lu ». « jamais » : aucune ligne ; « panne » : toute lecture qui les nomme répond 522.
const LIGNES_VC = {
  vc_recon: { ...META },
  vc_achats: { achats: { O42: { productId: '700001', nom: 'Nike Dunk Low', etat: 'shipped', date: '2026-10-25T08:00:00Z', montant: { valeur: 88, devise: 'EUR', cle: 'totalPrice' }, suivi: 'XW123456789FR', transporteur: 'Chronopost' } }, lecture: { at: ilYa(1) } },
  vc_messages: { compteur: { messages: 3, at: ilYa(0.5) }, conversations: { C1001: { productId: '900001', ref: '401', nonLu: true, date: '2026-10-27T09:00:00Z', apercu: 'Elle taille grand ?' }, C1002: { productId: '900009', ref: '', nonLu: false, date: '2026-10-26T09:00:00Z', apercu: 'Merci !' } }, page: 'https://fr.vestiairecollective.com/messages/' },
};
// Une annonce Vestiaire dans TOUS les états : elle fait exister la pastille Vestiaire d'Annonces (la porte de l'écran du site).
const LISTINGS_VC = { capturedAt: ilYa(0.3), complet: true, total: 1, liens: {}, items: { 71000009: { titre: 'Sac cabas cuir camel', prix: { valeur: 180, devise: 'EUR', cle: 'price' }, statut: 'ON_SALE', compte: 'compteVc', vuAt: ilYa(0.3) } } };

async function ouvrir(b, etat, vp) {
  const tel = vp.width < 700;
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', ...(tel ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  // (15 nov., rouges-connus) Depuis le 8 nov. un site n'est montré que s'il est CHOISI (« Mes plateformes »,
  // `vrm_plateformes_affichees`) ou relié par preuve : le vendeur a CHOISI Vestiaire, comme il le ferait.
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_plateformes_affichees', JSON.stringify({ sites: ['vinted', 'vestiaire'], at: 1 })); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  // Le compte Vinted relié a SES lectures (une annonce, ventes et achats lus, vides) : la base d'un vendeur des deux sites.
  const lu = { capturedAt: auj.toISOString() };
  const rows = [{ id: 'harvest_111_listings', data: { ...lu, payload: { items: [{ id: 9101, title: 'Nike Air Max 90 taille 42', price: { amount: '60', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false }] } } },
    { id: 'harvest_111_orders_sold', data: { ...lu, payload: { my_orders: [] } } }, { id: 'harvest_111_orders_purchased', data: { ...lu, payload: { my_orders: [] } } },
    { id: 'vc_listings', data: LISTINGS_VC }, { id: 'vc_session', data: { id: 'compteVc', at: ilYa(0.3), source: 'users/me', comptes: { compteVc: ilYa(0.3) } } },
    ...(etat === 'lu' ? Object.entries(LIGNES_VC).map(([id, data]) => ({ id, data })) : [])];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const h = { 'access-control-allow-origin': '*' };
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    // « panne » : les achats Vinted ne se lisent pas non plus (la carte « Impossible de charger ces données » d'Achats).
    if (etat === 'panne' && /vc_(recon|achats|messages)|orders_purchased|orders_\*/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', headers: h, body: '<html>522</html>' });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => projette(r, sel);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const ou = /[?&]or=\(([^&]*)\)/.exec(u);
    if (ou) { const t = ou[1].split(',').map((x) => x.trim()); return j(rows.filter((r) => t.some((c) => { const m = /^id\.(eq|like)\.(.+)$/.exec(c); if (!m) return false; return m[1] === 'eq' ? r.id === m[2] : new RegExp('^' + m[2].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$').test(r.id); })).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs, tel };
}
const vu = (pg, q) => pg.locator(q).filter({ visible: true }).first();
const toucher = async (pg, tel, q) => { const l = vu(pg, q); await l.waitFor({ timeout: 25000 }); if (tel) await l.tap(); else await l.click(); };
const pastille = async (pg, tel, ecran) => toucher(pg, tel, `[data-fp="${ecran}"] [data-fp-site="vestiaire"]`);
// Le filtre de plateforme n'existe qu'à partir de DEUX sites : s'il manque, la vue montre déjà tout (rien à choisir).
const pastilleSiLa = async (pg, tel, ecran) => { const l = vu(pg, `[data-fp="${ecran}"] [data-fp-site="vestiaire"]`); if (await l.waitFor({ timeout: 8000 }).then(() => true, () => false)) { if (tel) await l.tap(); else await l.click(); } };
// La page SANS la carte des achats : un montant d'achat n'est pas un chiffre d'affaires.
const texteSansAchats = (pg) => pg.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('[data-vc-achats], [data-achats-site]').forEach((e) => e.remove()); document.body.appendChild(c); c.style.position = 'absolute'; const t = c.innerText; c.remove(); return t; });

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
    for (const etat of ['lu', 'jamais', 'panne']) {
      console.log(`── ${etat}`);
      const { ctx, pg, errs, tel } = await ouvrir(b, etat, { width: 390, height: 844 });
      let page = '';
      // 1. LA MESURE — l'écran Vestiaire (Annonces › pastille › « ⋯ » › « Tout l'écran Vestiaire »).
      await essaie(`${etat} : la mesure`, async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-eg-ecran]', { timeout: 30000 });
        await pastille(pg, tel, 'annonces');
        await toucher(pg, tel, '[data-eg-actions]');
        await toucher(pg, tel, '[data-eg-avance]').catch(() => {}); await toucher(pg, tel, '[data-eg-ecran-site="vestiaire"]');
        await pg.waitForSelector('[data-vc-mesure]', { timeout: 15000 });
        const v = await pg.evaluate(() => { const e = document.querySelector('[data-vc-mesure]'); const n = e && e.querySelector('[data-vc-mesure-pages]'); return e ? { etat: e.getAttribute('data-vc-mesure'), t: e.innerText, pages: n ? n.getAttribute('data-vc-mesure-pages') : null, appels: n ? n.getAttribute('data-vc-mesure-appels') : null } : null; });
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `vestiaire-mesure-${etat}.png`), fullPage: true });
        page = await texteSansAchats(pg);
        // (28 oct.) Les chiffres de la mesure restent en ATTRIBUTS : à l'écran, la date du dernier passage seule.
        if (etat === 'lu') dit(v && v.etat === 'lu' && v.pages === '6' && v.appels === '23' && /il y a 2 h/.test(v.t) && !/appels|forme.? de réponse|apprend à lire/i.test(v.t), 'relevé : la date du dernier passage, les chiffres en attributs, aucun mot technique', v && v.t.slice(0, 160));
        if (etat === 'jamais') dit(v && v.etat === 'jamais' && /Vestiaire/.test(v.t), 'jamais relevé : le geste qui fait avancer', v && v.t.slice(0, 120));
        if (etat === 'panne') dit(v && v.etat === 'pas-su' && !/pages,/.test(v.t), 'lecture ratée : ni chiffre, ni « jamais »', v && v.t.slice(0, 120));
        dit(!/ne remontent pas encore|choisis-la ci-dessous/.test(page), 'aucune phrase périmée sur les ventes, ni de renvoi « ci-dessous » vers une liste qui est au-dessus');
      });
      // 2. LES MESSAGES — la boîte UNIQUE (src/ecrans/FilsTous.jsx : un fil par acheteur et par paire, tous sites, 10–28 nov. ;
      //    « Messages · Vestiaire » à part n'existe plus). Trois états, jamais « 0 » sur un « pas su » ; une conversation n'est
      //    reliée à une paire que par la RÉFÉRENCE VRM (§5), jamais devinée.
      await essaie(`${etat} : les messages`, async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-fils-tous]:not([data-fils-tous="charge"])', { timeout: 30000 });
        await pastilleSiLa(pg, tel, 'messages');
        await pg.waitForTimeout(1200);
        const m = await pg.evaluate(() => { const e = document.querySelector('[data-fils-tous]'); const vc = [...document.querySelectorAll('[data-fil-sites*="vestiaire"]')].filter((x) => x.getClientRects().length);
          return { sources: e.getAttribute('data-fils-sources') || '', pasLus: (document.querySelector('[data-fils-pas-lus]') || { getAttribute: () => '' }).getAttribute('data-fils-pas-lus'), t: e.innerText,
            fils: vc.map((x) => ({ num: x.getAttribute('data-fil-num') || '', nl: x.getAttribute('data-nonlu') || '' })) }; });
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `vestiaire-messages-${etat}.png`), fullPage: true });
        if (etat === 'lu') {
          dit(/vestiaire:lu/.test(m.sources) && m.fils.length === 2, 'messages : les deux conversations Vestiaire lues sont dans la boîte', JSON.stringify(m));
          dit(m.fils.some((f) => f.num === '401' && f.nl === '1') && m.fils.some((f) => f.num === ''), 'conversations : reliée par la référence VRM (N°401, non lue), sans référence ⇒ aucune paire devinée', JSON.stringify(m.fils));
        }
        if (etat === 'jamais') dit(/vestiaire:lu/.test(m.sources) && m.fils.length === 0 && !/\b0 message/.test(m.t), 'messages jamais relevés : aucune conversation inventée, aucun « 0 »', JSON.stringify(m.fils));
        if (etat === 'panne') dit(/vestiaire:passu/.test(m.sources) && /vestiaire/.test(m.pasLus) && m.fils.length === 0 && !/non lu/.test(m.t), 'messages illisibles : « pas pu lire Vestiaire » dit, aucun nombre', `${m.sources} · ${m.pasLus}`);
      });
      // 3. LES ACHATS — Achats › pastille Vestiaire (src/achats/AchatsSite.jsx).
      await essaie(`${etat} : les achats`, async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(3500);
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `vestiaire-achats-tous-${etat}.png`), fullPage: true });
        // (29 nov., finitions-29 — vu en capture) La carte d'une lecture ratée est une CARTE (rayon ≤ 24), jamais un ovale :
        // elle prenait le rayon d'un contrôle (999 px).
        if (etat === 'panne') { await pg.waitForSelector('.vrm-erreur-chargement, [data-v2-erreur]', { timeout: 15000 }).catch(() => {}); const ov = await pg.evaluate(() => [...document.querySelectorAll('.vrm-erreur-chargement, [data-v2-erreur]')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { rayon: parseFloat(getComputedStyle(e).borderTopLeftRadius), h: Math.round(r.height) }; }));
          dit(ov.length > 0 && ov.every((x) => x.rayon <= 24), 'la carte « Impossible de charger ces données » garde un rayon de carte (pas un ovale)', JSON.stringify(ov)); }
        await pastilleSiLa(pg, tel, 'achats');
        await pg.waitForTimeout(2500);
        const ac = await pg.evaluate(() => { const e = document.querySelector('[data-achats-site="vestiaire"]'); return e ? { vide: e.getAttribute('data-achats-site-vide') || '', t: e.innerText } : null; });
        if (SHOT) await pg.screenshot({ path: path.join(SHOT, `vestiaire-achats-${etat}.png`), fullPage: true });
        if (etat === 'lu') dit(ac && !ac.vide && /Nike Dunk Low/.test(ac.t) && /88/.test(ac.t), 'achats : l’article et son prix payé, sous « En route »', ac && ac.t.replace(/\s+/g, ' ').slice(0, 160));
        if (etat === 'jamais') dit(!ac, 'achats jamais lus : aucune place prise dans Achats (21 nov. : l’état se dit dans Paramètres › Extension)', ac && ac.t.slice(0, 120));
        if (etat === 'panne') dit(ac && ac.vide === 'passu' && !/Nike Dunk Low/.test(ac.t), 'achats illisibles : « pas su », aucune liste', ac && ac.t.slice(0, 120));
      });
      dit(!/Vestiaire[^\n]{0,40}\d+,\d{2}\s?€/.test(page) && !/chiffre d.affaires[^\n]{0,40}Vestiaire[^\n]{0,20}\d/i.test(page), 'aucun chiffre d’affaires Vestiaire n’est inventé');
      const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      dit(r.sw <= r.cw + 1, 'aucun débordement horizontal', `${r.sw} > ${r.cw}`);
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ Vestiaire : ${ko} rouge(s)` : '\n✅ Vestiaire : tout est vert');
  process.exit(ko ? 1 : 0);
})();
