// ════════════════════════════════════════════════════════════════════════════
//  src/natif/RetraitsPoints.jsx — LES COLIS À RETIRER, UNE CARTE PAR POINT (20 nov.)
//  Julien : « Colis à retirer beaucoup plus visuel, c'est pas exceptionnel, tu peux encore faire ».
//  Style natif « entre Vintex et natif » (docs/design/NATIF.md §2 bis) : cartes à filet, petites capitales grises,
//  étiquettes douces, accent rare, ambre = urgent. AUCUNE règle ici : les points arrivent de `pointsARetirer`
//  (src/relaisColis.js) sur la liste `pickupUnion`, chaque geste est celui d'avant (`enGrand` = openQrView). Tri, résumé, compte à rebours, itinéraire : src/retraitsVue.js.
//    · une bande résumé et le plan des points (liste ordonnée, aucune carte payante) ;
//    · une carte par point : nom en grand, sorte (consigne / comptoir), transporteur et logo, adresse + Itinéraire,
//      horaires LUS, compte à rebours de la limite LUE, mini-carte seulement si un repère sûr existe ;
//    · chaque colis : photo, titre, N°, prix payé, le CODE en très grand + « Copier », miniature du QR s'il existe,
//      « Nouveau » s'il vient d'arriver ;
//    · (20 nov., suite) la BARRE DU TRAJET de chaque colis (Payé · Expédié · En transit · Au point · Retiré), chaque
//      étape sur sa date LUE (src/retraitTrajet.js), grise sinon ; le QR à DROITE du code, en grand, sur blanc ;
//      la RÉTENTION : un colis « à vérifier » (date limite dépassée…) reste dans sa carte, code et QR visibles ;
//    · (20 nov., Julien : « je ne veux plus de Je suis au point ») plus d'écran plein : le contenu, le code et le QR
//      restent dans la carte du point ; toucher le code ou le QR l'ouvre en grand (`enGrand` = openQrView, comme avant).
//    · (21 nov., Julien : « les retraits des colis, tu peux faire clairement mieux », « simple, calme ») UNE liste groupée par
//      point : en tête nom, adresse, horaires lus, nombre, Itinéraire ; dessous chaque colis (contenu, frise, CODE en grand,
//      QR) ; « En route vers ce point » replié dessous avec la date prévue (src/relaisPrevision.js) ; les points où rien
//      n'attend encore mais où des achats arrivent (« Bientôt ») ; la CARTE des points (src/natif/CartePoints.jsx) sur son
//      toucher ; les achats sans point lu, une rangée repliée à la fin. Plus de plan des points ni de bouton « Copier ».
//    · (21 nov., lot relier-code — Julien : « améliore le design du carré où il y a le code de retrait ») chaque colis est un
//      BILLET (façon carte de retrait / Wallet) : la paire en haut, la frise fine, une ligne de coupe, puis le CODE sur fond
//      BLANC même en mode sombre (chasse fixe, chiffres groupés « 978 216 », 34–40 px, encre noire), le QR à côté à taille
//      scannable, et « Plein écran » (le geste d'avant, `enGrand`) — PAS de « Copier » (Julien, 21 nov. : « enlève Copier sur
//      les retraits »). En tête du point : logo du
//      transporteur en couleur, nom du point, l'étiquette d'état « Au point · à retirer avant le 24 nov. » (ambre à moins de 2 j,
//      date tirée de la limite LUE seulement), adresse et « Itinéraire ». Plusieurs colis au même point = billets séparés.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { observerTaille } from '../tailleObservee.js';   // (1er janv., banc toucher-webkit W2) le rappel écrit la mise en page : à l'image suivante, sinon « ResizeObserver loop »
import { tr, localeCourante } from '../i18n/index.js';
import { CLE_RETRAITS_VUS, estNouveau, marquerVu } from '../retraitsNouveaux.js';
import { MarqueNouveau, useNouveautes } from '../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » partagé : un colis à retirer capté pas encore vu
import { trierPoints, resumeRetraits, limiteDuPoint, compteARebours, appareilApple, colisDuPoint, mentionVerif, barrePoint, barreRetrait, echeanceColis, grouperBandes, dateRangeColis, grouperParPointTransporteur } from '../retraitsVue.js';
import { Feuille } from './Feuille.jsx';
import { jourCourt } from '../retraitTrajet.js';
import { CartePoints } from './CartePoints.jsx';
import { arriveePrevue } from '../relaisPrevision.js';
import { Plaque } from './Plaque.jsx';
import { Pourquoi } from './Actions.jsx';
import { Guichet, rechaufferQrs } from './Guichet.jsx';
import { texteContenu, rangeeRetrait } from '../contenuColis.js';
import './retraits.css';
import './actions.css';
import { grouperCode, grouperSuivi } from './grouperCode.js';
import { AnneauRetrait } from '../colis/AnneauRetrait.jsx';
import { demanderRelierColis } from '../retrouverColis.js';
export { grouperCode };

// (21 déc., décision de Julien — « tu me mets que les trucs où il y a des numéros ») Un colis sans article relié par identité :
// « Article non relié » et SON n° de suivi en groupes de 4 (jamais « Colis {transporteur} » seul, jamais un titre deviné).
// Un colis AMBIGU (plusieurs achats portent son n°, `x.relier`) : « Relier l'article », SON toucher tranche.
const sansArticle = (x) => { const c = x && x.contenu; return !(c && (c.etat === 'relie' || c.etat === 'autre-site' || c.etat === 'retour')); };
function NumeroSuivi({ suivi }) {
  if (!suivi) return null;
  return <span className="n-rp-suivi" data-rp-suivi={suivi} aria-label={tr('r21.numero', { n: suivi })}>{grouperSuivi(suivi).map((m, i, tous) => <span key={tous.slice(0, i).join('').length} className="n-rp-suivi-g">{m}</span>)}</span>;
}
function BoutonRelier({ x, Icon, nom = '' }) {
  if (!x || !Array.isArray(x.relier) || x.relier.length < 2 || !x.suiviColis) return null;
  return <button type="button" className="sb-touche n-rp-relier" data-rp-relier={x.relier.join(',')} aria-label={tr('r21.relier') + ' · ' + x.suiviColis} title={tr('r21.relierAide')}
    onClick={(e) => { e.stopPropagation(); demanderRelierColis({ suivi: x.suiviColis, transporteur: x.transporteur || '', nom, candidats: x.relier }); }}>
    {Icon ? <Icon name="link" size={16}/> : null}<span>{tr('r21.relier')}</span></button>;
}


// (20 nov., rétention) Tout colis que `pickupUnion` n'a pas FINI par une preuve reste dans la carte de son point :
// les comptés, puis les « à vérifier » (date limite dépassée…), code et QR visibles (src/retraitsVue.js `colisDuPoint`).
const SITES = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };   // noms de marque, non traduits
const MENTION = { depasse: 'retraits.m.depasse', 'trop-long': 'retraits.m.tropLong', 'sans-code': 'retraits.m.sansCode', transporteur: 'retraits.m.transporteur', doute: 'retraits.m.doute', autre: 'retraits.m.autre' };
const lireNouveaux = () => { try { return JSON.parse(localStorage.getItem(CLE_RETRAITS_VUS) || 'null'); } catch (_) { return null; } };
const texteRebours = (c) => {
  if (!c) return '';
  if (c.cle === 'depasse') return tr('retraits.v.depasse');
  if (c.cle === 'aujourdhui') return c.heure ? tr('retraits.v.aujourdhuiHeure', { h: c.heure }) : tr('retraits.v.aujourdhui');
  if (c.cle === 'demain') return c.heure ? tr('retraits.v.demainHeure', { h: c.heure }) : tr('retraits.v.demain');
  return tr('retraits.v.dans', { n: c.n });
};

// `grouperCode` : src/natif/grouperCode.js (2 déc., main-vert : la page de l'aide l'importe sans tirer tout cet écran dans le morceau App).
// L'étiquette d'état du point : « Au point · à retirer avant le 24 nov. » — la date tirée de la limite LUE (jours restants),
// jamais d'une estimation ; dépassée ⇒ « date limite dépassée ».
const texteEtatPoint = (c, loc) => {
  if (!c) return '';
  if (c.cle === 'depasse') return tr('retraits.v.depasse');
  if (c.cle === 'aujourdhui') return tr('retraits.b.avantAuj', { h: c.heure || '' }).replace(/\s+·?\s*$/, '');
  let d = '';
  try { d = new Date(Date.now() + c.n * 86400e3).toLocaleDateString(loc, { day: 'numeric', month: 'short' }); } catch (_) { d = ''; }
  return tr('retraits.b.avant', { date: d });
};

// (23 nov. au soir) L'échéance de la proposition C, en texte court dans la ligne sous le nom : « avant le 24 nov. », « dernier jour
// demain », « dernier jour aujourd’hui », « délai dépassé » — tirée de la limite LUE seulement (comme `texteEtatPoint`).
const texteEcheance = (c, loc) => {
  if (!c) return '';
  if (c.cle === 'depasse') return tr('retraits.v.depasse');
  if (c.cle === 'aujourdhui') return tr('retraits.p.echAuj');
  if (c.cle === 'demain') return tr('retraits.p.echDemain');
  let d = '';
  try { d = new Date(Date.now() + c.n * 86400e3).toLocaleDateString(loc, { day: 'numeric', month: 'short' }); } catch (_) { d = ''; }
  return tr('retraits.p.echAvant', { date: d });
};

// « avant le mar. 25 nov. » depuis un jour LU (AAAA-MM-JJ).
const texteJourLimite = (jour, loc) => { try { return tr('retraits.p.echAvant', { date: new Date(jour + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }) }); } catch (_) { return ''; } };

// La barre du trajet : cinq étapes, chacune allumée par SA date lue (jamais déduite d'une autre). La plus avancée des
// étapes lues est la courante ; une étape non lue reste grise, sans date.
// (21 nov., relier-code — « tu peux faire mieux sur le visuel ») COMPACTE, sur une ligne au pied du billet : cinq traits (franchis
// en encre, la courante en vert sapin, jamais de bleu), puis « Au point · 21 nov. » ; le nom et la date de CHAQUE étape restent dans
// la liste pour le lecteur d'écran (`n-rp-lu`), rien n'est inventé ni retiré.
function Trajet({ t }) {
  if (!t || !Array.isArray(t.etapes) || !t.etapes.length) return null;
  const loc = localeCourante();
  const aria = t.etapes.map((e) => tr('retraits.t.' + e.cle) + ' ' + (e.lue ? jourCourt(e.at, loc) : tr('retraits.t.pasLue'))).join(', ');
  const c = t.courante >= 0 ? t.etapes[t.courante] : null;
  return (
    <div className="n-rp-frise" data-rp-frise="">
      <ol className="n-rp-trajet" data-rp-trajet="" data-rp-trajet-courante={c ? c.cle : ''} aria-label={tr('retraits.t.aria', { etapes: aria })}>
        {t.etapes.map((e, i) => (
          <li key={e.cle} className={'n-rp-etape' + (e.lue ? ' is-lue' : '') + (i === t.courante ? ' is-courante' : '')}
            data-rp-etape={e.cle} data-rp-etape-lue={e.lue ? '1' : '0'} data-rp-etape-courante={i === t.courante ? '1' : undefined} data-rp-etape-at={e.lue ? new Date(e.at).toISOString() : ''} aria-hidden="true">
            <span className="n-rp-etape-point"/>
            <span className="n-rp-etape-nom n-rp-lu">{tr('retraits.t.' + e.cle)}</span>
            <span className="n-rp-etape-date n-rp-lu">{e.lue ? jourCourt(e.at, loc) : ''}</span>
          </li>))}
      </ol>
      {c ? <span className="n-rp-frise-txt" aria-hidden="true"><b>{tr('retraits.t.' + c.cle)}</b>{c.lue ? ' · ' + jourCourt(c.at, loc) : ''}</span> : null}
    </div>
  );
}

