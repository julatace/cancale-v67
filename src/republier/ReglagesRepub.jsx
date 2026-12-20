// ═══════════════════════════════════════════════════════════════════════════
// LES RÉGLAGES DE « REPUBLIER » — LE PANNEAU COMPLET DANS L'APP (20 déc., repub-photos, ext. 5.730 `repubreglages`)
// ═══════════════════════════════════════════════════════════════════════════
// Dans la confirmation (src/agir/ChoixRepublier.jsx), sous SES photos : « Titre » (inchangé · au début · à la fin · remplacer),
// « Prix » (− 20 % … + 10 %, inchangé par défaut ; une baisse s'arrête à son prix mini, sinon achat + 10 % — l'extension le pose),
// « En ligne après » (5 · 15 · 30 · 60 · 120 min, la voie « brouillon puis en ligne » seule). Par défaut RIEN ne change.
// La règle (bornes, ce qui voyage) : src/republier/reglagesRepub.js. Extension trop ancienne : la section se voit, éteinte, avec
// SON geste (la mettre à jour) — jamais une option qui ne partirait pas.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Segmente, Champ } from '../natif/index.js';
import { reglagesPropres, titreApres, texteTitre, changes, DELAIS_MIN, PCTS, MODES_TITRE } from './reglagesRepub.js';
import './retouche.css';

const pctTexte = (p) => (p === 0 ? tr('rr.prix.inchange') : `${p > 0 ? '+' : '−'}${Math.abs(p)} %`);

// `valeur` : le réglage (reglagesRepub.js) · `onChange(r)` · `mode` : '' | 'vite' | 'horsligne' · `ok` : l'extension sait (5.730) ·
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
      <h3 className="vrm-rt-section">{tr('rr.section')}</h3>
      {!ok ? <p className="vrm-rt-ligne" data-rr-maj="">{tr('rr.majExt')}</p> : null}
      <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="titre">
        <legend className="vrm-rr-libelle">{tr('rr.titre')}</legend>
        <Segmente libelle={tr('rr.titre')} valeur={t.mode} onChange={(m) => poser({ titre: { ...t, mode: m } })}
          options={MODES_TITRE.map((m) => ({ cle: m, libelle: tr(m ? 'rr.titre.' + m : 'rr.titre.inchange'), attrs: { 'data-rr-titre-mode': m || 'inchange' } }))}/>
        {t.mode === 'remplacer' ? <Champ libelle={tr('rr.titre.chercher')} valeur={t.chercher} onChange={(v) => poser({ titre: { ...t, chercher: v } })} attrs={{ 'data-rr-chercher': '', maxLength: 80 }}/> : null}
        {t.mode ? <Champ libelle={tr(t.mode === 'remplacer' ? 'rr.titre.par' : 'rr.titre.texte')} valeur={t.valeur} onChange={(v) => poser({ titre: { ...t, valeur: v } })} attrs={{ 'data-rr-valeur': '', maxLength: 80 }}/> : null}
        {apercu ? <p className="vrm-rr-apercu" data-rr-apercu="">{tr('rr.titre.devient', { t: apercu })}</p> : null}
      </fieldset>
      <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="prix">
        <legend className="vrm-rr-libelle">{tr('rr.prix')}</legend>
        <Segmente libelle={tr('rr.prix')} valeur={PCTS.includes(r.pct) ? r.pct : 0} onChange={(p) => poser({ pct: p })} forme="pilules" options={PCTS.map((p) => ({ cle: p, libelle: p === 0 ? '0 %' : pctTexte(p), attrs: { 'data-rr-pct': String(p) } }))}/>
        {r.pct < 0 ? <p className="vrm-rr-apercu" data-rr-plancher="">{tr('rr.prix.plancher')}</p> : null}
      </fieldset>
      {mode === '' ? (
        <fieldset className="vrm-rr-bloc" disabled={!ok} data-rr-bloc="delai">
          <legend className="vrm-rr-libelle">{tr('rr.delai')}</legend>
          <Segmente libelle={tr('rr.delai')} valeur={DELAIS_MIN.includes(r.delai) ? r.delai : 15} onChange={(d) => poser({ delai: d })} forme="pilules" options={DELAIS_MIN.map((d) => ({ cle: d, libelle: tr('rr.delai.min', { n: d }), attrs: { 'data-rr-delai': String(d) } }))}/>
        </fieldset>) : null}
      <p className="vrm-rt-ligne" data-rr-resume={resume.length ? 'change' : 'intact'}>{resume.length ? resume.join(' · ') : tr('rr.resume.rien')}</p>
    </section>);
}
export default ReglagesRepub;
