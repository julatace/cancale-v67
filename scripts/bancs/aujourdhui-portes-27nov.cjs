// (31 déc.) Horloge posée (un jour ordinaire), puis le 1er janvier à 0 h 30 : aucun article vendu CE mois ⇒ « 0 € » LU, aucune porte « prix manquants ».
const NOUVEL_AN = require('./_deux-horloges.cjs')(__filename, { VUES: '390' });
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Banc : TROIS PORTES SUR AUJOURD'HUI (27 nov., Julien : « Vas-y fais tout »). L'app RENDUE (dist/), la base INVENTÉE du
//  banc aujourdhui-moins-texte (ses captures iPhone : un compte, l'ordinateur éteint depuis 07:37), plus :
//   2  BÉNÉFICE « — »  — aucune vente n'a de prix d'achat (la base n'en pose aucun) : le « — » du bénéfice dit COMBIEN de prix
//                        manquent (`data-pil-prix-manquants` = le nombre de ventes de la fenêtre sans prix, `data-v2-prix-manquants`
//                        sur la tuile) et c'est LA porte : la toucher ouvre la saisie en série (`data-v2-prix-achat-serie`… ou
//                        l'écran qui la porte) ; le nombre rendu = celui publié (`vrm_benefice_jours`), jamais un autre ;
//   3  LECTURE ANCIENNE — les lectures du compte datent de 5 jours (`capturedAt`) : UNE ligne « Vinted pas lu depuis 5 jours »,
//                        le geste dessous, « Pourquoi ? » replié, « Compris » ≥ 44 px la range ; rechargée : toujours rangée ; le
//                        compte relu puis vieux de 6 jours (autre lecture) : elle revient (§2.10 — jamais une carte récurrente) ;
//   4  ORDINATEUR ÉTEINT — « Ordinateur éteint · 07:37 » : UNE phrase visible de 8 mots au plus, « Pourquoi ? » replié qui dit ce
//                        qui ne marche pas (À distance, lecture de Vinted) et quoi faire (le navigateur où est l'extension).
//  Jugé sur les data-* et les nombres rendus. 390 tactile et 1512, clair et sombre. `SHOTS=dossier` (captures à regarder),
//  `BANC_DIST` (l'AVANT : rouge attendu).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { baseCapture, ouvrir } = require('./aujourdhui-moins-texte.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-aujourdhui-portes');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const J = 864e5;
// Les dates de lecture, FIXES pour tout le banc : la dernière lecture du compte (5 j) et une AUTRE lecture (6 j).
const T5 = Date.now() - 5 * J - 3600e3, T6 = T5 - J;
const vieillir = (b, t) => { for (const r of b.rows) if (new RegExp(`^harvest_${b.attendu.uid}_`).test(r.id) && r.data) r.data.capturedAt = new Date(t).toISOString(); };

