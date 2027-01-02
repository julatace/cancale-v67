// ════════════════════════════════════════════════════════════════════════
//  BANC « COMMANDES : UNE RÈGLE, CHAQUE ÉTAT » (8 déc., ext. 5.583)
//
//  Julien : « toutes les commandes doivent être logiques et parfaites ». Les lignes sont fabriquées par le VRAI
//  background.js (`appliquerCycleCommandes`, la règle partagée <commande-etat-regle>) à partir de lectures inventées —
//  une commande par état (payée, bordereau à créer, prêt, déposée, en route, point relais, livrée, finalisée, annulée,
//  retour, litige, à vérifier) — puis montrées par le VRAI vrm-badge.js (Commandes, grand panneau, 1512 px, sombre et clair).
//  On mesure : chaque état a SA ligne (data-ven-cmd) ; compteurs des filtres = lignes ; chaque ligne dans un seul filtre ;
//  imprimer seulement « prêt » ; un geste refusé dit pourquoi (bouton éteint, data-ven-pourquoi) ; « n sur N » (partielle).
//  Captures : $BANC_CAPTURES/commandes-etats (une par thème et par filtre). Données inventées.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const { faireFond } = require('../_fond-vm.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = require('./_badge-source.cjs')(EXT, null, true);   // le panneau entier : sans vrm-pages.js, les cartes n'ont pas leur style
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'commandes-etats') : path.join(__dirname, 'captures', 'commandes-etats');
fs.mkdirSync(SORTIE, { recursive: true });
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const H = 3600000, T0 = Date.now();
const L = (o) => Object.assign({ source: 'liste', at: T0 - H }, o);
const CAS = [
  ['payee', [L({ titre: 'Paiement validé' })], false],
  ['bordereau_a_creer', [L({ tus: 'needs_action', titre: "Bordereau d'envoi envoyé au vendeur" })], false],
  ['bordereau_pret', [L({ tus: 'needs_action', titre: "Bordereau d'envoi envoyé au vendeur" })], true],
  ['deposee', [L({ source: 'depot', depose: true })], false],
  ['en_route', [L({ titre: 'Colis en transit' })], false],
  ['point_relais', [L({ titre: 'Colis disponible au point relais' })], false],
  ['livree', [L({ titre: 'Colis livré' })], false],
  ['finalisee', [L({ titre: 'Commande finalisée', code: 450 })], false],
  ['annulee', [L({ titre: 'Commande annulée' })], false],
  ['retour', [L({ titre: 'Retour initié', code: 440 })], false],
  ['litige', [L({ titre: 'Litige en cours' })], false],
  ['a_verifier', [L({ titre: 'Zorglub' })], false],
];
const MODELES = ['Nike Air Max 90', 'Adidas Samba OG', 'New Balance 550', 'Puma Suede', 'Asics Gel-Kayano 14', 'Nike Dunk Low', 'Salomon XT-6', 'Converse Chuck 70', 'Vans Old Skool', 'Reebok Club C', 'Onitsuka Mexico 66', 'Jordan 1 Mid'];
const f = faireFond({ src: path.join(EXT, 'background.js') });
const ventes = { lu: T0 - H, total: CAS.length + 8, liste: CAS.map(([, lect, pdf], i) => ({ tx: String(91100000000 + i), conv: String(81000 + i), titre: `${MODELES[i]} 42 (banc)`, prix: 50 + i * 5, date: T0 - (i + 1) * 5 * H, num: String(200 + i), vendue: true, _lect: lect, _pdf: pdf, ...(i === 2 ? { limite: new Date(T0 + 30 * H).toISOString() } : {}) })) };
f.ctx.appliquerCycleCommandes(ventes, T0);
const LIST = Object.assign({}, LISTES, { ventes });
(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const scheme of ['dark', 'light']) {
      console.log('— ' + scheme);
      const t = await ouvrir(nav, { scheme, largeur: 1512, hauteur: 1000, L: LIST });
      const b = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
      await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(400);
      const clic = async (sel) => { await t.pg.evaluate((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); }, sel); await t.pg.waitForTimeout(250); };
      await clic('[data-onglet-b="ventes"]');
      const lireP = () => t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot;
        return { cmd: [...r.querySelectorAll('[data-ven-cmd]')].map((e) => e.getAttribute('data-ven-cmd')),
          filtres: Object.fromEntries([...r.querySelectorAll('[data-ven-filtre]')].map((e) => [e.getAttribute('data-ven-filtre'), Number((e.querySelector('[data-n]') || {}).getAttribute ? e.querySelector('[data-n]').getAttribute('data-n') : NaN)])),
          imprimer: [...r.querySelectorAll('[data-imprimer]')].map((e) => e.getAttribute('data-imprimer')),
          pourquoi: [...r.querySelectorAll('[data-ven-pourquoi]')].map((e) => [e.getAttribute('data-ven-pourquoi'), e.tagName, e.textContent.trim(), (e.getAttribute('title') || '').trim()]),
          partiel: (r.querySelector('[data-ven-partiel]') || { getAttribute: () => '' }).getAttribute('data-ven-partiel') }; });
      const p = await lireP();
      await t.pg.screenshot({ path: path.join(SORTIE, `tous-${scheme}.png`) });
      dit(CAS.every(([e]) => p.cmd.includes(e)) && p.cmd.length === CAS.length, `${scheme} : chaque état a sa ligne (${CAS.length})`, JSON.stringify(p.cmd));
      const somme = ['a_expedier', 'en_route', 'terminees', 'retours', 'annulees', 'problemes'].reduce((s, k) => s + (p.filtres[k] || 0), 0);
      dit(p.filtres.tous === CAS.length && somme === CAS.length, `${scheme} : compteurs des filtres = lignes, aucune comptée deux fois`, JSON.stringify(p.filtres));
      dit(p.imprimer.length === 1 && p.imprimer[0] === ventes.liste.find((x) => x.cmd === 'bordereau_pret').tx, `${scheme} : « imprimer » seulement sur « bordereau prêt »`, JSON.stringify(p.imprimer));
