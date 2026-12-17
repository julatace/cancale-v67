// ═══════════════════════════════════════════════════════════════════════════
// « PREMIERS PAS » — LE PREMIER JOUR GUIDÉ, LA RÈGLE (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : un nouveau vendeur est accompagné pas à pas jusqu'à « tout est capté ». Dix étapes, chacune cochée
// SEULE quand VRM le CONSTATE par une donnée réellement reçue — jamais sur un clic « c'est fait ». « Pas su » n'est
// jamais « fait » (§5). Un bouton mène au geste.
//
// Module PUR (aucune lecture, aucun React) : `scripts/audit-premiers-pas.cjs` l'exécute (et le mute). Il ne recalcule
// rien de ce que d'autres règles savent déjà :
//   · extension et « Brancher VRM » = les étapes `installer` et `connecter` de src/brancher/etatBrancher.js (la page
//     « Brancher VRM » dit la même chose, au même moment) ;
//   · un compte Vinted est LU quand une ligne `harvest_{uid}_*` existe (la date de capture, `lireCapturesDetail`) ;
//   · son rôle (vente · achats · perso) : src/rolesComptes.js ;
//   · Leboncoin : « Mes annonces » lues de CE compte (`annoncesLues`, src/comptesLies.js — une session vue ne suffit pas) ;
//     Vestiaire : une lecture de CE compte (`lu`) ; eBay : un compte relié au registre, pas délié ;
//   · Kops : une ligne `harvest_*_achats_tiers_*` rangée par l'extension ;
//   · e-mails : une adresse PROUVÉE (api/email-rattacher `mode=preuves`, `etat: 'prouvee'`) ;
//   · abonnement : l'état lu du serveur (src/abonnement/etatAbonnement.js) — essai ou abonnement en cours.
//
// Les états d'une étape :
//   'fait'       prouvé par une donnée reçue ;
//   'afaire'     on SAIT qu'il manque quelque chose (le geste le dit) ;
//   'attend'     elle suppose l'étape d'avant (l'extension) : rien à faire ici tant qu'elle n'est pas faite ;
//   'lecture'    on lit encore (`undefined`) ;
//   'passu'      la lecture a échoué (`null`) — JAMAIS compté comme fait ;
//   'facultatif' rien de demandé (Kops pas utilisé, aucun compte d'achat) — hors du compte ;
//   'inutile'    il ne vend pas sur ce site — hors du compte.
// ═══════════════════════════════════════════════════════════════════════════

