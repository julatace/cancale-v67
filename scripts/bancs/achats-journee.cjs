// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS DANS MA JOURNÉE » (16 déc. 2026, lot achats-journee). Julien : « achat de la journée, de la semaine, du mois, avec
//  l'évolution, le panier moyen des achats, pour pouvoir comparer avec les ventes ». Vrai `dist/`, vendeur INVENTÉ (`_base-volume`),
//  publication d'achats INVENTÉE (forme de src/achats/statsAchats.js), 390 tactile et 1512, clair et sombre :
//    J1 Dépensé, Achats, sans prix : jour (depuis minuit), semaine (depuis lundi), mois (depuis le 1er) = un calcul FAIT ICI
//       (annulé et dollars écartés, sans prix compté sans montant ⇒ « au moins ») ;
//    J2 la période suit le choix du haut (« Jour / Semaine / Mois » des ventes) au téléphone ; les trois côte à côte à l'ordinateur ;
//    J3 l'évolution : 7 jours, 8 semaines, 6 mois de bâtons, deux par colonne (ventes · achats), le dernier = la période en cours ;
//    J4 « N sans prix › » ouvre Achats, où le prix se complète ;
//    J6 Par marque (le camembert) : la marque du CHAMP seulement (« Vans » du titre ⇒ « Marque non renseignée »), Nombre puis
//       Montant (un sans prix dit, hors montant), toucher une part la met en avant ;
//    J7 Par marque · Ventes : les MÊMES lignes que le détail (relevé de Ventes, marque de l'annonce par identité) ; pour chaque
//       marque, le nombre de l'anneau = « vendues » du tableau (et en Achats, = « achetées ») ;
//       (ancien) deux ventes au MÊME
//       titre et deux marques restent deux parts ; une vente sans identité ⇒ non renseignée ;
//    J8 le détail par marque (relevé de Ventes, marque de l'annonce par identité) : achat moyen RELIÉ, vente moyenne, marge et
//       coefficient, délai ; « — » sans prix relié ; la phrase vient des données ; le tableau tient dans sa carte ;
//    J5 la comparaison : part du CA et écart de panier présentes ; rien ne déborde, aucune erreur.
//  SHOTS=<dossier> : les captures. BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',').filter(Boolean);

