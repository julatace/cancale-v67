#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA PHOTO DE CHAQUE COMPTE DANS `CompteV4` / `AvatarCompte` (9 déc., ext. 5.586 `avatarsites`)
//  · Vinted : la vignette de `harvest_{uid}_profile`, clé = l'uid (comme avant) ;
//  · Leboncoin, Vestiaire : la ligne `profils_sites` (forme écrite par l'extension), clé = `site:id` ;
//  · jamais par pseudo, jamais la photo d'un autre site, adresse du site seulement ;
//  · l'app lit `profils_sites` PROJETÉE (jamais `select=data`) et une lecture ratée de cette ligne laisse Vinted servi.
//  Les fonctions sont extraites telles quelles de src/natif/CompteV4.jsx et exécutées. `--src <CompteV4.jsx>` : code d'AVANT.
//  Valeurs inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const i = process.argv.indexOf('--src');
const SRC = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'src', 'natif', 'CompteV4.jsx');
const APP = path.join(__dirname, '..', 'src', 'App.jsx');
let ok = 0, ko = 0;
const verifie = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { ko++; console.log('  ✗ ' + m); } };

const s = fs.readFileSync(SRC, 'utf8');
const bout = (debut, fin) => { const a = s.indexOf(debut); const b = a >= 0 ? s.indexOf(fin, a) : -1; return a >= 0 && b > a ? s.slice(a, b) : ''; };
const code = bout('const SITE_NORME', 'function charger()');
verifie(!!code, 'CompteV4.jsx porte cleAvatar et avatarsDepuisSites');
let f = {};
if (code) { try { f = vm.runInNewContext(code.replace(/export function/g, 'function') + '\n;({ cleAvatar, avatarsDepuisSites })'); } catch (e) { console.log('  ! ' + e.message); } }
const cle = f.cleAvatar || (() => ''), sites = f.avatarsDepuisSites || (() => []);

console.log('\n1. La clé d\'un compte');
verifie(cle({ uid: '123', login: 'a' }) === '123' && cle({ uid: '123', site: 'vinted' }) === '123', 'Vinted : l\'uid tel quel (comme avant)');
verifie(cle({ uid: 'lbc-account:0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D', site: 'lbc' }) === 'leboncoin:0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', 'Leboncoin : sans « lbc-account: », minuscules');
verifie(cle({ uid: '12345678', site: 'vc' }) === 'vestiaire:12345678', 'Vestiaire : vestiaire:id');
verifie(cle({ uid: '12345678', site: 'vestiaire' }) !== cle({ uid: '12345678', site: 'vinted' }), 'le même identifiant sur deux sites : deux clés');
verifie(cle({ uid: '1', site: 'depop' }) === '' && cle({ login: 'x' }) === '', 'site inconnu ou sans identifiant ⇒ aucune photo (jamais par pseudo)');

console.log('\n2. La ligne profils_sites (forme de l\'extension 5.586)');
const l = [{ id: 'profils_sites',
  l: { '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d': { photo: { url: 'https://img.leboncoin.fr/x/profil/abc?rule=avatar', lueLe: '2026-12-09T10:00:00.000Z' } }, 'ffffffff-1111-4222-8333-444444444444': { photo: { url: 'https://pub.example.com/x.png' } } },
  v: { '12345678': { photo: { url: 'https://images.vestiairecollective.com/profil/12345678-abc', lueLe: '2026-12-09T10:00:00.000Z' } } } }];
const r = sites(l);
const de = (k) => (r.find((x) => x.uid === k) || {}).url;
verifie(de('leboncoin:0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d') === 'https://img.leboncoin.fr/x/profil/abc?rule=avatar', 'Leboncoin : la photo sous leboncoin:{uuid}');
verifie(de('vestiaire:12345678') === 'https://images.vestiairecollective.com/profil/12345678-abc', 'Vestiaire : la photo sous vestiaire:{id}');
verifie(de('leboncoin:ffffffff-1111-4222-8333-444444444444') === '', 'adresse hors du site ⇒ l\'initiale');
verifie(sites([{ id: 'autre', l: l[0].l }]).length === 0 && sites(null).length === 0, 'une autre ligne, rien lu ⇒ rien');

console.log('\n3. Le composant et le lecteur de l\'app');
verifie(/const url = useAvatar\(cleAvatar\(c\)\);/.test(s), 'AvatarCompte lit la photo par cleAvatar (plus par l\'uid seul)');
const app = fs.readFileSync(APP, 'utf8');
const lecteur = (/Natif\.poserLecteurAvatars\([\s\S]*?\n\}\);/.exec(app) || [''])[0];
verifie(/id=eq\.profils_sites&select=id,l:data->leboncoin,v:data->vestiaire/.test(lecteur), 'l\'app lit profils_sites projetée (jamais select=data)');
verifie(/Natif\.avatarsDepuisSites/.test(lecteur) && /if \(!Array\.isArray\(l\)\) return null;/.test(lecteur), 'Vinted pas su ⇒ pas su ; profils_sites pas su ⇒ Vinted reste servi');

console.log('\n4. Le rond de l\'inventaire (Annonces, Stock : src/natif/visuel/Inventaire.jsx) passe par la même lecture');
const inv = fs.readFileSync(path.join(__dirname, '..', 'src', 'natif', 'visuel', 'Inventaire.jsx'), 'utf8');
verifie(/import \{[^}]*\bcleAvatar\b[^}]*\busePhotoSiteCompte\b[^}]*\} from '\.\.\/CompteV4\.jsx'/.test(inv), 'Inventaire.jsx lit Leboncoin et Vestiaire par CompteV4 (cleAvatar, usePhotoSiteCompte)');
const avInv = (/export function AvatarCompte\(\{ pseudo[\s\S]*?\n\}/.exec(inv) || [''])[0];
verifie(/usePhotoSiteCompte\(clePhotoSiteDe\(cle\)\)/.test(avInv) && /usePhotoCompte\(cle\) \|\| photoSite/.test(avInv), 'le rond prend la photo Vinted, sinon celle du site, par la clé du compte');
const cpsd = (/export const clePhotoSiteDe = [\s\S]*?\n\};/.exec(inv) || [''])[0];
let clePS = () => 'x';
if (cpsd) { try { clePS = vm.runInNewContext(cpsd.replace('export const', 'const') + '\n;clePhotoSiteDe', { cleAvatar: cle }); } catch (e) { console.log('  ! ' + e.message); } }
verifie(clePS('leboncoin:lbc-account:0A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D') === 'leboncoin:0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d' && clePS('vestiaire:12345678') === 'vestiaire:12345678', 'clé du rond (site:compte) → clé de CompteV4');
verifie(clePS('vinted:123') === '' && clePS('') === '' && clePS('depop:1') === '', 'Vinted (sa propre lecture), vide, site inconnu ⇒ aucune clé de site (rien lu)');
verifie(/export function usePhotoSiteCompte\(cle\)[\s\S]{0,200}if \(!cle\) return undefined;/.test(s), 'usePhotoSiteCompte sans clé ne lit rien');

console.log(`\n${ko ? '✗' : '✓'} audit-avatars-v4 : ${ok} vérifiés, ${ko} en défaut`);
process.exit(ko ? 1 : 0);
