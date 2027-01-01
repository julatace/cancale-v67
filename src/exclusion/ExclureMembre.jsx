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
import { Rangee, Feuille, Bouton, Groupe, Attente, Champ, Segmente } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { appelCrm } from '../crm/api.js';

const RE_ID = /^\d{1,20}$/;
const RE_PSEUDO = /^@?[A-Za-z0-9._-]{1,64}$/;   // (28 déc., lot exclus) un pseudo Vinted (la règle : `pseudoVinted`, api/_lib/ebay-crm-regle.js)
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
// (29 déc., revue messages) « Réessayer » : la liste relue (jamais « Pas enregistré » pour une lecture ratée).
export const relireExclus = (h) => Promise.resolve(lireExclus(h, { neuf: true })).then((x) => { if (x) poser(x); });
export function poser(l) { _liste = Promise.resolve(l); for (const f of _ecoute) { try { f(l); } catch (_) {} } try { window.dispatchEvent(new CustomEvent('vrm:exclus-change')); } catch (_) {} }
export function useExclus(headers) {
  const [l, setL] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; Promise.resolve(lireExclus(headers)).then((x) => { if (vivant) setL(x); }); const f = (x) => setL(x); _ecoute.add(f); return () => { vivant = false; _ecoute.delete(f); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return l;
}
// (29 déc., revue messages) un pseudo comme le serveur le range (`pseudoVinted`, api/_lib/ebay-crm-regle.js : sans « @ », minuscules).
export const pseudoNorme = (v) => { const x = String(v == null ? '' : v).trim().replace(/^@+/, ''); return /^[A-Za-z0-9._-]{1,64}$/.test(x) ? x.toLowerCase() : ''; };
// L'entrée qui exclut CE membre sur CE compte (tous ses comptes d'abord), ou null. (29 déc.) Une entrée posée par PSEUDO, pas encore
// reliée à son numéro, compte aussi (le serveur l'applique déjà, `membreVintedExclu`) : l'écran ne la contredit plus.
export function exclusionDe(liste, membre, compte, pseudo = '') {
  if (!Array.isArray(liste)) return null;
  const m = String(membre || ''), c = String(compte || ''), p = pseudoNorme(pseudo);
  const lui = (e) => e && e.site === 'vinted' && (String(e.id) === m || (p && !e.id && pseudoNorme(e.pseudo) === p));
  return liste.find((e) => lui(e) && !e.compte) || liste.find((e) => lui(e) && c && String(e.compte || '') === c) || null;
}

export function ExclureMembre({ membre, compte, nomCompte = '', pseudo = '', headers = () => ({}), direct = false, onFin = null }) {
  // (31 déc., favoris-iphone) `direct` : la question seule, déjà ouverte (glisser une rangée › Exclure) ; `onFin` : elle est refermée.
  const h = hf(headers);
  const l = useExclus(h);
  const [ouverte, poserOuverte] = React.useState(direct);
  const setOuverte = (v) => { poserOuverte(v); if (!v && onFin) setTimeout(onFin, 320); };
  const [envoi, setEnvoi] = React.useState(''), [err, setErr] = React.useState('');
  if (!RE_ID.test(String(membre || ''))) return null;   // un pseudo seul n'exclut personne
  const deja = exclusionDe(l, membre, compte, pseudo);
  const exclure = async (portee) => {
    setEnvoi(portee || 'tous'); setErr('');
    try {
      const j = await appelCrm('crmexclure', { site: 'vinted', id: String(membre), ...(RE_PSEUDO.test(String(pseudo || '')) ? { pseudo: String(pseudo) } : {}), ...(portee ? { portee: String(portee) } : {}), confirme: true }, hf(headers), 'principal', true);
      if (j && Array.isArray(j.exclus)) poser(j.exclus);
      setOuverte(false);
    } catch (_) { setErr(tr('excl.erreur')); }
    setEnvoi('');
  };
  const reintegrer = async () => {
    setErr('');
    try { const j = await appelCrm('crmreintegrer', { site: 'vinted', ...(deja && !deja.id && deja.pseudo ? { pseudo: String(deja.pseudo) } : { id: String(membre) }), ...(deja && deja.compte ? { portee: String(deja.compte) } : {}) }, hf(headers), 'principal', true); if (j && Array.isArray(j.exclus)) poser(j.exclus); }
    catch (_) { setErr(tr('excl.erreur')); }
  };
  return <>
    {direct ? null : deja
      ? <Rangee titre={tr('excl.fait')} sousTitre={deja.compte ? tr('excl.portee.compte', { nom: nomCompte || deja.compte }) : tr('excl.portee.tous')}
          fin={<Bouton variante="teinte" ajuste onClick={reintegrer} attrs={{ 'data-exclu-reintegrer': '' }}>{tr('excl.reintegrer')}</Bouton>} attrs={{ 'data-exclu-membre': String(membre), 'data-exclu-portee': deja.compte ? 'compte' : 'tous' }}/>
      : <Rangee titre={tr('excl.bouton')} fin="chevron" indisponible={l === undefined} onClick={() => setOuverte(true)} attrs={{ 'data-exclure-membre': String(membre) }}/>}
    {err && !direct ? <p className="n-note" role="status" data-exclure-erreur="">{err}</p> : null}
    <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('excl.feuille.titre')} detente="auto" attrs={{ 'data-exclure-feuille': String(membre) }}>
      {err && direct ? <p className="n-note" role="alert" data-exclure-erreur="">{err}</p> : null}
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
  if (l === undefined) return <Groupe><Attente forme="rangees" n={1}/></Groupe>;
  const v = Array.isArray(l) ? l.filter((e) => e && e.site === 'vinted') : null;
  const reintegrer = async (e) => {
    setErr('');
    try { const j = await appelCrm('crmreintegrer', { site: 'vinted', ...(e.id ? { id: String(e.id) } : { pseudo: String(e.pseudo || '') }), ...(e.compte ? { portee: String(e.compte) } : {}) }, hf(headers), 'principal', true); if (j && Array.isArray(j.exclus)) poser(j.exclus); }
    catch (_) { setErr(tr('excl.erreur')); }
  };
  return (<>
    <Groupe attrs={{ 'data-membres-exclus': v ? String(v.length) : 'passu' }}>
      {v === null ? <Rangee titre="—" sousTitre={tr('excl.passu')} fin={<Bouton variante="teinte" ajuste onClick={() => relireExclus(h)} attrs={{ 'data-exclus-relire': '' }}>{tr('fpm.relire')}</Bouton>}/> : !v.length ? <Rangee titre={tr('excl.vide')}/> : v.map((e) => (
        <Rangee key={(e.id || '@' + e.pseudo) + ':' + (e.compte || '')} titre={e.pseudo ? e.pseudo : tr('excl.membre', { id: e.id })} sousTitre={e.compte ? tr('excl.portee.compte', { nom: nomDe(e.compte) }) : tr('excl.portee.tous')}
          fin={<Bouton variante="teinte" ajuste onClick={() => reintegrer(e)} attrs={{ 'data-exclu-reintegrer': '' }}>{tr('excl.reintegrer')}</Bouton>} attrs={{ 'data-membre-exclu': (e.id || '@' + e.pseudo) + ':' + (e.compte || 'tous') }}/>
      ))}
      {err ? <p className="n-note" role="status">{err}</p> : null}
    </Groupe>
    <Pourquoi attrs={{ 'data-membres-exclus-pq': '' }}>{tr('excl.pq')}</Pourquoi>
  </>);
}