export const ETAPES_PREMIERS_PAS = Object.freeze(['extension', 'brancher', 'vinted', 'achats', 'leboncoin', 'vestiaire', 'ebay', 'kops', 'emails', 'abonnement', 'installer', 'prix', 'bordereau', 'urssaf']);
// (17 déc., accompagnement-app — Julien : « que tout soit beaucoup plus accompagné ») LES PREMIERS GESTES : après les sites,
// trois gestes de tous les jours, cochés SEULS sur la donnée synchronisée (la ligne `main`, lue du nuage) :
//   · `prix`      un prix d'achat posé sur un article (`vinted_buyprice_by_num` ou le prix de la fiche) ; aucun article ⇒ `attend` ;
//   · `bordereau` un bordereau imprimé (`vinted_bords_printed`, `vrm_vc_imprimes`) ; aucun colis à poster ⇒ `attend` ;
//   · `urssaf`    un statut fiscal CHOISI (`vinted_regime`, jamais deviné — src/profilFiscal.js).
// Le nuage pas encore lu ⇒ `lecture` ; sa lecture ratée ⇒ `passu` (jamais « fait », jamais « à faire » inventé).
export const ETAPES_GESTES = Object.freeze(['prix', 'bordereau', 'urssaf']);
// (17 déc., revue du coordinateur — « les vendeurs Leboncoin, eBay, Vestiaire ») « RELIER TES SITES » : une rangée par site
// CHOISI, chacune son geste (eBay : la connexion officielle ; Leboncoin, Vestiaire, Vinted : ouvrir le site avec l'extension).
export const ETAPES_SITES = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
// (17 déc., Julien : « un tuto pour mettre l'application sur l'écran d'accueil, c'est souvent sur Safari sur iPhone »)
// METTRE VRM SUR L'ÉCRAN D'ACCUEIL : une étape de CET appareil (src/installer/tuto.js), seulement au téléphone ou à la
// tablette (`cas` null = ordinateur ⇒ pas d'étape). Ouverte depuis l'écran d'accueil ⇒ « fait », seule. Rangée en tête
// des premiers gestes.
export const ETAPES_APPAREIL = Object.freeze(['installer']);
export const ETATS_PREMIERS_PAS = Object.freeze(['fait', 'afaire', 'attend', 'lecture', 'passu', 'facultatif', 'inutile']);
export const HORS_COMPTE = Object.freeze(['facultatif', 'inutile']);
// La carte d'Aujourd'hui partage le « × » de « Bien démarrer » (src/bienDemarrer/regle.js) : fermée une fois, pour de bon.
// La date de début vit dans ./debut.js (un module de quelques octets) : App.jsx la lit au démarrage sans charger cette règle
// (budget de vitesse : la règle reste dans le morceau de la page, chargé à la demande).
import { DEBUT_PREMIERS_PAS } from './debut.js';
export { DEBUT_PREMIERS_PAS };
// Les liens des gestes « ouvre le site » (jamais un lien inventé : les adresses que l'extension lit).
export const LIENS_PREMIERS_PAS = Object.freeze({
  vinted: 'https://www.vinted.fr/',
  leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces',
  vestiaire: 'https://www.vestiairecollective.com/',
  kops: 'https://kops.gg/',
});
// Le geste de chaque étape (un bouton chacun, `pp.b.<geste>`).
export const GESTES_PREMIERS_PAS = Object.freeze({
  extension: 'extension', brancher: 'brancher', vinted: 'vinted', achats: 'comptes', leboncoin: 'leboncoin',
  vestiaire: 'vestiaire', ebay: 'ebay', kops: 'kops', emails: 'emails', abonnement: 'abonnement',
  installer: 'installer', prix: 'prix', bordereau: 'bordereau', urssaf: 'urssaf',
});

// La liste fermée des boutons (`pp.b.<geste>`, déclarée dans scripts/audit-traduction.cjs).
export const BOUTONS_PREMIERS_PAS = Object.freeze(['extension', 'brancher', 'vinted', 'comptes', 'leboncoin', 'vestiaire', 'ebay', 'kops', 'emails', 'abonnement', 'installer', 'prix', 'bordereau', 'urssaf']);

const e = (cle, etat, x = {}) => ({ cle, etat, geste: GESTES_PREMIERS_PAS[cle], raison: '', ...x });
const nb = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const luA = (v) => { const t = nb(v); return t != null && t > 0; };
const vendSur = (plateformes, site) => (Array.isArray(plateformes) ? plateformes.includes(site) : site === 'vinted');

// Une étape de src/brancher/etatBrancher.js traduite (mêmes preuves, mêmes états).
function depuisBrancher(cle, b, x = {}) {
  if (!b || typeof b !== 'object' || b.etat === 'lecture') return e(cle, 'lecture', x);
  // (17 déc., audit UX n° 3 — « pas su » ou dépassée ne s'affiche jamais « Fait ») Une extension qui répond mais n'est pas à la
  // version attendue (`maj`, la même règle que la fenêtre « Mets ton extension à jour » de l'ordinateur) : à mettre à jour.
  if (b.etat === 'fait' && b.raison === 'maj') return e(cle, 'afaire', { ...x, raison: 'maj' });
  if (b.etat === 'fait') return e(cle, 'fait', { ...x, raison: b.raison || '' });
  if (b.etat === 'passu') return e(cle, 'passu', { ...x, raison: b.raison || '' });
  if (b.attend || b.raison === 'attend') return e(cle, 'attend', x);
  return e(cle, 'afaire', { ...x, raison: b.raison || '' });
}

