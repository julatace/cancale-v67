// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « VENDUE SUR X » EN TÊTE DE MA JOURNÉE — SES CAS DU 20 DÉC. (Julien, à l'ordinateur : « pourquoi vendu sur Vinted,
//  Adidas Spezial vert 39,5, pareil les Shox, ça fait que me proposer ça tout en haut en défilé […] faut que je mette fait […]
//  ça me propose même d'imprimer le bordereau […] alors que la vente a été expédiée depuis très longtemps […] les annonces ne
//  sont même plus en ligne »). Vrai build, données INVENTÉES de la même forme (_base-volume.cjs + la liste `vrm_retirer_partout`
//  que publie Ma journée, avec la preuve « en ligne » de chaque annonce — sa chaîne est jugée par scripts/audit-vendue-bandeau.cjs).
//   B1 SES quatre ventes : Adidas Spezial et Shox (annonces parties, ventes expédiées), une vente fraîche dont l'annonce
//      est dans la dernière lecture du site, une vente fraîche jamais lue ⇒ UNE carte, la fraîche, « Masquer sur Vinted » ;
//   B2 ni « Fait », ni « Imprimer », ni « Retraits à jour » dans la rangée ;
//   B3 sans extension, le bouton ouvre CETTE annonce (son lien exact, nouvel onglet) ; avec l'extension connectée au compte, il
//      fait le geste (bouton, « Masquage… » sur le toucher) ;
//   B4 la feuille de l'Adidas (ouverte par la notification) : retirée partout, et AUCUN « Imprimer le bordereau » (colis parti) ;
//      celle d'une vente à expédier, oui ;
//   B5 rien à proposer (Adidas + Shox + jamais lue) ⇒ rien en tête de Ma journée (aucune place, aucun texte) ;
//   B6 ≥ 44 px, rien ne déborde, aucune erreur de page.
//  Vues : 1512 sombre « comme Julien », 390 tactile clair et sombre. BANC_DIST=<dist d'avant> pour prouver le rouge.
//  Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'vendue-bandeau');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('vendue-bandeau');
const LBC = 'aaaaaaaa-1111-4222-8333-444444444444', VUID = '41000017';
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9ebee"/><path d="M14 78c18 0 26-20 40-20 10 0 14 10 30 12 12 2 22 6 22 14v6H14z" fill="#2b2f36"/><path d="M14 84h92v6H14z" fill="#fff"/></svg>');
// La liste telle que Ma journée la publie (src/retirerPartout.js) : `enLigne` = le dernier état capté (« active » depuis septembre
// pour l'Adidas et la Shox — le piège), `prouve` = la lecture complète la plus récente (< 24 h) ; absent = jamais lue.
// (29 déc.) Julien le 28 déc. : « Enlève Le Bon Coin et Vestiaire Collective » — « Retirée partout » ne montre que les sites OUVERTS
// (api/_lib/retrait-guide.js `sitesGuideMontres` : Vinted, eBay). Les mêmes cas sont donc posés sur Vinted (vendue sur eBay, son
// annonce Vinted à masquer) : le seul site ouvert dont la carte FAIT le geste par l'extension (eBay passe par la feuille, qui demande).
const item = (num, titre, taille, o = {}) => ({ site: 'vinted', id: '76000000' + num, compte: VUID, compteNom: 'shop_sophie', num, venduSur: 'eBay', enLigne: true, titre, taille, photo: PHOTO, prixC: 6000, venteC: 5500, lien: `https://www.vinted.fr/items/76000000${num}`, ...o });
const SES_CAS = [
  item('31', 'Adidas Spezial vert', '39,5', { prouve: false }),
  item('44', 'Nike Shox TL', '42', { prouve: false }),
  item('52', 'New Balance 550', '41', { prouve: true }),
  item('60', 'Asics Gel 1130', '43'),
];
const liste = (items) => ({ v: 1, at: Date.now(), complet: true, banc: true, ambigus: 0, pasSurs: [], items });

