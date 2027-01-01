// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « SUR CHAQUE SITE » — LA FICHE PRÊTE POUR CHAQUE PLATEFORME (16 déc., fiche-sites — Julien : « Je vais pouvoir avoir en fait
// la fiche pour pouvoir mettre en ligne de chaque plateforme parfaitement »).
// Dans la fiche de l'article (l'atelier), une rangée par site : « Prête » ou « Il manque : … » (la même façon de dire que
// « Fiche prête à 100 % », #2107). Toucher un site ouvre SA feuille : sa catégorie (l'arbre RÉEL du site, src/publier/ChoixArbre.jsx)
// et les champs que CE site demande pour CETTE catégorie, avec SES valeurs :
//   · Leboncoin : le formulaire de dépôt de la catégorie (`lbc_formulaires`, lu par l'extension sur SA page : « Univers », « Type »,
//     « Pointure »… obligatoires ou non) ; pas encore vu ⇒ dit, jamais inventé ;
//   · eBay : les caractéristiques de la catégorie (`get_item_aspects_for_category`, la route `parametres`) — obligatoires d'abord ;
//     texte libre seulement là où eBay l'accepte (`FREE_TEXT`) ;
//   · Vestiaire : univers › catégorie › sous-catégorie (son catalogue de dépôt) ; la marque et l'état viennent de la fiche.
// Vinted reste en tête de la fiche (sa catégorie, sa grille de tailles) : sa rangée dit seulement s'il est prêt.
// Rien n'est écrit ici : SES choix vont dans `sites` de la fiche, enregistrés avec elle (« Continuer »).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FermeAuRetourUi } from '../ui/retour.jsx';   // (1er janv.) le « retour » et le glisser la ferment aussi
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { choixFeuille, cheminTexte, champsLeboncoin, champsEbay, etatSite, valeurChamp, choixValide } from './arbres.js';
import { lireArbreSite, chargerArbreEbay, lireFormulairesLbc, lireAspectsEbay } from './arbresLecture.js';
import { FeuilleArbre, FeuilleValeurs } from './ChoixArbre.jsx';
import { PropositionCategorie, usePropositionCategorie, AttributsProposes, useAttributsProposes } from './PropositionCategorie.jsx';

import { parmiProposes } from '../plateformesOuvertesApp.js';
// (29 déc., Julien : « Moche et pas pratique ») Les styles de la feuille VIENNENT AVEC ELLE : ouverte hors de l'atelier (« Vendre sur
// eBay » d'Annonces), le fichier de l'atelier n'était pas chargé ⇒ la feuille tombait à plat, collée au bord, sans marge.
import '../atelier/atelier-vente.css';
export const SITES_FICHE = Object.freeze(['leboncoin', 'vestiaire', 'ebay']);
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };

// L'arbre d'un site, lu à la demande : undefined (lecture) · null · { jamais } · { illisible } · { arbre, at }.
export function useArbreSite(site, M, actif) {
  const [etat, setEtat] = React.useState(undefined);
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (!actif || !site) return undefined;
    let vivant = true; setEtat(undefined);
    lireArbreSite(site, M, { forcer: n > 0 }).then((x) => { if (vivant) setEtat(x === undefined ? null : x); }, () => { if (vivant) setEtat(null); });
    return () => { vivant = false; };
  }, [site, actif, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [etat, () => setN((x) => x + 1), setEtat];
}
// Les champs d'un site pour SA catégorie : undefined (lecture ou sans objet) · null (pas su) · [champs].
export function useChampsSite(site, categorieId, M) {
  const [champs, setChamps] = React.useState(site === 'vestiaire' ? [] : undefined);
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (site === 'vestiaire') { setChamps([]); return undefined; }
    if (!categorieId) { setChamps(undefined); return undefined; }
    let vivant = true; setChamps(undefined);
    const p = site === 'leboncoin' ? lireFormulairesLbc(M).then((f) => (f === null ? null : champsLeboncoin(f, categorieId)))
      : site === 'ebay' ? lireAspectsEbay(M, categorieId).then((a) => (a === null ? null : champsEbay(a))) : Promise.resolve([]);
    p.then((c) => { if (vivant) setChamps(c === undefined ? null : c); }, () => { if (vivant) setChamps(null); });
    return () => { vivant = false; };
  }, [site, categorieId, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [champs, () => setN((x) => x + 1)];
}

