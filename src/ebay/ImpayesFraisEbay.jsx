// ════════════════════════════════════════════════════════════════════════════
//  eBAY → VENTES : L'ACHETEUR QUI NE PAIE PAS · LES FRAIS PAR VENTE (9 déc. 2026, lot ebay-impayes-frais)
// ════════════════════════════════════════════════════════════════════════════
// Les règles vivent dans api/_lib/ebay-impayes-frais.js (les mêmes que le serveur, importées ici) :
//   · ImpayesEbay : les commandes rangées pas payées après le délai d'eBay (statut + date d'achat lus
//     sur la commande). « Annuler » = SON toucher + SA confirmation ; le serveur relit avant et après,
//     « fait » seulement quand eBay dit CANCELED (le N° revient alors au stock par les règles d'avant).
//   · FraisEbay : le mois choisi, lu dans la Finances API ; par vente payé / frais de vente / frais fixe /
//     publicité / autres / reçu ; « au moins » + la couverture ; mises à part NOMMÉES ; CSV fait dans le
//     navigateur avec les MÊMES nombres (`csvFrais`). Jamais « encaissé ».
// Tout texte par tr() (eif.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { tr, monnaie, date as dateTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';
import { useSommesEtat } from '../abonnement/ChiffreFerme.jsx';   // (23 déc., lot ebay-gestion) les sommes du mois : Tout VRM
import { listeImpayes, bilanFrais, csvFrais, moisParis } from '../../api/_lib/ebay-impayes-frais.js';

const eur = (v) => (Number.isFinite(v) ? monnaie(v, 'EUR') : '—');
const jourCourt = (t) => (Number.isFinite(t) ? dateTr(t, { day: 'numeric', month: 'short' }) : '—');
const titreCommande = (o) => (o && Array.isArray(o.lineItems) && o.lineItems[0] && o.lineItems[0].title) || '';
const corpsCompte = (compte) => (compte && compte !== 'principal' ? { compte } : {});

export function ImpayesEbay({ orders, headers, confirm, maintenant = Date.now() }) {
  const [etats, setEtats] = useState({});
  const l = useMemo(() => listeImpayes(orders, maintenant), [orders, maintenant]);
  const parId = useMemo(() => new Map((orders || []).map((o) => [(o._compte || 'principal') + ':' + o.orderId, o])), [orders]);
  if (!l.prets.length && !l.attente.length && !l.date.length) return null;
  const annuler = async (x) => {
    const ok = await confirm({ title: tr('eif.imp.conf.titre', { id: x.orderId }), desc: tr('eif.imp.conf.desc'), ok: tr('eif.imp.conf.ok'), cancel: tr('eif.imp.conf.non'), irreversible: true });
    if (!ok) return;
    const k = x.compte + ':' + x.orderId;
    try {
      const j = await appelerEbay('annulerimpaye', { ...corpsCompte(x.compte), orderId: x.orderId, confirme: true }, headers, { write: true });
      setEtats((e) => ({ ...e, [k]: j.fait === true ? 'fait' : 'envoye' }));
    } catch (e) { setEtats((s) => ({ ...s, [k]: 'erreur:' + (e.message || '') })); }
  };
  const rang = (x) => {
    const k = x.compte + ':' + x.orderId, o = parId.get(k), e = etats[k] || '';
    const sous = e === 'fait' ? tr('eif.imp.fait') : e === 'envoye' ? tr('eif.imp.envoye') : e.startsWith('erreur:') ? (e.slice(7) || tr('eif.imp.erreur'))
      : x.etat === 'pret' ? tr('eif.imp.depuis', { n: x.jours }) : x.etat === 'attente' ? tr('eif.imp.attente', { date: jourCourt(x.des) }) : tr('eif.imp.date');
    return (
      <Rangee key={k} titre={titreCommande(o) || tr('eif.imp.commande', { id: x.orderId })} sousTitre={sous} sousLignes={2}
        attrs={{ 'data-eif-impaye': x.orderId, 'data-eif-etat': e === 'fait' ? 'fait' : e === 'envoye' ? 'envoye' : x.etat }}
        fin={x.etat === 'pret' && e !== 'fait' && e !== 'envoye'
          ? <Bouton variante="teinte" ajuste onClick={() => annuler(x)} attrs={{ 'data-eif-annuler': x.orderId }}>{tr('eif.imp.annuler')}</Bouton>
          : null}/>
    );
  };
  return (
    <div className="eif-impayes" data-eif-impayes={l.prets.length} style={{ margin: '12px 0' }}>
      <Groupe titre={tr('eif.imp.titre')} pied={tr('eif.imp.pied')}>
        {l.prets.map(rang)}{l.attente.map(rang)}{l.date.map(rang)}
      </Groupe>
    </div>
  );
}

