// Banc : L'ASSISTANT DU STOCK (26 octobre). Julien : « on n'a pas d'agent qui aide pour créer la pièce et pour gérer comment on
// range ». Articles INVENTÉS, à 1512 et 390 tactile :
//  A. stock sans meuble : l'assistant est proposé, visible, pose ses questions une à une et connaît le nombre d'articles (12) ;
//     le plan les loge ; RIEN n'est créé avant « Appliquer ce plan » ; puis le meuble du plan, et lui seul ;
//  B. tout ranger : les 12 sont proposés ; rien avant le toucher ; à la fin chaque N° est rangé UNE fois, aucun N° de fiche changé ;
//  C. fermer sans ranger n'écrit rien ; l'assistant dans un stock déjà meublé AJOUTE, l'ancien meuble et ses cases ne bougent pas ;
//  D. depuis la liste : toucher un article ouvre le même « Ranger », pour lui ;
//  E. AU CLAVIER (ordinateur) : un chiffre tapé n'importe où ouvre la recherche ; un article pas rangé y est proposé à ranger ; un N°
//     déjà rangé est MONTRÉ, pas rangé deux fois ; un N° hors stock n'est JAMAIS rangé, et c'est dit ; Échap vide la recherche.
// ⚠️ 1er janv. 2027 : réécrit sur le Stock d'aujourd'hui. « Ma pièce » en 3D (murs, mètres, porte, meubles qui se croisent) n'est plus
//   montée : l'assistant est la conversation du 28 nov. (src/rangement/, docs/passation/2026-11-28-agent-rangement.md), un meuble n'a
//   plus de position en mètres (les contrôles « 4 × 3 m », « aucun meuble n'en traverse un autre » n'ont plus d'objet). « Tout ranger
//   d'un geste » et « N° + Entrée range » (Échap ressort) n'existent plus : on range un article à la fois (un toucher chacun).
// Lancer : BANC_PORT=8643 node scripts/bancs/stock-assistant.cjs (SEUL=A,B… ; CAPTURES=dossier)
const path = require('path');
const A = require('./_stock-du-jour.cjs');
const PORT = Number(process.env.BANC_PORT) || 7121;
let ko = 0;
const fait = (k) => !process.env.SEUL || process.env.SEUL.split(',').includes(k);
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — le contrôle a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
const J = JSON.stringify;
const NUMS = Array.from({ length: 12 }, (_, i) => String(i + 1)), TITRES = Object.fromEntries(NUMS.map((n) => [n, 'Article inventé ' + n + ' 42']));
const UN = [{ id: 'mA', name: 'Étagère A', cols: 4, rows: 4 }];
const base = (o) => A.nouvelleBase({ titres: TITRES, ...o });
const meubles = (b) => b.main.main.vrm_meubles || [];
// Répondre à l'assistant guidé : `rep` donne la réponse d'une question connue, sinon le premier choix, sinon « 4 ».
async function entretien(pg, rep = {}) {
  const posees = []; let multiples = 0;
  for (let k = 0; k < 20; k++) {
    if (await A.vis(pg, '[data-rgt-apercu]').count()) break;
    await A.attendre(async () => { const q = await A.attr(pg, '[data-rgt-question]', 'data-rgt-question'); return q && q !== posees[posees.length - 1] || await A.vis(pg, '[data-rgt-apercu]').count(); }, 6000);
    if (await A.vis(pg, '[data-rgt-apercu]').count()) break;
    const q = await A.attr(pg, '[data-rgt-question]', 'data-rgt-question'); if (!q) break; posees.push(q); if (await A.vis(pg, '[data-rgt-question]').count() !== 1) multiples++;
    const v = Array.isArray(rep[q]) ? rep[q].shift() : rep[q], ch = A.vis(pg, v && v.choix ? `[data-rgt-choix="${v.choix}"]` : '[data-rgt-choix]');
    if (!(v && v.texte) && await ch.count()) await ch.first().click({ timeout: 6000 });
    else { await A.vis(pg, '[data-rgt-saisie]').first().fill((v && v.texte) || '4'); await A.toucher(pg, '[data-rgt-envoyer]'); }
    await pg.waitForTimeout(500);
  }
  return { posees, multiples };
}

