// ── « ANNULÉS ET RETOURS » — Achats v3 (8 déc. — Julien : « mets aussi les annulés avec ceux qui n'ont pas été récupérés et qui sont
// retournés au vendeur, comme ça c'est plus carré ») ─────────────────────────────────────────────────────────────────────────────
// UN bloc remplace la carte « Argent à revenir » et le lien « N remboursés ou plus anciens › ». AUCUNE règle ici : les lignes et le
// total viennent de src/annulesRetours.js `annulesEtRetours` (le retour PROUVÉ par identité, l'annulation dite par LA règle du coût,
// le remboursement LU ; « au moins » et le manque nommé, jamais un faux 0).
// En-tête : « Annulés et retours », le nombre, « X € à revenir » et « ? » (pourquoi, et ce qui n'est pas su). Une rangée par achat :
// la vignette (photo, sinon la chaussure), le titre, la trace en trois étapes (Annulé ou Reparti → Remboursement en cours →
// Remboursé : trois points, le mot de l'étape où il en est), le montant à droite ; la rangée ouvre la conversation de LA commande.
// Ce qui attend son argent d'abord ; « Remboursé » de plus de 30 jours sous « Plus anciens › » (une feuille, les mêmes rangées).
// Téléphone : sous la liste (là où était la carte d'argent). Ordinateur : la première carte de la colonne de droite.
import React from 'react';
import { tr, monnaie, localeCourante } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { ListeGroupee, LigneListe, BoutonTexteV3 } from '../v3.jsx';
import { argentARevenir } from '../../argentARevenir.js';
import { VignetteV4 } from '../v4.jsx';   // (10 déc.) la MÊME vignette vide que les autres rangées d'Achats

const euros = (c) => (c == null ? '—' : monnaie(c / 100));
const SansPhoto = () => <span className="av3-sans-photo" aria-hidden="true"><VignetteV4 src="" taille={0}/></span>;   // (17 déc.) la vignette de Ventes (case grise, silhouette), plus un trait sur le fond

// (20 déc. soir, Julien : « les colis marqués retirés … s'ils ont été marqués retournés ») `quandRetour(tx)` : la date du retour
// DITE par le transporteur (ms, `pickupUnion.txRepartisAt`), posée après « Reparti » ; pas lue ⇒ rien (jamais une date inventée).
const jourRetour = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
function Trace({ l, quandRetour = null }) {
  const faites = l.etat === 'rembourse' ? 3 : 2;
  const mot = l.etat === 'rembourse' ? tr('av3.ar.rembourse') : l.etat === 'partiel' ? tr('av3.ar.partiel') : tr('av3.ar.enCours');
  const msR = l.sorte !== 'annule' && typeof quandRetour === 'function' ? quandRetour(String(l.tx)) : null;
  const etapes = [l.sorte === 'annule' ? tr('av3.ar.annule') : (msR ? tr('av3.ar.repartiLe', { date: jourRetour(msR) }) : tr('av3.ar.reparti')), tr('av3.ar.enCours'), tr('av3.ar.rembourse')];
  return (
    <span className="av3-ar-trace" data-ar-etapes={String(faites)} aria-label={etapes.map((e, i) => (i < faites ? '✓ ' : '') + e).join(' → ')}>
      {/* (10 déc.) Plus de trois points « ●●● » devant le mot (lus comme un compte masqué) : l'étape se dit en mots. */}
      <span aria-hidden="true">{etapes[0] + ' · ' + mot}</span>
    </span>
  );
}

function Rangee({ l, titreDe, lienDe, photoDe, Photo, quandRetour = null }) {
  let src = ''; try { src = (l.o && photoDe(l.o)) || ''; } catch (_) { src = ''; }
  let href = ''; try { href = (l.o && lienDe(l.o)) || ''; } catch (_) { href = ''; }
  const ouvrir = href ? () => { try { window.open(href, '_blank', 'noopener'); } catch (_) { /* rien */ } } : null;
  return (
    <LigneListe image={src && Photo ? Photo(src) : <SansPhoto/>} titre={(l.o && titreDe(l.o)) || tr('av.sansTitre')} sous={<Trace l={l} quandRetour={quandRetour}/>}
      valeur={euros(l.montantC)} onClick={ouvrir}
      attrs={{ 'data-ar-tx': l.tx, 'data-ar-sorte': l.sorte, 'data-ar-etat': l.etat, 'data-ar-montant': l.montantC == null ? '' : String(l.montantC), 'data-ar-recent': l.recent ? '1' : '0' }}/>
  );
}

