// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA LOGIQUE DES ÉCRANS (19 déc. 2026, revue-logique)
//  Julien : « arrête de me faire des trucs comme ça, tu dois regarder toute l'application pour pas
//  qu'il y ait de bugs comme ça » (le même geste deux fois, un « 0 colis » au-dessus d'une carte de colis,
//  une rue en guise de nom de point relais, un site dans l'écran d'un autre). La revue à l'œil est
//  docs/audits/2026-12-19-revue-logique.md ; ce qui s'y AUTOMATISE est gardé ici, pour toujours.
//
//  PARTIE A — la règle (Node, sans navigateur)
//    A1  « Ventes de la semaine par site » (Aujourd'hui) : un site PAS LU vaut « — », jamais 0
//        (src/aujourdhui/parSite.js) ; l'écran passe par elle, et Branche lui donne ce qui manque.
//    A2  aucun libellé-bouche-trou dans le catalogue français (« Paire {n} », « Relais {n} », « Transporteur {n} »…).
//  PARTIE B — l'app RENDUE (dist/, base inventée : _base-messages-stock + un compte Leboncoin, eBay, Vestiaire)
//    B0  auto-contrôle : chaque règle ci-dessous est d'abord jouée sur une page FABRIQUÉE où chaque défaut est
//        posé une fois (et son contraire propre à côté) — une règle qui ne voit pas son défaut fait rougir l'audit.
//    B1  aucun libellé-bouche-trou visible (« Transporteur », « Relais 0 », « Paire 7 », « undefined »…) ;
//    B2  aucun « 0 » / « Aucun » en tête d'une liste NON vide de la même chose ;
//    B3  un écran filtré sur un site (Ventes, Messages) ne montre aucune ligne d'un AUTRE site ;
//    B4  le même geste (même libellé) n'est pas offert deux fois sur un écran, hors listes ;
//    B5  Aujourd'hui : la vente eBay de la semaine (montant pas lu dans cette base) compte : la case eBay ne dit pas « 0 ».
//  node scripts/audit-logique-ecrans.cjs          (dist/ requis : npm run build)
//  --mutation=parsite|placeholder|zero|scope|double  réaffaiblit UNE règle : l'audit doit passer au rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
const MUT = (/--mutation=(\w+)/.exec(process.argv.join(' ')) || [])[1] || '';
let ko = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) ko++; };
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── Les règles DOM (jouées dans la page) ─────────────────────────────────────
// Un seul texte source, sérialisé dans la page : les mutations l'affaiblissent ici.
const PLACEHOLDER = /^(Transporteur|Point relais|Relais|Paire|Article|Colis|Compte|Annonce|Vente|Acheteur)( (\d+|n°?\s?\d*))?$|^(undefined|null|NaN|\[object Object\]|Invalid Date|Lorem ipsum.*|TODO.*)$/i;
const PLACEHOLDER_SRC = MUT === 'placeholder' ? '^$a' : PLACEHOLDER.source;
function regles({ placeholder, mutation, siteVoulu }) {
  const RE_PH = new RegExp(placeholder, 'i');
  const vis = (el) => { if (!el || !el.isConnected || el.closest('[inert],[hidden],.vrm-sr-only,.sr-only,[aria-hidden="true"],input,textarea,select,option')) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2; };
  const txt = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const racine = document.querySelector('[role=dialog][aria-modal=true]') || document.querySelector('.vrm-main') || document.body;
  const out = { B1: [], B2: [], B3: [], B4: [] };
  // B1 : un élément dont TOUT le texte propre est un bouche-trou.
  for (const el of racine.querySelectorAll('*')) {
    if (!vis(el) || [...el.children].some((c) => txt(c))) continue;
    const t = txt(el); if (t && RE_PH.test(t)) out.B1.push(t);
  }
  // B2 : une tête « … 0 » / « 0 … » / « Aucun … » suivie (frère suivant, ou frère suivant du parent) d'une liste non vide.
  const LIGNES = 'li, [role=listitem], [role=row], .n-rangee, [data-ligne], [data-vente-cle], [data-annonce-cle], [data-colis-cle]';
  const lignesDans = (c) => c ? [...c.querySelectorAll(LIGNES)].concat(c.matches && c.matches(LIGNES) ? [c] : []).filter(vis).length : 0;
  const MOT = '(colis|ventes?|annonces?|achats?|messages?|articles?|retraits?|bordereaux?|offres?|items?|sales?|listings?|parcels?|orders?)';
  const ZERO = new RegExp(`^(0\\s+${MOT}|aucune?\\s+${MOT}|no\\s+${MOT})\\b|(^|\\s)${MOT}\\s*[·:]\\s*0$|^.{0,30}\\s[·:]\\s*0$`, 'i');
  for (const el of racine.querySelectorAll('h1,h2,h3,h4,p,span,b,strong,div,header,[role=heading]')) {
    if (!vis(el) || el.children.length > 3) continue;
    const t = txt(el); if (!t || t.length > 40 || !ZERO.test(t)) continue;
    if (el.closest(LIGNES) || el.closest('button,[role=tab],nav,.vrm-mobile-nav')) continue;
    // la liste qui SUIT la tête : ses deux frères suivants ; une tête seule dans son bloc (aucun frère après) : le bloc suivant.
    const voisins = el.nextElementSibling ? [el.nextElementSibling, el.nextElementSibling.nextElementSibling] : [el.parentElement && el.parentElement.nextElementSibling];
    if (mutation !== 'zero' && voisins.some((v) => lignesDans(v) > 0)) out.B2.push(t);
  }
  // B3 : écran filtré sur `siteVoulu` : une LIGNE qui porte le logo (data-site) d'un autre site.
  if (siteVoulu) {
    for (const l of racine.querySelectorAll(LIGNES)) {
      if (!vis(l) || l.closest('nav,[role=tablist],.vrm-mobile-nav')) continue;
      const autres = [...l.querySelectorAll('[data-site]')].filter(vis).map((x) => x.getAttribute('data-site')).filter((s) => s && s !== siteVoulu && /^(vinted|leboncoin|ebay|vestiaire)$/.test(s));
      if (mutation !== 'scope' && autres.length) out.B3.push(autres[0] + ' dans « ' + txt(l).slice(0, 50) + ' »');
    }
  }
  // B4 : le même geste deux fois (même libellé, hors listes, hors barre du bas et hors « Pourquoi ? »).
  const vus = new Map();
  for (const b of racine.querySelectorAll('button, a[href], [role=button]')) {
    if (!vis(b) || b.closest(LIGNES) || b.closest('nav,.vrm-mobile-nav,[role=tablist]')) continue;
    const t = txt(b) || (b.getAttribute('aria-label') || '').trim();
    if (!t || t.split(' ').length < 2 || /^(pourquoi|why|voir|see|fermer|close|retour|back|modifier|edit)\b/i.test(t)) continue;
    const k = t.toLowerCase(); vus.set(k, (vus.get(k) || 0) + 1);
  }
  for (const [k, n] of vus) if (n > 1 && mutation !== 'double') out.B4.push(k + ' ×' + n);
  return out;
}

