// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES TROIS CAPTURES D'IPHONE DU 31 DÉC. (Julien, vrm.center, 390, sombre)
//  Réglage « comme Julien » (_comme-julien.cjs), DONNÉES INVENTÉES, vrai `dist/`, 390 tactile, sombre.
//   A  Ventes et Annonces : la feuille « Plateformes » (la puce « Tous ⌄ » en tête des statuts) n'est JAMAIS vide —
//      un vendeur Vinted d'UN compte (Leboncoin et Vestiaire cachés : « Bientôt ») y voit Vinted et son nombre, et la
//      ligne « Bientôt » une fois ; ou la puce n'est pas proposée du tout.
//   B  Achats, compte NEUF (2 jours) : la visite de l'écran part seule. Derrière elle, l'écran montre ses achats (ou
//      son vide, ou son chargement) — jamais une page noire ; la bulle ne couvre pas le seul contenu ; une visite d'UNE
//      étape n'a qu'UN bouton (pas « Passer » ET « Terminer » qui font la même chose).
//      B1 avec des achats (base inventée `_base-achats-tel`) · B2 sans aucun achat.
//   C  Le journal de l'extension : une ligne « Raté » qui porte SA raison l'écrit (jamais « raison pas sue »).
//  `SHOTS=<dossier>` : les captures (à REGARDER). `SCENARIOS=A,B,C` restreint. `BANC_DIST` : un autre build.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SCENARIOS = liste('SCENARIOS', 'A,B,B3,C');
const URL0 = () => process.env.BANC_URL || `http://localhost:${P.PORT}`;
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `iphone-bugs-${nom}.png`) }).catch(() => {}); };
const attendre = async (pg, f, arg, ms = 10000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
const toucher = async (pg, q) => {
  const b = await pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, q);
  if (!b) return false; await pg.touchscreen.tap(b.x, b.y); return true;
};

