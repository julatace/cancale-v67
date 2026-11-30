#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE : ACCEPTER UNE OFFRE » (30 nov., ext. 5.467.0 `vcaccepteroffre`)
//  Julien : « fait pareil pour vestiaire » (l'acceptation Vinted de la 5.463).
//  La vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs). Messages (en tête, les offres Vestiaire) : une offre REÇUE de 200 € sur un
//  article affiché 249 € (N° 124, prix mini 250 €), une offre envoyée, une offre EXPIRÉE. Ce navigateur n'a pas d'extension
//  (comme l'iPhone) : l'ordinateur allumé a le compte Vestiaire « boutique_vc » dans son onglet (`presence_*`).
//    · ordinateur en 5.467.0 : la carte dit « −20 % » et « 50 € sous ton mini » ; « Accepter 200 € » allumé ; la feuille dit
//      « Accepter vend l'article à 200 € », « sous ton plancher (250 €) », ce que VRM va faire, « Oui, accepter à 200 € » ;
//      confirmé ⇒ UNE commande `offre` / accepter pour CETTE négociation, au nom de boutique_vc, SA confirmation (confirmeC
//      20000) et le prix vu (vuC 20000) ; un second toucher ne dépose rien de plus ; « Refuser » : une feuille, une commande ;
//    · ordinateur en 5.466.0 : Accepter / Refuser ÉTEINTS (mettre à jour) — rien ne part ;
//    · l'offre expirée : aucun bouton.
//  À 390 (tactile) et 1512, clair et sombre. BANC_CAPTURE=/dossier pour les captures. BANC_PORT=4871 par défaut. --court : 390 clair.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4871;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vcao-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const VC = '777000111', APP = 'bbbbbbbbbbbbbbbb', NEGO = '1700001', PROD = '60001';
const NUMEROS = { f124: { numero: '124', min: '250' } };
let M;

function semer(ver) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|ext_appareil_|vc_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: '41000001', login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  const offre = (id, o) => Object.assign({ id, produit: PROD, compte: VC, ouverte: true, fermee: false, acceptee: false, aToi: true, titre: 'Nike Air Max 90 inventée', photo: '', lien: '',
    offre: 20000, net: 16400, initial: 24900, min: 17500, expire: iso(t + 20 * 3600e3), resteVendeur: 2, dernier: { action: 'offer', par: 'acheteur', cents: 20000, at: iso(t - 30 * 60000) }, evenements: [] }, o || {});
  app.push({ id: 'vc_offres', owner: U.id, updated_at: iso(t), data: { v: 1, capturedAt: iso(t - 60000), lecture: { at: iso(t - 60000) }, offres: {
    ['n' + NEGO]: offre(NEGO),
    n1700002: offre('1700002', { produit: '60002', titre: 'Gucci Cabas inventé', aToi: false, dernier: { action: 'offer', par: 'vendeur', cents: 23700, at: iso(t - 3 * 3600e3) } }),
    n1700003: offre('1700003', { produit: '60003', titre: 'Sac expiré inventé', expire: iso(t - 3600e3) }) } } });
  app.push({ id: 'vc_offres_recette', owner: U.id, updated_at: iso(t), data: { contre: { appris: true, raison: '', at: iso(t - 86400e3) } } });
  app.push({ id: 'vc_listings', owner: U.id, updated_at: iso(t), data: { items: {}, liens: { [PROD]: '124' }, capturedAt: iso(t - 60000), complet: true, total: 0 } });
  app.push({ id: 'vc_messages', owner: U.id, updated_at: iso(t), data: { compteur: 0, compteurs: {}, conversations: {}, lecture: { at: iso(t - 60000), complet: true } } });
  // L'ordinateur allumé : boutique_vc dans son onglet Vestiaire (la forme de `publierPresence`).
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver, code: ver, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vestiaire', id: VC, nom: 'boutique_vc' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver, code: ver, atMs: t, at: iso(t),
    vus: { vestiaire: { [VC]: t - 60000 } }, flux: {}, servie: ver, depassee: false } });
}
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); }
 } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, numeros: NUMEROS });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(400); } return null; };
