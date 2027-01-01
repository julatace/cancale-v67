// ════════════════════════════════════════════════════════════════════════════
//  BANC « ARGENT-ÉCRANS » (12 déc.) — la PRÉSENTATION des écrans d'Argent, sur la base de démonstration v4 (inventée).
//    A1 téléphone : la feuille « Déclaration » (portail, hors de `.vrm-main`) reçoit les règles de Compta — le titre d'un
//       repli et son résumé sont sur DEUX lignes (avant : « DAC7Ce que chaque… » collés, titres au bord, cartes d'un autre fond) ;
//    A2 téléphone : les titres de section de la feuille ne touchent pas le bord (≥ 12 px) ;
//    D1 DAC7 : le seuil en une ligne (≤ 8 mots) ; la règle légale entière et sa source sous « Pourquoi ? », REPLIÉE ;
//    D2 DAC7 en anglais : aucun mot français dans la carte (avant : tout en dur) ;
//    S1 Statistiques : ni « CA », ni « Panier moyen », ni un « brut » seul à l'écran — « Vendu depuis le début »,
//       « Prix moyen d'une vente », « bénéfice brut » ;
//    C1–C5 (12 déc., revue) feuille Déclaration : la raison « pas su » dite une fois, une surface de carte, la date du 31 une fois,
//       statut = nom + une ligne, le chiffre de Déclarer n'est plus un 3e « Déclarer » ;
//    F1 Factures : la ligne « fiche incomplète » tient en ≤ 8 mots, la liste des mentions sous « Pourquoi ? ».
//  Les règles jugées par data-* et par la géométrie (§6.4), jamais par une capture seule ; captures dans SHOTS.
//    node scripts/bancs/argent-ecrans.cjs      (après npm run build)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'argent-ecrans-banc');
fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0;
const dit = (ok, quoi, detail) => { if (!ok) ko++; console.log(`${ok ? '✓' : '✗'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 400) : ''}`); };
// Un mot porte une lettre ou un chiffre (« : » et « € » n'en sont pas) ; « 2 000 » est un nombre, pas deux mots.
const mots = (t) => String(t || '').replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}\b)/g, '$1').trim().split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
const aller = async (pg, url) => { await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000); };

