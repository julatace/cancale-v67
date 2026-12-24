require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  PASSAGE À 19,99 € — LE ROBOT REFAIT TOUS LES CALCULS, UNE FOIS (24 déc. 2026, lot passage-1999)
//  Julien (23 déc., 17 h 23) : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
//  Base INVENTÉE (design-passe, 1 compte, forme réelle). Le serveur simulé rend d'abord 9,99 € (calculs fermés), puis — après
//  « relire l'abonnement » — 19,99 € avec `passageCalculs` (la forme d'api/_lib/passage-calculs.js) ; il honore « vu ».
//  Mesures data-* (390 tactile sombre, 1512 clair) :
//    F  9,99 € : aucun robot, les sommes au faux gabarit ;
//    R  passage : le robot apparaît, l'app est REMONTÉE (le nœud `.vrm-main` d'avant a disparu : chaque calcul refait),
//       les étapes passent une à une (une étape « en cours » vue avant la fin), puis « fini » ;
//    V  chaque étape chiffrée = la ligne PUBLIÉE par son propriétaire après la relance (lue dans le stockage), sinon « — » ;
//    O  après : plus aucun faux gabarit ; « vu » posté au serveur avec l'id du passage ;
//    U  une seule fois : le serveur qui le redit (relecture) ne le remontre pas ; une page rouverte non plus ;
//    N  calculs fermés lus avec un `passageCalculs` (serveur incohérent) ⇒ aucun robot ;
//    M  `prefers-reduced-motion` : aucune animation (carte, étapes, tête), le même résultat.
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-passage-calculs');
fs.mkdirSync(SHOTS, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,1512-clair').split(',').map((x) => x.trim()).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(120); } return false; };
const ID = 'p' + Date.UTC(2026, 11, 24, 9, 0, 0);
const DROITS = { extension: { calculs: false, kops: false, compta: false }, pro: { calculs: true, kops: true, compta: true } };

// Le serveur simulé : `etat.plan` ; le passage est rendu tant que `etat.vu` n'est pas posé ; `etat.incoherent` : un passage
// rendu avec des calculs fermés.
function laBase(etat) {
  const b = base({ comptes: 1, formeReelle: true });
  b.abonnement = () => {
    const pro = etat.plan === 'pro';
    const passage = (pro && !etat.vu) || etat.incoherent ? { id: ID, de: 'extension', vers: 'pro', le: new Date().toISOString() } : null;
    return { ok: true, acces: true, lecture: true, statut: 'active', plan: etat.plan, configure: true, droits: DROITS[etat.plan], passageCalculs: passage };
  };
  return b;
}
const etatsEtapes = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-passage-calculs] [data-etape]')].map((e) => ({ id: e.getAttribute('data-etape'), etat: e.getAttribute('data-etape-etat'), n: e.getAttribute('data-etape-n'), t: e.querySelector('.vrm-pc-val')?.textContent || '' })));

