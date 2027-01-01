// ════════════════════════════════════════════════════════════════════════════
//  LA LIGNE DE TEMPS — le rendu (14 nov., idée 154). La règle : ./ligneDeTemps.js.
//  Dans la fiche de la paire, l'onglet « Dans l'ordre » (à côté de « Par étape ») :
//  une ligne verticale, un point par événement PROUVÉ, sa date, ce qui s'est passé,
//  sa preuve en petit. Ce qui est prouvé sans date : « Date inconnue », en bas.
//  Ce qui n'a pas pu être lu est NOMMÉ (« Pas encore lu »), jamais caché.
//  Neutre : aucune couleur (§7) — l'encre, le point de la dernière étape porte la diode.
//  Deux paires sous ce N° : aucune ligne de temps (on ne mélange pas deux histoires, §5) — c'est dit.
// ════════════════════════════════════════════════════════════════════════════
import { nommeCachee } from '../plateformesVisibles.js';
import React from 'react';
import { tr, date as dateLoc, monnaie } from '../i18n/index.js';
import { ligneDeTemps, studioDe, rangementDuNumero } from './ligneDeTemps.js';
import './idees.css';

const quand = (iso) => dateLoc(iso, { day: 'numeric', month: 'short', year: 'numeric' });
const PREUVE_CLE = { clic: 'lt.src.clic', livraison: 'lt.src.livraison', studio: 'lt.src.studio', moderation: 'lt.src.moderation', clicRetour: 'lt.src.clicRetour', rangement: 'lt.src.rangement', journal: 'lt.src.journal', repubJournal: 'lt.src.repubJournal' };

// (1er janv. 2027) Un site caché (Leboncoin, Vestiaire : 30 déc.) ne se nomme pas : l'événement reste, « un autre site ».
const siteMontre = (s) => (s && nommeCachee(s) ? tr('je.q.autreSite') : s || '');
export function libelle(e) {
  if (e.quoi === 'photographiee') return tr('lt.photos', { n: e.n || 1 });
  // (15 nov.) Une offre dit son état lu (acceptée, refusée…) ; une republication, qu'elle garde le N°.
  const base = tr('lt.quoi.' + e.quoi, { site: siteMontre(e.site) });
  // (29 nov., lot parcours-recherche) un geste fait SEUL par l'extension (règle allumée par lui) le dit.
  if (e.auto && e.statut) return `${base} · ${tr('lt.offre.' + e.statut)} · ${tr('lt.auto')}`;
  if (e.auto) return `${base} · ${tr('lt.auto')}`;
  if (e.statut) return `${base} · ${tr('lt.offre.' + e.statut)}`;
  if (e.memeNumero) return `${base} · ${tr('lt.memeNumero')}`;
  // (11 déc., décision de Julien) Le N° changé (doublon réglé…) se DIT ici, passivement : « N° changé : 5 → 10 » — plus de carte « à écrire ».
  if (e.quoi === 'renumerotee' && e.de && e.vers) return tr('nsug.changeSans', { de: e.de, vers: e.vers });
  return base;
}
export function montant(e) {
  if (e.montant == null) return '';
  if (e.avant != null && (e.quoi === 'baisse' || e.quoi === 'hausse')) return `${monnaie(e.avant)} → ${monnaie(e.montant)}`;
  return monnaie(e.montant);
}
export function preuve(e) {
  if (e.source === 'vinted') return [tr('lt.src.vinted'), e.preuve].filter(Boolean).join(' · ');
  // (29 nov.) Le dépôt prouvé par le transporteur (le n° de SON bordereau) : la preuve le dit.
  if (e.transporteur) return [tr('lt.src.transporteur'), e.preuve].filter(Boolean).join(' · ');
  const p = PREUVE_CLE[e.preuve] ? tr(PREUVE_CLE[e.preuve]) : (e.preuve || '');
  // (15 nov.) Le vendeur de l'achat, tel que l'achat relié l'a gardé (jamais deviné).
  return e.vendeur ? [tr('lt.chez', { vendeur: e.vendeur }), p].filter(Boolean).join(' · ') : p;
}