// Ce qu'il y a dans le colis : vignette 48 (la PHOTO de la paire ; place réservée), titre complet sur 2 lignes, N° en plaque,
// prix · taille · compte en petit ; « pas encore lu » : une petite ligne discrète.
// (23 nov., bugs-totale §3.4) `Icon` REÇU : sans lui, un colis sans photo levait « Icon is not defined » (écran tombé).
function Contenu({ x, c, rg, photo, aides, prix, neuf, Icon = null }) {
  const relie = !!(c && c.etat === 'relie');
  const pasLu = !!(c && c.etat === 'pas-lu');
  // (20 nov., Julien : « les mêmes dispositions sur toutes les plateformes ») Un achat Leboncoin ou Vestiaire relié à CE
  // colis par son n° de suivi (`achatsAutres`, src/retraitQr.js) : SA photo et SON titre, comme un achat Vinted ; le site dit.
  const autre = !!(c && c.etat === 'autre-site');
  // (21 nov., lot 77) Le colis RETOUR d'une de SES ventes (relié par le n° exact du colis retour) : le titre de la vente,
  // « Retour de ta vente · N°12 » (le N° de la paire, gardé).
  const retour = !!(c && c.etat === 'retour');
  const titre = relie || autre || retour ? (c.titre || aides.titre(x)) : (rg && rg.titreDe === 'email' ? rg.titre : (pasLu ? '' : aides.titre(x)));
  const phrase = texteContenu(c, tr);
  const details = relie ? [c.taille ? tr('retraits.c.taille', { t: c.taille }) : '', phrase].filter(Boolean) : [];
  return (
    <div className={'n-rp-contenu' + (pasLu && !titre ? ' is-pas-lu' : '')} data-rp-contenu={c ? c.etat : ''} data-rp-contenu-tx={relie || retour ? c.tx : undefined}>
      <span className={'n-rp-vignette v2-passe-photo' + (relie && c.nb ? ' is-lot' : '')} aria-hidden="true" data-rp-photo={photo ? '1' : '0'} data-rp-photo-src={(relie || autre || retour) && (c.photo || x.photo) ? (c.photo || x.photo) : undefined} data-v2-photo-article={photo ? '' : undefined}>
        {photo || (Icon ? <Icon name="box" size={26}/> : null)}
        {relie && c.nb ? <span className="n-rp-lot-n" data-rp-lot={c.nb}>×{c.nb}</span> : null}
      </span>
      <span className="n-rp-colis-texte">
        {/* (24 nov., capture de Julien) « Nouveau » n'est plus une pastille : un point discret avant le titre (dit au lecteur d'écran). */}
        {/* (21 déc., Julien : « vraiment mets l'accent sur ça ») le « Nouveau » partagé (src/vu/Nouveaute.jsx, variante forte) remplace le point. */}
        <MarqueNouveau genre="retraits" id={x.cle || x.id} t={dateRangeColis(x).ms}/>{neuf ? <span className="n-lu-seul" data-rp-nouveau="">{tr('v2.passe.nouveau')}</span> : null}
        {titre ? <span className="n-rp-colis-titre v2-passe-titre" data-rp-titre="">{titre}</span> : null}
        {/* (24 nov., capture de Julien : « Contenu pas encore lu · ouvre vinted.fr sur vendeurx_j ») UNE ligne courte ; le geste
            (ouvrir vinted.fr sur tel compte) sous « Pourquoi ? ». */}
        {pasLu ? <span className={'n-rp-pas-lu' + (titre ? '' : ' is-seul')} data-rp-pas-lu="" data-v2-contenu="pas-lu" data-v2-contenu-raison={c.raison} data-v2-contenu-compte={c.compte || undefined}>{tr('retraits.c.pasLuCourt')}</span> : null}
        {pasLu && phrase ? <span className="n-rp-pas-lu-pourquoi" data-rp-pas-lu-pourquoi=""><Pourquoi>{phrase}</Pourquoi></span> : null}
        <span className="n-rp-colis-meta">
          {x.num ? <span className="n-rp-num" data-rp-num={x.num}><Plaque numero={x.num}/></span> : null}
          {relie && c.nb ? <span className="n-rp-etiquette" data-n-ton="neutre">{tr('retraits.c.lot', { n: c.nb })}</span> : null}
          {retour ? <span className="n-rp-etiquette" data-n-ton="neutre" data-rp-retour={c.tx}>{phrase}</span> : null}
          {autre && SITES[c.site] ? <span className="n-rp-etiquette" data-n-ton="neutre" data-rp-site={c.site}>{SITES[c.site]}</span> : null}
          {prix ? <span className="n-rp-prix" data-rp-prix="">{prix}</span> : null}
          {details.length ? <span className="n-rp-dedans" data-rp-prix={c.prix ? '' : undefined} data-v2-contenu="relie" data-v2-contenu-tx={c.tx || undefined} data-v2-contenu-compte={c.compte || undefined}>{details.join(' · ')}</span> : null}
        </span>
      </span>
    </div>
  );
}

// (21 nov., relier-code — Julien : « améliore le design du carré où il y a le code de retrait », puis « tu peux faire mieux sur le
// visuel du colis à retirer », « enlève Copier ») UN BILLET par colis, compact : la paire (vignette 48, titre complet, N°) ; la zone
// du CODE sur blanc (code groupé en chasse fixe à gauche, QR à droite, une petite icône « plein écran » dans son coin) — toucher la
// zone = plein écran pour le guichet (`enGrand`, le geste d'avant) ; la frise compacte au pied. Aucun « Copier ».
// (14 déc.) Sans code : « code pas encore lu », SAUF un colis international (son n° S10, `numeroRetrait`, posé par l'écran) — il
// n'a pas de code, son n° et une pièce d'identité suffisent au comptoir (« Colis international (Irlande) », Phone Cash, Taba'Vap).
// (22 déc., lot emails-ia) Le code que l'IA de secours a relevé, écrit tel quel dans l'e-mail (api/_lib/email-ia-secours.js) :
// une PROPOSITION, dite « lu par l'IA · à vérifier », jamais le code du colis (elle ne relie rien, §5) ; sans elle, comme avant.
export const codeIaDe = (x) => { const c = x && ((x.ia && x.ia.champs && x.ia.champs.code) || (x.t && x.t.ia && x.t.ia.champs && x.t.ia.champs.code)); return c && c.source === 'ia' && typeof c.valeur === 'string' && /^[A-Za-z0-9-]{3,14}$/.test(c.valeur) ? c.valeur : ''; };
const sansCodeTexte = (x) => (x && x.numeroRetrait ? tr('retraits.v.sansCodeNumero', { n: x.numeroRetrait }) : codeIaDe(x) ? tr('retraits.v.codeIa', { code: codeIaDe(x) }) : tr('retraits.v.codePasLu'));

function LigneColis({ x, aides, Photo, Icon, nouveaux, guichet = null, avecLimite = false, loc = 'fr-FR' }) {
  const neuf = !!(nouveaux && estNouveau(nouveaux.etat, x.cle || x.id));
  const conflit = x.codesDesaccord && x.codesDesaccord.length > 1;
  const code = conflit ? '' : (x.code || '');
  // (4 déc., R9 — capture 390 : un carré blanc à l'icône d'image cassée à côté du code) Une image de QR qui ne se lit pas
  // (adresse expirée, octets abîmés) n'est plus montrée : le code reste, rien d'autre ne change.
  const [qrKo, setQrKo] = React.useState('');
  const qr0 = aides.qrSrc(x);
  const qr = qr0 && qr0 !== qrKo ? qr0 : '';
  // (24 nov., retrait-parfait) Toucher le code ou le QR ouvre LE COMPTOIR du point sur CE colis (src/natif/Guichet.jsx) ;
  // sans lui (un banc qui monte la liste seule), le plein écran d'avant (`enGrand`).
  const aCode = !!(x.code || x.code2 || aides.qrSrc(x) || (x.codesDesaccord && x.codesDesaccord.length > 1));
  const ouvrir = guichet && aCode ? () => guichet(x) : aides.enGrand(x);
  const mention = mentionVerif(x);
  const contenu = x.contenu || null;
  const contenuTxt = texteContenu(contenu, tr);
  const prix = contenuTxt ? '' : (aides.prixDe ? aides.prixDe(x) : '');
  const rg = rangeeRetrait(x) || { codeEtat: '', qr: false, limite: {}, titreDe: '', transporteur: {} };
  const srcPhoto = x.photo || (contenu && contenu.etat === 'retour' ? contenu.photo : null);   // (21 nov., lot 77) la photo de la vente retournée
  const photo = srcPhoto && Photo ? Photo(srcPhoto) : null;
  const voir = ouvrir ? () => { if (neuf) nouveaux.vu(x.cle || x.id); ouvrir(); } : null;
  const seul = (e) => { e.stopPropagation(); if (voir) voir(); };
  const long = code.length > 7;
  const morceaux = grouperCode(code);
  const texteCode = <code className={'n-rp-code-txt' + (long ? ' is-long' : '')} data-rp-code-grand="" data-v2-code-grand="" data-rp-code-groupes={String(morceaux.length)}>{morceaux.map((m, i) => <code key={i} className="n-rp-code-g">{m}</code>)}</code>;
  return (
    <li className={'n-rp-colis n-rp-billet' + (neuf ? ' is-nouveau' : '')  + (mention ? ' is-verif' : '')} data-rp-colis={x.cle || x.id} data-rp-code={code} data-rp-sorte={x.sorte || ''} data-rp-verif={mention || undefined}
      data-v2-face={x.cle || x.id} data-v2-code={x.code || ''} data-v2-sorte={x.sorte || ''} data-v2-code-etat={rg.codeEtat} data-v2-qr-dispo={rg.qr ? '1' : '0'} data-v2-limite-jour={(rg.limite && rg.limite.jour) || ''} data-v2-limite-source={(rg.limite && rg.limite.source) || ''} data-v2-titre-de={rg.titreDe || ''} data-v2-transporteur={(rg.transporteur && rg.transporteur.cle) || ''}>
      <div className="n-rp-billet-tete">
        <Contenu x={x} c={contenu} rg={rg} photo={photo} aides={aides} prix={prix} neuf={neuf} Icon={Icon}/>
        <AnneauRetrait limite={rg.limite && rg.limite.source !== 'inconnue' ? rg.limite : (x.limite || null)} arriveeMs={x.arriveeMs}/>
      </div>
      {sansArticle(x) && x.suiviColis ? <p className="n-rp-non-relie" data-rp-non-relie="1"><b>{tr('r21.nonRelie')}</b> <NumeroSuivi suivi={x.suiviColis}/></p> : null}
      <BoutonRelier x={x} Icon={Icon}/>
      {/* (24 nov., retrait-parfait) Plusieurs colis au même point : CHAQUE rangée dit SA date limite LUE (jamais une estimation). */}
      {avecLimite && rg.limite && rg.limite.source === 'lue' && rg.limite.jour && !mention ? <p className="n-rp-limite-colis" data-rp-limite-colis={rg.limite.jour}>{texteJourLimite(rg.limite.jour, loc)}</p> : null}
      {mention ? <p className="n-rp-verif" data-rp-verif-mention={mention}><span className="n-rp-etiquette" data-n-ton="ambre">{tr(MENTION[mention] || MENTION.autre)}</span>{mention === 'autre' && x.raisonVerif ? <span className="n-rp-verif-raison">{x.raisonVerif}</span> : null}
        {/* Le geste UNIQUE d'un colis « à vérifier » : « Retiré », sur SON toucher (le geste d'avant, annulable). */}
        {aides.retirer ? <button type="button" className="n-rp-verif-geste" data-rp-verif-geste="retire" onClick={(e) => { e.stopPropagation(); try { aides.retirer(x); } catch (_) {} }}>{Icon ? <Icon name="check" size={16}/> : null}<span>{tr('retraits.g.retire')}</span></button> : null}</p> : null}
      <div className={'n-rp-code-zone n-rp-billet-code' + (qr ? ' avec-qr' : '') + (voir ? ' is-touchable' : '')} data-rp-billet="" onClick={voir || undefined}>
        <div className="n-rp-code-col">
          <span className="n-rp-code-mot">{tr('retraits.b.code')}</span>
          {code && voir ? <button type="button" className="n-rp-plein" data-rp-plein="" onClick={seul} aria-label={tr('retraits.b.plein')} title={tr('retraits.b.plein')}>{Icon ? <Icon name="agrandir" size={16}/> : null}</button> : null}
          {code ? (voir
            ? <div role="button" tabIndex={0} className={'n-rp-code n-rp-code-btn' + (long ? ' is-long' : '')} onClick={seul} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seul(e); } }} data-v2-en-grand="" aria-label={tr('v2.passe.afficherCode') + ' · ' + code}>{texteCode}</div>
            : <span className={'n-rp-code' + (long ? ' is-long' : '')}>{texteCode}</span>)
            : <span className="n-rp-sans-code" data-rp-sans-code={conflit ? 'conflit' : x.numeroRetrait ? 'numero' : 'pas-lu'}>{conflit ? tr('v2.passe.codesEnConflit') : sansCodeTexte(x)}</span>}
        </div>
        {qr ? <button type="button" className="n-rp-qr" onClick={voir ? seul : undefined} data-rp-qr="" aria-label={tr('retraits.v.qrEnGrand') + ' · ' + aides.titre(x)}><img src={qr} alt="" loading="lazy" decoding="async" onError={() => setQrKo(qr)} data-rp-qr-img=""/></button> : null}
      </div>
      <Trajet t={x.trajet}/>
    </li>
  );
}

