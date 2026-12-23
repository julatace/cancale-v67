require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS SANS KOPS — le détail net, aucune somme, les bots vers l'offre (23 déc. 2026, lot achats-sans-kops)
//  Julien, gratuit ET 9,99 € : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça […] tu peux voir le
//  détail, mais pas la somme et les calculs qui vont avec » ; « ni les analyses » ; « tu peux voir retours et litiges » ;
//  « si on appuie sur Kops, ça renvoie vers le forfait » (Kops, V-Tools, Souk).
//  Base INVENTÉE (design-passe, 1 compte, forme réelle : `my_orders[]`, prix en objet `{amount}`) ; trois achats du mois aux
//  montants distincts. Mesures data-* et texte (390 tactile sombre, 1512 clair) :
//    P  PROPRIÉTAIRE (référence) : la carte d'Achats dit le vrai « Dépensé » (T_achats) et celle de Ventes le vrai « Vendu »
//       (T_vendu) ; aucune rangée de bot verrouillée ;
//    S  GRATUIT puis 9,99 € — Achats : la case « Dépensé » est un faux gabarit (`data-calcul-ferme`) ; T_achats n'est NULLE PART
//       (texte, attributs, réponses réseau) ; chaque montant unitaire des trois achats est visible ; l'écran n'est pas flouté ;
//    V  Ventes : T_vendu nulle part, la case « Vendu » au gabarit ;
//    B  Kops, V-Tools, Souk : une rangée chacun, « Inclus dans … » ; toucher Kops ouvre l'écran des offres, l'offre cible
//       choisie et son bouton pour s'abonner actif ;
//    C  Argent (compta) : l'écran de calculs n'est pas monté (`data-calculs-ferme`), aucune carte de compta ;
//    L  Litiges et retours : nets (aucune partie floutée) ;
//    T  ABONNÉ 19,99 € : la vraie somme revient, aucune rangée de bot verrouillée.
//  `BANC_DIST=…` juge un autre build (le code d'avant, ou une mutation « flou CSS sur le vrai nombre » : rouge attendu).
//  `SHOTS=dossier` garde les captures. `VUES=390-sombre,1512-clair`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-achats-sans-kops');
fs.mkdirSync(SHOTS, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,1512-clair').split(',').map((x) => x.trim()).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const PRIX = ['13.37', '26.71', '40.05'];
const OFFRE_CIBLE = 'pro';   // api/_lib/plan-regle.js OFFRE_MINIMALE.bots / .calculs (audit-achats-sans-kops le tient)
const DROITS = { gratuit: { calculs: false, kops: false, compta: false }, extension: { calculs: false, kops: false, compta: true }, pro: { calculs: true, kops: true, compta: true } };

function laBase(plan) {
  const b = base({ comptes: 1, formeReelle: true });
  const uid = b.accounts[0].vinted_user_id;
  const A = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  const hier = new Date(Date.now() - 86400e3 * 0.5).toISOString();
  PRIX.forEach((p, i) => { const o = A.data.payload.my_orders[i]; o.price = { amount: p, currency_code: 'EUR' }; o.date = hier; o.title = `Achat banc ${i + 1}`; o.status = 'Commande finalisée'; o.transaction_user_status = 'completed'; });
  if (plan !== 'proprietaire') b.abonnement = { ok: true, acces: true, lecture: true, statut: plan === 'gratuit' ? null : 'active', plan, configure: true, droits: DROITS[plan] };
  return b;
}
// Le texte ET les attributs de la page, sans espaces (insécables comprises) : un chiffre caché dans un title ou un data-* compte.
const pageAplatie = () => {
  const out = [document.body.innerText];
  for (const el of document.querySelectorAll('*')) for (const a of el.attributes) out.push(a.value);
  return out.join('|').replace(/[\s\u00a0\u202f]/g, '');
};
const lireCase = (pg, id) => pg.evaluate((k) => { const el = [...document.querySelectorAll(`[data-carte-chiffre="${k}"]`)].find((e) => e.getClientRects().length); return el ? { v: el.getAttribute('data-carte-valeur') || '', t: (el.textContent || '').replace(/[\s\u00a0\u202f]/g, ''), ferme: !!el.querySelector('[data-calcul-ferme]') } : null; }, id);
const formes = (c) => { const n = Number(c); if (!Number.isFinite(n) || n <= 0) return []; const e = Math.floor(n / 100), ct = String(n % 100).padStart(2, '0'); const mil = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ''); return [`${mil(e)},${ct}`, `${e}.${ct}`]; };

