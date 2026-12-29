// ── src/natif/ecrans/CasRetours.jsx — « RETOURS ET LITIGES », UN CAS PAR VENTE (17 déc., choix de Julien) ─────────────
// La règle : src/retoursLitigesCas.js (`casRetoursLitiges` : un cas par IDENTITÉ — transaction Vinted, retour eBay —, ses
// groupes, son prochain pas, son geste). Ici seulement le rendu, à la « Ma journée » : peu de mots, une rangée par cas —
// la photo de SON annonce, le N° en plaque, le logo de SON site, l'état à droite, la date
// limite LUE (sinon rien : jamais une date inventée).
// (17 déc., 2ᵉ retour du coordinateur : « comme Articles qui dorment ») AUCUN bouton dans la liste : une rangée = photo · titre ·
// N° · site · état à droite · « … » ; sa 2ᵉ ligne dit UNE chose courte (la date limite LUE, sinon le prochain pas). Le toucher
// ouvre la FICHE du cas (une feuille) : le prochain pas en une phrase, puis LE geste existant — « Remettre en stock » (revenu
// PROUVÉ, SON N° gardé) · « Reçu » (SON toucher) · « Pas à pas » d'un litige (preuves, dossier PDF) · la vente sur SON site.
// « À vérifier » est un groupe comme les autres, toujours visible ; « Anciens » se déplie (jamais caché).
// Props : res (`casRetoursLitiges`) · Photo(src) · onStock(ligne) · onRecu(ligne) · onPasAPas(carte) · nomSite(site)
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Groupe } from '../Groupe.jsx';
import { Rangee, Vignette } from '../Rangee.jsx';
import { Plaque } from '../Plaque.jsx';
import { Vide } from '../Vide.jsx';
import { Feuille } from '../Feuille.jsx';
import { Glyphe } from '../icones.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { GROUPES_RLC } from '../../retoursLitigesCas.js';
import { gesteDansVrm, clicGeste } from '../../ebay/gesteLitige.js';   // (29 déc., revue) un retour eBay que VRM sait traiter : « Répondre dans VRM »
import '../../styles-litiges.css';
import { MarqueNouveau, useNouveautes } from '../../vu/Nouveaute.jsx';   // (22 déc., nouveau-fin) un cas capté pas encore vu
import '../refonte-onglets.css';   // (26 déc.) les onglets refaits

const NOMS = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const ouvrirLien = (u) => { if (!u) return; try { window.open(u, '_blank', 'noopener'); } catch (_) {} };

// Les gestes d'un cas, dans l'ordre : le geste de stock (Reçu / Remettre en stock), le pas à pas d'un litige, le site.
export function gestesCas(c, { onStock, onRecu, onPasAPas } = {}) {
  const g = [];
  if (c.geste === 'stock' && onStock) g.push({ k: 'stock', icone: 'box', libelle: tr('rlc.g.stock'), faire: () => onStock(c.ligne) });
  if (c.geste === 'recu' && onRecu) g.push({ k: 'recu', icone: 'check', libelle: tr('rlc.g.recu'), faire: () => onRecu(c.ligne) });
  if (c.carte && onPasAPas) g.push({ k: 'pasapas', icone: 'doc', libelle: tr('rlc.g.pasapas'), faire: () => onPasAPas(c.carte) });
  // (29 déc., revue) le même geste que l'espace du site (LitigesSite) : VRM répond lui-même ⇒ « Répondre dans VRM », pas le lien du site.
  if (repondVrm(c)) g.push({ k: 'vrm', icone: 'chat', libelle: tr('elit.repondreVrm'), faire: () => clicGeste(c.carte.geste)() });
  else if (c.lien) g.push({ k: 'site', icone: 'link', libelle: tr('rlc.g.site', { site: NOMS[c.site] || c.site }), faire: () => ouvrirLien(c.lien) });
  return g;
}
const repondVrm = (c) => !!(c && c.carte && gesteDansVrm(c.carte.geste));
// Le prochain pas « réponds sur le site » devient « réponds dans VRM » quand VRM le fait (la même source que le geste).
const prochainCas = (c) => (c.prochain === 'repondre' && repondVrm(c) ? 'repondreVrm' : c.prochain);

