// ════════════════════════════════════════════════════════════════════════════
//  LE PARCOURS DU COEFFICIENT (15 déc. 2026, lot stats-achats-2) — l'accompagnement AVANT l'estimation.
//  Julien : « ça doit être après que VRM ait tout capté […] ça demande au vendeur est-ce que tu veux tout relier toi-même […]
//  ça montre un exemple […] une animation de l'exemple. Et après ça dit sinon, je peux faire la somme de tous tes achats […].
//  Il faut bien sûr que le vendeur dise si tous ses comptes d'achat sont connectés. Et si tout n'est pas connecté, on attend. »
//  AUCUNE RÈGLE ICI : l'étape vient de `etapeParcours`, les comptes de `comptesAchat`, la réponse s'écrit par `repondre`
//  (src/achats/parcoursCoef.js). Chaque étape porte `data-sa-parcours` (le banc lit l'étape, jamais un libellé).
//  L'exemple est une ANIMATION D'EXEMPLE (aucune donnée de l'utilisateur, nommée « Exemple ») : une vente et son achat, reliés par
//  le n° de transaction (jamais par le titre), le prix d'achat qui se pose, le bénéfice qui apparaît. Mouvement réduit : l'état final.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie } from '../../i18n/index.js';
import { BoutonBlanc } from '../v4.jsx';
import { ListeGroupee, LigneListe, BoutonTexteV3 } from '../v3.jsx';
import { Pourquoi } from '../Actions.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { gesteCompte } from '../../achats/parcoursCoef.js';

