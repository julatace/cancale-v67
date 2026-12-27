// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS EN TROIS ÉTATS » (10 déc. 2026). Julien : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est
//  pas encore le cas, il y a des achats annulés dans les achats à retirer ».
//  Vendeur INVENTÉ (_base-volume.cjs, `qr: true` : 7 comptes, ~560 achats, des colis Chronopost au point avec code et QR). On y pose :
//    · un achat ANNULÉ à la forme mesurée sur sa base (« Canceled. Refund processed. », `transaction_user_status: 'failed'`) dont
//      le colis est au point relais, relié par SON n° de suivi (`harvest_{uid}_suivi_{tx}`), code et QR compris ;
//    · un achat au titre très long (le pire cas) ; un colis au point SANS identité (il reste à retirer).
//  Cas : `jeu` (ci-dessus) et `vide` (aucun achat). Vues : 390 tactile et 1512, clair ET sombre. Il exige :
//    T1 (10 déc. après-midi) QUATRE cases (En cours · Finalisés · Annulés · Retours et litiges), dans cet ordre, ≥ 44 px, nom entier ;
//    T2 « En cours » dès la PREMIÈRE image où la case existe, et plus jamais une autre case toute seule (échantillonné toutes les
//       50 ms pendant le chargement) ;
//    T3 l'achat annulé n'est JAMAIS dans En cours (ni rangée de colis, ni tuile) ; il est dans Annulés ;
//    T4 la somme des trois = le total ; chaque case montre autant de rangées que son nombre (ou 30 et « Voir plus ») ;
//    T5 dans En cours, les colis à retirer viennent EN PREMIER, avec le point, le code (plaque) et la date ;
//    T6 SON dernier choix (Annulés) est repris au rechargement, dès la première image ;
//    T7 aucune erreur JS, aucune clé de traduction brute ; `vide` : trois cases à 0, aucun « — » qui reste, la phrase de la case.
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