// (4 déc., Julien : « enlève les grosses cases avec les colis à retirer en haut, laisse comme dans Toutes : […] à retirer en
// longueur, tu as le QR code et tout ça sur la longueur ») LA RANGÉE LONGUE : un colis = une ligne — photo, titre, point
// (nom · ville) et échéance LUE, le code (toucher ⇒ le comptoir), le QR s'il est FOURNI, « Retiré ». Les mêmes données et les
// mêmes gestes que la carte du point (aucune règle neuve) ; un colis « à vérifier » garde sa mention, jamais caché (§5).
function LigneLongue({ x, p, aides, Photo, Icon, Logo = null, nouveaux, guichet = null, loc = 'fr-FR', nomT = '', transp = '', enGroupe = false }) {
  const neuf = !!(nouveaux && estNouveau(nouveaux.etat, x.cle || x.id));
  const conflit = x.codesDesaccord && x.codesDesaccord.length > 1;
  const code = conflit ? '' : (x.code || '');
  const qr = aides.qrSrc(x);
  const [qrKo, setQrKo] = React.useState(false);   // un QR qui ne répond pas : rien plutôt qu'une image cassée (le code reste)
  const aCode = !!(x.code || x.code2 || qr || conflit);
  const ouvrir = guichet && aCode ? () => guichet(x) : (aCode ? aides.enGrand(x) : null);
  const voir = ouvrir ? () => { if (neuf) nouveaux.vu(x.cle || x.id); ouvrir(); } : null;
  const mention = mentionVerif(x);
  const rg = rangeeRetrait(x) || { limite: {} };
  // (4 déc.) Les IDENTITÉS du colis, comme la carte (`Contenu`) : l'achat relié (SA transaction, SA photo), la vente retournée,
  // ou « pas encore lu » et sa raison — la règle « un code ⇒ son achat » se juge aussi sur cette liste (banc retrait-contenu-code).
  const c0 = x.contenu || null;
  const relie = !!(c0 && c0.etat === 'relie'), autre = !!(c0 && c0.etat === 'autre-site'), retour = !!(c0 && c0.etat === 'retour'), pasLu = !!(c0 && c0.etat === 'pas-lu');
  const srcPhoto = ((relie || autre || retour) && c0.photo) || x.photo || null;
  const phrasePasLu = pasLu ? texteContenu(c0, tr) : '';
  const lieu = enGroupe ? '' : [p && p.nom ? p.nom : (nomT || tr('retraits.p.pointRelais')), p && p.ville && p.nom && !String(p.nom).includes(p.ville) ? p.ville : ''].filter(Boolean).join(' · ');
  const echeance = !mention && rg.limite && rg.limite.source === 'lue' && rg.limite.jour ? texteJourLimite(rg.limite.jour, loc) : '';
  // Le titre : celui de l'achat relié (ou de la vente retournée, ou de l'e-mail), comme la carte ; sans contenu lu, « Colis {transporteur} ».
  const c = x.contenu || null;
  const titreLu = c && (c.etat === 'relie' || c.etat === 'autre-site' || c.etat === 'retour') ? (c.titre || '') : (rg && rg.titreDe === 'email' ? rg.titre : '');
  const nonRelie = sansArticle(x) && !!x.suiviColis && !titreLu;
  const titre = nonRelie ? tr('r21.nonRelie') : (titreLu || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : (aides.titre ? aides.titre(x) : '')));
  // (14 déc., forme demandée) Colis sans code qui se retire au n° : le titre en 1re ligne, « Pas de code · n° … + pièce d'identité »
  // en petit sur la 2e — à la place du code, jamais à la place du titre.
  const numeroSous = !code && !conflit && x.numeroRetrait ? tr('retraits.v.sansCodeNumeroCourt', { n: x.numeroRetrait }) : '';
  return (
    <li className={'n-rp-longue-ligne' + (neuf ? ' is-nouveau' : '') + (mention ? ' is-verif' : '')} data-rp-longue-ligne={x.cle || x.id} data-rp-longue-point={(p && (p.cle || p.numero)) || ''} data-rp-colis={x.cle || x.id} data-rp-code={code} data-rp-verif={mention || undefined}>
      <span className="n-rp-longue-photo" aria-hidden="true" data-rp-photo={srcPhoto ? '1' : '0'} data-rp-photo-src={(relie || autre || retour) && srcPhoto ? srcPhoto : undefined}>{srcPhoto && Photo ? Photo(srcPhoto) : (transp && Logo ? <Logo cle={transp} taille={30}/> : (Icon ? <Icon name="box" size={20}/> : null))}</span>
      <span className="n-rp-longue-txt" data-rp-contenu={c0 ? c0.etat : ''} data-rp-contenu-tx={relie || retour ? c0.tx : undefined}>
        <MarqueNouveau genre="retraits" id={x.cle || x.id} t={dateRangeColis(x).ms} className="n-rp-longue-nouveau"/>{/* (21 déc.) « Nouveau », variante forte */}
        <span className="n-rp-longue-titre" data-rp-titre="" data-rp-pas-lu={pasLu ? '' : undefined} data-v2-contenu-raison={pasLu ? c0.raison : undefined}>{x.num ? <span className="n-rp-longue-num"><Plaque numero={x.num}/></span> : null}{titre}</span>
        <span className={'n-rp-longue-sous' + (numeroSous ? ' is-numero' : '')} data-rp-longue-lieu={enGroupe ? undefined : ''}>{lieu}{numeroSous ? <span className="n-rp-longue-numero" data-rp-sans-code="numero" data-rp-numero={x.numeroRetrait}>{(lieu ? ' · ' : '') + numeroSous}</span> : null}{echeance ? <span className="n-rp-longue-ech" data-rp-longue-echeance={rg.limite.jour}>{(lieu ? ' · ' : '') + echeance}</span> : null}{phrasePasLu ? <span className="n-rp-longue-pourquoi" data-rp-pas-lu-pourquoi=""><Pourquoi>{phrasePasLu}</Pourquoi></span> : null}</span>
        {nonRelie || x.relier ? <span className="n-rp-longue-suivi" data-rp-non-relie={nonRelie ? '1' : undefined}><NumeroSuivi suivi={x.suiviColis}/></span> : null}
        {mention ? <span className="n-rp-etiquette n-rp-longue-mention" data-n-ton="ambre" data-rp-verif-mention={mention}>{tr(MENTION[mention] || MENTION.autre)}</span> : null}
      </span>
      <span className="n-rp-longue-anneau"><AnneauRetrait limite={rg.limite && rg.limite.source !== 'inconnue' ? rg.limite : (x.limite || null)} arriveeMs={x.arriveeMs}/></span>
      {code ? <button type="button" className="n-rp-longue-code" data-rp-longue-code="" onClick={voir || undefined} aria-label={tr('retraits.g.montrer1') + ' · ' + code}>{grouperCode(code).map((m, i) => <code key={i + ':' + m}>{m}</code>)}</button>
        : numeroSous ? <span className="n-rp-longue-sans-code" aria-hidden="true" data-rp-sans-code-place=""/>
        // (30 déc., revue colis n° 2) Deux codes en désaccord : la case du code reste TOUCHABLE et ouvre le comptoir, qui montre les deux
        // (« Voir le détail des retraits » renvoyait à un écran absent : une alerte sans geste).
        : conflit && voir ? <button type="button" className="n-rp-longue-code is-conflit" data-rp-longue-code="conflit" data-rp-sans-code="conflit" onClick={voir} aria-label={tr('crv2.rp.deuxCodesAria')}>{tr('crv2.rp.deuxCodes')}</button>
        : <span className="n-rp-longue-sans-code" data-rp-sans-code={conflit ? 'conflit' : x.numeroRetrait ? 'numero' : 'pas-lu'}>{conflit ? tr('v2.passe.codesEnConflit') : sansCodeTexte(x)}</span>}
      {qr && !qrKo ? <button type="button" className="n-rp-longue-qr" data-rp-qr="" onClick={voir || undefined} aria-label={tr('retraits.v.qrEnGrand') + ' · ' + titre}><img src={qr} alt="" loading="lazy" decoding="async" onError={() => setQrKo(true)}/></button>
        : <span className="n-rp-longue-qr-vide" aria-hidden="true" data-rp-qr-absent={qr ? 'ko' : 'aucun'}/>}
      {aides.retirer ? <button type="button" className="sb-touche n-rp-longue-retire" data-rp-longue-retire="" aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => { try { aides.retirer(x); } catch (_) {} }}>{Icon ? <Icon name="check" size={16}/> : null}<span>{tr('retraits.g.retire')}</span></button> : null}
      {/* (30 déc., revue colis n° 2) « Relier l’article » sur SA ligne, sous la rangée (il passait par-dessus l'anneau et le code à 390 px). */}
      <BoutonRelier x={x} Icon={Icon} nom={titre}/>
    </li>
  );
}

