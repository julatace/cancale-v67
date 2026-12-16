// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA SECTION « ACHATS » DE MA JOURNÉE (15 déc. 2026 au soir, lot stats-achats) — Julien : « mets les statistiques d'achat dans Ma
//  journée. Je ne sais pas pourquoi tu as fait une rubrique comme ça, ce n'est pas du tout raccord avec le reste. »
//  Le MÊME langage que la page : un titre de groupe (`Lab`), des tuiles (`DuoCases`), la MÊME période que les indicateurs du haut
//  (Jour · Semaine · Mois, `vrm_v4_ind_periode`, src/natif/ecrans/IndicateursJournee.jsx). Rien de nouveau dans la forme.
//  · le coefficient n'est pas encore calculable (lecture, « relier toi-même ? », « tous tes comptes ? ») ⇒ UNE ligne, qui ouvre le
//    parcours dans le détail ;
//  · calculé ⇒ trois rangées de tuiles : coefficient · coût moyen, bénéfice estimé · dépensé, la marque la plus achetée · la plus
//    vendue. Une tuile touchée ouvre le détail (src/natif/ecrans/StatsAchats.jsx, la feuille montée par l'app) sur CETTE période.
//  AUCUN calcul ici : le coefficient vient de `useCoef` (src/achats/coefficientAchats.js), le dépensé de `statsAchats`.
//  RIEN NE BOUGE : la place est tenue avant l'arrivée (src/natif/ecrans/AchatsJourneePlace.jsx, la forme vue la dernière fois).
//  Trois états (§5) : `undefined` en lecture (squelette), `null` pas su (« — »), la valeur.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, monnaie } from '../../i18n/index.js';
import { DuoCases, Lab, ListeChiffres } from '../v4.jsx';
import { statsAchats, EVT_OUVRIR_STATS_ACHATS, PERIODES_JOURNEE } from '../../achats/statsAchats.js';
import { outilsAchats, ownerAchats } from '../../achats/outilsJournee.js';
import { useCoef } from './StatsAchats.jsx';
import { PlaceAchats, poserForme, CLE_PERIODE_JOURNEE } from './AchatsJourneePlace.jsx';
import '../v4-argent.css';

