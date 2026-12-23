// ════════════════════════════════════════════════════════════════════════════
//  LE SUIVI DÉTAILLÉ D'UN PARTENAIRE (22 déc.) — la page du créateur ET l'Administration
//  Tout vient du serveur (`suiviPartenaire`, api/_lib/partenaires-suivi.js) : l'écran formate, il ne compte rien.
//  Des NOMBRES seulement : « Abonné n° 7 », jamais un nom, un e-mail, un pseudo. Trois états partout :
//  une valeur lue · `null` pas su (« — ») · jamais un 0 inventé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, date as dateLoc } from '../i18n/index.js';

export const eur = (c) => (Number.isFinite(c) ? monnaie(c / 100, 'EUR') : '—');
const jour = (iso) => (iso ? dateLoc(iso, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const moisCourt = (m) => (/^\d{4}-\d{2}$/.test(String(m || '')) ? dateLoc(new Date(m + '-15T12:00:00Z'), { month: 'short' }) : '');
const nb = (n) => (Number.isFinite(n) ? String(n) : '—');
const PLANS = { pro: 'partenaires.suivi.plan.pro', extension: 'partenaires.suivi.plan.extension', solo: 'partenaires.suivi.plan.solo', gratuit: 'partenaires.suivi.plan.gratuit' };
const ETATS = { essai: 'partenaires.suivi.etat.essai', payant: 'partenaires.suivi.etat.payant', echec: 'partenaires.suivi.etat.echec', resilie: 'partenaires.suivi.etat.resilie', rembourse: 'partenaires.suivi.etat.rembourse', litige: 'partenaires.suivi.etat.litige', inscrit: 'partenaires.suivi.etat.inscrit' };
const RAISONS = { remboursement: 'partenaires.suivi.raison.remboursement', litige: 'partenaires.suivi.raison.litige', avoir: 'partenaires.suivi.raison.avoir', 'soi-meme': 'partenaires.suivi.raison.soiMeme' };

// La phrase de l'accès offert (règle du premier mois). `acces` = `etatAcces` rendu par le serveur.
export function phraseAcces(acces) {
  if (!acces) return '';
  const d = jour(acces.echeance);
  // (23 déc.) le compte à rebours : « 0/1 client, 12 jours restants » (clients et seuil rendus par le serveur, `etatAcces`).
  if (acces.etat === 'ouvert' && Number.isFinite(acces.clients) && Number.isFinite(acces.joursRestants)) return tr('partenaires.acces.compte', { n: acces.clients, min: acces.clientsMin || 1, j: acces.joursRestants, date: d });
  if (acces.etat === 'ouvert') return tr('partenaires.acces.ouvert', { date: d });
  if (acces.etat === 'confirme') return tr('partenaires.acces.confirme');
  if (acces.etat === 'a-fermer' || (acces.etat === 'ferme' && acces.raison === 'premier-mois')) return tr('partenaires.acces.fermePremier', { date: d });
  if (acces.etat === 'ferme') return tr('partenaires.acces.ferme');
  return '';
}

function Chiffre({ v, l, data }) {
  return <div className="vrm-ps-chiffre" data-chiffre={data}><b>{v}</b><span>{l}</span></div>;
}

// Une courbe en barres, mois par mois (centimes). Rien à montrer ⇒ rien.
export function Courbe({ points, titre, data = 'courbe' }) {
  const p = Array.isArray(points) ? points : [];
  if (!p.length) return null;
  const max = Math.max(1, ...p.map((x) => Math.max(0, x.centimes)));
  const min = Math.min(0, ...p.map((x) => x.centimes));
  const H = 96, span = max - min || 1;
  const zero = H * (max / span);
  return (
    <figure className="vrm-ps-courbe" data-courbe={data} data-points={p.length}>
      <figcaption>{titre}</figcaption>
      <div className="vrm-ps-barres" role="img" aria-label={titre}>
        {p.map((x) => {
          const h = Math.max(x.centimes ? 2 : 0, Math.round((Math.abs(x.centimes) / span) * H));
          return (
            <div key={x.mois} className="vrm-ps-barre" data-mois={x.mois} data-centimes={x.centimes} title={`${moisCourt(x.mois)} · ${eur(x.centimes)}`}>
              <div className="vrm-ps-barre-zone" style={{ height: H }}>
                <span className={x.centimes < 0 ? 'neg' : ''} style={x.centimes < 0 ? { top: zero, height: h } : { top: zero - h, height: h }}/>
              </div>
              <small>{moisCourt(x.mois)}</small>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

function Abonne({ a }) {
  const etat = a.etat;
  const etatTexte = etat === 'essai' ? tr('partenaires.suivi.etat.essaiJours', { n: nb(a.joursEssai) })
    : etat === 'resilie' && a.fin ? tr('partenaires.suivi.etat.resilieFin', { date: jour(a.fin) })
    : etat ? tr(ETATS[etat] || 'partenaires.suivi.etat.inscrit') : '—';
  const offre = a.plan ? tr(PLANS[a.plan] || 'partenaires.suivi.plan.autre') : '—';
  const rythme = a.intervalle === 'year' ? tr('partenaires.suivi.annuel') : a.intervalle === 'month' ? tr('partenaires.suivi.mensuel') : '';
  return (
    <li className="vrm-ps-abonne" data-abonne={a.rang} data-etat={etat || ''} data-cumul={a.cumulCentimes}>
      <details>
        <summary>
          <span className="vrm-ps-abonne-tete">
            <b>{tr('partenaires.suivi.abonne', { n: a.rang })}</b>
            <span className={'vrm-ps-etat' + (etat === 'echec' || etat === 'litige' ? ' attention' : '')} data-etat-texte="">{etatTexte}</span>
          </span>
          <span className="vrm-ps-abonne-meta">
            {tr('partenaires.suivi.arrive', { date: jour(a.arrivee) })} · {offre}{rythme ? ` · ${rythme}` : ''} · {tr('partenaires.suivi.moisPayes', { n: nb(a.moisPayes) })}
          </span>
          <span className="vrm-ps-abonne-cumul" data-centimes={a.cumulCentimes}>{eur(a.cumulCentimes)}</span>
        </summary>
        {a.commissions.length ? (
          <ul className="vrm-ps-commissions">
            {a.commissions.map((c) => (
              <li key={`${c.payeLe}|${c.factureCentimes}|${c.rembourseCentimes}|${c.montantCentimes}|${c.etat}`} data-commission={c.etat} data-montant={c.montantCentimes} data-taux={c.taux ?? ''}>
                <span>{tr('partenaires.suivi.paye', { date: jour(c.payeLe), m: eur(c.factureCentimes) })}{c.rembourseCentimes > 0 ? ` · ${tr('partenaires.suivi.rendu', { m: eur(c.rembourseCentimes) })}` : ''}</span>
                <span>{c.taux != null ? tr('partenaires.suivi.commissionTaux', { t: c.taux, m: eur(c.montantCentimes) }) : tr('partenaires.suivi.commission', { m: eur(c.montantCentimes) })}</span>
                <span className="vrm-ps-com-etat">{c.etat === 'annulee' ? tr('partenaires.suivi.annulee', { raison: tr(RAISONS[c.raison] || 'partenaires.suivi.raison.autre') })
                  : c.etat === 'versee' ? tr('partenaires.suivi.versee', { date: jour(c.verseLe) })
                  : c.etat === 'partielle' ? tr('partenaires.suivi.partielle', { m: eur(c.verseCentimes) })
                  : c.etat === 'due' ? tr('partenaires.suivi.due', { date: jour(c.dueLe) })
                  : tr('partenaires.suivi.attente', { date: jour(c.dueLe) })}</span>
              </li>
            ))}
          </ul>
        ) : <p className="vrm-ps-note">{tr('partenaires.suivi.aucuneCommission')}</p>}
      </details>
    </li>
  );
}

// `suivi` : { interne, tete, abonnes, courbe } · `tauxPourcent` : le taux en vigueur · `onCsv` : télécharger le CSV.
export default function Suivi({ suivi, tauxPourcent, onCsv, montrerAcces = true }) {
  const [tout, setTout] = React.useState(false);
  if (!suivi || !suivi.tete) return null;
  const t = suivi.tete;
  const interne = !!suivi.interne;
  const abonnes = suivi.abonnes || [];
  const visibles = tout ? abonnes : abonnes.slice(0, 20);
  const pct = Number.isFinite(t.progression) ? Math.max(0, Math.min(100, Math.round(t.progression * 100))) : null;
  const phrase = montrerAcces && !interne ? phraseAcces(t.acces) : '';
  return (
    <div className="vrm-ps" data-suivi="" data-abonnes-n={abonnes.length} data-interne={interne ? '1' : '0'}>
      {phrase ? <p className="vrm-ps-acces" role="status" data-acces={t.acces && t.acces.etat}>{phrase}</p> : null}
      <div className="vrm-ps-grille">
        <Chiffre data="clics" v={t.clics ? nb(t.clics.total) : '—'} l={tr('partenaires.suivi.clics')}/>
        <Chiffre data="essais" v={nb(t.essais)} l={tr('partenaires.suivi.essais')}/>
        <Chiffre data="taux-essai" v={Number.isFinite(t.tauxEssaiPayant) ? `${String(t.tauxEssaiPayant).replace('.', ',')} %` : '—'} l={tr('partenaires.suivi.essaisPayants', { n: nb(t.essaisPayants) })}/>
        <Chiffre data="payants" v={nb(t.payants)} l={tr('partenaires.suivi.payants')}/>
        <Chiffre data="resilies" v={nb(t.resilies)} l={tr('partenaires.suivi.resilies')}/>
        <Chiffre data="inscrits" v={nb(t.inscrits)} l={tr('partenaires.suivi.inscrits')}/>
      </div>
      {!interne ? (
        <div className="vrm-ps-argent" data-argent="">
          <Chiffre data="mois" v={eur(t.moisCentimes)} l={tr('partenaires.suivi.ceMois')}/>
          <Chiffre data="total" v={eur(t.totalCentimes)} l={tr('partenaires.suivi.total')}/>
          <Chiffre data="du" v={eur(t.duCentimes)} l={tr('partenaires.suivi.du')}/>
          <Chiffre data="avenir" v={eur(t.avenirCentimes)} l={tr('partenaires.suivi.avenir')}/>
          <Chiffre data="verse" v={eur(t.verseCentimes)} l={tr('partenaires.suivi.verse')}/>
        </div>
      ) : <p className="vrm-ps-note" data-interne-note="">{tr('partenaires.suivi.interne')}</p>}
      {!interne && pct != null ? (
        <div className="vrm-ps-seuil" data-progression={pct}>
          <div className="vrm-ps-seuil-texte"><span>{tr('partenaires.suivi.seuil', { m: eur(t.seuilCentimes) })}</span><b>{pct} %</b></div>
          <div className="vrm-ps-jauge" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={tr('partenaires.suivi.seuil', { m: eur(t.seuilCentimes) })}><span style={{ width: pct + '%' }}/></div>
        </div>
      ) : null}
      {!interne && tauxPourcent != null ? <p className="vrm-ps-note" data-taux={tauxPourcent}>{tr('partenaires.suivi.regle', { t: tauxPourcent })}</p> : null}
      <Courbe points={suivi.courbe} titre={tr(interne ? 'partenaires.suivi.courbeInterne' : 'partenaires.suivi.courbe')}/>
      <div className="vrm-ps-liste-tete">
        <h3>{tr('partenaires.suivi.abonnes', { n: abonnes.length })}</h3>
        {onCsv && abonnes.length ? <button type="button" className="sb-lien" onClick={onCsv} data-csv-abonnes="">{tr('partenaires.suivi.csv')}</button> : null}
      </div>
      {!abonnes.length ? <p className="vrm-ps-note" data-abonnes-vide="">{tr('partenaires.suivi.vide')}</p> : (
        <ul className="vrm-ps-abonnes">{visibles.map((a) => <Abonne key={a.rang} a={a}/>)}</ul>
      )}
      {abonnes.length > visibles.length ? <button type="button" className="sb-touche vrm-ps-tout" onClick={() => setTout(true)} data-voir-tout="">{tr('partenaires.suivi.voirTout', { n: abonnes.length })}</button> : null}
    </div>
  );
}
