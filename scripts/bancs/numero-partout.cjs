require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE MÊME ARTICLE, LE MÊME N°, SUR CHAQUE ÉCRAN (12 déc., onglets-justes — regard extérieur P1/P2)
//
//  « Même avec 50 articles identiques, tu ne dois pas pouvoir te tromper » (CLAUDE.md §2.4). Le regard extérieur a vu
//  la vente N°12 dans Ventes et N°981 dans « Choisir ce qui part », l'annonce N°157 et sa fiche 721. Mesuré : sa base
//  (`design-passe`, `_base-volume` sans `formeReelle`) rangeait les N° sous `num` — un nom que l'app ne lit plus (la
//  vraie base : `numero`, 1 387 fiches mesurées le 12 déc.) ; l'app renumérotait donc tout à chaque ouverture, et
//  chaque capture montrait un autre tirage. Ce banc sert la VRAIE forme (`formeReelle`, `ventesNumerotees`) et juge :
//
//   A. Ventes (`data-vn-rang` / `data-vn-num`) : chaque vente numérotée porte le N° de SA fiche (transaction →
//      annonce → fiche), jamais un autre ; au moins 5 ventes « à envoyer » ont leur N° ;
//   B. « Choisir ce qui part » (`data-lot-ligne` / `data-lot-num`) : le MÊME N° que Ventes pour la même transaction ;
//   C. Ma journée, « À envoyer » (`data-v2-colis` = « v: » + transaction, plaque `.n-plaque-numero`) : le même N° ;
//   D. la publication des colis à poster (`vrm_colis_aposter.liste`, lue par la loupe) et la photo hors ligne
//      (`vrm_journee_photo_*`) : le même N° — un bordereau RELIÉ À LA MAIN (`vinted_bord_links`, N°900) gagne
//      partout, comme dans Ventes (avant : la loupe disait le N° de la fiche, la photo hors ligne le N° de l'e-mail,
//      retrouvé par TITRE) ;
//   E. Annonces (`data-carte-annonce` / `data-eg-numero`) : le N° de la fiche de CETTE annonce ; toucher la rangée
//      ouvre LA fiche de cette annonce (`data-fiche-paire`, ouverte par son identité `data-fiche-identite=un:annonce`)
//      au MÊME N°, jamais une fiche vide ou une autre.
//
//  390 tactile et 1512, sombre. Captures : $SHOTS/np-*.png (à REGARDER). Un banc ne meurt pas, il rapporte.
//  `BANC_DIST=…` pour juger un autre build (avant/après).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-numero-partout');
const D = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const { ouvrir, pret, srv, PORT, chromium } = D;
const SHOTS = process.env.SHOTS;
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const LIEN_MAIN = '900';

let ko = 0, ok = 0;
const dit = (vrai, quoi, detail) => { if (vrai) ok++; else ko++; console.log(`${vrai ? '✓' : '✗'} ${quoi}${!vrai && detail ? '\n    ' + String(detail).slice(0, 600) : ''}`); };

function laBase() {
  const b = D.base({ comptes: 3, formeReelle: true, ventesNumerotees: true });
  const m = b.main[0].data;
  // L'identité attendue de chaque vente : transaction → annonce (la ligne de transaction) → fiche.
  const fiches = m.vinted_annonce_numeros;
  const attendu = {};
  for (const r of b.rows) {
    const t = r.data && r.data.payload && r.data.payload.transaction;
    if (/^harvest_\d+_txn_\d+$/.test(r.id) && t) { const f = fiches[String(t.item_id)]; if (f && f.numero) attendu[String(t.id)] = String(f.numero); }
  }
  // D. Un bordereau relié À LA MAIN à un autre N° (son geste « Relier ») : il gagne partout. La 1re vente à envoyer.
  const aEnvoyer = b.rows.filter((r) => /_orders_sold$/.test(r.id)).flatMap((r) => r.data.payload.my_orders).filter((o) => o.transaction_user_status === 'needs_action').map((o) => String(o.transaction_id));
  const txMain = aEnvoyer[0];
  m.vinted_bord_links = { [txMain]: { numero: LIEN_MAIN, at: '2026-12-01T10:00:00.000Z' } };
  attendu[txMain] = LIEN_MAIN;
  const parItem = {}; for (const [id, f] of Object.entries(fiches)) parItem[id] = String(f.numero);
  return { b, attendu, parItem, txMain };
}

