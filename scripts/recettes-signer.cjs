#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  SIGNER UNE RECETTE DE LECTURE (ext. 5.541, `recettes`, chantier F8)
//
//  La recette (`recettes/vinted.source.json`, des DONNÉES lisibles) est jugée par
//  la VRAIE règle de l'extension (`formeRecette` du vrai background.js, exécuté
//  dans un vm), puis signée (ECDSA P-256 / SHA-256) et écrite dans
//  `public/recettes/vinted.json`, servi par vrm.center.
//
//  ⚠️ La CLÉ PRIVÉE n'est JAMAIS dans le dépôt (il est PUBLIC) : elle est lue dans
//  la variable `VRM_RECETTES_CLE_PRIVEE` (le chemin d'un fichier .pem, ou le PEM
//  lui-même). Sans elle, rien n'est signé.
//
//    node scripts/recettes-signer.cjs                   signe la source
//    node scripts/recettes-signer.cjs --verifier        vérifie le fichier servi (aucune clé)
//    node scripts/recettes-signer.cjs --nouvelle-cle F  crée une paire ; la privée dans F (hors du dépôt),
//                                                       la publique à recopier dans RECETTE_CLES_PUBLIQUES
//                                                       (sous un NOUVEL identifiant) — puis nouvelle version d'extension.
//  Règles : chaque recette publiée MONTE `version` (l'extension refuse un retour
//  en arrière) ; `ext_min` = la première version d'extension qui sait la lire.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'recettes', 'vinted.source.json');
const SERVIE = path.join(RACINE, 'public', 'recettes', 'vinted.json');
const arg = (n) => process.argv.includes(n);

function fond() { const f = faireFond({ store: { __sansSession: true } }); return f.ctx; }

async function verifierServie(ctx = fond()) {
  const env = JSON.parse(fs.readFileSync(SERVIE, 'utf8'));
  return ctx.verifierRecette(env);
}

async function main() {
  if (arg('--nouvelle-cle')) {
    const f = process.argv[process.argv.indexOf('--nouvelle-cle') + 1];
    if (!f) throw new Error('chemin du fichier de clé privée manquant');
    const abs = path.resolve(f);
    if (abs.startsWith(RACINE + path.sep)) throw new Error('la clé privée ne va JAMAIS dans le dépôt (public)');
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    fs.writeFileSync(abs, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
    console.log('clé privée : ' + abs);
    console.log('clé publique (RECETTE_CLES_PUBLIQUES) : ' + publicKey.export({ type: 'spki', format: 'der' }).toString('base64'));
    return;
  }
  const ctx = fond();
  if (arg('--verifier')) {
    const v = await verifierServie(ctx);
    console.log(v.recette ? `OK : recette n° ${v.recette.version} (extension ≥ ${v.recette.ext_min})` : `REFUSÉE : ${v.raison}`);
    process.exit(v.recette ? 0 : 1);
  }
  const brut = process.env.VRM_RECETTES_CLE_PRIVEE || '';
  if (!brut) throw new Error('VRM_RECETTES_CLE_PRIVEE absente : rien n’est signé');
  const pem = /BEGIN/.test(brut) ? brut : fs.readFileSync(brut, 'utf8');
  const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const f = ctx.formeRecette(source);
  if (!f.recette) throw new Error('forme refusée par l’extension : ' + f.raison);
  let avant = null; try { avant = JSON.parse(JSON.parse(fs.readFileSync(SERVIE, 'utf8')).charge); } catch (_) {}
  if (avant && Number.isInteger(avant.version) && source.version <= avant.version && JSON.stringify(avant) !== JSON.stringify(source)) throw new Error(`monte la version (servie : ${avant.version})`);
  const charge = JSON.stringify(source);
  const sig = crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: pem, dsaEncoding: 'ieee-p1363' }).toString('base64');
  const cles = require('vm').runInContext('RECETTE_CLES_PUBLIQUES', ctx);
  const cle = Object.keys(cles).find((k) => {
    try { return crypto.verify('sha256', Buffer.from(charge, 'utf8'), { key: Buffer.from(cles[k], 'base64'), format: 'der', type: 'spki', dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64')); } catch (_) { return false; }
  });
  if (!cle) throw new Error('cette clé privée ne correspond à aucune clé publique de l’extension');
  fs.mkdirSync(path.dirname(SERVIE), { recursive: true });
  fs.writeFileSync(SERVIE, JSON.stringify({ format: 1, cle, charge, sig }, null, 2) + '\n');
  const v = await verifierServie(fond());
  if (!v.recette) throw new Error('la recette écrite ne passe pas la vérification de l’extension : ' + v.raison);
  console.log(`signée : recette n° ${source.version} (clé ${cle}) → public/recettes/vinted.json`);
}
module.exports = { verifierServie, SOURCE, SERVIE };
if (require.main === module) main().catch((e) => { console.error('ÉCHEC : ' + e.message); process.exit(1); });
