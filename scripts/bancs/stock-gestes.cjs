// Banc : LES GESTES FRÉQUENTS DU STOCK, DE L'ANNONCE ET DES FAVORIS (1er novembre).
// Julien : « tout doit être parfait, logique et simple d'utilisation ». Données INVENTÉES, 390 tactile et 1512 :
//   A. chercher le N° d'un article À RANGER dit qu'il n'est pas rangé et mène à « Ranger » (rien d'écrit avant le toucher ;
//      le toucher écrit CET article dans la case proposée) ; un N° absent du stock le dit ;
//   B. la case vide se nomme ; la fiche d'un article pas rangé propose de lui donner une place, jamais « Retirer de la case » ;
//      poser un article se DIT (le meuble et la case) ;
//   E. ranger dans une case OCCUPÉE demande (1er nov., audit X7), nomme l'occupant ; « Annuler » ne change rien ;
//   C. Annonces : ni résumé d'argent ni « À faire aujourd'hui » ; D. Messages et Favoris : une icône au trait, jamais ♡.
// ⚠️ 1er janv. 2027 : réécrit sur l'app d'aujourd'hui. « Cases » (`vrm_room`) et « Meubles » d'avant le 17 nov. ne sont plus montés ;
//   C s'INVERSE pour Ventes : depuis le 19 nov. (« ça doit être rangé dans les onglets dédiés », src/design/fusion.css masque
//   `[data-vinted-majournee]`), Ventes montre ses colis par son onglet « À expédier », plus par la carte « À faire aujourd'hui » ;
//   D : depuis le 23 déc. (onglets de site), Messages et Favoris sont deux onglets de la navigation.
// Lancer : BANC_PORT=8641 node scripts/bancs/stock-gestes.cjs (CAPTURES=dossier)
const path = require('path');
const A = require('./_stock-du-jour.cjs');
const PORT = Number(process.env.BANC_PORT) || 6481;
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const J = JSON.stringify;
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — le contrôle a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
const SLOTS = { 12: { m: 'mA', i: 6 } };
const base = () => A.nouvelleBase({ titres: { 12: 'Nike Air Max noir 42', 31: 'Salomon XT écru 43' }, meubles: [{ id: 'mA', name: 'Étagère salon', cols: 4, rows: 3 }], slots: SLOTS });
const meme = (s, v) => J(Object.entries(s).map(([k, x]) => [k, x.m, x.i]).sort()) === J(Object.entries(v).map(([k, x]) => [k, x.m, x.i]).sort());

