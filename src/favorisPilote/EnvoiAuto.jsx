// ── src/favorisPilote/EnvoiAuto.jsx — « ENVOI AUTOMATIQUE » ET SON SUIVI (1er janv. 2027) ──
// Julien : « que l'on puisse activer l'envoi des messages aux favoris automatique depuis l'application VRM et qu'on puisse avoir un vrai suivi ».
// L'interrupteur pilote le réglage EXISTANT du serveur (`auto_regler` / `auto_stop`, le même que le panneau de l'extension) : aucun second
// moteur, aucun plafond changé. Allumer demande toujours ; éteindre est immédiat, même sans extension. Le suivi : ./suivi.js.
import React from 'react';
import { tr, localeCourante, nombre } from '../i18n/index.js';
import { Interrupteur } from '../natif/Interrupteur.jsx';
import { Vignette } from '../natif/Rangee.jsx';
import AvanceFavoris from './AvanceFavoris.jsx';
import { raisonTexte, gesteTexte } from './Centre.jsx';
import { gesteRaison } from './centre.js';
import { CLES_SUIVI } from './suivi.js';
import './envoi-auto.css';

const MONTRES = 6;
const quand = (t) => { if (!(Number(t) > 0)) return ''; const d = new Date(Number(t)), h = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); };
const RESULTATS = { reponse: 'vfi.e.repondu', offreAcheteur: 'vfi.e.offre', offreAcceptee: 'vfi.e.accepte' };

// Les cinq nombres. `choisi` : celui dont la liste est ouverte ; « — » : pas su. Les repères `data-vav-n` sont ceux de la barre d'avant.
export function TuilesSuivi({ suivi, choisi = '', onChoisir, court = false }) {
  return <div className={'eva-tuiles' + (court ? ' is-court' : '')} role="group" aria-label={tr('eva.suivi')} data-eva-tuiles="">
    {CLES_SUIVI.map((k) => { const n = suivi[k].n, mot = tr((court ? 'eva.c.' : 'eva.s.') + k);
      return <button key={k} type="button" className="eva-tuile" aria-pressed={court ? undefined : choisi === k} aria-haspopup={court ? 'dialog' : undefined} aria-label={tr('eva.s.' + k) + ' : ' + (n === null ? tr('eva.pasSu') : nombre(n))}
        data-eva-tuile={k} data-eva-n={n === null ? '' : String(n)} onClick={() => onChoisir && onChoisir(choisi === k && !court ? '' : k)}>
        <b data-vav-n={k === 'jour' ? 'envoyes' : k === 'attente' ? 'avenir' : undefined}>{n === null ? '—' : nombre(n)}</b><span>{mot}</span></button>; })}
  </div>;
}

function droite(k, x) {
  if (k === 'echec') return x.verifier ? tr('vfi.e.verifier') : '';
  if (k === 'repondu') return tr(RESULTATS[x.resultat] || RESULTATS.reponse);
  return quand(x.at);
}
export function ListeSuivi({ cle: k, suivi }) {
  const [tout, setTout] = React.useState(false);
  React.useEffect(() => { setTout(false); }, [k]);
  const s = suivi[k]; if (!s) return null;
  const l = tout ? s.l : s.l.slice(0, MONTRES);
  const phrase = s.n === null ? tr(k === 'repondu' ? 'eva.v.reponduPasSu' : 'eva.v.pasSu') : k === 'attente' && s.aVenir > 0 ? tr('eva.v.aVenir', { n: s.aVenir }) : !s.l.length ? (s.n > 0 ? tr('eva.v.sansNom') : tr('eva.v.' + k)) : '';
  return <div className="eva-liste" data-eva-liste={k}>
    {phrase ? <p className="eva-phrase">{phrase}</p> : null}
    {l.length ? <ul>{l.map((x) => <li key={x.cle} data-eva-ligne={x.cle}>
      <Vignette src={x.photo} taille={44} alt="" reduire/>
      <span className="eva-qui"><b className="vrm-sensible" data-stream-type="acheteur">{x.pseudo || '—'}</b><span>{x.titre || '—'}</span>
        {k === 'echec' ? <small data-eva-raison={x.raison || ''}>{x.raison ? raisonTexte(x.raison) + ' · ' + gesteTexte(gesteRaison(x.raison)) : tr(x.verifier ? 'eva.v.verifier' : 'eva.v.sansRaison')}</small> : null}</span>
      <span className="eva-quand">{droite(k, x)}</span></li>)}</ul> : null}
    {s.l.length > MONTRES && !tout ? <button type="button" className="eva-plus" data-eva-plus="" onClick={() => setTout(true)}>{tr('eva.plus', { n: s.l.length })}</button> : null}
  </div>;
}

// L'interrupteur seul (la ligne du téléphone et la carte). `auto` : { actif (null = pas su), lecture, porte, vol, erreur, reglages, basculer }.
export function BoutonAuto({ auto }) {
  const ferme = auto.actif === null || auto.vol || (!auto.actif && !!auto.porte);
  return <span className="eva-bouton"><Interrupteur element="bouton" actif={auto.actif === null ? undefined : auto.actif} indisponible={ferme} onChange={(v) => auto.basculer(v)} libelle={tr('eva.titre')}
    attrs={{ 'data-eva-bouton': auto.actif === null ? 'passu' : auto.actif ? 'oui' : 'non', 'data-eva-permis': ferme ? 'non' : 'oui', 'aria-busy': auto.vol ? 'true' : undefined }}/></span>;
}

export default function EnvoiAuto({ auto, suivi, avance = null, robot = null, maintenant, onReprendre, ouvert = '', sansTitre = false, sansRaison = false, compte = '', children = null }) {
  const [choisi, setChoisi] = React.useState(ouvert);
  React.useEffect(() => { setChoisi(ouvert); }, [ouvert]);
  const raison = !auto.actif && auto.porte && auto.porte !== 'lecture' && !sansRaison ? tr('fp.raison.' + auto.porte) : '';
  const sous = auto.lecture ? tr('eva.lecture') : auto.actif === null ? tr('eva.passu') : auto.actif ? tr('eva.regle', { h: auto.parHeure, j: auto.parJour }) : raison || tr('eva.eteintAide');
  const tuiles = <><TuilesSuivi suivi={suivi} choisi={choisi} onChoisir={setChoisi}/>{choisi ? <ListeSuivi cle={choisi} suivi={suivi}/> : null}</>;
  return <section className="eva" data-eva={auto.lecture ? 'lecture' : auto.actif === null ? 'passu' : auto.actif ? 'allume' : 'eteint'} aria-label={tr('eva.titre')} aria-busy={auto.lecture ? 'true' : undefined}>
    <div className="eva-tete">
      <span className="eva-t">{sansTitre ? null : <b>{tr('eva.titre')}{compte ? <em className="vrm-sensible" data-stream-type="compte">{compte}</em> : null}</b>}
        <small role="status" aria-live="polite" data-eva-sous="" data-eva-porte={raison ? auto.porte : undefined}>{sous}</small></span>
      <BoutonAuto auto={auto}/>
    </div>
    {auto.erreur ? <p className="eva-erreur" role="alert" data-eva-erreur="">{auto.erreur}</p> : null}
    {avance ? <AvanceFavoris avance={avance} maintenant={maintenant} onReprendre={onReprendre} tuiles={tuiles}/> : <>{robot}{tuiles}</>}
    {children}
  </section>;
}
