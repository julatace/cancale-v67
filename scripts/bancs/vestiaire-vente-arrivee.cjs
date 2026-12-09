// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA VENTE VESTIAIRE QUI ARRIVE » (9 déc., ext. 5.590.0) — docs/passation/2026-12-09-vestiaire-vente.md
//  Julien : « je veux que ça s'affiche en pop-up quand j'ouvre VRM. Pour la première fois, je veux voir l'animation de la
//  captation de la vente. Je veux le bordereau dans l'application, dans les ventes. »
//  Une vente Vestiaire INVENTÉE, à la forme mesurée de `vc_ventes` (aucune donnée réelle), est servie à l'app :
//   P  première fois : la feuille s'ouvre seule, animée (`data-va-anim="oui"`), montant « pour toi », bordereau prêt,
//      « Imprimer le bordereau » seul bouton plein, cibles ≥ 44 px, rien ne déborde ; mouvement réduit ⇒ aucune animation ;
//   M  le mémo `vrm_ventes_montrees` est écrit (la vente + `_anim`) dans la ligne synchronisée ;
//   V  « Voir la vente » ouvre SA fiche dans Ventes, avec le bordereau à imprimer ;
//   E  animation déjà vue ⇒ la feuille, sans animation ;
//   U  vente déjà montrée ⇒ rien ; vente sans preuve (frise seule) ⇒ rien.
//  390 px tactile et 1512 px, sombre (THEMES=clair,sombre pour les deux). Réglages : `BANC_PORT`, `LARGEURS`, `THEMES`, `SHOTS`.
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(25500 + Math.floor(Math.random() * 500));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre');
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; if (!bon || process.env.BAVARD) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();

const ART = '74100001';
const PHOTO = 'https://images.vestiairecollective.com/produit/banc-sac.jpg';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f4f4f5"/><path d="M60 80 Q100 30 140 80" fill="none" stroke="#3a3a40" stroke-width="8"/><rect x="45" y="80" width="110" height="85" rx="10" fill="#2a2a2f"/></svg>';
const venteVc = (o = {}) => ({
  productId: ART, ref: '', titre: 'Sac cabas en cuir grainé', etat: 'IN_PROGRESS', statutVc: 'IN_PROGRESS', compte: '9000001',
  sources: ['ventes', 'a-expedier'], etapesVc: { sellerSale: 'done', sellerShipment: 'todo' }, premiereVue: iso(0.01), date: iso(0.02),
  dateDe: 'liste', limite: new Date(now + 5 * 86400000).toISOString(), montant: { valeur: 186.4, devise: 'EUR', cle: 'sellerEarning' }, prixVente: 210,
  aExpedier: true, photo: PHOTO, transporteur: 'Vestiaire', bordereau: { id: 'vc_label_' + ART, at: iso(0.01) }, ...o,
});
const jeu = ({ memo = null, vente = venteVc() } = {}) => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, ...(memo ? { vrm_ventes_montrees: memo } : {}) } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), items: {}, liens: { [ART]: '57' } } },
  { id: 'vc_ventes', data: { forme: 2, capturedAt: iso(0.01), ventes: { [ART]: vente }, lectures: { ventes: { at: iso(0.01), complet: true }, 'a-expedier': { at: iso(0.01), complet: true } } } },
];
// Le navigateur du banc sert la photo Vestiaire (le reste du dehors reste coupé par nouveau-vendeur.cjs).
// (Une route de PAGE passe avant celle du contexte, et la dernière posée d'abord : la photo est servie juste APRÈS la coupure du dehors.)
const navAvecPhoto = (nav) => ({ newContext: async (o) => {
  const c = await nav.newContext(o);
  const newPage = c.newPage.bind(c);
  c.newPage = async () => {
    const pg = await newPage();
    const route = pg.route.bind(pg);
    pg.route = async (motif, f) => { await route(motif, f); if (motif instanceof RegExp && /localhost/.test(motif.source)) await route(/images\.vestiairecollective\.com/, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG })); };
    return pg;
  };
  return c;
} });

const feuille = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-vente-arrivee]'); if (!f) return null;
  const r = f.getBoundingClientRect();
  const pleins = [...f.querySelectorAll('button')].filter((b) => /plein|blanc/i.test(b.className));
  const cibles = [...f.querySelectorAll('button, a, [role=button]')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().height));
  const img = f.querySelector('[data-va-photo] img, img');
  return { cle: f.getAttribute('data-vente-arrivee'), anim: f.getAttribute('data-va-anim'), site: f.getAttribute('data-va-site'),
    montant: (f.querySelector('[data-va-montant]') || {}).getAttribute ? f.querySelector('[data-va-montant]').getAttribute('data-va-montant') : null,
    num: f.querySelector('[data-va-num]') ? f.querySelector('[data-va-num]').getAttribute('data-va-num') : null,
    imprimer: f.querySelector('[data-va-imprimer]') ? f.querySelector('[data-va-imprimer]').getAttribute('data-va-imprimer') : null,
    voir: !!f.querySelector('[data-va-voir]'), pleins: pleins.length, cibles, photo: !!(img && img.complete && img.naturalWidth > 0),
    deborde: r.right > innerWidth + 1 || document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, texte: f.innerText.replace(/\s+/g, ' ').slice(0, 300) };
});
const attendreFeuille = (pg, ms = 20000) => pg.waitForSelector('[data-vente-arrivee]', { timeout: ms }).then(() => true).catch(() => false);

