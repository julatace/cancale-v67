// ════════════════════════════════════════════════════════════════════════════
// AUDIT : GLISSER UNE RANGÉE COMME SUR iPHONE (22 déc. 2026, lot finitions-22dec)
//         node scripts/audit-balayage-ios.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// « Gestes à une main sur iPhone » (idée lancée par Julien) : les rangées natives (src/natif/Rangee.jsx : Ventes, Colis,
// Achats…) et les articles d'Annonces (RangeeArticle) suivent UNE règle, src/natif/balayage.js — EXÉCUTÉE ici :
//   B1 le bord gauche (24 px) reste au retour arrière d'iOS ; la souris n'a pas de bord ;
//   B2 le sens se décide après 10 px, franchement horizontal (> 1,4 × vertical), sinon c'est un défilement ;
//   B3 interruptible : la reprise part de la position VISIBLE (matrice calculée), jamais d'un saut ;
//   B4 relâcher : 60 % ⇒ l'action franche, coup sec ⇒ ouvre/referme, sinon la moitié ; `pointercancel` ⇒ rien ne part ;
//   B5 les deux composants appliquent CETTE règle (plus de seuil local), mouvement réduit respecté, `pan-y` posé ;
//   B6 RÉVERSIBLE OU CONFIRMÉ : chaque action « franche » (glisser jusqu'au bout) de l'app est classée — sans risque
//      (lecture, lien, impression), annulable (le même geste la défait), ou confirmée ; une action franche inconnue ⇒ ROUGE ;
//   B7 « Sur Vinted » au glisser d'Annonces : le lien de SON annonce (par identifiant), un seul site en ligne, jamais Vestiaire.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_BAL_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// Les actions franches connues et leur risque (B6). Ajouter une action franche = la classer ici, avec sa raison.
const FRANCHES = {
  imprimer: 'sans risque : ouvre l’impression du bordereau déjà reçu (rien n’est écrit)',
  'recuperer-ebay': 'sans risque : récupère le bordereau eBay DÉJÀ payé (lecture, jamais un achat, §2.8)',
  suivre: 'sans risque : ouvre la page du transporteur',
  ecrire: 'confirmée : ouvre la feuille « Écrire » pour UNE personne ; rien ne part avant « Envoyer » (banc favoris-iphone I4)',
  reintegrer: 'annulable : le client réintégré peut être exclu de nouveau (CRM eBay)',
  masquer: 'annulable : masque une carte de reprise sur CET appareil (confort, aucune donnée)',
  pasEncore: 'annulable : bascule « fait » ⇄ « pas encore » (Leboncoin), le même geste la défait',
  fait: 'annulable : bascule « fait » ⇄ « pas encore » (Leboncoin), le même geste la défait',
};

async function regle() {
  let B;
  try { B = await import('file://' + path.join(R, 'src', 'natif', 'balayage.js')); } catch (e) { dit(false, 'src/natif/balayage.js se charge', e.message); return; }
  dit(B.departPermis(10, 'touch') === false && B.departPermis(23, 'pen') === false, 'B1 un appui au doigt à moins de 24 px du bord gauche n’est jamais un glisser (retour d’iOS)');
  dit(B.departPermis(24, 'touch') === true && B.departPermis(200, 'touch') === true, 'B1b ailleurs, le doigt peut glisser');
  dit(B.departPermis(2, 'mouse') === true, 'B1c la souris n’a pas de bord');
  dit(B.sensGeste(6, 4) === null && B.sensGeste(-9, 0) === null, 'B2 rien n’est décidé avant 10 px');
  dit(B.sensGeste(-20, 5) === 'h' && B.sensGeste(30, -10) === 'h', 'B2b franchement horizontal ⇒ glisser');
  dit(B.sensGeste(-13, 10) === 'v' && B.sensGeste(4, 20) === 'v', 'B2c presque diagonal ou vertical ⇒ défilement (la rangée ne bouge pas)');
  dit(B.xDeMatrice('matrix(1, 0, 0, 1, -37.5, 0)') === -37.5 && B.xDeMatrice('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,-80,0,0,1)') === -80 && B.xDeMatrice('none') === 0, 'B3 la position visible se lit dans la matrice calculée (2D et 3D)');
  dit(B.baseReprise(-50, -12) === -38, 'B3b reprise en plein vol : la rangée suit le doigt depuis là où elle EST (−50 vu, 12 px faits ⇒ base −38)');
  dit(B.relache({ x: -250, w: 160, total: 390, franc: true }) === 'franc', 'B4 au-delà de 60 % avec une action franche ⇒ l’action');
  dit(B.relache({ x: -250, w: 160, total: 390, franc: false }) === 'ouvrir', 'B4b sans action franche, un long glisser ouvre seulement');
  dit(B.relache({ x: -230, w: 160, total: 390, franc: true }) !== 'franc', 'B4c en deçà de 60 % : jamais l’action franche');
  dit(B.relache({ x: -20, w: 160, total: 390, v: -0.6 }) === 'ouvrir' && B.relache({ x: -150, w: 160, total: 390, v: 0.6 }) === 'fermer', 'B4d un coup sec ouvre ou referme, quelle que soit la position');
  dit(B.relache({ x: -90, w: 160, total: 390 }) === 'ouvrir' && B.relache({ x: -70, w: 160, total: 390 }) === 'fermer', 'B4e sinon la moitié des actions décide (jamais à moitié)');
  dit(B.relache({ x: -380, w: 160, total: 390, franc: true, annule: true }) === 'fermer', 'B4f un geste annulé par le système (pointercancel) ne déclenche RIEN');
}

