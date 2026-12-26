#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA COMMUNAUTÉ DU 26 DÉC. : les règles EXÉCUTÉES (le rendu : scripts/bancs/communaute-26dec.cjs ; la base :
//  scripts/audit-annuaire-sql.cjs).        node scripts/audit-communaute-26dec.cjs [--prouve | --mutation=nom]
//   P  le point d'un membre : stable, 1 à 3 km du centre de SA ville, jamais plus fin que la ville ;
//   E  l'étape d'arrivée : une fois, jamais un compte d'avant, jamais sur une lecture ratée, deux choix éteints ;
//   L  le lien d'un groupe : parrainage pour un nouveau seulement, jamais proposé deux fois ;
//   M  le porte-monnaie : 0 · 49,99 € · 50 € · pas su ;
//   A  l'annuaire : lien https, « partenaire », somme absente jamais dite 0 ; la route relaie avec le jeton de l'appelant,
//      ne rend ni code ni compte, n'allume un accord que sur un vrai `true`, juge une image sur ses octets.
//  Chaque règle a sa MUTATION (`--prouve`) : la règle réaffaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const args = process.argv.slice(2), MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const C = 'src/communaute/';
const MUTATIONS = {
  'point-qui-bouge': [C + 'pointAuHasard.js', 'const angle = tirage(p.pid, 17)', 'const angle = Math.random()'],
  'point-hors-ville': [C + 'pointAuHasard.js', 'RAYON_MAX_KM = 3', 'RAYON_MAX_KM = 30'],
  'point-precis': [C + 'pointAuHasard.js', 'Math.round(Number(x) * 20) / 20', 'Number(x)'],
  'etape-rejouee': [C + 'accueilCommunaute.js', 'if (etat && typeof etat', 'if (false && typeof etat'],
  'etape-anciens': [C + 'accueilCommunaute.js', '&& cree >= Date.parse(COMPTES_DEPUIS)', ''],
  'etape-nuage-muet': [C + 'accueilCommunaute.js', 'nuageLu !== true || ', ''],
  'choix-allume': [C + 'accueilCommunaute.js', 'carte: false, classement: false', 'carte: true, classement: false'],
  'classement-reste': [C + 'accueilCommunaute.js', 'n.classement = false', 'n.carte = false'],
  'partage-sans-accord': [C + 'Visibilite.jsx', 'if (choix.classement) {', 'if (true) {'],
  'client-parraine': [C + 'lienGroupe.js', "connecte ? '' : parrainDe(search)", 'parrainDe(search)'],
  'client-garde-code': [C + 'lienGroupe.js', 'ignorerParrain: connecte }', 'ignorerParrain: false }'],
  'groupe-deux-fois': [C + 'lienGroupe.js', '&& m !== fait', ''],
  'arrondi-haut': ['src/parrainage/porteMonnaie.js', 'Math.floor(part * 100)', 'Math.ceil(part * 100)'],
  'pas-su-zero': ['src/parrainage/porteMonnaie.js', 'v : null);', 'v : 0);'],
  'retrait-libre': ['src/parrainage/porteMonnaie.js', "c && c.virementPret === true", 'c'],
  'lien-http': [C + 'annuaire.js', "u.protocol === 'https:' && ", ''],
  'somme-inventee': [C + 'annuaire.js', 's.assez !== true || ', ''],
  'route-code': ['api/_lib/annuaire-groupes.js', '({ code: _c, cree_par: _p, ...x }) => x', '(x) => x'],
  'route-accord': ['api/_lib/annuaire-groupes.js', 'c.tous === true', '!!c.tous'],
  'route-image': ['api/_lib/annuaire-groupes.js', 't = typeImage(octets);', "t = { ext: 'jpg', mime: 'image/jpeg' };"],
  'route-image-libre': ['api/_lib/annuaire-groupes.js', 'chemins.filter((x) => CHEMIN_RE.test(String(x || \'\')))', 'chemins.filter(Boolean)'],
  'route-pas-su': ['api/_lib/annuaire-groupes.js', "if (r.etat === 'absent') return nonInstalle();\n    if", 'if'],
};
if (args.includes('--prouve')) {
  let r = 0; const noms = Object.keys(MUTATIONS);
  for (const n of noms) { const x = spawnSync(process.execPath, [__filename, '--mutation=' + n], { encoding: 'utf8' }); const k = (x.stdout.match(/^❌ /gm) || []).length, bon = x.status === 1 && k > 0 && !/NON exécuté/.test(x.stdout); if (bon) r++; console.log(`${bon ? '✅' : '❌'} mutation « ${n} » → ${bon ? k + ' au rouge' : 'RESTE VERTE ' + (x.stdout + x.stderr).slice(-300)}`); }
  console.log(`\n${r}/${noms.length} mutations attrapées.`); process.exit(r === noms.length ? 0 : 1);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-comm-26-')); process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} });
let mute = false;
// Le VRAI fichier, assemblé par esbuild ; une mutation remplace son texte à la lecture (rien n'est écrit dans le dépôt).
async function charger(rel) {
  const [fic, a, b] = MUTATIONS[MUTATION] || [];
  const sortie = path.join(TMP, rel.replace(/\W/g, '_') + '.mjs');
  await require(path.join(R, 'node_modules/esbuild')).build({ entryPoints: [path.join(R, rel)], bundle: true, format: 'esm', platform: 'node', outfile: sortie, logLevel: 'error', jsx: 'transform', loader: { '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.webp': 'empty' },
    banner: { js: "import { createRequire as _cr } from 'module'; const require = _cr(" + JSON.stringify(path.join(R, 'package.json')) + ');' },
    plugins: fic ? [{ name: 'mutation', setup(x) { x.onLoad({ filter: new RegExp(path.basename(fic).replace('.', '\\.') + '$') }, (o) => {
      if (path.relative(R, o.path) !== fic) return undefined;
      const t = fs.readFileSync(o.path, 'utf8'); if (!t.includes(a)) throw new Error('ancre introuvable : ' + a); mute = true;
      return { contents: t.replace(a, b), loader: /jsx$/.test(fic) ? 'jsx' : 'js' }; }); } }] : [] });
  return import(pathToFileURL(sortie).href);
}
const pid = (n) => `c6000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const G = 'BCDF2345', P = 'K7MQ4RZP', T0 = Date.parse('2027-01-10T12:00:00Z');
const stock = (o = {}) => { const m = { ...o }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };

(async () => {
  const H = await charger(C + 'pointAuHasard.js'), { distanceKm } = await charger(C + 'regles.js');
  {
    const v = { ville: 'Lyon', pays: 'FR', lat: 45.75, lon: 4.85 }, l = Array.from({ length: 400 }, (_, i) => ({ pid: pid(i), ...v }));
    const pts = l.map(H.pointAuHasard), d = pts.map((p) => distanceKm(p, v));
    dit(JSON.stringify(pts) === JSON.stringify(l.map(H.pointAuHasard)), 'P1 le même membre a toujours le même point');
    dit(Math.min(...d) >= 0.98 && Math.max(...d) <= 3.02, 'P2 400 points : tous entre 1 et 3 km du centre de la ville', [Math.min(...d), Math.max(...d)]);
    dit(new Set(pts.map((p) => p.lat + ',' + p.lon)).size === 400 && [0, 1, 2, 3].every((q) => pts.filter((p) => (p.lat > v.lat) * 2 + (p.lon > v.lon) === q).length > 60), 'P3 répartis dans toutes les directions, jamais deux au même endroit');
    const fin = H.pointAuHasard({ pid: pid(1), ...v, lat: 45.7612345, lon: 4.8398765 }), gros = H.pointAuHasard({ pid: pid(1), ...v });
    dit(fin.lat === gros.lat && fin.lon === gros.lon, 'P4 une position plus précise ne change RIEN au point : la ville seule compte', [fin, gros]);
    dit(H.pointAuHasard({ pid: pid(1), lat: null, lon: null }) === null && H.pointAuHasard({ lat: 1, lon: 1 }) === null, 'P5 sans ville ou sans identité : aucun point, jamais un point au large de l’Afrique');
  }
  const A = await charger(C + 'accueilCommunaute.js');
  {
    const neuf = { created_at: '2027-01-09T10:00:00Z' }, base = { user: neuf, etat: null, nuageLu: true, acces: true, occupe: false }, m = (x) => A.etapeAMontrer({ ...base, ...x });
    dit(m({}) === true, 'E1 un nouveau compte voit l’étape');
    dit(m({ etat: A.marquerVue(null, T0) }) === false && m({ etat: { choix: 'plus-tard' } }) === false, 'E2 vue ou répondue (« Plus tard » compris) : jamais remontrée');
    dit(m({ user: { created_at: '2026-12-20T10:00:00Z' } }) === false && m({ user: {} }) === false && m({ user: null }) === false, 'E3 un compte d’avant, ou une date pas lue : jamais');
    dit(m({ nuageLu: false }) === false && m({ acces: null }) === false && m({ occupe: true }) === false, 'E4 nuage pas lu, abonnement pas lu, autre feuille ouverte : elle attend');
    dit(A.CHOIX_DEPART.carte === false && A.CHOIX_DEPART.classement === false, 'E5 les deux choix sont éteints au départ');
    dit(JSON.stringify([A.changerChoix({ carte: false, classement: false }, 'carte', true), A.changerChoix({ carte: true, classement: true }, 'carte', false)]) === JSON.stringify([{ carte: true, classement: false }, { carte: false, classement: false }]), 'E6 la carte seule n’allume pas le classement ; éteindre la carte éteint le classement');
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'), sk = app.slice(app.indexOf('const SYNC_KEYS'));
    dit(/^\s*CLE_ACCUEIL_COMMUNAUTE,/m.test(sk.slice(0, sk.indexOf('];'))), 'E7 la mémoire est un réglage SYNCHRONISÉ (SYNC_KEYS), pas seulement l’appareil');
    const V = await charger(C + 'Visibilite.jsx'), joue = async (choix, ville = { nom: 'Lyon', pays: 'FR', lat: 45.75, lon: 4.85 }) => { const a = []; const r = await V.appliquerChoix(async (c) => { a.push(c.action + (c.oui === true ? '+' : '')); return { ok: true }; }, choix, { pseudo: 'banc', ville }); return [r.ok, a.join()]; };
    dit(JSON.stringify(await joue({ carte: true, classement: false })) === '[true,"rejoindre"]', 'E8 la carte seule : ni classement ni montants partagés', await joue({ carte: true, classement: false }));
    dit(JSON.stringify(await joue({ carte: true, classement: true })) === '[true,"rejoindre,inscrire+,partage+"]' && (await joue({ carte: true, classement: true }, null))[1] === '', 'E9 les deux : carte, classement, partage, dans cet ordre ; sans ville choisie, rien ne part');
  }
  const L = await charger(C + 'lienGroupe.js');
  {
    const url = L.lienGroupe(G, P), q = new URL(url).search;
    dit(q.includes('groupe=' + G) && q.includes('parrain=' + P) && !L.lienGroupe(G, 'pas un code').includes('parrain'), 'L1 le lien porte le groupe ET le code de parrainage ; un code faux n’y entre pas', url);
    let s = stock(), r = L.capterLienGroupe(s, q, { connecte: false, maintenant: T0 });
    dit(r.groupe === G && r.ignorerParrain === false && L.groupeEnAttente({ stock: s, maintenant: T0 }).parraine === true, 'L2 un nouveau : le groupe attend, le parrainage aussi');
    s = stock(); r = L.capterLienGroupe(s, q, { connecte: true, maintenant: T0 });
    dit(r.groupe === G && r.ignorerParrain === true, 'L3 déjà connecté : il rejoint le groupe, le code de parrainage est ignoré', r);
    dit(L.groupeEnAttente({ stock: s, maintenant: T0 }).parraine === false, 'L4 … et rien ne lui annonce une commission qui n’existe pas');
    dit(L.groupeEnAttente({ meta: { groupe: G, parrain: P }, fait: '' }).parraine === true && L.groupeEnAttente({ meta: { groupe: G }, fait: G }) === null, 'L5 inscrit sur un autre appareil : proposé une fois, jamais deux');
    s = stock(); L.capterLienGroupe(s, q, { maintenant: T0 }); dit(L.groupeEnAttente({ stock: s, maintenant: T0 + 61 * 864e5 }) === null, 'L6 un lien de plus de 60 jours est oublié');
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'); dit(/LIEN_GROUPE\.ignorerParrain \? '' : codeParrainDe/.test(app), 'L7 l’app obéit : un code ignoré n’est pas gardé');
  }
  const { porteMonnaie } = await charger('src/parrainage/porteMonnaie.js');
  {
    const regle = { seuilCentimes: 5000 }, g = (dispo, mode = 'virement') => ({ installe: true, mode, chiffres: { aVerserCentimes: dispo, aCrediterCentimes: 0, virementPret: mode === 'virement' && dispo >= 5000 }, cagnotte: { totalCentimes: dispo, disponibleCentimes: dispo, attenteCentimes: 0, deduitCentimes: 0, verseCentimes: 0 } }), p = (d, m) => { const x = porteMonnaie(g(d, m), regle); return [x.dispo, x.pct, x.atteint, x.reste, x.retirable].join(); };
    dit(p(0) === '0,0,false,5000,false', 'M1 à 0 € : barre vide, pas de retrait', p(0));
    dit(p(4999) === '4999,99,false,1,false', 'M2 à 49,99 € : 99 %, il manque 0,01 €, pas de retrait', p(4999));
    dit(p(5000) === '5000,100,true,0,true', 'M3 à 50 € : 100 %, retrait ouvert', p(5000));
    dit(porteMonnaie(g(9000, 'credit'), regle).retirable === false && porteMonnaie({ ...g(5000), chiffres: { ...g(5000).chiffres, virementPret: false } }, regle).retirable === false, 'M4 le bouton suit la règle du SERVEUR, jamais le calcul de l’écran');
    const n = porteMonnaie({ installe: false }, regle), n2 = porteMonnaie(null, null), n3 = porteMonnaie({ installe: true, cagnotte: { disponibleCentimes: null } }, regle);
    dit([n, n2, n3].every((x) => x.dispo === null && x.pct === null && x.reste === null && x.attente === null && x.verse === null && !x.atteint && !x.retirable), 'M5 pas su : « — » partout, jamais 0', [n, n2, n3]);
  }
  const N = await charger(C + 'annuaire.js');
  {
    const bons = N.lireLien('https://www.exemple.test/atelier'), pub = N.lireLien('https://exemple.test/a?ref=x');
    dit(bons.ok && bons.domaine === 'exemple.test' && !bons.partenaire && pub.partenaire, 'A1 un lien https : son domaine ; ?ref= ⇒ « lien partenaire »');
    dit(['http://exemple.test', 'javascript:alert(1)', 'https://a:b@exemple.test', 'https://localhost', 'https://exemple.test:8080', 'texte'].every((x) => !N.lireLien(x).ok), 'A2 tout le reste est refusé');
    dit(N.lireSomme({ assez: false, mois: [] }, 12) === null && N.lireSomme(null, 12) === null, 'A3 pas assez d’accords ⇒ rien, jamais « 0 vente »');
    const s = N.lireSomme({ assez: true, comptes: 7, ventes: null, ca: null, mois: [['2026-12', null, null]] }, 12); dit(s.comptes === 7 && s.sur === 12 && s.ventes === null && s.ca === null && s.points[0].v === null, 'A4 la couverture « 7 sur 12 » ; un mois caché reste un trou');
  }
  {
    process.env.SUPABASE_URL = 'https://faux.supabase.test';
    const S = await charger('api/_lib/annuaire-groupes.js'); const vus = []; let rep = () => ({ status: 200, corps: null });
    globalThis.fetch = async (u, o) => { vus.push({ u: String(u), o }); const r = rep(String(u), o); return new Response(JSON.stringify(r.corps), { status: r.status, headers: { 'content-type': 'application/json' } }); };
    const jeton = { apikey: 'pub', Authorization: 'Bearer JETON-APPELANT' };
    const joue = async (action, corps = {}) => { vus.length = 0; let code = 0, c = null; const res = { status(x) { code = x; return this; }, json(x) { c = x; return this; } }; await S.routeAnnuaire({}, res, { corps, qui: jeton, action }); return { code, c, env: vus.length && typeof vus[0].o.body === 'string' ? JSON.parse(vus[0].o.body) : null }; };
    const F = { id: pid(1), nom: 'Atelier', code: G, cree_par: pid(9), photo: `${pid(1)}/photo-0123456789ab.jpg`, banniere: 'https://ailleurs.test/x.jpg' };
    rep = () => ({ status: 200, corps: { acces: true, total: 1, page: 0, taille: 24, lignes: [F] } });
    let r = await joue('ann-liste', { sorte: 'nimporte' });
    dit(r.code === 200 && !JSON.stringify(r.c).includes(G) && !JSON.stringify(r.c).includes(pid(9)), 'A5 l’annuaire ne rend ni le code ni le compte du créateur', r.c);
    dit(vus.every((x) => JSON.stringify(x.o.headers).includes('JETON-APPELANT')) && r.env.p_sorte === '', 'A6 la base est appelée avec le jeton de l’appelant ; un filtre inconnu est vide');
    rep = (u, o) => (/object\/sign\/groupes$/.test(u) ? { status: 200, corps: JSON.parse(o.body).paths.map((path) => ({ path, signedURL: '/object/sign/groupes/' + path + '?token=t', error: null })) } : { status: 200, corps: { acces: true, fiche: F } }); r = await joue('ann-fiche', { groupe: pid(1) });
    dit(/\/object\/sign\/groupes\//.test(r.c.fiche.photo) && r.c.fiche.banniere === '' && vus.length === 2 && vus[1].o.headers.Authorization === jeton.Authorization, 'A7 l’image est un lien SIGNÉ avec le jeton de l’appelant (seau privé) ; une adresse hors du seau n’est jamais servie', r.c);
    rep = (u) => (/sign/.test(u) ? { status: 400, corps: {} } : { status: 200, corps: { acces: true, fiche: F } }); r = await joue('ann-fiche', { groupe: pid(1) }); dit(r.code === 200 && r.c.fiche.photo === '', 'A7b image pas signée : la fiche se lit quand même, avec les initiales', r.c);
    rep = () => ({ status: 200, corps: { ok: true, tous: false } });
    dit((await joue('ann-accord', { adhesion: pid(2), tous: 'oui' })).env.p_tous === false && (await joue('ann-accord', { adhesion: pid(2), tous: true })).env.p_tous === true, 'A8 un accord ne s’allume que sur un vrai « oui » (true)');
    rep = () => ({ status: 404, corps: { code: 'PGRST202', message: 'Could not find the function' } }); r = await joue('ann-liste'); dit(r.code === 503 && r.c.erreur === 'non-installe', 'A9 sans la 081 : « non installé », dit — jamais une liste vide', r);
    rep = () => ({ status: 500, corps: {} }); r = await joue('ann-liste'); dit(r.code === 503 && r.c.erreur === 'pas-su', 'A10 base muette : « pas su », jamais une liste vide', r);
    rep = () => ({ status: 200, corps: {} }); const img = (o) => 'data:image/jpeg;base64,' + Buffer.from(o).toString('base64');
    r = await joue('ann-image', { groupe: pid(1), sorte: 'photo', image: img('<svg onload=alert(1)></svg>') }); dit(r.code === 413 && !vus.length, 'A11 une fausse image (type annoncé, octets d’autre chose) n’est pas envoyée', r);
    r = await joue('ann-image', { groupe: pid(1), sorte: 'photo', image: img([0xff, 0xd8, 0xff, 0xe0, ...Array(20).fill(1)]) }); dit(r.code === 200 && r.c.chemin.startsWith(pid(1) + '/photo-'), 'A12 une vraie image part dans le dossier de CE groupe', r);
  }
  if (MUTATION && !mute) { console.log('❌ mutation non posée — audit NON exécuté'); process.exit(2); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit NON exécuté : ' + (e && e.stack || e)); process.exit(2); });