// (7 déc., Julien : « Pour les codes de retrait, tri quand même, par point de relais s'il te plaît et par transporteur ») LA LISTE
// RANGÉE : un groupe par POINT (son nom, sa ville ; par ordre alphabétique, le point inconnu en dernier, toujours visible), dedans
// un sous-groupe par TRANSPORTEUR du colis (logo + nom), dedans les rangées longues du plus récent au plus vieux. Le point et le
// transporteur sont dits UNE fois, dans leur en-tête (§7) ; la rangée garde l'échéance. Règle : src/retraitsVue.js
// `grouperParPointTransporteur` (aucun colis écarté ni fusionné).
function ListeParPoint({ points, n, aides, Photo, Icon, Logo, nouveaux, loc, ouvrirGuichet }) {
  const nomTransporteur = (k) => (aides && aides.nomTransporteur ? aides.nomTransporteur(k) : '') || '';
  const groupes = grouperParPointTransporteur(points, { nomTransporteur });
  return (
    <div className="n-rp-tri" data-rp-longue={String(n)} data-rp-tri="point-transporteur" data-v2-bloc="passes">
      {groupes.map((g) => { const p = g.p;
        const nom = g.inconnu ? tr('retraits.tri.pointInconnu') : (p.nom || p.adresse || p.rue || tr('retraits.p.pointRelais'));
        const ville = !g.inconnu && p.ville && !normTexte(nom).includes(normTexte(p.ville)) ? p.ville : '';
        return (
          <section key={g.cle} className="n-rp-tri-point" id={'n-rp-' + g.cle} data-rp-tri-point={g.cle} data-rp-tri-point-nom={nom} data-rp-tri-inconnu={g.inconnu ? '1' : '0'} data-rp-tri-n={String(g.colis.length)}>
            <h3 className="n-rp-tri-point-tete">
              <span className="n-rp-tri-point-nom">{nom}</span>
              {ville ? <span className="n-rp-tri-ville">{ville}</span> : null}
              {/* (14 déc.) « 1 » à côté d'un point qui n'a qu'un colis répète la rangée : dit seulement à partir de 2. */}
              {g.colis.length > 1 ? <span className="n-rp-tri-n" aria-label={tr('retraits.v.nColis', { n: g.colis.length })}>{g.colis.length}</span> : null}
            </h3>
            {g.transporteurs.map((t) => { const nomT = t.transp ? (nomTransporteur(t.transp) || t.transp) : tr('retraits.tri.transpInconnu');
              return (
                <div key={t.transp || 'aucun'} className="n-rp-tri-transp" data-rp-tri-transp={t.transp || 'aucun'}>
                  {/* (14 déc., Julien : « laisse bien les logos… mais ces choses inutiles, tu les enlèves… clair, net, précis ») Le logo et
                      le nom du transporteur restent quand il est CONNU ; « Transporteur pas dit » (une boîte, aucune information) ne s'écrit plus. */}
                  {t.transp ? <h4 className="n-rp-tri-transp-tete">
                    <span className="n-rp-tri-logo" aria-hidden="true">{Logo ? <Logo cle={t.transp} taille={20}/> : (Icon ? <Icon name="box" size={14}/> : null)}</span>
                    <span>{nomT}</span>
                  </h4> : null}
                  <ul className="n-rp-longue">
                    {t.colis.map((x) => <LigneLongue key={x.cle || x.id} x={x} p={p} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} transp={t.transp} nouveaux={nouveaux} loc={loc} nomT={t.transp ? nomT : ''} enGroupe guichet={ouvrirGuichet ? (c) => ouvrirGuichet(p, c) : null}/>)}
                  </ul>
                </div>); })}
          </section>); })}
    </div>
  );
}