// (1er déc., lot frise) LES LIGNES DE LA FRISE DE LA FICHE (src/natif/ecrans/Fiche.jsx) : les MÊMES mots que « Dans l'ordre »
// (`libelle`, `montant`, `preuve`) sur la frise rangée par `friseFiche`. `dateCourte(ms)` : la date de la fiche.
// Rend { lignes: [{ cle, quoi, titre, date, at, montant, reste, sue }], pasSu: texte | '' }.
const PAS_SU_FRISE = { recue: 'lt.pasSu.recue', studio: 'lt.pasSu.studio', crees: 'lt.pasSu.crees', moderation: 'lt.pasSu.moderation', rangement: 'lt.pasSu.rangement', gestes: 'lt.pasSu.gestes' };
const SITE_DANS_TITRE = ['publiee', 'vueEnLigne', 'republiee', 'vendue'];
// (14 déc., finition — audit visuel #14) LA SOURCE D'UNE LIGNE DE LA FRISE, LISIBLE. La preuve garde ses identifiants (« annonce
// 7000000002 », « fiche 7100000002 », « transaction 23000000002 ») : ils restent dans la bulle (title) et dans `data-fiche-hist-ids`,
// l'écran dit la source en mots (la vue de la fiche ne porte aucune règle : elle dessine `resteTexte`) (« ton annonce », « ta fiche VRM »). Rien n'est retiré de l'identité (§5) : seulement de la vue.
const ID_PREUVE = /^(fiche|annonce|transaction|commande)\s+[\w-]*\d{5,}[\w-]*$/i;
const MOT_SOURCE = { fiche: 'fd.src.fiche', annonce: 'fd.src.annonce', transaction: 'fd.src.transaction', commande: 'fd.src.transaction' };
export function sourceLisible(reste) {
  const morceaux = String(reste || '').split(' · ').map((x) => x.trim()).filter(Boolean);
  const ids = morceaux.filter((x) => ID_PREUVE.test(x));
  if (!ids.length) return { texte: String(reste || ''), ids: '' };
  const mots = morceaux.filter((x) => !ID_PREUVE.test(x));
  const texte = mots.length ? mots.join(' · ') : [...new Set(ids.map((x) => tr(MOT_SOURCE[x.split(/\s+/)[0].toLowerCase()])))].join(' · ');
  return { texte, ids: ids.join(' · ') };
}

export function lignesFrise(frise, dateCourte) {
  if (!frise) return { lignes: [], pasSu: '' };
  const lignes = frise.lignes.map((e) => ({ cle: e.quoi + ':' + e.ordre, quoi: e.quoi, titre: libelle(e) + (e.place ? ' · ' + e.place : ''), date: e.sue ? dateCourte(Date.parse(e.at)) : '', at: e.sue ? e.at : '',
    montant: montant(e), reste: [e.site && !SITE_DANS_TITRE.includes(e.quoi) ? siteMontre(e.site) : '', preuve(e)].filter(Boolean).join(' · '), sue: e.sue }))
    .map((l) => { const src = sourceLisible(l.reste); return { ...l, resteTexte: src.texte, resteIds: src.ids, resteBulle: src.ids ? tr('fd.src.ids', { ids: src.ids }) : '' }; });
  const pasSu = frise.pasSu.length ? tr('fd.frise.pasLu', { quoi: frise.pasSu.map((r) => (PAS_SU_FRISE[r] ? tr(PAS_SU_FRISE[r]) : r)).join(', ') }) : '';
  return { lignes, pasSu };
}

// La clé d'un événement : son identité (sorte, date, annonce ou transaction), le rang seulement pour départager.
const cleEv = (e, i) => `${e.quoi}|${e.at || ''}|${e.id || ''}|${e.preuve || ''}|${i}`;
const Ev = ({ e, dernier, double }) => (
  <li className={'vrm-lt-ev' + (dernier ? ' is-dernier' : '')} data-lt-quoi={e.quoi} data-lt-auto={e.auto ? '1' : undefined} data-lt-transporteur={e.transporteur ? '1' : undefined} data-lt-date={e.at || ''} data-lt-site={siteMontre(e.site) || undefined} data-lt-id={e.id || undefined} data-lt-statut={e.statut || undefined}>
    <span className="vrm-lt-point" aria-hidden="true"/>
    <span className="vrm-lt-corps">
      {e.at ? <time className="vrm-lt-date" dateTime={e.at}>{quand(e.at)}</time> : null}
      <span className="vrm-lt-quoi"><b>{libelle(e)}</b>{!double && montant(e) ? <span className="vrm-lt-montant" data-lt-montant={e.montant}>{montant(e)}</span> : null}</span>
      {preuve(e) ? <small className="vrm-lt-preuve" data-lt-preuve="">{preuve(e)}</small> : null}
    </span>
  </li>
);