function semer(base, { avecExt }) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  base.rows = base.rows.filter((r) => !/^(vrm_retraits_partout|vinted_masquees_vrm|ebay_retraits_auto|presence_|ext_appareil_)/.test(r.id));
  base.rows.push({ id: 'vrm_retraits_partout', data: { v: 1, rev: 1, items: {} } }, { id: 'vinted_masquees_vrm', data: { items: {} } }, { id: 'ebay_retraits_auto', data: { items: [] } });
  if (avecExt) {
    base.rows.push({ id: 'presence_b0b0b0b0b0b0b0b0', data: { v: 1, at: iso(t), atMs: t, ver: '5.706.0', code: '5.706.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'leboncoin', id: LBC, nom: 'Atelier Sophie' }, { site: 'vinted', id: VUID, nom: 'shop_sophie' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
    base.rows.push({ id: 'ext_appareil_b0b0b0b0b0b0b0b0', data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.706.0', code: '5.706.0', atMs: t, at: iso(t), vus: { leboncoin: { [LBC]: t - 60000 }, vinted: { [VUID]: t - 60000 } }, flux: { leboncoin: { okAt: t - 60000, koAt: null, refus: [], koStatut: null }, vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: '5.706.0', depassee: false } });
  }
}
// La liste posée par le banc ; une publication de l'app (calculée sur la base de volume) ne la remplace pas. `colis` : la
// publication de Ventes (`vrm_colis_aposter`) — les colis À EXPÉDIER et leur N°.
async function poser(pg, l, colis) {
  await pg.addInitScript(([l, c]) => {
    try {
      const S = Storage.prototype, p = S.setItem;
      S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; if (k === 'vrm_colis_aposter' && c && !String(v).includes('"banc":true')) return; return p.call(this, k, v); };
      p.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l));
      if (c) p.call(localStorage, 'vrm_colis_aposter', JSON.stringify(c));
      localStorage.removeItem('vrm_retraits_main'); localStorage.removeItem('vrm_retrait_fini_vu');
    } catch (_) {}
  }, [l, colis || null]);
}
const TETE = () => {
  const cartes = [...document.querySelectorAll('[data-rpg-carte-num]')].filter((e) => e.getClientRects().length);
  const place = [...document.querySelectorAll('.rpg-place')].map((p) => { const b = p.getBoundingClientRect(); return { h: Math.round(b.height), vu: getComputedStyle(p).display !== 'none' && b.height > 0 }; });
  const zone = document.querySelector('.sj-alertes') || document.body;
  const txt = [...document.querySelectorAll('.rpg-carte, .rpg-place')].map((e) => e.innerText).join(' | ');
  return { cartes: cartes.map((e) => ({ num: e.dataset.rpgCarteNum, txt: e.innerText.replace(/\s+/g, ' ').trim(), geste: (() => { const g = e.querySelector('[data-rpg-carte-geste]'); return g ? { quoi: g.dataset.rpgCarteGeste, tag: g.tagName, txt: g.textContent.trim(), href: g.getAttribute('href'), cible: g.getAttribute('target') } : null; })() })),
    place, fait: /\bFait\b/.test(txt), imprimer: !!document.querySelector('[data-rpg-imprimer]'), ajour: !!document.querySelector('[data-rpg-ajour]') || /Retraits à jour/.test(zone.innerText || '') };
};
const DEBORDE = () => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.rpg-carte *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1); }).map((e) => e.className || e.tagName).slice(0, 5); };
const PETITS = () => [...document.querySelectorAll('.rpg-carte button, .rpg-carte a')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => { const b = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 30), h: Math.round(b.height), l: Math.round(b.width) }; }).filter((x) => x.h < 44 || x.l < 44);
const erreurs = (JJ) => JJ.erreurs.filter((e) => !/ResizeObserver|supabase\.co\/realtime|WebSocket|Service Worker registration blocked by Playwright/.test(e));

