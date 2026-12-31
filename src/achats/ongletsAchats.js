// ════════════════════════════════════════════════════════════════════════════
//  LES ONGLETS D'ACHATS (19 déc. 2026 au soir) — module PUR (exécuté par scripts/audit-onglets-achats.cjs, avec mutations).
//  Julien : « un onglet à retirer, à confirmer — ceux qui ont été retirés mais pas encore validés —, les achats validés, donc
//  terminés, les achats annulés ». Les colis encore en chemin ont LEUR onglet, « En route », juste après « À retirer ». « Retours et
//  litiges » est UN onglet (27 déc. nuit) : l'étape est écrite sur la carte.
//  Le partage part des cases déjà prouvées (src/achats/troisEtats.js `troisCases`, inchangé) et ne fait que les COUPER :
//    · retirer   — colis comptés à retirer + « à vérifier » de la règle des points + achats que Vinted dit « au point » sans colis relié ;
//    · route     — payés et en chemin ;
//    · confirmer — « Arrivé » (livré, remis, retiré selon le transporteur) SANS la finalisation lue (`etape.valide` absent) ;
//    · termines  — la commande finalisée (`etape.valide`, posé par `etapeAchat`), ou la case « finalisés » lue par un autre site ;
//    · annules, retours (litiges compris) — les cases de troisCases, telles quelles ;
//    · retires — finalisé ET retiré prouvé.
//  Chaque achat est dans UN onglet ; la somme des onglets = P.total. Aucune règle d'état ici.
// ════════════════════════════════════════════════════════════════════════════
// (27 déc. soir, Julien : « les colis retirés, mets-les dans les achats ; une catégorie litige et annulé ») LES HUIT ONGLETS, les mêmes noms et le même ordre
// dans l'extension (vinted-sync-extension/vrm-badge.js `achatsHtml`), au téléphone et à l'ordinateur ; toujours là, même à 0 (rien ne bouge).
// ⚠️⚠️ (30 déc., Julien : « enlève Tout », « il y a pas de retiré juste… c'est soit à valider, soit à retirer, soit en livraison, soit vente finalisée »,
// « ok applique tout » sur la maquette) SIX onglets, dans l'ordre de la vie d'un achat : En livraison → À retirer → À valider → Vente finalisée,
// ou Retour / litige → Annulé (remboursé). Plus de « Tous » ni de « Retirés » : un achat retiré ET finalisé est dans « Vente finalisée », retiré
// sans finalisation lue dans « À valider » (ou, vieux de 21 j, « Sûrement finalisés · à relire » de Vente finalisée). Ne pas les remettre.
export const ONGLETS_ACHATS = Object.freeze(['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules']);
// « Retirés » (26 déc.) est une CASE depuis le 27 déc. au soir : retiré PROUVÉ (src/achats/achatsRetires.js) et plus rien à valider. Retiré mais pas
// validé ⇒ « À confirmer », avec sa date de retrait. Chaque achat une seule fois.
// (27 déc. nuit, Julien : « les litiges et à retourner, c'est la même chose ») UN onglet, « Retours et litiges ». Un ancien lien vers « litiges » y mène.
export const ongletConnu = (cle) => (cle === 'litiges' ? 'retours' : cle);
export const ONGLETS_TELEPHONE = ONGLETS_ACHATS;
export const CASE_DE_L_ONGLET = Object.freeze({ retirer: 'cours', route: 'cours', confirmer: 'finalises', termines: 'finalises', annules: 'annules', retours: 'retours', retires: 'finalises', tous: 'cours' });

export const attendValidation = (t) => !!(t && t.ligne && t.ligne.etape && t.ligne.etape.step === 4 && !t.ligne.etape.valide);
export const auPointSansColis = (t) => !!(t && (t.cat === 'confirmer' || (t.cat === 'relier' && t.ligne && t.ligne.statut === 'retirer')));

// (26 déc.) Au point d'après une vieille lecture, sans colis (`etape.aVerifier`) : ni en route ni payé — sous « À vérifier » d'« À retirer ».
export const douteux = (t) => !!(t && t.ligne && t.ligne.etape && t.ligne.etape.aVerifier && !t.ligne.retrait && !auPointSansColis(t));

