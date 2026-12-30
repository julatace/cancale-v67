// ── RÉGLAGES → MISE EN LIGNE (15 déc. 2026, lot publier-prepare-robot) ─────────────────────────────────────────────────────
// (22 déc. soir) + « Publier tout seul » par compte et SA marge cible. Trois réglages simples, rangés dans les Réglages (jamais une carte ailleurs) — la règle : src/publier/reglagesPublier.js.
//   · « Brouillon d'abord » (éteint par défaut) ;
//   · SES sites habituels : un interrupteur par compte connu (Vinted, Leboncoin, Vestiaire) ;
//   · SA description type, avec ses cases {marque} {modèle} {taille} {état} {N°} (simple remplacement, aucune IA).
// Composants natifs seulement (Groupe, Rangee, Pourquoi) ; une phrase courte visible, le reste sous « Pourquoi ? ».
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { estPropose } from '../plateformesOuvertesApp.js';
import { ReglageEtatIA } from './ChoixEtatIA.jsx';   // (27 déc.) l'état de l'article : c'est lui qui décide
import { lireReglagesPublier, changerReglagePublier } from './reglagesPublier.js';
import { prDescriptionType } from './pretRobot.js';
import { publierSeulDansOffre } from './publierSeul.js';
import { abonnementPublie } from '../abonnement/etatAbonnement.js';
import { ReglageMarquer } from '../reconnu/Decouverte.jsx';
import { avecRisques } from '../abonnement/risques.jsx';   // (27 déc.) publier tout seul : le risque des plateformes, accepté une fois

const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
// Les cases dans SA langue (src/publier/pretRobot.js `PR_CASES` les lit toutes) — écrites ici, pas dans les textes
// traduits : leurs accolades ne sont pas des variables de traduction.
const FR_CASES = '{marque} {modèle} {taille} {état} {N°}';
const CASES = { fr: FR_CASES, en: '{brand} {model} {size} {condition} {No.} — or ' + FR_CASES, es: '{marca} {modelo} {talla} {estado} {N.º} — o ' + FR_CASES,
  it: '{marca} {modello} {taglia} {condizione} {N.} — o ' + FR_CASES, de: '{Marke} {Modell} {Größe} {Zustand} {Nr.} — oder ' + FR_CASES };
const EXEMPLES = { fr: '{marque} {modèle}, taille {taille}, {état}.', en: '{brand} {model}, size {size}, {condition}.', es: '{marca} {modelo}, talla {talla}, {estado}.',
  it: '{marca} {modello}, taglia {taglia}, {condizione}.', de: '{Marke} {Modell}, Größe {Größe}, {Zustand}.' };
const EXEMPLE = { marque: 'Nike', modele: 'Air Max 90', taille: '42', etat: 'Très bon état', numero: '12' };

