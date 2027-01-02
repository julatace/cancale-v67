require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « POPUP DE L'EXTENSION » — la fenêtre de connexion (refait le 21 nov., 5.415.0).
//
//  ⚠️ §4.10 : `node --check` ne lit que la syntaxe ; ici le VRAI popup.js tourne
//  dans une page (vrai popup.html, vraie feuille vrm-ui.js), devant un faux `chrome`
//  qui répond ce qu'on lui dit. Le parcours de bout en bout, avec la vraie
//  extension et le vrai service worker, est `connexion-extension.cjs`.
//
//  Le contrat de la 5.415 (Julien : « au moment de la connexion ça doit s'améliorer »),
//  jugé sur le DOM (data-*, nombres), jamais sur un libellé exact :
//   · UNE phrase d'état (`[data-etat-phrase]`), l'état porté par `body[data-connexion]`,
//     UN bouton plein ; aucun champ d'emblée ; cibles ≥ 44 px ; rien qui déborde ;
//   · pas reliée ⇒ « Se connecter » : `lierAvecVRM` avec l'onglet où revenir ;
//   · connectée ⇒ compte VRM et compte Vinted nommés, « Ouvrir VRM », « Se déconnecter » ;
//   · panne ⇒ l'heure du prochain essai et « Réessayer » ; « en cours » jamais > 12 s ;
//   · le recours ICI (e-mail + mot de passe VRM, Google / Discord activés), une
//     connexion à la fois, erreurs dites avant tout envoi ;
//   · un service worker d'avant (code périmé) : VRM ouvert quand même, ⟳ une fois ;
//   · la carte (`?mode=carte`) et la réparation (`?mode=reparer`) inchangées.
//  Captures : BANC_CAPTURES=<dossier>.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const EXT = path.join(__dirname, '..', '..', 'vinted-sync-extension');
const CAPT = process.env.BANC_CAPTURES || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.message}`); return null; } };

// `etat` : ce que répond `etatConnexion` (null ⇒ port fermé : un service worker d'avant
// la 5.415). `faux` : les autres réponses.
async function rendre(nav, etat, { mode = '', q = '', geste = null, faux = {}, scheme = 'light', mobile = false, locale = 'fr-FR', capture = '' } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, locale },
    mobile ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 360, height: 640 } }));
  const pg = await ctx.newPage();
  const html = fs.readFileSync(path.join(EXT, 'popup.html'), 'utf8')
    .replace('<script src="popup.js"></script>', '')
    .replace('<script src="parcours-popup.js"></script>', '')
    .replace('<script src="vrm-ui.js"></script>', '')
    .replace('<script src="vrm-accueil.js"></script>', '');
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')) });
    if (/vrm-badge-css\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.existsSync(path.join(EXT, 'vrm-badge-css.js')) ? fs.readFileSync(path.join(EXT, 'vrm-badge-css.js'), 'utf8') : '' });   // 31 déc. : les feuilles du panneau, chargées devant vrm-badge.js
    if (/vrm-badge\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.__badgeCharge = true;' });
    // (4 déc., A4) 5.460 : la vérification anti-robot (`verif-extension.html` de vrm.center, en cadre) rend un jeton à la
    // fenêtre ; sans lui, « Me connecter » attend jusqu'à 12 s. Le banc sert un faux cadre qui rend un jeton inventé (le
    // service worker, faux lui aussi, ne le vérifie pas) — la fenêtre est jugée telle qu'elle marche avec vrm.center.
    if (/^https:\/\/vrm\.center\/verif-extension\.html/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><script>const n=new URLSearchParams(location.search).get("n");parent.postMessage({__vrmVerif:"jeton",n,jeton:"banc-jeton-inventé-0123456789abcdef"},"*");</script>' });
    // (v25) tout autre script de popup.html est servi TEL QUEL (sinon la page lit du HTML à la place : « Unexpected token '<' »).
    { const j = /\/([\w-]+\.js)(?:\?|$)/.exec(u); if (j && fs.existsSync(path.join(EXT, j[1]))) return r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(EXT, j[1]), 'utf8') }); }
    return r.fulfill({ status: 200, contentType: 'text/html', body: html });
  });
  await pg.goto('https://ext.test/popup.html' + (mode ? '?mode=' + mode + (q ? '&' + q : '') : q ? '?' + q : ''));
  await pg.evaluate(({ etat, faux }) => {
    window.__envoyes = []; window.__recharges = 0; window.__ouverts = []; window.__permis = []; window.__enClic = false;
    const mem = Object.assign({}, faux.stock || {}); window.__mem = mem;
    const ferme = (cb) => setTimeout(() => { window.chrome.runtime.lastError = { message: 'The message port closed before a response was received.' }; try { cb && cb(undefined); } finally { window.chrome.runtime.lastError = null; } }, 2);
    window.chrome = {
      runtime: {
        id: 'abcdefghijklmnopabcdefghijklmnop', lastError: null,
        getManifest: () => ({ version: faux.manifeste || '5.415.0' }),
        reload: () => { window.__recharges++; },
        sendMessage: (msg, cb) => {
          window.__envoyes.push(JSON.parse(JSON.stringify(msg)));
          const a = msg.action;
          if (a === 'etatConnexion') { const e = typeof window.__etat === 'function' ? window.__etat() : window.__etat; if (e === null) return ferme(cb); return setTimeout(() => cb && cb(e), 0); }
          if (a === 'authEtat') { if (faux.authEtat === undefined) return ferme(cb); return setTimeout(() => cb && cb(faux.authEtat), 0); }
          if (a === 'lierAvecVRM' && faux.lierFerme) return ferme(cb);
          if (a === 'codeVersion') { if (faux.code === undefined) return ferme(cb); return setTimeout(() => cb && cb({ ok: true, code: faux.code }), 0); }
          if (a === 'fournisseursConnexion') return setTimeout(() => cb && cb(faux.fournisseurs || { ok: false }), 0);
          if (a === 'authLogin') return setTimeout(() => cb && cb(faux.login || { ok: true, email: 'vendeur@exemple.test' }), 300);
          if (a === 'transpPermis') return setTimeout(() => cb && cb(faux.permis === undefined ? { ok: true } : { ok: true, permis: faux.permis, origines: ['https://www.mondialrelay.fr/*', 'https://ws.chronopost.fr/*'] }), 0);
          if (a === 'renouvelerMaintenant' || a === 'annulerLiaison') return setTimeout(() => cb && cb(faux.apres || window.__etat), 0);
          if (a === 'miseAJour') return setTimeout(() => cb && cb({ ok: true, nouvelle: false }), 0);
          // (4 déc., A4) 5.460.1 : dans un ONGLET, pas connecté, la page demande d'abord le panneau (ouvert ⇒ l'onglet se ferme) ;
          // le service worker qui refuse ⇒ le formulaire, comme avant. Par défaut ici : refusé (le formulaire est ce qu'on juge).
          if (a === 'ouvrirPanneauConnexion') return setTimeout(() => cb && cb(faux.panneauConnexion || { ok: false }), 0);
          return setTimeout(() => cb && cb({ ok: true }), 0);
        },
      },
      storage: { local: {
        get: (k, cb) => { const out = {}; for (const c of [].concat(k)) if (mem[c] !== undefined) out[c] = mem[c]; if (cb) { setTimeout(() => cb(out), 0); return; } return Promise.resolve(out); },
        set: (o, cb) => { Object.assign(mem, o); if (cb) { setTimeout(cb, 0); return; } return Promise.resolve(); },
      }, onChanged: { addListener: (fn) => { window.__surStock = fn; } } },
      tabs: {
        query: (qq, cb) => setTimeout(() => cb(qq && qq.active ? [{ id: 4321, url: 'https://www.vinted.fr/items/1' }] : (faux.vrmOuvert ? [{ id: 9, windowId: 1, url: 'https://vrm.center/' }] : [])), 0),
        get: (id, cb) => setTimeout(() => cb && cb({ id, url: 'https://www.vinted.fr/' }), 0),
        create: (o, cb) => { window.__ouverts.push(o.url); cb && cb(); },
        update: (id, o, cb) => { window.__ouverts.push(o.url || ('onglet:' + id)); cb && cb(); },
      },
      windows: { update: () => {} },
      permissions: { request: (qq, cb) => { window.__permis.push({ n: (qq.origins || []).length, dansLeGeste: window.__enClic }); setTimeout(() => cb && cb(true), 0); } },
    };
    window.__etat = etat;
    window.addEventListener('click', () => { window.__enClic = true; }, true);
    window.addEventListener('click', () => { window.__enClic = false; }, false);
    window.close = () => { window.__ferme = true; };
    if (faux.orion) window.__vrmOrionCompat = true;
  }, { etat, faux });
  await pg.addScriptTag({ path: path.join(EXT, 'vrm-ui.js') });
  if (fs.existsSync(path.join(EXT, 'vrm-accueil.js'))) await pg.addScriptTag({ path: path.join(EXT, 'vrm-accueil.js') });
  await pg.addScriptTag({ path: path.join(EXT, 'popup.js') });
  await pg.waitForTimeout(450);
  if (geste) { await geste(pg); await pg.waitForTimeout(450); }
  const lu = await lire(pg);
  lu.erreurs = erreurs;
  if (capture && CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, capture + '.png'), fullPage: true }); }
  await ctx.close();
  return lu;
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => !!(e && e.offsetParent) && !e.closest('[hidden]') && !(e.closest('details:not([open])') && !e.closest('summary'));
  const boutons = [...document.querySelectorAll('button, a.lien')].filter(vis);
  const pleins = [...document.querySelectorAll('.plein')].filter(vis);
  const ph = document.querySelector('[data-etat-phrase]');
  return {
    etat: document.body.getAttribute('data-connexion'),
    phrases: [...document.querySelectorAll('[data-etat-phrase]')].filter(vis).length,
    phrase: ph && vis(ph) ? ph.textContent.trim() : '',
    // 5.594 (10 déc.) : la page de connexion dit à quoi sert l'extension (`data-cx-sert`) ; connectée, le lien avec VRM (`data-ac-lien`).
    sert: (document.querySelector('[data-cx-sert]') || {}).textContent || '',
    lien: (() => { const l = document.querySelector('[data-ac-lien]'); return l && vis(l) ? l.textContent.replace(/\s+/g, ' ').trim() : ''; })(),
    replie: (() => { const d = document.querySelector('details.cx-autre'); return d ? (d.open ? 'ouvert' : 'replie') : ''; })(),
    pleins: pleins.length, plein: pleins[0] ? pleins[0].textContent.trim() : '', pleinAttr: pleins[0] ? [...pleins[0].attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',') : '',
    champs: [...document.querySelectorAll('input:not([type=hidden])')].filter(vis).map((i) => i.id),
    mailVal: (document.getElementById('mail') || {}).value || '',
    relier: (() => { const b = document.querySelector('[data-se-connecter]'); return b && vis(b) ? { contour: b.classList.contains('contour') && !b.classList.contains('plein'), h: Math.round(b.getBoundingClientRect().height), sousLePlein: (() => { const p = document.querySelector('.plein'); return !!p && b.getBoundingClientRect().top > p.getBoundingClientRect().top && b.getBoundingClientRect().top - p.getBoundingClientRect().bottom < 40; })() } : null; })(),
    boutons: boutons.length,
    petites: boutons.filter((b) => Math.round(b.getBoundingClientRect().height) < 44).map((b) => b.textContent.trim().slice(0, 30)),
    vrm: (document.querySelector('[data-compte-vrm]') || {}).textContent || '',
    vinted: (document.querySelector('[data-compte-vinted]') || {}).textContent || '',
    texte: document.body.innerText.replace(/\s+/g, ' ').trim(),
    deborde: document.documentElement.scrollWidth > window.innerWidth,
    envoyes: window.__envoyes, ouverts: window.__ouverts, ferme: !!window.__ferme, recharges: window.__recharges, mem: window.__mem, permis: window.__permis,
    secours: document.body.getAttribute('data-lier-secours'), reparation: document.body.getAttribute('data-reparation'),
    fournisseurs: [...document.querySelectorAll('[data-fournisseur]')].filter(vis).map((b) => b.getAttribute('data-fournisseur')),
    noms: JSON.parse(document.body.getAttribute('data-banc-noms') || 'null'),
    cadre: { badge: window.__badgeCharge === true, drapeau: window.__vrmCadre === true, vide: document.body.children.length === 0 },
    theme: document.documentElement.getAttribute('data-theme'),
    fond: getComputedStyle(document.body).backgroundColor,
    erreurForm: (() => { const e = document.getElementById('authErr'); return e && !e.hidden ? e.textContent : ''; })(),
  };
});
const actions = (r) => r.envoyes.map((m) => m.action);
const H = (min) => Date.now() + min * 60000;
const UN = { ok: true, etat: 'deconnecte', email: '', user_id: null };
const CO = { ok: true, etat: 'connecte', email: 'vendeur@exemple.test', user_id: 'u1', vinted: { uid: '111', login: 'vendeur_a' } };
const base = (r, nom) => {
  dit(!r.erreurs.length, `${nom} : sans erreur`, r.erreurs[0]);
  // 5.594 : UNE phrase d'état — l'état (« session expirée »…), sinon la phrase « à quoi sert l'extension », sinon le lien avec VRM.
  dit(r.phrases <= 1 && (!!r.phrase || !!r.sert || !!r.lien), `${nom} : UNE phrase d’état`, r.texte);
  dit(r.pleins === 1, `${nom} : UN bouton plein`, `${r.pleins} : ${r.plein}`);
  dit(!r.petites.length, `${nom} : toutes les cibles font 44 px au moins`, JSON.stringify(r.petites));
  dit(!r.deborde, `${nom} : rien ne déborde`);
};

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    console.log('\n── Pas reliée (installation neuve)');
    await essaie('pas reliée', async () => {
      for (const [scheme, mobile] of [['light', false], ['dark', false], ['light', true]]) {
        const r = await rendre(nav, UN, { scheme, mobile, capture: `popup-deconnecte-${scheme}${mobile ? '-390' : ''}` });
        const nom = `${scheme}${mobile ? ' 390 px tactile' : ''}`;
        base(r, nom);
        // 10 déc. (Julien : « UN bouton “Se connecter avec VRM” », remplace « les deux chemins à égalité » du 21 nov.) : la phrase
        //    qui dit à quoi sert l'extension, LE plein « Se connecter avec VRM » (la liaison par vrm.center), l'e-mail replié.
        dit(r.etat === 'deconnecte' && /data-se-connecter/.test(r.pleinAttr) && r.plein === 'Se connecter avec VRM' && /^Connecte l’extension à ton compte VRM\.$/.test(r.sert), `${nom} : la phrase « à quoi sert l’extension » et LE plein « Se connecter avec VRM »`, `${r.etat} ${r.pleinAttr} ${r.plein} ${r.sert}`);
        dit(r.replie === 'replie' && !r.champs.length, `${nom} : « Me connecter ici avec mon e-mail » replié dessous (rien de retiré)`, `${r.replie} ${r.champs}`);
        dit(!r.ouverts.length && !r.ferme, `${nom} : rien ne s’ouvre tout seul`, JSON.stringify(r.ouverts));
      }
      const v = await rendre(nav, Object.assign({}, UN, { voulue: true }));
      const a = await rendre(nav, Object.assign({}, UN, { attenteExpiree: true }));
      const n = await rendre(nav, UN);
      // (v25) 5.622 (12 déc., Julien : « la connexion : UNE surface ») : la ligne d'état n'a que trois valeurs ; déconnectée par lui ou jamais reliée, le geste
      //   est le même et la ligne aussi. Une connexion qui n'a pas ABOUTI, elle, se dit toujours à part (sinon il croit que rien ne s'est passé).
      dit(v.phrase === n.phrase && !!n.phrase && a.phrase !== n.phrase && /réessaie/i.test(a.phrase), 'pas connectée : une seule ligne ; une connexion avortée se dit à part, avec le geste', JSON.stringify([n.phrase, v.phrase, a.phrase]));
    });

    console.log('\n── « Se connecter »');
    await essaie('se connecter', async () => {
      const r = await rendre(nav, UN, { geste: (pg) => pg.click('[data-se-connecter]') });
      const m = r.envoyes.find((x) => x.action === 'lierAvecVRM') || {};
      dit(m.retourTab === 4321 && /vinted\.fr/.test(m.urlActive || ''), 'fenêtre de l’icône : la demande nomme l’onglet du site où revenir', JSON.stringify(m));
      dit(r.ferme, 'et la fenêtre se ferme (Chrome bascule sur VRM)');
      const o = await rendre(nav, UN, { mode: 'onglet', q: 'depuis=1260447801', geste: (pg) => pg.click('[data-se-connecter]') });
      const mo = o.envoyes.find((x) => x.action === 'lierAvecVRM') || {};
      dit(mo.retourTab === 1260447801 && !o.ferme, 'onglet du menu (`depuis` à 10 chiffres) : le bon onglet, la fenêtre reste et dira l’attente', JSON.stringify(mo));
      const or = await rendre(nav, UN, { faux: { orion: true }, geste: (pg) => pg.click('[data-se-connecter]') });
      dit(!or.ferme && actions(or).includes('lierAvecVRM'), 'Orion : la feuille reste ouverte', JSON.stringify(actions(or)));
    });

    console.log('\n── En attente de VRM, puis connectée');
    await essaie('attente', async () => {
      const r = await rendre(nav, { ok: true, etat: 'attente', attenteJusqua: H(14) }, { capture: 'popup-attente' });
      base(r, 'attente');
      // (v25) 5.622 : plus d'heure à l'écran ; la borne reste TENUE — l'attente passée, la fenêtre le dit seule (relue toutes les 4 s), et « Annuler » est là.
      const fin = await rendre(nav, { ok: true, etat: 'attente', attenteJusqua: H(14) }, { geste: async (pg) => { await pg.evaluate((u) => { window.__etat = u; }, Object.assign({}, UN, { attenteExpiree: true })); await pg.waitForFunction(() => document.body.getAttribute('data-connexion') === 'deconnecte', null, { timeout: 9000 }); } });
      dit(/En attente de VRM/.test(r.phrase) && /Annuler/.test(r.texte) && fin.etat === 'deconnecte' && /réessaie/i.test(fin.phrase), 'attente : jamais sans fin — « Annuler », puis « Pas abouti » dès que le délai est passé, sans toucher', JSON.stringify([r.phrase, fin.etat, fin.phrase]));
      const b = await rendre(nav, { ok: true, etat: 'attente', attenteJusqua: H(14) }, { faux: { apres: UN }, geste: (pg) => pg.click('[data-annuler]') });
      dit(actions(b).includes('annulerLiaison') && b.etat === 'deconnecte', '« Annuler » arrête l’attente', JSON.stringify(actions(b)));
      // Le service worker range la session : le stockage change, la fenêtre se relit seule.
      const c = await rendre(nav, { ok: true, etat: 'attente', attenteJusqua: H(14) }, { geste: async (pg) => { await pg.evaluate((co) => { window.__etat = co; window.__surStock({ vrmSession: { newValue: {} } }, 'local'); }, CO); } });
      dit(c.etat === 'connecte', 'la session arrive (stockage) : la fenêtre passe à « connecté » sans geste', c.etat + ' ' + (c.erreurs || []).join(' | '));
    });

    console.log('\n── Connectée');
    await essaie('connectée', async () => {
      const r = await rendre(nav, CO, { mode: 'onglet', capture: 'popup-connecte' });
      base(r, 'connectée');
      dit(r.etat === 'connecte' && r.vrm === 'vendeur@exemple.test' && r.vinted === 'vendeur_a', 'le compte VRM et le compte Vinted de ce navigateur sont nommés', `${r.vrm} · ${r.vinted}`);
      // 5.453 (Julien, 25 nov. : « la connexion à l'extension doit ouvrir le panneau ») : connectée, le plein est « Ouvrir le
      //    panneau » ; « Ouvrir VRM » reste (contour). Rouvrir la fenêtre déjà connectée n'ouvre RIEN tout seul.
      dit(/data-ouvrir-panneau/.test(r.pleinAttr), 'le plein est « Ouvrir le panneau », « Ouvrir VRM » reste', r.pleinAttr);
      dit(!actions(r).includes('ouvrirPanneauAccueil') && !r.ferme, 'fenêtre rouverte déjà connectée : le panneau ne s’ouvre pas tout seul', JSON.stringify(actions(r)));
      const pn = await rendre(nav, CO, { geste: (pg) => pg.click('[data-ouvrir-panneau]') });
      const mp = pn.envoyes.find((m) => m.action === 'ouvrirPanneauAccueil');
      dit(!!mp && mp.tab === 4321 && pn.ferme, '« Ouvrir le panneau » : le panneau sur l’onglet Vinted de départ, la fenêtre se ferme', JSON.stringify(pn.envoyes.slice(-2)));
      const o = await rendre(nav, CO, { geste: (pg) => pg.click('[data-ouvrir-vrm]') });
      dit(o.ouverts.some((u) => /^https:\/\/vrm\.center\/\?tab=plat_vinted$/.test(u)), '« Ouvrir VRM » ouvre VRM sur l’écran du site de l’onglet', JSON.stringify(o.ouverts));
      const d = await rendre(nav, CO, { mode: 'onglet', faux: { apres: UN }, geste: async (pg) => { await pg.evaluate((un) => { window.__etat = Object.assign({}, un, { voulue: true }); }, UN); await pg.click('[data-se-deconnecter]'); } });
      dit(actions(d).includes('authLogout') && d.etat === 'deconnecte', '« Se déconnecter » : `authLogout`, puis « pas reliée »', JSON.stringify(actions(d)));
      const sans = await rendre(nav, Object.assign({}, CO, { vinted: null }));
      dit(!!sans.vinted && sans.vinted !== 'vendeur_a', 'pas de compte Vinted ouvert ici : c’est dit, jamais un compte deviné', sans.vinted);
      const p = await rendre(nav, CO, { mode: 'onglet', faux: { permis: false }, geste: (pg) => pg.click('#transpPermisBtn') });
      dit(p.permis.length === 1 && p.permis[0].dansLeGeste === true, 'Firefox : « Autoriser le suivi des transporteurs » demande la permission DANS le geste', JSON.stringify(p.permis));
    });

    console.log('\n── Panne de renouvellement, session expirée');
    await essaie('panne', async () => {
      const r = await rendre(nav, Object.assign({}, CO, { etat: 'pause', pauseJusqua: H(3) }), { capture: 'popup-pause' });
      base(r, 'pause');
      dit(/\d{1,2}[:h]\d{2}/.test(r.phrase), 'pause : la phrase donne l’heure du prochain essai', r.phrase);
      const b = await rendre(nav, Object.assign({}, CO, { etat: 'pause', pauseJusqua: H(3) }), { faux: { apres: CO }, geste: (pg) => pg.click('[data-reessayer]') });
      dit(actions(b).includes('renouvelerMaintenant') && b.etat === 'connecte', '« Réessayer » : un renouvellement, puis « connecté »', JSON.stringify(actions(b)));
      const lent = await rendre(nav, Object.assign({}, CO, { etat: 'renouvellement' }), { geste: (pg) => pg.waitForTimeout(13500) });
      dit(lent.etat === 'pause', '« en cours de renouvellement » plus de 12 s ⇒ dit comme une panne passagère (jamais « un instant » pour toujours)', lent.etat);
      const e = await rendre(nav, { ok: true, etat: 'expiree', email: 'vendeur@exemple.test' }, { capture: 'popup-expiree' });
      base(e, 'expirée');
      dit(e.etat === 'expiree' && /data-se-connecter/.test(e.pleinAttr) && e.mailVal === 'vendeur@exemple.test' && /expiré/.test(e.phrase), 'expirée : dit, « Se connecter avec VRM », le compte pré-rempli dans le formulaire replié', `${e.pleinAttr} ${e.mailVal} ${e.phrase}`);
    });

    console.log('\n── Le recours ici : e-mail et mot de passe VRM, Google / Discord');
    await essaie('recours', async () => {
      const ouvrir = async (pg) => { if (pg) { await pg.click('details.cx-autre > summary'); await pg.waitForTimeout(120); } };   // 10 déc. : le formulaire est replié sous LE bouton
      const r = await rendre(nav, UN, { faux: { fournisseurs: { ok: true, google: true, discord: false } }, geste: ouvrir, capture: 'popup-recours' });
      dit(!r.erreurs.length && r.champs.join() === 'mail,pw', 'deux champs : e-mail et mot de passe VRM', JSON.stringify(r.champs));
      const noms = await essaie('noms', async () => { const q = await rendre(nav, UN, { geste: (pg) => pg.evaluate(() => { window.__noms = ['mail', 'pw'].map((i) => { const e = document.getElementById(i); return [e.placeholder, e.getAttribute('aria-label')]; }); document.body.setAttribute('data-banc-noms', JSON.stringify(window.__noms)); }) }); return q.noms; });
      dit(Array.isArray(noms) && noms.length === 2 && noms.every((x) => x.every((y) => /VRM/.test(y || ''))), 'chaque champ dit QUEL compte : « E-mail du compte VRM », « Mot de passe VRM » (écrit et lu à voix haute)', JSON.stringify(noms));
      dit(r.fournisseurs.join() === 'google', 'Google activé, Discord non : seul Google est proposé', JSON.stringify(r.fournisseurs));
      dit(!r.petites.length, 'recours : cibles ≥ 44 px', JSON.stringify(r.petites));
      const ps = await rendre(nav, UN, { geste: ouvrir });
      dit(!ps.fournisseurs.length, 'fournisseurs « pas su » : aucun bouton qui mènerait à une erreur', JSON.stringify(ps.fournisseurs));
      const g = await rendre(nav, UN, { faux: { fournisseurs: { ok: true, google: true, discord: true } }, geste: async (pg) => { await ouvrir(pg); await pg.waitForTimeout(200); await pg.click('[data-fournisseur="discord"]'); } });
      dit((g.envoyes.find((m) => m.action === 'oauthDepart') || {}).fournisseur === 'discord', '« Continuer avec Discord » : `oauthDepart` (PKCE, dans l’extension)', JSON.stringify(actions(g)));
      const vide = await rendre(nav, UN, { geste: async (pg) => { await ouvrir(pg); await pg.click('#inBtn'); } });
      dit(!actions(vide).includes('authLogin') && !!vide.erreurForm, 'champs vides : dit AVANT tout envoi', vide.erreurForm);
      const forme = await rendre(nav, UN, { geste: async (pg) => { await ouvrir(pg); await pg.fill('#mail', 'pas-un-mail'); await pg.fill('#pw', 'x'); await pg.click('#inBtn'); } });
      dit(!actions(forme).includes('authLogin') && !!forme.erreurForm, 'e-mail mal formé : dit avant tout envoi', forme.erreurForm);
      const deux = await rendre(nav, UN, { geste: async (pg) => { await ouvrir(pg); await pg.fill('#mail', 'vendeur@exemple.test'); await pg.fill('#pw', 'mot-de-passe-fictif'); await pg.press('#pw', 'Enter'); await pg.press('#pw', 'Enter'); await pg.click('#inBtn').catch(() => {}); } });
      dit(actions(deux).filter((a) => a === 'authLogin').length === 1, 'Entrée deux fois + clic : UNE connexion part', JSON.stringify(actions(deux)));
      dit(!JSON.stringify(deux.mem).includes('mot-de-passe-fictif'), 'le mot de passe n’est rangé nulle part par la fenêtre');
      const refus = await rendre(nav, UN, { faux: { login: { ok: false, error: 'Email ou mot de passe incorrect.' } }, geste: async (pg) => { await ouvrir(pg); await pg.fill('#mail', 'vendeur@exemple.test'); await pg.fill('#pw', 'essai'); await pg.click('#inBtn'); await pg.waitForTimeout(400); } });
      dit(/incorrect/.test(refus.erreurForm), 'refus : la raison est dite', refus.erreurForm);
      dit(!actions(refus).includes('ouvrirPanneauAccueil') && !refus.ferme, 'refus : le panneau ne s’ouvre pas, la fenêtre reste', JSON.stringify(actions(refus)));
      // Une relecture (stockage) pendant la saisie ne l'efface pas.
      const tape = await rendre(nav, UN, { geste: async (pg) => { await ouvrir(pg); await pg.fill('#mail', 'vendeur@exemple.test'); await pg.evaluate(() => window.__surStock({ vrmLiaison: { newValue: {} } }, 'local')); await pg.waitForTimeout(400); } });
      dit(tape.mailVal === 'vendeur@exemple.test', 'une relecture pendant la saisie ne redessine pas le formulaire (le texte tapé reste)', tape.mailVal);
      const att = await rendre(nav, { ok: true, etat: 'attente', attenteJusqua: H(14) }, { faux: { apres: UN }, geste: (pg) => pg.click('[data-autre-moyen]') });
      dit(actions(att).includes('annulerLiaison') && att.champs.join() === 'mail,pw', 'pendant l’attente, « Me connecter ici » arrête l’attente et montre le formulaire', JSON.stringify(actions(att)));
      const ok1 = await rendre(nav, UN, { geste: async (pg) => { await ouvrir(pg); await pg.fill('#mail', 'vendeur@exemple.test'); await pg.fill('#pw', 'mot-de-passe-fictif'); await pg.evaluate((co) => { window.__etat = co; }, CO); await pg.click('#inBtn'); await pg.waitForTimeout(600); } });
      dit(ok1.etat === 'connecte' && ok1.vrm === 'vendeur@exemple.test', 'chemin 1 joué jusqu’au bout : « Me connecter » ⇒ « Connecté à VRM », le compte nommé', `${ok1.etat} ${ok1.vrm}`);
      { const m = ok1.envoyes.find((x) => x.action === 'ouvrirPanneauAccueil'), i = actions(ok1).indexOf('authLogin');
        dit(!!m && m.tab === 4321 && actions(ok1).indexOf('ouvrirPanneauAccueil') > i && ok1.ferme, '5.453 « Me connecter » réussi ⇒ le panneau s’ouvre (onglet Vinted de départ) et la fenêtre se ferme', JSON.stringify(ok1.envoyes.slice(-3))); }
    });

    console.log('\n── Service worker d’avant (code périmé), ou muet');
    await essaie('périmé', async () => {
      const a = await rendre(nav, null, { faux: { authEtat: { ok: true, connecte: true, email: 'vendeur@exemple.test' } } });
      dit(a.etat === 'connecte' && !a.erreurs.length, 'un fond d’avant la 5.415 (pas d’`etatConnexion`) : son `authEtat` ramené au même état', a.etat);
      const m = await rendre(nav, null, {});
      dit(m.etat === 'muet' && m.pleins === 1 && m.phrases === 1, 'fond muet : « l’extension ne répond pas » et le geste (⟳), jamais « connecté » ni « déconnecté »', `${m.etat} · ${m.phrase}`);
      const p = await rendre(nav, UN, { faux: { lierFerme: true, code: '5.410.8' }, geste: (pg) => pg.click('[data-se-connecter]') });
      dit(p.ouverts.some((u) => /lier-extension=abcdefghijklmnopabcdefghijklmnop/.test(u)) && p.recharges === 1 && p.secours === 'recharge', '« Se connecter » sur un code périmé : VRM s’ouvre quand même, puis ⟳ une fois', JSON.stringify({ o: p.ouverts, r: p.recharges, s: p.secours }));
    });

    console.log('\n── La carte et la réparation (inchangées)');
    await essaie('carte', async () => {
      const c = await rendre(nav, UN, { mode: 'carte' });
      dit(c.cadre.badge && c.cadre.drapeau && c.cadre.vide && !c.envoyes.filter((x) => x.action !== 'paysOnglet').length,   // `paysOnglet` : le pays de l'onglet, une lecture locale (liens vinted.fr / .it…)
        'la carte charge vrm-badge.js en cadre, rien d’autre', JSON.stringify([c.cadre, c.envoyes]));
      const a = await rendre(nav, UN, { mode: 'reparer', faux: { code: '5.129.0' } });
      dit(a.recharges === 1 && a.reparation === 'recharge', 'réparer : code d’avant ⇒ ⟳ une fois', `${a.recharges} ${a.reparation}`);
      const b = await rendre(nav, UN, { mode: 'reparer', faux: { code: '5.129.0', stock: { vrmReparation: a.mem.vrmReparation } } });
      dit(b.recharges === 0 && b.reparation === 'deja', 'réparer : pas une seconde fois', `${b.recharges} ${b.reparation}`);
      const d = await rendre(nav, UN, { mode: 'reparer', faux: { code: '5.415.0' } });
      dit(d.recharges === 0 && d.reparation === 'a-jour', 'réparer : code à jour ⇒ rien', `${d.recharges} ${d.reparation}`);
    });

    console.log('\n── Langue et teinte');
    await essaie('langue', async () => {
      const en = await rendre(nav, UN, { locale: 'en-US' });
      const fr = await rendre(nav, UN);
      dit(en.plein && en.plein !== fr.plein && en.sert && en.sert !== fr.sert, 'navigateur en anglais : la fenêtre parle anglais', `${en.plein} · ${en.sert}`);
      const s = await rendre(nav, UN, { faux: { stock: { vrmApparence: 'sombre' } } });
      dit(s.theme === 'sombre' && s.fond !== fr.fond, 'la teinte choisie dans VRM (sombre) passe avant le système', `${s.theme} ${s.fond}`);
    });
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} popup : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
