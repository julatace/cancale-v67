// ── src/achats/PucesAchats.jsx — les puces sous le titre d'Achats (8 déc. — Julien : « vas-y applique ça ») ─────────────────
// « ● À jour 13:52 » · « Données du 23 nov. ? ». Rien de neuf n'est calculé :
//   · l'heure = la dernière lecture RÉUSSIE de la veille (src/tempsReel.js `ecouterLue`, la même que l'en-tête d'Aujourd'hui) ;
//     pas encore de réponse ⇒ la puce se tait ;
//   · la date = LA règle « données du » (src/DonneesDu.jsx `dateDonneesDu`, flux « achats ») : la puce n'existe que si les
//     achats ne sont plus lus ; « ? » ouvre la raison (les mots de la ligne d'hier) et le geste (« Tout va bien ? »).
// Au téléphone la rangée garde sa hauteur même vide (rien ne bouge quand l'heure arrive) ; à l'ordinateur elle est sur la ligne
// du titre. L'en-tête dit l'heure : la pastille flottante « Mis à jour à » se tait sur cet écran (`data-tete-lu`, comme Aujourd'hui).
import React from 'react';
import { tr, date as dateLangue } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe, Rangee } from '../natif/index.js';
import { ecouterLue, derniereLue } from '../tempsReel.js';
import { useIncidentsFraicheur } from '../DonneesDu.jsx';
import { dateDonneesDu } from '../fraicheurIncidents.js';
import { jourParis } from '../dateParis.js';

export default function PucesAchats({ ordi = false }) {
  useLangue();
  const [lue, setLue] = React.useState(() => derniereLue());
  const [ouverte, setOuverte] = React.useState(false);
  // (8 déc., Kops) À l'ordinateur : « N commandes » (le nombre du tableau, publié par src/natif/ecrans/AchatsV3.jsx) avant l'heure.
  const [nCmd, setNCmd] = React.useState(() => { try { return Number.isFinite(window.__vrmAchatsN) ? window.__vrmAchatsN : null; } catch (_) { return null; } });
  React.useEffect(() => { if (!ordi) return undefined; const f = (e) => setNCmd(Number.isFinite(e && e.detail) ? e.detail : null); window.addEventListener('vrm:achats-n', f); return () => window.removeEventListener('vrm:achats-n', f); }, [ordi]);
  React.useEffect(() => ecouterLue((at) => setLue(at)), []);
  React.useEffect(() => {
    if (!lue) return undefined;
    try { document.documentElement.setAttribute('data-tete-lu', '1'); } catch (_) { /* rien */ }
    return () => { try { document.documentElement.removeAttribute('data-tete-lu'); } catch (_) { /* rien */ } };
  }, [lue]);
  const l = useIncidentsFraicheur();
  const t = dateDonneesDu(l, ['achats']);
  const jour = t == null ? '' : dateLangue(t, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
  const heure = lue ? dateLangue(lue, { hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <div className={'av3-puces' + (ordi ? ' av3-puces-ordi' : '')} data-av3-puces="" data-av3-puces-n={String((heure ? 1 : 0) + (jour ? 1 : 0))}>
      {ordi && nCmd != null ? <span className="av3-puce av3-puce-n" data-av3-n-commandes={String(nCmd)}>{tr('av3.k.commandes', { n: nCmd })}</span> : null}
      {heure ? <span className="av3-puce" data-av3-a-jour={String(lue)}><span className="av3-puce-point" aria-hidden="true"/>{tr('av3.aJour', { heure })}</span> : null}
      {jour ? (
        <button type="button" className="av3-puce av3-puce-forte" data-donnees-du={jourParis(t)} aria-haspopup="dialog" aria-expanded={ouverte ? 'true' : 'false'}
          aria-label={tr('av3.donneesDu.pourquoi', { date: jour })} onClick={() => setOuverte(true)}>
          {tr('av3.donneesDu', { date: jour })}<span className="av3-puce-q" aria-hidden="true">?</span>
        </button>
      ) : null}
      {jour ? (
        <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('av3.donneesDu', { date: jour })} attrs={{ 'data-av3-donnees-du-feuille': '' }}>
          <p className="av3-puce-pourquoi">{tr('fraich.donneesDu.pourquoi')}</p>
          <Groupe>
            <Rangee titre={tr('av3.toutVaBien')} fin="chevron" onClick={() => { setOuverte(false);
              try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&section=toutvabien' })); } catch (_) { /* rien */ } }}
              attrs={{ 'data-av3-tout-va-bien': '' }}/>
          </Groupe>
        </Feuille>
      ) : null}
    </div>
  );
}