(async () => {
  const srv = await A.demarrer(PORT), nav = await A.lancer();
  try {
    for (const tel of [true, false]) {
      const q = tel ? '390' : '1512'; console.log(`\n── ${q} px ──`);
      const stock = async () => { const b = base(), r = await A.ouvrir(nav, PORT, tel, b); if (!(await A.vient(r.pg, '[data-ar-ligne="31"]', 40000))) throw new Error('« À ranger » absent'); await r.pg.waitForTimeout(1500); return { ...r, b }; };
      const shot = (pg, n) => pg.screenshot({ path: path.join(A.CAPT, `stock-gestes-${n}-${q}.png`) }).catch(() => {});
      const ranger = async (pg) => { await A.toucher(pg, tel ? '[data-v4st-a-ranger]' : '[data-sr-lancer]'); await A.vient(pg, tel ? '[data-v4st-ranger="31"]' : '[data-sr-courant="31"]', 8000); await pg.waitForTimeout(800); };

      await essaie(`A ${q}`, async () => {
        const { ctx, pg, errs, b } = await stock(), n0 = A.numerosNuage(b);
        const champ = async (t) => { if (tel && !(await A.vis(pg, '[data-v4st-cherche]').count())) await A.toucher(pg, '[data-v4st-loupe]'); await A.vis(pg, tel ? 'input[data-v4st-cherche], [data-v4st-cherche] input' : '[data-sr-cherche]').first().fill(t); await pg.waitForTimeout(1000); };
        await champ('77'); dit(await A.vient(pg, tel ? '[data-v4st-rien]' : '[data-stock-rien]', 4000), `A. ${q} : un N° absent du stock le dit`);
        await champ('31');
        const ou = tel ? await A.attr(pg, '[data-v4st-res-paire="31"]', 'data-v4st-res-case') : await A.attr(pg, '[data-sr-reponse="31"]', 'data-sr-reponse-ou');
        dit(ou === (tel ? 'aranger' : 'non-range'), `A. ${q} : chercher un article à ranger dit qu'il n'a pas de case`, String(ou)); await shot(pg, 'cherche');
        // Téléphone : le résultat ouvre l'article (« À ranger »), son bouton « Ranger » ; ordinateur : « Ranger maintenant ».
        if (tel) { await A.toucher(pg, '[data-v4st-res-paire="31"]'); await A.vient(pg, '[data-v4st-ranger-paire="31"]', 5000); await pg.waitForTimeout(700); await A.toucher(pg, '[data-v4st-ranger-paire="31"]'); } else await A.toucher(pg, '[data-sr-ranger-maintenant]');
        dit(await A.vient(pg, tel ? '[data-v4st-ranger="31"]' : '[data-sr-courant="31"]', 6000), `A. ${q} : … et mène droit à « Ranger » pour CET article`);
        await pg.waitForTimeout(700); dit(meme(A.slotsNuage(b), SLOTS), `A. ${q} : rien n'est écrit avant le toucher`, J(A.slotsNuage(b)));
        await A.toucher(pg, tel ? '[data-v4st-poser]' : '[data-sr-ranger-ici]');
        dit(await A.attendre(() => meme(A.slotsNuage(b), { ...SLOTS, 31: { m: 'mA', i: 0 } })), `A. ${q} : le toucher range le N°31 dans la case proposée ; le N°12 n'a pas bougé`, J(A.slotsNuage(b)));
        dit(A.numerosNuage(b) === n0 && !errs.length, `A. ${q} : aucun numéro touché, aucune erreur d'app`, errs.join(' | ')); await ctx.close();
      });

      await essaie(`B ${q}`, async () => {
        const { ctx, pg, errs, b } = await stock();
        if (tel) await A.toucher(pg, '[data-v4st-ouvrir="mA"]'); else await ranger(pg);
        await pg.waitForTimeout(900);
        const nom = await A.attr(pg, tel ? '[data-v4st-case="A2"]' : '[data-sr-case="mA:1"]', 'aria-label');
        dit(tel ? /^A2 · Libre$/.test(String(nom)) : /(rangée 1|1re rangée).*(colonne 2|2e case|case 2)/i.test(String(nom)), `B. ${q} : la case vide se nomme par sa place`, String(nom));
        if (tel) await A.toucher(pg, '[data-v4st-retour]'), await pg.waitForTimeout(700), await ranger(pg);
        if (tel) { await A.toucher(pg, '[data-v4st-ranger] [data-v4st-case="A2"]'); await A.toucher(pg, '[data-v4st-poser="A2"]'); } else await A.toucher(pg, '[data-sr-case="mA:1"]');
        // Poser se DIT : le message (ou la ligne de la séance) qui nomme le N°, et où il est, dans les 3 s.
        const dite = await A.attendre(async () => (await pg.evaluate(() => [...document.querySelectorAll('.n-ile-titre, .vrm-toast, [role="status"], [data-sr-fait]')].filter((e) => e.getClientRects().length).map((e) => e.innerText))).some((t) => /N°\s?31/.test(t) && /Étagère\ssalon|\bA2\b/.test(t)), 3000);
        await shot(pg, 'pose');
        dit(await A.attendre(() => meme(A.slotsNuage(b), { ...SLOTS, 31: { m: 'mA', i: 1 } })), `B. ${q} : le N°31 est bien dans cette case`, J(A.slotsNuage(b)));
        dit(dite, `B. ${q} : poser l'article se DIT (le N°, le meuble ou la case)`);
        dit(!errs.length, `B. ${q} : aucune erreur d'app`, errs.join(' | ')); await ctx.close();
        // La fiche d'un article PAS rangé.
        const r = await A.ouvrir(nav, PORT, tel, base(), 'cat_annonces'); await A.vient(r.pg, `[data-carte-annonce="${A.idDe(31)}"]`, 30000); await r.pg.waitForTimeout(1500);
        const c = `[data-carte-annonce="${A.idDe(31)}"]`; await A.toucher(r.pg, tel ? c + ' .n-ar-ouvrir' : c); await r.pg.waitForTimeout(1800);
        if (tel) { await A.toucher(r.pg, '[data-fd-v4-plus]'); await r.pg.waitForTimeout(900); await A.toucher(r.pg, '[data-fd-v4-infos]'); await r.pg.waitForTimeout(900); }
        const t = await r.pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length); return d.map((e) => e.innerText).join(' ').replace(/\s+/g, ' '); });
        dit(/Place Ajouter/.test(t) && !/Retirer de la case|Déplacer/.test(t), `B. ${q} : article pas rangé ⇒ la fiche propose d'ajouter sa place, ni « Déplacer » ni « Retirer de la case »`, (/.{20}Place.{30}/.exec(t) || [t.slice(0, 120)])[0]);
        await shot(r.pg, 'fiche'); await r.ctx.close();
      });

      await essaie(`E ${q}`, async () => {
        const { ctx, pg, errs, b } = await stock(); await ranger(pg);
        const viser12 = async () => { if (tel) { await A.toucher(pg, '[data-v4st-ranger] [data-v4st-case="A7"]'); await A.toucher(pg, '[data-v4st-poser="A7"]'); } else await A.toucher(pg, '[data-sr-case="mA:6"]'); return A.vient(pg, '[data-ask-choix]', 4000); };
        const demande = await viser12(); await pg.waitForTimeout(500);
        dit(demande, `E. ${q} : poser sur une case occupée DEMANDE`);
        const f = demande ? await pg.evaluate(() => { const c = document.querySelector('[data-ask-choix]'); return { t: c.parentElement.innerText, o: [...c.querySelectorAll('[data-choix]')].map((x) => x.getAttribute('data-choix')) }; }) : { t: '', o: [] };
        dit(/N°12/.test(f.t) && f.o.includes('aranger') && f.o.includes('choisir'), `E. ${q} : … nomme l'occupant N°12 et propose où le mettre`, J(f.o)); await shot(pg, 'occupee');
        dit(meme(A.slotsNuage(b), SLOTS), `E. ${q} : rien n'est écrit avant la réponse`);
        const annuler = pg.locator('button', { hasText: /^Annuler/ }).locator('visible=true').last(); if (tel) await annuler.tap({ timeout: 5000 }); else await annuler.click({ timeout: 5000 });
        await pg.waitForTimeout(1800); dit(meme(A.slotsNuage(b), SLOTS) && meme(await A.slotsIci(pg), SLOTS), `E. ${q} : « Annuler » ne change rien`, J(await A.slotsIci(pg)));
        await A.attendre(async () => !(await pg.locator('.n-ile-titre').count()), 12000);   // un message à la fois : celui d'« Annuler » d'abord
        await viser12(); await pg.waitForTimeout(500); await A.toucher(pg, '[data-ask-choix] [data-choix="aranger"]');
        const dite = await A.attendre(async () => (await pg.evaluate(() => [...document.querySelectorAll('.n-ile-titre, .vrm-toast')].filter((e) => e.getClientRects().length).map((e) => e.innerText))).some((t) => /N°\s?31/.test(t) && /N°\s?12/.test(t) && /À\sranger/.test(t)), 4000);
        dit(await A.attendre(() => meme(A.slotsNuage(b), { 31: { m: 'mA', i: 6 } })), `E. ${q} : « À ranger » : le N°31 prend la case, le N°12 en sort`, J(A.slotsNuage(b)));
        dit(dite, `E. ${q} : … et le message dit où est le N°12`);
        dit(!errs.length, `E. ${q} : aucune erreur d'app`, errs.join(' | ')); await ctx.close();
      });

      await essaie(`C ${q}`, async () => {
        const argent = (pg) => pg.evaluate(() => [...document.querySelectorAll('.vrm-summary-strip, [data-vinted-majournee]')].filter((e) => e.getClientRects().length).map((e) => e.className || 'majournee'));
        const r = await A.ouvrir(nav, PORT, tel, base(), 'cat_annonces'); const la = await A.vient(r.pg, '[data-carte-annonce]', 30000); await r.pg.waitForTimeout(2000);
        const a = await argent(r.pg); const t = await r.pg.evaluate(() => document.querySelector('main, .vrm-main').innerText);
        dit(la && !a.length && !/À faire aujourd['’]hui|bénéfice/i.test(t), `C. ${q} : Annonces ne montre ni résumé d'argent ni « À faire aujourd'hui »`, J(a)); await shot(r.pg, 'annonces'); await r.ctx.close();
        const v = await A.ouvrir(nav, PORT, tel, base(), 'plat_vinted'); const lv = await A.vient(v.pg, '[data-tache="ventes"]', 30000); await v.pg.waitForTimeout(2000);
        const av = await argent(v.pg); const tv = lv ? await A.vis(v.pg, '[data-tache="ventes"]').first().innerText() : '';
        dit(lv && !av.length && /À expédier/.test(tv), `C. ${q} : Ventes montre « À expédier » dans son onglet, sans carte « À faire aujourd'hui »`, J(av));
        dit(!r.errs.length && !v.errs.length, `C. ${q} : aucune erreur d'app`, [...r.errs, ...v.errs].join(' | ')); await v.ctx.close();
      });

      await essaie(`D ${q}`, async () => {
        const r = await A.ouvrir(nav, PORT, tel, base(), 'cat_annonces'); await A.vient(r.pg, '[data-carte-annonce]', 30000); await r.pg.waitForTimeout(1500);
        const d = await r.pg.evaluate(() => [...document.querySelectorAll('nav button, nav a')].filter((e) => e.getClientRects().length).map((e) => ({ t: e.innerText.replace(/\s+/g, ' ').trim(), svg: e.querySelectorAll('svg').length })).filter((x) => /^(Messages|Favoris( et offres)?)( \d+)?$/.test(x.t)));
        dit(d.length === 2 && d.every((x) => x.svg === 1), `D. ${q} : Messages et Favoris portent chacun une icône au trait`, J(d));
        const m = await A.ouvrir(nav, PORT, tel, base(), 'messages'); await A.vient(m.pg, '[data-tache="messages"]', 30000); await m.pg.waitForTimeout(1500);
        const c = await m.pg.evaluate(() => /[♡♥]/.test(document.body.innerText)); dit(!c, `D. ${q} : aucun caractère ♡ à l'écran Messages`);
        dit(!r.errs.length && !m.errs.length, `D. ${q} : aucune erreur d'app`, [...r.errs, ...m.errs].join(' | ')); await r.ctx.close(); await m.ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc a tourné', String(e && e.message || e)); }
  finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ gestes du stock : ${ko} rouge(s)` : '\n✅ gestes du stock : tout est vert');
  process.exit(ko ? 1 : 0);
})();
