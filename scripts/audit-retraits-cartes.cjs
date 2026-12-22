#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « CARTES À RETIRER » (22 déc., capture de Julien : deux colis Chronopost sous « Point Chronopost », « <la ville> c'est la ville,
//  donc ça doit mettre la ville et le point relais »). Il EXÉCUTE les vraies règles :
//    L · src/relaisColis.js `lieuCompleteParTransporteur` — l'e-mail qui ne nomme que le RÉSEAU (« DPD Pickup ») ou que l'ADRESSE
//        (forme Vinted « <lieu-dit>, <VILLE>, <CP> ») prend le commerce du transporteur du MÊME n° ; rien ne se contredit, sinon rien ;
//    E · src/colis/enteteRetrait.js `enteteDuPoint` — « Ville · Commerce », jamais le réseau ni un repli, « — » + `manque` ;
//    S · api/email-inbound.js `parseCarrierEmail` — « DPD Pickup » sous l'en-tête n'est pas rangé comme lieu ; le commerce lu
//        dessous (« NOM | rue | CP Ville ») l'est.
//  Données INVENTÉES (dépôt public). `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
//  §6.1 : lancé depuis l'arbre d'avant (AUDIT_RACINE=<arbre>), il est rouge.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
// node_modules : celui de l'arbre, sinon le premier au-dessus (un worktree n'a pas le sien).
const NM = (() => { let d = path.join(__dirname, '..'); for (;;) { const n = path.join(d, 'node_modules'); if (fs.existsSync(n)) return n; const p = path.dirname(d); if (p === d) return n; d = p; } })();

