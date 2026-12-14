#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « PUBLIER AUSSI SUR… » (FILE PARTAGÉE) : UNE TÂCHE COUPÉE PENDANT LE DÉPÔT (14 déc., audit des automatismes)
//
//  La tâche de `vrm_aussi_file` passe « en cours » AVANT le dépôt ; seule la MÊME exécution du worker y écrivait l'issue.
//  Mesuré sur origin/main du 14 déc. : worker tué pendant le dépôt ⇒ la tâche restait « en cours » À VIE — l'app disait
//  « en cours » et `faDemande` refusait toute nouvelle demande pour ce site et ce N° (« deja ») ; et `aussiInterrompus` ne
//  tournait même pas quand aucune autre tâche n'attendait (`return { rien: true }` avant lui).
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs), un worker NEUF sur ce qu'un worker mort a laissé :
//   C1  dépôt Leboncoin orphelin, AVANT « Publier », aucune autre tâche en attente ⇒ la tâche passe « arrêtée » et une
//       nouvelle demande est ACCEPTÉE ;
//   C2  la publication était notée (`envol`) ⇒ « pas su » (jamais « arrêtée » : VRM ne reclique jamais) ;
//   C3  tâche Vinted dont le lot de dépôt s'est arrêté « à vérifier » ⇒ « pas su » ;
//   C4  aucune trace ici : jeune (5 min) ⇒ rien ne change (un autre Chrome la mène peut-être) ; vieille (2 h) ⇒ « pas su » ;
//   C5  le dépôt que CE worker mène ⇒ rien ne change ;
//   C6  stockage illisible ⇒ rien n'est écrit (une lecture ratée n'écrit rien) ;
//   C7  aucun dépôt n'est relancé (aucun appel à `publierUnAussi` / `deroulerAussi`).
//  `--src <background.js>` : une autre copie (rouge attendu sur origin/main) ; `--mutation nom` ; `--prouve`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
let BG = cheminSource();
const MUTATIONS = {
  // Le balayage n'est plus appelé.
  'sans-balayage': ['  const closes = await faClorePerdues(ligne);\n', '  const closes = 0;\n'],
  // Une tâche sans trace ici n'est jamais close (le filet tombe).
  'sans-filet': ['} else if (maintenant - maj > FA_PERDUE_MS) {', '} else if (false) {'],
  // Le dépôt mené par CE worker est clos quand même.
  'tue-le-vivant': ["if (_aussiIci.has(id) || x.etat !== 'fini') continue;", "if (x.etat !== 'fini' && x.etat !== 'en-cours') continue;"],
  // Une tâche jeune sans trace ici est close tout de suite (un autre Chrome la mène peut-être).
  'filet-sans-age': ['} else if (maintenant - maj > FA_PERDUE_MS) {', '} else if (true) {'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); if (a) return a.slice(11); const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge (le contrôle ne la voit pas)'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8');
  if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  BG = path.join(os.tmpdir(), `bg-aussi-coupee-${argMut}-${process.pid}.js`);
  fs.writeFileSync(BG, s.split(M[0]).join(M[1]));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 600) : '')); } };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const T0 = Date.now();