// La page fabriquée de l'auto-contrôle (B0) : chaque défaut UNE fois, et son contraire propre.
const PAGE_TEST = `<!doctype html><meta charset=utf-8><div class="vrm-main">
  <section id=d1><span class=transp>Transporteur</span> <span>Transporteur inconnu</span> <b>Relais 0</b> <i>Paire 7</i></section>
  <section id=d2><h3>À envoyer · 0</h3><ul><li>Nike Air · 42 · 50 €</li></ul>
    <h3>À retirer · 0</h3><p>Rien à retirer.</p></section>
  <section id=d3><ul><li data-x=1><span data-site="vinted">V</span> Vente Vinted</li><li><span data-site="ebay">e</span> Vente eBay</li></ul></section>
  <section id=d4><button>Créer un groupe</button><button>Créer un groupe</button><button>Pourquoi ?</button><button>Pourquoi ?</button>
    <ul><li><button>Ouvrir la vente</button></li><li><button>Ouvrir la vente</button></li></ul></section></div>`;

(async () => {
  console.log('A — la règle');
  const { ventesParSite } = await import(path.join(RACINE, 'src/aujourdhui/parSite.js'));
  const sem = [{ site: 'Vinted', n: 13 }, { site: 'Leboncoin', n: 2 }];
  const cases = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
  const f = MUT === 'parsite' ? ({ cases: c, semaine: s }) => c.map((cle) => { const site = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' }[cle]; return { cle, site, n: (s || []).filter((r) => r.site === site && r.n != null).reduce((t, r) => t + r.n, 0) }; }) : ventesParSite;
  const r1 = Object.fromEntries(f({ cases, semaine: sem, manque: ['eBay', 'Vestiaire'] }).map((x) => [x.cle, x.n]));
  ok(r1.vinted === 13 && r1.leboncoin === 2, 'A1 les sites lus gardent leur nombre (Vinted 13, Leboncoin 2)');
  ok(r1.ebay === null && r1.vestiaire === null, `A1 eBay et Vestiaire PAS LUS ⇒ « — » (null), jamais 0 (lu : eBay ${r1.ebay}, Vestiaire ${r1.vestiaire})`);
  const r2 = Object.fromEntries(f({ cases, semaine: sem, manque: [] }).map((x) => [x.cle, x.n]));
  ok(r2.ebay === 0, 'A1 eBay LU sans vente ⇒ 0 (un vrai zéro reste un zéro)');
  const r3 = Object.fromEntries(f({ cases, semaine: [{ site: 'Vinted', n: 4 }, { site: 'Vinted', n: null }], manque: [] }).map((x) => [x.cle, x.n]));
  ok(r3.vinted === null, 'A1 un compte Vinted au nombre pas su ⇒ la case Vinted dit « — » (jamais la somme des seuls connus)');
  const r4 = Object.fromEntries(f({ cases, semaine: sem, manque: ['vendeur_2'] }).map((x) => [x.cle, x.n]));
  ok(r4.vinted === null && r4.leboncoin === 2, 'A1 un compte Vinted pas lu (son login dans « manque ») ⇒ Vinted « — », Leboncoin intact');
  const r5 = Object.fromEntries(f({ cases, semaine: sem, manque: [], sansMontant: ['eBay', 'Vestiaire', 'Vinted'] }).map((x) => [x.cle, x.n]));
  ok(r5.ebay === 1 && r5.vestiaire === 1 && r5.vinted === 14, `A1 une vente de la semaine SANS montant lu compte dans le nombre de son site (eBay ${r5.ebay}, Vestiaire ${r5.vestiaire}, Vinted ${r5.vinted})`);
  const v4 = sansCommentaires(lire('src/natif/ecrans/AujourdhuiV4Plus.jsx'));
  ok(/ventesParSite\(/.test(v4) && !/\.filter\(\(r\) => r && r\.site === site && r\.n != null\)/.test(v4), 'A1 Aujourd’hui passe par ventesParSite (plus de somme des seuls nombres connus)');
  { const br = sansCommentaires(lire('src/aujourdhui/Branche.jsx')); ok(/comptes\.manque\s*=/.test(br) && /comptes\.sansMontant\s*=/.test(br) && /sansMontant:\s*comptes/.test(v4), 'A1 Branche donne à la case ce qui n’est pas lu et les ventes sans montant (comptes.manque, comptes.sansMontant)'); }
  // A2 : le catalogue français.
  const dossier = path.join(RACINE, 'src/i18n/langues/fr');
  const trous = [];
  // Exceptions TRANCHÉES (une ligne d'un lot qu'on numérote parce qu'il n'a pas de nom) : à revoir avec Julien (docs/audits/2026-12-19-revue-logique.md).
  // (24 déc., train app 7) + les colis d'UNE commande eBay en plusieurs colis (ecomp.colis.n) et les groupes de photos d'un lot en vrac
  // pas encore reconnus (se.vrac.articleN) : des lignes d'un lot, sans nom à elles.
  const PERMIS = new Set(['lotachat.article', 'atv.article', 'presentation.compte', 'ecomp.colis.n', 'se.vrac.articleN']);
  const RE_TROU = MUT === 'placeholder' ? /^$a/g
    : /"([\w.-]+)":\s*"((?:Paire|Relais|Point relais|Transporteur|Article|Colis|Compte|Annonce|Vente|Acheteur|Item|Pair|Parcel) \{(?:n|i|k|rang|index|num|idx)\})"/g;
  const trousDe = (t) => [...t.matchAll(RE_TROU)].filter((m) => !PERMIS.has(m[1])).map((m) => m[1] + ' = « ' + m[2] + ' »');
  ok(trousDe('  "test.paire": "Paire {n}",\n  "test.ok": "Paire vendue",').length === 1, 'A2 auto-contrôle : « Paire {n} » est vu, « Paire vendue » laissé');
  for (const fic of fs.readdirSync(dossier).filter((x) => x.endsWith('.js'))) for (const x of trousDe(fs.readFileSync(path.join(dossier, fic), 'utf8'))) trous.push(fic + ' ' + x);
  ok(!trous.length, 'A2 aucun bouche-trou dans le catalogue français' + (trous.length ? ' : ' + trous.slice(0, 6).join(' ; ') : ''));

  console.log('B — l’app rendue');
  const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('  ✗ dist/ absent : npm run build (la partie rendue n’est PAS jugée)'); process.exit(1); }
  process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
  const P = require('./bancs/design-passe.cjs');
  const B = require('./bancs/_base-messages-stock.cjs');
  const { chromium } = P;
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  try {
    // B0 : l'auto-contrôle.
    {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
      await pg.setContent(PAGE_TEST);
      const r = await pg.evaluate(regles, { placeholder: PLACEHOLDER_SRC, mutation: MUT, siteVoulu: 'vinted' });
      ok(['Transporteur', 'Relais 0', 'Paire 7'].every((x) => r.B1.includes(x)) && !r.B1.includes('Transporteur inconnu'), 'B0 B1 voit « Transporteur », « Relais 0 », « Paire 7 » et laisse « Transporteur inconnu » — ' + JSON.stringify(r.B1));
      ok(r.B2.length === 1 && /envoyer/.test(r.B2[0]), 'B0 B2 voit « À envoyer · 0 » au-dessus d’une liste non vide, laisse « À retirer · 0 » sans liste — ' + JSON.stringify(r.B2));
      ok(r.B3.length === 1 && /^ebay/.test(r.B3[0]), 'B0 B3 voit la ligne eBay dans un écran filtré sur Vinted — ' + JSON.stringify(r.B3));
      ok(r.B4.length === 1 && /créer un groupe/.test(r.B4[0]), 'B0 B4 voit « Créer un groupe » deux fois, laisse « Pourquoi ? » et les gestes des lignes — ' + JSON.stringify(r.B4));
      await ctx.close();
    }
    // La base : inventée (le dépôt est public), au volume, + un compte de chaque autre site.
    const b = B.baseVolume();
    const h = (x) => new Date(Date.now() - x * 3600000).toISOString();
    // (20 déc., suite-trains) « De la semaine » : 70 h, sauf si la semaine (lundi 0 h, Paris) a commencé depuis moins longtemps —
    // le lundi matin la vente tombait la semaine d'AVANT et B5 rougissait selon l'heure du lancement.
    const dansLaSemaine = (x) => { const p = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })); const depuis = ((p.getDay() + 6) % 7) * 24 + p.getHours() + p.getMinutes() / 60; return Math.min(x, Math.max(depuis / 2, 0.005)); };
    const LBC = 'lbc-account:91000001';
    b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: h(48) };
    b.rows.push(
      { id: 'lbc_accounts', data: { accounts: { [LBC]: { id: LBC, name: 'atelier_lbc_demo', type: 'particulier', seenAt: h(0.2), sessionAt: h(0.2), source: 'session:messagerie' } } } },
      { id: 'lbc_ventes', data: { ventes: { 'lbc-tx-1': { txId: 'lbc-tx-1', itemId: 900001, isSeller: true, title: 'Nike Air Max 90 blanche taille 42', price: 7000, dateVente: h(dansLaSemaine(30)), stepStatus: 'done', at: h(2) } } } },
      { id: 'ebay_comptes', data: { comptes: [{ cle: '', pseudo: 'boutique_ebay_demo', principal: true }] } },
      { id: 'ebay_orders', data: { capturedAt: h(0.5), orders: [{ orderId: '11-0001', creationDate: h(dansLaSemaine(70)), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', pricingSummary: { total: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.40', currency: 'EUR' }, totalDueSeller: { value: '80.00', currency: 'EUR' }, lineItems: [{ title: 'Converse Chuck 70 blanc taille 41', sku: 'VRM-1212', legacyItemId: '1234567', quantity: 1 }] }] } },
      { id: 'vc_session', data: { id: 'compteVc', at: h(0.3), source: 'users/me', comptes: { compteVc: h(0.3) } } },
    );
    const ECRANS = [
      ['journee', '/?tab=journee', ''], ['ventes·leboncoin', '/?tab=ventes&site=leboncoin', 'leboncoin'], ['ventes·ebay', '/?tab=ventes&site=ebay', 'ebay'],
      // Vinted n'a pas de vue de site : le filtre se pose comme LUI le pose, en touchant la puce du site (FiltrePlateformes).
      ['ventes·vinted', '/?tab=ventes', 'vinted', 'vinted'], ['messages', '/?tab=messages', ''], ['annonces', '/?tab=annonces', ''],
      ['menu', '/?tab=menu', ''], ['comptes', '/?tab=vintedaccounts', ''], ['communaute', '/?tab=communaute', ''],
    ];
    for (const [nom, url, site, puce] of ECRANS) {
      if (process.env.ECRANS && !new RegExp(process.env.ECRANS).test(nom)) continue;
      let o;
      for (let essai = 1; essai <= 2; essai++) try {
        if (o) { await o.ctx.close().catch(() => {}); o = null; }
        o = await P.ouvrir(nav, { W: 390, sombre: true, b, url, api: B.apiVolume });
        await P.pret(o.pg);
        await o.pg.waitForFunction(() => ![...document.querySelectorAll('[class*=squelette],[class*=skeleton],[data-squelette]')].some((e) => e.getClientRects().length), null, { timeout: 20000 }).catch(() => {});
        await o.pg.waitForTimeout(1500);
        if (puce) {
          // (19 déc., onglets-sites §1.6) Au téléphone les puces des sites sont FUSIONNÉES en une puce (« Tous ⌄ ») en tête des
          // statuts : le site se choisit dans SA feuille (mêmes repères `data-fp-site`), comme LUI le fait ; la feuille refermée.
          let t = await o.pg.waitForSelector(`button[data-fp-site="${puce}"], [data-fsc-fusion]`, { timeout: 15000 }).catch(() => null);
          let feuille = false;
          if (t && await t.evaluate((e) => e.hasAttribute('data-fsc-fusion'))) {
            await t.click().catch(() => {}); feuille = true;
            t = await o.pg.waitForSelector(`[data-fsc-feuille="sites"] [data-fp-site="${puce}"]`, { timeout: 8000 }).catch(() => null);
          }
          ok(!!t, `${nom} : la puce « ${puce} » du filtre de sites est là${feuille ? ' (feuille de la puce fusionnée)' : ''}`);
          if (t) { await t.click().catch(() => {}); await o.pg.waitForTimeout(1800); }
          if (feuille) { await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForFunction(() => !document.querySelector('[data-fsc-feuille="sites"]') || !document.querySelector('[data-fsc-feuille="sites"]').getClientRects().length, null, { timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(600); }
        }
        const r = await o.pg.evaluate(regles, { placeholder: PLACEHOLDER_SRC, mutation: MUT, siteVoulu: site });
        ok(!r.B1.length, `B1 ${nom} : aucun bouche-trou visible${r.B1.length ? ' — ' + JSON.stringify(r.B1.slice(0, 5)) : ''}`);
        ok(!r.B2.length, `B2 ${nom} : aucun « 0 » au-dessus d’une liste non vide${r.B2.length ? ' — ' + JSON.stringify(r.B2.slice(0, 5)) : ''}`);
        if (site) ok(!r.B3.length, `B3 ${nom} : aucune ligne d’un autre site${r.B3.length ? ' — ' + JSON.stringify(r.B3.slice(0, 5)) : ''}`);
        ok(!r.B4.length, `B4 ${nom} : aucun geste offert deux fois${r.B4.length ? ' — ' + JSON.stringify(r.B4.slice(0, 5)) : ''}`);
        if (nom === 'journee') {
          await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
          await o.pg.waitForSelector('[data-v4-sites]', { timeout: 15000 }).catch(() => {});
          const s = await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); return e ? e.getAttribute('data-v4-sites') : null; });
          const m = Object.fromEntries(String(s || '').split(',').filter(Boolean).map((x) => x.split(':')));
          ok(s != null && m.ebay !== '0', `B5 Aujourd’hui : la vente eBay de la semaine compte (case eBay ≠ « 0 » ; cases : ${s})`);
        }
        break;
      } catch (e) { if (essai === 2 || !/crash|closed/i.test(String(e.message))) { ok(false, `${nom} : l’écran n’a pas pu être jugé — ${String(e.message || e).slice(0, 140)}`); break; } }
      if (o) await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\n✅ la logique des écrans tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
