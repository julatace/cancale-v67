// ── src/natif/ecrans/CasRetours.jsx — « RETOURS ET LITIGES », UN CAS PAR VENTE (17 déc., choix de Julien) ─────────────
// La règle : src/retoursLitigesCas.js (`casRetoursLitiges` : un cas par IDENTITÉ — transaction Vinted, retour eBay —, ses
// groupes, son prochain pas, son geste). Ici seulement le rendu, à la « Ma journée » : peu de mots, une rangée par cas —
// la photo de SON annonce, le N° en plaque, le logo de SON site, le prochain pas en une phrase, l'état à droite et la date
// limite LUE dessous (sinon rien : jamais une date inventée) ; UN bouton au plus sous la rangée, le geste EXISTANT :
//   « Remettre en stock » (revenu PROUVÉ, SON N° gardé) · « Reçu » (SON toucher). Un litige n'a aucun bouton : toucher la
// rangée ouvre le pas à pas d'avant (preuves, dossier PDF, le lien vers SON site), sinon la vente sur SON site.
// « À vérifier » est un groupe comme les autres, toujours visible ; « Anciens » se déplie (jamais caché).
// Props : res (`casRetoursLitiges`) · Photo(src) · onStock(ligne) · onRecu(ligne) · onPasAPas(carte) · nomSite(site)
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Groupe } from '../Groupe.jsx';
import { Rangee, Vignette } from '../Rangee.jsx';
import { Plaque } from '../Plaque.jsx';
import { Vide } from '../Vide.jsx';
import { Bouton } from '../Bouton.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { GROUPES_RLC } from '../../retoursLitigesCas.js';
import '../../styles-litiges.css';

const NOMS = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const ouvrirLien = (u) => { if (!u) return; try { window.open(u, '_blank', 'noopener'); } catch (_) {} };

function LigneCas({ c, Photo, onStock, onRecu, onPasAPas }) {
  const geste = c.geste === 'stock' && onStock ? { libelle: tr('rlc.g.stock'), faire: () => onStock(c.ligne) }
    : c.geste === 'recu' && onRecu ? { libelle: tr('rlc.g.recu'), faire: () => onRecu(c.ligne) } : null;
  // (17 déc., « un mur de boutons » — le même retour que sur « Articles qui dorment ») Un litige n'a PAS de bouton dans la liste :
  // la rangée entière ouvre le pas à pas (preuves, dossier, le lien vers SON site) ; sans pas à pas, elle ouvre la vente sur SON site.
  const ouvrir = onPasAPas && c.carte ? () => onPasAPas(c.carte) : c.lien ? () => ouvrirLien(c.lien) : null;
  return (
    <div className="n-rlc-ligne" data-rlc-cas={c.cle} data-rlc-groupe={c.groupe} data-rlc-site={c.site} data-rlc-num={c.num || ''} data-rlc-etape={c.etape}
      data-rlc-prochain={c.prochain} data-rlc-geste={c.geste || ''} data-rlc-limite={c.limite || ''} data-rlc-identite={c.identite || ''}>
      <Rangee titre={c.titre || (c.num ? tr('rlc.sansTitre.num', { n: c.num }) : tr('rlc.sansTitre'))} sousTitre={tr('rlc.p.' + c.prochain)} sousLignes={1}
        vignette={<Vignette src={c.photo || ''} alt="" image={Photo && c.photo ? Photo(c.photo) : null}/>}
        plaque={c.num ? <Plaque numero={c.num}/> : null}
        pastilleSous={<span className="n-rlc-site" data-rlc-logo={c.site}><LogoSite site={c.site} taille={14} nom={NOMS[c.site] || c.site}/></span>}
        valeur={tr('rlc.e.' + c.etape)} detailValeur={c.limiteTexte ? tr('rlc.limite', { d: c.limiteTexte }) : ''}
        fin={ouvrir ? 'chevron' : null} onClick={ouvrir} attrs={{ 'data-rlc-rangee': '' }}/>
      {geste ? <div className="n-rlc-geste"><Bouton variante="teinte" onClick={geste.faire} attrs={{ 'data-rlc-bouton': c.geste }}>{geste.libelle}</Bouton></div> : null}
    </div>
  );
}

export default function CasRetours({ res, Photo = null, onStock = null, onRecu = null, onPasAPas = null }) {
  const [anciens, setAnciens] = React.useState(false);
  if (!res || res.etat === 'encours') return <div className="n-rlc" data-rlc="lecture" aria-busy="true"><p className="n-rlc-note" role="status">{tr('rlc.lecture')}</p></div>;
  if (res.etat === 'passu') return <div className="n-rlc" data-rlc="passu"><Vide phrase={tr('rlc.passu')}/></div>;
  const G = res.groupes;
  const enCours = G.agir.length + G.averifier.length + G.attente.length;
  const pasLus = (res.plateformes || []).filter((p) => p && (p.etat === 'passu' || p.etat === 'jamais-vu')).map((p) => NOMS[p.site] || p.site);
  const ligne = (c) => <LigneCas key={c.cle} c={c} Photo={Photo} onStock={onStock} onRecu={onRecu} onPasAPas={onPasAPas}/>;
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
        <Groupe titre={tr('rlc.g.anciens')} repli={{ ouvert: anciens, onBascule: () => setAnciens((o) => !o), n: G.anciens.length }} attrs={{ 'data-rlc-groupe-titre': 'anciens', 'data-rlc-anciens-ouvert': anciens ? '1' : '0' }}>
          {anciens ? <div className="n-rlc-liste">{G.anciens.map(ligne)}</div> : null}
        </Groupe>
      ) : null}
      {pasLus.length ? <p className="n-rlc-note" data-rlc-pas-lus={pasLus.join(',')}>{tr('rlc.pasLus', { sites: pasLus.join(', ') })}</p> : null}
    </div>
  );
}
