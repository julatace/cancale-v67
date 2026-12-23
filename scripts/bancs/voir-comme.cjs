require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  VOIR COMME — le propriétaire regarde VRM comme un client (23 déc. 2026). Julien : « mettre un mode gratuit, 9,99,
//  19,99 et 24,99, comme ça je vois comment le site est en fonction de toutes les offres, pour voir s'il y a pas de bug ».
//  Base INVENTÉE (design-passe). Le faux serveur de `mode=abonnement` applique la VRAIE règle (api/_lib/voir-comme.js +
//  droitsDuPlan) à l'en-tête que l'app envoie : sans en-tête ⇒ propriétaire ; avec ⇒ le client de la vue.
//    R  référence : propriétaire, Aujourd'hui dit le vrai « Vendu » (data-carte-valeur) ;
//    V  vue « 9,99 € » posée : la bande fixe le dit sur l'écran, l'en-tête part vers /api/, Argent est remplacé par la
//       carte d'offre (`data-calculs-ferme`), le vrai « Vendu » n'est NULLE PART (DOM, attributs, réponses réseau) ;
//    Q  « Revenir à mon compte » : la bande disparaît, l'en-tête ne part plus, le vrai « Vendu » revient ;
//    X  la vue expire (2 h) : plus d'en-tête, plus de bande ;
//    C  une capture d'Aujourd'hui pour chaque vue (gratuit, 9,99, 19,99, 24,99, créateur, ancien abonné).
//  `BANC_DIST=…` juge un autre build (mutation : l'en-tête jamais posé ⇒ rouge attendu). `SHOTS=dossier`.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, chromium, UID, PORT } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-voir-comme');
fs.mkdirSync(SHOTS, { recursive: true });
const W = Number(process.env.BANC_LARGEUR || 390);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const attendre = async (pg, f, ms = 25000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const pageAplatie = () => { const out = [document.body.innerText]; for (const el of document.querySelectorAll('*')) for (const a of el.attributes) out.push(a.value); return out.join('|').replace(/[\s\u00a0\u202f]/g, ''); };
const formes = (c) => { const n = Number(c); if (!Number.isFinite(n) || n <= 0) return []; const e = Math.floor(n / 100), ct = String(n % 100).padStart(2, '0'); const mil = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ''); return [`${mil(e)},${ct}€`, `${mil(e)}€`, `${e}.${ct}`]; };

