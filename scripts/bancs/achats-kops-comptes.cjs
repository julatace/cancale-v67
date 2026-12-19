require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  KOPS ET V-TOOLS DANS L'APP : ACHATS ET MESSAGES, COMPTE PAR COMPTE (18 déc. 2026, lot kops-capte)
//  Julien : « dans les achats, je veux un endroit avec les comptes COPS, comme pour les comptes Vinted. Et quand tu
//  sélectionnes COPS, tu peux sélectionner tous les comptes qu'il y a connectés dessus. » L'extension ne fait que capter.
//  Base INVENTÉE (dépôt public) : 3 achats Vinted du vendeur, 3 achats lus sur Kops (2 comptes d'achat), 1 sur V-Tools ;
//  conversations Kops et V-Tools. Mesures RENDUES (data-*), 390 sombre et 1512 sombre :
//    K1 la rangée de sites d'Achats offre « Kops » et « V-Tools », chacune avec SON nombre ;
//    K2 Kops touché ⇒ la liste ne montre QUE les achats lus sur Kops ;
//    K3 « Comptes » ouvert ⇒ seuls les comptes Kops sont offerts ; un compte choisi ⇒ seulement SES achats ;
//    K4 Messages : un groupe Kops, un groupe V-Tools, chacun avec ses comptes à choisir (plusieurs à la fois).
//  `SHOTS=` les captures.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-kops-comptes');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, J = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
// Comptes d'achat INVENTÉS (aucun pseudo réel).
const KC = [{ pseudo: 'achat_lea', id: '900000101' }, { pseudo: 'achat_tom', id: '900000102' }];
const VC = [{ pseudo: 'vt_sam', id: '900000201' }];
const AK = [
  { tx: '7100000001', items: ['71000011'], titre: 'Nike Dunk Low Panda 42', compte: 'achat_lea', prixC: 6500, totalC: 7020, statutCode: 300, j: 1 },
  { tx: '7100000002', items: ['71000012'], titre: 'Adidas Samba OG 41', compte: 'achat_lea', prixC: 5200, totalC: 5690, statutCode: 300, j: 3 },
  { tx: '7100000003', items: ['71000013'], titre: 'New Balance 550 43', compte: 'achat_tom', prixC: 4800, totalC: 5300, statutCode: 300, j: 2 },
];
const AV = [{ tx: '7200000001', items: ['72000011'], titre: 'Asics Gel-Kayano 14 44', compte: 'vt_sam', prixC: 7000, totalC: 7600, statutCode: 300, j: 2 }];
const KOPS = new Set(AK.map((a) => a.tx)), VT = new Set(AV.map((a) => a.tx));
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  const tiers = (code, achats, comptes, n) => b.rows.push({ id: `harvest_${UID}_achats_tiers_${code}`, data: { type: 'achats_tiers', outil: code, v: 1, capturedAt: iso(-H), n,
    nComptes: comptes.length, achats: Object.fromEntries(achats.map((a) => ['tx:' + a.tx, { ...a, commandee: iso(-a.j * J), photo: photo(a.tx), devise: 'EUR' }])),
    comptes: Object.fromEntries(comptes.map((c) => ['id:' + c.id, { pseudo: c.pseudo, id: c.id, etat: '' }])), ecartes: {} } });
  tiers('t3', AK, KC, AK.length); tiers('t2', AV, VC, AV.length);
  const conv = (id, compte, autre, texte, h, nonLu) => [id, { compte, autre, texte, nonLu, maj: iso(-h * H), photo: photo(id), etape: '' }];
  b.rows.push({ id: `harvest_${UID}_messages_tiers_t3`, data: { capturedAt: iso(-H), conversations: Object.fromEntries([
    conv('81000001', 'achat_lea', 'vendeuse_exemple', 'Je l’envoie demain matin.', 2, true),
    conv('81000002', 'achat_lea', 'boutique_exemple', 'Merci, bien reçu !', 30, false),
    conv('81000003', 'achat_tom', 'atelier_exemple', 'Le colis est parti.', 5, false)]) } });
  b.rows.push({ id: `harvest_${UID}_messages_tiers_t2`, data: { capturedAt: iso(-H), conversations: Object.fromEntries([
    conv('82000001', 'vt_sam', 'grenier_exemple', 'Toujours dispo ?', 4, true)]) } });
  return b;
}
async function monter(nav, W, b, url) {
  const o = await ouvrir(nav, { W, sombre: true, b, url, dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
// Les identités des achats MONTRÉS (tableau, cartes, vitrine) : tout ce qui porte un n° de transaction inventé.
const montres = (pg) => pg.evaluate((tous) => {
  const vus = new Set();
  for (const e of document.querySelectorAll('[data-tt-ligne], [data-av-tx], [data-achat-tx], [data-tx], [data-vt-tx]')) {
    if (!e.getClientRects().length) continue;
    for (const a of ['data-tt-ligne', 'data-av-tx', 'data-achat-tx', 'data-tx', 'data-vt-tx']) { const v = e.getAttribute(a); if (v && tous.includes(v)) vus.add(v); }
  }
  if (!vus.size) { const t = document.querySelector('.vrm-main') ? document.querySelector('.vrm-main').innerText : ''; for (const x of tous) if (t.includes(x)) vus.add(x); }
  return [...vus];
}, [...KOPS, ...VT, '7300000001', '7300000002']);
const titresMontres = (pg) => pg.evaluate((t) => { const s = (document.querySelector('.vrm-main') || document.body).innerText; return t.filter((x) => s.includes(x)); },
  [...AK, ...AV].map((a) => a.titre));

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      console.log(`\n── Achats · Kops · ${W} · sombre`);
      const b = baseApp();
      const { ctx, pg, erreurs } = await monter(nav, W, b, '/?tab=achats');
      const vu = await attendre(pg, () => !!document.querySelector('[data-fsc-site="kops"]'), 45000);
      const opts = await pg.evaluate(() => (document.querySelector('[data-fsc-options]') || { getAttribute: () => '' }).getAttribute('data-fsc-options'));
      dit(vu && /kops:3/.test(opts) && /vtools:1/.test(opts), `K1 la rangée offre Kops (3) et V-Tools (1) (« ${opts} »)`);
      if (!vu) { await pg.screenshot({ path: path.join(SHOTS, `rate-achats-${W}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(800);
      // Au téléphone, Sites et Comptes sont dans la feuille du « ⋯ » d'Achats (maquette v4 du 9 déc.).
      const tel = W < 600;
      const ouvrirPlus = async () => { if (!tel) return; await pg.locator('[data-n-coque-plus]:visible').first().click(); await attendre(pg, () => !![...document.querySelectorAll('[data-ach-plus-feuille] [data-fsc-site="kops"]')].find((e) => e.getClientRects().length), 10000); await pg.waitForTimeout(500); };
      const fermer = async () => { for (let i = 0; i < 3; i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); } };
      await ouvrirPlus();
      await pg.locator('[data-fsc-site="kops"]:visible').first().click(); await pg.waitForTimeout(900);
      // La feuille se referme au choix d'un site : rouverte pour MONTRER Kops choisi et la rangée « Comptes ».
      if (tel) { await ouvrirPlus(); await pg.screenshot({ path: path.join(SHOTS, `achats-kops-plus-${W}.png`) }); await fermer(); }
      const t1 = await titresMontres(pg);
      const autres = await pg.evaluate(() => /\bachat \d+\b/.test((document.querySelector('.vrm-main') || document.body).innerText));
      dit(!autres && t1.length === 3 && AK.every((a) => t1.includes(a.titre)), `K2 Kops touché ⇒ les 3 achats Kops seulement (${t1.join(' · ')})`, t1);
      await pg.screenshot({ path: path.join(SHOTS, `achats-kops-${W}.png`) });
      await ouvrirPlus();
      await pg.locator('[data-fsc-ouvrir="comptes"]:visible').first().click();
      const fe = await attendre(pg, () => !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-compte]'), 10000);
      const comptes = await pg.evaluate(() => [...document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]')].map((e) => e.getAttribute('data-fsc-compte') + '=' + e.getAttribute('data-fsc-n')));
      dit(fe && comptes.length === 2 && comptes.every((c) => c.startsWith('kops:')) && comptes.includes('kops:900000101=2') && comptes.includes('kops:900000102=1'), `K3 « Comptes » n’offre que les 2 comptes Kops (${comptes.join(', ')})`, comptes);
      await pg.waitForTimeout(700);
      await pg.screenshot({ path: path.join(SHOTS, `achats-kops-comptes-${W}.png`) });
      await pg.locator('[data-fsc-compte="kops:900000102"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(500);
      await fermer(); await pg.waitForTimeout(500);
      const t2 = await titresMontres(pg);
      dit(t2.length === 1 && t2[0] === AK[2].titre, `K3 un compte choisi ⇒ seulement SES achats (${t2.join(' · ')})`, t2);
      dit(!erreurs.length, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();

      console.log(`\n── Messages · Kops · ${W} · sombre`);
      const m = await monter(nav, W, baseApp(), '/?tab=messages');
      const vm = await attendre(m.pg, () => !!document.querySelector('[data-messages-outil="kops"][data-messages-kops="lu"]'), 45000);
      const G = await m.pg.evaluate(() => [...document.querySelectorAll('[data-messages-outil]')].map((g) => ({ via: g.getAttribute('data-messages-outil'), n: g.getAttribute('data-kops-conversations'), c: g.getAttribute('data-kops-comptes') })));
      dit(vm && G.some((g) => g.via === 'kops' && g.n === '3' && g.c === '2') && G.some((g) => g.via === 'vtools' && g.n === '1' && g.c === '1'), `K4 un groupe Kops (3 conv., 2 comptes) et un groupe V-Tools (1, 1)`, G);
      const el = await m.pg.$('[data-messages-outil="kops"]');
      if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await m.pg.waitForTimeout(600); }
      await m.pg.screenshot({ path: path.join(SHOTS, `messages-kops-${W}.png`) });
      dit(!m.erreurs.length, `aucune erreur de page (${m.erreurs.length})`, m.erreurs);
      await m.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} achats-kops-comptes : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
