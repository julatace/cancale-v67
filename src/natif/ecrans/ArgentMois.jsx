// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · MOIS — « comme Vintex » (21 nov., lot argent-vintex ; remplace la version du 20 nov., lot argent-natif).
//  Julien, 21 nov. (captures iPhone) : « je veux que tout soit mieux, refonds toute l'application dans le style de
//  Vintex, pratique, bien compréhensible ». Défauts relevés sur SES captures, et ce qui les remplace :
//    · « Saisir 13 prix d'achat » (gros plein) juste au-dessus de « 2 sur 15 coûts saisis » : deux chiffres pour UNE
//      chose ⇒ UNE phrase, sous le bénéfice, « 13 prix d'achat à saisir sur 15 » (la même source `Bn` : 15 − 2), et la
//      rangée entière est la porte (le chiffre faux est la porte, §5) ; plus de plein sur Mois ;
//    · tuiles en grille qui coupaient les montants ⇒ des RANGÉES fines : libellé à gauche, montant à droite, jamais
//      coupé (`white-space: nowrap`, la colonne du montant ne rétrécit pas) ;
//    · « au moins · reçus en novembre · Daté au jour du versement » sur trois lignes ⇒ UNE ligne ; la règle de datation
//      est dans le « ? » de la carte ; le manque (la note de la règle) reste dit quand il existe (couverture nommée) ;
//    · six barres J J A S O N sans valeur ⇒ six rangées « mois · barre · montant » (chaque montant écrit) ;
//    · titres de versements coupés et « acheté 100 € … » tronqué ⇒ titre sur deux lignes, « 18 nov. · Vinted · acheté
//      100 € » court, la marge sous le montant ; à l'ordinateur, un vrai tableau (N° · Article · Jour · Site · Achat ·
//      Marge · Reçu) ;
//    · « Comptes · 11 › » qui flottait à droite ⇒ la dernière rangée du groupe des chiffres.
//  AUCUN calcul ici : tout arrive calculé de src/ecrans/Compta.jsx (`ArgentMoisV2`) par les MÊMES règles qu'hier
//  (`valeurChiffre`, `questionsArgent`, `recuPublieEntre`, `recettesDe`). Les data-v2-argent-* d'hier restent (bancs) ;
//  les data-arg-* neufs portent ce que le banc argent-vintex mesure.
//  Trois états : `encours` (squelette de la forme exacte) · `passu` (« — » + la raison) · lu.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Carte, Plaque, Attente, useOrdinateur, TIRET, Segmente, BoutonIcone } from '../index.js';
import { attenteDe, attrsAttente, estLecture } from '../outils.js';
import { AideArgent } from './AideArgent.jsx';
import { AnneauObjectif, BarreChiffre, CouvertureBarre, AVenirCartes } from './ArgentVisuel.jsx';
import { useValeurQuiCompte } from '../useMouvement.js';   // (5 déc., lot animations) le chiffre qui compte   // (24 nov., visuel-argent) l'anneau, les barres
import { useArrive, REVELE_PAS, REVELE_MAX } from '../Jeu.jsx';   // (24 nov.) « sans latence » : l'aide partagée (rien ne bouge si c'est déjà connu)
const retard = (i) => Math.min(Math.max(0, i | 0), REVELE_MAX) * REVELE_PAS;
import { ListeGroupee, LigneListe, IconeV3, Pilule, RangeePilules } from '../v3.jsx';   // (8 déc., onglets v3) Statistiques · Déclarer · Factures en liste au téléphone
import './argent.css';
// (8 déc., v3) La question choisie, partagée avec la rangée de pilules de la tête d'Argent.
import { QUESTIONS_ARGENT, useQuestionArgent, useArgentLarge } from './argentQuestion.js';
import { GrandChiffre, BarresMois, ListeChiffres } from '../v4.jsx';   // (9 déc.) la maquette v4 au téléphone
import { PilulesArgentV4, AnneeV4, useVueArgentV4, ParSiteLazy, LabBaseVentes, valeurBenefice, lignesBenefice, couvrir, LigneCouverture, VueArgentV4, VueArgentTout, chiffreHeros } from './ArgentV4.jsx';   // (9 déc.) la maquette 13 (Année), en place
import { Feuille, Groupe, Rangee } from '../index.js';
import { useFeuilleEtat } from '../../reprise/useReprise.js';   // (15 déc., reprise-partout)
import { lazySur } from '../../chargementSur.js';
// (17 déc., recap-pdf-17dec) « Récap comptable » : la feuille (période · Télécharger le PDF) et pdf-lib se chargent au toucher.
const RecapPdfFeuille = lazySur(() => import('./RecapPdfFeuille.jsx'), { raison: 'fond' });

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
// « 1 107 € » ⇒ [« 1 107 », « € »] : l'unité est posée à côté du chiffre.
const coupe = (t) => { const m = /^(.*?)[\s  ]*€$/.exec(String(t)); return m ? [m[1], '€'] : [String(t), '']; };
// (24 nov.) Le grand chiffre : l'espace fine des milliers (U+202F, celle de `montant`) gardée dans le texte, mais posée dans
// une boîte de largeur fixe — à 30 px, la police la rendait presque nulle (« 1794 € » à côté de « 2 028 € »).
const milliers = (t) => String(t).split('\u202f').flatMap((p, i) => (i ? [<span key={'millier-' + i} className="n-arg-millier">{'\u202f'}</span>, p] : [p]));
const majuscule = (t) => { const x = String(t || ''); return x ? x.charAt(0).toLocaleUpperCase() + x.slice(1) : x; };
const signe = (m, montant) => (m > 0 ? '+' : m < 0 ? '−' : '') + montant(Math.abs(m));

// Une rangée de chiffre : libellé (et sa ligne grise) à gauche, montant à droite. Toute la rangée se touche.
function Ligne({ libelle, valeur, sous = null, tonSous = 'neutre', onClick = null, chevron = true, attrs = null, attrsValeur = null, visuel = null }) {
  const att = attenteDe(null, valeur != null, sous);   // (24 nov., livrable) en lecture : un squelette, jamais « — · lecture… »
  const corps = (
    <>
      <span className="n-arg-l-textes">
        <span className="n-arg-l-lib">{libelle}</span>
        {sous ? <span className="n-arg-l-sous" data-n-ton={tonSous} {...attrsAttente(att, 'note')}>{sous}</span> : null}
        {visuel ? <span className="n-arg-l-visuel">{visuel}</span> : null}
      </span>
      <span className="n-arg-l-val" data-arg-montant="" data-n-vide={valeur == null ? '1' : undefined} {...(attrsValeur || {})} {...attrsAttente(att, 'valeur')}>{valeur == null ? TIRET : valeur}</span>
      {onClick && chevron ? <span className="n-arg-l-chev" aria-hidden="true"/> : null}
    </>
  );
  return onClick
    ? <button type="button" className="n-arg-l n-arg-l-touche" data-arg-rangee="" onClick={onClick} {...(attrs || {})}>{corps}</button>
    : <div className="n-arg-l" data-arg-rangee="" {...(attrs || {})}>{corps}</div>;
}

// ── (4 déc., F9 argent-visuel) UN ONGLET = UNE QUESTION ─────────────────────────────────────────────────────────
// Julien veut qu'Argent se comprenne : quatre onglets, chacun UNE question, UN grand chiffre, UN graphique simple.
//   · vendu   « Combien j'ai vendu ? »   — le vendu du mois (date de vente, `valeurChiffre('vendu')`), ses six mois ;
//   · gagne   « Combien j'ai gagné ? »   — le bénéfice (la règle de la case : net, net des ventes connues, ou brut nommé),
//             son graphique = vendu face au gagné (ou la couverture des prix d'achat quand il en manque), les dépenses ;
//   · declare « Combien je déclare ? »   — le reçu du mois (date de VERSEMENT, la ligne publiée), ses six mois, la prochaine
//             déclaration (`declarerDe`), les seuils, les versements ;
//   · attends « Combien j'attends ? »    — l'argent à venir (ou le porte-monnaie lu, sous SON nom), par étape, le disponible.
// Chaque chiffre a UNE source (celle d'hier, passée par src/ecrans/Compta.jsx) : un onglet ne recalcule rien et deux onglets
// ne peuvent donc pas se contredire. Le manque est NOMMÉ (« au moins », « — » + la raison), jamais 0 pour « pas su ».
// (8 déc., v3) La question choisie est partagée avec la rangée de pilules de la tête (src/natif/ecrans/argentQuestion.js).
export { QUESTIONS_ARGENT };

