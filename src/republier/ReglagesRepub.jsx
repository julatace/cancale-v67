// ═══════════════════════════════════════════════════════════════════════════
// LES RÉGLAGES DE « REPUBLIER » — LE PANNEAU COMPLET DANS L'APP (20 déc., repub-photos, ext. 5.740 `repubreglages`)
// ═══════════════════════════════════════════════════════════════════════════
// Dans la confirmation (src/agir/ChoixRepublier.jsx), sous SES photos : « Titre » (inchangé · au début · à la fin · remplacer),
// « Prix » (− 20 % … + 10 %, inchangé par défaut ; une baisse s'arrête à son prix mini, sinon ta règle générale — l'extension le pose),
// « En ligne après » (5 · 15 · 30 · 60 · 120 min, la voie « brouillon puis en ligne » seule). Par défaut RIEN ne change.
// La règle (bornes, ce qui voyage) : src/republier/reglagesRepub.js. Extension trop ancienne : la section se voit, éteinte, avec
// SON geste (la mettre à jour) — jamais une option qui ne partirait pas.
import React from 'react';
import { tr } from '../i18n/index.js';
import { TuileRadio, Champ } from '../natif/index.js';
import { reglagesPropres, titreApres, texteTitre, changes, DELAIS_MIN, DELAI_DEFAUT_MIN, PCTS, MODES_TITRE } from './reglagesRepub.js';
import './retouche.css';
import { Bouton } from '../natif/index.js';
import { proposerTitre, reglageTitre } from './reecritureIA.js';   // (22 déc., concurrents-vinted) réécrire le titre, IA du navigateur
import { IaClair, RefaireIa } from '../ia/IaClair.jsx';
import { reecritureIci } from '../abonnement/reecritureOffre.js';

// (22 déc., concurrents-vinted) « Réécrire le titre » : facultatif, offres IA comprise, l'IA du navigateur ; la proposition est « à
// vérifier » et ne part que s'il la GARDE (elle devient le réglage « remplacer »). Hors offre : la ligne le dit, sans bouton.
function ReecrireTitre({ titre, onGarder }) {
  const porte = reecritureIci();
  const [etat, setEtat] = React.useState({ phase: 'repos' });
  if (porte.raison === 'offre') return <p className="vrm-rr-apercu" data-rr-ia="offre">{tr('rria.offre')}</p>;
  const lancer = async () => {
    setEtat({ phase: 'calcul' });
    const r = await proposerTitre({ titre, porte, langue: 'fr' }).catch(() => ({ ok: false, raison: 'panne' }));
    setEtat(r.ok ? { phase: 'propose', titre: r.titre } : { phase: 'refus', raison: r.raison });
  };
  return (
    <div className="vrm-rr-ia" data-rr-ia={etat.phase}>
      <IaClair lieu="reecriture"/>
      {etat.phase === 'propose' ? <>
        <p className="vrm-rr-apercu" data-rr-ia-propose=""><strong>{tr('rria.aVerifier')}</strong> {etat.titre}</p>
        <div className="vrm-rr-ia-gestes">
          <Bouton variante="teinte" onClick={() => { onGarder(reglageTitre(titre, etat.titre)); setEtat({ phase: 'garde' }); }} attrs={{ 'data-rr-ia-garder': '' }}>{tr('rria.garder')}</Bouton>
          <RefaireIa onRefaire={lancer} attrs={{ 'data-rr-ia-refaire': '' }}/>
          <Bouton variante="texte" onClick={() => setEtat({ phase: 'repos' })} attrs={{ 'data-rr-ia-ignorer': '' }}>{tr('rria.ignorer')}</Bouton>
        </div>
      </> : <>
        <Bouton variante="texte" chargement={etat.phase === 'calcul'} indisponible={!porte.ok} raison={porte.ok ? '' : tr('rria.pasSu')} onClick={lancer} attrs={{ 'data-rr-ia-lancer': '' }}>{etat.phase === 'calcul' ? tr('rria.calcul') : tr('rria.lancer')}</Bouton>
        {etat.phase === 'refus' ? <p className="vrm-rr-apercu" data-rr-ia-refus={etat.raison}>{tr('rria.refus.' + (['absente', 'garde'].includes(etat.raison) ? etat.raison : 'panne'))}</p> : null}
        {etat.phase === 'garde' ? <p className="vrm-rr-apercu" data-rr-ia-garde="">{tr('rria.garde')}</p> : null}
      </>}
    </div>);
}


const pctTexte = (p) => (p === 0 ? tr('rr.prix.inchange') : `${p > 0 ? '+' : '−'}${Math.abs(p)} %`);