// UN compte Vinted (le premier de la base « comme Julien ») : les deux autres et leurs lignes partent.
function baseUnCompte(b) {
  const garde = String(b.accounts[0].vinted_user_id);
  const autres = b.accounts.slice(1).map((a) => String(a.vinted_user_id));
  b.accounts = b.accounts.slice(0, 1);
  b.rows = b.rows.filter((r) => !autres.some((u) => String(r.id).includes(u)));
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  if (ext && ext.data && ext.data.vus && ext.data.vus.vinted) for (const u of autres) delete ext.data.vus.vinted[u];
  void garde;
  return b;
}
async function ouvrir(nav, { url, b, ls = {}, neuf = false }) {
  if (neuf) P.SESSION.user.created_at = new Date(Date.now() - 2 * 86400000).toISOString();
  else delete P.SESSION.user.created_at;
  const o = await J.ouvrir(P, nav, { W: 390, b, ls });
  await o.pg.goto(`${URL0()}${url}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  return o;
}

// ── A ─────────────────────────────────────────────────────────────────────
async function scenarioA(nav) {
  for (const ecran of ['ventes', 'annonces']) {
    // Première ouverture sur cet appareil (aucun `vrm_comptes_lies`) : la puce prend sa place avant la lecture (« rien ne bouge »).
    const { ctx, pg, erreurs } = await ouvrir(nav, { url: `/?tab=${ecran}`, b: baseUnCompte(J.base()) });
    // L'app chargée (la forme d'avant l'app montre déjà « Tous ⌄ », sans geste) : la puce de l'app, ou la liste lue sans elle.
    await attendre(pg, () => !!document.querySelector('[data-fsc-fusion]') || !!document.querySelector('[data-vn-onglet], [data-ae-liste], .n-vt-segment'), null, 60000);
    await pg.waitForTimeout(3000);
    const puce = await pg.evaluate(() => { const p = [...document.querySelectorAll('[data-fsc-fusion]')].find((x) => x.getClientRects().length); return p ? (p.getAttribute('aria-label') || '') : null; });
    if (puce == null) { dit(true, `A ${ecran} : un seul site, un seul compte — la puce des plateformes n’est pas proposée`); await shot(pg, `A-${ecran}-sans-puce`); await ctx.close(); continue; }
    await toucher(pg, '[data-fsc-fusion]');
    const ouverte = await attendre(pg, () => [...document.querySelectorAll('[data-fsc-feuille="sites"]')].some((f) => f.getClientRects().length), null, 6000);
    await pg.waitForTimeout(700);
    await shot(pg, `A-${ecran}-feuille`);
    const corps = await pg.evaluate(() => {
      const f = [...document.querySelectorAll('[data-fsc-feuille="sites"]')].find((x) => x.getClientRects().length);
      if (!f) return null;
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const rangees = [...f.querySelectorAll('[data-fsc-site], [data-fsc-choix], [data-fsc-lecture], [data-fsc-ouvrir]')].filter(vis);
      return { rangees: rangees.map((r) => (r.getAttribute('data-fsc-site') || r.getAttribute('data-fsc-choix') || (r.hasAttribute('data-fsc-lecture') ? 'lecture' : 'comptes')) + ':' + (r.getAttribute('data-fsc-n') || '')),
        vinted: rangees.some((r) => r.getAttribute('data-fsc-site') === 'vinted'), bientot: f.querySelectorAll('[data-pf-bientot-ligne]').length,
        texte: (f.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 300), cachees: /leboncoin|vestiaire/i.test([...f.querySelectorAll('[data-fsc-site]')].map((x) => x.getAttribute('data-fsc-site')).join(' ')) };
    });
    dit(ouverte && !!corps, `A0 ${ecran} : la puce « ${puce} » ouvre la feuille « Plateformes »`, JSON.stringify(corps));
    dit(!!corps && corps.rangees.length > 0, `A1 ${ecran} : la feuille « Plateformes » n’est pas vide (au moins une rangée)`, JSON.stringify(corps));
    dit(!!corps && corps.vinted, `A2 ${ecran} : Vinted y est listé, avec son nombre`, JSON.stringify(corps));
    dit(!!corps && corps.bientot === 1 && !corps.cachees, `A3 ${ecran} : les sites cachés annoncés UNE fois (« Bientôt »), jamais comme un choix`, JSON.stringify(corps));
    dit(erreurs.length === 0, `A4 ${ecran} : aucune erreur de page`, erreurs.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

// ── B ─────────────────────────────────────────────────────────────────────
async function scenarioB(nav) {
  const CAS = [
    { nom: 'B1', quoi: 'avec des achats', b: () => { const b = J.base(); for (const a of b.accounts) { const id = `harvest_${a.vinted_user_id}_orders_purchased`; if (!b.rows.some((r) => r.id === id)) b.rows.push({ id, data: { capturedAt: new Date().toISOString(), nItems: 0, payload: { my_orders: [] } } }); } return require('./_base-achats-tel.cjs')(b); } },
    { nom: 'B2', quoi: 'sans aucun achat', b: () => { const b = J.base(); for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) { r.data.payload.my_orders = []; r.data.nItems = 0; } b.rows = b.rows.filter((r) => !/^(harvest_\d+_suivi_|transp_|email_track_)/.test(r.id)); return b; } },
  ];
  for (const c of CAS) {
    const b = c.b();
    for (const r of b.main) if (r.data) { delete r.data.vrm_aides_accueil; }
    const { ctx, pg, erreurs } = await ouvrir(nav, { url: '/?tab=achats', b, neuf: true });
    const visite = await attendre(pg, () => { const v = document.querySelector('.vrm-visite[data-visite-ecran="achats"] .vrm-visite-bulle'); return !!(v && v.getAttribute('data-cote') !== 'mesure'); }, null, Number(process.env.ATTENTE_VISITE) || 25000);
    await pg.waitForTimeout(900);
    await shot(pg, `${c.nom}-achats-visite`);
    const m = await pg.evaluate(() => {
      const vis = (e) => { if (!e || !e.isConnected) return false; if (e.closest('[hidden], [inert], .vrm-sr-only, .sr-only')) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
      const bulle = document.querySelector('.vrm-visite[data-visite-ecran]:not([data-visite-mode]) .vrm-visite-bulle');
      const rb = bulle ? bulle.getBoundingClientRect() : null;
      const main = document.querySelector('.vrm-main');
      // Le CONTENU de l'écran : ce qui est écrit sous la tête (titre, ronds) et au-dessus de la barre du bas.
      const tete = main ? [...main.querySelectorAll('[data-ecran-tete], .n-page-tete, header')].filter(vis).reduce((y, e) => Math.max(y, e.getBoundingClientRect().bottom), 0) : 0;
      const textes = [];
      if (main) {
        const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t.length < 2) continue;
          const e = n.parentElement; if (!vis(e)) continue;
          const r = e.getBoundingClientRect(); if (r.top < Math.max(tete, 110) || r.top > innerHeight - 90) continue;
          const sous = rb && r.left < rb.right && r.right > rb.left && r.top < rb.bottom && r.bottom > rb.top;
          textes.push({ t: t.slice(0, 40), sous });
        }
      }
      const boutons = bulle ? [...bulle.querySelectorAll('button')].filter(vis).map((x) => (x.textContent || '').trim()) : [];
      const total = bulle ? Number((bulle.querySelector('[data-visite-total]') || {}).getAttribute ? bulle.querySelector('[data-visite-total]').getAttribute('data-visite-total') : 0) : 0;
      const ile = [...document.querySelectorAll('[data-n-ile-cle="demo-offre"]')].some(vis);
      return { ile, bulle: !!bulle, visite: bulle ? document.querySelector('.vrm-visite[data-visite-ecran]:not([data-visite-mode])').getAttribute('data-visite') : '', total, boutons, textes: textes.length, libres: textes.filter((x) => !x.sous).length,
        exemples: textes.slice(0, 8).map((x) => x.t + (x.sous ? '(sous)' : '')), chargement: !!(main && main.querySelector('[aria-busy="true"], [data-chargement], [data-fsc-lecture]')) };
    });
    dit(visite || !m.bulle, `${c.nom}0 Achats ${c.quoi} : la visite part (compte neuf) ou ne part pas — jamais à moitié`, JSON.stringify(m));
    dit(m.textes > 0, `${c.nom}1 Achats ${c.quoi} : derrière la visite, l’écran montre son contenu (ses achats, son vide ou son chargement), pas une page noire`, JSON.stringify(m));
    dit(!m.bulle || m.libres > 0, `${c.nom}2 Achats ${c.quoi} : la bulle ne couvre pas le seul contenu de l’écran`, JSON.stringify(m));
    dit(!m.bulle || m.total > 1 || m.boutons.length === 1, `${c.nom}3 Achats ${c.quoi} : une visite d’UNE étape n’a qu’UN bouton`, JSON.stringify(m));
    dit(!(m.bulle && m.ile), `${c.nom}6 Achats ${c.quoi} : un seul accueil à la fois (jamais la bulle ET l’île « Première fois ici »)`, JSON.stringify(m));
    // La visite finie, l'écran est là.
    if (m.bulle) {
      await toucher(pg, '.vrm-visite[data-visite-ecran]:not([data-visite-mode]) .vrm-visite-bulle [data-visite-suivant]');
      await pg.waitForTimeout(800);
    }
    await shot(pg, `${c.nom}-achats-apres`);
    const apres = await pg.evaluate(() => ({ visite: !!document.querySelector('.vrm-visite[data-visite-ecran]:not([data-visite-mode])'), n: (document.querySelector('.vrm-main') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim().length }));
    dit(!apres.visite && apres.n > 20, `${c.nom}4 Achats ${c.quoi} : la visite finie, l’écran est lisible`, JSON.stringify(apres));
    // Le rejeu (« Revoir la visite » du « ? ») : une visite d'UNE étape (le « ? » seul) n'a qu'UN bouton, « Terminer ».
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:visite-ecran', { detail: { ecran: 'achats' } })));
    await attendre(pg, () => { const v = document.querySelector('.vrm-visite[data-visite-ecran="achats"]:not([data-visite-mode]) .vrm-visite-bulle'); return !!(v && v.getAttribute('data-cote') !== 'mesure'); }, null, 8000);
    await pg.waitForTimeout(600);
    await shot(pg, `${c.nom}-achats-rejeu`);
    const rj = await pg.evaluate(() => { const v = document.querySelector('.vrm-visite[data-visite-ecran="achats"]:not([data-visite-mode])'); const b = v && v.querySelector('.vrm-visite-bulle'); return b ? { total: Number(b.querySelector('[data-visite-total]').getAttribute('data-visite-total')), boutons: [...b.querySelectorAll('button')].map((x) => x.textContent.trim()), passer: !!b.querySelector('[data-visite-passer]') } : null; });
    dit(!!rj && (rj.total > 1 ? rj.boutons.length === 2 : (rj.boutons.length === 1 && !rj.passer)), `${c.nom}7 Achats ${c.quoi} : « Revoir la visite » — une étape ⇒ UN bouton (pas « Passer » ET « Terminer »)`, JSON.stringify(rj));
    dit(erreurs.length === 0, `${c.nom}5 Achats ${c.quoi} : aucune erreur de page`, erreurs.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

// B3 — les autres écrans visités (Ma journée, Annonces, Ventes), compte neuf : une visite qui part seule a un GESTE à montrer
// (plus d'une étape, « Passer » et « Suivant ») et ne croise jamais l'île « Première fois ici » ; sinon elle ne part pas.
// (Les guides « la première fois » — `data-visite-mode="guide"`, src/guides/ — sont un autre accueil, pas jugé ici.)
async function scenarioB3(nav) {
  for (const [tab, ecran] of [['journee', 'journee'], ['annonces', 'annonces'], ['ventes', 'ventes']]) {
    const b = J.base();
    for (const r of b.main) if (r.data) delete r.data.vrm_aides_accueil;
    const { ctx, pg, erreurs } = await ouvrir(nav, { url: `/?tab=${tab}`, b, neuf: true });
    let croise = false, visite = false;
    const t0 = Date.now();
    while (Date.now() - t0 < (Number(process.env.ATTENTE_VISITE) || 25000) + 15000) {
      const e = await pg.evaluate(() => {
        const vis = (x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const b = document.querySelector('.vrm-visite[data-visite-ecran]:not([data-visite-mode]) .vrm-visite-bulle');
        return { bulle: !!(b && b.getAttribute('data-cote') !== 'mesure'), ile: [...document.querySelectorAll('[data-n-ile-cle="demo-offre"]')].some(vis) };
      }).catch(() => ({}));
      if (e.bulle && e.ile) croise = true;
      if (e.bulle) { visite = true; break; }
      await pg.waitForTimeout(500);
    }
    await pg.waitForTimeout(800);
    await shot(pg, `B3-${ecran}-visite`);
    const m = await pg.evaluate(() => { const v = document.querySelector('.vrm-visite[data-visite-ecran]:not([data-visite-mode])'); const b = v && v.querySelector('.vrm-visite-bulle'); return b ? { etape: v.getAttribute('data-visite'), total: Number(b.querySelector('[data-visite-total]').getAttribute('data-visite-total')), boutons: [...b.querySelectorAll('button')].map((x) => x.textContent.trim()) } : null; });
    console.log(`INFO ${ecran} : ${visite ? 'visite partie seule ' + JSON.stringify(m) : 'pas de visite seule (aucun geste de l’écran à montrer, ou déjà rangée)'}`);
    dit(!visite || (m && m.total > 1 && m.boutons.length === 2), `B30 ${ecran} : partie seule, la visite a plus d’une étape (« Passer » et « Suivant »)`, JSON.stringify(m));
    dit(!croise, `B31 ${ecran} : jamais la bulle ET l’île « Première fois ici » en même temps`);
    dit(erreurs.length === 0, `B32 ${ecran} : aucune erreur de page`, erreurs.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

// ── C ─────────────────────────────────────────────────────────────────────
// La feuille « L'extension » (src/robot/RobotMaintenant.jsx) : chaque ligne « Raté » passe par la règle de l'app
// (src/extSolide.js crListe / crPhrases, src/robotJournal.js rjLu / rjTexte) et SES textes (5 langues). Exécutée telle quelle :
// une raison FOURNIE et connue s'écrit ; « raison pas sue » ne vient que d'une raison absente du code partagé.
async function scenarioC() {
  const R = path.join(__dirname, '..', '..');
  const RJ = await import(path.join(R, 'src/robotJournal.js'));
  const S = await import(path.join(R, 'src/extSolide.js'));
  const maint = Date.now();
  const sansTexte = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const D = (await import(path.join(R, `src/i18n/langues/${l}/robotJournal.js`))).default;
    const tr = (k, v) => { const t = D[k]; return t == null ? k : t.replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : '')); };
    // Une ligne par raison (la feuille en garde 10 : chaque raison est jugée seule).
    const textes = RJ.RJ_RAISONS.flatMap((r, i) => S.crListe(RJ.rjLu([{ id: 'c' + i, k: 'action', at: maint - 1000, p: 'vinted', c: '1', v: { s: 'republier', i: 'erreur', r } }], maint), '', '')
      .map((c) => ({ r: c.r, t: RJ.rjTexte(S.crPhrases(c).quoi, tr, l, maint) })));
    const passu = D['rj.r.passu'];
    const dites = textes.filter((x) => x.t && !x.t.endsWith(passu));
    for (const x of textes) if (x.t.endsWith(passu)) sansTexte.push(l + ':' + x.r);
    if (l === 'fr') {
      const ex = textes.find((x) => x.r === 'refus-vinted');
      dit(!!ex && /refusé par Vinted$/.test(ex.t), 'C1 fr : « Raté : Republier » avec SA raison fournie (« refusé par Vinted »), jamais « raison pas sue »', JSON.stringify(ex));
    }
    dit(dites.length >= 8, `C2 ${l} : les raisons fournies s’écrivent (${dites.length} sur ${textes.length} fournies)`, JSON.stringify(textes.slice(0, 4)));
  }
  // Information : les codes partagés sans texte (« raison pas sue ») — à ajouter avec la recopie de l'extension (même dictionnaire).
  console.log('INFO raisons du code partagé sans texte : ' + ([...new Set(sansTexte.map((x) => x.split(':')[1]))].join(', ') || 'aucune'));
}

(async () => {
  const nav = await PW.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  if (!process.env.BANC_URL) await new Promise((r) => P.srv.listen(P.PORT, r));
  try {
    if (SCENARIOS.includes('A')) await scenarioA(nav);
    if (SCENARIOS.includes('B')) await scenarioB(nav);
    if (SCENARIOS.includes('B3')) await scenarioB3(nav);
    if (SCENARIOS.includes('C')) await scenarioC(nav);
  } catch (e) { dit(false, 'le banc a fini sans exception', e.stack || e.message); }
  console.log(`\n${ko ? 'KO' : 'OK'} banc iphone-bugs-31dec : ${ok} vert(s), ${ko} rouge(s)${SHOTS ? ' — captures : ' + SHOTS : ''}`);
  await nav.close(); try { P.srv.close(); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
