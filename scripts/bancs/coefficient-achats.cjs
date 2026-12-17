// ═════════════════════════════════════════════════════════════════════════════
//  BANC « COEFFICIENT MOYEN · LE PARCOURS » (15 déc., lot stats-achats-2). Julien : « ça doit être après que VRM ait tout capté
//  […] est-ce que tu veux tout relier toi-même […] une animation de l'exemple […] sinon, je peux faire la somme de tous tes achats
//  […] Il faut bien sûr que le vendeur dise si tous ses comptes d'achat sont connectés. Et si tout n'est pas connecté, on attend. »
//  Vrai `dist/`, vendeur INVENTÉ (`_base-volume`) + une publication d'achats et un relevé de ventes INVENTÉS ; 390 tactile et 1512,
//  clair et sombre (`VUES`, défaut : les quatre).
//    P1 tout capté, aucune réponse ⇒ « Tu veux relier tes achats toi-même ? » avec l'EXEMPLE (aucun chiffre estimé à l'écran) ;
//    P2 « Sinon, estime pour moi » ⇒ « Tous tes comptes d'achat sont connectés ? » : la liste (les comptes des achats, état lu) ;
//       toujours aucun chiffre estimé ;
//    P3 « Il en manque » ⇒ on attend : le geste de chaque compte, Kops (VRM-Kops.zip) ; aucun calcul ;
//    P4 « C'est bon, tout est là » ⇒ le coefficient (≈ ×…), la réponse ÉCRITE (`vrm_coef_parcours`), la ligne « Revoir » ;
//    P5 « Revoir » ⇒ le parcours reprend ; le relevé des ventes retiré ⇒ « lecture en cours », jamais un chiffre ;
//    P6 une phrase visible courte, un seul bouton plein, rien ne déborde, aucune erreur JS ;
//    J  (15 déc. soir, « mets les statistiques d'achat dans Ma journée ») tout part de la section « Achats » de Ma journée : avant le
//       calcul UNE ligne qui ouvre le parcours ; après, les tuiles (coefficient = celui du détail, par marque par défaut), sur LA
//       période de la page (Mois) ; une tuile ouvre le détail ; le détail n'a ni onglets ni pilules de période ; aucune entrée
//       « Statistiques d'achats » ailleurs (Achats « ⋯ »).
//  SHOTS=<dossier> : les captures de chaque étape. BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || 'tel-sombre,tel,ordi-sombre,ordi').split(',').filter(Boolean);

