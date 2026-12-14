// ═════════════════════════════════════════════════════════════════════════════
//  BANC « DESIGN DU 14 DÉC. » — les défauts vus sur les captures de TOUS les écrans (base de démonstration v4, INVENTÉE :
//  _base-demo-v4.cjs ; le dépôt est public). Le vrai `dist/`, 390 tactile (clair, sombre) et 1512 sombre. On juge des BOÎTES
//  et des data-*, jamais un libellé seul :
//    A Argent › Année : « Tes ventes par année » — le titre, la carte et les replis du dessous au MÊME bord, la carte aussi large
//      qu'eux ; le montant de l'année à l'encre des titres (pas gris pâle) ; l'ⓘ sur la ligne du titre (jamais seul dessous) ;
//    B Paramètres › Notifications : chaque pilule de « Résumé du soir » ENTIÈRE dans sa carte (rien ne dépasse à droite) ;
//    C Paramètres › Abonnement : « Partenaires » au même bord que « Parrains à verser » ;
//    D État des actions (téléphone) : sous le panneau, un VOILE (le point juste sous le panneau est le voile, pas la page) ;
//    E Prix du marché : aucun montant de 4 chiffres ou plus sans séparateur ; « XT-6 » écrit comme la marque (pas « Xt 6 ») ;
//    F Retours : « + 1 modèle » au singulier ; le taux sous chaque modèle se lit en entier (pas coupé) ;
//    G Tout va bien ? : chaque point à régler se lit en entier (titre ni coupé ni tronqué), sous-ligne au poids normal ;
//    H Annonces › Vestiaire : la raison qui éteint « Publier dans l'extension » dite UNE fois pour la liste ;
//    I Ventes › Annulées (liste vide) : pas de rangée de filtre « Tous 0 » au-dessus de « Toutes · 95 ».
//  (Ventes : les quatre cases dans l'écran après chaque choix — banc ventes-quatre-cases Q1b.)
//  SHOTS=<dossier> garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
//      npm run build && node scripts/bancs/design-14dec.cjs
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre').split(',').filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };

