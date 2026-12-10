// ════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES LUES DANS LES E-MAILS » (10 déc., lot ventes-email-plateformes)
//  Julien : « J'ai une vente sur Vestiaire Collective. Je n'ai pas encore chargé l'extension dessus, mais je veux déjà
//  que tu puisses lire le mail de la vente. […] Fais pareil pour Leboncoin, pareil pour eBay. »
//  Des lignes INVENTÉES à la forme rangée par le serveur (api/email-inbound.js) : une vente Vestiaire connue par e-mail
//  seulement (`vc_ventes`, sources ['email']), une vente Leboncoin et une eBay sûres (`vente_email_*`), une eBay
//  « à confirmer », une Leboncoin déjà capturée par l'extension (même n° : ne doit PAS paraître deux fois).
//   G  Ventes → À envoyer : le groupe « Reçues par e-mail » en tête, une rangée par vente (logo du site, montant ou « — »),
//      « À confirmer · hors des totaux », la phrase du geste UNE fois, la vente capturée absente du groupe ;
//   R  la vente Vestiaire dans la liste « À envoyer », « Reçue par e-mail » sur sa rangée ;
//   P  pires cas : titre très long, montant à 6 chiffres — rien ne déborde ; cibles ≥ 44 px ;
//   J  Aujourd'hui s'ouvre sans erreur (VENDU compte les sûres) ;
//   S  rien ne bouge : la place du groupe ne saute pas une fois posé (deux relevés à 1,5 s d'écart).
//  390 px tactile et 1512 px, sombre et clair (`THEMES`, `LARGEURS`), captures dans `SHOTS`. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(26000 + Math.floor(Math.random() * 500));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; if (!bon || process.env.BAVARD) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom, plein = false) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }).catch(() => {}); };
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const eur = (v) => ({ valeur: v, devise: 'EUR' });
const limite = (j) => new Date(now + j * 86400000).toISOString();

const ART = '74200001';
const venteVc = { productId: ART, ref: '', etat: '', date: iso(0.05), montant: { valeur: 120, devise: 'EUR', cle: 'vousGagnez' }, limite: limite(6), suivi: '', transporteur: '',
  titre: 'Longchamp Sac Le Pliage noir', photo: '', etiquette: null, aExpedier: true, sources: ['email'], premiereVue: iso(0.05), compte: '', emailLe: iso(0.05) };
const ve = (o) => ({ id: `vente_email_${o.site}_${o.cle}`, data: { site: o.site, commande: o.commande || '', annonce: o.annonce || '', titre: o.titre || '', limite: o.limite || '',
  montant: o.montant || { net: null, prix: null, total: null }, issue: o.issue || 'sure', evenements: { vente: iso(o.j || 0.1) }, messages: ['<banc@vep>'], premierAt: iso(o.j || 0.1), vente: true, venduLe: iso(o.j || 0.1) } });
const LIGNES = (pire) => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vrm_ventes_montrees: { _anim: now - 86400000, ['vestiaire:' + ART]: now - 3600000 } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), items: {}, liens: {} } },
  { id: 'vc_ventes', data: { forme: 2, ventes: { [ART]: venteVc }, lectures: {} } },
  { id: 'lbc_accounts', data: { accounts: { lbcA: { id: 'lbcA', name: 'Ma boutique', sessionAt: iso(1) } } } },
  { id: 'lbc_listings', data: { items: {} } },
  // Une vente Leboncoin DÉJÀ capturée par l'extension (n° 2600999999) : son e-mail ne doit jamais la doubler.
  { id: 'lbc_ventes', data: { ventes: { '2600999999': { txId: '2600999999', itemId: '2780000001', isSeller: true, title: 'Asics Gel-1130 argent T42', price: 7000, dateVente: iso(0.3), stepStatus: 'validation', at: iso(0.2) } } } },
  ve({ site: 'leboncoin', cle: 'c2600123456', commande: '2600123456', annonce: '2789012345', titre: pire ? 'New Balance 550 blanche et verte édition limitée collaboration très longue taille 41 boîte d’origine' : 'New Balance 550 blanche 41', montant: { net: null, prix: eur(pire ? 123456 : 65), total: null }, limite: limite(4), j: 0.2 }),
  ve({ site: 'leboncoin', cle: 'c2600999999', commande: '2600999999', titre: 'Asics Gel-1130 argent T42', montant: { net: null, prix: eur(70), total: null }, j: 0.3 }),
  ve({ site: 'ebay', cle: 'c12_34567_89012', commande: '12-34567-89012', annonce: '254433221100', titre: 'Nike Air Max 90 blanche 42', montant: { net: null, prix: eur(89), total: null }, limite: limite(3), j: 0.15 }),
  ve({ site: 'ebay', cle: 'mabc123', titre: '', issue: 'probable', montant: { net: null, prix: null, total: null }, j: 0.4 }),
];