function composants() {
  const Rg = sansCommentaires(lire('src/natif/Rangee.jsx')), Ac = sansCommentaires(lire('src/natif/ecrans/AnnoncesCartes.jsx'));
  dit(/from '\.\/balayage\.js'/.test(Rg) && /if \(!departPermis\(e\.clientX, e\.pointerType\)\) return;/.test(Rg), 'B5 Rangée native : le bord d’iOS est réservé (departPermis à l’appui)');
  dit(/const sens = sensGeste\(dx, dy\);/.test(Rg) && !/Math\.abs\(dy\) > Math\.abs\(dx\)/.test(Rg), 'B5b Rangée native : le sens vient de la règle (plus de seuil local)');
  dit(/g\.base = baseReprise\(xVisuel\(refCorps\.current\), dx\);/.test(Rg), 'B5c Rangée native : reprise en plein vol (position visible)');
  dit(/relache\(\{ x: g\.x, w, total, v, franc: !!franc, annule: e\.type === 'pointercancel' \}\)/.test(Rg), 'B5d Rangée native : le relâcher vient de la règle (pointercancel compris)');
  dit(/anime && !mouvementReduit\(\)/.test(Rg), 'B5e Rangée native : mouvement réduit ⇒ posée sans glissement animé');
  dit(/from '\.\.\/balayage\.js'/.test(Ac) && /!departPermis\(e\.clientX, e\.pointerType\)/.test(Ac) && /sensGeste\(dx, dy\)/.test(Ac) && /baseReprise\(xVisuel\(corpsRef\.current\), dx\)/.test(Ac) && /relache\(\{/.test(Ac), 'B5f Annonces (RangeeArticle) : la même règle (bord, sens, reprise, relâcher)');
  dit(/anime && !mouvementReduit\(\)/.test(Ac) && /touchAction: 'pan-y'/.test(Ac), 'B5g Annonces : mouvement réduit respecté, défilement vertical laissé au navigateur (pan-y)');
  dit(/\.n-rangee\[data-n-balayage\] \.n-rangee-corps \{ touch-action: pan-y; \}/.test(lire('src/natif/natif.css')), 'B5h Rangée native : pan-y (le défilement vertical reste natif)');
  // Cible ≥ 44 px : les actions révélées.
  const css = lire('src/natif/natif.css');
  const cible = /\.n-rangee-action\s*\{[^}]*min-width:\s*(\d+)px/.exec(css) || /\.n-rangee-action\s*\{[^}]*min-width:\s*var\(--n-cible\)/.exec(css);
  dit(!!cible && (cible[1] === undefined || Number(cible[1]) >= 44), 'B5i les actions révélées font au moins 44 px de large', cible ? cible[0].slice(0, 120) : 'règle .n-rangee-action introuvable');
}

function franches() {
  const fichiers = [];
  const parcours = (d) => { for (const f of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) parcours(p); else if (/\.jsx?$/.test(f.name)) fichiers.push(p); } };
  parcours('src');
  const inconnues = [], vues = new Set();
  for (const f of fichiers) {
    const t = sansCommentaires(lire(f));
    // Chaque `franc: true` : la clé (`cle: '…'`) la plus proche AVANT lui, dans le même objet (les icônes JSX ont leurs accolades).
    for (const m of t.matchAll(/\bfranc:\s*true\b/g)) {
      const avant = t.slice(Math.max(0, m.index - 700), m.index);
      const cles = [...avant.matchAll(/\bcle:\s*'([\w-]+)'/g)];
      const cle = cles.length ? cles[cles.length - 1][1] : '?';
      vues.add(cle); if (!FRANCHES[cle]) inconnues.push(`${f}: ${cle}`);
    }
  }
  dit(vues.size > 0, 'B6 les actions franches sont trouvées', [...vues].join(', '));
  dit(!inconnues.length, 'B6b chaque action franche est classée (sans risque, annulable ou confirmée)', inconnues.join(' · '));
}

function annonces() {
  const A = sansCommentaires(lire('src/natif/ecrans/Annonces.jsx'));
  dit(/import \{ lienAnnonce \} from '\.\.\/\.\.\/reconnu\/supprimerAncienne\.js';/.test(A) && /const enLigne = \(a\.annonces \|\| \[\]\)\.filter\(\(y\) => y && y\.etat === 'enligne' && y\.site !== 'vestiaire' && lienAnnonce\(y\.id, y\.site\)\);/.test(A), 'B7 « Sur Vinted » : le lien bâti sur l’identifiant, en ligne seulement, jamais Vestiaire');
  dit(/if \(out\.length < 2 && enLigne\.length === 1\)/.test(A), 'B7b un seul site en ligne (sinon lequel ?) et jamais plus de 3 actions au glisser');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) dit(/"bal\.surSite"/.test(lire(`src/i18n/langues/${l}/finitions22.js`)), `B7c texte ${l}`);
}