// QUAND un achat en route arrive (src/relaisPrevision.js) : une date LUE, le texte de Vinted, ou « pas encore dite ».
function phraseArrivee(a, loc) {
  const ar = arriveePrevue(a);
  const jour = (j) => { try { return new Date(j + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' }); } catch (_) { return j; } };
  if (ar.cle === 'lue' && ar.dans === 0) return { cle: 'aujourdhui', texte: tr('retraits.p.prevuAuj') };
  if (ar.cle === 'lue' && ar.dans === 1) return { cle: 'demain', texte: tr('retraits.p.prevuDemain') };
  if (ar.cle === 'lue') return { cle: 'lue', texte: tr('retraits.p.prevuLe', { date: jour(ar.jour) }) };
  if (ar.cle === 'lue-passee') return { cle: 'passee', texte: tr('retraits.p.prevuPasse', { date: jour(ar.jour) }) };
  if (ar.cle === 'vinted') return { cle: 'vinted', texte: tr('retraits.p.prevuVinted', { texte: ar.texte }) };
  return { cle: 'pas-dite', texte: tr('retraits.p.pasDite') };
}
// Un achat EN ROUTE vers ce point : photo, titre, quand il arrive. Lecture seule, aucun geste.
function LigneEnRoute({ a, Photo, Icon, loc }) {
  const q = phraseArrivee(a, loc);
  return (
    <li className="n-rp-route" data-rp-route={a.id} data-rp-route-quand={q.cle}>
      <span className="n-rp-vignette" aria-hidden="true">{a.photo && Photo ? Photo(a.photo) : (Icon ? <Icon name="box" size={22}/> : null)}</span>
      <span className="n-rp-colis-texte">
        <span className="n-rp-route-titre">{a.titre || tr('v2.enRoute.sansTitre')}</span>
        <span className={'n-rp-route-quand' + (q.cle === 'aujourdhui' || q.cle === 'demain' ? ' is-proche' : '')}>{[q.texte, a.compte].filter(Boolean).join(' · ')}</span>
      </span>
    </li>
  );
}

function CartePoint({ p, aides, Photo, Icon, Logo, nouveaux, apple, loc, variante = 'c', premier = false, ouvrirGuichet = null }) {
  const { comptes, verif } = colisDuPoint(p);
  const colis = [...comptes, ...verif];
  const attendus = p.attendus || [];
  // (29 nov., lot achats-suivi — « Transporteur » écrit à côté d'un carré vide) « autre » n'est PAS un transporteur : c'est l'e-mail
  // de Vinted (« ton achat t'attend »), qui ne le nomme pas. Le premier transporteur NOMMÉ, sinon l'épingle et rien d'écrit.
  const transp = (p.transporteurs || []).find((k) => k && k !== 'autre') || '';
  const nomT = transp ? aides.nomTransporteur(transp) : '';
  const rebours = compteARebours(limiteDuPoint(p));
  // (24 nov., retrait-parfait) L'OUVERTURE d'après les horaires LUS : « ouvert maintenant · ferme à 19 h » / « fermé — ouvre à
  // 8 h », puis les plages d'aujourd'hui. `ouvertureDe` absent (un banc ancien) ⇒ la phrase d'avant (`horairesDe`).
  const ouv = aides.ouvertureDe ? aides.ouvertureDe(p) : null;
  const horaires = ouv ? [ouv.phrase, ouv.jour ? tr('retraits.p.aujourdhui', { h: ouv.jour }) : ''].filter(Boolean).join(' · ') : (aides.horairesDe ? aides.horairesDe(p) : '');
  const lien = '';   // (19 déc., Julien : « pas un lien vers l'itinéraire ») aucun itinéraire (audit-point-verifie I1)
  // (23 nov. au soir, capture iPhone de Julien : « le transporteur inconnu, le logo mal mis ça va pas ») Un point dont le NOM n'est
  // pas lu porte le nom de son TRANSPORTEUR (« Vinted Go ») — jamais « Point pas encore connu » à côté de ses horaires lus (c'était
  // une contradiction : on savait quand il ouvre). Sans transporteur non plus : « Point relais ». `data-rp-nom-de` le dit.
  const nomDe = p.nom ? 'point' : nomT ? 'transporteur' : 'aucun';
  const lieu = p.nom || nomT || tr('retraits.p.pointRelais');
  // Le nom d'un point est parfois son adresse (« 10 Rue du Bois Aurant ») : la ligne d'adresse ne la redit pas, elle dit la ville.
  const adresse = p.adresse && p.nom && normTexte(p.adresse).startsWith(normTexte(p.nom)) ? (p.ville || '') : (p.adresse || '');
  // « adresse pas lue » seulement quand RIEN d'autre n'est lu sur ce point (ni adresse ni horaires) : jamais « pas lu » à côté d'un lu.
  const adresseTxt = adresse || (p.adresse || horaires ? '' : tr('retraits.v.adressePasLue'));
  const sorte = colis.length ? tr(p.consigne ? 'retraits.p.consigne' : 'retraits.p.comptoir') : '';
  // C : la ligne sous le nom = « transporteur · consigne · avant le 24 nov. » — le transporteur seulement s'il n'est pas déjà le titre,
  // « comptoir » (le cas courant) seulement pour le lecteur d'écran ; l'échéance LUE en texte calme (plus de pastille).
  const c = variante === 'c';
  // (24 nov., capture de Julien : « Transporteur pas dit · comptoir », « limite pas lue ») En C, ce qu'on ne sait pas ne s'écrit pas.
  const sousTitre = c ? [nomDe === 'point' ? nomT : '', p.consigne && sorte ? sorte : ''].filter(Boolean).join(' · ')
    : [nomT || (colis.length ? tr('retraits.v.transpInconnu') : ''), sorte].filter(Boolean).join(' · ');
  const echeance = !colis.length ? null
    : !comptes.length ? { cle: 'verif', presse: true, texte: tr('retraits.v.nVerif', { n: verif.length }) }
    : rebours ? { cle: rebours.cle, presse: !!rebours.ambre, texte: c ? texteEcheance(rebours, loc) : texteEtatPoint(rebours, loc) }
    : c ? null : { cle: 'pas-lu', presse: false, texte: tr('retraits.v.limitePasLue') };
  // Plusieurs colis : chaque rangée dit sa date limite seulement si elles DIFFÈRENT (sinon l'en-tête la dit, une fois).
  const joursLus = new Set(colis.map((x) => { const r = rangeeRetrait(x); return r && r.limite && r.limite.source === 'lue' ? r.limite.jour : ''; }).filter(Boolean));
  const avecLimite = colis.length > 1 && joursLus.size > 1;
  const guichet = ouvrirGuichet ? (x) => ouvrirGuichet(p, x) : null;
  const nMontrer = colis.filter((x) => x.code || x.code2 || aides.qrSrc(x) || (x.codesDesaccord && x.codesDesaccord.length > 1)).length;
  const seulColis = colis.length === 1 && colis[0] && colis[0].code && !(colis[0].codesDesaccord && colis[0].codesDesaccord.length > 1) ? colis[0] : null;
  const codeSeul = seulColis ? aides.enGrand(seulColis) : null;
  return (
    <article className="n-rp-carte" data-v2-passe={p.inconnu ? 'inconnu' : String(p.numero || '')} data-v2-passe-n={String(colis.length)} id={'n-rp-' + (p.cle || p.numero)} data-rp-point={p.inconnu ? 'inconnu' : String(p.numero || '')} data-rp-n={String(comptes.length)} data-rp-verif-n={String(verif.length)} data-rp-attendus={String(attendus.length)} data-rp-sorte={p.consigne ? 'consigne' : 'comptoir'} aria-label={tr('v2.passe.aria', { lieu, n: colis.length })}>
      {/* (21 nov., relier-code) Le BANDEAU du point, une fois : la couleur douce de son transporteur, son logo, le nom du point,
          « transporteur · comptoir / consigne », et l'échéance LUE à droite (ambre à moins de 2 j) ; dessous l'adresse et Itinéraire. */}
      <header className="n-rp-tete" data-rp-teinte={transp || 'aucun'}>
        <div className="n-rp-tete-ligne">
          <span className="n-rp-logo" aria-hidden="true" data-rp-logo={transp || 'aucun'}>{transp && Logo ? <Logo cle={transp} taille={c ? 36 : 24}/> : (Icon ? <Icon name="pin" size={18}/> : null)}</span>
          <span className="n-rp-tete-txt">
            <h3 className="n-rp-nom" data-rp-nom-de={nomDe}>{lieu}</h3>
            <span className="n-rp-transp" data-rp-transp={transp} data-rp-sous-titre=""><span data-rp-sorte-etiquette={sorte ? (p.consigne ? 'consigne' : 'comptoir') : undefined}>{sousTitre}</span>
              {sorte ? <span className="n-rp-lu">{tr(p.consigne ? 'v2.passe.consigne' : 'v2.passe.comptoir')}</span> : null}
              {c && echeance ? <><span className="n-rp-sep" aria-hidden="true">{sousTitre ? ' · ' : ''}</span><span className={'n-rp-echeance' + (echeance.presse ? ' is-presse' : '')} data-rp-rebours={echeance.cle}>{echeance.texte}</span></> : null}</span>
          </span>
          {!c && echeance ? <span className="n-rp-etiquette n-rp-etat" data-n-ton={echeance.presse ? 'ambre' : 'neutre'} data-rp-rebours={echeance.cle}>{echeance.texte}</span> : null}
        </div>
        {adresseTxt || (horaires && !ouv) ? <div className="n-rp-adresse-ligne">
          <span className="n-rp-adresse" data-rp-adresse="">{adresseTxt ? <span className="n-rp-adresse-txt">{adresseTxt}</span> : null}{horaires && !ouv ? <span className="n-rp-horaires" data-rp-horaires="">{adresseTxt ? ' · ' : ''}{horaires}</span> : null}</span>
          {lien && !c ? <a className="n-rp-itineraire" href={lien} target="_blank" rel="noopener noreferrer" data-rp-itineraire="">{Icon ? <Icon name="pin" size={15}/> : null}<span>{tr('retraits.v.itineraire')}</span></a> : null}
        </div> : null}
        {/* (24 nov., retrait-parfait) L'OUVERTURE sur sa propre ligne (elle passe à la ligne si besoin, l'adresse reste sur une). */}
        {horaires && ouv ? <p className="n-rp-ouverture n-rp-horaires" data-rp-horaires="" data-rp-ouverture={ouv.etat} data-rp-horaires-jour={ouv.jour || ''}>{ouv.phrase}{ouv.phrase && ouv.jour ? ' · ' : ''}{ouv.jour ? <span className="n-rp-ouverture-jour">{tr('retraits.p.aujourdhui', { h: ouv.jour })}</span> : null}</p> : null}
      </header>
      {colis.length ? <ul className="n-rp-liste">
        {comptes.map((x) => <LigneColis key={x.cle || x.id} x={x} aides={aides} Photo={Photo} Icon={Icon} nouveaux={nouveaux} guichet={guichet} avecLimite={avecLimite} loc={loc}/>)}
      </ul> : <p className="n-rp-rien-ici" data-rp-rien-ici="">{tr('retraits.p.rienIci')}</p>}
      {verif.length ? <>
        {/* (23 nov. au soir, « une phrase courte par bloc ») La phrase courte ; le pourquoi (code et QR gardés…) replié. */}
        {c ? <div className="n-rp-verif-tete" data-rp-verif-tete={verif.length}><span>{tr('retraits.m.horsCompteCourt')}</span> <Pourquoi>{tr('retraits.m.horsCompte')}</Pourquoi></div>
          : <p className="n-rp-verif-tete" data-rp-verif-tete={verif.length}>{tr('retraits.m.horsCompte')}</p>}
        <ul className="n-rp-liste" data-rp-verif-liste="">
          {verif.map((x) => <LigneColis key={x.cle || x.id} x={x} aides={aides} Photo={Photo} Icon={Icon} nouveaux={nouveaux} guichet={guichet} avecLimite={avecLimite} loc={loc}/>)}
        </ul>
      </> : null}
      {/* (21 nov., ext. 5.411) EN ROUTE VERS CE POINT : les achats dont le suivi de CETTE transaction nomme ce point (identité,
          `attendus` de pointsARetirer), repliés sous les colis déjà là ; ouverts quand rien n'attend encore ici. */}
      {/* (23 nov., lot retours-suivi — proposition C choisie par défaut : « regroupé par point relais, idéal pour la tournée »)
          Les gestes du point, en VRAIS boutons au pied de la carte : « Itinéraire » (le plein de l'écran sur le premier point,
          celui qui presse le plus — `trierPoints`) et, quand UN seul colis attend ici avec son code, « Code » (le plein écran
          pour le guichet, le geste d'avant `enGrand`). Plusieurs colis : chaque code se touche dans sa rangée. */}
      {variante === 'c' && guichet && nMontrer ? <div className="n-actions n-rp-actions" data-n-actions={(lien ? 1 : 0) + 1}>
        {lien ? <span className="n-bouton-bloc"><a className="n-bouton n-action" data-n-variante="teinte" href={lien} target="_blank" rel="noopener noreferrer" data-rp-itineraire="">
          <span className="n-bouton-icone" aria-hidden="true">{Icon ? <Icon name="pin" size={18}/> : null}</span><span className="n-bouton-libelle">{tr('retraits.v.itineraire')}</span></a></span> : null}
        <span className="n-bouton-bloc"><button type="button" className="n-bouton n-action" data-n-variante={premier ? 'plein' : 'teinte'} data-rp-code-plein="" data-rp-montrer={String(nMontrer)} onClick={() => guichet(colis.find((x) => x.code || x.code2 || aides.qrSrc(x)) || colis[0])}>
          <span className="n-bouton-icone" aria-hidden="true">{Icon ? <Icon name="qr" size={18}/> : null}</span><span className="n-bouton-libelle">{nMontrer > 1 ? tr('retraits.g.montrerN', { n: nMontrer }) : tr('retraits.g.montrer1')}</span></button></span>
      </div> : variante === 'c' && (lien || codeSeul) ? <div className="n-actions n-rp-actions" data-n-actions={(lien ? 1 : 0) + (codeSeul ? 1 : 0)}>
        {lien ? <span className="n-bouton-bloc"><a className="n-bouton n-action" data-n-variante={premier ? 'plein' : 'teinte'} href={lien} target="_blank" rel="noopener noreferrer" data-rp-itineraire="">
          <span className="n-bouton-icone" aria-hidden="true">{Icon ? <Icon name="pin" size={18}/> : null}</span><span className="n-bouton-libelle">{tr('retraits.v.itineraire')}</span></a></span> : null}
        {codeSeul ? <span className="n-bouton-bloc"><button type="button" className="n-bouton n-action" data-n-variante="teinte" data-rp-code-plein="" onClick={codeSeul}>
          <span className="n-bouton-icone" aria-hidden="true">{Icon ? <Icon name="agrandir" size={18}/> : null}</span><span className="n-bouton-libelle">{tr('rt.r.code')}</span></button></span> : null}
      </div> : null}
      {attendus.length ? <details className="n-rp-routes" data-rp-routes={String(attendus.length)} open={!colis.length}>
        <summary className="n-rp-routes-tete"><span>{tr('retraits.p.enRouteVers')}</span><span className="n-rp-routes-n">{attendus.length}</span></summary>
        <ul className="n-rp-liste">{attendus.map((a) => <LigneEnRoute key={a.id} a={a} Photo={Photo} Icon={Icon} loc={loc}/>)}</ul>
      </details> : null}
    </article>
  );
}
const normTexte = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// (3 déc., Julien : « améliorer les codes de retrait, faire une barre de progression, c'est plus beau que du gros texte, je veux
// aussi que ça soit plus petit et plus carré ») LA BARRE DE GARDE : gris = écoulé, encre (blanc la nuit) = ce qui reste, la phrase
// dessous (« 2 j restants », « dernier jour » en gras). Les deux dates sont LUES (`barreRetrait`, src/retraitsVue.js) ; limite pas
// lue ⇒ aucune barre, « date limite pas encore connue » en gris ; arrivée pas lue ⇒ la phrase seule (jamais une barre devinée).
function BarreGarde({ b, depasse = false }) {
  // Aucun colis compté, mais un « à vérifier » dont la limite LUE est passée : la phrase seule (« délai dépassé »), jamais « inconnue ».
  if ((!b || b.etat === 'inconnue') && depasse) return <p className="n-rp-garde is-inconnue" data-rp-barre="depasse-verif">{tr('retraits.tu.depasse')}</p>;
  if (!b || b.etat === 'inconnue') return <p className="n-rp-garde is-inconnue" data-rp-barre="inconnue">{tr('retraits.tu.inconnue')}</p>;
  const texte = b.cle === 'depasse' ? tr('retraits.tu.depasse') : b.cle === 'dernier' ? tr('retraits.tu.dernier') : tr('retraits.tu.restants', { n: b.jours });
  const reste = b.etat === 'barre' ? Math.round((1 - b.part) * 100) : null;
  return (
    <div className={'n-rp-garde' + (b.cle !== 'reste' ? ' is-presse' : '')} data-rp-barre={b.etat} data-rp-barre-cle={b.cle} data-rp-barre-jours={String(b.jours)}>
      {b.etat === 'barre' ? <div className="n-rp-garde-piste" role="progressbar" aria-label={tr('retraits.tu.barreAria')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={reste} aria-valuetext={texte}
        data-rp-barre-reste={String(reste)}>
        <span className="n-rp-garde-ecoule" data-rp-barre-ecoule={String(100 - reste)} style={{ width: (100 - reste) + '%' }}/>
      </div> : null}
      <span className="n-rp-garde-txt" data-rp-barre-txt="">{texte}</span>
    </div>
  );
}

// (3 déc.) LA TUILE d'un point : petite, presque carrée, noire (style « pilules ») — le transporteur et le nom du point sur une
// ligne, le(s) CODE(s) en chasse fixe de taille moyenne, la barre de garde, les photos en petits ronds, et les états qui ne
// comptent pas en étiquettes grises (« à vérifier », « peut-être en double », « pas compté »). Toucher la tuile ouvre le détail
// (la carte du point d'avant, entière : codes, QR, adresse, horaires, Itinéraire, colis, « Retiré » au comptoir).
function TuilePoint({ p, aides, Photo, Icon, Logo, onOuvrir }) {
  const { comptes, verif } = colisDuPoint(p);
  const colis = [...comptes, ...verif];
  const transp = (p.transporteurs || []).find((k) => k && k !== 'autre') || '';
  const nomT = transp ? aides.nomTransporteur(transp) : '';
  const lieu = p.nom || nomT || tr('retraits.p.pointRelais');
  const b = barrePoint(p);
  const mentions = new Set(verif.map(mentionVerif));
  const tags = [
    verif.length && !mentions.has('doute') ? { cle: 'verif', texte: tr('retraits.tu.aVerifier') } : null,
    mentions.has('doute') ? { cle: 'doute', texte: tr('retraits.tu.double') } : null,
    !comptes.length ? { cle: 'pas-compte', texte: tr('retraits.tu.pasCompte') } : null,
  ].filter(Boolean);
  const montres = colis.slice(0, 2);
  const ouvrir = () => onOuvrir && onOuvrir(p);
  return (
    <article className="n-rp-tuile" role="button" tabIndex={0} onClick={ouvrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } }}
      aria-label={tr('retraits.tu.aria', { lieu, n: colis.length })} data-rp-tuile={p.inconnu ? 'inconnu' : String(p.numero || '')} data-rp-tuile-n={String(comptes.length)} data-rp-tuile-verif={String(verif.length)}>
      <div className="n-rp-tuile-tete">
        <span className="n-rp-tuile-logo" aria-hidden="true" data-rp-logo={transp || 'aucun'}>{transp && Logo ? <Logo cle={transp} taille={20}/> : (Icon ? <Icon name="pin" size={14}/> : null)}</span>
        <span className="n-rp-tuile-nom">{lieu}</span>
      </div>
      <div className="n-rp-tuile-codes">
        {montres.map((x) => { const conflit = x.codesDesaccord && x.codesDesaccord.length > 1; const code = conflit ? '' : (x.code || '');
          return code ? <code key={x.cle || x.id} className={'n-rp-tuile-code' + (code.length > 7 ? ' is-long' : '')} data-rp-tuile-code={code}>{grouperCode(code).join(' ')}</code>
            : <span key={x.cle || x.id} className="n-rp-tuile-sans-code" data-rp-tuile-code="">{conflit ? tr('v2.passe.codesEnConflit') : sansCodeTexte(x)}</span>; })}
        {colis.length > 2 ? <span className="n-rp-tuile-plus" data-rp-tuile-plus={String(colis.length - 2)}>{tr('retraits.tu.plus', { n: colis.length - 2 })}</span> : null}
      </div>
      <BarreGarde b={b} depasse={!comptes.length && mentions.has('depasse')}/>
      <div className="n-rp-tuile-pied">
        <span className="n-rp-tuile-photos" aria-hidden="true">{colis.slice(0, 4).map((x) => { const src = x.photo || (x.contenu && x.contenu.photo) || null;
          return <span key={x.cle || x.id} className="n-rp-tuile-photo" data-rp-photo={src ? '1' : '0'}>{src && Photo ? Photo(src) : (Icon ? <Icon name="box" size={12}/> : null)}</span>; })}</span>
        {tags.map((t) => <span key={t.cle} className="n-rp-tuile-tag" data-rp-tag={t.cle}>{t.texte}</span>)}
      </div>
    </article>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// (3 déc. soir, Julien choisit B : « des bandes de 72 px », « mets le QR code dans l'espace vide », « tri par transporteur et
// point relais », puis « mets pas l'adresse sauf si on clique dessus, peut-être pareil pour l'heure d'ouverture ») LES BANDES.
//   · groupes par TRANSPORTEUR (logo + nom), puis par POINT (son nom seul ; le toucher déplie, au ressort de l'île, l'adresse,
//     les horaires LUS et Itinéraire ; un second toucher replie) ; (4 déc., Julien : « le plus récent en haut et le plus vieux
//     en bas ») un groupe se range par son colis ARRIVÉ le plus récemment (`grouperBandes`, src/retraitsVue.js : arrivée lue,
//     sinon le dernier état prouvé ; aucune date ⇒ en dernier, « date inconnue ») ; le dépassé garde son signal ;
//   · une BANDE par colis : la photo de l'achat relié PAR IDENTITÉ seulement (`rangeeRetrait(x).photo` : n° de suivi, n° de SA
//     commande, code de retrait — jamais le titre), sinon une case hachurée et « Achat pas relié » ; le CODE qui rétrécit puis
//     passe à la ligne, jamais coupé ; le QR en vignette s'il existe (aucun faux QR), qui ouvre le comptoir en grand ; à droite
//     l'échéance en mots, la barre (trajet puis garde jusqu'à la limite), et la date d'arrivée au point si elle est lue ;
//   · toucher la bande ouvre le détail du point (la carte entière : codes, QR, adresse, horaires, Itinéraire, « Retiré »).
// ════════════════════════════════════════════════════════════════════════════
const PLANCHER_CODE = 16;
// Le code tient dans sa case : on réduit jusqu'à 16 px, puis on le laisse passer à la ligne (par groupes) — jamais d'ellipse.
function CodeAjuste({ code }) {
  const ref = React.useRef(null);
  const morceaux = grouperCode(code);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ajuster = () => {
      el.classList.remove('is-casse'); el.style.fontSize = ''; el.style.lineHeight = '';
      let t = parseFloat(getComputedStyle(el).fontSize) || 24;
      while (el.scrollWidth > el.clientWidth + 0.5 && t > PLANCHER_CODE) { t -= 1; el.style.fontSize = t + 'px'; el.style.lineHeight = Math.round(t * 1.18) + 'px'; }
      if (el.scrollWidth > el.clientWidth + 0.5) el.classList.add('is-casse');
      el.setAttribute('data-bd-code-px', String(Math.round(parseFloat(getComputedStyle(el).fontSize))));
    };
    ajuster();
    return observerTaille([el.parentElement || el], ajuster);
  }, [code]);
  return <code ref={ref} className="n-rp-bd-code" data-bd-code={code} data-bd-code-groupes={String(morceaux.length)}>{morceaux.join(' ')}</code>;
}

// L'échéance en mots : lue (« Dernier jour », « Demain », « 4 jours », « Délai dépassé »), estimée (« ≈ 2 jours »), sinon
// « Délai pas connu ». `presse` : dépassé, dernier jour, demain (en gras, jamais une couleur).
function motsEcheance(e, verifDepasse) {
  if (verifDepasse) return { cle: 'depasse', texte: tr('retraits.bd.depasse'), presse: true };
  if (!e || e.jours == null) return { cle: 'inconnue', texte: tr('retraits.bd.inconnu'), presse: false };
  if (e.source === 'estimee') return e.jours < 0 ? { cle: 'estimee', texte: tr('retraits.bd.estimePasse'), presse: false } : { cle: 'estimee', texte: tr('retraits.bd.estime', { n: e.jours }), presse: false };
  if (e.jours < 0) return { cle: 'depasse', texte: tr('retraits.bd.depasse'), presse: true };
  if (e.jours === 0) return { cle: 'dernier', texte: tr('retraits.bd.dernier'), presse: true };
  if (e.jours === 1) return { cle: 'demain', texte: tr('retraits.bd.demain'), presse: true };
  return { cle: 'reste', texte: tr('retraits.bd.jours', { n: e.jours }), presse: false };
}

// LA BARRE : trois points pour le trajet (payé, expédié, en transit — allumés par LEUR date lue), puis la garde au point jusqu'au
// trait de la limite. Remplie d'après les deux dates LUES (`barreRetrait`) ; limite estimée ⇒ la fin en pointillés ; limite pas
// connue ⇒ la piste s'efface, aucun trait de fin ; dépassé ou dernier jour ⇒ pleine. Le point lumineux = maintenant.
const DEBUT_GARDE = 36;
function BarreBande({ x, e }) {
  const etapes = (x.trajet && Array.isArray(x.trajet.etapes)) ? x.trajet.etapes : [];
  const lue = (cle) => etapes.some((s) => s.cle === cle && s.lue);
  const auPoint = lue('point') || Number.isFinite(Number(x.arrivee));
  const b = barreRetrait(x);
  let part = null;   // part ÉCOULÉE de la garde (0..1) ; null = pas sue
  if (b.etat === 'barre') part = b.part;
  else if (e && e.source === 'lue' && e.jours != null && e.jours <= 0) part = 1;
  else if (e && e.source === 'estimee' && Number.isFinite(Number(x.arrivee))) {
    const fin = Date.parse(String((x.limite && x.limite.jour) || '') + 'T23:59:59'); const arr = Number(x.arrivee);
    if (Number.isFinite(fin) && fin > arr) part = Math.min(1, Math.max(0, (Date.now() - arr) / (fin - arr)));
  }
  const sorte = e && e.source === 'lue' ? 'lue' : e && e.source === 'estimee' ? 'estimee' : 'inconnue';
  const rempli = auPoint ? DEBUT_GARDE + (100 - DEBUT_GARDE) * (part == null ? 0 : part) : (lue('transit') ? DEBUT_GARDE * 0.75 : lue('expedie') ? DEBUT_GARDE / 2 : 0);
  const pts = [['paye', 0], ['expedie', DEBUT_GARDE / 2], ['transit', DEBUT_GARDE]];
  return (
    <span className="n-rp-bd-barre" data-bd-barre={sorte} data-bd-part={part == null ? '' : String(Math.round(part * 100))} role="img" aria-label={tr('retraits.tu.barreAria')}>
      <span className="n-rp-bd-piste"/>
      <span className="n-rp-bd-rempli" style={{ width: rempli + '%' }}/>
      {pts.map(([cle, at]) => <span key={cle} className={'n-rp-bd-pt' + (lue(cle) || auPoint ? ' is-lu' : '')} style={{ left: at + '%' }}/>)}
      {sorte !== 'inconnue' ? <span className="n-rp-bd-fin" data-bd-fin={sorte}/> : null}
      {auPoint ? <span className="n-rp-bd-maintenant" style={{ left: rempli + '%' }}/> : null}
    </span>
  );
}

function BandeColis({ x, aides, Photo, Icon, onOuvrir, onQr, loc }) {
  const rg = rangeeRetrait(x) || { contenu: null, photo: null, titre: '' };
  const c = rg.contenu;
  const identite = !!(c && (c.etat === 'relie' || c.etat === 'retour' || c.etat === 'autre-site'));
  const photo = identite && rg.photo && Photo ? Photo(rg.photo) : null;
  const conflit = Array.isArray(x.codesDesaccord) && x.codesDesaccord.length > 1;
  const code = conflit ? '' : String(x.code || x.code2 || '');
  const qr = aides && aides.qrSrc ? aides.qrSrc(x) : '';
  const mention = mentionVerif(x);
  const e = echeanceColis(x);
  const m = motsEcheance(e, mention === 'depasse');
  const sous = identite ? [rg.titre || (aides && aides.titre ? aides.titre(x) : ''), c && c.taille ? c.taille : ''].filter(Boolean).join(' · ') : tr('retraits.bd.pasRelie');
  const etapePoint = x.trajet && Array.isArray(x.trajet.etapes) ? x.trajet.etapes.find((s) => s.cle === 'point' && s.lue) : null;
  // (4 déc.) La date qui RANGE la bande (le plus récent en haut) ; aucune date lue ⇒ « date inconnue », dit, jamais devinée.
  const dr = dateRangeColis(x);
  const cap = mention ? tr(mention === 'doute' ? 'retraits.tu.double' : 'retraits.tu.aVerifier') : etapePoint ? tr('retraits.bd.auPoint', { date: jourCourt(etapePoint.at, loc) }) : dr.ms == null ? tr('retraits.bd.dateInconnue') : '';
  const ouvrir = () => onOuvrir && onOuvrir(x);
  return (
    <li className={'n-rp-bd' + (mention ? ' is-verif' : '') + (qr ? ' avec-qr' : '')} data-bd-colis={x.cle || x.id} data-bd-tx={identite && c.tx ? String(c.tx) : undefined} data-bd-identite={identite ? c.etat : 'aucune'} data-bd-arrivee={dr.ms == null ? '' : String(dr.ms)} data-bd-arrivee-source={dr.source} data-bd-cle={m.cle} data-bd-jours={e.jours == null ? '' : String(e.jours)} data-bd-qr={qr ? '1' : '0'} data-bd-verif={mention || undefined}>
      <div className="n-rp-bd-corps" role="button" tabIndex={0} onClick={ouvrir} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ouvrir(); } }}
        aria-label={tr('retraits.bd.aria', { titre: identite ? sous : tr('retraits.bd.pasRelie'), mots: m.texte })}>
        <span className={'n-rp-bd-photo' + (photo ? '' : ' is-vide')} aria-hidden="true" data-bd-photo={photo ? rg.photo : ''}>
          {photo || (Icon ? <Icon name="box" size={20}/> : null)}
          {identite && c.nb ? <span className="n-rp-bd-lot">{tr('retraits.bd.lot', { n: c.nb })}</span> : null}
        </span>
        <span className="n-rp-bd-col">
          {code ? <CodeAjuste code={code}/> : <span className="n-rp-bd-sans-code" data-bd-code="">{conflit ? tr('v2.passe.codesEnConflit') : sansCodeTexte(x)}</span>}
          <span className={'n-rp-bd-titre' + (identite ? '' : ' is-pas-relie')} data-bd-titre="">{sous}</span>
        </span>
        {qr ? <span className="n-rp-bd-qr-place" aria-hidden="true"/> : null}
        <span className="n-rp-bd-droite">
          <span className={'n-rp-bd-mots' + (m.presse ? ' is-presse' : '')} data-bd-mots={m.cle}>{m.texte}</span>
          <BarreBande x={x} e={e}/>
          {cap ? <span className="n-rp-bd-cap">{cap}</span> : null}
        </span>
      </div>
      {qr ? <button type="button" className="n-rp-bd-qr" data-bd-qr-btn="" onClick={(ev) => { ev.stopPropagation(); if (onQr) onQr(x); }} aria-label={tr('retraits.v.qrEnGrand')}>
        <img src={qr} alt="" loading="lazy" decoding="async"/></button> : null}
    </li>
  );
}

