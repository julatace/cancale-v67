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
import { confirmer } from '../confirmer.js';   // (31 déc.) la feuille de VRM, jamais la boîte du navigateur
import TableauClassement from './TableauClassement.jsx';
import Pourquoi from '../composants/PourquoiReplie.jsx';

export const CRITERES = ['ventes', 'vendu', 'panier_vente', 'achats', 'depense', 'panier_achat'];
export const CRITERES_EUROS = new Set(['vendu', 'panier_vente', 'depense', 'panier_achat']);

export function valeurTexte(critere, v) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
  const n = Number(v);
  if (!CRITERES_EUROS.has(critere)) return new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 0 }).format(n);
  return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n);
}

// (26 déc., Julien : « un classement carré, par catégorie ») Deux catégories encadrées, toujours visibles : ceux qui VENDENT,
// ceux qui ACHÈTENT. Les six critères de la base, inchangés ; un seul choisi à la fois.
export const CATEGORIES = [
  ['vendeurs', ['vendu', 'ventes', 'panier_vente']],
  ['acheteurs', ['depense', 'achats', 'panier_achat']],
];
// (31 déc., Julien : « atroce, moche ») Vendeurs / Acheteurs, puis leurs trois critères, puis la période : trois lignes nettes au lieu de
// deux encadrés et d'une rangée de boutons. Toucher l'autre catégorie garde le critère équivalent (même place).
export function ChoixCritere({ critere, onChoisir, periodes = null }) {
  const cat = CATEGORIES.find(([, l]) => l.includes(critere)) || CATEGORIES[0];
  return <div className="cr-choix" role="group" aria-label={tr('pm.criteres')} data-pm-criteres="">
    <div className="cr-cat">{CATEGORIES.map(([c, liste]) => <button key={c} type="button" aria-pressed={c === cat[0]} data-rc-cat={c} data-actif={c === cat[0] ? 'oui' : 'non'} onClick={() => { if (c !== cat[0]) onChoisir(liste[cat[1].indexOf(critere)] || liste[0]); }}>{tr('rc.cat.' + c)}</button>)}</div>
    <div className="cr-crits">{cat[1].map((k) => <button key={k} type="button" aria-pressed={critere === k} onClick={() => onChoisir(k)} data-pm-critere={k}>{tr(k === 'vendu' ? 'cr.crit.vendu' : 'rc.cr.' + k)}</button>)}</div>
    {periodes}
  </div>;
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
    if (oui && !(await confirmer(tr('pm.partagerQ'), { ok: tr('pm.partager') }))) return;
    setOccupe(true);
    const r = await api({ action: 'partage', oui });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || tr('pm.pasSu')); return; }
    lire();
  };

  if (etat === 'charge') return <div className="vrm-pm" data-pm="charge"><p role="status" className="vrm-cm-note cr-attente">{tr('pm.lecture')}</p></div>;
  if (etat === 'non-installe') return <div className="vrm-cm-carton vrm-pm" data-pm="non-installe"><b>{tr('pm.bientot')}</b><Pourquoi>{tr('pm.bientotPourquoi')}</Pourquoi></div>;
  if (etat !== 'lu') return <div className="vrm-cm-carton vrm-pm" data-pm={etat}><b>{tr('pm.pasSu')}</b>{msg && <p className="vrm-cm-note">{msg}</p>}
    <button type="button" className="vrm-cm-lien" onClick={lire} data-pm-reessayer="">{tr('acc.reessayer')}</button></div>;

  // Le critère LU (rendu par la base) — jamais celui du bouton tant que la lecture n'est pas revenue : un instant, l'écran
  // montrait les montants du critère d'avant sous le titre du nouveau.
  const cr = p.critere || critere;
  if (cr !== critere) return <div className="vrm-pm" data-pm="charge"><p role="status" className="vrm-cm-note cr-attente">{tr('pm.lecture')}</p></div>;
  const montants = cr !== 'ventes';
  return <div className="vrm-pm" data-pm="lu" data-pm-de={cr} data-pm-n={p.n} data-pm-masques={p.masques}>
    {montants && p.inscrit && !groupe && !p.partage && <div className="vrm-cm-carton vrm-pm-partage" data-pm-partage="non">
      <b>{tr('pm.partagerTitre')}</b>
      <button type="button" className="vrm-cm-primaire" onClick={() => partager(true)} disabled={occupe} data-pm-partager="">{tr('pm.partager')}</button>
      <Pourquoi>{tr('pm.partagerPourquoi')}</Pourquoi>
    </div>}
    {msg && <p className="vrm-cm-msg" role="alert">{msg}</p>}
    {p.n === 0 ? <div className="vrm-cm-carton"><p className="vrm-cm-note vrm-pm-vide" data-pm-vide="">{tr('pm.vide')}</p></div>
      : <TableauClassement critere={cr} titre={tr('pm.titre.' + cr)} periode={tr('l13.cm.per.' + periode)} n={p.n} lignes={p.lignes} moi={p.moi || null} inscrit={p.inscrit} Avatar={Avatar} famille="pm"/>}
    {montants && p.masques > 0 && <p className="vrm-cm-note" data-pm-masques-dit={p.masques}>{p.masques === 1 ? tr('pm.masques1') : tr('pm.masques', { n: p.masques })}</p>}
    <div className="vrm-cm-note" data-pm-regle="">{tr('pm.regle')}<Pourquoi>{tr('pm.reglePourquoi')}</Pourquoi></div>
    {montants && p.inscrit && !groupe && p.partage && <p className="cr-reglage" data-pm-partage="oui"><span>{tr('pm.partageOui')}</span>
      <button type="button" className="vrm-cm-lien" onClick={() => partager(false)} disabled={occupe} data-pm-ne-plus="">{tr('pm.retirerPartage')}</button></p>}
  </div>;
}