// Six mois en rangées « mois · barre · montant ». `quoi` = 'recu' garde les data-* d'hier (bancs) ; 'vendu' a les siens.
function SixMois({ barres, quoi, valeurAffichee, montant, neuf, moisAffiche = null, marques = null }) {
  // (8 déc., cases-fixes + CI « rien ne bouge ») Pas encore lu (ou rien de su) : la MÊME liste de six mois, à la même hauteur, « — »
  // partout (pas su ≠ 0) — la carte grandissait de 257 px à l'arrivée des barres et poussait tout ce qui est dessous.
  if (!barres || !barres.some((x) => x.v != null)) {
    const lang = (typeof document !== 'undefined' && document.documentElement.lang) || 'fr';
    const d0 = new Date();
    const L = Array.isArray(barres) && barres.length ? barres : [5, 4, 3, 2, 1, 0].map((k) => { const d = new Date(d0.getFullYear(), d0.getMonth() - k, 1); let nom = ''; try { nom = d.toLocaleDateString(lang, { month: 'long' }); } catch (_) { nom = ''; } return { cle: 'm' + k, long: nom, courant: k === 0 }; });
    return (
      <ol className="n-arg-mois6" aria-label={tr('arq.sixMois')} data-arg-v6="" data-arg-v6-attente="" data-arg-mois6-vide={barres ? 'passu' : 'lecture'}>
        {L.map((x) => (
          <li key={x.cle} className="n-arg-m6" data-courant={x.courant ? '1' : undefined}>
            <span className="n-arg-m6-nom">{x.long ? String(x.long).replace(/\s+\d{4}$/, '') : '\u00a0'}</span>
            <span className="n-arg-m6-piste" aria-hidden="true"><span className="n-arg-m6-plein" style={{ width: 0 }}/></span>
            <span className="n-arg-m6-v">{TIRET}</span>
          </li>
        ))}
      </ol>
    );
  }
  const max = Math.max(0, ...barres.map((x) => (x.v > 0 ? x.v : 0)));
  const courant = barres.find((x) => x.courant) || barres[barres.length - 1] || null;
  const recu = quoi === 'recu';
  const attrsListe = recu
    ? { 'data-arg-mois': String(barres.length), 'data-v2-argent-barres': barres.map((x) => cents(x.v)).join(','), 'data-v2-argent-barre-v': courant ? cents(courant.v) : '' }
    : { 'data-arg-v6': barres.map((x) => cents(x.v)).join(',') };
  return (
    <ol className="n-arg-mois6" aria-label={tr('arq.sixMois')} {...attrsListe}>
      {barres.map((x, i) => {
        const h = x.v > 0 && max > 0 ? Math.max(2, Math.round((x.v / max) * 100)) : 0;
        // Le mois dont le montant EST le grand chiffre (le mois en cours, ou le mois déclaré `moisAffiche`) : écrit pour le lecteur seul.
        const affiche = x.v != null && valeurAffichee != null && (moisAffiche ? x.cle === moisAffiche && Math.round(x.v * 100) === Math.round(valeurAffichee * 100) : x.courant);
        const attrs = recu
          ? { 'data-arg-m6': x.cle, 'data-arg-m6-v': cents(x.v), 'data-arg-m6-partiel': x.partiel ? '1' : undefined, 'data-arg-m6-couvert': x.couvert === false ? '0' : '1', 'data-arg-m6-adater': x.aDater > 0 ? String(x.aDater) : undefined }
          : { 'data-arg-v6-mois': x.cle, 'data-arg-v6-v': cents(x.v), 'data-arg-v6-partiel': x.partiel ? '1' : undefined, 'data-arg-v6-couvert': x.couvert === false ? '0' : '1' };
        return (
          <li key={x.cle} className="n-arg-m6" data-courant={x.courant ? '1' : undefined} data-arg-m6-declare={marques && marques.includes(x.cle) ? '1' : undefined} {...attrs} title={x.aDater > 0 ? tr('arn.aDaterPourquoi') : undefined}>
            <span className="n-arg-m6-nom">{x.long.replace(/\s+\d{4}$/, '')}</span>
            <span className="n-arg-m6-piste" aria-hidden="true"><span className={'n-arg-m6-plein' + (neuf ? ' n-agv-pousse' : '')} style={{ width: h + '%', ...(neuf ? { animationDelay: retard(i) + 'ms' } : {}) }}/></span>
            {/* Le mois en cours EST le grand chiffre juste au-dessus : sa rangée ne le redit pas à l'œil (§7), le lecteur d'écran l'entend. */}
            <span className="n-arg-m6-v" data-arg-montant="" data-arg-m6-affiche={affiche ? '1' : undefined}>{affiche && recu   /* (31 déc., revue) Vendu : la rangée du mois porte son montant, une ligne sans nombre semblait vide */
              ? <span className="n-lu-seul">{(x.partiel ? tr('journee.moins') + ' ' : '') + montant(x.v)}</span>
              : <>{x.v == null ? TIRET : (x.partiel ? tr('journee.moins') + ' ' : '') + montant(x.v)}</>}{x.aDater > 0 ? <span className="n-arg-m6-adater">{tr('arn.aDaterN', { n: x.aDater })}</span> : null}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Le grand chiffre d'une question : « au moins » posé devant un minimum, « — » + la raison quand on ne sait pas.
function Grand({ valeur, partiel, montant, raison, texte = null, attrs = null, onClick = null, nomTouche = '', compte = '', sansChevron = false }) {
  // (5 déc., lot animations) Le chiffre COMPTE de sa vraie valeur précédente (même `compte`, cette session) vers la nouvelle,
  // 320 ms ; « pas su » (`null`) n'est jamais compté. Les data-* gardent la VRAIE valeur (`valeur`), jamais l'intermédiaire.
  const vue = useValeurQuiCompte(compte ? 'arg:' + compte : '', valeur);
  const [n, u] = vue == null ? [null, ''] : coupe(montant(vue));
  const corps = (<>
    {partiel && valeur != null ? <span className="n-arg-recu-moins">{tr('journee.moins')}</span> : null}
    <span className="n-arg-recu-n" {...attrsAttente(attenteDe(null, n != null || !!texte, raison), 'valeur')}>{n == null ? (texte || TIRET) : milliers(n)}</span>{u ? <span className="n-arg-recu-u">{u}</span> : null}
    {onClick && !sansChevron ? <span className="n-arg-l-chev n-arg-grand-chev" aria-hidden="true"/> : null}
  </>);
  const props = { 'data-arg-montant': '', 'data-arg-grand': '', 'data-n-vide': n == null && !texte ? '1' : undefined, 'data-arg-grand-v': cents(valeur), 'data-arg-grand-partiel': partiel && valeur != null ? '1' : undefined, ...(attrs || {}) };
  // Toucher le grand chiffre ouvre SON détail (l'écran « Argent à venir », le bénéfice ligne par ligne) — comme la rangée d'hier.
  return onClick
    ? <button type="button" className="n-arg-recu-chiffre n-arg-grand-touche" onClick={onClick} aria-label={nomTouche || undefined} {...props}>{corps}</button>
    : <div className="n-arg-recu-chiffre" {...props}>{corps}</div>;
}

// (17 déc., sans-bordures-feuilles) Les icônes du « ⋯ » d'Argent : une par rangée, toutes différentes (noms de ICON_PATHS).
const ICONES_QUESTION = { vendu: 'bag', gagne: 'euro', declare: 'receipt', attends: 'clock' };

export default function ArgentMois({ couvertureRecu = '', poster, phrase, note = '', moisLong, barres, faits, geste, versements, montant, vendu = null, comptes = null, sansBarres = false, objectif = null, avenir = null, seuils = null, nombre = undefined, onPasSu = null,
  vendu6 = null, reglageObjectif = null, declarer = null, depenses = null, allerDeclarer = null, allerStats = null, allerFactures = null, question: questionImposee = null,
  aVenirA = undefined, aRevenirP = undefined, ouvrirAVenir = null, ouvrirARevenir = null, allerGains = null, Icon = null, repartition = null, vsMois = null, vsVendu = null, echeanceJour = null, annee = null, vues = null, aRegler = null, sansCompte = null, recap = null }) {
  const ordi = useOrdinateur();
  const [qChoisie, choisir] = useQuestionArgent();
  const q = QUESTIONS_ARGENT.includes(questionImposee) ? questionImposee : qChoisie;
  // (8 déc., v3 — « aucun ancien design ») Dès 760 px, les questions et les autres pages d'Argent sont UNE rangée de pilules dans la
  // tête de l'écran (App.jsx `ArgentNav`) : la capsule et la liste des pages ne se posent plus ici (deux segmentés empilés, avant).
  const large = useArgentLarge();
  const [feuilleV4, setFeuilleV4] = React.useState(false), [detailV4, setDetailV4] = React.useState(false);
  // (29 déc., revue argent-resume n° 8) Le panneau d'une question vit dans SA feuille (v4, 31 déc. : `detailV4`, après le « ⋯ ») : une rangée qui mène à une carte de la
  // page (porte-monnaie, bénéfice, gains) ferme d'abord la feuille — sinon la carte s'ouvre derrière son voile et le toucher semble mort.
  const viaF = (f) => (typeof f === 'function' && (feuilleV4 || detailV4) ? (...x) => { setFeuilleV4(false); setDetailV4(false); return f(...x); } : f);
  // Les barres ne poussent que si les mois ARRIVENT sous les yeux (jamais vus dans la session).
  const moisPrets = barres.some((x) => x.v != null) || versements.etat !== 'encours';
  const neuf6 = useArrive(moisPrets, 'argent-mois6');
  const neufL = useArrive((vendu && vendu.valeur != null) || versements.etat !== 'encours', 'argent-chiffres');
  const [tout, setTout] = React.useState(false);
  const MONTRES = ordi ? 30 : 8;   // le téléphone reste court ; « Voir les 29 » déplie le reste (rien n'est caché sans le dire)
  const { valeur, partiel } = poster;
  const F = Object.fromEntries(faits.map((f) => [f.id, f]));
  const C = F.couts;
  const prix = geste ? <span data-arg-prix-phrase="" data-arg-prix-manque={String(geste.n)} data-arg-prix-sur={String(geste.sur)}>
    {tr('arn.prixASaisir', { n: geste.n, sur: geste.sur })}</span> : null;
  const fait = (f, libelle, extra = {}) => {
    if (!f) return null;
    return <Ligne key={f.id} libelle={libelle || f.l} valeur={f.pasSu ? null : f.v} onClick={viaF(extra.onClick || f.onClick)}
      sous={extra.sous !== undefined ? extra.sous : f.pasSu ? (f.sous || tr('v2.ar.pasSu')) : f.auMoins ? tr('journee.moins') : ''} tonSous={extra.ton || 'neutre'}
      attrs={{ 'data-v2-argent-fait': f.id, 'data-v2-argent-valeur': f.cents, 'data-v2-pas-su': f.pasSu ? '' : undefined, ...(extra.attrs || {}) }}/>;
  };
  const B = F.benefice;
  const vV = vendu && vendu.valeur != null && Number.isFinite(Number(vendu.valeur)) ? Number(vendu.valeur) : null;
  const bV = B && !B.pasSu && B.cents !== '' && B.cents != null && Number.isFinite(Number(B.cents)) ? Number(B.cents) / 100 : null;
  const maxC = Math.max(0, vV || 0, bV || 0);
  const partDe = (x) => (x == null ? null : maxC > 0 && x > 0 ? x / maxC : 0);
  const kn = C && typeof C.cents === 'string' && /^\d+\/\d+$/.test(C.cents) ? C.cents.split('/').map(Number) : null;
  const sousBenef = B && !B.pasSu && B.auMoins ? tr('journee.moins') : B && B.pasSu ? (B.sous || tr('v2.ar.pasSu')) : B && B.avantDepenses ? tr('v2.stats.netAvantDepenses') : '';
  const lignesV = versements.etat === 'lu' ? (tout ? versements.lignes : versements.lignes.slice(0, MONTRES)) : [];
  const toutes = versements.etat === 'lu' ? versements.lignes : [];
  const colVide = ordi && toutes.length ? { num: toutes.every((l) => !l.num), achat: toutes.every((l) => l.achat == null), marge: toutes.every((l) => l.achat == null || l.marge == null) } : {};
  const LARG = { num: '72px', article: 'minmax(0, 1fr)', jour: '72px', site: '96px', achat: '88px', marge: '88px', recu: '96px' };
  const colonnesVt = ['num', 'article', 'jour', 'site', 'achat', 'marge', 'recu'].filter((k) => !colVide[k]).map((k) => LARG[k]).join(' ');
  const meta = (l) => [l.date, l.plateforme, l.achat != null ? tr('v2.ar.achete', { p: montant(l.achat) }) : ''].filter(Boolean).join(' · ');
  // L'anneau de l'objectif va sur la question de SA mesure (ca/ventes ⇒ vendu, benefice ⇒ gagné, recu ⇒ déclaré).
  const qObjectif = !objectif || objectif.etat === 'aucun' ? null : objectif.type === 'benefice' ? 'gagne' : objectif.type === 'recu' ? 'declare' : 'vendu';
  // Jamais un anneau à côté d'un chiffre pas su (la règle d'hier : pas de reçu lu, pas d'anneau) : `su` = le grand chiffre est lu.
  const anneau = (pour, su) => (qObjectif === pour && su ? <AnneauObjectif o={objectif} montant={montant} nombre={nombre}/> : null);
  // (19 déc., sans-doublons) Dans la feuille « ⋯ » de la vue v4 (même règle que `v4` plus bas, recalculée ici : lue avant sa
  // déclaration), la rangée « Comptes » est déjà dans le groupe des pages : le panneau ne la redit pas.
  const comptesDansFeuille = (!!vues || (!ordi && !large)) && comptes && comptes.onClick;
  const comptesRangee = comptes && !comptesDansFeuille ? <Ligne libelle={tr('arn.comptes')} valeur={comptes.texte} onClick={comptes.onClick} attrs={{ 'data-v2-argent-comptes': comptes.dedans == null ? '' : String(comptes.dedans), 'data-arg-comptes-ligne': '' }}/> : null;
  const tete = (id, aide = null) => (
    <div className="n-arg-recu-haut">
      <h2 className="n-arg-recu-lib n-arg-question" data-arg-question-titre={id}>{tr('arq.t.' + id)}</h2>
      {aide}
    </div>
  );

  // ── 1. Combien j'ai vendu ? ──
  const pVendu = () => {
    const vv = vendu ? vendu.valeur : null;
    return (<>
      <Carte className="n-arg-affiche" attrs={{ 'data-arg-panneau': 'vendu', 'data-arg-vendu': cents(vv) }}>
        <div className="n-arg-recu">
          {tete('vendu', <AideArgent titre={tr('arn.comment')} detente="auto" attrs={{ 'data-arg-vendu-pourquoi': '' }}><p>{tr('arq.venduEn', { mois: moisLong })}</p></AideArgent>)}
          <div className="n-arg-recu-ligne">
            <Grand compte="vendu" valeur={vv} partiel={!!(vendu && vendu.partiel)} montant={montant} raison={vendu ? vendu.note : ''}/>
            {anneau('vendu', vv != null)}
          </div>
          {/* (31 déc., captures de Julien) La période et SA comparaison sur UNE ligne (elles flottaient l'une sous l'autre, « Pourquoi ? » entre les deux) ; l'écart
              est celui du carré « Vendu », le même texte (`vsVendu`, src/comparaisonMemePoint.js) ; pas comparable ⇒ rien. La règle : le « ? » du titre. */}
          <p className="n-arg-recu-note" data-arg-grand-note="" data-arg-comparaison={vsVendu && vsVendu.texte ? String(vsVendu.pct) : undefined} data-arg-comparaison-vide={vsVendu && vsVendu.texte ? undefined : ''}>{vv == null ? (vendu && vendu.note) || tr('v2.ar.pasSu') : [tr('arq.venduEnCourt', { mois: moisLong }), vendu && vendu.note && !vendu.partiel ? vendu.note : '', vsVendu && vsVendu.texte ? vsVendu.texte + ' ' + vsVendu.suite : ''].filter(Boolean).join(' · ')}</p>
        </div>
        <SixMois barres={vendu6} quoi="vendu" valeurAffichee={vv} montant={montant} neuf={neuf6}/>
      </Carte>
      <Carte className="n-arg-lignes">
        {/* (5 déc.) L'objectif du mois se règle ICI (il n'est plus dans Statistiques) ; son anneau est à côté du grand chiffre. */}
        {reglageObjectif ? <div className="n-arg-objectif-reglage" data-arg-objectif-reglage="">{reglageObjectif}</div> : null}
        {/* (8 déc., moins-de-phrases) « Toutes mes statistiques » retiré : l'onglet « Statistiques » est juste au-dessus (un bouton en double). */}
        {comptesRangee}
      </Carte>
    </>);
  };

  // ── 2. Combien j'ai gagné ? ──
  const pGagne = () => (<>
    <Carte className="n-arg-affiche" attrs={{ 'data-arg-panneau': 'gagne' }}>
      {/* Le bloc du bénéfice porte ses data-* d'hier : son chiffre ET sa phrase (« avant tes dépenses », le nom du chiffre). */}
      <div className="n-arg-recu" {...(B ? { 'data-v2-argent-fait': 'benefice', 'data-v2-argent-valeur': B.cents, 'data-v2-avant-depenses': B.avantDepenses ? '' : undefined, 'data-v2-pas-su': B.pasSu ? '' : undefined, 'data-benef-notion': B.connu ? 'connu' : B.brut ? 'brut' : 'benefice', 'data-arg-net-connu': B.connu ? `${B.nCout}/${B.n}` : undefined } : {})}>
        {tete('gagne')}
        <div className="n-arg-recu-ligne">
          {B ? <Grand compte="benefice" valeur={bV} partiel={!!B.auMoins} montant={montant} raison={B.sous || ''} onClick={viaF(B.onClick)} nomTouche={B.pasSu ? '' : `${B.l} : ${B.v}`}
/> : <Grand valeur={null} montant={montant}/>}
          {anneau('gagne', bV != null)}
        </div>
        {/* Le NOM du chiffre (bénéfice, bénéfice des ventes connues, brut) et ce qui manque : une ligne, de la MÊME source. */}
        <p className="n-arg-recu-note" data-arg-grand-note="">{B ? [B.l, B.pasSu ? '' : sousBenef].filter(Boolean).join(' · ') : tr('v2.ar.pasSu')}</p>
      </div>
      {/* Le graphique : vendu face au gagné, à la même échelle. Des prix d'achat manquent ⇒ la couverture (k connus sur n). */}
      <div className="n-arg-compare" data-arg-compare="">
        <Ligne libelle={tr('arn.vendu')} valeur={vV == null ? null : montant(vV)} onClick={vendu && vendu.onClick} chevron={false}
          visuel={<BarreChiffre part={partDe(vV)} partiel={!!(vendu && vendu.partiel)} ton="accent" neuf={neufL} rang={0} attrs={{ 'data-agv-barre': 'vendu' }}/>}
          sous={vV == null ? ((vendu && vendu.note) || tr('v2.ar.pasSu')) : vendu.partiel ? tr('journee.moins') : ''}/>
        {B ? <Ligne libelle={tr('arq.gagne')} valeur={B.pasSu ? null : <span className="n-lu-seul">{B.v}</span>} onClick={viaF(geste ? geste.onClick : B.onClick)}
          sous={prix || ''} tonSous={geste ? 'ambre' : 'neutre'}
          visuel={geste && kn ? <CouvertureBarre k={kn[0]} n={kn[1]}/>
            : <BarreChiffre part={partDe(bV)} partiel={!!(B.auMoins || B.connu || B.brut)} ton="vert" neuf={neufL} rang={1} attrs={{ 'data-agv-barre': 'benefice' }}/>}
          attrs={{ 'data-v2-argent-geste': geste ? String(geste.n) : undefined, 'data-v2-principal': geste ? geste.id : undefined, 'data-arg-gagne-ligne': '' }}/> : null}
      </div>
      {C ? <span hidden data-v2-argent-fait="couts" data-v2-argent-valeur={C.cents}/> : null}
    </Carte>
    {/* (10 déc., argent-benefice) Dès 760 px : « Par site » du mois et de l'année côte à côte (au téléphone : sous Mois / Année). */}
    {ordi || large ? <div className="n-v4a-par-site-duo" data-arg-par-site-duo="">
      <ParSiteLazy R={repartition} montant={montant} titre={tr('v4ps.titreDe', { p: moisLong })} pourquoi={false}/>
      <ParSiteLazy aussi={repartition} R={annee ? annee.repartition : null} montant={montant} titre={tr('v4ps.titreDe', { p: String(annee ? annee.annee : new Date().getFullYear()) })}/>
    </div> : null}
    {depenses}
  </>);

  // ── 3. Combien je déclare ? ──
  // Le grand chiffre = la PROCHAINE déclaration (`declarerDe` : le CA de la période, daté au versement, sa date limite) ;
  // le graphique = le reçu mois par mois (la même ligne publiée), les mois de la période marqués. Période d'un seul mois
  // montrée : son montant est le grand chiffre, sa rangée ne le redit pas à l'œil (§7). Statut sans URSSAF ⇒ son mot (« Rien »).
  const pDeclare = () => {
    const D = declarer;
    const moisD = D && Array.isArray(D.mois) ? D.mois : [];
    const unMois = moisD.length === 1 ? moisD[0] : null;
    return (<>
      <Carte className="n-arg-affiche" attrs={{ 'data-arg-panneau': 'declare', 'data-v2-argent-recu': cents(valeur), 'data-v2-argent-partiel': partiel ? '1' : undefined, 'data-v2-argent-phrase': '' }}>
        <div className="n-arg-recu">
          <div className="n-arg-recu-haut" data-arg-recu-pas-calcule={valeur == null && onPasSu ? '1' : undefined}>
            <h2 className="n-arg-recu-lib n-arg-question" data-arg-question-titre="declare">{tr('arq.t.declare')}</h2>
            {/* (15 déc., Julien : « tu prends en compte les ventes finalisées durant le mois en cours ») la règle, en deux phrases courtes ;
                « au moins » seulement quand le chiffre affiché en est un. La feuille prend la hauteur de son texte. */}
            <AideArgent titre={tr('arn.comment')} detente="auto" attrs={{ 'data-arg-aide-recu': '' }}>
              <p data-arg-pourquoi-mois="finalisees">{tr('arq.declare.pourquoi')}</p>
              {D && D.valeur != null && D.partiel ? <p data-arg-pourquoi-au-moins="">{tr('arq.declare.auMoins')}</p> : null}
            </AideArgent>
          </div>
          <div className="n-arg-recu-ligne">
            <Grand compte="declarer" valeur={D ? D.valeur : null} partiel={!!(D && D.partiel)} texte={D && D.valeur == null ? D.texte : null} montant={montant} raison={D ? D.note : ''}
              attrs={{ 'data-arg-prochaine': D && D.valeur != null ? cents(D.valeur) : '', 'data-arg-prochaine-raison': D && D.valeur == null ? (D.raison || '') : undefined, 'data-arg-prochaine-mois': moisD.join(',') || undefined }}/>
            {anneau('declare', !!(D && D.valeur != null))}
          </div>
          {/* La période et la date limite (la note de la MÊME règle) ; pas su ⇒ la raison. */}
          <p className="n-arg-recu-note" data-arg-grand-note="">{D ? [D.periode ? majuscule(D.periode) : '', D.note].filter(Boolean).join(' · ') || tr('v2.ar.pasSu') : tr('v2.ar.pasSu')}</p>
          {/* Le reçu du mois en cours pas encore calculé : la ligne-geste d'hier (ouvrir Ventes). */}
          {valeur == null && onPasSu
            ? <button type="button" className="n-arg-recu-geste" data-arg-recu-geste="" data-arg-recu-note="" data-n-ton="ambre" data-arg-montant="" data-n-vide="1" onClick={onPasSu}>
                <span className="n-arg-recu-geste-point" aria-hidden="true"/><span className="n-arg-recu-geste-texte">{tr('arn.recuEn', { mois: moisLong }) + ' : '}{estLecture(phrase) ? <span {...attrsAttente(true, 'valeur')}>{phrase}</span> : phrase}</span><span className="n-arg-l-chev" aria-hidden="true"/></button>
            : note ? <p className="n-arg-recu-note" data-arg-recu-note="" {...attrsAttente(attenteDe(null, valeur != null, phrase), 'note')}>{tr('arn.recuEn', { mois: moisLong }) + ' · ' + phrase}</p> : null}
        </div>
        {sansBarres ? null : <SixMois barres={barres} quoi="recu" valeurAffichee={unMois && D ? D.valeur : null} moisAffiche={unMois} marques={moisD} montant={montant} neuf={neuf6}/>}
      </Carte>
      <Carte className="n-arg-lignes">
        {allerDeclarer ? <Ligne libelle={tr('arq.versDeclarer')} valeur="" onClick={allerDeclarer} attrs={{ 'data-arg-vers-declarer': '' }}/> : null}
        {comptesRangee}
      </Carte>
      {seuils}
      <Carte titre={tr('v2.ar.versements', { mois: moisLong })} n={versements.etat === 'lu' && versements.n ? String(versements.n) : null} className="n-arg-vers"
        attrs={{ 'data-v2-argent-versements': versements.etat === 'encours' ? 'encours' : versements.etat === 'passu' ? 'passu' : String(versements.n) }}>
        {versements.etat === 'encours' ? <Attente forme="rangees" n={3}/>
          : versements.etat === 'passu' ? <p className="n-arg-vide">{tr('v2.ar.versementsPasSu')}</p>
          : !versements.lignes.length ? <p className="n-arg-vide">{tr('v2.ar.aucunVersement', { mois: moisLong })}</p>
          : (
            <div className="n-arg-vt" role="table" aria-label={tr('v2.ar.versements', { mois: moisLong })} data-arg-cols-vides={Object.keys(colVide).filter((k) => colVide[k]).join(',') || undefined}
              style={ordi ? { '--n-arg-vt-cols': colonnesVt } : undefined}>
              {ordi && colVide.achat ? (geste
                ? <button type="button" className="n-arg-vt-couverture" data-arg-prix-connus={`0/${versements.lignes.length}`} onClick={geste.onClick}>{tr('ru.argent.prixConnus', { k: 0, n: versements.lignes.length })}<span className="n-arg-l-chev" aria-hidden="true"/></button>
                : <p className="n-arg-vt-couverture" data-arg-prix-connus={`0/${versements.lignes.length}`}>{tr('ru.argent.prixConnusSans', { k: 0, n: versements.lignes.length })}</p>) : null}
              {ordi ? (
                <div className="n-arg-vt-tr n-arg-vt-th" role="row">
                  {['num', 'article', 'jour', 'site', 'achat', 'marge', 'recu'].filter((k) => !colVide[k]).map((k) => <span key={k} role="columnheader" className={'n-arg-vt-' + k}>{tr('arn.col.' + k)}</span>)}
                </div>
              ) : null}
              {lignesV.map((l) => {
                const Tag = l.num ? 'button' : 'div';
                return (
                  <Tag key={l.id} {...(l.num ? { type: 'button', onClick: l.onClick } : {})} role="row" className="n-arg-vt-tr"
                    data-v2-argent-versement={l.id} data-eur={cents(l.montant)}
                    data-v2-argent-achat={l.achat != null ? cents(l.achat) : undefined} data-v2-argent-marge={l.achat != null ? cents(l.marge) : undefined}>
                    {colVide.num ? null : <span role="cell" className="n-arg-vt-num">{l.num ? <Plaque numero={l.num}/> : <span className="n-arg-gris">{TIRET}</span>}</span>}
                    <span role="cell" className="n-arg-vt-article">
                      <span className="n-arg-vt-titre">{l.titre || tr('v2.ar.venteSans', { plateforme: l.plateforme || '' })}</span>
                      {ordi ? null : <span className="n-arg-vt-meta" data-arg-vt-meta="">{meta(l)}</span>}
                    </span>
                    {ordi ? <>
                      <span role="cell" className="n-arg-vt-jour">{l.date}</span>
                      <span role="cell" className="n-arg-vt-site">{l.plateforme}</span>
                      {colVide.achat ? null : <span role="cell" className="n-arg-vt-achat" data-arg-montant="">{l.achat != null ? montant(l.achat) : TIRET}</span>}
                      {colVide.marge ? null : <span role="cell" className="n-arg-vt-marge" data-arg-montant="">{l.achat != null && l.marge != null ? signe(l.marge, montant) : TIRET}</span>}
                    </> : null}
                    <span role="cell" className="n-arg-vt-recu">
                      <span className="n-arg-vt-montant" data-arg-montant="">{l.montant == null ? TIRET : montant(l.montant)}</span>
                      {!ordi && l.achat != null && l.marge != null ? <span className="n-arg-vt-marge-tel" data-arg-montant="">{signe(l.marge, montant)}</span> : null}
                    </span>
                  </Tag>
                );
              })}
            </div>
          )}
        {versements.etat === 'lu' && !tout && versements.lignes.length > MONTRES
          ? <Ligne libelle={tr('arn.voirTous', { n: versements.lignes.length })} valeur="" onClick={() => setTout(true)} attrs={{ 'data-arg-voir-tous': String(versements.lignes.length) }}/> : null}
        {versements.etat === 'lu' && (tout || ordi) && versements.reste > 0 ? <p className="n-arg-vide">{tr('v2.ar.autres', { n: versements.reste })}</p> : null}
      </Carte>
    </>);
  };

  // ── 4. Combien j'attends ? ──
  const pAttends = () => {
    const A = F.attente;
    const aV = A && !A.pasSu && A.cents !== '' ? Number(A.cents) / 100 : null;
    if (!ordi && aVenirA !== undefined) return pAttendsV3(A, aV);
    return (<>
      <Carte className="n-arg-affiche" attrs={{ 'data-arg-panneau': 'attends' }}>
        <div className="n-arg-recu">
          {tete('attends')}
          <div className="n-arg-recu-ligne">
            <Grand compte="avenir" valeur={aV} partiel={!!(A && A.auMoins)} montant={montant} raison={A ? A.sous : ''} onClick={A ? viaF(A.onClick) : null} nomTouche={A && !A.pasSu ? `${A.l} : ${A.v}` : ''}
              attrs={A ? { 'data-v2-argent-fait': 'attente', 'data-v2-argent-valeur': A.cents, 'data-v2-pas-su': A.pasSu ? '' : undefined, 'data-v2-argent-source': A.source || undefined } : null}/>
          </div>
          {/* Le NOM de ce chiffre : l'argent à venir des ventes, ou le porte-monnaie LU chez Vinted (jamais confondus). */}
          <p className="n-arg-recu-note" data-arg-grand-note="">{A ? [A.source === 'porte-monnaie' ? A.l : tr('arn.aVenir'), A.pasSu ? (A.sous || tr('v2.ar.pasSu')) : ''].filter(Boolean).join(' · ') : tr('v2.ar.pasSu')}</p>
        </div>
      </Carte>
      {/* Le graphique : l'argent à venir par étape (une carte par étape, son toucher ouvre l'écran). */}
      {avenir}
      <Carte className="n-arg-lignes">
        {fait(F.dispo)}
        {comptesRangee}
      </Carte>
    </>);
  };

  // (8 déc., maquette v3 de Julien — « À venir » au téléphone) « Combien j'attends » : le grand chiffre, UNE barre par étape
  // (sa légende), une tuile par étape (icône · étape · montant · N ventes), puis UNE liste : À revenir · Disponible · Comptes ·
  // Gains et versements. Les mêmes sources (`liveStats.aVenir`, `F.dispo`, le total publié par Achats) : rien n'est recalculé.
  // La barre et sa légende ont leur hauteur dès la 1re image (rien ne bouge quand les étapes arrivent).
  const pAttendsV3 = (A, aV) => {
    const pretA = !!aVenirA && !aVenirA.enCours;
    const etapes = pretA ? (aVenirA.parEtape || []).filter((g) => g.n > 0) : [];
    const tot = etapes.reduce((t, g) => t + (g.eur > 0 ? g.eur : 0), 0);
    const P = aRevenirP;
    const ic = (n) => <IconeV3 nom={n}/>;
    const valRv = P === undefined || (P && !P.n) ? null : !P || P.eurC == null ? TIRET : P.pasSu ? tr('rv.auMoins', { m: montant(P.eurC / 100) }) : montant(P.eurC / 100);
    const D = F.dispo;
    return (<>
      <Carte className="n-arg-affiche n-arg-attends-v3" attrs={{ 'data-arg-panneau': 'attends', 'data-arg-v3': '' }}>
        <div className="n-arg-recu">
          {tete('attends')}
          <div className="n-arg-recu-ligne">
            <Grand compte="avenir" valeur={aV} partiel={!!(A && A.auMoins)} montant={montant} raison={A ? A.sous : ''} onClick={A ? viaF(A.onClick) : null} nomTouche={A && !A.pasSu ? `${A.l} : ${A.v}` : ''} sansChevron
              attrs={A ? { 'data-v2-argent-fait': 'attente', 'data-v2-argent-valeur': A.cents, 'data-v2-pas-su': A.pasSu ? '' : undefined, 'data-v2-argent-source': A.source || undefined } : null}/>
          </div>
          {A && A.pasSu ? <p className="n-arg-recu-note" data-arg-grand-note="">{A.sous || tr('v2.ar.pasSu')}</p> : null}
          <div className="n-arg-etapes-v3" data-arg-etapes={pretA ? String(etapes.length) : ''} aria-hidden="true">
            <span className="n-arg-etapes-barre">{etapes.map((g) => <span key={g.etape} className="n-arg-etape-part" data-etape={g.etape} style={{ flexGrow: tot > 0 ? Math.max(0.04, g.eur / tot) : 1 }}/>)}</span>
            <span className="n-arg-etapes-legende">{etapes.map((g) => <span key={g.etape} className="n-arg-etape-lib" data-etape={g.etape}><i/>{tr('verre2.etape.' + g.etape)}</span>)}</span>
          </div>
        </div>
      </Carte>
      <AVenirCartes A={aVenirA} montant={montant} onOuvrir={ouvrirAVenir} Icon={Icon} sansTitre/>
      <ListeGroupee className="n-arg-liste-v3" attrs={{ 'data-arg-liste-v3': '' }}>
        {valRv != null ? <LigneListe icone={ic('repub')} titre={P ? tr('arq.v3.aRevenir', { n: P.n }) : tr('rv.titre')} valeur={valRv} fin="chevron" onClick={viaF(ouvrirARevenir) || undefined}
          attrs={{ 'data-rv-tuile': P ? 'lu' : 'passu', 'data-rv-eur': P && P.eurC != null ? String(P.eurC) : '', 'data-rv-n': P ? String(P.n) : '' }}/> : null}
        {D ? <LigneListe icone={ic('euro')} titre={D.l} valeur={D.pasSu ? TIRET : D.v} fin="chevron" onClick={viaF(D.onClick) || undefined}
          attrs={{ 'data-v2-argent-fait': D.id, 'data-v2-argent-valeur': D.cents, 'data-v2-pas-su': D.pasSu ? '' : undefined }}/> : null}
        {comptes ? <LigneListe icone={ic('personne')} titre={tr('arn.comptes')} valeur={comptes.texte} fin="chevron" onClick={comptes.onClick || undefined}
          attrs={{ 'data-v2-argent-comptes': comptes.dedans == null ? '' : String(comptes.dedans), 'data-arg-comptes-ligne': '' }}/> : null}
        {allerGains ? <LigneListe icone={ic('horloge')} titre={tr('ars.gr.gains')} fin="chevron" onClick={viaF(allerGains)} attrs={{ 'data-arg-gains-v3': '' }}/> : null}
      </ListeGroupee>
    </>);
  };

  // (8 déc., maquette v3) « À venir » au téléphone : le détail d'Argent (Gains · Dépenses · Rapports, plus bas dans l'écran) se
  // tait — « Gains et versements » de la liste y mène (il se rouvre). Un drapeau sur la partie d'Argent, pas de `:has`.
  const racine = React.useRef(null);
  React.useLayoutEffect(() => {
    const part = racine.current && racine.current.closest('[data-argent-vue]'); if (!part) return undefined;
    // (29 déc., revue argent-resume n° 7) En v4 le panneau vit dans la feuille « ⋯ » : le détail de la PAGE ne se cache jamais (il restait
    // caché après la fermeture, et à chaque retour : « Dépenses » ne menait plus nulle part).
    const v4ici = !!vues || (!ordi && !large);
    if (!v4ici && !ordi && q === 'attends' && aVenirA !== undefined) part.setAttribute('data-arg-q-v3', 'attends'); else part.removeAttribute('data-arg-q-v3');
    return () => part.removeAttribute('data-arg-q-v3');
  }, [q, ordi, large, !!vues, aVenirA !== undefined]);
  const panneau = q === 'gagne' ? pGagne() : q === 'declare' ? pDeclare() : q === 'attends' ? pAttends() : pVendu();
  // ── (9 déc., maquette v4 VALIDÉE 12-argent-mois.png) AU TÉLÉPHONE : Mois · Année · Déclarer ; « Reçu en {mois} » (le reçu du mois,
  // la MÊME valeur que l'affiche d'hier, « ≥ » si partiel) ; « bénéfice … » (la case Bénéfice) ; six barres (le reçu par mois, le mois
  // en cours en blanc) ; Ventes · Achats · Frais · Bénéfice (le cumul du bénéfice du mois, `resumeBenefice` : aucune règle neuve).
  // Les quatre questions d'hier (Vendu · Gagné · À déclarer · À venir), Factures, Statistiques et le Menu : dans le « ⋯ » du haut.
  const [recapOuvert, setRecapOuvert] = React.useState(false);   // (17 déc., recap-pdf-17dec)
  // (10 déc. après-midi) La vue v4 d'Argent (bénéfice en tête, graphique, par site…) est la MÊME au téléphone et à l'ordinateur ;
  // à l'ordinateur elle se pose sur deux colonnes (le graphique large, « Par site » à côté — v4-argent.css).
  const v4 = !!vues || (!ordi && !large);
  const v4Large = !!vues && (ordi || large);
  // (9 déc., maquette 13) « Année » s'ouvre EN PLACE (plus Statistiques) : la vue est partagée avec les pilules de Déclarer.
  const [vueV4, poserVueV4] = useVueArgentV4();
  useFeuilleEtat('argent-vue', vueV4 !== 'mois' ? { v: vueV4 } : null, (e) => { poserVueV4(e && e.v === 'tout' ? 'tout' : 'annee'); return true; });   // (15 déc., reprise-partout) « Année » revient
  // Le « ⋯ » n'est pris que si Mois est À L'ÉCRAN (la partie Déclarer, montée à côté et cachée, a SA feuille).
  React.useEffect(() => { if (!v4) return undefined; const f = (e) => { if (racine.current && racine.current.closest('[hidden]')) return; if (e && e.detail && e.detail.tab === 'argent') { e.preventDefault(); setFeuilleV4(true); } };
    window.addEventListener('vrm:v4-plus', f); return () => window.removeEventListener('vrm:v4-plus', f); }, [v4]);
  if (v4) {
    const loc = (() => { try { return document.documentElement.lang || 'fr'; } catch (_) { return 'fr'; } })();
    const nb = (x) => Math.round(Number(x)).toLocaleString(loc);
    const lu = versements.etat !== 'encours' || valeur != null;
    const R = repartition;
    const eur = (x, signe = '') => (x == null || !Number.isFinite(Number(x)) ? null : (Math.round(Math.abs(Number(x)) * 100) ? signe : '') + montant(Math.abs(Number(x))));   // §4.12 : jamais « −0 € »
    const lignes = [
      { cle: 'ventes', libelle: tr('v4.r.ventes'), valeur: R ? eur(R.ca) : null },
      { cle: 'achats', libelle: tr('v4.r.achats'), valeur: R && !(R.nCout === 0 && R.n > 0) ? eur(R.cout, '−') : null },   // aucun prix connu : « — » (§5)
      { cle: 'frais', libelle: tr('v4.r.frais'), valeur: R ? eur(R.frais, '−') : null },
      { cle: 'benefice', libelle: tr('v4.r.benefice'), valeur: B && !B.pasSu ? B.v : null, bon: bV != null && bV > 0, onClick: B && B.onClick ? B.onClick : null },
    ];
    // (9 déc., §5 « le chiffre faux est la porte pour le corriger ») Des prix d'achat manquent : la ligne Bénéfice le dit
    // (« — · N prix manquants », ou « au moins X € · N prix manquants » si une partie est connue) et c'est la porte de la saisie en série.
    // (10 déc., décision de Julien) Plus de « ≥ » : Achats et Frais partiels disent leur couverture dessous.
    if (R && R.n > 0 && R.nCout > 0 && R.nCout < R.n) lignes[1] = couvrir(lignes[1], tr('v4ns.prixConnus', { k: R.nCout, n: R.n }), typeof R.saisirPrix === 'function' ? R.saisirPrix : null);
    if (R && R.fraisInconnus > 0) lignes[2] = couvrir(lignes[2], tr('v4ns.fraisPasLus', { n: R.fraisInconnus }));
    const nPrixV4 = geste && Number(geste.n) > 0 ? Number(geste.n) : 0;
    // (10 déc., argent-benefice) La même rangée qu'à l'Année (`valeurBenefice`) : le montant, puis « N prix manquants » et
    // « avant tes dépenses » chacun sur sa ligne (règle du 22 oct. : aucune dépense jamais notée ⇒ dit).
    const avDepV4 = !!(B && !B.pasSu && B.avantDepenses);
    if (nPrixV4 && B) {
      const manque = tr('jour.prixManquantsN', { n: nPrixV4 });
      // (17 déc., finitions — « fais pas le inférieur ou égal ») La somme connue, sans « au moins » devant : le manque est NOMMÉ
      // juste dessous (« N prix manquants »), comme la même rangée sans prix manquant (`B.v`, jamais préfixé).
      const principal = B.pasSu || bV == null ? null : B.v;
      lignes[3] = { ...lignes[3], valeur: valeurBenefice(principal, manque, avDepV4),
        bon: false, onClick: geste.onClick || lignes[3].onClick,
        attrs: { 'data-v2-prix-manquants': String(nPrixV4), 'data-v2-porte': 'prix', 'data-arg-prix-sur': String(geste.sur || ''), ...(avDepV4 ? { 'data-v2-avant-depenses': '' } : {}), ...lignesBenefice(true, avDepV4),
          'aria-label': tr('v4.r.benefice') + ' : ' + [principal == null ? '—' : principal, manque].join(' · ') } };
    } else if (avDepV4) {
      lignes[3] = { ...lignes[3], valeur: valeurBenefice(lignes[3].valeur, null, true), attrs: { ...(lignes[3].attrs || {}), 'data-v2-avant-depenses': '', ...lignesBenefice(false, true) } };
    }
    const moisCourt = (ym) => { try { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'short' }); } catch (_) { return ''; } };
    // (11 déc.) Dès 760 px Statistiques et Factures sont dans la rangée des pilules : la feuille « ⋯ » ne les redit pas.
    const icoFeuille = (nom) => (Icon && nom ? <Icon name={nom} size={18}/> : null);
    const pages = v4Large ? [] : [['factures', allerFactures, 'doc', tr('v4.ar.factures')], ['stats', allerStats, 'chart', tr('v4.ar.stats')]].filter(([, f]) => f);
    return (
      <section ref={racine} className="n-arg n-arg-mois n-arg-v4" data-v2-argent-mois="" data-arg-v4="" data-arg-question={q} aria-label={tr('v2.ar.seg.resume')}>
        {/* (10 déc., bugs iPhone) Aucun compte relié sur aucun site (src/aucunCompte.js, PROUVÉ) : l'état vide v4 à la place des
            chiffres qui attendaient pour toujours (« — », « ouvre Ventes une fois », le paragraphe de l'ancien design). */}
        {sansCompte ? <div className="n-v4-col" data-arg-v4-sans-compte="">{sansCompte}</div> : <>
        {echeanceJour}
        <div className="n-v4a-barre" data-arg-v4-barre="">
          <PilulesArgentV4 avecPages={v4Large} valeur={vueV4} onChange={(k) => { if (k === 'declarer') { if (allerDeclarer) allerDeclarer(); } else if (k === 'stats') { if (allerStats) allerStats(); } else if (k === 'factures') { if (allerFactures) allerFactures(); } else poserVueV4(k); }}/>
          {/* (10 déc. après-midi) À l'ordinateur, la tête d'Argent n'a pas le « ⋯ » du téléphone : le même rond, à droite des pilules. */}
          {v4Large ? <BoutonIcone libelle={tr('v4.argent')} icone={<IconeV3 nom="points" taille={18}/>} onClick={() => setFeuilleV4(true)} attrs={{ 'data-arg-v4-plus': '' }}/> : null}
        </div>
        {vues && vueV4 === 'tout' ? <VueArgentTout gx={vues.mois.gx}/> : vues ? <VueArgentV4 key={vueV4} V={vueV4 === 'annee' ? vues.annee : vues.mois} montant={montant}/>
          : vueV4 === 'annee' ? <AnneeV4 A={annee} montant={montant}/> : <div className="n-v4-col">
          <GrandChiffre libelle={tr('v4.recu', { mois: moisLong })} valeur={!lu ? undefined : valeur == null ? null : chiffreHeros(valeur)} unite="€"
            sous={lu && valeur != null && partiel ? <LigneCouverture texte={couvertureRecu || tr('v4ns.partiel')}/> : ''} ecart={vsMois && vsMois.texte ? { texte: vsMois.texte, suite: vsMois.suite, bon: vsMois.bon } : null}
            attrs={{ 'data-arg-panneau': 'recu', 'data-arg-recu': cents(valeur), 'data-arg-partiel': partiel ? '1' : undefined, 'data-arg-vs': vsMois && vsMois.pct != null ? String(vsMois.pct) : '', 'data-arg-vs-raison': vsMois ? vsMois.raison || '' : 'absent' }}/>
          <BarresMois libelle={tr('v4.mois6')} mois={barres.slice(-6).map((b, i, a) => ({ cle: b.cle, libelle: moisCourt(b.cle), v: b.v, courant: i === a.length - 1 }))}/>
          <LabBaseVentes/>
          <ListeChiffres lignes={lignes} attrs={{ 'data-arg-repartition': '' }}/>
          <ParSiteLazy R={R} montant={montant}/>
        </div>}
        </>}
        {/* (17 déc., sans-bordures-feuilles) le « ⋯ » d'Argent dans la feuille de Ventes et d'Annonces : grand titre à gauche, une
            icône par rangée (chacune la sienne), aucun contour (src/natif/v4-annonces.css, `.n-v4a-feuille`). */}
        {/* (31 déc., captures de Julien : « le même chiffre derrière la feuille et dedans », un menu, une échéance et un écran entier empilés) DEUX TEMPS. Le « ⋯ » est un
            menu et rien d'autre : ce qui est à faire, les quatre questions (chacune dit ce qu'on y trouve), les autres pages. Une question s'ouvre dans SA
            feuille, à toute hauteur : son chiffre n'est plus écrit deux fois à l'écran. Rien n'est retiré. */}
        <Feuille ouverte={feuilleV4} onFermer={() => setFeuilleV4(false)} titre={tr('v4.argent')} detente="moitie" className="n-v4a-feuille" attrs={{ 'data-arg-v4-feuille': '', 'data-feuille-plus': 'argent' }}>
          {aRegler}
          <Groupe titre={tr('arg31.detail', { mois: moisLong })}>
            {QUESTIONS_ARGENT.map((id) => <Rangee key={id} icone={icoFeuille(ICONES_QUESTION[id])} titre={tr('arq.q.' + id)} sousTitre={tr('arg31.q.' + id)} fin="chevron" onClick={() => { choisir(id); setFeuilleV4(false); setDetailV4(true); }} attrs={{ 'data-arg-q': id, 'aria-current': id === q ? 'true' : undefined }}/>)}
          </Groupe>
          <Groupe titre={tr('arg31.pages')}>
            {pages.map(([id, f, ico, titre]) => <Rangee key={id} icone={icoFeuille(ico)} titre={titre} fin="chevron" onClick={() => { setFeuilleV4(false); f(); }} attrs={{ 'data-arg-page-v3': id, 'data-section': id }}/>)}
            {comptes && comptes.onClick ? <Rangee icone={icoFeuille('users')} titre={tr('arn.comptes')} valeur={comptes.texte || ''} fin="chevron" onClick={() => { setFeuilleV4(false); comptes.onClick(); }} attrs={{ 'data-v2-argent-comptes': comptes.dedans == null ? '' : String(comptes.dedans), 'data-arg-comptes-ligne': '' }}/> : null}
            {recap ? <Rangee icone={icoFeuille('doc')} titre={tr('rcp.entree')} fin="chevron" onClick={() => { setFeuilleV4(false); setRecapOuvert(true); }} attrs={{ 'data-rcp-entree': '' }}/> : null}
          </Groupe>
        </Feuille>
        <Feuille ouverte={detailV4} onFermer={() => setDetailV4(false)} titre={tr('arq.q.' + q)} detente="pleine" className="n-v4a-feuille" attrs={{ 'data-arg-v4-detail': q }}>
          <div className="n-arg-col n-arg-panneau" data-arg-panneau-actif={q}>{panneau}</div>
        </Feuille>
        {recap && recapOuvert ? <React.Suspense fallback={null}><RecapPdfFeuille recap={recap} onFermer={() => setRecapOuvert(false)}/></React.Suspense> : null}
        <span hidden data-v2-argent-passu={faits.filter((f) => f.pasSu).map((f) => f.id).join(' ')}/>
      </section>
    );
  }
  return (
    <section ref={racine} className="n-arg n-arg-mois n-arg-vx n-arg-quest" data-v2-argent-mois="" data-arg-vintex="" data-arg-question={q} aria-label={tr('v2.ar.seg.resume')}>
      {/* (8 déc., v3 — Julien : « Je ne dois avoir aucun ancien design » ; « SEULEMENT le dessin ») Dès 760 px : UNE rangée de pilules
          de la v3 — les MÊMES boutons qu'hier, dans le même ordre : Mois · Statistiques · Déclarer · Factures (le segmenté de la tête),
          puis les quatre questions (le même choix, des radios) — plus deux segmentés empilés.
          Au téléphone : la capsule de la v3 (validée), et ces pages en liste plate sous le panneau. */}
      {large ? <RangeePilules defile libelle={tr('v2.ar.segments')} attrs={{ 'data-arg-pilules': 'resume' }}>
        {[['resume', null], ['stats', allerStats], ['declarer', allerDeclarer], ['factures', allerFactures]].filter(([id, f]) => id === 'resume' || f).map(([id, f]) => (
          <Pilule key={id} actif={id === 'resume'} presse={id === 'resume'} onClick={f || undefined} attrs={{ 'data-section': id, 'data-arg-pilule': 'page', 'aria-current': id === 'resume' ? 'page' : undefined }}>{tr('v2.ar.seg.' + id)}</Pilule>))}
        <Segmente forme="pilules" libelle={tr('arq.libelle')} valeur={q} onChange={choisir} className="n-arg-questions"
          options={QUESTIONS_ARGENT.map((id) => ({ cle: id, libelle: tr('arq.q.' + id), attrs: { 'data-arg-q': id } }))}/>
      </RangeePilules>
      : <Segmente libelle={tr('arq.libelle')} valeur={q} onChange={choisir} className="n-arg-questions"
        options={QUESTIONS_ARGENT.map((id) => ({ cle: id, libelle: tr('arq.q.' + id), attrs: { 'data-arg-q': id } }))}/>}
      <div className="n-arg-col n-arg-panneau" data-arg-panneau-actif={q}>{panneau}</div>
      {/* (8 déc., onglets v3) Au téléphone, la v3 n'a qu'une capsule (Vendu · Gagné · À déclarer · À venir) : les trois autres pages
          d'Argent (le segmenté « Mois · Statistiques · Déclarer · Factures » d'avant) sont une liste plate sous le panneau. */}
      {/* (8 déc., maquette v3) « À venir » au téléphone finit sur « Gains et versements » : ces pages restent sous Vendu, Gagné et À déclarer. */}
      {!large && !(!ordi && q === 'attends' && aVenirA !== undefined) && (allerStats || allerDeclarer || allerFactures) ? <ListeGroupee plate className="n-arg-pages-v3" attrs={{ 'data-arg-pages-v3': '' }}>
        {[['stats', allerStats, 'stats'], ['declarer', allerDeclarer, 'doc'], ['factures', allerFactures, 'doc']].filter(([, f]) => f).map(([id, f, ic]) => (
          <LigneListe key={id} icone={<IconeV3 nom={ic}/>} titre={tr('v2.ar.seg.' + id)} fin="chevron" onClick={f} attrs={{ 'data-arg-page-v3': id }} attrsCorps={{ 'data-section': id }}/>))}
      </ListeGroupee> : null}
      <span hidden data-v2-argent-passu={faits.filter((f) => f.pasSu).map((f) => f.id).join(' ')}/>
    </section>
  );
}
