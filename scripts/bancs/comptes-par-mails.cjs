#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « VUS DANS TES MAILS · PAS ENCORE CONNECTÉ » (14 déc., lot comptes-par-mails)
//  Julien : « je veux que ça incite à mettre des nouveaux comptes Vinted si on en a. Si on reçoit juste les mails de ces
//  comptes mais qu'on n'a pas eu accès avec l'extension, ça propose de les connecter avec l'extension ou alors de connecter
//  sur Kops si ce sont des comptes d'achat ou sur VTools. »
//  La vraie app (dist/), une base INVENTÉE : un compte relié (boutique_a, son adresse au registre) et ses lignes de réception
//  marquées `cv` (api/_lib/compte-mail-vu.js) :
//    · vente.neuve@  salué « atelier_neuf », ventes + bordereau      ⇒ compte de VENTE vu seulement par mails ;
//    · lea.achats@   salué « lea_achats », achats seuls               ⇒ compte d'ACHAT (Kops, VTools proposés) ;
//    · boutique@     reconnu (u = boutique_a)                         ⇒ jamais proposé ;
//    · jumeau@       salué « boutique_a » (le MÊME pseudo que le compte relié), inconnu ⇒ une rangée À PART, « à vérifier »,
//                    jamais reliée au compte relié, jamais suggérée sur Aujourd'hui.
//  Juge par data-* seulement. Captures 390 sombre/clair, 1512 sombre, deviceScaleFactor 2, plus un état en cours d'animation.
//    BANC_CAPTURE=/tmp/x node scripts/bancs/comptes-par-mails.cjs          (après npm run build)
//    BANC_DIST=<arbre d'avant>/dist : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4893;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-cpm-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', NEUF = '41000055';
const AD = { vente: 'vente.neuve@exemple.test', achat: 'lea.achats@exemple.test', relie: 'boutique@exemple.test', jumeau: 'jumeau@exemple.test' };
const VERSION = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;