async function sesCas(nav, ICI, vue, { avecExt }) {
  const nom = `${vue}-${avecExt ? 'avec' : 'sans'}`;
  const base = B.fabriquer(); semer(base, { avecExt });
  const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
  await poser(pg, liste(SES_CAS));
  await B.demarrer(pg, ICI, 'journee');
  await pg.waitForSelector('[data-rpg-carte-num]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const t = await pg.evaluate(TETE);
  const c = t.cartes;
  J.dit(nom, 'B1 SES quatre ventes ⇒ UNE carte : la vente fraîche (N°52) — ni l’Adidas, ni la Shox, ni la jamais lue', c.length === 1 && c[0].num === '52' && /Vendue sur eBay/.test(c[0].txt) && /New Balance 550/.test(c[0].txt), JSON.stringify(c));
  J.dit(nom, 'B1 UN bouton « Masquer sur Vinted »', c[0] && c[0].geste && /^Masquer sur Vinted/.test(c[0].geste.txt), JSON.stringify(c[0] && c[0].geste));
  J.dit(nom, 'B2 ni « Fait », ni « Imprimer », ni « Retraits à jour » en tête', !t.fait && !t.imprimer && !t.ajour, JSON.stringify(t));
  const g = c[0] && c[0].geste;
  if (!avecExt) J.dit(nom, 'B3 sans extension : le bouton ouvre CETTE annonce (son lien exact, nouvel onglet)', g && g.quoi === 'ouvrir' && g.tag === 'A' && g.href === 'https://www.vinted.fr/items/7600000052' && g.cible === '_blank', JSON.stringify(g));
  // (20 déc., revue) le titre et le modèle se lisent ENTIERS (à 390 : « Vendue sur Vint… » refusé) — rien de coupé ni d'ellipse.
  const coupe = await pg.evaluate(() => [...document.querySelectorAll('.rpg-carte-vente .rpg-ligne-titre, .rpg-carte-vente .rpg-carte-sous')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent));
  J.dit(nom, 'B6 le titre et le modèle de la rangée ne sont jamais coupés', !coupe.length, JSON.stringify(coupe));
  J.dit(nom, 'B6 aucune cible < 44 px, rien ne déborde', !(await pg.evaluate(PETITS)).length && !(await pg.evaluate(DEBORDE)).length, JSON.stringify({ petits: await pg.evaluate(PETITS), deborde: await pg.evaluate(DEBORDE) }));
  await pg.screenshot({ path: path.join(SORTIE, `${nom}-1-rangee.png`) });
  if (avecExt) {
    J.dit(nom, 'B3 avec l’extension connectée au compte : le bouton FAIT le geste (pas un lien)', g && g.quoi === 'agir' && g.tag === 'BUTTON', JSON.stringify(g));
    if (g && g.quoi === 'agir') {
      await pg.locator('[data-rpg-carte-num="52"] [data-rpg-carte-geste]').click();
      await pg.waitForTimeout(500);
      const e = await pg.evaluate(() => { const x = document.querySelector('[data-rpg-carte-num="52"] [data-rpg-carte-geste]'); return x ? { quoi: x.dataset.rpgCarteGeste, txt: x.textContent.trim() } : null; });
      J.dit(nom, 'B3 le toucher ⇒ « Masquage… » (la carte part quand le registre relu le dit)', e && e.quoi === 'encours' && /Masquage/i.test(e.txt), JSON.stringify(e));
      await pg.screenshot({ path: path.join(SORTIE, `${nom}-2-encours.png`) });
      // L'extension a masqué : SON registre (`vinted_masquees_vrm`) le dit ⇒ la carte s'en va seule (sans « Fait »).
      const r = base.rows.find((x) => x.id === 'vinted_masquees_vrm');
      r.data.items['7600000052'] = { id: '7600000052', num: '52', etat: 'masquee', compte: VUID, at: Date.now() };
      await pg.waitForFunction(() => !document.querySelector('[data-rpg-carte-num="52"]'), null, { timeout: 20000 }).catch(() => {});
      const apres = await pg.evaluate(TETE);
      J.dit(nom, 'B3 registre relu « masquée » ⇒ la carte disparaît seule, rien à toucher', !apres.cartes.length && !apres.fait && !apres.ajour, JSON.stringify(apres));
      await pg.screenshot({ path: path.join(SORTIE, `${nom}-3-parti.png`) });
    }
  }
  const err = erreurs(JJ);
  J.dit(nom, 'B6 aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
  await ctx.close().catch(() => {});
}

async function feuille(nav, ICI, vue, num, colis) {
  const base = B.fabriquer(); semer(base, { avecExt: false });
  const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
  await poser(pg, liste(SES_CAS.map((x) => (x.num === '52' && num === '52' ? { ...x, prouve: false } : x))), colis);
  await B.demarrer(pg, ICI, `journee&cible=retirerpartout&num=${num}`);
  await pg.waitForSelector(`[data-rpg-feuille="${num}"]`, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const f = await pg.evaluate((n) => { const e = document.querySelector(`[data-rpg-feuille="${n}"]`); return e ? { fini: e.dataset.rpgFini, imprimer: !!document.querySelector('[data-rpg-imprimer]'), titre: (e.querySelector('.rpg-fin-titre, .rpg-titre') || {}).textContent } : null; }, num);
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-feuille-${num}.png`) });
  const err = erreurs(JJ);
  await ctx.close().catch(() => {});
  return { f, err };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES || 'ordi-sombre,tel,tel-sombre').split(',')) {
      // Un scénario qui casse (page tuée par une machine chargée…) RAPPORTE et laisse passer les suivants.
      const essai = async (nom, f) => { try { await f(); } catch (e) { J.dit(vue, `${nom} : le scénario va au bout`, false, String(e && e.message || e).slice(0, 200)); } };
      for (const avecExt of [false, true]) await essai(`ses cas ${avecExt ? 'avec' : 'sans'} extension`, () => sesCas(nav, ICI, vue, { avecExt }));
      // B4 — la feuille de l'Adidas (colis parti : pas dans les colis à expédier) et celle d'une vente à expédier (N°52 retirée).
      const colis = { banc: true, at: Date.now(), total: 1, vinted: 1, liste: [{ nom: 'New Balance 550', num: '52', jour: '', heure: '', estimee: true, retard: false }] };
      await essai('feuilles', async () => {
      const a = await feuille(nav, ICI, vue, '31', colis);
      J.dit(vue, 'B4 feuille de l’Adidas (notification) : retirée partout, AUCUN « Imprimer le bordereau » (colis parti)', a.f && a.f.fini === '1' && !a.f.imprimer && /Vendue sur eBay/.test(a.f.titre || ''), JSON.stringify(a));
      const b = await feuille(nav, ICI, vue, '52', colis);
      J.dit(vue, 'B4 feuille d’une vente À EXPÉDIER, retirée partout : « Imprimer le bordereau »', b.f && b.f.fini === '1' && b.f.imprimer, JSON.stringify(b));
      });
      // B5 — rien à proposer.
      await essai('rien à proposer', async () => {
        const base = B.fabriquer(); semer(base, { avecExt: false });
        const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
        await poser(pg, liste(SES_CAS.filter((x) => x.num !== '52')));
        await B.demarrer(pg, ICI, 'journee');
        await pg.waitForTimeout(3000);
        const t = await pg.evaluate(TETE);
        J.dit(vue, 'B5 Adidas + Shox + jamais lue ⇒ RIEN en tête de Ma journée (aucune carte, aucune place, aucun « à jour »)', !t.cartes.length && !t.place.some((p) => p.vu) && !t.fait && !t.ajour, JSON.stringify(t));
        await pg.screenshot({ path: path.join(SORTIE, `${vue}-rien.png`) });
        const err = erreurs(JJ);
        J.dit(vue, 'B6 aucune erreur de page (rien à proposer)', !err.length, err.slice(0, 3).join(' | '));
        await ctx.close().catch(() => {});
      });
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SORTIE);
  console.log('captures : ' + SORTIE);
  process.exit(ko ? 1 : 0);
})();
