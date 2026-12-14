// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES EN QUATRE CASES » (10 déc. 2026, après-midi). Julien : « Pareil pour les ventes : ventes annulées, en cours,
//  litige, retour. Du coup, retour va avec litige. »
//  Vendeur INVENTÉ (_base-volume.cjs : 7 comptes, ~420 ventes Vinted). Cas :
//    · `jeu`  : la base, plus UNE vente annulée par l'acheteur et UNE vente en retour (« Retour en cours »), titres très longs ;
//    · `vide` : aucune vente lue ;
//    · `gros` : 200 ventes annulées et 200 retours (chaque case pleine).
//  Vues : 390 tactile et 1512, clair ET sombre. Il exige :
//    Q1 quatre cases, dans cet ordre (En cours · Terminées · Annulées · Retours et litiges), le nom entier, ≥ 44 px au doigt ;
//    Q2 « En cours » dès la première image (échantillonné toutes les 50 ms), jamais une autre case toute seule ;
//    Q3 chaque case montre autant de ventes que son nombre ; la somme des quatre = « Toutes » ;
//    Q4 la vente annulée est dans Annulées (et nulle part ailleurs), la vente en retour dans Retours et litiges ;
//    Q5 SON dernier choix (Retours et litiges) est repris au rechargement, dès la première image ;
//    Q1b (14 déc.) après chaque choix, les quatre cases restent entières dans l'écran (rien coupé au bord, rien caché à gauche) ;
//    Q6 aucune erreur JS, aucune clé de traduction brute (vq.*, vv.*), chaque rangée d'une liste porte le logo de son site.
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');
const CAS = (process.env.CAS || 'jeu,vide,gros').split(',');
const LONG = 'Nike Air Max 90 Essential édition très très longue « Triple White » avec boîte d’origine, lacets de rechange et facture';
const ORDRE = ['cours', 'terminees', 'annulees', 'retours'];