// La phrase d'état d'un site : « Prête » · « Il manque : la catégorie » · « Il manque : Univers » · « Champs pas encore lus ».
export function phraseEtat(e) {
  if (!e) return '';
  if (e.pret) return tr('fs.prete');
  const m = e.manque[0];
  const nom = !m ? '' : m.cle === 'categorie' ? tr('fs.laCategorie') : m.cle === 'champs' ? tr('fs.lesChamps') : m.nom;
  return e.manque.length > 1 ? tr('fs.ilManqueN', { champ: nom, n: e.manque.length - 1 }) : tr('fs.ilManque', { champ: nom });
}

// Une rangée de site dans la fiche : UNE ligne (le site, son état à droite), qui se touche — le chemin choisi vit dans la feuille du site
// (un sous-titre « Aucune catégorie choisie » répétait « Il manque : la catégorie » et se coupait à 390 px, 16 déc.).
const etatDeSite = (s, champs) => (champs === undefined && s && s.categorie ? null : etatSite(s, champs === undefined ? [] : champs));
function RangeeSite({ site, s, champs, onOuvrir, commun = '' }) {
  const e = etatDeSite(s, champs);
  return (
    <button type="button" className="atv-ligne atv-ligne-bouton fs-site" onClick={onOuvrir} data-fs-site={site} data-fs-pret={e ? (e.pret ? '1' : '0') : ''}
      data-fs-manque={e && !e.pret ? e.manque.map((m) => m.cle).join(',') : ''}>
      <span className="atv-ligne-txt"><b>{NOMS[site]}</b></span>
      <span className={'fs-etat' + (e && e.pret ? ' is-pret' : '')} data-fs-etat={site}>{e ? (commun && !e.pret && phraseEtat(e) === commun ? tr('fs.aCompleter') : phraseEtat(e)) : tr('fs.lecture')}</span>
      <Glyphe nom="chevron" taille={14}/>
    </button>);
}

// LA SECTION « Sur chaque site » : la rangée de Vinted (son état, celui du dépôt) et une rangée par autre site.
//   sites : la part `sites` de la fiche ; onSites(site, part) : SON choix ; vinted : { pret, manque: [nom] } ; onVinted : toucher Vinted.
export function SectionSites({ M, article = null, sites, onSites, vinted, onVinted }) {
  const [ouvert, setOuvert] = React.useState('');
  const [champsLbc] = useChampsSite('leboncoin', sites && sites.leboncoin && sites.leboncoin.categorie && sites.leboncoin.categorie.id, M);
  const [champsEbay] = useChampsSite('ebay', sites && sites.ebay && sites.ebay.categorie && sites.ebay.categorie.id, M);
  const champsDe = { leboncoin: champsLbc, vestiaire: [], ebay: champsEbay };
  // (23 déc.) La même phrase sur plusieurs lignes (« Il manque : la catégorie ») est UNE phrase, dans l'en-tête du groupe.
  const offerts = parmiProposes(SITES_FICHE);   // (27 déc., Julien) seuls les sites proposés ; ce qu'il avait choisi pour un autre reste sur la fiche
  const phrases = offerts.map((site) => { const e = etatDeSite(sites && sites[site], champsDe[site]); return e && !e.pret ? phraseEtat(e) : ''; });
  const commun = phrases.filter(Boolean).length >= 2 && phrases.filter((x) => x && x === phrases.find(Boolean)).length >= 2 ? phrases.find(Boolean) : '';
  return (
    <>
      <h3 className="fs-titre" id="fs-titre">{tr('fs.surChaqueSite')}{commun ? <span className="fs-titre-commun" data-fs-commun=""> · {tr('fs.ailleurs', { phrase: commun.charAt(0).toLowerCase() + commun.slice(1) })}</span> : null}</h3>
      <div className="atv-liste fs-sites" role="group" aria-labelledby="fs-titre" data-fs-sites="">
        <button type="button" className="atv-ligne atv-ligne-bouton fs-site" onClick={onVinted} data-fs-site="vinted" data-fs-pret={vinted && vinted.pret ? '1' : '0'} data-fs-manque={vinted && !vinted.pret ? vinted.manque.join(',') : ''}>
          <span className="atv-ligne-txt"><b>Vinted</b></span>
          <span className={'fs-etat' + (vinted && vinted.pret ? ' is-pret' : '')} data-fs-etat="vinted">{vinted ? (vinted.pret ? tr('fs.prete') : vinted.manque.length > 1 ? tr('fs.ilManqueN', { champ: vinted.nom, n: vinted.manque.length - 1 }) : tr('fs.ilManque', { champ: vinted.nom })) : ''}</span>
          <Glyphe nom="chevron" taille={14}/>
        </button>
        {offerts.map((site) => <RangeeSite key={site} site={site} s={sites && sites[site]} champs={champsDe[site]} commun={commun} onOuvrir={() => setOuvert(site)}/>)}
      </div>
      {ouvert ? <FeuilleSite M={M} article={article} site={ouvert} s={(sites && sites[ouvert]) || null} onChanger={(p) => onSites(ouvert, p)} onFermer={() => setOuvert('')}/> : null}
    </>);
}