async function aller(pg, url, attente = 3000) {
  await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await P.pret(pg); await pg.waitForTimeout(attente);
}
const photo = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  for (const vue of VUES) {
    const [Ws, theme] = vue.split('-'); const W = Number(Ws); const tel = W < 600;
    console.log(`\n── ${vue}`);
    const o = await P.ouvrir(nav, { W, sombre: theme !== 'clair', b: Object.assign(fabriquerDemo(), { garderEcritures: true }), url: '/manifest.webmanifest', api: B.apiVolume, dsf: tel ? 2 : 1,
      contexte: tel ? { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 } : null, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
    const pg = o.pg;
    try {
      // L'app a déjà tourné : Ventes publie ce qu'Argent lit (la ligne des mois, le bénéfice).
      await aller(pg, '/?tab=ventes', 1000);
      await pg.waitForFunction(() => { try { return Object.keys(localStorage).some((k) => /vrm_benefice_jours/.test(k)); } catch (_) { return false; } }, null, { timeout: 90000 }).catch(() => {});
      await pg.waitForTimeout(3000);

      // ── I · Ventes › Annulées : liste vide ⇒ pas de « Tous 0 »
      if (tel) {
        await pg.click('[data-vq-case="annulees"]').catch(() => {}); await pg.waitForTimeout(3000);
        const I = await pg.evaluate(() => {
          const vu = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const liste = [...document.querySelectorAll('[data-ventes-liste]')].find(vu);
          const n = liste ? Number(liste.getAttribute('data-n')) : null;
          const barre = [...document.querySelectorAll('[data-fsc="ventes"]')].find(vu);
          const toutes = barre ? barre.querySelector('[data-fsc-choix="toutes"]') : null;
          return { n, barre: !!barre, toutesN: toutes ? toutes.getAttribute('data-fsc-n') : null, choix: barre ? barre.getAttribute('data-fsc-sites') + '|' + barre.getAttribute('data-fsc-comptes') : '' };
        });
        await photo(pg, `design-14dec-${vue}-ventes-annulees`);
        if (I.n === 0) dit(!(I.barre && I.toutesN === '0' && I.choix === '|'), `I ${vue} Ventes › Annulées vide : aucune rangée de filtre « Tous 0 »`, I);
        else dit(true, `I ${vue} Ventes › Annulées : ${I.n} vente(s), rien à juger (la liste n'est pas vide)`);
      }

      // ── A · Argent › Année
      await aller(pg, '/?tab=argent', 2000);
      await pg.click('[data-section="annee"]').catch(() => {}); await pg.waitForTimeout(3500);
      const A = await pg.evaluate(() => {
        const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
        const c = document.querySelector('[data-ca-par-annee]'); if (!c || !c.getClientRects().length) return null;
        const lab = c.querySelector('.n-v4-lab'), liste = c.querySelector('.n-v3-liste');
        const repli = [...document.querySelectorAll('details.vrm-compta-repli')].find((e) => e.getClientRects().length);
        const val = c.querySelector('.vrm-cest-valeur > b'), titre = c.querySelector('[data-cest-annee] .n-v3-ligne-titre');
        const pq = c.querySelector('summary');
        return { lab: r(lab), liste: r(liste), repli: r(repli), pq: r(pq), val: val ? getComputedStyle(val).color : null, titre: titre ? getComputedStyle(titre).color : null };
      });
      await photo(pg, `design-14dec-${vue}-argent-annee`);
      if (dit(!!A && !!A.liste && !!A.repli, `A ${vue} Argent › Année : « Tes ventes par année » et les replis rendus`, A)) {
        dit(Math.abs(A.lab.x - A.liste.x) <= 1 && Math.abs(A.liste.x - A.repli.x) <= 1, `A ${vue} le titre, la carte et les replis au même bord`, { lab: A.lab.x, liste: A.liste.x, repli: A.repli.x });
        dit(Math.abs(A.liste.r - A.repli.r) <= 1, `A ${vue} la carte aussi large que les replis`, { liste: A.liste.r, repli: A.repli.r });
        dit(!!A.val && A.val === A.titre, `A ${vue} le montant de l'année à l'encre de son titre (pas gris pâle)`, { val: A.val, titre: A.titre });
        dit(!!A.pq && A.pq.t < A.lab.b && A.pq.b > A.lab.t, `A ${vue} l'ⓘ sur la ligne du titre, jamais seul dessous`, { pq: A.pq, lab: A.lab });
      }

      // ── B · Notifications : « Résumé du soir »
      await aller(pg, '/?tab=settings&reglage=push', 3000);
      const Bx = await pg.evaluate(() => {
        const carte = document.querySelector('[data-np-reglages]'); if (!carte || !carte.getClientRects().length) return null;
        const c = carte.getBoundingClientRect();
        const opts = [...carte.querySelectorAll('[data-np-soir-opt]')].map((e) => { const b = e.getBoundingClientRect(); return { o: e.getAttribute('data-np-soir-opt'), x: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height) }; });
        return { c: { x: Math.round(c.left), r: Math.round(c.right) }, opts };
      });
      await pg.evaluate(() => { const e = document.querySelector('[data-np-soir]'); if (e) e.scrollIntoView({ block: 'center' }); });
      await photo(pg, `design-14dec-${vue}-notifications`);
      if (dit(!!Bx && Bx.opts.length >= 3, `B ${vue} Notifications : les choix de « Résumé du soir » rendus`, Bx)) {
        dit(Bx.opts.every((x) => x.x >= Bx.c.x && x.r <= Bx.c.r), `B ${vue} chaque pilule de « Résumé du soir » entière dans sa carte`, Bx);
      }

      // ── C · Abonnement : Partenaires au bord des autres groupes
      await aller(pg, '/?tab=settings&reglage=abonnement', 4000);
      const C = await pg.evaluate(() => {
        const vu = (e) => !!e && e.getClientRects().length > 0;
        const p = [...document.querySelectorAll('[data-partenaires]')].find(vu), v = [...document.querySelectorAll('[data-parrains-verser]')].find(vu);
        const boite = (e) => { const x = e.querySelector('.n-groupe-carte, .vrm-ios-carte') || e; const b = x.getBoundingClientRect(); return { x: Math.round(b.left), r: Math.round(b.right) }; };
        return p && v ? { p: boite(p), v: boite(v), etat: p.getAttribute('data-partenaires') } : null;
      });
      await photo(pg, `design-14dec-${vue}-abonnement`);
      if (C) dit(Math.abs(C.p.x - C.v.x) <= 1 && Math.abs(C.p.r - C.v.r) <= 1, `C ${vue} Abonnement : « Partenaires » au même bord que « Parrains à verser »`, C);
      else dit(true, `C ${vue} Abonnement : Partenaires ou Parrains pas montrés ici, rien à juger`);

      // ── G · Tout va bien ?
      await aller(pg, '/?tab=settings&reglage=toutvabien', 5000);
      const G = await pg.evaluate(() => [...document.querySelectorAll('[data-tvb-point]')].filter((e) => e.getClientRects().length && !e.hasAttribute('data-tvb-resume')).map((e) => {
        const t = e.querySelector('.n-rangee-titre'), s = e.querySelector('.n-rangee-sous-texte');
        return { cle: e.getAttribute('data-tvb-point').slice(0, 20), coupe: !!t && (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1), poids: s ? Number(getComputedStyle(s).fontWeight) : null };
      }));
      await photo(pg, `design-14dec-${vue}-tout-va-bien`);
      if (G.length) {
        dit(G.every((x) => !x.coupe), `G ${vue} Tout va bien ? : chaque point se lit en entier`, G);
        dit(G.every((x) => x.poids == null || x.poids < 600), `G ${vue} Tout va bien ? : sous-lignes au poids normal`, G);
      } else dit(true, `G ${vue} Tout va bien ? : aucun point à régler, rien à juger`);

      // ── E · Prix du marché
      await aller(pg, '/?tab=prixmarche', 4000);
      const E = await pg.evaluate(() => {
        const pm = document.querySelector('[data-prix-marche]'); if (!pm) return null;
        const textes = [...pm.querySelectorAll('*')].filter((e) => e.getClientRects().length).map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')).filter(Boolean);
        const sansSep = textes.filter((t) => /(^|[^\d\s ])\d{4,}(?![\d])/.test(t.replace(/T\d+/g, '')) && /€/.test(t));
        const xt = pm.querySelector('[data-pm-barre="xt 6"] .n-pm-graphe-nom');
        return { sansSep, xt: xt ? xt.textContent : null, chiffre: (pm.querySelector('[data-pm-chiffre]') || {}).textContent || null };
      });
      await photo(pg, `design-14dec-${vue}-prix-marche`);
      if (dit(!!E && !!E.chiffre, `E ${vue} Prix du marché rendu`, E)) {
        dit(!E.sansSep.length && !/\d{4}/.test(E.chiffre), `E ${vue} les milliers groupés (« 21 061 € », jamais « 21061 € »)`, E);
        dit(E.xt == null || E.xt === 'XT-6', `E ${vue} « XT-6 » écrit comme la marque (pas « Xt 6 »)`, E.xt);
      }

      // ── F · Retours
      await aller(pg, '/?tab=litiges', 4000);
      const F = await pg.evaluate(() => {
        const plus = document.querySelector('[data-retours-tout]');
        const coupes = [...document.querySelectorAll('.vrm-lit-bi-nom .vrm-ap-sous')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).length;
        return { plusN: plus ? Number(plus.getAttribute('data-retours-tout')) : null, plus: plus ? plus.textContent.trim() : null, coupes, lignes: document.querySelectorAll('.vrm-lit-bi-nom .vrm-ap-sous').length };
      });
      await photo(pg, `design-14dec-${vue}-retours`);
      if (F.plusN === 1) dit(!/s\s*$/.test(F.plus), `F ${vue} Retours : « + 1 modèle » au singulier`, F.plus);
      if (F.lignes) dit(F.coupes === 0, `F ${vue} Retours : le taux sous chaque modèle se lit en entier`, F);

      // ── H · Annonces › Vestiaire
      await aller(pg, '/?tab=plat_vestiaire', 10000);
      const H = await pg.evaluate(() => {
        const z = document.querySelector('[data-vc-publier="lu"]'); if (!z) return null;
        const vu = (e) => e.getClientRects().length > 0;
        return { boutonsEteints: [...z.querySelectorAll('[data-vc-preparer][data-agir="lecture"]')].filter(vu).length, raisons: [...z.querySelectorAll('.vrm-agir-pc')].filter(vu).length };
      });
      await photo(pg, `design-14dec-${vue}-vestiaire`);
      if (H && H.boutonsEteints >= 2) dit(H.raisons === 1, `H ${vue} Vestiaire : la raison « pas connectée » dite UNE fois pour ${H.boutonsEteints} articles`, H);
      else dit(true, `H ${vue} Vestiaire : moins de deux boutons éteints, rien à juger`, H);

      // ── D · État des actions (téléphone)
      if (tel) {
        await aller(pg, '/?tab=journee', 3000);
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:etat-actions-ouvrir'))); await pg.waitForTimeout(2000);
        const D = await pg.evaluate(() => {
          const p = document.querySelector('[data-etat-panneau]'); if (!p) return null;
          const b = p.getBoundingClientRect(); const y = Math.min(window.innerHeight - 100, b.bottom + 24);
          const e = document.elementFromPoint(window.innerWidth / 2, y);
          return { voile: !!(e && e.closest('[data-etat-voile]')), sous: e ? (e.className || e.tagName).toString().slice(0, 60) : null, y: Math.round(y) };
        });
        await photo(pg, `design-14dec-${vue}-etat-actions`);
        if (dit(!!D, `D ${vue} État des actions : le panneau s'ouvre`)) dit(D.voile, `D ${vue} État des actions : un voile sous le panneau (la page n'est pas touchable à côté)`, D);
      }
      dit(!o.erreurs.filter((x) => /pageerror/i.test(String(x))).length, `${vue} aucune erreur JS`, o.erreurs.slice(0, 3));
    } catch (e) { dit(false, `${vue} le banc a levé`, String(e && e.message || e)); }
    await o.ctx.close().catch(() => {});
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
