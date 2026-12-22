// ════════════════════════════════════════════════════════════════════════════
//  RÉÉCRIRE LE TITRE À LA REPUBLICATION, PAR L'IA DU NAVIGATEUR (22 déc., concurrents-vinted)
//  EXÉCUTÉ (fausse IA du navigateur) :
//   · la porte : les offres IA comprise (`toutes` 19,99, `illimite` 24,99, `pro`) ; Gratuit, Extension, Solo ⇒ 'offre' ; réponse pas lue ⇒ 'pas-su' ; abonnement pas encore
//     obligatoire (plan null) ⇒ permis, comme avant ;
//   · hors porte, l'IA n'est même pas appelée ; sans IA du navigateur ⇒ rien de proposé (aucun repli, aucune clé) ;
//   · la garde : aucun nombre inventé (taille, prix), la marque gardée, 5 à 80 caractères, pas identique ; titre > 80 ⇒ rien ;
//   · la proposition ne part que GARDÉE : elle devient le réglage « remplacer » (tout l'ancien titre par le nouveau) ;
//   · aucune clé, aucune route serveur, la source de l'IA jamais nommée à l'écran.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'republier', 'reecritureIA.js');
const PORTE = path.join(RACINE, 'src', 'abonnement', 'reecritureOffre.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

async function juger(fIA, fPorte) {
  const M = await import(pathToFileURL(fIA).href + '?t=' + Math.random());
  const P = await import(pathToFileURL(fPorte).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  for (const plan of ['toutes', 'illimite', 'pro']) ok(P.reecritureDansOffre({ ok: true, plan }).ok === true, `${plan} (IA comprise) : refusé`);
  for (const plan of ['gratuit', 'extension', 'solo']) ok(P.reecritureDansOffre({ ok: true, plan }).raison === 'offre', `${plan} : permis`);
  ok(P.reecritureDansOffre(null).raison === 'pas-su' && P.reecritureDansOffre({ ok: false }).raison === 'pas-su', 'réponse pas lue : permis');
  ok(P.reecritureDansOffre({ ok: true, plan: null, obligatoire: true }).raison === 'pas-su', 'obligatoire sans plan : permis');
  ok(P.reecritureDansOffre({ ok: true, plan: null }).ok === true, 'pas encore obligatoire : refusé');
  // Fausse IA : compte ses appels, rend `sortie`.
  const ia = (sortie, etat = 'disponible') => { const j = { appels: 0 }; j.etatModele = async () => { j.appels++; return etat; }; j.ouvrirSession = async () => ({}); j.demanderJSON = async () => ({ ok: true, objet: { titre: sortie } }); j.fermerSession = () => {}; return j; };
  const pro = { ok: true }, titre = 'Nike Air Max 90 taille 42 très bon état';
  let I = ia('Nike Air Max 90 — taille 42, très bon état');
  let r = await M.proposerTitre({ titre, marque: 'Nike', porte: pro, ia: I });
  ok(r.ok && r.titre === 'Nike Air Max 90 — taille 42, très bon état', 'proposition sûre refusée');
  I = ia('x'); r = await M.proposerTitre({ titre, porte: { ok: false, raison: 'offre' }, ia: I });
  ok(!r.ok && r.raison === 'offre' && I.appels === 0, 'hors offre : l’IA est appelée');
  I = ia('Nike Air Max 90 taille 43 très bon état'); r = await M.proposerTitre({ titre, porte: pro, ia: I });
  ok(!r.ok && r.raison === 'garde', 'taille inventée : proposée');
  I = ia('Air Max 90 taille 42 très bon état'); r = await M.proposerTitre({ titre, marque: 'Nike', porte: pro, ia: I });
  ok(!r.ok, 'marque perdue : proposée');
  I = ia('Nike Air Max 90 taille 42 état neuf 60 €'); r = await M.proposerTitre({ titre, porte: pro, ia: I });
  ok(!r.ok, 'prix inventé : proposé');
  I = ia('Nike Air Max 90 taille 42 très bon état'); r = await M.proposerTitre({ titre, porte: pro, ia: I });
  ok(!r.ok, 'titre identique : proposé');
  I = ia('Nike'.repeat(30)); r = await M.proposerTitre({ titre, porte: pro, ia: I });
  ok(!r.ok, 'plus de 80 caractères : proposé');
  I = ia('Nike Air Max 90', 'absente'); r = await M.proposerTitre({ titre, porte: pro, ia: I });
  ok(!r.ok && r.raison === 'absente', 'sans IA du navigateur : quelque chose est proposé');
  I = ia('Court'); r = await M.proposerTitre({ titre: 'N'.repeat(81), porte: pro, ia: I });
  ok(!r.ok, 'titre d’origine > 80 : remplacé en partie');
  const g = M.reglageTitre(titre, 'Nouveau titre');
  ok(g.mode === 'remplacer' && g.chercher === titre && g.valeur === 'Nouveau titre', 'gardé : pas le réglage « remplacer » de tout le titre');
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const ui = lire('src/republier/ReglagesRepub.jsx'), ia = lire('src/republier/reecritureIA.js');
  ok(/onClick=\{\(\) => \{ onGarder\(reglageTitre\(titre, etat\.titre\)\)/.test(ui), 'écran : la proposition part sans être gardée');
  ok(/const porte = reecritureIci\(\);/.test(ui) && /proposerTitre\(\{ titre, porte,/.test(ui), 'écran : la porte de l’offre n’est pas passée');
  ok(!/fetch\(|\/api\/|apiKey|api_key|clé API/i.test(ia), 'réécriture : une route ou une clé');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/concurrents.js`);
    const textes = (t.match(/"rria\.[^"]+":\s*"[^"]*"/g) || []).join(' ');
    ok(textes.includes('rria.aVerifier') && !/gemini|nano|google|chrome ai|built-in/i.test(textes.replace(/essaie Chrome|try Chrome|prueba Chrome|prova Chrome|Versuche Chrome/g, '')), `${l} : la source de l’IA est nommée, ou « à vérifier » manque`);
  }
  return pb;
}

const MUTATIONS = [
  ['porte : solo permis', PORTE, (t) => t.replace("export const PLANS_IA = Object.freeze(['toutes', 'illimite', PLAN_PRO]);", "export const PLANS_IA = Object.freeze(['toutes', 'illimite', PLAN_PRO, 'solo']);")],
  ['porte : illimité refusé', PORTE, (t) => t.replace("export const PLANS_IA = Object.freeze(['toutes', 'illimite', PLAN_PRO]);", "export const PLANS_IA = Object.freeze(['toutes', PLAN_PRO]);")],
  ['porte : toutes refusé', PORTE, (t) => t.replace("export const PLANS_IA = Object.freeze(['toutes', 'illimite', PLAN_PRO]);", "export const PLANS_IA = Object.freeze(['illimite', PLAN_PRO]);")],
  ['porte : pas su permis', PORTE, (t) => t.replace("if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });", "if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: true, raison: null });")],
  ['nombres libres', SRC, (t) => t.replace("if (nombres(t).some((n) => !avant.has(n))) return '';", '')],
  ['marque libre', SRC, (t) => t.replace("if (m && plat(origine).includes(m) && !plat(t).includes(m)) return '';", '')],
  ['hors porte appelée', SRC, (t) => t.replace("if (!porte || porte.ok !== true) return { ok: false, raison: (porte && porte.raison) || 'pas-su' };", '')],
  ['titre long', SRC, (t) => t.replace('origine.length > TITRE_MAX', 'false')],
];

(async () => {
  let pb = [...await juger(SRC, PORTE), ...cablage()];
  if (process.argv.includes('--mutation')) {
    for (const [nom, cible, f] of MUTATIONS) {
      const t0 = fs.readFileSync(cible, 'utf8'), t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const fi = path.join(path.dirname(cible), `.mut-reecriture-${process.pid}.js`);
      fs.writeFileSync(fi, t1);
      const r = await juger(cible === SRC ? fi : SRC, cible === PORTE ? fi : PORTE).catch((e) => [String(e)]);
      fs.rmSync(fi, { force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-reecriture-titre\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-reecriture-titre : offres IA comprise seules, IA du navigateur, rien d’inventé, gardé par lui seulement');
})();