async function stable(pg, fn, arg, { essais = 30, pas = 1500 } = {}) {
  let avant = null;
  for (let i = 0; i < essais; i++) {
    const v = await pg.evaluate(fn, arg).catch(() => null);
    const s = JSON.stringify(v);
    if (v && Object.keys(v).length && s === avant) return v;
    avant = s; await pg.waitForTimeout(pas);
  }
  return avant ? JSON.parse(avant) : {};
}
const aller = (pg, q) => pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), q);
const ecarts = (lu, attendu) => Object.entries(lu).filter(([k, v]) => v && attendu[k] && v !== attendu[k]).map(([k, v]) => `${k}: lu ${v}, attendu ${attendu[k]}`);

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) {
      const { b, attendu, parItem, txMain } = laBase();
      const o = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=ventes' });
      const { pg } = o;
      await pret(pg);
      // A. Ventes.
      const V = await stable(pg, () => Object.fromEntries([...document.querySelectorAll('[data-vn-rang]')].map((e) => [String(e.getAttribute('data-vn-rang')).replace(/^v:/, ''), e.getAttribute('data-vn-num') || '']).filter(([, n]) => n)), null);
      await pg.screenshot({ path: path.join(SHOTS, `np-${W}-ventes.png`) });
      dit(Object.keys(V).length >= 5, `${W} A Ventes : au moins 5 ventes à envoyer portent leur N° (${Object.keys(V).length})`, JSON.stringify(V));
      dit(!ecarts(V, attendu).length, `${W} A Ventes : chaque N° est celui de SA fiche (ou de SON bordereau relié à la main)`, ecarts(V, attendu).join(' · '));
      dit(V[txMain] === LIEN_MAIN, `${W} A Ventes : le bordereau relié à la main dit N°${LIEN_MAIN}`, V[txMain]);
      // B. « Choisir ce qui part ».
      // « ⋯ » de Ventes (au téléphone : le rond du haut, `vrm:v4-plus` ; à l'ordinateur : `data-vn-plus`) → « Choisir ».
      const plus = await pg.$('[data-vn-plus]');
      if (plus && await plus.isVisible()) await plus.click().catch(() => {});
      else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ventes' }, cancelable: true })));
      await pg.waitForSelector('[data-lot-ouvrir="1"]', { state: 'visible', timeout: 6000 }).catch(() => {});
      await pg.locator('[data-lot-ouvrir="1"]:visible').first().click().catch(() => {});
      await pg.waitForSelector('[data-lot-ligne]', { timeout: 10000 }).catch(() => {});
      const L = await stable(pg, () => Object.fromEntries([...document.querySelectorAll('[data-lot-ligne][data-lot-site="vinted"]')].map((e) => [e.getAttribute('data-lot-ligne'), e.getAttribute('data-lot-num') || ''])), null, { essais: 8, pas: 800 });
      await pg.screenshot({ path: path.join(SHOTS, `np-${W}-choisir.png`) });
      const communs = Object.keys(L).filter((k) => V[k]);
      dit(communs.length >= 3, `${W} B « Choisir ce qui part » : ${communs.length} ventes en commun avec Ventes`, JSON.stringify(L));
      const diffB = communs.filter((k) => L[k] !== V[k]).map((k) => `${k}: Ventes ${V[k]} · feuille ${L[k]}`);
      dit(!diffB.length, `${W} B « Choisir ce qui part » : le MÊME N° que Ventes`, diffB.join(' · '));
      await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(600);
      // D. La publication des colis à poster (la loupe) et la photo hors ligne.
      const pub = await pg.evaluate(() => {
        const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
        const ap = lire('vrm_colis_aposter');
        return { liste: ap && Array.isArray(ap.liste) ? ap.liste : null };
      });
      const numsListe = new Set((pub.liste || []).map((x) => x.num).filter(Boolean));
      const attendusV = new Set(Object.values(V));
      const horsV = [...numsListe].filter((n) => !attendusV.has(n));
      dit(pub.liste && numsListe.size >= 3 && numsListe.has(LIEN_MAIN) && !horsV.length, `${W} D la liste publiée pour la loupe dit les N° de Ventes (dont N°${LIEN_MAIN})`, JSON.stringify({ n: numsListe.size, horsV, a900: numsListe.has(LIEN_MAIN) }));
      // E. Annonces : la rangée, puis SA fiche.
      await aller(pg, '?tab=annonces');
      await pg.waitForTimeout(2500);
      const A = await stable(pg, () => Object.fromEntries([...document.querySelectorAll('[data-carte-annonce][data-eg-numero], [data-carte-annonce] [data-eg-numero]')].map((e) => { const r = e.closest('[data-carte-annonce]') || e; const n = e.getAttribute('data-eg-numero') || r.getAttribute('data-eg-numero') || ''; return [r.getAttribute('data-carte-annonce'), n]; }).filter(([k, n]) => k && n)), null, { essais: 10, pas: 1000 });
      await pg.screenshot({ path: path.join(SHOTS, `np-${W}-annonces.png`) });
      const diffA = Object.entries(A).filter(([id, n]) => parItem[id] && parItem[id] !== n).map(([id, n]) => `${id}: liste ${n} · fiche ${parItem[id]}`);
      dit(Object.keys(A).length >= 5 && !diffA.length, `${W} E Annonces : chaque N° est celui de la fiche de SON annonce (${Object.keys(A).length})`, diffA.join(' · ') || JSON.stringify(A));
      const cible = Object.keys(A)[2] || Object.keys(A)[0];
      if (cible) {
        const sel = `[data-carte-annonce="${cible}"]`;
        await pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
        const el = await pg.$(`${sel} .n-ar-titre, ${sel} [class*="titre"], ${sel}`);
        await (el || await pg.$(sel)).click({ position: undefined }).catch(() => {});
        await pg.waitForSelector('[data-fiche-paire]', { timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const F = await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); if (!f) return null; return { nom: f.getAttribute('data-fiche-paire'), ident: f.getAttribute('data-fiche-identite') || '', texte: (f.innerText || '').slice(0, 300) }; });
        await pg.screenshot({ path: path.join(SHOTS, `np-${W}-fiche.png`) });
        const n = A[cible];
        dit(!!F && new RegExp('(^|\\D)' + n + '(\\D|$)').test(F.nom + ' ' + F.texte) && !/Sans titre/i.test(F.texte), `${W} E toucher l'annonce N°${n} ouvre SA fiche, au même N° (identité : ${F && F.ident})`, JSON.stringify(F));
        dit(!!F && /annonce/.test(F.ident), `${W} E la fiche est ouverte PAR L'IDENTITÉ de l'annonce, pas par le N° affiché`, F && F.ident);
      } else dit(false, `${W} E aucune annonce numérotée à toucher`);
      dit(!o.erreurs.length, `${W} aucune erreur de page`, o.erreurs.join(' | '));
      await o.ctx.close();
      // C. Ma journée — dans son propre onglet (la même base) : l'app revient sur le dernier écran, pas sur `?tab=`.
      {
        const oj = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee' });
        const pj = oj.pg;
        await pret(pj);
        // « À envoyer · N » (bas de Ma journée) : ses vignettes portent leur identité (`data-fl-tx`) et leur N°.
        // « À envoyer » se nourrit de ce que Ventes publie (`vrm_colis_aposter`) : un passage par Ventes d'abord, comme dans la vraie vie.
        const entree = (t) => pj.locator(`:is(.vrm-tabbar, [data-n-onglets], [data-n-laterale]) [data-nav-entree="${t}"]`).first().click({ timeout: 8000 }).catch(() => {});
        await entree('ventes');
        await pj.waitForSelector('[data-vn-rang]', { timeout: 30000 }).catch(() => {});
        await pj.waitForTimeout(3000);
        await entree('journee');
        await pj.waitForSelector('[data-v2-bloc="envoyer"]', { timeout: 20000 }).catch(() => {});
        await pj.evaluate(() => { const c = document.querySelector('[data-v2-bloc="envoyer"]'); if (c) c.scrollIntoView({ block: 'start' }); }).catch(() => {});
        // Les rangées d'« À envoyer » portent leur clé (`data-v2-colis` = « v: » + n° de transaction) et leur plaque N°.
        await pj.waitForSelector('[data-v2-colis^="v:"]', { timeout: 8000 }).catch(() => {});
        const J = await stable(pj, () => Object.fromEntries([...document.querySelectorAll('[data-v2-colis^="v:"]')].map((e) => { const p = e.querySelector('.n-plaque-numero'); return [e.getAttribute('data-v2-colis').slice(2), p ? p.textContent.trim() : '']; }).filter(([, n]) => n)), null, { essais: 12, pas: 1000 });
        await pj.screenshot({ path: path.join(SHOTS, `np-${W}-journee.png`) });
        const communsJ = Object.keys(J).filter((k) => V[k]);
        const diffJ = communsJ.filter((k) => J[k] !== V[k]).map((k) => `${k}: Ventes ${V[k]} · journée ${J[k]}`);
        // Au téléphone (maquette v3), Ma journée peut ne montrer « À envoyer » qu'en compte (pas de rangée, donc pas de N°) :
        // alors rien n'y est à juger — dit, jamais compté comme vert.
        const rangeesJ = await pj.evaluate(() => document.querySelectorAll('[data-v2-colis]').length).catch(() => 0);
        if (!rangeesJ && !Object.keys(J).length) console.log(`· ${W} C Ma journée ne montre aucune rangée de colis ici (pas de N° affiché) : non jugée`);
        else dit(communsJ.length >= Math.min(3, Object.keys(J).length || 3) && communsJ.length > 0 && !diffJ.length && !ecarts(J, attendu).length, `${W} C Ma journée : le MÊME N° que Ventes (${communsJ.length} en commun)`, diffJ.concat(ecarts(J, attendu)).join(' · ') || JSON.stringify({ J, blocs: await pj.evaluate(() => [...document.querySelectorAll('[data-v2-bloc]')].map((e) => e.getAttribute('data-v2-bloc') + ':' + (e.getAttribute('data-v2-envoyer') || ''))).catch(() => null), rangees: await pj.evaluate(() => [...document.querySelectorAll('[data-v2-colis]')].map((e) => e.getAttribute('data-v2-colis'))).catch(() => null) }));
        // D. La photo hors ligne de Ma journée (écrite après une lecture complète) : les N° de Ventes.
        await pj.waitForTimeout(3000);
        const ph = await pj.evaluate(() => Object.keys(localStorage).filter((k) => /journee/i.test(k)).map((k) => { let v = null; try { v = JSON.parse(localStorage.getItem(k)); } catch (_) {} return v && Array.isArray(v.envoyer) ? v.envoyer.map((x) => String(x.numero || '')) : null; }).filter(Boolean).flat());
        const nPhoto = ph.filter(Boolean);
        if (nPhoto.length) {
          const hors = nPhoto.filter((n) => !attendusV.has(n));
          dit(!hors.length && nPhoto.includes(LIEN_MAIN), `${W} D la photo hors ligne de Ma journée dit les N° de Ventes (dont N°${LIEN_MAIN})`, JSON.stringify({ hors, n: nPhoto.length }));
        } else console.log(`· ${W} D photo hors ligne pas écrite ici (lecture complète pas atteinte) : non jugée`);
        dit(!oj.erreurs.length, `${W} C aucune erreur de page`, oj.erreurs.join(' | '));
        await oj.ctx.close();
      }
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vérifications, ${ko} en échec — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