// LA FEUILLE D'UN SITE : sa catégorie, puis ses champs pour cette catégorie, et son état.
// (22 déc., ia-categories) `article` (titre, description, marque, taille, état, photo) : la catégorie complète et la marque, la
// taille, l'état dans les valeurs du site sont PROPOSÉS (src/publier/PropositionCategorie.jsx) — un toucher pour les prendre.
// (29 déc., Julien : « pas pratique ») `direct` : sans catégorie, le toucher sur le site ouvre AUSSITÔT la liste des catégories (un
// toucher, pas deux) ; fermée sans choix, on revient à la feuille d'avant ; une catégorie choisie ⇒ la fiche du site, avec SES champs.
export function FeuilleSite({ M, article = null, site, s, onChanger, onFermer, direct = false }) {
  const cat = s && s.categorie ? s.categorie : null;
  const [vue, setVue] = React.useState(() => (direct && !cat ? 'arbre' : ''));   // '' · 'arbre' · 'champ:<cle>'
  const seulArbre = direct && !cat;
  const [arbreEtat, relireArbre, poserArbre] = useArbreSite(site, M, true);
  const [charge, setCharge] = React.useState(false);
  const [champs, relireChamps] = useChampsSite(site, cat && cat.id, M);
  const attrs = (s && s.attributs) || {};
  const valide = arbreEtat && arbreEtat.arbre ? choixValide(arbreEtat.arbre, cat) : null;
  const e = champs === undefined && cat ? null : etatSite(s, champs === undefined ? [] : champs);
  const choisirCat = (id) => {
    const c = choixFeuille(arbreEtat.arbre, id, arbreEtat.at);
    if (!c) return;
    // Une autre catégorie ⇒ d'autres champs : ses réponses d'avant ne valent plus (jamais reportées d'office).
    onChanger({ categorie: c, attributs: cat && cat.id === c.id ? attrs : {} });
    setVue('');
  };
  const propCat = usePropositionCategorie({ site, arbre: arbreEtat && arbreEtat.arbre, at: arbreEtat && arbreEtat.at, article, actif: !!article && !cat });
  const propAttr = useAttributsProposes({ site, champs: cat && Array.isArray(champs) ? champs : null, article, poses: attrs, actif: !!article && !!cat });
  const validerAttributs = (pv) => {
    const a = { ...attrs };
    for (const c of Array.isArray(champs) ? champs : []) if (pv[c.cle] && !String(a[c.cle] || '').trim()) a[c.cle] = pv[c.cle];   // SES valeurs jamais réécrites
    onChanger({ categorie: cat, attributs: a });
  };
  const charger = async () => { setCharge(true); const r = await chargerArbreEbay(M); setCharge(false); if (r && r.arbre) poserArbre(r); else poserArbre({ jamais: true, erreur: (r && r.erreur) || tr('fs.ebayRate') }); };
  const champVu = vue.startsWith('champ:') && Array.isArray(champs) ? champs.find((c) => c.cle === vue.slice(6)) : null;
  const liste = Array.isArray(champs) ? [...champs.filter((c) => c.requis), ...champs.filter((c) => !c.requis && (site !== 'ebay' || c.recommande))] : [];
  return (
    <>
      {seulArbre ? null : <div className="atv-feuille-couche fs-couche" data-fs-feuille={'site:' + site}>
        <FermeAuRetourUi fermer={onFermer}/>
        <div className="atv-voile" onClick={onFermer} aria-hidden="true"/>
        <div className="atv-feuille fs-feuille" role="dialog" aria-modal="true" aria-label={tr('fs.ficheDe', { site: NOMS[site] })}>
          <span className="atv-poignee" aria-hidden="true"/>
          <div className="atv-feuille-tete"><h3>{tr('fs.ficheDe', { site: NOMS[site] })}</h3><button type="button" className="atv-rond atv-rond-petit" onClick={onFermer} aria-label={tr('atv.fermer')} data-fs-fermer=""><Glyphe nom="close" taille={14}/></button></div>
          <p className={'fs-etat-grand' + (e && e.pret ? ' is-pret' : '')} role="status" data-fs-etat-site={site} data-fs-pret={e ? (e.pret ? '1' : '0') : ''}>{e ? phraseEtat(e) : tr('fs.lecture')}</p>
          {!cat ? <PropositionCategorie site={site} proposition={propCat} onChoisir={(c) => choisirCat(c.id)}/> : null}
          <div className="atv-liste fs-liste">
            <button type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => setVue('arbre')} data-fs-champ="categorie">
              <span className="atv-ligne-txt"><b>{tr('fs.categorie')}</b><small className="fs-chemin" data-fs-chemin={cat ? cat.ids.join('/') : ''}>{cat ? cheminTexte(cat, ' › ') : tr('fs.choisir')}</small></span>
              {cat && valide === false ? <span className="atv-badge" data-fs-perimee="">{tr('fs.plusDansArbre')}</span> : null}
              <Glyphe nom="chevron" taille={14}/>
            </button>
            {cat && champs === null ? <p className="atv-note atv-note-gauche fs-note" data-fs-champs="pas-su">{tr('fs.champsPasLus.' + site)}{site === 'ebay' ? <button type="button" className="atvp-lien" onClick={relireChamps} data-fs-reessayer="">{tr('fs.reessayer')}</button> : null}</p> : null}
            {cat && champs === undefined ? <p className="atv-note atv-note-gauche fs-note" aria-busy="true" data-fs-champs="lecture">{tr('fs.lecture')}</p> : null}
            {liste.map((c) => { const val = valeurChamp(c, attrs[c.cle]); return (
              <button key={c.cle} type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => setVue('champ:' + c.cle)} data-fs-champ={c.cle} data-fs-requis={c.requis ? '1' : '0'} data-fs-val={val}>
                <span className="atv-ligne-txt"><b>{c.nom}</b><small>{val || (c.requis ? tr('fs.obligatoire') : tr('fs.facultatif'))}</small></span>
                <Glyphe nom="chevron" taille={14}/>
              </button>); })}
          </div>
          {cat ? <AttributsProposes site={site} champs={champs} proposition={propAttr} onValider={validerAttributs}/> : null}
          {site === 'vestiaire' ? <p className="atv-note atv-note-gauche fs-note">{tr('fs.vcFiche')}</p> : null}
        </div>
      </div>}
      {vue === 'arbre' ? <FeuilleArbre site={site} etat={arbreEtat} choisi={cat} onChoisir={choisirCat} onFermer={() => (seulArbre ? onFermer() : setVue(''))} onReessayer={relireArbre} onCharger={site === 'ebay' ? charger : null} charge={charge}/> : null}
      {champVu ? <FeuilleValeurs quoi={site + ':' + champVu.cle} titre={champVu.nom} sous={NOMS[site] + (champVu.requis ? ' · ' + tr('fs.obligatoire') : '')} valeurs={champVu.valeurs} choisie={attrs[champVu.cle] || ''}
        libre={champVu.mode === 'FREE_TEXT'} facultatif={!champVu.requis}
        onChoisir={(x) => { const a = { ...attrs }; if (x) a[champVu.cle] = x; else delete a[champVu.cle]; onChanger({ categorie: cat, attributs: a }); setVue(''); }} onFermer={() => setVue('')}/> : null}
    </>);
}
