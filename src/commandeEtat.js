// ════════════════════════════════════════════════════════════════════════════
//  LE CYCLE D'UNE COMMANDE — UNE RÈGLE, TROIS LECTEURS (8 déc., ext. 5.583)
// ════════════════════════════════════════════════════════════════════════════
// Julien, 8 déc. : « toutes les commandes doivent être logiques et parfaites ». La SOURCE est ce fichier ; le bloc
// <commande-etat-regle> est recopié TEL QUEL par `node scripts/recopie-commande-etat.cjs` dans
//   · vinted-sync-extension/background.js (le panneau « Commandes ») ;
//   · api/_lib/commande-etat.js (le serveur) — copie du fichier entier.
// `node scripts/recopie-commande-etat.cjs --verifie` (et `audit-commande-etat.cjs`) échoue si une copie diffère.
// Jamais modifier une copie à la main.
//
// Ce que la règle dit (fonctions PURES, aucune lecture) :
//   · les états, dans l'ordre : payee · bordereau_a_creer · bordereau_pret · deposee · en_route · point_relais · livree ·
//     finalisee ; à part : annulee · retour · litige · a_verifier (forme jamais vue) ;
//   · une LECTURE (liste des ventes, transaction relue, dépôt chez le transporteur…) donne un état par ses champs MACHINE
//     d'abord (`transaction_user_status`, code numérique 450/440), le texte de Vinted ensuite ; rien de reconnu ⇒ a_verifier ;
//   · plusieurs lectures : la plus FRAÎCHE gagne, mais un état ne recule jamais (une lecture plus vieille ou périmée qui
//     dit moins est ignorée) — sauf si Vinted dit annulation, retour ou litige ;
//   · un filtre et un seul par état ; les gestes permis découlent de l'état SEUL (commander : bordereau_a_creer ;
//     imprimer : bordereau_pret ; rien sur finalisee / annulee), et un geste refusé dit pourquoi (un code, 1–3 mots) ;
//   · le tri : ce qui est à faire d'abord (date limite LUE la plus proche, puis sans date), puis les problèmes, puis le
//     reste ; à rang égal, la plus récente. Aucune date limite n'est inventée ici.
// L'identité d'une commande est son n° de transaction (CLAUDE.md §5) : la règle ne reçoit jamais un titre.

