// ════════════════════════════════════════════════════════════════════════════
//  LA DESCRIPTION RELUE DANS LE BROUILLON DU FORMULAIRE (20 déc. 2026, ext. 5.729, repub-description)
//  Julien : « la description, VRM ne me l'a pas donnée ». Par le formulaire de Vinted (chemin en réserve, `vrmRepubChemin`
//  = 'formulaire', ou `methode: 'formulaire'`), le brouillon que la page envoie est RELU champ par champ
//  (`ecartsBrouillonFormulaire`) avant la suppression de l'ancienne : catégorie, taille, état, colis, couleur, marque, prix,
//  titre, photos… mais PAS la description. Une description vide, coupée ou refusée au collage passait la relecture ⇒
//  l'ancienne supprimée, la nouvelle en ligne sans SA description.
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), forme du corps rangé par la page (`{ draft: {...} }`) :
//    R1 même description (retours chariot et blancs répétés mis à part) ⇒ aucun écart ;
//    R2 description VIDE dans le brouillon ⇒ « la description » (l'arrêt avant la suppression) ;
//    R3 description COUPÉE ⇒ « la description » ;
//    R4 un autre texte ⇒ « la description » ;
//    R5 les autres champs gardent leur jugement (le titre faux reste dit).
//  `--bg <fichier>` : juge un autre background.js (rouge sur origin/main : R2, R3, R4).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
const i = process.argv.indexOf('--bg');
const BG = i > 0 ? process.argv[i + 1] : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? '  → ' + JSON.stringify(d) : '')); };
const { ctx } = faireFond({ src: BG });
const DESC = 'Très bon état, portées deux fois.\nBoîte d’origine, lacets neufs.';
const ITEM = { title: 'Basket test 42', description: DESC, price: '60.0', catalog_id: 2050, brand_id: 53, brand: 'Marque test', color_ids: [1], package_size_id: 2,
  item_attributes: [{ code: 'size', ids: [791] }, { code: 'condition', ids: [2] }] };
const attendu = ctx.champsFormulaire({ ...ITEM });
const relu = (o) => JSON.stringify({ draft: { ...ITEM, id: 88001, ...o } });
const ec = (o) => ctx.ecartsBrouillonFormulaire(attendu, relu(o)) || null;
dit(typeof ctx.ecartsBrouillonFormulaire === 'function' && typeof ctx.champsFormulaire === 'function', 'R0 les fonctions du vrai background.js sont là');
const r1 = ec({ description: 'Très bon état,  portées deux fois.\r\nBoîte d’origine, lacets neufs. ' });
dit(Array.isArray(r1) && r1.length === 0, 'R1 même description (CRLF, blancs) ⇒ aucun écart', r1);
const r2 = ec({ description: '' });
dit(Array.isArray(r2) && r2.includes('la description'), 'R2 description VIDE dans le brouillon ⇒ « la description » : arrêt avant la suppression', r2);
const r3 = ec({ description: 'Très bon état, portées deux fois.' });
dit(Array.isArray(r3) && r3.includes('la description'), 'R3 description COUPÉE ⇒ « la description »', r3);
const r4 = ec({ description: 'Autre texte inventé.' });
dit(Array.isArray(r4) && r4.includes('la description'), 'R4 un autre texte ⇒ « la description »', r4);
const r5 = ec({ title: 'Autre titre' });
dit(Array.isArray(r5) && r5.includes('le titre') && !r5.includes('la description'), 'R5 les autres champs gardent leur jugement', r5);
console.log(ko ? `\n${ko} rouge(s)` : '\nTout est vert');
process.exit(ko ? 1 : 0);
