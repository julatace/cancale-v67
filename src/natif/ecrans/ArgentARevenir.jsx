// ════════════════════════════════════════════════════════════════════════════
//  « ARGENT À REVENIR » — Achats (la liste) et Argent (le total) — 1er déc. 2026, lot achats-suivi-complet
//  Julien : « Il y a une paire que je ne suis pas allé chercher : fais vraiment le suivi du retour, ainsi que de l'argent dont
//  je vais me faire rembourser. »
//  AUCUNE règle ici : chaque ligne vient de src/argentARevenir.js `suiviRetourAchat` (le retour PROUVÉ par identité, le
//  remboursement LU), le total de `argentARevenir` (« au moins » et ce qui n'est pas su, jamais un faux 0).
//  Une rangée par colis : son titre, les trois étapes (au point · reparti · remboursé) cochées sur leur preuve, ce qu'il a
//  payé, ce qui doit revenir ou ce qui est revenu, et les dates LUES (départ du point, remboursement, arrivée prévue écrite
//  dans l'e-mail). Toute la rangée ouvre la conversation de LA commande.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, date as dateFmt } from '../../i18n/index.js';
import { Carte, Rangee, Pourquoi, Feuille } from '../index.js';
import { argentARevenir, CLE_PUB_A_REVENIR, EVT_A_REVENIR } from '../../argentARevenir.js';
import { useCalculsVite } from '../../abonnement/calculsVite.js';
import './stats.css';