const roleDe = (roles, uid) => { const v = roles && typeof roles === 'object' && !Array.isArray(roles) ? roles[String(uid)] : null; return v === 'achats' || v === 'perso' ? v : 'vente'; };

// Des comptes et leur preuve de lecture : `n` lus sur `total`. `lus` : { uid: ms } (undefined on lit · null pas su).
function comptesLus(cle, liste, lus, { requis = true, siVide = 'afaire', attend = false } = {}) {
  if (!requis && (liste === undefined || !Array.isArray(liste))) return e(cle, siVide === 'facultatif' ? 'facultatif' : 'inutile');
  if (liste === undefined) return e(cle, 'lecture');
  if (!Array.isArray(liste)) return e(cle, 'passu', { raison: 'comptes' });
  if (!liste.length) return siVide === 'facultatif' ? e(cle, 'facultatif') : siVide === 'inutile' ? e(cle, 'inutile') : e(cle, attend ? 'attend' : 'afaire', { raison: 'aucun', n: 0, total: 0 });
  if (lus === undefined) return e(cle, 'lecture', { total: liste.length });
  if (!lus || typeof lus !== 'object') return e(cle, 'passu', { raison: 'lectures', total: liste.length });
  const faits = liste.filter((c) => luA(lus[String(c.id)]));
  const n = faits.length, total = liste.length;
  if (n === total) return e(cle, 'fait', { n, total });
  const manque = liste.find((c) => !luA(lus[String(c.id)]));
  return e(cle, attend ? 'attend' : 'afaire', { raison: n ? 'manque' : 'jamais', n, total, compte: manque ? String(manque.nom || '') : '' });
}