// Achats INVENTÉS (forme de src/achats/statsAchats.js) : 3 comptes d'achat, 40 achats sur 30 jours, 4 sans prix.
function achats(owner) {
  const J = 864e5, now = Date.now(), L = [];
  const M = ['Nike', 'Adidas', 'New Balance', 'Asics'];
  for (let i = 0; i < 40; i++) L.push([now - (i % 28) * J - 2 * 36e5, i % 8 === 7 ? 'leboncoin' : 'vinted', i % 8 === 7 ? 'lbc_paris' : ['sneakers_lyon', 'vintage_marseille'][i % 2], i % 10 === 3 ? null : 3000 + (i % 6) * 500, 'EUR', M[i % 4], 0, i % 8 === 7 ? 0 : 1]);
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - 23);
  return { v: 1, owner, depuis: d.getTime(), L, at: now };
}
// Le relevé des ventes INVENTÉ (forme de `vrm_stats_ventes` : [plateforme, compte, id, ts, eur, achat, frais, titre, num, versement, lot, fraisDetail, drapeaux]).
function releve() {
  const J = 864e5, now = Date.now(), l = [];
  const T = ['Nike Air Max 90', 'Adidas Samba', 'New Balance 550', 'Asics Gel-Lyte'];
  for (let i = 0; i < 36; i++) l.push(['Vinted', i % 2 ? 'vente_a' : 'vente_b', 'tx' + (900000 + i), now - (i % 27) * J - 36e5, 85 + (i % 5) * 5, i % 6 === 0 ? 30 : null, 4, T[i % 4] + ' T42', '', null, '', null, '']);
  return { v: 1, l, at: now };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('coefficient-achats');
  const etat = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-sa-coef]'); return e ? { niveau: e.getAttribute('data-sa-coef-niveau') || '', coef: e.getAttribute('data-sa-coef'), etape: e.getAttribute('data-sa-etape') || '', valeur: e.getAttribute('data-sa-coef-valeur') || '' } : null; });
  const attendre = (pg, f, arg) => pg.waitForFunction(f, arg, { timeout: 12000 }).then(() => true).catch(() => false);
  const chiffresEstimes = (pg) => pg.evaluate(() => document.querySelectorAll('[data-sa-coef-heros], [data-sa-coef="lu"]').length);
  const deborde = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-sa]'); if (!f) return ['pas de feuille']; const r0 = f.getBoundingClientRect(); return [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > r0.right + 1 || r.left < r0.left - 1) && !e.closest('svg'); }).slice(0, 5).map((e) => (e.className && e.className.baseVal == null ? String(e.className) : e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right)); });
  const pleins = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-sa] .n-v4-plein')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length);
  // Une phrase visible du parcours (titre, lignes) : 8 mots au plus (le détail est sous « Pourquoi ? »).
  const longues = (pg) => pg.evaluate(() => [...document.querySelectorAll('.n-sa-parcours-titre, .n-sa-parcours-ligne, .n-sa-ex-leg, .n-sa-parcours-sous')].map((e) => e.textContent.trim()).filter((t) => t.split(/\s+/).length > 8));
  const capture = async (pg, nom) => {
    if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
  };
  const cliquer = async (pg, sel) => { const e = pg.locator(sel).first(); await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click(); };

  for (const vue of VUES) {
    const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'achats');
      await attendre(pg, () => { try { return !!(JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner; } catch (_) { return false; } });
      const owner = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner || ''; } catch (_) { return ''; } });
      J.dit(vue, 'la publication des achats porte le compte VRM de la session', !!owner, owner);
      J.dit(vue, 'J aucune entrée « Statistiques d’achats » dans Achats', await pg.locator('[data-sa-ouvrir]').count() === 0);
      // J : Ma journée, la section « Achats » (une ligne tant que le parcours n'est pas fini), qui ouvre le détail.
      await pg.evaluate(() => localStorage.setItem('vrm_v4_ind_periode', 'mois'));   // la période de Ma journée, posée avant d'y aller
      await B.aller(pg, 'journee', 2500);
      // La publication et le relevé INVENTÉS, posés une fois Achats quitté (l'écran Achats republierait les siens).
      await pg.evaluate(([a, r]) => {
        localStorage.setItem('vrm_achats_stats', JSON.stringify(a)); localStorage.setItem('vrm_stats_ventes', JSON.stringify(r));
        localStorage.removeItem('vrm_coef_parcours'); localStorage.removeItem('vrm_sa_coef_niveau'); localStorage.setItem('vrm_v4_ind_periode', 'mois');
        window.dispatchEvent(new Event('vrm:stats-achats'));
        window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_stats_ventes' } }));
      }, [achats(owner), releve()]);
      const j0 = await attendre(pg, () => { const e = document.querySelector('[data-sa-journee]'); return e && e.getAttribute('data-sa-journee') === 'indicateurs'; });
      J.dit(vue, 'J Ma journée : la section « Achats » (forme des indicateurs, 16 déc.)', j0, await pg.evaluate(() => { const e = document.querySelector('[data-sa-journee]'); return e ? e.outerHTML.slice(0, 200) : 'absente'; }));
      J.dit(vue, 'J la section suit la période de la page (Mois)', await pg.locator('[data-sa-journee][data-sa-journee-periode="mois"], [data-sa-journee][data-aj-cote]').count() === 1);
      if (SHOTS) { await pg.locator('[data-sa-journee]').first().scrollIntoViewIfNeeded().catch(() => {}); await capture(pg, `journee-${vue}-0-ligne`); }
      await cliquer(pg, '[data-sa-journee-ouvrir]');
      // P1
      const p1 = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-etape') === 'relier'; });
      J.dit(vue, 'P1 tout capté ⇒ « relier toi-même ? »', p1, JSON.stringify(await etat(pg)));
      J.dit(vue, 'P1 l’exemple animé est montré, nommé « Exemple »', await pg.locator('[data-sa-exemple]').count() === 1);
      J.dit(vue, 'P1 aucun chiffre estimé avant la fin du parcours', await chiffresEstimes(pg) === 0);
      // Le relevé lu à cet instant (l'app peut avoir republié le sien, celui du vendeur inventé) : N reliées sur M, la même règle.
      const rel = await pg.evaluate(() => { const e = document.querySelector('[data-sa-parcours]'); let v = null; try { v = JSON.parse(localStorage.getItem('vrm_stats_ventes') || 'null'); } catch (_) { /* rien */ }
        const l = v && Array.isArray(v.l) ? v.l.filter((r) => !r[10]) : null;
        return e ? [e.getAttribute('data-sa-relies'), e.getAttribute('data-sa-relies-sur'), l ? String(l.filter((r) => r[5] != null && r[5] !== '').length) : '?', l ? String(l.length) : '?'] : null; });
      J.dit(vue, 'P1 « N ventes sur M déjà reliées » = le relevé lu (prix d’achat relié, par identité)', rel && rel[1] !== '' && rel[0] === rel[2] && rel[1] === rel[3], JSON.stringify(rel));
      J.dit(vue, 'P6 un seul bouton plein', await pleins(pg) === 1, String(await pleins(pg)));
      // L'exemple se joue une fois (2,4 s) puis reste ENTIER : la vente, son achat, le prix posé, le bénéfice — aucun trou.
      await pg.waitForTimeout(2600);
      const ex = await pg.evaluate(() => ['.n-sa-ex-vente', '.n-sa-ex-achatcarte', '.n-sa-ex-achat', '.n-sa-ex-benef'].map((q) => { const e = document.querySelector(q); return e ? Number(getComputedStyle(e).opacity) : -1; }));
      J.dit(vue, 'P1 l’exemple au repos : vente, achat, prix d’achat et bénéfice visibles', ex.every((o) => o === 1), ex.join(','));
      const trou = await pg.evaluate(() => { const b = document.querySelector('[data-sa-choix="moi"]'), l = document.querySelector('[data-sa-choix="estimer"]'); if (!b || !l) return -1; return Math.round(l.getBoundingClientRect().top - b.getBoundingClientRect().bottom); });
      J.dit(vue, 'P1 « Sinon, estime pour moi » collé sous le bouton (≤ 16 px)', trou >= 0 && trou <= 16, String(trou));
      await capture(pg, `coef-${vue}-1-relier`);
      // P2
      await cliquer(pg, '[data-sa-choix="estimer"]');
      const p2 = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-etape') === 'comptes' && !!document.querySelector('[data-sa-compte]'); });
      const comptes = await pg.$$eval('[data-sa-compte]', (l) => l.map((e) => e.getAttribute('data-sa-compte') + '=' + e.getAttribute('data-sa-compte-etat')));
      J.dit(vue, 'P2 « estimer » ⇒ « tous tes comptes d’achat ? » avec la liste', p2 && ['vinted:sneakers_lyon=lu', 'vinted:vintage_marseille=lu', 'leboncoin:lbc_paris=lu'].every((k) => comptes.includes(k)), comptes.join(','));
      J.dit(vue, 'P2 toujours aucun chiffre estimé', await chiffresEstimes(pg) === 0);
      J.dit(vue, 'P6 un seul bouton plein', await pleins(pg) === 1);
      await capture(pg, `coef-${vue}-2-comptes`);
      // P3
      await cliquer(pg, '[data-sa-comptes-choix="manque"]');
      const p3 = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-etape') === 'attente'; });
      J.dit(vue, 'P3 « Il en manque » ⇒ on attend, aucun calcul', p3 && await chiffresEstimes(pg) === 0);
      const gestes = await pg.$$eval('[data-sa-attente-geste]', (l) => l.map((e) => e.getAttribute('data-sa-attente-geste')));
      J.dit(vue, 'P3 les gestes (Vinted, Kops, Leboncoin, eBay, autre site) et VRM-Kops.zip', ['vinted', 'kops', 'leboncoin', 'ebay', 'ajouter'].every((k) => gestes.includes(k)) && await pg.locator('[data-sa-kops-zip][href$="VRM-Kops.zip"]').count() === 1, gestes.join(','));
      J.dit(vue, 'P6 rien ne déborde (attente)', !(await deborde(pg)).length, (await deborde(pg)).join(' | '));
      await capture(pg, `coef-${vue}-3-attente`);
      // P4
      await cliquer(pg, '[data-sa-parcours="attente"] [data-sa-comptes-choix="oui"]');
      const p4 = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-coef') === 'lu'; });
      const e4 = await etat(pg);
      J.dit(vue, 'P4 « C’est bon » ⇒ le coefficient estimé', p4 && Number(e4.valeur) > 10, JSON.stringify(e4));
      await attendre(pg, () => { try { return (JSON.parse(localStorage.getItem('vrm_coef_parcours') || 'null') || {}).comptes === 'oui'; } catch (_) { return false; } });
      const rep = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_coef_parcours') || 'null'); } catch (_) { return null; } });
      J.dit(vue, 'P4 SA réponse est écrite (synchronisée) avec les comptes confirmés', rep && rep.relier === 'estimer' && rep.comptes === 'oui' && rep.confirmes.length >= 3, JSON.stringify(rep));
      J.dit(vue, 'P4 la ligne « comptes confirmés · Revoir »', await pg.locator('[data-sa-rappel] [data-sa-revoir]').count() === 1);
      const d = await deborde(pg);
      J.dit(vue, 'P6 rien ne déborde (calcul)', !d.length, d.join(' | '));
      J.dit(vue, 'J le détail : ni onglets Achats/Coefficient, ni pilules de période', await pg.locator('[data-sa-vues], [data-sa-pilules], [data-sa-periode]').count() === 0);
      J.dit(vue, 'J par marque PAR DÉFAUT (« Tous mes achats » au choix)', e4.niveau === 'marque' && await pg.locator('[data-sa-niveau="tout"]').count() === 1, e4.niveau);
      // L'étape neuve commence en haut : le rappel « comptes confirmés » est dans la feuille, rien de coupé au-dessus ; plus de carte d'étapes.
      await pg.waitForTimeout(700);
      const hautOk = await pg.evaluate(() => { const r = document.querySelector('[data-sa-rappel]'), f = document.querySelector('[data-sa]'); if (!r || !f) return null; let p = f; while (p && p.scrollHeight <= p.clientHeight + 1) p = p.parentElement; const box = (p || f).getBoundingClientRect(); return { haut: Math.round(r.getBoundingClientRect().top - box.top), etapes: document.querySelectorAll('[data-sa-etapes]').length }; });
      J.dit(vue, 'P4 le calcul commence en haut (rappel visible, aucune carte d’étapes au-dessus)', hautOk && hautOk.haut >= 0 && hautOk.etapes === 0, JSON.stringify(hautOk));
      await capture(pg, `coef-${vue}-4-calcul`);
      // J : la feuille fermée, Ma journée montre les TUILES, le même coefficient que le détail.
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
      if (await pg.locator('[data-sa-feuille]').count()) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(500); }
      const jt = await attendre(pg, () => { const e = document.querySelector('[data-sa-journee]'); return e && e.getAttribute('data-sa-journee') === 'indicateurs'; });
      const tu = await pg.evaluate(() => { const e = document.querySelector('[data-sa-journee]'); return e ? { lignes: e.querySelectorAll('[data-sa-journee-ouvrir]').length } : null; });
      // (16 déc., lot achats-journee) Ma journée n'estime plus rien : UNE ligne ouvre le détail (le coefficient et son parcours).
      J.dit(vue, 'J après le parcours : la section garde UNE ligne vers le détail', jt && tu && tu.lignes === 1, JSON.stringify(tu) + ' / ' + e4.valeur);
      const pl = await pg.evaluate(() => [...document.querySelectorAll('.n-v4-plein, .sb-btn-plein')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length);
      J.dit(vue, 'J Ma journée garde UN bouton plein au plus', pl <= 1, String(pl));
      if (SHOTS) { await pg.locator('[data-sa-journee]').first().scrollIntoViewIfNeeded().catch(() => {}); await capture(pg, `journee-${vue}-1-tuiles`); }
      if (vue.startsWith('tel')) {
        await cliquer(pg, '[data-v4-ind-p="semaine"]');
        J.dit(vue, 'J un toucher sur « Semaine » change la période de la section', await attendre(pg, () => !!document.querySelector('[data-sa-journee][data-sa-journee-periode="semaine"]')));
        await cliquer(pg, '[data-v4-ind-p="mois"]');
      }
      await cliquer(pg, '[data-sa-journee-ouvrir]');
      J.dit(vue, 'J la ligne ouvre le détail', await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-coef') === 'lu'; }));
      // P5
      await cliquer(pg, '[data-sa-revoir]');
      const p5 = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-etape') === 'relier'; });
      J.dit(vue, 'P5 « Revoir » ⇒ le parcours reprend à « relier »', p5);
      await pg.evaluate(() => { localStorage.removeItem('vrm_stats_ventes'); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_stats_ventes' } })); });
      const p5b = await attendre(pg, () => { const e = document.querySelector('[data-sa-coef]'); return e && e.getAttribute('data-sa-etape') === 'lecture'; });
      J.dit(vue, 'P5 ventes pas captées ⇒ « lecture en cours », aucun chiffre', p5b && await chiffresEstimes(pg) === 0, JSON.stringify(await etat(pg)));
      await capture(pg, `coef-${vue}-5-lecture`);
      const lg = await longues(pg);
      J.dit(vue, 'P6 les phrases visibles du parcours : 8 mots au plus', !lg.length, lg.join(' | '));
      const err = JJ.erreurs.filter((x) => !/ResizeObserver|Service Worker registration blocked/.test(x));
      J.dit(vue, 'P6 aucune erreur JS', !err.length, err.slice(0, 3).join(' | '));
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); await capture(pg, `coef-${vue}-leve`).catch(() => {}); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
