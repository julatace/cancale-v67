#!/usr/bin/env node
// AUDIT — UNE NOUVELLE ANNONCE REÇOIT SON N° SANS ATTENDRE L'EXTENSION (27 déc. 2026, src/enAttente/lectureCouverture.js)
// Julien : « pourquoi les numéros ne sont pas réattribués automatiquement quand une nouvelle annonce est captée ? »
// Exécute la vraie règle (empreintes INVENTÉES) : la photo ne fait qu'ÉCARTER, la marque seule désigne, « pas su » attend.
//   node scripts/audit-numero-couverture.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const MUT = {
  'ressemble-ecarte': ['if (d == null || d <= SEUIL_ECART_PHOTO)', 'if (d == null)'], 'sans-empreinte-ecarte': ['if (d == null || d <= SEUIL_ECART_PHOTO)', 'if (d != null && d <= SEUIL_ECART_PHOTO)'],
  'illisible-ecarte': ["if (!marque || marque.etat !== 'rien' || !empreinteValide(hex)) return { etat: 'pas-su' };", ''], 'relit-numerotee': ["&& !String((numeroDe && numeroDe(x.it)) || '').trim()", ''],
};
async function charge(entree, m) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'anc-')), out = path.join(d, 'm.mjs');
  await esbuild.build({ stdin: { contents: entree, resolveDir: path.join(R, 'src') }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', loader: { '.js': 'jsx' },
    plugins: [{ name: 'mut', setup(b) { if (m) b.onLoad({ filter: /lectureCouverture\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[0])) throw new Error('mutation introuvable'); return { contents: s.replace(m[0], m[1]), loader: 'js' }; }); } }] });
  try { return await import('file://' + out); } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
