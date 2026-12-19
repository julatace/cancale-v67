// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « UNE LIGNE ÉCRITE PENDANT LE TOUR D'UN VENDEUR EST À LUI » (17 déc., securite-serveur, S3-8)
//
//  `withOwner` / `withOwnerAll` (api/_lib/owner.js) estampillaient TOUJOURS `VRM_OWNER_UID` (le propriétaire
//  de l'installation). Aujourd'hui aucun appelant ne s'en sert pendant le tour d'un vendeur, mais le premier
//  qui le ferait écrirait chez le propriétaire, sans erreur. Exécute le vrai module :
//  W1 dans le tour d'un vendeur (contexteVendeur.run) ⇒ la ligne porte SON owner, jamais VRM_OWNER_UID ;
//  W2 withOwnerAll idem, et conflictTarget = owner,id ;
//  W3 hors de tout tour ⇒ VRM_OWNER_UID, comme avant ; sans réglage ⇒ ligne inchangée, cible `id` ;
//  W4 un owner explicite de la ligne gagne toujours.
//  Mutation : --mutation=installation ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const INSTALL = '11111111-1111-4111-8111-111111111111', V = '22222222-2222-4222-8222-222222222222', X = '33333333-3333-4333-8333-333333333333';

let k = 0;
async function charger(owner) {
  if (owner) process.env.VRM_OWNER_UID = owner; else delete process.env.VRM_OWNER_UID;
  const src = path.join(R, 'api/_lib/owner.js');
  let t = fs.readFileSync(src, 'utf8');
  if (MUT === 'installation') {
    const a = 'const ownerEcriture = () => proprietaireCourant() || OWNER;';
    if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
    t = t.replace(a, 'const ownerEcriture = () => OWNER;');
  }
  const copie = path.join(R, 'api/_lib', `.owner-${process.pid}-${k++}.mjs`);
  fs.writeFileSync(copie, t);
  try { return await import(pathToFileURL(copie).href); } finally { fs.unlinkSync(copie); }
}

(async () => {
  const O = await charger(INSTALL);
  console.log('── W1–W2. pendant le tour d’un vendeur');
  O.contexteVendeur.run({ owner: V }, () => {
    const l = O.withOwner({ id: 'memo', data: {} });
    dit(l.owner === V, 'withOwner : la ligne porte l’owner du vendeur du tour', JSON.stringify(l));
    const ls = O.withOwnerAll([{ id: 'a' }, { id: 'b' }]);
    dit(ls.every((x) => x.owner === V), 'withOwnerAll : chaque ligne aussi', JSON.stringify(ls));
    dit(O.conflictTarget('id') === 'owner,id', 'conflictTarget = owner,id', O.conflictTarget('id'));
    dit(O.withOwner({ owner: X, id: 'z' }).owner === X, 'W4 un owner explicite de la ligne gagne');
  });
  console.log('── W3. hors de tout tour');
  dit(O.withOwner({ id: 'memo' }).owner === INSTALL, 'VRM_OWNER_UID, comme avant');
  const O2 = await charger('');
  dit(!('owner' in O2.withOwner({ id: 'memo' })) && O2.conflictTarget('id') === 'id', 'sans réglage : ligne inchangée, cible `id`');
  O2.contexteVendeur.run({ owner: V }, () => {
    dit(O2.withOwner({ id: 'm' }).owner === V && O2.conflictTarget('id') === 'owner,id', 'sans réglage mais dans un tour : le vendeur du tour');
  });
  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
