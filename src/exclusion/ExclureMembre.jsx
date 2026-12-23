// ═══════════════════════════════════════════════════════════════════════════
// « EXCLURE CE MEMBRE » (23 déc., ext. 5.779 `exclumembre`, idée 4 validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Sur SON toucher (depuis une conversation — offres comprises — ou un favori), un membre Vinted, reconnu par son NUMÉRO
// de membre (`opposite_user.id`, jamais le pseudo), ne reçoit plus : message aux favoris, offre ou contre-offre
// automatique, relance, réponse automatique, message d'après-vente automatique. SON choix : sur tous ses comptes, ou sur
// CE compte seulement. Réversible (« Réintégrer », ici ou dans Réglages). La liste vit dans `vrm_crm_exclus` (route
// `/api/ebay` actions crmexclure / crmreintegrer, la même liste que les exclus du CRM) ; chaque file et chaque moteur de
// l'extension la relit avant d'agir (`membreExclu`, audit-exclusion-membre.cjs).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Rangee, Feuille, Bouton, Groupe, Attente } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { appelCrm } from '../crm/api.js';

const RE_ID = /^\d{1,20}$/;
const hf = (h) => (typeof h === 'function' ? h : () => h || {});   // appelerEbay appelle `headers()`
// Les membres exclus, lus une fois par page (et relus après un geste) ; null = pas su.
let _liste = null;
const _ecoute = new Set();
export function lireExclus(headers, { neuf = false } = {}) {
  if (!neuf && _liste) return _liste;
  _liste = appelCrm('crmexclus', {}, headers, 'principal').then((j) => (j && Array.isArray(j.exclus) ? j.exclus : null)).catch(() => null)
    .then((l) => { if (l === null) _liste = null; return l; });
  return _liste;
}
function poser(l) { _liste = Promise.resolve(l); for (const f of _ecoute) { try { f(l); } catch (_) {} } }
function useExclus(headers) {
  const [l, setL] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; Promise.resolve(lireExclus(headers)).then((x) => { if (vivant) setL(x); }); const f = (x) => setL(x); _ecoute.add(f); return () => { vivant = false; _ecoute.delete(f); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return l;
}
// L'entrée qui exclut CE membre sur CE compte (tous ses comptes d'abord), ou null.
export function exclusionDe(liste, membre, compte) {
  if (!Array.isArray(liste)) return null;
  const m = String(membre || ''), c = String(compte || '');
  return liste.find((e) => e && e.site === 'vinted' && String(e.id) === m && !e.compte) || liste.find((e) => e && e.site === 'vinted' && String(e.id) === m && c && String(e.compte || '') === c) || null;
}

export function ExclureMembre({ membre, compte, nomCompte = '', headers = () => ({}) }) {
  const h = hf(headers);
  const l = useExclus(h);
  const [ouverte, setOuverte] = React.useState(false), [envoi, setEnvoi] = React.useState(''), [err, setErr] = React.useState('');
  if (!RE_ID.test(String(membre || ''))) return null;   // un pseudo seul n'exclut personne
  const deja = exclusionDe(l, membre, compte);
  const exclure = async (portee) => {
    setEnvoi(portee || 'tous'); setErr('');
    try {
      const j = await appelCrm('crmexclure', { site: 'vinted', id: String(membre), ...(portee ? { portee: String(portee) } : {}), confirme: true }, hf(headers), 'principal', true);
      if (j && Array.isArray(j.exclus)) poser(j.exclus);
      setOuverte(false);
    } catch (_) { setErr(tr('excl.erreur')); }
    setEnvoi('');
  };
  const reintegrer = async () => {
    setErr('');
    try { const j = await appelCrm('crmreintegrer', { site: 'vinted', id: String(membre), ...(deja && deja.compte ? { portee: String(deja.compte) } : {}) }, hf(headers), 'principal', true); if (j && Array.isArray(j.exclus)) poser(j.exclus); }
    catch (_) { setErr(tr('excl.erreur')); }
  };
  return <>
    {deja
      ? <Rangee titre={tr('excl.fait')} sousTitre={deja.compte ? tr('excl.portee.compte', { nom: nomCompte || deja.compte }) : tr('excl.portee.tous')}
          actions={[{ cle: 'reintegrer', libelle: tr('excl.reintegrer'), ton: 'neutre', onClick: reintegrer, franc: true }]} attrs={{ 'data-exclu-membre': String(membre), 'data-exclu-portee': deja.compte ? 'compte' : 'tous' }}/>
      : <Rangee titre={tr('excl.bouton')} fin="chevron" indisponible={l === undefined} onClick={() => setOuverte(true)} attrs={{ 'data-exclure-membre': String(membre) }}/>}
    {err ? <p className="n-note" role="status" data-exclure-erreur="">{err}</p> : null}
    <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('excl.feuille.titre')} detente="auto" attrs={{ 'data-exclure-feuille': String(membre) }}>
      <p className="n-note">{tr('excl.feuille.texte')}</p>
      <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        <Bouton variante="plein" large chargement={envoi === 'tous'} onClick={() => exclure('')} attrs={{ 'data-exclure-portee': 'tous' }}>{tr('excl.tous')}</Bouton>
        {RE_ID.test(String(compte || '')) ? <Bouton large chargement={envoi === String(compte)} onClick={() => exclure(String(compte))} attrs={{ 'data-exclure-portee': 'compte' }}>{tr('excl.ceCompte')}</Bouton> : null}
      </div>
      <Pourquoi>{tr('excl.pq')}</Pourquoi>
    </Feuille>
  </>;
}

// La liste visible dans Réglages : les membres Vinted exclus, leur portée, « Réintégrer ».
export function MembresExclus({ headers = () => ({}), nomDe = (c) => c }) {
  const h = hf(headers);
  const l = useExclus(h);
  const [err, setErr] = React.useState('');
  if (l === undefined) return <Groupe titre={tr('excl.titre')}><Attente forme="rangees" n={1}/></Groupe>;
  const v = Array.isArray(l) ? l.filter((e) => e && e.site === 'vinted') : null;
  const reintegrer = async (e) => {
    setErr('');
    try { const j = await appelCrm('crmreintegrer', { site: 'vinted', id: String(e.id), ...(e.compte ? { portee: String(e.compte) } : {}) }, hf(headers), 'principal', true); if (j && Array.isArray(j.exclus)) poser(j.exclus); }
    catch (_) { setErr(tr('excl.erreur')); }
  };
  return (<>
    <Groupe titre={tr('excl.titre')} attrs={{ 'data-membres-exclus': v ? String(v.length) : 'passu' }}>
      {v === null ? <Rangee titre="—" sousTitre={tr('excl.erreur')}/> : !v.length ? <Rangee titre={tr('excl.vide')}/> : v.map((e) => (
        <Rangee key={e.id + ':' + (e.compte || '')} titre={tr('excl.membre', { id: e.id })} sousTitre={e.compte ? tr('excl.portee.compte', { nom: nomDe(e.compte) }) : tr('excl.portee.tous')}
          actions={[{ cle: 'reintegrer', libelle: tr('excl.reintegrer'), ton: 'neutre', onClick: () => reintegrer(e), franc: true }]} attrs={{ 'data-membre-exclu': e.id + ':' + (e.compte || 'tous') }}/>
      ))}
      {err ? <p className="n-note" role="status">{err}</p> : null}
    </Groupe>
    <Pourquoi attrs={{ 'data-membres-exclus-pq': '' }}>{tr('excl.pq')}</Pourquoi>
  </>);
}