// La feuille « Déclaration » au téléphone : ouverte par la rangée « Plafond micro » ; à l'ordinateur, la page elle-même.
async function ouvrirDeclaration(pg, W) {
  await aller(pg, '/?tab=argent_declarer');
  if (W >= 600) return 'body';
  // La rangée « Plafond », sinon (statut pas choisi : les rangées inconnues ne se montrent plus) le geste « Choisir mon statut ».
  // (17 déc., urssaf-accompagne) le guide « Déclarer » : la rangée « Tout le détail » sous les cinq étapes ouvre la feuille.
  const r = (await pg.$('[data-dg-detail]')) || (await pg.$('[data-arg-v4-plafond]'));
  if (r) { await r.click().catch(() => {}); await pg.waitForTimeout(3000); }
  return (await pg.$('[data-arg-v4-dec-detail]')) ? '[data-arg-v4-dec-detail]' : null;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of [390, 1512]) {
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: true, b: fabriquerDemo(), url: '/?tab=journee' });
    await pg.waitForTimeout(7000);
    // ── A · D (français) ──
    const portee = await ouvrirDeclaration(pg, W);
    dit(!!portee, `${W} : la Déclaration s'ouvre`);
    if (portee) {
      const g = await pg.evaluate((sel) => {
        const racine = sel === 'body' ? document.querySelector('.vrm-main') : document.querySelector(sel);
        const d = [...racine.querySelectorAll('details#compta-dac7')].find((x) => x.getClientRects().length);
        if (!d) return { d: false };
        d.open = true; d.scrollIntoView({ block: 'start' });
        const t = d.querySelector('.vrm-compta-repli-titre').getBoundingClientRect(), r = d.querySelector('.vrm-compta-repli-resume').getBoundingClientRect();
        const bord = racine.getBoundingClientRect().left;
        const titres = [...racine.querySelectorAll('.vrm-compta-question')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().left - bord));
        const seuil = d.querySelector('[data-dac7-seuil]');
        const pq = d.querySelector('[data-dac7-pourquoi]');
        const texte = (pq && pq.querySelector('.n-pourquoi-texte')) ? pq.querySelector('.n-pourquoi-texte').textContent : '';
        return { d: true, deuxLignes: r.top >= t.bottom - 1, titres, seuil: seuil ? seuil.textContent : null, seuilVu: !!(seuil && seuil.getClientRects().length),
          pqFerme: !!(pq && !pq.open), source: /2021\/514/.test(texte), regleVisible: /31 janvier/.test(d.innerText) };
      }, portee);
      dit(g.d, `${W} : la carte DAC7 est rendue`);
      if (g.d) {
        if (W < 600) {
          dit(g.deuxLignes, 'A1 390 : dans la feuille, le titre « DAC7 » et son résumé sont sur deux lignes (règles de Compta reçues)', g);
          dit(g.titres.length > 0 && g.titres.every((x) => x >= 12), 'A2 390 : les titres de section de la feuille ne touchent pas le bord (≥ 12 px)', g.titres);
        }
        dit(g.seuilVu && mots(g.seuil) <= 8, `D1 ${W} : le seuil DAC7 en une ligne de ≤ 8 mots`, g.seuil);
        dit(g.pqFerme && g.source && !g.regleVisible, `D1 ${W} : la règle entière et sa source (2021/514) sous « Pourquoi ? », repliée`, g);
      }
      if (W < 600) {
        // ── C · la feuille « Déclaration » rangée (12 déc., revue) ──
        const c = await pg.evaluate((sel) => {
          const rac = document.querySelector(sel); const vu = (x) => !!(x && x.getClientRects().length);
          const etapes = [...rac.querySelectorAll('[data-cloture-etape]')].filter(vu);
          // Ce que chaque étape « pas su » dit encore (sa raison à elle), et ce qui est dit en tête (texte et raison).
          const dites = etapes.filter((e) => e.getAttribute('data-cloture-etape-etat') === 'passu' && !e.hasAttribute('data-cloture-tue')).map((e) => ({ e: e.getAttribute('data-cloture-etape'), s: [...e.querySelectorAll('.vrm-cl-sous')].map((x) => x.textContent.trim()).join(' ') }));
          const tues = etapes.filter((e) => e.hasAttribute('data-cloture-tue')).map((e) => ({ e: e.getAttribute('data-cloture-etape'), s: [...e.querySelectorAll('.vrm-cl-sous, .vrm-cl-etiquette, [data-cloture-chiffre]')].filter(vu).map((x) => x.textContent.trim()).join(' ') }));
          const enTete = [...rac.querySelectorAll('[data-cloture-commun]')].filter(vu).map((x) => ({ r: x.getAttribute('data-cloture-commun'), n: Number(x.getAttribute('data-n')), t: (x.querySelector('span') || x).textContent.trim(), porte: !!x.querySelector('[data-cloture-porte="ventes"]') }));
          const communs = rac.querySelector('[data-cloture-communs]');
          const cl = rac.querySelector('#compta-cloture');
          const sonde = document.createElement('div'); sonde.style.background = 'var(--n-v3-surface)'; rac.appendChild(sonde); const surface = getComputedStyle(sonde).backgroundColor; sonde.remove();
          const fond = cl ? getComputedStyle(cl).backgroundColor : '';
          const inv = rac.querySelector('[data-cloture-etape="inventaire"][data-cloture-etape-etat="attente"]');
          const invDouble = !!(inv && inv.querySelector('[data-cloture-chiffre]') && inv.querySelector('.vrm-cl-etiquette'));
          const effets = [...rac.querySelectorAll('.vrm-statut-e')].filter(vu).length;
          const pqStatut = rac.querySelector('[data-statut-effets] details');
          return { dites, tues, enTete, communs: communs ? communs.innerText : null, fond, surface, invDouble, effets, pqStatutFerme: !!(pqStatut && !pqStatut.open) };
        }, portee);
        // (27 déc.) Le total des ventes est calculé dès l'ouverture : « Ouvre Ventes une fois » n'est plus la raison de cette base (il reste « Choisis ton
        // statut »). La règle, elle, ne change pas et se juge sur TOUTE raison : partagée par deux étapes ⇒ dite UNE fois, en tête ; jamais redite.
        const cles = (l) => new Set(l).size === l.length;
        dit(c.dites.every((x) => x.s) && cles(c.dites.map((x) => x.s)) && c.tues.every((x) => !x.s), 'C1 390 : aucune raison « pas su » dite par deux étapes ; une étape dont la raison est en tête se tait', c);
        dit(c.enTete.length >= 1 && cles(c.enTete.map((x) => x.t)) && c.enTete.every((x) => x.t && x.n >= 2) && c.tues.length === c.enTete.reduce((n, x) => n + x.n, 0) && !c.enTete.some((x) => c.dites.some((d) => d.s.toLowerCase() === x.t.toLowerCase())), 'C1 390 : chaque raison partagée dite UNE fois en tête', c);
        dit(c.enTete.filter((x) => x.r === 'publication').every((x) => x.porte && /Ouvre Ventes une fois/.test(x.t)) && !c.dites.some((x) => /ouvre Ventes une fois/i.test(x.s)) , 'C1 390 : « Ouvre Ventes une fois » jamais répétée par une étape, et toujours avec son bouton', c);
        dit(!!c.fond && c.fond === c.surface, 'C2 390 : « Clôturer » a le fond des cartes v4 (une seule surface)', [c.fond, c.surface]);
        dit(!c.invDouble, 'C3 390 : la date du 31 n’est écrite qu’une fois (étiquette, pas de grand chiffre)');
        dit(c.effets === 0 && c.pqStatutFerme, 'C4 390 : une option de statut = nom + une ligne, le reste sous « Pourquoi ? »', c);
      }
      // (27 déc.) « Récap comptable mensuel » (compta.recapComptableMensuel) est le titre d'UNE AUTRE carte du groupe, pas une redite : seule « Pour mon/ton comptable » se compte.
      // T1 (15 déc., coordinateur) « Pour ton comptable » n'est pas suivi d'une carte « Pour mon comptable » : un titre, une fois ;
      // G1 le chevron d'un repli de la feuille est un vrai chevron (8 px, trait de 2 px), pas un glyphe « ↲ » de 6 px / 1 px.
      const tg = await pg.evaluate((sel) => { const rac = document.querySelector(sel) || document; const g = rac.querySelector('[data-argent-groupe="comptable"]');
        const titres = g ? [...g.querySelectorAll('h2, [data-titre-section]')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()).filter((s) => /pour (mon|ton) comptable/i.test(s)) : null;
        const s = rac.querySelector('.vrm-compta-repli > summary'); const a = s ? getComputedStyle(s, '::after') : null;
        return { titres, chevron: a ? { w: a.width, b: a.borderRightWidth, bb: a.borderBottomWidth, c: a.content } : null }; }, portee);
      if (W < 600) dit(tg.titres && tg.titres.length === 1, `T1 ${W} : « Pour ton comptable » une seule fois (la carte ne redit pas « Pour mon comptable »)`, tg.titres);
      if (W < 600) dit(tg.chevron && tg.chevron.w === '8px' && tg.chevron.b === '2px' && tg.chevron.bb === '2px', 'G1 390 : le chevron d’un repli de la feuille est net (8 px, trait de 2 px)', tg.chevron);
      await pg.screenshot({ path: path.join(SHOTS, `declaration-${W}.png`) });
    }
    if (W < 600) {
      await aller(pg, '/?tab=argent_declarer');
      const lib = await pg.evaluate(() => { const d = document.querySelector('[data-dg]'); return d ? d.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : null; });
      dit(!!lib && !lib.includes('Déclarer'), 'C5 390 : le grand chiffre de Déclarer ne s’appelle plus « Déclarer » (« À déclarer … »)', lib && lib.slice(0, 4));
    }
    // ── S · Statistiques ──
    await aller(pg, '/?tab=stats');
    const st = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
    const jargon = [/\bCA\b/.test(st) && 'CA', /Panier moyen/i.test(st) && 'Panier moyen', /(^|[^é\p{L}])brut\b/imu.test(st.replace(/bénéfice brut/gi, '')) && 'brut seul'].filter(Boolean);
    dit(jargon.length === 0, `S1 ${W} : Statistiques sans « CA », « Panier moyen » ni « brut » seul`, jargon);
    dit(/Vendu depuis le début/.test(st), `S1 ${W} : « Vendu depuis le début » à l'écran`);
    await pg.screenshot({ path: path.join(SHOTS, `stats-${W}.png`) });
    // ── F · Factures ──
    await aller(pg, '/?tab=invoices');
    const f = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-fd-reglage-repli]')].find((x) => x.getClientRects().length); if (!e) return null;
      const c = e.querySelector('[data-fd-reglage-repli-court]'); const pq = e.querySelector('details'); return { court: c ? c.textContent : e.textContent, replie: !!(pq && !pq.open) }; });
    dit(!!f, `F1 ${W} : la ligne « fiche incomplète » est là (la démo n'a pas rempli Ma facture)`);
    if (f) dit(mots(f.court) <= 8 && f.replie, `F1 ${W} : ≤ 8 mots visibles, la liste sous « Pourquoi ? »`, f);
    // ── D2 · DAC7 en anglais ──
    await pg.evaluate(() => { try { localStorage.setItem('vrm_langue', 'en'); } catch (_) {} });
    const p2 = await ouvrirDeclaration(pg, W);
    if (p2) {
      const t = await pg.evaluate((sel) => { const racine = sel === 'body' ? document.querySelector('.vrm-main') : document.querySelector(sel);
        const d = [...racine.querySelectorAll('details#compta-dac7')].find((x) => x.getClientRects().length); if (!d) return null; d.open = true; return d.innerText; }, p2);
      const fr = t == null ? ['carte absente'] : ['Ventes', 'Montant', 'Aucun rapport', 'Au-dessus', 'Sous le seuil', 'compte', 'Tableur', 'Paramètres', 'Ce que chaque'].filter((m) => t.includes(m));
      dit(fr.length === 0, `D2 ${W} : DAC7 en anglais, aucun mot français`, fr);
    } else dit(false, `D2 ${W} : la Déclaration s'ouvre en anglais`);
    await ctx.close();
  }
  // ── R · LE VRAI DESIGN (12 déc., revue) — ce que Julien voit : sans l'échafaudage `vrm_banc_dom_ancien` des bancs. Les captures
  // montrées viennent d'ici (`*-reel-*`). R1 l'île « Mis à jour à » ne se pose jamais sur Argent (elle couvrait le titre et le
  // rond « retour ») ; R2 Déclarer sans calcul : UNE ligne de raison, UN bouton qui fait le geste, ni « — » seul en grand ni
  // bouton grisé ; R3 au téléphone, une seule rangée qui dit « Déclarer » ; R4 Ventes ouvert une fois : la raison « ouvre Ventes »
  // ne se dit plus (la démo n'a pas de statut choisi : la raison restante est le statut).
  for (const W of [390, 1512]) {
    const b = Object.assign(fabriquerDemo(), { garderEcritures: true });   // la base garde ce que l'app publie (R4)
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee', ls: { vrm_design_v2: '1' } });
    await pg.addInitScript(() => { window.__ileArgent = 0;
      new MutationObserver(() => { const c = document.getElementById('vrm-contenu'); const e = document.querySelector('[data-temps-reel-neuf]');
        if (e && e.getClientRects().length && c && c.getAttribute('data-espace') === 'argent') window.__ileArgent += 1; }).observe(document, { subtree: true, childList: true }); });
    await pg.waitForTimeout(7000);
    let iles = 0;
    const tel = W < 600;
    await aller(pg, '/?tab=argent_declarer');
    // (17 déc., urssaf-accompagne) le guide : sans calcul, l'étape « question » (statut, rythme, ventes) dit pourquoi et porte le geste.
    const d0 = await pg.evaluate(() => { const vu = (x) => !!(x && x.getClientRects().length); const r = document.querySelector('[data-dg]');
      const gris = [...document.querySelectorAll('.vrm-main button[disabled], .vrm-main .n-v4-plein[aria-disabled="true"]')].filter(vu).filter((b) => b.getBoundingClientRect().width > 250).length;
      // une rangée de navigation = UN bouton visible qui dit exactement « Déclarer » (hors du guide), quelle que soit sa forme.
      const rangees = [...document.querySelectorAll('button, a, [role="tab"]')].filter(vu).filter((b) => !b.closest('[data-dg]') && !!b.closest('[role="tablist"], [data-arg-pilules], [data-v2-argent-seg], [data-argent-nav], [data-v2-argent-nav]') && b.textContent.trim() === 'Déclarer').length;
      const q = r && r.querySelector('[data-dg-question]');
      return { v4: vu(r), cause: q ? q.getAttribute('data-dg-question') : null, texte: (q && q.querySelector('[data-dg-phrase]') || {}).textContent || '', geste: !!(q && q.querySelector('[data-dg-question-geste], [data-dg-rythme]')),
        tiretSeul: !!(r && [...r.querySelectorAll('[data-v4-inconnu]')].some(vu)), tirets: r ? [...r.querySelectorAll('[data-dg-plus-ligne]')].filter(vu).filter((x) => /(^|\n)\s*—\s*(\n|$)/.test(x.innerText)).length : 0, gris, rangees, ile: window.__ileArgent }; });
    iles += d0.ile || 0;
    if (tel) {
      dit(d0.v4 && !!d0.cause && mots(d0.texte) <= 8 && d0.geste && !d0.tiretSeul && !d0.tirets, 'R2 390 : Déclarer sans calcul dit pourquoi en ≤ 8 mots, avec UN geste, sans « — » seul', d0);
      dit(d0.gris === 0, 'R2 390 : aucun bouton grisé pleine largeur', d0.gris);
      dit(d0.rangees === 0 && await pg.locator('[data-cot-retour]:visible').count() === 1, 'R3 390 : « ‹ Cotisations » est la seule tête, avec son retour (31 déc., dessin de Julien : plus de pilules)', d0.rangees);
    }
    await pg.screenshot({ path: path.join(SHOTS, `declarer-reel-${W}.png`) });
    // Ventes une fois, comme Julien : la ligne du mois se publie.
    await aller(pg, '/?tab=ventes'); await pg.waitForTimeout(4000);
    await aller(pg, '/?tab=argent_declarer');
    const d1 = await pg.evaluate(() => { const q = document.querySelector('[data-dg] [data-dg-question]'); return { cause: q ? q.getAttribute('data-dg-question') : null, ventes: !!localStorage.getItem('vinted_urssaf_mois'), ile: window.__ileArgent }; });
    iles += d1.ile || 0;
    dit(d1.ventes, `R4 ${W} : Ventes ouvert ⇒ la ligne du mois est publiée`, d1);
    if (tel) dit(d1.cause !== 'ventes', 'R4 390 : après Ventes, Déclarer ne dit plus « ouvre Ventes »', d1);
    await pg.screenshot({ path: path.join(SHOTS, `declarer-apres-ventes-reel-${W}.png`) });
    for (const [tab, nom] of [['argent', 'mois'], ['stats', 'stats'], ['invoices', 'factures']]) {
      await aller(pg, `/?tab=${tab}`);
      iles += await pg.evaluate(() => window.__ileArgent || 0);
      // R5 (12 déc., revue) Le graphe Bénéfice de Statistiques : chaque étiquette DANS sa carte, aucune sur sa voisine ; « au plus »
      // jamais sur une barre (une incertitude des frais se dit UNE fois sous le graphe, `data-sa-benef-auplus`).
      if (tab === 'stats' && !tel) {
        await pg.waitForSelector('[data-sa-benef] [data-sg-val]', { timeout: 15000 }).catch(() => {});
        const g = await pg.evaluate(() => {
          const graphe = document.querySelector('[data-sa-benef]'); if (!graphe) return { vu: false };
          const carte = graphe.closest('[data-sa-bloc="benefice"]') || graphe.parentElement; const c = carte.getBoundingClientRect();
          const cols = [...graphe.querySelectorAll('[data-sg-mois]')].map((li) => { const v = li.querySelector('[data-sg-val]'); const r = document.createRange(); r.selectNodeContents(v); const b = r.getBoundingClientRect();
            const couv = (li.querySelector('[data-sa-benef-couv]') || { getAttribute: () => '' }).getAttribute('data-sa-benef-couv') || '';
            return { mois: li.getAttribute('data-sg-mois'), t: v.textContent, g: b.left, d: b.right, h: b.top, b: b.bottom, couv }; }).filter((x) => x.t && x.t !== '—');
          const dehors = cols.filter((x) => x.g < c.left - 0.5 || x.d > c.right + 0.5).map((x) => x.mois);
          const chevauche = []; for (let i = 0; i + 1 < cols.length; i++) { const A = cols[i], B = cols[i + 1]; if (A.d > B.g + 0.5 && A.b > B.h && B.b > A.h) chevauche.push(A.mois + '/' + B.mois); }
          const auPlus = cols.filter((x) => /au plus/i.test(x.t)).map((x) => x.mois + ' ' + x.couv);
          return { vu: cols.length > 0, n: cols.length, dehors, chevauche, auPlus, note: !!carte.querySelector('[data-sa-benef-auplus]') }; });
        dit(g.vu && !g.dehors.length && !g.chevauche.length, `R5 ${W} : les étiquettes du Bénéfice restent dans la carte, sans se chevaucher`, g);
        dit(g.vu && !g.auPlus.length, `R5 ${W} : « au plus » n'est sur aucune barre du Bénéfice`, g);
      }
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-reel-${W}.png`) });
    }
    const portee = await ouvrirDeclaration(pg, W);
    if (portee) await pg.screenshot({ path: path.join(SHOTS, `feuille-declaration-reel-${W}.png`), fullPage: W >= 600 });
    iles += await pg.evaluate(() => window.__ileArgent || 0);
    dit(iles === 0, `R1 ${W} : l'île « Mis à jour à » ne se pose jamais sur Argent`, iles);
    await ctx.close();
  }
  await nav.close(); P.srv.close();
  console.log(ko ? `\n${ko} rouge(s) — captures : ${SHOTS}` : `\nTout est vert — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
