// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES VRAIS CHOIX DE VINTED DANS LA FICHE (20 déc., catalogue-vinted — Julien : « une liste déroulante pour créer une annonce
// […] pour les marques, les catégories, les tailles, les états, pour tout »).
//   · FeuilleMarques : la liste des marques de Vinted captée de SA page (elle grandit : « liste en cours de remplissage », avec
//     son nombre — jamais dite complète), filtrée à la frappe ; sur l'ordinateur, la recherche apprise de Vinted est rejouée par
//     l'extension (budget de lecture) et ses résultats entrent dans la liste. Rien de capté ⇒ le geste (« Ouvre Vendre… »).
//   · useChampsVinted : le schéma de LA catégorie choisie (`vinted_champs_{id}`) — la fiche montre exactement ses champs.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { Couche, Cherche } from './ChoixArbre.jsx';
import { chercherMarques, fusionMarques, normVinted } from './catalogueVinted.js';
import { lireMarquesVinted, lireChampsVinted, lireCouleursVinted, chercherMarquesExtension } from './catalogueVintedLecture.js';

// undefined (lecture) · null (pas su) · { jamais } · { champs, at }.
export function useChampsVinted(M, catalogId) {
  const [etat, setEtat] = React.useState(undefined);
  React.useEffect(() => {
    if (!catalogId) { setEtat(undefined); return undefined; }
    let vivant = true; setEtat(undefined);
    lireChampsVinted(M, catalogId).then((x) => { if (vivant) setEtat(x === undefined ? null : x); }, () => { if (vivant) setEtat(null); });
    return () => { vivant = false; };
  }, [catalogId]);   // eslint-disable-line react-hooks/exhaustive-deps
  return etat;
}
// Les marques : undefined · null · { jamais } · { marques, n, at, appris } ; `ajouter(l)` fait entrer des résultats de recherche.
export function useMarquesVinted(M) {
  const [etat, setEtat] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; lireMarquesVinted(M).then((x) => { if (vivant) setEtat(x === undefined ? null : x); }, () => { if (vivant) setEtat(null); }); return () => { vivant = false; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const ajouter = React.useCallback((l) => setEtat((o) => { const base = o && o.marques ? o.marques : {}; const f = fusionMarques(base, (l || []).map((x) => [x.id, x.t])); return { ...(o && o.marques ? o : { appris: true, at: '' }), marques: f.marques, n: f.n }; }), []);
  return [etat, ajouter];
}
export function useCouleursVinted(M) {
  const [c, setC] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; lireCouleursVinted(M).then((x) => { if (vivant) setC(x); }, () => { if (vivant) setC(null); }); return () => { vivant = false; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return c;
}

export function FeuilleMarques({ M, etat, ajouter, choisie, depart = '', onChoisir, onFermer }) {
  const [q, setQ] = React.useState(depart);
  const [cherche, setCherche] = React.useState({ q: '', en: false, dit: '' });
  // Sur SA frappe (2 lettres, 0,7 s sans taper), la recherche de Vinted apprise de sa page, rejouée par l'extension.
  React.useEffect(() => {
    const t = String(q || '').trim();
    if (t.length < 2 || !(etat && etat.marques)) return undefined;
    let vivant = true;
    const h = setTimeout(async () => {
      setCherche({ q: t, en: true, dit: '' });
      const r = await chercherMarquesExtension(M, t);
      if (!vivant) return;
      if (r && r.marques) { ajouter(r.marques); setCherche({ q: t, en: false, dit: '' }); }
      else setCherche({ q: t, en: false, dit: r && r.code === 'pas-appris' ? tr('cv.marques.pasAppris') : '' });
    }, 700);
    return () => { vivant = false; clearTimeout(h); };
  }, [q]);   // eslint-disable-line react-hooks/exhaustive-deps
  let corps;
  if (etat === undefined) corps = <p className="atv-note" aria-busy="true" data-cv-marques="lecture">{tr('fs.lecture')}</p>;
  else if (etat === null) corps = <p className="atv-note" data-cv-marques="pas-su">{tr('fs.pasLu')}</p>;
  else if (etat.jamais || !etat.n) corps = (
    <div className="fs-vide" data-cv-marques="jamais">
      <span className="atv-ligne-ic fs-vide-ic"><Glyphe nom="info" taille={16}/></span>
      <p className="fs-vide-txt"><b>{tr('cv.marques.jamais')}</b><small>{tr('cv.marques.jamaisSous')}</small></p>
    </div>);
  else {
    const l = chercherMarques(etat.marques, q, 80);
    corps = <>
      <p className="atv-note atv-note-gauche" data-cv-marques-n={String(etat.n)} data-cv-complet="0">{tr('cv.marques.enCours', { n: etat.n })}</p>
      <div className="atv-liste fs-liste" data-cv-marques="liste" data-fs-n={String(l.length)}>
        {l.map((x) => { const oui = Number(choisie) === Number(x.id); return (
          <button key={x.id} type="button" className="atv-ligne atv-ligne-bouton fs-ligne" onClick={() => onChoisir(x)} data-cv-marque={String(x.id)} aria-pressed={oui}>
            <span className="atv-ligne-txt"><b>{x.t}</b></span>{oui ? <Glyphe nom="check" taille={16}/> : null}
          </button>); })}
        {!l.length ? <p className="atv-note" data-cv-marques-aucune="">{cherche.en ? tr('fs.lecture') : tr('cv.marques.aucune', { q: String(q).trim() })}</p> : null}
      </div>
      {cherche.dit ? <p className="atv-note atv-note-gauche" role="status" data-cv-marques-dit="">{cherche.dit}</p> : null}
    </>;
  }
  return (
    <Couche quoi="marques:vinted" titre={tr('cv.marques.titre')} sous={tr('cv.marques.sous')} onFermer={onFermer}>
      {etat && etat.n ? <Cherche valeur={q} onChange={setQ} etiquette={tr('cv.marques.chercher')}/> : null}
      {corps}
    </Couche>);
}
// La marque de la fiche dans la liste de Vinted : SON choix (même nom) ou le nom tapé, exact et unique. { id, t } ou null.
export function marqueDansListe(etat, choix, nom) {
  if (choix && Number(choix.brand_id) > 0 && normVinted(choix.brand) === normVinted(nom)) return { id: Number(choix.brand_id), t: String(choix.brand) };
  if (!etat || !etat.marques || !normVinted(nom)) return null;
  const l = Object.entries(etat.marques).filter(([, t]) => normVinted(t) === normVinted(nom));
  return l.length === 1 ? { id: Number(l[0][0]), t: l[0][1] } : null;
}
