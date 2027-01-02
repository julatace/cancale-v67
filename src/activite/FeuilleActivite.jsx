// ── src/activite/FeuilleActivite.jsx — le détail de « En direct » (1er janv. 2027, v25-direct) ─────────────────────────────
// En cours (chaque travail, son compte, son ordinateur, son avancement) · À suivre (les gestes gardés, lus à l'ouverture comme dans la
// feuille « L'extension ») · ce qui vient de se passer et les échecs avec leur raison (src/robot/RobotMaintenant.jsx, le journal que
// l'extension publie) · « Tout arrêter » (src/useArretTout.jsx, le geste qui existe). Rien n'est affirmé sans lecture.
import React from 'react';
import { tr, heure as heureLoc, langueCourante } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton } from '../natif/index.js';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { poserArretTout } from '../useArretTout.jsx';
import { relireEtatExtBientot } from '../App.jsx';
import { useDonneesFeuille } from '../etatExtension/feuilleDonnees.js';
import { lazySur } from '../chargementSur.js';
import { Anneau, iconeAct, nomAction, phraseEtat, nomCompteAct, duree } from './Activite.jsx';
import { avancement, FRAIS_MS, empreinteAct } from './regle.js';
import { useReprise, masquerAct } from './reprise.js';

const RobotMaintenant = lazySur(() => import('../robot/RobotMaintenant.jsx'));
const SANS_COMPTE = [];
const GESTES = new Set(['repondre', 'accepter', 'refuser', 'contreOffre', 'prix', 'modifier', 'photo', 'lot', 'remettre', 'confirmerAchat', 'masquer', 'afficher', 'republier', 'bordereau', 'relire', 'favoris', 'favorisPilote', 'pauseTout', 'vacances', 'creer', 'pause', 'supprimer', 'publier', 'offre', 'aimes']);
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };

const PAS = ['act.pas.0', 'act.pas.1', 'act.pas.2', 'act.pas.3'];
function Action({ a, F, Icon, tout, onMasquee }) {
  const v = avancement(a), compte = nomCompteAct(F, a.uid), ou = a.ici ? tr('act.ici') : a.nav, etat = phraseEtat(a), r = useReprise(a, F);
  const fige = a.etat === 'arret' || a.etat === 'hors', entete = a.etat === 'arret' ? 'act.arrete' : a.etat === 'hors' ? 'act.hors' : a.etat === 'pause' ? 'act.enPause' : '';
  const [rate, setRate] = React.useState('');
  return (
    <div className="n-act-carte" data-act-ligne={a.sorte} data-act-etat={a.etat} data-act-motif={a.motif || undefined}>
      <Anneau a={a} icone={iconeAct(a)} Icon={Icon} taille={44}/>
      <div className="n-act-carte-t">
        <p className="n-act-carte-l1"><b>{nomAction(a)}</b>{v ? <span>{tr('act.nSur', v)}</span> : a.num ? <span>{tr('act.num', { n: a.num })}</span> : null}</p>
        {v ? <span className="n-act-barre" role="progressbar" aria-valuemin={0} aria-valuemax={v.total} aria-valuenow={a.fait} aria-label={nomAction(a)}><span style={{ width: Math.round(100 * a.fait / v.total) + '%' }}/></span> : null}
        {a.serie && a.etat === 'cours' && a.pas >= 0 && a.motif !== 'enligne' ? <p className="n-act-pas" data-act-pas={a.pas}>{[a.num ? tr('act.num', { n: a.num }) : '', tr(PAS[a.pas]), tr('act.pasSur', { n: a.pas + 1 })].filter(Boolean).join(' · ')}</p> : null}
        {etat ? <p className="n-act-pourquoi" data-act-pourquoi=""><b>{entete ? tr(entete) + ' · ' : ''}{etat}</b>{a.fin && a.etat !== 'pause' ? ' · ' + tr('act.finVers', { h: heureLoc(Math.round(a.fin / 300000) * 300000) }) : a.fin ? ' · ' + duree(a.fin) : ''}{a.demain ? ' · ' + tr('act.demain', { n: a.demain }) : ''}</p> : null}
        {a.raison && langueCourante() === 'fr' ? <p className="n-act-pas">{a.raison}</p> : null}
        {r && !r.ici && a.etat === 'arret' ? <p className="n-act-pas">{tr('act.surNav', { nav: a.nav })}</p> : null}
        <p className="n-act-carte-l2">{compte ? <><AvatarCompte compte={{ uid: a.uid, login: compte, site: 'vinted' }} taille={18} site={false}/><span className="vrm-sensible">{compte}</span></> : null}{ou ? <span>{ou}</span> : null}</p>
        {!tout && ((r && r.ici) || fige) ? <div className="n-act-gestes">
          {r && r.ici ? <Bouton variante="teinte" ajuste chargement={r.vol} onClick={async () => { setRate(''); const ok = await r.faire(); if (!ok) setRate(r.code() === 'onglet' ? 'act.rate.onglet' : 'act.rate'); }} attrs={{ 'data-act-geste': r.geste }}>{r.mot}</Bouton> : null}
          {fige ? <Bouton variante="texte" ajuste onClick={() => { masquerAct(empreinteAct(a)); onMasquee(); }} attrs={{ 'data-act-masquer': '' }}>{tr('act.masquer')}</Bouton> : null}
          {r && r.ici && r.raison ? <p data-act-raison="">{r.raison}</p> : null}
          {rate ? <p role="alert" data-act-rate="">{tr(rate)}</p> : null}
        </div> : null}
      </div>
    </div>
  );
}

