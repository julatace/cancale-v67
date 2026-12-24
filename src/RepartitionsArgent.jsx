// ── ARGENT · RÉPARTITIONS ET ACHATS (21 déc. 2026, lot porte-entete-argent) ─────────────────────────────────────────────────
// Julien : « répartition par marque en camembert » ; « la carte des ventes plus haut, avec un camembert par pays » ; « les
// statistiques d'achat dans Argent ». Trois blocs, la même période que le sélecteur d'Argent (`b` = bornesPeriode) :
//   1. Par marque — l'anneau du chiffre vendu (ou du bénéfice brut, ventes au prix d'achat connu, couverture dite) ;
//   2. Où partent tes ventes — la carte et l'anneau par pays (src/CarteVentes.jsx, `avecPays`) ;
//   3. Achats — les statistiques d'achat (src/natif/ecrans/StatsAchats.jsx, lues telles quelles, aucune règle refaite).
// Règles : src/argentRepartitions.js. Le total vendu n'est PAS réécrit ici (il est dans le haut d'Argent) : le centre d'un
// anneau dit combien de marques (de pays), jamais un montant déjà à l'écran.
import React from 'react';
import { lazySur } from './chargementSur.js';   // un morceau qui rate : relancé, puis rechargement propre
import Donut from './natif/Donut.jsx';
import CarteVentes from './CarteVentes.jsx';
import { SegmenteBase } from './composants/Bouton.jsx';
import { repartitionMarques, CLE_AUTRES, CLE_INCONNUE } from './argentRepartitions.js';
import { numerosDuReleve, idReleve } from './lieuxVentes.js';
import { outilsAchats } from './achats/outilsJournee.js';
import { ventesDistanceUE } from './ventesDistanceUE.js';   // (24 déc., compta-juste, 158) le seuil de 10 000 € des ventes dans l'UE
import { Pourquoi } from './natif/index.js';
import { tr, monnaie, date as dateLoc } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import './frais-carte.css';
import './repartitions-argent.css';

const StatsAchats = lazySur(() => import('./natif/ecrans/StatsAchats.jsx'));
const SITES = { Vinted: 'Vinted', eBay: 'eBay', Vestiaire: 'Vestiaire', Leboncoin: 'Leboncoin', Ailleurs: '—' };
const eurC = (c) => (c == null ? '—' : (c < 0 ? '−' : '') + monnaie(Math.abs(c) / 100, 'EUR', Math.abs(c) % 100 ? undefined : { minimumFractionDigits: 0, maximumFractionDigits: 0 }));
const CLE_MESURE = 'vrm_rep_marque_mesure';
const lireMesure = () => { try { return localStorage.getItem(CLE_MESURE) === 'benef' ? 'benef' : 'ca'; } catch (_) { return 'ca'; } };

// Les ventes d'une part : date, site, N°, montant (celui de la mesure).
function VentesPart({ part, nums, mesure, onFermer }) {
  const [n, setN] = React.useState(30);
  const v = part.ventes.slice(0, n);
  return (
    <div className="vrm-fc-groupe" data-rep-detail={part.k} data-rep-detail-n={String(part.n)} data-rep-detail-v={String(part.v)}>
      <div className="vrm-cv-detail-tete">
        <div>
          <div className="vrm-cv-detail-nom">{part.nom}</div>
          <div className="vrm-fc-nom-s">{tr('fc.nVentes', { n: part.n })}{part.membres && part.membres.length ? ` · ${part.membres.slice(0, 5).join(', ')}${part.membres.length > 5 ? '…' : ''}` : ''}</div>
        </div>
        <button type="button" className="vrm-fc-fermer" onClick={onFermer} data-rep-fermer="">{tr('fc.fermer')}</button>
      </div>
      <div className="vrm-fc-carte" role="list">
        {v.map((x, i) => {
          const cle = x.plateforme + '|' + idReleve(x);   // SON identité (plateforme + identifiant relevé), jamais sa place
          const num = nums.get(cle) || '';
          return (
            <div key={cle} role="listitem" className="vrm-fc-rangee vrm-cv-vente" data-rep-vente="" style={{ '--i': Math.min(i, 10) }}>
              <span className={'vrm-cv-num' + (num ? '' : ' is-vide')}>{num ? `N°${num}` : tr('fc.sansNum')}</span>
              <span className="vrm-fc-nom"><span className="vrm-fc-nom-t vrm-cv-date">{dateLoc(x.ts, { day: 'numeric', month: 'short', year: 'numeric' })}</span><span className="vrm-fc-nom-s">{SITES[x.plateforme] || x.plateforme}</span></span>
              <span className="vrm-fc-val">{eurC(mesure === 'benef' ? x.v : x.c)}</span>
            </div>
          );
        })}
      </div>
      {part.ventes.length > n ? <button type="button" className="vrm-fc-repli" onClick={() => setN(n + 100)}>{tr('fc.voirPlus', { n: Math.min(100, part.ventes.length - n) })}</button> : null}
    </div>
  );
}

