#!/usr/bin/env node
// AUDIT — L'ONGLET « RETOURS » D'ACHATS ET LA CARTE DES RETRAITS (27 déc. 2026)
// Julien : « essayer d'améliorer la carte pour les retraits. Et sinon les litiges, enlève ça, c'est pas beau du tout. Ça doit être dans un onglet
// exprès. Les bordereaux de ces derniers doivent être ainsi à imprimer. » Exécute les vraies règles (données INVENTÉES) :
//   A l'avis « Retourne ta commande » rejoint SON achat par la conversation, quel que soit le statut lu (jamais par le titre, jamais entre deux) ;
//   B un retour déjà en carte n'est pas redit dans les litiges, par SON n°, SA conversation ou SON e-mail ;
//   C l'onglet : le bloc n'est monté que dans la case Retours, la case est toujours au téléphone, une notification l'ouvre ;
//   D la carte : le groupe principal d'abord, un point loin compté à part ; le fond sombre se lit (contraste des villes, terre et eau distinctes).
//   node scripts/audit-retours-onglet-carte.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const mut = process.env.MUT || '';
const MUT = {
  'conv-oubliee': ['src/retoursAchat.js', "if (k) parConv.set(", 'if (false) parConv.set('], 'conv-ambigue': ['src/retoursAchat.js', 'parConv.has(k) ? null : { tx, o }', '{ tx, o }'],
  'deja-oublie': ['src/litiges/litigesSite.js', 'cles.some((k) => dejaMontres.has(k))', 'false'], 'loin-jamais': ['src/natif/ecrans/CarteRetraitsOrdi.jsx', 'const LOIN_KM = 45;', 'const LOIN_KM = 45000;'],
  'fond-terne': ['src/fondCarte.js', "'text-color': '#D9DCE2'", "'text-color': '#656565'"],
};
async function charge(f, exp) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'aroc-')), out = path.join(dossier, 'm.mjs');
  await esbuild.build({ entryPoints: [path.join(R, f)], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', loader: { '.css': 'empty', '.js': 'jsx' }, jsx: 'automatic', external: ['maplibre-gl', 'maplibre-gl/*'], nodePaths: [path.join(__dirname, '..', 'node_modules')], banner: { js: "import { createRequire as _cr } from 'node:module'; const require = _cr(import.meta.url);" },
    plugins: [{ name: 'mut', setup(b) { b.onResolve({ filter: /\?(worker&url|url|raw)$/ }, () => ({ path: 'vide', namespace: 'vide' })); b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'export default "";' }));
      const m = MUT[mut]; if (m) b.onLoad({ filter: new RegExp(m[0].replace(/[.\/]/g, '\\$&') + '$') }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable ' + mut); return { contents: s.replace(m[1], m[2]), loader: 'jsx' }; }); } }] });
  try { const M = await import('file://' + out); return exp ? M[exp] : M; } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}
const essaie = async (n, f) => { try { await f(); } catch (e) { dit(false, n + ' s’exécute', String(e && e.message).slice(0, 300)); } };
(async () => {
  if (process.argv.includes('--mutation')) {
    const { spawnSync } = require('child_process'); let r = 0;
    for (const m of Object.keys(MUT)) { const x = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUT: m }, encoding: 'utf8' }); const rouge = x.status === 1 && /^KO /m.test(x.stdout) && !/introuvable/.test(x.stdout); if (rouge) r++; console.log((rouge ? 'OK  ' : 'KO  ') + 'mutation « ' + m + ' » ⇒ rouge'); }
    process.exit(r === Object.keys(MUT).length ? 0 : 1);
  }
  const now = Date.parse('2026-12-27T08:00:00Z');
  const avis = (o = {}) => ({ id: 'email_retourdemande_banc1', article: 'Manteau banc', conv: 'conv-banc-1', limiteIso: '2026-12-31T22:59:59.000Z', limiteJour: '2026-12-31', uid: '111', account: 'banc', recuLe: '2026-12-24T17:00:00Z', ...o });
  const achat = (tx, conv, title = 'Manteau banc') => ({ transaction_id: tx, conversation_id: conv, title, status: 'Commande expédiée et en cours d’acheminement !' });
  await essaie('A', async () => {
    const f = await charge('src/retoursAchat.js', 'retoursAchat');
    const va = (achats, d = [avis()]) => f({ bords: [], demandes: d, achats, remb: [], transp: new Map(), maintenant: now, montantDe: () => 20, numeroDe: () => '' }).cartes;
    const c = va([achat(90001, 'CONV-banc-1'), achat(90002, 'conv-banc-2')]);
    dit(c.length === 1 && c[0].tx === '90001' && !!c[0].achat, 'A1 l’avis porte SON achat (conversation), même si la liste dit encore « expédiée »', JSON.stringify(c.map((x) => x.tx)));
    const d = va([achat(90003, 'autre-conv')]); dit(d.length === 1 && d[0].tx === '' && !d[0].achat, 'A2 même titre, autre conversation ⇒ rien n’est relié');
    const e = va([achat(90004, 'conv-banc-1'), achat(90005, 'conv-banc-1')]); dit(e.length === 1 && e[0].tx === '', 'A3 deux achats sous la même conversation ⇒ aucun choisi');
    const g = va([achat(90001, 'conv-banc-1')], [avis(), avis({ id: 'email_retourdemande_banc2' })]); dit(new Set(g.filter((x) => x.tx).map((x) => x.tx)).size === g.filter((x) => x.tx).length, 'A4 un achat n’est porté que par UNE carte');
  });
  await essaie('B', async () => {
    const f = await charge('src/litiges/litigesSite.js', 'litigesDuSiteSens');
    const x = { cle: 'e:email_retourdemande_banc1', sens: 'achat', plateforme: 'vinted', genre: 'retour', conv: 'conv-banc-1', titre: 'Manteau banc', tx: '' };
    const y = { ...x, cle: 'e:autre', conv: 'conv-banc-9' };
    const va = (deja) => f({ tous: { etat: 'lu', lignes: [], parSite: [{ site: 'vinted', etat: 'lu' }] }, achats: { etat: 'lu', lignes: [x, y] }, dejaMontres: deja, site: 'vinted', sens: 'achat' }).fiches.length;
    dit(va(null) === 2, 'B0 sans carte au-dessus, les deux litiges se montrent', String(va(null)));
    dit(va(new Set(['conversation:conv-banc-1'])) === 1, 'B1 déjà en carte par SA conversation ⇒ pas redit, l’autre reste');
    dit(va(new Set(['email:email_retourdemande_banc1'])) === 1, 'B2 déjà en carte par SON e-mail ⇒ pas redit');
  });
  await essaie('C', async () => {
    const C = lire('src/ecrans/Comptabilite.jsx').replace(/\{\/\*[\s\S]*?\*\/\}/g, ''), T = lire('src/natif/ecrans/AchatsV3.jsx');
    const montes = C.split('<RetoursAchatBloc').length - 1;
    dit(montes === 1 && /const retoursOnglet = [\s\S]{0,400}<RetoursAchatBloc/.test(C), 'C1 les cartes de retour ont UNE place (`retoursOnglet`)', 'montées ' + montes);
    dit(/!modeRetraits && !vitrineAchats && retoursOnglet\(/.test(C) && /<RetoursUnis l=\{/.test(T) && !/caseA === 'retours'[^?]{0,120}\? retoursOnglet\(\)/.test(C), 'C2 au-dessus des listes : jamais sur la vitrine ; l’onglet « Retours et litiges » a UNE liste (une carte par commande)');
    // (27 déc. soir, Julien : « les colis retirés, une catégorie litige, une catégorie annulé ») TOUS les onglets, pas seulement Retours : la liste est
    // FIXE (exécutée, pas lue), la rangée la suit sans condition de nombre, et elle ne change ni à zéro ni à la première réponse.
    const O = await charge('src/achats/ongletsAchats.js', 'ONGLETS_TELEPHONE'), M = await charge('src/achats/ongletsAchats.js', 'ongletsMontres');
    const NEUF = ['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules'].join();   // (30 déc.) six onglets : ni « Tous » ni « Retirés »
    const vides = Object.fromEntries(NEUF.split(',').map((k) => [k, 0]));
    dit([...O].join() === NEUF && M(vides, '', O).join() === NEUF && M({}, '', O).join() === NEUF && M(null, '', O).join() === NEUF && /const CASES_DEVANT = ONGLETS_TELEPHONE;/.test(T)
      && /options=\{\[\.\.\.CASES_DEVANT[^\n]{0,120}\.map\(\(cle\) => \(CASES_DEVANT\.includes\(cle\) \|\| cle === vue\) && \(\{ cle, libelle/.test(T),
      'C3 les six onglets (30 déc.), « Retours » compris, sont toujours sur la rangée du téléphone, même à 0 ou pas encore lus (rien ne bouge au chargement)');
    const sel = (await charge('src/cibleNotif.js', 'selecteursCible'))({ type: 'retour', tx: '90001' });
    dit(sel.deplier.some((q) => /data-av-pastille="retours"/.test(q)), 'C4 une notification de retour ouvre son onglet');
  });
  await essaie('D', async () => {
    const f = await charge('src/natif/ecrans/CarteRetraitsOrdi.jsx', 'partageLoin');
    const p = (cle, lat, lon, n) => ({ cle, lat, lon, n });
    const [a, b] = f([p('loin', 47.66, -2.76, 1), p('a', 48.67, -1.85, 2), p('b', 48.60, -1.84, 1), p('c', 48.45, -2.03, 1)]);
    dit(a.map((x) => x.cle).join() === 'a,b,c' && b.map((x) => x.cle).join() === 'loin', 'D1 la carte s’ouvre sur le groupe principal ; le point à 100 km est gardé à part, compté');
    dit(f([p('a', 48.67, -1.85, 2)])[1].length === 0 && f([])[0].length === 0, 'D2 un seul point, aucun point : rien d’éloigné');
    const g = await charge('src/fondCarte.js', 'rendreLisible');
    const st = g({ version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': 'rgb(12,12,12)' } }, { id: 'water', type: 'fill', paint: { 'fill-color': 'rgb(27,27,29)' } }, { id: 'highway_motorway_inner', type: 'line', paint: {} }, { id: 'place_town', type: 'symbol', layout: { 'text-size': 10, 'text-transform': 'uppercase' }, paint: { 'text-color': 'rgb(101,101,101)' } }] });
    const v = (id, k) => st.layers.find((l) => l.id === id).paint[k];
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ct = (x, y) => { const [i, j] = [lum(x), lum(y)].sort((m, n) => n - m); return (i + 0.05) / (j + 0.05); };
    dit(ct(v('place_town', 'text-color'), v('background', 'background-color')) >= 7, 'D3 le nom d’une ville se lit sur la terre (contraste ≥ 7)');
    dit(ct(v('highway_motorway_inner', 'line-color'), v('background', 'background-color')) >= 3, 'D4 une grande route se voit (≥ 3)');
    const t = st.layers.find((l) => l.id === 'place_town').layout; dit(t['text-size'] >= 12 && t['text-transform'] === 'none', 'D5 villes à 12 px au moins, sans capitales');
    dit(v('water', 'fill-color') !== v('background', 'background-color') && parseInt(v('water', 'fill-color').slice(5), 16) - parseInt(v('water', 'fill-color').slice(1, 3), 16) > 20, 'D6 la mer est bleue, la terre ne l’est pas');
  });
  console.log(ko ? `\n${ko} contrôle(s) en échec.` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
