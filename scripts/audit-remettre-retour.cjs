// ════════════════════════════════════════════════════════════════════════════
//  « REMETTRE EN VENTE » UN RETOUR, EN UN TOUCHER (22 déc., concurrents-vinted — extension 5.770, `remettreretour`)
//  1. src/retourRemiseVente.js EXÉCUTÉ : Vinted seulement, annonce d'origine PAR IDENTITÉ (id numérique), compte lu, N° repris
//     sauf N° d'archive (013 : jamais redonné), rien de deviné.
//  2. L'extension : la commande `remettre` est confirmée (ADIST_CONFIRMER), son id validé, exécutée par `commandeRemettreRetour`
//     (recreerVinted en `dupliquer` : l'annonce vendue jamais supprimée).
//  3. L'app : la porte `remettre` (capacité remettreretour 5.770) ; Retours pose le geste UN TOUCHER seulement quand la porte
//     l'ouvre, après SA confirmation (askConfirm) ; sinon l'accompagnement d'avant ; textes en 5 langues.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'retourRemiseVente.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

async function juger(f) {
  const { planRemiseRetour: P } = await import(pathToFileURL(f).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  let r = P({ plateforme: 'vinted', item: '4567890', uid: '12', num: '42' });
  ok(r.ok && r.item === '4567890' && r.uid === '12' && r.num === '42', 'cas simple');
  ok(P({ plateforme: 'vinted', item: '4567890', uid: '12', num: 'B42', archive: true }).num === '', 'N° d’archive redonné');
  ok(P({ plateforme: 'leboncoin', item: '4567890', uid: '12' }).ok === false, 'un autre site passe');
  ok(P({ plateforme: 'vinted', item: 'Nike Air Max', uid: '12' }).ok === false, 'une annonce sans identifiant passe (titre ?)');
  ok(P({ plateforme: 'vinted', item: '', uid: '12' }).ok === false, 'sans annonce : passe');
  ok(P({ plateforme: 'vinted', item: '4567890', uid: '' }).ok === false, 'sans compte : passe');
  ok(P({ plateforme: 'vinted', item: '4567890', uid: '12', remis: false }).ok === false, 'pas remis en stock : passe');
  ok(P({ plateforme: 'vinted', item: '4567890', uid: '12', num: '' }).num === '', 'N° inventé');
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const bg = lire('vinted-sync-extension/background.js');
  ok(/const ADIST_CONFIRMER = \[[^\]]*'remettre'/.test(bg), 'extension : remettre n’exige pas la confirmation');
  ok(/remettre: \['vinted'\]/.test(bg) && /if \(geste === 'remettre'\) \{[\s\S]{0,160}\/\^\\d\{4,15\}\$\/\.test\(id\)/.test(bg), 'extension : l’id de remettre n’est pas validé');
  ok(/c\.geste === 'remettre'\) return distSens\(await executerCommande\(commandeRemettreRetour\(/.test(bg), 'extension : remettre n’est pas exécuté par commandeRemettreRetour');
  const pa = lire('src/agir/peutAgir.js');
  ok(/remettre: \{ cap: 'remettreretour', dist: 'remettre', distCap: 'remettreretour' \}/.test(pa), 'porte : remettre absente');
  ok(/remettreretour:\s*'5\.770\.0'/.test(lire('src/App.jsx')), 'App : la capacité remettreretour n’est pas déclarée à la 5.770');
  const c = lire('src/ecrans/Comptabilite.jsx');
  ok(/agirMaintenantC\('vinted', j\.uid, 'remettre', 'file'\)\.ok \? j : null/.test(c), 'Retours : le toucher n’est pas jugé par la porte');
  ok(/const ok = await askConfirm\(\{ title: j\.num \? tr\('rrv\.titreNum'/.test(c) && /if \(!ok\) return;\s*const r = await envoyerGesteC\(\{ site: 'vinted', compte: j\.uid, geste: 'remettre'/.test(c), 'Retours : la commande part sans SA confirmation');
  ok(/if \(!j\) \{ remettreRetourEnLigne\(l\); return; \}/.test(c), 'Retours : sans extension, l’accompagnement d’avant n’est plus là');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/concurrents.js`); for (const k of ['rrv.bouton', 'rrv.titre', 'rrv.desc', 'rrv.envoye']) ok(t.includes(`"${k}"`), `${l} : ${k} absente`); }
  return pb;
}

const MUTATIONS = [
  ['archive redonnée', (t) => t.replace('num: n && !archive ? n.slice(0, 12) :', 'num: n ? n.slice(0, 12) :')],
  ['autre site', (t) => t.replace("if (plateforme !== 'vinted') return { ok: false, raison: 'site' };", '')],
  ['id libre', (t) => t.replace("if (!/^\\d{4,15}$/.test(id)) return { ok: false, raison: 'sans-annonce' };", "if (!id) return { ok: false, raison: 'sans-annonce' };")],
  ['pas remis', (t) => t.replace("if (!remis) return { ok: false, raison: 'pas-remis' };", '')],
];

(async () => {
  let pb = [...await juger(SRC), ...cablage()];
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rrv-')), fi = path.join(d, 'retourRemiseVente.js');
      fs.writeFileSync(fi, t1);
      const r = await juger(fi).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-remettre-retour\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-remettre-retour : un toucher confirmé, par identité, depuis le coffre, l’annonce vendue jamais supprimée');
})();