// L'en-tête d'un point : son NOM seul ; le toucher déplie l'île (adresse, horaires LUS, Itinéraire), un second la replie.
function TetePointBande({ p, aides, Icon, apple, ouvert, onBascule }) {
  const transp = p.transporteurs ? (p.transporteurs.find((k) => k && k !== 'autre') || '') : '';
  const nomT = transp && aides.nomTransporteur ? aides.nomTransporteur(transp) : '';
  const lieu = p.nom || nomT || tr('retraits.p.pointRelais');
  const ouv = aides.ouvertureDe ? aides.ouvertureDe(p) : null;
  const horaires = ouv ? [ouv.phrase, ouv.jour ? tr('retraits.p.aujourdhui', { h: ouv.jour }) : ''].filter(Boolean).join(' · ') : (aides.horairesDe ? aides.horairesDe(p) : '');
  const adresse = p.adresse && p.nom && normTexte(p.adresse).startsWith(normTexte(p.nom)) ? (p.ville || '') : (p.adresse || '');
  const lien = '';   // (19 déc., Julien : « pas un lien vers l'itinéraire ») aucun itinéraire (audit-point-verifie I1)
  const id = 'n-rp-bd-plus-' + String(p.cle || p.numero || lieu).replace(/[^a-z0-9_-]/gi, '');
  if (!adresse && !horaires && !lien) return <h4 className="n-rp-bd-point is-seul" data-bd-point={lieu}><span className="n-rp-bd-point-nom">{lieu}</span></h4>;
  return (
    <>
      <h4 className="n-rp-bd-point-h"><button type="button" className="n-rp-bd-point" data-bd-point={lieu} aria-expanded={ouvert} aria-controls={id} onClick={onBascule}>
        <span className="n-rp-bd-point-nom">{lieu}</span>
        <svg className="n-rp-bd-chevron" viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3l4 4-4 4"/></svg>
      </button></h4>
      <div className={'n-rp-bd-plus' + (ouvert ? ' is-ouvert' : '')} id={id} data-bd-plus={ouvert ? '1' : '0'} aria-hidden={!ouvert} inert={ouvert ? undefined : ''}>
        <div className="n-rp-bd-plus-in">
          <div className="n-rp-bd-ile">
            <span className="n-rp-bd-ile-txt">
              {adresse ? <span className="n-rp-bd-adresse" data-rp-adresse="">{adresse}</span> : null}
              {horaires ? <span className="n-rp-bd-horaires" data-rp-horaires="">{horaires}</span> : null}
            </span>
            {lien ? <a className="n-rp-bd-itineraire" href={lien} target="_blank" rel="noopener noreferrer" data-rp-itineraire="" aria-label={tr('retraits.v.itineraire')} title={tr('retraits.v.itineraire')}>
              {Icon ? <Icon name="pin" size={20}/> : null}</a> : null}
          </div>
        </div>
      </div>
    </>
  );
}