const euros = (c) => (c == null ? '—' : monnaie(c / 100));
const jourCourt = (v) => { if (v == null) return ''; const d = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T12:00:00') : new Date(v); return Number.isFinite(d.getTime()) ? dateFmt(d, { day: 'numeric', month: 'short' }) : ''; };
const ETAPES = ['point', 'reparti', 'rembourse'];

function Etapes({ x }) {
  const faites = x.etat === 'rembourse' ? 3 : 2;
  return (
    <span className="n-rv-etapes" data-rv-etapes={faites}>
      {ETAPES.map((k, i) => <span key={k} className="n-rv-etape" data-fait={i < faites ? '1' : undefined}><span className="n-rv-point" aria-hidden="true"/>{tr('rv.e.' + k)}</span>)}
    </span>
  );
}

// Le total, une phrase : « 38,00 € · 1 colis reparti… » ou « au moins … · 1 prix pas lu ».
// (31 déc.) `sansSomme` : hors offre, un total de PLUSIEURS colis est une somme (dès Pro) ; un seul, c'est son détail, il reste.
export function phraseTotal(T, sansSomme = false) {
  if (!T) return '';
  if (!T.n) return '';
  const m = T.eurC == null ? '—' : T.pasSu ? tr('rv.auMoins', { m: euros(T.eurC) }) : euros(T.eurC);
  return [sansSomme && T.n > 1 ? '' : m, tr('rv.sous', { n: T.n }), T.pasSu ? tr('rv.pasSu', { n: T.pasSu }) : ''].filter(Boolean).join(' · ');
}

// suivis : les lignes de `suiviRetourAchat` (+ `o`, l'achat) · undefined en lecture · null pas su.
// titreDe(o), lienDe(o) : le titre et la conversation de LA commande.
export default function ArgentARevenir({ suivis, titreDe = (o) => (o && o.title) || '', lienDe = () => '', maintenant = Date.now() }) {
  const ferme = useCalculsVite() !== true;
  if (suivis === undefined || suivis === null) return null;   // la liste ne se montre que LUE (le total d'Argent dit « pas su »)
  const depuis = maintenant - 30 * 86400000;
  const T = argentARevenir(suivis, { depuis });
  const vus = suivis.filter((x) => x.etat !== 'rembourse' || (x.rembourse.at != null ? x.rembourse.at >= depuis : x.retourAt != null && x.retourAt >= depuis))
    .sort((a, b) => (a.etat === 'rembourse') - (b.etat === 'rembourse') || (b.retourAt || 0) - (a.retourAt || 0));
  if (!vus.length) return null;
  const sous = [phraseTotal(T, ferme), T.revenus.n && !(ferme && T.revenus.n > 1) ? tr('rv.revenus', { n: T.revenus.n, m: euros(T.revenus.eurC) }) : ''].filter(Boolean).join(' · ');
  return (
    <Carte className="n-rv" titre={tr('rv.titre')} sousTitre={sous}
      action={<Pourquoi>{tr('rv.pourquoi')}</Pourquoi>}
      attrs={{ 'data-rv': '', 'data-rv-n': String(T.n), 'data-rv-eur': T.eurC == null || (ferme && T.n > 1) ? '' : String(T.eurC), 'data-rv-pas-su': String(T.pasSu), 'data-rv-revenus': String(T.revenus.n) }}>
      {vus.map((x) => {
        const attendu = x.etat === 'rembourse' ? null : x.attenduC;
        const dates = [x.retourAt != null ? tr('rv.repartiLe', { d: jourCourt(x.retourAt) }) : '',
          x.etat === 'retourne' ? tr('rv.datePasDite') : x.rembourse.at != null ? tr('rv.rembourseLe', { d: jourCourt(x.rembourse.at) }) : '',
          x.rembourse.estime ? tr('rv.versLe', { d: jourCourt(x.rembourse.estime) }) : ''].filter(Boolean).join(' · ');
        return (
          <Rangee key={x.tx} titre={titreDe(x.o) || '—'} sousTitre={dates} sousLignes={2} href={lienDe(x.o) || ''}
            valeur={x.etat === 'rembourse' ? euros(x.rembourse.c) : euros(attendu)}
            detailValeur={x.etat === 'rembourse' ? tr('rv.recu') : x.etat === 'partiel' ? tr('rv.partiel') : tr('rv.attendu')}
            pied={<span className="n-rv-pied"><Etapes x={x}/><span className="n-rv-paye">{tr('rv.paye')} {euros(x.payeC)}</span></span>}
            attrs={{ 'data-rv-tx': x.tx, 'data-rv-etat': x.etat, 'data-rv-paye': x.payeC == null ? '' : String(x.payeC), 'data-rv-attendu': attendu == null ? '' : String(attendu),
              'data-rv-rembourse': x.rembourse.c == null ? '' : String(x.rembourse.c), 'data-rv-estime': x.rembourse.estime || '', 'data-rv-preuve': x.preuve }}/>
        );
      })}
    </Carte>
  );
}

// (8 déc., Achats — Julien : « vas-y applique ça ») LA CARTE COURTE d'Achats : la vignette du colis, « Argent à revenir », UNE ligne,
// le montant à droite, « › ». Au téléphone elle est EN BAS d'Achats ; à l'ordinateur dans la colonne de droite (le montant en grand,
// les trois étapes du premier colis). La toucher ouvre la liste entière ci-dessus (la même, mot pour mot) dans une feuille.
// Rien à dire ⇒ rien ; pas su (null) ⇒ rien ici (Argent dit « pas su ») — jamais « 0 € » pour une valeur inconnue.
export function ArgentARevenirCourt({ suivis, titreDe, lienDe, photoDe = () => '', Photo = null, ordi = false, maintenant = Date.now() }) {
  const [ouverte, setOuverte] = React.useState(false);
  const ferme = useCalculsVite() !== true;
  if (suivis === undefined || suivis === null) return null;
  const depuis = maintenant - 30 * 86400000;
  const T = argentARevenir(suivis, { depuis });
  const vus = suivis.filter((x) => x.etat !== 'rembourse' || (x.rembourse.at != null ? x.rembourse.at >= depuis : x.retourAt != null && x.retourAt >= depuis))
    .sort((a, b) => (a.etat === 'rembourse') - (b.etat === 'rembourse') || (b.retourAt || 0) - (a.retourAt || 0));
  if (!vus.length) return null;
  const val = ferme && (T.n || T.revenus.n) > 1 ? '' : T.n ? (T.eurC == null ? '—' : T.pasSu ? tr('rv.auMoins', { m: euros(T.eurC) }) : euros(T.eurC)) : euros(T.revenus.eurC);
  // Au téléphone, UN colis : son état en clair (« Reparti chez le vendeur », la maquette) — la ligne tient sans être coupée.
  const sous = T.n === 1 && !ordi ? tr('av3.rv.unReparti') : T.n ? tr('rv.sous', { n: T.n }) : tr('rv.recu');
  const premier = vus[0];
  let src = ''; try { src = photoDe(premier.o) || ''; } catch (_) { src = ''; }
  return (
    <>
      <button type="button" className={'av3-rv' + (ordi ? ' av3-rv-ordi' : '')} onClick={() => setOuverte(true)} aria-haspopup="dialog" aria-expanded={ouverte ? 'true' : 'false'}
        aria-label={[tr('rv.titre'), val, sous].filter(Boolean).join(' · ')} data-rv-court="" data-rv-n={String(T.n)} data-rv-eur={T.n && val ? (T.eurC == null ? '' : String(T.eurC)) : ''}>
        {!ordi ? <span className="av3-rv-photo" aria-hidden="true">{src && Photo ? Photo(src) : null}</span> : null}
        <span className="av3-rv-textes" aria-hidden="true">
          <span className="av3-rv-k">{tr('rv.titre')}</span>
          {ordi ? <b className="av3-rv-v">{val}</b> : null}
          <span className="av3-rv-s">{sous}</span>
          {ordi ? <Etapes x={premier}/> : null}
        </span>
        {!ordi ? <b className="av3-rv-v" aria-hidden="true">{val}</b> : null}
        {!ordi ? <span className="av3-rv-gt" aria-hidden="true">›</span> : null}
      </button>
      <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('rv.titre')} attrs={{ 'data-rv-feuille': '' }}>
        <ArgentARevenir suivis={suivis} titreDe={titreDe} lienDe={lienDe} maintenant={maintenant}/>
      </Feuille>
    </>
  );
}