(async () => {
  if (process.argv.includes('--mutation')) {
    const { spawnSync } = require('child_process'); let r = 0;
    for (const k of Object.keys(MUT)) { const x = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUT: k }, encoding: 'utf8' }); const rouge = x.status === 1 && /^KO /m.test(x.stdout); if (rouge) r++; console.log((rouge ? 'OK  ' : 'KO  ') + 'mutation « ' + k + ' » ⇒ rouge'); }
    process.exit(r === Object.keys(MUT).length ? 0 : 1);
  }
  const M = await charge("export * from './enAttente/lectureCouverture.js'; export { attendLecture } from './enAttente.js'; export { codeMarqueCle } from './enAttente/filigraneCle.js';", MUT[process.env.MUT || '']);
  const hex = (c) => c.repeat(96), now = Date.now(), H = 3600e3;
  const A = { id: 'f1', numero: '389', origine: 'en-attente', marquees: true, marqueId: 777, creeAt: new Date(now - 9 * 24 * H).toISOString(), empreintes: [hex('0')] };
  const V = (marque, h, fiches = [A]) => M.verdictCouverture({ marque, hex: h, fiches }).etat;
  // (29 déc., lot numero-auto-tout-article — src/enAttente.js `dansFenetreFiche`) La veste en jean de Julien restait sans N° : cette
  // fiche de 9 jours la retenait encore. Un article en attente ne retient que les annonces des 3 jours après sa création (ou « J'ai
  // posté ») ; au-delà, le N° neuf part et le filet <reprise-par-marque> relie si la marque est lue ensuite.
  dit(M.attendLecture({ cible: { creeMs: now - H, uid: '1' }, ouvertes: [{ ...A, creeAt: new Date(now - 2 * H).toISOString() }], maintenant: now }) === true, 'le cas mesuré : un article filigrané « En attente » (créé il y a 2 h) fait attendre une nouvelle annonce');
  dit(M.attendLecture({ cible: { creeMs: now - H, uid: '1' }, ouvertes: [A], maintenant: now }) === false, '29 déc. : un article « En attente » de 9 jours ne retient plus une nouvelle annonce (veste en jean)');
  dit(V({ etat: 'rien' }, hex('f')) === 'autre', 'aucune marque ET photo différente ⇒ un autre article (N° tout de suite)');
  dit(M.attendLecture({ cible: { creeMs: now - H, uid: '1' }, ouvertes: [A], lecture: 'sans', maintenant: now }) === false, '… et la règle existante n’attend plus');
  dit(V({ etat: 'rien' }, hex('0')) === 'pas-su', 'aucune marque mais la MÊME photo ⇒ on attend (jamais un N° neuf sur un carton déjà étiqueté)');
  dit(V({ etat: 'lu', id: 777 }, hex('f')) === 'marque' && M.verdictCouverture({ marque: { etat: 'lu', id: 777 }, hex: hex('f'), fiches: [A] }).code === M.codeMarqueCle(777), 'la marque lue ⇒ SON code, quelle que soit la photo');
  dit(V(null, hex('f')) === 'pas-su' && V({ etat: 'rien' }, null) === 'pas-su', 'photo illisible ⇒ « pas su »');
  dit(V({ etat: 'rien' }, hex('f'), [A, { ...A, id: 'f2', numero: '391', empreintes: [] }]) === 'pas-su', 'un article filigrané sans empreinte ne peut pas être écarté ⇒ on attend');
  const it = (id, h, o = {}) => ({ id, photo: 'https://images1.vinted.net/t/' + id + '.jpeg', c: now - h * H, ...o });
  const L = (annonces, o = {}) => M.couverturesALire({ annonces, numeroDe: (x) => x.n || '', creeDe: (x) => x.c, fiches: [A], maintenant: now, ...o }).map((x) => x.id).join();
  dit(L([it('1', 2), it('2', 5), it('3', 90), it('4', 1, { n: '12' }), it('5', 1, { photo: '' })]) === '2,1', 'lues : sans N°, récentes, avec photo ; la plus ancienne d’abord', L([it('1', 2), it('2', 5), it('3', 90), it('4', 1, { n: '12' }), it('5', 1, { photo: '' })]));
  dit(L([it('1', 2)], { fiches: [{ ...A, marquees: false }] }) === '', 'rien à attendre ⇒ aucune photo demandée');
  dit(L([it('1', 2), it('2', 3)], { fiches: [], forcer: new Set(['2']) }) === '2', 'la question « republiée ? » fait lire SA couverture, même sans article filigrané');
  let n = 0; const r = await M.lireCouvertures({ liste: [{ id: '1', url: 'u' }, { id: '2', url: 'u' }], fiches: [A], cle: 'k', octets: async () => { n++; if (n === 2) throw new Error('réseau'); return 'd'; }, lireMarque: async () => ({ etat: 'rien' }), empreinte: async () => hex('f'), entreDeux: 0 });
  dit(r['1'].hex === hex('f') && r['1'].etat === 'autre' && r['2'].etat === 'pas-su', 'une panne de réseau sur une photo ne dit rien de l’annonce et n’arrête pas les autres');
  const C = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8'), b = C.indexOf('decisionAnnonceEA = (it'), bloc = C.slice(b, b + 2600);
  dit(/eaCouv\[String\(it\.id\)\]\.etat === 'autre'/.test(bloc) && /eaCouv\[String\(it\.id\)\]\.code/.test(bloc), 'la numérotation lit ces verdicts (la marque relie, « autre » libère)');
  dit(/hexes: \[\.\.\.empreintesDe\([^\]]*eaCouv/.test(C), '« republiée ? » compare aussi l’empreinte lue par l’app (photos différentes ⇒ N° neuf)');
  dit(/data-ar-num-attend/.test(fs.readFileSync(path.join(R, 'src/natif/ecrans/AnnoncesCartes.jsx'), 'utf8')), 'une annonce qui attend le DIT à la place du N°');
  console.log(ko ? `\n${ko} contrôle(s) en échec.` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
