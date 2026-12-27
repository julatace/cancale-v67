// ── LE PALMARÈS PAR CRITÈRE (18 déc., brouillon 068) ─────────────────────────
// Julien : « classer les meilleurs vendeurs par jour, par mois, les meilleurs
// paniers moyens, même en termes d'achat ». Six critères, comptés PAR LA BASE
// (`vrm_communaute_palmares`) : le navigateur n'envoie que la période, le
// critère et le groupe. « Ventes » reste le classement de la 019 (Classement).
// Opt-in en deux marches : le classement, puis « Partager mes montants » (défaut
// non) ; sans partage, un membre n'est dans aucun montant, et il est COMPTÉ
// (« N membres gardent leurs montants »). Une valeur pas sue s'écrit « — », jamais
// 0 ; une somme où des prix manquent dit « au moins » et nomme le manque.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import Pourquoi from '../composants/PourquoiReplie.jsx';

export const CRITERES = ['ventes', 'vendu', 'panier_vente', 'achats', 'depense', 'panier_achat'];
export const CRITERES_EUROS = new Set(['vendu', 'panier_vente', 'depense', 'panier_achat']);
const SOMMES = new Set(['vendu', 'depense']);

export function valeurTexte(critere, v) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
  const n = Number(v);
  if (!CRITERES_EUROS.has(critere)) return new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 0 }).format(n);
  return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n);
}
export const rangCourt = (r) => (r === null || r === undefined ? '—' : String(r));

// (26 déc., Julien : « un classement carré, par catégorie ») Deux catégories encadrées, toujours visibles : ceux qui VENDENT,
// ceux qui ACHÈTENT. Les six critères de la base, inchangés ; un seul choisi à la fois.
export const CATEGORIES = [
  ['vendeurs', ['vendu', 'ventes', 'panier_vente']],
  ['acheteurs', ['depense', 'achats', 'panier_achat']],
];
export function ChoixCritere({ critere, onChoisir }) {
  return <div className="rc-cats" role="group" aria-label={tr('pm.criteres')} data-pm-criteres="">
    {CATEGORIES.map(([cat, liste]) => <div key={cat} className="rc-cat" role="group" aria-labelledby={'rc-cat-' + cat} data-rc-cat={cat} data-actif={liste.includes(critere) ? 'oui' : 'non'}>
      <span className="rc-cat-titre" id={'rc-cat-' + cat}>{tr('rc.cat.' + cat)}</span>
      <div className="rc-cat-choix">
        {liste.map((k) => <button key={k} type="button" className="vrm-pm-critere" aria-pressed={critere === k} onClick={() => onChoisir(k)} data-pm-critere={k}>{tr('rc.cr.' + k)}</button>)}
      </div>
    </div>)}
  </div>;
}
// L'en-tête des colonnes du tableau, à l'ordinateur (src/natif/refonte-communaute.css) ; au téléphone la liste se lit sans lui.
export function Colonnes({ critere, vide = false }) {
  return <div className="rc-colonnes" data-vide={vide ? '' : undefined} aria-hidden="true"><span>{tr('rc.col.rang')}</span><span>{tr('rc.col.membre')}</span><span>{tr('rc.col.ville')}</span><span>{tr('rc.cr.' + critere)}</span></div>;
}

function Valeur({ critere, l }) {
  const auMoins = SOMMES.has(critere) && l.valeur !== null && l.manque > 0;
  return <span className="vrm-pm-valeur" data-pm-valeur={l.valeur === null ? 'pas-su' : l.valeur} data-pm-manque={l.manque || 0}>
    {auMoins && <small className="vrm-pm-aumoins">{tr('pm.auMoins')} </small>}
    <b>{valeurTexte(critere, l.valeur)}</b>
    {l.manque > 0 && <small className="vrm-pm-manque">{tr('pm.manque', { n: l.manque })}</small>}
  </span>;
}