// d : `annulesEtRetours(...)` — undefined en lecture (rien, la place n'est pas prise), { lignes, total, retoursPasSus }.
// (10 déc., trois états) `garder` : Set des n° montrés par la case « Annulés » (les comptes et plateformes cochés) — le bloc ne
// montre QUE ceux-là, et « à revenir » est refait sur ses retours (la même règle, `argentARevenir`) : le nombre de la case et ses
// rangées sont les mêmes. `sansNombre` : le nombre est déjà sur la case (jamais deux fois le même nombre sur un écran).
export default function AnnulesRetours({ d: d0, titreDe = (o) => (o && o.title) || '', lienDe = () => '', photoDe = () => '', Photo = null, ordi = false, garder = null, sansNombre = false, caseA = '', quandRetour = null }) {
  // (10 déc. après-midi, quatre cases) `caseA` : 'annules' (les annulés et remboursés sans retour) ou 'retours' (les colis repartis
  // chez le vendeur) — le titre et le « ? » du bloc disent SA case ; '' : le bloc entier d'avant (« Annulés et retours »).
  const titreBloc = caseA === 'annules' ? tr('av3.ar.tAnnules') : caseA === 'retours' ? tr('av3.ar.tRetours') : tr('av3.ar.titre');
  const pourquoiBloc = caseA === 'annules' ? tr('av3.ar.pAnnules') : caseA === 'retours' ? tr('av3.ar.pRetours') : tr('av3.ar.pourquoi');
  const [q, setQ] = React.useState(false);
  const [anciensOuverts, setAnciensOuverts] = React.useState(false);
  const d = d0 && Array.isArray(d0.lignes) && garder ? (() => {
    const lignes = d0.lignes.filter((l) => garder.has(String(l.tx)));
    if (lignes.length === d0.lignes.length) return d0;
    const ret = lignes.filter((l) => l.sorte === 'retour' && l.suivi).map((l) => l.suivi);
    return { ...d0, lignes, total: d0.total ? argentARevenir(ret) : d0.total };
  })() : d0;
  if (!d || !Array.isArray(d.lignes) || (!d.lignes.length && !d.retoursPasSus)) return null;
  const T = d.total;
  const recents = d.lignes.filter((l) => l.recent);
  const anciens = d.lignes.filter((l) => !l.recent);
  // « X € à revenir » : la somme des retours pas encore remboursés, sur ce qui est SU. Rien n'attend ⇒ rien à dire (jamais « 0 € »
  // pour « on ne sait pas » : les remboursements pas lus ⇒ « — »).
  const montant = d.retoursPasSus ? '—' : T && T.n ? (T.eurC == null ? '—' : T.pasSu ? tr('rv.auMoins', { m: euros(T.eurC) }) : euros(T.eurC)) : '';
  const manque = d.retoursPasSus ? tr('av3.ar.passu') : T && T.pasSu ? tr('av3.ar.manque', { manque: tr('rv.pasSu', { n: T.pasSu }) }) : '';
  const props = { titreDe, lienDe, photoDe, Photo, quandRetour };
  return (
    <section className={'av3-ar' + (ordi ? ' av3-ar-ordi av3-carte' : '')} aria-label={titreBloc} data-ar-case={caseA || undefined}
      data-ar="" data-ar-n={String(d.lignes.length)} data-ar-eur={!d.retoursPasSus && T && T.n && T.eurC != null ? String(T.eurC) : ''} data-ar-pas-su={d.retoursPasSus ? 'tout' : String((T && T.pasSu) || 0)}
      data-ar-au-moins={!d.retoursPasSus && T && T.pasSu ? '1' : '0'}>
      <div className="av3-ar-tete">
        <div className="av3-ar-textes">
          <h3 className="av3-ar-titre"><span>{titreBloc}</span>{sansNombre ? null : <span className="av3-ar-n">{d.lignes.length}</span>}</h3>
          {montant ? <b className="av3-ar-eur" data-ar-a-revenir="">{tr('av3.ar.aRevenir', { m: montant })}</b> : null}
        </div>
        <button type="button" className="av3-ar-q" aria-expanded={q ? 'true' : 'false'} aria-label={tr('natif.pourquoi')} onClick={() => setQ(!q)} data-ar-q="">?</button>
      </div>
      {q ? <p className="av3-ar-pourquoi" data-ar-pourquoi="">{pourquoiBloc}{manque ? ' ' + manque : ''}</p> : null}
      {recents.length ? (
        <ListeGroupee attrs={{ 'data-av3-liste': 'annules-retours' }}>
          {recents.map((l) => <Rangee key={l.tx} l={l} {...props}/>)}
        </ListeGroupee>
      ) : null}
      {anciens.length ? (
        <>
          <BoutonTexteV3 className="av3-anciens" onClick={() => setAnciensOuverts(true)} attrs={{ 'aria-haspopup': 'dialog', 'aria-expanded': anciensOuverts ? 'true' : 'false', 'data-ar-anciens': String(anciens.length) }}>
            {tr('av3.ar.anciens', { n: anciens.length })}<span aria-hidden="true">{' ›'}</span>
          </BoutonTexteV3>
          <Feuille ouverte={anciensOuverts} onFermer={() => setAnciensOuverts(false)} titre={tr('av3.ar.anciensTitre')} attrs={{ 'data-ar-anciens-feuille': '' }}>
            <ListeGroupee>{anciens.map((l) => <Rangee key={l.tx} l={l} {...props}/>)}</ListeGroupee>
          </Feuille>
        </>
      ) : null}
    </section>
  );
}
