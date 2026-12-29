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
//    O · le PROPRIÉTAIRE (les quatre ouverts) :
//        O1 Ventes · Toutes porte la vente Leboncoin ET la vente Vestiaire ;
//        O2 chaque rangée : le site de SA clé (`site:n°`) = son data-toutes-vente = son logo — jamais le logo d'un autre site ;
//        O3 toucher la vente Leboncoin ouvre SA fiche (Leboncoin), toucher la Vestiaire la sienne ; jamais un autre site.
//    E · aucune erreur de page.
//  `SHOTS=dossier` garde les captures ; `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const Q = require('./_base-quatre-sites-17dec.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4797;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-coutures-sites-bientot');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 900) : '')); } return c; };
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = (process.env.ECRANS || 'journee,ventes,annonces,achats,colis,garage,compta,messages,menu').split(',');
const FERMES = ['leboncoin', 'vestiaire'];

const ABO_CLIENT = { ok: true, acces: true, statut: 'active', configure: true, proprietaire: false, ouvertes: ['vinted', 'ebay'] };
const ABO_PROPRIO = { ok: true, acces: true, statut: 'active', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };

async function ouvrir(nav, W, sombre, abo, url) {
  const T = W < 600 ? { vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true, sombre } : { vp: { width: 1512, height: 950 }, sombre };
  const rows = Q.lignes('complet');
  const { ctx, pg, errs } = await Q.page(nav, T, rows, { main: JSON.parse(JSON.stringify(Q.MAIN0)) });
  // Playwright prend la DERNIÈRE route enregistrée en premier : la réponse du serveur pour CE compte (client ou propriétaire).
  await pg.route('**/api/**', (r) => { const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) });
    if (/mode=proprietaire/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: abo.proprietaire === true }) });
    return r.fallback(); });
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 60000 }).catch(() => {});
  await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(4500);
  return { ctx, pg, errs };
}
// « Toutes » des ventes : la liste, ouverte par SA case quand l'écran s'ouvre sur « À expédier ».
async function ouvrirToutes(pg) {
  await aller(pg, '?tab=ventes&sub=toutes');
  if (await pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].some((x) => x.getClientRects().length))) return;
  for (const sel of ['[data-vq-case="toutes"]', '[data-vn-toutes-ouvrir]', '[data-colis-onglet-choix="toutes"]']) {
    const l = pg.locator(sel).filter({ visible: true }).first();
    if (await l.count()) { await l.click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(2200); return; }
  }
}
// La loupe : ouverte, « inventée » tapé (le mot de chaque titre de la base), les sites des résultats (data-recherche-logo).
async function chercher(pg) {
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir'))); await pg.waitForTimeout(1500);
  await pg.keyboard.type('inventée', { delay: 40 }); await pg.waitForTimeout(3500);
  return pg.evaluate(() => [...document.querySelectorAll('[data-recherche-logo]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-recherche-logo')));
}
const aller = async (pg, q) => { await pg.evaluate((t) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: t })); } catch (_) {} }, q); await pg.waitForTimeout(3200); };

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
const montantsFermes = () => { const t = document.body.innerText || ''; return ['47,00', '203,23', '47 €', '47,00 €'].filter((m) => t.includes(m)); };

