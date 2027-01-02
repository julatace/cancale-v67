// (29 déc., v18-stats) LES BOUTONS DE « STATISTIQUES », AU VRAI CLIC. Julien : « le bouton sortir des statistiques ne marche pas. J'en ai
// marre que tous les boutons ne marchent pas », « il faut que tout soit parfait ».
//  Le vrai panneau (harnais de grand-panneau.cjs), une base INVENTÉE (_gestion-donnees.cjs, rien de réel), à 1512 et 390 :
//   · CHAQUE bouton de la page Statistiques (périodes, ‹ ›, sites, chaque cadre, son ⤢) est touché à la SOURIS (ou au doigt), pas par
//     `element.click()` : un vrai appui, un vrai relâché, au centre du bouton. Après UN appui, quelque chose de visible a changé (la vue,
//     un data-*), sinon le bouton est « mort » ;
//   · ouvert en grand, « ‹ Statistiques » ramène à la page en UN appui, même quand la souris est passée sur le dessin ;
//   · toucher une marque ouvre SES chiffres (vendu, ventes, prix moyen, bénéfice brut sur les prix d'achat connus, couverture nommée) ;
//   · aucun « 1 jours », « 0 jours », « 1 ventes » ; un solde lu il y a plus d'un jour se dit « dernier relevé le … », atténué.
//  node scripts/bancs/stats-boutons.cjs   VUES=1512,390   SHOTS=<dossier>   BANC_EXT=<arbre d'avant>/vinted-sync-extension (rouge attendu)
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const { chromium } = require('playwright'), { base } = require('./_gestion-donnees.cjs');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-accueil.js'].filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const D = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '..', '..', 'src/gestionExt/deltas.js')], bundle: true, write: false, format: 'iife', globalName: 'GD' }).outputFiles[0].text;
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600)}`); };
const J = 864e5;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const vue of (process.env.VUES || '1512,390').split(',')) {
    const L = Number(vue) || 1512, tel = L < 600, B = base('moyen', {});
    // Le solde Vinted relu il y a 41 jours (la photo de Julien, « Lu le 18 nov. ») : il ne se dit plus jamais comme le chiffre d'aujourd'hui.
    B.pm = { lignes: [{ id: 'harvest_111_billing', main: { amount: '70.00', currency_code: 'EUR' }, escrow: { amount: '2538.90', currency_code: 'EUR' }, cap: new Date(Date.now() - 41 * J).toISOString() }], comptes: [{ uid: '111', login: 'shop_sophie' }] };
    const LI = JSON.parse(JSON.stringify(LISTES));
    const t = await ouvrir(nav, { scheme: 'dark', largeur: L, hauteur: tel ? 844 : 900, mobile: tel, L: LI }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = []; t.pg.on('pageerror', (e) => err.push(e.message)); t.pg.on('console', (m) => { if (/\[VRM/.test(m.text())) err.push('console: ' + m.text().slice(0, 300)); });
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#445"/></svg>' }));
    await R(([b, D]) => {
      window.__b = b; const GD = new Function(D + ';return GD')(), a = window.chrome.runtime.sendMessage;
      const offre = { etat: 'lu', plan: 'pro', comptes: null, quotas: null, droits: { plateformes: ['vinted'], stock: true, compta: true, numerosVrm: true, kops: true }, prix: {}, at: Date.now() };
      window.chrome.runtime.sendMessage = (m, cb) => a(m, cb ? (r) => {
        if (m.action === 'etat') r.offre = offre;
        if (m.action === 'offresCompte') r = { ok: true, connecte: true, plan: 'pro', actif: true, statut: 'active', droits: offre.droits, grille: {} };
        if (m.action === 'gestionLire') r = m.quoi === 'mois' ? { ok: true, m: b.pub ? b.pub.m : {} } : m.quoi === 'stats' ? { ok: true, s: b.s } : { ok: true, main: b.main, pub: b.pub ? { ...b.pub, m: undefined } : null, ext: b.ext, pm: b.pm };
        if (m.action === 'gestionPoser') { b.ext = GD.ligneAvecGeste(b.ext, { declare: m.declare || null, annuler: m.annuler || null, reglage: m.reglage || null }); r = { ok: true, ext: b.ext }; }
        cb(r); } : undefined);
    }, [JSON.parse(JSON.stringify(B)), D]);
    const SR = "document.getElementById('vrm-badge').shadowRoot";
    const clicJs = (s) => R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, s);
    // LE VRAI APPUI : le bouton est amené dans l'écran, puis un appui (souris ou doigt) au centre de ce qui est VRAIMENT dessous.
    const appui = async (s, i = 0) => {
      const p = await R(([s, i]) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelectorAll(s)[i]; if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'nearest' }); const b = e.getBoundingClientRect(); return b.width && b.height ? [b.left + b.width / 2, b.top + b.height / 2] : null; }, [s, i]);
      if (!p) return false; await w(60);
      const q = await R(([s, i]) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelectorAll(s)[i]; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [s, i]);
      if (tel) await t.pg.touchscreen.tap(q[0], q[1]); else { await t.pg.mouse.move(q[0], q[1], { steps: 4 }); await t.pg.mouse.click(q[0], q[1]); }
      return true;
    };
    const etat = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot, g = r.querySelector('.ge9'); if (!g) return ''; let h = 0; const s = g.outerHTML.replace(/ data-tip="[^"]*"/g, ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + (r.querySelector('[data-ge-scene]') ? r.querySelector('[data-ge-scene]').getAttribute('data-ge-scene') : ''); });
    const texte = () => R(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('.ge9'); return c ? c.innerText.replace(/[\u00a0\u202f\s]+/g, ' ') : ''; });
    const onglet = async (k) => { if (tel) { await clicJs('[data-vx-plus]'); await w(250); } await clicJs(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(500); };
    const b0 = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b0); await t.pg.mouse.click(...b0); await w(700); await clicJs('[data-vx-maj]'); await w(400);
    await onglet('statistiques');
    const shot = async (nom) => { if (!process.env.SHOTS) return; fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ path: path.join(process.env.SHOTS, `ext-${vue}-${nom}.png`) }); };
    ok(!!(await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('.ge9[data-ge9="statistiques"]'))), `${vue} : la page Statistiques est montée`);
    await shot('page');

    // 1. « ‹ Statistiques » : ouvrir l'Évolution en grand (⤢), passer sur le dessin, puis UN appui sur le retour.
    for (const id of ['cumul', 'periode', 'marque', 'delai', 'prix']) {
      const n = await R((id) => document.getElementById('vrm-badge').shadowRoot.querySelectorAll(`[data-ge-graphe="${id}"] .ge-ag`).length, id); if (!n) continue;
      await appui(`[data-ge-graphe="${id}"] .ge-ag`); await w(350);
      const ouvert = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-scene]'); return e ? e.getAttribute('data-ge-scene') : null; });
      ok(ouvert === id, `${vue} · ${id} : ⤢ l'ouvre en grand en un appui`, ouvert);
      if (ouvert !== id) continue;
      if (id === 'cumul') await shot('evolution-grand');
      // la souris traverse le dessin (le survol, le point choisi) avant d'aller au retour
      const g = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-scene] [data-ge-grand]'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      if (g) { if (tel) await t.pg.touchscreen.tap(g[0], g[1]); else { await t.pg.mouse.move(g[0], g[1], { steps: 5 }); await t.pg.mouse.down(); await t.pg.mouse.up(); await w(120); } }
      await appui('[data-ge-fermer]'); await w(350);
      const ferme = await R(() => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-scene]') && !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-graphe]'));
      ok(ferme, `${vue} · ${id} : « ‹ Statistiques » ramène à la page en UN appui`);
      if (!ferme) { await clicJs('[data-ge-fermer]'); await w(300); }
    }

    // 2. LE BALAYAGE : chaque bouton de la page, un vrai appui, quelque chose de visible change.
    const liste = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, g = r.querySelector('.ge9'); const L = [];
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      g.querySelectorAll('button, a[href], [data-ge-sujet], [role="tab"], [role="radio"]').forEach((e) => { if (e.disabled || !vis(e) || e.closest('[data-ge-scene]')) return; const at = [...e.attributes].filter((a) => /^data-ge-|^aria-label$/.test(a.name)).map((a) => `[${a.name}="${a.value.replace(/"/g, '\\"')}"]`).join(''); if (!at) return; const s = `.ge9 ${e.tagName.toLowerCase()}${at}`; const i = [...g.querySelectorAll(s.slice(5))].indexOf(e); L.push([s, Math.max(0, i), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40)]); });
      return L; });
    const morts = [];
    for (const [s, i, nom] of liste) {
      const avant = await etat(); if (!(await appui(s, i))) continue; await w(320);
      const apres = await etat();
      if (apres === avant) morts.push(nom || s);
      // retour à la page : un cadre ouvert se ferme au vrai appui (il est jugé plus haut), une période revient à « Année ».
      if (await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-scene]'))) { await appui('[data-ge-fermer]'); await w(300); if (await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-scene]'))) { morts.push('‹ Statistiques (après ' + (nom || s) + ')'); await clicJs('[data-ge-fermer]'); await w(300); } }
    }
    // (31 déc., une barre de période) les autres raccourcis et « du … au … » vivent sous « Choisir les dates » : on l'ouvre, et CHACUN de
    //    ses boutons passe le même vrai appui (aucun n'échappe au balayage).
    const ouvreDates = async () => { if (!(await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-r="moisDernier"]')))) { await appui('[data-ge-dates]'); await w(320); } };
    await ouvreDates();
    for (const k of ['ceMois', 'moisDernier', 'cetteAnnee', 'anneeDerniere']) { await clicJs('[data-ge-p="annee"]'); await w(250); await ouvreDates(); const s = `.ge9 button[data-ge-r="${k}"]`; const avant = await etat(); if (!(await appui(s))) { morts.push(s + ' (absent)'); continue; } await w(320); if ((await etat()) === avant) morts.push(s); liste.push([s, 0, k]); }
    ok(liste.length >= 20 && !morts.length, `${vue} : ${liste.length} boutons touchés, aucun mort`, morts);
    await clicJs('[data-ge-p="annee"]'); await w(300);

    // 3. LES MOTS : aucun pluriel faux, jamais « 0 jours ».
    for (const p of ['annee', 'mois', 'tout']) { await clicJs(`[data-ge-p="${p}"]`); await w(300); const x = await texte(); const faux = x.match(/(?<![\d,.])(0|1) (jours|ventes|articles|marques|colis)\b|\b1 j(ours)? et plus/g); ok(!faux, `${vue} · ${p} : aucun « 1 jours », « 0 jours », « 1 ventes »`, faux); }
    await clicJs('[data-ge-p="annee"]'); await w(300);

    // 4. LE SOLDE D'IL Y A 41 JOURS : « dernier relevé le … », atténué, jamais comme un chiffre d'aujourd'hui.
    const solde = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const L = [...r.querySelectorAll('[data-ge-solde]')]; return L.map((e) => ({ k: e.getAttribute('data-ge-solde'), ancien: e.getAttribute('data-ge-ancien'), t: e.innerText.replace(/\s+/g, ' ') })); });
    const txt = await texte();
    if (/Lu le|dernier relevé/i.test(txt)) ok(solde.length > 0 && solde.every((s) => s.ancien === '1' && /dernier relevé le/i.test(s.t)) && !/Lu le \d/.test(txt), `${vue} : le solde lu il y a 41 jours dit « dernier relevé le … », atténué`, { solde, extrait: (txt.match(/.{0,60}(Lu le|dernier relevé).{0,40}/i) || [''])[0] });

    // 4 bis. LE MONTANT D'UN CLASSEMENT n'est pas le vendu : « marque connue pour K ventes sur N · X vendus en tout ».
    { const c = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-graphe="marque"] header small'); return e ? e.innerText.replace(/[\u00a0\u202f\s]+/g, ' ') : null; });
      if (c != null) ok(/marque connue : [\d ]+ sur [\d ]+ · .*en tout/.test(c) || /^\d+ ventes?$/.test(c), `${vue} : la carte Marques dit sur combien de ventes la marque est connue, et le vendu en tout`, c); }
    // 6. LES DATES (29 déc.) : « Mois dernier » et « du 1er au dernier jour » = exactement la vue Mois du mois d'avant (‹).
    { const lit = () => R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-periode-type]'); return e ? { p: e.getAttribute('data-ge-periode-type'), c: Number(e.getAttribute('data-ge-total')), n: Number(e.getAttribute('data-ge-n')) } : null; });
      await appui('[data-ge-p="mois"]'); await w(300); await appui('[data-ge-va="-1"]'); await w(300);
      const M = await lit(); await ouvreDates(); await appui('[data-ge-r="moisDernier"]'); await w(300); const R1 = await lit();
      ok(!!M && M.p === 'mois' && M.n > 0 && !!R1 && R1.p === 'plage' && R1.c === M.c && R1.n === M.n, `${vue} : « Mois dernier » = ${R1 && R1.n} ventes, ${R1 && R1.c} c, exactement la vue Mois`, [M, R1]);
      const d = new Date(), de = new Date(d.getFullYear(), d.getMonth() - 1, 1), fin = new Date(d.getFullYear(), d.getMonth(), 0), iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      await appui('[data-ge-r="7j"]'); await w(300);
      await R(([a, b]) => { const r = document.getElementById('vrm-badge').shadowRoot; r.querySelector('[data-ge-du]').value = a; r.querySelector('[data-ge-au]').value = b; }, [iso(fin), iso(de)]);
      await appui('[data-ge-plage-ok]'); await w(300); const R2 = await lit();
      const nom = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-plage-nom]'); return e ? e.textContent.replace(/[\u00a0\u202f]/g, ' ') : ''; });
      ok(!!R2 && R2.p === 'plage' && R2.c === M.c && R2.n === M.n && /^du 1 .* au 3[01] /.test(nom), `${vue} : du … au … (dans le désordre) = la même chose, « ${nom} »`, [R2, nom]);
      await shot('plage'); await appui('[data-ge-p="annee"]'); await w(300); }
    // 5. LA MARQUE CHOISIE : toucher une marque ouvre SES chiffres.
    const nM = await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ge-graphe="marque"]').length);
    if (nM) {
      await appui('[data-ge-graphe="marque"] .ge-ag'); await w(350);
      const marques = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ge-scene] [data-ge-marque]')].map((e) => e.getAttribute('data-ge-marque')));
      ok(marques.length >= 1, `${vue} : la carte Marques en grand liste les marques de la période (une seule en début d’année)`, marques);
      if (marques.length) {
        const m = marques[0]; await appui(`[data-ge-scene] [data-ge-marque="${m.replace(/"/g, '\\"')}"]`); await w(350);
        const f = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-fiche-marque]'); return e ? { m: e.getAttribute('data-ge-fiche-marque'), n: e.getAttribute('data-ge-n'), c: e.getAttribute('data-ge-c'), k: e.getAttribute('data-ge-k'), t: e.innerText.replace(/\s+/g, ' ') } : null; });
        const att = await R((m) => { const G = globalThis.__vrmGestionRegles; return null; }, m);
        ok(!!f && f.m === m && Number(f.n) > 0 && /prix moyen/i.test(f.t) && /sur \d+ prix d.achat connus|aucun prix d.achat connu/i.test(f.t), `${vue} : « ${m} » touchée ⇒ SES chiffres (ventes, vendu, prix moyen, bénéfice et sa couverture)`, f);
        await shot('marque-choisie');
      }
      await appui('[data-ge-fermer]'); await w(300);
    }
    ok(!err.length, `${vue} : aucune erreur de page`, err); await t.pg.close();
  }
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ Statistiques : chaque bouton répond au premier appui'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