// ⚠️ (22 déc., Julien : « pourquoi ça me met achat à confirmer alors que ça fait 3 mois que j'ai reçu les chaussures ») Un achat
// « Arrivé » sans finalisation LUE, ACHETÉ il y a plus de 21 jours (Vinted finalise seul 2 jours après la livraison si l'acheteur ne
// fait rien ; la date d'achat est un plancher de la livraison), n'attend plus rien de lui : son statut lu est vieux. Il quitte
// « À confirmer » pour le groupe « Sûrement finalisés · à relire » de l'onglet Terminés — jamais compté comme finalisé prouvé
// (`n.probables` à part), la date de la dernière lecture de SA liste dite à côté. Date d'achat pas lue ⇒ rien ne change (pas su).
export const JOURS_FINALISE_PROBABLE = 21;
const JOUR_MS = 864e5;
export const finaliseProbable = (t, maintenant = Date.now()) => attendValidation(t) && Number(t.t) > 0 && Number(maintenant) - Number(t.t) > JOURS_FINALISE_PROBABLE * JOUR_MS;
// Les achats retirés parmi ceux en cours ou finalisés (jamais un annulé ni un retour) : chacun UNE fois, le plus récent d'abord, les
// retraits sans date lue à la fin.
export function achatsRetires(P) {
  const p = P || {}, vus = new Set(), out = [];
  for (const t of [...(p.finalises || []), ...(p.cours || [])]) { if (!t || !t.ligne || !t.ligne.retrait || vus.has(String(t.cle))) continue; vus.add(String(t.cle)); out.push(t); }
  return out.sort((a, b) => (b.ligne.retrait.ms || 0) - (a.ligne.retrait.ms || 0));
}
export function partagerOnglets(P, maintenant = Date.now()) {
  const p = P || {};
  const cours = p.cours || [], fin = p.finalises || [];
  // (26 déc.) Un achat que Vinted dit encore « au point » mais dont le retrait est PROUVÉ (SON toucher, le transporteur) n'attend plus au
  // point : il est retiré, pas encore validé — « À confirmer ».
  // (27 déc.) + « à vérifier » dont le retrait est PROUVÉ : retiré, jamais remis « en route ».
  const retireAuPoint = cours.filter((t) => t && t.ligne && t.ligne.retrait && (auPointSansColis(t) || !!(t.ligne.etape && t.ligne.etape.aVerifier)));
  // (26 déc., Julien : « on voit jamais les à retirer ») « Prêts, d'après Vinted » (`ligne.pretVinted`, src/colis/pretsVinted.js) : comptés
  // dans « À retirer » (sauf ceux qui sont peut-être déjà une carte au-dessus : `n.doubles`). Le reste (`auPoint`) est à vérifier.
  const attendAuPoint = cours.filter((t) => auPointSansColis(t) && !(t.ligne && t.ligne.retrait));
  const prets = attendAuPoint.filter((t) => t.ligne && t.ligne.pretVinted);
  const auPoint = [...attendAuPoint.filter((t) => !(t.ligne && t.ligne.pretVinted)), ...cours.filter(douteux)];
  const route = cours.filter((t) => !auPointSansColis(t) && !douteux(t) && !retireAuPoint.includes(t));
  // (30 déc.) Plus d'onglet « Retirés » : un retiré finalisé est dans Terminés (« Vente finalisée »), un retiré sûrement finalisé avec eux.
  const probablesFin = fin.filter((t) => finaliseProbable(t, maintenant));
  // (27 déc., audit) Retiré depuis plus de 21 jours sur un compte plus relu : Vinted a validé seul depuis longtemps ⇒ plus « À valider » (30 déc. : « Sûrement finalisés »).
  const vieuxRetrait = (t) => { const r = Number(t.ligne.retrait.ms) || Number(t.t) || 0; return r > 0 && Number(maintenant) - r > JOURS_FINALISE_PROBABLE * JOUR_MS; };
  const retiresAnciens = retireAuPoint.filter(vieuxRetrait);
  const confirmer = [...retireAuPoint.filter((t) => !vieuxRetrait(t)), ...fin.filter((t) => attendValidation(t) && !finaliseProbable(t, maintenant))];
  const termines = fin.filter((t) => !attendValidation(t));
  // Retiré il y a plus de 21 jours, finalisation pas relue : « Sûrement finalisés · à relire » (jamais compté comme finalisé prouvé).
  const probables = [...probablesFin, ...retiresAnciens];
  const retours = p.retours || [];
  const colis = p.retirer || [], verif = p.verif || [];
  // (19 déc. nuit) La puce « À retirer » = les VRAIS colis à retirer (`compte`), le même nombre que le héros « Colis à retirer » ;
  // les « à vérifier » (colis non comptés, règle des points, achats « au point » sans colis) ont LEUR groupe et LEUR nombre
  // (`n.aVerifier`), dans le même onglet. Le total les compte une fois.
  const comptes = colis.filter((c) => c && c.compte);
  const pretsComptes = prets.filter((t) => t.ligne.pretVinted.compte).length;
  const n = { retirer: comptes.length + pretsComptes, doubles: prets.length - pretsComptes, aVerifier: (colis.length - comptes.length) + verif.length + auPoint.length, route: route.length,
    confirmer: confirmer.length, termines: termines.length, probables: probables.length, annules: (p.annules || []).length, retours: retours.length };
  return { colis, comptes, verif, prets, auPoint, route, confirmer, termines, probables, annules: p.annules || [], retours, n,
    // (27 déc., audit : « Tous 2 543 » pour 2 539 achats) un `n.doubles` par carte sans achat relié est déjà là par ELLE : une fois.
    total: n.retirer + n.doubles - Math.min(n.doubles, comptes.filter((c) => !c.tx).length) + n.aVerifier + n.route + n.confirmer + n.termines + n.probables + n.annules + n.retours };
}
// Toujours les mêmes, à la même place (27 déc. : un onglet qui apparaît pousse les autres).
export const ongletsMontres = (n, choisi = '', cles = ONGLETS_ACHATS) => cles.slice();
// « À retirer » s'ouvre d'abord dès que quelque chose attend (sa demande) ; sinon le choix de la visite ; sinon « En route ».
export const ongletOuvert = (choixVisite, n) => choixVisite || (n && (n.retirer > 0 || n.aVerifier > 0 || n.doubles > 0) ? 'retirer' : 'route');

// (30 déc., Julien : « des litiges où j'ai reçu l'argent… ils vont dans annulé ») Les « Retours et litiges » (src/achats/retoursUnis.js) dont le
// remboursement est PROUVÉ (`etapeRetour` ⇒ 'rembourse' : la carte de retour lue « remboursé », ou le colis reparti remboursé) passent dans
// « Annulé ». Un litige encore ouvert reste un litige ; jamais déduit d'une absence.
export function partagerRetours(liste) {
  const ouverts = [], rembourses = [];
  for (const e of liste || []) { if (!e) continue; (e.etape === 'rembourse' ? rembourses : ouverts).push(e); }
  return { ouverts, rembourses };
}
