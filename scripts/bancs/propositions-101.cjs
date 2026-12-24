require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  PROPOSITIONS 101, 102, 103, 113 À L'ÉCRAN (24 déc. 2026, claude/propositions-101-24dec)
//  La base INVENTÉE de la vraie forme (`design-passe`, `formeReelle`, `ventesNumerotees`), plus :
//   · une JUMELLE en ligne de la première vente à envoyer (même titre, même taille, autre N°) ;
//   · le MÊME ACHETEUR sur les deux premières ventes à envoyer (deux transactions) ;
//   · une annonce dont le prix LU est passé de 190 € à 19 € (journal `vrm_prix_lus`), prix mini 60 €.
//  Juge (data-*, jamais un libellé) :
//   A. Ventes « À envoyer » : la vente porte la jumelle (`data-envoi-jumelles`) et « même acheteur » sur 2 ventes ;
//      SON N° n'a pas changé (rien n'est relié) ;
//   B. le scanner, « Vérifier le colis » : N° de la vente puis son bordereau ⇒ OUI ; la jumelle puis le même bordereau ⇒ STOP ;
//   C. Annonces : « Prix à vérifier » montre l'annonce (`data-pav-ligne`, raisons mini + frappe), « Remettre 190 € » ;
//      « C'est voulu » la range ;
//   D. aucune erreur ; rien ne déborde. 390 tactile et 1512, sombre. Captures : $SHOTS/p101-*.png (à REGARDER).
//  Pas couvert ici (audit-propositions-101.cjs exécute leurs règles et leur branchement) : 104 (le chemin d'impression),
//  108 et 109 (offres sur deux sites, enchère eBay : il faudrait des fils d'offres et un compte eBay servis).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-propositions-101');
const D = require('./design-passe.cjs');
const { ouvrir, pret, srv, PORT, chromium } = D;
const SHOTS = process.env.SHOTS;
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
let ko = 0, ok = 0;
const dit = (vrai, quoi, detail) => { if (vrai) ok++; else ko++; console.log(`${vrai ? '✓' : '✗'} ${quoi}${!vrai && detail ? '\n    ' + String(detail).slice(0, 600) : ''}`); };

