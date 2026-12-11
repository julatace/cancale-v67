// ═════════════════════════════════════════════════════════════════════════════
//  BANC « COHÉRENCE DES DONNÉES » (11 déc., lot coherence-donnees — Julien : « on ne doit jamais afficher une
//  donnée fausse, mélangée entre comptes ou au mauvais endroit »). Données INVENTÉES (_base-volume.cjs, 7 comptes),
//  servies par le vrai chemin (PostgREST simulé, projections), écritures interceptées, vrai build ; 390 tactile et
//  1512, clair et sombre.
//   K1 · base PROPRE : la garde a calculé (journal `vrm_coherence` posé) et AUCUNE ligne « à vérifier » n'est rendue
//        (pas de carte de reproche) ;
//   K2 · base piégée (les cas MESURÉS sur la vraie base, inventés ici) : une vente remboursée selon le champ machine
//        (`failed`, état en anglais), trois ventes « Bordereau envoyé au vendeur » que `aExpedier` ne compte pas
//        (l'urgence « À envoyer 2 au lieu de 5 »), un N° posé sur l'article d'un compte qui n'est pas à lui ⇒ Ma
//        journée montre UNE ligne « N données à vérifier » (dans les choses à régler) qui nomme ces trois clés ;
//   K3 · Réglages → Sécurité des données : la liste complète, chaque invariant avec son état (ok / à vérifier / pas su) ;
//   K4 · les totaux du mois : Ma journée, Argent et Ventes déposent leur total (vendu, même périmètre) — la garde les
//        recoupe : « totaux » calculé et à 0 (même nombre, même somme à 1 € près) ;
//   K5 · la vente remboursée n'est comptée nulle part (le widget publié ne la compte pas : son total du mois = celui
//        de la base propre).
//  Captures dans SORTIE (défaut : le dossier temporaire). Un banc ne meurt pas : il rapporte.
//  BANC_DIST=<dist d'avant> pour prouver le rouge (aucune garde, aucune ligne).
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'coherence-donnees');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('coherence-donnees');
const VUES = (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');

const ISO = (ms) => new Date(Date.now() - ms).toISOString();
function pieger(base) {
  const a0 = base.accounts[0].vinted_user_id;
  const sold = base.rows.find((r) => r.id === `harvest_${a0}_orders_sold`);
  const o = sold.data.payload.my_orders;
  let tx = 29000000000, item = 7900000000;
  // Une vente remboursée : l'état texte en anglais (inconnu de la règle), le champ machine dit `failed`.
  o.unshift({ transaction_id: tx++, title: 'Article inventé A', price: { amount: '41.0', currency_code: 'EUR' }, status: 'Not sent. Buyer refunded.', date: ISO(3600e3), item_id: item++, transaction_user_status: 'failed' });
  // Trois ventes que Vinted dit « bordereau envoyé » mais que le champ machine laisse « en attente ».
  for (let i = 0; i < 3; i++) o.unshift({ transaction_id: tx++, title: 'Article inventé B' + i, price: { amount: '33.0', currency_code: 'EUR' }, status: 'Bordereau envoyé au vendeur', date: ISO((i + 2) * 3600e3), item_id: item++, transaction_user_status: 'waiting' });
  sold.data.nItems = o.length;
  // Un N° posé sur l'article d'un compte qui n'est pas à lui.
  const main = base.rows.find((r) => r.id === 'main') || (base.main && base.main[0]);
  const fiches = main && main.data && main.data.vinted_annonce_numeros;
  if (fiches && typeof fiches === 'object') fiches['7999999999'] = { numero: '9001', accountId: '4999999999', num: '9001' };
  return base;
}
const LIRE_JOURNAL = () => { try { return JSON.parse(localStorage.getItem('vrm_coherence') || 'null'); } catch (_) { return null; } };
const WIDGET = [];

async function scenario(nav, ICI, vue, piege) {
  const base = B.fabriquer();
  if (piege) pieger(base);
  const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base, { erreursIgnorees: /Failed to load resource|ERR_INTERNET|net::ERR|favicon|status of 50[23]|preload|ERR_FAILED|Could not connect|access control checks|Service Worker registration blocked/ });
  // Le corps publié du widget (la route d'écriture la plus récente est prise en premier).
  await pg.route('**/rest/v1/app_data**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET' && rq.method() !== 'HEAD') { const b = rq.postData() || ''; if (/widget_stats/.test(b) || /widget_stats/.test(rq.url())) WIDGET.push({ vue, piege, b }); }
    return route.fallback();
  });
  await B.demarrer(pg, ICI, 'journee');
  await pg.waitForTimeout(3000);
  // Les écrans qui déposent leur total, puis retour à Ma journée (la coque recoupe).
  await B.aller(pg, 'argent', 4000); await B.aller(pg, 'ventes', 4000); await B.aller(pg, 'journee', 4000);
  const jr = await pg.evaluate(LIRE_JOURNAL);
  const ligne = await pg.evaluate(() => { const e = document.querySelector('[data-coherence-a-verifier]'); return e ? { n: Number(e.getAttribute('data-coherence-n')), cles: (e.getAttribute('data-coherence-cles') || '').split(/[\s,]+/).filter(Boolean) } : null; });
  return { pg, ctx, JJ, jr, ligne };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      // ── K1 base propre ──
      {
        const { ctx, jr, ligne, JJ } = await scenario(nav, ICI, vue, false);
        const res = (jr && jr.resultat) || {};
        const defauts = Object.entries(res).filter(([, v]) => v && v.n > 0).map(([k, v]) => `${k}·${v.n}`);
        J.dit(vue, 'K1 · base propre : la garde a calculé et ne trouve rien', !!jr && !defauts.length, jr ? (defauts.join(' ') || `${Object.keys(res).length} invariants calculés`) : 'journal `vrm_coherence` absent');
        J.dit(vue, 'K1 · base propre : aucune ligne « à vérifier » rendue', !ligne, ligne ? JSON.stringify(ligne) : '');
        J.dit(vue, 'K1 · aucune erreur de page', !JJ.erreurs.length, JJ.erreurs.slice(0, 3).join(' | '));
        await ctx.close();
      }
      // ── K2–K5 base piégée ──
      {
        const { pg, ctx, jr, ligne, JJ } = await scenario(nav, ICI, vue, true);
        const res = (jr && jr.resultat) || {};
        const attendues = ['etat-contredit', 'a-envoyer', 'fiche-hors-comptes'];
        const manquent = attendues.filter((k) => !(res[k] && res[k].n > 0));
        J.dit(vue, 'K2 · la garde attrape la vente remboursée, « À envoyer » sous les ventes prouvées, le N° d’un autre compte', !manquent.length, manquent.length ? 'manquent : ' + manquent.join(', ') + ' — ' + JSON.stringify(res).slice(0, 300) : attendues.map((k) => `${k}·${res[k].n}`).join(' '));
        J.dit(vue, 'K2 · UNE ligne « à vérifier » sur Ma journée qui les nomme', !!ligne && attendues.every((k) => ligne.cles.includes(k)) && ligne.n >= 3, JSON.stringify(ligne));
        // Les choses à régler : la feuille ouverte comme Julien, la ligne capturée.
        // (9 déc., v4) Au téléphone, « N choses à régler » vit en tête de Messages ; à l'ordinateur, sous le titre d'Aujourd'hui.
        if (!(await pg.locator('[data-alertes-ouvrir]').filter({ visible: true }).count())) await B.aller(pg, 'messages', 3500);
        const ouvrir = pg.locator('[data-alertes-ouvrir]').filter({ visible: true }).first();
        if (await ouvrir.count()) { await ouvrir.click().catch(() => {}); await pg.waitForSelector('[data-alertes-feuille] [data-coherence-a-verifier]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(700); }
        const dansFeuille = await pg.locator('[data-alertes-feuille] [data-coherence-a-verifier]').count();
        const ecran = await B.ecranMonte(pg);
        J.dit(vue, 'K2 · la ligne vit dans « choses à régler » (pas une carte à part)', dansFeuille === 1, `${dansFeuille} dans la feuille (écran ${ecran})`);
        await pg.screenshot({ path: path.join(SORTIE, `${vue}-journee-a-verifier.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        // K4 les totaux recoupés.
        const t = res.totaux;
        J.dit(vue, 'K4 · totaux du mois : Ma journée, Argent, Ventes recoupés et égaux', !!t && t.n === 0, JSON.stringify(t || null));
        // K3 Réglages → Sécurité des données.
        await B.aller(pg, 'settings&section=securite', 4000);
        await pg.waitForSelector('[data-coherence-panneau]', { timeout: 10000 }).catch(() => {});
        const pan = await pg.evaluate(() => [...document.querySelectorAll('[data-coherence-inv]')].map((e) => [e.getAttribute('data-coherence-inv'), e.getAttribute('data-coherence-etat')]));
        const etat = Object.fromEntries(pan);
        J.dit(vue, 'K3 · Réglages → Sécurité des données : la liste complète, les défauts dits', pan.length >= 16 && attendues.every((k) => etat[k] === 'defaut'), JSON.stringify(etat).slice(0, 300));
        const p = pg.locator('[data-coherence-panneau]').first();
        if (await p.count()) { await p.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400); }
        await pg.screenshot({ path: path.join(SORTIE, `${vue}-reglages-coherence.png`) });
        J.dit(vue, 'K2 · aucune erreur de page', !JJ.erreurs.length, JJ.erreurs.slice(0, 3).join(' | '));
        await ctx.close();
      }
    }
    // K5 : le widget publié ne compte pas la vente remboursée (son total du mois = celui de la base propre).
    const mois = (piege) => { const l = WIDGET.filter((w) => w.piege === piege).map((w) => { try { const d = JSON.parse(w.b); const x = Array.isArray(d) ? d[0] : d; const s = (x && x.data) || {}; return s.venduMois != null ? s.venduMois : (s.mois && s.mois.n); } catch (_) { return undefined; } }).filter((x) => x !== undefined); return l.length ? l[l.length - 1] : undefined; };
    const a = mois(false), b = mois(true);
    J.dit('tous', 'K5 · le widget publié ne compte pas la vente remboursée (même total que la base propre)', a === undefined || JSON.stringify(a) === JSON.stringify(b), `propre ${JSON.stringify(a)} · piégée ${JSON.stringify(b)} (${WIDGET.length} publications)`);
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(SORTIE) ? 1 : 0);
})();
