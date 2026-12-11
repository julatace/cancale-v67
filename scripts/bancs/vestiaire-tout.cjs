// ════════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE : TOUT VOIR » (11 déc., ext. 5.604.0)
//  Julien : « quand je suis connecté sur Vestiaire, absolument tout voir » — le compte (pseudo, photo, infos), les messages,
//  les offres, les ventes (en cours, annulées) et leurs bordereaux, les achats. L'app ENTIÈRE (dist/, harnais du banc
//  `nouveau-vendeur`), base servie ici à la forme réelle (projections `select=`), valeurs INVENTÉES (dépôt public).
//  Il MESURE (data-* et nombres rendus, §6.4) :
//   C  Mes comptes → le compte Vestiaire : son PSEUDO, sa PHOTO (rendue, chargée), badge / articles vendus / conformité /
//      vacances, et « Tout voir » : 3 messages non lus · 2 offres · 1 vente en cours · 1 annulée · achats 1 ;
//   V  Ventes → Annulées : la vente Vestiaire annulée y est ; « En cours » : la vente à expédier, son bordereau ;
//   A  Achats → Vestiaire : l'achat inventé, avec sa photo ;
//   G  aucune erreur JS, rien ne déborde, les rangées du compte font 44 px au moins.
//  390 px tactile et 1512 px, clair et sombre. `SHOTS=dossier` : une capture par temps (à REGARDER, §6.2).
//  `LARGEURS`, `THEMES` restreignent. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9300 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const MOI = '70000001';
const PHOTO = 'https://images.vestiairecollective.com/images/resized/w=128,q=75,f=auto,/profil/70000001-banc0001.jpg';
const IMG = (n) => `https://images.vestiairecollective.com/produit/${n}-1_1.jpg`;
const eur = (valeur, cle) => ({ valeur, devise: 'EUR', cle });
const v = (id, jours, o) => ({ productId: id, date: iso(jours), dateDe: 'ventes', titre: 'Article ' + id.slice(-1), photo: IMG(id), compte: MOI, sources: ['ventes'], aExpedier: false, ...o });
const VENTES = {
  '72000011': v('72000011', 2, { etat: 'ACTION_NEEDED', statutVc: 'shipmentInProgress', aExpedier: true, sources: ['ventes', 'a-expedier'], prixVente: eur(180, 'sellerPrice'), montant: eur(150, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'ongoing' } }),
  '72000012': v('72000012', 6, { etat: 'CANCELLED', statutVc: 'shipmentComplete', prixVente: eur(90, 'sellerPrice'), montant: eur(70, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' } }),
  '72000013': v('72000013', 12, { etat: 'COMPLETED', statutVc: 'paymentComplete', prixVente: eur(120, 'sellerPrice'), montant: eur(100, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' } }),
};
const jeu = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_session', data: { capturedAt: iso(0.01), id: MOI, at: iso(0.01), comptes: { [MOI]: iso(0.01) }, source: 'page' } },
  { id: 'profils_sites', data: { vestiaire: { [MOI]: { nom: 'banc.vendeur', nomLuLe: iso(0.01), photo: { url: PHOTO, lueLe: iso(0.01) } } } } },
  { id: 'sante_sites', data: { vestiaire: { [MOI]: { at: iso(0.01), badge: 'Expert', vendus: 42, passRate: 0.96, vacances: false } } } },
  { id: 'vc_messages', data: { capturedAt: iso(0.01), compteurs: { [MOI]: { messages: 3 } }, conversations: {} } },
  { id: 'vc_offres', data: { capturedAt: iso(0.02), offres: { o1: { id: 'o1', compte: MOI, prix: 80 }, o2: { id: 'o2', compte: MOI, prix: 95 } } } },
  { id: 'vc_ventes', data: { capturedAt: iso(0.01), ventes: VENTES, lectures: { ventes: { at: iso(0.01), complet: true }, 'a-expedier': { at: iso(0.01), complet: true } } } },
  { id: 'vc_achats', data: { capturedAt: iso(0.01), moi: MOI, achats: { '90000001': { id: '90000001', productId: '90000001', nom: 'Article acheté', etat: 'COMPLETED', date: iso(4), photo: IMG('90000001') } }, lecture: { at: iso(0.01), complet: true, total: 1, lus: 1 } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), items: {}, liens: {} } },
];
// Une vignette dessinée (chaussure) pour toute image Vestiaire ; un visage pour la photo de profil.
const SVG_ART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#EDEBE7"/><path d="M14 78c10-2 22-10 30-22 4-6 12-8 18-4l10 7c8 5 18 8 30 8 6 0 8 4 8 9v6H14z" fill="#3A3A40"/><path d="M14 84h96v7H14z" fill="#FAFAFA"/></svg>';
const SVG_PROFIL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#C9D3DE"/><circle cx="60" cy="48" r="22" fill="#5B6B7D"/><path d="M20 112c6-24 22-34 40-34s34 10 40 34z" fill="#5B6B7D"/></svg>';

async function capture(pg, nom) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); }
async function ouvrir(nav, W, sombre, tab) {
  const o = await NV.ouvrir(nav, { W, sombre, base: { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab });
  await o.pg.route(/images\.vestiairecollective\.com\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: /\/profil\//.test(r.request().url()) ? SVG_PROFIL : SVG_ART }));
  // La feuille « Nouvelle vente » (la vente à expédier inventée est neuve pour l'app) : fermée, comme lui la fermerait.
  o.fermerFeuille = async () => { for (let i = 0; i < 3; i++) { const f = o.pg.locator('[role="dialog"] button[aria-label]').filter({ hasText: '' }); const x = o.pg.getByRole('button', { name: /^Fermer$/ }).first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await o.pg.waitForTimeout(400); } else break; void f; } };
  return o;
}

async function passe(nav, { W, theme }) {
  const sombre = theme === 'sombre', T = `[${W}px ${theme}]`, k = `${W}-${theme}`;
  // ── C · Mes comptes → le compte Vestiaire ───────────────────────────────
  let o = await ouvrir(nav, W, sombre, 'vintedaccounts');
  let pg = o.pg;
  const rangee = pg.locator('[data-adist-compte^="vestiaire:"], [data-aj-cle^="vestiaire"]').first();
  await rangee.waitFor({ timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1200); await o.fermerFeuille();
  const nomRangee = await rangee.innerText().catch(() => '');
  dit(/banc\.vendeur/.test(nomRangee), `${T} C · Mes comptes : la rangée Vestiaire porte le pseudo`, nomRangee);
  await capture(pg, `${k}-1-mes-comptes`);
  // La rangée d'un compte connecté porte l'interrupteur « dans les totaux » ; « Ouvrir » est son action (clic droit / balayage).
  await rangee.click({ button: 'right' }).catch(() => {});
  await pg.locator('[data-adist-compte^="vestiaire:"] [data-n-action="ouvrir"]').first().click({ timeout: 5000 }).catch(() => {});
  const carte = await pg.waitForSelector('[data-vc-compte]', { timeout: 25000 }).then(() => true).catch(() => false);
  dit(carte, `${T} C · la carte du compte Vestiaire est rendue`, carte ? '' : await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400)));
  if (carte) {
    await pg.waitForTimeout(800);
    const r = await pg.evaluate(() => {
      const c = document.querySelector('[data-vc-compte]');
      const img = c.querySelector('img');
      const lignes = Object.fromEntries([...c.querySelectorAll('[data-vct-ligne]')].map((e) => [e.getAttribute('data-vct-ligne'), e.getAttribute('data-vct-n')]));
      const hauteurs = [...c.querySelectorAll('[data-vct-ligne]')].map((e) => Math.round(e.getBoundingClientRect().height));
      return { id: c.getAttribute('data-vc-compte'), pseudo: c.getAttribute('data-vc-pseudo'), photo: c.getAttribute('data-vc-photo'), img: img ? { ok: img.complete && img.naturalWidth > 0, src: img.src } : null, texte: c.innerText.replace(/\s+/g, ' '), lignes, hauteurs };
    });
    dit(r.pseudo === '1' && /banc\.vendeur/.test(r.texte), `${T} C · le pseudo du compte`, JSON.stringify({ p: r.pseudo }));
    dit(!!r.img && r.img.ok && /profil\/70000001/.test(r.img.src), `${T} C · la photo de profil, chargée`, JSON.stringify(r.img));
    dit(/Expert/.test(r.texte) && /42/.test(r.texte) && /96\s?%/.test(r.texte), `${T} C · badge, articles vendus, conformité`, r.texte);
    dit(r.lignes.messages === '3' && r.lignes.offres === '2' && r.lignes.cours === '1' && r.lignes.annulees === '1' && r.lignes.achats === '1', `${T} C · Tout voir : 3 messages · 2 offres · 1 en cours · 1 annulée · 1 achat`, JSON.stringify(r.lignes));
    dit(r.hauteurs.length > 0 && r.hauteurs.every((h) => h >= 44), `${T} G · rangées du compte ≥ 44 px`, JSON.stringify(r.hauteurs));
    await pg.locator('[data-vc-compte]').first().scrollIntoViewIfNeeded().catch(() => {});
    await capture(pg, `${k}-2-compte-vestiaire`);
    // Les « Ventes annulées » mènent à Ventes → Annulées.
    await pg.locator('[data-vct-ligne="annulees"]').first().click().catch(() => {});
    const ann = await pg.waitForSelector('text=Article 2', { timeout: 20000 }).then(() => true).catch(() => false);
    const txt = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    dit(ann && !/Article 1\b/.test(txt), `${T} V · « Ventes annulées » ouvre Ventes → Annulées avec la vente Vestiaire annulée`, txt.slice(0, 400));
    await pg.waitForTimeout(500);
    await capture(pg, `${k}-3-ventes-annulees`);
  }
  dit(!o.journal.erreurs.length, `${T} G · aucune erreur JS (compte)`, o.journal.erreurs.join(' ¦ '));
  const deb = await pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  dit(!deb, `${T} G · rien ne déborde`);
  await o.ctx.close();

  // ── V · Ventes → En cours : la vente à expédier, son bordereau ─────────
  o = await ouvrir(nav, W, sombre, 'ventes&site=vestiaire'); pg = o.pg;
  await pg.waitForTimeout(1500); await o.fermerFeuille();
  const enCours = await pg.waitForSelector('text=Article 1', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(enCours, `${T} V · Ventes : la vente Vestiaire en cours est là`);
  await capture(pg, `${k}-4-ventes-en-cours`);
  await o.ctx.close();

  // ── A · Achats → l'achat Vestiaire ─────────────────────────────────────
  o = await ouvrir(nav, W, sombre, 'achats'); pg = o.pg;
  await pg.waitForTimeout(1500); await o.fermerFeuille();
  const a = await pg.waitForSelector('text=Article acheté', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(a, `${T} A · Achats : l'achat Vestiaire est là`, a ? '' : await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)));
  if (a) {
    const ph = await pg.evaluate(() => [...document.querySelectorAll('img')].some((i) => /produit\/90000001/.test(i.src) && i.complete && i.naturalWidth > 0));
    dit(ph, `${T} A · l'achat porte sa photo`);
    await pg.locator('text=Article acheté').first().scrollIntoViewIfNeeded().catch(() => {});
  }
  await capture(pg, `${k}-5-achats`);
  dit(!o.journal.erreurs.length, `${T} G · aucune erreur JS (ventes, achats)`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await passe(nav, { W, theme }); } catch (e) { dit(false, `[${W}px ${theme}] le banc a planté`, e && e.message); }
  }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`vestiaire-tout : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
