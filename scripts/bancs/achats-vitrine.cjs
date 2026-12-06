// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA VITRINE D'ACHATS » (4 déc., chantier A2 — Julien : « Le c est bien »). src/natif/ecrans/AchatsVitrine.jsx.
//  Vendeur INVENTÉ (_base-volume.cjs, `qr: true` : de vrais suivis Chronopost au point de retrait, code et QR), trois cas :
//    aucun     — aucun colis au point ;
//    un        — UN colis au point ⇒ UNE rangée (code en gros, QR à côté) ;
//    plusieurs — trois colis au MÊME point ⇒ TROIS rangées en longueur, chacune son code et son QR ; toucher ouvre le comptoir ;
//    depasse   — deux colis, dont un à la date limite PASSÉE ⇒ une seule rangée : le colis « à vérifier » n'est jamais proposé
//                au retrait (« 1 colis à vérifier » mène au tableau détaillé).
//  (4 déc. soir, Julien par le coordinateur : plus de grosses cases « à retirer » — des rangées avec le QR, comme « Toutes ».)
//  Au téléphone (390, sombre) et à l'ordinateur (1512, sombre), il exige :
//    V1 la ligne du mois « {Mois} · … » ; V2 les pastilles n'existent que si leur nombre > 0, la rangée disparaît quand une seule
//       catégorie a quelque chose ; V3 « À retirer » de la vitrine = le nombre publié pour le widget (`vrm_colis_retirer.total`) —
//       un seul nombre ; V4 une rangée par colis compté, code et QR, aucune tuile « à retirer » dans la grille, la rangée ouvre le comptoir ; V4c le colis à date passée n'est pas proposé ; V5 la grille : 2 colonnes à 390, 5 à 1512 ;
//    V6 la page grise de Ma journée (#22262B), jamais noire ; V7 aucune erreur JS.
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LIEU = 'Relais Rivoli\n12 rue des Lilas\n35000 Rennes';
// Le QR est celui de _base-volume.cjs : un VRAI QR (qrcode-generator, la forme de la prod : `qrB64` + `qrType` en data:) — le
// banc exige que l'image se charge (naturalWidth > 0), sur la rangée ET dans la feuille des codes.
function base(cas) {
  const b = B.fabriquer({ qr: true });
  const garder = cas === 'aucun' ? 0 : cas === 'un' ? 1 : cas === 'depasse' ? 2 : 3;
  let k = 0;
  for (const r of b.rows) {
    if (!/^email_track_chronopost_/.test(r.id) || !r.data || r.data.status !== 'available') continue;
    if (k < garder) { r.data.lieu = LIEU; if (cas === 'depasse' && k === 1) r.data.limite = new Date(Date.now() - 2 * 86400000).toISOString(); k++; }
    else { r.data.status = 'delivered'; r.data.statusLabel = 'Livré / retiré'; r.data.subject = r.data.subject.replace('est disponible', 'a été retiré'); }
  }
  if (cas === 'sites') {
    // (4 déc. soir, A2 — règle 11) Deux achats Leboncoin INVENTÉS (forme rangée par l'extension : `lbc_ventes.data.ventes`, objet
    // indexé, `isSeller: false` = un achat) : un expédié (« en route »), un finalisé. Le premier porte le MÊME titre qu'un achat
    // Vinted : il doit rester SA tuile (identité = n° de transaction Leboncoin), jamais fondue avec l'autre.
    const vt = (b.rows.find((r) => /_orders_purchased$/.test(r.id)) || { data: { payload: { my_orders: [{ title: 'Adidas achat 1' }] } } }).data.payload.my_orders[0].title;
    const d = (j) => new Date(Date.now() - j * 864e5).toISOString();
    b.rows.push({ id: 'lbc_ventes', data: { ventes: {
      'lbc-banc-1': { txId: 'lbc-banc-1', itemId: 910001, isSeller: false, title: vt, price: 4200, dateVente: d(2), stepStatus: 'shipped', stepLabel: 'Colis expédié', label: { trackingUrl: 'https://exemple.invalid/suivi/1' }, at: d(0) },
      'lbc-banc-2': { txId: 'lbc-banc-2', itemId: 910002, isSeller: false, title: 'Veste en jean Leboncoin banc', price: 2500, dateVente: d(9), stepStatus: 'done', at: d(0) },
    } } });
    b.lbcTitreCommun = vt;
  }
  return b;
}
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-vitrine');
  for (const vue of ['tel-sombre', 'ordi-sombre']) for (const cas of ['aucun', 'un', 'plusieurs', 'depasse', 'sites']) {
    const nom = `${vue} ${cas}`;
    const bb = base(cas); const titreCommun = bb.lbcTitreCommun || '';
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
    try {
      await B.demarrer(pg, ICI, 'achats');
      const vu = await pg.waitForSelector('[data-av]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'la vitrine est l’écran d’Achats', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => document.querySelector('[data-av]').getAttribute('data-av-retirer') !== '', null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const m = await pg.evaluate(() => {
        const r = document.querySelector('[data-av]');
        const past = [...r.querySelectorAll('[data-av-pastille]')].map((b) => ({ cle: b.getAttribute('data-av-pastille'), n: Number(b.getAttribute('data-av-n')) }));
        const g = r.querySelector('[data-av-grille]');
        const cols = g ? getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length : 0;
        let pub = null; try { pub = JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null'); } catch (_) {}
        const main = document.querySelector('.vrm-main[data-ecran="achats"]');
        return { mois: (r.querySelector('[data-av-mois]') || {}).textContent || '', retirer: r.getAttribute('data-av-retirer'), route: Number(r.getAttribute('data-av-route')), relier: Number(r.getAttribute('data-av-relier')),
          past, cols, rangees: [...r.querySelectorAll('[data-av-rangee]')].map((x) => ({ pasLu: !!x.querySelector('[data-av-pas-lu]'), retire: (() => { const b = x.querySelector('[data-av-retire]'); return b ? Math.round(b.getBoundingClientRect().height) : 0; })(), photo: !!x.querySelector('.achv-rangee-photo img'), code: (x.querySelector('[data-av-code]') || {}).textContent || '', qr: !!x.querySelector('[data-av-qr] img'), qrCharge: (() => { const i = x.querySelector('[data-av-qr] img'); return !!(i && i.complete && i.naturalWidth > 0); })(),
            date: (x.querySelector('[data-av-date]') || {}).textContent || '', dateEntiere: (() => { const d = x.querySelector('[data-av-date]'); return !!(d && d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= window.innerWidth); })(), h: x.getBoundingClientRect().height, w: x.getBoundingClientRect().width })),
          debord: [...r.querySelectorAll('[data-av-pastille], [data-av-cherche], [data-av-tri]')].filter((x) => x.getBoundingClientRect().right > window.innerWidth + 1).map((x) => x.getAttribute('data-av-pastille') || x.tagName),
          etatsCoupes: [...r.querySelectorAll('.achv-tuile-etat')].filter((x) => x.scrollWidth > x.clientWidth + 1).length,
          etatPrixMemeLigne: [...r.querySelectorAll('.achv-tuile-pied')].filter((p) => { const e = p.querySelector('.achv-tuile-etat'), b = p.querySelector('.achv-tuile-prix'); return e && b && Math.abs(e.getBoundingClientRect().top - b.getBoundingClientRect().top) < 4; }).length,
          cherche: (() => { const i = r.querySelector('[data-av-cherche]'); if (!i) return null; const c = document.createElement('canvas').getContext('2d'); const st = getComputedStyle(i); c.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; return { place: i.placeholder, tient: c.measureText(i.placeholder).width <= i.clientWidth }; })(),
          cleBrute: ((r.innerText || '').match(/\bav\.[a-zA-Z.]+/) || [''])[0], verif: r.querySelector('[data-av-verif]') ? r.querySelector('[data-av-verif]').getAttribute('data-av-verif') : '', larg: r.getBoundingClientRect().width,
          tuilesCode: [...r.querySelectorAll('[data-av-grille] li')].filter((x) => /code \d/.test(x.textContent)).length, pub: pub && Number.isFinite(pub.total) ? pub.total : null, fond: main ? getComputedStyle(main).backgroundColor : '' };
      });
      J.dit(nom, 'V1 la ligne du mois', /·/.test(m.mois) && m.mois.length > 4, m.mois);
      const nonVides = [['retirer', Number(m.retirer) || 0], ['route', m.route], ['relier', m.relier]].filter(([, n]) => n > 0);
      J.dit(nom, 'V2 une pastille par catégorie non vide, aucune si une seule', nonVides.length > 1 ? (m.past.length === nonVides.length && m.past.every((p) => p.n > 0)) : m.past.length === 0, JSON.stringify({ past: m.past, nonVides }));
      J.dit(nom, 'V3 « À retirer » = le nombre publié pour le widget (un seul nombre)', m.pub != null && Number(m.retirer) === m.pub, JSON.stringify({ vitrine: m.retirer, publie: m.pub }));
      const attendu = { aucun: 0, un: 1, plusieurs: 3, depasse: 1, sites: 3 }[cas];
      J.dit(nom, `V3b ${attendu} colis à retirer`, Number(m.retirer) === attendu, m.retirer);
      J.dit(nom, `V4 ${attendu} rangée(s), une par colis compté, chacune son code et son QR`, m.rangees.length === (cas === 'depasse' ? 1 : attendu) && m.rangees.every((x) => /\d{4,}/.test(x.code) && x.qr), JSON.stringify(m.rangees));
      J.dit(nom, 'V4g chaque rangée a « Retiré » (≥ 44 px), le geste du comptoir', m.rangees.every((x) => x.retire >= 44), JSON.stringify(m.rangees.map((x) => x.retire)));
      J.dit(nom, 'V4e chaque QR est une image CHARGÉE (naturalWidth > 0)', m.rangees.every((x) => x.qrCharge), JSON.stringify(m.rangees.map((x) => x.qrCharge)));
      J.dit(nom, 'V4f la date limite se lit EN ENTIER (« avant le … », sa ligne, rien de coupé)', m.rangees.every((x) => /\d/.test(x.date) && x.dateEntiere), JSON.stringify(m.rangees.map((x) => [x.date, x.dateEntiere])));
      J.dit(nom, 'V8 rien ne sort de l’écran à droite (pastilles, recherche, tri)', m.debord.length === 0, JSON.stringify(m.debord));
      J.dit(nom, 'V8 le texte d’aide de la recherche tient dans son champ', !!(m.cherche && m.cherche.tient), JSON.stringify(m.cherche));
      J.dit(nom, 'V8 tuiles : l’état n’est jamais coupé, le prix sur sa propre ligne', m.etatsCoupes === 0 && m.etatPrixMemeLigne === 0, JSON.stringify({ coupes: m.etatsCoupes, memeLigne: m.etatPrixMemeLigne }));
      J.dit(nom, 'V4 des rangées EN LONGUEUR (toute la largeur, ≥ 44 px), aucune tuile « à retirer » dans la grille', m.rangees.every((x) => x.w >= m.larg - 40 && x.h >= 44) && m.tuilesCode === 0, JSON.stringify({ r: m.rangees, larg: m.larg, tuilesCode: m.tuilesCode }));
      // Ces colis Chronopost ne sont reliés à AUCUN achat (aucune identité commune) : « Contenu pas encore lu », aucune photo devinée.
      J.dit(nom, 'V4d colis sans identité : « Contenu pas encore lu », aucune photo', m.rangees.every((x) => x.pasLu && !x.photo), JSON.stringify(m.rangees));
      if (cas === 'depasse') J.dit(nom, 'V4c le colis à date passée n’est pas proposé : « 1 colis à vérifier »', m.verif === '1', JSON.stringify({ verif: m.verif, n: m.rangees.length }));
      if (cas === 'depasse') {
        await pg.locator('[data-av-verif] summary').first().click();
        const vr = await pg.evaluate(() => [...document.querySelectorAll('[data-av-verif-colis]')].map((li) => ({ raison: li.getAttribute('data-av-verif-raison'), texte: (li.querySelector('.achv-verif-raison') || {}).textContent || '', vu: li.getClientRects().length > 0, h: Math.round(li.getBoundingClientRect().height) })));
        J.dit(nom, 'V4i « 1 colis à vérifier » se déplie : SA raison en une ligne (date limite dépassée), visible, ≥ 44 px', vr.length === 1 && vr[0].raison === 'depasse' && /dépassée/.test(vr[0].texte) && vr[0].vu && vr[0].h >= 44, JSON.stringify(vr));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}-verif.png`) });
      }
      else J.dit(nom, 'V4c aucun « à vérifier » quand tout est compté', m.verif === '', m.verif);
      if (m.rangees.length) {
        await pg.locator('[data-av-rangee] button').first().click();
        const g = await pg.waitForSelector('.n-gc[role="dialog"]', { timeout: 8000 }).then(() => true).catch(() => false);
        J.dit(nom, 'V4b toucher la rangée ouvre le comptoir des codes', g);
        if (g) { await pg.waitForTimeout(400); const qg = await pg.evaluate(() => [...document.querySelectorAll('.n-gc[role="dialog"] img')].filter((i) => /^data:image\/(gif|png)/.test(i.src)).map((i) => i.complete && i.naturalWidth > 0));
          J.dit(nom, 'V4h la feuille des codes montre le QR CHARGÉ (naturalWidth > 0)', qg.length > 0 && qg.every(Boolean), JSON.stringify(qg));
          const coul = await pg.evaluate(() => { const g = document.querySelector('.n-gc[role="dialog"]'); const cs = (el) => el ? getComputedStyle(el).backgroundColor : '';
            const ret = [...g.querySelectorAll('button')].find((b) => b.hasAttribute('data-gc-retirer'));
            return { carte: cs(g.querySelector('.n-gc-blanc')), retire: cs(ret), qr: cs(g.querySelector('.n-gc-qr')), code: g.querySelector('.n-gc-code') ? getComputedStyle(g.querySelector('.n-gc-code')).color : '' }; });
          J.dit(nom, 'V4j la feuille des codes au gris : carte #2E3339, « Retiré » #383E45 (plus de vert), le QR sur son carré BLANC, code clair', coul.carte === 'rgb(46, 51, 57)' && coul.retire === 'rgb(56, 62, 69)' && coul.qr === 'rgb(255, 255, 255)' && (coul.code.match(/\d+/g) || []).slice(0, 3).every((n) => Number(n) >= 220), JSON.stringify(coul)); }
        if (SHOTS && cas === 'plusieurs') await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}-codes.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        await pg.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} });
      }
      J.dit(nom, `V5 la grille a ${/tel/.test(vue) ? 2 : 5} colonnes`, m.cols === (/tel/.test(vue) ? 2 : 5), String(m.cols));
      J.dit(nom, 'V6 la page grise de Ma journée (#22262B), pas noire', m.fond === 'rgb(34, 38, 43)', m.fond);
      if (/ordi/.test(vue)) {
        const tete = await pg.evaluate(() => { const h = document.querySelector('[data-ach-titre]'); const h1 = h && h.querySelector('h1'); const place = document.querySelector('[data-achats-tete-ordi]');
          const bts = [...document.querySelectorAll('[data-glisser-ouvrir="achats"], [data-achats-scan] button')].filter((b) => b.getClientRects().length);
          const rh = h && h.getBoundingClientRect(), r1 = h1 && h1.getBoundingClientRect();
          return { dansPlace: bts.length > 0 && bts.every((b) => place && place.contains(b)), n: bts.length,
            memeLigne: !!(r1 && bts.every((b) => { const r = b.getBoundingClientRect(); return r.top < r1.bottom && r.bottom > r1.top; })),
            deborde: rh ? bts.filter((b) => b.getBoundingClientRect().right > rh.right + 1 || b.getBoundingClientRect().right > window.innerWidth).length : -1 }; });
        J.dit(nom, 'V9 à l’ordinateur, Calculette et Relier sont dans la tête (à droite du titre, même ligne), rien ne déborde', tete.dansPlace && tete.n >= 2 && tete.memeLigne && tete.deborde === 0, JSON.stringify(tete));
      }
      if (cas === 'sites') {
        // La recherche trouve aussi par le NOM du site (les tuiles anciennes sont au-delà de la première page).
        await pg.locator('[data-av-cherche]').first().fill('leboncoin');
        await pg.waitForFunction(() => document.querySelectorAll('[data-av-tuile-site="leboncoin"]').length >= 2, null, { timeout: 20000 }).catch(() => {});
        const st = await pg.evaluate(() => { const g = [...document.querySelectorAll('[data-av-grille] > li')];
          const lbc = g.filter((li) => li.getAttribute('data-av-tuile-site') === 'leboncoin');
          return { lbc: lbc.map((li) => ({ cle: li.getAttribute('data-av-tuile'), cat: li.getAttribute('data-av-cat'), marque: (li.querySelector('[data-av-site]') || {}).textContent || '', lien: (li.querySelector('a') || {}).href || '', role: li.firstElementChild && li.firstElementChild.tagName })),
            marquesVinted: g.filter((li) => li.getAttribute('data-av-tuile-site') === 'vinted' && li.querySelector('[data-av-site="vinted"]')).length,
            memeGrille: lbc.length > 0 && lbc.every((li) => li.parentElement === g[0].parentElement),
            listeLbc: [...document.querySelectorAll('[data-lbc-achat]')].filter((x) => x.getClientRects().length).length,
            route: Number(document.querySelector('[data-av]').getAttribute('data-av-route')) }; });
        J.dit(nom, 'V10 les achats Leboncoin sont des tuiles de la MÊME grille, chacune SA clé (n° de transaction), marque « Leboncoin »', st.memeGrille && st.lbc.length === 2 && st.lbc.every((x) => /^leboncoin:lbc-banc-[12]$/.test(x.cle) && /Leboncoin/i.test(x.marque)), JSON.stringify(st.lbc));
        // Le titre COMMUN cherché : la tuile Vinted et la tuile Leboncoin, côte à côte, chacune SA clé et SA marque.
        await pg.locator('[data-av-cherche]').first().fill(titreCommun);
        await pg.waitForTimeout(400);
        const mm = await pg.evaluate(() => [...document.querySelectorAll('[data-av-grille] > li')].map((li) => ({ site: li.getAttribute('data-av-tuile-site'), cle: li.getAttribute('data-av-tuile'), marque: !!li.querySelector('[data-av-site]') })));
        J.dit(nom, 'V10b l’achat Leboncoin au même titre qu’un achat Vinted reste SA tuile (jamais fondu par ressemblance)', mm.some((x) => x.cle === 'leboncoin:lbc-banc-1') && mm.some((x) => x.site === 'vinted') && mm.every((x) => x.marque), JSON.stringify(mm.slice(0, 6)));
        await pg.locator('[data-av-cherche]').first().fill('');
        J.dit(nom, 'V10c l’expédié est « en route » (compté dans la pastille), son geste est SON lien de suivi ; le finalisé se lit sans faux bouton', (st.lbc.find((x) => x.cle === 'leboncoin:lbc-banc-1') || {}).cat === 'route' && /exemple\.invalid\/suivi\/1/.test((st.lbc.find((x) => x.cle === 'leboncoin:lbc-banc-1') || {}).lien) && (st.lbc.find((x) => x.cle === 'leboncoin:lbc-banc-2') || {}).role === 'DIV', JSON.stringify(st.lbc));
        J.dit(nom, 'V10d la liste Leboncoin d’avant ne double pas les tuiles sous la vitrine', st.listeLbc === 0, String(st.listeLbc));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}.png`) });
        // Le filtre par site de l'onglet : « Leboncoin » ⇒ la vitrine reste, seulement les tuiles Leboncoin (avant : écran vide —
        // le morceau Vinted, qui porte la vitrine, était caché). Puis « Toutes » à nouveau.
        const puce = pg.locator('[data-fp="achats"] [data-fp-site="leboncoin"]').first();
        if (await puce.count()) {
          await puce.click(); await pg.waitForTimeout(600);
          const f = await pg.evaluate(() => { const av = document.querySelector('[data-av]'); const g = [...document.querySelectorAll('[data-av-grille] > li')];
            return { vitrine: !!(av && av.getClientRects().length), sites: [...new Set(g.map((li) => li.getAttribute('data-av-tuile-site')))], n: g.length, rangees: document.querySelectorAll('[data-av-rangee]').length }; });
          J.dit(nom, 'V10e filtre « Leboncoin » : la vitrine reste, seulement les tuiles Leboncoin (rien de Vinted, ni colis à retirer Vinted)', f.vitrine && f.n === 2 && f.sites.length === 1 && f.sites[0] === 'leboncoin' && f.rangees === 0, JSON.stringify(f));
          await pg.locator('[data-fp="achats"] [data-fp-site="toutes"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        } else J.dit(nom, 'V10e le filtre par site est là (Toutes · Vinted · Leboncoin)', false, 'pas de puce Leboncoin');
      }
      const pager = await pg.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /affichés sur/.test(b.textContent) && !b.closest('[data-av]')).length);
      J.dit(nom, 'V11 sous la vitrine, aucun « Voir plus — N affichés sur M » de l’ancienne liste', pager === 0, String(pager));
      if (cas === 'un') {
        // V12 (5 déc.) Calculette et Relier : au téléphone dans le « ⋯ » (un toucher ouvre CHACUN), à l'ordinateur sur la ligne du
        // titre et PAS en double dans le « ⋯ ».
        const ouvrirMenu = async () => { await pg.locator('[data-ach-plus]').first().click(); await pg.waitForSelector('[data-ach-plus-feuille]', { timeout: 8000 }); await pg.waitForTimeout(300); };
        const visibles = () => pg.evaluate(() => ['calculette', 'relier'].filter((k) => { const r = document.querySelector(`[data-ach-plus-feuille] [data-ach-geste="${k}"]`); return r && r.getClientRects().length > 0; }));
        if (/tel/.test(vue)) {
          await ouvrirMenu();
          J.dit(nom, 'V12 au téléphone, Calculette et Relier sont dans le « ⋯ »', JSON.stringify(await visibles()) === '["calculette","relier"]', JSON.stringify(await visibles()));
          await pg.locator('[data-ach-plus-feuille] [data-ach-geste="calculette"]').first().click();
          const calc = await pg.waitForSelector('[data-calculette-feuille], [data-calculette]', { timeout: 8000 }).then(() => true).catch(() => false);
          J.dit(nom, 'V12b « Calculette » du « ⋯ » ouvre la calculette', calc);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
          await pg.waitForFunction(() => !document.querySelector('[data-calculette-feuille]'), null, { timeout: 5000 }).catch(() => {});
          await ouvrirMenu();
          await pg.locator('[data-ach-plus-feuille] [data-ach-geste="relier"]').first().click();
          const rel = await pg.waitForSelector('[data-relier-glisser]', { timeout: 10000 }).then(() => true).catch(() => false);
          J.dit(nom, 'V12c « Relier achats et ventes » du « ⋯ » ouvre la feuille Relier', rel);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
        } else {
          await ouvrirMenu();
          J.dit(nom, 'V12 à l’ordinateur, Calculette et Relier ne sont PAS en double dans le « ⋯ » (ils sont sur la ligne du titre)', (await visibles()).length === 0, JSON.stringify(await visibles()));
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        }
      }
      J.dit(nom, 'V7 aucune clé de traduction brute à l’écran', !m.cleBrute, m.cleBrute);
      J.dit(nom, 'V7 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}.png`) }); }
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