// (1er déc., lot frise) LA LECTURE de la ligne de temps, partagée : cette vue (« Tout voir ») et la frise de la fiche
// (src/FichePaire.jsx → src/natif/ecrans/Fiche.jsx) appellent LA MÊME règle avec les MÊMES sources — une seule règle (§5).
// h : `histoireArticle` · extra : { reception, crees, lireStudio(cle) → Promise<rows|null>, … } · rend { lt, studio }.
export function useLigneDeTemps(h, extra = {}) {
  const cle = h && h.num ? String(h.num) : '';
  const [studio, setStudio] = React.useState(undefined);
  React.useEffect(() => {
    if (!cle || typeof extra.lireStudio !== 'function') return undefined;
    let vivant = true;
    Promise.resolve(extra.lireStudio(cle)).then((rows) => { if (vivant) setStudio(studioDe(rows)); }).catch(() => { if (vivant) setStudio(null); });
    return () => { vivant = false; };
  }, [cle, extra.lireStudio]);
  // (23 nov., lot historique-paire) la case du Stock de CE N° (`vrm_fiches_neuves`, par la clé du N°) ; `undefined` = pas demandé.
  const rangement = React.useMemo(() => { if (extra.fichesNeuves === undefined) return undefined; try { return rangementDuNumero(extra.fichesNeuves, cle, extra.cleNum, extra.slots); } catch (_) { return null; } }, [extra.fichesNeuves, cle, extra.cleNum, extra.slots]);
  // (29 nov., lot parcours-recherche) + le journal des gestes de l'extension et celui des republications (par identifiant d'annonce).
  const lt = React.useMemo(() => ligneDeTemps(h, { reception: extra.reception, crees: extra.crees, studio, ids: extra.ids, txs: extra.txs, moderation: extra.moderation, retours: extra.retours, rangement, gestes: extra.gestes, repubs: extra.repubs }),
    [h, extra.reception, extra.crees, studio, extra.ids, extra.txs, extra.moderation, extra.retours, rangement, extra.gestes, extra.repubs]);
  return { lt, studio };
}

// h : `histoireArticle` · extra : { reception, crees, lireStudio(cle) → Promise<rows|null> }
export default function LigneDeTemps({ h, extra = {} }) {
  const cle = h && h.num ? String(h.num) : '';
  const { lt, studio } = useLigneDeTemps(h, extra);
  if (!lt) return null;
  const double = !!(h && h.double);
  const PAS_SU = { recue: 'lt.pasSu.recue', studio: 'lt.pasSu.studio', crees: 'lt.pasSu.crees', moderation: 'lt.pasSu.moderation', rangement: 'lt.pasSu.rangement', gestes: 'lt.pasSu.gestes' };
  const pasSu = lt.pasSu.map((r) => (PAS_SU[r] ? tr(PAS_SU[r]) : r));
  return (
    <section className="vrm-idees vrm-lt" aria-label={tr('lt.titre')} data-ligne-temps={cle} data-lt-n={lt.evenements.length} data-lt-sans-date={lt.sansDate.length} data-lt-studio={studio === undefined ? 'encours' : studio === null ? 'passu' : String(studio.dates.length)}>
      {double ? <p className="vrm-lt-note" data-lt-double="">{tr('lt.double')}</p> : null}
      {double ? null : lt.evenements.length ? (
        <ol className="vrm-lt-liste">{lt.evenements.map((e, i) => <Ev key={cleEv(e, i)} e={e} double={double} dernier={i === lt.evenements.length - 1}/>)}</ol>
      ) : <p className="vrm-lt-note" data-lt-vide="">{tr('lt.vide')}</p>}
      {!double && lt.sansDate.length ? (<>
        <h4 className="vrm-lt-sous">{tr('lt.sansDate')}</h4>
        <ol className="vrm-lt-liste is-sans-date" data-lt-groupe="sans-date">{lt.sansDate.map((e, i) => <Ev key={cleEv(e, i)} e={e} double={double}/>)}</ol>
      </>) : null}
      {!double && pasSu.length ? <p className="vrm-lt-note" data-lt-pas-su={lt.pasSu.join('|')}>{tr('lt.pasSu.titre')} : {pasSu.join(' · ')}.</p> : null}
    </section>
  );
}

// L'onglet de la fiche : « Par étape » (le parcours d'avant) · « Dans l'ordre » (la ligne de temps).
// Le choix est un confort de CET appareil (rien de synchronisé, rien d'écrit dans la base).
const CLE_VUE = 'vrm_fiche_vue_temps';
// (15 nov.) L'historique complet, demandé par Julien sur la fiche : « Dans l'ordre » (la frise datée) est la vue
// par défaut ; « Par étape » reste un choix de CET appareil.
const lireVue = () => { try { return localStorage.getItem(CLE_VUE) === 'etapes' ? 'etapes' : 'temps'; } catch (_) { return 'temps'; } };
export function useVueFiche() {
  const [vue, setVue] = React.useState(lireVue);
  const poser = React.useCallback((v) => { setVue(v); try { localStorage.setItem(CLE_VUE, v); } catch (_) {} }, []);
  return [vue, poser];
}
export function OngletsFiche({ vue, onVue }) {
  return (
    <div className="vrm-idees sb-segment vrm-lt-onglets" role="group" aria-label={tr('lt.titre')} data-fiche-vue={vue}>
      <button type="button" className="sb-touche" aria-pressed={vue === 'etapes'} data-fiche-vue-choix="etapes" onClick={() => onVue('etapes')}>{tr('lt.vue.etapes')}</button>
      <button type="button" className="sb-touche" aria-pressed={vue === 'temps'} data-fiche-vue-choix="temps" onClick={() => onVue('temps')}>{tr('lt.vue.temps')}</button>
    </div>
  );
}
