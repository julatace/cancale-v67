// ════════════════════════════════════════════════════════════════════════════
//  LES ALERTES D'AUJOURD'HUI, EN UNE LIGNE (30 nov., décision de Julien : « ok fais tout »)
//  Récit : docs/passation/2026-11-30-apparition-fluide.md
//
//  Les cartes d'alerte de tête (annonces disparues, forme de Vinted, extension ancienne, vérification demandée, gestes
//  automatiques arrêtés, ordinateur éteint, site pas lu depuis N jours) apparaissaient et disparaissaient APRÈS l'écran,
//  chacune à sa lecture : l'écran sautait de 70 px (2e vidéo de Julien). Elles sont REGROUPÉES : UNE ligne fixe, toujours
//  à la même place, « N choses à régler › », qui ouvre une feuille avec chaque alerte, son texte et son geste INCHANGÉS
//  (rien n'est supprimé, chaque composant reste le même). Rien à régler : la ligne garde sa place, « Tout va bien ».
//
//  Comment : chaque alerte est rendue par `<AlerteGroupee cle>` dans UN conteneur hors de l'écran (portail) ; elle compte
//  quand elle dessine quelque chose (une ligne d'information seule — `data-info-seule`, « ordinateur allumé » — ne compte
//  pas). La feuille montre ce même conteneur (déplacé dedans le temps qu'elle est ouverte) : les gestes sont ceux des cartes.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Feuille } from '../natif/index.js';

let conteneur = null, parking = null;
function hotes() {
  if (typeof document === 'undefined') return null;
  if (!parking) {
    parking = document.createElement('div');
    parking.setAttribute('data-alertes-parking', '');
    parking.setAttribute('aria-hidden', 'true');
    parking.style.display = 'none';
    conteneur = document.createElement('div');
    conteneur.className = 'vrm-alertes-groupees';
    conteneur.setAttribute('data-alertes-groupees', '');
    parking.appendChild(conteneur);
    (document.body || document.documentElement).appendChild(parking);
  }
  return conteneur;
}

const presentes = new Map();
const abonnes = new Set();
const publier = () => { for (const f of abonnes) { try { f(); } catch (_) {} } };
function noter(cle, oui) { if (!!presentes.get(cle) === !!oui) return; if (oui) presentes.set(cle, true); else presentes.delete(cle); publier(); }
export function nombreAlertes() { return presentes.size; }
export function clesAlertes() { return [...presentes.keys()]; }
const sAbonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };

// Une alerte : rendue dans le conteneur commun, comptée quand elle dessine quelque chose qui n'est pas une information seule.
export function AlerteGroupee({ cle, children }) {
  const [hote] = React.useState(hotes);
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const voir = () => { let oui = false; for (const c of el.children) if (!c.hasAttribute('data-info-seule') && !c.querySelector('[data-info-seule]')) { oui = true; break; } noter(cle, oui); };
    voir();
    let mo = null; try { mo = new MutationObserver(voir); mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-info-seule'] }); } catch (_) {}
    return () => { if (mo) mo.disconnect(); noter(cle, false); };
  }, [cle]);
  if (!hote) return null;
  return createPortal(<div ref={ref} data-alerte-groupee={cle}>{children}</div>, hote);
}

// La feuille montre le conteneur (déplacé dedans tant qu'elle est ouverte, rendu au parking à la fermeture).
function HoteFeuille({ onGeste = null }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const c = hotes(); const ici = ref.current;
    if (!c || !ici) return undefined;
    ici.appendChild(c);
    return () => { try { if (parking) parking.appendChild(c); } catch (_) {} };
  }, []);
  // Un geste d'une alerte (ouvrir un écran, « Compris », « Voir ») referme la feuille APRÈS lui ; « Pourquoi ? » la laisse ouverte.
  const surClic = (e) => { const t = e.target; if (!onGeste || !t || !t.closest) return; if (t.closest('summary, details > *:not(summary) a[href^="#"]')) return; if (t.closest('button, a[href], [role="button"]')) setTimeout(onGeste, 0); };
  return <div ref={ref} data-alertes-feuille-corps="" onClickCapture={surClic}/>;
}

// LA ligne : toujours là, à la même place, la même hauteur.
export function LigneAlertes({ Icon = null }) {
  const n = React.useSyncExternalStore(sAbonner, nombreAlertes, () => 0);
  const [ouverte, setOuverte] = React.useState(false);
  const titre = n > 0 ? tr('alertesG.n', { n }) : tr('alertesG.rien');
  return (
    <>
      <Groupe attrs={{ 'data-alertes-ligne': String(n), 'data-v2-bloc': 'alertes' }}>
        <Rangee icone={Icon ? <Icon name={n > 0 ? 'alert' : 'check'} size={22}/> : null} titre={titre} ton={n > 0 ? 'ambre' : 'neutre'} fin="chevron"
          onClick={() => setOuverte(true)} attrs={{ 'data-alertes-ouvrir': '', 'aria-haspopup': 'dialog', 'aria-label': titre + ' · ' + tr('alertesG.voir') }}/>
      </Groupe>
      <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('alertesG.titre')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-alertes-feuille': String(n) }}>
        {n === 0 ? <p className="vrm-alertes-vide" data-alertes-vide="">{tr('alertesG.vide')}</p> : null}
        <HoteFeuille onGeste={() => setOuverte(false)}/>
      </Feuille>
    </>
  );
}