// (extension sobre) la colonne écrit « — », sans bouton mort ; la raison est au survol, en mots (jamais une clé de texte), et dans la fiche
      dit(p.pourquoi.length >= 9 && p.pourquoi.every(([c, tag, txt, titre]) => tag !== 'BUTTON' && txt === '—' && titre.length > 3 && !/^cmd_pq_/.test(titre)), `${scheme} : un geste refusé est un « — » sans bouton, qui dit pourquoi au survol`, JSON.stringify(p.pourquoi));
      // 1er janv. 2027 : UN onglet « Retours et litiges », comme l'app — le retour ET le litige dedans, chacun son état
      dit(p.filtres.retours === 2 && !('litiges' in p.filtres), `${scheme} : un seul onglet « Retours et litiges », 2 dedans`, JSON.stringify(p.filtres));
      dit(p.partiel === `${CAS.length}:${CAS.length + 8}`, `${scheme} : liste partielle ⇒ « n sur N »`, p.partiel);
      for (const k of ['a_expedier', 'en_route', 'terminees', 'retours', 'annulees', 'problemes']) {
        await clic(`[data-ven-filtre="${k}"]`);
        const q = await lireP();
        await t.pg.screenshot({ path: path.join(SORTIE, `${k}-${scheme}.png`) });
        if (k === 'retours') dit(q.cmd.slice().sort().join() === 'litige,retour' && /Retours et litiges/.test(await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ven-filtre="retours"]').textContent)), `${scheme} : le litige et le retour dans le même onglet, nommé`, JSON.stringify(q.cmd));
        dit(q.cmd.length === p.filtres[k], `${scheme} : filtre ${k} montre ${p.filtres[k]} ligne(s)`, JSON.stringify(q.cmd));
      }
      await t.pg.context().close();
    }
  } catch (e) { dit(false, 'le banc a tourné', e && e.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} commandes, chaque état : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
