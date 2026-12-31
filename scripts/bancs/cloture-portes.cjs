// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES PORTES DE CLÔTURER L'ANNÉE MÈNENT QUELQUE PART » (4 déc., audit-site-3 — robot chaque-bouton :
//  Argent → Déclarer, « Impôt sur le revenu : Voir » et « Seuils et DAC7 : Voir » : « touché : rien ne change »).
//  Les deux visaient la carte micro-entreprise (`[data-micro-repli]`), qui n'existe que pour un micro-entrepreneur.
//  Vrai `dist/`, vendeur inventé (`_base-volume.cjs`), le statut posé dans `main` : pas choisi · particulier · micro.
//  Toucher « Voir » de l'étape ⇒ SA cible est à l'écran (dans la fenêtre, pas cachée) ; une carte repliée s'ouvre.
//   · revenus : micro ⇒ la carte micro ; sinon ⇒ la carte du statut (la question « Quel statut ? » s'il n'est pas choisi) ;
//   · seuils  : micro ⇒ la carte micro ; sinon ⇒ DAC7 (`#compta-dac7`, ouvert).
//  390 tactile et 1512. Décembre à mai seulement (la clôture ne se montre pas ailleurs) : hors période, le banc le DIT.
//  `BANC_DIST=<dist d'avant>` : rouge sur origin/main (statut pas choisi et particulier).
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'cloture-portes');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('cloture-portes');

const CAS = [
  { statut: 'pas choisi', regime: null, revenus: ':is([data-argent-vue="declarer"], [data-arg-v4-dec-detail]) [data-statut-carte="question"]', seuils: '#compta-dac7' },
  { statut: 'particulier', regime: 'particulier', revenus: ':is([data-argent-vue="declarer"], [data-arg-v4-dec-detail]) [data-statut-carte="particulier"]', seuils: '#compta-dac7' },
  { statut: 'micro', regime: 'micro', revenus: '[data-micro-repli]', seuils: '[data-micro-repli]' },
];

async function main() {
  const mois = new Date().getMonth();
  if (!(mois === 11 || mois <= 4)) { console.log('ℹ️ cloture-portes : hors période (la clôture se montre de décembre à mai) — rien à juger aujourd’hui.'); return; }
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) for (const c of CAS) {
      const b = B.fabriquer();
      const m = b.main.find((r) => r.id === 'main');
      if (c.regime) m.data.vinted_regime = c.regime; else delete m.data.vinted_regime;
      const { ctx, pg, J } = await B.ouvrir(nav, vue, b);
      // (30 déc.) Argent attend l'offre LUE (sinon « VRM n'a pas pu lire ton offre », aucune étape) : ce banc joue Julien, le
      // PROPRIÉTAIRE abonné — la réponse d'abonnement que son serveur rend (avec `plan`), après la route générique.
      await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);
      try {
        await B.demarrer(pg, ICI, 'argent_declarer');
        // (9 déc., v4 au téléphone, maquette 14) La clôture vit dans le détail de Déclarer, une feuille ouverte par le « ⋯ » : comme Julien.
        await pg.waitForSelector('[data-arg-v4dec], [data-cloture-porte]', { timeout: 20000 }).catch(() => {});
        if (await pg.locator('[data-arg-v4dec]:visible').count() && await pg.locator('[data-v4-rond="menu"]:visible').count()) {
          await pg.locator('[data-v4-rond="menu"]:visible').first().click().catch(() => {});
          await pg.waitForSelector('[data-arg-v4-dec-detail]', { state: 'visible', timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(600);
        }
        await pg.waitForSelector('[data-cloture-porte]', { timeout: 20000 }).catch(() => {});
        for (const cle of ['revenus', 'seuils']) {
          const porte = await pg.$(`[data-cloture-porte="${cle}"]:visible`) || await pg.$(`[data-cloture-porte="${cle}"]`);
          // Un statut pour qui l'étape est « sans objet » ne la montre pas : rien à toucher (dit, pas jugé). Un micro-entrepreneur la voit toujours.
          if (!porte) { if (c.regime === 'micro' || !c.regime) dit(vue, `[${c.statut}] « ${cle} » : le bouton « Voir » est là`, false, 'absent'); else console.log(`ℹ️ [${vue}] [${c.statut}] « ${cle} » : étape sans objet, pas montrée`); continue; }
          await pg.evaluate(() => window.scrollTo(0, 0));
          await porte.scrollIntoViewIfNeeded().catch(() => {});
          await pg.waitForTimeout(300);
          await porte.click();
          // (6 déc.) Mesuré quand le défilement doux est FINI (deux mesures égales), jamais après un délai fixe : la CI lente
          // mesurait en plein défilement (« haut 1571 », la cible encore en route). Au plus 8 s.
          const mesure = () => pg.evaluate((sel) => {
            // (9 déc., v4) Au téléphone la carte vit dans la feuille du détail de Déclarer, son double caché reste monté dans la page :
            // la cible jugée est celle qu'on peut voir (sinon la première), la règle « amène sa cible à l'écran » ne change pas.
            const ds = [...document.querySelectorAll(sel)];
            const d = ds.find((e) => !e.closest('[hidden]') && e.getClientRects().length > 0) || ds[0];
            if (!d) return { trouve: false };
            const b = d.getBoundingClientRect(); const s = getComputedStyle(d);
            const cache = !!d.closest('[hidden]') || s.display === 'none' || b.height === 0;
            const m = document.querySelector('.vrm-main') || document.scrollingElement; const fond = !!m && m.scrollTop + m.clientHeight >= m.scrollHeight - 2;
            return { trouve: true, cache, haut: Math.round(b.top), bas: Math.round(b.bottom), H: innerHeight, ouvert: d.tagName === 'DETAILS' ? d.open : null, fond };
          }, c[cle]);
          let r = await mesure();
          for (let t0 = Date.now(); Date.now() - t0 < 8000;) {
            await pg.waitForTimeout(250);
            const r2 = await mesure();
            const stable = r2.trouve && r.trouve && r2.haut === r.haut && r2.ouvert === r.ouvert;
            r = r2;
            // (7 déc.) L'app rattrape un défilement interrompu jusqu'à 3 s après le clic (amenerCompta) : on attend ce rattrapage.
            if (stable && Date.now() - t0 >= 3300) break;
          }
          // …et son haut ne passe pas sous la barre du haut de l’app (≥ 44 px du bord : scroll-margin, argent-v2.css).
          // (7 déc.) Une carte proche du BAS de la page ne peut pas monter plus haut que le fond de la page : défilée jusqu'au
          // bout, son titre à l'écran (≥ 60 px au-dessus du bas), c'est le mieux possible (CI : « haut 807 », page plus courte).
          const vu = r.trouve && !r.cache && r.haut >= 44 && r.bas > 0 && (r.haut < r.H * 0.75 || (r.fond && r.haut < r.H - 60));
          dit(vue, `[${c.statut}] « ${cle} : Voir » amène sa cible à l’écran (${c[cle]})`, vu && r.ouvert !== false, JSON.stringify(r));
          if (!vu) await pg.screenshot({ path: path.join(SORTIE, `${vue}-${c.regime || 'aucun'}-${cle}.png`) }).catch(() => {});
        }
        const err = J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
        dit(vue, `[${c.statut}] aucune erreur de page`, err.length === 0, err.join(' ¦ '));
      } finally { await ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exitCode = fin(SORTIE) ? 1 : 0;
}
main().catch((e) => { console.error('cloture-portes : ' + (e && e.stack || e)); process.exitCode = 2; });
