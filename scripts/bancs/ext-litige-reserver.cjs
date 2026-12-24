#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LITIGES, RÉSERVATION, COPIE DES RÉGLAGES DANS LE PANNEAU (ext. 5.805.0, 24 déc.) : 390 px tactile et 1512 px,
//  clair et sombre. Le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vinted.fr (le montage de grand-panneau.cjs) ;
//  `litiges`, `reserver`, `copieReglages` répondent comme le fond (litigesCarte, reserverCarte, copieReglagesCarte).
//  Juge :
//   P1 Ventes : la carte « Litige · vente », délai « — » (rien d'inventé), les preuves, « Dossier PDF » ; le rappel 48 h
//   P2 Achats : la carte « Tu contestes · achat », aucun « Dossier PDF », ses photos, le montant à revenir
//   P3 la conversation : « Réserver pour {pseudo} » ; SON toucher envoie `reserver` (rien d'autre) ; « Réservé pour … » et
//      « Annuler la réservation » ensuite
//   P4 Paramètres : « Copier ces réglages vers… », cocher un compte, l'aperçu compte par compte (avant → après), rien
//      n'est copié sans « Copier »
//   P5 cibles ≥ 44 px pour ses boutons, rien ne déborde, aucune erreur de page
//  Captures : BANC_CAPTURES/ext-litige-reserver/<thème>-<largeur>-<écran>.png — à REGARDER. Tout est inventé (dépôt public).
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-litige-reserver') : path.join(__dirname, 'captures', 'ext-litige-reserver');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, (m) => require(m.startsWith('.') ? path.join(__dirname, m) : m));
const T0 = Date.now(), H = 3600000;
const PH = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const LITIGES = { ok: true, passu: false, sensPasSu: false, clos: 1,
  cartes: [
    { id: '501', tx: '7001', sens: 'vente', cas: 'litige', clos: false, titre: 'Nike Air Max 90 blanches 42', item: '91000001', vignette: PH('l1'), raison: 'Article abîmé', type: 'delivery', limite: null, annulationAuto: new Date(T0 + 6 * 24 * H).toISOString(),
      suivi: { n: 3, depot: T0 - 10 * 24 * H, dernier: { label: 'Colis livré' }, numero: 'XS000000000FR' }, messages: 4, bordereau: true, conv: '60001', preuves: { photo: 'ok', suivi: 'ok', messages: 'ok', bordereau: 'ok' }, dossier: true },
    { id: '502', tx: '7002', sens: 'achat', cas: 'retour', clos: false, titre: 'Adidas Samba OG noires 41', item: '91000002', vignette: PH('l2'), raison: 'Pas conforme', type: 'delivery', limite: null, annulationAuto: null,
      suivi: null, messages: 2, bordereau: null, conv: '60002', dossier: false, photos: [PH('r1'), PH('r2')], retourBordereau: true, retourPossible: true, montant: 45.5 },
  ],
  rappels: [{ tx: '7012', item: '91000012', pour: 'acheteuse_3', depuis: T0 - 52 * H }] };

