// ═══════════════════════════════════════════════════════════════════════════
// « REPUBLIER » : UN bouton, puis LE CHOIX (14 déc., republier-main-cote ; 15 déc., republier-modes)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « tu as republié et après, je veux que quand tu appuies sur publier, tu choisisses avec l'extension ou à la
// main. Et après, bien sûr, ça te dit si l'extension est connectée, etc. »
// Julien (15 déc.) : « Je veux que dans republier, l'application demande si on veut mettre en brouillon et après on valide à la
// main, ou alors qu'elle fait tout. Donc tu as republié à la main, manuellement, et non pas automatiquement, et dans
// automatiquement tu as soit de en ligne à brouillon ou de en ligne à en ligne. »
// Partout où VRM propose « Republier », le toucher ouvre CETTE feuille : TROIS chemins.
//   · « À la main » — VRM prépare les photos (filigrane), le texte, le N° ; c'est lui qui publie. Sa règle : `main`.
//   · « Automatique », par l'extension :
//       « En ligne → brouillon » — coffre puis brouillon sur Vinted, et RIEN d'autre : l'ancienne reste en ligne ; il valide
//         ensuite (« Valider » dans VRM, ou « Publier les brouillons ») : l'ancienne retirée PUIS le brouillon en ligne.
//         Porte du geste `republierBrouillon` (5.654 `repubmodes` : une extension plus ancienne ne le promet pas).
//       « En ligne → en ligne » — la séquence entière (coffre → brouillon → suppression → mise en ligne après SON délai).
//         Porte du geste `republier`.
//     L'extension ne peut pas agir ⇒ les deux rangées éteintes, la ligne courte ET le geste à faire (`texteRaison`), UNE fois
//     sous le groupe ; jamais un toucher où rien ne se passe. « À la main » reste.
// Le dernier chemin pris est RETENU pour CE lecteur (`vrm_republier_mode`, localStorage, lu sous try) : la rangée porte la coche ;
// la feuille s'ouvre quand même à chaque fois (jamais un choix fait à sa place).
// Rien ne part d'ici : chaque option appelle le chemin de l'appelant (`onExtension(mode)`, `onMain`).
// Audits : scripts/audit-republier-choix.cjs, scripts/audit-republier-modes.cjs.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Glyphe, Pourquoi } from '../natif/index.js';
import { useJugerCibles } from './porte.js';
import { PasConnectee, texteRaison } from './Agir.jsx';   // (agir.css porte aussi les styles .vrm-crp-*)

// Le plan d'une feuille de confirmation (App.jsx `Z_CONFIRMATION`) : au-dessus de toute autre feuille.
export const Z_CHOIX_REPUBLIER = 20000;
export const CLE_MODE_REPUBLIER = 'vrm_republier_mode';
const MODES = ['main', 'auto-brouillon', 'auto-enligne'];
export function lireModeRepublier() { try { const v = localStorage.getItem(CLE_MODE_REPUBLIER); return MODES.includes(v) ? v : ''; } catch (_) { return ''; } }
function retenirModeRepublier(v) { try { if (MODES.includes(v)) localStorage.setItem(CLE_MODE_REPUBLIER, v); } catch (_) {} }

