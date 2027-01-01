// ── LA VITRINE D'ACHATS (4 déc., chantier A2 — Julien choisit la maquette « c » : « Le c est bien ») ───────────────────────
// Un écran qui se lit d'un coup d'œil, au téléphone comme à l'ordinateur :
//   1. sous le grand titre (posé par la coque) : « Décembre · 252 € pour 9 paires » — le montant du MOIS, la même règle que la
//      case « Dépensé » d'avant (passée par l'écran : `mois`), « au moins » quand une part n'est pas lue, « — » si rien n'est sûr ;
//   2. des pastilles de tri « À retirer · En route · À relier » : une pastille n'existe que si son nombre est > 0, et la rangée
//      entière disparaît quand une seule catégorie a quelque chose (« la barre en haut sert à rien si c'est pour un seul colis ») ;
//   3. À RETIRER : rien n'est calculé ici. Les points et leurs colis sont ceux de la section « À retirer » (`pointsARetirer` sur
//      `pickupUnion`, publiés par src/achats/vitrineRetraits.js) ; le comptoir des codes est le même (`Guichet`). (4 déc. soir,
//      Julien : plus de grosses cases) une RANGÉE en longueur par colis COMPTÉ — photo, titre · taille, prix, point et heure, le
//      code en gros et le QR (s'il est fourni — jamais fabriqué) ; un colis « à vérifier » (retourné, date passée…) n'est jamais
//      proposé : « N colis à vérifier » mène au tableau détaillé ;
//   4. les paires en route ou arrivées en GRILLE (2 colonnes au téléphone, 5 à l'ordinateur) : photo, titre · taille, une ligne
//      grise d'état, le prix. Recherche et tri gardés ; « Tableau détaillé » ramène l'écran d'avant.
// UN SEUL NOMBRE PAR CHOSE : « À retirer » = les colis COMPTÉS des points (`colisDuPoint`), la même règle que la section et le
// widget ; un achat que Vinted dit « au point relais » sans preuve d'arrivée n'est pas « à retirer » : il reste « En route »
// (« arrivée à confirmer »), jamais compté deux fois. Code et relais par identité seulement (ceux du colis du point).
import React from 'react';
import { envoyerRetrait } from '../../colis/envoyerRetrait.js';
import { tr, localeCourante } from '../../i18n/index.js';
import { colisDuPoint as colisDesCartes, colisCompte, trierPoints, grouperParPointTransporteur } from '../../retraitsVue.js';
import { rangeeRetrait } from '../../contenuColis.js';
import { Guichet } from '../Guichet.jsx';
import { lireRetraitsVitrine, abonnerRetraitsVitrine, poserVitrineMontee } from '../../achats/vitrineRetraits.js';
import { useTuilesSites } from '../../achats/tuilesAchatsSites.js';
import { useChoixAchats, voitSite, voitSource, voitCompte } from '../../achats/FiltreAchats.jsx';
import { publierAchatsSite } from '../../achats/nombresAchatsSites.js';   // (22 déc.) le nombre de la tuile Kops
import { useEssentiel, useLectureEcran } from '../../AttenteEcran.jsx';
import './achats-vitrine.css';
import { jourParis } from '../../dateParis.js';   // (train 7) le jour du retour, heure de Paris
import AchatsV3 from './AchatsV3.jsx';
import { troisCases } from '../../achats/troisEtats.js';
import { useNouveautes, useTempsAchats } from '../../vu/Nouveaute.jsx';   // (21 déc.) les achats nouveaux, en surbrillance
import { filtrerAchats, identiteRelier, etatLiaison } from '../../achats/filtresAchats.js';   // (22 déc.) période, montant, article relié
import { useFiltresAchats, publierEcartesAchats } from '../../achats/FiltresTuilesAchats.jsx';

