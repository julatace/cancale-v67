// Audit « INSTALLER VRM, UNE FOIS PAR COMPTE » (23 déc., lancement — Julien : « une fois, ça ne revient jamais »).
// Exécute le VRAI src/aideInstallation.js (base simulée, aucun appel réel) :
//   I1 jamais avant un geste réussi ; jamais au premier écran (l'app ne l'appelle qu'à l'île « ✓ » après SON toucher) ;
//   I2 la ligne de SON compte : jamais montrée ⇒ oui ; déjà montrée (sur un autre appareil) ⇒ jamais ; pas lue / pas sue ⇒ rien ;
//   I3 l'écriture « montrée » : sous SA session, à SON nom, confirmée par la base (sinon false ⇒ rien n'est montré) ;
//   I4 l'ordinateur aussi (bouton du navigateur) ; déjà installée ⇒ rien ;
//   I5 l'app : « montrée » est écrite AVANT d'être montrée, et le geste exige SON toucher récent.
// `--prouve` : rejoue des mutations (chacune doit rendre du rouge).
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const U = '22222222-2222-4222-8222-222222222222';

async function controles(racine) {
  const A = await import('file://' + path.join(racine, 'src', 'aideInstallation.js') + '?v=' + Math.random());
  // I1, I2
  dit(!A.aideInstallationVisible({ plateforme: 'iphone', compte: {}, geste: false }), 'I1 pas de geste réussi ⇒ rien');
  dit(A.aideInstallationVisible({ plateforme: 'android', compte: {}, geste: true }), 'I2 jamais montrée à ce compte, après un geste ⇒ proposée');
  dit(!A.aideInstallationVisible({ plateforme: 'android', compte: { vue: '2026-12-01T10:00:00Z', reponse: 'plus-tard' }, geste: true }), 'I2 déjà montrée (même « plus tard », même ailleurs) ⇒ jamais');
  dit(!A.aideInstallationVisible({ plateforme: 'android', compte: null, geste: true }) && !A.aideInstallationVisible({ plateforme: 'android', compte: undefined, geste: true }), 'I2 pas lue ou pas sue ⇒ rien');
  // I3 : base simulée
  const base = new Map(); const appels = [];
  const mk = (mode) => async (url, o = {}) => {
    appels.push({ url: String(url), o });
    if (mode === 'panne') return { ok: false, status: 503, json: async () => null };
    const u = new URL(String(url));
    if (o.method === 'POST') { for (const r of JSON.parse(o.body)) base.set(r.owner + '|' + r.id, r.data); return { ok: true, status: 201, json: async () => null }; }
    const own = (u.searchParams.get('owner') || '').slice(3), id = (u.searchParams.get('id') || '').slice(3);
    const d = base.get(own + '|' + id);
    return { ok: true, status: 200, json: async () => (d ? [{ data: d }] : []) };
  };
  const session = { jeton: 'jeton-du-vendeur', uid: U };
  const B = { base: 'https://base.exemple.test', cle: 'anon' };
  dit(JSON.stringify(await A.lireCompteInstaller({ ...B, session, fetcher: mk('ok') })) === '{}', 'I3 rien de rangé ⇒ {} (jamais montrée)');
  dit((await A.lireCompteInstaller({ ...B, session, fetcher: mk('panne') })) === null && (await A.lireCompteInstaller({ ...B, session: null, fetcher: mk('ok') })) === null, 'I3 lecture ratée ou sans session ⇒ null (pas su)');
  appels.length = 0;
  const ecrit = await A.ecrireCompteInstaller({ ...B, session, reponse: 'montree', fetcher: mk('ok') });
  const post = appels.find((a) => a.o.method === 'POST');
  const rows = post ? JSON.parse(post.o.body) : [];
  dit(ecrit === true && post && post.o.headers.Authorization === 'Bearer jeton-du-vendeur' && rows[0].owner === U && rows[0].id === A.ID_INSTALLER_COMPTE && rows[0].data.reponse === 'montree', 'I3 « montrée » écrite sous SA session, à SON nom', JSON.stringify(rows));
  const relu = await A.lireCompteInstaller({ ...B, session, fetcher: mk('ok') });
  dit(relu && relu.vue && !A.aideInstallationVisible({ plateforme: 'android', compte: relu, geste: true }), 'I3 relue (autre appareil) ⇒ ne revient jamais');
  dit((await A.ecrireCompteInstaller({ ...B, session, reponse: 'montree', fetcher: mk('panne') })) === false, 'I3 écriture refusée ⇒ false');
  dit((await A.ecrireCompteInstaller({ ...B, session, reponse: 'pirate', fetcher: mk('ok') })) === false, 'I3 réponse hors liste ⇒ rien écrit');
  // I4
  dit(A.plateformeInstallation({ ua: 'Windows Chrome', invitePrete: true, tactile: false }) === 'ordinateur' && A.plateformeInstallation({ ua: 'Windows Chrome', invitePrete: true, installee: true }) === null, 'I4 ordinateur avec le bouton du navigateur ⇒ oui ; installée ⇒ rien');
  // I5
  const J = fs.readFileSync(path.join(racine, 'src', 'AppInstallable.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
  const comp = J.slice(J.indexOf('export function AideInstallation'), J.indexOf('if (!plateforme) return null;', J.indexOf('export function AideInstallation')));
  const iE = comp.indexOf("reponse: 'montree'"), iS = comp.indexOf('setPlateforme(p2)');
  dit(iE > 0 && iS > iE && /if \(!\(await ecrireCompteInstaller\(/.test(comp), 'I5 « montrée » écrite et confirmée AVANT d’être montrée');
  dit(/vrm:geste-reussi/.test(comp) && /Date\.now\(\) - toucher > 15000/.test(comp) && !/compterVisite|DELAI_AIDE_MS/.test(comp), 'I5 déclenchée par un geste réussi après SON toucher, plus par les visites');
  const APP = fs.readFileSync(path.join(racine, 'src', 'App.jsx'), 'utf8');
  const toast = APP.slice(APP.indexOf('const toast = (msg, type) => {'), APP.indexOf('};', APP.indexOf('const toast = (msg, type) => {')));
  dit(/if \(t === 'ok'\) \{ try \{ window\.dispatchEvent\(new Event\('vrm:geste-reussi'\)\)/.test(toast), 'I5 l’île « ✓ » de l’app annonce le geste réussi (et seulement elle)');
}

(async () => {
  await controles(RACINE);
  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const MUT = [
      ['src/aideInstallation.js', 'sans geste', (s) => s.replace("if (!plateforme || guideFerme || !geste) return false;", "if (!plateforme || guideFerme) return false;")],
      ['src/aideInstallation.js', '« pas su » vaut « jamais montrée »', (s) => s.replace("if (!compte || typeof compte !== 'object') return false;", "if (!compte || typeof compte !== 'object') return true;")],
      ['src/aideInstallation.js', 'écriture crue sans réponse', (s) => s.replace('return !!r.ok;\n  } catch (_) { return false; }', 'return true;\n  } catch (_) { return false; }')],
      ['src/aideInstallation.js', 'lecture ratée ⇒ {}', (s) => s.replace("if (!r.ok) return null;\n    const j = await r.json()", "if (!r.ok) return {};\n    const j = await r.json()")],
      ['src/aideInstallation.js', 'pas l’ordinateur', (s) => s.replace("if (invitePrete) return tactile ? 'android' : 'ordinateur';", "if (invitePrete && tactile) return 'android';")],
      ['src/AppInstallable.jsx', 'montrée avant d’écrire', (s) => s.replace("        if (!(await ecrireCompteInstaller({ base: BASE_URL, cle: BASE_CLE, session, reponse: 'montree' }))) return;\n        noterAideVue(undefined, Date.now(), session.uid);\n        sessionRef.current = session;\n        setPlateforme(p2);", "        sessionRef.current = session;\n        setPlateforme(p2);\n        ecrireCompteInstaller({ base: BASE_URL, cle: BASE_CLE, session, reponse: 'montree' });")],
      ['src/App.jsx', 'tout message annonce un geste réussi', (s) => s.replace("if (t === 'ok') { try { window.dispatchEvent(new Event('vrm:geste-reussi')); } catch (_) {} }", "try { window.dispatchEvent(new Event('vrm:geste-reussi')); } catch (_) {}")],
    ];
    for (const [f, nom, mut] of MUT) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'installer-mut-'));
      fs.mkdirSync(path.join(tmp, 'src'));
      for (const e of fs.readdirSync(path.join(RACINE, 'src'))) { if (['aideInstallation.js', 'AppInstallable.jsx', 'App.jsx'].includes(e)) fs.copyFileSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); else fs.symlinkSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); }
      for (const d of ['node_modules', 'package.json']) { try { fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d)); } catch (_) {} }
      const src = fs.readFileSync(path.join(tmp, f), 'utf8'), m = mut(src);
      if (m === src) { dit(false, `mutation « ${nom} » applicable`, 'texte visé introuvable'); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(tmp, f), m);
      const avant = ko; silencieux = true;
      try { await controles(tmp); } catch (_) { ko++; }
      silencieux = false;
      const rouges = ko - avant; ko = avant;
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-installer-compte : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
