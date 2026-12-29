// ═══════════════════════════════════════════════════════════════════════════
// « RENONCER AU CONTRAT ICI » (26 déc. 2026) — art. L221-21 et D221-5 du code de la consommation
// ═══════════════════════════════════════════════════════════════════════════
// Une ligne sobre sous « Résilier », pendant les 14 jours seulement. Deux étapes : la déclaration (nom, contrat, adresse de
// l'accusé), puis « Confirmer la rétractation ». Ce n'est PAS un remboursement libre : les jours utilisés restent dus, le montant
// des jours restants est montré, et c'est Julien qui le rend (Administration → Demandes). Règle : api/_lib/retractation.js.
import React from 'react';
import { tr, date as dateLangue, langueCourante } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Champ, Attente } from '../natif/index.js';
import { ROUTE_RETRACTATION, etapeRetractation, peutContinuer } from './retractationVue.js';

const jour = (iso) => (iso ? dateLangue(iso.length === 10 ? iso + 'T12:00:00Z' : iso, { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const heure = (iso) => (iso ? dateLangue(iso, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const euros = (c) => { try { return new Intl.NumberFormat(langueCourante(), { style: 'currency', currency: 'EUR' }).format(c / 100); } catch (_) { return (c / 100).toFixed(2) + ' €'; } };

export default function Retractation({ limite, entetes, onFait }) {
  const [ouverte, setOuverte] = React.useState(false);
  const [r, setR] = React.useState(undefined), [nom, setNom] = React.useState(''), [perso, setPerso] = React.useState(false);
  const [confirme, setConfirme] = React.useState(false), [occupe, setOccupe] = React.useState(false), [msg, setMsg] = React.useState('');
  const appeler = async (corps) => {
    const rep = await fetch(ROUTE_RETRACTATION, { method: corps ? 'POST' : 'GET', headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...entetes() }, cache: 'no-store', ...(corps ? { body: JSON.stringify(corps) } : {}) });
    return rep.json();
  };
  const ouvrir = () => { setOuverte(true); setConfirme(false); setMsg(''); setR(undefined); appeler().then(setR).catch(() => setR(null)); };
  const confirmer = async () => {
    if (occupe) return; setOccupe(true); setMsg('');
    try { const j = await appeler({ action: 'confirmer', nom: nom.trim(), consommateur: true }); if (j && j.ok) { setR(j); } else setMsg((j && j.message) || tr(j && j.raison === 'fini' ? 'retr.fini' : 'retr.erreur')); }
    catch (_) { setMsg(tr('retr.erreur')); }
    setOccupe(false);
  };
  const e = etapeRetractation(r, confirme), c = r && (r.demande ? r.demande.calcul : r.calcul);
  const montants = c ? (<>
    <Rangee titre={tr('retr.paye')} valeur={euros(c.paye)}/>
    <Rangee titre={tr('retr.utilises')} sousTitre={tr('retr.jours', { n: c.utilises, t: c.jours })} valeur={euros(c.paye - c.rendre)}/>
    <Rangee titre={tr('retr.rendre')} sousTitre={tr('retr.jours', { n: c.restants, t: c.jours })} valeur={euros(c.rendre)} attrs={{ 'data-retr-rendre': c.rendre }}/>
  </>) : <Rangee titre={tr('retr.rendre')} sousTitre={tr('retr.montantPasSu')} attrs={{ 'data-retr-rendre': 'pas-su' }}/>;
  return (<>
    <Groupe titre={tr('retr.titre')} attrs={{ 'data-groupe-retractation': '' }}>
      <Rangee titre={tr('retr.ligne')} sousTitre={tr('retr.detail', { date: jour(limite) })} fin="chevron" onClick={ouvrir} attrs={{ 'data-rangee-retractation': '' }}/>
    </Groupe>
    <Feuille ouverte={ouverte} onFermer={() => { setOuverte(false); if (r && r.demande && onFait) onFait(); }} titre={tr('retr.titre')} detente="auto" attrs={{ 'data-retr-etape': e }}>
      {e === 'lecture' ? <Attente/> : null}
      {/* (29 déc., revue compte) « non » dit SA raison (arrêté, essai, rien payé ; « délai passé » pour `fini` seulement) ; la panne se réessaie. */}
      {e === 'panne' || e === 'non' ? <p role="alert" style={{ margin: '12px 16px' }}>{tr(e === 'non' ? ({ arrete: 'retr.non.arrete', essai: 'retr.non.essai', jamais: 'retr.non.jamais' }[r && r.raison] || 'retr.fini') : 'retr.erreur')}</p> : null}
      {e === 'panne' ? <div style={{ padding: '0 16px 16px' }}><Bouton variante="teinte" large onClick={ouvrir} attrs={{ 'data-retr-reessayer': '' }}>{tr('retr.reessayer')}</Bouton></div> : null}
      {e === 'demande' ? (<>
        <Groupe titre={tr('retr.intro', { n: 14 })}>
          <Rangee titre={tr('retr.contrat')} valeur={'VRM' + (r.offre ? ' ' + tr('offres.nom.' + r.offre) : '')}/>
          <Rangee titre={tr('retr.souscrit')} valeur={jour(r.souscrit)}/>
          <Rangee titre={tr('retr.accuse')} sousTitre={r.email || '—'}/>
        </Groupe>
        <div style={{ padding: '0 16px' }}><Champ libelle={tr('retr.nom')} valeur={nom} onChange={setNom} attrs={{ autoComplete: 'name', 'data-retr-nom': '' }}/></div>
        <label style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 44, padding: '10px 16px' }}>
          <input type="checkbox" checked={perso} onChange={(ev) => setPerso(ev.target.checked)} data-retr-perso="" style={{ width: 20, height: 20, flex: 'none' }}/>
          <span>{tr('retr.particulier')}<small style={{ display: 'block', opacity: 0.7 }}>{tr('retr.particulier.d')}</small></span>
        </label>
        <details style={{ padding: '0 16px 8px' }}><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('retr.conditions')}</summary><p style={{ margin: '4px 0' }}>{tr('retr.pro')}</p><a href="/legal/cgv.html#retractation" target="_blank" rel="noreferrer">{tr('retr.conditions')}</a></details>
        <div style={{ padding: '8px 16px 16px' }}><Bouton variante="plein" large indisponible={!peutContinuer(nom, perso)} onClick={() => { if (peutContinuer(nom, perso)) setConfirme(true); }} attrs={{ 'data-retr-suite': '' }}>{tr('retr.suite')}</Bouton></div>
      </>) : null}
      {e === 'confirmation' ? (<>
        <Groupe titre={tr('retr.conf.titre')} pied={tr('retr.conf.effet')}>
          <Rangee titre={nom.trim()} sousTitre={r.email || ''} valeur={'VRM' + (r.offre ? ' ' + tr('offres.nom.' + r.offre) : '')}/>
          {montants}
        </Groupe>
        {msg ? <p role="alert" style={{ margin: '8px 16px' }}>{msg}</p> : null}
        <div style={{ display: 'grid', gap: 10, padding: '8px 16px 16px' }}>
          <Bouton variante="plein" large indisponible={occupe} onClick={confirmer} attrs={{ 'data-retr-confirmer': '' }}>{tr(occupe ? 'retr.lire' : 'retr.confirmer')}</Bouton>
          <Bouton variante="teinte" large onClick={() => setConfirme(false)} attrs={{ 'data-retr-retour': '' }}>{tr('retr.retour')}</Bouton>
        </div>
      </>) : null}
      {e === 'recue' ? (
        <Groupe titre={tr('retr.fait.titre')} pied={tr(r.demande.accuse ? 'retr.fait.mail' : 'retr.fait.mailAttend')}>
          <Rangee titre={r.demande.nom} sousTitre={r.demande.email} valeur={'VRM' + (r.demande.offre ? ' ' + tr('offres.nom.' + r.demande.offre) : '')}/>
          <Rangee titre={tr('retr.fait.date')} valeur={heure(r.demande.at)} attrs={{ 'data-retr-recue': r.demande.at }}/>
          {montants}
          <Rangee titre={r.demande.renduLe ? tr('retr.fait.rendu', { date: jour(r.demande.renduLe) }) : tr('retr.fait.rendre')}/>
        </Groupe>
      ) : null}
    </Feuille>
  </>);
}

// ADMINISTRATION → DEMANDES : les rétractations reçues. Rendre l'argent est SON toucher, confirmé, au montant vu.
export function RetractationsAdmin({ entetes, confirmer, dire }) {
  const [l, setL] = React.useState(undefined), [occupe, setOccupe] = React.useState('');
  const lire = React.useCallback(() => { fetch(ROUTE_RETRACTATION + '&vue=toutes', { headers: entetes(), cache: 'no-store' }).then((r) => r.json()).then((j) => setL(j && j.ok ? j.demandes : null)).catch(() => setL(null)); }, [entetes]);
  React.useEffect(lire, [lire]);
  if (l === undefined || (Array.isArray(l) && !l.length)) return null;   // rien à faire ⇒ rien d'affiché
  if (l === null) return <Groupe titre={tr('retr.adm.titre')}><Rangee titre="—" sousTitre={tr('retr.erreur')} onClick={lire}/></Groupe>;
  const rendre = async (d) => {
    const m = euros(d.calcul.rendre);
    if (!(await confirmer({ title: tr('retr.adm.conf.t', { m }), desc: tr('retr.adm.conf.d'), ok: tr('retr.adm.conf.ok'), cancel: tr('retr.retour') }))) return;
    setOccupe(d.id);
    try { const r = await fetch(ROUTE_RETRACTATION, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes() }, body: JSON.stringify({ action: 'rembourser', client: d.client, id: d.id, montant: d.calcul.rendre }) }); const j = await r.json().catch(() => null); dire(j && j.ok ? tr('retr.adm.rendu') : (j && j.message) || tr('retr.erreur')); } catch (_) { dire(tr('retr.erreur')); }
    setOccupe(''); lire();
  };
  return (
    <Groupe titre={tr('retr.adm.titre')} attrs={{ 'data-retractations': l.length }}>
      {l.map((d) => { const pret = d.etat !== 'rendu' && d.calcul && d.calcul.rendre > 0; return (
        <Rangee key={d.client + d.id} titre={d.nom} sousTitre={`${heure(d.at)} · ${d.etat === 'rendu' ? tr('retr.fait.rendu', { date: jour(d.renduLe) }) : !d.calcul ? tr('retr.adm.pasCalcule') : !d.arret ? tr('retr.adm.arret') : tr('retr.adm.avant', { date: jour(d.avant) })}`}
          valeur={d.calcul ? (occupe === d.id ? '…' : pret ? tr('retr.adm.rendre', { m: euros(d.calcul.rendre) }) : euros(d.calcul.rendre)) : '—'} onClick={pret && !occupe ? () => rendre(d) : undefined} attrs={{ 'data-retractation': d.id, 'data-retractation-etat': d.etat }}/>); })}
    </Groupe>);
}
