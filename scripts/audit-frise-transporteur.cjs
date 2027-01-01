#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA FRISE D'UN COLIS À DEUX TÉMOINS (2 déc., lot frise-transporteur)
//  (node scripts/audit-frise-transporteur.cjs [--racine <arbre>] [--prouve])
//  Exécute src/achatsKops.js (`friseSuivi`, `sourcesDeFrise`, `arriveeDeFrise`) et api/_lib/transporteurs.js
//  (`ligneApresEssai`, `cleTransp`) sur des données INVENTÉES aux formes MESURÉES (dépôt public : aucun vrai n°) :
//    X1 le même moment dit par Vinted (`etapes` { at, code, t }) et par le transporteur (`evenements` { at, code, libelle,
//       lieu, cp }) n'est montré qu'UNE fois : l'événement du transporteur, marqué des deux sources ;
//    X2 au même instant exact (Chronopost : 35/35 mesurés) et à moins d'une minute (Mondial Relay date à la minute) ;
//    X3 les paires se font UNE à UNE : un événement du transporteur n'absorbe jamais deux étapes Vinted ;
//    X4 aucun événement du transporteur n'est retiré ; deux moments à plus d'une minute restent deux ;
//    X5 l'arrivée au point se lit sur le code de l'une OU l'autre source (Chronopost « AB » ⇔ available_for_pickup) ;
//    X6 « Pourquoi ? » compte les témoins par la même frise (`sourcesDeFrise`) ;
//    I1 IDENTITÉ : la ligne du transporteur lue pour un achat est celle de SON n° (`transpMap.get(normaliserSuivi(su))`,
//       `transp_{transporteur}_{n°}`), jamais un titre ; sans n°, aucune ligne du transporteur n'est lue ;
//    P1 « PAS SU » : la lecture de la frise ne fait que lire (aucune écriture) et rend null quand les deux lectures ratent ;
//       côté serveur, une lecture ratée chez le transporteur ne change ni l'état ni les événements ;
//    R1 « RETIRÉ RESTE RETIRÉ » : une lecture plus pauvre après « retiré » garde l'état et ses événements ;
//    U1 la fenêtre « Suivi du colis » dit d'où viennent les étapes (Vinted, transporteur) et, sans n°, pourquoi.
//  `--racine` : la preuve sur l'arbre d'AVANT (§6.1) ; `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };

const MUTATIONS = {
  'pas-de-fusion': { 'src/achatsKops.js': [['if (d < FRISE_MEME_MOMENT_MS) paires.push({ i, j, d });', 'if (d < 0) paires.push({ i, j, d });']] },
  'fenetre-large': { 'src/achatsKops.js': [['export const FRISE_MEME_MOMENT_MS = 60000;', 'export const FRISE_MEME_MOMENT_MS = 6 * 3600000;']] },
  'pas-une-a-une': { 'src/achatsKops.js': [['if (vPris.has(p.i) || tPris.has(p.j)) continue;', 'if (vPris.has(p.i)) continue;']] },
  'garde-vinted': { 'src/achatsKops.js': [["const out = [...T, ...V.filter((_, i) => !vPris.has(i))];", "const out = [...T.filter((_, j) => !tPris.has(j)), ...V];"]] },
  'codes-perdus': { 'src/achatsKops.js': [['codes: [...new Set([...t.codes, ...v.codes])]', 'codes: t.codes']] },
  'sources-perdues': { 'src/achatsKops.js': [["sources: ['transporteur', 'vinted'], vinted:", "sources: ['transporteur'], vinted:"]] },
  'retire-redescend': { 'api/_lib/transporteurs.js': [["if (res === 'ok' && finalEtat(a) && !finalEtat(lu)) { out.essais = 0; out.fini = finiApres(out); return out; }", '']] },
  'identite-titre': { 'src/ecrans/Comptabilite.jsx': [["transpId: trLigne && trLigne.id ? String(trLigne.id) : ''", "transpId: (trLigne && trLigne.id ? String(trLigne.id) : '') || (titre ? 'transp_vinted_' + String(titre).toUpperCase().replace(/[^A-Z0-9]/g, '') : '')"]] },
  'pourquoi-muet': { 'src/natif/ecrans/AchatsSuivi.jsx': [["<Pourquoi attrs={{ 'data-ak-pourquoi': 'sources'", "<Pourquoi attrs={{ 'data-ak-pourquoi-x': 'sources'"]] },
};

