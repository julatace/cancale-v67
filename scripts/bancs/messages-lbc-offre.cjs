#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCEPTER UNE OFFRE LEBONCOIN DANS LES MESSAGES » (30 nov., ext. 5.466.0 `lbcaccepteroffre`)
//  Julien : « fait pareil pour leboncoin ». La vraie app (dist/), un monde inventé : une conversation Leboncoin avec UNE offre
//  de l'acheteur (40 €) sur une annonce affichée 50 € dont le prix mini est 45 € ; une autre conversation à l'offre expirée.
//  L'ordinateur du vendeur (« À distance ») a CE compte Leboncoin dans un onglet :
//    · extension 5.466.0 : la carte dit « −20 % », « 5 € sous ton mini », « Refuser » et « Accepter 40 € » allumés ; la feuille
//      dit « Accepter vend l’article à 40 € » ET « sous ton plancher (45 €) », « Oui, accepter à 40 € » ; confirmé ⇒ UNE
//      commande `accepter` Leboncoin pour CETTE conversation et CETTE offre, au montant vu, avec SA confirmation du chiffre ;
//      un second toucher ne dépose rien de plus ;
//    · extension 5.465.0 : Accepter et Refuser ÉTEINTS (la raison : mettre à jour), rien ne part ;
//    · l'offre expirée : aucun bouton, « Offre expirée ».
//  À 390 (tactile) et 1512, clair et sombre. BANC_CAPTURE=/dossier pour les captures. BANC_PORT=4863 par défaut. --court : 390 clair.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4863;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-lbcoffre-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const LBC = '8442aaaa-0000-4000-8000-000000000001', AD = '3290000104', C1 = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', C2 = 'b1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5e', OID = 'msg-offre-77';
const APP = '0123456789abcdef';
let M;

function semer(ver) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_)/.test(r.id));
  M.st.tables.vinted_accounts = [];
  const fil = (conv, offre, apercu, min) => app.push({ id: 'lbc_fil_' + conv, owner: U.id, updated_at: iso(t), data: { v: 1, conv, n: 2, dernierAt: iso(t - min * 60000), apercu, dernierDeMoi: false, compte: LBC, annonce: AD,
    messages: [{ id: 'm1', t: 'Bonjour, elle est toujours disponible ?', at: iso(t - (min + 5) * 60000), deMoi: false }, { id: 'm2', t: apercu, at: iso(t - min * 60000), deMoi: false }],
    offres: [offre], capturedAt: iso(t) } });
  fil(C1, { id: OID, at: iso(t - 6 * 60000), deMoi: false, c: 4000, s: 'PENDING' }, 'Je vous propose 40 €', 6);
  fil(C2, { id: 'msg-offre-12', at: iso(t - 300 * 60000), deMoi: false, c: 3000, s: 'EXPIRED' }, 'Et à 30 € ?', 300);
  app.push({ id: 'lbc_listings', owner: U.id, updated_at: iso(t), data: { items: { [AD]: { id: AD, subject: 'Nike Shox TL noire', account: LBC, status: 'active', price: [50] } }, lectures: {} } });
  app.push({ id: 'lbc_messages', owner: U.id, updated_at: iso(t), data: { comptes: { [LBC]: { name: 'Julie (Leboncoin)' } } } });
  // L'ordinateur du vendeur, allumé, CE compte Leboncoin dans un onglet (la forme de `publierPresence`).
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver, code: ver, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'leboncoin', id: LBC, nom: 'Julie (Leboncoin)' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
}
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, ad }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s));
        localStorage.setItem('vrm_lbc_liens', JSON.stringify({ [ad]: '12' })); localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ 91010001: { numero: '12', min: '45', buyPrice: '20' } })); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, ad: AD });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };
async function ouvrirFil(pg, conv) {
  await pg.evaluate((c) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('[data-lbc-fil-ouvert] .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    const formes = COURT ? [[true, false]] : [[true, false], [true, true], [false, false], [false, true]];
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      for (const ver of ['5.466.0', '5.465.0']) {
        console.log(`\n── ${nom} · extension ${ver}`);
        semer(ver);
        const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 2 ? true : null);
        await attendre(1500);
        const lu = await ouvrirFil(pg, C1);
        await attendreQue(pg, () => document.querySelector('[data-offre-lbc] [data-agir-accepter]') ? true : null, null, 20000);
        await attendre(1500);
        const carte = await pg.evaluate(() => { const b = document.querySelector('[data-offre-lbc] [data-agir-accepter]'); const e = document.querySelector('[data-offre-lbc] [data-mp-ecart]'); const ref = document.querySelector('[data-offre-lbc] [data-agir-refuser]');
          const mini = document.querySelector('[data-offre-lbc] [data-offre-niveau]'); const mt = document.querySelector('[data-offre-lbc] [data-mp-montant]');
          const r = b ? b.getBoundingClientRect() : null, rr = ref ? ref.getBoundingClientRect() : null;
          return b ? { agir: b.getAttribute('data-agir'), raison: b.getAttribute('data-agir-raison'), ecart: e && e.getAttribute('data-mp-ecart'), mini: mini && mini.getAttribute('data-offre-niveau'), miniTxt: mini && mini.textContent, montant: mt && mt.getAttribute('data-mp-montant'),
            refuser: ref && ref.getAttribute('data-agir'), refRaison: ref && ref.getAttribute('data-agir-raison'), h: r && r.height, hr: rr && rr.height, txt: b.innerText, offre: document.querySelector('[data-offre-lbc]').getAttribute('data-offre-lbc'),
            deb: document.documentElement.scrollWidth - document.documentElement.clientWidth } : null; });
        dit(lu && carte && carte.offre === OID && carte.montant === '40' && carte.ecart === '20' && carte.mini === 'sous-minimum' && /5/.test(carte.miniTxt || ''),
          `${nom} ${ver} : la carte d'offre Leboncoin : 40 €, « −20 % » sous 50 €, « 5 € sous ton mini »`, JSON.stringify(carte));
        dit(carte && carte.h >= 44 && carte.hr >= 44 && carte.deb <= 0, `${nom} ${ver} : « Accepter » et « Refuser » font au moins 44 px, aucun débordement`, JSON.stringify(carte));
        if (ver === '5.466.0') {
          dit(carte && carte.agir === 'ok' && carte.refuser === 'ok' && /40/.test(carte.txt), `${nom} : extension 5.466.0 ⇒ « Refuser » et « Accepter 40 € » allumés`, JSON.stringify(carte));
          await photo(pg, `lbc-offre-carte-${nom}`);
          await pg.click('[data-offre-lbc] [data-agir-accepter]').catch(() => {});
          const f = await attendreQue(pg, () => { const v = document.querySelector('[data-agir-vend]'); const g = document.querySelector('[data-agir-garde-raison]'); const o = document.querySelector('[data-agir-accepter-confirmer]'); const fp = document.querySelector('[data-agir-fait-par]');
            return v && o ? { vend: v.getAttribute('data-agir-vend'), vendTxt: v.innerText, garde: g && g.getAttribute('data-agir-garde-raison'), gardeTxt: g && g.innerText, oui: o.innerText, ouiGarde: o.getAttribute('data-agir-garde'), faitPar: fp && fp.innerText } : null; }, null, 8000);
          dit(f && f.vend === '4000' && /vend l’article à 40/.test(f.vendTxt) && !/paire/.test(f.vendTxt), `${nom} : la feuille dit « Accepter vend l’article à 40 € »`, JSON.stringify(f));
          dit(f && /plancher/.test(f.garde || '') && /45/.test(f.gardeTxt || '') && f.ouiGarde === '4000' && /Oui, accepter à 40/.test(f.oui), `${nom} : sous le plancher (45 €) ⇒ dit avec le chiffre, « Oui, accepter à 40 € »`, JSON.stringify(f));
          dit(f && /Leboncoin/.test(f.faitPar || ''), `${nom} : la feuille dit que VRM ouvre la conversation sur Leboncoin et touche « Accepter » lui-même`, JSON.stringify(f));
          dit(!commandes().some((c) => c.geste === 'accepter'), `${nom} : rien n'est parti avant « Oui »`, JSON.stringify(commandes()));
          await attendre(900); await photo(pg, `lbc-offre-feuille-${nom}`);
          await pg.click('[data-agir-accepter-confirmer]').catch(() => {});
          await attendre(3500);
          await pg.click('[data-offre-lbc] [data-agir-accepter]').catch(() => {});
          await attendre(800);
          const o2 = await pg.$('[data-agir-accepter-confirmer]'); if (o2) { await o2.click().catch(() => {}); await attendre(2500); }
          const acc = commandes().filter((c) => c.geste === 'accepter');
          dit(acc.length === 1 && acc[0].site === 'leboncoin' && acc[0].compte === LBC && acc[0].args.conv === C1 && acc[0].args.offre === OID && Number(acc[0].args.prix) === 40 && Number(acc[0].args.confirmeC) === 4000 && acc[0].confirme === true,
            `${nom} : UNE commande accepter Leboncoin — CETTE conversation, CETTE offre, 40 €, SA confirmation du chiffre ; un second toucher n'en dépose pas d'autre`, JSON.stringify(acc));
          await photo(pg, `lbc-offre-envoye-${nom}`);
          // L'offre expirée : aucun bouton, dite.
          await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
          await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 2 ? true : null);
          await attendre(1500);
          let lu2 = await ouvrirFil(pg, C2); if (!lu2) { await attendre(1500); lu2 = await ouvrirFil(pg, C2); }
          await attendre(2500);
          const close = await pg.evaluate(() => ({ acc: document.querySelectorAll('[data-agir-accepter]').length, ref: document.querySelectorAll('[data-agir-refuser]').length, dit: (document.querySelector('[data-offre-lbc-tranchee]') || {}).getAttribute ? document.querySelector('[data-offre-lbc-tranchee]').getAttribute('data-offre-lbc-tranchee') : null }));
          dit(close.acc === 0 && close.ref === 0 && close.dit === 'expiree', `${nom} : une offre expirée ⇒ ni Accepter ni Refuser, « Offre expirée »`, JSON.stringify(close));
          await photo(pg, `lbc-offre-expiree-${nom}`);
        } else {
          dit(carte && carte.agir === 'lecture' && /retard/.test(carte.raison || '') && carte.refuser === 'lecture', `${nom} : extension 5.465.0 ⇒ Accepter et Refuser ÉTEINTS (« mets à jour »)`, JSON.stringify(carte));
          const raisonTxt = await pg.evaluate(() => (document.querySelector('[data-offre-lbc]') || {}).innerText || '');
          dit(/5\.466\.0/.test(raisonTxt), `${nom} : la raison nomme la version à installer (5.466.0)`, raisonTxt.slice(0, 300));
          await pg.click('[data-offre-lbc] [data-agir-accepter]').catch(() => {});
          await attendre(1200);
          dit(!(await pg.$('[data-agir-accepter-confirmer]')) && commandes().length === 0, `${nom} : toucher Accepter éteint ⇒ rien ne s'ouvre, rien ne part`, JSON.stringify(commandes()));
          await photo(pg, `lbc-offre-ancienne-${nom}`);
        }
        dit(erreurs.length === 0, `${nom} ${ver} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
