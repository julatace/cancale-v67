require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « coutures-sites-bientot » (29 déc.) — Julien : « tu regardes absolument toutes les coutures : la vente eBay qui renvoyait sur
//  Vinted, ce n'est pas possible ». Ici : Leboncoin et Vestiaire « Bientôt », et le site porté par chaque vente, annonce, colis, message.
//  Base INVENTÉE (`_base-quatre-sites-17dec.cjs` : une vente Leboncoin 47 €, une vente Vestiaire 203,23 €, deux commandes eBay, des ventes
//  Vinted), le paquet construit (`BANC_DIST=`), aucune donnée réelle.
//    C · un CLIENT (le serveur dit « pas propriétaire », ouvertes : Vinted, eBay) — sur chaque écran (Ma journée, Ventes, Annonces, Achats,
//        Colis, Stock, Argent, Messages, Menu) :
//        C1 aucun élément VISIBLE et touchable ne porte Leboncoin ou Vestiaire (data-* = le site), hors des marques « Bientôt » ;
//        C2 aucun montant des ventes Leboncoin / Vestiaire n'est écrit (47,00 · 203,23), ni compté dans un nombre de ventes ;
//        C3 un lien direct vers un site fermé (espace, plateforme, Ventes filtrées) ouvre « Arrive bientôt », jamais ses données ;
//        C4 son vendu du MOIS (Aujourd'hui `data-pil-brut-mois`, Argent `data-fu-vendu-mois`) = celui du propriétaire moins les ventes
//           Leboncoin et Vestiaire du mois — le chiffre suit la liste, aucune vente d'un site fermé comptée ;
//        C5 la loupe (« inventée », le mot de chaque titre) ne trouve rien d'un site fermé ;
//    O · le PROPRIÉTAIRE (les quatre ouverts) :
//        O1 Ventes · Toutes porte la vente Leboncoin ET la vente Vestiaire ;
//        O2 chaque rangée : le site de SA clé (`site:n°`) = son data-toutes-vente = son logo — jamais le logo d'un autre site ;
//        O3 toucher la vente Leboncoin ouvre SA fiche (Leboncoin), toucher la Vestiaire la sienne ; jamais un autre site ;
//        O4 sa loupe trouve ses ventes Leboncoin, sous le logo de Leboncoin.
//    E · aucune erreur de page.
//  `SHOTS=dossier` garde les captures ; `LARGEURS=390,1512` (390 tactile sombre, 1512 clair) ; `BANC_URL=` un serveur de développement
//  (`npx vite --port 5297`) quand la compilation ne passe pas ; chaque phase a sa page neuve (machine chargée).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const Q = require('./_base-quatre-sites-17dec.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4797;
const URL_BANC = process.env.BANC_URL || '';   // un serveur de développement (quand la compilation ne passe pas : machine chargée)
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-coutures-sites-bientot');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 900) : '')); } return c; };
const PHASES = (process.env.PHASES || '').split(',').filter(Boolean);   // ex. PHASES='client · Toutes,propriétaire · loupe'
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = (process.env.ECRANS || 'journee,ventes,annonces,achats,colis,garage,compta,messages,menu').split(',');
const FERMES = ['leboncoin', 'vestiaire'];
// (31 déc.) DÉCISION DU 30 DÉC. (src/plateformesVisibles.js) : une plateforme CACHÉE n'a plus une rangée nommée, propriétaire compris, et rien ne
// sort d'un total. La liste est LUE dans la source : la rouvrir remet les contrôles O1 à O4 et C4 d'avant.
const CACHEES = (/const PLATEFORMES_BIENTOT = Object\.freeze\(\[([^\]]*)\]\)/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'plateformesVisibles.js'), 'utf8')) || [, ''])[1].split(',').map((x) => x.replace(/['\s]/g, '')).filter(Boolean);
const cachee = (x) => CACHEES.includes(x);

const ABO_CLIENT = { ok: true, acces: true, statut: 'active', configure: true, proprietaire: false, ouvertes: ['vinted', 'ebay'] };
const ABO_PROPRIO = { ok: true, acces: true, statut: 'active', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };

async function ouvrir(nav, W, sombre, abo, url) {
  const T = W < 600 ? { vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre } : { vp: { width: 1512, height: 950 }, sombre };
  const rows = Q.lignes('complet');
  const { ctx, pg, errs } = await Q.page(nav, T, rows, { main: JSON.parse(JSON.stringify(Q.MAIN0)) });
  // Playwright prend la DERNIÈRE route enregistrée en premier : la réponse du serveur pour CE compte (client ou propriétaire).
  await pg.route('**/api/**', (r) => { const u = r.request().url();
    // `BANC_URL` (un serveur de développement) : ses modules (/api/_lib/….js, /src/…) passent tels quels.
    if (URL_BANC && (/\.m?jsx?(\?|$)/.test(u) || /[?&]import\b/.test(u))) return r.continue();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) });
    if (/mode=proprietaire/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: abo.proprietaire === true }) });
    return r.fallback(); });
  await pg.goto(`${URL_BANC || `http://localhost:${PORT}`}${url}`, { waitUntil: 'domcontentloaded', timeout: URL_BANC ? 180000 : 30000 });
  await pg.waitForSelector('.vrm-main', { timeout: URL_BANC ? 240000 : 60000 }).catch(() => {});
  await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(4500 * LENT);
  return { ctx, pg, errs };
}
// « Toutes » des ventes : la liste, ouverte par SA case quand l'écran s'ouvre sur « À expédier ».
async function ouvrirToutes(pg) {
  await aller(pg, '?tab=ventes&sub=toutes');
  await pg.waitForSelector('[data-vq-case], [data-vt-rang]', { timeout: 60000 }).catch(() => {});
  if (await pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].some((x) => x.getClientRects().length))) return;
  for (const sel of ['[data-vq-case="toutes"]', '[data-vn-toutes-ouvrir]', '[data-colis-onglet-choix="toutes"]']) {
    const l = pg.locator(sel).filter({ visible: true }).first();
    if (await l.count()) { await l.click({ timeout: 6000 }).catch(() => {}); await pg.waitForSelector('[data-vt-rang]', { timeout: 45000 }).catch(() => {}); await pg.waitForTimeout(1500); return; }
  }
}
// La loupe : ouverte, « inventée » tapé (le mot de chaque titre de la base), les sites des résultats (data-recherche-logo).
async function chercher(pg) {
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir'))); await pg.waitForTimeout(1500);
  await pg.keyboard.type('inventée', { delay: 40 }); await pg.waitForTimeout(3500);
  return pg.evaluate(() => [...document.querySelectorAll('[data-recherche-logo]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-recherche-logo')));
}
const LENT = URL_BANC ? 3 : 1;   // un serveur de développement compile chaque écran au premier passage
const aller = async (pg, q) => { await pg.evaluate((t) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: t })); } catch (_) {} }, q); await pg.waitForTimeout(3200 * LENT); };

