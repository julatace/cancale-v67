// ═════════════════════════════════════════════════════════════════════════════
//  BANC « COHÉRENCE DES DONNÉES » (11 déc., lot coherence-donnees — Julien : « on ne doit jamais afficher une
//  donnée fausse, mélangée entre comptes ou au mauvais endroit »). Données INVENTÉES (_base-volume.cjs, 7 comptes),
//  servies par le vrai chemin (PostgREST simulé, projections), écritures interceptées, vrai build ; 390 tactile et
//  1512, clair et sombre.
//   K1 · base PROPRE : la garde a calculé (journal `vrm_coherence` posé) et AUCUNE ligne « à vérifier » n'est rendue
//        (pas de carte de reproche) ;
//   K2 · base piégée (les cas MESURÉS sur la vraie base, inventés ici) : une vente remboursée selon le champ machine
//        (`failed`) sous un état texte qu'aucune langue de la règle ne lit (12 déc. : « Sale voided by Vinted. »), trois ventes « Bordereau envoyé au vendeur » que `aExpedier` ne compte pas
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
require('./_milieu-de-mois.cjs');   // (1er janv.) K5 compare des totaux DU MOIS : le 1er, les ventes d'il y a quelques jours n'y sont plus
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
  // Une vente que le champ machine dit `failed` (remboursée) sous un état texte que la règle ne connaît PAS — une CONTRADICTION.
  // (12 déc., chiffres-alignes) Le piège d'avant (« Not sent. Buyer refunded. ») est désormais LU (src/statutVinted.js : « Remboursement
  // effectué » ⇒ annulée) : la garde n'avait plus rien à contredire et K2 rougissait sans rien prouver. Une formulation qu'aucune langue
  // de la règle ne traduit (« Sale voided by Vinted. ») reste « en cours » pour `classifyOrderStatus` alors que Vinted dit `failed`.
  o.unshift({ transaction_id: tx++, title: 'Article inventé A', price: { amount: '41.0', currency_code: 'EUR' }, status: 'Sale voided by Vinted.', date: ISO(3600e3), item_id: item++, transaction_user_status: 'failed' });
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
const ATTENDUES = ['etat-contredit', 'a-envoyer', 'fiche-hors-comptes'];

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
  // (12 déc., chiffres-alignes) Jamais un délai fixe (§6.5) : sous une machine chargée la garde recalcule après les colis,
  // le journal lu à 4 s n'avait pas encore « a-envoyer » (rouge au hasard, une vue sur deux). Base piégée : on attend que la
  // garde ait conclu sur les trois clés (au plus 30 s) ; si elle ne les trouve pas, le banc reste rouge.
  if (piege) await pg.waitForFunction((cles) => { try { const j = JSON.parse(localStorage.getItem('vrm_coherence') || 'null'); const r = (j && j.resultat) || {}; return cles.every((k) => r[k] && r[k].n > 0) && !!document.querySelector('[data-coherence-a-verifier]'); } catch (_) { return false; } }, ATTENDUES, { timeout: 30000, polling: 500 }).catch(() => {});
  else await pg.waitForFunction(() => !!localStorage.getItem('vrm_coherence'), null, { timeout: 30000, polling: 500 }).catch(() => {});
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
        const attendues = ATTENDUES;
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
        // Comme Julien : Paramètres → Sécurité des données → Sécurité des données (des touchers sur ce qui est VU).
        await B.aller(pg, 'settings', 3500);
        const toucher = async (txt) => {
          // L'élément touchable VU dont la première ligne de texte est exactement `txt` (la rangée entière se touche).
          const h = await pg.evaluateHandle((txt) => [...document.querySelectorAll('button, a, [role="button"], [role="link"], [tabindex]')].find((e) => e.getClientRects().length && !e.closest('[hidden],[inert]') && (e.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean)[0] === txt) || null, txt);
          const el = h.asElement(); if (!el) return false;
          await el.click().catch(() => {}); await pg.waitForTimeout(1500); return true;
        };
        // (12 déc.) Les rangées attendues VUES avant de toucher (sous charge, Paramètres se montait après le toucher : « 0 visible »).
        const attendreRangee = (txt) => pg.waitForFunction((txt) => [...document.querySelectorAll('button, a, [role="button"], [role="link"], [tabindex]')].some((e) => e.getClientRects().length && !e.closest('[hidden],[inert]') && (e.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean)[0] === txt), txt, { timeout: 15000, polling: 300 }).catch(() => {});
        // (21 déc., parametres-clairs) La catégorie s'appelle « Sécurité des données » (avant : « Données ») ; sa rangée du même nom
        // se touche par SON attribut (à l'ordinateur, la catégorie reste visible dans la colonne : un texte seul la retoucherait).
        // (30 déc.) Depuis le train du 26 déc. la catégorie s'AFFICHE « Données et sécurité » (chemins « Paramètres → … » au nom
        // affiché) ; sa rangée intérieure garde « Sécurité des données ». La catégorie se touche donc par SON attribut
        // (`data-pm-cat="securite-donnees"`, le dessin de sa rangée), comme Julien touche la rangée qu'il voit — plus par un nom.
        const cat = pg.locator('button:has([data-pm-cat="securite-donnees"]), [role="button"]:has([data-pm-cat="securite-donnees"])').filter({ visible: true }).first();
        await cat.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        if (await cat.count()) { await cat.click().catch(() => {}); await pg.waitForTimeout(800); }
        else { await attendreRangee('Sécurité des données'); await toucher('Sécurité des données'); }
        const rangee = pg.locator('[data-reglage-securite-donnees]').filter({ visible: true }).first();
        await rangee.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        await rangee.click().catch(() => {}); await pg.waitForTimeout(1500);
        await pg.waitForSelector('[data-coherence-panneau]', { state: 'visible', timeout: 10000 }).catch(() => {});
        const vu = await pg.locator('[data-coherence-panneau]').filter({ visible: true }).count();
        J.dit(vue, 'K3 · la liste se voit par Paramètres → Sécurité des données → Sécurité des données', vu === 1, `${vu} visible`);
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
    // Le widget : la DERNIÈRE publication de chaque base (vue « tel »), ventes et CA du mois. La base piégée ajoute 3 ventes
    // à 33 € (comptées) et une vente remboursée à 41 € (jamais comptée) : +3 ventes, +99 € exactement.
    const mois = (piege) => { let d = null; for (const w of WIDGET.filter((x) => x.piege === piege && x.vue === VUES[0])) { try { const j = JSON.parse(w.b); const x = Array.isArray(j) ? j[0] : j; const s = (x && x.data) || {}; if (s.ventesMois != null && s.caMois != null) d = { n: Number(s.ventesMois), eur: Number(s.caMois) }; } catch (_) {} } return d; };
    const a = mois(false), b = mois(true);
    J.dit('tous', 'K5 · le widget publié : +3 ventes et +99 € (la vente remboursée de 41 € n’est comptée nulle part)', !!a && !!b && b.n - a.n === 3 && Math.abs(b.eur - a.eur - 99) < 0.01, `propre ${JSON.stringify(a)} · piégée ${JSON.stringify(b)} (${WIDGET.length} publications)`);
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(SORTIE) ? 1 : 0);
})();
