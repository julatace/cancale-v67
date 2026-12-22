// ════════════════════════════════════════════════════════════════════════════
//  LA QUESTION À UNE SEMAINE — ce qui se dessine (22 déc. 2026, lot finitions-22dec)
//  La règle (quand demander, une seule fois, « Plus tard » une fois, « Non merci » jamais, l'isolement) :
//  api/_lib/question-semaine.js — ici, AUCUNE décision : rien ne s'affiche tant que le serveur n'a pas dit « demander »
//  (pas su ⇒ rien).
//    · QuestionSemaine         la carte d'Aujourd'hui : deux champs courts, facultatifs, « Envoyer » ; « Plus tard »
//                              (une fois), puis « Non merci ».
//    · QuestionSemaineProprio  l'Administration (propriétaire seul) : le compteur et la liste — jamais un identifiant.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, BoutonIcone, Glyphe } from '../natif/index.js';
import '../avisClients/avis-clients.css';   // les mêmes cartes que « Tu recommanderais VRM ? » (on étend, on n'empile pas)

export const TEXTE_MAX = 280;   // le même plafond que le serveur (api/_lib/question-semaine.js)
async function appel(enTete, methode, corps, query = '') {
  try {
    const r = await fetch('/api/compte?mode=question' + query, { method: methode, cache: 'no-store', headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(enTete ? enTete() : {}) }, body: corps ? JSON.stringify(corps) : undefined });
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? { http: r.status, ...j } : { http: r.status, ok: false };
  } catch (_) { return { http: 0, ok: false }; }
}
// Une lecture par ouverture de l'app.
let memo = null;
function lire(enTete) { if (!memo) memo = appel(enTete, 'GET').then((j) => { if (!j || !j.ok) memo = null; return j && j.ok ? j : null; }); return memo; }
const oublier = () => { memo = null; };

export function QuestionSemaine({ enTete, toast = null }) {
  useLangue();
  const [etat, setEtat] = React.useState(undefined);
  const [aide, setAide] = React.useState('');
  const [gene, setGene] = React.useState('');
  const [envoi, setEnvoi] = React.useState(false);
  const [merci, setMerci] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { let vivant = true; lire(enTete).then((j) => { if (vivant) setEtat(j); }); return () => { vivant = false; }; }, [enTete]);
  React.useEffect(() => { if (!merci) return undefined; const t = setTimeout(() => setEtat(null), 3500); return () => clearTimeout(t); }, [merci]);
  if (merci) return <Groupe attrs={{ 'data-qs': 'merci' }}><Rangee icone={<span className="vrm-qs-merci" aria-hidden="true"><Glyphe nom="check" taille={20}/></span>} titre={tr('qs.merci')} attrs={{ role: 'status' }}/></Groupe>;
  if (!etat || etat.demander !== true) return null;
  const poster = async (corps) => {
    setEnvoi(true); setMsg('');
    const j = await appel(enTete, 'POST', corps);
    setEnvoi(false);
    if (j && j.ok) { oublier(); return true; }
    setMsg(tr('qs.erreur'));
    return false;
  };
  const vide = !aide.trim() && !gene.trim();
  const envoyer = async () => { if (vide) return; if (await poster({ action: 'repondre', aide, gene })) setMerci(true); };
  const fermer = async () => {
    const action = etat.plusTardPossible ? 'plus-tard' : 'non-merci';
    if (await poster({ action })) { setEtat(null); if (toast) toast(tr(etat.plusTardPossible ? 'qs.plusTard.fait' : 'qs.nonMerci.fait')); }
  };
  const nonMerci = async () => { if (await poster({ action: 'non-merci' })) { setEtat(null); if (toast) toast(tr('qs.nonMerci.fait')); } };
  return (
    <Groupe titre={tr('qs.titre')} attrs={{ 'data-qs': 'question', 'data-qs-plus-tard': etat.plusTardPossible ? '1' : '0' }}
      action={<BoutonIcone libelle={tr(etat.plusTardPossible ? 'qs.plusTard' : 'qs.nonMerci')} icone={<Glyphe nom="close" taille={16}/>} onClick={fermer} attrs={{ 'data-qs-fermer': etat.plusTardPossible ? 'plus-tard' : 'non-merci' }}/>}>
      <div className="vrm-qs">
        <label className="vrm-qs-champ"><span className="vrm-qs-lib">{tr('qs.aide')}</span>
          <textarea value={aide} maxLength={TEXTE_MAX} rows={2} placeholder={tr('qs.facultatif')} onChange={(e) => setAide(e.target.value)} data-qs-aide=""/></label>
        <label className="vrm-qs-champ"><span className="vrm-qs-lib">{tr('qs.gene')}</span>
          <textarea value={gene} maxLength={TEXTE_MAX} rows={2} placeholder={tr('qs.facultatif')} onChange={(e) => setGene(e.target.value)} data-qs-gene=""/></label>
        {msg ? <p className="vrm-qs-msg" role="alert">{msg}</p> : null}
        <div className="vrm-qs-gestes">
          <Bouton variante="teinte" large chargement={envoi} indisponible={vide} raison={vide ? tr('qs.vide') : ''} icone={<Glyphe nom="check" taille={16}/>} onClick={envoyer} attrs={{ 'data-qs-envoyer': '' }}>{tr('qs.envoyer')}</Bouton>
          {etat.plusTardPossible ? <Bouton variante="texte" onClick={nonMerci} attrs={{ 'data-qs-non-merci': '' }}>{tr('qs.nonMerci')}</Bouton> : null}
        </div>
      </div>
    </Groupe>
  );
}