// Argent : la tuile du total (publié par Achats sur cet appareil). P : { n, eurC, pasSu, revenus } ou null (pas su).
export function ArgentARevenirTuile({ P, onOuvrir = null }) {
  if (P === undefined) return null;
  if (P && !P.n) return null;   // rien à revenir : rien à dire
  const val = !P ? '—' : P.eurC == null ? '—' : P.pasSu ? tr('rv.auMoins', { m: euros(P.eurC) }) : euros(P.eurC);
  return (
    <Carte className="n-rv n-rv-tuile" titre={tr('rv.titre')} attrs={{ 'data-rv-tuile': P ? 'lu' : 'passu', 'data-rv-eur': P && P.eurC != null ? String(P.eurC) : '', 'data-rv-n': P ? String(P.n) : '' }}>
      <Rangee titre={val} sousTitre={P ? [tr('rv.sous', { n: P.n }), P.pasSu ? tr('rv.pasSu', { n: P.pasSu }) : ''].filter(Boolean).join(' · ') : tr('rv.passu')} onClick={onOuvrir}/>
    </Carte>
  );
}

// Le total publié par Achats (sur cet appareil, de CE compte VRM) : undefined jamais publié · null pas su · { n, eurC, … }.
const lirePub = (owner) => { try { const v = JSON.parse(localStorage.getItem(CLE_PUB_A_REVENIR) || 'null'); return v && owner && v.owner === owner ? v.P : undefined; } catch (_) { return undefined; } };
export function usePubARevenir(owner) {
  const [P, setP] = React.useState(() => lirePub(owner));
  React.useEffect(() => {
    // La publication passe par `save` (src/App.jsx), qui écrit l'appareil APRÈS un court délai : le signal arrive avant
    // l'écriture. On relit tout de suite, puis une fois l'écriture faite.
    let minuteurs = [];
    const lireMaintenant = () => setP(lirePub(owner));
    const relire = () => { lireMaintenant(); minuteurs.forEach(clearTimeout); minuteurs = [400, 1500].map((ms) => setTimeout(lireMaintenant, ms)); };
    relire(); window.addEventListener(EVT_A_REVENIR, relire); window.addEventListener('storage', relire);
    return () => { minuteurs.forEach(clearTimeout); window.removeEventListener(EVT_A_REVENIR, relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  return P;
}