// `valeur` : la ligne `vrm_publier_reglages` ; `onChange(ligne)` : SON toucher, écrit par l'écran ; `comptes` : [{ site, uid, login }].
export default function ReglagesPublier({ valeur, onChange, comptes: tousComptes = [], abonnement, entetes = null }) {
  const comptes = tousComptes.filter((c) => estPropose(c.site));   // (27 déc., Julien) seuls les sites proposés
  const R = lireReglagesPublier(valeur);
  const offreSeul = publierSeulDansOffre(abonnement !== undefined ? abonnement : (() => { try { return abonnementPublie(); } catch (_) { return null; } })());
  const [texte, setTexte] = React.useState(R.description.global);
  React.useEffect(() => { setTexte(R.description.global); }, [R.description.global]);
  const poser = (quoi, v) => onChange(changerReglagePublier(valeur, quoi, v));
  const apercu = texte.trim() ? prDescriptionType(texte, EXEMPLE) : '';
  return (
    <div data-publier-reglages="">
      <Groupe titre={tr('pubr.g.mode')}>
        <Rangee titre={tr('pubr.brouillon')} sousTitre={tr('pubr.brouillonSous')}
          interrupteur={{ actif: R.brouillon, onChange: (v) => poser('brouillon', !!v), libelle: tr('pubr.brouillon'), attrs: { 'data-pubr-brouillon': R.brouillon ? '1' : '0' } }}/>
        <Pourquoi>{tr('pubr.brouillonPq')}</Pourquoi>
      </Groupe>
      {/* (27 déc.) La marque invisible : l'interrupteur et « Comment ça marche », toujours retrouvables ici. */}
      <ReglageMarquer/>
      {/* (30 déc., creation-parfaite) « Mon style » : SES exemples de titres et de descriptions (src/monStyle/MonStyle.jsx). */}
      <Groupe attrs={{ 'data-pubr-mon-style': '' }}>
        <Rangee titre={tr('mst.titre')} sousTitre={tr('mst.reglage')} fin="chevron" onClick={() => { try { window.dispatchEvent(new Event('vrm:mon-style')); } catch (_) {} }} attrs={{ 'data-ms-reglage': '' }}/>
      </Groupe>
      <Groupe titre={tr('etatia.titre')} attrs={{ 'data-pubr-etat-groupe': '' }}>
        <ReglageEtatIA/>
        <Pourquoi>{tr('etatia.pq')}</Pourquoi>
      </Groupe>
      {/* (22 déc. soir, décision de Julien) « Publier tout seul » PAR COMPTE, éteint par défaut, à partir de 20 € (porte de plan). */}
      <Groupe titre={tr('pubr.g.seul')} attrs={{ 'data-pubr-seul-groupe': '', 'data-pubr-seul-offre': offreSeul.ok ? 'ok' : offreSeul.raison }}>
        {comptes.length ? comptes.map((c) => {
          const on = offreSeul.ok && R.seul.includes(c.site + ':' + c.uid);
          return <Rangee key={'seul:' + c.site + ':' + c.uid} titre={c.login || c.uid} sousTitre={offreSeul.ok ? (NOMS[c.site] || c.site) : tr('pubr.seulOffre')} indisponible={!offreSeul.ok}
            interrupteur={offreSeul.ok ? { actif: on, onChange: async (v) => { if (v && typeof entetes === 'function' && !await avecRisques(entetes)) return; poser('seul', { site: c.site, compte: String(c.uid), actif: !!v }); }, libelle: tr('pubr.seulLib', { compte: c.login || c.uid }), attrs: { 'data-pubr-seul': c.site + ':' + c.uid, 'data-pubr-seul-actif': on ? '1' : '0' } } : undefined}
            attrs={offreSeul.ok ? undefined : { 'data-pubr-seul-ferme': c.site + ':' + c.uid }}/>;
        }) : <Rangee titre={tr('pubr.aucunCompte')} indisponible/>}
        <Rangee titre={tr('pubr.marge')} sousTitre={tr('pubr.margeSous', { x: String(R.marge).replace('.', ',') })} sousLignes={2}
          fin={<span className="pubr-marge">
            <button type="button" className="sb-rond" aria-label={tr('pubr.margeMoins')} disabled={R.marge <= 1.1} onClick={() => poser('marge', Math.max(1.1, Math.round((R.marge - 0.1) * 10) / 10))} data-pubr-marge-moins="">−</button>
            <b data-pubr-marge={String(R.marge)}>×{String(R.marge).replace('.', ',')}</b>
            <button type="button" className="sb-rond" aria-label={tr('pubr.margePlus')} disabled={R.marge >= 4} onClick={() => poser('marge', Math.min(4, Math.round((R.marge + 0.1) * 10) / 10))} data-pubr-marge-plus="">+</button>
          </span>}/>
        {/* (23 déc., article-pilote — Julien) « Valider le prix » : allumé par défaut ; éteint, le prix proposé SÛR est posé seul (jamais sous le plancher). */}
        <Rangee titre={tr('pubr.validerPrix')} sousTitre={tr('pubr.validerPrixSous')}
          interrupteur={{ actif: R.validerPrix, onChange: (v) => poser('validerPrix', !!v), libelle: tr('pubr.validerPrix'), attrs: { 'data-pubr-valider-prix': R.validerPrix ? '1' : '0' } }}/>
        <Pourquoi>{tr('pubr.seulPq') + ' ' + tr('pubr.validerPrixPq')}</Pourquoi>
      </Groupe>
      <Groupe titre={tr('pubr.g.sites')}>
        {comptes.length ? comptes.map((c) => {
          const on = (R.sites[c.site] || []).includes(String(c.uid));
          return <Rangee key={c.site + ':' + c.uid} titre={c.login || c.uid} sousTitre={NOMS[c.site] || c.site}
            interrupteur={{ actif: on, onChange: (v) => poser('site', { site: c.site, compte: String(c.uid), coche: !!v }), libelle: tr('pubr.siteLib', { compte: c.login || c.uid, site: NOMS[c.site] || c.site }), attrs: { 'data-pubr-site': c.site + ':' + c.uid, 'data-pubr-on': on ? '1' : '0' } }}/>;
        }) : <Rangee titre={tr('pubr.aucunCompte')} indisponible attrs={{ 'data-pubr-aucun': '' }}/>}
        <Pourquoi>{tr('pubr.sitesPq')}</Pourquoi>
      </Groupe>
      <Groupe titre={tr('pubr.g.description')}>
        <label className="n-champ">
          <textarea aria-label={tr('pubr.descLib')} style={{ width: '100%', boxSizing: 'border-box', minHeight: 120, padding: '10px 12px', resize: 'vertical', borderRadius: 'var(--n-r-bouton)', border: 0, background: 'var(--n-carte-2)', color: 'var(--n-encre)', font: 'var(--n-t-corps)', lineHeight: 1.45 }} rows={5} maxLength={5000}
            value={texte} placeholder={tr('pubr.descPh', { exemple: EXEMPLES[langueCourante()] || EXEMPLES.fr })} onChange={(e) => setTexte(e.target.value)}
            onBlur={() => { if (texte !== R.description.global) poser('description', texte); }} data-pubr-description=""/>
        </label>
        {apercu ? <Rangee titre={tr('pubr.apercu')} sousTitre={apercu} sousLignes={2} attrs={{ 'data-pubr-apercu': '' }}/> : null}
        <Pourquoi>{tr('pubr.descPq', { cases: CASES[langueCourante()] || FR_CASES, vide: '« {taille} »' })}</Pourquoi>
      </Groupe>
    </div>
  );
}
