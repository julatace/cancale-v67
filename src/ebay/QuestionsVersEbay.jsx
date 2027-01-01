// ── CE QUE LA PUBLICATION AUTOMATIQUE DEMANDE (1er janv. 2027, v22-vers-ebay) — eBay › Automatismes ─────────────────────────
// UNE question par catégorie Vinted (ou par caractéristique obligatoire d'eBay) : SA réponse est retenue et tous les articles qui
// l'attendent partent au passage suivant (api/_lib/ebay-vinted-auto.js). Avant, ces questions étaient notées sans qu'aucun écran les montre.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import ChoixCategorieEbay from './ChoixCategorieEbay.jsx';
import { retenirAspectsEbay } from './versEbayApp.js';
import { lireAspectsEbay } from '../publier/arbresLecture.js';

const fleche = (s) => String(s || '').replace(/\s*[>›]\s*/g, ' › ');

// La feuille d'une catégorie : celle d'une question, ou celle d'une annonce partie dans « la plus proche ».
export function FeuilleCategorieVersEbay({ M, catalogId, chemin = '', titre = '', depart = null, pied, onFermer, onRetenu }) {
  const [v, setV] = React.useState(depart);
  const [rate, setRate] = React.useState(false);
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('cve.q.categorie')} attrs={{ 'data-cve-feuille': 'categorie' }}>
      <div className="cve-feuille">
        <ChoixCategorieEbay M={M} catalogId={catalogId} chemin={chemin} titre={titre} valeur={v}
          onChoisir={(c, retenu) => { setV(c); if (c.aVerifier) return; if (retenu) onRetenu(); else setRate(true); }}/>
        {rate ? <p className="cve-note" role="alert" data-cve-rate="">{tr('cve.q.pasEcrit')}</p> : null}
        <p className="cve-note">{pied || tr('cve.q.pied')}</p>
      </div>
    </Feuille>
  );
}

function FeuilleAspects({ M, q, onFermer, onRetenu }) {
  const [l, setL] = React.useState(undefined);            // undefined en cours · null pas su · les caractéristiques
  const [rep, setRep] = React.useState({});
  const [rate, setRate] = React.useState(false);
  const [tic, setTic] = React.useState(0);
  const idE = q.ebay ? q.ebay.id : '';
  React.useEffect(() => { let vivant = true; setL(undefined); lireAspectsEbay(M, idE).then((a) => { if (vivant) setL(a); }, () => { if (vivant) setL(null); }); return () => { vivant = false; }; }, [idE, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const de = (nom) => (Array.isArray(l) ? l.find((a) => a && a.nom === nom) : null) || {};
  const pret = q.manquants.every((n) => String(rep[n] || '').trim());
  const enregistrer = () => {
    const ok = retenirAspectsEbay(M, { categorie: idE, reponses: q.manquants.map((nom) => ({ nom, valeur: String(rep[nom]).trim(), cle: q.cles[nom] || '' })), vintedId: q.vinted });
    if (ok) onRetenu(); else setRate(true);
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('cve.q.aspect', { liste: q.manquants.join(', ') })} attrs={{ 'data-cve-feuille': 'aspect' }}
      pied={<Bouton variante="plein" indisponible={!pret} raison={pret ? '' : tr('cve.q.choisir')} onClick={enregistrer} attrs={{ 'data-cve-enregistrer': '' }}>{tr('cve.q.enregistrer')}</Bouton>}>
      <div className="cve-feuille">
        {q.titre ? <p className="cve-note">{q.titre}{q.ebay && q.ebay.nom ? ' · ' + q.ebay.nom : ''}</p> : null}
        {l === undefined ? <p className="cve-note" aria-busy="true" role="status">{tr('cve.lecture')}</p> : null}
        {l === null ? <div className="cve-dit" role="status"><span>{tr('cve.q.listePasLue')}</span><button type="button" className="cve-lien" onClick={() => setTic((n) => n + 1)} data-cve-reessayer="">{tr('cve.reessayer')}</button></div> : null}
        {Array.isArray(l) ? q.manquants.map((nom) => { const a = de(nom), vals = Array.isArray(a.valeurs) ? a.valeurs : [], id = 'cve-' + nom.replace(/[^\w]/g, ''); return (
          <label key={nom} className="cve-champ" htmlFor={id}><span>{nom}</span>
            {a.mode === 'SELECTION_ONLY' || vals.length
              ? <select id={id} value={rep[nom] || ''} onChange={(e) => setRep((r) => ({ ...r, [nom]: e.target.value }))} data-cve-aspect={nom}><option value="">{tr('cve.q.choisir')}</option>{vals.slice(0, 400).map((v) => <option key={v} value={v}>{v}</option>)}</select>
              : <input id={id} value={rep[nom] || ''} maxLength={65} onChange={(e) => setRep((r) => ({ ...r, [nom]: e.target.value }))} autoComplete="off" data-cve-aspect={nom}/>}
          </label>); }) : null}
        {rate ? <p className="cve-note" role="alert" data-cve-rate="">{tr('cve.q.pasEcrit')}</p> : null}
      </div>
    </Feuille>
  );
}

export default function QuestionsVersEbay({ M, questions = [] }) {
  const [ouverte, setOuverte] = React.useState(null);
  const [faites, setFaites] = React.useState(() => new Set());
  const [dit, setDit] = React.useState(false);
  const l = (Array.isArray(questions) ? questions : []).filter((q) => q && !faites.has(q.vinted + q.champ) && (q.champ !== 'aspect' || (q.ebay && q.manquants.length)));
  const retenu = () => { const q = ouverte; setFaites((s) => new Set(s).add(q.vinted + q.champ)); setOuverte(null); setDit(true); };
  if (!l.length && !dit) return null;
  return (<>
    {l.length ? (
      <Groupe titre={tr('cve.q.titre', { n: String(l.length) })} attrs={{ 'data-eauto-groupe': 'questions', 'data-cve-questions': String(l.length) }}>
        {l.slice(0, 20).map((q) => (
          <Rangee key={q.vinted + q.champ} titre={q.champ === 'categorie' ? tr('cve.q.categorie') : tr('cve.q.aspect', { liste: q.manquants.join(', ') })} lignes={2} ton="ambre"
            sousTitre={[q.champ === 'categorie' ? fleche(q.chemin) || q.titre : (q.ebay && q.ebay.nom) || q.titre, q.n > 1 ? tr('cve.q.articles', { n: String(q.n) }) : tr('cve.q.article', { num: q.num })].filter(Boolean).join(' · ')} sousLignes={3}
            fin="chevron" onClick={() => { setDit(false); setOuverte(q); }} attrs={{ 'data-cve-question': q.champ, 'data-cve-question-num': q.num }}/>))}
      </Groupe>) : null}
    {dit ? <p className="eauto-message" role="status" data-cve-fait="">{tr('cve.q.fait')}</p> : null}
    {ouverte && ouverte.champ === 'categorie' ? <FeuilleCategorieVersEbay M={M} catalogId={ouverte.catalogId} chemin={ouverte.chemin} titre={ouverte.titre} onFermer={() => setOuverte(null)} onRetenu={retenu}/> : null}
    {ouverte && ouverte.champ === 'aspect' ? <FeuilleAspects M={M} q={ouverte} onFermer={() => setOuverte(null)} onRetenu={retenu}/> : null}
  </>);
}