// <commande-etat-regle>
const CMD_ETATS = ['payee', 'bordereau_a_creer', 'bordereau_pret', 'deposee', 'en_route', 'point_relais', 'livree', 'finalisee'];
const CMD_A_PART = ['annulee', 'retour', 'litige', 'a_verifier'];
const CMD_FILTRES = ['sans_bord', 'bord_pret', 'en_route', 'terminees', 'litiges', 'retours', 'annulees', 'problemes'];   // 5.817 : litiges, retours, annulées à part ; `problemes` = « à vérifier » seul
const CMD_RANG = { payee: 0, attente_envoi: 1, bordereau_a_creer: 1, bordereau_pret: 2, deposee: 3, en_route: 4, point_relais: 5, livree: 6, finalisee: 7 };
function cmdTexte(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
// Une lecture ⇒ un état (ou 'attente_envoi' : à envoyer, le bordereau se décide par le fait `bordereau`), ou 'a_verifier'.
function cmdLecture(l) {
  if (!l || typeof l !== 'object') return 'a_verifier';
  if (l.depose === true) return 'deposee';
  const tus = cmdTexte(l.tus), code = Number(l.code), t = cmdTexte(l.titre);
  if (tus === 'failed' || /annul|cancel|rembours|paiement a echou|echec du paiement/.test(t)) return 'annulee';
  if (/suspend/.test(t)) return 'litige';   // 5.817 : Vinted enquête, rien n'est annulé (src/ventes/quatreCases.js) ; toujours hors de l'argent (PAS_UNE_VENTE)
  if (code === 440 || /\bretour\b|return|non reclam/.test(t)) return 'retour';
  if (/litige|reclamation|probleme signale|dispute/.test(t)) return 'litige';
  if (tus === 'completed' || code === 450 || /finalis|commande terminee|vente cloturee/.test(t)) return 'finalisee';
  if (/\blivre(e)?\b|\bremise?\b|receptionn/.test(t)) return 'livree';
  if (/disponible|a retirer|arrive au point|attend.{0,20}retrait|pret a etre retire/.test(t)) return 'point_relais';
  if (/transit|achemin|en route|en cours de livraison|expedie/.test(t)) return 'en_route';
  if (/depose/.test(t)) return 'deposee';
  // 5.818 (28 déc., matrice des états) `waiting` sur une VENTE : Vinted n'attend rien du vendeur — jamais « à envoyer » ni un
  // bordereau à imprimer, même sous la copie figée « Bordereau envoyé au vendeur » (la vente en litige de Julien) ; en route.
  if (tus === 'waiting') return 'en_route';
  if (tus === 'needs_action' || /bordereau\s+envoye\s+au\s+vendeur|bordereau\s+d.envoi\s+command|commande\s+du\s+bordereau|a expedier|a envoyer/.test(t)) return 'attente_envoi';
  if (/paiement.{0,12}(valid|accept)|\bpaye(e)?\b/.test(t)) return 'payee';
  return 'a_verifier';
}
// Les lectures d'UNE commande (même n° de transaction) ⇒ son état. `faits.bordereau` : le PDF rangé (true), absent (false),
// pas su (null/undefined). Rend { etat, inconnu } — `inconnu` : aucune lecture reconnue (forme jamais vue).
function cmdFusion(lectures, faits) {
  const ls = (Array.isArray(lectures) ? lectures : []).filter((l) => l && typeof l === 'object').slice().sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));
  let cur = null;
  for (const l of ls) {
    const e = cmdLecture(l);
    if (e === 'a_verifier') continue;
    if (!cur) { cur = e; continue; }
    if (cur === 'annulee') continue;                                   // une annulation ne se défait pas
    if (e === 'annulee' || e === 'retour' || e === 'litige') { cur = e; continue; }   // Vinted le dit : il passe devant
    if (cur === 'retour' || cur === 'litige') { if (e === 'finalisee') cur = e; continue; }
    if (CMD_RANG[e] >= CMD_RANG[cur]) cur = e;                         // jamais en arrière
  }
  const b = faits && typeof faits === 'object' ? faits.bordereau : null;
  if (cur === 'attente_envoi') cur = b === true ? 'bordereau_pret' : 'bordereau_a_creer';
  return { etat: cur || 'a_verifier', inconnu: !cur };
}
function cmdFiltre(etat) {
  if (etat === 'payee' || etat === 'bordereau_a_creer') return 'sans_bord';
  if (etat === 'bordereau_pret') return 'bord_pret';
  if (etat === 'deposee' || etat === 'en_route' || etat === 'point_relais') return 'en_route';
  if (etat === 'livree' || etat === 'finalisee') return 'terminees';
  if (etat === 'litige') return 'litiges';
  if (etat === 'retour') return 'retours';
  if (etat === 'annulee') return 'annulees';
  return 'problemes';
}
// Les gestes permis par l'état SEUL ; `pourquoi` : le code du refus (dit en 1–3 mots par l'écran).
function cmdActions(etat) {
  const commander = etat === 'bordereau_a_creer', imprimer = etat === 'bordereau_pret';
  const pourquoi = commander ? 'pas_de_bordereau' : imprimer ? 'deja_pret' : etat === 'payee' ? 'paiement'
    : etat === 'finalisee' ? 'terminee' : etat === 'annulee' ? 'annulee' : etat === 'retour' ? 'retour' : etat === 'litige' ? 'litige'
    : etat === 'a_verifier' ? 'a_verifier' : 'deja_parti';
  return { commander, imprimer, pourquoi };
}
// L'ancien vocabulaire du panneau (`etat` des lignes), tiré du nouvel état — jamais l'inverse.
function cmdAncien(etat) {
  if (etat === 'payee' || etat === 'bordereau_a_creer' || etat === 'bordereau_pret') return 'a_expedier';
  if (etat === 'deposee' || etat === 'en_route' || etat === 'point_relais') return 'en_route';
  if (etat === 'livree' || etat === 'finalisee' || etat === 'annulee') return etat;
  return 'a_verifier';
}
const CMD_GROUPE = { sans_bord: 0, bord_pret: 0, litiges: 1, retours: 1, problemes: 1, en_route: 2, terminees: 3, annulees: 3 };
// Le tri : groupe (à faire, problèmes, en route, terminées) ; dans « à faire », la date limite LUE la plus proche d'abord
// (sans date limite : après) ; puis la plus récente. `limite` : un horodatage (ms) lu dans l'e-mail ou chez Vinted, sinon null.
function cmdTri(a, b) {
  const ga = CMD_GROUPE[cmdFiltre(a && a.cmd)], gb = CMD_GROUPE[cmdFiltre(b && b.cmd)];
  if (ga !== gb) return ga - gb;
  if (ga === 0) {
    const la = Number(a.limite) > 0 ? Number(a.limite) : Infinity, lb = Number(b.limite) > 0 ? Number(b.limite) : Infinity;
    if (la !== lb) return la < lb ? -1 : 1;
  }
  return (Number(b && b.date) || 0) - (Number(a && a.date) || 0);
}
// Les compteurs : un par filtre, chaque commande dans UN seul ; `tous` = la somme (rien compté deux fois).
function cmdComptes(lignes) {
  const n = Object.fromEntries(CMD_FILTRES.map((k) => [k, 0]));
  for (const x of Array.isArray(lignes) ? lignes : []) n[cmdFiltre(x && x.cmd)]++;
  n.tous = CMD_FILTRES.reduce((s, k) => s + n[k], 0);
  return n;
}
// </commande-etat-regle>

export { CMD_ETATS, CMD_A_PART, CMD_FILTRES, CMD_RANG, cmdTexte, cmdLecture, cmdFusion, cmdFiltre, cmdActions, cmdAncien, cmdTri, cmdComptes };
