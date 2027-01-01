#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// BANC « LIENS-ECRANS » (13 déc., fix-liens-13dec) — chaque « Voir », « M'y emmener »
// et « Quoi de neuf » mène à l'écran d'AUJOURD'HUI, à la bonne place.
// ═══════════════════════════════════════════════════════════════════════════
// Constats de la revue du 13 déc. : n° 8 (Quoi de neuf ⇒ l'ancien écran `sales`), n° 9
// (cohérence « vendue mais présente » ⇒ l'ancien Catalogue), n° 10 (contrôle de nuit :
// `section=securite` ⇒ Paramètres à la racine), n° 11 (fiches d'aide `?tab=ventes&site=ebay`,
// `?tab=annonces&site=leboncoin` ⇒ Ventes / Annonces de TOUS les sites), n° 34 (« Relier eBay »
// à trois endroits). Les liens sont LUS dans les sources de l'arbre jugé (src/ à côté de
// `dist/`, ou `BANC_SRC`), jamais recopiés ici : sur le code d'avant, le banc suit SES liens et
// rougit. On juge la PLACE rendue (data-tache, data-tache-site, data-sous-ecran-ouvert,
// data-nouveaute-voir), jamais un libellé. Données INVENTÉES (design-passe.cjs), 390 et 1512,
// clair et sombre ; captures dans SHOTS (défaut : <tmp>/banc-liens-ecrans).
//   node scripts/bancs/liens-ecrans.cjs
const fs = require('fs');
const path = require('path');
const os = require('os');
process.env.SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-liens-ecrans');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS;
fs.mkdirSync(SHOTS, { recursive: true });
const SRC = process.env.BANC_SRC || path.join(process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), '..', 'src');
const lire = (f) => { try { return fs.readFileSync(path.join(SRC, f), 'utf8'); } catch (_) { return ''; } };

let verts = 0, rouges = 0;
const ok = (c, m) => { if (c) { verts++; console.log('✅ ' + m); } else { rouges++; console.log('❌ ' + m); } };