(async () => {
  const srv = Q.serveur(DIST, PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const W of LARGEURS) {
      const FIG = {};
      const sombre = W < 600;   // 390 tactile sombre, 1512 clair
      const t = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
      // ── C : le client ─────────────────────────────────────────────────────────────────────────────────────────────────
      {
        const { ctx, pg, errs } = await ouvrir(nav, W, sombre, ABO_CLIENT, '/?tab=journee');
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
        { const f = await pg.evaluate(fuites, FERMES); const m = await pg.evaluate(montantsFermes);
          dit(!f.length && !m.length, `C1 ${t} journee (lectures arrivées) : aucune case ni montant Leboncoin/Vestiaire`, { fuites: f, montants: m });
          await pg.screenshot({ path: path.join(SHOTS, `client-journee-fin-${W}.png`) }); }
        FIG.client = await pg.evaluate(chiffres);
        await aller(pg, '?tab=compta'); FIG.clientArgent = await pg.evaluate(chiffres);
        // Ventes « Toutes » : le nombre de rangées = Vinted + eBay (aucune vente des sites fermés)
        await ouvrirToutes(pg);
        const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].map((x) => x.getAttribute('data-vt-rang')));
        dit(!rangs.some((c) => /^(leboncoin|vestiaire):/.test(c)), `C2 ${t} Ventes · Toutes : aucune rangée Leboncoin/Vestiaire`, rangs);
        for (const q of ['?tab=espace_leboncoin', '?tab=espace_vestiaire', '?tab=plat_leboncoin', '?tab=plat_vestiaire', '?tab=ventes&sub=leboncoin', '?tab=ventes&sub=vestiaire', '?tab=annonces&sub=leboncoin', '?tab=achats&sub=vestiaire', '?tab=messages&sub=leboncoin']) {
          await aller(pg, q);
          const site = /leboncoin/.test(q) ? 'leboncoin' : 'vestiaire';
          const e = await pg.evaluate(() => { const s = document.querySelector('section.n-plateforme-bientot, [data-plateforme-bientot].n-plateforme-bientot'); return s ? s.getAttribute('data-plateforme-bientot') : null; });
          const m = await pg.evaluate(montantsFermes);
          const f = await pg.evaluate(fuites, FERMES);
          dit(e === site || (!f.length && !m.length), `C3 ${t} ${q} : « Arrive bientôt » ou rien du site fermé`, { bientot: e, montants: m, fuites: f.slice(0, 6) });
          await pg.screenshot({ path: path.join(SHOTS, `client-lien-${q.replace(/[^a-z_]+/gi, '-')}-${W}.png`) });
        }
        { const logos = await chercher(pg); const f = await pg.evaluate(fuites, FERMES);
          dit(logos.length > 0 && !logos.some((x) => FERMES.includes(x)) && !f.length, `C5 ${t} la loupe ne trouve rien d'un site fermé`, { logos, fuites: f.slice(0, 6) });
          await pg.screenshot({ path: path.join(SHOTS, `client-loupe-${W}.png`) }); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); }
        dit(!errs.length, `E ${t} client : aucune erreur de page`, errs);
        await ctx.close();
      }
      // ── O : le propriétaire ──────────────────────────────────────────────────────────────────────────────────────────────
      {
        const { ctx, pg, errs } = await ouvrir(nav, W, sombre, ABO_PROPRIO, '/?tab=ventes');
        await ouvrirToutes(pg);
        const lire = () => pg.evaluate(() => [...document.querySelectorAll('[data-vt-rang]')].filter((x) => x.getClientRects().length).map((x) => {
          const logo = x.querySelector('[data-vt-logo-site]'); return { cle: x.getAttribute('data-vt-rang'), site: x.getAttribute('data-toutes-vente'), logo: logo ? logo.getAttribute('data-vt-logo-site') : null }; }));
        let R = await lire();
        // la liste peut être en tableau à l'ordinateur : les rangées du tableau portent la même clé ailleurs
        const cles = R.map((r) => r.cle);
        dit(cles.includes('leboncoin:L71'), `O1 ${t} Ventes · Toutes porte la vente Leboncoin`, cles);
        dit(cles.some((c) => /^vestiaire:72900001$/.test(c)), `O1 ${t} Ventes · Toutes porte la vente Vestiaire`, cles);
        const faux = R.filter((r) => r.cle.split(':')[0] !== r.site || (r.logo && r.logo !== r.site));
        dit(R.length > 0 && !faux.length, `O2 ${t} chaque rangée porte le site de SA clé (logo compris)`, faux.length ? faux : R.length);
        for (const [cle, site] of [['leboncoin:L71', 'leboncoin'], ['vestiaire:72900001', 'vestiaire']]) {
          const loc = pg.locator(`[data-vt-rang="${cle}"]`).first();
          if (!(await loc.count())) { dit(false, `O3 ${t} ${cle} : la rangée existe`); continue; }
          const avant = await pg.evaluate(() => location.search);
          await loc.click({ timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(1500);
          const fin = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-toutes-fiche-vente]')].find((x) => x.getClientRects().length); return { fiche: f ? f.getAttribute('data-toutes-fiche-vente') : null, url: location.search }; });
          dit(fin.fiche === site || new RegExp(site).test(fin.url), `O3 ${t} toucher ${cle} ouvre SA fiche (${site})`, { avant, ...fin });
          await pg.screenshot({ path: path.join(SHOTS, `proprio-fiche-${site}-${W}.png`) });
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
          const croix = pg.locator('[data-toutes-fiche-vente] button[aria-label*="ermer"]').first(); if (await croix.count()) await croix.click().catch(() => {});
          await ouvrirToutes(pg);
        }
        await pg.screenshot({ path: path.join(SHOTS, `proprio-ventes-${W}.png`) });
        await aller(pg, '?tab=journee'); await pg.waitForTimeout(2500); FIG.proprio = await pg.evaluate(chiffres);
        await aller(pg, '?tab=compta'); FIG.proprioArgent = await pg.evaluate(chiffres);
        console.log('  · chiffres', JSON.stringify(FIG));
        // C4 : le vendu du MOIS d'un client = celui du propriétaire moins les ventes Leboncoin (47,00 €) et Vestiaire (203,23 €) du mois.
        const moisL = Q.ceMois(2, 16), moisV = Q.ceMois(1, 13), d0 = new Date(Q.maintenant.getFullYear(), Q.maintenant.getMonth(), 1);
        const ferme = (moisL >= d0 ? 4700 : 0) + (moisV >= d0 ? 20323 : 0);
        for (const [k, a, b2] of [['data-pil-brut-mois', 'client', 'proprio'], ['data-fu-vendu-mois', 'clientArgent', 'proprioArgent']]) {
          const c = FIG[a] && FIG[a][k], p = FIG[b2] && FIG[b2][k];
          if (c == null || p == null) { console.log(`  · ${k} absent (${a}: ${c}, ${b2}: ${p}) — pas jugé`); continue; }
          dit(Number(p) - Number(c) === ferme, `C4 ${t} ${k} : client = propriétaire − Leboncoin − Vestiaire du mois (${ferme / 100} €)`, { client: c, proprio: p });
        }
        { const logos = await chercher(pg);
          dit(logos.includes('leboncoin') && logos.includes('vinted'), `O4 ${t} la loupe du propriétaire trouve ses ventes Leboncoin (logo du site)`, logos);
          await pg.screenshot({ path: path.join(SHOTS, `proprio-loupe-${W}.png`) }); }
        dit(!errs.length, `E ${t} propriétaire : aucune erreur de page`, errs);
        await ctx.close();
      }
    }
  } catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