function laBase() {
  const b = D.base({ comptes: 1, formeReelle: true, ventesNumerotees: true });
  const m = b.main[0].data;
  const fiches = m.vinted_annonce_numeros;
  const ventes = b.rows.find((r) => /_orders_sold$/.test(r.id)).data.payload.my_orders;
  const aEnv = ventes.filter((o) => o.transaction_user_status === 'needs_action');
  const o1 = aEnv[0], o2 = aEnv[1];
  o1.user_login = 'lea_b'; o2.user_login = 'lea_b';
  // Un modèle que l'app RECONNAÎT (`extractModel`) : « New Balance xt-6 » n'a aucun mot de modèle de 3 lettres, la règle (prudente)
  // n'y voit pas une jumelle — c'est voulu (une ressemblance douteuse ne se dit pas).
  o1.title = 'Nike Dunk Low Panda taille 40';
  const f1 = fiches[String(o1.item_id)]; if (f1) { f1.title = o1.title; f1.size = '40'; }
  const num1 = String((fiches[String(o1.item_id)] || {}).numero || '');
  const bord1 = b.rows.find((r) => r.id === 'email_bord_' + o1.transaction_id);
  const suivi1 = bord1 ? String(bord1.data.suivi || '') : '';
  const L = b.rows.find((r) => /_listings$/.test(r.id)).data;
  const uid = String(b.rows.find((r) => /_listings$/.test(r.id)).id.split('_')[1]);
  const taille = '40';
  // La jumelle : une annonce EN LIGNE déjà servie par la base (sa page lue, son N°), devenue le même modèle, la même taille.
  // (Une annonce AJOUTÉE à la page ne compte pas : la base dit 83 annonces lues en plusieurs pages.)
  const J0 = L.payload.items[5];
  J0.title = o1.title; J0.brand_title = 'Nike'; J0.size_title = taille;
  const fJ = fiches[String(J0.id)] || (fiches[String(J0.id)] = { accountId: uid });
  fJ.title = J0.title; fJ.size = taille; if (!fJ.numero) fJ.numero = '777';
  const numJumelle = String(fJ.numero);
  // La lecture publique du dressing (`harvest_{uid}_enligne`, plus fraîche) porte aussi le titre : la même annonce, le même titre.
  const EL = b.rows.find((r) => /_enligne$/.test(r.id));
  if (EL && Array.isArray(EL.data.items)) for (const x of EL.data.items) if (String(x.id) === String(J0.id)) x.title = J0.title;
  // 113 : une annonce passée de 190 € à 19 € (lue), prix mini 60 €.
  const P = L.payload.items[2];
  P.price = { amount: '19.0', currency_code: 'EUR' };
  const fP = fiches[String(P.id)] || (fiches[String(P.id)] = { numero: '555', title: P.title, accountId: uid });
  fP.min = '60';
  const J = 86400000, now = Date.now();
  m.vrm_prix_lus = { v: 1, debut: '2026-12-01', a: { [String(P.id)]: [[now - 3 * J, 19000], [now - J, 1900]] } };
  return { b, o1, o2, num1, suivi1, P, numP: String(fP.numero || ''), numJumelle };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) {
      const { b, o1, o2, num1, suivi1, P, numJumelle } = laBase();
      dit(!!num1 && !!suivi1, `${W} : la base a une vente numérotée avec son bordereau (N°${num1}, ${suivi1})`);
      // ── A. Ventes ──
      let o = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=ventes' });
      let { pg } = o;
      await pret(pg);
      await pg.waitForSelector('[data-envoi-jumelles]', { timeout: 30000 }).catch(() => {});
      const lu = await pg.evaluate(() => ({ jum: [...document.querySelectorAll('[data-envoi-jumelles]')].map((e) => e.getAttribute('data-envoi-jumelles')),
        meme: document.querySelectorAll('[data-envoi-meme-acheteur="2"]').length,
        rang: [...document.querySelectorAll('[data-vn-rang]')].map((e) => [e.getAttribute('data-vn-rang'), e.getAttribute('data-vn-num')]) }));
      dit(lu.jum.some((j) => j.split(',').includes(numJumelle)), `${W} : A la vente porte la jumelle N°${numJumelle}`, JSON.stringify(lu));
      dit(lu.meme >= 2, `${W} : A « même acheteur » sur les deux ventes`, JSON.stringify(lu));
      const r1 = lu.rang.find(([c]) => c === 'v:' + o1.transaction_id);
      dit(!r1 || r1[1] === num1, `${W} : A la vente garde SON N° (${num1}) — rien n'est relié`, JSON.stringify(r1));
      void o2;
      const rang = await pg.$('[data-envoi-alerte]') || await pg.$('[data-envoi-jumelles]');
      if (rang) await rang.scrollIntoViewIfNeeded().catch(() => {});
      await pg.screenshot({ path: path.join(SHOTS, `p101-ventes-${W}.png`) });
      // ── B. Le scanner, « Vérifier le colis » ──
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:retrouver', { detail: { depuis: 'ventes' } })));
      await pg.waitForSelector('[data-bon-colis-bouton]', { timeout: 15000 }).catch(() => {});
      const bouton = await pg.$('[data-bon-colis-bouton]');
      dit(!!bouton, `${W} : B le bouton « Vérifier le colis » est dans le scanner`);
      const taper = async (v) => {
        if (!(await pg.$('[data-scan-r-saisie]'))) await pg.click('[data-scan-r-clavier]').catch(() => {});
        await pg.fill('[data-scan-r-saisie]', v); await pg.click('[data-scan-r-ok]');
        await pg.waitForTimeout(900);
      };
      if (bouton) {
        await bouton.click();
        await pg.waitForSelector('[data-bon-colis-etape="debut"]', { timeout: 5000 }).catch(() => {});
        await taper(num1);
        const etape = await pg.getAttribute('[data-bon-colis-etape]', 'data-bon-colis-etape').catch(() => null);
        dit(etape === 'bordereau', `${W} : B le N° du carton lu, il demande le bordereau`, String(etape));
        await pg.screenshot({ path: path.join(SHOTS, `p101-scan-etape-${W}.png`) });
        await taper(suivi1);
        await pg.waitForSelector('[data-bon-colis]', { timeout: 12000 }).catch(() => {});
        let v = await pg.getAttribute('[data-bon-colis]', 'data-bon-colis').catch(() => null);
        dit(v === 'oui', `${W} : B N°${num1} + son bordereau ⇒ OUI`, String(v));
        await pg.screenshot({ path: path.join(SHOTS, `p101-scan-oui-${W}.png`) });
        await pg.click('[data-bon-colis-suivant]').catch(() => {});
        await pg.waitForTimeout(300);
        await taper(numJumelle);
        await taper(suivi1);
        await pg.waitForSelector('[data-bon-colis]', { timeout: 12000 }).catch(() => {});
        v = await pg.getAttribute('[data-bon-colis]', 'data-bon-colis').catch(() => null);
        dit(v === 'stop', `${W} : B N°${numJumelle} (la jumelle) + le bordereau de N°${num1} ⇒ STOP`, String(v));
        await pg.screenshot({ path: path.join(SHOTS, `p101-scan-stop-${W}.png`) });
      }
      const debV = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(debV <= 1, `${W} : rien ne déborde (Ventes, scanner)`, String(debV));
      dit(o.erreurs.length === 0, `${W} : aucune erreur (Ventes, scanner)`, o.erreurs.join(' | '));
      await o.ctx.close();
      // ── C. Annonces · Prix à vérifier ──
      o = await ouvrir(nav, { W, sombre: true, b: laBase().b, url: '/?tab=annonces' });
      pg = o.pg;
      await pret(pg);
      await pg.waitForSelector('[data-pav]', { timeout: 30000 }).catch(() => {});
      const pav = await pg.evaluate((id) => { const l = document.querySelector(`[data-pav-ligne="${id}"]`); const r = l && l.querySelector('[data-pav-remettre]');
        return { n: (document.querySelector('[data-pav]') || {}).getAttribute ? document.querySelector('[data-pav]').getAttribute('data-pav') : null, raisons: l ? l.getAttribute('data-pav-raisons') : null, avant: r ? r.getAttribute('data-pav-avant') : null, h: r ? r.getBoundingClientRect().height : 0 }; }, String(P.id));
      dit(pav.raisons === 'mini,frappe', `${W} : C l'annonce passée de 190 € à 19 € est « à vérifier » (sous le mini, ×10)`, JSON.stringify(pav));
      dit(pav.avant === '19000', `${W} : C « Remettre 190 € » propose l'ancien prix`, JSON.stringify(pav));
      // Au téléphone, les alertes d'Annonces vivent sous « À faire · N » (src/ui/AFaire.jsx) : la ligne ouvre la feuille.
      if (W < 600) { await pg.click('[data-ui-afaire]').catch(() => {}); await pg.waitForTimeout(700); }
      const pavEl = await pg.$('[data-pav]');
      if (pavEl) await pavEl.scrollIntoViewIfNeeded().catch(() => {});
      await pg.screenshot({ path: path.join(SHOTS, `p101-annonces-${W}.png`) });
      await pg.click(`[data-pav-voulu="${P.id}"]`).catch(() => {});
      await pg.waitForTimeout(600);
      const reste = await pg.$(`[data-pav-ligne="${P.id}"]`);
      dit(!reste, `${W} : C « C'est voulu » la range`);
      const debA = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(debA <= 1, `${W} : rien ne déborde (Annonces)`, String(debA));
      dit(o.erreurs.length === 0, `${W} : aucune erreur (Annonces)`, o.erreurs.join(' | '));
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.stack || e).slice(0, 400)); }
  finally {
    await nav.close(); srv.close();
    console.log(ko ? `\nKO propositions-101 : ${ko} non conforme(s), ${ok} conforme(s) — captures : ${SHOTS}` : `\nOK propositions-101 : ${ok} conformes — captures : ${SHOTS}`);
    process.exit(ko ? 1 : 0);
  }
})();
