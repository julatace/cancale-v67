#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA PHOTO DE PROFIL DES COMPTES LEBONCOIN ET VESTIAIRE (ext. 5.586, `avatarsites`)
//  Julien, 9 déc. : « la photo de profil de chaque compte partout dans l'app, avec le pseudo ».
//  Règle (`<avatar-site-regle>`, background.js) : seulement ce que la PAGE a déjà chargé ; le compte de la photo est
//  CELUI DE L'ONGLET ; une ligne dédiée `profils_sites` (jamais `main`) ; jamais une photo écrasée par du vide ou une
//  photo par défaut ; une lecture ratée n'écrit rien (§4.2, §5).
//  Le VRAI background.js tourne dans un vm (`_fond-vm.cjs`) ; les lecteurs de page (lbc-inject.js, vc-inject.js) sont
//  extraits tels quels et exécutés sur les formes MESURÉES (noms de clés seulement, valeurs inventées : dépôt public).
//  `--src <background.js>` et `--ext <dossier>` : la preuve sur le code d'AVANT (§6.1).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const iExt = process.argv.indexOf('--ext');
const EXT = iExt > 0 ? path.resolve(process.argv[iExt + 1]) : path.join(__dirname, '..', 'vinted-sync-extension');
let ko = 0, ok = 0;
const verifie = (cond, msg) => { if (cond) { ok++; console.log('  ✓ ' + msg); } else { ko++; console.log('  ✗ ' + msg); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// Valeurs INVENTÉES.
const UUID = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const AUTRE = 'ffffffff-1111-4222-8333-444444444444';
const URL_LBC = 'https://img.leboncoin.fr/api/v1/tenants/banc/domains/banc/buckets/banc/images/profil/abc123?rule=avatar';
const URL_LBC2 = 'https://img.leboncoin.fr/api/v1/tenants/banc/domains/banc/buckets/banc/images/profil/def456?rule=avatar';
const VC_MOI = '12345678';
const URL_VC = 'https://images.vestiairecollective.com/profil/12345678-abcdef0123456789';

function extraire(fichier, nom, suivant) {
  const s = fs.readFileSync(path.join(EXT, fichier), 'utf8');
  const i = s.indexOf('function ' + nom + '(');
  const j = i >= 0 ? s.indexOf('\n  function ' + suivant + '(', i) : -1;
  return i >= 0 && j > i ? s.slice(i, j) : '';
}

(async () => {
  console.log('\n1. Les lecteurs de PAGE (formes mesurées : profile-picture, user-card, users/profile, user.user)');
  const srcLbc = extraire('lbc-inject.js', 'avatarLbcDe', 'posterAvatarLbc');
  const srcVc = extraire('vc-inject.js', 'avatarVcDe', 'posterAvatarVc');
  verifie(!!srcLbc, 'lbc-inject.js lit la photo du compte (avatarLbcDe)');
  verifie(!!srcVc, 'vc-inject.js lit la photo du compte (avatarVcDe)');
  if (srcLbc) {
    const f = vm.runInNewContext('(' + srcLbc + ')');
    verifie(f({ default: false, small_url: URL_LBC, medium_url: URL_LBC2 }) === URL_LBC2, 'Leboncoin : medium_url d\'abord');
    verifie(f({ default: true, medium_url: URL_LBC }) === '', 'Leboncoin : photo par défaut ⇒ rien');
    verifie(f({ is_default: true, medium_url: URL_LBC }) === '', 'Leboncoin (user-card) : is_default ⇒ rien');
    verifie(f({ default: false, medium_url: null, small_url: null }) === '', 'Leboncoin : adresses nulles (linked_accounts) ⇒ rien');
    verifie(f({ medium_url: 'https://pub.example.com/x.png' }) === '', 'Leboncoin : adresse hors leboncoin.fr ⇒ rien');
  }
  if (srcVc) {
    const f = vm.runInNewContext('(' + srcVc + ')');
    verifie(f({ id: VC_MOI, picture: { path: '/profil/12345678-abcdef0123456789' } }) === URL_VC, 'Vestiaire : /profil/… ⇒ images.vestiairecollective.com');
    verifie(f({ id: VC_MOI, picture: { path: '/profil/missing_avatar.gif' } }) === '', 'Vestiaire : missing_avatar ⇒ rien');
    verifie(f({ id: VC_MOI }) === '', 'Vestiaire : pas de picture ⇒ rien');
    verifie(f({ id: VC_MOI, picture: { path: '../../x' } }) === '', 'Vestiaire : autre forme ⇒ rien');
  }
  // La page ne poste QUE pour le compte de ce document (uuid = moi, data.id = moiId).
  const pageLbc = fs.readFileSync(path.join(EXT, 'lbc-inject.js'), 'utf8');
  verifie(/function posterAvatarLbc\(uuid, p, moi\) \{\s*if \(!moi \|\| String\(uuid \|\| ''\)\.toLowerCase\(\) !== String\(moi\)\.toLowerCase\(\)\) return;/.test(pageLbc), 'Leboncoin : la page ne poste que la photo du compte de CE document');
  const pageVc = fs.readFileSync(path.join(EXT, 'vc-inject.js'), 'utf8');
  verifie(/function posterAvatarVc\(d\) \{\s*if \(!moiId \|\|[^\n]*String\(d\.id == null \? '' : d\.id\) !== moiId\) return;/.test(pageVc), 'Vestiaire : la page ne poste que la photo du compte de CE document');
  verifie((pageVc.match(/noteMoi\(url, t\); noteAvatarVc\(url, t\);/g) || []).length === 2, 'Vestiaire : fetch ET XHR lisent la photo au passage');

  console.log('\n2. Le FOND : compte de l\'onglet, ligne dédiée, jamais du vide');
  const lignes = {};
  let lectureKO = false;
  const fond = faireFond({ src: cheminSource(), lignes, lectureKO: (u) => lectureKO && /profils_sites/.test(String(u)),
    store: {
      vrmLbcTransport: { 7: { source: 'prive', compte: 'lbc-account:' + UUID, ambigue: false, at: Date.now() } },
      vrmVcOnglets: { 8: { compte: VC_MOI, at: Date.now() } } },
    onglets: [{ id: 7, url: 'https://www.leboncoin.fr/compte', status: 'complete' }, { id: 8, url: 'https://fr.vestiairecollective.com/my-account/', status: 'complete' }] });
  const lbc = { tab: { id: 7, url: 'https://www.leboncoin.fr/compte' }, frameId: 0, url: 'https://www.leboncoin.fr/compte' };
  const vc = { tab: { id: 8, url: 'https://fr.vestiairecollective.com/my-account/' }, frameId: 0, url: 'https://fr.vestiairecollective.com/my-account/' };
  const photoLbc = () => lignes.profils_sites && lignes.profils_sites.leboncoin && lignes.profils_sites.leboncoin[UUID] && lignes.profils_sites.leboncoin[UUID].photo;
  const photoVc = () => lignes.profils_sites && lignes.profils_sites.vestiaire && lignes.profils_sites.vestiaire[VC_MOI] && lignes.profils_sites.vestiaire[VC_MOI].photo;

  // a. Lecture de la ligne ratée ⇒ rien n'est écrit.
  lectureKO = true;
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: URL_LBC, moi: UUID }, lbc); await attendre(30);
  verifie(lignes.profils_sites === undefined, 'lecture de la ligne ratée ⇒ rien écrit');
  lectureKO = false;
  // b. Le compte de l'onglet.
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: URL_LBC, moi: UUID }, lbc); await attendre(30);
  verifie(!!photoLbc() && (photoLbc() || {}).url === URL_LBC && /^\d{4}-\d{2}-\d{2}T/.test(String(photoLbc().lueLe)), 'Leboncoin : { photo: { url, lueLe } } du compte de l\'onglet');
  verifie(lignes.main === undefined && !Object.keys(lignes).some((k) => k !== 'profils_sites'), 'une seule ligne écrite : profils_sites (jamais main)');
  // c. Un autre compte que celui de l'onglet.
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: AUTRE, url: URL_LBC2, moi: AUTRE }, lbc); await attendre(30);
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: AUTRE, url: URL_LBC2, moi: UUID }, lbc); await attendre(30);
  verifie(!((lignes.profils_sites || {}).leboncoin || {})[AUTRE], 'Leboncoin : la photo d\'un autre compte n\'est jamais rangée');
  // d. Un cadre (iframe) ou un autre site.
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: URL_LBC2, moi: UUID }, Object.assign({}, lbc, { frameId: 3 })); await attendre(30);
  verifie((photoLbc() || {}).url === URL_LBC, 'Leboncoin : un cadre de la page ne range rien');
  // e. Jamais du vide, jamais une adresse hors site.
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: '', moi: UUID }, lbc); await attendre(30);
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: 'https://pub.example.com/x.png', moi: UUID }, lbc); await attendre(30);
  verifie((photoLbc() || {}).url === URL_LBC, 'Leboncoin : une adresse vide ou hors site n\'écrase jamais la photo');
  // f. Une photo neuve remplace l'ancienne.
  await fond.envoyer({ from: 'cancale-lbc', action: 'lbcAvatar', uuid: UUID, url: URL_LBC2, moi: UUID }, lbc); await attendre(30);
  verifie((photoLbc() || {}).url === URL_LBC2, 'Leboncoin : une photo NEUVE remplace l\'ancienne');
  // g. Vestiaire.
  await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: '99999999', url: URL_VC }, vc); await attendre(30);
  verifie(!((lignes.profils_sites || {}).vestiaire || {})['99999999'], 'Vestiaire : la photo d\'un autre compte n\'est jamais rangée');
  await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: VC_MOI, url: 'https://images.vestiairecollective.com/profil/missing_avatar.gif' }, vc); await attendre(30);
  verifie(!photoVc(), 'Vestiaire : missing_avatar ⇒ rien');
  await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: VC_MOI, url: URL_VC }, vc); await attendre(30);
  verifie(!!photoVc() && (photoVc() || {}).url === URL_VC, 'Vestiaire : { photo: { url, lueLe } } du compte de l\'onglet');
  verifie((photoLbc() || {}).url === URL_LBC2, 'Vestiaire écrit sans effacer Leboncoin (comparer-échanger)');
  // h. Aucune requête vers les sites.
  verifie(!(fond.j.ailleurs || []).some((u) => /leboncoin|vestiaire/i.test(String(u && u.url || u))), 'aucune requête vers Leboncoin ni Vestiaire');

  console.log(`\n${ko ? '✗' : '✓'} audit-avatars-sites : ${ok} vérifiés, ${ko} en défaut`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