async function premiere(nav, { W, theme }) {
  const T = `[${W}px ${theme}] P`, nomS = (x) => `va-${W}-${theme}-${x}`;
  const base = { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(navAvecPhoto(nav), { W, sombre: theme === 'sombre', base, tab: 'journee' });
  const pg = o.pg;
  const vu = await attendreFeuille(pg);
  dit(vu, `${T} · la feuille s'ouvre seule à l'ouverture de VRM`, await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)));
  if (vu) {
    await pg.waitForTimeout(500); await capture(pg, nomS('1-animation'));
    await pg.waitForTimeout(1500);
    const f = await feuille(pg);
    dit(f && f.cle === 'vestiaire:' + ART && f.site === 'vestiaire', `${T} · la vente par SON identité`, JSON.stringify(f));
    dit(f && f.anim === 'oui', `${T} · la première fois : animée`, f && f.anim);
    dit(f && f.montant === '186.4', `${T} · « pour toi » = ce que Vestiaire verse`, f && f.montant);
    dit(f && f.num === '57', `${T} · le N° relié par l'identifiant de l'article`, f && f.num);
    dit(f && f.imprimer === 'pret' && f.pleins === 1, `${T} · « Imprimer le bordereau » prêt, seul bouton plein`, JSON.stringify(f && { i: f.imprimer, p: f.pleins }));
    dit(f && f.cibles.length && f.cibles.every((h) => h >= 44), `${T} · cibles ≥ 44 px`, JSON.stringify(f && f.cibles));
    dit(f && f.photo, `${T} · la photo de l'article`);
    dit(f && !f.deborde, `${T} · rien ne déborde`);
    await capture(pg, nomS('2-fin'));
    // Mouvement réduit : aucune animation en cours.
    await pg.emulateMedia({ reducedMotion: 'reduce' });
    const anims = await pg.evaluate(() => [...document.querySelectorAll('[data-vente-arrivee] *')].map((e) => getComputedStyle(e).animationName).filter((n) => n && n !== 'none'));
    dit(!anims.length, `${T} · mouvement réduit ⇒ aucune animation`, anims.join(','));
    await pg.emulateMedia({ reducedMotion: 'no-preference' });
    // Le mémo, écrit dans la ligne synchronisée.
    await pg.waitForTimeout(3500);
    const memo = ((base.lignes.find((x) => x.id === 'main') || {}).data || {}).vrm_ventes_montrees || null;
    dit(memo && Number(memo['vestiaire:' + ART]) > 0 && Number(memo._anim) > 0, `M ${T} · mémo écrit (vente + animation vue)`, JSON.stringify(memo));
    // « Voir la vente » ⇒ SA fiche, bordereau à imprimer.
    await pg.locator('[data-va-voir]').first().click().catch(() => {});
    const fiche = await pg.waitForSelector('[data-toutes-bordereau]', { timeout: 12000 }).then(() => true).catch(() => false);
    dit(fiche, `V ${T} · « Voir la vente » ouvre sa fiche avec le bordereau`, await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)));
    if (fiche) {
      const d = await pg.evaluate(() => ({ vendue: !!document.querySelector('[data-toutes-vendue-le]'), envoi: (document.querySelector('[data-toutes-envoi]') || {}).innerText || '',
        btn: !!document.querySelector('[data-toutes-bordereau] button'), deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
      dit(d.vendue && d.envoi && d.btn && !d.deborde, `V ${T} · fiche : vendue le, envoi, bordereau imprimable, rien ne déborde`, JSON.stringify(d));
      await pg.waitForTimeout(400); await capture(pg, nomS('3-fiche'));
    }
  }
  dit(!o.journal.erreurs.length, `${T} · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

async function ensuite(nav, { W, theme }, cas) {
  const T = `[${W}px ${theme}] ${cas}`;
  const memo = cas === 'E' ? { _anim: now - 86400000, 'vestiaire:1': now - 86400000 } : cas === 'U' ? { _anim: now - 86400000, ['vestiaire:' + ART]: now - 3600000 } : null;
  const vente = cas === 'S' ? venteVc({ sources: ['suivi'] }) : venteVc();
  const o = await NV.ouvrir(navAvecPhoto(nav), { W, sombre: theme === 'sombre', base: { lignes: jeu({ memo, vente }), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'journee' });
  const pg = o.pg;
  if (cas === 'E') {
    const vu = await attendreFeuille(pg);
    const f = vu ? await feuille(pg) : null;
    dit(f && f.anim === 'non', `${T} · animation déjà vue ⇒ la feuille, sans animation`, JSON.stringify(f));
    await pg.waitForTimeout(600); await capture(pg, `va-${W}-${theme}-4-sans-animation`);
  } else {
    await pg.waitForTimeout(9000);
    const n = await pg.locator('[data-vente-arrivee]').count();
    dit(n === 0, `${T} · ${cas === 'U' ? 'vente déjà montrée' : 'vente sans preuve (frise seule)'} ⇒ aucune feuille`);
  }
  dit(!o.journal.erreurs.length, `${T} · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await premiere(nav, { W, theme }); } catch (e) { dit(false, `[${W}px ${theme}] P · le banc a planté`, e && e.message); }
    for (const cas of (W === LARGEURS[0] ? ['E', 'U', 'S'] : ['E'])) {
      try { await ensuite(nav, { W, theme }, cas); } catch (e) { dit(false, `[${W}px ${theme}] ${cas} · le banc a planté`, e && e.message); }
    }
  }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`vestiaire-vente-arrivee : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
