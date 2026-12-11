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
//   F  (11 déc., vestiaire-finitions — relecture des captures par le coordinateur) les FINITIONS d'Achats et de Ventes, mesurées
//      sur les données Vestiaire ET sur des données Vinted seulement (le jeu du banc `nouveau-vendeur`) :
//      F1 aucune pilule de site tranchée net (entière, ou la rangée dit qu'elle défile : `data-fsc-deborde`) ; toutes à la même
//         hauteur ; F2 défilé jusqu'en bas : la rangée des sites ne passe pas sous la barre du titre, l'en-tête de la liste
//         (Filtres) ne dépasse pas de dessous elle ; F3 « Tes meilleures sources » au bord des autres blocs, son texte dans sa
//         surface, et jamais « ouvre Achats » sur Achats ; F4 la fin de l'écran défile au-dessus de la ligne flottante « en cours
//         de lecture » ; F5 « Achats hors plateforme » jamais coupé ; F6 Ventes → Annulées : pas de « Litiges et retours », et
//         « Tous les sites N » = le nombre de la case (la même règle qu'Achats : le nombre de la liste montrée).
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


// ── F · les finitions (mesurées, jamais un libellé) ──────────────────────────────────────────────────────────────────────
const mesurePuces = (pg, ecran) => pg.evaluate((ecran) => {
  const f = document.querySelector(`[data-fsc="${ecran}"]`) || document.querySelector('[data-fsc]');
  if (!f || !f.getClientRects().length) return null;
  const d = f.querySelector('.n-fsc-defile'); const dr = d.getBoundingClientRect();
  const puces = [...f.querySelectorAll('.n-ad-puce')].map((p) => { const r = p.getBoundingClientRect(); return { t: (p.getAttribute('aria-label') || p.textContent).trim().slice(0, 30), g: r.left, dr: r.right, c: r.top + r.height / 2, dansDefile: d.contains(p) }; });
  const tranchees = puces.filter((p) => p.dansDefile && p.g < dr.right - 1 && p.dr > dr.right + 1).map((p) => p.t);
  const centres = puces.map((p) => p.c);
  return { tranchees, fondu: f.getAttribute('data-fsc-deborde') === 'milieu', ecartCentres: Math.max(...centres) - Math.min(...centres), options: f.getAttribute('data-fsc-options') || '' };
}, ecran);
const verifPuces = (T, quoi, m) => {
  if (!m) { dit(false, `${T} F1 · ${quoi} : la rangée des sites est là`); return; }
  dit(!m.tranchees.length || m.fondu, `${T} F1 · ${quoi} : aucune pilule de site tranchée net (entière, ou un fondu dit que la rangée défile)`, JSON.stringify(m));
  dit(m.ecartCentres <= 1.5, `${T} F1 · ${quoi} : les pilules sont alignées (même milieu)`, JSON.stringify(m));
};
async function finitionsAchats(pg, T) {
  await pg.waitForTimeout(800);
  verifPuces(T, 'Achats', await mesurePuces(pg, 'achats'));
  const r = await pg.evaluate(async () => {
    const out = {};
    const main = document.querySelector('.vrm-main');
    // F5 « Achats hors plateforme » entier
    const ent = document.querySelector('[data-achats-hors-entete]');
    const nom = ent ? [...ent.querySelectorAll('span')].find((x) => !x.children.length && /plateforme|platform|piattaforma|plataforma|Plattform/i.test(x.textContent)) : null;
    out.hors = nom ? { coupe: nom.scrollWidth > nom.clientWidth + 1 || getComputedStyle(nom).textOverflow === 'ellipsis' && nom.scrollWidth > nom.clientWidth, t: nom.textContent } : null;
    // F3 « Tes meilleures sources »
    const carte = document.querySelector('.vrm-achats-sources [data-stats-carte="meilleures-sources"]');
    const blocHors = document.querySelector('[data-achats-hors]');
    if (carte && carte.getClientRects().length) {
      const cr = carte.getBoundingClientRect(); const corps = carte.querySelector('.n-carte-corps'); const kr = corps ? corps.getBoundingClientRect() : cr;
      const titres = [...carte.querySelectorAll('.n-rangee-titre, .n-rangee-sous-texte, .vrm-ms-chiffre')].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect());
      out.sources = { gauche: Math.round(cr.left), horsGauche: blocHors && blocHors.getClientRects().length ? Math.round(blocHors.getBoundingClientRect().left) : null,
        texteDedans: titres.every((t) => t.left >= kr.left + 12 && t.right <= kr.right - 8), passu: (carte.querySelector('[data-ms-passu]') || {}).getAttribute ? carte.querySelector('[data-ms-passu]').getAttribute('data-ms-passu') : '',
        etat: (carte.querySelector('[data-ms-etat]') || { getAttribute: () => '' }).getAttribute('data-ms-etat') };
    }
    // F2 / F4 : défiler jusqu'en bas
    main.scrollTop = 1e6; await new Promise((ok) => setTimeout(ok, 700)); main.scrollTop = 1e6; await new Promise((ok) => setTimeout(ok, 400));
    const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0);
    const fsc = document.querySelector('.n-fsc-colle'); const tt = document.querySelector('.n-tt-colle');
    const R = (e) => (e && e.getClientRects().length ? e.getBoundingClientRect() : null);
    const th = R(tete), fr = R(fsc);
    // l'en-tête de la liste : le haut de son CONTENU visible (à l'ordinateur, sa boîte garde une marge transparente sous la rangée des sites)
    let tr2 = null; if (tt && tt.getClientRects().length) { const b = tt.getBoundingClientRect(); let haut = Infinity; for (const e of tt.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.width > 0 && ((e.textContent || '').trim() || e.tagName === 'svg' || e.tagName === 'INPUT')) haut = Math.min(haut, r.top); } tr2 = { top: haut === Infinity ? b.top : haut, bottom: b.bottom }; }
    out.colle = { tete: th && Math.round(th.bottom), fsc: fr && [Math.round(fr.top), Math.round(fr.bottom)], tt: tr2 && [Math.round(tr2.top), Math.round(tr2.bottom)] };
    out.sousTete = !!(th && fr && fr.top < th.bottom - 1 && fr.bottom > th.bottom);
    out.ttDessous = !!(fr && tr2 && tr2.top < fr.bottom - 2 && tr2.bottom > fr.bottom + 2);
    const ban = document.querySelector('[data-etat-lecture-flottante]'); const br = R(ban);
    if (br && getComputedStyle(ban).display !== 'none') {
      const mr = main.getBoundingClientRect(); let bas = 0;
      for (const e of main.querySelectorAll('*')) { if (ban.contains(e) || e.closest('[data-etat-lecture], .n-fsc-colle, .n-tt-colle, [data-n-tete], nav')) continue; if ((e.textContent || '').trim() || e.tagName === 'IMG') { const r = e.getBoundingClientRect(); /* la CARTE entière (pas seulement son texte) : une rangée à moitié sous la ligne est déjà couverte */ if (r.height > 0 && r.height < 300 && r.top < mr.bottom && r.bottom > mr.top && getComputedStyle(e).visibility !== 'hidden') bas = Math.max(bas, r.bottom); } }
      out.bandeau = { haut: Math.round(br.top), basContenu: Math.round(bas) };
    }
    return out;
  });
  dit(!r.hors || !r.hors.coupe, `${T} F5 · « Achats hors plateforme » se lit en entier`, JSON.stringify(r.hors));
  if (r.sources) {
    if (W_COURANT < 760) dit(r.sources.horsGauche == null || Math.abs(r.sources.gauche - r.sources.horsGauche) <= 1, `${T} F3 · « Tes meilleures sources » au bord des autres blocs`, JSON.stringify(r.sources));
    dit(r.sources.texteDedans, `${T} F3 · son texte reste dans sa surface (jamais collé au bord)`, JSON.stringify(r.sources));
    dit(r.sources.etat !== 'passu' || (r.sources.passu && r.sources.passu !== 'ouvrir'), `${T} F3 · sur Achats, jamais « ouvre Achats » : la vraie raison`, JSON.stringify(r.sources));
  }
  dit(!r.sousTete, `${T} F2 · défilé : la rangée des sites ne passe pas sous la barre du titre`, JSON.stringify(r.colle));
  dit(!r.ttDessous, `${T} F2 · défilé : l'en-tête de la liste ne dépasse pas de dessous la rangée des sites`, JSON.stringify(r.colle));
  if (r.bandeau) dit(r.bandeau.basContenu <= r.bandeau.haut + 1, `${T} F4 · tout en bas, la dernière rangée défile AU-DESSUS de la ligne « en cours de lecture »`, JSON.stringify(r.bandeau));
}
async function finitionsVentes(pg, T) {
  const cas = pg.locator('[data-colis-onglet-choix="annulees"]').first();
  await cas.click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1200);
  verifPuces(T, 'Ventes · Annulées', await mesurePuces(pg, 'ventes'));
  const r = await pg.evaluate(() => {
    const lit = [...document.querySelectorAll('[data-entree-litiges]')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0).length;
    const c = document.querySelector('[data-colis-onglet-choix="annulees"]');
    const f = document.querySelector('[data-fsc="ventes"]');
    const t = f ? /(?:^|\|)toutes:(\d*)/.exec(f.getAttribute('data-fsc-options') || '') : null;
    return { lit, caseN: c ? c.getAttribute('data-colis-onglet-n') : null, toutes: t ? t[1] : null, f: !!f };
  });
  dit(!r.lit, `${T} F6 · Ventes → Annulées : pas de « Litiges et retours »`, JSON.stringify(r));
  if (r.f && r.toutes !== '' && r.caseN != null) dit(r.toutes === r.caseN, `${T} F6 · « Tous les sites N » = le nombre de la case Annulées (la liste montrée)`, JSON.stringify(r));
}
let W_COURANT = 390;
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
  W_COURANT = W;
  await finitionsAchats(pg, T + ' [Vestiaire]');
  await capture(pg, `${k}-5b-achats-bas`);
  dit(!o.journal.erreurs.length, `${T} G · aucune erreur JS (ventes, achats)`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  o = await ouvrir(nav, W, sombre, 'ventes'); pg = o.pg;
  await pg.waitForSelector('text=Nouvelle vente', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600); await o.fermerFeuille();
  await finitionsVentes(pg, T + ' [Vestiaire]');
  await capture(pg, `${k}-3b-ventes-annulees-finitions`);
  await o.ctx.close();
  // Les mêmes finitions sur des données Vinted SEULEMENT (le jeu du banc nouveau-vendeur) : rien ne doit régresser hors Vestiaire.
  for (const [tab, f] of [['achats', finitionsAchats], ['ventes', finitionsVentes]]) {
    const ov = await NV.ouvrir(nav, { W, sombre, base: { lignes: JSON.parse(JSON.stringify(NV.JEU_LIGNES)), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab });
    await ov.pg.waitForTimeout(2500);
    for (let i = 0; i < 3; i++) { const x = ov.pg.locator('.n-feuille-couche .n-feuille-croix').first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await ov.pg.waitForTimeout(400); } else break; }
    await f(ov.pg, T + ' [Vinted seul]');
    await capture(ov.pg, `${k}-9-vinted-seul-${tab}`);
    dit(!ov.journal.erreurs.length, `${T} [Vinted seul] G · aucune erreur JS (${tab})`, ov.journal.erreurs.join(' ¦ '));
    await ov.ctx.close();
  }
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