const MUT = [
  ['bord d’iOS oublié', 'src/natif/balayage.js', 'export const BORD_IOS = 24;', 'export const BORD_IOS = 0;'],
  ['diagonale prise pour un glisser', 'src/natif/balayage.js', 'export const RAPPORT = 1.4;', 'export const RAPPORT = 0.5;'],
  ['reprise qui saute', 'src/natif/balayage.js', 'export const baseReprise = (xVu, dx) => (Number(xVu) || 0) - (Number(dx) || 0);', 'export const baseReprise = () => 0;'],
  ['pointercancel déclenche', 'src/natif/balayage.js', "  if (annule) return 'fermer';\n", ''],
  ['franc trop tôt', 'src/natif/balayage.js', 'export const PART_FRANC = 0.6;', 'export const PART_FRANC = 0.2;'],
  ['Rangée sans bord', 'src/natif/Rangee.jsx', '    if (!departPermis(e.clientX, e.pointerType)) return;\n', ''],
  ['Rangée sans mouvement réduit', 'src/natif/Rangee.jsx', "anime && !mouvementReduit() ? 'transform var(--n-duree) var(--n-courbe)'", "anime ? 'transform var(--n-duree) var(--n-courbe)'"],
  ['Annonces sans pan-y', 'src/natif/ecrans/AnnoncesCartes.jsx', "style={rap ? { touchAction: 'pan-y' } : undefined} ", ''],
  ['action franche non classée', 'src/natif/ecrans/Ventes.jsx', "r.gestes.depose ? { cle: 'depose', libelle: tr('vn.b.depose'), ton: 'neutre', icone: <Icon name=\"check\" size={20}/>, onClick: r.gestes.depose }", "r.gestes.depose ? { cle: 'depose', libelle: tr('vn.b.depose'), ton: 'neutre', icone: <Icon name=\"check\" size={20}/>, onClick: r.gestes.depose, franc: true }"],
  ['lien Vestiaire', 'src/natif/ecrans/Annonces.jsx', " && y.site !== 'vestiaire'", ''],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BAL_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── La règle (src/natif/balayage.js exécuté)'); await regle();
  console.log('── Les composants'); composants();
  console.log('── Réversible ou confirmé'); franches();
  console.log('── Annonces : « Sur Vinted »'); annonces();
  console.log(ko ? `❌ audit-balayage-ios : ${ok} verts, ${ko} rouge(s)` : `✅ audit-balayage-ios : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