function etatPont() {
  return { ok: true, version: VERSION, code: VERSION, ext: 'abcdefghijklmnopabcdefghijklmnop', vrm: { ok: true, connecte: true, expiree: false, email: U.email, user_id: U.id, cloisonne: true },
    vinted: { uid: A, login: 'boutique_a' }, cmds: {}, ici: { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: 1, leboncoin: 0, vestiaire: 0 }, comptesOnglets: [A], vus: { vinted: { [A]: Date.now() - 180000 } }, verrou: null, ouverture: null },
    fileReseau: [], rapport: true, origine: 'zip', capte: { coupe: false }, direct: { tout: 0, action: null, arret: null }, sante: { comptes: [] } };
}
async function contexte(nav, { mobile, sombre, reduit = false }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, reducedMotion: reduit ? 'reduce' : 'no-preference', deviceScaleFactor: 2 },
    mobile ? { isMobile: true, hasTouch: true } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre, etat }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien');   // la garde réseau (son script passe AVANT) l'aurait posé au 1er chargement
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
    window.addEventListener('message', (e) => {
      const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: etat.version, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat }, '*');
      else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: null }, '*');
    });
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, etat: etatPont() });
  return ctx;
}
let M;
const iso = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const recu = (n, adresse, type, cv, h) => ({ id: `email_reception_${'c'.repeat(8)}${String(n).padStart(8, '0')}`, owner: U.id, updated_at: iso(h), data: { at: iso(h), etat: 'integre', type, adresses: ['abcdefghjkmnpqrstuvwxyz2@in.vrm.test'], subject: 'Vinted', from: 'Vinted <no-reply@vinted.fr>', cv: { a: adresse, ...cv } } });
function semer() {
  const t = Date.now();
  M.st.tables.app_data = M.st.tables.app_data.filter((r) => !/^(email_reception_|harvest_|vrm_comptes_ajoutes|vrm_comptes_relies|main$)/.test(r.id));
  M.st.tables.app_data.push({ id: 'main', owner: U.id, updated_at: new Date(t).toISOString(), data: { vinted_account_emails: { [A]: AD.relie } } });
  M.st.tables.app_data.push({ id: 'vrm_comptes_relies', owner: U.id, updated_at: new Date(t).toISOString(), data: { v: 1, rev: 3, bases: { vinted: t - 30 * 864e5, leboncoin: t - 30 * 864e5, vestiaire: t - 30 * 864e5, ebay: t - 30 * 864e5 },
    connus: { ['vinted:' + A]: { at: t - 30 * 864e5, base: true } } } });
  M.st.tables.app_data.push({ id: `harvest_${A}_listings`, owner: U.id, updated_at: new Date(t - 60000).toISOString(), data: { capturedAt: new Date(t - 60000).toISOString(), nItems: 0, payload: { items: [] } } });
  const inc = (p) => ({ u: '', s: 'inconnu', p });
  M.st.tables.app_data.push(
    recu(1, AD.vente, 'vente', inc('atelier_neuf'), 2), recu(2, AD.vente, 'bordereau', inc('atelier_neuf'), 3),
    recu(3, AD.achat, 'achat', inc('lea_achats'), 20), recu(4, AD.achat, 'achat', inc('lea_achats'), 30), recu(5, AD.achat, 'message', inc('lea_achats'), 40),
    recu(6, AD.relie, 'vente', { u: A, s: 'salut' }, 1),
    recu(7, AD.jumeau, 'achat', inc('boutique_a'), 1));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
}
const lire = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-cpm-groupe]');
  const rangs = [...document.querySelectorAll('[data-cpm-compte]')].map((x) => ({ a: x.getAttribute('data-cpm-compte'), role: x.getAttribute('data-cpm-role'), etat: x.getAttribute('data-cpm-etat'), meme: x.getAttribute('data-cpm-meme-nom'),
    relie: x.getAttribute('data-cpm-relie'), etiq: (x.querySelector('[data-cpm-etiq]') || { getAttribute: () => '' }).getAttribute('data-cpm-etiq'), diode: (x.querySelector('[data-cpm-diode]') || { getAttribute: () => '' }).getAttribute('data-cpm-diode') }));
  const v4 = [...document.querySelectorAll('[data-v4-compte-rangee]')].map((x) => ({ cle: x.getAttribute('data-aj-cle'), statut: x.getAttribute('data-aj-statut'), fete: x.getAttribute('data-aj-fete'), coche: !!x.querySelector('[data-aj-coche]') }));
  const de = document.documentElement;
  return { groupe: g ? g.getAttribute('data-cpm-groupe') : null, rangs, v4, deborde: de.scrollWidth - de.clientWidth };
}).catch(() => null);
const attendreQue = async (pg, f, bon, ms = 40000) => { const t0 = Date.now(); let e = null; while (Date.now() - t0 < ms) { e = await f(pg); if (e && bon(e)) return e; await attendre(200); } return e; };
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const ecrituresDe = (id) => M.st.ecritures.filter((e) => e.id === id).length;

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const PASSES = (process.env.PASSES || '390-sombre,390-clair,1512-sombre').split(',');
  try {
    for (const passe of PASSES) {
      const mobile = passe.startsWith('390'), sombre = passe.endsWith('sombre');
      const premiere = passe === PASSES[0];
      console.log(`\n── ${passe}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (x) => errs.push(String(x && x.message || x)));

      // ── 1. Mes comptes ─────────────────────────────────────────────────────────────────────────────────────────────
      await pg.goto('https://vrm.center/?tab=vintedaccounts', { waitUntil: 'domcontentloaded' });
      const e = await attendreQue(pg, lire, (x) => x.groupe != null && x.v4.length > 0);
      await attendre(700);
      await photo(pg, `cpm-mes-comptes-${passe}`);
      const r = (a) => e && e.rangs.find((x) => x.a === a);
      dit(!!e && e.groupe === '3' && e.rangs.length === 3, `${passe} : « Vus dans tes mails » liste les 3 comptes vus seulement par mails`, JSON.stringify(e && { g: e.groupe, r: e.rangs.map((x) => x.a) }));
      dit(!!r(AD.vente) && r(AD.vente).role === 'vente' && r(AD.vente).etiq === 'attente' && r(AD.vente).diode === 'eteinte', `${passe} : vente.neuve ⇒ compte de vente, « Pas encore connecté », diode éteinte`, JSON.stringify(r(AD.vente)));
      dit(!!r(AD.achat) && r(AD.achat).role === 'achat', `${passe} : lea.achats (achats seuls) ⇒ compte d’achat`, JSON.stringify(r(AD.achat)));
      dit(!r(AD.relie), `${passe} : l’adresse du compte relié (reconnue) n’est jamais proposée`);
      const j = r(AD.jumeau);
      dit(!!j && j.meme === '1' && j.etiq === 'averifier' && j.relie === 'non', `${passe} : jumeau@ (même pseudo que boutique_a) ⇒ rangée À PART, « À vérifier », non reliée`, JSON.stringify(j));
      const bA = e && e.v4.filter((x) => x.cle === `vinted:id:${A}`);
      dit(!!bA && bA.length === 1 && bA[0].statut === 'connecte' && e.v4.length === 1, `${passe} : boutique_a reste UNE rangée « Connecté » ; rien n’y est relié par le pseudo`, JSON.stringify(e && e.v4));

      // ── 2. La feuille : achat ⇒ Kops et VTools ; vente ⇒ pas d'outil d'achat ─────────────────────────────────────────────
      await pg.locator(`[data-cpm-compte="${AD.achat}"]`).first().click({ timeout: 8000 }).catch(() => {});   // absent (code d’avant) : le banc rapporte, il ne meurt pas
      const fa = await attendreQue(pg, (p) => p.evaluate(() => { const f = document.querySelector('[data-cpm-feuille]'); return f && f.getAttribute('data-cpm-feuille') ? { a: f.getAttribute('data-cpm-feuille'), choix: [...document.querySelectorAll('[data-cpm-choix]')].map((x) => x.getAttribute('data-cpm-choix')) } : null; }).catch(() => null), (x) => !!x);
      await attendre(450);
      await photo(pg, `cpm-feuille-achat-${passe}`);
      dit(!!fa && fa.a === AD.achat && ['extension', 'kops', 'vtools', 'ajouter', 'deja', 'plustard', 'pasmoi'].every((k) => fa.choix.includes(k)), `${passe} : compte d’achat ⇒ extension, Kops, VTools, Ajouter, « déjà un de mes comptes », Plus tard, Pas à moi`, JSON.stringify(fa));
      // « Ajouter à Mes comptes » en un toucher : l'entrée est écrite (vrm_comptes_ajoutes), la rangée passe dans Mes comptes.
      const avantAj = ecrituresDe('vrm_comptes_ajoutes');
      await pg.locator('[data-cpm-choix="ajouter"]').first().click({ timeout: 8000 }).catch(() => {});   // absent (code d’avant) : le banc rapporte, il ne meurt pas
      const ap = await attendreQue(pg, lire, (x) => x.v4.some((v) => v.cle === 'vinted:p:lea_achats') && !x.rangs.some((v) => v.a === AD.achat), 15000);
      dit(!!ap && ecrituresDe('vrm_comptes_ajoutes') > avantAj && ap.v4.find((v) => v.cle === 'vinted:p:lea_achats').statut === 'attente' && !ap.rangs.some((v) => v.a === AD.achat),
        `${passe} : « Ajouter à Mes comptes » ⇒ un toucher, l’entrée écrite, la rangée « Pas encore connecté » dans Mes comptes, plus dans « Vus dans tes mails »`, JSON.stringify(ap && ap.v4));
      await attendre(400);
      if (premiere) {
        await pg.locator(`[data-cpm-compte="${AD.vente}"]`).first().click({ timeout: 8000 }).catch(() => {});   // absent (code d’avant) : le banc rapporte, il ne meurt pas
        const fv = await attendreQue(pg, (p) => p.evaluate(() => { const f = document.querySelector('[data-cpm-feuille]'); return f && f.getAttribute('data-cpm-feuille') ? { a: f.getAttribute('data-cpm-feuille'), choix: [...document.querySelectorAll('[data-cpm-choix]')].map((x) => x.getAttribute('data-cpm-choix')) } : null; }).catch(() => null), (x) => x && x.a.startsWith('vente'));
        dit(!!fv && fv.choix.includes('extension') && !fv.choix.includes('kops') && !fv.choix.includes('vtools'), `${passe} : compte de vente ⇒ « Connecter avec l’extension », ni Kops ni VTools`, JSON.stringify(fv));
        await pg.keyboard.press('Escape').catch(() => {}); await attendre(500);
      }

      // ── 3. Le compte de vente est reconnu (l'extension l'a vu) : la diode s'allume, la coche se dessine, la rangée se replie ─
      M.st.tables.app_data.push(recu(8, AD.vente, 'vente', { u: NEUF, s: 'salut' }, 0.01));
      M.st.tables.vinted_accounts.push({ vinted_user_id: NEUF, login: 'atelier_neuf', domain: 'www.vinted.fr', owner: U.id });
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ligne', { detail: { id: 'email_reception_cccccccc00000008' } })));
      const sort = await attendreQue(pg, lire, (x) => x.rangs.some((v) => v.a === AD.vente && v.etat === 'connecte'), 12000);
      await attendre(380);
      await photo(pg, `cpm-connecte-anime-${passe}`);
      const sv = sort && sort.rangs.find((v) => v.a === AD.vente);
      dit(!!sv && sv.diode === 'allumee', `${passe} : reconnu par ses e-mails ⇒ « Connecté », la diode s’allume (en cours d’animation)`, JSON.stringify(sv));
      const parti = await attendreQue(pg, lire, (x) => !x.rangs.some((v) => v.a === AD.vente), 6000);
      dit(!!parti && !parti.rangs.some((v) => v.a === AD.vente), `${passe} : puis la rangée se replie et quitte la liste`);

      // ── 4. Aujourd'hui : UNE suggestion, en bas, qui ne pousse rien ; jamais le jumeau ; fermée = pour de bon ────────────
      semer();
      await pg.evaluate(() => { try { localStorage.removeItem('vrm_comptes_mails'); } catch (_) {} });
      await pg.goto('https://vrm.center/?tab=journee', { waitUntil: 'domcontentloaded' });
      const lireJ = (p) => p.evaluate(() => {
        const s = document.querySelector('[data-cpm-suggestion]');
        const h = document.querySelector('h1');
        return { s: s ? s.getAttribute('data-cpm-suggestion') : null, role: s ? s.getAttribute('data-cpm-sugg-role') : null, dansBas: !!(s && (s.closest('[data-tb="bas"]') || (s.closest('.n-v4-journee') && !(() => { let e = s; while (e && e.parentElement && !e.parentElement.classList.contains('n-v4-journee')) e = e.parentElement; return e && e.nextElementSibling; })()))), n: document.querySelectorAll('[data-cpm-suggestion]').length,
          hTop: h ? Math.round(h.getBoundingClientRect().top + scrollY) : null, anim: s ? getComputedStyle(s).animationName : '' };
      }).catch(() => null);
      const jA = await attendreQue(pg, lireJ, (x) => x.s, 40000);
      await pg.evaluate(() => { const s = document.querySelector('[data-cpm-suggestion]'); if (s) s.scrollIntoView({ block: 'center', behavior: 'instant' }); }).catch(() => {});
      await photo(pg, `cpm-aujourdhui-entree-${passe}`);   // en cours d'apparition (fondu + glissement)
      await pg.evaluate(() => { window.scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }).catch(() => {});   // remis en haut pour la mesure
      dit(!!jA && jA.s === AD.vente && jA.n === 1 && jA.dansBas, `${passe} : Aujourd’hui propose UNE suggestion (le compte le plus récent), posée EN BAS`, JSON.stringify(jA));
      dit(!!jA && jA.s !== AD.jumeau, `${passe} : jamais le compte au même nom qu’un compte déjà vu`);
      await attendre(1600);
      const jB = await lireJ(pg);
      dit(!!jA && !!jB && jA.hTop === jB.hTop, `${passe} : son arrivée ne déplace rien au-dessus (titre au même endroit)`, JSON.stringify({ a: jA && jA.hTop, b: jB && jB.hTop }));
      dit(!!jA && jA.anim && jA.anim !== 'none', `${passe} : apparition animée (fondu + glissement)`, jA && jA.anim);
      await pg.locator('[data-cpm-suggestion]').first().scrollIntoViewIfNeeded().catch(() => {});
      await photo(pg, `cpm-aujourdhui-${passe}`);
      await pg.locator('[data-cpm-sugg-fermer]').first().click({ timeout: 8000 }).catch(() => {});   // absent (code d’avant) : le banc rapporte, il ne meurt pas
      await photo(pg, `cpm-aujourdhui-repli-${passe}`);   // en cours de repli
      const jC = await attendreQue(pg, lireJ, (x) => !x.s, 4000);
      dit(!!jC && !jC.s, `${passe} : la croix la replie et la retire`);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await attendre(6000);
      const jD = await lireJ(pg);
      dit(!!jD && jD.s !== AD.vente, `${passe} : rouverte, Aujourd’hui ne la remontre plus (une fois par compte)`, JSON.stringify(jD));
      const fin = await lire(pg);
      dit(!!fin && fin.deborde <= 0 && !errs.length, `${passe} : rien ne déborde, aucune erreur de page`, JSON.stringify({ d: fin && fin.deborde, errs }));
      await ctx.close();
    }
    // ── 5. Mouvement réduit : l'état final, sans animation ─────────────────────────────────────────────────────────────
    console.log('\n── 390-reduit');
    semer();
    const ctx = await contexte(nav, { mobile: true, sombre: true, reduit: true }); const pg = await ctx.newPage();
    await pg.goto('https://vrm.center/?tab=journee', { waitUntil: 'domcontentloaded' });
    const an = await attendreQue(pg, (p) => p.evaluate(() => { const s = document.querySelector('[data-cpm-suggestion]'); return s ? getComputedStyle(s).animationName : null; }).catch(() => null), (x) => x != null, 40000);
    await photo(pg, 'cpm-aujourdhui-reduit-390');
    if (process.env.DEBUG_CPM) console.log(await pg.evaluate(() => JSON.stringify({ bas: !!document.querySelector('[data-tb="bas"]'), v4: !!document.querySelector('[data-v4-journee]'), v3: !!document.querySelector('[data-v3-journee]'), ecran: [...document.querySelectorAll('[data-v2-ecran]')].map((x) => x.getAttribute('data-v2-ecran')), cls: document.documentElement.className, mails: localStorage.getItem('vrm_comptes_mails') })));
    dit(an === 'none', 'mouvement réduit ⇒ la suggestion est là, sans animation', String(an));
    await ctx.close();
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} comptes-par-mails : ${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