async function un(nav, scheme, largeur, hauteur, mobile) {
  const tag = `${scheme}-${largeur}`;
  console.log(`\n── ${tag}`);
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, apparence: scheme === 'light' ? 'clair' : 'sombre' });
  await t.pg.evaluate((d) => {
    window.__resa = false;
    const avant = window.chrome.runtime.sendMessage;
    window.chrome.runtime.sendMessage = (msg, cb) => {
      const rep = (x) => setTimeout(() => cb && cb(JSON.parse(JSON.stringify(x))), 0);
      if (msg && msg.action === 'litiges') { window.__envoyes.push(msg); return rep(d.L); }
      if (msg && msg.action === 'reserver') { window.__envoyes.push(msg);
        if (msg.quoi === 'reserver') window.__resa = true; if (msg.quoi === 'annuler') window.__resa = false;
        if (msg.quoi !== 'etat') return rep({ ok: true, reservee: window.__resa, relu: true });
        return rep({ ok: true, conv: msg.conv, possible: true, tx: '7010', item: '7001', pour: 'acheteuse_0', titre: 'Adidas Samba OG noires 40', reservee: window.__resa, depuis: window.__resa ? Date.now() - 60000 : null, rappel: false, peutReserver: !window.__resa, formes: { reserver: true, annuler: true } }); }
      if (msg && msg.action === 'copieReglages') { window.__envoyes.push(msg);
        if (msg.quoi === 'comptes') return rep({ ok: true, source: '111', comptes: [{ id: '222', nom: 'atelier_paires' }, { id: '333', nom: 'boutique_trois' }], exclus: [] });
        if (msg.quoi === 'apercu') return rep({ ok: true, jeton: 'j1', source: '111', cibles: msg.cibles, exclus: [], refus: [],
          changements: [{ cle: 'vinted_bleam', section: 'msgVente', compte: msg.cibles[0], avant: { n: 0, actif: false }, apres: { n: 1, actif: false }, allume: false }, { cle: 'vinted_baisse_regle', section: 'baisse', compte: msg.cibles[0], avant: { rien: true }, apres: { n: 3, actif: false }, allume: false }] });
        return rep({ ok: true }); }
      return avant(msg, cb);
    };
  }, { L: LITIGES });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await t.pg.touchscreen.tap(b.x, b.y); else { await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); }
  await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(450); return f; };
  const onglet = async (k) => { let f = await clic(`[data-onglet-b="${k}"]`); if (!f && mobile) { await clic('[data-vx-plus]'); f = await clic(`[data-onglet-b="${k}"]`); } return f; };
  const voir = async (sel) => R((s) => { const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector(s); if (z) z.scrollIntoView({ block: 'start' }); return !!z; }, sel);
  const mesure = (sel) => R((s) => {
    const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector(s);
    const vis = (el) => el && el.getClientRects().length && el.getBoundingClientRect().width > 0;
    if (!z) return null;
    const petits = [...z.querySelectorAll('button, a.vu-btn')].filter(vis).map((x) => ({ h: Math.round(x.getBoundingClientRect().height), t: (x.innerText || '').slice(0, 24) })).filter((x) => x.h < 43.5);
    const corps = r.querySelector('.corps6') || r.querySelector('.carte');
    return { texte: (z.innerText || '').replace(/\s+/g, ' '), petits, deborde: corps ? corps.scrollWidth - corps.clientWidth : 0, html: z.outerHTML.length };
  }, sel);
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = (n) => t.pg.screenshot({ path: path.join(SORTIE, `${tag}-${n}.png`) });

  // P1 Ventes
  dit(await onglet('ventes'), `${tag} : l’onglet Ventes s’ouvre`);
  await t.pg.waitForTimeout(400);
  await voir('[data-litiges-sens="vente"]');
  const v = await mesure('[data-litiges-sens="vente"]');
  const attr = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-litige="501"]'); return c ? { sens: c.getAttribute('data-litige-sens'), dossier: c.getAttribute('data-litige-dossier'), limite: (c.querySelector('[data-litige-limite]') || {}).getAttribute && c.querySelector('[data-litige-limite]').getAttribute('data-litige-limite'), pdf: !!c.querySelector('[data-litige-pdf="501"]'), preuves: c.querySelectorAll('[data-lp-preuve]').length } : null; });
  dit(attr && attr.sens === 'vente' && attr.dossier === 'oui' && attr.limite === 'passu' && attr.pdf && attr.preuves === 5, `${tag} : P1 carte « vente », délai « — », 5 preuves, « Dossier PDF »`, attr);
  dit(v && /Litige · vente/.test(v.texte) && /Délai : —/.test(v.texte) && /Annulation auto le/.test(v.texte) && !/Réponds avant/.test(v.texte), `${tag} : P1b « Délai : — », l’annulation automatique dite telle quelle, aucun délai inventé`, v && v.texte);
  const rap = await mesure('[data-resa-rappels]');
  dit(rap && /Réservé depuis plus de 48 h/.test(rap.texte) && /acheteuse_3/.test(rap.texte), `${tag} : P1c le rappel des réservations de plus de 48 h, dans le panneau`, rap && rap.texte);
  dit(v && !v.petits.length && v.deborde <= 1, `${tag} : P5 Ventes : cibles ≥ 44 px, rien ne déborde`, v && { p: v.petits, d: v.deborde });
  await cap('ventes');
  // P2 Achats
  dit(await onglet('achats'), `${tag} : l’onglet Achats s’ouvre`);
  await t.pg.waitForTimeout(400);
  await voir('[data-litiges-sens="achat"]');
  const a = await mesure('[data-litiges-sens="achat"]');
  const aa = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-litige="502"]'); return c ? { dossier: c.getAttribute('data-litige-dossier'), pdf: !!c.querySelector('[data-litige-pdf]'), photos: Number((c.querySelector('[data-lp-photos]') || { getAttribute: () => 0 }).getAttribute('data-lp-photos')) } : null; });
  dit(aa && aa.dossier === 'non' && !aa.pdf && aa.photos === 2 && a && /Tu contestes · achat/.test(a.texte) && /45,50 €/.test(a.texte) && /Bordereau de retour : prêt/.test(a.texte), `${tag} : P2 achat : aucun dossier de preuves ; ses photos, le bordereau de retour, le montant à revenir`, { aa, t: a && a.texte });
  await cap('achats');
  // P3 la conversation
  dit(await onglet('messages'), `${tag} : l’onglet Messages s’ouvre`);
  await clic('[data-conv-b="60000"]'); await t.pg.waitForTimeout(600);
  await voir('[data-resa]');
  const r1 = await mesure('[data-resa]');
  dit(r1 && /Réserver pour acheteuse_0/.test(r1.texte) && !r1.petits.length, `${tag} : P3 « Réserver pour acheteuse_0 » dans la conversation (≥ 44 px)`, r1);
  await cap('conversation');
  await clic('[data-resa-reserver]'); await t.pg.waitForTimeout(600);
  const env = await R(() => window.__envoyes.filter((m) => m.action === 'reserver' && m.quoi !== 'etat').map((m) => m.quoi + ':' + m.conv));
  await voir('[data-resa]');
  const r2 = await mesure('[data-resa]');
  dit(JSON.stringify(env) === JSON.stringify(['reserver:60000']) && r2 && /Réservé pour acheteuse_0/.test(r2.texte) && /Annuler la réservation/.test(r2.texte), `${tag} : P3b SON toucher envoie « reserver » (rien d’autre) ; « Réservé pour … », « Annuler la réservation »`, { env, t: r2 && r2.texte });
  await cap('reserve');
  // P4 Paramètres
  dit(await onglet('parametres'), `${tag} : l’onglet Paramètres s’ouvre`);
  await t.pg.waitForTimeout(500);
  dit(await clic('[data-par-sous-b="copie"]'), `${tag} : P4 Paramètres → « Copier ces réglages vers… »`);
  await voir('[data-copie-reglages]');
  const c0 = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const x = r.querySelector('[data-cp-case="222"]'); if (x && !x.checked) { x.checked = true; x.dispatchEvent(new Event('change')); } return true; });
  await t.pg.waitForTimeout(400);
  await clic('[data-cp-apercu-b]'); await t.pg.waitForTimeout(500);
  await voir('[data-copie-reglages]');
  const cp = await mesure('[data-copie-reglages]');
  const nb = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { lignes: r.querySelectorAll('[data-cp-ligne]').length, compte: !!r.querySelector('[data-cp-compte="222"]'), copie: window.__envoyes.filter((m) => m.action === 'copieReglages' && m.quoi === 'copier').length }; });
  dit(c0 && nb.lignes === 2 && nb.compte && nb.copie === 0 && cp && /atelier_paires/.test(cp.texte) && /→/.test(cp.texte) && /2 changement\(s\) : copier \?/.test(cp.texte), `${tag} : P4 l’aperçu compte par compte (avant → après), rien copié sans « Copier »`, { nb, t: cp && cp.texte });
  dit(cp && !cp.petits.length && cp.deborde <= 1, `${tag} : P5 Paramètres : cibles ≥ 44 px, rien ne déborde`, cp && { p: cp.petits, d: cp.deborde });
  await cap('copie');
  dit(!t.erreurs.length, `${tag} : P5 aucune erreur de page`, t.erreurs);
  await t.ctx.close().catch(() => {});
}

(async () => {
  const nav = await pw.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  try {
    await un(nav, 'light', 390, 844, true);
    await un(nav, 'dark', 390, 844, true);
    await un(nav, 'light', 1512, 900, false);
    await un(nav, 'dark', 1512, 900, false);
  } finally { await nav.close().catch(() => {}); }
  console.log(`\nCaptures : ${SORTIE}\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