(async () => {
  const FA = await import('file://' + path.join(R, 'src/enAttente/fileAussi.js'));
  const tache = (site, num, maj) => ({ site, brouillon: 'eabc12345', numero: num, compte: '', reponses: {}, pct: 0, etat: 'en-cours', at: maj - 1000, maj });
  // Un fond neuf : la ligne partagée et le stockage local laissés par un worker mort.
  const monter = ({ jobs, store = {} }) => {
    const F = faireFond({ src: BG, connecte: '111', lignes: { vrm_aussi_file: { v: 1, rev: 3, jobs }, main: { vrm_fiches_neuves: {}, vinted_annonce_numeros: {} } }, store,
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
    F.ctx.relaisSessionOwner = async () => 'owner-banc';
    F.appels = [];
    F.ctx.publierUnAussi = async () => { F.appels.push('publierUnAussi'); return { etat: 'publiee', id: '1' }; };
    F.ctx.depotTick = async () => { F.appels.push('depotTick'); return { etat: 'rien' }; };
    return F;
  };
  const etat = (F, cle) => { const l = F.lignes.vrm_aussi_file; const d = l && l.data ? l.data : l; return d && d.jobs && d.jobs[cle]; };
  const localOrphelin = (cle, at, siteEtat, envol) => ({
    vrmAussiJobs: { 'aussi-mort': { uid: 'owner-banc', at, maj: at + 30000, etat: 'en-cours', sites: ['leboncoin'], file: cle, stop: false, articles: [
      { id: 'eabc12345', numero: '217', titre: 'Nike Air Force 1', sites: { leboncoin: { etat: siteEtat, compte: 'c1', etapes: {}, envoi: {}, attendu: {} } } }] } },
    vrmAussiFaits: envol ? { 'leboncoin:217': { etat: 'envol', at: at + 40000 } } : {},
  });

  console.log('C1 — dépôt Leboncoin orphelin avant « Publier », aucune autre tâche en attente');
  {
    const cle = 'leboncoin:217', maj = T0 - 240000;
    const F = monter({ jobs: { [cle]: tache('leboncoin', '217', maj) }, store: localOrphelin(cle, maj + 500, 'en-cours', false) });
    const r = await F.ctx.aussiFileTick('banc');
    const e = etat(F, cle);
    dit(e && e.etat === 'arrete', 'la tâche partagée n’est plus « en cours » : arrêtée (rien n’est publié)', JSON.stringify({ r, e }));
    const d = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12345', numero: '217' }, { jobs: { [cle]: e } }, Date.now(), cleNum);
    dit(d && d.ok === true, 'une nouvelle demande pour ce site et ce N° est ACCEPTÉE', JSON.stringify(d));
    dit(!F.appels.length, 'C7 rien n’est relancé', JSON.stringify(F.appels));
  }
  console.log('C2 — la publication était notée (envol)');
  {
    const cle = 'leboncoin:217', maj = T0 - 240000;
    const F = monter({ jobs: { [cle]: tache('leboncoin', '217', maj) }, store: localOrphelin(cle, maj + 500, 'en-cours', true) });
    await F.ctx.aussiFileTick('banc');
    const e = etat(F, cle);
    dit(e && e.etat === 'pas-su', '« pas su » (jamais « arrêtée » : elle est peut-être en ligne)', JSON.stringify(e));
    dit(!F.appels.length, 'C7 rien n’est relancé', JSON.stringify(F.appels));
  }
  console.log('C3 — tâche Vinted, lot de dépôt arrêté « à vérifier »');
  {
    const cle = 'vinted:217', maj = T0 - 240000;
    const store = { vrmDepotLot: { v: 1, uid: '111', ids: ['eabc12345'], i: 0, mode: 'publier', etat: 'arretee', lanceLe: maj + 500, aussi: cle,
      fiches: { eabc12345: { etape: 'incertain', raison: 'interrompu pendant le dépôt : regarde tes brouillons Vinted avant de relancer cette fiche' } } } };
    const F = monter({ jobs: { [cle]: tache('vinted', '217', maj) }, store });
    await F.ctx.aussiFileTick('banc');
    const e = etat(F, cle);
    dit(e && e.etat === 'pas-su', '« pas su » (le brouillon est peut-être chez Vinted)', JSON.stringify(e));
    dit(!F.appels.length, 'C7 rien n’est relancé', JSON.stringify(F.appels));
  }
  console.log('C4 — aucune trace ici');
  {
    const cle = 'vestiaire:217';
    const F = monter({ jobs: { [cle]: tache('vestiaire', '217', T0 - 5 * 60000) } });
    await F.ctx.aussiFileTick('banc');
    dit(etat(F, cle).etat === 'en-cours', 'jeune (5 min) : rien ne change (un autre Chrome la mène peut-être)', JSON.stringify(etat(F, cle)));
    const F2 = monter({ jobs: { [cle]: tache('vestiaire', '217', T0 - 2 * 3600e3) } });
    await F2.ctx.aussiFileTick('banc');
    dit(etat(F2, cle).etat === 'pas-su', 'vieille (2 h) : « pas su », regarde tes annonces', JSON.stringify(etat(F2, cle)));
    dit(!F2.appels.length, 'C7 rien n’est relancé', JSON.stringify(F2.appels));
  }
  console.log('C5 — le dépôt que CE worker mène');
  {
    const cle = 'leboncoin:217', maj = T0 - 240000;
    const F = monter({ jobs: { [cle]: tache('leboncoin', '217', maj) }, store: localOrphelin(cle, maj + 500, 'en-cours', false) });
    let vivant = false;
    try { vivant = !!vm.runInContext("typeof _aussiIci !== 'undefined' && (_aussiIci.add('aussi-mort'), true)", F.ctx); } catch (_) { vivant = false; }
    await F.ctx.aussiFileTick('banc');
    dit(vivant && etat(F, cle).etat === 'en-cours', 'reste « en cours »', JSON.stringify({ vivant, e: etat(F, cle) }));
  }
  console.log('C6 — stockage illisible');
  {
    const cle = 'vestiaire:217';
    const F = monter({ jobs: { [cle]: tache('vestiaire', '217', T0 - 2 * 3600e3) } });
    F.ctx.aussiLire = async () => null;
    await F.ctx.aussiFileTick('banc');
    dit(etat(F, cle).etat === 'en-cours', 'rien n’est écrit', JSON.stringify(etat(F, cle)));
  }
  console.log(`\n${ko ? '❌' : '✅'} file « publier aussi », tâche coupée : ${ok} bon(s), ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
