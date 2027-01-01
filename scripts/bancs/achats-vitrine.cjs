// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA VITRINE D'ACHATS » (4 déc., chantier A2 — Julien : « Le c est bien »). src/natif/ecrans/AchatsVitrine.jsx.
//  Vendeur INVENTÉ (_base-volume.cjs, `qr: true` : de vrais suivis Chronopost au point de retrait, code et QR), trois cas :
//    aucun     — aucun colis au point ;
//    un        — UN colis au point ⇒ UNE rangée (code en gros, QR à côté) ;
//    plusieurs — trois colis au MÊME point ⇒ TROIS rangées en longueur, chacune son code et son QR ; toucher ouvre le comptoir ;
//    depasse   — deux colis, dont un à la date limite PASSÉE ⇒ une seule rangée : le colis « à vérifier » n'est jamais proposé
//                au retrait (« 1 colis à vérifier » mène au tableau détaillé).
//  (8 déc., Julien : « vas-y applique ça » — maquettes v3, iPhone de droite et ordinateur B) : la vitrine devient la liste v3 —
//  trois compteurs (À retirer · En route · À relier), les colis groupés par point, le code en PLAQUE (le QR dans le comptoir).
//  Au téléphone (390, sombre) et à l'ordinateur (1512, sombre), il exige :
//    V1 plus de ligne du mois (« … · 0 € pour 0 paire » : elle vit dans Argent) ; V2 trois compteurs, chacun LE nombre de la vitrine ;
//    V3 « À retirer » = le nombre publié pour le widget (`vrm_colis_retirer.total`) — un seul nombre ; V4 une rangée par colis
//    compté, SA plaque de code, en longueur ; la rangée ouvre le comptoir (QR chargé, « Retiré » ≥ 44 px) ; V4c le colis à date
//    passée n'est pas proposé (« 1 colis à vérifier » déplie SA raison) ; V5 aucune grille de tuiles ; V6 la page grise, jamais
//    noire ; V7 aucune erreur JS ; V12 Calculette et Relier une seule fois (barre du haut au téléphone, ligne du titre à l'ordinateur).
//  (8 déc. soir, Julien : Achats et À retirer « exactement comme la maquette ») AU TÉLÉPHONE : trois TUILES En route · À retirer ·
//  Arrivés (chacune LE nombre de la vitrine) ; la recherche derrière la pilule filtre ; les colis à retirer sur la page « À retirer »
//  (la tuile), une CARTE par code (même plaque entière, même date entière, même comptoir) ; Calculette dans « Action ⌄ » et Relier
//  sur la rangée « Relier achats et ventes » (plus dans la barre du haut). Les mêmes exigences, lues là où la maquette les met.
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
  if (cas === 'un') {
    // (8 déc. — Julien : « mets aussi les annulés avec ceux qui n'ont pas été récupérés ») Trois achats INVENTÉS aux formes mesurées :
    // deux colis pas retirés repartis chez le vendeur (statut Vinted « non réclamée - Retournée »), dont un au prix PAS LU ; une
    // commande annulée. Tous trois dans « Annulés et retours », aucun dans À retirer ni En route ; le total dit « au moins ».
    const ach = b.rows.find((r) => /_orders_purchased$/.test(r.id)).data.payload.my_orders;
    const NR = "Commande non réclamée - Retournée à l'expéditeur.rice", d = (j) => new Date(Date.now() - j * 864e5).toISOString();
    Object.assign(ach[3], { status: NR, title: 'Exemple retour banc', price: { amount: '31.0', currency_code: 'EUR' }, date: d(9) });
    Object.assign(ach[5], { status: NR, title: 'Exemple retour sans prix banc', price: null, date: d(8) });
    Object.assign(ach[6], { status: 'Commande annulée', title: 'Exemple annulé banc', price: { amount: '24.0', currency_code: 'EUR' }, date: d(2) });
    b.arTx = { retour: String(ach[3].transaction_id), sansPrix: String(ach[5].transaction_id), annule: String(ach[6].transaction_id) };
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
    // (29 déc., coutures-sites-bientot) Ses achats Leboncoin : Leboncoin lui est OUVERT (`proprio`) ; fermé, ils ne sont plus montrés.
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb, { proprio: true });
    try {
      await B.demarrer(pg, ICI, 'achats');
      const vu = await pg.waitForSelector('[data-av]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'la vitrine est l’écran d’Achats', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => document.querySelector('[data-av]').getAttribute('data-av-retirer') !== '', null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const tel = /tel/.test(vue);
      // Au téléphone, la recherche est derrière la pilule « filtre » (la maquette) : l'ouvrir AVANT de la mesurer.
      const ouvrirFiltre = async () => { if (tel && await pg.locator('[data-av3-filtre="0"]').count()) { await pg.locator('[data-av3-filtre="0"]').first().click(); await pg.waitForSelector('[data-av-cherche]', { timeout: 8000 }).catch(() => {}); } };
      // « En route » : au téléphone, la page « À retirer » n'a pas les tuiles (la maquette) — on en revient en retouchant l'onglet
      // Achats (le geste du téléphone), puis la tuile.
      const versRoute = async () => {
        // (10 déc., trois états) En route vit dans « En cours » (après les colis à retirer).
        await pg.locator('[data-av-pastille="retirer"]').first().click(); await pg.waitForTimeout(400);
      };
      await ouvrirFiltre();
      const mesurer = () => pg.evaluate(() => {
        const r = document.querySelector('[data-av]');
        const past = [...r.querySelectorAll('[data-av-pastille]')].map((b) => ({ cle: b.getAttribute('data-av-pastille'), n: b.getAttribute('data-av-n') }));
        let pub = null; try { pub = JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null'); } catch (_) {}
        const main = document.querySelector('.vrm-main[data-ecran="achats"]');
        const col = r.querySelector('.av3-gauche') || r;
        return { mois: !!document.querySelector('[data-av-mois]') || /pour 0 paire/.test(document.body.innerText || ''), retirer: r.getAttribute('data-av-retirer'), relier: Number(r.getAttribute('data-av-relier')), cours: r.getAttribute('data-av-cours'), finalises: r.getAttribute('data-av-finalises'), annules: r.getAttribute('data-av-annules'), total: r.getAttribute('data-av-total'), aVerifier: r.getAttribute('data-av-a-verifier'),
          relierRangee: !!document.querySelector('[data-av] [data-av-relier-ligne]'),
          past, grille: document.querySelectorAll('.achv-grille, [data-av-grille] > li.achv-tuile').length,
          rangees: [...r.querySelectorAll('[data-av-rangee][data-av-compte="1"]')].map((x) => { const pl = x.querySelector('.av3-plaque, .av3-code-n'); const so = x.querySelector('.n-v3-ligne-sous, .av3-code-sous');
            return { carte: x.classList.contains('av3-code-carte'), pasLu: x.hasAttribute('data-av-pas-lu'), photo: !!x.getAttribute('data-av-photo'), code: (x.querySelector('[data-av-code]') || {}).textContent || '', plaqueEntiere: !!(pl && pl.scrollWidth <= pl.clientWidth + 1),
              date: x.getAttribute('data-av-date') || '', sous: so ? so.textContent : '', dateEntiere: !!(so && so.scrollWidth <= so.clientWidth + 1 && so.getBoundingClientRect().right <= window.innerWidth), h: x.getBoundingClientRect().height, w: x.getBoundingClientRect().width }; }),
          debord: [...r.querySelectorAll('[data-av-pastille], [data-av-cherche], [data-av-tri]')].filter((x) => x.getBoundingClientRect().right > window.innerWidth + 1).map((x) => x.getAttribute('data-av-pastille') || x.tagName),
          cherche: (() => { const i = r.querySelector('[data-av-cherche]'); if (!i) return null; const c = document.createElement('canvas').getContext('2d'); const st = getComputedStyle(i); c.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; return { place: i.placeholder, tient: c.measureText(i.placeholder).width <= i.clientWidth }; })(),
          cleBrute: ((r.innerText || '').match(/\bav3?\.[a-zA-Z.]+/) || [''])[0], verif: r.querySelector('[data-av-verif]') ? r.querySelector('[data-av-verif]').getAttribute('data-av-verif') : '', larg: col.getBoundingClientRect().width,
          pub: pub && Number.isFinite(pub.total) ? pub.total : null, fond: main ? getComputedStyle(main).backgroundColor : '' };
      });
      const m = await mesurer();
      if (tel) {
        // (10 déc., trois états) Les colis à retirer vivent EN TÊTE de « En cours » (la case de départ) : y être, puis relire.
        await pg.locator('[data-av-pastille="retirer"]').first().click();
        const page = await pg.waitForSelector('[data-av][data-av3-page="retirer"]', { timeout: 8000 }).then(() => true).catch(() => false);
        J.dit(nom, 'V2c au téléphone, la case « En cours » montre les colis à retirer', page);
        await pg.waitForTimeout(400);
        const m2 = await mesurer();
        Object.assign(m, { rangees: m2.rangees, verif: m2.verif, larg: m2.larg, debord: m.debord.concat(m2.debord) });
      }
      J.dit(nom, 'V1 plus de ligne du mois (« 0 € pour 0 paire » vit dans Argent)', !m.mois, String(m.mois));
      const pn = (k) => (m.past.find((x) => x.cle === k) || {}).n;
      if (tel) {
        J.dit(nom, 'V2b « N à relier à une vente » est une rangée sous la liste (un toucher)', m.relier > 0 ? m.relierRangee : !m.relierRangee, JSON.stringify({ r: m.relier, l: m.relierRangee }));
      }
      // (10 déc., Julien : « un achat finalisé, achat en cours et achat annulé ») trois cases, au téléphone comme à l'ordinateur.
      // (19 déc. soir, mis à jour : les cases deviennent les onglets de src/achats/ongletsAchats.js ; la somme reste le total.)
      J.dit(nom, 'V2 les onglets (les neuf, 27 déc.), chacun SON nombre, la somme = le total', m.past.map((x) => x.cle).join() === 'tous,route,retirer,confirmer,retires,retours,litiges,annules,termines' && m.past.filter((x) => x.cle !== 'tous').reduce((t, x) => t + Number(x.n || 0), 0) + Number(m.aVerifier || 0) === Number(m.total), JSON.stringify({ past: m.past, t: m.total }));
      J.dit(nom, 'V3 « À retirer » = le nombre publié pour le widget (un seul nombre)', m.pub != null && Number(m.retirer) === m.pub, JSON.stringify({ vitrine: m.retirer, publie: m.pub }));
      const attendu = { aucun: 0, un: 1, plusieurs: 3, depasse: 1, sites: 3 }[cas];
      J.dit(nom, `V3b ${attendu} colis à retirer`, Number(m.retirer) === attendu, m.retirer);
      J.dit(nom, `V4 ${attendu} rangée(s), une par colis compté, chacune SA plaque de code (entière)`, m.rangees.length === (cas === 'depasse' ? 1 : attendu) && m.rangees.every((x) => /\d{3}/.test(x.code) && x.plaqueEntiere), JSON.stringify(m.rangees));
      J.dit(nom, 'V4f la date limite se lit EN ENTIER (« Jusqu’au … », rien de coupé)', m.rangees.every((x) => x.date && /\d/.test(x.sous) && x.dateEntiere), JSON.stringify(m.rangees.map((x) => [x.sous, x.dateEntiere])));
      J.dit(nom, 'V8 rien ne sort de l’écran à droite (compteurs, recherche, tri)', m.debord.length === 0, JSON.stringify(m.debord));
      J.dit(nom, 'V8 le texte d’aide de la recherche tient dans son champ', !!(m.cherche && m.cherche.tient), JSON.stringify(m.cherche));
      J.dit(nom, 'V4 des rangées EN LONGUEUR (toute la largeur de la liste, ≥ 44 px)', m.rangees.every((x) => x.w >= m.larg - 40 && x.h >= 44), JSON.stringify({ r: m.rangees.map((x) => [x.w, x.h]), larg: m.larg }));
      // Ces colis Chronopost ne sont reliés à AUCUN achat (aucune identité commune) : « pas encore lu », aucune photo devinée.
      J.dit(nom, 'V4d colis sans identité : pas lu, aucune photo devinée', m.rangees.every((x) => x.pasLu && !x.photo), JSON.stringify(m.rangees));
      // V4k (8 déc., coordinateur : « au point relais, il montre le QR puis marque retiré — en 1 toucher »). À l'ordinateur, chaque
      // rangée comptée porte « Retiré » (≥ 44 px, hors du bouton d'ouverture) et SON QR chargé ; au téléphone, la rangée ouvre le
      // comptoir (V4b) qui a « Retiré » (V4g) et le QR chargé (V4h).
      if (/ordi/.test(vue) && m.rangees.length) {
        const ro = await pg.evaluate(() => [...document.querySelectorAll('[data-av] [data-av-rangee][data-av-compte="1"]')].map((x) => { const b = x.querySelector('[data-av-retire]'); const i = x.querySelector('[data-av-qr] img');
          return { retire: b ? Math.round(b.getBoundingClientRect().height) : 0, horsOuvrir: !!(b && !b.closest('.n-v3-ligne-corps')), qr: !!(i && i.complete && i.naturalWidth > 0), point: (x.closest('.av3-groupe') || {}).querySelector ? ((x.closest('.av3-groupe').querySelector('[data-av-point-sous]') || {}).textContent || '') : '' }; }));
        J.dit(nom, 'V4k à l’ordinateur, chaque rangée : « Retiré » (≥ 44 px, un toucher) et SON QR chargé', ro.length > 0 && ro.every((x) => x.retire >= 44 && x.horsOuvrir && x.qr), JSON.stringify(ro));
        J.dit(nom, 'V4m sous le point : ville · transporteur', ro.every((x) => /Rennes/.test(x.point) && /Chronopost/i.test(x.point)), JSON.stringify(ro.map((x) => x.point)));
      }
      if (cas === 'depasse') J.dit(nom, 'V4c le colis à date passée n’est pas proposé : « 1 colis à vérifier »', m.verif === '1', JSON.stringify({ verif: m.verif, n: m.rangees.length }));
      if (cas === 'depasse') {
        await pg.locator('[data-av-verif] button, button[data-av-verif]').first().click(); await pg.waitForTimeout(400);
        const vr = await pg.evaluate(() => [...document.querySelectorAll('[data-av-verif-colis]')].map((li) => ({ raison: li.getAttribute('data-av-verif-raison'), texte: (li.querySelector('.n-v3-ligne-sous, .av3-code-sous') || {}).textContent || '', vu: li.getClientRects().length > 0, h: Math.round(li.getBoundingClientRect().height) })));
        J.dit(nom, 'V4i « 1 colis à vérifier » se déplie : SA raison en une ligne (date limite dépassée), visible, ≥ 44 px', vr.length === 1 && vr[0].raison === 'depasse' && /dépassée/.test(vr[0].texte) && vr[0].vu && vr[0].h >= 44, JSON.stringify(vr));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}-verif.png`) });
      }
      else J.dit(nom, 'V4c aucun « à vérifier » quand tout est compté', m.verif === '', m.verif);
      if (m.rangees.length) {
        await pg.locator('[data-av-rangee][data-av-compte="1"] button').first().click();
        const g = await pg.waitForSelector('.n-gc[role="dialog"]', { timeout: 8000 }).then(() => true).catch(() => false);
        J.dit(nom, 'V4b toucher la rangée ouvre le comptoir des codes', g);
        if (g) { await pg.waitForTimeout(400); const qg = await pg.evaluate(() => [...document.querySelectorAll('.n-gc[role="dialog"] img')].filter((i) => /^data:image\/(gif|png)/.test(i.src)).map((i) => i.complete && i.naturalWidth > 0));
          J.dit(nom, 'V4h la feuille des codes montre le QR CHARGÉ (naturalWidth > 0)', qg.length > 0 && qg.every(Boolean), JSON.stringify(qg));
          const hr = await pg.evaluate(() => { const b = document.querySelector('.n-gc[role="dialog"] [data-gc-retirer]'); return b ? Math.round(b.getBoundingClientRect().height) : 0; });
          J.dit(nom, 'V4g « Retiré » est dans le comptoir (≥ 44 px)', hr >= 44, String(hr));
          const coul = await pg.evaluate(() => { const g = document.querySelector('.n-gc[role="dialog"]'); const cs = (el) => el ? getComputedStyle(el).backgroundColor : '';
            const ret = [...g.querySelectorAll('button')].find((b) => b.hasAttribute('data-gc-retirer'));
            return { carte: cs(g.querySelector('.n-gc-blanc')), retire: cs(ret), qr: cs(g.querySelector('.n-gc-qr')), code: g.querySelector('.n-gc-code') ? getComputedStyle(g.querySelector('.n-gc-code')).color : '' }; });
          J.dit(nom, 'V4j la feuille des codes au gris : carte #2E3339, « Retiré » #383E45 (plus de vert), le QR sur son carré BLANC, code clair', coul.carte === 'rgb(46, 51, 57)' && coul.retire === 'rgb(56, 62, 69)' && coul.qr === 'rgb(255, 255, 255)' && (coul.code.match(/\d+/g) || []).slice(0, 3).every((n) => Number(n) >= 220), JSON.stringify(coul)); }
        if (SHOTS && cas === 'plusieurs') await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}-codes.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        await pg.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} });
      }
      J.dit(nom, 'V5 aucune grille de tuiles : des rangées', m.grille === 0, String(m.grille));
      J.dit(nom, 'V6 la page grise, jamais noire', (() => { const c = (m.fond.match(/\d+/g) || []).slice(0, 3).map(Number); return c.length === 3 && c.every((n) => n >= 20 && n <= 60); })(), m.fond);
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
        // Les achats Leboncoin sont des rangées de la MÊME liste « En route » (la règle 11 : même article, mêmes gestes) ; la
        // recherche trouve aussi par le nom du site.
        await versRoute(); await ouvrirFiltre();
        const rangeesSite = () => pg.evaluate(() => { const g = [...document.querySelectorAll('[data-av] [data-av-tuile]')];
          return g.map((li) => ({ cle: li.getAttribute('data-av-tuile'), cat: li.getAttribute('data-av-cat'), site: li.getAttribute('data-av-tuile-site'), liste: (li.closest('[data-av3-liste]') || {}).getAttribute ? li.closest('[data-av3-liste]').getAttribute('data-av3-liste') : '' })); });
        await pg.locator('[data-av-cherche]').first().fill('leboncoin'); await pg.waitForTimeout(500);
        const lbc = (await rangeesSite()).filter((x) => x.site === 'leboncoin');
        J.dit(nom, 'V10 l’achat Leboncoin expédié est une rangée « En route » de la même liste, SA clé (n° de transaction)', lbc.length === 1 && lbc[0].cle === 'leboncoin:lbc-banc-1' && lbc[0].cat === 'route' && lbc[0].liste === 'route', JSON.stringify(lbc));
        // Le titre COMMUN cherché : la rangée Leboncoin reste SA rangée (jamais fondue avec l'achat Vinted du même titre).
        await pg.locator('[data-av-cherche]').first().fill(titreCommun); await pg.waitForTimeout(400);
        const mm = await rangeesSite();
        J.dit(nom, 'V10b l’achat Leboncoin au même titre qu’un achat Vinted reste SA rangée (clés toutes distinctes)', mm.some((x) => x.cle === 'leboncoin:lbc-banc-1') && new Set(mm.map((x) => x.cle)).size === mm.length, JSON.stringify(mm.slice(0, 6)));
        await pg.locator('[data-av-cherche]').first().fill(''); await pg.waitForTimeout(300);
        const tout = await rangeesSite();
        J.dit(nom, 'V10c le finalisé n’est ni « en route » ni « à relier » (il se lit dans Liste)', !tout.some((x) => x.cle === 'leboncoin:lbc-banc-2'), JSON.stringify(tout.filter((x) => x.site === 'leboncoin')));
        const listeLbc = await pg.evaluate(() => [...document.querySelectorAll('[data-lbc-achat]')].filter((x) => x.getClientRects().length).length);
        J.dit(nom, 'V10d la liste Leboncoin d’avant ne double pas les rangées sous la vitrine', listeLbc === 0, String(listeLbc));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}.png`) });
        const puce = pg.locator('[data-fp="achats"] [data-fp-site="leboncoin"]').first();
        if (await puce.count()) {
          await puce.click(); await pg.waitForTimeout(600);
          const f = await pg.evaluate(() => { const av = document.querySelector('[data-av]'); const g = [...document.querySelectorAll('[data-av] [data-av-tuile]')];
            return { vitrine: !!(av && av.getClientRects().length), sites: [...new Set(g.map((li) => li.getAttribute('data-av-tuile-site')))], n: g.length, rangees: document.querySelectorAll('[data-av-rangee][data-av-compte="1"]').length, retirer: av ? av.getAttribute('data-av-retirer') : null }; });
          J.dit(nom, 'V10e filtre « Leboncoin » : la vitrine reste, seulement Leboncoin (rien de Vinted, ni colis à retirer Vinted)', f.vitrine && f.n === 1 && f.sites.length === 1 && f.sites[0] === 'leboncoin' && f.rangees === 0 && !Number(f.retirer), JSON.stringify(f));
          await pg.locator('[data-fp="achats"] [data-fp-site="toutes"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        } else J.dit(nom, 'V10e le filtre par site est là (Toutes · Vinted · Leboncoin)', false, 'pas de puce Leboncoin');
      }
      const pager = await pg.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /affichés sur/.test(b.textContent) && !b.closest('[data-av]')).length);
      J.dit(nom, 'V11 sous la vitrine, aucun « Voir plus — N affichés sur M » de l’ancienne liste', pager === 0, String(pager));
      if (cas === 'un' && bb.arTx) {
        // AR (8 déc.) « Annulés et retours » : les repartis ET l'annulé dans le bloc, par SON n° ; aucun dans À retirer ni En route ;
        // le prix pas lu ⇒ « au moins » ; téléphone : sous la liste ; ordinateur : la première carte de droite.
        await pg.locator('[data-av-pastille="annules"]').first().click(); await pg.waitForTimeout(500);
        const ar = await pg.evaluate((T) => {
          const b = document.querySelector('[data-ar]');
          const l = (tx) => { const e = b && b.querySelector(`[data-ar-tx="${tx}"]`); return e && e.getClientRects().length ? e.getAttribute('data-ar-sorte') + ':' + e.getAttribute('data-ar-etat') : ''; };
          const ailleurs = Object.values(T).filter((tx) => document.querySelector(`[data-av] [data-av-rangee-tx="${tx}"], [data-av] [data-av-tuile="${tx}"]`));
          const droite = document.querySelector('.av3-droite'), bas = document.querySelector('.av3-bas');
          return { ici: !!b, retour: l(T.retour), sansPrix: l(T.sansPrix), annule: l(T.annule), ailleurs, auMoins: b ? b.getAttribute('data-ar-au-moins') : '',
            texte: (document.querySelector('[data-ar-a-revenir]') || {}).textContent || '', eur: b ? b.getAttribute('data-ar-eur') : '',
            place: b && b.closest('[data-av3="annules"]') ? 'case-annules' : droite && droite.contains(b) ? 'droite' : bas && bas.contains(b) ? 'bas' : 'ailleurs',
            carteArgent: !!document.querySelector('[data-rv-court], [data-retours-anciens]') };
        }, bb.arTx);
        J.dit(nom, 'AR1 le reparti, le reparti sans prix et l’annulé sont dans « Annulés et retours », chacun SA sorte', ar.ici && /^retour:/.test(ar.retour) && /^retour:/.test(ar.sansPrix) && ar.annule === 'annule:rembourse', JSON.stringify(ar));
        await pg.locator('[data-av-pastille="retirer"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        const enRoute = await pg.evaluate((T) => ({ n: document.querySelectorAll('[data-av] [data-av-tuile], [data-av] [data-av-rangee]').length, l: Object.values(T).filter((tx) => document.querySelector(`[data-av] [data-av-tuile="${tx}"], [data-av] [data-av-rangee-tx="${tx}"]`)) }), bb.arTx);
        J.dit(nom, 'AR2 aucun n’est dans En cours (ni à retirer, ni en route)', enRoute.n > 0 && enRoute.l.length === 0, JSON.stringify({ r: enRoute }));
        await pg.locator('[data-av-pastille="annules"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        J.dit(nom, 'AR3 un prix pas lu ⇒ « au moins … à revenir » (31 € sus)', ar.auMoins === '1' && ar.eur === '3100' && /au moins/.test(ar.texte), JSON.stringify({ a: ar.auMoins, e: ar.eur, t: ar.texte }));
        J.dit(nom, 'AR4 à sa place : la case « Annulés » (10 déc.), plus de carte « Argent à revenir » ni de lien des remboursés', ar.place === 'case-annules' && !ar.carteArgent, JSON.stringify({ p: ar.place, c: ar.carteArgent }));
        await pg.locator('[data-av-pastille="retirer"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        if (SHOTS) { await pg.evaluate(() => { const b = document.querySelector('[data-ar]'); if (b) b.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-annules-retours.png`) }); }
      }
      if (cas === 'un') {
        // V12 (5 déc.) Calculette et Relier : au téléphone dans le « ⋯ » (un toucher ouvre CHACUN), à l'ordinateur sur la ligne du
        // titre et PAS en double dans le « ⋯ ».
        const ouvrirMenu = async () => { await pg.evaluate(() => { const b = document.querySelector('[data-ach-plus]'); if (b) b.click(); }); await pg.waitForSelector('[data-ach-plus-feuille]', { timeout: 8000 }); await pg.waitForTimeout(300); };
        const visibles = () => pg.evaluate(() => ['calculette', 'relier'].filter((k) => { const r = document.querySelector(`[data-ach-plus-feuille] [data-ach-geste="${k}"]`); return r && r.getClientRects().length > 0; }));
        if (/tel/.test(vue)) {
          await ouvrirMenu();
          J.dit(nom, 'V12 au téléphone, Calculette et Relier ne sont PAS en double dans le « ⋯ » (ils sont sur l’écran : « Action ⌄ », « Relier achats et ventes »)', (await visibles()).length === 0, JSON.stringify(await visibles()));
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
          // La page « En route » (celle des outils de la maquette) : la tuile En route.
          await versRoute();
          await pg.locator('[data-av3-action] select').first().selectOption('calculette');
          const calc = await pg.waitForSelector('[data-calculette-feuille], [data-calculette]', { timeout: 8000 }).then(() => true).catch(() => false);
          J.dit(nom, 'V12b « Action ⌄ » → Calculette ouvre la calculette', calc);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
          await pg.waitForFunction(() => !document.querySelector('[data-calculette-feuille]'), null, { timeout: 5000 }).catch(() => {});
          await pg.locator('[data-av] [data-av3-relier]').first().click();
          const rel = await pg.waitForSelector('[data-relier-glisser]', { timeout: 10000 }).then(() => true).catch(() => false);
          J.dit(nom, 'V12c la rangée « Relier achats et ventes » ouvre la feuille Relier', rel);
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