const MODULES = ['src/achatsKops.js', 'api/_lib/retrait-colis.js', 'api/_lib/entites-html.js', 'api/_lib/limite-envoi.js'];
const appliquer = (mut, f, t) => { for (const [a, b] of (mut[f] || [])) { if (!t.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 70)); t = t.split(a).join(b); } return t; };
async function charger(mut = {}) {
  // L'app : src/achatsKops.js et ses deux règles serveur, copiés (mutations appliquées).
  const tA = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-frise-transp-app-'));
  for (const f of MODULES) { fs.mkdirSync(path.dirname(path.join(tA, f)), { recursive: true }); fs.writeFileSync(path.join(tA, f), appliquer(mut, f, lire(f))); }
  fs.writeFileSync(path.join(tA, 'package.json'), '{"type":"module"}');
  // Le serveur : api/_lib entier copié (transporteurs.js importe ses voisins), `src` relié à l'arbre jugé.
  const tS = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-frise-transp-srv-'));
  fs.mkdirSync(path.join(tS, 'api', '_lib'), { recursive: true });
  const lib = path.join(RACINE, 'api', '_lib');
  for (const f of fs.existsSync(lib) ? fs.readdirSync(lib) : []) if (f.endsWith('.js')) fs.writeFileSync(path.join(tS, 'api', '_lib', f), appliquer(mut, 'api/_lib/' + f, lire('api/_lib/' + f)));
  try { fs.symlinkSync(path.join(RACINE, 'src'), path.join(tS, 'src'), 'dir'); } catch (_) {}
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tS, 'node_modules'), 'dir'); } catch (_) {}
  fs.writeFileSync(path.join(tS, 'package.json'), '{"type":"module"}');
  let k = null, t = null;
  try { k = await import(pathToFileURL(path.join(tA, 'src', 'achatsKops.js')).href); } catch (_) {}
  try { t = await import(pathToFileURL(path.join(tS, 'api', '_lib', 'transporteurs.js')).href); } catch (e) { if (process.env.DEBUG_AUDIT) console.error(e); }
  return { k, t };
}
const avecMut = (mut, f) => { let s = lire(f); for (const [a, b] of (mut[f] || [])) { if (!s.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 70)); s = s.split(a).join(b); } return s; };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// Le corps d'une fonction fléchée `const nom = async (…) => { … };` (accolades équilibrées).
function corps(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return '';
  const a = src.indexOf('{', src.indexOf('=>', i)); if (a < 0) return '';
  let n = 0;
  for (let j = a; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(a, j + 1); } }
  return '';
}

// Formes MESURÉES (base de production, lecture seule, 2 déc.) — valeurs INVENTÉES.
const V_CHRONO = [
  { at: '2026-11-20T08:12:31.000Z', code: 'shipment_created', t: 'Bordereau créé' },
  { at: '2026-11-20T17:40:05.000Z', code: 'shipped', t: 'Colis déposé' },
  { at: '2026-11-21T06:02:44.000Z', code: 'in_depot', t: 'En cours de traitement' },
  { at: '2026-11-22T09:15:00.000Z', code: 'available_for_pickup', t: 'Disponible au point relais' },
];
const T_CHRONO = [
  { at: '2026-11-20T08:12:31.000Z', code: 'DC', libelle: 'Envoi en cours de préparation', lieu: '', cp: '' },
  { at: '2026-11-20T17:40:05.000Z', code: 'DB', libelle: 'Colis déposé dans un point', lieu: 'POINT INVENTÉ', cp: '99001' },
  { at: '2026-11-21T06:02:44.000Z', code: 'SC', libelle: 'Tri effectué dans l’agence', lieu: 'AGENCE INVENTÉE', cp: '99002' },
  { at: '2026-11-21T07:30:00.000Z', code: 'TS', libelle: 'En cours d’acheminement', lieu: '', cp: '' },
  { at: '2026-11-22T09:15:00.000Z', code: 'AB', libelle: 'Colis disponible dans votre point', lieu: 'TABAC INVENTÉ', cp: '99003' },
];
// Mondial Relay : le transporteur date à la MINUTE (« hh:mm »), Vinted à la seconde ; codes du transporteur vides.
const V_MR = [
  { at: '2026-11-25T10:00:41.000Z', code: 'in_depot', t: 'Au centre de tri' },
  { at: '2026-11-25T10:00:52.000Z', code: 'left_depot', t: 'A quitté le centre de tri' },
  { at: '2026-11-26T14:31:09.000Z', code: 'available_for_pickup', t: 'Disponible' },
];
const T_MR = [
  { at: '2026-11-25T10:00:00.000Z', code: '', libelle: 'Colis en cours de tri', lieu: 'HUB INVENTÉ 99004', cp: '99004' },
  { at: '2026-11-26T14:31:00.000Z', code: '', libelle: 'Colis disponible au Point Relais', lieu: 'RELAIS INVENTÉ 99005', cp: '99005' },
];

