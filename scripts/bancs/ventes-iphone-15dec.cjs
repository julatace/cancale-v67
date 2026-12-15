// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES À L'IPHONE, 15 DÉC. » — les deux captures iPhone de Julien (Ventes → Terminées, Ventes → Annulées, mode sombre).
//  Vendeur INVENTÉ (_base-volume.cjs, `formeReelle` + `ventesNumerotees` : chaque vente porte la fiche N° de SON annonce, toutes
//  au MÊME titre par modèle — « Nike samba · 37 » sept fois), plus une vente Leboncoin, deux ventes Vestiaire (une annulée, une
//  versée), une transaction Vinted SUSPENDUE (430), et des ventes anciennes sans fiche (aucun N° par identité). Aucune donnée réelle.
//  Le filtre des sites retenu sur l'appareil : Vinted + Vestiaire (le choix de la capture).
//  Vues : 390 tactile façon iPhone (zones sûres 47 / 34 px), clair ET sombre ; 1512, clair ET sombre. Il exige :
//    D1 la rangée des sites ne défile que de côté (aucun défilement vertical : elle se coupait à mi-hauteur), et quand chaque site
//       présent est coché, UNE pilule allumée : « Tous » (pas Vinted ET Vestiaire) ;
//    D2 les nombres se tiennent : « Tous » = la somme des sites (et la note « Sans site » s'il en manque) ; la case choisie = la somme
//       des sites cochés ; un filtre posé est DIT sous les cases (ou chaque pilule cochée est à l'écran) ;
//    D3 (téléphone) aucune case coupée : les quatre entières dans la gouttière, la rangée passe à la ligne (ne défile pas de côté)
//       — revue A #2109 (« Annulées » coupé à droite) ;
//    D7 « Comptes » sans choix : la pastille dit « Comptes » seul ; D8 (téléphone) la loupe ouvre, puis referme la recherche ;
//    D4 (téléphone) la date de chaque rangée est entière (elle passe en tête ; ce que la ligne coupe, c'est le compte) ;
//    D5 chaque vente porte SON N° (celui de la fiche de SON annonce, par identité — titres identiques, N° différents), une vente sans
//       N° par identité porte « N° ? », jamais un N° deviné ;
//    D6 la transaction suspendue est sous « Retours et litiges », jamais sous « Annulées », dite « Suspendue » ;
//    D0 aucune erreur JS, aucune clé de traduction brute.
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel-sombre,tel,ordi-sombre,ordi').split(',');
const D = (j) => new Date(Date.now() - j * 864e5).toISOString();

function base() {
  const b = B.fabriquer({ formeReelle: true, ventesNumerotees: true, ventes: 7 * 62 });
  const fiches = b.main[0].data.vinted_annonce_numeros;
  const lignes = b.rows.filter((r) => /_orders_sold$/.test(r.id));
  const ventes = lignes.flatMap((r) => r.data.payload.my_orders);
  // La transaction suspendue (430) : Vinted la suspend le temps d'un signalement.
  const sus = ventes[2];
  Object.assign(sus, { status: 'Transaction suspendue - en attente', transaction_user_status: 'waiting' });
  const txs = b.rows.find((r) => r.id.endsWith('_txn_' + sus.transaction_id));
  if (txs) Object.assign(txs.data.payload.transaction, { status: 430, status_title: 'Transaction suspendue - en attente' });
  b.rows.push({ id: 'lbc_ventes', data: { updatedAt: D(0), ventes: {
    L1: { txId: 'L1', isSeller: true, stepStatus: 'done', parcelStatus: 'delivered', price: 4500, dateVente: D(12), account: 'lbc1', accountName: 'boutique_lbc', title: 'Air Max inventée 42', at: D(0) } } } });
  b.rows.push({ id: 'vc_ventes', data: { capturedAt: D(0), ventes: {
    V1: { productId: '71000001', etat: 'CANCELLED', date: D(10), prixVente: { valeur: 120, devise: 'EUR', cle: 'sellerPrice' }, compte: '37000001', titre: 'Sac inventé', vuAt: D(0) },
    V2: { productId: '71000002', etat: 'DELIVERED', etapesVc: { sellerPayment: 'done' }, date: D(14), prixVente: { valeur: 150, devise: 'EUR', cle: 'sellerPrice' }, compte: '37000001', titre: 'Cabas inventé', vuAt: D(0) } } } });
  // Le N° attendu de chaque vente Vinted : la fiche de SON annonce (identité) ; sans fiche ⇒ aucun N° (« N° ? »).
  const attendu = {};
  for (const o of ventes) { const f = fiches[String(o.item_id)]; attendu[String(o.transaction_id)] = f && f.numero ? String(f.numero) : ''; }
  return { b, attendu, suspendue: String(sus.transaction_id) };
}