// (20 déc., Julien refuse les capsules) Les choix sont des TUILES (src/natif TuileRadio) dans un groupe radio : filet fin au repos,
// choisie = à peine relevée + diode de 6 px, rayon 10 (retouche.css `.vrm-rr-tuile`). Flèches : le choix voisin (comme Segmente).
function Tuiles({ libelle, valeur, onChange, options, attrs = null }) {
  const ref = React.useRef(null);
  const clavier = (e) => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return;
    e.preventDefault(); const i = Math.max(0, options.findIndex((o) => o.cle === valeur)); const j = (i + k + options.length) % options.length;
    onChange(options[j].cle); const b = ref.current && ref.current.querySelectorAll('[role="radio"]')[j]; if (b) b.focus();
  };
  return (
    <div ref={ref} className="vrm-rr-tuiles" role="radiogroup" aria-label={libelle} onKeyDown={clavier} {...(attrs || {})}>
      {options.map((o) => (
        <TuileRadio key={String(o.cle)} choisi={o.cle === valeur} className="vrm-rr-tuile" onChoisir={() => onChange(o.cle)}
          attrs={{ tabIndex: o.cle === valeur ? 0 : -1, ...(o.attrs || {}) }}>{o.libelle}</TuileRadio>))}
    </div>);
}
// `valeur` : le réglage (reglagesRepub.js) · `onChange(r)` · `mode` : '' | 'vite' | 'horsligne' · `ok` : l'extension sait (5.740) ·
// `titreExemple` : le titre d'UN article (l'aperçu « devient »), vide pour une série.
export function ReglagesRepub({ valeur, onChange, mode = '', ok = true, titreExemple = '' }) {
  const r = reglagesPropres(valeur);
  const poser = (x) => { if (ok && onChange) onChange(reglagesPropres({ ...r, ...x })); };
  const t = r.titre;
  const ch = changes(r, mode);
  const apercu = titreExemple && ch.titre ? titreApres(titreExemple, t.mode === 'remplacer' ? t : { mode: t.mode, valeur: texteTitre(t) }) : '';
  const resume = [ch.titre ? tr('rr.resume.titre') : '', ch.pct ? tr('rr.resume.prix', { p: pctTexte(ch.pct) }) : '', ch.delai ? tr('rr.resume.delai', { n: ch.delai }) : ''].filter(Boolean);
  return (
    <section className="vrm-rr" data-rr="" data-rr-ok={ok ? '1' : '0'} data-rr-change={resume.length ? '1' : '0'} aria-label={tr('rr.section')}>
      <h3 className="vrm-rq-section">{tr('rr.section')}</h3>
      {!ok ? <p className="vrm-rq-ligne" data-rr-maj="">{tr('rr.majExt')}</p> : null}
      <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="titre">
        <legend className="vrm-rr-libelle">{tr('rr.titre')}</legend>
        <Tuiles libelle={tr('rr.titre')} valeur={t.mode} onChange={(m) => poser({ titre: { ...t, mode: m } })}
          options={MODES_TITRE.map((m) => ({ cle: m, libelle: tr(m ? 'rr.titre.' + m : 'rr.titre.inchange'), attrs: { 'data-rr-titre-mode': m || 'inchange' } }))}/>
        {t.mode === 'remplacer' ? <Champ libelle={tr('rr.titre.chercher')} valeur={t.chercher} onChange={(v) => poser({ titre: { ...t, chercher: v } })} attrs={{ 'data-rr-chercher': '', maxLength: 80 }}/> : null}
        {t.mode ? <Champ libelle={tr(t.mode === 'remplacer' ? 'rr.titre.par' : 'rr.titre.texte')} valeur={t.valeur} onChange={(v) => poser({ titre: { ...t, valeur: v } })} attrs={{ 'data-rr-valeur': '', maxLength: 80 }}/> : null}
        {apercu ? <p className="vrm-rr-apercu" data-rr-apercu="">{tr('rr.titre.devient', { t: apercu })}</p> : null}
        {titreExemple && ok ? <ReecrireTitre titre={titreExemple} onGarder={(tt) => poser({ titre: tt })}/> : null}
      </fieldset>
      <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="prix">
        <legend className="vrm-rr-libelle">{tr('rr.prix')}</legend>
        <Tuiles libelle={tr('rr.prix')} valeur={PCTS.includes(r.pct) ? r.pct : 0} onChange={(p) => poser({ pct: p })} options={PCTS.map((p) => ({ cle: p, libelle: p === 0 ? '0 %' : pctTexte(p), attrs: { 'data-rr-pct': String(p) } }))}/>
        {r.pct < 0 ? <p className="vrm-rr-apercu" data-rr-plancher="">{tr('rr.prix.plancher')}</p> : null}
      </fieldset>
      {mode === '' ? (
        <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="delai">
          <legend className="vrm-rr-libelle">{tr('rr.delai')}</legend>
          <Tuiles libelle={tr('rr.delai')} valeur={DELAIS_MIN.includes(r.delai) ? r.delai : DELAI_DEFAUT_MIN} onChange={(d) => poser({ delai: d })} options={DELAIS_MIN.map((d) => ({ cle: d, libelle: tr('rr.delai.min', { n: d }), attrs: { 'data-rr-delai': String(d) } }))}/>
        </fieldset>) : null}
      <p className="vrm-rq-ligne" data-rr-resume={resume.length ? 'change' : 'intact'}>{resume.length ? resume.join(' · ') : tr('rr.resume.rien')}</p>
    </section>);
}
export default ReglagesRepub;