const MUTATIONS = {
  'sans-nom-ignore': ['src/relaisColis.js', '  { const n = nommeQuandSansNom(base, tr); if (n) return n; }\n', ''],
  'cp-ignore': ['src/relaisColis.js', "  if (cps.length > 1 || (cps.length && trCp && cps[0] !== trCp)) return null;", '  if (cps.length > 1) return null;'],
  'ville-ignoree': ['src/relaisColis.js', '  if (villeE && trVille && normNomRelais(villeE) !== normNomRelais(trVille)) return null;', ''],
  'reseau-commerce': ['src/colis/enteteRetrait.js', '  if (commerce && nomDeReseau(commerce)) commerce = \'\';', ''],
  'repli-commerce': ['src/colis/enteteRetrait.js', "let commerce = p && !p.nomRepli ? ", 'let commerce = p ? '],
  // (les deux gardes du serveur ensemble : l'une suffit, c'est voulu)
  'serveur-reseau': ['api/email-inbound.js', '{ const l = lieuSousEnTete(txt); if (l && !lieuGenerique(l)) lieu = l; }', '{ const l = lieuSousEnTete(txt); if (l) lieu = l; }',
    '    if (lieu && lieuGenerique(lieu)) lieu = null;', ''],
};
if (process.argv.includes('--prouve')) {
  let ko = 0;
  for (const [nom, [f, de, vers, de2, vers2]] of Object.entries(MUTATIONS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-rc-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(R, d), path.join(tmp, d), { recursive: true, filter: (s) => !/node_modules/.test(s) });
    try { fs.symlinkSync(NM, path.join(tmp, 'node_modules')); } catch (_) {}
    fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(R, 'package.json')));
    const p = path.join(tmp, f); const t = fs.readFileSync(p, 'utf8');
    if (!t.includes(de)) { console.log(`❌ mutation ${nom} : ancre absente`); ko++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    let m = t.replace(de, vers); if (de2) { if (!m.includes(de2)) { console.log(`❌ mutation ${nom} : 2e ancre absente`); ko++; } m = m.replace(de2, vers2); }
    fs.writeFileSync(p, m);
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: tmp }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} : ${rouge ? 'rouge' : 'reste VERTE'}`);
    if (!rouge) ko++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n--prouve : ${Object.keys(MUTATIONS).length - ko}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(ko ? 1 : 0);
}

const importer = (p) => import('file://' + path.join(R, p));
let ok = 0, ko = 0;
const dit = (quoi, v, d = '') => { if (v) ok++; else ko++; console.log(`${v ? '✅' : '❌'} ${quoi}${!v && d ? ' — ' + d : ''}`); };
const essaie = async (quoi, f) => { try { await f(); } catch (e) { dit(quoi, false, String(e && e.message || e).slice(0, 300)); } };

(async () => {
  const TR = { etat: 'disponible', carrier: 'chronopost', lieuNom: 'EPICERIE FICTIVE ACCUEIL', lieuCp: '35999', lieuVille: 'VILLEBANC', lieuRue: '' };
  await essaie('L', async () => {
    const { lieuCompleteParTransporteur: L } = await importer('src/relaisColis.js');
    const a = L({ lieuNom: 'Dpd Pickup', lieuAdresse: '' }, TR);
    dit('L1 e-mail « DPD Pickup » (le réseau) : le commerce et la ville viennent du transporteur du même n°', a.lieuNom === 'Epicerie Fictive Accueil' && /35999 Villebanc/.test(a.lieuAdresse), JSON.stringify(a));
    const b = L({ lieuNom: '', lieuAdresse: '' }, TR);
    dit('L2 e-mail sans lieu : le commerce du transporteur du même n°', b.lieuNom === 'Epicerie Fictive Accueil', JSON.stringify(b));
    const c = L({ lieuNom: 'La Basse Fictive', lieuAdresse: 'Villebanc, 35999' }, { ...TR, lieuNom: 'CONSIGNE ESSAI VILLEBANC' });
    dit('L3 forme Vinted « <lieu-dit>, <VILLE>, <CP> » : le commerce du transporteur, le lieu-dit devient l’adresse', c.lieuNom === 'Consigne Essai Villebanc' && /^La Basse Fictive, 35999 Villebanc$/.test(c.lieuAdresse), JSON.stringify(c));
    const d = L({ lieuNom: 'La Basse Fictive', lieuAdresse: 'Autreville, 35999' }, { ...TR, lieuNom: 'CONSIGNE ESSAI VILLEBANC' });
    dit('L4 une autre ville : rien n’est choisi', d.lieuNom === 'La Basse Fictive', JSON.stringify(d));
    const e = L({ lieuNom: 'Dpd Pickup', lieuAdresse: '35998 Villebanc' }, TR);
    dit('L5 un autre code postal : rien n’est choisi', e.lieuNom === 'Dpd Pickup', JSON.stringify(e));
    const f = L({ lieuNom: 'Tabac Fictif', lieuAdresse: '35999 Villebanc' }, TR);
    dit('L6 un vrai nom lu dans l’e-mail reste le nom', f.lieuNom === 'Tabac Fictif', JSON.stringify(f));
    const g = L({ lieuNom: 'Dpd Pickup', lieuAdresse: '' }, { ...TR, lieuCp: '', lieuVille: '' });
    dit('L7 le transporteur sans code postal ni ville : rien (pas un endroit)', g.lieuNom === 'Dpd Pickup', JSON.stringify(g));
  });
  await essaie('E', async () => {
    const { enteteDuPoint: E } = await importer('src/colis/enteteRetrait.js');
    const a = E({ p: { nom: 'Epicerie Fictive Accueil', ville: 'VILLEBANC' } });
    dit('E1 commerce + ville : « Villebanc · Epicerie Fictive Accueil »', a.texte === 'Villebanc · Epicerie Fictive Accueil' && !a.manque, JSON.stringify(a));
    const b = E({ p: { nom: 'Point Chronopost · Villebanc', nomRepli: true, nomLu: "Parc d'activité Fictif", ville: 'Villebanc' } });
    dit('E2 ville seule (le nom lu était une rue) : « Villebanc · — », manque le commerce', b.texte === 'Villebanc · —' && b.manque === 'commerce', JSON.stringify(b));
    const c = E({ inconnu: true, p: null });
    dit('E3 rien lu : « — · — », manque tout', c.texte === '— · —' && c.manque === 'tout', JSON.stringify(c));
    const d = E({ p: { nom: 'Point Vinted Go', ville: 'Villebanc' } });
    dit('E4 le RÉSEAU n’est jamais un commerce (« Point Vinted Go »)', d.commerce === '' && d.manque === 'commerce', JSON.stringify(d));
    const e = E({ p: { nom: 'Consigne Pickup Epicerie Villebanc', ville: 'Villebanc' } });
    dit('E5 la ville au bout du nom ne s’écrit pas deux fois', e.texte === 'Villebanc · Consigne Pickup Epicerie', JSON.stringify(e));
    const f = E({ p: { nom: 'Tabac Fictif', ville: '' } });
    dit('E6 commerce seul : « — · Tabac Fictif », manque la ville', f.texte === '— · Tabac Fictif' && f.manque === 'ville', JSON.stringify(f));
  });
  await essaie('S', async () => {
    const { parseCarrierEmail } = await importer('api/email-inbound.js');
    const texte = ['Bonjour,', '', 'Votre colis VINTED est arrivé en relais Pickup.', '', 'Relais Pickup', 'DPD Pickup', '', 'Colis n° 09999999999901', '', 'EPICERIE FICTIVE ACCUEIL', 'RUE DES ESSAIS', '35999 VILLEBANC', '', 'Horaires : du lundi au samedi'].join('\n');
    const t = parseCarrierEmail({ from: 'noreply@chronopost.fr', subject: 'Votre colis VINTED est arrivé en relais Pickup', text: texte, html: '' }, 'chronopost', '2026-12-20T10:00:00.000Z');
    dit('S1 « DPD Pickup » sous l’en-tête n’est pas le lieu rangé', !!t && t.lieu !== 'DPD Pickup', JSON.stringify(t && t.lieu));
    dit('S2 le commerce écrit dessous est le lieu rangé (« NOM | rue | CP Ville »)', !!t && /^EPICERIE FICTIVE ACCUEIL, RUE DES ESSAIS, 35999 VILLEBANC$/i.test(String(t.lieu || '')), JSON.stringify(t && { lieu: t.lieu, extrait: t.extraitLieu }));
  });
  console.log(`\naudit-retraits-cartes : ${ok} OK / ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