const lirePeriode = () => { try { const v = localStorage.getItem(CLE_PERIODE_JOURNEE); return PERIODES_JOURNEE.includes(v) ? v : 'jour'; } catch (_) { return 'jour'; } };
const deci = (x) => (Number.isInteger(Math.round(Number(x) * 100) / 100) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = (x) => monnaie(Number(x), 'EUR', deci(x));
const fois = (c) => '×' + nombre(c, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const LIGNE_ETAPE = { lecture: 'sa.journee.lecture', relier: 'sa.journee.question', moi: 'sa.journee.question', comptes: 'sa.journee.comptes', attente: 'sa.journee.comptes' };

// LA PÉRIODE DE MA JOURNÉE : le sélecteur Jour · Semaine · Mois du haut range SON choix sur l'appareil ; un toucher sur l'un de ses
// boutons (`data-v4-ind-p`) est suivi ici, sans rien ajouter à son code.
function usePeriodeJournee() {
  const [p, setP] = React.useState(lirePeriode);
  React.useEffect(() => {
    const f = (e) => { const b = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-v4-ind-p]') : null; if (!b) return; const q = b.getAttribute('data-v4-ind-p'); if (PERIODES_JOURNEE.includes(q)) setP(q); };
    const g = () => setP(lirePeriode());
    document.addEventListener('click', f); document.addEventListener('keyup', g);
    return () => { document.removeEventListener('click', f); document.removeEventListener('keyup', g); };
  }, []);
  return p;
}

export default function AchatsJournee() {
  const outils = outilsAchats();
  const owner = ownerAchats();
  const periode = usePeriodeJournee();
  const C = useCoef({ owner, outils, periode });
  const S = React.useMemo(() => (C.P ? statsAchats(C.P, { periode, maintenant: Date.now() }) : C.P), [C.P, periode]);
  const ouvrir = () => { try { window.dispatchEvent(new CustomEvent(EVT_OUVRIR_STATS_ACHATS, { detail: { periode } })); } catch (_) { /* rien */ } };
  const etape = C.etat ? C.etat.etape : 'lecture';
  // Tant que la lecture n'a rien dit (publication, ventes, comptes), la place tenue reste : rien ne s'affiche à moitié.
  const enLecture = C.P === undefined || C.ventes === undefined || (C.parcours && C.parcours.comptes === undefined);
  const forme = enLecture ? null : etape === 'calcul' ? 'tuiles' : 'ligne';
  React.useEffect(() => { if (forme) poserForme(forme); }, [forme]);
  if (!forme) return <PlaceAchats/>;
  if (forme === 'ligne') {
    return (
      <section className="n-sa-journee" data-sa-journee="ligne" data-sa-journee-etape={etape} data-sa-journee-periode={periode}>
        <Lab>{tr('sa.journee.titre')}</Lab>
        <ListeChiffres attrs={{ 'data-sa-journee-ligne': etape }} lignes={[{ cle: 'parcours', libelle: tr(LIGNE_ETAPE[etape] || 'sa.journee.lecture'), valeur: tr('sa.journee.voir'), onClick: ouvrir, attrs: { 'data-sa-journee-ouvrir': 'parcours' } }]}/>
      </section>
    );
  }
  const K = C.K;
  const lu = K !== undefined;
  const v = (x, f) => (!lu ? undefined : x == null ? null : f(x));
  const benef = v(K && K.beneficeEstime, (b) => (K.auPlus ? '≤ ' : '') + (b < 0 ? '−' : '') + eur(Math.abs(b)));
  const depense = S === undefined ? undefined : !S || S.total == null ? null : (S.auMoins ? '≥ ' : '') + eur(S.total);
  const tuile = (cle, valeur, libelle, attrs) => ({ cle, valeur, libelle, onClick: ouvrir, attrs: { 'data-sa-journee-tuile': cle, ...attrs } });
  return (
    <section className="n-sa-journee" data-sa-journee="tuiles" data-sa-journee-periode={periode} data-sa-coef-niveau={K ? K.niveau : ''}
      data-sa-journee-coef={K && K.coef != null ? String(Math.round(K.coef * 10)) : ''} data-sa-journee-cout={K && K.coutMoyen != null ? String(Math.round(K.coutMoyen * 100)) : ''}
      data-sa-journee-benef={K && K.beneficeEstime != null ? String(Math.round(K.beneficeEstime * 100)) : ''} data-sa-journee-depense={S && S.total != null ? String(Math.round(S.total * 100)) : ''}>
      <Lab>{tr('sa.journee.titre')}</Lab>
      <DuoCases cases={[
        tuile('coef', v(K && K.coef, (c) => <><span className="n-lu-seul">{tr('sa.coef.environ') + ' '}</span><span aria-hidden="true">{'≈ '}</span>{fois(c)}</>), tr('sa.journee.coef')),
        tuile('cout', v(K && K.coutMoyen, (c) => '≈ ' + eur(c)), tr('sa.coef.coutMoyen')),
      ]}/>
      <DuoCases cases={[
        tuile('benef', benef, tr('sa.coef.beneficeEstime')),
        tuile('depense', depense, tr('sa.journee.depense')),
      ]}/>
      <DuoCases attrs={{ className: 'n-v4-duo n-sa-j-marques' }} cases={[
        tuile('achetee', v(K && K.topAchetee, (m) => <span translate="no">{m.nom}</span>), tr('sa.coef.plusAchetee'), { 'data-sa-top-achetee': K && K.topAchetee ? K.topAchetee.k : '' }),
        tuile('vendue', v(K && K.topVendue, (m) => <span translate="no">{m.nom}</span>), tr('sa.coef.plusVendue'), { 'data-sa-top-vendue': K && K.topVendue ? K.topVendue.k : '' }),
      ]}/>
    </section>
  );
}
