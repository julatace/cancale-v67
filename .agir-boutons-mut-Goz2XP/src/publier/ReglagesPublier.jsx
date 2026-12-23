// ── RÉGLAGES → MISE EN LIGNE (15 déc. 2026, lot publier-prepare-robot) ─────────────────────────────────────────────────────
// Trois réglages simples, rangés dans les Réglages (jamais une carte ailleurs) — la règle : src/publier/reglagesPublier.js.
//   · « Brouillon d'abord » (éteint par défaut) ;
//   · SES sites habituels : un interrupteur par compte connu (Vinted, Leboncoin, Vestiaire) ;
//   · SA description type, avec ses cases {marque} {modèle} {taille} {état} {N°} (simple remplacement, aucune IA).
// Composants natifs seulement (Groupe, Rangee, Pourquoi) ; une phrase courte visible, le reste sous « Pourquoi ? ».
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { lireReglagesPublier, changerReglagePublier } from './reglagesPublier.js';
import { prDescriptionType } from './pretRobot.js';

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
export default function ReglagesPublier({ valeur, onChange, comptes = [] }) {
  const R = lireReglagesPublier(valeur);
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