export default function Palmares({ api, periode, critere, groupe, Avatar }) {
  const [etat, setEtat] = useState('charge'), [p, setP] = useState(null), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false);
  const seq = useRef(0);
  const lire = useCallback(async () => {
    const n = ++seq.current;
    setEtat('charge'); setMsg('');
    const r = await api(groupe ? { action: 'palmares', periode, critere, groupe: groupe.id } : { action: 'palmares', periode, critere });
    if (n !== seq.current) return;
    if (r.ok && r.palmares && Array.isArray(r.palmares.lignes)) { setP(r.palmares); setEtat('lu'); return; }
    setP(null);
    setEtat(r.erreur === 'non-installe' ? 'non-installe' : r.erreur === 'abonnement' ? 'abonnement' : 'pas-su');
    setMsg(r.message || '');
  }, [api, periode, critere, groupe]);
  useEffect(() => { lire(); }, [lire]);
  const partager = async (oui) => {
    if (oui && !window.confirm(tr('pm.partagerQ'))) return;
    setOccupe(true);
    const r = await api({ action: 'partage', oui });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || tr('pm.pasSu')); return; }
    lire();
  };

  if (etat === 'charge') return <div className="vrm-cm-carton vrm-pm" data-pm="charge"><p role="status" className="vrm-cm-note">{tr('pm.lecture')}</p></div>;
  if (etat === 'non-installe') return <div className="vrm-cm-carton vrm-pm" data-pm="non-installe"><b>{tr('pm.bientot')}</b><Pourquoi>{tr('pm.bientotPourquoi')}</Pourquoi></div>;
  if (etat !== 'lu') return <div className="vrm-cm-carton vrm-pm" data-pm={etat}><b>{tr('pm.pasSu')}</b>{msg && <p className="vrm-cm-note">{msg}</p>}
    <button type="button" className="vrm-cm-lien" onClick={lire} data-pm-reessayer="">{tr('acc.reessayer')}</button></div>;

  // Le critère LU (rendu par la base) — jamais celui du bouton tant que la lecture n'est pas revenue : un instant, l'écran
  // montrait les montants du critère d'avant sous le titre du nouveau.
  const cr = p.critere || critere;
  if (cr !== critere) return <div className="vrm-cm-carton vrm-pm" data-pm="charge"><p role="status" className="vrm-cm-note">{tr('pm.lecture')}</p></div>;
  const montants = cr !== 'ventes';
  const classes = p.lignes.filter((l) => l.rang !== null);
  const podium = p.n >= 2 ? classes.filter((l) => l.rang <= 3).slice(0, 3) : [];
  return <div className="vrm-pm" data-pm="lu" data-pm-de={cr} data-pm-n={p.n} data-pm-masques={p.masques}>
    {montants && p.inscrit && !groupe && (!p.partage
      ? <div className="vrm-cm-carton vrm-pm-partage" data-pm-partage="non">
        <b>{tr('pm.partagerTitre')}</b>
        <button type="button" className="vrm-cm-primaire" onClick={() => partager(true)} disabled={occupe} data-pm-partager="">{tr('pm.partager')}</button>
        <Pourquoi>{tr('pm.partagerPourquoi')}</Pourquoi>
      </div>
      : <div className="vrm-pm-partage-oui" data-pm-partage="oui"><span>{tr('pm.partageOui')}</span>
        <button type="button" className="vrm-cm-lien" onClick={() => partager(false)} disabled={occupe} data-pm-ne-plus="">{tr('pm.retirerPartage')}</button></div>)}
    {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
    <div className="vrm-cm-carton rc-tableau">
      <div className="vrm-cm-palmares-tete"><div><h2 data-pm-titre="">{tr('pm.titre.' + cr)}</h2><p>{tr('l13.cm.per.' + periode)} · {tr('l13.cm.nMembres', { n: p.n })}</p></div></div>
      {p.n === 0 ? <p className="vrm-cm-note vrm-pm-vide" data-pm-vide="">{tr('pm.vide')}</p> : <>
        {!p.moi && p.inscrit === false && <p className="vrm-cm-note rc-pas-classe" data-pm-moi="absent">{tr('rc.pasClasse')}</p>}
        {p.moi && <div className="vrm-cm-rang-moi" data-pm-moi={p.moi.rang === null ? 'sans-rang' : p.moi.rang}><span>{tr('pm.taPlace')} <b>{rangCourt(p.moi.rang)} <small>/ {p.n}</small></b></span><Valeur critere={cr} l={p.moi} /></div>}
        {podium.length > 0 && <div className="vrm-cm-podium vrm-pm-podium" aria-label={tr('td.premieresPlaces')}>{podium.map((l) => <div className={'vrm-cm-laureat place-' + l.rang} key={l.pid} data-pm-podium={l.rang} data-moi={l.moi ? '' : undefined}>
          <span className="vrm-cm-place">{rangCourt(l.rang)}</span>{Avatar && <Avatar profil={l} grand />}<b title={l.pseudo}>{l.pseudo}</b><small>{l.ville}</small>
          <span className="vrm-cm-score" title={l.manque > 0 ? tr('pm.manque', { n: l.manque }) : undefined}>{SOMMES.has(cr) && l.valeur !== null && l.manque > 0 ? <small className="vrm-pm-aumoins">{tr('pm.auMoins')} </small> : null}{valeurTexte(cr, l.valeur)}</span></div>)}</div>}
        <Colonnes critere={cr} vide={podium.length > 0 && podium.length === p.lignes.length} />
        <ol className="vrm-cm-classement vrm-pm-liste">{p.lignes.map((l) => <li key={l.pid} className={l.moi ? 'moi' : ''} data-au-podium={podium.includes(l) ? '' : undefined} data-pm-ligne={l.pid} data-pm-rang={l.rang === null ? 'sans' : l.rang}>
          <span className="vrm-cm-rang">{rangCourt(l.rang)}</span>
          <span className="vrm-cm-qui">{Avatar && <Avatar profil={l} />}<span><b>{l.pseudo}</b>{l.moi && <span className="vrm-cm-badge"> {tr('l13.cm.toi')}</span>}<small>{l.ville}</small></span></span>
          <Valeur critere={cr} l={l} />
        </li>)}</ol>
      </>}
      {montants && p.masques > 0 && <p className="vrm-cm-note" data-pm-masques-dit={p.masques}>{p.masques === 1 ? tr('pm.masques1') : tr('pm.masques', { n: p.masques })}</p>}
    </div>
    <div className="vrm-cm-note" data-pm-regle="">{tr('pm.regle')}<Pourquoi>{tr('pm.reglePourquoi')}</Pourquoi></div>
  </div>;
}