const choisirCase = async (pg, c) => {
  await pg.evaluate((c) => { const x = [...document.querySelectorAll(`[data-vq-case="${c}"]`)].find((e) => e.getClientRects().length); if (x) x.click(); }, c);
  await pg.waitForFunction((c) => { const l = document.querySelector('[data-ventes-liste]'); return l && l.getAttribute('data-ventes-liste') === c && l.getAttribute('data-ventes-toutes') === 'lu'; }, c, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(2500);
};

// Ce que l'écran montre : la rangée des sites, les cases, les rangées de la liste.
const lire = (pg) => pg.evaluate(() => {
  const vis = (x) => !!(x && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
  const f = [...document.querySelectorAll('.n-fsc[data-fsc="ventes"]')].find(vis) || null;
  const d = f && f.querySelector('.n-fsc-defile');
  const dr = d ? d.getBoundingClientRect() : null;
  const puces = d ? [...d.querySelectorAll('[data-fsc-choix], [data-fsc-site], [data-fsc-sans-site]')].filter(vis).map((x) => { const p = x.querySelector('.n-ad-puce-pilule') || x; const q = p.getBoundingClientRect();
    return { k: x.getAttribute('data-fsc-choix') || x.getAttribute('data-fsc-site') || 'sans-site', n: Number(x.getAttribute('data-fsc-n') || x.getAttribute('data-fsc-sans-site') || NaN), on: x.getAttribute('aria-pressed') === 'true', sansSite: x.hasAttribute('data-fsc-sans-site'),
      entiere: q.left >= dr.left - 1 && q.right <= dr.right + 1 }; }) : [];
  let vertical = null;
  if (d) { const avant = d.scrollTop; d.scrollTop = 12; vertical = { sh: d.scrollHeight, ch: d.clientHeight, bouge: d.scrollTop !== 0 }; d.scrollTop = avant; }
  const rang = [...document.querySelectorAll('[data-vq-case]')].filter(vis);
  const rangee = rang.length ? rang[0].parentElement : null;
  const rr = rangee ? rangee.getBoundingClientRect() : null;
  const cases = rang.map((x) => { const r = x.getBoundingClientRect(); return { c: x.getAttribute('data-vq-case'), n: Number(x.getAttribute('data-colis-onglet-n')), on: x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-checked') === 'true' || x.classList.contains('is-actif'), g: Math.round(r.left), d: Math.round(r.right) }; });
  const filtreDit = [...document.querySelectorAll('[data-vq-filtre]')].filter(vis).map((x) => x.getAttribute('data-vq-filtre'))[0] || '';
  const rangs = [...document.querySelectorAll('[data-vt-rang], [data-ventes-tableau] [data-toutes-id]')].filter(vis).slice(0, 40).map((x) => {
    const jourEl = x.querySelector('[data-vt-jour]'); const meta = x.querySelector('[data-vt-meta]');
    const mr = meta ? meta.getBoundingClientRect() : null, jr = jourEl ? jourEl.getBoundingClientRect() : null;
    const num = x.querySelector('[data-vt-num], .n-plaque');
    const numTxt = num ? (num.getAttribute('data-vt-num') || (num.querySelector('.n-plaque-numero') || num).textContent.trim()) : '';
    return { id: x.getAttribute('data-toutes-id'), site: x.getAttribute('data-toutes-vente'), num: numTxt, mot: x.getAttribute('data-vt-mot') || x.textContent || '', statut: x.getAttribute('data-vt-statut') || '',
      jour: jourEl ? jourEl.textContent : null, jourEntier: !!(jr && mr && jr.right <= mr.right + 1 && jr.left >= mr.left - 1),
      motEntier: (() => { const m = x.querySelector('.n-vr-mot'); if (!m || !mr) return null; const q = m.getBoundingClientRect(); return q.right <= mr.right + 1 && q.bottom <= mr.bottom + 1 && meta.scrollHeight <= meta.clientHeight + 1 ? true : (q.right <= mr.right + 1 && q.bottom <= mr.bottom + 1); })() };
  });
  const brut = (document.body.innerText.match(/\b(vq|fsc|fp|vt)\.[a-zA-Z]+/g) || []).slice(0, 5);
  return { f: f ? { options: f.getAttribute('data-fsc-options'), choix: f.getAttribute('data-fsc-sites'), bords: d && d.getAttribute('data-defile-bords') } : null, puces, vertical,
    rangee: rr ? { g: Math.round(rr.left), d: Math.round(rr.right), bords: rangee.getAttribute('data-defile-bords'), sw: rangee.scrollWidth, cw: rangee.clientWidth } : null, cases, filtreDit, rangs, brut, W: innerWidth };
});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('ventes-iphone-15dec');
  for (const vue of VUES) {
    const tel = /tel/.test(vue);
    const { b, attendu, suspendue } = base();
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, b);
    await pg.addInitScript((tel) => {
      try { localStorage.setItem('vrm_filtre_plateformes', JSON.stringify({ ventes: 'vinted,vestiaire' })); } catch (_) {}
    }, tel);
    // Façon iPhone : les zones sûres (encoche 47, barre d'accueil 34), posées par le moteur (env(safe-area-inset-*) vaut 47 / 34).
    if (tel) { try { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }); } catch (e) { J.dit(vue, 'les zones sûres de l’iPhone sont posées', false, e.message); } }
    try {
      await B.demarrer(pg, ICI, 'ventes');
      const vu = await pg.waitForSelector('[data-vq-case]', { timeout: 40000 }).then(() => true).catch(() => false);
      J.dit(vue, 'l’écran Ventes montre ses cases', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => window.__vrmVq && window.__vrmVq.toutes != null, null, { timeout: 40000 }).catch(() => {});
      const verif = (L, quoi) => {
        const tous = L.puces.find((p) => p.k === 'toutes');
        const somme = L.puces.filter((p) => p.k !== 'toutes').reduce((a, p) => a + (Number.isFinite(p.n) ? p.n : 0), 0);
        J.dit(vue, `D2 ${quoi} : « Tous » = la somme des sites (et « Sans site »)`, !!tous && tous.n === somme, JSON.stringify({ tous: tous && tous.n, somme, puces: L.puces }));
        const active = L.cases.find((c) => c.on);
        const coches = L.puces.filter((p) => p.on && p.k !== 'toutes');
        const nCoches = coches.length ? coches.reduce((a, p) => a + p.n, 0) : (tous ? tous.n : NaN);
        J.dit(vue, `D2 ${quoi} : la case choisie = la somme des sites cochés`, !!active && active.n === nCoches, JSON.stringify({ active, nCoches }));
        const cachee = coches.some((p) => !p.entiere);
        J.dit(vue, `D2 ${quoi} : un filtre posé est dit (ou chaque pilule cochée est à l’écran)`, !coches.length || !!L.filtreDit || !cachee, JSON.stringify({ filtre: L.filtreDit, coches }));
      };
      const casesTel = (L, quoi) => {
        if (!tel) return;
        // (15 déc. soir — revue A #2109 : « Annulées » coupé à droite à 390) AUCUNE case coupée, ni au bord : chaque case entière dans la
        // gouttière de la page (16 px), la rangée ne défile pas de côté (elle passe à la ligne).
        const M = 16;
        const a = L.cases.find((c) => c.on);
        J.dit(vue, `D3 ${quoi} : la case choisie entière à l’écran`, !!a && a.g >= M && a.d <= L.W - M, JSON.stringify(a));
        const coupees = L.cases.filter((c) => c.g < M || c.d > L.W - M);
        J.dit(vue, `D3 ${quoi} : aucune case coupée — les quatre entières dans la gouttière`, L.cases.length === 4 && !coupees.length, JSON.stringify({ coupees, n: L.cases.length }));
        J.dit(vue, `D3 ${quoi} : la rangée des cases ne défile pas de côté`, !!L.rangee && L.rangee.sw <= L.rangee.cw + 1, JSON.stringify(L.rangee));
      };
      const n5 = (rs, quoi) => {
        const vv = rs.filter((r) => r.site === 'vinted' && Object.prototype.hasOwnProperty.call(attendu, r.id));
        const faux = vv.filter((r) => (attendu[r.id] ? r.num !== attendu[r.id] : r.num !== '?'));
        J.dit(vue, `D5 ${quoi} : chaque vente Vinted porte SON N° (identité), sinon « N° ? »`, vv.length >= 3 && !faux.length, JSON.stringify({ n: vv.length, faux: faux.slice(0, 4).map((r) => ({ id: r.id, num: r.num, attendu: attendu[r.id] })) }));
        return vv;
      };
      // ── Annulées (la capture n° 2) ──
      await choisirCase(pg, 'annulees');
      let L = await lire(pg);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-annulees.png`) });
      J.dit(vue, 'D1 Annulées : la rangée des sites ne défile pas en hauteur', !!L.vertical && !L.vertical.bouge && L.vertical.sh <= L.vertical.ch + 1, JSON.stringify(L.vertical));
      const allumees = L.puces.filter((p) => p.on).map((p) => p.k);
      const presents = L.puces.filter((p) => p.k !== 'toutes' && !p.sansSite).map((p) => p.k);
      J.dit(vue, 'D1 Annulées : Vinted + Vestiaire cochés = chaque site présent ⇒ « Tous » seul allumé', presents.length >= 2 && allumees.join() === 'toutes', JSON.stringify({ allumees, presents }));
      verif(L, 'Annulées');
      casesTel(L, 'Annulées');
      J.dit(vue, 'D6 Annulées : la transaction suspendue n’y est pas', L.rangs.some((r) => r.site === 'vinted') && !L.rangs.some((r) => r.id === suspendue), JSON.stringify(L.rangs.filter((r) => r.id === suspendue)));
      n5(L.rangs, 'Annulées');
      if (tel) J.dit(vue, 'D4 Annulées : la date de chaque rangée est entière', L.rangs.length > 0 && L.rangs.every((r) => r.jour && r.jourEntier), JSON.stringify(L.rangs.filter((r) => !(r.jour && r.jourEntier)).slice(0, 3).map((r) => ({ id: r.id, jour: r.jour }))));
      // ── Terminées (la capture n° 1) ──
      await choisirCase(pg, 'terminees');
      L = await lire(pg);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-terminees.png`) });
      J.dit(vue, 'D1 Terminées : la rangée des sites ne défile pas en hauteur', !!L.vertical && !L.vertical.bouge && L.vertical.sh <= L.vertical.ch + 1, JSON.stringify(L.vertical));
      verif(L, 'Terminées');
      casesTel(L, 'Terminées');
      const vt = n5(L.rangs, 'Terminées');
      J.dit(vue, 'D5 Terminées : des ventes au même titre ont des N° différents (identité, jamais le titre)', new Set(vt.map((r) => r.num).filter((x) => x && x !== '?')).size >= 3, JSON.stringify(vt.slice(0, 6).map((r) => r.num)));
      if (tel) J.dit(vue, 'D4 Terminées : la date de chaque rangée est entière', L.rangs.length > 0 && L.rangs.every((r) => r.jour && r.jourEntier), JSON.stringify(L.rangs.filter((r) => !(r.jour && r.jourEntier)).slice(0, 3).map((r) => ({ id: r.id, jour: r.jour }))));
      // Les vieilles ventes sans fiche : « N° ? » (en bas de la liste, sous « Afficher les suivantes » au téléphone).
      if (tel) {
        const sansN = Object.entries(attendu).filter(([, n]) => !n).map(([t]) => t);
        const voir = () => pg.evaluate((ids) => { const S = new Set(ids); return [...document.querySelectorAll('[data-vt-rang]')].filter((e) => S.has(e.getAttribute('data-toutes-id'))).map((e) => { const n = e.querySelector('[data-vt-num]'); return n ? n.getAttribute('data-vt-num') : ''; }); }, sansN);
        let q = await voir();
        for (let i = 0; i < 12 && !q.length; i++) { const ok = await pg.evaluate(() => { const p = document.querySelector('[data-toutes-plus]'); if (!p) return false; p.click(); return true; }); if (!ok) break; await pg.waitForTimeout(700); q = await voir(); }
        J.dit(vue, 'D5 Terminées : une vente sans N° par identité porte « N° ? » (jamais un N° deviné)', sansN.length > 0 && q.length > 0 && q.every((x) => x === '?'), JSON.stringify({ sansN: sansN.length, vus: q.slice(0, 5) }));
      }
      // ── Retours et litiges : la transaction suspendue ──
      await choisirCase(pg, 'retours');
      L = await lire(pg);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-retours.png`) });
      const s = L.rangs.find((r) => r.id === suspendue);
      J.dit(vue, 'D6 Retours et litiges : la transaction suspendue y est, dite « Suspendue »', !!s && /suspendu/i.test(s.mot), JSON.stringify(s || L.rangs.slice(0, 3)));
      if (tel) J.dit(vue, 'D4 Retours et litiges : l’état dit en entier (« Suspendue », jamais « Suspen… »)', !!s && s.motEntier === true, JSON.stringify(s));
      casesTel(L, 'Retours');
      // D7 (revue A #2109) « Comptes » sans choix : la pastille dit « Comptes » seul (« Tous » est le repos) ; rien de rogné dedans.
      const cpt = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-fsc-ouvrir="comptes"]')].find((x) => x.getClientRects().length); if (!b) return null;
        const t = (b.innerText || '').replace(/\s+/g, ' ').trim(); const rog = [...b.querySelectorAll('span')].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible');
        return { t, actif: b.getAttribute('data-fsc-actif'), v: !!b.querySelector('.n-fsc-v'), rog }; });
      J.dit(vue, 'D7 « Comptes » sans choix : sans « Tous » à côté, rien de rogné', !!cpt && cpt.actif === '0' && !cpt.v && !/\bTous\b/.test(cpt.t) && !cpt.rog, JSON.stringify(cpt));
      // D8 (téléphone, revue A #2109) La loupe ouvre la recherche, touchée une 2e fois la referme.
      if (tel) {
        await choisirCase(pg, 'cours');   // l'écran de départ de Ventes (la loupe y ouvre la recherche de la liste)
        const loupe = '[data-vn-v4-chercher]';
        const champ = () => pg.evaluate(() => [...document.querySelectorAll('[data-vn-champ]')].some((x) => x.getClientRects().length));
        const okL = await pg.evaluate((s) => !!document.querySelector(s), loupe);
        let ouvert = null, ferme = null;
        if (okL) { await pg.click(loupe); await pg.waitForTimeout(500); ouvert = await champ(); await pg.click(loupe); await pg.waitForTimeout(500); ferme = await champ(); }
        J.dit(vue, 'D8 la loupe ouvre la recherche, puis la referme', okL && ouvert === true && ferme === false, JSON.stringify({ okL, ouvert, ferme }));
      }
      J.dit(vue, 'D0 aucune clé de traduction brute', !L.brut.length, JSON.stringify(L.brut));
      J.dit(vue, 'D0 aucune erreur JS', !Jp.erreurs.filter((e) => !/Service Worker/.test(e)).length, JSON.stringify(Jp.erreurs.slice(0, 3)));
    } catch (e) { J.dit(vue, 'le banc a tourné jusqu’au bout', false, String((e && e.stack) || e).slice(0, 300)); }
    finally { await ctx.close().catch(() => {}); }
  }
  const ko = J.fin(SHOTS || null);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