function base(cas) {
  const b = B.fabriquer({});
  const lignes = b.rows.filter((r) => /_orders_sold$/.test(r.id));
  const ventes = lignes.flatMap((r) => r.data.payload.my_orders);
  if (cas === 'vide') { for (const r of lignes) { r.data.payload.my_orders = []; r.data.nItems = 0; } return b; }
  if (cas === 'gros') {
    ventes.slice(0, 200).forEach((o) => Object.assign(o, { status: 'Commande annulée par l’acheteur', transaction_user_status: 'failed' }));
    ventes.slice(200, 400).forEach((o) => Object.assign(o, { status: 'Retour en cours', transaction_user_status: 'waiting' }));
    return b;
  }
  const d = (j) => new Date(Date.now() - j * 864e5).toISOString();
  Object.assign(ventes[0], { status: 'Commande annulée par l’acheteur', transaction_user_status: 'failed', title: 'Exemple annulée banc ' + LONG, date: d(0.2) });
  Object.assign(ventes[1], { status: 'Retour en cours', transaction_user_status: 'waiting', title: 'Exemple retour banc ' + LONG, date: d(0.3) });
  b.annuleeTx = String(ventes[0].transaction_id); b.retourTx = String(ventes[1].transaction_id);
  return b;
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('ventes-quatre-cases');
  for (const vue of VUES) for (const cas of CAS) {
    const nom = `${vue} ${cas}`;
    const bb = base(cas);
    const tel = /tel/.test(vue);
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
    try {
      await pg.addInitScript(() => { window.__vqVues = []; const t0 = Date.now(); const f = () => { try { const a = document.querySelector('[data-vq-case].is-actif, [data-vq-case][aria-checked="true"]'); const v = a ? a.getAttribute('data-vq-case') : null; const l = window.__vqVues; if (v && (!l.length || l[l.length - 1].v !== v)) l.push({ v, t: Date.now() - t0 }); } catch (_) {} if (Date.now() - t0 < 20000) setTimeout(f, 50); }; f(); });
      await B.demarrer(pg, ICI, 'ventes');
      const vu = await pg.waitForSelector('[data-vq-case]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'l’écran Ventes montre les cases', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => window.__vrmVq && window.__vrmVq.toutes != null && window.__vrmVq.coursMontre != null, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2000);
      const cases = () => pg.evaluate(() => [...document.querySelectorAll('[data-vq-case]')].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); const l = x.querySelector('.n-v3-tuile-libelle, .n-segmente-libelle') || x;
        return { c: x.getAttribute('data-vq-case'), n: x.getAttribute('data-colis-onglet-n'), h: Math.round(r.height), droite: r.right <= window.innerWidth + 1, gauche: r.left >= -1, t: (l.textContent || '').trim(), coupe: l.scrollWidth > l.clientWidth + 1 }; }));
      const c0 = await cases();
      J.dit(nom, 'Q1 quatre cases : En cours · Terminées · Annulées · Retours et litiges', c0.map((x) => x.c).join() === ORDRE.join(), JSON.stringify(c0));
      J.dit(nom, 'Q1 le nom entier de chaque case, rien ne déborde, ≥ 44 px au doigt (≥ 32 à la souris)', c0.every((x) => !x.coupe && x.t && x.droite && x.h >= (tel ? 44 : 32)), JSON.stringify(c0));
      const vues = await pg.evaluate(() => window.__vqVues || []);
      J.dit(nom, 'Q2 « En cours » dès la première image, jamais une autre case toute seule', vues.length >= 1 && vues.every((x) => x.v === 'cours'), JSON.stringify(vues));
      const N = await pg.evaluate(() => window.__vrmVq || null);
      J.dit(nom, 'Q3 la somme des quatre cases = « Toutes »', !!N && N.toutes != null && N.cours + N.terminees + N.annulees + N.retours === N.toutes, JSON.stringify(N));
      const nCase = (c) => Number((c0.find((x) => x.c === c) || {}).n);
      // En cours : à envoyer + en route + autres, comme dit.
      const vc = await pg.evaluate((tel) => {
        const n = (sel, a) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); return e ? Number(e.getAttribute(a)) || 0 : 0; };
        const env = n('[data-vn-liste="envoyer"]', 'data-vn-n');
        const route = tel ? n('[data-vn-liste="route-cours"]', 'data-vn-n') : Number((document.querySelector('[data-vq-sous="envoyes"] .n-segmente-n') || { textContent: '0' }).textContent.replace(/\D/g, '')) || 0;
        const autres = n('[data-vq-autres]', 'data-vq-autres');
        const rangees = [...document.querySelectorAll('[data-vn-liste="envoyer"] [data-vn-rang], [data-vn-liste="envoyer"] .n-v3-ligne, [data-vn-liste="route-cours"] .n-v3-ligne, [data-vq-autre]')].filter((x) => x.getClientRects().length).length;
        return { env, route, autres, rangees };
      }, tel);
      J.dit(nom, 'Q3 En cours : son nombre = à envoyer + en route + autres en cours montrés', (vc.env + vc.route + vc.autres) === (Number.isFinite(nCase('cours')) ? nCase('cours') : 0), JSON.stringify({ vc, n: nCase('cours') }));
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `ventes-${vue}-${cas}-cours.png`) }); }
      const choisir = async (c) => { await pg.locator(`[data-vq-case="${c}"]`).first().click(); await pg.waitForTimeout(1500); };
      const liste = () => pg.evaluate(() => { const l = [...document.querySelectorAll('[data-ventes-liste]')].find((x) => x.getClientRects().length);
        if (!l) return null;
        const rangs = [...l.querySelectorAll('[data-fl-tx], .n-rangee, .n-tt-ligne, tr[data-cle], [role="row"]')].filter((x) => x.getClientRects().length);
        const lignesV = [...l.querySelectorAll('[data-fl-tx], [data-tt-ligne]')];
        const txs = lignesV.map((x) => x.getAttribute('data-fl-tx') || String(x.getAttribute('data-tt-ligne') || '').replace(/^vinted:/, ''));
        const logos = lignesV.filter((x) => x.getClientRects().length).slice(0, 40).map((x) => { const g = x.querySelector('.n-logo-site, [data-logo-site]'); if (!g) return false; const r = g.getBoundingClientRect(); return r.width >= 12 && r.height >= 12; });   // le logo VU (≥ 12 px), pas seulement présent
        return { cas: l.getAttribute('data-ventes-liste'), n: Number(l.getAttribute('data-n')), txs, rangs: rangs.length, logos }; });
      const listes = {};
      for (const c of ['terminees', 'annulees', 'retours']) {
        await choisir(c);
        const L = await liste();
        listes[c] = L;
        // (14 déc., fix-design — captures : « Annulées » coupée au bord, « En cours » cachée à gauche une fois « Retours » choisi)
        // Q1b après CHAQUE choix : les quatre cases entières DANS l'écran (ni coupées à droite, ni poussées hors de vue à gauche).
        const cx = await cases();
        J.dit(nom, `Q1b ${c} choisie : les quatre cases dans l'écran, aucune coupée ni cachée`, cx.length === 4 && cx.every((x) => !x.coupe && x.droite && x.gauche), JSON.stringify(cx.map((x) => ({ c: x.c, d: x.droite, g: x.gauche, coupe: x.coupe }))));
        const nC = nCase(c);
        J.dit(nom, `Q3 ${c} : la liste de la case, autant de ventes que son nombre`, !!L && L.cas === c && L.n === (Number.isFinite(nC) ? nC : 0), JSON.stringify({ L: L && { cas: L.cas, n: L.n }, nC }));
        if (L && L.logos.length) J.dit(nom, `Q6 ${c} : chaque rangée porte le logo de son site`, L.logos.every(Boolean), JSON.stringify(L.logos.slice(0, 5)));
        if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `ventes-${vue}-${cas}-${c}.png`) }); }
      }
      if (cas === 'jeu') {
        const dans = (c, tx) => !!(listes[c] && listes[c].txs.includes(tx));
        J.dit(nom, 'Q4 la vente annulée est dans Annulées, et pas dans Terminées ni Retours', dans('annulees', bb.annuleeTx) && !dans('terminees', bb.annuleeTx) && !dans('retours', bb.annuleeTx), JSON.stringify({ a: listes.annulees && listes.annulees.txs.slice(0, 5) }));
        J.dit(nom, 'Q4 la vente en retour est dans Retours et litiges, et pas dans Annulées', dans('retours', bb.retourTx) && !dans('annulees', bb.retourTx), JSON.stringify({ r: listes.retours && listes.retours.txs.slice(0, 5) }));
      }
      if (cas === 'gros') J.dit(nom, 'Q3 gros : 200 annulées et 200 retours au moins', nCase('annulees') >= 200 && nCase('retours') >= 200, JSON.stringify(c0));
      const brute = await pg.evaluate(() => ((document.body.innerText || '').match(/\b(?:vq|vv|a3)\.[a-zA-Z.]+/) || [''])[0]);
      J.dit(nom, 'Q6 aucune clé de traduction brute', !brute, brute);
      // ── Q5 : SON dernier choix (Retours et litiges) au rechargement ──
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-vq-case]', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      const vues2 = await pg.evaluate(() => window.__vqVues || []);
      J.dit(nom, 'Q5 SON dernier choix (Retours et litiges) repris dès la première image', vues2.length >= 1 && vues2.every((x) => x.v === 'retours'), JSON.stringify(vues2));
      await choisir('cours');
      J.dit(nom, 'Q6 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