function ParMarque({ lignes, extras, releve, b }) {
  const [mesure, setMesureEtat] = React.useState(lireMesure);
  const setMesure = (m) => { setMesureEtat(m); setChoisie(null); try { localStorage.setItem(CLE_MESURE, m); } catch (_) {} };
  const [choisie, setChoisie] = React.useState(null);
  const R = React.useMemo(() => repartitionMarques({ lignes, extras, releve, de: b.de, a: b.a, mesure, nomAutres: tr('rep.autres'), nomInconnu: tr('rep.marqueInconnue') }),
    [lignes, extras, releve, b, mesure]);
  const nums = React.useMemo(() => numerosDuReleve(releve), [releve]);
  const part = R.etat === 'lu' ? R.parts.find((p) => p.k === choisie) || null : null;
  const nMarques = R.etat === 'lu' ? R.parts.reduce((s, p) => s + (p.k === CLE_INCONNUE ? 0 : p.k === CLE_AUTRES ? p.membres.length : 1), 0) : 0;
  const tete = (
    <div className="vrm-fc-tete">
      <h2 className="vrm-fc-titre" data-titre-section="">{tr('rep.marqueTitre')}</h2>
      <SegmenteBase label={tr('rep.mesure')} className="vrm-fc-seg" value={mesure} onChange={setMesure}
        options={[{ v: 'ca', l: tr('rep.ca'), data: { 'data-rep-mesure': 'ca' } }, { v: 'benef', l: tr('rep.benef'), data: { 'data-rep-mesure': 'benef' } }]}/>
    </div>
  );
  // En cours : un squelette À LA FORME de l'anneau (rien les 300 premières ms, CSS) ; pas su : la phrase, jamais un anneau vide.
  if (R.etat !== 'lu') return <section className="vrm-cv vrm-rep" data-rep-marques={R.etat}>{tete}{R.etat === 'passu' ? <p className="vrm-fc-ligne-vide">{tr('fc.passu')}</p>
    : <div className="vrm-rep-carte vrm-rep-squelette" aria-busy="true" aria-label={tr('fc.lecture')}><span className="vrm-rep-os-anneau"/><span className="vrm-rep-os-lignes"><i/><i/><i/></span></div>}</section>;
  // La couverture (§5) : le bénéfice n'est sommé que sur les ventes au prix d'achat connu, et le dit.
  const couverture = mesure === 'benef' ? tr('rep.couverture', { n: R.nCouvert, m: R.n }) : '';
  const seule = R.parts.length === 1 && R.parts[0].k !== CLE_INCONNUE ? R.parts[0].nom : '';
  const notes = [couverture, R.n && !R.marquesLues ? tr('rep.aucuneMarque') : '', seule ? tr('rep.uneSeule', { m: seule }) : ''].filter(Boolean);
  return (
    <section className="vrm-cv vrm-rep" data-rep-marques="lu" data-rep-mesure-choisie={mesure} data-rep-total={String(R.total)} data-rep-ca={String(R.c)}
      data-rep-n={String(R.n)} data-rep-couvert={String(R.nCouvert)}>
      {tete}
      {notes.length ? <p className="vrm-cv-resume" data-rep-note="">{notes.join(' · ')}</p> : null}
      {!R.n ? <p className="vrm-fc-ligne-vide">{tr('fc.aucuneVente')}</p>
        : mesure === 'benef' && !R.nCouvert ? <p className="vrm-fc-ligne-vide" data-rep-sans-cout="">{tr('rep.sansCout')}</p>
          // Une seule part (tout en « Marque inconnue ») : pas d'anneau plein — son montant serait le total du haut, écrit deux fois.
          : R.parts.length < 2 ? null
          : <div className="vrm-rep-carte"><Donut parts={R.parts} libelle={tr('rep.marqueTitre')} centre={String(nMarques)} sousCentre={tr('rep.nMarques', { n: nMarques })}
            valeurDe={(p) => eurC(p.v)} choisie={part ? part.k : null} onChoisir={setChoisie} attrs={{ 'data-rep': 'marques' }}/></div>}
      {part ? <VentesPart part={part} nums={nums} mesure={mesure} onFermer={() => setChoisie(null)}/> : null}
    </section>
  );
}