// f = {
//   brancher: { installer, connecter } — deux étapes de etatBrancher (ou undefined tant qu'on lit) ;
//   telephone: true sur un téléphone (l'extension y lit avec Orion, sans agir) ;
//   plateformes: ['vinted', …] | null (rien choisi : Vinted seul est attendu) ;
//   vinted: [{ vinted_user_id, login }] | undefined | null ; roles: `vrm_roles_comptes` ; lus: { uid: ms } | undefined | null ;
//   leboncoin, vestiaire, ebay: listes de src/comptesLies.js | undefined | null ;
//   kops: lignes `harvest_*_achats_tiers_*` projetées | undefined | null ;
//   emails: réponse de `mode=preuves` | undefined | null ;
//   abonnement: etatAbonnement(x) (`chargement` · `pas-su` · …) ;
//   gestes: { prix, articles, imprimes, aPoster, regime } | undefined (nuage pas lu) | null (lecture ratée) ;
//     prix : articles qui portent un prix d'achat · articles : fiches · imprimes : bordereaux imprimés ·
//     aPoster : colis à poster publiés par Ventes (`vrm_colis_aposter.total`, null = pas su) · regime : statut choisi ou null.
// }
export function etapesPremiersPas(f = {}) {
  const b = f.brancher || {};
  const ext = depuisBrancher('extension', b.installer, { telephone: !!f.telephone });
  const br = depuisBrancher('brancher', b.connecter);
  const sansExtension = ext.etat !== 'fait' || br.etat !== 'fait';

  // Vinted : chaque compte de VENTE lu au moins une fois (un onglet vinted.fr ouvert, connecté à lui).
  const vinted = f.vinted === undefined ? undefined : Array.isArray(f.vinted) ? f.vinted.filter((a) => a && a.vinted_user_id != null).map((a) => ({ id: String(a.vinted_user_id), nom: String(a.login || ''), role: roleDe(f.roles, a.vinted_user_id) })) : null;
  const vente = Array.isArray(vinted) ? vinted.filter((c) => c.role !== 'achats') : vinted;
  const achats = Array.isArray(vinted) ? vinted.filter((c) => c.role === 'achats') : vinted;
  const vendVinted = vendSur(f.plateformes, 'vinted');
  const etVinted = comptesLus('vinted', vente, f.lus, { requis: vendVinted || (Array.isArray(vente) && vente.length > 0), siVide: vendVinted ? 'afaire' : 'inutile', attend: sansExtension });
  // Comptes d'achat : facultatif tant qu'aucun compte n'est marqué « achats » (Mes comptes) ; sinon chacun lu.
  const etAchats = comptesLus('achats', achats, f.lus, { requis: Array.isArray(achats) && achats.length > 0, siVide: 'facultatif', attend: sansExtension });

  // Leboncoin et Vestiaire : choisis dans « Où vends-tu ? », ou un compte déjà vu ⇒ demandés.
  const site = (cle, liste, preuve) => {
    const vend = vendSur(f.plateformes, cle);
    const requis = vend || (Array.isArray(liste) && liste.length > 0);
    if (!requis) return e(cle, 'inutile');
    const lus = Array.isArray(liste) ? Object.fromEntries(liste.map((c) => [String(c.id), preuve(c)])) : liste;
    return comptesLus(cle, Array.isArray(liste) ? liste.map((c) => ({ id: String(c.id), nom: String(c.nom || '') })) : liste, lus, { siVide: 'afaire', attend: sansExtension });
  };
  const etLbc = site('leboncoin', f.leboncoin, (c) => c.annoncesLues);
  const etVc = site('vestiaire', f.vestiaire, (c) => c.lu);

  // eBay : sa connexion officielle (jamais l'extension) — un compte relié au registre, pas délié.
  let etEbay;
  { const L = f.ebay, vend = vendSur(f.plateformes, 'ebay');
    const requis = vend || (Array.isArray(L) && L.length > 0);
    if (!requis) etEbay = e('ebay', 'inutile');
    else if (L === undefined) etEbay = e('ebay', 'lecture');
    else if (!Array.isArray(L)) etEbay = e('ebay', 'passu', { raison: 'comptes' });
    else if (L.some((c) => c && !c.delie && !c.implicite)) etEbay = e('ebay', 'fait', { n: L.filter((c) => c && !c.delie && !c.implicite).length });
    else etEbay = e('ebay', 'afaire', { raison: L.some((c) => c && c.delie) ? 'delie' : 'aucun' }); }

  // Kops : facultatif — fait dès qu'une lecture de l'outil est rangée.
  const etKops = f.kops === undefined ? e('kops', 'facultatif', { lecture: true }) : !Array.isArray(f.kops) ? e('kops', 'facultatif', { passu: true })
    : f.kops.length ? e('kops', 'fait', { facultatif: true }) : e('kops', 'facultatif');

  // E-mails : au moins une adresse de réception PROUVÉE.
  let etMails;
  { const p = f.emails;
    if (p === undefined) etMails = e('emails', 'lecture');
    else if (!p || typeof p !== 'object') etMails = e('emails', 'passu', { raison: 'preuves' });
    else if (p.cloisonnee === false) etMails = e('emails', 'inutile');
    else {
      const ad = p.adresses && typeof p.adresses === 'object' ? Object.values(p.adresses) : [];
      const n = ad.filter((a) => a && a.etat === 'prouvee').length;
      etMails = n ? e('emails', 'fait', { n }) : e('emails', 'afaire', { raison: ad.length ? 'aprouver' : 'aucune' });
    } }

  // Abonnement : l'essai (3 jours) ou un abonnement en cours, tel que le serveur le dit.
  let etAbo;
  { const a = f.abonnement && typeof f.abonnement === 'object' ? f.abonnement.etat : undefined;
    if (a === undefined || a === 'chargement') etAbo = e('abonnement', 'lecture');
    else if (a === 'pas-su') etAbo = e('abonnement', 'passu');
    else if (a === 'essai' || a === 'essai-resilie' || a === 'actif' || a === 'resilie' || a === 'proprietaire') etAbo = e('abonnement', 'fait', { raison: a, jours: f.abonnement.jours });
    else if (a === 'non-branche') etAbo = e('abonnement', 'inutile');
    else etAbo = e('abonnement', 'afaire', { raison: a }); }

  return [ext, br, etVinted, etAchats, etLbc, etVc, etEbay, etKops, etMails, etAbo, ...etapesInstaller(f.installer), ...etapesGestes(f.gestes)];
}