function BandesPoints({ points, aides, Photo, Icon, Logo, apple, loc, onOuvrir, onQr }) {
  const groupes = grouperBandes(points);
  const [ouverts, setOuverts] = React.useState(() => new Set());
  const bascule = (cle) => setOuverts((s) => { const n = new Set(s); if (n.has(cle)) n.delete(cle); else n.add(cle); return n; });
  return (
    <div className="n-rp-bandes" data-v2-bloc="passes" data-bd-groupes={String(groupes.length)}>
      {groupes.map((g) => (
        <section key={g.transp || 'aucun'} className="n-rp-bd-groupe" data-bd-transp={g.transp || 'aucun'} data-bd-groupe-cle={g.cle == null ? '' : String(g.cle)}>
          <h3 className="n-rp-bd-transp">
            <span className={'n-rp-bd-logo' + (g.transp && Logo ? ' is-marque' : '')} aria-hidden="true" data-bd-logo={g.transp || 'aucun'}>{g.transp && Logo ? <Logo cle={g.transp} taille={28} repli={Icon ? <Icon name="pin" size={14}/> : null}/> : (Icon ? <Icon name="pin" size={14}/> : null)}</span>
            <span>{g.transp ? (aides.nomTransporteur ? aides.nomTransporteur(g.transp) : '') || tr('retraits.bd.autres') : tr('retraits.bd.autres')}</span>
          </h3>
          {g.points.map(({ p, colis, cle }) => { const k = String(p.cle || p.numero);
            return (
              <div key={k} className="n-rp-bd-bloc" data-bd-bloc={k} data-bd-bloc-cle={cle == null ? '' : String(cle)}>
                <TetePointBande p={p} aides={aides} Icon={Icon} apple={apple} ouvert={ouverts.has(k)} onBascule={() => bascule(k)}/>
                <ul className="n-rp-bd-liste">
                  {colis.map((x) => <BandeColis key={x.cle || x.id} x={x} aides={aides} Photo={Photo} Icon={Icon} loc={loc} onOuvrir={() => onOuvrir(p, x)} onQr={(y) => onQr(p, y)}/>)}
                </ul>
              </div>); })}
        </section>))}
    </div>
  );
}

// L'illustration de « Rien à retirer » : un colis ouvert, sobre (traits seulement, jetons de l'encre).
const IllustrationVide = () => (
  <svg className="n-rp-vide-ill" viewBox="0 0 120 96" width="120" height="96" aria-hidden="true" focusable="false">
    <path d="M20 38 L60 22 L100 38 L60 54 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="M20 38 V70 L60 86 V54" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="M100 38 V70 L60 86" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="M20 38 L8 26 L48 10 L60 22 M100 38 L112 26 L72 10 L60 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" opacity=".55"/>
  </svg>
);
export function RienARetirer({ phrase = '' }) {
  return (
    <div className="n-rp-vide" data-rp-vide="">
      <IllustrationVide/>
      <p className="n-rp-vide-phrase">{phrase || tr('retraits.v.rien')}</p>
    </div>
  );
}