async function ecran(nav, { W, sombre, plan, tab, reseau = null }) {
  const b = laBase(plan);
  const o = await ouvrir(nav, { W: Number(W), sombre, b, url: `/?tab=${tab}`, dsf: process.env.SHOTS ? 2 : 1 });
  if (reseau) o.pg.on('response', async (r) => { try { if (/\/(rest|api)\//.test(r.url())) reseau.push(await r.text()); } catch (_) {} });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(4500);
  return o;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const vue of VUES) {
      const [W, th] = vue.split('-'); const sombre = th === 'sombre';
      console.log(`\n── Achats sans Kops · ${W} · ${th}`);
      // P — la référence (propriétaire).
      let o = await ecran(nav, { W, sombre, plan: 'proprietaire', tab: 'achats' });
      await attendre(o.pg, () => { const e = document.querySelector('[data-carte-chiffre="depense"]'); return e && /\d/.test(e.getAttribute('data-carte-valeur') || ''); }, 20000);
      const refA = await lireCase(o.pg, 'depense');
      const botsP = await o.pg.evaluate(() => document.querySelectorAll('[data-bot-verrou]').length);
      await o.ctx.close();
      o = await ecran(nav, { W, sombre, plan: 'proprietaire', tab: 'journee' });
      await attendre(o.pg, () => { const e = document.querySelector('[data-carte-chiffre="vendu"]'); return e && /\d/.test(e.getAttribute('data-carte-valeur') || ''); }, 20000);
      const refV = await lireCase(o.pg, 'vendu');
      await o.ctx.close();
      dit(refA && /\d/.test(refA.v) && refV && /\d/.test(refV.v) && botsP === 0, 'P propriétaire : vraies sommes lues (Dépensé, Vendu), aucun bot verrouillé', { refA, refV, botsP });
      const interditsA = refA ? [...formes(refA.v), refA.t].filter((x) => /\d/.test(x)) : [];
      const interditsV = refV ? [...formes(refV.v), refV.t].filter((x) => /\d/.test(x)) : [];

      for (const plan of ['gratuit', 'extension']) {
        const nom = plan === 'gratuit' ? 'gratuit' : '9,99 €';
        try {
        const reseau = [];
        o = await ecran(nav, { W, sombre, plan, tab: 'achats', reseau });
        await attendre(o.pg, (p) => p.every((x) => document.body.innerText.replace(/[\s\u00a0\u202f]/g, '').includes(x)), 20000, PRIX.map((p) => p.replace('.', ',')));
        const caseA = await lireCase(o.pg, 'depense');
        const plat = await o.pg.evaluate(pageAplatie);
        const fuites = interditsA.filter((x) => plat.includes(x));
        const fuitesNet = interditsA.filter((x) => /,/.test(x) && reseau.some((t) => t.replace(/[\s\u00a0\u202f]/g, '').includes(x)));
        const unitaires = PRIX.map((p) => p.replace('.', ',')).filter((p) => plat.includes(p));
        const flou = await o.pg.evaluate(() => document.querySelectorAll('.vrm-main [data-apercu-floute]').length);
        dit(caseA && caseA.ferme && caseA.v === '' && fuites.length === 0 && fuitesNet.length === 0, `S ${nom} · Achats : « Dépensé » au faux gabarit, la vraie somme nulle part (DOM, réseau)`, { caseA, fuites, fuitesNet, interditsA });
        dit(unitaires.length === PRIX.length && flou === 0, `S ${nom} · Achats : chaque montant unitaire visible, écran net`, { unitaires, flou });
        const bots = await o.pg.evaluate(() => [...document.querySelectorAll('[data-bot-verrou]')].filter((e) => e.getClientRects().length).map((e) => ({ b: e.getAttribute('data-bot-verrou'), cible: e.getAttribute('data-proposer-cible'), t: e.textContent.trim() })));
        dit(['kops', 'vtools', 'souk'].every((k) => bots.some((x) => x.b === k && x.cible === OFFRE_CIBLE)), `B ${nom} : Kops, V-Tools, Souk visibles, chacun étiqueté vers l'offre`, bots);
        await o.pg.screenshot({ path: path.join(SHOTS, `achats-${plan}-${vue}.png`), fullPage: false });
        const k = o.pg.locator('[data-bot-verrou="kops"]').first();
        await k.scrollIntoViewIfNeeded().catch(() => {});
        await o.pg.evaluate(() => { const r = document.querySelector('[data-bot-verrou="kops"]'); const b = r && (r.matches('button, a, [role="button"]') ? r : r.querySelector('button, a, [role="button"]') || r); if (b) b.click(); });
        const offres = await attendre(o.pg, (c) => !!document.querySelector(`[data-offre="${c}"][data-offre-choisie], [data-tuile="${c}"][data-choisie]`), 15000, OFFRE_CIBLE);
        await o.pg.screenshot({ path: path.join(SHOTS, `offres-apres-kops-${plan}-${vue}.png`) });
        const abo = await o.pg.evaluate(() => { const w = document.querySelector('[data-abonnement]'); return w ? w.getAttribute('data-abonnement') : null; });
        const bouton = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('[data-offres-vtools] button, .vf-carte button')].filter((x) => x.getClientRects().length && !x.disabled && /\S/.test(x.textContent)); return b.length; });
        // L'écran Abonnement s'ouvre (le paiement fermé dans ce banc comme en production : « non-branche » ou l'offre
        // cible listée sous la sienne). Un bouton actif n'est exigé que si le paiement est ouvert.
        const cibleVue = await o.pg.evaluate((c) => !!document.querySelector(`[data-offre="${c}"], [data-tuile="${c}"]`), OFFRE_CIBLE);
        dit(!!abo && abo !== 'chargement' && (offres ? bouton > 0 : (abo === 'non-branche' || cibleVue)), `B ${nom} : toucher Kops ouvre Abonnement, l'offre « ${OFFRE_CIBLE} » là (bouton actif si le paiement est ouvert)`, { offres, bouton, abo, cibleVue });
        await o.ctx.close();
        o = await ecran(nav, { W, sombre, plan, tab: 'journee' });
        await attendre(o.pg, () => !!document.querySelector('[data-carte-chiffre="vendu"]'), 15000);
        const caseV = await lireCase(o.pg, 'vendu');
        const platJ = await o.pg.evaluate(pageAplatie);
        await o.pg.screenshot({ path: path.join(SHOTS, `journee-${plan}-${vue}.png`) });
        await o.ctx.close();
        o = await ecran(nav, { W, sombre, plan, tab: 'ventes' });
        await attendre(o.pg, () => /\d,\d\d/.test(document.body.innerText), 15000);
        const platV = await o.pg.evaluate(pageAplatie);
        const unV = await o.pg.evaluate(() => (document.body.innerText.match(/\d+,\d\d\s?€/g) || []).length);
        const fuitesV = interditsV.filter((x) => platV.includes(x) || platJ.includes(x));
        dit(caseV && caseV.ferme && fuitesV.length === 0 && unV > 0, `V ${nom} · Aujourd'hui et Ventes : « Vendu » au gabarit, la vraie somme nulle part, chaque vente avec son montant`, { caseV, fuitesV, unV });
        await o.pg.screenshot({ path: path.join(SHOTS, `ventes-${plan}-${vue}.png`) });
        await o.ctx.close();
        o = await ecran(nav, { W, sombre, plan, tab: 'argent' });
        const c = await o.pg.evaluate(() => ({ ferme: !!document.querySelector('[data-calculs-ferme]'), carte: document.querySelectorAll('[data-carte-stats="compta"]').length, gab: document.querySelectorAll('[data-calculs-ferme] [data-calcul-ferme]').length }));
        dit(c.ferme && c.carte === 0 && c.gab >= 4, `C ${nom} · Argent : écran de calculs non monté, faux gabarit et offre`, c);
        await o.pg.screenshot({ path: path.join(SHOTS, `argent-${plan}-${vue}.png`) });
        await o.ctx.close();
        o = await ecran(nav, { W, sombre, plan, tab: 'litiges' });
        const l = await o.pg.evaluate(() => ({ flou: document.querySelectorAll('[data-apercu-floute]').length, main: !!document.querySelector('.vrm-main') }));
        dit(l.main && l.flou === 0, `L ${nom} · Litiges et retours : nets`, l);
        await o.ctx.close();
        } catch (e) { dit(false, `${nom} : le scénario a rencontré une erreur`, String(e && e.message || e)); try { await o.ctx.close(); } catch (_) {} }
      }
      // T — abonné 19,99 €.
      o = await ecran(nav, { W, sombre, plan: 'pro', tab: 'achats' });
      await attendre(o.pg, () => { const e = document.querySelector('[data-carte-chiffre="depense"]'); return e && /\d/.test(e.getAttribute('data-carte-valeur') || ''); }, 20000);
      const caseT = await lireCase(o.pg, 'depense');
      const botsT = await o.pg.evaluate(() => document.querySelectorAll('[data-bot-verrou]').length);
      dit(caseT && !caseT.ferme && refA && caseT.v === refA.v && botsT === 0, 'T 19,99 € : la vraie somme revient, aucun bot verrouillé', { caseT, botsT });
      await o.pg.screenshot({ path: path.join(SHOTS, `achats-pro-${vue}.png`) });
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-sans-kops : ${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
