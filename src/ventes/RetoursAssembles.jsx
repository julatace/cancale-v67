// ── src/ventes/RetoursAssembles.jsx — « RETOURS ET LITIGES », UNE SEULE LISTE (1er janv. 2027) ─────────────────────────────────
// Avant : « Réclamations · Vinted », puis « Retours et litiges », deux dessins pour la même chose. Ici : une liste, rangée par où ça en est
// (src/ventes/etapesRetours.js) ; une rangée = la photo, l'article, son trajet en quatre points, LE geste. Toucher ouvre SA feuille : celle
// du litige (src/litiges/LitigesSite.jsx) ou celle du retour (src/natif/ecrans/RetoursVentes.jsx), inchangées. Aucune règle ici.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Vignette, Feuille } from '../natif/index.js';
import { Plaque } from '../natif/Plaque.jsx';
import { IconeCompte } from '../natif/RangeeArticle.jsx';
import { useOrdinateur } from '../natif/Coque.jsx';
import { FeuilleLitige, sousTitreLitige, libelleCas } from '../litiges/LitigesSite.jsx';
import { FeuilleRetour, CorpsRetour, Geste } from '../natif/ecrans/RetoursVentes.jsx';
import { usePublierMontrees } from '../litiges/montresVentes.js';
import { useNouveautes, MarqueNouveau } from '../vu/Nouveaute.jsx';
import { genreLitige } from '../vu/nouveaute.js';
import { itemsNouveaute } from '../litiges/litigesSite.js';
import { assembler, pointsDuTrajet } from './etapesRetours.js';
import { usePublierCartesRetours, retenirFiltres } from './cartesRetours.js';
import './retours-assembles.css';

const ICONE = { regler: 'alert', arrive: 'box', chemin: 'truck', attente: 'clock', fini: 'check' };
function Nouveautes({ site, fiches }) { useNouveautes(genreLitige(site, 'vente') || 'litiges', React.useMemo(() => itemsNouveaute(fiches), [fiches])); return null; }
// « suivi pas encore lu » passe à la fin : l'acheteur et le compte d'abord.
const sousRetour = (r) => { const p = tr('vr.suivi.pasLu'), L = String(r.sous || '').split(' · '); return L[0] === p ? [...L.slice(1), p].join(' · ') : r.sous; };
const Trajet = ({ n, mot }) => <span className="vra-trajet" data-vra-points={n || ''}>{n ? <span className="vra-points" aria-hidden="true">{[1, 2, 3, 4].map((k) => <i key={k} data-fait={k <= n ? '1' : '0'}/>)}</span> : null}<span className="vra-mot">{mot}</span></span>;

function Ligne({ x, Photo, Icon, ordinateur, onOuvrir }) {
  const f = x.f || null, r = x.r || x.retour || null, photo = (f && f.photo) || (r && r.photo) || '';
  const titre = (f && f.titre) || (r && r.titre) || tr('lsi.sansTitre'), num = (r && r.num) || (f && f.num) || '', compte = (f && f.compte) || (r && r.compte) || '';
  const mot = f ? sousTitreLitige(f) : tr('vr.etape.' + r.etape);
  const attrs = f ? { 'data-lsi-ligne': f.cle, 'data-lsi-cas': f.cas, 'data-lsi-id': f.identite.sorte + ':' + f.identite.valeur, 'data-lsi-limite': f.limite ? f.limite.iso.slice(0, 10) : '', 'data-lsi-presse': f.presse ? '1' : undefined, 'data-lsi-site': x.site }
    : { 'data-vr-rang': r.cle, 'data-vr-etape': r.etape, 'data-vr-ancien': r.ancien ? '1' : undefined, ...(r.attrs || {}) };
  return (
    <li className="vra-rang" data-vra-ligne={x.cle} data-vra-sorte={x.sorte} {...attrs}>
      <button type="button" className="vra-corps" aria-haspopup="dialog" onClick={onOuvrir}>
        <Vignette src={photo} alt="" taille={60} image={photo && Photo ? <Photo src={photo} alt="" loading="lazy" decoding="async"/> : null}/>
        <span className="vra-texte">
          <span className="vra-titre">{f ? <MarqueNouveau genre={genreLitige(x.site, 'vente') || 'litiges'} id={f.cle} t={f.t}/> : null}{titre}</span>
          <Trajet n={pointsDuTrajet(r)} mot={mot}/>
          <span className="vra-meta">{num ? <Plaque numero={num}/> : null}<span className="vra-sous">{f ? (compte ? <span className="vra-compte" data-lsi-compte={compte}><IconeCompte/>{compte}</span> : null) : sousRetour(r)}</span></span>
        </span>
        {ordinateur && !f && r.action ? null : Icon ? <span className="vra-chevron" aria-hidden="true"><Icon name="chevron" size={16}/></span> : null}
      </button>
      {ordinateur && !f && r.action ? <Geste g={r.action}/> : null}
    </li>
  );
}

