require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  KOPS ET SOUK DANS L'APP (30 déc. : le 2e outil retiré, remplacé par Souk) : ACHATS ET MESSAGES, COMPTE PAR COMPTE (18 déc. 2026, lot kops-capte)
//  Julien : « dans les achats, je veux un endroit avec les comptes COPS, comme pour les comptes Vinted. Et quand tu
//  sélectionnes COPS, tu peux sélectionner tous les comptes qu'il y a connectés dessus. » L'extension ne fait que capter.
//  Base INVENTÉE (dépôt public) : 3 achats Vinted du vendeur, 3 achats lus sur Kops (2 comptes d'achat), 1 sur Souk ;
//  conversations Kops et Souk. Mesures RENDUES (data-*), 390 sombre et 1512 sombre :
//    ⚠️ (21 déc., Julien : « Kops… ça vient exactement du même endroit », puis « il faut quand même voir ceux qui viennent de
//    Kops ») K1–K3 RÉÉCRITS : Kops n'est plus une plateforme, c'est une ORIGINE d'achat Vinted.
//    ⚠️ (22 déc., Julien : « c'est marqué seulement Kops… ça me fait chier… mets ça dans le filtre, mieux ») K1–K2 RÉÉCRITS : plus
//    de touche « Seulement Kops » ; Kops est UNE tuile de la rangée des sources, au rang des sites, avec son nombre (hors « Toutes »).
//    K1 aucune touche « Seulement Kops » ; la rangée des sources offre « Kops » (3) ; « Toutes » ne recompte pas Kops ;
//    K2 la tuile « Kops » touchée ⇒ la liste ne montre QUE les 3 achats lus sur Kops, chacun marqué (`data-av-outil`) ;
//    K3 « Comptes » ⇒ Vinted d'abord, puis Kops, puis Souk, chacun avec sa photo ou son initiale ; un compte Kops choisi ⇒
//       seulement SES achats ;
//    K5 nouveaux achats en surbrillance (registre partagé `vrm_captes_vus` amorcé avant) ; C1 aucune calculette (liste et « ⋯ ») ;
//    R1 « Relier achats et ventes » a le fond de l'app (`--n-fond`), jamais le gris de repli.
//  `VUES=1470,390` `THEMES=sombre,clair`.
//    K4 Messages : un groupe Kops, un groupe Souk, chacun avec ses comptes à choisir (plusieurs à la fois).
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
const THEMES = liste('THEMES', 'sombre');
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
const AVI = [{ tx: '7300000001', titre: 'Salomon XT-6 Black 43', prix: '95.0', statut: 'Commande finalisée', j: 0.02 }, { tx: '7300000002', titre: 'Puma Speedcat Red 40', prix: '48.0', statut: 'Colis en cours d\'acheminement', j: 0.01 }];
const KOPS = new Set(AK.map((a) => a.tx)), VT = new Set(AV.map((a) => a.tx));
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  const tiers = (code, achats, comptes, n) => b.rows.push({ id: `harvest_${UID}_achats_tiers_${code}`, data: { type: 'achats_tiers', outil: code, v: 1, capturedAt: iso(-H), n,
    nComptes: comptes.length, achats: Object.fromEntries(achats.map((a) => ['tx:' + a.tx, { ...a, commandee: iso(-a.j * J), photo: photo(a.tx), devise: 'EUR' }])),
    comptes: Object.fromEntries(comptes.map((c) => ['id:' + c.id, { pseudo: c.pseudo, id: c.id, etat: '' }])), ecartes: {} } });
  tiers('t3', AK, KC, AK.length); tiers('t4', AV, VC, AV.length);
  // (21 déc.) deux achats VINTED du vendeur (forme de `_base-demo-v4`) : la liste unique les montre avec ceux de Kops.
  // La base de design-passe porte déjà la ligne des achats du vendeur : ils y sont AJOUTÉS (une seconde ligne au même id n'est pas lue).
  const mes = AVI.map((a) => ({ transaction_id: Number(a.tx), conversation_id: Number(a.tx) + 1, title: a.titre, price: { amount: a.prix, currency_code: 'EUR' }, status: a.statut, date: iso(-a.j * J), photo: { url: photo(a.tx) } }));
  const ligneP = b.rows.find((r) => /^harvest_.+_orders_purchased$/.test(r.id) && r.data && r.data.payload && Array.isArray(r.data.payload.my_orders));   // la ligne d'un COMPTE Vinted de la base (son uid, pas celui de VRM)
  if (ligneP && ligneP.data && ligneP.data.payload && Array.isArray(ligneP.data.payload.my_orders)) { ligneP.data.payload.my_orders.push(...mes); ligneP.data.nItems = ligneP.data.payload.my_orders.length; }
  else b.rows.push({ id: `harvest_${UID}_orders_purchased`, data: { capturedAt: iso(-2 * 60e3), nItems: mes.length, payload: { my_orders: mes } } });
  const conv = (id, compte, autre, texte, h, nonLu) => [id, { compte, autre, texte, nonLu, maj: iso(-h * H), photo: photo(id), etape: '' }];
  b.rows.push({ id: `harvest_${UID}_messages_tiers_t3`, data: { capturedAt: iso(-H), conversations: Object.fromEntries([
    conv('81000001', 'achat_lea', 'vendeuse_exemple', 'Je l’envoie demain matin.', 2, true),
    conv('81000002', 'achat_lea', 'boutique_exemple', 'Merci, bien reçu !', 30, false),
    conv('81000003', 'achat_tom', 'atelier_exemple', 'Le colis est parti.', 5, false)]) } });
  b.rows.push({ id: `harvest_${UID}_messages_tiers_t4`, data: { capturedAt: iso(-H), conversations: Object.fromEntries([
    conv('82000001', 'vt_sam', 'grenier_exemple', 'Toujours dispo ?', 4, true)]) } });
  return b;
}
async function monter(nav, W, b, url, sombre = true, nouveaux = false) {
  // (22 déc.) le registre PARTAGÉ de « Nouveau » (src/vu/Nouveaute.jsx) vit dans la ligne `main` synchronisée : amorcé il y a 10 j,
  // rien vu ⇒ les achats faits depuis s'allument.
  if (nouveaux && b && b.main && b.main[0] && b.main[0].data) b.main[0].data.vrm_captes_vus = { v: 1, depuis: { achats: Date.now() - 10 * J }, vus: {} };
  const o = await ouvrir(nav, { W, sombre, b, url, dsf: W < 600 ? 2 : 1 });
  if (W >= 600 && W !== 1512) await o.pg.setViewportSize({ width: W, height: 950 });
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
  [...AK, ...AV, ...AVI].map((a) => a.titre));   // (22 déc.) les achats Vinted aussi (sinon « une liste » ne pouvait pas les voir)

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      for (const th of THEMES) {
      const sombre = th === 'sombre';
      console.log(`\n── Achats · Kops dans la liste Vinted · ${W} · ${th}`);
      const b = baseApp();
      const { ctx, pg, erreurs } = await monter(nav, W, b, '/?tab=achats', sombre, true);
      const vu = await attendre(pg, () => !!document.querySelector('[data-av-tuile]'), 45000);
      if (!vu) { dit(false, 'K1 la liste arrive'); await pg.screenshot({ path: path.join(SHOTS, `rate-achats-${W}-${th}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(1200);
      const tel = W < 600;
      const ouvrirPlus = async () => { if (!tel) return; await pg.locator('[data-n-coque-plus]:visible').first().click(); await attendre(pg, () => !!document.querySelector('[data-ach-plus-feuille]'), 8000); await pg.waitForTimeout(500); };
      const fermer = async () => { for (let i = 0; i < 3; i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(350); } };
      // (22 déc.) Les sources : à l'ordinateur la rangée du haut ; au téléphone la feuille du « ⋯ ».
      await ouvrirPlus();
      await attendre(pg, () => !!document.querySelector('[data-fsc-site="kops"]'), 10000);
      const k1 = await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; const s = [...document.querySelectorAll('[data-fsc-site]')].filter(vis);
        const n = (c) => { const e = s.find((x) => x.getAttribute('data-fsc-site') === c); const v = e && (e.getAttribute('data-fsc-n') || (e.querySelector('.n-ad-puce-n') || {}).textContent); return v == null ? null : Number(String(v).replace(/\D/g, '')); };
        return { sites: s.map((e) => e.getAttribute('data-fsc-site')), kops: n('kops'), toutes: n('toutes'), vinted: n('vinted'), origine: !!document.querySelector('[data-av-origine]') }; });
      dit(!k1.origine && k1.sites.includes('kops') && k1.kops === 3 && (k1.toutes == null || k1.vinted == null || k1.toutes <= k1.vinted + 50), `K1 Kops est une tuile des sources (${k1.kops}) ; plus de « Seulement Kops »`, k1);
      await pg.screenshot({ path: path.join(SHOTS, `achats-sources-${W}-${th}.png`) });
      await fermer();
      // (22 déc.) les achats se rangent par statut (Salomon finalisé ⇒ « Terminés ») : UNE liste = chaque onglet de statut parcouru,
      // les titres réunis — un achat Vinted et un achat Kops du même statut sont dans le même onglet.
      // (1er janv. 2027, v25) Depuis le 30 déc. (« un design pour tout », RangeeAchat) la marque est le LOGO (`data-ra-outil`) ; et l'écran
      // s'ouvre sur « À retirer », qui n'a aucun de ces achats : marques et surbrillance se lisent sur CHAQUE onglet, par identité.
      const marquesVues = new Map(), neufs = new Set();
      const relever = async () => { const r = await pg.evaluate(() => { const v = (e) => e.getClientRects().length; const l = [...document.querySelectorAll('[data-av-tuile]')].filter(v);
        return { m: l.map((e) => { const x = e.querySelector('[data-ra-outil], [data-av-outil-marque]'); return x && v(x) ? [e.getAttribute('data-av-tuile'), x.getAttribute('data-ra-outil') || x.getAttribute('data-av-outil-marque')] : null; }).filter(Boolean), n: l.filter((e) => e.getAttribute('data-av-nouveau') === '1').map((e) => e.getAttribute('data-av-tuile')) }; });
        for (const [k, o] of r.m) marquesVues.set(k, o); for (const k of r.n) neufs.add(k); };
      await relever();
      const vus0 = new Set(await titresMontres(pg));
      const ongl = await pg.evaluate(() => [...document.querySelectorAll('[data-av3-tuile]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-av3-tuile')));
      const choisi0 = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-av3-tuile]')].find((x) => x.getClientRects().length && (x.getAttribute('aria-checked') === 'true' || x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-selected') === 'true')); return e ? e.getAttribute('data-av3-tuile') : ''; });
      for (const o of [...new Set(ongl)]) { await pg.locator(`[data-av3-tuile="${o}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(500); await relever(); for (const x of await titresMontres(pg)) vus0.add(x); }
      // retour à l'onglet ouvert d'abord (la suite du banc lit la liste telle qu'elle s'ouvre)
      if (choisi0) { await pg.locator(`[data-av3-tuile="${choisi0}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(600); }
      const t0 = [...vus0];
      dit(AVI.every((a) => t0.includes(a.titre)) && AK.every((a) => t0.includes(a.titre)) && t0.includes(AV[0].titre), `K1 UNE liste : Vinted, Kops et Souk ensemble (${t0.length})`, t0);
      const marques = [...marquesVues].map(([k, o]) => k + ':' + o);
      const mk = [...marquesVues].filter(([, o]) => o === 'kops').map(([k]) => k), ms = [...marquesVues].filter(([, o]) => o === 'souk').map(([k]) => k);
      dit(mk.length === 3 && mk.every((k) => KOPS.has(k)) && ms.length === 1 && VT.has(ms[0]), `K2 chaque achat Kops porte la marque Kops, et lui seul (${marques.join(',')})`, marques);
      dit(neufs.size >= 1 && [...KOPS].some((k) => neufs.has(k)), `K5 les nouveaux achats en surbrillance (${neufs.size}), ceux de Kops compris`, [...neufs]);
      dit(!(await pg.$('[data-achats-calculette]')), 'C1 aucune calculette dans Achats');
      await pg.screenshot({ path: path.join(SHOTS, `achats-liste-${W}-${th}.png`) });
      // UNE liste = chaque onglet de statut parcouru (un achat se range par statut).
      const toute = async () => { const s = new Set(await titresMontres(pg)); for (const o of [...new Set(ongl)]) { await pg.locator(`[data-av3-tuile="${o}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(400); for (const x of await titresMontres(pg)) s.add(x); } return [...s]; };
      const presseKops = async () => { await ouvrirPlus(); await attendre(pg, () => !!document.querySelector('[data-fsc-site="kops"]'), 6000);
        const v = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-fsc-site="kops"]')].find((x) => x.getClientRects().length); return e ? (e.getAttribute('aria-pressed') || e.getAttribute('aria-checked')) : null; }); await fermer(); return v; };
      await ouvrirPlus(); await pg.locator('[data-fsc-site="kops"]:visible').first().click(); await pg.waitForTimeout(700);
      await fermer(); await pg.waitForTimeout(600);
      const enfonce = await presseKops();
      const t1 = await toute();
      dit(enfonce === 'true' && t1.length === 3 && AK.every((a) => t1.includes(a.titre)), `K2 la tuile « Kops » ⇒ les 3 achats Kops seulement (${t1.join(' · ')})`, { enfonce, t1 });
      // (1er janv. 2027, v25) DÉFAUT RÉEL : sous « Kops », la liste se vidait seule en quelques secondes (tous les onglets à 0, les sites
      // disparus) : la coque demandait « vinted » coché. Le nombre est suivi 12 s, chaque image : il ne bouge jamais.
      if (!tel) { await pg.evaluate(() => { window.__nk = new Set(); const t0 = performance.now(); const f = () => { const e = [...document.querySelectorAll('[data-av3-tuile="route"]')].find((x) => x.getClientRects().length); window.__nk.add(e ? e.getAttribute('data-av-n') : 'absent'); if (performance.now() - t0 < 12000) requestAnimationFrame(f); }; f(); });
        await pg.waitForTimeout(12500); const nk = await pg.evaluate(() => [...window.__nk]);
        dit(nk.length === 1 && nk[0] === '3', `K6 « Kops » choisi : 3 achats, et ce nombre tient (${nk.join(' → ')})`, nk); }
      await pg.screenshot({ path: path.join(SHOTS, `achats-source-kops-${W}-${th}.png`) });
      await ouvrirPlus(); await pg.locator('[data-fsc-site="kops"]:visible').first().click(); await pg.waitForTimeout(500); await fermer(); await pg.waitForTimeout(500);
      await ouvrirPlus();
      if (tel) { dit(!(await pg.$('[data-achats-calculette]')) && !(await pg.$('[data-av3-section="sources"]')) && !(await pg.$('[data-av3-section="hors"]')), 'C1 la feuille « ⋯ » : ni calculette, ni sources, ni second « hors plateforme »'); await pg.screenshot({ path: path.join(SHOTS, `achats-plus-${W}-${th}.png`) }); }
      await pg.locator('[data-fsc-ouvrir="comptes"]:visible').first().click();
      const fe = await attendre(pg, () => !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-compte]'), 10000);
      const comptes = await pg.evaluate(() => [...document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]')].map((e) => ({ c: e.getAttribute('data-fsc-compte'), av: !!e.querySelector('.n-v4-av') })));
      const ordre = comptes.map((x) => x.c.split(':')[0]);
      const range = ordre.join(',') === [...ordre].sort((a, b) => ['vinted', 'kops', 'souk'].indexOf(a) - ['vinted', 'kops', 'souk'].indexOf(b)).join(',');
      dit(fe && comptes.some((x) => x.c === 'kops:900000101') && comptes.some((x) => x.c === 'kops:900000102') && range && comptes.every((x) => x.av), `K3 comptes rangés Vinted · Kops · Souk, chacun sa photo (${comptes.map((x) => x.c).join(', ')})`, comptes);
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(SHOTS, `achats-comptes-${W}-${th}.png`) });
      await pg.locator('[data-fsc-compte="kops:900000102"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(500);
      await fermer(); await pg.waitForTimeout(500);
      const t2 = await toute();
      dit(t2.length === 1 && t2[0] === AK[2].titre, `K3 un compte Kops choisi ⇒ seulement SES achats (${t2.join(' · ')})`, t2);
      dit(!erreurs.length, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
      // R1 — « Relier achats et ventes » : le fond de l'app.
      const r = await monter(nav, W, baseApp(), '/?tab=achats', sombre);
      await attendre(r.pg, () => !!document.querySelector('[data-av-tuile]'), 45000);
      await r.pg.evaluate(() => { try { window.__vrmRelierCible = { at: Date.now(), cible: '', retour: '' }; window.dispatchEvent(new Event('vrm:relier-ouvrir')); } catch (_) {} });
      const rv = await attendre(r.pg, () => !!document.querySelector('.vrm-rg'), 15000);
      await attendre(r.pg, () => !!document.querySelector('.vrm-rg-achat'), 15000); await r.pg.waitForTimeout(700);
      // La surface de feuille de l'app (`--n-fond` résolu À LA PLACE de la feuille : au-dessus de la page, comme toute feuille) ; en
      // sombre, jamais le gris clair de repli (#f2f2f7) qu'elle prenait avant (ses jetons --rg-* n'étaient définis nulle part).
      const fonds = rv ? await r.pg.evaluate(() => { const g = document.querySelector('.vrm-rg'); const t = document.createElement('div'); t.style.background = 'var(--n-fond)'; g.parentElement.appendChild(t); const f = getComputedStyle(t).backgroundColor; t.style.background = 'var(--n-carte)'; const c = getComputedStyle(t).backgroundColor; t.remove(); return { rg: getComputedStyle(g).backgroundColor, app: f, carte: c }; }) : null;
      // (22 déc.) la surface de feuille de l'app = son fond OU sa carte (une feuille se pose en carte au-dessus de la page), jamais le repli.
      // Le défaut signalé : la feuille restait GRIS CLAIR (#f2f2f7, le repli) en mode sombre. La règle : jamais le repli, et la feuille
      // a la clarté du thème (sombre ⇒ sombre, clair ⇒ claire) — sa teinte exacte (fond, carte, feuille) est celle des jetons de l'app.
      const lum = (c) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) : -1; };
      const lr = fonds ? lum(fonds.rg) : -1;
      dit(!!fonds && fonds.rg !== 'rgb(242, 242, 247)' && (sombre ? lr >= 0 && lr < 70 : lr > 200), `R1 « Relier » sur la surface de l'app (${fonds && fonds.rg}, clarté ${Math.round(lr)}, ${th})`, fonds);
      await r.pg.screenshot({ path: path.join(SHOTS, `relier-${W}-${th}.png`) });
      await r.ctx.close();
      }

      console.log(`\n── Messages · Kops · ${W} · sombre`);
      const m = await monter(nav, W, baseApp(), '/?tab=messages');
      const vm = await attendre(m.pg, () => !!document.querySelector('[data-messages-outil="kops"][data-messages-kops="lu"]'), 45000);
      const G = await m.pg.evaluate(() => [...document.querySelectorAll('[data-messages-outil]')].map((g) => ({ via: g.getAttribute('data-messages-outil'), n: g.getAttribute('data-kops-conversations'), c: g.getAttribute('data-kops-comptes') })));
      dit(vm && G.some((g) => g.via === 'kops' && g.n === '3' && g.c === '2') && G.some((g) => g.via === 'souk' && g.n === '1' && g.c === '1'), `K4 un groupe Kops (3 conv., 2 comptes) et un groupe Souk (1, 1)`, G);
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
