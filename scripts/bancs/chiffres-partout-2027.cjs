// BANC « LES MÊMES CHIFFRES PARTOUT, AU PASSAGE DU NOUVEL AN » (1er janv. 2027)
//   node scripts/bancs/chiffres-partout-2027.cjs     (BANC_DIST=<dist> ; VUES=390-clair,… ; MOMENTS=minuit,… ; SCENARIOS=lu,muet,type)
// Un monde INVENTÉ (_monde-comptes-2027.cjs : un compte normal, un compte Pro Vinted, onze ventes autour de minuit) dont les totaux sont
// calculés à la main, hors de l'app. Chaque écran est comparé au centime à ces totaux, à quatre moments (heure de Paris) :
// 31 déc. 23 h 50 · 1er janv. 0 h 10 · 12 janv. 11 h · 1er févr. 9 h. Scénario `muet` : un compte dont les ventes ne sont jamais lues —
// aucun écran ne compte zéro pour lui, chacun le NOMME ou dit « au moins », et Cotisations donne le geste au lieu de « ça arrive ici ».
// Scénario `type` : VRM n'a jamais lu si les comptes sont Pro — dès 2027, « à déclarer » est « — » avec ses ventes à vérifier, jamais « 0,00 € ».
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const MOMENTS = { reveillon: '2026-12-31T22:50:00Z', minuit: '2026-12-31T23:10:00Z', janvier: '2027-01-12T10:00:00Z', fevrier: '2027-02-01T08:00:00Z' };
if (!process.env.FAUSSE_HEURE) {   // une horloge par processus : le même fichier, rejoué à chaque moment
  let pire = 0;
  for (const m of String(process.env.MOMENTS || Object.keys(MOMENTS).join(',')).split(',')) {
    console.log(`\n══ ${m} · ${MOMENTS[m]}`);
    const r = spawnSync(process.execPath, ['-r', path.join(__dirname, '_horloge-fausse.cjs'), __filename], { stdio: 'inherit', env: { ...process.env, FAUSSE_HEURE: MOMENTS[m] } });
    if (r.status !== 0) pire = 1;
  }
  process.exit(pire);
}
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le DOM des clients
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), { monde, jourParis } = require('./_monde-comptes-2027.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(d).slice(0, 300))); };
const egal = (m, lu, v) => dit(String(lu) === String(v), `${m} = ${v}`, `écran : ${lu}`);
const moisAvant = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
const jours7 = (j) => { const t = Date.parse(j + 'T12:00:00Z'), lundi = t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5; return Array.from({ length: 7 }, (_, i) => new Date(lundi + i * 864e5).toISOString().slice(0, 10)); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  for (const sc of String(process.env.SCENARIOS || 'lu,muet,type,jumelles').split(',')) for (const vue of String(process.env.VUES || '390-clair,1512-sombre').split(',')) {
    const W = Number(vue.split('-')[0]), muet = sc === 'muet', { b, vrai } = monde({ muet, sansType: sc === 'type', jumelles: sc === 'jumelles' }); b.garderEcritures = true;
    const { pg } = await P.ouvrir(nav, { W, sombre: /sombre/.test(vue), dsf: 1, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette });
    let gestion = null; pg.on('request', (r) => { if (!/app_data/.test(r.url()) || r.method() !== 'POST') return; try { const l = [].concat(JSON.parse(r.postData())).find((x) => x && x.id === 'vrm_gestion'); if (l) gestion = l.data; } catch (_) {} });   // ce que l'app publie pour le panneau de l'extension
    const q = `${vue} ${sc} ·`, auj = jourParis(Date.now()), ym = auj.slice(0, 7), an = auj.slice(0, 4), prec = moisAvant(ym);
    const aller = async (t) => { await pg.goto(`http://localhost:${P.PORT}/?tab=${t}`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); };
    // L'attribut `a` du premier élément VISIBLE de `sel` ; on attend qu'il soit posé, jusqu'à `ms`.
    const lire = async (sel, a, ms = 20000) => { const f = ([s, x]) => { const e = [...document.querySelectorAll(s)].find((y) => y.getClientRects().length && !y.closest('[hidden],[data-ecran-cache]')); return e && e.getAttribute(x) ? e.getAttribute(x) : null; };
      await pg.waitForFunction(f, [sel, a], { timeout: ms }).catch(() => {}); return pg.evaluate(f, [sel, a]); };
    const texte = () => pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
    const toucher = (sel) => pg.locator(sel).filter({ visible: true }).first().click({ timeout: 10000 }).catch(() => {});
    if (sc === 'type') {
      try {
        const faux = async (ou) => { const t = await texte(); dit(!/au moins\s+0(,00)?\s?€/i.test(t), `${q} ${ou} : jamais « au moins 0 € »`, (t.match(/.*au moins\s+0(,00)?\s?€.*/i) || [])[0]); };
        await aller('compta'); await lire('[data-arg-vendu]', 'data-arg-vendu'); await pg.waitForTimeout(1500); await faux('Argent');
        await aller('argent_declarer'); await lire('[data-cot-periode]', 'data-cot-periode');
        for (const k of [prec, ym]) {
          const a = await pg.evaluate((v) => { const s = document.querySelector('[data-cot-periode]'); if (!s || ![...s.options].some((o) => o.value === v)) return false; if (s.value !== v) { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } return true; }, k); if (!a) continue;
          await pg.waitForTimeout(1200); await faux(`Cotisations ${k}`);
          const g = await pg.evaluate(() => { const e = document.querySelector('[data-cot-ventes]'); return e ? { c: e.getAttribute('data-cot-ventes'), t: e.innerText } : null; });
          if (k < '2027') egal(`${q} Cotisations ${k} · 2026 : tout se déclare, type su ou pas`, g && g.c, vrai.declarer(k));
          else if (vrai.recu(k)) dit(g && /—/.test(g.t) && !/(^|\D)0,00\s?€/.test(g.t.split('\n').slice(0, 4).join(' ')), `${q} Cotisations ${k} · type pas lu : « — », jamais « 0,00 € » à déclarer`, g && g.t.replace(/\n+/g, '|'));
        }
        // Le pas-à-pas « Déclarer », sur le mois de 2027 : c'est là que le montant se recopie.
        if (ym >= '2027') {
          await aller('argent_declarer'); await lire('[data-cot-periode]', 'data-cot-periode'); await require('./_cotisations.cjs').ouvrirPas(pg, { attendre: 25000 }).catch(() => {});
          const D = () => pg.evaluate(() => { const e = document.querySelector('[data-dg-ca]'), p = document.querySelector('[data-dg-periode]'), x = document.querySelector('[data-echeance-ca]'); return e ? { ca: e.getAttribute('data-dg-ca'), per: p && p.getAttribute('data-dg-periode'), verif: (document.querySelector('[data-precompte-averifier]') || { getAttribute: () => null }).getAttribute('data-precompte-averifier'), ech: x && x.getAttribute('data-echeance-ca'), t: e.innerText } : null; });
          await pg.waitForFunction(() => document.querySelector('[data-dg-ca]'), null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1000); const d = await D();
          if (d && d.per && d.per >= '2027') dit(d.ca === '' && Number(d.verif) === vrai.recu(d.per) && !/0,00/.test(d.t) && d.ech !== '0', `${q} pas-à-pas ${d.per} · type pas lu : « — » et ${vrai.recu(d.per)} c à vérifier, jamais « 0,00 € »`, JSON.stringify(d));
          else if (d) egal(`${q} pas-à-pas ${d.per} · 2026 se déclare en entier`, d.ca, vrai.declarer(d.per)); else dit(false, `${q} le pas-à-pas s'ouvre`);
        }
      } catch (e) { dit(false, `${q} s'exécute`, e.message); }
      await pg.context().close().catch(() => {}); continue;
    }
    try {
      // ── AUJOURD'HUI ──
      await aller('journee'); const sem = jours7(auj), sVendu = sem.reduce((t, j) => t + vrai.vendu(j), 0);
      if (!muet) egal(`${q} Aujourd'hui · vendu cette semaine`, await lire('[data-v2-bloc="chiffres"]', 'data-v4-vendu'), sVendu);
      else { await pg.waitForFunction(() => /compte_muet|il manque 1 compte/.test((document.querySelector('[data-v2-bloc="chiffres"]') || {}).innerText || ''), null, { timeout: 30000 }).catch(() => {});
        const t = await pg.evaluate(() => (document.querySelector('[data-v2-bloc="chiffres"]') || {}).innerText || ''); dit(/compte_muet|il manque 1 compte/.test(t) && !/(^|\D)0,00/.test(t), `${q} Aujourd'hui dit le compte pas lu, jamais « 0,00 € »`, t); }
      for (const [p, v] of [['jour', vrai.vendu(auj)], ['semaine', sVendu], ['mois', vrai.vendu(ym)]]) {
        await toucher(`[data-v4-ind-p="${p}"]`); const s = `[data-v4-ind-periode="${p}"] [data-v4-ind-cle="ca"]`;
        if (!muet) egal(`${q} Aujourd'hui · CA ${p}`, Math.round(Number(await lire(s, 'data-v4-ind-v')) * 100), v);   // l'attribut est en euros
        else { const t = await pg.locator(s).filter({ visible: true }).first().innerText().catch(() => ''), n = await lire(s, 'data-v4-ind-v', 1500);   // « — » et le compte nommé, ou un montant DIT incomplet ; jamais un zéro
          dit(n === null ? /compte_muet|incomplet/.test(t) : Number(n) > 0 && /incomplet/.test(t), `${q} Aujourd'hui · CA ${p} : manque dit, jamais zéro`, t.replace(/\n+/g, '|')); }
      }
      // ── ARGENT ──
      await aller('compta');
      if (muet && !vrai.vendu(ym)) {   // un mois sans vente lue : « — » et le compte à ouvrir, jamais 0 €
        await pg.waitForFunction(() => /1 compte pas lu/.test((document.querySelector('.vrm-main') || {}).innerText || ''), null, { timeout: 30000 }).catch(() => {});
        const t = await texte(); dit(await lire('[data-q4-cle="vendu"]', 'data-q4-c', 1500) === null && /1 compte pas lu/.test(t), `${q} Argent · mois sans vente lue : « — » et « 1 compte pas lu »`, t.replace(/\n+/g, '|'));
      } else egal(`${q} Argent · vendu du mois`, await lire('[data-arg-vendu]', 'data-arg-vendu'), vrai.vendu(ym));
      if (muet && W >= 744) {   // (1er janv. 2027) la carte Bénéfice : « — » ne se pose jamais SUR sa raison
        const g = await pg.evaluate(() => { const h = [...document.querySelectorAll('[data-arg-heros]')].find((e) => e.getClientRects().length); const a = h && h.querySelector('.n-v4-inconnu'), b = h && h.querySelector('.n-v4a-raison'); if (!a || !b) return null;
          const bo = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((x) => x.width > 1 && x.height > 1); }, A = a.getBoundingClientRect(), B = bo(b); return { a: [A.top, A.bottom].map(Math.round), b: [Math.min(...B.map((x) => x.top)), Math.max(...B.map((x) => x.bottom))].map(Math.round), x: B.some((r) => r.left < A.right && r.right > A.left && r.top < A.bottom && r.bottom > A.top) }; });
        if (g || !vrai.vendu(ym)) dit(g && !g.x, `${q} Argent · Bénéfice : « — » et sa raison ne se recouvrent pas`, JSON.stringify(g)); }
      if (muet && vrai.vendu(ym)) dit(/au moins/.test(await pg.locator('[data-arg-vendu]').filter({ visible: true }).first().innerText().catch(() => '')), `${q} Argent · vendu dit « au moins »`);
      if (!muet) {
        egal(`${q} Argent · ventes du mois`, await lire('[data-arg-vendu]', 'data-arg-ventes'), vrai.nVendu(ym));
        egal(`${q} Argent · reçu du mois`, await lire('[data-q4-cle="recu"]', 'data-q4-c'), vrai.recu(ym));
        if (vrai.recu(ym)) egal(`${q} Argent · bénéfice du mois (reçu − achats − 12,3 %)`, await lire('[data-arg-heros="benefice"]', 'data-arg-heros-cents'), vrai.marge(ym) - Math.round(vrai.recu(ym) * 0.123));
      } else dit(await lire('[data-q4-cle="recu"]', 'data-q4-c', 3000) === null, `${q} Argent · reçu : « — », jamais zéro`);
      // ── COTISATIONS ──
      await aller('argent_declarer');
      if (!muet) {
        await lire('[data-cot-periode]', 'data-cot-periode');
        egal(`${q} Cotisations · reçu en ${an}`, await lire('[data-dg-annee-recue]', 'data-dg-annee-recue'), vrai.recu(an));
        for (const k of [prec, ym]) {
          const a = await pg.evaluate((v) => { const s = document.querySelector('[data-cot-periode]'); if (!s || ![...s.options].some((o) => o.value === v)) return false; if (s.value !== v) { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); } return true; }, k);
          if (!a) { dit(false, `${q} Cotisations propose ${k}`); continue; }
          await pg.waitForFunction((v) => { const e = document.querySelector('[data-cot-periode-vue]'); return e && e.getAttribute('data-cot-periode-vue') === v; }, k, { timeout: 8000 }).catch(() => {});
          const par = await pg.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('[data-cot-compte][data-cot-ca]')) o[e.getAttribute('data-cot-compte')] = Number(e.getAttribute('data-cot-ca')); const s = document.querySelector('[data-cot-ventes]'); return { par: o, tot: s && Number(s.getAttribute('data-cot-ventes')), couvert: s && Number(s.getAttribute('data-cot-couvert')), txt: s ? s.innerText : '' }; });
          egal(`${q} Cotisations ${k} · à déclarer (tous en 2026 ; sans le compte Pro dès 2027)`, par.tot, vrai.declarer(k));
          egal(`${q} Cotisations ${k} · déjà couvert par Vinted (compte Pro, dès 2027)`, par.couvert, vrai.parVinted(k));
        }
      } else {
        await pg.waitForFunction(() => document.querySelector('[data-dg-question="comptes"]'), null, { timeout: 30000 }).catch(() => {});
        const t = await texte(); dit(/compte_muet/.test(t), `${q} Cotisations nomme le compte pas lu`, t.replace(/\n+/g, '|'));
        dit(await pg.locator('a[data-dg-question-geste="comptes"][href="https://www.vinted.fr"]').count() > 0, `${q} Cotisations : le geste ouvre Vinted`);
        dit(!/ça arrive ici\.|Ouvre Ventes une fois|Pas encore calculé/.test(t), `${q} Cotisations : aucune promesse sans fin`, (t.match(/.*(ça arrive ici\.|Ouvre Ventes une fois|Pas encore calculé).*/) || [])[0]);
      }
      // ── VENTES ──
      await aller('ventes');
      if (W < 600) { const n = await lire('[data-vq-toutes]', 'data-colis-onglet-n'); egal(`${q} Ventes · toutes`, n, vrai.nVendu('20')); }
      if (muet) { await pg.waitForFunction(() => document.querySelector('[data-vide-pas-lu]'), null, { timeout: 20000 }).catch(() => {});
        const t = await pg.evaluate(() => { const m = document.querySelector('.vrm-main') || document.body; return m.innerText; });
        dit(/compte_muet/.test(t) && !/Rien à envoyer|Aucun colis à envoyer\s|ne te demande aucun envoi/.test(t), `${q} Ventes : le compte pas lu est nommé, jamais « Rien à envoyer »`, t.replace(/\n+/g, '|')); }
      // ── STATISTIQUES ──
      if (!muet) {
        await aller('dashboard');
        egal(`${q} Statistiques · vendu depuis le début`, await lire('[data-gx-mur]', 'data-gx-total'), vrai.vendu('20'));
        const d30 = Array.from({ length: 30 }, (_, i) => jourParis(Date.now() - i * 864e5));
        egal(`${q} Statistiques · 30 derniers jours`, await lire('[data-ps-mois]', 'data-ps-mois'), d30.reduce((t, j) => t + vrai.vendu(j), 0));
        const mois = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-sa-bloc="mois"] [data-sg-mois], [data-sa-bloc="mois"][data-sg-mois]')].map((e) => [e.getAttribute('data-sg-mois'), Number(e.getAttribute('data-sg-v'))])));
        for (const k of [prec, ym]) if (k in mois) egal(`${q} Statistiques · mois ${k}`, mois[k], vrai.vendu(k));
      }
      // ── STOCK : le même nombre d'articles en ligne sur Aujourd'hui, Annonces et Stock ──
      if (!muet) {
        const stock = async () => { const f = () => { const m = /Articles\n+([\d\s\u202f]+)\n/.exec((document.querySelector('.vrm-main') || {}).innerText || ''); return m ? m[1].replace(/\D/g, '') : null; }; await pg.waitForFunction(f, null, { timeout: 20000 }).catch(() => {}); return pg.evaluate(f); };
        await aller('journee'); egal(`${q} Aujourd'hui · en ligne`, await lire('[data-v4-info-n]', 'data-v4-info-n'), vrai.nEnLigne);
        await aller('garage'); egal(`${q} Stock · articles`, await stock(), vrai.nEnLigne);
        await aller('annonces'); egal(`${q} Annonces · en ligne`, W < 600 ? await lire('[data-eg-segment="enligne"]', 'data-eg-segment-n') : await lire('[data-px-onglet="enligne"]', 'data-px-onglet-n'), vrai.nEnLigne);
        if (W < 600) { const av = Math.round(vrai.valeurEnLigne / 100), ta = (await texte()).replace(/[\s\u202f\u00a0]/g, ''); dit(ta.includes(av + '€') || ta.includes((vrai.valeurEnLigne / 100).toFixed(2).replace('.', ',') + '€'), `${q} Annonces · valeur en vente = ${av} €`, ta.slice(0, 300)); }   // l'ordinateur n'affiche pas ce total
      }
      // ── LE PANNEAU DE L'EXTENSION : le fichier LIVRÉ (vrm-gestion-regles.js) sur ce que l'app vient de publier ──
      if (!muet) {
        await aller('ventes'); for (let i = 0; i < 60 && !(gestion && gestion.s); i++) await pg.waitForTimeout(1000);
        const G = new Function(require('fs').readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'vrm-gestion-regles.js'), 'utf8') + ';return __vrmGestionRegles;')();
        const X = { main: b.main[0].data, pub: gestion, ext: null }, C = G.modeleCompta({ ...X, maintenant: Date.now() });
        for (const k of [prec, ym, an]) { const Q = G.quatreCarres({ ...X, s: gestion && gestion.s, periode: k, maintenant: Date.now() }), c = (x) => (x ? Math.round(x.v * 100) : null);
          // Une période à 0 dont la lecture date d'avant son début est « — » (src/periodeLue.js) ; ici tout vient d'être relu.
          egal(`${q} Panneau · vendu ${k}`, c(Q.vendu), vrai.vendu(k)); egal(`${q} Panneau · reçu ${k}`, c(Q.recu), vrai.recu(k)); }
        for (const k of [prec, ym]) { const l = C.suivi.lignes.find((x) => x.yms.includes(k)); if (l) egal(`${q} Panneau · à déclarer ${k}`, Math.round(l.caCalc * 100), vrai.declarer(k)); }
      }
    } catch (e) { dit(false, `${q} s'exécute`, e.message); }
    await pg.context().close().catch(() => {});
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