// (29 déc., revue) Sans titre : « Article » — jamais « Article N° 57 » à côté de la plaque 57 (le N° ne s'écrit qu'une fois, sur SA plaque).
const titreCas = (c) => c.titre || tr('rlc.sansTitre');
const logoCas = (c) => <span className="n-rlc-site" data-rlc-logo={c.site}><LogoSite site={c.site} taille={14} nom={NOMS[c.site] || c.site}/></span>;

function LigneCas({ c, Photo, onOuvrir }) {
  // UNE chose courte sous le titre : la date limite LUE, sinon le prochain pas (jamais les deux : la ligne ne se coupe plus).
  const sous = c.limiteTexte ? tr('rlc.limite', { d: c.limiteTexte }) : tr('rlc.c.' + prochainCas(c));   // la forme COURTE (la phrase entière est dans la fiche)
  return (
    <div className="n-rlc-ligne" data-rlc-cas={c.cle} data-rlc-groupe={c.groupe} data-rlc-site={c.site} data-rlc-num={c.num || ''} data-rlc-etape={c.etape}
      data-rlc-prochain={c.prochain} data-rlc-geste={c.geste || ''} data-rlc-limite={c.limite || ''} data-rlc-identite={c.identite || ''}>
      <Rangee titre={c.identite ? <><MarqueNouveau genre="litiges" id={c.identite} t={c.capteLe}/>{titreCas(c)}</> : titreCas(c)} sousTitre={sous} sousLignes={1}
        vignette={<Vignette src={c.photo || ''} alt="" image={Photo && c.photo ? Photo(c.photo) : null}/>}
        plaque={c.num ? <Plaque numero={c.num}/> : null} pastilleSous={logoCas(c)}
        valeur={tr('rlc.e.' + c.etape)} fin={<Glyphe nom="more" className="n-rlc-plus"/>} onClick={() => onOuvrir(c)} attrs={{ 'data-rlc-rangee': '' }}/>
    </div>
  );
}

// La FICHE d'un cas : l'article, son état et la date limite LUE, le prochain pas, puis ses gestes (chacun une rangée).
export function FicheCas({ c, Photo = null, onStock = null, onRecu = null, onPasAPas = null, apres = null }) {
  const gs = gestesCas(c, { onStock, onRecu, onPasAPas });
  const faire = (g) => { g.faire(); if (apres) apres(); };
  return (
    <div className="n-rlc-fiche" data-rlc-fiche={c.cle}>
      <Groupe>
        <Rangee titre={titreCas(c)} sousLignes={2} vignette={<Vignette taille={64} src={c.photo || ''} alt="" image={Photo && c.photo ? Photo(c.photo) : null}/>}
          plaque={c.num ? <Plaque numero={c.num}/> : null} pastilleSous={logoCas(c)}
          valeur={<span className="n-rlc-etat" data-rlc-fiche-etat={c.etape}>{tr('rlc.e.' + c.etape)}</span>}/>
      </Groupe>
      <p className="n-rlc-prochain" data-rlc-fiche-prochain={c.prochain}>{tr('rlc.p.' + prochainCas(c))}{c.limiteTexte ? <span data-rlc-fiche-limite=""> · {tr('rlc.limite', { d: c.limiteTexte })}</span> : null}</p>
      {gs.length ? (
        <Groupe titre={tr('rlc.fiche.gestes')} attrs={{ 'data-rlc-gestes': String(gs.length) }}>
          {gs.map((g) => <div key={g.k} data-rlc-fiche-geste={g.k}><Rangee titre={g.libelle} icone={<Glyphe nom={g.icone}/>} fin="chevron" onClick={() => faire(g)} attrs={{ 'data-rlc-bouton': g.k }}/></div>)}
        </Groupe>
      ) : <p className="n-rlc-note" data-rlc-gestes="0">{tr('rlc.fiche.rien')}</p>}
    </div>
  );
}

