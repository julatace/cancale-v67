#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-filigrane-visible (30 déc. 2026, lot v18-filigrane) — LE FILIGRANE VISIBLE DES PHOTOS D'ANNONCE
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien : « la possibilité d'ajouter un filigrane sur les photos dans l'extension ». UNE règle (src/filigraneVisible.js),
//  recopiée TELLE QUELLE dans background.js (l'envoi) et vrm-filigrane.js (l'aperçu du panneau) :
//    node scripts/audit-filigrane-visible.cjs --recopie   refabrique les deux copies (esbuild) ;
//    node scripts/audit-filigrane-visible.cjs             juge (rouge si une copie dérive, ou si une règle tombe).
//  Ce qui est jugé :
//   R  la copie = la règle de l'app, à l'octet, dans les DEUX fichiers de l'extension ;
//   N  la règle : éteint par défaut, bornes, logo validé, un compte réglé ne touche pas les autres, aucun hasard (§3) ;
//   D  la place : proportionnelle (la même sur une photo deux fois plus grande), dans la photo, au bon coin ;
//   C  la corrélation « déjà posé » : un motif sur lui-même ⇒ 1, sur du bruit ⇒ ~0 ;
//   E  le VRAI background.js (scripts/_fond-vm.cjs) : la clé est un réglage du panneau (normalisé, relu), lisible par le
//      panneau ; une photo qui part porte le filigrane (le texte est DESSINÉ sur la toile de la photo envoyée, après la
//      géométrie) ; éteint ⇒ la photo part à l'octet près comme avant ; la photo d'origine n'est jamais touchée ;
//      la publication d'une fiche, la republication (page et formulaire) et l'aperçu de l'atelier passent tous par là.
//  Les pixels (rendu réel, détection de « déjà posé », marque invisible encore lue) : scripts/bancs/filigrane-visible.cjs.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const F_REGLE = path.join(R, 'src', 'filigraneVisible.js');
const EXT = path.join(R, 'vinted-sync-extension');
const COPIES = [path.join(EXT, 'background.js'), path.join(EXT, 'vrm-filigrane.js')];
const DEBUT = '// <filigrane-visible-regle>', FIN = '// </filigrane-visible-regle>';

function bloc() {
  const esbuild = require('esbuild');
  const out = esbuild.buildSync({ entryPoints: [F_REGLE], bundle: true, format: 'iife', globalName: '__fvRegle', write: false, platform: 'neutral', target: 'es2020', legalComments: 'none', charset: 'utf8' });
  const code = out.outputFiles[0].text.trim();
  return `${DEBUT} — COPIE de src/filigraneVisible.js (node scripts/audit-filigrane-visible.cjs --recopie). Ne pas modifier ici.\n${code}\nconst FV = __fvRegle;\n${FIN}`;
}
function remplacer(src, b) {
  const a = src.indexOf(DEBUT), z = src.indexOf(FIN);
  if (a < 0 || z < 0) return null;
  return src.slice(0, a) + b + src.slice(z + FIN.length);
}
function actuel(src) { const a = src.indexOf(DEBUT), z = src.indexOf(FIN); return a < 0 || z < 0 ? null : src.slice(a, z + FIN.length); }

if (process.argv.includes('--recopie')) {
  const b = bloc();
  for (const f of COPIES) { const s = fs.readFileSync(f, 'utf8'); const n = remplacer(s, b); if (n === null) { console.log('❌ bloc absent : ' + path.basename(f)); process.exit(1); } fs.writeFileSync(f, n); }
  console.log(`✅ règle du filigrane visible recopiée (${b.length} octets) dans ${COPIES.map((f) => path.basename(f)).join(', ')}`);
  process.exit(0);
}

