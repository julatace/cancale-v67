// ════════════════════════════════════════════════════════════════════════════
//  SUPPRIMER PLUSIEURS ANNONCES VINTED, SUR SON CHOIX (22 déc., concurrents-vinted)
//  src/agir/supprimerMasse.js EXÉCUTÉ avec une fausse file :
//   · sans SA confirmation : rien ne part ;
//   · UNE commande à la fois : la suivante ne part qu'après l'issue de la précédente (jamais deux en vol) ;
//   · arrêt au premier signal du compte (vérification, plafond, incertain, onglet absent, porte fermée) : le reste n'est pas envoyé ;
//   · une raison propre à une annonce (déjà fermée, brouillon, introuvable) la saute et continue ;
//   · au plus 10 par série, par identité (compte + id numérique), sans doublon ;
//  et le câblage : `envoyerSerie` refuse toujours la suppression (GESTES_JAMAIS_EN_SERIE), l'écran demande la confirmation
//  `danger` + `irreversible` AVANT le premier envoi, chaque annonce par la porte de la file.
//   · OUVERTE sur SA décision du 22 déc. (« Oui jusqu'à 10 », citée à côté du drapeau et dans CLAUDE.md §3) ; drapeau éteint ⇒ rien ne part ;
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'agir', 'supprimerMasse.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

// Le module est jugé OUVERT (copie, drapeau à vrai) : la règle de la série ; le vrai fichier doit, lui, rester FERMÉ.
const ouvrir = (t) => t.replace('export const SUPPRESSION_SERIE_OUVERTE = false;', 'export const SUPPRESSION_SERIE_OUVERTE = true;');
async function juger(f) {
  const d0 = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-o-')), fo = path.join(d0, 'supprimerMasse.js');
  fs.writeFileSync(fo, ouvrir(fs.readFileSync(f, 'utf8')));
  const M = await import(pathToFileURL(fo).href + '?t=' + Math.random());
  fs.rmSync(d0, { recursive: true, force: true });
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const cibles = (n) => Array.from({ length: n }, (_, i) => ({ compte: '77', id: String(10000 + i) }));
  // Une fausse file : `issues[i]` dit l'issue de la i-ème commande ; compte les commandes en vol.
  const file = (issues) => {
    const j = { envoyees: 0, enVol: 0, maxVol: 0 };
    j.envoyer = async () => { j.envoyees++; j.enVol++; j.maxVol = Math.max(j.maxVol, j.enVol); return { ok: true, id: 'c' + j.envoyees }; };
    j.attendre = async (id) => { await new Promise((r) => setTimeout(r, 2)); j.enVol--; return issues[Number(id.slice(1)) - 1] || { etat: 'fait' }; };
    return j;
  };
  let F = file([]);
  let b = await M.supprimerEnMasse({ cibles: cibles(3), confirme: false, envoyer: F.envoyer, attendre: F.attendre });
  ok(F.envoyees === 0 && b.arret === 'confirmation', 'sans SA confirmation, une commande part');
  F = file([]);
  b = await M.supprimerEnMasse({ cibles: cibles(4), confirme: true, envoyer: F.envoyer, attendre: F.attendre });
  ok(b.faites === 4 && F.envoyees === 4, 'série simple : pas 4 faites');
  ok(F.maxVol === 1, 'deux commandes en vol en même temps');
  for (const code of ['verification', 'plafond', 'vinted-absent', 'vinted-autre', 'prudence']) {
    F = file([{ etat: 'fait' }, { etat: 'refuse', code }]);
    b = await M.supprimerEnMasse({ cibles: cibles(5), confirme: true, envoyer: F.envoyer, attendre: F.attendre });
    ok(F.envoyees === 2 && b.arret === code && b.nonEnvoyees === 3, `« ${code} » : la série continue`);
  }
  F = file([{ etat: 'incertain', code: 'incertain' }]);
  b = await M.supprimerEnMasse({ cibles: cibles(3), confirme: true, envoyer: F.envoyer, attendre: F.attendre });
  ok(F.envoyees === 1 && b.arret, 'issue pas sûre : la série continue');
  F = file([{ etat: 'refuse', code: 'fermee' }, { etat: 'refuse', code: 'brouillon' }]);
  b = await M.supprimerEnMasse({ cibles: cibles(3), confirme: true, envoyer: F.envoyer, attendre: F.attendre });
  ok(F.envoyees === 3 && b.sautees === 2 && b.faites === 1 && !b.arret, 'raison propre à une annonce : la série s’arrête');
  let n = 0;
  b = await M.supprimerEnMasse({ cibles: cibles(3), confirme: true, envoyer: async () => { n++; return { ok: false, raison: 'porte' }; }, attendre: async () => ({ etat: 'fait' }) });
  ok(n === 1 && b.arret === 'porte', 'porte fermée : la série continue');
  const c = M.ciblesSuppression([...cibles(14), { compte: '77', id: '10000' }, { compte: '77', id: 'Nike Air' }, { compte: '', id: '123456' }]);
  ok(c.cibles.length === 10 && c.enTrop === 4 && c.ecartees === 2, 'sélection : pas 10 au plus par identité');
  ok(M.SUPPRESSION_MAX === 10, 'plafond de série changé');
  return pb;
}