export default function CasRetours({ res, Photo = null, onStock = null, onRecu = null, onPasAPas = null }) {
  const [anciens, setAnciens] = React.useState(false);
  const [ouvert, setOuvert] = React.useState(null);
  // (22 déc., nouveau-fin) « Nouveau » : chaque cas À SON IDENTITÉ (transaction Vinted, retour eBay ; sans identité ⇒ rien) et à l'heure
  // où il est apparu dans une donnée lue (`capteLe`, src/retoursLitigesCas.js) ; le nombre va au menu (Ventes, d'où l'écran s'ouvre).
  useNouveautes('litiges', res && res.etat === 'lu' ? GROUPES_RLC.flatMap((g) => res.groupes[g] || []).filter((c) => c.identite).map((c) => ({ id: c.identite, t: c.capteLe })) : null);
  if (!res || res.etat === 'encours') return <div className="n-rlc" data-rlc="lecture" aria-busy="true"><p className="n-rlc-note" role="status">{tr('rlc.lecture')}</p></div>;
  if (res.etat === 'passu') return <div className="n-rlc" data-rlc="passu"><Vide phrase={tr('rlc.passu')}/></div>;
  const G = res.groupes;
  const enCours = G.agir.length + G.averifier.length + G.attente.length;
  const pasLus = (res.plateformes || []).filter((p) => p && (p.etat === 'passu' || p.etat === 'jamais-vu')).map((p) => NOMS[p.site] || p.site);
  const ligne = (c) => <LigneCas key={c.cle} c={c} Photo={Photo} onOuvrir={setOuvert}/>;
  const tous = [...G.agir, ...G.averifier, ...G.attente, ...G.anciens];
  const choisi = ouvert ? tous.find((c) => c.cle === ouvert.cle) || null : null;
  return (
    <div className="n-rlc" data-rlc="lu" data-rlc-n={String(res.n)} data-rlc-agir={String(G.agir.length)} data-rlc-averifier={String(G.averifier.length)}
      data-rlc-attente={String(G.attente.length)} data-rlc-anciens={String(G.anciens.length)} data-rlc-partiel={res.partiel ? '1' : '0'}>
      {!enCours ? <Vide phrase={res.partiel ? tr('rlc.vide.partiel') : tr('rlc.vide')}/> : null}
      {GROUPES_RLC.filter((g) => g !== 'anciens' && G[g].length).map((g) => (
        <Groupe key={g} titre={tr('rlc.g.' + g, { n: G[g].length })} attrs={{ 'data-rlc-groupe-titre': g }}>
          <div className="n-rlc-liste">{G[g].map(ligne)}</div>
        </Groupe>
      ))}
      {G.anciens.length ? (
        <Groupe titre={tr('rlc.g.anciens', { n: G.anciens.length })} repli={{ ouvert: anciens, onBascule: () => setAnciens((o) => !o) }} attrs={{ 'data-rlc-groupe-titre': 'anciens', 'data-rlc-anciens-ouvert': anciens ? '1' : '0' }}>
          {anciens ? <div className="n-rlc-liste">{G.anciens.map(ligne)}</div> : null}
        </Groupe>
      ) : null}
      {pasLus.length ? <p className="n-rlc-note" data-rlc-pas-lus={pasLus.join(',')}>{tr('rlc.pasLus', { sites: pasLus.join(', ') })}</p> : null}
      <Feuille ouverte={!!choisi} onFermer={() => setOuvert(null)} titre={choisi ? titreCas(choisi) : ''} className="n-rlc-feuille" attrs={{ 'data-rlc-feuille': choisi ? choisi.cle : '' }}>
        {choisi ? <FicheCas c={choisi} Photo={Photo} onStock={onStock} onRecu={onRecu} onPasAPas={onPasAPas} apres={() => setOuvert(null)}/> : null}
      </Feuille>
    </div>
  );
}
