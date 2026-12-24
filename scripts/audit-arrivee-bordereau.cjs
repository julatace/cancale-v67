// AUDIT — L'ARRIVÉE D'UN BORDEREAU (« moment 8 », 21 déc. 2026, choisi par Julien) : src/colis/ArriveeBordereau.jsx.
// Juge le BRANCHEMENT et les règles qui décident QUOI jouer (pas le mouvement, qui se regarde dans la capture) :
//  A. ne se joue que pour les bordereaux NOUVEAUX du registre partagé (genre « expedier », temps = arrivée du bordereau `bordLe`),
//     une fois (page + appareil), plusieurs à la fois ⇒ UNE scène ; sans `bordLe` (pas su) ⇒ jamais ;
//  B. mouvement réduit ⇒ aucun vol, la bulle seule ; aucun script de CDN ; textes par tr() dans les 5 langues ;
//  C. la rangée posée porte `data-arrivee-id` ; « À envoyer » seulement ; le robot dit la phrase une fois.
//  D. (24 déc., Julien : « un modèle par type de bordereau, pas le vrai, données floutées ») le bordereau montré est le MODÈLE du
//     transporteur (src/colis/modelesBordereaux.jsx) : D1 chaque transporteur connu (TRANSPORTEURS) a son modèle ; D2 choisi par la
//     clé MACHINE (`transporteurCle`), jamais le titre ; D3 aucune donnée du bordereau réel : le modèle ne reçoit QUE la clé, la scène
//     ne lit plus le n° de suivi, chaque donnée et chaque code est dans le groupe flouté ; D4 Mondial Relay et InPost = un modèle,
//     inconnu ⇒ générique neutre ; D5 aucune lecture du PDF (aucun `pdfB64`, `select=`, `lirePdfLigne` dans la scène).
// `--prouve` : chaque règle affaiblie ⇒ rouge.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(R, r), 'utf8'); } catch (_) { return ''; } };
const sans = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
function controles(S) {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  const A = sans(S.arrivee), V = sans(S.ventes), B = sans(S.bureau), M = sans(S.modele), C = sans(S.compta), css = S.css;
  ok(/useNouveautes\('expedier'/.test(V) && /\.filter\(\(r\) => r && r\.bordLe\)/.test(V), 'A1 seuls les bordereaux au temps d\'arrivée LU passent par le registre « expedier »');
  ok(/nvBords\.estNouveau\(r\.cle\)/.test(V) && /m\.onglet === 'envoyer'/.test(V), 'A2 seuls les NOUVEAUX, et seulement dans « À envoyer »');
  ok(/bordLe: f\.pdf \? tempsVente\(f\.bordLe\) : null/.test(M), 'A3 le modèle : `bordLe` seulement avec un bordereau, pas su ⇒ null');
  ok(/bordLe: pdf \? \(\(b && b\.hasPdf && b\.receivedAt\) \|\| \(capte && capte\.capturedAt\)/.test(C), 'A4 l\'écran lit l\'arrivée du bordereau (e-mail reçu, étiquette captée), jamais updated_at');
  ok(/const deja = new Set\(\[\.\.\.joues, \.\.\._jouesPage\]/.test(A) && /ecrireJoues\(lot\.map/.test(A), 'A5 une fois par bordereau (page et appareil)');
  ok(/lot\.length === 1 \?/.test(A) && /tr\('ab\.captesN', \{ n: lot\.length \}\)/.test(A) && /scene\.lot\[0\]/.test(A), 'A6 plusieurs à la fois ⇒ UNE scène, « N bordereaux captés »');
  ok(/if \(sansMouvement\(\) \|\| !r\)/.test(A) && /\{reduit \? null :/.test(A) && /prefers-reduced-motion: reduce/.test(css), 'B1 mouvement réduit ⇒ ni e-mail ni vol, la bulle seule');
  ok(!/<script|cdn|https?:\/\//i.test(A), 'B2 aucun script lointain');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/retraits21.js`); ok(['ab.capteN', 'ab.captesN', 'ab.mail', 'ab.mailN', 'ab.pdf'].every((k) => t.includes(`"${k}"`)), `B3 textes en ${l}`); }
  ok(!/>[A-Za-zÀ-ÿ][^<{]{3,}</.test(A.replace(/<svg[\s\S]*?<\/svg>/g, '')), 'B4 aucun texte en dur dans le rendu');
  ok(/attrsArrivee\(r\)/.test(V) && /attrsArrivee\(r\)/.test(B) && /data-arrivee-id/.test(A), 'C1 la rangée (téléphone et ordinateur) porte data-arrivee-id, la scène la vise');
  ok(/role="status" aria-live="polite"/.test(A) && /\{scene\.phrase\}/.test(A), 'C2 le robot dit la phrase une fois (annoncée au lecteur d\'écran)');
  ok((V.match(/<ArriveeBordereau nouveaux=\{arrivees\}\/>/g) || []).length === 3, 'C3 montée dans les trois rendus de Ventes (ordinateur, téléphone, liste)');
  // D. Les modèles par transporteur
  const MB = sans(S.modeles), TV = sans(S.visuels);
  const blocTV = (TV.match(/export const TRANSPORTEURS = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || [])[1] || '';
  const connus = [...blocTV.matchAll(/^\s*([a-z0-9]+):\s*\{/gm)].map((x) => x[1]);
  const blocM = (MB.match(/export const MODELES = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || [])[1] || '';
  const modeles = new Set([...blocM.matchAll(/^\s*([a-z0-9]+):\s*\{/gm)].map((x) => x[1]));
  const dispos = new Set([...MB.matchAll(/^\s{2}([a-z0-9]+): \(m, cle, F\) =>/gm)].map((x) => x[1]));
  ok(connus.length >= 15 && connus.every((k) => modeles.has(k)), 'D1 chaque transporteur connu a son modèle (' + connus.filter((k) => !modeles.has(k)).join(', ') + ')');
  ok([...blocM.matchAll(/dispo: '([a-z0-9]+)'/g)].every((x) => dispos.has(x[1])), 'D1 chaque modèle a sa disposition dessinée');
  ok(/<ModeleBordereau cle=\{x\.transporteurCle\}\/>/.test(A) && /transporteurCle: r\.transporteurCle/.test(V) && !/modeleDe\([^)]*titre/.test(A + MB), 'D2 modèle choisi par la clé machine du transporteur');
  ok(/export default function ModeleBordereau\(\{ cle \}\)/.test(MB) && (A.match(/<ModeleBordereau\b[^>]*>/g) || []).every((t) => t === '<ModeleBordereau cle={x.transporteurCle}/>'), 'D3 le modèle ne reçoit que la clé du transporteur');
  ok(!/suivi|barres\(/.test(A), 'D3 la scène ne lit plus le n° de suivi (ancien faux code-barres retiré)');
  const zone = (MB.split('const DISPOS = {')[1] || '').split('export default function')[0];
  const horsFlou = zone.replace(/\{F\(<>[\s\S]*?<\/>\)\}/g, '');
  ok(zone.length > 1000 && !/<(CodeBarres|Matrice|Qr|MaxiCode|Masque|Lignes)\b/.test(horsFlou), 'D3 chaque donnée masquée et chaque code est dans le groupe flouté');
  ok(/feGaussianBlur/.test(MB) && /opacity="\.5"/.test(MB), 'D3 codes flous et pâles (ne se prennent pas pour de vrais)');
  ok(/inpost: \{ alias: 'mondialrelay' \}/.test(MB) && /if \(!m\) return GENERIQUE;/.test(MB) && /m \? DISPOS\[m\.dispo\]\(m, k, F\) : generique\(F\)/.test(MB), 'D4 Mondial Relay = InPost, inconnu ⇒ générique neutre');
  ok(!/pdfB64|select=|lirePdfLigne|fetch\(/.test(A + MB), 'D5 aucune lecture du PDF réel');
  return ko;
}
const S = { arrivee: lire('src/colis/ArriveeBordereau.jsx'), ventes: lire('src/natif/ecrans/Ventes.jsx'), bureau: lire('src/natif/ecrans/VentesBureau.jsx'), modele: lire('src/ventes/modeleVentes.js'), compta: lire('src/ecrans/Comptabilite.jsx'), css: lire('src/colis/arrivee-bordereau.css'), modeles: lire('src/colis/modelesBordereaux.jsx'), visuels: lire('src/transporteursVisuels.js') };
const MUT = [
  ['tous les bordereaux, nouveaux ou pas', 'ventes', 'nvBords.estNouveau(r.cle)', 'true'],
  ['rejoue à chaque ouverture', 'arrivee', 'const deja = new Set([...joues, ..._jouesPage]', 'const deja = new Set(['],
  ['ignore le mouvement réduit', 'arrivee', 'if (sansMouvement() || !r)', 'if (!r)'],
  ['un transporteur sans modèle', 'modeles', "  gls: { dispo: 'gls'", "  glx: { dispo: 'gls'"],
  ['modèle choisi par le titre', 'arrivee', '<ModeleBordereau cle={x.transporteurCle}/>', '<ModeleBordereau cle={x.titre}/>'],
  ['le modèle reçoit le n° de suivi', 'arrivee', '<ModeleBordereau cle={x.transporteurCle}/>', '<ModeleBordereau cle={x.transporteurCle} suivi={x.suivi}/>'],
  ['un code-barres net hors du flou', 'modeles', '      <CodeBarres x={8} y={90}', '    </>)}<CodeBarres x={8} y={90}'],
  ['inconnu ⇒ une marque devinée', 'modeles', 'if (!m) return GENERIQUE;', "if (!m) return 'mondialrelay';"],
  ['InPost à part', 'modeles', "inpost: { alias: 'mondialrelay' }", "inpost: { dispo: 'relais', mot: 'InPost' }"],
  ['lit le PDF réel', 'arrivee', 'function Etiquette({ x, plus }) {', 'function Etiquette({ x, plus }) { lirePdfLigne(x.id);'],
  ['bordLe deviné', 'modele', 'bordLe: f.pdf ? tempsVente(f.bordLe) : null', 'bordLe: tempsVente(f.bordLe, f.t)'],
];
const ko = controles(S);
if (process.argv.includes('--prouve')) { let bad = 0;
  for (const [n, k, de, vers] of MUT) { const m = { ...S, [k]: S[k].replace(de, vers) }; if (m[k] === S[k]) { console.log('✗ motif introuvable : ' + n); bad++; continue; }
    const r = controles(m); if (r.length) console.log(`✓ mutation « ${n} » ⇒ rouge (${r[0]})`); else { console.log(`✗ mutation « ${n} » reste verte`); bad++; } }
  if (bad) process.exit(1); }
if (ko.length) { console.log('✗ audit-arrivee-bordereau :'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
console.log('✓ audit-arrivee-bordereau : nouveaux seulement, une fois, groupés, mouvement réduit, 5 langues ; un modèle par transporteur, données floutées');