const RELEVE = () => {
  const vu = (e) => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().width > 1;
  const h = (e) => (e ? Math.round(e.getBoundingClientRect().height) : 0);
  // (28 nov., boutons-donnees-2) La zone AU DOIGT : la boîte, étendue par un ::before / ::after posé en absolu (la porte du
  // héros prend la hauteur de son texte — une ou deux lignes — et sa cible est son ::after : avant, une hauteur plancher de
  // 44 et des marges négatives la faisaient remonter sur « Bénéfice »).
  const zone = (e) => { if (!e) return 0; const r = e.getBoundingClientRect(); let z = r.height;
    for (const ps of ['::before', '::after']) { const p = getComputedStyle(e, ps); if (p.content && p.content !== 'none' && p.position === 'absolute') { z = Math.max(z, r.height - (parseFloat(p.top) || 0) - (parseFloat(p.bottom) || 0)); } }
    return Math.round(z); };
  const mots = (e) => (e && e.innerText || '').trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const pil = document.querySelector('[data-pil-prix-manquants]');
  const porte = pil ? pil.querySelector('[data-heros-porte]') : null;
  const tuile = document.querySelector('[data-v2-prix-manquants]');
  const la = document.querySelector('[data-lecture-ancienne]');
  const ord = document.querySelector('[data-adist-jour="eteint"]');
  const rg = ord ? ord.querySelector('[data-adist-jour-rangee]') : null;
  const sous = rg ? rg.querySelector('.n-rangee-sous') : null;
  const pq = ord ? ord.querySelector('details[data-adist-jour-pourquoi]') : null;
  let pub = null; try { pub = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); } catch (_) {}
  return {
    prix: pil ? { n: pil.getAttribute('data-pil-prix-manquants'), texte: (porte || pil).innerText.replace(/\s+/g, ' '), porte: !!porte, hPorte: zone(porte), hBoite: h(porte) } : null,
    tuile: tuile ? { n: tuile.getAttribute('data-v2-prix-manquants'), porte: tuile.getAttribute('data-v2-porte'), texte: tuile.innerText.replace(/\s+/g, ' ') } : null,
    lecture: la ? { cle: la.getAttribute('data-lecture-ancienne'), jours: la.getAttribute('data-lecture-ancienne-jours'), vu: vu(la), titre: (la.querySelector('.n-rangee-titre') || {}).innerText || '', sous: (la.querySelector('.n-rangee-sous') || {}).innerText || '',
      pourquoi: !!la.querySelector('details[data-lecture-ancienne-pourquoi]:not([open])'), hCompris: h(la.querySelector('[data-lecture-ancienne-compris]')) } : null,
    nLecture: document.querySelectorAll('[data-lecture-ancienne]').length,
    // Où vit chaque ligne (le rapport dit où est le double, s'il y en a un).
    ouLecture: [...document.querySelectorAll('[data-lecture-ancienne]')].map((e) => { const ch = []; for (let p = e.parentElement; p && ch.length < 10; p = p.parentElement) ch.push(p.tagName.toLowerCase() + (typeof p.className === 'string' && p.className ? '.' + p.className.split(' ')[0] : '') + [...p.attributes].filter((x) => x.name.startsWith('data-')).slice(0, 2).map((x) => '[' + x.name + ']').join('')); return ch.join('<'); }),
    ordi: ord ? { titre: (rg.querySelector('.n-rangee-titre') || {}).innerText || '', sous: sous ? sous.innerText : '', motsSous: mots(sous), sousVu: vu(sous), pourquoi: !!pq, ferme: !!pq && !pq.open,
      manque: pq ? (pq.querySelector('[data-adist-pourquoi="manque"]') || {}).textContent || '' : '', geste: pq ? (pq.querySelector('[data-adist-pourquoi="geste"]') || {}).textContent || '' : '',
      hSummary: pq ? h(pq.querySelector('summary')) : 0 } : null,
    pubOk: !!pub,
  };
};

