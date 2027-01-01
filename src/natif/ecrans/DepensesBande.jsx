// ── src/natif/ecrans/DepensesBande.jsx — « COMBIEN J'AI DÉPENSÉ » EN TÊTE D'ACHATS (31 déc. 2026) ─────────────────────────────────────────
// Julien : « on devrait pouvoir voir mieux combien est-ce qu'on a dépensé cette semaine, ce jour-là, le mois-là ». TROIS cases égales, toujours les
// mêmes et au même endroit : Aujourd'hui · Cette semaine · Ce mois ; sous chaque montant, l'écart en EUROS avec la même durée passée (« +12 € vs avant »). Toucher une case
// ouvre sa feuille : la phrase entière de la comparaison, chaque jour, chaque compte. AUCUN calcul ici (src/achats/depensesPeriodes.js).
// Trois états : pas encore lu ⇒ « — » ; un prix manque ⇒ ce qu'on connaît, « N sans prix » à la place de l'écart ; lu ⇒ l'écart.
import React from 'react';
import { tr, monnaie, localeCourante } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { Segmente } from '../Segmente.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { nomPlateforme } from '../../plateformes.js';
import { usePubStatsAchats } from '../../achats/usePubStatsAchats.js';
import { ownerAchats } from '../../achats/outilsJournee.js';
import { depensesPeriodes } from '../../achats/depensesPeriodes.js';
import { PERIODES_JOURNEE, EVT_OUVRIR_STATS_ACHATS } from '../../achats/statsAchatsLigne.js';
import { useSommes } from '../../abonnement/ChiffreFerme.jsx';
import { Cadenas } from '../../abonnement/Cadenas.jsx';
import { OFFRE_CIBLE_CALCULS } from '../../abonnement/calculsOffre.js';
import { ouvrirOffres } from '../../abonnement/ouvrirOffres.js';
import { cleNomOffre } from '../../abonnement/offresInclus.js';
import './depenses-bande.css';