// `rangs` : retours (`retoursNatif`) · `litiges` : [[site, { etat, fiches, raison }]] · `notes` : les lectures ratées, nommées.
export default function RetoursAssembles({ rangs = [], litiges = [], passSu = '', Icon = null, Photo = null, onDossier = null }) {
  const ordinateur = useOrdinateur();
  const [filtre, setFiltre] = React.useState(''), [finis, setFinis] = React.useState(false), [choisie, setChoisie] = React.useState('');
  const groupes = assembler({ retours: rangs, litiges: litiges.flatMap(([site, r]) => ((r && r.fiches) || []).map((f) => ({ site, f }))) });
  const pleins = groupes.filter((g) => g.lignes.length), tous = pleins.flatMap((g) => g.lignes);
  const choix = pleins.some((g) => g.etape === filtre) ? filtre : '';
  const montres = pleins.filter((g) => !choix || g.etape === choix).map((g) => ({ ...g, ouvert: g.etape !== 'fini' || finis || choix === 'fini' }));
  // Tout est dans cette liste, même replié ou filtré : la liste des ventes dessous ne redit aucune de ces ventes (par SON n°).
  const vus = tous;
  usePublierMontrees(vus.flatMap((x) => [x.f && x.f.identite.sorte === 'transaction' ? x.f.identite.valeur : '', x.r && !ordinateur ? x.r.montre || x.r.tx : '']));
  const manque = litiges.filter(([, r]) => r && r.etat !== 'lu' && r.etat !== 'encours');
  // (2 janv. 2027) Ce que la liste dessous doit savoir (src/ventes/cartesRetours.js) ; la place des filtres, pour la prochaine attente.
  const etatC = litiges.some(([, r]) => !r || r.etat === 'encours') ? 'encours' : passSu || manque.length ? 'passu' : 'lu';
  const siteC = litiges.length === 1 ? litiges[0][0] : 'tous', filtresC = pleins.length > 1;
  usePublierCartesRetours(tous.length, etatC);
  React.useEffect(() => { if (etatC === 'lu') retenirFiltres(siteC, filtresC); }, [etatC, siteC, filtresC]);
  const ouverte = choisie ? tous.find((x) => x.cle === choisie) || null : null, fermer = () => setChoisie('');
  if (!tous.length && !passSu && !manque.length) return null;
  return (
    <section className="vra" data-lsi={litiges.length === 1 ? litiges[0][0] + ':vente' : 'tous:vente'} data-lsi-etat={litiges.length ? (litiges.every(([, r]) => r && r.etat === 'lu') ? 'lu' : 'partiel') : undefined} data-vra={String(tous.length)} data-vr-groupe="ouvert" data-vr-n={String(rangs.length)} aria-label={tr('vr.titre')}>
      {litiges.map(([site, r]) => <Nouveautes key={site} site={site} fiches={(r && r.fiches) || []}/>)}
      {passSu ? <p className="vra-note" data-vr-passu="">{passSu}</p> : null}
      {manque.map(([site, r]) => <p key={site} className="vra-note" data-lsi-vide={r.etat} data-lsi-site={site}>{'— ' + tr(r.etat === 'jamais-vu' ? 'lsi.jamaisVu' : 'lsi.passu', { site: site === 'ebay' ? 'eBay' : site[0].toUpperCase() + site.slice(1) })}</p>)}
      {pleins.length > 1 ? <div className="vra-puces" role="group" aria-label={tr('vra.filtrer')}>
        {pleins.map((g) => <button key={g.etape} type="button" className="vra-puce" data-vra-puce={g.etape} aria-pressed={choix === g.etape ? 'true' : 'false'} onClick={() => setFiltre(choix === g.etape ? '' : g.etape)}>{Icon ? <Icon name={ICONE[g.etape]} size={16}/> : null}<span>{tr('vra.court.' + g.etape)}</span><b>{g.lignes.length}</b></button>)}
      </div> : null}
      {montres.map((g) => <div key={g.etape} className="vra-groupe" data-vra-etape={g.etape} data-vra-n={String(g.lignes.length)} {...(g.etape === 'chemin' ? { 'data-vr-enroute': String(g.lignes.length) } : {})}>
        {g.etape === 'fini' && !choix
          ? <button type="button" className="vra-tete vra-repli" aria-expanded={finis ? 'true' : 'false'} data-vr-anciens={String(g.lignes.length)} onClick={() => setFinis((v) => !v)}><span>{tr('vra.etape.fini')} · {g.lignes.length}</span>{Icon ? <Icon name="chevronBas" size={16}/> : null}</button>
          : <h3 className="vra-tete">{tr('vra.etape.' + g.etape)} · {g.lignes.length}</h3>}
        {g.ouvert ? <ul className="vra-liste">{g.lignes.map((x) => <Ligne key={x.cle} x={x} Photo={Photo} Icon={Icon} ordinateur={ordinateur} onOuvrir={() => setChoisie(x.cle)}/>)}</ul> : null}
      </div>)}
      <Feuille ouverte={!!(ouverte && ouverte.f)} onFermer={fermer} titre={ouverte && ouverte.f ? libelleCas(ouverte.f) : ''} detente="moitie" attrs={{ 'data-lsi-feuille-hote': ouverte && ouverte.f ? ouverte.f.cle : '' }}>
        {ouverte && ouverte.f ? <FeuilleLitige f={ouverte.f} onFermer={fermer} Icon={Icon} Photo={Photo} onDossier={onDossier}/> : null}
        {ouverte && ouverte.f && ouverte.retour ? <CorpsRetour r={ouverte.retour} onFermer={fermer}/> : null}
      </Feuille>
      <FeuilleRetour r={ouverte && ouverte.r ? ouverte.r : null} onFermer={fermer}/>
    </section>
  );
}