// ═══════════════════════════════════════════════════════════════════════════
// (28 déc., lot exclus) « EXCLURE PAR SON PSEUDO » — Messages → Favoris → Messages (les réglages des favoris)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Je veux que l'on puisse exclure des personnes aux favoris, en mettant le pseudo de la personne. » Il tape un
// pseudo (ou colle le lien du profil), choisit « tous mes comptes » ou « ce compte », « Exclure » : la liste se voit
// dessous, « Réintégrer » la retire. La liste est la MÊME que celle des membres exclus (`vrm_crm_exclus`, route `/api/ebay`
// crmexclure / crmreintegrer, une ligne par compte VRM, compare-et-échange) : un exclu ne reçoit ni message ni offre aux
// favoris — à la main, en mode auto, en lot (audit-exclusion-pseudo.cjs). Un pseudo dont le numéro n'est pas encore connu
// est relié à son numéro dès que l'aperçu des favoris le montre (`resoudre`, rendu par le serveur) : le numéro reste.
export function ExclusFavoris({ uid = '', nomCompte = '', nomDe = () => '', resoudre = null, headers = () => ({}) }) {
  const h = hf(headers);
  const l = useExclus(h);
  const [saisie, setSaisie] = React.useState(''), [portee, setPortee] = React.useState('tous'), [envoi, setEnvoi] = React.useState(false), [err, setErr] = React.useState('');
  const faits = React.useRef(new Set());
  const unCompte = RE_ID.test(String(uid || ''));
  // Un pseudo exclu vu dans un favori avec son numéro : le numéro est posé UNE fois (la route complète l'entrée, rien de remplacé).
  React.useEffect(() => {
    if (!Array.isArray(l) || !Array.isArray(resoudre) || !resoudre.length) return;
    for (const r of resoudre) {
      if (!r || !RE_ID.test(String(r.id || '')) || !RE_PSEUDO.test(String(r.pseudo || ''))) continue;
      for (const e of l.filter((x) => x && x.site === 'vinted' && pseudoNorme(x.pseudo) === pseudoNorme(r.pseudo) && !x.id)) {
        const k = r.pseudo + ':' + (e.compte || '');
        if (faits.current.has(k)) continue;
        faits.current.add(k);
        appelCrm('crmexclure', { site: 'vinted', id: String(r.id), pseudo: r.pseudo, ...(e.compte ? { portee: String(e.compte) } : {}), confirme: true }, h, 'principal', true)
          .then((j) => { if (j && Array.isArray(j.exclus)) poser(j.exclus); }).catch(() => { faits.current.delete(k); });
      }
    }
  }, [l, resoudre]); // eslint-disable-line react-hooks/exhaustive-deps
  const brut = saisie.trim();
  const lisible = RE_PSEUDO.test(brut) || /\/member\/\d{1,20}/.test(brut);
  const ajouter = async () => {
    if (!lisible || envoi) { if (brut) setErr(tr('excl.fav.illisible')); return; }
    setEnvoi(true); setErr('');
    try {
      const j = await appelCrm('crmexclure', { site: 'vinted', id: brut, ...(portee === 'compte' && unCompte ? { portee: String(uid) } : {}), confirme: true }, h, 'principal', true);
      if (j && Array.isArray(j.exclus)) poser(j.exclus);
      setSaisie('');
    } catch (_) { setErr(tr('excl.erreur')); }
    setEnvoi(false);
  };
  const retirer = async (e) => {
    setErr('');
    try { const j = await appelCrm('crmreintegrer', { site: 'vinted', ...(e.id ? { id: String(e.id) } : { pseudo: String(e.pseudo || '') }), ...(e.compte ? { portee: String(e.compte) } : {}) }, h, 'principal', true); if (j && Array.isArray(j.exclus)) poser(j.exclus); }
    catch (_) { setErr(tr('excl.erreur')); }
  };
  const v = Array.isArray(l) ? l.filter((e) => e && e.site === 'vinted') : l;
  return (
    <section className="vfm vfx" data-exclus-favoris={Array.isArray(v) ? String(v.length) : v === null ? 'passu' : 'lecture'} aria-label={tr('excl.fav.titre')}>
      <Groupe titre={tr('excl.fav.titre')} attrs={{ 'data-exclus-favoris-groupe': '' }}>
        <form className="vfx-saisie" onSubmit={(ev) => { ev.preventDefault(); ajouter(); }} data-exclus-favoris-form="">
          <Champ libelle={tr('excl.fav.champ')} valeur={saisie} onChange={(x) => { setSaisie(x); if (err) setErr(''); }} placeholder={tr('excl.fav.indice')} attrs={{ 'data-exclus-favoris-champ': '', autoCapitalize: 'none', spellCheck: false, enterKeyHint: 'done', maxLength: 200 }}/>
          {unCompte ? <Segmente forme="pilules" libelle={tr('excl.fav.portee')} valeur={portee} onChange={setPortee}
            options={[{ cle: 'tous', libelle: tr('excl.tous'), attrs: { 'data-exclus-favoris-portee': 'tous' } }, { cle: 'compte', libelle: nomCompte ? tr('excl.portee.compte', { nom: nomCompte }) : tr('excl.ceCompte'), attrs: { 'data-exclus-favoris-portee': 'compte' } }]}/> : null}
          <Bouton variante="teinte" ajuste chargement={envoi} indisponible={!brut} onClick={ajouter} attrs={{ 'data-exclus-favoris-ajouter': '' }}>{tr('excl.fav.ajouter')}</Bouton>
        </form>
        {err ? <p className="n-note" role="status" data-exclus-favoris-erreur="">{err}</p> : null}
        {v === undefined ? <Attente forme="rangees" n={1}/>
          : v === null ? <Rangee titre="—" sousTitre={tr('excl.passu')} fin={<Bouton variante="teinte" ajuste onClick={() => relireExclus(h)} attrs={{ 'data-exclus-relire': '' }}>{tr('fpm.relire')}</Bouton>}/>
          : !v.length ? <Rangee titre={tr('excl.vide')} attrs={{ 'data-exclus-favoris-vide': '' }}/>
          : v.map((e) => (
            <Rangee key={(e.id || '@' + e.pseudo) + ':' + (e.compte || '')} titre={e.pseudo || tr('excl.membre', { id: e.id })}
              sousTitre={(e.compte ? tr('excl.portee.compte', { nom: (e.compte === String(uid) && nomCompte) || nomDe(e.compte) || '—' }) : tr('excl.portee.tous')) + (e.id ? '' : ' · ' + tr('excl.fav.attente'))} sousLignes={2}
              fin={<Bouton variante="teinte" ajuste onClick={() => retirer(e)} attrs={{ 'data-exclus-favoris-retirer': e.id || '@' + e.pseudo }}>{tr('excl.reintegrer')}</Bouton>}
              attrs={{ 'data-exclus-favoris-ligne': (e.id || '@' + e.pseudo) + ':' + (e.compte || 'tous'), 'data-exclus-favoris-numero': e.id ? 'oui' : 'non' }}/>
          ))}
      </Groupe>
      <Pourquoi attrs={{ 'data-exclus-favoris-pq': '' }}>{tr('excl.fav.pq')}</Pourquoi>
    </section>
  );
}