(async () => {
  const vc = await import(path.join(__dirname, '../../api/_lib/voir-comme.js'));
  const pr = await import(path.join(__dirname, '../../api/_lib/plan-regle.js'));
  const entetes = [];
  const leServeur = (h) => {
    const v = h['x-vrm-voir-comme'];
    entetes.push(v || null);
    const r = vc.appliquerVoirComme({ headers: h }, { proprietaire: true, obligatoire: true, acces: true });
    if (r.refus) return { __status: r.status, ok: false, raison: r.raison };
    if (!r.vue) return { ok: true, proprietaire: true, acces: true, plan: 'illimite', voirComme: null };
    const plan = vc.planDeVue(r.vue);
    const ligne = vc.ligneSimulee(r.vue);
    return { ok: true, proprietaire: false, acces: true, lecture: true, configure: true, plan, statut: ligne ? ligne.statut : null, finPeriode: ligne ? ligne.fin_periode : null, droits: pr.droitsDuPlan(plan), voirComme: r.vue };
  };
  const laBase = () => { const b = base({ comptes: 1, formeReelle: true }); b.abonnement = leServeur; return b; };
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const ouvrirEcran = async (tab, { vue = null, expire = false } = {}) => {
    const o = await ouvrir(nav, { W, sombre: true, b: laBase(), url: '/?tab=journee', dsf: process.env.SHOTS ? 2 : 1 });
    const reseau = [];
    o.pg.on('response', async (r) => { try { if (/\/(rest|api)\//.test(r.url())) reseau.push(await r.text()); } catch (_) {} });
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    if (vue) {
      await o.pg.evaluate(({ vue, expire, uid }) => { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); localStorage.setItem('vrm_voir_comme', JSON.stringify({ vue, uid: (s && s.user && s.user.id) || uid, jusqua: Date.now() + (expire ? -1000 : 3600e3) })); }, { vue, expire, uid: UID });
    }
    entetes.length = 0;
    await o.pg.goto(o.pg.url().replace(/\?.*$/, '') + `?tab=${tab}`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    await o.pg.waitForTimeout(5000);
    return { ...o, reseau };
  };
  try {
    // R
    let o = await ouvrirEcran('journee');
    await attendre(o.pg, () => { const e = document.querySelector('[data-carte-chiffre="vendu"]'); return e && /\d/.test(e.getAttribute('data-carte-valeur') || ''); });
    const ref = await o.pg.evaluate(() => { const e = document.querySelector('[data-carte-chiffre="vendu"]'); return e ? e.getAttribute('data-carte-valeur') : null; });
    const interdits = formes(ref);
    dit(interdits.length > 0, 'R propriétaire : le vrai « Vendu » est lu', ref);
    await o.ctx.close();
    // V
    o = await ouvrirEcran('journee', { vue: 'extension' });
    const bande = await o.pg.evaluate(() => { const b = document.querySelector('[data-voir-comme-bande]'); if (!b) return null; const r = b.getBoundingClientRect(); return { vue: b.getAttribute('data-voir-comme-bande'), top: r.top, h: r.height, fixe: getComputedStyle(b).position, texte: b.innerText }; });
    dit(bande && bande.vue === 'extension' && !/vc\./.test(bande.texte) && /9,99/.test(bande.texte) && bande.fixe === 'fixed' && bande.top <= 1 && bande.h >= 30, 'V la bande fixe dit la vue', bande);
    dit(entetes.includes('extension'), 'V l’en-tête part vers le serveur', entetes);
    await attendre(o.pg, () => { const e = document.querySelector('[data-carte-chiffre="vendu"]'); return !!e; }, 15000);
    const platJ = await o.pg.evaluate(pageAplatie);
    await o.pg.screenshot({ path: path.join(SHOTS, `vue-extension-journee-${W}.png`) });
    await o.pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'compta' })); } catch (_) {} });
    await attendre(o.pg, () => !!document.querySelector('[data-calculs-ferme]'), 15000);
    const argent = await o.pg.evaluate(() => ({ ferme: !!document.querySelector('[data-calculs-ferme]'), compta: !!document.querySelector('[data-ecran-compta], .vrm-compta') }));
    const platA = await o.pg.evaluate(pageAplatie);
    await o.pg.screenshot({ path: path.join(SHOTS, `vue-extension-argent-${W}.png`) });
    const fuites = interdits.filter((x) => platJ.includes(x) || platA.includes(x));
    const fuitesNet = interdits.filter((x) => o.reseau.some((t) => t.replace(/[\s\u00a0\u202f]/g, '').includes(x)));
    dit(argent.ferme, 'V Argent remplacé par la carte d’offre', argent);
    dit(fuites.length === 0 && fuitesNet.length === 0, 'V le vrai « Vendu » nulle part (DOM, réseau)', { fuites, fuitesNet });
    // Q
    await o.pg.locator('[data-voir-comme-quitter]').click({ timeout: 5000 }).catch(() => {});
    await o.pg.waitForTimeout(1500);
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    entetes.length = 0;
    await o.pg.goto(o.pg.url().replace(/\?.*$/, '') + '?tab=journee', { waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(5000);
    await attendre(o.pg, (r) => { const e = document.querySelector('[data-carte-chiffre="vendu"]'); return e && e.getAttribute('data-carte-valeur') === r; }, 20000, ref);
    const apres = await o.pg.evaluate(() => ({ bande: !!document.querySelector('[data-voir-comme-bande]'), cle: localStorage.getItem('vrm_voir_comme'), v: (document.querySelector('[data-carte-chiffre="vendu"]') || { getAttribute: () => null }).getAttribute('data-carte-valeur') }));
    dit(!apres.bande && apres.cle === null && apres.v === ref && !entetes.some(Boolean), 'Q revenir : bande partie, plus d’en-tête, le vrai « Vendu » revient', { apres, entetes });
    await o.ctx.close();
    // X
    o = await ouvrirEcran('journee', { vue: 'pro', expire: true });
    const x = await o.pg.evaluate(() => ({ bande: !!document.querySelector('[data-voir-comme-bande]'), cle: localStorage.getItem('vrm_voir_comme') }));
    dit(!x.bande && x.cle === null && !entetes.some(Boolean), 'X après 2 h, la vue s’arrête seule', { x, entetes });
    await o.ctx.close();
    // C
    for (const v of vc.IDS_VOIR_COMME) {
      o = await ouvrirEcran('journee', { vue: v });
      const b = await o.pg.evaluate(() => (document.querySelector('[data-voir-comme-bande]') || {}).innerText || '');
      await o.pg.screenshot({ path: path.join(SHOTS, `vue-${v}-${W}.png`) });
      dit(b.length > 0 && entetes.includes(v), `C vue « ${v} » : bande et en-tête`, { b, entetes });
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); try { srv.close(); } catch (_) {} }
  console.log(`${ko ? '❌' : '✅'} voir-comme : ${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