// (22 déc., décision de Julien « Oui jusqu'à 10 ») Le vrai fichier est OUVERT ; une copie au drapeau éteint ne laisse rien partir.
const fermer = (t) => t.replace('export const SUPPRESSION_SERIE_OUVERTE = true;', 'export const SUPPRESSION_SERIE_OUVERTE = false;');
async function drapeau(f) {
  const pb = [];
  const M = await import(pathToFileURL(f).href + '?f=' + Math.random());
  if (M.SUPPRESSION_SERIE_OUVERTE !== true) pb.push('la suppression en série est fermée malgré SA décision (« Oui jusqu’à 10 »)');
  if (!/« Oui jusqu'à 10 »/.test(fs.readFileSync(f, 'utf8'))) pb.push('la décision n’est pas citée mot pour mot à côté du drapeau');
  if (M.SUPPRESSION_MAX !== 10) pb.push('le plafond n’est plus 10');
  const d0 = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-f-')), ff = path.join(d0, 'supprimerMasse.js');
  fs.writeFileSync(ff, fermer(fs.readFileSync(f, 'utf8')));
  const F = await import(pathToFileURL(ff).href + '?f=' + Math.random());
  fs.rmSync(d0, { recursive: true, force: true });
  let n = 0;
  const b = await F.supprimerEnMasse({ cibles: [{ compte: '77', id: '10001' }], confirme: true, envoyer: async () => { n++; return { ok: true, id: 'c1' }; }, attendre: async () => ({ etat: 'fait' }) });
  if (n || b.arret !== 'fermee') pb.push('drapeau éteint : une commande part quand même');
  const cm = fs.readFileSync(path.join(RACINE, 'CLAUDE.md'), 'utf8');
  if (!cm.includes("22 déc. (« Oui jusqu'à 10 ») : une confirmation peut couvrir jusqu'à 10 annonces cochées par lui, exécutées une par une, arrêt au premier signal ; jamais sans son clic")) pb.push('CLAUDE.md §3 ne porte pas la décision mot pour mot');
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  ok(/\.\.\.\(SUPPRESSION_SERIE_OUVERTE \? \[\{ cle: 'supprimer'/.test(lire('src/ecrans/AnnoncesEgalite.jsx')), 'écran : l’action « Supprimer » visible sans le drapeau');
  const e = sansCommentaires(lire('src/ecrans/AnnoncesEgalite.jsx'));
  const iC = e.indexOf('const oui = await askConfirm({ title: tr(\'sm.titre\''), iE = e.indexOf('const b = await supprimerEnMasse(');
  ok(iC > 0 && iE > iC && /danger: true, irreversible: true/.test(e.slice(iC, iE)) && /if \(!oui\) return;/.test(e.slice(iC, iE)), 'écran : la série part sans confirmation irréversible');
  ok(/agirMaintenant\('vinted', c\.compte, 'supprimer', 'file'\)\.ok/.test(e), 'écran : une annonce part sans la porte de la file');
  ok(/if \(k === 'supprimer'\) \{ if \(SUPPRESSION_SERIE_OUVERTE\) supprimerPlusieurs\(choisis\); return; \}/.test(e), 'écran : l’action n’ouvre pas la série confirmée');
  ok(!/envoyerSerie\('supprimer'/.test(e), 'écran : la suppression passe par envoyerSerie');
  ok(/GESTES_JAMAIS_EN_SERIE = Object\.freeze\(\['supprimer'\]\)/.test(lire('src/agir/issueSerie.js')), 'envoyerSerie ne refuse plus la suppression');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/concurrents.js`); for (const k of ['sm.action', 'sm.titre', 'sm.desc', 'sm.arret']) ok(t.includes(`"${k}"`), `${l} : ${k} absente`); }
  return pb;
}

const MUTATIONS = [
  ['drapeau éteint', (t) => fermer(t), 'drapeau'],
  ['drapeau sans effet', (t) => t.replace("  if (!SUPPRESSION_SERIE_OUVERTE) { bilan.arret = 'fermee'; bilan.nonEnvoyees = bilan.total; return bilan; }\n", ''), 'drapeau'],
  ['plafond 20', (t) => t.replace('export const SUPPRESSION_MAX = 10;', 'export const SUPPRESSION_MAX = 20;'), 'drapeau'],
  ['sans confirmation', (t) => t.replace("if (confirme !== true) { bilan.arret = 'confirmation'; bilan.nonEnvoyees = bilan.total; return bilan; }", '')],
  ['tout continue', (t) => t.replace("else if (issue.etat === 'refuse' && CODES_ANNONCE.includes(String(issue.code || ''))) bilan.sautees++;", "else if (issue.etat !== 'fait') bilan.sautees++;")],
  ['en parallèle', (t) => t.replace("const r = await Promise.resolve(envoyer(cible)).catch(() => null);", "const r = await Promise.resolve(envoyer(cible)).catch(() => null); if (cibles[i + 1]) envoyer(cibles[i + 1]);")],
  ['plafond levé', (t) => t.replace('export const SUPPRESSION_MAX = 10;', 'export const SUPPRESSION_MAX = 50;')],
  ['id libre', (t) => t.replace("!/^\\d{4,15}$/.test(id)", '!id')],
];

(async () => {
  let pb = [...await juger(SRC), ...await drapeau(SRC), ...cablage()];
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f, quoi] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-')), fi = path.join(d, 'supprimerMasse.js');
      fs.writeFileSync(fi, t1);
      const r = await (quoi === 'drapeau' ? drapeau(fi) : juger(fi)).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-supprimer-masse\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-supprimer-masse : SA confirmation, une à une, arrêt au premier signal du compte, 10 au plus');
})();
