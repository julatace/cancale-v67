// ════════════════════════════════════════════════════════════════════════════
//  BANC « À TRANCHER NE CLIGNOTE PAS » (1er déc. 2026) — « pas su ne vaut pas oui ».
//  Mesuré (PR #1558, puis ici) : sous charge, la feuille « Tout va bien ? » (`?tab=trancher`) montrait
//  « Au moins 2 choses à trancher » (`.vrm-at-journee`), puis la RETIRAIT 1,3 s plus tard : l'entrée
//  « N infos à compléter » (compteurs de src/completer/porte.js, `undefined` puis posés sur une lecture
//  partielle) arrivait et disait ces 2 annonces (`JOB_SOURCE.completer`). Une carte qui apparaît puis
//  disparaît montre un état AVANT que les données soient sues (src/aTrancher.js `attendSesCartes`).
//  Conditions de la mesure : le morceau principal de Ma journée (`Comptabilite-<hash>.js`) servi
//  BANC_RETARD_MS (5 500) plus tard, processeur ×6 (CDP). Un MutationObserver posé AVANT l'app note
//  chaque ajout / retrait de la carte et chaque changement de son nombre (`data-n`).
//   S1 « dite ailleurs » (aucune autre source) : la carte ne doit JAMAIS être ajoutée puis retirée ;
//      l'entrée « N infos à compléter » est bien arrivée (sinon le contrôle ne prouve rien).
//   S2 « vraie » (une source que rien d'autre ne dit, `sms-pickup` = 1, semée) : la carte se montre,
//      n'est jamais retirée (ni cachée le temps qu'une autre source se compte), et son nombre ne change
//      pas sous les yeux (1 dès la première image).
//   (suite, 1er déc.) S1 : « N annonces sans numéro » jamais montrée puis retirée ; S2 : l'en-tête et le corps
//      de la carte ouverte disent le même nombre (§7), le corps sans les sources dites ailleurs.
//  À 390 et 1512 px ; captures dans BANC_CAPTURES (défaut : dossier temporaire), à REGARDER (§6.2).
//  Données INVENTÉES (_a11y.cjs). Aucune écriture réelle.
//  Lancer : npm run build && node scripts/bancs/a-trancher-stable.cjs   (BANC_LARGEURS=390,1512 · BANC_ESSAIS=2)
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const RETARD = Number(process.env.BANC_RETARD_MS) || 5500;
const CPU = Number(process.env.BANC_CPU) || 6;
const LARGEURS = (process.env.BANC_LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const ESSAIS = Number(process.env.BANC_ESSAIS) || 2;
const UID = process.env.BANC_SESSION_UID || '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b';   // la session de banc (_porte-banc.cjs)

// Le morceau principal de Ma journée : « Comptabilite-<hash de 8>.js » (les sous-morceaux portent un nom : -Journee-, -Ventes-…).
const MORCEAUX = (() => { try { return fs.readdirSync(path.join(DIST, 'assets')).filter((f) => /^Comptabilite-[A-Za-z0-9_-]{8}\.js$/.test(f)); } catch (_) { return []; } })();

async function essai(b, { largeur, semer, nom }) {
  const nc = b.newContext.bind(b);
  b.newContext = async (o) => {
    const ctx = await nc(o);
    await ctx.addInitScript(([semis]) => {
      if (semis) { try { localStorage.setItem('vrm_a_trancher', JSON.stringify(semis)); } catch (_) {} }
      const j = window.__atJournal = [];
      const t0 = performance.now();
      const note = (type, extra) => j.push({ t: Math.round(performance.now() - t0), type, ...extra });
      const carte = (n) => n && n.nodeType === 1 && (n.matches('.vrm-at-journee') ? n : n.querySelector('.vrm-at-journee'));
      const nDe = (c) => { const b0 = c && c.querySelector('[data-job="a-trancher"]'); return b0 ? b0.getAttribute('data-n') : null; };
      let snAvant = false;
      const go = () => new MutationObserver((ms) => {
        // (1er déc., suite) La carte « N annonces sans numéro » (`sans-numero`) : sa PRÉSENCE après chaque lot de mutations
        // (un remontage dans le même lot ne compte pas, une absence vue, si).
        const sn = !!document.querySelector('[data-job="sans-numero"]');
        if (sn !== snAvant) { snAvant = sn; note(sn ? 'sn-present' : 'sn-absent'); }
        for (const m of ms) {
          if (m.type === 'attributes') { const c = m.target.closest && m.target.closest('.vrm-at-journee'); if (c && m.attributeName === 'data-n') note('nombre', { n: m.target.getAttribute('data-n'), avant: m.oldValue }); continue; }
          for (const n of m.addedNodes) { const c = carte(n); if (c) note('ajout', { n: nDe(c), texte: (c.querySelector('[data-plein]') || c).getAttribute('data-plein') || '' }); }
          for (const n of m.removedNodes) { const c = carte(n); if (c) note('retrait', { n: nDe(c) }); }
        }
      }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-n'], attributeOldValue: true });
      go();
    }, [semer ? { uid: UID, s: { 'sms-pickup': { n: 1, at: Date.now() } } } : null]);
    await ctx.route(/\/assets\/Comptabilite-[A-Za-z0-9_-]{8}\.js$/, async (r) => { await new Promise((ok) => setTimeout(ok, RETARD)); r.fallback(); });
    const np = ctx.newPage.bind(ctx);
    ctx.newPage = async () => { const p = await np(); try { const s = await ctx.newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: CPU }); } catch (_) {} return p; };
    return ctx;
  };
  let r;
  try { r = await A.ouvrir(b, { largeur, tab: 'trancher', attente: 300 }); } finally { b.newContext = nc; }
  const { pg, ctx, errs } = r;
  const feuille = await pg.waitForSelector('[data-feuille-tvb]', { timeout: 40000 }).then(() => true, () => false);
  // Les données sont là quand l'entrée « N infos à compléter » est posée (S1) ; puis 2 s de calme pour voir un retrait tardif.
  const donnees = await pg.waitForSelector('[data-job="completer"]', { state: 'attached', timeout: 30000 }).then(() => true, () => false);
  if (semer) await pg.waitForSelector('[data-feuille-tvb] .vrm-at-journee', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(2000);
  const j = await pg.evaluate(() => window.__atJournal || []);
  const fin = await pg.evaluate(() => { const c = document.querySelector('[data-feuille-tvb] .vrm-at-journee'); const b0 = c && c.querySelector('[data-job="a-trancher"]'); return c ? { n: b0 && b0.getAttribute('data-n'), texte: b0 && b0.getAttribute('data-plein') } : null; });
  // (1er déc., suite) Le CORPS de la carte ouverte (src/ATrancher.jsx) : son total et ses groupes — le même nombre que l'en-tête (§7).
  const corps = await pg.evaluate(() => { const r = document.querySelector('[data-feuille-tvb] .vrm-at-journee [data-at-journee-corps] [data-a-trancher]'); if (!r) return null;
    return { total: r.getAttribute('data-a-trancher'), groupes: [...r.querySelectorAll('[data-a-trancher-type]')].map((g) => ({ type: g.getAttribute('data-a-trancher-type'), n: g.getAttribute('data-n') })),
      lignes: [...r.querySelectorAll('[data-a-trancher-ligne]')].map((l) => l.getAttribute('data-a-trancher-ligne')) }; });
  const snFin = await pg.evaluate(() => !!document.querySelector('[data-job="sans-numero"]'));
  await pg.screenshot({ path: path.join(A.CAPTURES, `a-trancher-stable-${nom}-${largeur}.png`) }).catch(() => {});
  await ctx.close();
  return { feuille, donnees, j, fin, corps, snFin, errs };
}

(async () => {
  if (MORCEAUX.length !== 1) { dit(false, 'le morceau principal de Ma journée est trouvé dans dist/assets', `${MORCEAUX.length} trouvé(s) : ${MORCEAUX.join(', ')}`); console.log('\n0 ✅ · 1 ❌'); process.exit(1); }
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of LARGEURS) for (let i = 0; i < ESSAIS; i++) {
      await essaie(`S1 ${largeur} px #${i + 1}`, async () => {
        const r = await essai(b, { largeur, semer: false, nom: 'dite-ailleurs' });
        const T = `S1 ${largeur} px #${i + 1}`;
        const dire = r.j.map((x) => `${x.t} ms ${x.type}${x.n != null ? ' ' + x.n : ''}${x.texte ? ' « ' + x.texte + ' »' : ''}`).join(' │ ');
        dit(r.feuille, `${T} la feuille « Tout va bien ? » s'ouvre (morceau ${MORCEAUX[0]} servi ${RETARD} ms plus tard, CPU ×${CPU})`);
        dit(r.donnees, `${T} les données sont arrivées (« N infos à compléter » posée) — sinon le contrôle ne prouve rien`);
        const ajoutPuisRetrait = r.j.some((x, k) => x.type === 'ajout' && r.j.slice(k + 1).some((y) => y.type === 'retrait'));
        dit(!ajoutPuisRetrait, `${T} « À trancher » n'apparaît jamais pour disparaître ensuite (pas su ne vaut pas oui)`, dire);
        dit(r.fin === null, `${T} à la fin, rien à trancher que Ma journée ne dise déjà : pas de carte`, JSON.stringify(r.fin));
        // (1er déc., suite) « N annonces sans numéro » : ni montrée puis retirée pendant que les compteurs de « Compléter » se calculent.
        const sn = r.j.filter((x) => x.type === 'sn-present' || x.type === 'sn-absent');
        const snClignote = sn.some((x, k) => x.type === 'sn-present' && sn.slice(k + 1).some((y) => y.type === 'sn-absent'));
        dit(!snClignote, `${T} « N annonces sans numéro » n'apparaît jamais pour disparaître ensuite`, sn.map((x) => `${x.t} ms ${x.type}`).join(' │ ') + ` │ fin : ${r.snFin ? 'présente' : 'absente'}`);
        dit(r.errs.length === 0, `${T} aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
      });
      await essaie(`S2 ${largeur} px #${i + 1}`, async () => {
        const r = await essai(b, { largeur, semer: true, nom: 'vraie' });
        const T = `S2 ${largeur} px #${i + 1}`;
        const dire = r.j.map((x) => `${x.t} ms ${x.type}${x.n != null ? ' ' + x.n : ''}${x.avant != null ? ' (avant ' + x.avant + ')' : ''}${x.texte ? ' « ' + x.texte + ' »' : ''}`).join(' │ ');
        dit(r.feuille, `${T} la feuille « Tout va bien ? » s'ouvre`);
        dit(r.donnees, `${T} les données sont arrivées (« N infos à compléter » posée)`);
        dit(!!(r.fin && r.fin.n === '1' && /^(Au moins )?1 chose à trancher/.test(r.fin.texte || '')), `${T} la vraie chose à trancher est montrée : « 1 chose à trancher » (« au moins » : d'autres sources pas comptées ici)`, JSON.stringify(r.fin));
        dit(!r.j.some((x) => x.type === 'retrait'), `${T} la carte n'est jamais retirée`, dire);
        // (1er déc., suite, §7) L'en-tête et le corps de la carte ouverte disent le MÊME nombre, d'une seule source : pas
        // « Au moins 1 chose » au-dessus de « Annonces 2 » (ce que l'entrée « Compléter » dit déjà n'est pas redit dedans).
        const sommeGroupes = r.corps ? r.corps.groupes.reduce((t, g) => t + Number(g.n || 0), 0) : null;
        dit(!!(r.corps && r.fin && r.corps.total === r.fin.n && sommeGroupes === Number(r.fin.n)), `${T} l'en-tête et le corps de la carte ouverte disent le même nombre`, JSON.stringify({ entete: r.fin && r.fin.n, corps: r.corps }));
        dit(!!(r.corps && !r.corps.lignes.includes('achats-sans-prix')), `${T} le corps ne redit pas ce que « N infos à compléter » dit déjà (annonces sans prix d'achat)`, JSON.stringify(r.corps && r.corps.lignes));
        const ajouts = r.j.filter((x) => x.type === 'ajout');
        dit(ajouts.length >= 1 && ajouts.every((x) => x.n === '1') && !r.j.some((x) => x.type === 'nombre'), `${T} son nombre est le bon dès sa première image (aucun « au moins » provisoire)`, dire);
        dit(r.errs.length === 0, `${T} aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
      });
    }
  } finally { await b.close(); A.srv.close(); }
  const { ok, ko } = A.compte();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
