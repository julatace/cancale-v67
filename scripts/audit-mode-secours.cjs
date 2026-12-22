#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « MODE SECOURS » (22 déc., lot lancement-secours) — node scripts/audit-mode-secours.cjs [--prouve]
//  EXÉCUTE la règle pure src/secours/regle.js et la VRAIE porte src/agir/peutAgir.js sur des lignes `ext_appareil_*` à la
//  forme de la base (projection de `requeteConnexions` : id préfixé, atMs en texte, `arret` { site, geste, code, at },
//  `vc` [{ p, ch, prem, dern, n, rev }] de la vigie). Vérifie :
//   1. chaque blocage de Vinted (captcha, session, page changée, 403/429) donne SON état, et un seul, par priorité ;
//   2. ça reprend seul (arrêt de plus de 30 min, écart de vigie revenu ou de plus de 6 h) ; « pas su » ne dit rien ;
//   3. un autre site (Leboncoin…) ne met pas Vinted en secours ;
//   4. la porte coupe TOUS les gestes Vinted quand l'extension a trouvé la page changée, et seulement Vinted ;
//   5. le dessin est monté dans la coque, n'offre aucun « relancer » (arrêt au captcha intouchable), et ses textes existent
//      dans les cinq langues ; la lecture des appareils projette `vc` (jamais `select=data`).
//  `--prouve` : chaque mutation (copie dans un dossier temporaire) doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const SRC = process.env.SECOURS_SRC || path.join(RACINE, 'src');