const LIRE_VENDU = () => { const c = document.querySelector('[data-q4-cle="vendu"]'); return { porte: [...document.querySelectorAll('[data-v2-prix-manquants]')].filter((e) => e.getClientRects().length).length, c: c ? c.getAttribute('data-q4-c') || '' : null, texte: c ? (c.querySelector('.q4-n') || c).innerText : '', ecran: (document.querySelector('.vrm-main') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 400) }; };
// posé = un montant OU « — » écrit (pendant la lecture, la case est une forme sans texte)
const VENDU_POSE = () => { const c = document.querySelector('[data-q4-cle="vendu"]'); const n = c && c.querySelector('.q4-n'); return !!n && /^[\d—]/.test(n.innerText.trim()) && getComputedStyle(c).visibility === 'visible'; };
// (30 nov., décision de Julien « ok fais tout ») Les lignes « pas lu depuis N jours » et « Ordinateur éteint » vivent dans la
// feuille « N choses à régler » d'Aujourd'hui (src/aujourdhui/AlertesGroupees.jsx) : on la touche, puis on juge la même règle.
const ouvrirAlertes = async (p) => {
  const b = p.locator('[data-alertes-ouvrir]').first();
  if (!(await b.count().catch(() => 0))) return false;
  await b.click().catch(() => {});
  await p.waitForSelector('[data-alertes-feuille] [data-alertes-feuille-corps] [data-alerte-groupee]', { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(600);
  return true;
};
const fermerAlertes = async (p) => { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(600); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of String(process.env.VUES || '390,1512').split(',').map(Number)) for (const th of ['clair', 'sombre']) {
      const nom = `${W}-${th}`;
      console.log(`\n▶ ${nom}`);
      // (21 déc., CI) La base GARDE ce que l'app écrit dans `main` (`garderEcritures`, design-passe.cjs), comme la vraie base. Sans
      // lui, la relecture du nuage (fusion à trois voies) voyait `vrm_benefice_jours` « retiré ailleurs » et l'EFFAÇAIT (mesuré :
      // removeItem par la fusion vers 12 s, republiée ~1 s plus tard par Ma journée) ; quand le banc quittait Ma journée dans ce
      // trou, Argent restait sans bénéfice (« porte absente », 1512 sombre en CI). Une base qui oublie était la fiction.
      const b = baseCapture(); b.garderEcritures = true; vieillir(b, T5);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: th === 'sombre', style: '', b });
      await pg.waitForFunction(() => !!document.querySelector('[data-lecture-ancienne]'), null, { timeout: 30000 }).catch(() => {});
      // (19 déc., train) 30 s, comme la lecture ancienne juste au-dessus : sous une CI chargée l'état « éteint » arrivait après 15 s.
      await pg.waitForFunction(() => !!document.querySelector('[data-adist-jour="eteint"]'), null, { timeout: 30000 }).catch(() => {});
      // (9 déc., maquettes v4 01 et 19) Au téléphone v4, Aujourd'hui n'a que Scanner et Messages en haut : la ligne « N choses à
      // régler » et sa feuille vivent EN TÊTE DE MESSAGES (la bulle d'Aujourd'hui y mène, sa pastille compte les alertes). Le banc
      // y va par la bulle, comme Julien, puis juge la même règle. Ailleurs (ordinateur, ancien design), Aujourd'hui.
      const v4tel = W < 760 && !!(await pg.$('[data-v4-rond]'));
      // (14 déc., ordi-sobre — Julien : « pareil que l'iPhone ») À l'ordinateur aussi, Aujourd'hui est la v4 (maquette 50) : le
      // bénéfice n'y est plus, sa porte « N prix manquants » se juge dans Argent comme au téléphone. « N choses à régler » reste
      // SOUS le titre d'Aujourd'hui (la coque de l'ordinateur ne la pose pas en tête de Messages). C'est l'ÉCRAN qui décide.
      const v4ordi = W >= 760 && !!(await pg.$('[data-v4-journee]'));
      const v4 = v4tel || v4ordi;
      // (20 déc., portes-aujourdhui) Aller sur l'onglet se PROUVE par l'écran affiché (`data-ecran`) : sous une CI chargée, le
      // premier toucher pouvait tomber avant que la barre réponde (l'écran restait Aujourd'hui, la porte « absente » : null). On
      // retouche tant que l'écran n'est pas le bon (3 fois au plus), on n'abaisse aucune exigence.
      const surEcran = (id) => pg.evaluate((id) => { const m = document.querySelector('.vrm-main'); return !!m && m.getAttribute('data-ecran') === id; }, id);
      const allerOnglet = async (id) => { const sel = v4tel ? `nav[data-n-onglets] [data-nav-entree="${id}"]` : `[data-nav-entree="${id}"]:visible`;
        for (let essai = 0; essai < 3 && !(await surEcran(id)); essai++) {
          // (30 déc., CI) Navigation par espaces (23 déc., décision de Julien, docs/passation/2026-12-23-navigation-sites.md) : la
          // bulle Messages ouvre Messages DANS l'espace Vinted, dont la barre porte les rubriques du site (Annonces · Ventes · Achats ·
          // Messages · Favoris), plus Argent. Comme Julien, on sort de l'espace par sa flèche « ‹ » (`data-esp-retour`) avant de
          // toucher l'onglet du niveau 1 ; on attend le FAIT (l'onglet dans la barre), la règle jugée est la même.
          if (!(await pg.locator(sel).count()) && (await pg.locator('[data-esp-retour]:visible').count())) {
            await pg.locator('[data-esp-retour]:visible').first().click({ timeout: 10000 }).catch(() => {});
            await pg.waitForSelector(sel, { timeout: 15000 }).catch(() => {});
          }
          await pg.locator(sel).first().click({ timeout: 10000 }).catch(() => {});
          await pg.waitForFunction((id) => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran') === id; }, id, { timeout: 15000 }).catch(() => {});
        } };
      const versAlertes = async (p) => { if (!v4tel) return; await p.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'messages' }))).catch(() => {});   // (31 déc., v19 — Julien : « enlève le logo avec les messages en haut ») plus de rond Messages en tête
       
        await p.waitForFunction(() => document.querySelector('.vrm-main') && document.querySelector('.vrm-main').getAttribute('data-ecran') === 'messages', null, { timeout: 15000 }).catch(() => {});
        await p.waitForSelector('[data-alertes-ligne]', { timeout: 15000 }).catch(() => {}); };
      await versAlertes(pg);
      // (1er janv., §6.5) les deux alertes arrivent chacune avec SA lecture : on attend qu'elles soient deux, 15 s au plus (jamais là ⇒ rouge).
      await pg.waitForFunction(() => { const l = document.querySelector('[data-alertes-ligne]'); return !!l && Number(l.getAttribute('data-alertes-ligne')) >= 2; }, null, { timeout: 15000 }).catch(() => {});
      const ligneN = await pg.evaluate(() => { const l = document.querySelector('[data-alertes-ligne]'); return l ? Number(l.getAttribute('data-alertes-ligne')) : null; });
      dit(ligneN >= 2, `${nom} : 1 la ligne « N choses à régler » compte la lecture ancienne et l'ordinateur éteint`, ligneN);
      await ouvrirAlertes(pg);
      const r = await pg.evaluate(RELEVE);
      if (process.env.SONDE) console.log(JSON.stringify(r, null, 1));
      // 2. Bénéfice « — » : N prix manquants, la porte. (8 déc., maquette v3) Au téléphone le héros de pilotage n'est plus sur
      // Aujourd'hui : la porte est la tuile « Net » des Chiffres, sur le MOIS (le jour n'a aucune vente dans cette base : la tuile
      // dit « aucune vente », juste). On choisit « Mois », et la tuile doit dire le nombre, être un VRAI bouton de 44 px.
      const tel = W < 760;
      let q = r.prix, porteOk = !!(r.prix && r.prix.porte), hDoigt = r.prix ? r.prix.hPorte : 0;
      if (tel || v4ordi) {
        // (21 déc., CI) Le bénéfice d'Argent CONSOMME la publication `vrm_benefice_jours` dont Ma journée (Ventes) est le
        // propriétaire (§11) ; un écran quitté est GELÉ et ne publie plus (src/ecransGardes.jsx). La publication attend ses lectures
        // (eBay, Leboncoin, versements, lots) : sous une CI chargée elle arrivait après que le banc eut quitté Ma journée (le texte
        // « stable » n'en dit rien) — Argent restait sans bénéfice, la porte absente (rouge un passage sur quelques-uns, à 1512).
        // On attend le FAIT (la publication posée), 30 s au plus, comme les autres attentes du banc ; la règle jugée est la même.
        const publie = await pg.waitForFunction(() => { try { const v = JSON.parse(localStorage.getItem('vrm_benefice_jours') || 'null'); return !!(v && v.jours); } catch (_) { return false; } }, null, { timeout: 30000 }).then(() => true, () => false);
        if (!publie) console.log(`  … ${nom} : Ma journée n'a pas publié le bénéfice en 30 s (vrm_benefice_jours absent)`);
        await fermerAlertes(pg);
        // (9 déc., v4) Le bénéfice n'est plus sur Aujourd'hui (maquette 01) : la porte « N prix manquants » est cherchée dans Argent
        // (la ligne « Bénéfice » du mois, maquette 12), la même règle et les mêmes data-*.
        if (v4) await allerOnglet('compta');
        else await pg.locator(`[data-v2-bloc="chiffres"] .n-segmente-choix >> nth=${1}`).click().catch(() => {});
        // (10 déc.) La porte est jugée VUE : l'écran Argent monte d'abord caché (« vrm-attente-cache », visibility: hidden) le temps
        // de sa lecture ; une porte cachée n'a aucun texte lisible (innerText vide). On attend le FAIT (elle visible), 15 s au plus.
        const porteVue = () => [...document.querySelectorAll('[data-v2-prix-manquants]')].find((t) => t.getClientRects().length && getComputedStyle(t).visibility === 'visible' && !t.closest('[hidden],[inert]'));
        // (19 déc., train) 30 s : avec le volume du train, Argent se lit plus tard sous une CI chargée (la porte absente du DOM à 15 s,
        // reproduit une fois sur cinq en local) — on attend toujours le FAIT, la règle jugée est la même.
        await pg.waitForFunction(NOUVEL_AN ? VENDU_POSE : `(${porteVue.toString()})()`, null, { timeout: 30000 }).catch(() => {});
        if (NOUVEL_AN) {
          // (1er janv. 2027) Un zéro se PROUVE (src/periodeLue.js, §5) : la dernière lecture a 5 jours, rien n'a été relu depuis minuit ⇒ « — »,
          // jamais 0. Puis le même 1er janvier, relu après minuit ⇒ « 0 € » LU. Avant, le banc exigeait 0 avec la lecture de la veille.
          const z = await pg.evaluate(LIRE_VENDU);
          dit(z.c === '' && /^—/.test(z.texte.trim()) && z.porte === 0, `${nom} : 2 le 1er janvier à 0 h 30, pas relu depuis minuit : « Vendu » dit « — » (jamais 0), sans porte « prix manquants »`, z);
          { const b3 = baseCapture(); b3.garderEcritures = true; vieillir(b3, Date.now() - 5 * 60e3);
            const o = await ouvrir(nav, { W, sombre: th === 'sombre', style: '', b: b3 });
            await o.pg.goto(o.pg.url().replace(/\?.*$/, '') + '?tab=compta', { waitUntil: 'domcontentloaded' });
            await o.pg.waitForFunction(() => { const c = document.querySelector('[data-q4-cle="vendu"]'); return !!c && c.getAttribute('data-q4-c') !== '' && getComputedStyle(c).visibility === 'visible'; }, null, { timeout: 30000 }).catch(() => {});
            const z3 = await o.pg.evaluate(LIRE_VENDU);
            dit(z3.c === '0' && /^0/.test(z3.texte.trim()) && z3.porte === 0, `${nom} : 2 le 1er janvier à 0 h 30, relu après minuit : « Vendu » dit 0 € LU (pas « — »), sans porte « prix manquants »`, z3);
            await o.ctx.close(); }
          await pg.screenshot({ path: path.join(SHOTS, `nouvel-an-argent-${nom}.png`) }).catch(() => {});
        }
        const ecranArgent = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? m.getAttribute('data-ecran') : null; });
        q = await pg.evaluate(`(() => { const t = (${porteVue.toString()})() || document.querySelector('[data-v2-prix-manquants]'); if (!t) return null; const b = t.getBoundingClientRect();
          return { n: t.getAttribute('data-v2-prix-manquants'), texte: t.innerText.replace(/\\s+/g, ' '), bouton: t.tagName === 'BUTTON' && t.getAttribute('data-v2-porte') === 'prix', h: Math.round(b.height), w: Math.round(b.width) }; })()`);
        porteOk = !!(q && q.bouton); hDoigt = q ? Math.min(q.h, q.w) : 0;
        if (!q) { q = null; console.log(`  … ${nom} : porte absente, écran affiché « ${ecranArgent} »`); await pg.screenshot({ path: path.join(SHOTS, `argent-absente-${nom}.png`) }).catch(() => {}); }
        if (v4) { await allerOnglet('journee'); await pg.waitForTimeout(800); await versAlertes(pg); }
        await ouvrirAlertes(pg);
      }
      const n = q ? Number(q.n) : NaN;
      if (!NOUVEL_AN) dit(!!q && Number.isFinite(n) && n > 0 && q.texte.includes(String(n)) && porteOk, `${nom} : 2 le bénéfice « — » dit « ${Number.isFinite(n) ? n : '?'} prix manquants » et c'est un bouton (la porte)`, q);
      if (!NOUVEL_AN) dit(!!q && (!tel && W >= 600 || hDoigt >= 44), `${nom} : 2 la porte fait 44 px au doigt`, q);
      // 3. Lecture ancienne.
      dit(r.nLecture === 1 && r.lecture && r.lecture.vu && r.lecture.jours === '5' && /5/.test(r.lecture.titre), `${nom} : 3 UNE ligne « Vinted pas lu depuis 5 jours »`, r.nLecture === 1 ? r.lecture : { ...r.lecture, n: r.nLecture, ou: r.ouLecture });
      dit(r.lecture && r.lecture.sous.length > 0 && r.lecture.pourquoi && r.lecture.hCompris >= 44, `${nom} : 3 le geste dessous, « Pourquoi ? » replié, « Compris » ≥ 44 px`, r.lecture);
      // 4. Ordinateur éteint.
      dit(r.ordi && r.ordi.sousVu && r.ordi.motsSous > 0 && r.ordi.motsSous <= 8, `${nom} : 4 « ${r.ordi && r.ordi.titre} » : UNE phrase visible de 8 mots au plus`, r.ordi);
      dit(r.ordi && r.ordi.pourquoi && r.ordi.ferme && /Vinted/.test(r.ordi.manque) && /À distance/.test(r.ordi.manque) && /extension VRM/.test(r.ordi.geste) && r.ordi.hSummary >= 44,
        `${nom} : 4 « Pourquoi ? » replié dit ce qui ne marche pas (À distance, Vinted) et quoi faire (le navigateur de l'extension)`, r.ordi);
      await pg.screenshot({ path: path.join(SHOTS, `portes-${nom}.png`), fullPage: false }).catch(() => {});
      for (const [sel, q] of [['[data-lecture-ancienne]', 'lecture'], ['[data-pil-prix-manquants]', 'prix']]) {
        const el = await pg.$(sel); if (!el) continue;
        await el.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(SHOTS, `portes-${nom}-${q}.png`), fullPage: false }).catch(() => {});
      }
      await fermerAlertes(pg);
      // 2. Toucher la porte ouvre la saisie (l'écran change, ou la saisie s'ouvre).
      if (th === 'clair') {
        // (8 déc.) Avant et après se lisent sous la MÊME forme (avant, « après » portait un champ de plus : le contrôle ne pouvait pas échouer).
        const lireEtat = () => pg.evaluate(() => location.search + '|' + (document.querySelector('[data-v2-ecran]') || { getAttribute: () => '' }).getAttribute('data-v2-ecran') + '|' + !!document.querySelector('[data-cout-serie], [data-saisie-serie], [data-prix-achat-serie], .vrm-cout-serie, [data-fillbuy-feuille]'));
        if (v4) { await allerOnglet('compta'); await pg.waitForSelector('[data-v2-prix-manquants]', { state: 'visible', timeout: 30000 }).catch(() => {}); }
        // (9 déc., v4) Au téléphone l'onglet ne s'écrit pas dans l'adresse : la saisie se juge sur SA feuille (`data-fillbuy-feuille`), la vraie.
        const avant = await lireEtat();
        const p = pg.locator(W < 760 || v4ordi ? '[data-v2-prix-manquants][data-v2-porte="prix"]:visible' : '[data-pil-prix-manquants] [data-heros-porte]:visible').first();   // (20 déc.) la porte VUE : une copie cachée (écran gardé monté) ne s'ouvre pas
        // (20 déc.) La saisie qui s'ouvre se juge sur un ÉTAT (l'adresse, l'écran ou la feuille qui change), 15 s au plus, plus sur 2,5 s fixes.
        if (!NOUVEL_AN && await p.count()) { await p.click().catch(() => {}); for (let t = 0; t < 30 && (await lireEtat()) === avant; t++) await pg.waitForTimeout(500); }
        const apres = await lireEtat();
        if (!NOUVEL_AN) dit(apres !== avant, `${nom} : 2 toucher « N prix manquants » ouvre la saisie des prix`, { avant, apres });
        await pg.screenshot({ path: path.join(SHOTS, `portes-${nom}-saisie.png`), fullPage: false }).catch(() => {});
        // 3. « Compris » range ; rechargée : toujours rangée ; relu puis vieux de 6 jours : revient.
        await pg.goto(pg.url().replace(/\?.*$/, '') + '?tab=' + (v4tel ? 'messages' : 'journee'), { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => !!document.querySelector('[data-lecture-ancienne-compris]'), null, { timeout: 30000 }).catch(() => {});
        await ouvrirAlertes(pg);
        await pg.locator('[data-lecture-ancienne-compris]').first().click().catch(() => {});
        await pg.waitForTimeout(800);
        dit(await pg.evaluate(() => !document.querySelector('[data-lecture-ancienne]')), `${nom} : 3 « Compris » la range`);
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-adist-jour]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(9000);
        dit(await pg.evaluate(() => !document.querySelector('[data-lecture-ancienne]')), `${nom} : 3 rechargée, la même situation : toujours rangée (pas de carte récurrente)`);
        // La situation change : une AUTRE lecture (6 jours) sur un appareil où « Compris » rangeait celle de 5 jours (la copie des
        // lectures de l'appareil ne sait pas reculer dans le temps : un contexte neuf, le rangement posé tel que « Compris » l'écrit).
        const rangee = await pg.evaluate(() => localStorage.getItem('vrm_lecture_ancienne_rangee'));
        dit(rangee === JSON.stringify({ [`vinted:${b.attendu.uid}`]: T5 }), `${nom} : 3 « Compris » range CE compte à CETTE lecture`, rangee);
        for (const [t, attendu, quoi] of [[T6, '6', 'une autre lecture (6 jours) : la ligne revient'], [T5, null, 'la même lecture : toujours rangée']]) {
          const b2 = baseCapture(); vieillir(b2, t);
          const o = await ouvrir(nav, { W, sombre: false, style: '', b: b2 });
          await o.pg.evaluate((v) => { localStorage.setItem('vrm_lecture_ancienne_rangee', v); }, rangee || '{}');
          await o.pg.reload({ waitUntil: 'domcontentloaded' });
          await o.pg.waitForSelector('[data-adist-jour]', { timeout: 30000 }).catch(() => {});
          const vu = await o.pg.waitForFunction(() => { const e = document.querySelector('[data-lecture-ancienne]'); return e ? e.getAttribute('data-lecture-ancienne-jours') : null; }, null, { timeout: attendu ? 30000 : 12000 }).then((x) => x.jsonValue()).catch(() => null);
          dit(vu === attendu, `${nom} : 3 ${quoi}`, vu);
          await o.ctx.close();
        }
      }
      dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