// Tout ce qui est VISIBLE et porte un site fermé : un attribut data-* égal au site (ou « site:… »), hors des marques « Bientôt ».
function fuites(fermes) {
  const RE = new RegExp('^(' + fermes.map((s) => s + '|' + (s === 'leboncoin' ? 'lbc' : 'vc')).join('|') + ')(:.*)?$', 'i');
  const vis = (el) => { if (el.closest('[inert], [aria-hidden="true"] [aria-hidden="true"], .vrm-sr-only, .sr-only')) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; return r.bottom > -2000 && r.top < 20000; };
  const BIENTOT = '[data-plateforme-bientot], [data-menu-bientot], [data-site-floute], [data-cxt-etat="bientot"], [data-ms-bientot], [data-bientot], [data-etat="bientot"]';
  const out = [];
  for (const el of document.querySelectorAll('.vrm-app-shell *, body > div *')) {
    let hit = null;
    for (const a of el.attributes) { if (!/^data-/.test(a.name)) continue; if (RE.test(String(a.value).trim())) { hit = a.name + '=' + a.value; break; } }
    if (!hit || !vis(el)) continue;
    if (el.closest(BIENTOT)) continue;
    if (/^data-v2-vente=Leboncoin:/.test(hit) && !el.querySelector('[data-marque-site], [data-site]') && !/leboncoin|vestiaire/i.test((el.getAttribute('aria-label') || '') + el.textContent)) continue;   // sa vente lue, que rien ne nomme
    const tap = el.closest('button, a[href], [role="button"], [role="tab"], [onclick], [tabindex="0"]');
    out.push({ hit, tag: el.tagName.toLowerCase(), cls: String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || '').slice(0, 60), tap: !!tap, txt: (el.textContent || '').trim().slice(0, 50) });
    if (out.length > 40) break;
  }
  return out;
}
// Les montants des ventes des sites fermés, écrits quelque part de VISIBLE.
// Les chiffres « vendu » publiés en data-* (centimes) sur l'écran : Aujourd'hui (jour, semaine, mois) et Argent.
const chiffres = () => { const o = {}; for (const k of ['data-v2-jour-vendu', 'data-v4-vendu', 'data-v4-ventes', 'data-pil-vendu', 'data-pil-brut-mois', 'data-fu-vendu-mois']) {
  const e = [...document.querySelectorAll('[' + k + ']')].find((x) => x.getClientRects().length && x.getAttribute(k) !== ''); if (e) o[k] = e.getAttribute(k); } return o; };