// ── Les liens, lus dans les sources jugées ────────────────────────────────
const aide = lire('aideFiches.js');
const lienAide = (id) => { const m = new RegExp("id: '" + id + "'[^\\n]*?aller: \\{ lien: '([^']+)'").exec(aide); return m ? m[1] : null; };
const inv = lire('coherence/invariants.js');
const lienInv = (cle) => { const m = new RegExp("cle: '" + cle + "'[^\\n]*?aller: '([^']+)'").exec(inv); return m ? m[1] : null; };
const nuit = lire('controleNuit.js');
const liensNuit = [...new Set([...nuit.matchAll(/['"`](\/?\?tab=settings&section=[a-z-]+)['"`]/g)].map((m) => m[1]))];
// « Relier eBay » : chaque bouton (Extension : tête/étapes et carte du compte ; la pastille de geste ailleurs).
const constantes = lire('liensEcrans.js');
const valeur = (expr) => {
  const s = String(expr || '').trim();
  const lit = /^['"`]([^'"`]+)['"`]$/.exec(s); if (lit) return lit[1];
  const c = new RegExp('export const ' + s + "\\s*=\\s*'([^']+)'").exec(constantes); if (c) return c[1];
  return null;
};
const gestes = lire('GestesPartout.jsx');
const lienGesteEbay = (() => { const m = /b\.geste === 'relier-ebay'[^?]*\?\s*([A-Za-z_]+|'[^']+')/.exec(gestes); return m ? valeur(m[1]) : null; })();
const ext = lire('extension/EcranExtension.jsx');
const lienExtEbay = (() => {
  // La tête et les étapes : `geste('relier-ebay')` ⇒ un lien `vrm:aller`, ou `onNav('adistance')` (avant).
  const m = /g === 'relier-ebay'[^\n]*?(?:detail:\s*([A-Za-z_]+|'[^']+')|onNav\('([a-z_]+)'\))/.exec(ext);
  if (!m) return null;
  return m[1] ? valeur(m[1]) : '?tab=' + m[2];
})();
const lienCarteEbay = (() => { const m = /'(\?tab=settings&reglage=ebay)'/.exec(ext); return m ? m[1] : (/LIEN_RELIER_EBAY/.test(ext) ? valeur('LIEN_RELIER_EBAY') : null); })();

// ── Les cas : un lien, la place attendue ──────────────────────────────────
const placeTache = (tache, site) => async (pg) => { await pg.waitForSelector(`section.vrm-tache[data-tache="${tache}"]`, { timeout: 6000 }).catch(() => {}); return pg.evaluate(([t, s]) => {
  const el = document.querySelector(`section.vrm-tache[data-tache="${t}"]`);
  if (!el) return { ok: false, vu: 'aucune tâche « ' + t + ' » (écran « ' + (document.querySelector('.vrm-main[data-ecran]')?.getAttribute('data-ecran') || '—') + ' »)' };
  const site = el.getAttribute('data-tache-site') || '';
  return { ok: !s || site === s, vu: t + ' / ' + (site || '—') };
}, [tache, site || '']); };
const ecran = (id) => async (pg) => pg.evaluate((i) => { const e = document.querySelector('.vrm-main[data-ecran]')?.getAttribute('data-ecran') || '—'; return { ok: e === i, vu: 'écran « ' + e + ' »' }; }, id);
const panneau = (id) => async (pg) => pg.evaluate((i) => {
  const r = document.querySelector('[data-parametres]');
  const o = r ? r.getAttribute('data-sous-ecran-ouvert') || '' : null;
  const cat = r ? r.getAttribute('data-categorie-ouverte') || '' : '';
  return { ok: o === i, vu: r ? 'Paramètres, panneau « ' + (o || '—') + ' », catégorie « ' + (cat || '—') + ' »' : 'pas Paramètres' };
}, id);
// (24 déc., navigation « comme Boursorama ») Un réglage d'UN site (src/navigation/reglagesSites.js) n'est plus un panneau du général :
// le lien `?reglage=ebay` ouvre Paramètres SUR la catégorie « Réglages eBay » (site-ebay), où la rangée « Comptes eBay » (celle qui
// ouvre le panneau `ebay`, `data-sous-ouvrir="ebay"`) est VISIBLE et atteignable. On juge donc : Paramètres ouvert ET l'eBay joignable —
// soit le panneau « ebay » ouvert directement (comportement d'avant, gardé), soit sa rangée « Comptes eBay » visible dans la catégorie
// du site. Sur le code d'avant (panneau « ebay » ouvert à la racine), la rangée du site n'existe pas : la part « site » n'est pas
// affaiblie (elle exige la catégorie du site OU le panneau direct). Le reste (section=securite, pilotage) reste `panneau(...)`.
const reglageSite = (id) => async (pg) => { // (31 déc.) Paramètres se charge à la demande : on ATTEND sa place (6 s au plus), on ne la photographie pas à 0,9 s.
  await pg.waitForFunction((i) => { const r = document.querySelector('[data-parametres]'); return !!r && (r.getAttribute('data-sous-ecran-ouvert') === i || [...document.querySelectorAll('[data-sous-ouvrir="' + i + '"]')].some((e) => e.getClientRects().length)); }, id, { timeout: 6000 }).catch(() => {});
  return pg.evaluate((i) => {
  const r = document.querySelector('[data-parametres]');
  if (!r) return { ok: false, vu: 'pas Paramètres' };
  const o = r.getAttribute('data-sous-ecran-ouvert') || '';
  const cat = r.getAttribute('data-categorie-ouverte') || '';
  const vis = (e) => !!e && e.getClientRects().length > 0;
  // la rangée « Comptes eBay » (ouvre le panneau du site), rendue dans la catégorie « Réglages <site> »
  const rangee = vis([...document.querySelectorAll('[data-sous-ouvrir="' + i + '"]')].find(vis));
  const surSite = /^site-/.test(cat) || rangee;
  const ok = o === i || (rangee && surSite);
  return { ok, vu: 'Paramètres, panneau « ' + (o || '—') + ' », catégorie « ' + (cat || '—') + ' », rangée « Comptes ' + i + ' » ' + (rangee ? 'visible' : 'absente') };
}, id); };

const CAS = [
  { n: 9, nom: 'cohérence « vendue mais présente » → Voir', url: lienInv('vendue-presente'), juge: ecran('annonces') },
  { n: 9, nom: 'cohérence « N° en double » → Voir', url: lienInv('numero-double'), juge: ecran('garage') },
  ...liensNuit.map((u) => ({ n: 10, nom: 'contrôle de nuit → Voir (' + u.replace(/^.*section=/, 'section=') + ')', url: u, juge: panneau(/section=pilotage/.test(u) ? 'pilotage' : 'securite'), proprio: true })),
  { n: 11, nom: 'aide « Traiter mes ventes eBay » → M’y emmener', url: lienAide('ventes-ebay-traiter'), juge: placeTache('ventes', 'ebay') },
  { n: 11, nom: 'aide « Publier sur Leboncoin » → M’y emmener', url: lienAide('annonces-leboncoin'), juge: placeTache('annonces', 'leboncoin'), site: 'leboncoin', fiche: 'annonces-leboncoin' },
  { n: 11, nom: 'aide « Préparer une annonce sur eBay » → M’y emmener', url: lienAide('annonces-ebay'), juge: placeTache('annonces', 'ebay') },
  { n: 11, nom: 'aide « Préparer une annonce sur Vestiaire » → M’y emmener', url: lienAide('annonces-vestiaire'), juge: placeTache('annonces', 'vestiaire'), site: 'vestiaire', fiche: 'annonces-vestiaire' },
  { n: 11, nom: 'un lien d’ailleurs `?tab=ventes&site=ebay` (Ventes · eBay)', url: '/?tab=ventes&site=ebay', juge: placeTache('ventes', 'ebay') },
  { n: 34, nom: '« Relier eBay » (pastille de geste)', url: lienGesteEbay, juge: reglageSite('ebay') },
  { n: 34, nom: '« Relier eBay » (Extension, tête et étapes)', url: lienExtEbay, juge: reglageSite('ebay') },
  { n: 34, nom: '« Relier eBay » (Extension, carte du compte)', url: lienCarteEbay, juge: reglageSite('ebay') },
];

// (1er janv.) L'arrivée se juge quand elle est là (20 s au plus), puis ENCORE après 900 ms : un délai fixe jugeait l'écran d'avant sur une
// machine chargée (rouges différents à chaque passage) ; un lien qui n'arrive jamais, ou qui repart ailleurs, reste rouge.
const arrive = async (juge, pg) => {
  const fin = Date.now() + 20000; let r = await juge(pg);
  while (!r.ok && Date.now() < fin) { await pg.waitForTimeout(250); r = await juge(pg); }
  await pg.waitForTimeout(900);
  return juge(pg);
};
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const THEMES = (process.env.THEMES || 'clair,sombre').split(',');
const baseQuatre = () => { const b = base(); b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' }; return b; };

// (31 déc., lancement) Un site PAS PROPOSÉ (Leboncoin, Vestiaire : src/sitesProposes.js) : sa fiche d'aide se tait
// (`fichesPour({ fermes: sitesPasProposes() })`) — aucun « M’y emmener » n'est offert ; son ancien lien ramène à Aujourd'hui, sans
// écran blanc ni erreur (audit-plateformes-bientot V). Le jour où le site est proposé, le cas redevient « la tâche du site ».
const casSiteFerme = async (c, fermes, fichesPour) => {
  if (!c.site || !fermes.includes(c.site)) return c;
  const offerte = fichesPour({ vend: null, mode: 'complet', fermes }).some((f) => f.id === c.fiche);
  ok(!offerte, `n° ${c.n} · ${c.nom} : ${c.site} n’est pas proposé ⇒ la fiche n’est pas offerte (aucun « M’y emmener »)`);
  return { ...c, nom: c.nom + ' (site pas proposé : ancien lien)', juge: ecran('journee') };
};

(async () => {
  for (const c of CAS) if (!c.url) ok(false, `n° ${c.n} · ${c.nom} : lien introuvable dans les sources (${SRC})`);
  { const { pathToFileURL } = require('url');
    const sp = await import(pathToFileURL(path.join(SRC, 'sitesProposes.js')).href), af = await import(pathToFileURL(path.join(SRC, 'aideFiches.js')).href);
    const fermes = sp.sitesPasProposes();
    for (const [i, c] of CAS.entries()) CAS[i] = await casSiteFerme(c, fermes, af.fichesPour); }
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const tag = `${W}-${theme}`;
      for (const [i, c] of CAS.entries()) {
        if (!c.url) continue;
        const url = c.url.startsWith('/') ? c.url : '/' + c.url;
        // Un banc ne meurt pas, il rapporte : une adresse que le serveur refuse est une ligne rouge.
        let o;
        try { o = await ouvrir(nav, { W, sombre, b: baseQuatre(), url }); } catch (e) { ok(false, `[${tag}] n° ${c.n} · ${c.nom} : ${url} ne s’ouvre pas (${String(e.message || e).split('\n')[0]})`); continue; }
        try {
          await pret(o.pg);
          const r = await arrive(c.juge, o.pg);
          ok(r.ok, `[${tag}] n° ${c.n} · ${c.nom} : ${url} ⇒ ${r.vu}`);
          await o.pg.screenshot({ path: path.join(SHOTS, `liens-${tag}-${String(i).padStart(2, '0')}-n${c.n}.png`) });
          ok(!o.erreurs.length, `[${tag}] n° ${c.n} · ${c.nom} : aucune erreur de page${o.erreurs.length ? ' (' + o.erreurs[0] + ')' : ''}`);
        } finally { await o.ctx.close(); }
      }
      // n° 8 — Quoi de neuf : la nouveauté du 7 déc. « Ventes et achats relus à nouveau » (écrite `tab: 'sales'`).
      // Un compte inscrit AVANT le 7 déc. (la liste ne montre que ce qui est arrivé après l'inscription).
      {
        const o = await ouvrir(nav, { W, sombre, b: baseQuatre(), url: '/?tab=settings&reglage=quoi-de-neuf' });
        try {
          await pret(o.pg);
          await o.pg.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('vrm_session')); s.user.created_at = '2026-11-01T09:00:00.000Z'; localStorage.setItem('vrm_session', JSON.stringify(s)); } catch (_) {} });
          await o.pg.goto(o.pg.url().split('?')[0] + '?tab=settings&reglage=quoi-de-neuf', { waitUntil: 'domcontentloaded' });
          await pret(o.pg);
          const a = o.pg.locator('[data-nouveaute="ventes-achats-boite"] [data-nouveaute-voir]').first();
          await a.waitFor({ state: 'attached', timeout: 8000 }).catch(() => {});
          const tab = await a.getAttribute('data-nouveaute-voir').catch(() => null);
          ok(tab === 'ventes', `[${tag}] n° 8 · Quoi de neuf « Ventes et achats relus à nouveau » : « Voir » mène à « ${tab == null ? 'introuvable' : tab} » (attendu : ventes)`);
          if (tab != null) {
            await a.scrollIntoViewIfNeeded().catch(() => {});
            await o.pg.screenshot({ path: path.join(SHOTS, `liens-${tag}-qdn-avant.png`) });
            await a.click().catch(() => {});
            const r = await arrive(placeTache('ventes'), o.pg);
            ok(r.ok, `[${tag}] n° 8 · Quoi de neuf → Voir ⇒ ${r.vu}`);
            await o.pg.screenshot({ path: path.join(SHOTS, `liens-${tag}-qdn-apres.png`) });
          }
          ok(!o.erreurs.length, `[${tag}] n° 8 · Quoi de neuf : aucune erreur de page${o.erreurs.length ? ' (' + o.erreurs[0] + ')' : ''}`);
        } finally { await o.ctx.close(); }
      }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${SHOTS}`);
  console.log(rouges ? `❌ liens-ecrans : ${verts} verts, ${rouges} rouge(s)` : `✅ liens-ecrans : ${verts} verts, 0 rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