// (17 déc., ci-vrai-design D7 — §5 « un colis caché est un colis perdu ») Les colis d'UN point pour la vitrine : comptés, puis TOUS les
// « à vérifier » (raison dite sur la rangée), avec ou sans code. Les cartes et le comptoir (`colisDesCartes`, src/retraitsVue.js) gardent
// la règle du 14 nov. (« pas de colis sans code » sur une carte) ; mais la vitrine n'a pas « Tout le détail des retraits » à côté : un colis
// arrivé sans code lu y disparaissait (« À vérifier · 3 » quand `vrm_colis_retirer` en publie 5). Ici il est dit, replié sous « À vérifier ».
const colisDuPoint = (p) => {
  const l = ((p && p.arrives) || []).filter((x) => x && !x.redirige);
  return { comptes: l.filter(colisCompte), verif: l.filter((x) => !colisCompte(x)) };
};

const jourCourt = (jour) => { try { return new Date(jour + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return jour; } };

// Les colis à retirer d'UN point, tels que la section les montre : comptés d'abord, puis les « à vérifier » qui gardent un code.
function colisVitrine(p, aides) {
  const d = colisDuPoint(p);
  const vers = (x, compte) => {
    const rg = rangeeRetrait(x) || {};
    const c = x.contenu || null;
    const tx = c && (c.etat === 'relie' || c.etat === 'retour') && c.tx ? String(c.tx) : '';
    const limite = rg.limite && rg.limite.source === 'lue' && rg.limite.jour ? rg.limite.jour : '';
    let qr = ''; try { qr = aides && aides.qrSrc ? aides.qrSrc(x) || '' : ''; } catch (_) { qr = ''; }
    let prix = ''; try { prix = aides && aides.prixDe ? aides.prixDe(x) || '' : ''; } catch (_) { prix = ''; }
    // Titre, photo, code : ceux de `rangeeRetrait` SEULEMENT (la photo n'existe que pour un achat relié par identité ; deux codes en
    // désaccord ⇒ aucun code) — jamais un champ brut du colis.
    const txLie = x.txLie ? String(x.txLie) : '';   // (21 déc.) relié sans le même n° : jamais nommé, seulement pas montré deux fois
    return { cle: String(x.cle || x.id || ''), x, p, compte, tx, txLie, titre: rg.titre || '', contenuLu: rg.titreDe === 'achat', photo: rg.photo || '', code: rg.code || '', qr, prix, limite };
  };
  return [...d.comptes.map((x) => vers(x, true)), ...d.verif.map((x) => vers(x, false))];
}

// L'état d'une ligne d'achat en mots (gris), sans rien deviner.
function etatLigne(l, cat) {
  if (cat === 'retirer') return l.limite ? tr('av.etat.avant', { date: jourCourt(l.limite) }) : tr('av.etat.auPoint');
  if (cat === 'confirmer') return tr('av.etat.aConfirmer');
  if (cat === 'route') return tr('av.etat.route');
  if (cat === 'relier') return tr('av.etat.relier');
  const s = l.statut;
  // (20 déc. soir) un achat que la règle des colis met « à vérifier » (au point d'après une liste Vinted vieille, sans n° ni code) le DIT
  // — jamais « payé » ni « à retirer ».
  if (l.etape && l.etape.aVerifier && s === 'paye') return tr('achats.etape.aVerifier');
  if (s === 'arrive') return tr('av.etat.arrive');
  if (s === 'annule') return tr('av.etat.annule');
  if (s === 'renvoyer') return tr('av.etat.renvoyer');
  // (4 déc., #1734) Un colis pas retiré, reparti chez l'expéditeur : SON état, jamais « à renvoyer ».
  // (20 déc. soir, Julien) + la date du retour dite par le transporteur (« Retourné · 12 déc. »), seulement quand elle est lue.
  if (s === 'retourne') return l.retourneAt ? tr('av.etat.retourneLe', { date: jourCourt(jourParis(l.retourneAt)) }) : tr('ac.section.retourne');
  return tr('av.etat.paye');
}

// mois : { libelle, montant (texte) | null, auMoins, n } — n : le nombre de paires du mois (null : pas su).
// lignes : les lignes d'achat de l'écran (src/ecrans/Comptabilite.jsx, `lignesP`) ; aRelier : Set des n° de transaction « à relier ».
// argent({ ordi }) : le bloc « Annulés et retours » (src/natif/ecrans/AnnulesRetours.jsx, 8 déc. : il remplace la carte « Argent à
// revenir » et le lien des remboursés) — rendu par l'écran, posé ici à SA place ; txHors : les n° de ses achats (ni à retirer ni en route).
export default function AchatsVitrine({ mois, lignes, aRelier, onOuvrir, Photo, Icon, ordi = false, argent = null, rembourses = null, txHors = null, txRetours = null,
  onRelier = null, onRecu = null, onRetirePret = null, onAjouter = null, onListe = null, onPoints = null, aucunAchat = false,
  // (21 déc., Julien) `owner` : le compte VRM (registre des achats vus) ; `lecture` : { complet, enCours, nLus, comptesKo } —
  // une liste pas finie se DIT (« en cours », ce qui est déjà lu), jamais montrée comme complète.
  owner = '', lecture = null,
  // (22 déc., achats-plateformes — Julien : « relier les achats de chaque plateforme ») `liens` : Map (identité de l'achat → nombre
  // d'articles qui la portent, `liensAchats` de Comptabilite) ; null = pas lu. `onRelierAchat(identite)` : ouvre la feuille « Relier »
  // depuis CET achat (Leboncoin, Vestiaire : `lbc:…`, `vc:…`) — c'est SON toucher sur un article qui relie (§5).
  liens = null, onRelierAchat = null,
  // (24 déc., litiges-sites) `retoursLitiges` : () ⇒ { ids: Set des n° de transaction, n } — les retours et litiges que le côté « Retours et
  // litiges · Vinted » montre au-dessus de la case Retours (src/litiges/LitigesSite.jsx) : passé tel quel à la case.
  retoursLitiges = null,
  // (27 déc.) `limites` : Map n° de transaction → jusqu'à quand signaler un problème (ms, src/achatsAVerifier.js) ; `PhotoFiche` : la photo des cartes complètes.
  limites = null, PhotoFiche = null,
  // (27 déc.) « Remettre à retirer » : `onRemettre(ligne)` ; `cochesSeuls` : les colis marqués « Retiré » qu'aucun achat ne porte ({ …, remettre }).
  onRemettre = null, cochesSeuls = [], numerosALire = [],
  // (30 déc., colisstats) `colisStats` : { emails, lireFrises } — les colis d'e-mail entrants et la lecture des frises (Comptabilite.jsx).
  colisStats = null }) {
  // L'écran Achats attend sa « carte » (src/App.jsx `ESSENTIELS_ECRAN.achats`) : c'était la carte de chiffres ; en vitrine, c'est la
  // ligne du mois. Sans ce signal, l'attente gardait la copie de l'écran par-dessus le titre (vu au banc achats-vitrine).
  useEssentiel('carte', mois ? true : undefined);
  const [ret, setRet] = React.useState(lireRetraitsVitrine);
  React.useEffect(() => abonnerRetraitsVitrine(() => setRet(lireRetraitsVitrine())), []);
  const [q, setQ] = React.useState('');
  const [tri, setTri] = React.useState('recent');
  const [guichet, setGuichet] = React.useState(null);   // { p, depart }

  const aides = ret && ret.aides;
  // (4 déc. soir, A2 — règle 11) Les achats Leboncoin, eBay, Vestiaire : publiés par leurs morceaux (src/achats/tuilesAchatsSites.js).
  const autresSites = useTuilesSites();
  // Le filtre par site de l'onglet (Toutes · Vinted · Leboncoin…) : la vitrine l'applique à ses tuiles. Les colis à retirer et la
  // ligne du mois sont ceux de Vinted (les mêmes règles qu'avant) : sous un autre site, ils se taisent (avant : la section entière).
  // (5 déc.) La rangée Plateformes · Comptes (src/achats/FiltreAchats.jsx) : plusieurs sites, plusieurs comptes. Un achat se montre si
  // SON site est coché (ou aucun) et SON compte (l'identité posée par sa lecture, jamais le nom) est coché (ou aucun).
  const { sites: sitesC, comptes: comptesC } = useChoixAchats();
  // Les colis à retirer et la ligne du mois sont ceux de Vinted : ils se taisent si Vinted n'est pas coché, ou si des comptes
  // sont cochés sans aucun compte Vinted parmi eux.
  const vintedVu = voitSite(sitesC, 'vinted') && (!comptesC.length || comptesC.some((k) => String(k).startsWith('vinted:')));
  const points = ret && ret.lu ? trierPoints((ret.points || []).filter((p) => { const d = colisDuPoint(p); return d.comptes.length + d.verif.length > 0; })) : null;
  // (7 déc., Julien : « Pour les codes de retrait, tri quand même, par point de relais s'il te plaît et par transporteur ») L'ordre
  // des codes : par POINT (nom, le point inconnu en dernier), puis par TRANSPORTEUR du colis, puis le plus récent
  // (src/retraitsVue.js `grouperParPointTransporteur`, la même règle que la liste des points). Aucun colis écarté.
  const nomTransp = (k) => { try { return (aides && aides.nomTransporteur ? aides.nomTransporteur(k) : '') || ''; } catch (_) { return ''; } };
  const groupesPoints = points ? grouperParPointTransporteur(points, { nomTransporteur: nomTransp, colisDe: colisDuPoint }) : [];
  // (8 déc.) Un colis du bloc « Annulés et retours » (reparti chez le vendeur, ou SA commande annulée — par SON n°) n'est ni à retirer
  // ni en route : il vit dans ce bloc seulement.
  const hors = (tx) => !!(tx && txHors && txHors.has(String(tx)));
  const aRetirer = points ? groupesPoints.flatMap((g) => { const parCle = new Map(colisVitrine(g.p, aides).map((c) => [c.x, c])); return g.colis.map((x) => parCle.get(x)).filter((c) => c && !hors(c.tx)); }) : [];
  // (4 déc., Julien par le coordinateur) Proposés au retrait : les colis COMPTÉS seulement. Un colis « à vérifier » (retourné,
  // date passée, sans code…) n'est jamais proposé ici : la règle est celle des points (`colisDuPoint`), la vitrine la consomme ;
  // il reste dit (« N à vérifier », sous En cours) — src/achats/troisEtats.js `troisCases` fait le partage.
  // (8 déc., cases-fixes-2 — Julien : « ça bouge quand ça charge ») Tant que les colis à retirer ne sont pas lus (Vinted vu), la
  // rangée des pastilles, les points et la grille NE SONT PAS peints : « À retirer » naissait en tête des pastilles (les autres
  // poussées de 101 px) et ses points poussaient la grille hors de l'écran (CLS 0,48 au banc cases-fixes, froid et chaud).
  // Leur place est une attente en rangées ; derrière une copie, la copie reste (`useLectureEcran`).
  const retAttend = vintedVu && !(ret && ret.lu);
  // (9 déc., onglets-v3 achats 1512) La vitrine se dit POSÉE quand sa liste est à sa hauteur finale : les colis à retirer lus (la case
  // montrée passe de « En route » à « À retirer » à ce moment-là, la liste rétrécit). Avant, posée au montage, les blocs d'après la liste
  // arrivaient avec elle et remontaient (layout-shift 0,28). Pas lus au bout de 15 s : posée quand même (les blocs ne restent jamais absents).
  const [posee, setPosee] = React.useState(false);
  // (10 déc. après-midi, banc onglets-v3 à 1512) Les annulés et les retours (le bloc, par SON n°) sortent des colis à retirer : tant
  // qu'ils ne sont pas lus (`txHors` nul), « En cours » attend aussi — sinon ses colis s'effaçaient sous les yeux (0,21 de décalage).
  const attendTout = retAttend || (vintedVu && txHors == null);
  React.useEffect(() => { if (!attendTout) { setPosee(true); return undefined; } const t = setTimeout(() => setPosee(true), 15000); return () => clearTimeout(t); }, [attendTout]);
  // (1er janv. 2027) …et derrière une copie, la copie reste tant que l'écran vrai montrerait CETTE attente (mêmes mots que `attente` donné à
  // AchatsV3) : elle cédait la place dès les colis lus, puis tout redevenait blocs gris jusqu'aux annulés (réseau lent, environ 1 s).
  useLectureEcran(attendTout && !posee);
  React.useLayoutEffect(() => { if (!posee) return undefined; poserVitrineMontee(true); return () => poserVitrineMontee(false); }, [posee]);

  // Les tuiles : chaque achat une fois. (10 déc., trois états) TOUS les achats entrent (un achat annulé dont le colis est au point
  // compris) : src/achats/troisEtats.js les range en En cours · Finalisés · Annulés et efface la tuile d'un achat montré par SON colis.
  const tuiles = React.useMemo(() => {
    const out = [];
    for (const l of lignes || []) {
      const tx = String(l.cle);
      const cat = l.statut === 'route' ? 'route' : l.statut === 'retirer' ? 'confirmer' : aRelier && aRelier.has(tx) ? 'relier' : 'autre';
      out.push({ cle: tx, cat, titre: l.titre, taille: l.champs ? (l.champs.tailleChamp || '') : '', photo: l.photo, prix: l.prix, code: '', etat: etatLigne(l, cat), num: l.num || '', ligne: l, t: l.t || 0, prixN: l.prixNombre, estimee: l.estimee || null,
        site: l.site || 'vinted', compte: l.compte || '', compteCle: l.compteCle || '', outil: l.outil || '' });   // (21 déc.) Kops : un achat Vinted, l'outil en marque   // (18 déc.) « kops » / « souk » pour un achat lu sur l'outil
    }
    for (const t of autresSites || []) out.push({ ...t, ligne: null, taille: '' });
    return out;
  }, [lignes, aRelier, autresSites]);

  // (21 déc., Julien : « je veux vraiment de la surbrillance ») LES ACHATS NOUVEAUX — (22 déc.) le registre PARTAGÉ et synchronisé de
  // tout ce qui est capté (src/vu/Nouveaute.jsx, `vrm_captes_vus`, genre « achats ») : vu sur l'iPhone, éteint sur l'ordinateur.
  // L'identité est SON n° de transaction ; le temps est le moment où l'achat entre chez Vinted (sa date LUE, jamais `updated_at`) :
  // un achat fait après l'amorce s'allume ; un vieil achat relu tard ne s'allume pas ; un achat sans date fiable ne s'allume pas.
  // (27 déc. soir, « dans En livraison je n'en vois aucune ») le temps = son ENTRÉE dans VRM (src/vu/captureAchats.js), pas sa date d'achat : un achat
  // du 20 lu le 27 est nouveau le 27. Vinted, Kops : la même règle, par compte ; une liste pas finie de lire n'apprend rien.
  const itemsCaptes = React.useMemo(() => tuiles.filter((t) => t.ligne).map((t) => ({ id: String(t.cle), compte: t.compteCle || t.outil || t.site, date: Number(t.t) > 0 ? Number(t.t) : null })), [tuiles]);
  const tempsAchats = useTempsAchats(itemsCaptes, !!(lecture && !lecture.enCours && lecture.nLus > 0) /* un compte en panne n'a simplement aucun achat ici : il n'empêche pas les autres */);
  const itemsNeufs = React.useMemo(() => itemsCaptes.map((x) => ({ id: x.id, t: tempsAchats.get(x.id) || null })), [itemsCaptes, tempsAchats]);
  const { nouveaux: allumes } = useNouveautes('achats', itemsNeufs);
  const tuilesVues = React.useMemo(() => (allumes.size ? tuiles.map((t) => (t.ligne && allumes.has(String(t.cle)) ? { ...t, nouveau: true, tCapte: tempsAchats.get(String(t.cle)) || null } : t)) : tuiles), [tuiles, allumes, tempsAchats]);

  // (21 déc., Julien : « il faut quand même voir que ceux qui viennent de Kops ») L'ORIGINE : tous, ou seulement les achats lus sur
  // Kops (la même liste Vinted, filtrée par la marque posée par SA lecture — jamais par ressemblance). Le choix vaut pour la visite.
  // (22 déc., Julien : « c'est marqué seulement Kops… ça me fait chier… mets ça dans le filtre, mieux ») Plus de touche « Seulement
  // Kops » à part : Kops est UNE tuile de la rangée des sources (Vinted · Leboncoin · Vestiaire · Kops), au même rang que les sites.
  // Ses achats SONT des achats Vinted (21 déc.) : sous « Vinted » ils restent, sous « Kops » seuls eux (la marque posée par SA
  // lecture, jamais une ressemblance). Le nombre Kops est publié ici (la vitrine connaît la marque de chaque achat) ; il n'entre pas
  // dans « Toutes » (src/achats/nombresAchatsSites.js : un outil n'ajoute aucun achat, il en lit).
  const origine = '';
  const nKops = React.useMemo(() => tuilesVues.filter((t) => t.outil === 'kops').length, [tuilesVues]);
  const duSite = (t) => voitSource(sitesC, t) && voitCompte(comptesC, t);
  React.useEffect(() => { publierAchatsSite('kops', 'vitrine', nKops > 0 ? nKops : null); }, [nKops]);
  React.useEffect(() => () => publierAchatsSite('kops', 'vitrine', null), []);
  // (22 déc.) LES FILTRES EN TUILES (src/achats/filtresAchats.js) : période, montant, article relié — appliqués AVANT le partage en
  // onglets (leurs nombres suivent). Les colis à retirer ne sont pas des tuiles : ils restent (un colis au point n'attend pas un filtre).
  // L'état « relié » de chaque tuile est posé ici (par identité), lu par la rangée (marque « Relié », geste « Relier »).
  const [filtres] = useFiltresAchats();
  const avecLiaison = React.useMemo(() => tuilesVues.map((t) => { const e = liens ? etatLiaison(t, liens) : null; return e === (t.liaison || null) ? t : { ...t, liaison: e }; }), [tuilesVues, liens]);
  const filtre = React.useMemo(() => filtrerAchats(avecLiaison, filtres, { liens }), [avecLiaison, filtres, liens]);
  React.useEffect(() => { publierEcartesAchats(filtre.ecartes); }, [filtre.ecartes]);
  React.useEffect(() => () => publierEcartesAchats(null), []);
  // (10 déc.) LES TROIS CASES, une règle (src/achats/troisEtats.js) : un colis d'un achat annulé (par SON n°) n'est jamais à retirer.
  const sigRetours = txRetours ? [...txRetours].sort().join(',') : '';
  const sigColis = aRetirer.map((c) => c.cle + '~' + c.code + '~' + (c.compte ? 1 : 0) + '~' + c.tx).join(',');
  const P = React.useMemo(() => troisCases({ tuiles: filtre.tuiles.filter(duSite), colis: vintedVu && points ? aRetirer : [], annulesTx: txHors, retoursTx: txRetours }),
    [filtre, origine, sigColis, txHors, sigRetours, (sitesC || []).join(','), (comptesC || []).join(','), vintedVu, !!points]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (29 déc., revue vinted-achats n° 5) « N à relier » ouvre EXACTEMENT ces N achats (leurs n°, sites, comptes et filtres de la vitrine).
  const txRelier = P.cours.concat(P.finalises).filter((t) => t.cat === 'relier').map((t) => String(t.cle));
  const nRelier = txRelier.length;
  const onRelierVus = onRelier ? () => onRelier(txRelier) : null;
  // (22 déc.) UNE source choisie et aucun achat d'elle : une ligne le dit, avec le geste (jamais un écran muet).
  // Jugé AVANT les filtres de période / montant / relié (un filtre qui vide la liste n'est pas « aucun achat de cette source »).
  const sourceVide = (sitesC || []).length === 1 && P.total === 0 && !(P.retirer || []).length && !tuilesVues.some((t) => voitSource(sitesC, t)) ? sitesC[0] : '';
  // « à relier » ne compte jamais un annulé ni un retour (ils ne sont pas une paire à vendre tant qu'ils ne sont pas revenus).
  // Pas lus (Vinted vu, colis pas encore lus) : « En cours » ne se dit pas (« — ») ; la case ouverte, elle, ne change pas.
  const nCours = vintedVu && !points ? null : P.n.cours;

  // (17 déc., D7) Un colis « à vérifier » sans code ni QR n'a rien à montrer au comptoir : son toucher ouvre SA fiche (« Détails »).
  const ouvrirGuichet = (c) => {
    if (c && !c.compte && !c.code && !c.qr && aides && typeof aides.details === 'function') { let f = null; try { f = aides.details(c.x); } catch (_) { f = null; } if (f) { f(); return; } }
    setGuichet({ p: c.p, depart: c.cle });
  };
  // (20 déc.) Un achat hors plateforme (tuile publiée par Comptabilité) s'ouvre dans SA feuille de modification (`t.ouvrir`).
  // (22 déc.) Un achat d'un autre site (Leboncoin, Vestiaire) dont l'identité est connue s'ouvre dans la feuille « Relier » depuis lui.
  // (29 déc., revue vinted-achats n° 4) Un achat annulé, remboursé ou en retour n'ouvre JAMAIS « Relier » (il n'est pas un article à vendre).
  const toucher = (t) => (!t.ligne && !t.colis && onRelierAchat && t.etat3 !== 'annules' && t.etat3 !== 'retours' && /^(lbc|vc|ebay):/.test(identiteRelier(t)) ? () => onRelierAchat(identiteRelier(t)) : typeof t.ouvrir === 'function' && !t.colis && !t.ligne ? t.ouvrir : t.colis || (t.ligne && onOuvrir) ? () => { if (t.colis) ouvrirGuichet(t.colis); else onOuvrir(t.ligne); } : null);
  const nomPoint = (p) => p.nom || tr('av.pointRelais');

  const feuilleGuichet = guichet && aides ? (() => { const d = colisDesCartes(guichet.p); const nomT = ((guichet.p.transporteurs || [])[0] && aides.nomTransporteur) ? aides.nomTransporteur(guichet.p.transporteurs[0]) : '';
    return <Guichet point={guichet.p} colis={[...d.comptes, ...d.verif]} depart={guichet.depart} aides={aides} Photo={ret.Photo || Photo} Icon={Icon} Logo={ret.Logo}
      nomPoint={guichet.p.nom || nomT || tr('retraits.p.pointRelais')} envoyer={(l) => envoyerRetrait({ nom: guichet.p.nom || nomT, adresse: guichet.p.adresse || '', colis: colisVitrine(guichet.p, aides).filter((c) => l.includes(c.x)).map((c) => ({ titre: c.tx ? c.titre : '', code: c.code, limite: c.limite ? jourCourt(c.limite) : '', qr: c.qr })) })} onFermer={() => setGuichet(null)}/>; })() : null;

  // (8 déc., Julien : « vas-y applique ça ») Le dessin v3 d'Achats, au téléphone ET à l'ordinateur (src/natif/ecrans/AchatsV3.jsx),
  // sur les MÊMES nombres et les mêmes listes. La ligne « {Mois} · … » n'est plus sur Achats (elle vit dans Argent : jamais « 0 € »
  // pour une valeur inconnue) ; la grille de tuiles laisse la place aux rangées (le tableau reste derrière « Liste »).
  return (<>
    <AchatsV3 P={P} nCours={nCours} nRelier={nRelier} gestes={{ onRemettre, onRetirePret, onRelier: onRelierVus, onRecu, onAjouter, onListe, onPoints }} vintedVu={vintedVu} groupesPoints={groupesPoints}
      lignes={lignes} aucunAchat={aucunAchat} nomTransp={nomTransp} nomPoint={nomPoint} Logo={ret && ret.Logo} Photo={Photo} toucher={toucher} ouvrirGuichet={ouvrirGuichet}
      q={q} setQ={setQ} tri={tri} setTri={setTri} ordi={ordi} argent={argent} entetesEmail={(aides && aides.entetes) || null} pointsVinted={(aides && aides.pointsVinted) || null} rembourses={rembourses} txBloc={txHors}
      retirer={aides && aides.retirer ? (c) => { try { aides.retirer(c.x); } catch (_) { /* rien */ } } : null} retirerTous={aides && aides.retirerTous ? (l) => aides.retirerTous(l.map((c) => c.x)) : null} attente={attendTout && !posee}
      lecture={lecture} nNouveaux={allumes.size} sourceVide={sourceVide} retoursLitiges={retoursLitiges} cochesSeuls={cochesSeuls} numerosALire={numerosALire} limites={limites} PhotoFiche={PhotoFiche} Icon={Icon} colisStats={colisStats}/>
    {feuilleGuichet}
  </>);
}