// ── L'ADMINISTRATION (propriétaire seul : le serveur refuse tout autre compte) ──
export function QuestionSemaineProprio({ enTete }) {
  useLangue();
  const [l, setL] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; appel(enTete, 'GET', null, '&vue=tous').then((j) => { if (vivant) setL(j && j.ok && Array.isArray(j.reponses) ? j : null); }); return () => { vivant = false; }; }, [enTete]);
  if (l === undefined) return <p className="vrm-qs-vide">{tr('qs.proprio.lecture')}</p>;
  if (l === null) return <p className="vrm-qs-vide" data-qs-proprio="pas-su">{tr('qs.proprio.pasSu')}</p>;
  const c = l.compteur || {};
  const n = (x) => (Number.isFinite(x) ? String(x) : '—');
  return (
    <div className="vrm-qs-proprio" data-qs-proprio={String(l.reponses.length)}>
      <Groupe titre={tr('qs.proprio.compteur')}>
        <Rangee titre={tr('qs.proprio.reponses')} valeur={n(c.reponses)} valeurForte attrs={{ 'data-qs-n': 'reponses' }}/>
        <Rangee titre={tr('qs.proprio.aideN')} valeur={n(c.aide)} attrs={{ 'data-qs-n': 'aide' }}/>
        <Rangee titre={tr('qs.proprio.geneN')} valeur={n(c.gene)} attrs={{ 'data-qs-n': 'gene' }}/>
        <Rangee titre={tr('qs.proprio.refus')} valeur={n(c.refus)} attrs={{ 'data-qs-n': 'refus' }}/>
        <Rangee titre={tr('qs.proprio.plusTard')} valeur={n(c.plusTard)} attrs={{ 'data-qs-n': 'plus-tard' }}/>
      </Groupe>
      {!l.reponses.length ? <p className="vrm-qs-vide" data-qs-proprio-liste="0">{tr('qs.proprio.aucune')}</p> : (
        <Groupe titre={tr('qs.proprio.liste')}>
          {l.reponses.map((r, i) => (
            <div key={i} className="vrm-qs-reponse" data-qs-ligne={String(i + 1)}>
              <span className="vrm-qs-date">{r.at ? dateLoc(r.at, { day: 'numeric', month: 'short' }) : '—'}</span>
              {r.aide ? <p className="vrm-qs-txt"><b>{tr('qs.proprio.aideCourt')}</b> {r.aide}</p> : null}
              {r.gene ? <p className="vrm-qs-txt"><b>{tr('qs.proprio.geneCourt')}</b> {r.gene}</p> : null}
            </div>
          ))}
        </Groupe>
      )}
    </div>
  );
}
