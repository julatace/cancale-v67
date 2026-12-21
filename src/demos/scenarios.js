// ═══════════════════════════════════════════════════════════════════════════
// LES FILMS DES DÉMOS (20 déc. 2026, demos-anim) — données pures, aucune lecture, aucun React.
// ═══════════════════════════════════════════════════════════════════════════
// Une démo = une suite d'étapes datées (`t` en ms depuis le début). Chaque étape dit :
//   scene    l'écran dessiné (src/demos/DemoScenes.jsx) et `etat`, ce qu'il montre à ce moment ;
//   vers     la cible du curseur (`data-demo-cible` dans la scène) — absente ⇒ le curseur reste où il est ;
//   clic     vrai ⇒ le curseur appuie sur la cible (l'onde, la cible enfoncée) à `t + 650` ms (après son trajet) ;
//   robot    où se tient le robot ('haut' | 'bas' | 'cache') et son humeur ('regarde' | 'content') ;
//   legende  la clé de la légende (tr()) — la phrase que dit le robot ;
//   ile      une île dans le film (t0/t1/droite : des clés tr() ou un montant) — jamais la vraie île de l'app.
// `duree` : la fin du film (ms). Toutes entre 20 et 40 s (audit-demos le vérifie).
// Le lecteur est À LA DEMANDE : ce fichier n'entre jamais dans le paquet du démarrage.
// ═══════════════════════════════════════════════════════════════════════════

