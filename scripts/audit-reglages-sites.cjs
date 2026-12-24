#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES RÉGLAGES PAR SITE — AUCUNE CLÉ NI VALEUR PERDUE (23 déc., navigation « comme Boursorama », étape 1)
//         node scripts/audit-reglages-sites.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Exécute le VRAI inventaire (src/navigation/reglagesSites.js) contre le VRAI code :
//   R1 chaque rangée de l'inventaire (hors rangées nouvelles) existe dans src/ecrans/Reglages.jsx (`id:'…'`) ;
//   R2 chaque clé nommée est encore lue par son lecteur (le fichier contient la clé, hors commentaires) ;
//   R3 AUCUNE RANGÉE PERDUE : chacune des 131 rangées des catégories d'avant (relevées le 23 déc. dans src/parametres/categories.js)
//      est encore nommée — dans une catégorie générale OU dans les réglages de son site ;
//   R4 UN SEUL ENDROIT : aucune rangée de site n'est aussi nommée dans une catégorie générale QUI LA REND (Reglages.jsx retire les
//      rangées de site du général par `estReglageDeSite` et ne rend les réglages d'un site que par `idsDuSite`) ;
//   R5 une rangée n'appartient qu'à UN site.
// --prouve : chaque règle mutée (une rangée renommée, une clé qui disparaît du lecteur, une rangée oubliée, le filtre retiré) ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const AVANT = ["prenom","abonnement","abonnement-ouvrir","email","motdepasse","google","double","appareils","code-local","connexion-qr","equipe","lien-aide","aidant","deconnexion","fermer","messites","liens","mes-plateformes","ebay","ebay-compte-ebay","historique","adresse-vrm","ventes-email","adresses","sms-colis","import","connexionsext","adistance","capte","automatismes-ecran","automatisations-ext","ebay-automatismes","ebay-vente","offres-auto-sites","ebay-recherches","securite-comptes","discretion","vacances","santecomptes","imprimante","format-colis","carte-merci","ebay-etiquettes","numeros","etiquetage","je-vends","publier-reglages","modeles","pays","regime","objectif-mois","prixachat","masques","choix-notifs","push","decisions","alertes","centre-notifs","rappels","agenda","langue","apparence","sombre","taille-texte","zoom","onglets-par-site","affichage-mode","onglets-barre","ma-journee","ordre-sites","atelier","fete-ventes","presentation","stream-on","stream","widget","raccourcis-siri","raccourcis-clavier","securite","export","restaurer","revenir","corbeille","donnees","copieannonces","importer","tes-donnees","journal-vrm","mesure-demarrage","usage-aide","conditions","toutvabien","verifier","connexions","sante","statut","depannage","telephone-ordinateur","ordinateur-allume","centre-aide","robot-guide","support","signaler","mes-signalements","quoi-de-neuf","mon-avis","version","configuration","bien-demarrer","premiers-pas-anim","demos","visite","bilan-minute","guides-revoir","premier-colis","aides-accueil","conseils","conseils-revoir","pilotage","pilotage-usage","admin-technique","admin-stats","nouveaux-comptes","paiements","annonce-incident","signalements","demandes-aide","avis-clients","simulation-compte","galerie-pops","demo"];

async function importer(src, nom) {
  const tmp = path.join(os.tmpdir(), 'vrm-rs-' + nom + '-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  fs.writeFileSync(tmp, src);
  try { return await import(tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
}
async function passer({ inv, cats, reglages, lecteurs }) {
  const f = [];
  const I = await importer(inv, 'inv'), C = await importer(cats, 'cats');
  const regl = sansCom(reglages);
  const general = new Set(); for (const c of C.CATEGORIES) for (const g of c.groupes) for (const i of g.items) general.add(i);
  const deSite = new Map();
  for (const s of Object.keys(I.REGLAGES_SITE)) for (const r of I.REGLAGES_SITE[s]) {
    if (deSite.has(r.id)) f.push(`R5 ${r.id} dans deux sites (${deSite.get(r.id)}, ${s})`);
    deSite.set(r.id, s);
    if (!I.RANGEES_NOUVELLES.includes(r.id) && !new RegExp(`id:\\s*'${r.id.replace(/[-]/g, '\\-')}'`).test(regl)) f.push(`R1 rangée « ${r.id} » introuvable dans Reglages.jsx`);
    for (const k of r.cles) { const src = lecteurs[k.lecteur]; if (src == null) { f.push(`R2 lecteur ${k.lecteur} introuvable`); continue; } if (!sansCom(src).includes(k.cle)) f.push(`R2 clé ${k.cle} plus lue par ${k.lecteur}`); }
  }
  for (const id of AVANT) if (!general.has(id) && !deSite.has(id)) f.push(`R3 rangée « ${id} » perdue`);
  // R4 : la coque des réglages retire les rangées de site du général et rend celles d'un site par `idsDuSite`.
  if (!/estReglageDeSite\(/.test(regl) || !/idsDuSite\(/.test(regl)) f.push('R4 Reglages.jsx ne range pas les rangées de site à part (estReglageDeSite / idsDuSite)');
  return f;
}
(async () => {
  const base = {
    inv: lire('src/navigation/reglagesSites.js'), cats: lire('src/parametres/categories.js'), reglages: lire('src/ecrans/Reglages.jsx'),
    lecteurs: {},
  };
  { const I = await importer(base.inv, 'l'); for (const s of Object.keys(I.REGLAGES_SITE)) for (const r of I.REGLAGES_SITE[s]) for (const k of r.cles) { try { base.lecteurs[k.lecteur] = lire(k.lecteur); } catch (_) { base.lecteurs[k.lecteur] = null; } } }
  const f = await passer(base);
  for (const x of ['R1', 'R2', 'R3', 'R4', 'R5']) console.log((f.some((y) => y.startsWith(x)) ? '❌ ' : '✅ ') + x + ' ' + (f.filter((y) => y.startsWith(x)).join(' · ') || 'vert'));
  let ok = !f.length;
  if (process.argv.includes('--prouve')) {
    const mut = [
      ['R1 rangée renommée', { ...base, reglages: base.reglages.replace("id:'ebay-vente'", "id:'ebay-ventes'") }, 'R1'],
      ['R2 clé disparue', { ...base, lecteurs: { ...base.lecteurs, 'src/SanteComptes.jsx': base.lecteurs['src/SanteComptes.jsx'].split('vinted_accounts_hidden').join('vinted_x') } }, 'R2'],
      ['R3 rangée oubliée', { ...base, inv: base.inv.replace("R('discretion'),", ''), cats: base.cats.replace("'discretion', ", '') }, 'R3'],
      ['R4 filtre retiré', { ...base, reglages: base.reglages.split('estReglageDeSite(').join('estX(') }, 'R4'],
      ['R5 rangée dans deux sites', { ...base, inv: base.inv.replace("R('ebay-recherches'),", "R('ebay-recherches'), R('discretion'),") }, 'R5'],
    ];
    for (const [nom, src, att] of mut) { const g = await passer(src); const rouge = g.some((y) => y.startsWith(att)); console.log((rouge ? '✅' : '❌') + ` mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (la règle ne voit rien)'}`); if (!rouge) ok = false; }
  }
  console.log(ok ? '✅ audit-reglages-sites : vert' : '❌ audit-reglages-sites : rouge');
  process.exit(ok ? 0 : 1);
})();