// Mettre VRM sur l'écran d'accueil (17 déc.) : `i` = { cas } lu ici (src/installer/tuto.js `lireInstallerIci`).
export function etapesInstaller(i) {
  if (!i || typeof i !== 'object' || !i.cas) return [];
  if (i.cas === 'installee') return [e('installer', 'fait')];
  return [e('installer', 'afaire', { raison: i.cas })];
}

// Les trois premiers gestes (17 déc.). Une case ne se coche que sur la donnée LUE du nuage.
export function etapesGestes(g) {
  if (g === undefined) return ETAPES_GESTES.map((cle) => e(cle, 'lecture'));
  if (!g || typeof g !== 'object') return ETAPES_GESTES.map((cle) => e(cle, 'passu', { raison: 'nuage' }));
  const n = (v) => { const t = nb(v); return t != null && t > 0 ? t : 0; };
  const prix = n(g.prix) ? e('prix', 'fait', { n: n(g.prix) })
    : nb(g.articles) === 0 ? e('prix', 'attend', { raison: 'article' })
    : nb(g.articles) == null ? e('prix', 'passu', { raison: 'articles' })
    : e('prix', 'afaire', { n: 0, total: n(g.articles) });
  const bord = n(g.imprimes) ? e('bordereau', 'fait', { n: n(g.imprimes) })
    : n(g.aPoster) ? e('bordereau', 'afaire', { n: n(g.aPoster) })
    : e('bordereau', 'attend', { raison: 'vente' });
  const urssaf = typeof g.regime === 'string' && g.regime ? e('urssaf', 'fait', { raison: g.regime }) : e('urssaf', 'afaire');
  return [prix, bord, urssaf];
}

// Une étape COMPTE (requise) : ni facultative, ni inutile.
export const requise = (x) => !!x && !HORS_COMPTE.includes(x.etat) && !x.facultatif;

// L'état de la liste : `faites` sur `total` (requises seulement), `courante` (la première requise pas faite qu'on peut
// faire maintenant), `fini` (toutes PROUVÉES), `enLecture` (une requise se lit encore : on ne conclut rien).
export function etatPremiersPas(etapes) {
  const L = Array.isArray(etapes) ? etapes : [];
  const req = L.filter(requise);
  const faites = req.filter((x) => x.etat === 'fait').length;
  const enLecture = req.some((x) => x.etat === 'lecture');
  // (17 déc.) Dans l'ORDRE : la première requise ni faite ni en attente. Si elle se lit encore, rien n'est désigné (« Je
  // vérifie… ») : le robot ne montre pas une étape plus loin pour sauter en arrière quand la lecture conclut (rien ne bouge).
  // (revue 4 de #2158) Le robot suit l'ORDRE DE L'ÉCRAN : « Étapes », puis « Relier tes sites », puis « Tes premiers gestes ».
  // Ainsi l'étape suivante est la rangée d'en dessous, dans le même groupe tant qu'il en reste : rien ne saute (CLS 0).
  const rang = (x) => (ETAPES_GESTES.includes(x.cle) || ETAPES_APPAREIL.includes(x.cle) ? 2 : ETAPES_SITES.includes(x.cle) ? 1 : 0);
  const ordre = req.map((x, i) => [x, i]).sort((a, b) => rang(a[0]) - rang(b[0]) || a[1] - b[1]).map((p) => p[0]);
  const prem = ordre.find((x) => x.etat !== 'fait' && x.etat !== 'attend');
  const courante = prem ? (prem.etat === 'lecture' ? null : prem.cle) : ((ordre.find((x) => x.etat !== 'fait') || {}).cle || null);
  // (revue 4 de #2158) `place` : la rangée que le robot dit, même pendant sa lecture. La liste la tait du montage à la fin :
  // aucune rangée ne réapparaît le temps d'une lecture pour repartir ensuite (CLS 0).
  const place = prem ? prem.cle : courante;
  return { etapes: L, faites, total: req.length, courante, place, enLecture, fini: req.length > 0 && faites === req.length && !enLecture };
}