const eur0 = (x) => monnaie(x, 'EUR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// L'EXEMPLE ANIMÉ (une boucle de 6 s ; CSS seulement, src/natif/v4-argent.css « n-sa-ex »).
export function ExempleRelier() {
  return (
    <figure className="n-sa-ex" data-sa-exemple="" aria-label={tr('sa.parcours.exAria')}>
      <span className="n-sa-ex-badge">{tr('sa.parcours.exemple')}</span>
      <div className="n-sa-ex-carte n-sa-ex-vente">
        <span className="n-sa-ex-l">{tr('sa.parcours.exVente')}</span>
        <span className="n-sa-ex-t">{tr('sa.parcours.exArticle')}</span>
        <span className="n-sa-ex-v">{eur0(89)}</span>
        <span className="n-sa-ex-achat"><span>{tr('sa.parcours.exPrixAchat')}</span><b>{eur0(35)}</b></span>
        <span className="n-sa-ex-benef"><span>{tr('sa.parcours.exBenefice')}</span><b>+{eur0(54)}</b></span>
      </div>
      <div className="n-sa-ex-lien" aria-hidden="true"><i/><span>{tr('sa.parcours.exLien')}</span></div>
      <div className="n-sa-ex-carte n-sa-ex-achatcarte">
        <span className="n-sa-ex-l">{tr('sa.parcours.exAchat')}</span>
        <span className="n-sa-ex-t">{tr('sa.parcours.exArticle')}</span>
        <span className="n-sa-ex-v n-sa-ex-prix">{eur0(35)}</span>
      </div>
      <figcaption className="n-sa-ex-leg">{tr('sa.parcours.exLegende')}</figcaption>
    </figure>
  );
}

// LA LECTURE EN COURS : rien n'est demandé, rien n'est calculé ; l'avancement des deux sources.
function Lecture({ av, onOuvrirAchats, onOuvrirVentes }) {
  return (
    <section className="n-sa-parcours" data-sa-parcours="lecture" data-sa-av-achats={av.achats ? '1' : '0'} data-sa-av-ventes={av.ventes ? '1' : av.ventesEnCours ? 'lecture' : '0'}>
      <p className="n-sa-parcours-titre">{tr('sa.parcours.lectureTitre')}</p>
      <ListeGroupee plate className="n-v4a-liste">
        <LigneListe titre={tr('sa.vue.achats')} sous={av.achats ? tr('sa.parcours.lu') : tr('sa.parcours.pasLuAchats')} valeur={av.achats ? '✓' : '…'}
          onClick={!av.achats && onOuvrirAchats ? onOuvrirAchats : null} fin={!av.achats && onOuvrirAchats ? 'chevron' : null} attrs={{ 'data-sa-av': 'achats' }}/>
        <LigneListe titre={tr('sa.parcours.ventes')} sous={av.ventes ? tr('sa.parcours.lu') : av.ventesEnCours ? tr('sa.parcours.enCours') : tr('sa.parcours.pasLuVentes')} valeur={av.ventes ? '✓' : '…'}
          onClick={!av.ventes && !av.ventesEnCours && onOuvrirVentes ? onOuvrirVentes : null} fin={!av.ventes && !av.ventesEnCours && onOuvrirVentes ? 'chevron' : null} attrs={{ 'data-sa-av': 'ventes' }}/>
      </ListeGroupee>
      <p className="n-sa-parcours-ligne">{tr('sa.parcours.lectureLigne')}</p>
    </section>
  );
}

// ÉTAPE 1 : « Tu veux relier tes achats toi-même ? »
function Relier({ relies, total, onMoi, onEstimer, pret }) {
  return (
    <section className="n-sa-parcours" data-sa-parcours="relier" data-sa-relies={relies == null ? '' : String(relies)} data-sa-relies-sur={total == null ? '' : String(total)}>
      <p className="n-sa-parcours-etape">{tr('sa.parcours.etape', { n: 1, sur: 2 })}</p>
      <p className="n-sa-parcours-titre">{tr('sa.parcours.relierTitre')}</p>
      <ExempleRelier/>
      {total ? <p className="n-sa-parcours-ligne" data-sa-relies-phrase="">{tr('sa.parcours.dejaRelies', { n: relies, sur: total })}</p> : null}
      <div className="n-sa-parcours-gestes">
        <BoutonBlanc onClick={pret ? onMoi : null} attrs={{ 'data-sa-choix': 'moi', 'aria-disabled': pret ? undefined : 'true' }}>{tr('sa.parcours.oui')}</BoutonBlanc>
        <BoutonTexteV3 className="n-sa-parcours-lien" onClick={pret ? onEstimer : undefined} attrs={{ 'data-sa-choix': 'estimer', 'aria-disabled': pret ? undefined : 'true' }}>{tr('sa.parcours.sinon')}</BoutonTexteV3>
      </div>
      <Pourquoi>{tr('sa.parcours.relierPourquoi')}</Pourquoi>
    </section>
  );
}

// IL RELIE LUI-MÊME : où il en est, l'outil, et « Estimer le reste ».
function Moi({ relies, total, onRelier, onEstimer, pret }) {
  return (
    <section className="n-sa-parcours" data-sa-parcours="moi" data-sa-relies={relies == null ? '' : String(relies)}>
      <p className="n-sa-parcours-titre">{tr('sa.parcours.moiTitre')}</p>
      {total ? <p className="n-sa-parcours-ligne" data-sa-relies-phrase="">{tr('sa.parcours.dejaRelies', { n: relies, sur: total })}</p> : null}
      <div className="n-sa-parcours-gestes">
        <BoutonBlanc onClick={onRelier} attrs={{ 'data-sa-relier-ouvrir': '' }}>{tr('sa.parcours.relierOuvrir')}</BoutonBlanc>
        <BoutonTexteV3 className="n-sa-parcours-lien" onClick={pret ? onEstimer : undefined} attrs={{ 'data-sa-choix': 'estimer' }}>{tr('sa.parcours.estimerReste')}</BoutonTexteV3>
      </div>
    </section>
  );
}

const LOGO = { vinted: 'vinted', leboncoin: 'leboncoin', ebay: 'ebay', vestiaire: 'vestiaire' };
function LignesComptes({ comptes, nouveaux = [] }) {
  return (
    <ListeGroupee plate className="n-v4a-liste n-sa-comptes" attrs={{ 'data-sa-comptes': String(comptes.length) }}>
      {comptes.map((c) => (
        <LigneListe key={c.cle} icone={LOGO[c.site] ? <LogoSite site={LOGO[c.site]} taille={16}/> : null}
          titre={<span translate="no">{c.nom || tr('sa.sansCompte')}</span>}
          sous={[c.via ? tr('sa.parcours.via.' + c.via) : '', c.n ? tr('sa.parcours.nLus', { n: c.n }) : tr('sa.parcours.aucunLu'), nouveaux.includes(c.cle) ? tr('sa.parcours.nouveau') : ''].filter(Boolean).join(' · ')}
          valeur={c.n ? '✓' : '—'} attrs={{ 'data-sa-compte': c.cle, 'data-sa-compte-etat': c.etat, 'data-sa-compte-n': String(c.n) }}/>
      ))}
    </ListeGroupee>
  );
}

// ÉTAPE 2 : « Tous tes comptes d'achat sont connectés ? »
function Comptes({ comptes, nouveaux, enLecture, onOui, onManque, pret }) {
  return (
    <section className="n-sa-parcours" data-sa-parcours="comptes" data-sa-nouveaux={String((nouveaux || []).length)}>
      <p className="n-sa-parcours-etape">{tr('sa.parcours.etape', { n: 2, sur: 2 })}</p>
      <p className="n-sa-parcours-titre">{tr('sa.parcours.comptesTitre')}</p>
      <p className="n-sa-parcours-ligne">{tr('sa.parcours.comptesLigne')}</p>
      {enLecture ? <p className="n-sa-parcours-ligne" data-sa-comptes="lecture">{tr('sa.parcours.enCours')}</p> : <LignesComptes comptes={comptes || []} nouveaux={nouveaux}/>}
      <div className="n-sa-parcours-gestes">
        <BoutonBlanc onClick={pret && !enLecture ? onOui : null} attrs={{ 'data-sa-comptes-choix': 'oui', 'aria-disabled': pret && !enLecture ? undefined : 'true' }}>{tr('sa.parcours.toutLa')}</BoutonBlanc>
        <BoutonTexteV3 className="n-sa-parcours-lien" onClick={pret ? onManque : undefined} attrs={{ 'data-sa-comptes-choix': 'manque' }}>{tr('sa.parcours.manque')}</BoutonTexteV3>
      </div>
      <Pourquoi>{tr('sa.parcours.comptesPourquoi')}</Pourquoi>
    </section>
  );
}

// IL EN MANQUE : on attend. Le geste de chaque compte sans achat lu, puis les gestes généraux (Kops compris).
function Attente({ comptes, onOui, onComptes, pret }) {
  const sans = (comptes || []).filter((c) => !c.n);
  const gestes = ['vinted', 'kops', 'leboncoin', 'ebay', 'ajouter'];
  return (
    <section className="n-sa-parcours" data-sa-parcours="attente">
      <p className="n-sa-parcours-titre">{tr('sa.parcours.attenteTitre')}</p>
      <p className="n-sa-parcours-ligne">{tr('sa.parcours.attenteLigne')}</p>
      {sans.length ? <ListeGroupee plate className="n-v4a-liste" attrs={{ 'data-sa-attente-comptes': String(sans.length) }}>
        {sans.map((c) => <LigneListe key={c.cle} titre={<span translate="no">{c.nom || tr('sa.sansCompte')}</span>} sous={tr('sa.parcours.geste.' + gesteCompte(c))} attrs={{ 'data-sa-attente-compte': c.cle, 'data-sa-geste': gesteCompte(c) }}/>)}
      </ListeGroupee> : null}
      <p className="n-sa-parcours-sous">{tr('sa.parcours.attenteSi')}</p>
      <ol className="n-sa-parcours-liste" data-sa-attente-gestes="">
        {gestes.map((g) => <li key={g} data-sa-attente-geste={g}>{tr('sa.parcours.geste.' + g)}</li>)}
      </ol>
      {/* Kops : la petite extension qui lit kops.gg seule (docs/passation/2026-12-07-kops-tout-capter.md §6). */}
      <a className="n-sa-parcours-lien n-sa-kops" href="/VRM-Kops.zip" download data-sa-kops-zip="">{tr('sa.parcours.kopsZip')}</a>
      <div className="n-sa-parcours-gestes">
        {onComptes ? <BoutonBlanc onClick={onComptes} attrs={{ 'data-sa-mes-comptes': '' }}>{tr('sa.parcours.mesComptes')}</BoutonBlanc> : null}
        <BoutonTexteV3 className="n-sa-parcours-lien" onClick={pret ? onOui : undefined} attrs={{ 'data-sa-comptes-choix': 'oui' }}>{tr('sa.parcours.cEstBon')}</BoutonTexteV3>
      </div>
    </section>
  );
}

export default function CoefParcours({ etat, comptes, relies, total, pret, onRepondre, onRelier, onOuvrirAchats, onOuvrirVentes, onComptes }) {
  const cles = (comptes || []).map((c) => c.cle);
  if (etat.etape === 'lecture') return <Lecture av={etat.avancement} onOuvrirAchats={onOuvrirAchats} onOuvrirVentes={onOuvrirVentes}/>;
  if (etat.etape === 'relier') return <Relier relies={relies} total={total} pret={pret} onMoi={() => { onRepondre({ type: 'relier', valeur: 'moi' }); onRelier(); }} onEstimer={() => onRepondre({ type: 'relier', valeur: 'estimer' })}/>;
  if (etat.etape === 'moi') return <Moi relies={relies} total={total} pret={pret} onRelier={onRelier} onEstimer={() => onRepondre({ type: 'relier', valeur: 'estimer' })}/>;
  if (etat.etape === 'comptes') return <Comptes comptes={comptes} nouveaux={etat.nouveaux} enLecture={!!etat.enLecture} pret={pret} onOui={() => onRepondre({ type: 'comptes', valeur: 'oui', cles })} onManque={() => onRepondre({ type: 'comptes', valeur: 'manque' })}/>;
  if (etat.etape === 'attente') return <Attente comptes={comptes} pret={pret} onComptes={onComptes} onOui={() => onRepondre({ type: 'comptes', valeur: 'oui', cles })}/>;
  return null;
}

// LA LIGNE DE RAPPEL au-dessus du calcul : ce qu'il a confirmé, et « Revoir » (le parcours reprend à l'étape 1).
export function RappelParcours({ n, onRevoir }) {
  return (
    <div className="n-sa-rappel" data-sa-rappel="">
      <span>{tr('sa.parcours.rappel', { n })}</span>
      <BoutonTexteV3 className="n-sa-parcours-lien" onClick={onRevoir} attrs={{ 'data-sa-revoir': '' }}>{tr('sa.parcours.revoir')}</BoutonTexteV3>
    </div>
  );
}
