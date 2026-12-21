require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « VISITE DU ROBOT » DANS LA FENÊTRE DE L'EXTENSION (20 déc.)
//
//  Julien, 20 déc. : « faire ça aussi dans l'extension pour pouvoir mieux expliquer aux utilisateurs comment se servir
//  de l'application et cetera, de l'extension ». Le VRAI popup.html, la VRAIE feuille vrm-ui.js, vrm-accueil.js, popup.js,
//  et vrm-visite.js chargé comme dans l'extension (chrome.runtime.getURL), devant un faux `chrome`.
//  Jugé sur le DOM (data-*, nombres, repère écrit), jamais sur un libellé :
//   V · connectée, repère vide ⇒ la visite (5 pas), le robot saute d'un pas à l'autre, les grains voyagent, les jauges se
//       remplissent (images datées), « 50 » et « 15 » rendus ; « C'est compris » ⇒ `fini` écrit, la carte s'en va,
//       « Revoir » rangé dans Détails ; rouverte ⇒ rien ; « Revoir » ⇒ la visite au pas 1 ;
//   R · reprise au pas atteint ; trois ouvertures au plus ; « Passer » ⇒ `fini` ;
//   N · jamais : pas connectée, fenêtre Kops, carte du logo, ni sans getURL (un service worker d'avant) ;
//   M · mouvement réduit ⇒ fondus seuls (aucun grain, aucun saut) ;
//   C · un seul plein, cibles ≥ 44 px, rien ne déborde, le plein de la fenêtre reste touchable ; aucune requête au dehors ;
//   L · allemand ⇒ les textes allemands.
//  Vues : 360 clair, 360 sombre, 390 sombre tactile (« comme Julien »). Captures : SHOTS=<dossier>.
//  BANC_EXT=<arbre d'avant>/vinted-sync-extension ⇒ rouge (pas de visite).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
const SHOTS = process.env.SHOTS || process.env.BANC_CAPTURES || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail !== undefined ? ' — ' + String(JSON.stringify(detail)).slice(0, 300) : ''}`); } };
const CO = { ok: true, etat: 'connecte', email: 'vendeur@exemple.test', user_id: 'u1', vinted: { uid: '111', login: 'vendeur_a' } };
const DECO = { ok: true, etat: 'deconnecte' };

async function ouvrir(nav, { etat = CO, stock = {}, q = '', scheme = 'light', mobile = false, locale = 'fr-FR', reduit = false, sansUrl = false, kops = false, sites = null } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, locale, reducedMotion: reduit ? 'reduce' : 'no-preference' },
    mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 360, height: 700 } }));
  const pg = await ctx.newPage();
  const html = fs.readFileSync(path.join(EXT, 'popup.html'), 'utf8')
    .replace('<script src="popup.js"></script>', '').replace('<script src="parcours-popup.js"></script>', '')
    .replace('<script src="vrm-ui.js"></script>', '').replace('<script src="vrm-accueil.js"></script>', '');
  const erreurs = [], dehors = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (!/^https:\/\/ext\.test\//.test(u) && !/^data:/.test(u)) dehors.push(u);
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')) });
    if (/\/vrm-visite\.js/.test(u)) { const f = path.join(EXT, 'vrm-visite.js'); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); }
    if (/vrm-badge\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    if (/^https:\/\/ext\.test\/popup\.html/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: html });
    return r.fulfill({ status: 204, body: '' });
  });
  await pg.goto('https://ext.test/popup.html' + q);
  await pg.evaluate(({ etat, stock, sansUrl, kops, sites }) => {
    const mem = JSON.parse(JSON.stringify(stock)); window.__mem = mem; window.__ouverts = [];
    if (kops) window.VRM_KOPS_SEUL = true;
    window.chrome = {
      runtime: Object.assign({ id: 'abcdefghijklmnopabcdefghijklmnop', lastError: null, getManifest: () => ({ version: '5.720.0' }),
        sendMessage: (msg, cb) => {
          const a = msg && msg.action;
          if (a === 'etatConnexion') return setTimeout(() => cb && cb(window.__etat), 0);
          if (a === 'codeVersion') return setTimeout(() => cb && cb({ ok: true, code: '5.720.0' }), 0);
          if (a === 'accueilEtat') return setTimeout(() => cb && cb(sites ? { ok: true, t: Date.now(), lien: { etat: 'connecte', email: 'vendeur@exemple.test' }, sites, depuis: null, reste: null } : { ok: false }), 0);
          return setTimeout(() => cb && cb({ ok: true }), 0);
        } }, sansUrl ? {} : { getURL: (p) => 'https://ext.test/' + p }),
      storage: { local: {
        get: (k, cb) => { const out = {}; for (const c of [].concat(k)) if (mem[c] !== undefined) out[c] = JSON.parse(JSON.stringify(mem[c])); if (cb) { setTimeout(() => cb(out), 0); return; } return Promise.resolve(out); },
        set: (o, cb) => { Object.assign(mem, JSON.parse(JSON.stringify(o))); if (cb) { setTimeout(cb, 0); return; } return Promise.resolve(); },
      }, onChanged: { addListener: () => {} } },
      tabs: { query: (qq, cb) => setTimeout(() => cb([{ id: 4321, url: 'https://www.vinted.fr/' }]), 0), get: (id, cb) => setTimeout(() => cb && cb({ id, url: 'https://www.vinted.fr/' }), 0), create: (o, cb) => { window.__ouverts.push(o.url); cb && cb(); }, update: (id, o, cb) => { cb && cb(); } },
      windows: { update: () => {} }, permissions: { request: (qq, cb) => cb && cb(true), contains: (qq, cb) => cb && cb(false) },
    };
    window.__etat = etat;
    window.close = () => { window.__ferme = true; };
  }, { etat, stock, sansUrl, kops, sites });
  await pg.addScriptTag({ path: path.join(EXT, 'vrm-ui.js') });
  await pg.addScriptTag({ path: path.join(EXT, 'vrm-accueil.js') });
  await pg.addScriptTag({ path: path.join(EXT, 'popup.js') });
  return { ctx, pg, erreurs, dehors };
}
const visite = (pg) => pg.evaluate(() => { const v = document.querySelector('[data-visite-ext]'); return v ? { pas: v.getAttribute('data-vv-pas'), rang: v.getAttribute('data-vv-rang') } : null; });
const repere = (pg) => pg.evaluate(() => window.__mem.vrmVisiteExt || null);
const attendreVisite = async (pg, ms = 3000) => { try { await pg.waitForSelector('[data-visite-ext]', { timeout: ms }); return true; } catch { return false; } };
const capt = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
// Une image datée : le transform calculé du robot, du 1er grain, de la 1re barre, et l'opacité de la scène.
const image = (pg) => pg.evaluate(() => {
  const tr = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).transform : null; };
  const op = (s) => { const e = document.querySelector(s); return e ? +getComputedStyle(e).opacity : null; };
  return { robot: tr('[data-vv-robot]'), grain: tr('.vv-grain'), grainOp: op('.vv-grain'), barre: tr('.vv-barre i'), texte: op('.vv-texte'), anims: document.getAnimations().map((a) => a.animationName).filter(Boolean) };
});

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    // ── V : la visite, de bout en bout, sur trois vues ───────────────────────────────────────────────────────────────────
    for (const [nomVue, opt] of [['360-clair', {}], ['360-sombre', { scheme: 'dark' }], ['390-sombre', { scheme: 'dark', mobile: true }]]) {
      console.log(`\nV · visite (${nomVue})`);
      const { ctx, pg, erreurs, dehors } = await ouvrir(nav, opt);
      dit(await attendreVisite(pg), 'connectée, repère vide ⇒ la visite se montre');
      const v0 = await visite(pg);
      dit(v0 && v0.pas === 'capte' && v0.rang === '1/5', 'pas 1 sur 5 : ce que fait l’extension', v0);
      dit(((await repere(pg)) || {}).ouvertures === 1, 'l’ouverture est comptée (repère écrit)', await repere(pg));
      // images datées du pas 1
      const imgs = [];
      const DATES = [0, 140, 420, 900, 1500];
      for (let k = 0; k < DATES.length; k++) { if (k) await pg.waitForTimeout(DATES[k] - DATES[k - 1]); imgs.push(await image(pg)); if (nomVue === '390-sombre') await capt(pg, `visite-${nomVue}-pas1-${DATES[k]}ms`); }
      const grains = new Set(imgs.map((i) => i.grain));
      dit(grains.size >= 3, 'pas 1 : les grains voyagent vers VRM (transform différent d’une image à l’autre)', imgs.map((i) => i.grain));
      dit(imgs[0].texte < 1 && imgs[imgs.length - 1].texte === 1, 'la bulle arrive en fondu', imgs.map((i) => i.texte));
      await capt(pg, `visite-${nomVue}-pas1`);
      // le plein de la fenêtre reste touchable (la visite ne recouvre rien)
      const plein = await pg.evaluate(() => { const b = document.querySelector('.plein'); if (!b) return null; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; b.scrollIntoView({ block: 'center' }); const r2 = b.getBoundingClientRect(); const e = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2); return { touche: !!e && (e === b || b.contains(e)), n: [...document.querySelectorAll('.plein')].filter((x) => x.offsetParent).length }; });
      dit(plein && plein.touche && plein.n === 1, 'UN plein, celui de la fenêtre, toujours touchable', plein);
      await pg.evaluate(() => window.scrollTo(0, 0));
      const mes = await pg.evaluate(() => { const v = document.querySelector('[data-visite-ext]'); const bs = [...v.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)); const r = v.getBoundingClientRect(); return { bs, deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth || r.right > document.documentElement.clientWidth + 0.5, plein: v.querySelectorAll('.plein').length }; });
      dit(mes.bs.every((h) => h >= 44) && !mes.deborde && mes.plein === 0, 'cibles ≥ 44 px, rien ne déborde, aucun plein dans la visite', mes);
      // pas 2 à 5
      const sauts = [];
      for (let i = 2; i <= 5; i++) {
        await pg.click('[data-vv-suivant]');
        await pg.waitForTimeout(60);
        sauts.push((await image(pg)).robot);
        const v = await visite(pg);
        dit(v && v.rang === `${i}/5`, `Suivant ⇒ pas ${i}/5 (${v && v.pas})`, v);
        dit(((await repere(pg)) || {}).pas === i - 1, `le pas atteint est noté (${i - 1})`, await repere(pg));
        if (v && v.pas === 'plafonds') {
          const b0 = (await image(pg)).barre; await pg.waitForTimeout(700); const b1 = (await image(pg)).barre; await pg.waitForTimeout(900); const b2 = (await image(pg)).barre;
          dit(b0 !== b1 && b1 !== b2, 'pas 3 : les jauges se remplissent (scaleX qui monte)', [b0, b1, b2]);
          const n = await pg.evaluate(() => [...document.querySelectorAll('.vv-n')].map((e) => +e.textContent));
          dit(n.join(',') === '50,15', 'pas 3 : « 50 » actions et « 15 » favoris, les plafonds par défaut', n);
          if (nomVue === '390-sombre') { await capt(pg, `visite-${nomVue}-pas3-0ms`); }
        }
        if (v && v.pas === 'relier') {
          const sites = await pg.evaluate(() => [...document.querySelectorAll('[data-vv-site]')].map((e) => e.getAttribute('data-vv-site')));
          dit(sites.join(',') === 'vinted,leboncoin,vestiaire,ebay', 'pas 5 : les quatre sites, eBay à part', sites);
          dit(!(await pg.$('[data-vv-passer]')), 'dernier pas : plus de « Passer »');
          // L'état des sites n'a pas été lu (le fond répond « pas su ») : AUCUNE coche, le geste sur chaque site.
          const rel = await pg.evaluate(() => [...document.querySelectorAll('[data-vv-site]')].map((e) => [e.getAttribute('data-vv-relie'), !!e.querySelector('.vv-ok'), !!e.querySelector('.vv-a-faire')]));
          dit(rel.every(([r, coche, geste]) => r === 'pas-su' && !coche && geste), 'pas 5 : état pas su ⇒ aucune coche, le geste sur chaque site', rel);
        }
        await pg.waitForTimeout(1300);
        await capt(pg, `visite-${nomVue}-pas${i}`);
      }
      dit(sauts.every((s) => s && s !== 'none'), 'le robot saute à chaque pas', sauts);
      await pg.click('[data-vv-suivant]');
      await pg.waitForTimeout(450);
      const r = await repere(pg);
      dit(r && r.fini > 0 && r.comment === 'fini', '« C’est compris » ⇒ fini noté', r);
      dit(!(await visite(pg)), 'la carte s’en va');
      dit(!!(await pg.$('#details-diag [data-vv-revoir]')), '« Revoir la visite » rangé dans Détails');
      await capt(pg, `visite-${nomVue}-apres`);
      // « Revoir »
      await pg.evaluate(() => { document.getElementById('details-diag').open = true; });
      await pg.click('[data-vv-revoir]');
      await pg.waitForTimeout(100);
      const vr = await visite(pg);
      dit(vr && vr.rang === '1/5', '« Revoir » ⇒ la visite au pas 1', vr);
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs);
      dit(dehors.length === 0, 'aucune requête au dehors', dehors);
      await ctx.close();
      if (nomVue !== '360-clair') continue;
      // rouverte après « C'est compris » ⇒ rien
      const o2 = await ouvrir(nav, { stock: { vrmVisiteExt: r } });
      await o2.pg.waitForTimeout(1200);
      dit(!(await visite(o2.pg)), 'rouverte après « C’est compris » ⇒ plus de visite');
      dit(!!(await o2.pg.$('#details-diag [data-vv-revoir]')), '… et « Revoir » est là');
      await o2.ctx.close();
    }

    // ── R : reprise, plafond d'ouvertures, Passer ───────────────────────────────────────────────────────────────────────
    console.log('\nR · reprise et Passer');
    { const { ctx, pg } = await ouvrir(nav, { stock: { vrmVisiteExt: { pas: 2, ouvertures: 1 } } }); await attendreVisite(pg); const v = await visite(pg); dit(v && v.rang === '3/5', 'fermée au pas 3 ⇒ reprend au pas 3', v); dit((await repere(pg)).ouvertures === 2, 'deuxième ouverture comptée'); await ctx.close(); }
    { const { ctx, pg } = await ouvrir(nav, { stock: { vrmVisiteExt: { pas: 1, ouvertures: 3 } } }); await pg.waitForTimeout(1200); dit(!(await visite(pg)), 'après trois ouvertures sans la finir ⇒ elle se tait'); await ctx.close(); }
    { const { ctx, pg } = await ouvrir(nav); await attendreVisite(pg); await pg.click('[data-vv-passer]'); await pg.waitForTimeout(400); const r = await repere(pg); dit(r && r.fini > 0 && r.comment === 'passe' && !(await visite(pg)), '« Passer » ⇒ fini noté, plus de visite', r); await ctx.close(); }

    // ── N : jamais ───────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('\nN · jamais');
    for (const [quoi, opt] of [['pas connectée', { etat: DECO }], ['fenêtre Kops', { kops: true }], ['carte du logo', { q: '?mode=carte' }], ['sans getURL (service worker d’avant)', { sansUrl: true }]]) {
      const { ctx, pg } = await ouvrir(nav, opt); await pg.waitForTimeout(1400);
      dit(!(await visite(pg)) && !(await repere(pg)), `${quoi} ⇒ aucune visite, rien d’écrit`);
      await ctx.close();
    }
    { // déconnectée pendant la visite ⇒ elle s'efface sans noter « fini »
      const { ctx, pg } = await ouvrir(nav); await attendreVisite(pg); await pg.click('[data-vv-suivant]');
      await pg.evaluate(() => { window.__etat = { ok: true, etat: 'deconnecte' }; document.body.setAttribute('data-connexion', 'deconnecte'); });
      await pg.waitForTimeout(200); const r = await repere(pg);
      dit(!(await visite(pg)) && !r.fini && r.pas === 1, 'déconnectée en route ⇒ la carte s’efface, le pas est gardé', r);
      await ctx.close();
    }

    // ── M : mouvement réduit ────────────────────────────────────────────────────────────────────────────────────────────
    console.log('\nM · mouvement réduit');
    // S · le pas 5 lit l'état RÉEL des sites : Vinted relié (coche), Leboncoin pas ouvert, Vestiaire sans compte vu, eBay dans VRM.
    { const { ctx, pg } = await ouvrir(nav, { stock: { vrmVisiteExt: { pas: 4, ouvertures: 1 } }, sites: [{ site: 'vinted', compte: { id: '111', nom: 'vendeur_a' }, onglets: 1 }, { site: 'leboncoin', compte: null, onglets: 0 }, { site: 'vestiaire', compte: null, onglets: null }] });
      await attendreVisite(pg); await pg.waitForTimeout(700);
      const rel = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-vv-site]')].map((e) => [e.getAttribute('data-vv-site'), e.getAttribute('data-vv-relie') + (e.querySelector('.vv-ok') ? '+coche' : '') + (e.querySelector('.vv-a-faire') ? '+geste' : '')])));
      dit(rel.vinted === 'oui+coche' && rel.leboncoin === 'non+geste' && rel.vestiaire === 'non+geste' && rel.ebay === 'pas-su+geste', 'pas 5 : une coche seulement pour le site vraiment relié (Vinted), le geste pour les autres', rel);
      await capt(pg, 'visite-360-clair-pas5-etat-reel');
      await ctx.close(); }
    // F · les boutons ne sont pas des capsules (rayon 10–12 px, comme le reste de l'extension) ; une 1re visite ne dit pas « Pas su ».
    { const { ctx, pg } = await ouvrir(nav); await attendreVisite(pg); await pg.waitForTimeout(500);
      const ra = await pg.evaluate(() => ['[data-vv-suivant]', '[data-vv-passer]'].map((q) => { const e = document.querySelector(q); return e ? parseFloat(getComputedStyle(e).borderTopLeftRadius) : null; }));
      dit(ra.every((x) => x != null && x >= 10 && x <= 12), 'boutons de la visite : rayon 10–12 px, jamais une capsule', ra);
      const ps = await pg.evaluate(() => [...document.querySelectorAll('[data-ac-depuis="pas-su"]')].filter((e) => e.getClientRects().length).length);
      dit(ps === 0, 'première visite : « Depuis ta dernière visite · Pas su » n’est pas montré', ps);
      await ctx.close(); }
    { const { ctx, pg } = await ouvrir(nav, { reduit: true, scheme: 'dark', mobile: true }); await attendreVisite(pg);
      const a = await image(pg); await pg.waitForTimeout(700); const b = await image(pg);
      dit(a.grain === b.grain && b.grainOp === 0, 'aucun grain qui voyage', [a.grain, b.grain, b.grainOp]);
      const noms = new Set([...a.anims, ...b.anims]);
      dit([...noms].every((n) => /fondu/.test(n)), 'seulement des fondus', [...noms]);
      await pg.click('[data-vv-suivant]'); await pg.waitForTimeout(40); const s = await image(pg);
      dit(s.robot === 'none', 'le robot ne saute pas', s.robot);
      await pg.waitForTimeout(500); await capt(pg, 'visite-reduit-390-sombre-pas2');
      await ctx.close(); }

    // ── L : langue ───────────────────────────────────────────────────────────────────────────────────────────────────────
    console.log('\nL · langue');
    { const { ctx, pg } = await ouvrir(nav, { locale: 'de-DE' }); await attendreVisite(pg);
      const t = await pg.evaluate(() => ({ h: document.querySelector('.vv-bulle h2').textContent, attendu: window.VRM_VISITE.MOTS.t1.de, fr: window.VRM_VISITE.MOTS.t1.fr, lg: window.VRM_UI && window.VRM_UI.langue() }));
      dit(t.lg !== 'de' || t.h === t.attendu, 'navigateur en allemand ⇒ la visite en allemand', t);
      dit(Object.values(await pg.evaluate(() => window.VRM_VISITE.MOTS)).every((m) => ['fr', 'en', 'es', 'it', 'de'].every((l) => typeof m[l] === 'string' && m[l].length)), 'chaque texte en 5 langues');
      await ctx.close(); }
  } finally { await nav.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