// `enRouteSansPoint` : les achats en route dont aucun point n'est encore lu (une liste repliée, à la fin) ;
// `extRelais` : ce que sait l'extension de CE navigateur (`extSait('relaisprevu')` : 'ok' · 'retard' · 'absente').
// `titre` : l'intertitre de la liste (« À retirer ») ; `scanner` : { label, ouvrir } — le scanner d'un colis à retirer (le geste
// du grand chiffre d'avant, à droite du titre). (21 nov.) Les nombres ne s'écrivent qu'une fois : sur la ligne du titre.
// (21 nov., relier-code) Deux dessins du billet, mêmes éléments : « b » (défaut) une carte par point, bandeau teinté en tête, billets
// séparés par une ligne de coupe ; « a » le bandeau du point posé sur la page, chaque billet une carte. `vrm_banc_retrait_variante`
// (« a ») ne sert qu'aux captures de comparaison.
// (23 nov., lot retours-suivi) « c » (défaut) : la proposition C — une carte blanche par point, chaque colis en rangée compacte
// (photo, titre, N° · avant le…, le CODE à droite, son QR en vignette ; toucher = plein écran), « Itinéraire » / « Code » en boutons
// au pied. « a » et « b » restent pour les captures de comparaison (`vrm_banc_retrait_variante`).
// (3 déc. soir) « bandes » et « tuiles » (les propositions du 3 déc.) restent pour les captures de comparaison.
// (4 déc., Julien) La présentation par défaut : les RANGÉES LONGUES (« liste ») ; les cartes par point (« c ») restent pour les bancs.
const varianteRetrait = () => { try { const v = localStorage.getItem('vrm_banc_retrait_variante'); return v === 'a' || v === 'b' || v === 'c' || v === 'tuiles' || v === 'bandes' ? v : 'liste'; } catch (_) { return 'liste'; } };
// (21 déc., Julien : connecter l'adresse e-mail est « primordial ») Tant qu'aucune boîte n'est reliée : UNE phrase courte et UN
// bouton « Connecter mon e-mail » en tête des retraits (les codes, les dates limites et les QR arrivent d'abord par l'e-mail).
export function InviteEmail({ onConnecter, Icon = null }) {
  if (typeof onConnecter !== 'function') return null;
  return (
    <div className="n-rp-invite" data-rp-invite-email="" role="region" aria-label={tr('r21.email.bouton')}>
      <span className="n-rp-invite-ic" aria-hidden="true">{Icon ? <Icon name="mail" size={22}/> : null}</span>
      <p className="n-rp-invite-txt">{tr('r21.email.titre')}</p>
      <button type="button" className="sb-btn-plein n-rp-invite-btn" data-rp-invite-email-btn="" onClick={onConnecter}>{tr('r21.email.bouton')}</button>
    </div>
  );
}
export function RetraitsPoints({ points = [], aides, Photo, Icon, Logo, enRouteSansPoint = [], extRelais = 'ok', titre = '', scanner = null, variante = varianteRetrait(), compact = false, inviteEmail = null }) {
  const propres = points.map((p) => ({ ...p, arrives: (p.arrives || []).filter((x) => x && !x.redirige) }));
  const avec = trierPoints(propres.filter((p) => { const d = colisDuPoint(p); return d.comptes.length + d.verif.length > 0; }));
  // Les points où rien n'attend encore, mais où des achats ARRIVENT (prévision) : après, du plus chargé au moins chargé.
  const bientot = propres.filter((p) => !p.inconnu && (p.attendus || []).length && !avec.includes(p)).sort((a, b) => b.attendus.length - a.attendus.length || String(a.nom || '').localeCompare(String(b.nom || ''), 'fr'));
  const [etatN, setEtatN] = React.useState(lireNouveaux);
  useNouveautes('retraits', (points || []).flatMap((p) => { const d = colisDuPoint(p); return [...d.comptes, ...d.verif]; }).map((x) => ({ id: x.cle || x.id, t: dateRangeColis(x).ms })));   // (21 déc.) le nombre pour le menu
  React.useEffect(() => { const f = () => setEtatN(lireNouveaux()); window.addEventListener('vrm:retraits-nouveaux', f); return () => window.removeEventListener('vrm:retraits-nouveaux', f); }, []);
  const nouveaux = React.useMemo(() => ({ etat: etatN, vu: (cle) => { const e = marquerVu(lireNouveaux(), cle); if (!e) return; try { localStorage.setItem(CLE_RETRAITS_VUS, JSON.stringify(e)); } catch (_) {} setEtatN(e); } }), [etatN]);
  const apple = React.useMemo(() => appareilApple(), []);
  const [carte, setCarte] = React.useState(false);
  const loc = localeCourante();
  // (24 nov., retrait-parfait) LE COMPTOIR : { p, depart } — ouvert sur le toucher d'un code, d'un QR ou de « Montrer ».
  const [guichet, setGuichet] = React.useState(null);
  const avecGuichet = (variante === 'c' || variante === 'liste' || variante === 'tuiles' || variante === 'bandes') && !!(aides && aides.retirer);
  // (3 déc.) Le DÉTAIL d'une tuile ou d'une bande : la clé du point ouvert (la carte se relit à chaque rendu ; un point vidé ferme la feuille).
  const [detail, setDetail] = React.useState(null);
  const ouvrirGuichet = avecGuichet ? (p, x) => { if (nouveaux && x) nouveaux.vu(x.cle || x.id); setGuichet({ p, depart: (x && (x.cle || x.id)) || '' }); } : null;
  // Les QR hébergés de tous les points, mis en réserve tant que le réseau est là (hors ligne au comptoir, ils restent).
  const qrsHeberges = points.flatMap((p) => (p.arrives || []).map((x) => (aides && aides.qrSrc ? aides.qrSrc(x) : ''))).filter((u) => /^https:\/\//i.test(String(u || '')));
  const cleQrs = qrsHeberges.join('|');
  React.useEffect(() => { if (qrsHeberges.length) rechaufferQrs(qrsHeberges); }, [cleQrs]);   // eslint-disable-line react-hooks/exhaustive-deps
  const feuilleGuichet = guichet ? (() => { const gp = avec.find((q) => (q.cle || q.numero) === (guichet.p.cle || guichet.p.numero)) || guichet.p; const d = colisDuPoint(gp);
    const nomT = ((gp.transporteurs || [])[0] && aides.nomTransporteur) ? aides.nomTransporteur(gp.transporteurs[0]) : '';
    return <Guichet point={gp} colis={[...d.comptes, ...d.verif]} depart={guichet.depart} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo}
      nomPoint={gp.nom || nomT || tr('retraits.p.pointRelais')} onFermer={() => setGuichet(null)}/>; })() : null;
  // Le dernier colis retiré au comptoir vide la liste : la feuille reste (« Retiré ✓ · Annuler ») jusqu'à ce qu'il la ferme.
  const invite = inviteEmail ? <InviteEmail onConnecter={inviteEmail} Icon={Icon}/> : null;
  // (30 déc., revue colis n° 2) La feuille garde SA place dans l'arbre (3e enfant d'un `div.n-rp`, comme dans le retour complet) :
  // un retour d'une autre forme démontait le comptoir sous le doigt au dernier « Retiré » (état « Retiré ✓ · Annuler » perdu).
  if (!avec.length && !bientot.length && !enRouteSansPoint.length) return feuilleGuichet ? <div className="n-rp n-rp-seul-guichet" data-rp="" data-rp-points="0" data-rp-colis="0">{null}{invite}{feuilleGuichet}</div> : invite ? <>{invite}</> : null;
  const r = resumeRetraits(avec);
  const nRoute = [...avec, ...bientot].reduce((t, p) => t + (p.attendus || []).length, 0);
  // La carte : un repère par point à la position LUE (liste Vinted), son nombre à retirer, sinon en route.
  const reperes = [...avec, ...bientot].filter((p) => p.repere && !p.sansCarte && Number.isFinite(Number(p.repere.lat)) && Number.isFinite(Number(p.repere.lon)))
    .map((p) => { const d = colisDuPoint(p); const n = d.comptes.length + d.verif.length; return { cle: p.cle || String(p.numero), lat: p.repere.lat, lon: p.repere.lon, nom: p.nom || '', n: n || (p.attendus || []).length, sorte: n ? 'aretirer' : 'enroute' }; });
  // (23 nov., revue UX #7) `compact` (Achats au téléphone) : RIEN à retirer, seulement des achats attendus à un point ⇒ UNE ligne
  // repliée « Bientôt au point · N en route › » (le détail, les mêmes cartes, en dépliant) : la liste des achats reste au 1er écran.
  if (compact && !avec.length && bientot.length) return (
    <details className="n-rp n-rp-compact" data-rp="" data-rp-compact="" data-rp-points="0" data-rp-colis="0" data-rp-bientot={String(bientot.length)} data-rp-en-route={String(nRoute)}>
      <summary className="n-rp-compact-tete"><span>{tr('ru.rp.bientot', { n: nRoute })}</span><span className="n-rp-routes-n" aria-hidden="true">›</span></summary>
      <div className="n-rp-cartes">{bientot.map((p) => <CartePoint key={p.cle || p.numero} p={p} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} nouveaux={nouveaux} apple={apple} loc={loc}/>)}</div>
    </details>
  );
  // (30 déc., revue colis n° 2) Un repère mène à SON point dans toutes les présentations (la liste pose l'id sur chaque point) ; un point
  // « Bientôt » de la liste est dans le repli : il s'ouvre, puis défile.
  const aller = (cle) => { try { let el = document.getElementById('n-rp-' + cle);
    if (!el) { const d = document.querySelector('[data-rp-bientot-liste]'); if (d && d.tagName === 'DETAILS') d.open = true; el = d; }
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {} };
  return (
    <div className="n-rp" data-rp-variante={variante} data-rp="" data-rp-points={String(avec.length)} data-rp-colis={String(r.colis)} data-rp-bientot={String(bientot.length)} data-rp-en-route={String(nRoute)}>
      <div className={'n-rp-resume' + (titre ? ' avec-titre' : '')} data-rp-resume="" aria-label={tr('retraits.v.resumeAria')}>
        {titre ? <h2 className="n-rp-titre" data-rp-titre-liste="">{titre}</h2> : null}
        <p className="n-rp-resume-ligne">
          {avec.length ? <><b key={'n' + r.colis} className="n-chiffre-bouge" data-rp-resume-colis={r.colis}>{tr('retraits.v.nColis', { n: r.colis })}</b><span aria-hidden="true"> · </span><span data-rp-resume-points={r.points}>{tr('retraits.v.nPoints', { n: r.points })}</span></> : null}
          {r.urgents ? <><span aria-hidden="true"> · </span><span className="n-rp-urgent" data-rp-resume-urgents={r.urgents}>{tr('retraits.v.nUrgents', { n: r.urgents })}</span></> : null}
          {nRoute ? <>{avec.length ? <span aria-hidden="true"> · </span> : null}<span data-rp-resume-route={nRoute}>{tr('retraits.p.nEnRoute', { n: nRoute })}</span></> : null}
        </p>
        {scanner && typeof scanner.ouvrir === 'function' ? <button type="button" className="sb-rond n-rp-scan" aria-label={scanner.label} title={scanner.label} onClick={scanner.ouvrir}
          data-colis-barre-btn="scanner" data-colis-scanner="" data-scan-mode-bouton="retrait"><Icon name="scan" size={20}/></button> : null}
        {reperes.length ? <button type="button" className="sb-touche n-rp-carte-btn" aria-pressed={carte} data-rp-carte-btn={carte ? '1' : '0'} onClick={() => setCarte((v) => !v)}>
          <Icon name="pin" size={18}/><span>{tr('retraits.p.carte')}</span>
        </button> : null}
      </div>
      {invite}
      {feuilleGuichet}
      {carte && reperes.length ? <CartePoints reperes={reperes} onPoint={aller} label={tr('retraits.p.carteAria')}/> : null}
      {/* Rien à retirer ni à prévoir sous un point, mais des achats en route sans point lu : « Rien à retirer » d'abord (jamais une
          liste vide sous un titre), la rangée repliée des achats sans point dessous. */}
      {!avec.length && !bientot.length ? <RienARetirer/> : null}
      {avec.length && variante === 'tuiles' ? <div className="n-rp-tuiles" data-v2-bloc="passes" data-rp-tuiles={String(avec.length)}>
        {avec.map((p) => <TuilePoint key={p.cle || p.numero} p={p} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} onOuvrir={(q) => setDetail(q.cle || q.numero)}/>)}
      </div> : null}
      {avec.length && variante === 'bandes' ? <BandesPoints points={avec} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} apple={apple} loc={loc}
        onOuvrir={(p) => setDetail(p.cle || p.numero)}
        onQr={(p, x) => { if (ouvrirGuichet) ouvrirGuichet(p, x); else { const f = aides.enGrand && aides.enGrand(x); if (f) f(); } }}/> : null}
      {variante === 'tuiles' || variante === 'bandes' ? (() => { const dp = detail != null ? avec.find((q) => (q.cle || q.numero) === detail) : null;
        // Le nom du point est dit UNE fois, par la carte (la feuille n'a pas de titre, son nom accessible est celui du point).
        return <Feuille ouverte={!!dp} onFermer={() => setDetail(null)} className="n-rp-detail-feuille" attrs={{ 'data-rp-detail-feuille': dp ? String(dp.numero || '') : '', 'aria-label': dp ? (dp.nom || tr('retraits.p.pointRelais')) : tr('retraits.p.pointRelais') }}>
          {dp ? <div className="n-rp n-rp-detail" data-rp-variante="c" data-rp-detail-point=""><CartePoint p={dp} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} nouveaux={nouveaux} apple={apple} loc={loc} variante="c" ouvrirGuichet={ouvrirGuichet}/></div> : null}
        </Feuille>; })() : null}
      {avec.length && variante === 'liste' ? <ListeParPoint points={avec} n={r.colis} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} nouveaux={nouveaux} loc={loc} ouvrirGuichet={ouvrirGuichet}/> : null}
      {avec.length && variante !== 'tuiles' && variante !== 'bandes' && variante !== 'liste' ? <div className="n-rp-cartes" data-v2-bloc="passes">
        {avec.map((p, i) => <CartePoint key={p.cle || p.numero} p={p} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} nouveaux={nouveaux} apple={apple} loc={loc} variante={variante} premier={i === 0} ouvrirGuichet={ouvrirGuichet}/>)}
      </div> : null}
      {bientot.length && variante === 'liste' ? <details className="n-rp-routes" data-rp-bientot-liste={String(bientot.length)}>
        <summary className="n-rp-routes-tete"><span>{tr('ru.rp.bientot', { n: nRoute })}</span></summary>
        <ul className="n-rp-liste">{bientot.flatMap((p) => (p.attendus || []).map((a) => <LigneEnRoute key={a.id} a={a} Photo={Photo} Icon={Icon} loc={loc}/>))}</ul>
      </details> : null}
      {bientot.length && variante !== 'liste' ? <section className="n-rp-bientot" data-rp-bientot-liste={String(bientot.length)} aria-label={tr('retraits.p.bientot')}>
        <h2 className="n-rp-section">{tr('retraits.p.bientot')}</h2>
        <div className="n-rp-cartes">
          {bientot.map((p) => <CartePoint key={p.cle || p.numero} p={p} aides={aides} Photo={Photo} Icon={Icon} Logo={Logo} nouveaux={nouveaux} apple={apple} loc={loc} variante={variante}/>)}
        </div>
      </section> : null}
      {/* Les achats en route dont le point n'est pas encore lu : UNE rangée repliée, à la fin (jamais 20 rangées en tête). */}
      {enRouteSansPoint.length ? <details className="n-rp-routes n-rp-sans-point" data-rp-sans-point={String(enRouteSansPoint.length)}>
        {/* (23 nov. au soir, Julien) « En route · point pas encore dit 22 » ⇒ « 22 en route » : le pourquoi (point pas encore dit) est dedans. */}
        <summary className="n-rp-routes-tete" data-rp-sans-point-n={String(enRouteSansPoint.length)}><span>{tr('retraits.p.nEnRoute', { n: enRouteSansPoint.length })}</span></summary>
        <p className="n-rp-sans-point-pourquoi" data-rp-sans-point-ext={extRelais}>{tr(extRelais === 'ok' ? 'retraits.p.sansPointOk' : 'retraits.p.sansPointExt')}</p>
        <ul className="n-rp-liste">{enRouteSansPoint.slice(0, 60).map((a) => <LigneEnRoute key={a.id} a={a} Photo={Photo} Icon={Icon} loc={loc}/>)}</ul>
      </details> : null}
    </div>
  );
}

export default RetraitsPoints;
