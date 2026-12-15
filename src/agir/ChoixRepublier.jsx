// ═══════════════════════════════════════════════════════════════════════════
// « REPUBLIER » : UN bouton, puis LE CHOIX (14 déc., republier-main-cote)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « tu as republié et après, je veux que quand tu appuies sur publier, tu choisisses avec l'extension ou à la
// main. Et après, bien sûr, ça te dit si l'extension est connectée, etc. »
// Partout où VRM propose « Republier » (Annonces, la vue Republier, la feuille Actions, la fiche d'un article, les
// articles qui dorment, la priorité du jour), le toucher ouvre CETTE feuille : deux rangées.
//   · « Avec l'extension » — l'automatique (supprimer puis recréer, par l'extension) : elle dit TOUT DE SUITE si elle peut
//     agir, par la MÊME porte que le geste (`jugerCibles(…, 'republier')`, src/agir/porte.js) et la règle de la sélection
//     (`ext`, celle d'`actionsPossibles` : un compte, des annonces en ligne). Non ⇒ éteinte, la ligne courte ET le geste à
//     faire (`texteRaison`), jamais un toucher où rien ne se passe.
//   · « À la main » — VRM prépare les photos (filigrane), le texte, le N° ; c'est lui qui publie. Sa règle : `main`.
// Rien ne part d'ici : chaque option appelle le chemin EXISTANT de l'appelant (`onExtension`, `onMain`).
// Audit : scripts/audit-republier-choix.cjs (aucun bouton « Republier » ne lance un chemin sans passer par ce choix).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Glyphe } from '../natif/index.js';
import { useJugerCibles } from './porte.js';
import { PasConnectee, texteRaison } from './Agir.jsx';   // (agir.css porte aussi les styles .vrm-crp-*)

// Le plan d'une feuille de confirmation (App.jsx `Z_CONFIRMATION`) : au-dessus de toute autre feuille.
export const Z_CHOIX_REPUBLIER = 20000;

// `ext` / `main` : { ok, raison } (la règle de la sélection, texte déjà écrit) · null = pas proposé ici (dit).
// `cibles` : [{ site: 'vinted', compte }] — les comptes des annonces, pour la porte de l'extension.
export function ChoixRepublier({ ouverte = true, n = 1, cibles = [], ext = null, main = null, onExtension = null, onMain = null, onFermer }) {
  const j = useJugerCibles(cibles, 'republier');
  const regleExt = ext && !ext.ok ? ext.raison || tr('choixRepub.ext.pasIci') : '';
  const extOk = !!(ext && ext.ok && j.ok && typeof onExtension === 'function');
  const mainOk = !!(main && main.ok && typeof onMain === 'function');
  const raisonExt = !ext ? tr('choixRepub.ext.pasIci')
    : regleExt ? regleExt
    : !j.ok ? null : '';
  const sousExt = extOk ? tr('choixRepub.ext.ok') : '';
  const titre = n > 1 ? tr('choixRepub.titreN', { n }) : tr('choixRepub.titre');
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} z={Z_CHOIX_REPUBLIER}
      attrs={{ 'data-choix-republier': String(n), 'data-choix-ext': extOk ? 'ok' : 'non', 'data-choix-main': mainOk ? 'ok' : 'non' }}>
      <p className="vrm-crp-phrase">{tr('choixRepub.question')}</p>
      <Groupe>
        <Rangee icone={<Glyphe nom="sync" taille={22}/>} titre={tr('choixRepub.ext.titre')} sousTitre={sousExt} sousLignes={3}
          indisponible={!extOk} fin={extOk ? 'chevron' : null}
          raison={extOk ? '' : raisonExt === null
            ? <span className="vrm-crp-raison"><PasConnectee verdict={j.verdict}/><span className="vrm-crp-geste">{texteRaison(j.verdict)}</span></span>
            : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{raisonExt}</span></span>}
          onClick={extOk ? onExtension : null}
          attrs={{ 'data-choix-republier-option': 'extension', 'data-choix-ok': extOk ? '1' : '0', ...(extOk ? {} : { 'data-agir': 'lecture', 'data-agir-raison': (j.verdict && j.verdict.raison) || 'regle' }) }}/>
        <Rangee icone={<Glyphe nom="image" taille={22}/>} titre={tr('choixRepub.main.titre')} sousTitre={mainOk ? tr('choixRepub.main.ok') : ''} sousLignes={3}
          indisponible={!mainOk} fin={mainOk ? 'chevron' : null}
          raison={mainOk ? '' : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{(main && main.raison) || tr('choixRepub.main.pasIci')}</span></span>}
          onClick={mainOk ? onMain : null}
          attrs={{ 'data-choix-republier-option': 'main', 'data-choix-ok': mainOk ? '1' : '0' }}/>
      </Groupe>
    </Feuille>
  );
}
export default ChoixRepublier;