export const DEMOS = Object.freeze({
  brancher: {
    duree: 22000,
    etapes: [
      { t: 0, scene: 'sites', etat: { choisi: null }, robot: { ou: 'haut', humeur: 'regarde' }, legende: 'demo.brancher.l1' },
      { t: 4500, scene: 'sites', etat: { choisi: null }, vers: 'site-leboncoin', clic: true, robot: { ou: 'haut' }, legende: 'demo.brancher.l2' },
      { t: 8000, scene: 'brancher', etat: { site: 'leboncoin', fait: 0 }, robot: { ou: 'haut' }, legende: 'demo.brancher.l3' },
      { t: 10500, scene: 'brancher', etat: { site: 'leboncoin', fait: 1 }, vers: 'pas-extension', clic: true, robot: { ou: 'haut' }, legende: 'demo.brancher.l3' },
      { t: 13000, scene: 'brancher', etat: { site: 'leboncoin', fait: 2 }, vers: 'pas-ouvrir', clic: true, robot: { ou: 'haut' }, legende: 'demo.brancher.l3' },
      { t: 16000, scene: 'annonces', etat: { site: 'leboncoin', n: 4, arrivent: true }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.brancher.l4' },
    ],
  },
  publier: {
    duree: 26000,
    etapes: [
      { t: 0, scene: 'fiche', etat: { article: 0 }, robot: { ou: 'haut', humeur: 'regarde' }, legende: 'demo.publier.l1' },
      { t: 4000, scene: 'fiche', etat: { article: 0 }, vers: 'vendre-partout', clic: true, robot: { ou: 'haut' }, legende: 'demo.publier.l2' },
      { t: 7500, scene: 'partout', etat: { article: 0, coches: ['vinted'] }, robot: { ou: 'haut' }, legende: 'demo.publier.l3' },
      { t: 9500, scene: 'partout', etat: { article: 0, coches: ['vinted', 'leboncoin'] }, vers: 'coche-leboncoin', clic: true, robot: { ou: 'haut' }, legende: 'demo.publier.l3' },
      { t: 11500, scene: 'partout', etat: { article: 0, coches: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] }, vers: 'coche-ebay', clic: true, robot: { ou: 'haut' }, legende: 'demo.publier.l3' },
      { t: 13500, scene: 'partout', etat: { article: 0, coches: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] }, vers: 'publier', clic: true, robot: { ou: 'haut' }, legende: 'demo.publier.l3' },
      { t: 16000, scene: 'enLigne', etat: { article: 0, faits: 1 }, robot: { ou: 'bas' }, legende: 'demo.publier.l4' },
      { t: 18000, scene: 'enLigne', etat: { article: 0, faits: 2 }, robot: { ou: 'bas' }, legende: 'demo.publier.l4' },
      { t: 20000, scene: 'enLigne', etat: { article: 0, faits: 4 }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.publier.l5' },
    ],
  },
  republier: {
    duree: 24000,
    etapes: [
      { t: 0, scene: 'dorment', etat: { choisis: [] }, robot: { ou: 'haut', humeur: 'regarde' }, legende: 'demo.republier.l1' },
      { t: 4000, scene: 'dorment', etat: { choisis: [1] }, vers: 'dort-1', clic: true, robot: { ou: 'haut' }, legende: 'demo.republier.l2' },
      { t: 6000, scene: 'dorment', etat: { choisis: [1, 2] }, vers: 'dort-2', clic: true, robot: { ou: 'haut' }, legende: 'demo.republier.l2' },
      { t: 8000, scene: 'dorment', etat: { choisis: [1, 2, 3] }, vers: 'dort-3', clic: true, robot: { ou: 'haut' }, legende: 'demo.republier.l2' },
      { t: 10000, scene: 'dorment', etat: { choisis: [1, 2, 3] }, vers: 'republier', clic: true, robot: { ou: 'haut' }, legende: 'demo.republier.l3' },
      { t: 12500, scene: 'repub', etat: { faits: 0 }, robot: { ou: 'bas' }, legende: 'demo.republier.l3' },
      { t: 15000, scene: 'repub', etat: { faits: 1 }, robot: { ou: 'bas' }, legende: 'demo.republier.l4' },
      { t: 17000, scene: 'repub', etat: { faits: 2 }, robot: { ou: 'bas' }, legende: 'demo.republier.l4' },
      { t: 19000, scene: 'repub', etat: { faits: 3 }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.republier.l4' },
    ],
  },
  favoris: {
    duree: 24000,
    etapes: [
      { t: 0, scene: 'favoris', etat: { envoyes: 0 }, robot: { ou: 'haut', humeur: 'regarde' }, legende: 'demo.favoris.l1' },
      { t: 4500, scene: 'favoris', etat: { envoyes: 0 }, vers: 'envoyer-offre', clic: true, robot: { ou: 'haut' }, legende: 'demo.favoris.l2' },
      { t: 8000, scene: 'file', etat: { envoyes: 0 }, robot: { ou: 'bas' }, legende: 'demo.favoris.l3' },
      { t: 11000, scene: 'file', etat: { envoyes: 1 }, robot: { ou: 'bas' }, legende: 'demo.favoris.l3', ile: { t0: 'ile.arrivee.envoyeT0', t1: 'ile.arrivee.envoye' } },
      { t: 15000, scene: 'file', etat: { envoyes: 2 }, robot: { ou: 'bas' }, legende: 'demo.favoris.l4' },
      { t: 19000, scene: 'file', etat: { envoyes: 3 }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.favoris.l4' },
    ],
  },
  vente: {
    duree: 24000,
    etapes: [
      { t: 0, scene: 'ventes', etat: { nouvelle: false }, robot: { ou: 'bas', humeur: 'regarde' }, legende: 'demo.vente.l1' },
      { t: 1500, scene: 'ventes', etat: { nouvelle: true }, robot: { ou: 'bas' }, legende: 'demo.vente.l1', ile: { t0: 'ile.arrivee.venteT0', t1: 'ile.arrivee.vente', droite: '+65 €' } },
      { t: 6500, scene: 'ventes', etat: { nouvelle: true }, vers: 'vente-0', clic: true, robot: { ou: 'bas' }, legende: 'demo.vente.l2' },
      { t: 9500, scene: 'venteFiche', etat: { pret: false }, robot: { ou: 'haut' }, legende: 'demo.vente.l3' },
      { t: 11500, scene: 'venteFiche', etat: { pret: false }, vers: 'imprimer', clic: true, robot: { ou: 'haut' }, legende: 'demo.vente.l3' },
      { t: 14000, scene: 'venteFiche', etat: { pret: true }, robot: { ou: 'haut', humeur: 'content' }, legende: 'demo.vente.l3', ile: { t0: 'ile.arrivee.bordereauT0', t1: 'ile.arrivee.bordereau' } },
      { t: 18500, scene: 'venteFiche', etat: { pret: true, parti: true }, robot: { ou: 'haut', humeur: 'content' }, legende: 'demo.vente.l4' },
    ],
  },
  achat: {
    duree: 24000,
    etapes: [
      { t: 0, scene: 'achats', etat: { etat: 'route' }, robot: { ou: 'bas', humeur: 'regarde' }, legende: 'demo.achat.l1' },
      { t: 5000, scene: 'achats', etat: { etat: 'relais' }, robot: { ou: 'bas' }, legende: 'demo.achat.l2' },
      { t: 9000, scene: 'achats', etat: { etat: 'relais' }, vers: 'achat-0', clic: true, robot: { ou: 'bas' }, legende: 'demo.achat.l2' },
      { t: 12000, scene: 'retrait', etat: { retire: false }, robot: { ou: 'haut' }, legende: 'demo.achat.l3' },
      { t: 16500, scene: 'retrait', etat: { retire: false }, vers: 'retire', clic: true, robot: { ou: 'haut' }, legende: 'demo.achat.l3' },
      { t: 19000, scene: 'retrait', etat: { retire: true }, robot: { ou: 'haut', humeur: 'content' }, legende: 'demo.achat.l4' },
    ],
  },
  argent: {
    duree: 22000,
    etapes: [
      { t: 0, scene: 'argent', etat: { montre: 1 }, robot: { ou: 'bas', humeur: 'regarde' }, legende: 'demo.argent.l1' },
      { t: 5000, scene: 'argent', etat: { montre: 2 }, vers: 'tuile-benefice', robot: { ou: 'bas' }, legende: 'demo.argent.l2' },
      { t: 10000, scene: 'argent', etat: { montre: 3 }, vers: 'tuile-urssaf', robot: { ou: 'bas' }, legende: 'demo.argent.l3' },
      { t: 14500, scene: 'argent', etat: { montre: 3, calcul: false }, vers: 'calcul', clic: true, robot: { ou: 'bas' }, legende: 'demo.argent.l4' },
      { t: 17000, scene: 'argent', etat: { montre: 3, calcul: true }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.argent.l4' },
    ],
  },
  scanner: {
    duree: 20000,
    etapes: [
      { t: 0, scene: 'scanner', etat: { phase: 'vise' }, robot: { ou: 'haut', humeur: 'regarde' }, legende: 'demo.scanner.l1' },
      { t: 3500, scene: 'scanner', etat: { phase: 'lit' }, robot: { ou: 'haut' }, legende: 'demo.scanner.l2' },
      { t: 8500, scene: 'scanner', etat: { phase: 'trouve' }, robot: { ou: 'haut', humeur: 'content' }, legende: 'demo.scanner.l3' },
      { t: 12500, scene: 'scanner', etat: { phase: 'trouve' }, vers: 'ouvrir-fiche', clic: true, robot: { ou: 'haut' }, legende: 'demo.scanner.l4' },
      { t: 15000, scene: 'fiche', etat: { article: 0 }, robot: { ou: 'bas', humeur: 'content' }, legende: 'demo.scanner.l4' },
    ],
  },
});

// L'étape en cours à `t` ms (la dernière commencée). Jamais avant la première.
export function etapeA(demo, t) {
  const e = demo && demo.etapes; if (!e || !e.length) return { i: -1, etape: null };
  let i = 0;
  for (let k = 0; k < e.length; k++) if (e[k].t <= t) i = k;
  return { i, etape: e[i] };
}
// Le délai entre le début d'une étape et l'appui du curseur (le temps qu'il arrive sur sa cible).
export const TRAJET_MS = 650;
export const APPUI_MS = 240;
// L'appui est-il en cours à `t` ? (l'onde et la cible enfoncée)
export function appuiA(demo, t) {
  const { etape } = etapeA(demo, t);
  if (!etape || !etape.clic) return false;
  const d = t - etape.t - TRAJET_MS;
  return d >= 0 && d < APPUI_MS;
}
// L'île du film à `t` : celle de la dernière étape qui en porte une, pendant 4 s.
export function ileA(demo, t) {
  const e = demo && demo.etapes; if (!e) return null;
  let r = null;
  for (const x of e) if (x.ile && x.t <= t && t - x.t < 4000) r = { ...x.ile, depuis: x.t };
  return r;
}