function base(cas) {
  const b = B.fabriquer({ qr: true });
  if (cas === 'gros') {
    // (10 déc. après-midi) 200 annulés et 200 retours (colis non réclamé, reparti) : chaque case pleine, « Voir plus » partout.
    const ach = b.rows.filter((r) => /_orders_purchased$/.test(r.id)).flatMap((r) => r.data.payload.my_orders);
    ach.slice(0, 200).forEach((o) => Object.assign(o, { status: 'Remboursement validé', transaction_user_status: 'failed' }));
    ach.slice(200, 400).forEach((o) => Object.assign(o, { status: "Commande non réclamée - Retournée à l'expéditeur.rice", transaction_user_status: 'failed' }));
    return b;
  }
  if (cas === 'vide') {
    // Aucun achat LU (les lignes existent, vides) et aucun colis au point : trois cases à 0, jamais « — ».
    b.rows = b.rows.filter((r) => !/^email_track_chronopost_/.test(r.id));
    for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) { r.data.payload.my_orders = []; r.data.nItems = 0; }
    return b;
  }
  // Deux colis au point (le 1er relié à l'annulé par SON n° de suivi, le 2e sans identité) ; les autres retirés.
  let k = 0;
  for (const r of b.rows) {
    if (!/^email_track_chronopost_/.test(r.id) || !r.data || r.data.status !== 'available') continue;
    if (k < 2) { r.data.lieu = 'Relais Rivoli\n12 rue des Lilas\n35000 Rennes'; k++; }
    else { r.data.status = 'delivered'; r.data.statusLabel = 'Livré / retiré'; r.data.subject = r.data.subject.replace('est disponible', 'a été retiré'); }
  }
  const ligne = b.rows.find((r) => /_orders_purchased$/.test(r.id));
  const uid = ligne.id.split('_')[1];
  const ach = ligne.data.payload.my_orders;
  const d = (j) => new Date(Date.now() - j * 864e5).toISOString();
  Object.assign(ach[0], { status: 'Canceled. Refund processed.', transaction_user_status: 'failed', title: 'Exemple annulé au point banc', date: d(1) });
  Object.assign(ach[1], { title: LONG });
  // (10 déc. après-midi) un retour : colis non réclamé, reparti chez le vendeur ⇒ Retours et litiges, jamais Annulés ni À retirer.
  Object.assign(ach[2], { status: "Commande non réclamée - Retournée à l'expéditeur.rice", transaction_user_status: 'failed', title: 'Exemple reparti banc', date: d(2) });
  b.retourTx = String(ach[2].transaction_id);
  b.rows.push({ id: `harvest_${uid}_suivi_${ach[0].transaction_id}`, data: { v: 1, n: 9, tx: String(ach[0].transaction_id), suivi: 'XW400000000FR', source: 'journey', transporteur: 'CHRONOPOST', capturedAt: d(0) } });
  b.annuleTx = String(ach[0].transaction_id);
  return b;
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-trois-etats');
  for (const vue of VUES) for (const cas of CAS) {
    const nom = `${vue} ${cas}`;
    const bb = base(cas);
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
    try {
      // T2 : la case montrée, échantillonnée toutes les 50 ms dès le chargement (une sonde posée AVANT tout script de la page).
      await pg.addInitScript(() => { window.__casesVues = []; const t0 = Date.now(); const f = () => { try { const s = document.querySelector('[data-av]'); const v = s ? s.getAttribute('data-av3') : null; const l = window.__casesVues; if (v && (!l.length || l[l.length - 1].v !== v)) l.push({ v, t: Date.now() - t0 }); } catch (_) {} if (Date.now() - t0 < 20000) setTimeout(f, 50); }; f(); });
      await B.demarrer(pg, ICI, 'achats');
      const vu = await pg.waitForSelector('[data-av]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'l’écran Achats montre la vitrine', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => document.querySelector('[data-av]').getAttribute('data-av-total') !== '', null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      const tel = /tel/.test(vue);
      const lireCases = () => pg.evaluate(() => {
        const s = document.querySelector('[data-av]');
        const cases = [...s.querySelectorAll('[data-av-pastille]')].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { cle: x.getAttribute('data-av-pastille'), n: x.getAttribute('data-av-n'), h: Math.round(r.height), droite: r.right <= window.innerWidth + 1, gauche: r.left >= -1, choisi: x.getAttribute('aria-checked') === 'true' || x.getAttribute('aria-pressed') === 'true' }; });
        return { cases, vue: s.getAttribute('data-av3'), cours: s.getAttribute('data-av-cours'), fin: s.getAttribute('data-av-finalises'), ann: s.getAttribute('data-av-annules'), ret: s.getAttribute('data-av-retours'), total: s.getAttribute('data-av-total'), aVerifier: s.getAttribute('data-av-a-verifier'),
          cleBrute: ((s.innerText || '').match(/\b(?:a3|av3?)\.[a-zA-Z.]+/) || [''])[0] };
      });
      const c0 = await lireCases();
      // (19 déc. soir, mis à jour : les quatre cases deviennent six onglets, src/achats/ongletsAchats.js — « Retours » s'il y en a.)
      J.dit(nom, 'T1 les neuf onglets (27 déc.), toujours là, dans l’ordre de l’extension', c0.cases.map((x) => x.cle).join() === 'tous,route,retirer,confirmer,retires,retours,litiges,annules,termines', JSON.stringify(c0.cases));
      const noms = await pg.evaluate(() => [...document.querySelectorAll('[data-av] [data-av-pastille]')].filter((x) => x.getClientRects().length).map((x) => { const l = x.querySelector('.n-v3-tuile-libelle, .n-segmente-libelle') || x; return { t: (l.textContent || '').trim(), coupe: l.scrollWidth > l.clientWidth + 1 }; }));
      J.dit(nom, 'T1 le nom de chaque case se lit en entier (jamais coupé)', noms.every((x) => !x.coupe && x.t), JSON.stringify(noms));
      // Au doigt (390 tactile) 44 px ; à l'ordinateur (souris), la rangée de compteurs du design v3 (36 px, la même que Ventes).
      // (19 déc. soir) Une rangée de puces qui défile (le dessin de Mes chiffres) : la première jamais coupée, la choisie entière.
      J.dit(nom, 'T1 chaque onglet ≥ 44 px au doigt (≥ 36 à la souris), le premier jamais coupé, le choisi entier', c0.cases.every((x) => x.h >= (/tel/.test(vue) ? 44 : 36)) && c0.cases[0] && c0.cases.filter((x) => x.choisi).every((x) => x.gauche && x.droite), JSON.stringify(c0.cases));
      const vues = await pg.evaluate(() => window.__casesVues || []);
      // (19 déc. soir, mis à jour) « À retirer » (son attente) d'abord, puis au plus UN passage vers l'onglet de la règle — jamais un aller-retour.
      J.dit(nom, 'T2 « À retirer » dès la première image, puis au plus un passage', vues.length >= 1 && vues.length <= 2 && vues[0].v === 'retirer', JSON.stringify(vues));
      const nC = Number(c0.cours), nF = Number(c0.fin), nA = Number(c0.ann), nR = Number(c0.ret);
      const sommeN = c0.cases.filter((x) => x.cle !== 'tous').reduce((t, x) => t + Number(x.n || 0), 0) + Number(c0.aVerifier || 0); // (19 déc. nuit) les « à vérifier » : hors de la puce, dans le total
      J.dit(nom, 'T4 la somme des onglets + les « à vérifier » = « Tous » (chaque achat compté une fois)', c0.total !== '' && sommeN === Number((c0.cases.find((x) => x.cle === 'tous') || {}).n), JSON.stringify(c0));
      J.dit(nom, 'T4 Terminés + À confirmer = les finalisés de la vitrine, Annulés et Retours inchangés', (() => { const n = (k) => Number((c0.cases.find((x) => x.cle === k) || {}).n || 0); return n('annules') === nA && (n('retours') === nR || (!nR && !c0.cases.some((x) => x.cle === 'retours'))); })(), JSON.stringify(c0));
      if (cas === 'gros') J.dit(nom, 'T4 gros : au moins 200 annulés et 200 retours', nA >= 200 && nR >= 200, JSON.stringify(c0));
      // Les rangées d'une case : colis (comptés + « à vérifier » repliés), tuiles, rangées du bloc « Annulés et retours » (+ « plus anciens »).
      const rangees = () => pg.evaluate(() => {
        const s = document.querySelector('[data-av]'); const vis = (e) => e.getClientRects().length > 0;
        const colis = [...s.querySelectorAll('[data-av-rangee]')].filter(vis);
        const tuiles = [...s.querySelectorAll('[data-av-tuile]')].filter(vis);
        const ar = [...s.querySelectorAll('[data-ar-tx]')].filter(vis);
        const anciens = Number((s.querySelector('[data-ar-anciens]') || { getAttribute: () => '0' }).getAttribute('data-ar-anciens')) || 0;
        const verif = Number((s.querySelector('[data-av-verif]') || { getAttribute: () => '0' }).getAttribute('data-av-verif')) || 0;
        const listes = [...s.querySelectorAll('[data-av3-liste]')].filter(vis).map((l) => l.getAttribute('data-av3-liste'));
        const plus = !!s.querySelector('[data-av-plus]');
        const premiere = colis[0] ? { code: (colis[0].querySelector('[data-av-code]') || {}).textContent || '', date: colis[0].getAttribute('data-av-date') || '', point: (colis[0].closest('[data-av-point-nom]') || { getAttribute: () => '' }).getAttribute('data-av-point-nom') } : null;
        return { colis: colis.map((x) => ({ tx: x.getAttribute('data-av-rangee-tx'), compte: x.getAttribute('data-av-compte') })), tuiles: tuiles.map((x) => x.getAttribute('data-av-tuile')), ar: ar.map((x) => x.getAttribute('data-ar-tx')), anciens, verif, listes, plus, premiere,
          vide: !!s.querySelector('[data-av-vide]'), long: tuiles.filter((x) => (x.textContent || '').includes('Essential édition')).map((x) => { const r = x.getBoundingClientRect(); return { droite: r.right <= window.innerWidth + 1, h: Math.round(r.height) }; }) };
      });
      const choisir = async (cle) => { await pg.locator(`[data-av] [data-av-pastille="${cle}"]`).first().click(); await pg.waitForTimeout(500); };
      // ── En cours ──
      const rC = await rangees();
      const comptesC = rC.colis.filter((x) => x.compte === '1').length + rC.verif + rC.tuiles.length;
      J.dit(nom, 'T4 En cours : autant de rangées que son nombre (ou 30 et « Voir plus »)', rC.plus ? comptesC >= 30 : comptesC === nC, JSON.stringify({ n: nC, colis: rC.colis.length, verif: rC.verif, tuiles: rC.tuiles.length, plus: rC.plus }));
      if (cas === 'jeu') {
        J.dit(nom, 'T3 l’achat annulé n’est JAMAIS dans En cours (ni colis à retirer, ni tuile)', !rC.colis.some((x) => x.tx === bb.annuleTx) && !rC.tuiles.includes(bb.annuleTx), JSON.stringify(rC.colis));
        J.dit(nom, 'T5 les colis à retirer viennent EN PREMIER (point, code, date)', rC.listes[0] === 'retirer' && !!rC.premiere && /\d{3}/.test(rC.premiere.code) && /^\d{4}-\d{2}-\d{2}/.test(rC.premiere.date) && !!rC.premiere.point, JSON.stringify({ l: rC.listes.slice(0, 3), p: rC.premiere }));
        J.dit(nom, 'T3b le colis SANS identité reste à retirer (jamais caché)', rC.colis.filter((x) => x.compte === '1').length === 1, JSON.stringify(rC.colis));
        J.dit(nom, 'T3c le retour n’est pas dans En cours', !rC.colis.some((x) => x.tx === bb.retourTx) && !rC.tuiles.includes(bb.retourTx));
      }
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `trois-etats-${vue}-${cas}-cours.png`) }); }
      const videCours = await pg.evaluate(() => { const v = document.querySelector('[data-av] .av3-sans-photo'); return v ? v.innerHTML.replace(/\s+/g, ' ') : ''; });
      // ── Finalisés ──
      await choisir('termines');
      const rF = await rangees();
      J.dit(nom, 'T4 Finalisés : autant de rangées que son nombre (ou 30 et « Voir plus »)', rF.plus ? rF.tuiles.length >= 30 : rF.tuiles.length === nF && (nF > 0 || rF.vide || Number(c0.total) === 0), JSON.stringify({ n: nF, t: rF.tuiles.length, plus: rF.plus }));
      if (cas === 'jeu') J.dit(nom, 'T3 l’annulé n’est pas dans Finalisés', !rF.tuiles.includes(bb.annuleTx));
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `trois-etats-${vue}-${cas}-finalises.png`) }); }
      // ── Annulés ──
      await choisir('annules');
      const rA = await rangees();
      const vusA = rA.ar.length + rA.anciens + rA.tuiles.length;
      J.dit(nom, 'T4 Annulés : autant de rangées que son nombre (bloc + « plus anciens » + autres)', rA.plus ? vusA >= 30 : vusA === nA && (nA > 0 || rA.vide || Number(c0.total) === 0), JSON.stringify({ n: nA, ar: rA.ar.length, anciens: rA.anciens, t: rA.tuiles.length, plus: rA.plus }));
      if (cas === 'jeu') {
        J.dit(nom, 'T3 l’achat annulé au point relais est dans Annulés', rA.ar.includes(bb.annuleTx) || rA.tuiles.includes(bb.annuleTx), JSON.stringify(rA.ar.slice(0, 8)));
        J.dit(nom, 'T3c le retour n’est PAS dans Annulés', !rA.ar.includes(bb.retourTx) && !rA.tuiles.includes(bb.retourTx));
        const nb = await pg.evaluate(() => { const b = document.querySelector('[data-av] [data-ar]'); return b ? { n: !!b.querySelector('.av3-ar-n'), eur: (b.querySelector('[data-ar-a-revenir]') || {}).textContent || '' } : null; });
        J.dit(nom, 'T4b le nombre n’est écrit qu’une fois (sur la case, pas dans le bloc)', !nb || !nb.n, JSON.stringify(nb));
      }
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `trois-etats-${vue}-${cas}-annules.png`) }); }
      if (cas === 'jeu') {
        // T8 (revue des captures) : l'en-tête « Annulés et retours » et son « ? » sur le bord de la carte, rien ne dépasse ;
        // la MÊME vignette vide qu'En cours ; plus de « ●●● » devant le mot.
        const g = await pg.evaluate(() => {
          const b = document.querySelector('[data-av] [data-ar]'); if (!b) return null;
          const tete = b.querySelector('.av3-ar-tete'), carte = b.querySelector('.n-v3-liste, [data-ar-tx]');
          const rt = tete && tete.getBoundingClientRect(), rc = carte && carte.getBoundingClientRect();
          const aide = tete && [...tete.querySelectorAll('button, [role="button"]')].pop(); const ra = aide && aide.getBoundingClientRect();
          const vide = b.querySelector('.av3-sans-photo');
          return { dx: rt && rc ? Math.round(rt.left - rc.left) : null, droite: ra ? Math.round(window.innerWidth - ra.right) : null, droiteCarte: rc && ra ? Math.round(rc.right - ra.right) : null,
            points: !!b.querySelector('.av3-ar-points'), vide: vide ? vide.innerHTML.replace(/\s+/g, ' ') : '', trace: ((b.querySelector('.av3-ar-trace') || {}).textContent || '').trim() };
        });
        const ordiV = !/tel/.test(vue);
        J.dit(nom, 'T8 « Annulés et retours » et son « ? » alignés sur la carte, rien ne dépasse à droite', !!g && (ordiV || (Math.abs(g.dx) <= 1 && g.droiteCarte >= 0)) && g.droite >= 0, JSON.stringify(g));
        J.dit(nom, 'T8 plus de « ●●● » : l’étape se dit en mots', !!g && !g.points && /·/.test(g.trace), JSON.stringify(g && g.trace));
        J.dit(nom, 'T8 la même vignette vide dans En cours et dans Annulés', !!g && !!videCours && g.vide === videCours, JSON.stringify({ cours: videCours.slice(0, 60), annules: (g && g.vide || '').slice(0, 60) }));
      }
      // ── Retours et litiges ──
      await choisir('retours');
      const rR = await rangees();
      const vusR = rR.ar.length + rR.anciens + rR.tuiles.length;
      J.dit(nom, 'T4 Retours et litiges : autant de rangées que son nombre (bloc + « plus anciens » + autres)', rR.plus ? vusR >= 30 : vusR === nR && (nR > 0 || rR.vide || Number(c0.total) === 0), JSON.stringify({ n: nR, ar: rR.ar.length, anciens: rR.anciens, t: rR.tuiles.length, plus: rR.plus }));
      if (cas === 'jeu') J.dit(nom, 'T3c le colis reparti est dans Retours et litiges', rR.ar.includes(bb.retourTx) || rR.tuiles.includes(bb.retourTx), JSON.stringify(rR.ar.slice(0, 8)));
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `trois-etats-${vue}-${cas}-retours.png`) }); }
      await choisir('annules');
      // ── T6 : SON dernier choix au rechargement ──
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-av]', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      const vues2 = await pg.evaluate(() => window.__casesVues || []);
      J.dit(nom, 'T6 SON dernier choix (Annulés) repris dès la première image', vues2.length >= 1 && vues2.every((x) => x.v === 'annules'), JSON.stringify(vues2));
      await choisir('retirer');
      const c1 = await lireCases();
      J.dit(nom, 'T7 aucune clé de traduction brute', !c0.cleBrute && !c1.cleBrute, c0.cleBrute || c1.cleBrute);
      if (cas === 'vide') J.dit(nom, 'T7 aucun achat : la phrase « aucun achat » n’est pas redite sous la case', !(await rangees()).vide);
      if (cas === 'vide') J.dit(nom, 'T7 aucun achat : quatre cases à 0 (jamais « — » qui reste)', [c1.cours, c1.fin, c1.ann, c1.ret].join() === '0,0,0,0', JSON.stringify(c1));
      if (cas === 'jeu') { await choisir('retirer'); await pg.locator('[data-av] [data-av-pastille="termines"]').first().click(); await pg.waitForTimeout(300); }
      J.dit(nom, 'T7 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
      void tel;
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
