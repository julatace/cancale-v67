// Banc « mes-comptes-sites » (17 déc., sites-suite) — docs/passation/2026-12-17-sites-suite.md. La suite de « Mes sites »
// (audit UX S1.5, S1.6, S2, barre latérale, Connexions). Le vrai build, la vraie FORME des lignes (vinted_accounts, lbc_accounts
// avec un compte nommé « Moi », vc_session + profils_sites, ebay_comptes, lbc_fil_* et vc_fil_* projetés par meta->>, vc_messages,
// vrm_colis_aposter publiée) et le vrai pont de l'extension. À 390 tactile et 1512, clair et sombre :
//   C1 « Mes comptes » : un groupe par site, ordre fixe Vinted · Leboncoin · eBay · Vestiaire ; un site choisi sans compte garde sa
//      place (« Pas relié ») ; aucun compte nommé « Moi » ; chaque interrupteur porte son MOT visible « Dans les totaux », sa cible
//      ≥ 44, son nom accessible contient le mot ; rien ne déborde ;
//   E1 l'espace Leboncoin (puis Vestiaire) : un en-tête d'état, QUATRE cases dans l'ordre fixe, chaque case ≥ 44 ; « pas su » ⇒ « — »
//      (jamais 0) ; les messages à répondre comptés ; les gestes (Annonces, Ventes, Messages) ; rien ne bouge quand les nombres arrivent ;
//   N1 Connexions : l'extension de CE navigateur répond et aucune installation n'est publiée ⇒ « Ce navigateur », jamais « Aucun
//      navigateur » ; aucun numéro de version brut à l'écran ;
//   L1 (1512) la barre latérale : « 5 comptes · 3 sites » quand « Mes comptes » l'a publié.
// `SHOTS=<dossier>` : captures. `LARGEURS`, `THEMES`, `SCENARIOS` : un morceau.
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design par défaut de l'app (consigne du 17 déc.)
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5900 + Math.floor(Math.random() * 300));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SCENARIOS = liste('SCENARIOS', 'comptes,lbc,lbcjamais,vc,connexions,laterale');
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const iso = H.iso, HEURE = 3600e3, T = Date.now();
const isoMs = (ms) => new Date(ms).toISOString();
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const TOUS = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
const main = (sites) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: { sites, at: iso(0) }, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] } });
const ligne = (id, data) => ({ id, owner: H.UID, updated_at: iso(0), data, meta: {} });
const LBC1 = '8442aaaa-0000-4000-8000-000000000001', LBC2 = '8442aaaa-0000-4000-8000-000000000002';
const LIGNES = [
  // Leboncoin : un compte que la page a nommé « Moi » (le libellé du menu), un autre au vrai pseudo.
  ligne('lbc_accounts', { accounts: {
    [LBC1]: { id: LBC1, name: 'Moi', type: 'particulier', seenAt: isoMs(T - 2 * HEURE), sessionAt: isoMs(T - 2 * HEURE) },
    [LBC2]: { id: LBC2, name: 'sneakers_lyon', type: 'particulier', seenAt: isoMs(T - 3 * HEURE), sessionAt: isoMs(T - 3 * HEURE) },
  }, updatedAt: iso(0) }),
  ligne('lbc_listings', { lectures: { [LBC1]: { at: isoMs(T - 2 * HEURE) }, [LBC2]: { at: isoMs(T - 3 * HEURE) } }, items: {} }),
  // Vestiaire : un compte, son pseudo public lu (profils_sites).
  ligne('vc_session', { id: 'vc123', at: isoMs(T - 2 * HEURE), comptes: { vc123: isoMs(T - 2 * HEURE) } }),
  ligne('profils_sites', { vestiaire: { vc123: { nom: 'maison_basket' } } }),
  ligne('vc_messages', { conversations: { conv1: { compte: 'vc123', nonLu: true, apercu: 'Bonjour', date: isoMs(T - HEURE) }, conv2: { compte: 'vc123', nonLu: false, apercu: 'Merci', date: isoMs(T - 5 * HEURE) } }, capturedAt: isoMs(T - HEURE) }),
  // eBay : le compte relié par la connexion officielle.
  ligne('ebay_comptes', { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_ebay', type: 'pro', site: 'FR' }] }),
  // Les fils Leboncoin (meta->> : n, dernierAt, apercu, dernierDeMoi, compte) : 2 à répondre, 1 répondu.
  ligne('lbc_fil_aaa111', { n: 3, dernierAt: isoMs(T - HEURE), apercu: 'Toujours dispo ?', dernierDeMoi: false, compte: LBC1 }),
  ligne('lbc_fil_bbb222', { n: 2, dernierAt: isoMs(T - 2 * HEURE), apercu: 'Ok merci', dernierDeMoi: true, compte: LBC1 }),
  ligne('lbc_fil_ccc333', { n: 1, dernierAt: isoMs(T - 3 * HEURE), apercu: 'Prix ferme ?', dernierDeMoi: false, compte: LBC2 }),
];
// Le pont de l'extension (la forme de bridge.js) : `banc_ext` = sa version ; absent ⇒ aucune réponse.
const PONT = ([uid]) => {
  const v = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object' || !v()) return;
    const version = v();
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte: true, expiree: false, email: 'banc@exemple.fr', user_id: uid, cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', user_id: uid }, vinted: null, cmds: {} } });
  });
};
// Le suivi image par image des cases (E1 : rien ne bouge quand un nombre arrive).
const SUIVI = () => {
  const E = window.__esp = { bouge: 0, images: 0, quoi: [] };
  const mesure = () => [...document.querySelectorAll('[data-esp-case], [data-espace-site-rubrique]')].map((e) => { const z = e.getBoundingClientRect(); return [Math.round(z.top + scrollY), Math.round(z.height)]; });
  const tour = () => { const m = mesure(); if (m.length) { if (E.r && E.r.length === m.length) { E.images++; m.forEach((r, i) => { const a = E.r[i]; if (Math.abs(a[0] - r[0]) > 0.5 || Math.abs(a[1] - r[1]) > 0.5) { E.bouge++; if (E.quoi.length < 5) E.quoi.push(i + ':' + a + '→' + r); } }); } E.r = m; } requestAnimationFrame(tour); };
  requestAnimationFrame(tour);
};
const SC = {
  comptes: { tab: 'vintedaccounts', sites: ['vinted', 'leboncoin', 'ebay'], ext: '5.676.0' },   // Vestiaire pas choisi mais a un compte ⇒ son groupe quand même
  lbc: { tab: 'espace_leboncoin', sites: TOUS, ext: '5.676.0' },
  vc: { tab: 'espace_vestiaire', sites: TOUS, ext: '5.676.0' },
  lbcjamais: { tab: 'espace_leboncoin', sites: TOUS, ext: '5.676.0', sans: ['lbc_listings'] },   // « Mes annonces » jamais lue ⇒ « — », jamais 0
  connexions: { tab: 'connexions', sites: TOUS, ext: '5.676.0' },
  laterale: { tab: 'journee', sites: TOUS, ext: '', local: { vrm_comptes_total: { owner: H.UID, n: 5, sites: 3, at: T } }, ordi: true },
};