async function controles(mut = {}) {
  const res = []; const dit = (ok, quoi) => res.push({ ok: !!ok, quoi });
  const { k, t } = await charger(mut);
  const essai = (quoi, f) => { try { dit(f(), quoi); } catch (e) { dit(false, quoi + ' (' + String(e && e.message || e).slice(0, 90) + ')'); } };
  const a = (x) => x;
  essai('X1 le même moment des deux témoins n’est montré qu’une fois, celui du transporteur, marqué des deux sources', () => {
    const f = k.friseSuivi({ vinted: V_CHRONO, transporteur: T_CHRONO });
    const dispo = f.find((e) => e.ms === Date.parse('2026-11-22T09:15:00.000Z'));
    return f.length === 5 && dispo && dispo.source === 'transporteur' && dispo.lieu.includes('TABAC') && a(dispo.sources).join() === 'transporteur,vinted'
      && f.filter((e) => e.ms === Date.parse('2026-11-20T17:40:05.000Z')).length === 1;
  });
  essai('X2 à moins d’une minute (Mondial Relay date à la minute) : une étape Vinted rejoint l’événement du transporteur', () => {
    const f = k.friseSuivi({ vinted: V_MR, transporteur: T_MR });
    const dispo = f.filter((e) => Math.abs(e.ms - Date.parse('2026-11-26T14:31:00.000Z')) < 60000);
    return dispo.length === 1 && dispo[0].source === 'transporteur' && dispo[0].sources.includes('vinted');
  });
  essai('X3 une à une : deux étapes Vinted dans la même minute ⇒ une seule rejoint l’événement du transporteur, l’autre reste', () => {
    const f = k.friseSuivi({ vinted: V_MR, transporteur: T_MR });
    const minute = f.filter((e) => e.ms >= Date.parse('2026-11-25T10:00:00.000Z') && e.ms < Date.parse('2026-11-25T10:01:00.000Z'));
    return minute.length === 2 && minute.filter((e) => e.source === 'transporteur').length === 1 && minute.filter((e) => e.source === 'vinted').length === 1
      && minute.find((e) => e.source === 'transporteur').vinted.code === 'in_depot';   // la plus proche (41 s) d'abord
  });
  essai('X4 aucun événement du transporteur n’est retiré ; à plus d’une minute, deux moments restent deux', () => {
    const f = k.friseSuivi({ vinted: [{ at: '2026-11-21T07:31:30.000Z', code: 'in_transit', t: 'En transit' }], transporteur: T_CHRONO });
    return f.filter((e) => e.source === 'transporteur').length === T_CHRONO.length && f.length === T_CHRONO.length + 1
      && k.friseSuivi({ vinted: V_CHRONO, transporteur: [] }).length === V_CHRONO.length && k.friseSuivi({ vinted: [], transporteur: T_MR }).length === T_MR.length;
  });
  essai('X4 l’ordre reste du plus récent au plus ancien', () => { const f = k.friseSuivi({ vinted: V_MR, transporteur: T_MR }); return f.every((e, i) => i === 0 || f[i - 1].ms >= e.ms); });
  essai('X5 l’arrivée au point se lit sur le code de l’une ou l’autre source (Chronopost « AB », Mondial Relay sans code)', () => {
    const c = k.arriveeDeFrise(k.friseSuivi({ vinted: V_CHRONO, transporteur: T_CHRONO }));
    const m = k.arriveeDeFrise(k.friseSuivi({ vinted: V_MR, transporteur: T_MR }));
    return c === Date.parse('2026-11-22T09:15:00.000Z') && m === Date.parse('2026-11-26T14:31:00.000Z');
  });
  essai('X6 les témoins se comptent sur la frise montrée', () => {
    const s = k.sourcesDeFrise(k.friseSuivi({ vinted: V_CHRONO, transporteur: T_CHRONO }));
    const s2 = k.sourcesDeFrise(k.friseSuivi({ vinted: [], transporteur: T_MR }));
    return s.vinted === 4 && s.transporteur === 5 && s.communs === 4 && s2.vinted === 0 && s2.transporteur === 2 && s2.communs === 0;
  });
  // ── Identité et lecture (l'écran, lu sans commentaires) ──
  const compta = sansCommentaires(avecMut(mut, 'src/ecrans/Comptabilite.jsx'));
  const lf = corps(compta, 'const lireFriseA = async');
  essai('I1 la ligne du transporteur d’un achat est celle de SON n° de suivi (jamais un titre) ; sans n°, aucune', () =>
    /const trLigne = su && transpMap && typeof transpMap\.get === 'function' \? \(transpMap\.get\(normaliserSuivi\(su\)\) \|\| null\) : null;/.test(compta)
    && /transpId: trLigne && trLigne\.id \? String\(trLigne\.id\) : '',/.test(compta)
    && /\/\^transp_\[a-z\]\+_\[A-Z0-9\]\+\$\/\.test\(String\(l\.transpId \|\| ''\)\)/.test(lf) && /tid \? lireTout\(`id=eq\.\$\{tid\}/.test(lf));
  essai('I1 la clé d’une ligne du transporteur est `transp_{transporteur}_{n° normalisé}`', () => t && t.cleTransp('mondialrelay', ' 9900 0001 ') === 'transp_mondialrelay_99000001');
  essai('P1 la frise ne fait que LIRE et rend null quand les deux lectures ratent', () => lf.length > 0 && !/upsert|withOwner|modifierDonnee|modifierCas|method:\s*'(?:POST|PATCH|DELETE)'/.test(lf) && /if \(v == null && t == null\) return null;/.test(lf));
  essai('P1 serveur : une lecture ratée chez le transporteur ne change ni l’état ni les événements', () => {
    const avant = { suivi: '99000001', carrier: 'mondialrelay', etat: 'en_route', evenements: T_MR.slice(0, 1), lu: '2026-11-25T11:00:00.000Z', essais: 0 };
    const apres = t.ligneApresEssai(avant, { res: 'passu' }, { carrier: 'mondialrelay', suivi: '99000001', maintenant: Date.parse('2026-11-27T09:00:00Z') });
    return apres.etat === 'en_route' && JSON.stringify(apres.evenements) === JSON.stringify(avant.evenements) && apres.essaiRes === 'passu';
  });
  essai('R1 retiré reste retiré : une lecture plus pauvre ne fait pas redescendre l’état ni n’efface les événements', () => {
    const avant = { suivi: '99000001', carrier: 'mondialrelay', etat: 'retire', etatAt: '2026-11-27T10:00:00.000Z', evenements: T_MR, lu: '2026-11-27T11:00:00.000Z', essais: 0 };
    const pauvre = { res: 'ok', etat: 'disponible', detail: null, etatAt: '2026-11-26T14:31:00.000Z', libelle: 'Colis disponible', evenements: T_MR.slice(0, 1) };
    const apres = t.ligneApresEssai(avant, pauvre, { carrier: 'mondialrelay', suivi: '99000001', maintenant: Date.parse('2026-11-28T09:00:00Z') });
    return apres.etat === 'retire' && apres.evenements.length === T_MR.length;
  });
  // ── La fenêtre ──
  const fen = sansCommentaires(avecMut(mut, 'src/natif/ecrans/AchatsSuivi.jsx'));
  const fr = lire('src/i18n/langues/fr/achatsKops.js');
  essai('U1 la fenêtre dit d’où viennent les étapes (Vinted, transporteur) avec la date de chaque lecture, et pourquoi sans n°', () =>
    /sourcesDeFrise\(evs\)/.test(fen) && /<Pourquoi attrs=\{\{ 'data-ak-pourquoi': 'sources'/.test(fen) && /data-ak-ev-sources=/.test(fen)
    && /'ak\.frise\.sansNumero'/.test(fen) && ['ak.frise.sources.les2', 'ak.frise.sources.transporteur', 'ak.frise.sources.vinted', 'ak.frise.sources.communs', 'ak.frise.sansNumero'].every((c) => fr.includes(`"${c}"`))
    && /\{v\}/.test(fr) && /\{t\}/.test(fr));
  return res;
}

(async () => {
  if (args.includes('--prouve')) {
    let rate = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      let r; try { r = await controles(m); } catch (e) { console.log(`❌ mutation « ${nom} » : ${e.message}`); rate++; continue; }
      const rouge = r.some((x) => !x.ok);
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
      if (!rouge) rate++;
    }
    console.log(rate ? `\n❌ ${rate} mutation(s) pas vue(s)` : `\n✅ --prouve : ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations rouges`);
    process.exit(rate ? 1 : 0);
  }
  const r = await controles();
  for (const x of r) console.log(`${x.ok ? '✅' : '❌'} ${x.quoi}`);
  const ko = r.filter((x) => !x.ok).length;
  console.log(`\n${ko ? '❌' : '✅'} audit-frise-transporteur : ${r.length - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