const eur = (x) => { if (x == null) return '—'; const n = Math.round(Number(x) * 100) / 100, d = Number.isInteger(n) ? 0 : 2; return monnaie(n, 'EUR', { minimumFractionDigits: d, maximumFractionDigits: d }); };
// Dans une case étroite : sans centimes dès 1 000 € (la règle des montants d'Aujourd'hui) ; la feuille porte le montant exact.
const eurCase = (x) => (x != null && Math.abs(x) >= 1000 ? monnaie(Math.round(x), 'EUR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : eur(x));
// Dès 10 €, l'écart d'une case s'arrondit à l'euro (la feuille le dit au centime) : à 390 px la troisième case coupait « vs avant » en plein mot. Trop long encore (320 px,
// texte agrandi) : « vs avant » descend ENTIER hors de la ligne, jamais une moitié de mot.
const texteEcart = (x) => { const a = Math.abs(x); return Math.round(x * 100) === 0 ? tr('dpb.pareil') : tr('dpb.vsAvant', { m: ((x > 0 ? '+' : '\u2212') + eurCase(a >= 10 ? Math.round(a) : a)).replace(/ /g, '\u00a0') }).replace(/(vs\.?) /, '$1\u00a0'); };
const maj = (t) => t.charAt(0).toLocaleUpperCase(localeCourante()) + t.slice(1);
const jourLong = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
const heure = (ms) => { try { return new Date(ms).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const cents = (x) => (x == null ? '' : String(Math.round(x * 100)));

// L'heure figée à la minute : les fenêtres ne bougent pas à chaque rendu.
export function useDepenses() {
  const pub = usePubStatsAchats(ownerAchats()), [minute, setMinute] = React.useState(() => Math.floor(Date.now() / 60000));
  React.useEffect(() => { const t = setInterval(() => { if (document.visibilityState !== 'hidden') setMinute(Math.floor(Date.now() / 60000)); }, 60000); return () => clearInterval(t); }, []);
  return React.useMemo(() => depensesPeriodes(pub, Date.now()), [pub, minute]);
}

// `cases` : à l'ordinateur, la bande de chiffres du dessous dit déjà « Dépensé · décembre » : la bande n'y porte que le jour et la semaine (jamais deux fois le
// même nombre) ; « Ce mois » reste dans la feuille, à un toucher.
export function DepensesBande({ lecture = null, cases = PERIODES_JOURNEE }) {
  // (1er janv. 2027) Julien : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça ». Au Gratuit, ces trois totaux se lisaient en clair : un
  // cadenas à leur place (un toucher ouvre l'offre), et aucun montant dans la page ; offre pas encore lue ⇒ « — ».
  const sommes = useSommes(ownerAchats()), lu = useDepenses(), D = sommes === 'oui' ? lu : null, [ouverte, setOuverte] = React.useState('');
  const ferme = sommes === 'non', inclus = ferme ? tr('calculs.inclusCourt', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) }) : '';
  const partielle = !!(lecture && !lecture.complet);
  return (
    <section className="dpb" data-dpb={ferme ? 'ferme' : D ? 'lu' : 'passu'} aria-label={tr('dpb.titre')}>
      <div className="dpb-cases" style={{ '--dpb-n': cases.length }}>
        {/* (1er janv.) Le nom lu EST le texte vu (axe « label-content-name-mismatch ») ; la phrase entière (« 12 € de plus. Hier à 18 h 40 : 30 €. ») suit, pour le lecteur d'écran. */}
        {cases.map((p) => { const x = D && D[p], sous = !x ? '' : partielle ? tr('dpb.pasTout') : x.raison === 'relu' ? tr('dpb.pasRelu') : x.sansPrix ? tr('sa.sansPrixCourt', { n: x.sansPrix }) : x.ecart != null ? texteEcart(x.ecart) : '';
          if (ferme) return (
            <button key={p} type="button" className="sb-touche dpb-case" onClick={() => ouvrirOffres(OFFRE_CIBLE_CALCULS)} data-dpb-case={p} data-calcul-ferme="eur" data-proposer-cible={OFFRE_CIBLE_CALCULS} aria-label={tr('dpb.p.' + p) + ' · ' + inclus}>
              <span className="dpb-lib">{tr('dpb.p.' + p)}</span><b className="dpb-v" aria-hidden="true"><Cadenas taille={16}/></b><span className="dpb-e">{inclus}</span>
            </button>);
          return (
            <button key={p} type="button" className="sb-touche dpb-case" disabled={!D} onClick={() => setOuverte(p)} data-dpb-case={p} data-dpb-total={x ? cents(x.total) : ''} data-dpb-ecart={x && x.ecart != null ? cents(x.ecart) : ''} data-dpb-sans-prix={x ? String(x.sansPrix) : ''}>
              <span className="dpb-lib">{tr('dpb.p.' + p)}</span><b className="dpb-v">{x ? eurCase(x.total) : '—'}</b><span className="dpb-e">{sous || '\u00a0'}</span>{sous && !partielle && !x.sansPrix && x.raison !== 'relu' ? <span className="vrm-sr">{phraseEcart(p, x)}</span> : null}
            </button>); })}
      </div>
      {ouverte && D ? <FeuilleDepenses D={D} depart={ouverte} partielle={partielle} onFermer={() => setOuverte('')}/> : null}
    </section>
  );
}
// La comparaison en une phrase qui dit À QUOI : « 12 € de plus. Hier à 18 h 40 : 30 €. ».
export function phraseEcart(p, x) {
  if (x.raison === 'relu') return tr('cc.raison.pasRelu'); if (x.raison === 'prix') return tr('dpb.pasComparable'); if (x.raison === 'avant' || !x.avant) return tr('dpb.avantPasLu');
  const quand = p === 'jour' ? tr('dpb.q.jour', { h: heure(x.avant.coupe) }) : tr('dpb.q.' + p, { j: jourLong(x.avant.coupe) });
  const e = Math.round(x.ecart * 100);
  return tr(e === 0 ? 'dpb.egal' : e > 0 ? 'dpb.plus' : 'dpb.moins', { m: eur(Math.abs(x.ecart)), quand, a: eur(x.avant.total) });
}
function FeuilleDepenses({ D, depart, partielle, onFermer }) {
  const [p, setP] = React.useState(depart), x = D[p], maxJ = Math.max(0, ...x.jours.map((j) => j.total || 0)), maxC = Math.max(0, ...x.comptes.map((c) => c.total || 0));
  const barre = (v, max) => <span className="dpb-barre" aria-hidden="true"><i style={{ width: (max > 0 && v > 0 ? Math.max(3, Math.round((v / max) * 100)) : 0) + '%' }}/></span>;
  const nA = (y) => (y.n ? tr('sa.nAchats', { n: y.n }) + (y.sansPrix ? ' · ' + tr('sa.sansPrixCourt', { n: y.sansPrix }) : '') : y.total == null ? tr('dpb.pasRelu') : tr('dpb.rien'));
  const stats = () => { onFermer(); try { window.dispatchEvent(new CustomEvent(EVT_OUVRIR_STATS_ACHATS, { detail: { periode: p } })); } catch (_) { /* rien */ } };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('dpb.titre')} detente="pleine" attrs={{ 'data-dpb-feuille': p }}>
      <div className="dpb-f">
        <Segmente libelle={tr('dpb.titre')} valeur={p} onChange={setP} options={PERIODES_JOURNEE.map((k) => ({ cle: k, libelle: tr('dpb.p.' + k), attrs: { 'data-dpb-periode': k } }))}/>
        <div className="dpb-f-tete"><b className="dpb-f-v" data-dpb-f-total={cents(x.total)}>{eur(x.total)}</b><span className="dpb-f-n">{nA(x)}</span>
          <p className="dpb-f-e" data-dpb-phrase="">{phraseEcart(p, x)}{partielle ? ' · ' + tr('dpb.enLecture') : ''}</p></div>
        {p !== 'jour' ? <><h3 className="dpb-f-t">{tr('dpb.parJour')}</h3>
          <ul className="dpb-l" data-dpb-jours={String(x.jours.length)}>{x.jours.map((j) => <li key={j.de} className={j.n ? '' : 'est-vide'} data-dpb-jour={cents(j.total)}><span className="dpb-l-nom">{maj(jourLong(j.de))}</span>{barre(j.total, maxJ)}<b>{j.n || j.total == null ? eur(j.total) : eur(0)}</b><span className="dpb-l-n">{nA(j)}</span></li>)}</ul></> : null}
        {x.comptes.length ? <><h3 className="dpb-f-t">{tr('sa.parCompte')}</h3>
          <ul className="dpb-l" data-dpb-comptes={String(x.comptes.length)}>{x.comptes.map((c) => <li key={c.site + c.compte} data-dpb-compte={cents(c.total)}><span className="dpb-l-nom">{c.site !== 'hors' ? <LogoSite site={c.site} taille={16}/> : null}<span>{c.compte || (c.site === 'hors' ? tr('sa.hors') : nomPlateforme(c.site) || tr('sa.sansCompte'))}</span></span>{barre(c.total, maxC)}<b>{eur(c.total)}</b><span className="dpb-l-n">{nA(c)}</span></li>)}</ul></> : null}
        <button type="button" className="sb-touche dpb-stats" onClick={stats} data-dpb-stats="">{tr('dpb.stats')}</button>
      </div>
    </Feuille>
  );
}
export default DepensesBande;