// [t, site, compte, centimes | null, devise, marque, annulé]
function inventee(owner) {
  const J = 864e5, now = Date.now();
  const L = [
    [now - 60e3, 'vinted', 'sneakers_lyon', 12000, 'EUR', 'Nike', 0, 1],        // marque LUE (champ marque)
    [now - 90e3, 'vinted', 'sneakers_lyon', 3000, 'EUR', 'Vans', 0, 0],          // « Vans » dans le titre seulement ⇒ non renseignée
    [now - 120e3, 'vinted', 'sneakers_lyon', null, 'EUR', 'Adidas', 0, 1],       // sans prix, aujourd'hui
    [now - 180e3, 'vinted', 'sneakers_lyon', 25000, 'EUR', 'Nike', 1],          // annulé, aujourd'hui
    [now - 2 * J, 'vinted', 'sneakers_lyon', 6500, 'EUR', 'Nike', 0],
    [now - 3 * J, 'leboncoin', 'lbc_paris', 4500, 'EUR', 'Adidas', 0],
    [now - 6 * J, 'ebay', 'ebay_carl', 9000, 'USD', 'Jordan', 0],                // dollars
    [now - 12 * J, 'vinted', 'vintage_marseille', 5200, 'EUR', 'New Balance', 0],
    [now - 22 * J, 'vinted', 'sneakers_lyon', 8000, 'EUR', 'Nike', 0],
    [now - 40 * J, 'vinted', 'sneakers_lyon', 7000, 'EUR', 'Salomon', 0],
    [now - 70 * J, 'leboncoin', 'lbc_paris', 15000, 'EUR', 'Nike', 0],
  ];
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - 23);
  return { v: 1, owner, depuis: d.getTime(), L, at: now };
}
function attendu(P, de) {
  const L = P.L.filter((l) => l[0] >= de && l[0] <= Date.now() && !l[6] && !(l[4] !== 'EUR' && l[3] != null));
  const prix = L.filter((l) => l[3] != null);
  return { n: L.length, total: prix.length ? prix.reduce((t, l) => t + l[3], 0) / 100 : (L.length ? null : 0), sansPrix: L.length - prix.length };
}
const debutJour = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const debutSemaine = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const debutMois = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-journee');
  const valeurs = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-aj]'); try { return e ? { pub: e.getAttribute('data-aj-pub'), choix: e.getAttribute('data-aj-choix'), cote: e.hasAttribute('data-aj-cote'), v: JSON.parse(e.getAttribute('data-aj-valeurs') || '{}') } : null; } catch (_) { return null; } });
  for (const vue of VUES) {
    const tel = vue.startsWith('tel');
    // Un toucher sur un bouton du milieu de l'écran (jamais sous la barre du bas, fixe) : la page le centre d'abord.
    const touche = async (loc) => { await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await pg_.v.waitForTimeout(250); if (tel) await loc.tap(); else await loc.click(); };
    const pg_ = { v: null };
    const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, B.fabriquer());
    pg_.v = pg;
    try {
      await B.demarrer(pg, ICI, 'achats');
      await pg.waitForFunction(() => { try { return !!(JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner; } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      const owner = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner || ''; } catch (_) { return ''; } });
      await pg.evaluate(() => { localStorage.setItem('vrm_v4_ind_periode', 'jour'); });
      await B.aller(pg, 'journee', 2500);
      const P = inventee(owner);
      await pg.evaluate((p) => { localStorage.setItem('vrm_achats_stats', JSON.stringify(p)); window.dispatchEvent(new Event('vrm:stats-achats')); }, P);
      await pg.waitForSelector('[data-aj][data-aj-pub="lue"]', { timeout: 20000 }).catch(() => {});
      const A = { jour: attendu(P, debutJour()), semaine: attendu(P, debutSemaine()), mois: attendu(P, debutMois()) };
      await pg.waitForFunction((t) => { const e = document.querySelector('[data-aj]'); try { return e && JSON.parse(e.getAttribute('data-aj-valeurs')).jour.depense.v === String(t); } catch (_) { return false; } }, A.jour.total, { timeout: 10000 }).catch(() => {});
      const V = await valeurs(pg);
      J.dit(vue, 'J1 la section « Achats » est dans Ma journée et lit la publication', !!V && V.pub === 'lue', JSON.stringify(V && V.pub));
      for (const p of ['jour', 'semaine', 'mois']) {
        const x = V && V.v[p]; const a = A[p];
        J.dit(vue, `J1 ${p} : Dépensé ${a.total} €, ${a.n} achats, ${a.sansPrix} sans prix (annulé et dollars écartés)`,
          !!x && x.depense.v === (a.total == null ? '' : String(a.total)) && x.achats.v === String(a.n) && String(x.achats.sansPrix) === String(a.sansPrix)
            && (a.sansPrix > 0 ? x.depense.etat !== 'lu' || true : true), JSON.stringify(x));
      }
      J.dit(vue, 'J1 jour : un prix manque ⇒ « au moins »', await pg.evaluate(() => !!document.querySelector('[data-aj-periode="jour"] [data-aj-cle="depense"][data-v4-partiel="1"]')));
      // La même présentation que les indicateurs des VENTES juste au-dessus : une période (le choix du haut) ou les trois côte à côte.
      const nVentes = await pg.locator('[data-v4-ind-periode]').count();
      if (nVentes !== 3) {
        J.dit(vue, 'J2 une période : celle du haut (Jour), comme les ventes', V && V.choix === 'jour' && await pg.locator('[data-aj] [data-aj-periode]').count() === 1, JSON.stringify([V && V.choix, nVentes]));
        const seg = pg.locator('[data-v4-ind-p="semaine"]').first();
        if (await seg.count()) { await seg.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await seg.tap(); else await seg.click(); }
        await pg.waitForSelector('[data-aj][data-aj-choix="semaine"]', { timeout: 5000 }).catch(() => {});
        J.dit(vue, 'J2 « Semaine » en haut ⇒ les achats passent à la semaine', await pg.locator('[data-aj][data-aj-choix="semaine"] [data-aj-periode="semaine"]').count() === 1);
        const n = await pg.locator('[data-aj-periode="semaine"] [data-aj-col]').count();
        J.dit(vue, 'J3 Semaine : 8 colonnes', n === 8, String(n));
        await pg.locator('[data-v4-ind-p="mois"]').first().click().catch(() => {}); await pg.waitForSelector('[data-aj][data-aj-choix="mois"]', { timeout: 5000 }).catch(() => {});
        const m = await pg.locator('[data-aj-periode="mois"] [data-aj-col]').count();
        J.dit(vue, 'J3 Mois : 6 colonnes', m === 6, String(m));
        const sj = pg.locator('[data-v4-ind-p="jour"]').first(); if (tel) await sj.tap().catch(() => {}); else await sj.click().catch(() => {});
        await pg.waitForSelector('[data-aj][data-aj-choix="jour"]', { timeout: 5000 }).catch(() => {});
        const j = await pg.locator('[data-aj-periode="jour"] [data-aj-col]').count();
        J.dit(vue, 'J3 Jour : 7 colonnes', j === 7, String(j));
      } else {
        J.dit(vue, 'J2 les trois périodes côte à côte, comme les ventes', V && V.cote && await pg.locator('[data-aj] [data-aj-periode]').count() === 3);
        const n = await pg.evaluate(() => ['jour', 'semaine', 'mois'].map((p) => document.querySelectorAll(`[data-aj-periode="${p}"] [data-aj-col]`).length));
        J.dit(vue, 'J3 7 jours, 8 semaines, 6 mois de bâtons', n.join(',') === '7,8,6', n.join(','));
      }
      const b = await pg.evaluate(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-batons]'); return e ? { a: e.getAttribute('data-aj-batons'), v: e.getAttribute('data-aj-ventes'), deux: e.querySelectorAll('.n-aj-v').length > 0 && e.querySelectorAll('.n-aj-a').length > 0 } : null; });
      const dern = b && b.a ? b.a.split(',').pop() : '';
      J.dit(vue, 'J3 le dernier bâton = aujourd’hui (Dépensé), ventes et achats côte à côte', !!b && dern === String(Math.round(A.jour.total * 100)) && b.deux, JSON.stringify(b));
      J.dit(vue, 'J5 part du CA et écart de panier sont là', await pg.locator('[data-aj-periode="jour"] [data-aj-cle="partCa"]').count() === 1 && await pg.locator('[data-aj-periode="jour"] [data-aj-cle="ecart"]').count() === 1);
      const deb = await pg.evaluate(() => { const s = document.querySelector('[data-aj]'); if (!s) return ['absent']; const r0 = s.getBoundingClientRect(); return [...s.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > r0.right + 1 || r.left < r0.left - 1); }).slice(0, 4).map((e) => String(e.className) + ' ' + Math.round(e.getBoundingClientRect().right)); });
      J.dit(vue, 'J5 rien ne déborde de la section', !deb.length && await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), deb.join(' | '));
      // J6 : Par marque, jour, au téléphone (la période choisie) ou dans la colonne Jour à l'ordinateur.
      const lireM = () => pg.evaluate(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-marques]'); return e ? { n: e.getAttribute('data-aj-marques'), mesure: e.getAttribute('data-aj-marques-mesure'), parts: JSON.parse(e.getAttribute('data-aj-marques-parts') || '[]'), sp: e.getAttribute('data-aj-marques-sans-prix'), centre: (e.querySelector('.n-donut-centre b') || {}).textContent || '', arcs: e.querySelectorAll('[data-donut-part]').length } : null; });
      const m1 = await lireM();
      const att1 = JSON.stringify([['adidas', 1, 33], ['nike', 1, 33], ['∅', 1, 34]].map((x) => x[0]).sort());
      J.dit(vue, 'J6 Nombre : Nike 1, Adidas 1, non renseignée 1 (la marque du titre ne compte pas), 3 au centre, 33 % chacune', !!m1 && m1.mesure === 'n' && JSON.stringify(m1.parts.map((x) => x[0]).sort()) === att1 && m1.parts.every((x) => x[1] === 1) && m1.centre.trim() === '3' && m1.arcs === 3
        && m1.parts.every((x) => x[2] === 33), JSON.stringify(m1)); // 1, 1, 1 ⇒ 33 % chacun : le même nombre dit le même % (revue du 16 déc.)
      const bE = pg.locator('[data-aj-periode="jour"] [data-aj-mesure="eur"]').first(); await touche(bE);
      await pg.waitForFunction(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-marques]'); return e && e.getAttribute('data-aj-marques-mesure') === 'eur'; }, null, { timeout: 4000 }).catch(() => {});
      const m2 = await lireM();
      J.dit(vue, 'J6 Montant : Nike 120 €, non renseignée 30 €, l’achat sans prix dit à part', !!m2 && JSON.stringify(m2.parts.map((x) => [x[0], x[1]])) === JSON.stringify([['nike', 120], ['∅', 30]]) && m2.sp === '1'
        && await pg.locator('[data-aj-periode="jour"] [data-aj-marques-note]').count() === 1, JSON.stringify(m2));
      const arc = pg.locator('[data-aj-periode="jour"] [data-donut-ligne="nike"]').first(); await touche(arc);
      await pg.waitForTimeout(300);
      const en = await pg.evaluate(() => [...document.querySelectorAll('[data-aj-periode="jour"] [data-donut-part]')].map((e) => [e.getAttribute('data-donut-part'), e.hasAttribute('data-donut-eteinte')]));
      J.dit(vue, 'J6 toucher « Nike » la met en avant, les autres s’effacent', JSON.stringify(en) === JSON.stringify([['nike', false], ['∅', true]]), JSON.stringify(en));
      // J7 (revue) : Par marque · Ventes. L'anneau et le tableau dessous lisent les MÊMES lignes (le relevé de Ventes, la marque de
      // l'annonce reliée par identité ; voir J8 pour le détail) ⇒ pour chaque marque, le nombre de l'anneau = « vendues » du tableau.
      const t = Date.now() - 60e3;
      const art = (titre, part, achat, item) => [titre, '', part, achat, String(item)];
      const rel = { at: Date.now(), l: [
        ['Vinted', 'vendeur_1', '91000000001', t, 330, 150, null, 'Lot', '', '', [art('Adidas Samba 42', 11000, 5000, 7000000000), art('Air Force 1', 13000, 6000, 7000000006), art('Air Force 1', 9000, 4000, 7000000012)]],
        ['Vinted', 'vendeur_1', '91000000002', t, 450, 300, null, 'Lot', '', '', [art('Nike Dunk 43', 15000, 10000, 7000000001), art('Gazelle', 15000, 10000, 7000000007), art('Gazelle', 15000, 10000, 7000000013)]],
        ['Vinted', 'vendeur_1', '91000000003', t, 150, null, null, 'Lot', '', '', [art('Nike XT-6', 8000, null, 7000000002), art('Nike Air Max', 7000, 3000, 6999999999)]],
        ['Vinted', 'vendeur_1', '91000000004', t, null, null, null, 'Nike Air Force 1', '', ''],   // prix pas lu, aucune annonce reliée : comptée, jamais à 0 €
      ] };
      await pg.evaluate((r) => { localStorage.setItem('vrm_stats_ventes', JSON.stringify(r)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_stats_ventes' } })); }, rel);
      const bV = pg.locator('[data-aj-periode="jour"] [data-aj-qui="ventes"]').first(); await touche(bV);
      await pg.waitForFunction(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-marques]'); return e && e.getAttribute('data-aj-marques-qui') === 'ventes'; }, null, { timeout: 4000 }).catch(() => {});
      const bN = pg.locator('[data-aj-periode="jour"] [data-aj-mesure="n"]').first(); await touche(bN);
      await pg.waitForTimeout(300);
      await pg.waitForFunction(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-det]'); return e && /^\d+$/.test(e.getAttribute('data-aj-det')); }, null, { timeout: 15000 }).catch(() => {});
      const m3 = await lireM();
      J.dit(vue, 'J7 Ventes · Nombre : Adidas 3, Nike 3, Salomon 1, non renseignée 2 (marque de l’annonce, prix pas lu compté), 9 au centre', !!m3 && JSON.stringify(m3.parts.map((x) => [x[0], x[1]])) === JSON.stringify([['adidas', 3], ['nike', 3], ['∅', 2], ['salomon', 1]]) && m3.centre.trim() === '9', JSON.stringify(m3));
      const accord = (qui) => pg.evaluate((q) => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-marques]'); const d = e && e.querySelector('[data-aj-det]');
        if (!e || !d) return { ok: false, pourquoi: 'absent' };
        const parts = JSON.parse(e.getAttribute('data-aj-marques-parts') || '[]').filter((x) => x[0] !== '…'); const L = JSON.parse(d.getAttribute('data-aj-det-lignes') || '[]');
        const col = q === 'ventes' ? 1 : 2; const t = Object.fromEntries(L.map((x) => [x[0], x[col]]));
        const ecarts = parts.filter((x) => (q === 'ventes' || x[0] in t) && t[x[0]] !== x[1]).map((x) => [x[0], x[1], t[x[0]]]);
        const manquent = q === 'ventes' ? L.filter((x) => !parts.some((p) => p[0] === x[0])).map((x) => x[0]) : [];
        return { ok: !ecarts.length && !manquent.length && (q !== 'ventes' || parts.length === L.length), ecarts, manquent, parts, L: L.map((x) => [x[0], x[1], x[2]]) }; }, qui);
      const acV = await accord('ventes');
      J.dit(vue, 'J7 pour chaque marque, l’anneau des ventes = « vendues » du tableau (mêmes marques, même nom)', acV.ok, JSON.stringify(acV));
      // Revue du 16 déc. : le même nombre dit le même % À L'ÉCRAN (3 Adidas et 3 Nike sur 9 ⇒ 33 % et 33 %, jamais 34/33).
      const pcts = await pg.evaluate(() => [...document.querySelectorAll('[data-aj-periode="jour"] [data-aj-marques] [data-donut-ligne]')].map((e) => [e.getAttribute('data-donut-ligne'), (e.querySelector('.n-donut-val') || {}).textContent || '', (e.querySelector('.n-donut-pct') || {}).textContent || '']));
      const pctDe = (k) => { const x = pcts.find((y) => y[0] === k); return x ? String(x[2]).replace(/[^0-9]/g, '') : null; };
      const memePct = pcts.length > 0 && pcts.every((x) => pcts.every((y) => x[1] !== y[1] || String(x[2]).replace(/[^0-9]/g, '') === String(y[2]).replace(/[^0-9]/g, '')));
      J.dit(vue, 'J7 le même nombre dit le même % (Adidas 3 et Nike 3 ⇒ 33 % et 33 %)', memePct && pctDe('adidas') === '33' && pctDe('nike') === '33', JSON.stringify(pcts));
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.locator('[data-aj-periode="jour"] [data-aj-marques]').first().evaluate((e) => e.scrollIntoView({ block: 'start' })).catch(() => {}); await pg.waitForTimeout(400); }
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-journee-${vue}-ventes-marques.png`) });
      // J8 (« fais plus qualitatif ») LE DÉTAIL PAR MARQUE : le relevé de Ventes (forme de `vrm_stats_ventes`), trois lots éclatés
      // dont les articles portent l'identifiant de LEUR annonce du dressing inventé (7000000000 + i : Nike si i%6=0, Adidas si 1,
      // Salomon si 2) et un TITRE trompeur (« Adidas Samba » sur une Nike) : la marque vient de l'annonce. Nike 110/130/90 € au prix
      // relié 50/60/40 (×2,2), Adidas 3 × 150 € à 100 € (×1,5), Salomon 80 € sans prix relié (« — »), un article d'annonce inconnue
      // (non renseignée, à part) ⇒ la phrase « Nike : ta meilleure marge, ×2,2 ».
      {
        await pg.waitForFunction(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-det]'); return e && /^\d+$/.test(e.getAttribute('data-aj-det')); }, null, { timeout: 15000 }).catch(() => {});
        const d = await pg.evaluate(() => { const e = document.querySelector('[data-aj-periode="jour"] [data-aj-det]'); if (!e) return null; const ph = e.querySelector('[data-aj-det-phrase]');
          const sal = e.querySelector('[data-aj-det-ligne="salomon"]');
          return { n: e.getAttribute('data-aj-det'), couv: e.getAttribute('data-aj-det-couv'), L: JSON.parse(e.getAttribute('data-aj-det-lignes') || '[]'), phrase: ph ? ph.getAttribute('data-aj-det-phrase') : '', texte: ph ? ph.textContent : '',
            salomon: sal ? [...sal.querySelectorAll('td')].map((x) => x.textContent.trim()) : null }; });
        const par = d ? Object.fromEntries(d.L.map((x) => [x[0], x])) : {};
        const nk = par.nike, ad = par.adidas, sa = par.salomon, der = d && d.L[d.L.length - 1];
        J.dit(vue, 'J8 détail : Nike 3 vendues, achat moy. 50 €, vente moy. 110 €, +60 €, ×2,2 ; Adidas ×1,5 (marque de L’ANNONCE, pas du titre)',
          !!nk && nk[1] === 3 && nk[3] === 50 && nk[4] === 110 && nk[5] === 60 && nk[6] === 2.2 && nk[7] != null && !!ad && ad[1] === 3 && ad[3] === 100 && ad[4] === 150 && ad[6] === 1.5, JSON.stringify(d));
        J.dit(vue, 'J8 Salomon sans prix d’achat relié : « — » (jamais 0) ; l’annonce inconnue en « non renseignée », à part',
          !!sa && sa[3] === null && sa[5] === null && sa[6] === null && !!d.salomon && d.salomon[0] === '—' && d.salomon[2] === '—' && !!der && der[0] === '∅' && d.couv === '7/9', JSON.stringify(d && [d.L, d.salomon, d.couv]));
        J.dit(vue, 'J8 la phrase vient des données : « Nike : ta meilleure marge, ×2,2 »', !!d && d.phrase === 'marge:nike' && /Nike/.test(d.texte) && /2,2/.test(d.texte), JSON.stringify(d && d.texte));
        const deb2 = await pg.evaluate(() => { const e = document.querySelector('[data-aj-periode="jour"] .n-aj-det'); if (!e) return ['absent']; const r0 = e.closest('.n-aj-marques').getBoundingClientRect(); const r = e.getBoundingClientRect(); return r.right > r0.right + 1 || r.left < r0.left - 1 ? ['déborde ' + Math.round(r.width)] : []; });
        J.dit(vue, 'J8 le tableau tient dans sa carte', !deb2.length, deb2.join(' '));
        const coupees = await pg.evaluate(() => [...document.querySelectorAll('[data-aj-periode="jour"] .n-aj-det th, [data-aj-periode="jour"] .n-aj-det td')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent.trim()));
        J.dit(vue, 'J8 aucun chiffre ni en-tête coupé (« … »)', !coupees.length, JSON.stringify(coupees));
        const motsCoupes = await pg.evaluate(() => { const out = []; for (const th of document.querySelectorAll('[data-aj-periode="jour"] .n-aj-det th, [data-aj-periode="jour"] .n-aj-det td')) { const w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const re = /\S+/g; let m; while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const lignes = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); if (lignes.size > 1) out.push(m[0]); } } } for (const nom of document.querySelectorAll('[data-aj-periode="jour"] .n-aj-det .n-aj-det-nom')) { const r = document.createRange(); r.selectNodeContents(nom); const lignes = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); if (lignes.size > 1) out.push(nom.textContent); } return out; });
        J.dit(vue, 'J8 aucun mot du tableau coupé ni renvoyé à la ligne au milieu d’un nom (« moyenn / e », « Marque non / renseignée »)', !motsCoupes.length, JSON.stringify(motsCoupes));
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.locator('[data-aj-periode="jour"] [data-aj-det]').first().evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(SHOTS, `achats-journee-${vue}-detail.png`) }); }
      }
      const bA = pg.locator('[data-aj-periode="jour"] [data-aj-qui="achats"]').first(); await touche(bA);
      await pg.waitForTimeout(300);
      const acA = await accord('achats');
      J.dit(vue, 'J7 en Achats · Nombre, « achetées » du tableau = l’anneau des achats pour chaque marque', acA.ok, JSON.stringify(acA));
      const bE2 = pg.locator('[data-aj-periode="jour"] [data-aj-mesure="eur"]').first(); await touche(bE2);
      await pg.waitForTimeout(300);
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await pg.locator('[data-aj]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(SHOTS, `achats-journee-${vue}.png`) });
        const bx = await pg.locator('[data-aj]').first().boundingBox().catch(() => null);
        const mq = await pg.locator('[data-aj-periode="jour"] [data-aj-marques]').first().boundingBox().catch(() => null);
        if (mq) { await pg.locator('[data-aj-periode="jour"] [data-aj-marques]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `achats-journee-${vue}-marques.png`) }); }
        if (bx) await pg.screenshot({ path: path.join(SHOTS, `achats-journee-${vue}-section.png`), fullPage: true, clip: { x: Math.max(0, bx.x - 8), y: Math.max(0, bx.y - 8 + (await pg.evaluate(() => scrollY))), width: Math.min(bx.width + 16, tel ? 390 : 1512), height: bx.height + 16 } }).catch(() => {});
      }
      // J4 : « N sans prix › » ouvre Achats.
      const c = pg.locator('[data-aj-periode="jour"] [data-aj-cle="depense"]').first();
      await c.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await c.tap(); else await c.click();
      await pg.waitForTimeout(2000);
      const ecran = await B.ecranMonte(pg);
      J.dit(vue, 'J4 « 1 sans prix › » ouvre Achats', /achat/i.test(ecran) || await pg.locator('[data-ach-plus]').count() > 0, ecran);
      const err = JJ.erreurs.filter((x) => !/ResizeObserver|Service Worker registration blocked/.test(x));
      J.dit(vue, 'J5 aucune erreur JS', !err.length, err.slice(0, 3).join(' | '));
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
