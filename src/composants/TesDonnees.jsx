// ═══════════════════════════════════════════════════════════════════════════
// « TES DONNÉES » — Paramètres → Mon compte (8 nov., confiance)
// ═══════════════════════════════════════════════════════════════════════════
// Une page à lire, calme : ce que VRM lit (par site), ce que l'extension fait
// et quand, où c'est rangé, qui y a accès — puis les gestes (voir ce que
// l'extension a fait, exporter, supprimer le compte, l'état de VRM). Les phrases
// viennent de `src/tesDonnees.js`, chacune tenue par une preuve dans le code
// (`scripts/audit-confiance.cjs`). Aucune lecture ici : rien ne peut « ne pas
// charger » — les gestes sont ceux des Paramètres (mêmes fonctions).
import React from 'react';
import { GroupeIos, RangeeIos } from './Ios.jsx';
import { CE_QUE_VRM_LIT, ceQueVrmNeLitPas, GESTES, STOCKAGE, ACCES } from '../tesDonnees.js';
import '../tes-donnees.css';
import { AccAvant } from '../ui/Accompagne.jsx';
import { tr } from '../i18n/index.js';   // (14 nov.) ce que fait « Exporter », et ce qu'il ne fait pas

export default function TesDonnees({ onJournal, onExporter, onFermer, cloisonne = true }) {
  return (
    <div className="vrm-tes-donnees" data-tes-donnees="">
      <p className="vrm-td-intro">{tr('pp17.td.intro')}</p>

      <GroupeIos titre={tr('td.t.ceQuIlLit')} pied={ceQueVrmNeLitPas()} data-td-groupe="lit">
        {CE_QUE_VRM_LIT.map((x) => <RangeeIos key={x.id} titre={x.titre} detail={x.detail} data-td-lit={x.id}/>)}
      </GroupeIos>

      {GESTES.map((g) => (
        <GroupeIos key={g.id} titre={g.titre} pied={g.pied} data-td-groupe={g.id}>
          {g.lignes.map((l) => <RangeeIos key={l.id} titre={l.texte} data-td-geste={g.id + ':' + l.id}/>)}
        </GroupeIos>
      ))}

      <GroupeIos titre={tr('td.t.ouCEstRange')} data-td-groupe="stockage">
        {STOCKAGE.map((x) => <RangeeIos key={x.id} titre={x.cle ? tr(x.cle + '.titre') : x.titre} detail={x.cle ? tr(x.cle + '.detail') : x.detail} data-td-stockage={x.id}/>)}
      </GroupeIos>

      <GroupeIos titre={tr('td.t.quiYAAcces')} data-td-groupe="acces">
        {ACCES.map((x) => <RangeeIos key={x.id} titre={x.titre}
          detail={x.id === 'toi' && !cloisonne ? tr('pp17.td.ac.toi.pasCloisonne') : x.detail}
          data-td-acces={x.id} {...(x.id === 'toi' ? { 'data-td-cloisonne': cloisonne ? 'oui' : 'non' } : {})}/>)}
      </GroupeIos>

      {onExporter ? <AccAvant geste="export.donnees"/> : null}
      <GroupeIos titre={tr('td.t.tesGestes')} data-td-groupe="gestes">
        {onJournal && <RangeeIos titre={tr('td.t.ceQueLExtension')} detail={tr('pp17.td.geste.journal')} onClick={onJournal} data-td-journal=""/>}
        {onExporter && <RangeeIos titre={tr('reglages.donnees.lib')} detail={tr('pp17.td.geste.exporter')} onClick={onExporter} data-td-exporter=""/>}
        {onFermer && <RangeeIos titre={tr('reglages.fermer.lib')} detail={tr('pp17.td.geste.fermer')} onClick={onFermer} data-td-fermer=""/>}
        <a className="vrm-td-lien" href="/statut" target="_blank" rel="noopener" data-td-statut="">
          <RangeeIos titre={tr('reglages.statut.lib')} detail={tr('pp17.td.geste.statut')} chevron/>
        </a>
        <a className="vrm-td-lien" href="/legal/confidentialite.html" target="_blank" rel="noopener" data-td-politique="">
          <RangeeIos titre={tr('td.t.politiqueDeConfidentialite')} detail={tr('pp17.td.geste.politique')} chevron/>
        </a>
      </GroupeIos>
    </div>
  );
}