// (24 déc., compta-juste, 158) LES VENTES DANS LES AUTRES PAYS DE L'UE face au seuil de 10 000 € (src/ventesDistanceUE.js) :
// l'année civile, quelle que soit la période choisie (le seuil est annuel). Un statut professionnel CHOISI seulement ; aucune
// vente dans un autre pays de l'UE ⇒ rien. Le manque (pays inconnu) est dit : « au moins », jamais « sous le seuil ».
function VentesUE({ lignes, paysVinted, ebay, regime }) {
  const R = React.useMemo(() => ventesDistanceUE({ lignes, paysVinted, ebay, regime }), [lignes, paysVinted, ebay, regime]);
  if (R.etat !== 'lu' || (R.cur.n === 0 && R.prec.n === 0)) return null;
  const c = R.cur, am = c.partiel ? tr('vad.auMoins') + ' ' : '';
  const phrase = R.marge ? tr('vad.marge')
    : c.verdict === 'depasse' ? tr('vad.depasse')
      : R.prec.verdict === 'depasse' ? tr('vad.depassePrec', { annee: R.annee - 1 })
        : c.verdict === 'proche' ? tr('vad.proche', { reste: eurC(R.seuilC - c.c) })
          : c.verdict === 'sous' ? tr('vad.sous') : tr('vad.inconnus', { n: c.inconnus.n + c.nonComptees });
  return (
    <section className="vrm-cv vrm-rep" data-vad="lu" data-vad-c={String(c.c)} data-vad-verdict={c.verdict || 'auMoins'} data-vad-prec={R.prec.verdict || 'auMoins'} data-vad-marge={R.marge ? '1' : ''}>
      <div className="vrm-fc-tete"><h2 className="vrm-fc-titre" data-titre-section="">{tr('vad.titre', { annee: R.annee })}</h2></div>
      <p className="vrm-cv-resume" data-vad-montant="">{am}{eurC(c.c)} / {eurC(R.seuilC)} · {tr('fc.nVentes', { n: c.n })}</p>
      <p className="vrm-cv-resume" data-vad-phrase="">{phrase}</p>
      <Pourquoi attrs={{ 'data-vad-aide': '' }}>{tr('vad.aide')}</Pourquoi>
    </section>
  );
}

// La section des statistiques d'achat : le composant de Ma journée, tel quel, sur la période la plus proche (jour · semaine · mois).
function AchatsArgent({ owner, periode }) {
  const outils = outilsAchats();
  if (!outils) return null;
  const p = periode === 'semaine' || periode === 'j7' ? 'semaine' : 'mois';
  const ouvrirAchats = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })); } catch (_) { /* rien */ } };
  return (
    <section className="vrm-cv vrm-rep vrm-rep-achats" data-rep-achats="">
      <div className="vrm-fc-tete"><h2 className="vrm-fc-titre" data-titre-section="">{tr('rep.achatsTitre')}</h2></div>
      <div className="vrm-rep-carte vrm-rep-achats-corps">
        <React.Suspense fallback={<div className="vrm-rep-os" aria-hidden="true"/>}>
          <StatsAchats owner={owner} outils={outils} periode={p} onOuvrirAchats={ouvrirAchats}/>
        </React.Suspense>
      </div>
    </section>
  );
}

// liveStats : la coque (vendu) ; extras : `lireExtrasRepartition` (une lecture partagée) ; releve : `vrm_stats_ventes`.
export default function RepartitionsArgent({ lignes, extras, releve, ebay, b, periode, owner, regime }) {
  useLangue();
  const bornesCarte = React.useMemo(() => ({ de: b.de, a: b.a }), [b.de, b.a]);
  return (
    <div className="vrm-rep-pile" data-rep-pile="">
      <ParMarque lignes={lignes} extras={extras} releve={releve} b={b}/>
      <CarteVentes lignes={lignes} paysVinted={extras === undefined ? undefined : extras && extras.txn ? extras.txn : null} ebay={ebay} releve={releve} bornes={bornesCarte} avecPays/>
      <VentesUE lignes={lignes} paysVinted={extras === undefined ? undefined : extras && extras.txn ? extras.txn : null} ebay={ebay} regime={regime}/>
      <AchatsArgent owner={owner} periode={periode}/>
    </div>
  );
}