async function ouvrirSc(nav, s, W, th) {
  const base = { lignes: [main(s.sites), ...LIGNES.filter((l) => !(s.sans || []).includes(l.id)).map((l) => ({ ...l, data: JSON.parse(JSON.stringify(l.data)) }))], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: s.tab, local: { banc_ext: s.ext, ...(s.local || {}) }, creeLe: iso(90) });
  await o.pg.addInitScript(PONT, [H.UID]);
  await o.pg.addInitScript(SUIVI);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  return o;
}
// Ce qui déborde (un texte coupé sans ellipse) ou sort de son cadre, dans `sel`.
const debordements = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].flatMap((r) => {
  const z = r.getBoundingClientRect();
  return [...r.querySelectorAll('*')].filter((e) => { const y = e.getBoundingClientRect(); if (y.width <= 2 || y.height <= 2) return false; return e.children.length === 0 && e.textContent.trim() && ((e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis' && getComputedStyle(e).overflow !== 'visible') || (y.width && (y.right > z.right + 0.5 || y.left < z.left - 0.5))); }).map((e) => e.textContent.trim().slice(0, 40));
}), sel);

async function scenario(nav, nom, W, th) {
  const s = SC[nom]; const T0 = `[${nom} ${W} ${th}]`;
  if (s.ordi && W < 700) return;
  const o = await ouvrirSc(nav, s, W, th); const pg = o.pg;
  try {
    if (nom === 'comptes') {
      const pret = await H.attendre(pg, () => pg.evaluate(() => document.querySelectorAll('[data-mc-site]').length >= 4 && !!document.querySelector('[data-mc-site="vestiaire"] [data-adist-compte]')), 25000);
      await pg.waitForTimeout(800);
      const x = await pg.evaluate(() => {
        const g = [...document.querySelectorAll('[data-mc-site]')].map((e) => ({ site: e.getAttribute('data-mc-site'), n: e.getAttribute('data-mc-n'), vide: !!e.querySelector('[data-mc-vide]'), ajouter: (() => { const a = e.querySelector('[data-mc-ajouter]'); return a ? Math.round(a.getBoundingClientRect().height) : 0; })(), titres: [...e.querySelectorAll('.n-rangee-titre')].map((t) => t.textContent.trim()) }));
        const sw = [...document.querySelectorAll('[data-ecran-comptes="liste"] input[role="switch"]')].map((i) => { const b = i.closest('.n-rangee-bascule'); const z = (b || i).getBoundingClientRect();           return { nom: i.getAttribute('aria-label') || '', h: Math.round(z.height), w: Math.round(z.width) }; });
        const h1 = [...document.querySelectorAll('.vrm-main h1')].find((e) => e.getBoundingClientRect().width > 0), g0 = document.querySelector('[data-mc-site]');
        const zh = h1 && h1.getBoundingClientRect(), zg = g0 && g0.getBoundingClientRect();
        const rg = h1 ? (() => { const r = document.createRange(); r.selectNodeContents(h1); return r.getBoundingClientRect(); })() : null;   // le TEXTE du titre
        const carte = g0 && g0.querySelector('.n-groupe-carte'); const zc = carte && carte.getBoundingClientRect();
        const col0 = document.querySelector('[data-mc-col-totaux]'); const zt = g0 && g0.querySelector('.n-groupe-tete'); const zcol = col0 && col0.getBoundingClientRect();
        const col = [...document.querySelectorAll('[data-mc-col-totaux]')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.textContent.trim());
        return { g, sw, col, motsSous: document.querySelectorAll('[data-ecran-comptes="liste"] .n-rangee-bascule-lib').length,
          lettres: document.querySelectorAll('[data-mc-site] [data-v4-av="initiale"]').length, logos: document.querySelectorAll('[data-mc-site] [data-v4-av="logo"], [data-mc-site] [data-v4-av="photo"]').length,
          grand: document.querySelectorAll('[data-aj-ajouter=""]').length, ecart: zh && zg ? Math.round(zg.top - zh.bottom) : null, gauche: rg && zc ? Math.round(rg.left - zc.left) : null, colSurCarte: zcol && zc ? Math.round(zcol.bottom - zc.top) : null,
          pleins: [...document.querySelectorAll('.vrm-main .sb-btn-plein')].filter((b) => b.getBoundingClientRect().width > 0).length };
      });
      dit(pret, `${T0} C0 « Mes comptes » s'affiche avec ses groupes`, x.g);
      dit(x.g.map((y) => y.site).join(',') === 'vinted,leboncoin,ebay,vestiaire', `${T0} C1 un groupe par site, ordre fixe`, x.g.map((y) => y.site));
      dit(x.g.find((y) => y.site === 'leboncoin') && x.g.find((y) => y.site === 'leboncoin').n === '2' && x.g.find((y) => y.site === 'ebay').n === '1' && x.g.find((y) => y.site === 'vestiaire').n === '1', `${T0} C1b eBay et Vestiaire ont leurs comptes, Leboncoin ses deux`, x.g);
      dit(x.g.length >= 4 && x.g.every((y) => y.ajouter >= 44), `${T0} C1c « Ajouter un compte » dans le groupe de chaque site (≥ 44)`, x.g.map((y) => y.site + ':' + y.ajouter));
      dit(!x.g.some((y) => y.titres.some((t) => /^moi$/i.test(t))), `${T0} C2 aucun compte nommé « Moi »`, x.g.map((y) => y.titres));
      dit(!x.g.some((y) => y.titres.some((t) => /n° |[0-9a-f]{8}/i.test(t))) && x.g.some((y) => y.titres.includes('Compte Leboncoin 1')), `${T0} C2c jamais un identifiant brut : « Compte Leboncoin 1 »`, x.g.map((y) => y.titres));
      dit(x.g.some((y) => y.titres.includes('sneakers_lyon')) && x.g.some((y) => y.titres.includes('maison_basket')) && x.g.some((y) => y.titres.includes('boutique_ebay')), `${T0} C2b chaque compte avec son vrai pseudo`, x.g.map((y) => y.titres));
      dit(x.col.length === 1 && x.col[0] === 'Dans les totaux' && x.motsSous === 0, `${T0} C3 « Dans les totaux » dit UNE fois (en-tête), jamais sous chaque interrupteur`, { col: x.col, sous: x.motsSous });
      dit(x.sw.length >= 4 && x.sw.every((i) => i.nom.startsWith('Dans les totaux')), `${T0} C3c chaque interrupteur garde le sens dans son nom`, x.sw.map((i) => i.nom));
      dit(x.lettres === 0 && x.logos >= 5, `${T0} C6 aucun avatar en lettre : la photo, sinon le logo du site`, { lettres: x.lettres, logos: x.logos });
      dit(x.grand === 0, `${T0} C7 plus de grand bouton « Ajouter un compte » en doublon`, x.grand);
      dit(x.colSurCarte != null && x.colSurCarte <= 0, `${T0} C3d « Dans les totaux » sur la ligne du titre, jamais sur la carte`, x.colSurCarte);
      dit(x.ecart >= 12 && Math.abs(x.gauche) <= 2, `${T0} C8 le titre aligné sur la liste, avec sa marge dessous (${x.ecart} px)`, { ecart: x.ecart, gauche: x.gauche });
      dit(x.sw.every((i) => i.h >= 44 && i.w >= 44), `${T0} C3b cible de l'interrupteur ≥ 44`, x.sw.map((i) => i.w + '×' + i.h));
      const deb = await debordements(pg, '[data-mc-site] [data-adist-compte]');
      dit(!deb.length, `${T0} C4 rien ne déborde`, deb);
      dit(x.pleins <= 1, `${T0} C5 au plus un bouton plein`, x.pleins);
      await capture(pg, `comptes-${W}-${th}`);
    } else if (nom === 'lbcjamais') {
      await H.attendre(pg, () => pg.evaluate(() => { const e = document.querySelector('[data-esp-case="enligne"]'); return e && e.getAttribute('data-esp-etat') !== 'lecture'; }), 20000);
      await pg.waitForTimeout(600);
      const c = await pg.evaluate(() => { const e = document.querySelector('[data-esp-case="enligne"]'); return e ? { etat: e.getAttribute('data-esp-etat'), v: (e.querySelector('.n-v4-case-v') || {}).textContent } : null; });
      dit(c && c.etat === 'passu' && c.v === '—', `${T0} E8 « Mes annonces » jamais lue ⇒ « En ligne — », jamais 0`, c);
        } else if (nom === 'lbc' || nom === 'vc') {
      const site = nom === 'lbc' ? 'leboncoin' : 'vestiaire';
      await H.attendre(pg, () => pg.evaluate(() => document.querySelectorAll('[data-esp-case]').length === 4), 20000);
      await pg.evaluate(() => { window.__esp.bouge = 0; window.__esp.images = 0; window.__esp.quoi = []; });
      await H.attendre(pg, () => pg.evaluate(() => [...document.querySelectorAll('[data-esp-case]')].every((e) => e.getAttribute('data-esp-etat') !== 'lecture') && !!document.querySelector('[data-esp-tete] [data-ms-etat]:not([data-ms-etat="lecture"])')), 20000);
      await pg.waitForTimeout(900);
      const x = await pg.evaluate(() => ({
        cases: [...document.querySelectorAll('[data-esp-case]')].map((e) => { const z = e.getBoundingClientRect(); return { cle: e.getAttribute('data-esp-case'), etat: e.getAttribute('data-esp-etat'), n: e.getAttribute('data-n'), v: (e.querySelector('.n-v4-case-v') || {}).textContent, h: Math.round(z.height), w: Math.round(z.width), bouton: e.tagName === 'BUTTON' }; }),
        tete: (() => { const r = document.querySelector('[data-esp-tete] [data-ms-etat]'); return r ? { etat: r.getAttribute('data-ms-etat'), comptes: r.getAttribute('data-esp-comptes'), titre: (r.querySelector('.n-rangee-titre') || {}).textContent, h: Math.round(r.getBoundingClientRect().height) } : null; })(),
        rub: [...document.querySelectorAll('[data-espace-site-rubrique]')].map((e) => e.getAttribute('data-espace-site-rubrique')),
        bouge: window.__esp.bouge, images: window.__esp.images, quoi: window.__esp.quoi,
      }));
      dit(x.tete && x.tete.etat === 'relie' && x.tete.h >= 44, `${T0} E1 l'en-tête dit l'état (relié) et se touche (≥ 44)`, x.tete);
      dit(nom === 'lbc' ? x.tete && /sneakers_lyon|n° /.test(x.tete.titre || '') && !/^moi/i.test(x.tete.titre || '') : x.tete && /maison_basket/.test(x.tete.titre || ''), `${T0} E1b l'en-tête nomme le compte (vrai pseudo, jamais « Moi »)`, x.tete);
      dit(x.cases.map((c) => c.cle).join(',') === 'enligne,aposter,ventes,messages', `${T0} E2 quatre cases, ordre fixe`, x.cases.map((c) => c.cle));
      dit(x.cases.every((c) => c.h >= 44 && c.w >= 44 && c.bouton), `${T0} E2b chaque case se touche (≥ 44)`, x.cases.map((c) => c.w + '×' + c.h));
      dit(x.cases.every((c) => c.etat !== 'passu' || c.v === '—'), `${T0} E3 « pas su » ⇒ « — », jamais 0`, x.cases);
      const msg = x.cases.find((c) => c.cle === 'messages') || {};
      dit(msg.etat === 'lu' && msg.n === (nom === 'lbc' ? '2' : '1'), `${T0} E4 les messages à répondre comptés (${nom === 'lbc' ? 2 : 1})`, msg);
      dit(x.rub.join(',') === 'annonces,ventes,messages', `${T0} E5 les gestes : Annonces, Ventes, Messages`, x.rub);
      dit(x.images > 5 && x.bouge === 0, `${T0} E6 rien ne bouge quand les nombres arrivent (${x.images} images)`, x.quoi);
      const deb = await debordements(pg, '[data-esp-tete], [data-esp-cases]');
      dit(!deb.length, `${T0} E7 rien ne déborde`, deb);
      await capture(pg, `espace-${site}-${W}-${th}`);
    } else if (nom === 'connexions') {
      await H.attendre(pg, () => pg.evaluate(() => { const e = document.querySelector('[data-cnx-etat]'); return e && e.getAttribute('data-cnx-etat') !== 'lecture'; }), 20000);
      await pg.waitForTimeout(2500);
      const x = await pg.evaluate(() => ({ aucun: (document.querySelector('[data-cnx-aucun]') || { getAttribute: () => null }).getAttribute('data-cnx-aucun'), texte: (document.querySelector('[data-ecran-connexions]') || {}).innerText || '' }));
      dit(x.aucun === 'ici', `${T0} N1 l'extension de ce navigateur répond ⇒ « Ce navigateur », jamais « Aucun navigateur »`, x);
      dit(!/\b\d+\.\d+\.\d+\b/.test(x.texte), `${T0} N2 aucun numéro de version brut à l'écran`, (x.texte.match(/\b\d+\.\d+\.\d+\b/) || [])[0]);
      await capture(pg, `connexions-${W}-${th}`);
    } else if (nom === 'laterale') {
      await H.attendre(pg, () => pg.evaluate(() => /comptes · \d+ sites/.test(document.body.innerText)), 20000);
      const t = await pg.evaluate(() => (document.body.innerText.match(/\d+ comptes? · \d+ sites?/) || [''])[0]);
      dit(t === '5 comptes · 3 sites', `${T0} L1 la barre latérale compte tous les sites`, t);
      await capture(pg, `laterale-${W}-${th}`);
    }
  } finally { await o.ctx.close(); }
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await nav0();
  try {
    for (const nom of SCENARIOS) for (const W of LARGEURS) for (const th of THEMES) {
      try { await scenario(nav, nom, W, th); } catch (e) { dit(false, `[${nom} ${W} ${th}] le scénario tourne`, e.message); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK, ${ko} KO.`);
  if (ko) console.log('Rouges :\n  ' + rouges.join('\n  '));
  process.exit(ko ? 1 : 0);
})();