const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const BG = cheminSource();
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  // ── R : les copies ────────────────────────────────────────────────────────────────────────────────────────────
  const b = bloc();
  for (const f of [BG, COPIES[1]]) {
    const s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    dit(actuel(s) === b, `R ${path.basename(f)} porte la règle de l'app À L'OCTET (sinon : --recopie)`, actuel(s) ? 'dérive' : 'bloc absent');
  }
  // ── N : la règle ─────────────────────────────────────────────────────────────────────────────────────────────
  const brut = sansCommentaires(fs.readFileSync(F_REGLE, 'utf8'));
  dit(!/Math\.random|Date\.now|crypto\.|performance\.now/.test(brut), 'N aucun hasard ni horloge dans la règle : le même filigrane sur chaque photo (CLAUDE.md §3)');
  const ctxR = vm.createContext({}); vm.runInContext(b.replace('const FV = __fvRegle;', 'globalThis.FV = __fvRegle;'), ctxR);
  const FV = ctxR.FV;
  const d0 = FV.fvNormalise(null);
  dit(d0.actif === false && d0.texte === '' && d0.logo === '' && !FV.fvVisible(d0), 'N éteint par défaut, rien à poser');
  dit(!FV.fvVisible({ actif: true, texte: '   ' }) && FV.fvVisible({ actif: true, texte: 'Ma boutique' }) && !FV.fvVisible({ actif: false, texte: 'Ma boutique' }), 'N posé seulement allumé ET avec un texte ou un logo');
  const n1 = FV.fvNormalise({ actif: 'oui', texte: 'x'.repeat(90) + '\n', opacite: 3, taille: 99, position: 'ailleurs', couleur: 'rouge' });
  dit(n1.actif === false && n1.texte.length === FV.FV_TEXTE_MAX && n1.opacite === FV.FV_BORNES.opacite[0] && n1.taille === FV.FV_BORNES.taille[1] && n1.position === 'bas-droite' && n1.couleur === 'blanc', 'N bornes : texte coupé, opacité et taille bornées, place et couleur inconnues ⇒ défaut, « actif » seulement si vrai', n1);
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  dit(FV.fvNormalise({ logo: png }).logo === png && FV.fvNormalise({ logo: 'https://exemple.fr/logo.png' }).logo === '' && FV.fvNormalise({ logo: 'data:image/svg+xml;base64,PHN2Zz4=' }).logo === '' && FV.fvNormalise({ logo: 'data:image/png;base64,' + 'A'.repeat(FV.FV_LOGO_MAX) }).logo === '', 'N logo : une image data: PNG/JPEG/WebP légère, jamais une adresse, un SVG ou un fichier trop lourd');
  const g1 = FV.fvPoser({ comptes: { 222: { actif: true, texte: 'Autre' } } }, '111', { actif: true, texte: 'Moi' }, 5);
  dit(g1 && g1.comptes['222'].texte === 'Autre' && g1.comptes['222'].actif === true && g1.comptes['111'].texte === 'Moi' && FV.fvDe(g1, '111').actif === true && FV.fvDe(g1, '333').actif === false, 'N un réglage PAR COMPTE vendeur : poser celui de 111 laisse 222 tel quel ; un compte jamais réglé est éteint', g1);
  dit(FV.fvPoser({}, '../x', { actif: true }) === null, 'N un identifiant de compte illisible n\'écrit rien');
  // ── D : la place ─────────────────────────────────────────────────────────────────────────────────────────────
  const r = { actif: true, texte: 'Ma boutique', position: 'bas-droite', taille: 10 };
  const a = FV.fvDisposition(800, 1000, r, { texteW100: 500 }), a2 = FV.fvDisposition(1600, 2000, r, { texteW100: 500 });
  dit(a && a2 && Math.abs(a2.x - 2 * a.x) <= 2 && Math.abs(a2.y - 2 * a.y) <= 2 && Math.abs(a2.w - 2 * a.w) <= 2, 'D proportionnel : deux fois plus grande, la photo a le filigrane deux fois plus grand, au même endroit', { a, a2 });
  const dedans = (d, W, H) => d && d.x >= 0 && d.y >= 0 && d.x + d.w <= W + 0.5 && d.y + d.h <= H + 0.5;
  const coins = FV.FV_POSITIONS.map((p) => [p, FV.fvDisposition(800, 1000, { ...r, position: p }, { texteW100: 500, logoW: 100, logoH: 50 })]);
  dit(coins.every(([, d]) => dedans(d, 800, 1000)), 'D chaque place reste dans la photo (logo et texte compris)', coins);
  const P = Object.fromEntries(coins);
  dit(P['haut-gauche'].x < 100 && P['haut-gauche'].y < 100 && P['bas-droite'].x + P['bas-droite'].w > 700 && P['bas-droite'].y + P['bas-droite'].h > 900 && Math.abs(P.centre.x + P.centre.w / 2 - 400) < 2 && Math.abs(P.centre.y + P.centre.h / 2 - 500) < 2, 'D chaque place au bon endroit (coins, centre)');
  const long = FV.fvDisposition(400, 400, { ...r, taille: 30 }, { texteW100: 2000 });
  dit(dedans(long, 400, 400), 'D un texte trop long pour la photo est réduit, jamais coupé hors du cadre', long);
  // ── C : la corrélation ───────────────────────────────────────────────────────────────────────────────────────
  const N = 40 * 20, m = new Uint8ClampedArray(N * 4), bruit = new Uint8ClampedArray(N * 4);
  let s = 7; const alea = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < N; i++) { const v = (i % 40 > 10 && i % 40 < 20) ? 230 : 110; m.set([v, v, v, 255], i * 4); const z = 60 + alea() * 120; bruit.set([z, z, z, 255], i * 4); }
  dit(FV.fvCorrelation(m, m) > 0.99 && Math.abs(FV.fvCorrelation(bruit, m)) < 0.2 && FV.FV_SEUIL_DEJA > 0.3 && FV.FV_SEUIL_DEJA < 0.9, 'C le motif sur lui-même ⇒ 1 ; sur du bruit ⇒ près de 0 (seuil entre les deux)');

  // ── E : le vrai background.js ────────────────────────────────────────────────────────────────────────────────
  const src = fs.readFileSync(BG, "utf8"), srcSc = src;   // (les motifs cherchés sont du code précis ; le retrait des commentaires abîmait les chaînes)
  const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
  const UID = '111';
  // Une fausse toile qui note chaque geste ; le fichier produit porte ses gestes (deux rendus égaux ⇔ mêmes gestes).
  function toile(C) {
    C.createImageBitmap = async (bl) => ({ width: 800, height: 1000, src: bl && bl.arrayBuffer ? Buffer.from(await bl.arrayBuffer()).toString('utf8').slice(0, 24) : 'logo', close() {} });
    C.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; this.ops = []; }
      getContext() { const ops = this.ops, W = this.width, H = this.height; let f = 'none';
        return { set fillStyle(v) { ops.push('fs:' + v); }, fillRect(...a) { ops.push('fr:' + a); }, get filter() { return f; }, set filter(v) { f = v; ops.push('f:' + v); },
          translate(...a) { ops.push('t:' + a); }, rotate(a) { ops.push('r:' + a); }, scale(...a) { ops.push('s:' + a); }, drawImage(im, ...a) { ops.push('di:' + (im && im.src) + ':' + a.length); },
          setTransform() { ops.push('st'); }, save() { ops.push('sv'); }, restore() { ops.push('rs'); }, beginPath() {}, rect() {}, clip() { ops.push('clip'); },
          set font(v) { ops.push('font:' + v.split(' ')[1]); }, measureText(t) { return { width: String(t).length * 55 }; }, fillText(t, x, y) { ops.push('TEXTE:' + t + '@' + Math.round(x) + ',' + Math.round(y)); },
          set globalAlpha(v) { ops.push('ga:' + v); }, set shadowColor(v) {}, set shadowBlur(v) {}, set shadowOffsetX(v) {}, set shadowOffsetY(v) {}, set textBaseline(v) {}, set textAlign(v) {},
          set imageSmoothingEnabled(v) {}, set imageSmoothingQuality(v) {}, clearRect() {},
          getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(Math.max(1, w * h) * 4).fill(128), width: w, height: h }; }, putImageData() { ops.push('pid'); }, createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; } }; }
      async convertToBlob(o) { return new Blob([`${this.width}x${this.height}|` + this.ops.join(';')], { type: o.type }); } };
  }
  const regle = (actif) => ({ v: 1, comptes: { [UID]: { actif, texte: 'Ma boutique', position: 'bas-droite', opacite: 70, taille: 10, couleur: 'blanc' } } });
  const fondAvec = (reglage) => {
    const lignes = { vrm_reglages_auto: { v: 1, at: 1, par: 'app', cles: reglage ? { vrm_filigrane_visible: reglage } : {} } };
    const f = faireFond({ src: BG, connecte: UID, lignes, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete' }] });
    toile(f.ctx); return f;
  };
  dit(/const REGLAGES_AUTO_CLES = \[[^\]]*'vrm_filigrane_visible'/.test(srcSc) && /const CLES_AUTOMATISMES_SERVEUR = \[[^\]]*'vrm_filigrane_visible'/.test(srcSc), 'E la clé est un réglage du panneau (ligne vrm_reglages_auto) et part par le serveur pour le Gratuit');
  { const cles = fs.readFileSync(path.join(R, 'api', '_lib', 'automatismes-cles.js'), 'utf8'); dit(/CLES_LIGNE = Object\.freeze\(\[[^\]]*'vrm_filigrane_visible'/.test(cles), 'E le serveur range la clé dans la ligne de l\'extension (api/_lib/automatismes-cles.js CLES_LIGNE)'); }
  {
    const f = fondAvec(null), C = f.ctx;
    const n = C.reglageAutoNormalise('vrm_filigrane_visible', { uid: UID, reglage: { actif: true, texte: 'Ma boutique', opacite: 500 } }, { comptes: { 222: { actif: true, texte: 'B' } } }, false, 9);
    dit(n && n.ok && n.valeur.comptes[UID].actif === true && n.valeur.comptes[UID].opacite === 100 && n.valeur.comptes['222'].texte === 'B', 'E le fond normalise par LA règle (bornée) et garde les autres comptes, sans confirmation (présentation seulement)', n);
    const nk = C.reglageAutoNormalise('vrm_filigrane_visible', { uid: UID, reglage: { actif: true, logo: 'https://x.fr/l.png' } }, null, false, 9);
    const nu = C.reglageAutoNormalise('vrm_filigrane_visible', { uid: 'abc', reglage: { actif: true, texte: 'x' } }, null, false, 9);
    dit(nk && nk.ok === false && nu && nu.ok === false, 'E un logo qui n\'est pas une image légère, ou un compte illisible : refusé, rien n\'est écrit', { nk, nu });
    const w = await f.envoyer({ from: 'vrm-badge', action: 'reglageAuto', cle: 'vrm_filigrane_visible', valeur: { uid: UID, reglage: { actif: true, texte: 'Ma boutique' } } }, ONGLET);
    const l = await f.envoyer({ from: 'vrm-badge', action: 'filigraneVisibleLire' }, ONGLET);
    dit(w && w.ok === true && w.relu === true && l && l.ok === true && l.uid === UID && l.reglage.actif === true && l.reglage.texte === 'Ma boutique', 'E écrit depuis le panneau (comparer-et-échanger), relu, puis relu par le panneau pour le compte de l\'onglet', { w, l });
  }
  // La photo qui part.
  const jpeg = () => new Blob(['ORIGINAL-JPEG'], { type: 'image/jpeg' });
  {
    const f = fondAvec(regle(false)), C = f.ctx;
    const fv = await C.filigranePour(UID);
    const o = jpeg(); const sortie = await C.photoPourEnvoi(o, C.reglagesPhotoSurs(null), null, 0, fv);
    dit(fv === null && sortie === o, 'E éteint : la photo part TELLE QUELLE (le même fichier, aucun réencodage)', { fv, meme: sortie === o });
  }
  {
    const f = fondAvec(regle(true)), C = f.ctx;
    const fv = await C.filigranePour(UID);
    dit(fv && fv.r && fv.r.texte === 'Ma boutique', 'E allumé : le filigrane du compte est préparé une fois pour la série', fv && fv.r);
    const o = jpeg(); const avant = await o.text();
    const neutre = await (await C.photoPourEnvoi(o, C.reglagesPhotoSurs(null), null, 0, fv)).text();
    dit(/TEXTE:Ma boutique@/.test(neutre) && /^800x1000\|/.test(neutre) && (await o.text()) === avant, 'E photo sans réglage : réencodée AVEC le texte dessiné ; l\'original reste intact', neutre.slice(0, 200));
    const tourne = await (await C.photoPourEnvoi(jpeg(), C.reglagesPhotoSurs({ rot: 5, cadre: true }), null, 0, fv)).text();
    const iT = tourne.indexOf('TEXTE:'), iClip = tourne.indexOf('clip'), iRs = tourne.lastIndexOf('rs', iT);
    dit(iT > 0 && iClip > 0 && iRs > iClip && iT > iRs, 'E avec rotation et cadre : le filigrane est posé APRÈS la géométrie, hors de la découpe du cadre (droit, au bon coin)', tourne.slice(0, 300));
    const ret = await (await C.photoPourEnvoi(jpeg(), null, [{ quart: 1 }], 0, fv)).text().catch((e) => 'ERREUR ' + e.message);
    dit(/TEXTE:Ma boutique@/.test(ret), 'E la retouche par photo (5.740) le porte aussi', String(ret).slice(0, 160));
    const deux = [await (await C.photoPourEnvoi(jpeg(), C.reglagesPhotoSurs(null), null, 0, fv)).text(), await (await C.photoPourEnvoi(jpeg(), C.reglagesPhotoSurs(null), null, 3, fv)).text()];
    dit(deux[0] === deux[1], 'E deux photos d\'une annonce : exactement les mêmes gestes (aucune variation, §3)');
    dit(f.j.diags.includes('filigrane_visible_pose'), 'E le geste est compté (filigrane_visible_pose)', f.j.diags.slice(-6));
  }
  {
    // Lecture ratée : le dernier réglage lu dans CE navigateur, jamais une photo sans filigrane en silence.
    const f = fondAvec(regle(true)), C = f.ctx;
    await C.filigranePour(UID);
    C.lireMain = async () => null;
    const fv2 = await C.filigranePour(UID);
    dit(fv2 && fv2.r.texte === 'Ma boutique' && f.j.diags.includes('filigrane_visible_pas_lu'), 'E réglage pas relu : le dernier réglage lu ici sert (et c\'est compté)', fv2 && fv2.r);
  }
  // Chaque chemin d'envoi passe le filigrane.
  dit(/const fv = await filigranePour\(uid\), refusF = refusFiligrane\(fv\);[^\n]*\n  if \(refusF\) return fin\(refusF\);[\s\S]{0,13000}photoPourEnvoi\(blob, reglages, c\.retouches, i, fv\)/.test(srcSc), 'E republication par la page : filigranePour(uid) puis chaque photo avec fv');
  dit(/signePhotos\(JSON\.stringify\(\[urls\.slice\(0, 20\), reglages \|\| null, c\.retouches \|\| null, fv \|\| null\]\)\)/.test(srcSc) && /for \(let i = longues\.length; i < n; i\+\+\)/.test(srcSc) && /\{ signe: signePh, temp, longues, produites, at/.test(srcSc), 'E2 photos reprises après une coupure : même filigrane dans la signature, jamais repassées, leur empreinte gardée');
  dit(/photosPourFormulaire\(urls, second, reglages, \{ uid, src: id, n: num \}, c\.retouches \|\| null, fv\)/.test(srcSc) && /photoPourEnvoi\(blob, reglages, retouches, i, fv\)/.test(srcSc), 'E republication par le formulaire : idem');
  dit(/const fv = await filigranePour\(uid, f\.filigrane\), refusF = refusFiligrane\(fv\);\n  if \(refusF\) return refusF;[\s\S]{0,16000}photosFicheFormulaire\(photos, [^\n]*, fv\)/.test(srcSc) && /photoReglee\(blob, reglagesPhotoSurs\(null\), fv\)/.test(srcSc), 'E publication d\'une fiche : idem');
  dit(/atelierApercuPhoto\(msg, sender\)/.test(srcSc) && /photoReglee\(blob, reglages, fv\)/.test(srcSc), 'E l\'aperçu de l\'atelier montre le filigrane (ce qui part)');
  dit(/"vrm-filigrane\.js"/.test((/const FICHIERS_PANNEAU = \[[^\]]*\]/.exec(src) || [''])[0]), 'E le panneau charge vrm-filigrane.js (liste <fichiers-panneau>)');
  { const badge = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'); dit(/parSec6\('filigrane', /.test(badge) && /parSous === 'filigrane' && filigraneVue9\(\)\) filigraneVue9\(\)\.lier\(R\)/.test(badge), 'E Paramètres → Ce compte → Filigrane des photos (rangée, page, gestes branchés)'); }
  console.log(`\n${ko ? '❌' : '✅'} audit-filigrane-visible : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit planté : ' + (e && e.stack || e)); process.exit(1); });
