#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REVENIR À LA VERSION D'AVANT — CE QUI ARRIVE AUX DONNÉES LOCALES (23 déc., idée 4)
//
//  « Revenir à la X » (Administration) fait remplacer le dossier de l'extension par le zip GARDÉ de X
//  (`public/versions/`). Même dossier ⇒ même identifiant ⇒ `chrome.storage.local` est GARDÉ. Ce banc
//  le joue avec les VRAIS `background.js` (scripts/_fond-vm.cjs) :
//    D1  la version d'aujourd'hui démarre sur des réglages de vendeur et écrit les siens ;
//    D2  la version gardée la plus ancienne démarre SUR LE MÊME stockage sans lever d'erreur ;
//    D3  elle ne perd aucun réglage du vendeur (session, cadence, chemins, plafond) ;
//    D4  elle n'efface aucune clé qu'elle ne connaît pas (elles reviennent servir à la remontée) ;
//    D5  aucune clé commune aux deux n'a changé de TYPE entre la descente et la remontée ;
//    D6  la version d'aujourd'hui redémarre ensuite sur ce stockage, réglages intacts.
//  Rapporte les clés que seule la nouvelle connaît (ignorées par l'ancienne).
//  `--prouve` : l'ancienne version qui viderait le stockage en démarrant ⇒ D3/D4 rouges.
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
const NOUVEAU = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const INDEX = path.join(RACINE, 'public', 'versions', 'index.json');
const PROUVE = process.argv.includes('--prouve');

let ko = 0;
const dit = (ok, nom, detail) => { if (!ok) ko++; console.log(`${ok ? 'OK ' : 'KO '} ${nom}${!ok && detail ? ' — ' + detail : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const type = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

// Le zip gardé le plus ancien, dézippé dans un dossier jetable.
function ancienBackground() {
  const idx = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  const vs = (idx.versions || []).slice().sort((a, b) => a.version.localeCompare(b.version, 'en', { numeric: true }));
  if (vs.length < 2) return null;
  const v = vs[0];
  const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-retour-'));
  execFileSync('unzip', ['-qo', path.join(RACINE, 'public', 'versions', v.fichier), '-d', dos]);
  const bg = path.join(dos, 'VRM-extension', 'background.js');
  return { version: v.version, bg, dos };
}

// Les réglages d'un vendeur (inventés), tels que les versions récentes les rangent.
const REGLAGES = {
  vrmSession: { access_token: 'jeton-banc', refresh_token: 'renouv-banc', user_id: 'uid-banc', expires_at: Math.floor(Date.now() / 1000) + 3600 },
  vinted_cadence: { '111': { favorisH: 12, actionsH: 40, jour: 200, pauseMin: 30, pauseMax: 70 } },
  vrmRepubChemin: 'formulaire', vrmFavorisChemin: 'interface', vrmModifChemin: 'interface',
  vrmCommeBleam: { methode: 'formulaire', favoris: false },
  vrm_cle_inconnue_future: { forme: 'une clé que seule une version future connaît', n: 3 },
};

async function demarrer(src, store) {
  let erreur = null;
  try {
    const f = faireFond({ src, store });
    await attendre(400);
    return { f, erreur };
  } catch (e) { erreur = e; return { f: null, erreur }; }
}

(async () => {
  const anc = ancienBackground();
  if (!anc) { dit(false, 'une version plus ancienne est gardée dans public/versions/', 'moins de deux versions'); process.exit(1); }
  const nouvV = (/CODE_VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync(NOUVEAU, 'utf8')) || [])[1];
  console.log(`retour ${nouvV} → ${anc.version} sur le même chrome.storage.local`);

  const store = JSON.parse(JSON.stringify(REGLAGES));
  store.__commeBleamDefaut = 1; store.__favorisRequetes = 1; store.__repubRequetes = 1; store.__modifRequetes = 1;   // garder les réglages tels quels
  const d1 = await demarrer(NOUVEAU, store);
  dit(!d1.erreur, `D1 la ${nouvV} démarre sur les réglages du vendeur`, d1.erreur && String(d1.erreur.message || d1.erreur));
  const apresNouveau = JSON.parse(JSON.stringify(store));

  Object.assign(store, { __commeBleamDefaut: 1, __favorisRequetes: 1, __repubRequetes: 1, __modifRequetes: 1 });
  const d2 = await demarrer(anc.bg, store);
  // --prouve : l'ancienne version vide le stockage en démarrant (ce qu'un retour ne doit jamais faire).
  if (PROUVE) for (const k of Object.keys(store)) delete store[k];
  dit(!d2.erreur, `D2 la ${anc.version} démarre sur ce stockage sans erreur`, d2.erreur && String(d2.erreur.message || d2.erreur));
  const apresAncien = JSON.parse(JSON.stringify(store));

  const garde = (s) => ['vrmSession', 'vinted_cadence', 'vrmRepubChemin', 'vrmFavorisChemin', 'vrmModifChemin'].filter((k) => JSON.stringify(s[k]) !== JSON.stringify(REGLAGES[k]));
  const perdus = garde(apresAncien);
  dit(perdus.length === 0, `D3 la ${anc.version} garde les réglages du vendeur (session, cadence, chemins)`, 'changés : ' + perdus.join(', '));

  const effaces = Object.keys(apresNouveau).filter((k) => !(k in apresAncien));
  dit(effaces.length === 0, `D4 la ${anc.version} n'efface aucune clé (${Object.keys(apresNouveau).length} avant)`, 'effacées : ' + effaces.slice(0, 12).join(', '));
  dit('vrm_cle_inconnue_future' in apresAncien, 'D4 une clé inconnue de l\'ancienne reste là pour la remontée');

  const d3 = await demarrer(NOUVEAU, store);
  dit(!d3.erreur, `D6 la ${nouvV} redémarre ensuite sur ce stockage`, d3.erreur && String(d3.erreur.message || d3.erreur));
  const apresRemontee = JSON.parse(JSON.stringify(store));
  const perdus2 = garde(apresRemontee);
  dit(perdus2.length === 0, 'D6 réglages du vendeur intacts après la remontée', 'changés : ' + perdus2.join(', '));
  const changeType = Object.keys(apresNouveau).filter((k) => k in apresAncien && k in apresRemontee && !k.startsWith('__') && (type(apresNouveau[k]) !== type(apresAncien[k]) || type(apresAncien[k]) !== type(apresRemontee[k])));
  dit(changeType.length === 0, 'D5 aucune clé commune n\'a changé de type entre descente et remontée', changeType.join(', '));

  // Ce que seule la nouvelle écrit au démarrage (l'ancienne l'ignore).
  const srcAnc = fs.readFileSync(anc.bg, 'utf8');
  const seulesNouvelles = Object.keys(apresNouveau).filter((k) => !(k in REGLAGES) && !k.startsWith('__') && !srcAnc.includes(k));
  console.log(`   clés écrites par la ${nouvV} au démarrage que la ${anc.version} ne connaît pas (ignorées, gardées) : ${seulesNouvelles.length ? seulesNouvelles.join(', ') : 'aucune'}`);

  try { fs.rmSync(anc.dos, { recursive: true, force: true }); } catch (_) {}
  if (PROUVE) {
    console.log(ko > 0 ? `\n✅ --prouve : la mutation (stockage vidé par l'ancienne) est ROUGE (${ko} défaut(s))` : '\n❌ --prouve : la mutation passe — le banc ne juge rien');
    process.exit(ko > 0 ? 0 : 1);
  }
  console.log(ko ? `\n❌ retour en arrière : ${ko} défaut(s)` : '\n✅ retour en arrière : les données locales tiennent');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