const etat = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-ventes-email-sites]');
  const vis = (e) => !!e && e.getClientRects().length > 0;
  const lignes = g ? [...g.querySelectorAll('[data-vem-ligne]')] : [];
  const r = g ? g.getBoundingClientRect() : null;
  return {
    n: g ? Number(g.getAttribute('data-ventes-email-sites')) : 0, visible: vis(g),
    lignes: lignes.map((l) => ({ site: l.getAttribute('data-vem-ligne'), issue: l.getAttribute('data-vem-issue'), texte: l.innerText.replace(/\s+/g, ' ').slice(0, 160), logo: !!l.querySelector('.n-logo-site'),
      h: Math.round((l.querySelector('button, .n-v3-ligne-corps') || l).getBoundingClientRect().height), droite: Math.round(l.getBoundingClientRect().right) })),
    geste: (g && g.querySelector('[data-vem-geste]') || {}).innerText || '',
    gesteFois: g ? (g.innerText.match(/avec l’extension|with the extension/g) || []).length : 0,
    vcRang: (() => { const x = document.querySelector('[data-vn-par-email]'); return x && vis(x) ? x.innerText : ''; })(),
    top: r ? Math.round(r.top + scrollY) : null,
    deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    largeur: innerWidth,
  };
});

async function un(nav, { W, theme, pire }) {
  const T = `[${W}px ${theme}${pire ? ' pire' : ''}]`, nom = (x) => `${W}-${theme}-${x}${pire ? '-pire' : ''}`;
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(pire), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'ventes' });
  const pg = o.pg;
  const vu = await pg.waitForSelector('[data-ventes-email-sites]', { timeout: 25000 }).then(() => true).catch(() => false);
  dit(vu, `G ${T} · le groupe « Reçues par e-mail » paraît dans Ventes`, await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)));
  if (vu) {
    await pg.waitForTimeout(1200);
    const a = await etat(pg);
    await pg.waitForTimeout(1500);
    const b = await etat(pg);
    dit(a.n === 3 && a.lignes.length === 3, `G ${T} · trois ventes : Leboncoin, eBay sûres et une eBay à confirmer — la Leboncoin capturée n'y est pas`, JSON.stringify(a.lignes.map((x) => [x.site, x.issue, x.texte])));
    dit(a.lignes.every((x) => x.logo), `G ${T} · chaque rangée porte le logo de SON site`);
    dit(a.lignes.some((x) => x.issue === 'probable' && /confirmer|confirm/i.test(x.texte) && /—/.test(x.texte)), `G ${T} · « à confirmer · hors des totaux », montant pas lu ⇒ « — »`, JSON.stringify(a.lignes));
    dit(a.gesteFois === 1 && /Leboncoin/.test(a.geste) && /eBay/.test(a.geste), `G ${T} · la phrase du geste, une fois, nomme les sites`, a.geste);
    dit(a.lignes.every((x) => x.h >= 44), `P ${T} · cibles ≥ 44 px`, JSON.stringify(a.lignes.map((x) => x.h)));
    dit(!a.deborde && a.lignes.every((x) => x.droite <= a.largeur + 1), `P ${T} · rien ne déborde`, JSON.stringify({ d: a.deborde, l: a.lignes.map((x) => x.droite) }));
    dit(a.top === b.top, `S ${T} · le groupe ne bouge plus une fois posé`, JSON.stringify([a.top, b.top]));
    if (W < 800) dit(/e-mail/i.test(a.vcRang), `R ${T} · la vente Vestiaire dans À envoyer : « Reçue par e-mail » sur sa rangée`, a.vcRang);
    if (pire) dit(a.lignes.some((x) => /123\s?456/.test(x.texte)), `P ${T} · montant à 6 chiffres écrit entier`, JSON.stringify(a.lignes.map((x) => x.texte)));
    await capture(pg, nom('ventes'));
    if (W < 800) await capture(pg, nom('ventes-page'), true);
  }
  dit(!o.journal.erreurs.length, `${T} · Ventes : aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  if (pire) return;
  // Aujourd'hui (VENDU compte les ventes sûres reçues par e-mail).
  const j = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(false), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'journee' });
  await j.pg.waitForTimeout(9000);
  await capture(j.pg, nom('aujourdhui'));
  dit(!j.journal.erreurs.length, `J ${T} · Aujourd'hui : aucune erreur JS`, j.journal.erreurs.join(' ¦ '));
  await j.ctx.close();
}

(async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await un(nav, { W, theme, pire: false }); } catch (e) { dit(false, `[${W}px ${theme}] le banc a planté`, e && e.stack); }
  }
  try { await un(nav, { W: LARGEURS[0], theme: THEMES[0], pire: true }); } catch (e) { dit(false, 'pire cas : le banc a planté', e && e.stack); }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`ventes-email-sites : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