(async () => {
  const srv = await A.demarrer(PORT), nav = await A.lancer();
  for (const W of [1512, 390]) {
    const T = ' [' + W + ']', tel = W === 390, shot = (pg, n) => pg.screenshot({ path: path.join(A.CAPT, `stock-assistant-${n}-${W}.png`) }).catch(() => {});
    const ouvrirStock = async (b, sel) => { const r = await A.ouvrir(nav, PORT, tel, b); if (!(await A.vient(r.pg, sel, 40000))) throw new Error('le Stock n’est pas arrivé (' + sel + ')'); await r.pg.waitForTimeout(2000); return r; };
    // Téléphone : rien de rangé ⇒ le nombre porte `data-v4st-a-ranger`, le geste est « Aucun rangé · Ranger » (`data-v4-case="paires"`).
    const LANCER = tel ? 'button[data-v4st-a-ranger], button[data-v4-case="paires"]' : '[data-sr-lancer]', POSER = tel ? '[data-v4st-poser]' : '[data-sr-ranger-ici]', COURANT = tel ? '[data-v4st-ranger]' : '[data-sr-courant]', ATTR = tel ? 'data-v4st-ranger' : 'data-sr-courant';

    if (fait('A')) await essaie('A' + T, async () => {
      const b = base(), n0 = A.numerosNuage(b), { ctx, pg, errs } = await ouvrirStock(b, '[data-creer-meuble]');
      const dans = (s) => A.vis(pg, s).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1; }).catch(() => false);
      dit(await dans('[data-creer-meuble]'), 'stock sans meuble : le geste pour en créer un est visible SANS défiler' + T);
      if (tel) await A.parPlus(pg, '[data-rgt-ouvrir]'); else { dit(await dans('[data-rgt-ouvrir="vide"]'), '… et l’assistant aussi' + T); await A.toucher(pg, '[data-rgt-ouvrir="vide"]'); }
      await A.vient(pg, '[data-rgt-question]', 9000); await pg.waitForTimeout(600); await shot(pg, 'question');
      const e = await entretien(pg); dit(e.posees.length >= 3 && e.multiples === 0, 'l’assistant pose ses questions une à la fois' + T, e.posees.join(' · '));
      dit(await A.vient(pg, '[data-rgt-apercu]', 8000), 'le plan est dessiné' + T); const n = Number(await A.attr(pg, '[data-rgt-apercu]', 'data-rgt-apercu')), places = Number(await A.attr(pg, '[data-rgt-apercu]', 'data-rgt-places'));
      const resume = await A.vis(pg, '[data-rgt-resume]').first().innerText().catch(() => ''); await shot(pg, 'plan');
      dit(/\b12\b/.test(resume), 'le plan connaît le nombre d’articles du stock (12), sans le demander' + T, resume);
      dit(n >= 1 && places >= 12, 'le plan loge les 12 articles' + T, `${n} meuble(s), ${places} places`);
      dit(meubles(b).length === 0, 'rien n’est créé avant « Appliquer ce plan »' + T); await A.vis(pg, '[data-rgt-appliquer]').first().scrollIntoViewIfNeeded(); dit(await dans('[data-rgt-appliquer]'), '« Appliquer ce plan » est à l’écran' + T);
      await A.toucher(pg, '[data-rgt-appliquer]'); await A.attendre(() => meubles(b).length > 0);
      dit(meubles(b).length === n && meubles(b).reduce((t, m) => t + m.cols * m.rows, 0) === places, 'les meubles du plan, et eux seuls, sont créés' + T, J(meubles(b).map((m) => [m.name, m.cols, m.rows])));
      dit(J(A.slotsNuage(b)) === '{}' && A.numerosNuage(b) === n0, 'aucun article rangé tout seul, aucun numéro changé' + T); await pg.waitForTimeout(1500);
      await pg.keyboard.press('Escape'); dit(await A.vient(pg, LANCER, 8000), 'après la création : « Ranger » est proposé' + T);
      dit(!errs.length, 'aucune erreur de page (A)' + T, errs.join(' | ')); await ctx.close();
    });

    if (fait('B')) await essaie('B' + T, async () => {
      const b = base({ meubles: UN }), n0 = A.numerosNuage(b), { ctx, pg, errs } = await ouvrirStock(b, LANCER);
      dit((await A.attr(pg, tel ? '[data-v4st-a-ranger]' : LANCER, tel ? 'data-v4st-a-ranger' : 'data-sr-lancer')) === '12', '« Ranger » propose les 12' + T);
      await A.toucher(pg, LANCER); await A.vient(pg, COURANT, 8000); await pg.waitForTimeout(900); await shot(pg, 'ranger');
      dit(J(A.slotsNuage(b)) === '{}', 'rien n’est rangé avant son toucher' + T);
      const ordre = [];
      for (let k = 0; k < 12; k++) { const c = await A.attr(pg, COURANT, ATTR); ordre.push(c); await A.toucher(pg, POSER); await A.attendre(async () => { const l = A.vis(pg, COURANT); return !(await l.count()) || (await l.first().getAttribute(ATTR)) !== c; }, 5000); await pg.waitForTimeout(600); }   // 600 ms : plus court, c'est un double toucher, ignoré exprès (src/clicsSurs.js)
      dit(J(ordre) === J(NUMS), 'les numéros qui se suivent se rangent à la suite' + T, ordre.join(','));
      const ok = await A.attendre(() => Object.keys(A.slotsNuage(b)).length === 12), s = A.slotsNuage(b), cases = Object.values(s).map((x) => x.m + ':' + x.i);
      dit(ok && NUMS.every((n) => s[n]) && new Set(cases).size === 12, 'les 12 numéros sont rangés, chacun une fois, chacun SA case' + T, cases.join(' '));
      dit(A.numerosNuage(b) === n0, 'aucun numéro de fiche n’a changé' + T); await pg.waitForTimeout(2200);
      dit(await A.vis(pg, '[data-sr-lancer], [data-ar-ligne]').count() === 0 && !(Number(await A.attr(pg, '[data-v4st-a-ranger]', 'data-v4st-a-ranger')) > 0), 'plus rien à ranger : le geste s’en va' + T);
      dit(!errs.length, 'aucune erreur de page (B)' + T, errs.join(' | ')); await ctx.close();
    });

    if (fait('C')) await essaie('C' + T, async () => {
      const S0 = { 1: { m: 'mA', i: 0 } }, b = base({ meubles: UN, slots: S0 }), { ctx, pg, errs } = await ouvrirStock(b, LANCER);
      await A.toucher(pg, LANCER); await A.vient(pg, COURANT, 8000); await pg.waitForTimeout(900);
      if (tel) await A.toucher(pg, '[data-v4st-retour]'); else await pg.keyboard.press('Escape'); await pg.waitForTimeout(2000);
      dit(await A.vis(pg, COURANT).count() === 0 && J(A.slotsNuage(b)) === J(S0), 'fermer « Ranger » : rien n’est rangé' + T, J(A.slotsNuage(b)));
      if (tel) await A.parPlus(pg, '[data-rgt-ouvrir]'); else { await pg.locator('.vrm-main button', { hasText: /^Meubles/ }).locator('visible=true').first().click({ timeout: 8000 }); await A.toucher(pg, '[data-rgt-ouvrir=""]'); } await A.vient(pg, '[data-rgt-question]', 9000);
      const e = await entretien(pg, { mode: { choix: 'modifier' }, changer: [{ choix: 'ajouterMeuble' }, { choix: 'fini' }], quellePiece: { choix: 'nouvelle' }, nomPiece: { texte: 'Cave' } });
      dit(await A.vient(pg, '[data-rgt-apercu]', 8000), 'stock déjà meublé : le plan ajoute un meuble' + T, e.posees.join(' · ')); dit(J(meubles(b).map((m) => m.id)) === '["mA"]', '… rien d’écrit avant « Appliquer »' + T);
      await A.toucher(pg, '[data-rgt-appliquer]'); await A.attendre(() => meubles(b).length > 1); const m = meubles(b), a = m.find((x) => x.id === 'mA');
      dit(m.length >= 2 && m.some((x) => x.piece === 'Cave') && a && a.cols === 4 && a.rows === 4 && J(A.slotsNuage(b)) === J(S0), 'un NOUVEAU meuble dans « Cave » ; l’ancien et ses cases ne bougent pas' + T, J(m.map((x) => [x.name, x.piece || '', x.cols, x.rows])));
      dit(!errs.length, 'aucune erreur de page (C)' + T, errs.join(' | ')); await ctx.close();
    });

    if (fait('D')) await essaie('D' + T, async () => {
      const b = base({ meubles: UN }), { ctx, pg, errs } = await ouvrirStock(b, '[data-ar-ligne="2"]');
      await A.toucher(pg, tel ? '[data-ar-ligne="2"]' : '[data-sr-ligne="2"] button:has-text("Ranger")');
      dit(await A.vient(pg, tel ? '[data-v4st-ranger="2"]' : '[data-sr-courant="2"]', 8000), 'depuis la liste : « Ranger » s’ouvre pour CET article (N°2)' + T); await pg.waitForTimeout(800);
      await A.toucher(pg, POSER); const ok = await A.attendre(() => A.slotsNuage(b)['2']); dit(ok && Object.keys(A.slotsNuage(b)).length === 1, '… et le toucher range lui seul' + T, J(A.slotsNuage(b)));
      dit(!errs.length, 'aucune erreur de page (D)' + T, errs.join(' | ')); await ctx.close();
    });

    if (!tel && fait('E')) await essaie('E' + T, async () => {
      const S0 = { 5: { m: 'mA', i: 2 } }, b = base({ meubles: UN, slots: S0 }), n0 = A.numerosNuage(b), { ctx, pg, errs } = await ouvrirStock(b, LANCER);
      await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.keyboard.press('Numpad5'); await pg.waitForTimeout(900);
      const foc = await pg.evaluate(() => (document.activeElement && document.activeElement.hasAttribute('data-sr-cherche') ? document.activeElement.value : null)); dit(foc === '5', 'un chiffre du pavé tapé n’importe où ouvre la recherche du N°' + T, String(foc));
      dit((await A.attr(pg, '[data-sr-reponse="5"]', 'data-sr-reponse-ou')) === 'Étagère A|1|3', 'un N° déjà rangé est MONTRÉ à sa case' + T); await pg.keyboard.press('NumpadEnter'); await pg.waitForTimeout(1500);
      dit(J(A.slotsNuage(b)) === J(S0), '… et Entrée ne le range pas une deuxième fois' + T, J(A.slotsNuage(b)));
      const champ = A.vis(pg, '[data-sr-cherche]').first(); await champ.focus(); await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); dit(await champ.inputValue() === '', 'Échap vide la recherche' + T);
      await champ.focus(); for (const k of ['1', '2']) await pg.keyboard.press(k); await pg.waitForTimeout(900);
      dit((await A.attr(pg, '[data-sr-reponse="12"]', 'data-sr-reponse-ou')) === 'non-range' && await A.vis(pg, '[data-sr-ranger-maintenant]').count() === 1, 'à la suite : le N°12, pas rangé, est proposé à ranger' + T);
      await pg.keyboard.press('Escape'); for (const k of ['9', '9', '9', 'Enter']) await pg.keyboard.press(k);
      dit(await A.vient(pg, '[data-stock-rien]', 4000) && J(A.slotsNuage(b)) === J(S0), 'un N° hors stock n’est JAMAIS rangé, et c’est dit' + T);
      dit(A.numerosNuage(b) === n0 && !errs.length, 'aucun numéro de fiche changé, aucune erreur de page (E)' + T, errs.join(' | ')); await ctx.close();
    });
  }
  await nav.close(); srv.close();   // (le pavé de Playwright n'a pas de « Verr Num » : seul le 1er chiffre, lu par son code, peut y être un Numpad)
  console.log(ko ? `\n❌ assistant du stock : ${ko} rouge(s)` : '\n✅ assistant du stock : tout est vert');
  process.exit(ko ? 1 : 0);
})();