export default function FeuilleActivite({ F, vm, aide = null, Icon = null, base = '', entetes = null, onFermer }) {
  const { gardes } = useDonneesFeuille({ base, entetes, uids: SANS_COMPTE });
  const [envoi, setEnvoi] = React.useState('');
  const [rate, setRate] = React.useState(false);
  const arret = vm.code === 'arret';
  const poser = async (on) => {
    setEnvoi(on ? 'arret' : 'reprise'); setRate(false);
    try { const r = await poserArretTout(on); if (F && F.ext && F.ext.present && !(r && r.ok)) setRate(true); } catch (_) { setRate(true); }
    setEnvoi(''); relireEtatExtBientot();
  };
  const maintenant = Date.now(), allumes = Array.isArray(F && F.presences) ? F.presences.filter((p) => p && p.atMs > 0 && maintenant - p.atMs < FRAIS_MS) : [];
  const g = gardes && gardes.n ? gardes : null;
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('act.titre')} attrs={{ 'data-activite-feuille': vm.code }}>
      <Groupe titre={tr('act.maintenant')}>
        {vm.actions.length ? vm.actions.map((a) => <Action key={a.cle} a={a} F={F} Icon={Icon} tout={arret} onMasquee={onFermer}/>)
          : <Rangee titre={tr('act.code.' + vm.code)} sousTitre={vm.code === 'passu' ? tr('act.code.passu.sous') : undefined} sousLignes={2} attrs={{ 'data-act-code': vm.code }}/>}
      </Groupe>
      {vm.actions.some((a) => a.etat !== 'arret' && a.etat !== 'hors') || arret ? <div className="n-act-arret">
        <Bouton variante={arret ? 'plein' : 'teinte'} ajuste chargement={!!envoi} onClick={() => poser(!arret)} attrs={{ [arret ? 'data-act-reprendre' : 'data-act-arreter']: '' }}>{tr(arret ? 'direct.reprendre' : 'direct.arreter')}</Bouton>
        {rate ? <p role="alert" data-act-rate="">{tr('act.rate')}</p> : null}
      </div> : null}
      {g ? <Groupe titre={tr('act.suite')} attrs={{ 'data-act-suite': String(g.n) }}>
        {g.gestes.slice(0, 4).map((x) => <Rangee key={x.geste} titre={tr(GESTES.has(x.geste) ? 'adist.g.' + x.geste : 'voy.r.autre')} valeur={String(x.n)} fin="chevron" onClick={() => { onFermer(); aller('?tab=adistance'); }}/>)}
      </Groupe> : gardes === null ? <Groupe titre={tr('act.suite')}><Rangee titre="—" sousTitre={tr('voy.r.passu')} attrs={{ 'data-act-suite': 'passu' }}/></Groupe> : null}
      {allumes.length ? <div className="n-voyant-robot"><React.Suspense fallback={null}><RobotMaintenant presences={allumes} base={base} entetes={entetes} Icon={Icon}/></React.Suspense></div> : null}
      <Groupe>
        <Rangee titre={tr('voy.titre')} fin="chevron" onClick={() => { onFermer(); aller('?tab=extension'); }} attrs={{ 'data-act-extension': '' }}/>
      </Groupe>
      {aide ? <div className="n-act-aide"><span>{tr('act.aide')}</span>{aide}</div> : null}
    </Feuille>
  );
}
