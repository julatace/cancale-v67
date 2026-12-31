// ═══════════════════════════════════════════════════════════════════════════
// LE CLASSEMENT, REFAIT (31 déc. 2026) — Julien : « atroce, moche, ça donne pas envie »
// ═══════════════════════════════════════════════════════════════════════════
// UNE forme pour les six critères (« Ventes » de la 019 et les cinq du palmarès 068) : avant, deux tableaux recopiés.
// Rien n'est calculé ici sauf l'écart avec la place du dessus (deux nombres déjà montrés, soustraits) ; rien de plus que ce que la
// base rend déjà à tous les inscrits : pseudo, ville, photo Discord choisie, rang, valeur PARTAGÉE. Pas su ⇒ « — ».
//
// Deux propositions, même contenu (`VARIANTE`) :
//   'podium' : les trois premiers en scène (photos, marches), ta place, puis la suite ;
//   'course' : une seule liste, une barre par membre à l'échelle du premier : l'écart se voit d'un coup d'œil.
// `?classement=course` montre l'autre à Julien sans rien changer pour les membres. La non choisie sera retirée.
import React from 'react';
import { tr } from '../i18n/index.js';
import { valeurTexte, CRITERES_EUROS } from './Palmares.jsx';
import './classement.css';

export const VARIANTE = 'podium';
const varianteIci = () => { try { const v = new URLSearchParams(window.location.search).get('classement'); return v === 'course' || v === 'podium' ? v : VARIANTE; } catch (_) { return VARIANTE; } };

const lu = (v) => v !== null && v !== undefined && Number.isFinite(Number(v));
// Ce qu'il manque pour rejoindre la place juste au-dessus : { pseudo, ecart } ou null (premier, pas classé, une valeur partielle ou pas lue).
export function versLaPlaceDuDessus(lignes, moi) {
  if (!moi || !Number.isFinite(moi.rang) || moi.rang <= 1 || !lu(moi.valeur) || moi.manque > 0) return null;
  const devant = (lignes || []).filter((l) => !l.moi && Number.isFinite(l.rang) && l.rang < moi.rang && lu(l.valeur)).sort((a, b) => b.rang - a.rang)[0];
  if (!devant || devant.manque > 0) return null;
  const ecart = Math.round((Number(devant.valeur) - Number(moi.valeur)) * 100) / 100;
  return ecart > 0 ? { pseudo: devant.pseudo, ecart } : null;
}

export default function TableauClassement({ critere, titre, periode, n, lignes, moi, inscrit = null, Avatar, famille = 'pm', pied = null, attrs = null }) {
  const v = varianteIci();
  const val = (l) => valeurTexte(critere, l.valeur);
  const auMoins = (l) => (l.manque > 0 && lu(l.valeur) ? <small className="cr-aumoins" title={tr('pm.manque', { n: l.manque })}>{tr('pm.auMoins')} </small> : null);
  const podium = v === 'podium' && n >= 2 ? lignes.filter((l) => l.rang !== null && l.rang <= 3).slice(0, 3) : [];
  const suite = lignes.filter((l) => !podium.includes(l));
  const max = Math.max(0, ...lignes.map((l) => (lu(l.valeur) ? Number(l.valeur) : 0)));
  const dessus = versLaPlaceDuDessus(lignes, moi);
  const ligneMoi = lignes.find((l) => l.moi) || moi;
  return (
    <section className="cr" data-cr={v} data-cr-critere={critere} data-cr-n={n} aria-label={titre} {...(attrs || {})}>
      <header className="cr-tete"><h2>{titre}</h2><p>{periode} · {tr('l13.cm.nMembres', { n })}</p></header>
      {podium.length ? <ol className="cr-podium" data-n={podium.length} aria-label={tr('td.premieresPlaces')}>
        {podium.map((l, i) => <li key={l.pid} className={'cr-marche m' + (i + 1)} data-moi={l.moi ? '' : undefined} {...{ ['data-' + famille + '-podium']: l.rang }}>
          <span className="cr-photo">{Avatar ? <Avatar profil={l} grand/> : null}</span>
          <b className="cr-nom" title={l.pseudo}>{l.moi ? tr('cr.toi') : l.pseudo}</b>
          <small className="cr-ville">{l.ville || '\u00a0'}</small>
          <span className="cr-socle"><b className="cr-val">{auMoins(l)}{val(l)}</b><span className="cr-rang">{l.rang}</span></span>
        </li>)}
      </ol> : null}
      {moi ? <div className="cr-moi" data-cr-moi={moi.rang === null ? 'sans-rang' : moi.rang} {...{ ['data-' + (famille === 'pm' ? 'pm-moi' : 'cm-rang-moi')]: moi.rang === null ? 'sans-rang' : moi.rang }}>
        <span className="cr-photo">{Avatar && ligneMoi ? <Avatar profil={ligneMoi}/> : null}</span>
        <span className="cr-moi-t"><b>{moi.rang === null ? tr('cr.pasEncore') : tr('cr.taPlace', { rang: tr(moi.rang === 1 ? 'l13.cm.rang1' : 'l13.cm.rang', { n: moi.rang }), n })}</b>
          <small>{moi.rang === 1 ? tr('cr.premier') : dessus ? tr(CRITERES_EUROS.has(critere) ? 'cr.encoreEuros' : 'cr.encore.' + critere, { n: dessus.ecart, m: valeurTexte(critere, dessus.ecart), pseudo: dessus.pseudo }) : tr('cr.continue')}</small></span>
        <b className="cr-val">{auMoins(moi)}{val(moi)}</b>
      </div> : inscrit === false ? <p className="cr-note" data-pm-moi="absent">{tr('cr.absent')}</p> : null}
      {suite.length ? <ol className="cr-liste" data-cr-liste={suite.length}>
        {suite.map((l) => <li key={l.pid} className="cr-ligne" data-moi={l.moi ? '' : undefined} {...{ ['data-' + famille + '-ligne']: l.pid, ['data-' + famille + '-rang']: l.rang === null ? 'sans' : l.rang, 'data-cm-ligne-ventes': famille === 'cm' ? l.valeur : undefined, 'data-cm-ligne-moi': famille === 'cm' ? (l.moi ? 'oui' : 'non') : undefined }}>
          <span className="cr-rang">{l.rang === null ? '—' : l.rang}</span>
          <span className="cr-photo">{Avatar ? <Avatar profil={l}/> : null}</span>
          <span className="cr-qui"><b>{l.moi ? tr('cr.toi') : l.pseudo}</b><small>{l.ville || '\u00a0'}</small>
            {v === 'course' ? <i className="cr-barre" aria-hidden="true"><i style={{ width: (max > 0 && lu(l.valeur) ? Math.max(2, (Number(l.valeur) / max) * 100) : 0) + '%' }}/></i> : null}</span>
          <span className="cr-val" {...(famille === 'pm' ? { 'data-pm-valeur': l.valeur === null ? 'pas-su' : l.valeur, 'data-pm-manque': l.manque || 0 } : {})}>{auMoins(l)}{val(l)}</span>
        </li>)}
      </ol> : null}
      {pied}
    </section>
  );
}