// (31 déc.) Une plateforme cachée garde ses ventes dans les totaux ET dans les dernières ventes d'Aujourd'hui, SANS nom ni logo : la case de la
// vente Leboncoin lue est ôtée du compte seulement si rien ne la nomme (`caseMuette`) ; ailleurs sur la page, son montant reste une fuite.
const montantsFermes = () => { const muettes = [...document.querySelectorAll('[data-v2-vente^="Leboncoin:"]')].filter((c) => !c.querySelector('[data-marque-site], [data-site]') && !/leboncoin|vestiaire/i.test((c.getAttribute('aria-label') || '') + c.textContent));
  const n = (t, m) => t.split(m).length - 1, page = document.body.innerText || '';
  // Le prix de la case est dans la case (ordinateur) ou dans le pied de la rangée de photos (téléphone, même rang).
  const pieds = muettes.map((c) => { const b = c.closest('[data-v3-photos]'); if (!b) return c.innerText || ''; const p = b.parentElement ? (b.parentElement.innerText || '') : ''; return p.includes('47,00') ? '47,00 €' : ''; });
  return ['47,00', '203,23', '47 €', '47,00 €'].filter((m) => n(page, m) > pieds.reduce((a, t) => a + n(t, m), 0)); };

(async () => {
  const srv = URL_BANC ? { close() {} } : Q.serveur(DIST, PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage', '--js-flags=--max-old-space-size=3072', '--renderer-process-limit=2'] });
  // Chaque PHASE dans son propre contexte (une page neuve) : la machine est chargée, une page qui a tout parcouru finissait par tomber.
  const phase = async (nom, W, sombre, abo, url, fn) => {
    if (PHASES.length && !PHASES.some((x) => nom.includes(x))) return;
    let o = null;
    console.log('  · ' + nom);
    try { o = await ouvrir(nav, W, sombre, abo, url); await fn(o.pg); dit(!o.errs.length, `E ${nom} : aucune erreur de page`, o.errs); }
    catch (e) { dit(false, `${nom} s’est déroulé`, String(e && e.message || e).slice(0, 300)); }
    if (o) await o.ctx.close().catch(() => {});
  };
  for (const W of LARGEURS) {
    const FIG = {};
    const sombre = W < 600;   // 390 tactile sombre, 1512 clair
    const t = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
    // ── C : le client ─────────────────────────────────────────────────────────────────────────────────────────────────────
    await phase(`${t} client · écrans`, W, sombre, ABO_CLIENT, '/?tab=journee', async (pg) => {
      for (const e of ECRANS) {
        await aller(pg, '?tab=' + e);
        const f = await pg.evaluate(fuites, FERMES);
        dit(!f.some((x) => x.tap), `C1 ${t} ${e} : aucun élément touchable ne porte Leboncoin/Vestiaire`, f.filter((x) => x.tap));
        dit(!f.length, `C1 ${t} ${e} : aucun élément visible ne porte Leboncoin/Vestiaire`, f);
        const m = await pg.evaluate(montantsFermes);
        dit(!m.length, `C2 ${t} ${e} : aucun montant d'une vente Leboncoin/Vestiaire`, m);
        await pg.screenshot({ path: path.join(SHOTS, `client-${e}-${W}.png`) });
      }
      // Aujourd'hui une seconde fois, toutes les lectures arrivées (la case d'une vente Leboncoin arrivait après la première mesure).
      await aller(pg, '?tab=journee'); await pg.waitForTimeout(2500);
      const f = await pg.evaluate(fuites, FERMES); const m = await pg.evaluate(montantsFermes);
      dit(!f.length && !m.length, `C1 ${t} journee (lectures arrivées) : aucune case ni montant Leboncoin/Vestiaire`, { fuites: f, montants: m });
      await pg.screenshot({ path: path.join(SHOTS, `client-journee-fin-${W}.png`) });
      FIG.client = await pg.evaluate(chiffres);
    });
    await phase(`${t} client · Argent`, W, sombre, ABO_CLIENT, '/?tab=compta', async (pg) => { await pg.waitForTimeout(2500); FIG.clientArgent = await pg.evaluate(chiffres); });
    await phase(`${t} client · Toutes et liens`, W, sombre, ABO_CLIENT, '/?tab=ventes', async (pg) => {
      // Ventes « Toutes » : aucune rangée d'un site fermé
      await ouvrirToutes(pg);
      const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].map((x) => x.getAttribute('data-vt-rang')));
      dit(rangs.length > 0 && !rangs.some((c) => /^vestiaire:/.test(c)) && rangs.includes('leboncoin:L71'), `C2 ${t} Ventes · Toutes : aucune rangée Vestiaire ; sa vente Leboncoin LUE reste (un colis caché est un colis perdu)`, rangs);
      await pg.screenshot({ path: path.join(SHOTS, `client-toutes-${W}.png`) });
      for (const q of ['?tab=espace_leboncoin', '?tab=espace_vestiaire', '?tab=plat_leboncoin', '?tab=plat_vestiaire', '?tab=ventes&sub=leboncoin', '?tab=ventes&sub=vestiaire', '?tab=annonces&sub=leboncoin', '?tab=achats&sub=vestiaire', '?tab=messages&sub=leboncoin']) {
        await aller(pg, q);
        const site = /leboncoin/.test(q) ? 'leboncoin' : 'vestiaire';
        const e = await pg.evaluate(() => { const s = document.querySelector('section.n-plateforme-bientot, [data-plateforme-bientot].n-plateforme-bientot'); return s ? s.getAttribute('data-plateforme-bientot') : null; });
        const m = await pg.evaluate(montantsFermes);
        const f = await pg.evaluate(fuites, FERMES);
        dit(e === site || (!f.length && !m.length), `C3 ${t} ${q} : « Arrive bientôt » ou rien du site fermé`, { bientot: e, montants: m, fuites: f.slice(0, 6) });
        await pg.screenshot({ path: path.join(SHOTS, `client-lien-${q.replace(/[^a-z_]+/gi, '-')}-${W}.png`) });
      }
    });
    await phase(`${t} client · loupe`, W, sombre, ABO_CLIENT, '/?tab=journee', async (pg) => {
      const logos = await chercher(pg); const f = await pg.evaluate(fuites, FERMES);
      dit(logos.length > 0 && !logos.some((x) => FERMES.includes(x)) && !f.length, `C5 ${t} la loupe ne trouve rien d'un site fermé`, { logos, fuites: f.slice(0, 6) });
      await pg.screenshot({ path: path.join(SHOTS, `client-loupe-${W}.png`) });
    });
    // ── O : le propriétaire ──────────────────────────────────────────────────────────────────────────────────────────────
    await phase(`${t} propriétaire · Toutes`, W, sombre, ABO_PROPRIO, '/?tab=ventes', async (pg) => {
      await ouvrirToutes(pg);
      const R = await pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].filter((x) => x.getClientRects().length).map((x) => {
        const logo = x.querySelector('[data-vt-logo-site]'); return { cle: x.getAttribute('data-vt-rang'), site: x.getAttribute('data-toutes-vente'), logo: logo ? logo.getAttribute('data-vt-logo-site') : null }; }));
      const cles = R.map((r) => r.cle);
      dit(cles.includes('leboncoin:L71'), `O1 ${t} Ventes · Toutes porte la vente Leboncoin lue`, cles);
      dit(cles.includes('vestiaire:72900001') === !cachee('vestiaire'), `O1 ${t} Ventes · Toutes ${cachee('vestiaire') ? 'ne nomme pas Vestiaire (caché)' : 'porte la vente Vestiaire'}`, cles);
      const faux = R.filter((r) => r.cle.split(':')[0] !== r.site || (r.logo && r.logo !== r.site));
      dit(R.length > 0 && !faux.length, `O2 ${t} chaque rangée porte le site de SA clé (logo compris)`, faux.length ? faux : R.length);
      await pg.screenshot({ path: path.join(SHOTS, `proprio-toutes-${W}.png`) });
      for (const [cle, site] of [['leboncoin:L71', 'leboncoin'], ['vestiaire:72900001', 'vestiaire']].filter(([, x]) => !cachee(x))) {
        const loc = pg.locator(`[data-vt-rang="${cle}"]`).first();
        if (!(await loc.count())) { dit(false, `O3 ${t} ${cle} : la rangée existe`); continue; }
        await loc.click({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const fin = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-toutes-fiche-vente]')].find((x) => x.getClientRects().length); return { fiche: f ? f.getAttribute('data-toutes-fiche-vente') : null, url: location.search }; });
        dit(fin.fiche === site || new RegExp(site).test(fin.url), `O3 ${t} toucher ${cle} ouvre SA fiche (${site})`, fin);
        await pg.screenshot({ path: path.join(SHOTS, `proprio-fiche-${site}-${W}.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
        await ouvrirToutes(pg);
      }
    });
    await phase(`${t} propriétaire · Aujourd'hui`, W, sombre, ABO_PROPRIO, '/?tab=journee', async (pg) => { await pg.waitForTimeout(3000); FIG.proprio = await pg.evaluate(chiffres); });
    await phase(`${t} propriétaire · Argent`, W, sombre, ABO_PROPRIO, '/?tab=compta', async (pg) => { await pg.waitForTimeout(2500); FIG.proprioArgent = await pg.evaluate(chiffres); });
    await phase(`${t} propriétaire · loupe`, W, sombre, ABO_PROPRIO, '/?tab=journee', async (pg) => {
      const logos = await chercher(pg);
      dit(logos.includes('leboncoin') === !cachee('leboncoin') && logos.includes('vinted'), `O4 ${t} la loupe du propriétaire trouve ses ventes Leboncoin (logo du site)`, logos);
      await pg.screenshot({ path: path.join(SHOTS, `proprio-loupe-${W}.png`) });
    });
    console.log('  · chiffres', JSON.stringify(FIG));
    // C4 : le vendu du MOIS d'un client = celui du propriétaire moins les ventes Leboncoin (47,00 €) et Vestiaire (203,23 €) du mois.
    const moisL = Q.ceMois(2, 16), moisV = Q.ceMois(1, 13), d0 = new Date(Q.maintenant.getFullYear(), Q.maintenant.getMonth(), 1);
    const ferme = (moisL >= d0 ? 4700 : 0) + (moisV >= d0 ? 20323 : 0);
    let juges = 0;
    for (const [k, a, b2] of [['data-pil-brut-mois', 'client', 'proprio'], ['data-fu-vendu-mois', 'clientArgent', 'proprioArgent'],
      // (1er janv.) Au téléphone, le vendu du MOIS n'est plus publié sur ces deux écrans : celui de la SEMAINE, le même total (jugé quand tout site fermé est caché).
      ...(FERMES.every(cachee) ? [['data-v4-vendu', 'client', 'proprio'], ['data-v4-ventes', 'client', 'proprio']] : [])]) {
      const c = FIG[a] && FIG[a][k], p = FIG[b2] && FIG[b2][k];
      if (c == null || p == null) { console.log(`  · ${k} absent (${a}: ${c}, ${b2}: ${p}) — pas jugé`); continue; }
      juges++;
      dit(Number(p) - Number(c) === (FERMES.every(cachee) ? 0 : ferme), `C4 ${t} ${k} : ${FERMES.every(cachee) ? 'rien ne sort du total (client = propriétaire)' : `client = propriétaire − Leboncoin − Vestiaire du mois (${ferme / 100} €)`}`, { client: c, proprio: p });
    }
    if (!PHASES.length) dit(juges > 0, `C4 ${t} au moins un chiffre « vendu du mois » est jugé`, FIG);
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