// `ext` / `main` : { ok, raison } (la règle de la sélection, texte déjà écrit) · null = pas proposé ici (dit).
// `cibles` : [{ site: 'vinted', compte }] — les comptes des annonces, pour la porte de l'extension.
// `onExtension(mode)` : mode 'brouillon' (en ligne → brouillon) ou 'enligne' (en ligne → en ligne).
export function ChoixRepublier({ ouverte = true, n = 1, cibles = [], ext = null, main = null, onExtension = null, onMain = null, onFermer }) {
  const j = useJugerCibles(cibles, 'republier');
  const jB = useJugerCibles(cibles, 'republierBrouillon');
  const [dernier] = React.useState(lireModeRepublier);
  const regleExt = ext && !ext.ok ? ext.raison || tr('choixRepub.ext.pasIci') : '';
  // La porte commune des deux voies : celle de « en ligne → en ligne ». « En ligne → brouillon » demande en plus la 5.654 (SA
  // porte) : une extension plus ancienne ⇒ elle seule éteinte, avec SON geste (« Mets l'extension à jour »).
  const autoOk = !!(ext && ext.ok && j.ok && typeof onExtension === 'function');
  const brouillonOk = autoOk && jB.ok;
  const mainOk = !!(main && main.ok && typeof onMain === 'function');
  const raisonAuto = !ext ? tr('choixRepub.ext.pasIci') : regleExt ? regleExt : !j.ok ? null : '';
  const titre = n > 1 ? tr('choixRepub.titreN', { n }) : tr('choixRepub.titre');
  const prendre = (mode, fn) => () => { retenirModeRepublier(mode); fn(); };
  const fin = (mode, ok) => (ok ? (dernier === mode ? 'coche' : 'chevron') : null);
  const lecture = (ok, v) => (ok ? {} : { 'data-agir': 'lecture', 'data-agir-raison': (v && v.raison) || 'regle' });
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} z={Z_CHOIX_REPUBLIER}
      attrs={{ 'data-choix-republier': String(n), 'data-choix-ext': autoOk ? 'ok' : 'non', 'data-choix-main': mainOk ? 'ok' : 'non', 'data-choix-dernier': dernier || '' }}>
      <p className="vrm-crp-phrase">{tr('choixRepub.question')}</p>
      <Groupe attrs={{ 'data-choix-groupe': 'main' }}>
        <Rangee icone={<Glyphe nom="image" taille={22}/>} titre={tr('choixRepub.main.titre')} sousTitre={mainOk ? tr('choixRepub.main.ok') : ''} sousLignes={2}
          indisponible={!mainOk} fin={fin('main', mainOk)}
          raison={mainOk ? '' : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{(main && main.raison) || tr('choixRepub.main.pasIci')}</span></span>}
          onClick={mainOk ? prendre('main', onMain) : null}
          attrs={{ 'data-choix-republier-option': 'main', 'data-choix-ok': mainOk ? '1' : '0', ...(dernier === 'main' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
      </Groupe>
      <Groupe titre={tr('choixRepub.auto.titre')} attrs={{ 'data-choix-groupe': 'auto' }}>
        <Rangee icone={<Glyphe nom="archive" taille={22}/>} titre={tr('choixRepub.auto.brouillon')} sousTitre={brouillonOk ? tr('choixRepub.auto.brouillon.sous') : ''} sousLignes={2}
          indisponible={!brouillonOk} fin={fin('auto-brouillon', brouillonOk)}
          raison={brouillonOk || !autoOk ? '' : <span className="vrm-crp-raison"><PasConnectee verdict={jB.verdict}/><span className="vrm-crp-geste">{texteRaison(jB.verdict)}</span></span>}
          onClick={brouillonOk ? prendre('auto-brouillon', () => onExtension('brouillon')) : null}
          attrs={{ 'data-choix-republier-option': 'auto-brouillon', 'data-choix-ok': brouillonOk ? '1' : '0', ...lecture(brouillonOk, (autoOk ? jB : j).verdict), ...(dernier === 'auto-brouillon' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
        <Rangee icone={<Glyphe nom="sync" taille={22}/>} titre={tr('choixRepub.auto.enligne')} sousTitre={autoOk ? tr('choixRepub.ext.ok') : ''} sousLignes={2}
          indisponible={!autoOk} fin={fin('auto-enligne', autoOk)}
          onClick={autoOk ? prendre('auto-enligne', () => onExtension('enligne')) : null}
          attrs={{ 'data-choix-republier-option': 'auto-enligne', 'data-choix-ok': autoOk ? '1' : '0', ...lecture(autoOk, j.verdict), ...(dernier === 'auto-enligne' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
      </Groupe>
      {!autoOk ? (
        <div className="vrm-crp-auto-raison" data-choix-auto-raison="">
          {raisonAuto === null
            ? <span className="vrm-crp-raison"><PasConnectee verdict={j.verdict}/><span className="vrm-crp-geste">{texteRaison(j.verdict)}</span></span>
            : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{raisonAuto}</span></span>}
        </div>
      ) : null}
      <div className="vrm-crp-pourquoi"><Pourquoi attrs={{ 'data-choix-pourquoi': '' }}>
        <p>{tr('choixRepub.pourquoi.main')}</p>
        <p>{tr('choixRepub.pourquoi.brouillon')}</p>
        <p>{tr('choixRepub.pourquoi.enligne')}</p>
      </Pourquoi></div>
    </Feuille>
  );
}
export default ChoixRepublier;