async function scenario(nav, { W, sombre, vue, reduit = false }) {
  const etat = { plan: 'extension', vu: false, incoherent: false };
  const acks = [];
  const o = await ouvrir(nav, { W: Number(W), sombre, b: laBase(etat), url: '/?tab=journee', dsf: process.env.SHOTS ? 2 : 1, contexte: reduit ? { reducedMotion: 'reduce' } : null });
  await o.pg.route(/\/api\/compte\?mode=passage-calculs-vu/, async (r) => { try { acks.push(JSON.parse(r.request().postData() || '{}')); } catch (_) { acks.push({}); } etat.vu = true; return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  await attendre(o.pg, () => !!document.querySelector('[data-carte-chiffre="vendu"]'), 20000);
  await o.pg.waitForTimeout(2500);
  const tag = reduit ? ' (mouvement réduit)' : '';
  if (!reduit) {
    const f = await o.pg.evaluate(() => ({ robot: !!document.querySelector('[data-passage-calculs]'), gabarits: document.querySelectorAll('.vrm-main [data-calcul-ferme]').length }));
    dit(!f.robot && f.gabarits > 0, 'F 9,99 € : aucun robot, les sommes au faux gabarit', f);
  }
  // Le passage : le serveur dit 19,99 € et le passage ; l'app relit l'abonnement (comme au retour du paiement).
  await o.pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.setAttribute('data-banc-avant', '1'); window.__bancAvant = m; });
  etat.plan = 'pro';
  await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm-abonnement-relire')));
  const vuRobot = await attendre(o.pg, () => !!document.querySelector('[data-passage-calculs]'), 15000);
  dit(vuRobot, 'R le robot apparaît au passage' + tag);
  let encoursVu = false;
  if (!reduit) {
    const t0 = Date.now();
    while (Date.now() - t0 < 3000) { const e = await etatsEtapes(o.pg); if (e.some((x) => x.etat === 'encours') && e.some((x) => x.etat === 'attente')) { encoursVu = true; break; } await o.pg.waitForTimeout(60); }
    await o.pg.screenshot({ path: path.join(SHOTS, `passage-encours-${vue}.png`) });
    dit(encoursVu, 'R les étapes passent une à une (une en cours, les suivantes en attente)');
  }
  const fini = await attendre(o.pg, () => document.querySelector('[data-passage-calculs]')?.getAttribute('data-passage-fini') === '1', 30000);
  await o.pg.waitForTimeout(400);
  await o.pg.screenshot({ path: path.join(SHOTS, `passage-fini-${vue}${reduit ? '-reduit' : ''}.png`) });
  const remonte = await o.pg.evaluate(() => !!window.__bancAvant && !window.__bancAvant.isConnected && !!document.querySelector('.vrm-main') && !document.querySelector('.vrm-main[data-banc-avant]'));
  dit(fini, 'R fini : toutes les étapes faites' + tag);
  dit(remonte, 'R l’app a été remontée : chaque calcul refait depuis les données' + tag);
  const etapes = await etatsEtapes(o.pg);
  const publie = await o.pg.evaluate(() => {
    const l = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
    const mois = (j) => (j && typeof j === 'object' && !Array.isArray(j) && Object.keys(j).every((k) => /^\d{4}-\d{2}(-\d{2})?$/.test(k)) ? new Set(Object.keys(j).map((k) => k.slice(0, 7))).size : null);
    const v = l('vrm_stats_ventes'), b = l('vrm_benefice_jours'), u = l('vinted_urssaf_mois'), a = l('vrm_achats_jours');
    return { ventes: v && Array.isArray(v.l) ? v.l.length : null, benefice: mois(b && b.jours), urssaf: u && Array.isArray(u.mois) ? u.mois.length : null, achats: mois(a && a.jours) };
  });
  const juste = ['ventes', 'benefice', 'urssaf', 'achats'].every((id) => { const e = etapes.find((x) => x.id === id); if (!e) return false; const p = publie[id]; return p == null ? (e.n === '' && e.t.trim() === '—') : (e.n === String(p) && e.t.includes(String(p))); });
  dit(etapes.length === 6 && etapes.every((e) => e.etat === 'fait') && juste, 'V chaque étape = la ligne publiée par son propriétaire, sinon « — »' + tag, { etapes, publie });
  dit(Object.values(publie).some((x) => x != null), 'V au moins une ligne recalculée et lue (la base du banc a des ventes)' + tag, publie);
  const gab = await o.pg.evaluate(() => document.querySelectorAll('.vrm-main [data-calcul-ferme]').length);
  dit(gab === 0 && acks.length === 1 && acks[0].id === ID, 'O après : plus aucun faux gabarit ; « vu » posté avec l’id du passage' + tag, { gab, acks });
  if (reduit) {
    const anim = await o.pg.evaluate(() => { const n = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).animationName : 'absent'; }; return { voile: n('.vrm-pc-voile'), carte: n('.vrm-pc-carte'), tete: n('.vrm-pc-robot .vrm-robot__tete'), yeux: n('.vrm-pc-robot .yeux'), reduit: document.querySelector('[data-passage-calculs]')?.getAttribute('data-passage-reduit') }; });
    dit(anim.reduit === '1' && ['voile', 'carte', 'tete', 'yeux'].every((k) => anim[k] === 'none'), 'M mouvement réduit : aucune animation', anim);
  }
  // Fermer, puis le serveur qui redit le passage (relecture forcée, `vu` oublié) : jamais remontré.
  await o.pg.click('[data-passage-fermer]').catch(() => {});
  await attendre(o.pg, () => !document.querySelector('[data-passage-calculs]'), 5000);
  etat.vu = false;
  await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm-abonnement-relire')));
  await o.pg.waitForTimeout(2500);
  const encore = await o.pg.evaluate(() => !!document.querySelector('[data-passage-calculs]'));
  dit(!encore, 'U une seule fois : relu, le passage ne se remontre pas sur cet appareil' + tag);
  if (!reduit) {
    etat.vu = true;
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    await o.pg.waitForTimeout(3500);
    dit(!(await o.pg.evaluate(() => !!document.querySelector('[data-passage-calculs]'))), 'U une page rouverte (« vu » au serveur) : aucun robot');
  }
  await o.ctx.close();
}

async function incoherent(nav, { W, sombre }) {
  const etat = { plan: 'extension', vu: false, incoherent: true };
  const o = await ouvrir(nav, { W: Number(W), sombre, b: laBase(etat), url: '/?tab=journee' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(4500);
  dit(!(await o.pg.evaluate(() => !!document.querySelector('[data-passage-calculs]'))), 'N calculs fermés lus + passage annoncé ⇒ aucun robot (ni relance)');
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const vue of VUES) {
      const [W, th] = vue.split('-'); const sombre = th === 'sombre';
      console.log(`\n── Passage à 19,99 € · ${W} · ${th}`);
      try { await scenario(nav, { W, sombre, vue }); } catch (e) { dit(false, 'scénario ' + vue, String(e && e.message || e)); }
    }
    console.log('\n── Mouvement réduit · 390');
    try { await scenario(nav, { W: 390, sombre: true, vue: '390-sombre', reduit: true }); } catch (e) { dit(false, 'mouvement réduit', String(e && e.message || e)); }
    console.log('\n── Serveur incohérent · 390');
    try { await incoherent(nav, { W: 390, sombre: true }); } catch (e) { dit(false, 'incohérent', String(e && e.message || e)); }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} passage-calculs : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
