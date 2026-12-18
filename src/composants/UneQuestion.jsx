// ═══════════════════════════════════════════════════════════════════════════
// « UNE QUESTION ? » — la feuille (1er déc. 2026, lot aide-question)
// ═══════════════════════════════════════════════════════════════════════════
// Ouverte par le bouton « Une question ? » (Menu au téléphone, barre latérale à l'ordinateur) et depuis le « ? » d'un
// écran : un champ, LA réponse en tête (ses gestes, « M'y emmener », la vidéo de l'écran s'il y en a une), les autres en
// une ligne chacune ; tout en bas « Pas trouvé ? » ⇒ « Écrire à VRM » (la demande d'aide de toujours, src/demandeAide.js :
// le texte masqué, l'écran, la version — rien d'autre) et « Demander à la communauté » (le salon Discord, seulement si
// Julien en a posé le lien). La règle : src/uneQuestion.js. Rien n'est écrit ici ; aucune IA, aucun service.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille, Groupe, Rangee, Bouton, Glyphe } from '../natif/index.js';
import { fichesPour, emmener, pourVendeur } from '../aideFiches.js';
import { AIDE_ECRANS } from '../aideEcrans.js';
import { phraseVendeur } from '../profilVendeur.js';
import { reponsesQuestion } from '../uneQuestion.js';
import { AideVideo } from './AideVideo.jsx';
import './aide-ecran.css';

// La configuration (lien de la communauté, relais Discord oui/non) : lue une fois par ouverture de l'app.
let memoConfig = null;
export function lireConfigAide(enTete) {
  if (!memoConfig) memoConfig = fetch('/api/compte?mode=aide&vue=config', { headers: enTete ? enTete() : {}, cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).then((j) => (j && j.ok ? { communaute: typeof j.communaute === 'string' ? j.communaute : null, relais: j.relais === true } : null))
    .catch(() => null).then((x) => { if (!x) memoConfig = null; return x; });
  return memoConfig;
}

// « Pas trouvé ? » : les deux gestes humains. `onEcrire` ouvre « Écrire à VRM » ; la communauté n'existe que si son lien est posé.
// (18 déc., lot chat-aide) « Discuter avec VRM » en tête : le chat d'aide (src/composants/AideChat.jsx), la réponse arrive DANS l'app.
export function PasTrouve({ config, onEcrire, onDiscuter = null, fort = false, Icon = null }) {
  const communaute = config && config.communaute;
  return (
    <Groupe titre={tr('question.pasTrouve')} attrs={{ 'data-question-pas-trouve': fort ? 'fort' : '' }}>
      {onDiscuter ? <Rangee icone={Icon ? <Icon name="chat" size={22}/> : null} titre={tr('aidechat.reglage.lib')} sousTitre={tr('aidechat.reglage.desc')} fin="chevron" onClick={onDiscuter} attrs={{ 'data-question-discuter': '' }}/> : null}
      <Rangee icone={Icon ? <Icon name="mail" size={22}/> : null} titre={tr('question.ecrire')} sousTitre={tr('question.ecrireDetail')} fin="chevron" onClick={onEcrire} attrs={{ 'data-question-ecrire': '' }}/>
      {communaute ? <Rangee icone={Icon ? <Icon name="users" size={22}/> : null} titre={tr('question.communaute')} sousTitre={tr('question.communauteDetail')} fin="chevron"
        onClick={() => { try { window.open(communaute, '_blank', 'noopener,noreferrer'); } catch (_) {} }} attrs={{ 'data-question-communaute': '' }}/> : null}
    </Groupe>
  );
}

export function UneQuestion({ ouverte, onFermer, onEcrire, onDiscuter = null, enTete, vend = 'sneakers', mode = 'complet', requete = '', Icon = null }) {
  useLangue();
  const [q, setQ] = React.useState(requete);
  const [choisie, setChoisie] = React.useState(null);
  const [config, setConfig] = React.useState(undefined);
  const champ = React.useRef(null);
  React.useEffect(() => { if (!ouverte) return; setQ(requete || ''); setChoisie(null); lireConfigAide(enTete).then(setConfig); }, [ouverte]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (ouverte && champ.current && window.matchMedia && window.matchMedia('(pointer: fine)').matches) { try { champ.current.focus({ preventScroll: true }); } catch (_) {} } }, [ouverte]);
  const fiches = React.useMemo(() => fichesPour({ vend, mode }), [vend, mode]);
  const R = React.useMemo(() => reponsesQuestion({ fiches, AIDE_ECRANS, q }), [fiches, q]);
  const mot = (t) => pourVendeur(phraseVendeur(t, vend), vend);
  const meilleure = choisie || R.meilleure;
  const autres = (choisie ? [R.meilleure, ...R.autres].filter((e) => e && e !== choisie) : R.autres);
  const titreDe = (e) => mot(e.sorte === 'fiche' ? e.f.q : e.x.q);
  const cleDe = (e) => (e.sorte === 'fiche' ? e.f.id : e.x.id);
  const aller = (f) => { if (onFermer) onFermer(); emmener(f); };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('question.titre')} detente="pleine" attrs={{ 'data-une-question': R.vide ? 'vide' : meilleure ? 'reponse' : 'rien' }}>
      <div className="vrm-question">
        <label className="vrm-aide-cherche vrm-question-cherche">
          <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true" focusable="false"><circle cx="7.3" cy="7.3" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M11.6 11.6l3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
          <input ref={champ} type="search" value={q} onChange={(e) => { setQ(e.target.value); setChoisie(null); }} placeholder={tr('question.placeholder')} aria-label={tr('question.placeholder')}
            enterKeyHint="search" autoComplete="off" spellCheck={false} data-question-champ=""/>
        </label>
        {meilleure ? (
          <section className="vrm-question-reponse" data-question-reponse={cleDe(meilleure)} aria-live="polite">
            <h3 className="vrm-question-q">{titreDe(meilleure)}</h3>
            {meilleure.sorte === 'fiche'
              ? <ol className="vrm-aide-fiche-etapes">{meilleure.f.etapes.map((e) => <li key={e}>{mot(e)}</li>)}</ol>
              : <p className="vrm-question-r">{mot(meilleure.x.r)}</p>}
            {meilleure.sorte === 'fiche' && meilleure.f.aller ? <Bouton variante="plein" large icone={<Glyphe nom="chevron" taille={16}/>} onClick={() => aller(meilleure.f)} attrs={{ 'data-question-emmener': meilleure.f.id }}>{tr('question.emmener')}</Bouton> : null}
            <AideVideo cle={meilleure.ecran}/>
          </section>
        ) : null}
        {!meilleure && !R.vide ? <p className="vrm-aide-rien" data-question-rien="">{tr('question.rien')}</p> : null}
        {autres.length ? (
          <Groupe titre={R.vide ? tr('question.plusPosees') : tr('question.autres')}>
            {autres.map((e) => <Rangee key={cleDe(e)} titre={titreDe(e)} fin="chevron" onClick={() => setChoisie(e)} attrs={{ 'data-question-autre': cleDe(e) }}/>)}
          </Groupe>
        ) : null}
        <PasTrouve config={config} onEcrire={onEcrire} onDiscuter={onDiscuter ? () => onDiscuter(q) : null} fort={!meilleure && !R.vide} Icon={Icon}/>
      </div>
    </Feuille>
  );
}

export default UneQuestion;