// La carte discrète d'Aujourd'hui : un compte NOUVEAU (jamais le propriétaire, ni « pas su »), hors exemple, pas fermée
// (son « × », pour de bon), quand « Bien démarrer » n'est plus là (ses trois étapes faites : une carte à la fois), tant
// que ce n'est pas fini — et jamais pendant une lecture (rien ne clignote).
// `parcours` : le parcours plein écran d'un nouveau (src/parcoursNouveau/, tel que `lireParcoursNouveau` le rend). UN accueil à la
// fois (revue de #2117) : tant qu'il est commencé et pas fini (ni mis de côté), c'est LUI l'accueil — la carte se tait ; à sa
// fin il mène à la page « Premiers pas » (App.jsx, `fermerParcoursNouveau`), puis la carte prend le relais.
// `coupe` (17 déc.) : Paramètres → Aide → « Premiers pas » éteint (`vrm_aides_accueil.off.premiersPas`) ⇒ jamais.
export function carteAMontrer({ etat, reglage = null, proprietaire, inscritLe = '', exemple = false, bienDemarrer = false, parcours = null, coupe = false, debut = DEBUT_PREMIERS_PAS } = {}) {
  if (coupe || exemple || proprietaire !== false || bienDemarrer) return false;
  if (parcours && typeof parcours === 'object' && parcours.fini !== true && !parcours.plusTard) return false;
  const j = (/^(\d{4}-\d{2}-\d{2})/.exec(String(inscritLe || '')) || [])[1] || '';
  if (!j || j < debut) return false;
  if (reglage && typeof reglage === 'object' && reglage.masque) return false;
  if (!etat || etat.enLecture || etat.fini || !etat.total) return false;
  return true;
}

// La clé de la phrase courte (≤ 8 mots) d'une étape : `pp.s.<cle>.<etat|raison>` d'abord, sinon `pp.s.<etat>`.
export function clePhrase(x) {
  if (!x) return 'pp.s.lecture';
  if (x.etat === 'fait') return x.cle === 'abonnement' && /^essai/.test(x.raison) ? 'pp.s.abonnement.essai' : x.cle === 'extension' && x.telephone ? 'pp.s.extension.telephone' : 'pp.s.fait';
  if (x.etat === 'afaire') {
    if (x.raison === 'aucun' || x.raison === 'aucune' || x.raison === 'aprouver' || x.raison === 'delie' || x.raison === 'maj') return `pp.s.${x.cle}.${x.raison}`;
    if (x.raison === 'manque' || x.raison === 'jamais') return x.compte ? 'pp.s.compte' : 'pp.s.compteSans';
    return `pp.s.${x.cle}.afaire`;
  }
  if (x.etat === 'attend' && (x.raison === 'article' || x.raison === 'vente')) return `pp.s.${x.cle}.attend`;
  if (x.etat === 'facultatif' && x.cle === 'kops') return x.passu ? 'pp.s.passu' : 'pp.s.kops.facultatif';
  if (x.etat === 'facultatif') return `pp.s.${x.cle}.facultatif`;
  return `pp.s.${x.etat}`;
}