const MUTATIONS = {
  // l'arrêt ne vieillit plus : jamais « ça reprend seul »
  'jamais-seul': ['t0 - at < SECOURS_ARRET_MS && siteVinted(a.site)', 't0 - at >= 0 && siteVinted(a.site)'],
  // un arrêt Leboncoin met Vinted en secours
  'autre-site': ["return x === '' || x === 'vinted';", 'return true;'],
  // « pas su » passe pour une panne (ou l'inverse)
  'pas-su': ['if (!Array.isArray(rows)) return null;', "if (!Array.isArray(rows)) return { code: 'frein', sorte: '', at: 0, appareil: '' };"],
  // le captcha n'est plus en tête (le frein le cache)
  'priorite': ['const RANG = { verification: 0, session: 1, page: 2, frein: 4 };', 'const RANG = { verification: 5, session: 1, page: 2, frein: 0 };'],
  // un écart de la vigie revenu reste une panne
  'vigie-revenu': ['if (dern == null || e.rev != null ||', 'if (dern == null ||'],
  // la porte ne coupe plus les gestes sur page changée
  'porte': ["if (s === 'vinted' && secoursCoupeGestes(", "if (false && secoursCoupeGestes(", 'agir/peutAgir.js'],
  // la vérification n'offre plus « Ouvrir Vinted »
  'geste': ["geste: etat.code === 'verification' || etat.code === 'session' ? 'ouvrir-vinted' : null,", 'geste: null,'],
};
if (process.argv.includes('--prouve')) {
  const base = spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
  let rate = base.status === 0 ? 0 : 1;
  console.log(`${base.status === 0 ? '✅' : '❌'} code tel quel : ${base.status === 0 ? 'vert' : 'ROUGE'}`);
  for (const [nom, [a, b, fic = 'secours/regle.js']] of Object.entries(MUTATIONS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secours-mut-'));
    for (const d of ['secours', 'agir', 'extension', 'connexions', 'i18n']) fs.cpSync(path.join(RACINE, 'src', d), path.join(tmp, d), { recursive: true });
    for (const f of ['aDistance.js', 'compatSafari.js', 'compteRestreint.js', 'App.jsx']) fs.copyFileSync(path.join(RACINE, 'src', f), path.join(tmp, f));
    const cible = path.join(tmp, fic);
    const s = fs.readFileSync(cible, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation ${nom} : texte introuvable`); rate++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(cible, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, SECOURS_SRC: tmp } });
    const rouges = (r.stdout || '').split('\n').filter((l) => l.startsWith('❌'));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » : ${bon ? 'rouge — ' + rouges[0].trim() : 'RESTE VERTE'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(SRC, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');

(async () => {
  let R, P, C;
  try {
    R = await import(path.join(SRC, 'secours', 'regle.js'));
    P = await import(path.join(SRC, 'agir', 'peutAgir.js'));
    C = await import(path.join(SRC, 'connexions', 'connexions.js'));
  } catch (e) { dit(false, 'la règle du mode secours existe (src/secours/regle.js)', e && e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  const T = Date.now();
  const MIN = 60000;
  const ICI = 'aaaaaaaaaaaaaaaa', ORDI = 'bbbbbbbbbbbbbbbb';
  // La forme de la projection : id préfixé, atMs en TEXTE (data->>atMs), arret et vc en objets.
  const ligne = (id, plus = {}, vuIlYa = 2 * MIN) => ({ id: 'ext_appareil_' + id, ver: '5.747.0', atMs: String(T - vuIlYa), nav: 'chrome', sys: 'mac', vus: null, flux: null, depassee: null, servie: null, sante: null, arret: null, vc: null, ...plus });
  const arret = (code, ilYa = 3 * MIN, site = 'vinted') => ({ arret: { site, geste: 'republier', code, at: T - ilYa } });
  const vigie = (ilYa = 20 * MIN, rev = null, ch = 'cle-disparue:conversations') => ({ vc: [{ p: 'boite', c: '/api/v2/inbox', ch, prem: T - ilYa - 5 * MIN, dern: T - ilYa, n: 3, ver: '5.760.0', rev }] });
  const E = (rows) => R.etatSecours({ rows, maintenant: T });
  const code = (e) => (e ? e.code + (e.sorte ? ':' + e.sorte : '') : 'rien');

  // ── 1. Chaque blocage, son état ─────────────────────────────────────────────────────────────────────────
  dit(code(E([ligne(ICI, arret('captcha'))])) === 'verification', 'captcha ⇒ « vérification » (le vendeur la fait sur vinted.fr)', code(E([ligne(ICI, arret('captcha'))])));
  dit(code(E([ligne(ICI, arret('session'))])) === 'session', 'session expirée ⇒ « session »');
  dit(code(E([ligne(ICI, arret('pause'))])) === 'frein', '403 / 429 (pause de l’extension) ⇒ « frein »');
  dit(code(E([ligne(ICI, arret('champ-introuvable'))])) === 'page:geste', 'champ introuvable ⇒ « page changée » (geste)');
  dit(code(E([ligne(ICI, arret('supprimer-confirmation-ambigu'))])) === 'page:geste', 'confirmation ambiguë ⇒ « page changée » (geste)');
  dit(code(E([ligne(ICI, vigie())])) === 'page:lecture', 'la vigie voit une réponse changer de forme ⇒ « page changée » (lecture)');
  dit(code(E([ligne(ICI, arret('onglet'))])) === 'rien' && code(E([ligne(ICI, arret('version-depassee'))])) === 'rien', 'onglet fermé, version dépassée : pas un blocage de Vinted (d’autres écrans le disent)');
  dit(code(E([ligne(ICI, { arret: { site: 'vinted', code: '<b>texte de page</b>', at: T - MIN } })])) === 'rien', 'un code inconnu (texte de page) ne met pas en secours');

  // ── 2. Priorité : le geste du vendeur d'abord, l'attente en dernier ─────────────────────────────────────
  const tous = [ligne(ICI, arret('pause', MIN)), ligne(ORDI, { ...arret('captcha', 20 * MIN), ...vigie(10 * MIN) })];
  dit(code(E(tous)) === 'verification', 'captcha + frein + vigie sur deux navigateurs ⇒ la vérification d’abord', code(E(tous)));
  dit(code(E([ligne(ICI, arret('pause', MIN)), ligne(ORDI, vigie(10 * MIN))])) === 'page:lecture', 'vigie + frein ⇒ la page changée avant le frein');
  dit(code(E([ligne(ICI, arret('pause', MIN)), ligne(ORDI, arret('session', 25 * MIN))])) === 'session', 'session + frein ⇒ la session d’abord');

  // ── 3. Ça reprend seul ; « pas su » ne dit rien ─────────────────────────────────────────────────────────
  dit(code(E([ligne(ICI, arret('captcha', 31 * MIN))])) === 'rien', 'arrêt de plus de 30 min : plus de secours (ça reprend seul)');
  dit(code(E([ligne(ICI, arret('captcha', 29 * MIN))])) === 'verification', 'arrêt de 29 min : toujours en secours');
  dit(code(E([ligne(ICI, vigie(20 * MIN, T - 5 * MIN))])) === 'rien', 'écart de vigie revenu : plus de secours');
  dit(code(E([ligne(ICI, vigie(7 * 60 * MIN))])) === 'rien', 'écart de vigie de plus de 6 h : plus de secours');
  dit(code(E([ligne(ICI, vigie(20 * MIN), 7 * 60 * MIN)])) === 'rien', 'navigateur pas revu depuis 6 h : son écart ne compte plus');
  dit(code(E([ligne(ICI, vigie(20 * MIN, null, '<script>'))])) === 'rien', 'un écart au code hors motif est ignoré');
  dit(E(undefined) === null && E(null) === null, '« pas su » (lecture en cours, lecture ratée) ⇒ rien n’est affirmé');
  dit(E([]) === null && E([ligne(ICI)]) === null, 'aucun arrêt ⇒ aucun secours');
  dit(code(E([{ id: 'ext_appareil_ZZZ', arret: { site: 'vinted', code: 'captcha', at: T - MIN } }])) === 'rien', 'une ligne à l’identité illisible est écartée');

  // ── 4. Vinted seulement ─────────────────────────────────────────────────────────────────────────────────
  dit(code(E([ligne(ICI, arret('captcha', MIN, 'lbc'))])) === 'rien' && code(E([ligne(ICI, arret('pause', MIN, 'vc'))])) === 'rien', 'un arrêt Leboncoin ou Vestiaire ne met pas Vinted en secours');
  dit(code(E([ligne(ICI, arret('captcha', MIN, ''))])) === 'verification', 'un arrêt sans site (extension 5.448) compte pour Vinted');

  // ── 5. Le texte : une phrase, un « Pourquoi ? », le geste seulement quand il est au vendeur ─────────────
  const tx = (c, sorte = '') => R.texteSecours({ code: c, sorte, at: T, appareil: ICI });
  dit(tx('verification').geste === 'ouvrir-vinted' && tx('session').geste === 'ouvrir-vinted', 'vérification et session : « Ouvrir Vinted » (le geste est au vendeur)');
  dit(tx('frein').geste === null && tx('page', 'geste').geste === null && tx('page', 'lecture').geste === null, 'frein et page changée : aucun geste (ça reprend seul, rien à relancer)');
  dit(R.texteSecours(null) === null && R.texteSecours({ code: 'autre' }) === null, 'rien ou un code inconnu : aucun texte');

  // ── 6. La porte : page changée où l'extension agit ⇒ tous les gestes Vinted coupés, et seulement Vinted ──
  const CAPS = { messagerie: '5.135.0', republierpage: '5.277.0', baisseprix: '5.336.0', lbcrepondre: '5.318.0', lbcprix: '5.368.0', adistance: '5.436.0' };
  const MOI = '0f0e0d0c-0000-4000-8000-000000000001', A = '41000001';
  const presence = (id, comptes) => ({ id, atMs: T - 30000, allume: true, ver: '5.747.0', nav: 'chrome', sys: 'mac', comptes, retenues: [], enCours: '', rt: '' });
  const ext = { present: true, appelsFinis: true, installeeIci: true, version: '5.747.0', plusieurs: [], perime: false,
    etat: { ok: true, vrm: { connecte: true, user_id: MOI, email: 'x@y.z' }, vinted: { uid: A, login: 'boutique' }, ici: { appareil: ICI } } };
  const faits = (appareils) => ({ maintenant: T, attendue: '5.747.0', capacites: CAPS, telephone: false, brancheEnCours: false, moi: { id: MOI, email: 'x@y.z' }, ext,
    presences: [presence(ICI, [{ site: 'vinted', id: A, nom: 'boutique' }, { site: 'leboncoin', id: 'lbcA', nom: 'boutique' }])], appareils, toutArrete: null, ebay: { principal: true }, noms: {} });
  const sain = P.peutAgir(faits([ligne(ICI)]), { site: 'vinted', compte: A, geste: 'repondre' });
  dit(sain.ok === true, 'base : sans arrêt, répondre sur Vinted passe la porte', JSON.stringify(sain));
  const gestesV = ['repondre', 'republier', 'baisser'];
  const coupes = gestesV.map((g) => P.peutAgir(faits([ligne(ORDI, arret('champ-introuvable', 5 * MIN))]), { site: 'vinted', compte: A, geste: g }));
  dit(coupes.every((v) => v.ok === false && v.raison === 'page-vinted' && v.lecture === true), 'page changée vue par UN navigateur ⇒ chaque geste Vinted éteint (lecture claire), sur tous les navigateurs', JSON.stringify(coupes.map((v) => v.raison)));
  const lbc = P.peutAgir(faits([ligne(ORDI, arret('champ-introuvable', 5 * MIN))]), { site: 'leboncoin', compte: 'lbcA', geste: 'repondre' });
  dit(lbc.raison !== 'page-vinted', 'Leboncoin n’est pas coupé par une page Vinted changée', JSON.stringify(lbc));
  const lecture = P.peutAgir(faits([ligne(ICI, vigie())]), { site: 'vinted', compte: A, geste: 'repondre' });
  dit(lecture.ok === true, 'un écart de LECTURE (vigie) n’éteint pas les gestes : il prévient seulement', JSON.stringify(lecture));
  const vieux = P.peutAgir(faits([ligne(ORDI, arret('champ-introuvable', 40 * MIN))]), { site: 'vinted', compte: A, geste: 'repondre' });
  dit(vieux.ok === true, 'page changée il y a plus de 30 min : les gestes reviennent seuls', JSON.stringify(vieux));
  const capt = P.peutAgir(faits([ligne(ICI, arret('captcha'))]), { site: 'vinted', compte: A, geste: 'repondre' });
  dit(capt.ok === false && capt.raison === 'captcha', 'captcha sur CE navigateur : la porte éteint toujours le geste (garde d’avant, inchangée)', JSON.stringify(capt));

  // ── 7. Le dessin, la coque, la lecture, les langues ─────────────────────────────────────────────────────
  const app = sansCommentaires(lire('App.jsx'));
  dit(/<BandeauSecours\b/.test(app), 'le mode secours est RENDU dans la coque (<BandeauSecours …/>)');
  const dessin = sansCommentaires(lire('secours/BandeauSecours.jsx'));
  dit(/etatSecours\(/.test(dessin) && /useFaitsAgir\(/.test(dessin), 'le dessin lit la règle sur les faits de la porte (aucune lecture à lui)');
  dit(!/fetch\(|requeteVinted|chrome\.runtime|postMessage|reprendre|relancer|isTrusted/i.test(dessin), 'le dessin n’envoie rien et n’offre aucun « relancer » (arrêt au captcha intouchable)');
  dit(/https:\/\/www\.vinted\.fr\//.test(dessin), 'le seul geste est un lien vers vinted.fr');
  const q = C.requeteConnexions('aaaaaaaa-0000-4000-8000-000000000001') || '';
  dit(/vc:data->vc/.test(q) && !/select=data\b/.test(q), 'la lecture des navigateurs projette la vigie (`vc`), jamais select=data', q);
  const cles = ['secours.lecture', 'secours.ouvrirVinted', 'agir.raison.page-vinted'];
  for (const c of ['verification', 'session', 'frein', 'page.geste', 'page.lecture']) cles.push(`secours.${c}.phrase`, `secours.${c}.pourquoi`);
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const txt = lire(`i18n/langues/${l}/secours.js`) + lire(`i18n/langues/${l}/agir.js`);
    const manque = cles.filter((k) => !txt.includes(`"${k}"`));
    dit(!manque.length, `textes du mode secours en ${l}`, manque.join(', '));
  }
  // Une phrase visible courte (CLAUDE.md §7 : ≤ 8 mots), le reste sous « Pourquoi ? ».
  const fr = lire('i18n/langues/fr/secours.js');
  const longues = [...fr.matchAll(/"(secours\.[\w.]+\.phrase)": "([^"]+)"/g)].filter((m) => m[2].split(/\s+/).length > 8).map((m) => m[1]);
  dit(!longues.length, 'chaque phrase visible fait 8 mots au plus', longues.join(', '));

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