// Messages réunit les sites : la puce « Vestiaire » du filtre ouvre sa messagerie (offres comprises).
const allerVestiaire = async (pg, nego) => attendreQue(pg, (n) => { if (document.querySelector(`[data-vc-offre="${n}"]`)) return true;
  const p = document.querySelector('[data-fp-site="vestiaire"]'); if (p && p.getAttribute('aria-pressed') !== 'true') p.click(); return null; }, nego, 45000);
const CARTE = (nego) => { const c = document.querySelector(`[data-vc-offre="${nego}"]`); if (!c) return null; const a = c.querySelector('[data-vc-offre-accepter]'), r = c.querySelector('[data-vc-offre-refuser]');
  const e = c.querySelector('[data-vc-offre-ecart]'), m = c.querySelector('[data-vc-offre-mini]'); const ra = a ? a.getBoundingClientRect() : null;
  try { c.scrollIntoView({ block: 'center' }); } catch (_) {}
  return { accepter: a ? a.getAttribute('data-agir') : null, raison: a ? a.getAttribute('data-agir-raison') : null, refuser: r ? r.getAttribute('data-agir') : null, txt: a ? a.innerText : '', h: ra && ra.height,
    ecart: e && e.getAttribute('data-vc-offre-ecart'), ecartTxt: e && e.innerText, mini: m && m.getAttribute('data-vc-offre-mini'), miniNiv: m && m.getAttribute('data-offre-niveau'), miniTxt: m && m.innerText,
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth }; };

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
      for (const ver of ['5.467.0', '5.466.0']) {
        console.log(`\n── ${nom} · ordinateur en ${ver}`);
        semer(ver);
        const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        const vu = await allerVestiaire(pg, NEGO);
        const c = await attendreQue(pg, CARTE, NEGO, 20000);
        await attendre(800);
        const c2 = (await pg.evaluate(CARTE, NEGO).catch(() => null)) || c;
        dit(vu && c2 && c2.ecart === '20' && c2.mini === '25000' && c2.miniNiv === 'sous-minimum' && /50/.test(c2.miniTxt || ''), `${nom} ${ver} : la carte dit « −20 % » et « 50 € sous ton mini »`, JSON.stringify(c2));
        dit(c2 && c2.h >= 44 && c2.deb <= 0, `${nom} ${ver} : « Accepter » fait au moins 44 px, aucun débordement`, JSON.stringify(c2));
        const expiree = await pg.evaluate(() => { const c = document.querySelector('[data-vc-offre="1700003"]'); return { carte: !!c, boutons: c ? c.querySelectorAll('[data-vc-offre-accepter],[data-vc-offre-refuser]').length : 0 }; });
        dit(!expiree.carte || expiree.boutons === 0, `${nom} ${ver} : l'offre expirée n'a aucun bouton`, JSON.stringify(expiree));
        if (ver === '5.467.0') {
          dit(c2 && c2.accepter === 'ok' && c2.refuser === 'ok' && /200/.test(c2.txt), `${nom} : 5.467.0 ⇒ « Accepter 200 € » et « Refuser » allumés`, JSON.stringify(c2));
          await photo(pg, `vc-accepter-carte-${nom}`);
          await pg.click(`[data-vc-offre="${NEGO}"] [data-vc-offre-accepter]`).catch(() => {});
          const f = await attendreQue(pg, () => { const v = document.querySelector('[data-vc-offre-vend]'); const g = document.querySelector('[data-vc-offre-garde-raison]'); const o = document.querySelector('[data-vc-offre-oui="accepter"]');
            return v && o ? { vend: v.getAttribute('data-vc-offre-vend'), vendTxt: v.innerText, garde: g && g.getAttribute('data-vc-offre-garde-raison'), gardeTxt: g && g.innerText, oui: o.innerText, ouiGarde: o.getAttribute('data-vc-offre-garde'), faitPar: (document.querySelector('[data-vc-offre-fait-par=""]') || {}).innerText || '' } : null; }, null, 8000);
          dit(f && f.vend === '20000' && /vend l.article à 200/.test(f.vendTxt), `${nom} : la feuille dit « Accepter vend l'article à 200 € »`, JSON.stringify(f));
          dit(f && /plancher/.test(f.garde || '') && /250/.test(f.gardeTxt || '') && f.ouiGarde === '20000' && /Oui, accepter à 200/.test(f.oui), `${nom} : sous le plancher (250 €) ⇒ dit avec le chiffre, « Oui, accepter à 200 € »`, JSON.stringify(f));
          dit(f && /Vestiaire/.test(f.faitPar) && /Accepter/.test(f.faitPar), `${nom} : la feuille dit que VRM ouvre l'offre sur Vestiaire et touche « Accepter » lui-même`, JSON.stringify(f));
          dit(!commandes().length, `${nom} : rien n'est parti avant « Oui »`, JSON.stringify(commandes()));
          await attendre(900); await photo(pg, `vc-accepter-feuille-${nom}`);
          await pg.click('[data-vc-offre-oui="accepter"]').catch(() => {});
          await attendre(3000);
          await pg.click(`[data-vc-offre="${NEGO}"] [data-vc-offre-accepter]`).catch(() => {});
          await attendre(700);
          const o2 = await pg.$('[data-vc-offre-oui="accepter"]'); if (o2) { await o2.click().catch(() => {}); await attendre(2500); }
          const acc = commandes().filter((x) => x.geste === 'offre' && x.args && x.args.geste === 'accepter');
          dit(acc.length === 1 && acc[0].site === 'vestiaire' && acc[0].compte === VC && String(acc[0].args.nego) === NEGO && Number(acc[0].args.vuC) === 20000 && Number(acc[0].args.confirmeC) === 20000 && acc[0].confirme === true,
            `${nom} : UNE commande accepter, boutique_vc, CETTE négociation, le prix vu et SA confirmation de 200 € — un second toucher n'en dépose pas d'autre`, JSON.stringify(acc));
          const suivi = await attendreQue(pg, () => { const p = document.querySelector('[data-vc-offre-ui] [data-agir-suivi]'); return p ? { etat: p.getAttribute('data-agir-suivi'), txt: p.innerText } : null; }, null, 8000);
          dit(suivi && /Vestiaire/.test(suivi.txt) && !/Vinted/.test(suivi.txt), `${nom} : la ligne de suivi parle de Vestiaire (jamais « Vinted »)`, JSON.stringify(suivi));
          await photo(pg, `vc-accepter-envoye-${nom}`);
          // Refuser : une feuille, puis une commande.
          semer(ver);
          await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
          await allerVestiaire(pg, NEGO);
          await attendreQue(pg, (n) => { const b = document.querySelector(`[data-vc-offre="${n}"] [data-vc-offre-refuser]`); return b && b.getAttribute('data-agir') === 'ok' ? true : null; }, NEGO, 30000);
          await pg.click(`[data-vc-offre="${NEGO}"] [data-vc-offre-refuser]`).catch(() => {});
          await attendreQue(pg, () => document.querySelector('[data-vc-offre-oui="refuser"]') ? true : null, null, 8000);
          await attendre(700); await photo(pg, `vc-refuser-feuille-${nom}`);
          await pg.click('[data-vc-offre-oui="refuser"]').catch(() => {});
          await attendre(2500);
          const ref = commandes().filter((x) => x.geste === 'offre' && x.args && x.args.geste === 'refuser');
          dit(ref.length === 1 && String(ref[0].args.nego) === NEGO && ref[0].args.confirmeC == null, `${nom} : « Refuser » confirmé ⇒ UNE commande refuser pour CETTE négociation`, JSON.stringify(ref));
        } else {
          dit(c2 && c2.accepter === 'lecture' && /retard/.test(c2.raison || '') && c2.refuser === 'lecture', `${nom} : 5.466.0 ⇒ Accepter / Refuser ÉTEINTS (« mets à jour »)`, JSON.stringify(c2));
          await pg.click(`[data-vc-offre="${NEGO}"] [data-vc-offre-accepter]`).catch(() => {});
          await attendre(1200);
          dit(!(await pg.$('[data-vc-offre-oui]')) && commandes().length === 0, `${nom} : toucher Accepter éteint ⇒ rien ne s'ouvre, rien ne part`, JSON.stringify(commandes()));
          await photo(pg, `vc-accepter-ancienne-${nom}`);
        }
        dit(erreurs.length === 0, `${nom} ${ver} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
