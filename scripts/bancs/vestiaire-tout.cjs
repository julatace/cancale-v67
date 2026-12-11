// ════════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE : TOUT VOIR » (11 déc., ext. 5.608.0)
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
  '72000011': v('72000011', 2, { etat: 'ACTION_NEEDED', statutVc: 'shipmentInProgress', aExpedier: true, sources: ['ventes', 'a-expedier'], transporteur: 'Chronopost', suivi: 'XW000000001FR', etiquette: true, bordereau: { id: 'vc_label_72000011', at: iso(0.05) }, prixVente: eur(180, 'sellerPrice'), montant: eur(150, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'ongoing' } }),
  '72000012': v('72000012', 6, { etat: 'CANCELLED', statutVc: 'shipmentComplete', prixVente: eur(90, 'sellerPrice'), montant: eur(70, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' } }),
  '72000013': v('72000013', 12, { etat: 'COMPLETED', statutVc: 'paymentComplete', prixVente: eur(120, 'sellerPrice'), montant: eur(100, 'sellerEarning'), etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' } }),
};
// Un bordereau PDF INVENTÉ (pdf-lib), à la forme de `vc_label_{produit}` ({ b64, at }).
let PDF = '';
async function pdfInvente() {
  const { PDFDocument, StandardFonts } = require(path.join(__dirname, '..', '..', 'node_modules', 'pdf-lib'));
  const d = await PDFDocument.create(); const p = d.addPage([595.28, 841.89]); const f = await d.embedFont(StandardFonts.Helvetica);
  p.drawText('CHRONOPOST ETIQUETTE INVENTEE', { x: 20, y: 800, size: 10, font: f });
  return Buffer.from(await d.save()).toString('base64');
}
const jeu = () => [
  { id: 'vc_label_72000011', data: { b64: PDF, at: iso(0.05) } },
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_session', data: { capturedAt: iso(0.01), id: MOI, at: iso(0.01), comptes: { [MOI]: iso(0.01) }, source: 'page' } },
  { id: 'profils_sites', data: { vestiaire: { [MOI]: { nom: 'banc.vendeur', nomLuLe: iso(0.01), photo: { url: PHOTO, lueLe: iso(0.01) } } } } },
  { id: 'sante_sites', data: { vestiaire: { [MOI]: { at: iso(0.01), badge: 'Expert', vendus: 42, passRate: 0.96, vacances: false } } } },
  { id: 'vc_messages', data: { capturedAt: iso(0.01), compteurs: { [MOI]: { messages: 3 } }, conversations: {
    '33334444-72000013': { productId: '72000013', ref: '', nonLu: true, date: iso(0.1), apercu: 'Toujours disponible ?', apercuDeMoi: false, compte: MOI, titre: 'Article 3', photo: IMG('72000013'), source: 'notifications' },
    '55556666-72000014': { productId: '72000014', ref: '', nonLu: false, date: iso(0.5), apercu: 'Vous faites un prix ?', apercuDeMoi: false, compte: MOI, titre: 'Article 4', photo: IMG('72000014'), source: 'notifications' },
  } } },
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
  o.fermerFeuille = async () => { for (let i = 0; i < 3; i++) { const x = o.pg.locator('[data-vente-arrivee] .n-feuille-croix, .n-feuille-couche .n-feuille-croix').first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await o.pg.waitForTimeout(500); } else break; } };
  return o;
}

async function passe(nav, { W, theme }) {
  const sombre = theme === 'sombre', T = `[${W}px ${theme}]`, k = `${W}-${theme}`;
  // ── C · Mes comptes → le compte Vestiaire ───────────────────────────────
  let o = await ouvrir(nav, W, sombre, 'vintedaccounts');
  let pg = o.pg;
  const rangee = pg.locator('[data-adist-compte^="vestiaire:"], [data-aj-cle^="vestiaire"]').first();
  await rangee.waitFor({ timeout: 25000 }).catch(() => {});
  await pg.waitForSelector('text=Nouvelle vente', { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(600); await o.fermerFeuille();
  const nomRangee = await rangee.innerText().catch(() => '');
  dit(/banc\.vendeur/.test(nomRangee), `${T} C · Mes comptes : la rangée Vestiaire porte le pseudo`, nomRangee);
  await pg.waitForTimeout(700); await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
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
    // Une seule fois l'identité, un seul chemin par information, un retour jamais coupé (relecture du 11 déc.).
    const u = await pg.evaluate(() => {
      const page = document.querySelector('[data-adist-page-compte^="vestiaire:"]') || document.body;
      const lib = [...document.querySelectorAll('.n-barre-retour-libelle')].find((e) => e.getClientRects().length);
      return {
        identites: page.querySelectorAll('.n-v4-av, .vrm-cl-avatar').length,
        reglagesAnciens: page.querySelectorAll('[data-adist-reglages]').length,
        ceCompte: page.querySelectorAll('[data-adist-vue], .n-adist-segment').length,
        totaux: !!page.querySelector('[data-vct-reglages] [data-compte-totaux="vestiaire:70000001"]'),
        ouvrir: (() => { const e = page.querySelector('[data-vct-ouvrir]'); return e ? Math.round(e.getBoundingClientRect().height) : 0; })(),
        annonces: !!page.querySelector('[data-vct-ligne="annonces"]'),
        retour: lib ? { t: lib.textContent, coupe: lib.scrollWidth > lib.clientWidth + 1 } : null,
      };
    });
    dit(u.identites === 1 && u.reglagesAnciens === 0, `${T} C · pseudo et photo une seule fois (plus de carte d'identité dans Réglages du compte)`, JSON.stringify(u));
    dit(u.totaux && u.ouvrir >= 44, `${T} C · Réglages du compte : « Dans les totaux » et « Ouvrir sur Vestiaire » en rangées`, JSON.stringify(u));
    dit(u.ceCompte === 0 && u.annonces, `${T} C · un seul chemin par information (pas de « Ce compte » Messages/Annonces ; Annonces dans Tout voir)`, JSON.stringify(u));
    dit(!!u.retour && u.retour.t === 'Comptes' && !u.retour.coupe, `${T} C · le retour dit « Comptes », jamais coupé`, JSON.stringify(u.retour));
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
  // La feuille « Nouvelle vente » de la vente Vestiaire : son bordereau prêt (« Imprimer le bordereau » actif).
  const feuille = await pg.waitForSelector('text=Nouvelle vente', { timeout: 15000 }).then(() => true).catch(() => false);
  if (feuille) {
    await pg.waitForTimeout(900);
    const imp = await pg.getByRole('button', { name: /Imprimer le bordereau/ }).first().isEnabled().catch(() => false);
    dit(imp, `${T} V · la feuille « Nouvelle vente » Vestiaire : « Imprimer le bordereau » actif`);
    await capture(pg, `${k}-4a-nouvelle-vente-bordereau`);
  }
  await o.fermerFeuille();
  const enCours = await pg.waitForSelector('text=Article 1', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(enCours, `${T} V · Ventes : la vente Vestiaire en cours est là`);
  const sans = await pg.evaluate(() => /Sans bordereau/.test(document.body.innerText));
  dit(enCours && !sans, `${T} V · son bordereau est là (jamais « Sans bordereau »)`);
  await capture(pg, `${k}-4-ventes-en-cours`);
  await o.ctx.close();

  // ── M · Messages : les conversations Vestiaire, sous le pseudo du compte ──
  o = await ouvrir(nav, W, sombre, 'messages'); pg = o.pg;
  await pg.waitForSelector('text=Nouvelle vente', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600); await o.fermerFeuille();
  const m = await pg.waitForSelector('text=Toujours disponible ?', { timeout: 20000 }).then(() => true).catch(() => false);
  const mt = await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  dit(m, `${T} M · Messages : la conversation Vestiaire est là`, m ? '' : mt.slice(0, 300));
  dit(/Vestiaire · banc\.vendeur/.test(mt), `${T} M · sous le pseudo du compte (« Vestiaire · banc.vendeur »)`, mt.slice(0, 300));
  await capture(pg, `${k}-6-messages`);
  await o.ctx.close();

  // ── A · Achats → l'achat Vestiaire ─────────────────────────────────────
  o = await ouvrir(nav, W, sombre, 'achats'); pg = o.pg;
  await pg.waitForSelector('text=Nouvelle vente', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600); await o.fermerFeuille();
  const a = await pg.waitForSelector('text=Article acheté', { timeout: 20000 }).then(() => true).catch(() => false);
  dit(a, `${T} A · Achats : l'achat Vestiaire est là`, a ? '' : await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)));
  if (a) {
    const ph = await pg.evaluate(() => [...document.querySelectorAll('img')].some((i) => /produit\/90000001/.test(i.src) && i.complete && i.naturalWidth > 0));
    dit(ph, `${T} A · l'achat porte sa photo`);
    const code = await pg.evaluate(() => /\b(COMPLETED|CANCELLED|IN_PROGRESS)\b/.test(document.body.innerText));
    dit(!code, `${T} A · l'état de l'achat est un mot, jamais le code de Vestiaire`);
    await o.fermerFeuille();
    await pg.locator('text=Article acheté').first().evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
    await pg.waitForTimeout(500);
  }
  await capture(pg, `${k}-5-achats`);
  dit(!o.journal.erreurs.length, `${T} G · aucune erreur JS (ventes, achats)`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  PDF = await pdfInvente();
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await passe(nav, { W, theme }); } catch (e) { dit(false, `[${W}px ${theme}] le banc a planté`, e && e.message); }
  }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`vestiaire-tout : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