// Les 12 derniers mois de Paris, le plus récent d'abord.
export function moisRecents(maintenant = Date.now(), n = 12) {
  const out = [];
  let [a, m] = moisParis(maintenant).split('-').map(Number);
  for (let i = 0; i < n; i++) { out.push(`${a}-${String(m).padStart(2, '0')}`); m -= 1; if (!m) { m = 12; a -= 1; } }
  return out;
}
const libMois = (mois) => { const [a, m] = mois.split('-').map(Number); return dateTr(Date.UTC(a, m - 1, 15), { month: 'long', year: 'numeric' }); };
const raisonTexte = (r) => (String(r).startsWith('devise:') ? tr('eif.frais.raison.devise', { devise: r.slice(7) }) : tr('eif.frais.raison.' + r));

function telecharger(nom, texte) {
  try {
    const url = URL.createObjectURL(new Blob([texte], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (_) {}
}

const Ligne = ({ lib, val, cle }) => (
  <div data-eif-champ={cle} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, lineHeight: '20px' }}>
    <span style={{ color: 'var(--n-encre-2)' }}>{lib}</span><span style={{ fontVariantNumeric: 'tabular-nums' }} data-eif-val={Number.isFinite(val) ? val.toFixed(2) : ''}>{eur(val)}</span>
  </div>
);
function Detail({ l }) {
  return (
    <div style={{ padding: '4px 0 8px' }}>
      <Ligne cle="paye" lib={tr('eif.frais.paye')} val={l.paye}/>
      <Ligne cle="fvf" lib={tr('eif.frais.fvf')} val={l.fvf}/>
      <Ligne cle="fixe" lib={tr('eif.frais.fixe')} val={l.fixe}/>
      {l.pub ? <Ligne cle="pub" lib={tr('eif.frais.pub')} val={l.pub}/> : null}
      {l.autres ? <Ligne cle="autres" lib={tr('eif.frais.autres')} val={l.autres}/> : null}
    </div>
  );
}

export function FraisEbay({ compte = 'principal', pseudo = '', plusieurs = false, orders, headers, maintenant = Date.now() }) {
  const mois = useMemo(() => moisRecents(maintenant), [maintenant]);
  const [choix, setChoix] = useState(mois[0]);
  const [lu, setLu] = useState(undefined);
  // (23 déc., grille de Julien) 9,99 € = chaque vente en détail, SANS la somme du mois (ni dans l'écran ni dans le CSV) ; Tout VRM l'ouvre.
  const sommes = useSommesEtat();   // (1er janv. 2027) true · false (hors de son offre, LU) · undefined : « — », jamais « dans l'offre Pro » à qui la paie
  const lire = useCallback(async () => {
    setLu(undefined);
    try { setLu(await appelerEbay('fraisventes', { ...corpsCompte(compte), mois: choix }, headers)); }
    catch (e) { setLu({ ok: false, error: e.message || '' }); }
  }, [compte, choix, headers]);
  useEffect(() => { lire(); }, [lire]);
  const titres = useMemo(() => new Map((orders || []).filter((o) => (o._compte || 'principal') === compte).map((o) => [String(o.orderId), titreCommande(o)])), [orders, compte]);
  const b = lu && lu.ok ? bilanFrais(lu.lignes, choix) : null;
  const exporter = () => {
    if (!b) return;
    const texte = csvFrais(b, {
      entetes: [tr('eif.frais.csv.date'), tr('eif.frais.csv.commande'), tr('eif.frais.paye'), tr('eif.frais.fvf'), tr('eif.frais.fixe'), tr('eif.frais.pub'), tr('eif.frais.autres'), tr('eif.frais.recu'), tr('eif.frais.csv.devise'), tr('eif.frais.csv.raison')],
      raison: raisonTexte, total: tr('eif.frais.csv.total'), sansTotal: sommes !== true,
      dateTexte: (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date(t)),
    });
    telecharger(`ebay-frais-${compte === 'principal' ? '' : compte + '-'}${choix}.csv`, texte);
  };
  const selecteur = (
    <select aria-label={tr('eif.frais.mois')} value={choix} onChange={(e) => setChoix(e.target.value)} data-eif-mois=""
      style={{ minHeight: 44, borderRadius: 10, padding: '0 10px', font: 'inherit', fontSize: 14, background: 'var(--n-carte, transparent)', color: 'inherit', border: '1px solid var(--n-filet, currentColor)' }}>
      {mois.map((m) => <option key={m} value={m}>{libMois(m)}</option>)}
    </select>
  );
  const etat = lu === undefined ? 'lecture' : !b ? 'panne' : !b.sur ? 'vide' : 'lu';
  return (
    <div className="eif-frais" data-eif-frais={etat} data-eif-compte={compte} style={{ margin: '12px 0' }}>
      <Groupe titre={plusieurs && pseudo ? tr('eif.frais.titre.compte', { compte: pseudo }) : tr('eif.frais.titre')} action={selecteur}
        pied={b && lu.complet === false ? tr('eif.frais.partiel') : ''}>
        {etat === 'lecture' ? <Rangee titre={tr('eif.frais.lecture')}/> : null}
        {etat === 'panne' ? <Rangee titre={tr('eif.frais.panne')} sousTitre={(lu && lu.error) || ''} sousLignes={2}
          fin={<Bouton variante="teinte" ajuste onClick={lire} attrs={{ 'data-eif-reessayer': '' }}>{tr('eif.frais.reessayer')}</Bouton>}/> : null}
        {etat === 'vide' ? <Rangee titre={tr('eif.frais.aucune')} attrs={{ 'data-eif-vide': '' }}/> : null}
        {etat === 'lu' && !sommes ? <Rangee titre={tr('eif.frais.recu.mois')} sousTitre={tr('eif.frais.couverture', { n: b.n, sur: b.sur })} valeur="—" attrs={sommes === false ? { 'data-eif-total': 'ferme', 'data-ebg-sommes-fermees': 'frais' } : { 'data-eif-total': 'pas-su' }} pied={sommes === false ? tr('ebg.sommesFermees') : undefined}/> : null}
        {etat === 'lu' && sommes ? <Rangee titre={tr('eif.frais.recu.mois')} sousTitre={tr('eif.frais.couverture', { n: b.n, sur: b.sur })}
          valeur={eur(b.totaux.recu)} valeurForte attrs={{ 'data-eif-total': b.totaux.recu.toFixed(2), 'data-eif-n': b.n, 'data-eif-sur': b.sur }}
          pied={<Detail l={b.totaux}/>}/> : null}
        {etat === 'lu' ? b.comptees.map((l) => (
          <Rangee key={l.orderId} titre={titres.get(l.orderId) || tr('eif.imp.commande', { id: l.orderId })} sousTitre={jourCourt(l.date)}
            valeur={eur(l.recu)} attrs={{ 'data-eif-vente': l.orderId, 'data-eif-recu': l.recu.toFixed(2) }} pied={<Detail l={l}/>}/>
        )) : null}
      </Groupe>
      {etat === 'lu' && b.aPart.length ? (
        <Groupe titre={tr('eif.frais.apart')} niveau={3}>
          {b.aPart.map((l) => <Rangee key={l.orderId} titre={titres.get(l.orderId) || tr('eif.imp.commande', { id: l.orderId })} sousTitre={raisonTexte(l.ecart)} sousLignes={2} valeur="—"
            attrs={{ 'data-eif-apart': l.orderId, 'data-eif-raison': l.ecart }}/>)}
        </Groupe>
      ) : null}
      {etat === 'lu' ? <div style={{ margin: '0 16px' }}><Bouton variante="teinte" onClick={exporter} attrs={{ 'data-eif-csv': '' }}>{tr('eif.frais.csv')}</Bouton></div> : null}
    </div>
  );
}
