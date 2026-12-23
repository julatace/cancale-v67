// ── src/onglets/ModifierBarre.jsx — « Modifier » la barre d'onglets (9 déc., comme l'écran « Modifier » de l'onglet
// « Plus » des apps iPhone) ─────────────────────────────────────────────────────────────────────────────────────────────
// Une feuille : en haut l'APERÇU de la barre telle qu'elle sera (5 places, « Plus » en dernier quand il faut), puis
// « Dans la barre » (glisser la poignée ≡ pour réordonner, − pour retirer) et « Autres écrans » (+ pour ajouter ; barre
// pleine : le dernier écran laisse sa place, comme sur iPhone), et « Barre d'origine » qui remet la barre d'aujourd'hui.
// Chaque geste s'applique tout de suite (la barre derrière la feuille change), le choix est le réglage du compte
// (src/ongletsChoix.js). Aucune règle ici : les règles sont celles de src/ongletsChoix.js.
// Props : ouvert, onFermer, choix (useOngletsChoix), entree(id) ⇒ { nom, court, icone, iconePetite } (« Plus » compris : ID_PLUS).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, ListeOrdonnee } from '../natif/index.js';
import { horsBarre, defautDe, ID_PLUS, useOngletsChoix } from '../ongletsChoix.js';
import { peutRetirer, ajouterA } from './edition.js';
import '../natif/complements.css';
import './ModifierBarre.css';

// `outils` : ceux du réglage (App.jsx `OUTILS_ONGLETS`) ; `entreeOnglet` : la place ⇒ l'entrée de navigation de l'app ; `Icone` : son icône.
export function ModifierBarre({ ouvert, onFermer, outils, entreeOnglet, Icone }) {
  const choix = useOngletsChoix(outils);
  const entree = (id) => {
    const t = id === ID_PLUS ? { id: ID_PLUS, icon: 'more' } : entreeOnglet(id); if (!t) return null;
    const nom = id === ID_PLUS ? tr('onglets.plus') : t.label;
    return { nom, court: (id !== ID_PLUS && t.court) || nom, icone: <Icone item={t} size={22}/>, iconePetite: <Icone item={t} size={20}/> };
  };
  const { ids } = choix.barre;
  const autres = horsBarre(ids);
  // (13 déc., revue navigation n° 1) L'aperçu EST la barre (celle du bas, avec SON contexte : eBay relié), jamais un recalcul à part.
  const apercu = choix.barre;
  const element = (id) => { const e = entree(id) || {}; return { cle: id, nom: e.nom || id, icone: e.icone || null }; };
  const retirer = (id) => { if (peutRetirer(ids, id)) choix.poser(ids.filter((x) => x !== id)); };
  const ajouter = (id) => choix.poser(ajouterA(ids, id));
  const deplacer = (de, vers) => { const l = [...ids]; const [x] = l.splice(de, 1); l.splice(vers, 0, x); choix.poser(l); };
  // « Barre d'origine » : la barre par défaut de SON compte (avec eBay s'il a un compte eBay relié) ; montrée quand la sienne en diffère.
  const origine = defautDe();
  const estDefaut = ids.length === origine.length && ids.every((x, i) => x === origine[i]);
  const libelles = { retirer: (n) => tr('onglets.retirer', { ecran: n }), ajouter: (n) => tr('onglets.ajouter', { ecran: n }), deplacer: (n) => tr('onglets.deplacer', { ecran: n }), monter: tr('onglets.monter'), descendre: tr('onglets.descendre') };
  const places = [...apercu.ids, ...(apercu.plus ? [ID_PLUS] : [])];
  return (
    <Feuille ouverte={ouvert} onFermer={onFermer} titre={tr('onglets.modifier.titre')} terminer={tr('onglets.termine')} detente="pleine" attrs={{ 'data-onglets-modifier': '' }}>
      <div className="n-onglets-apercu" role="img" aria-label={tr('onglets.apercu', { liste: places.map((id) => element(id).nom).join(', ') })}
        data-onglets-apercu={places.join(',')} style={{ '--n-onglets-n': places.length }}>
        {places.map((id) => {
          const e = entree(id) || {};
          return (
            <span key={id} className="n-onglets-apercu-place" data-onglets-place={id}>
              <span className="n-onglets-apercu-icone" aria-hidden="true">{e.iconePetite}</span>
              <span className="n-onglets-apercu-libelle">{e.court || e.nom || id}</span>
            </span>
          );
        })}
      </div>
      <Groupe titre={tr('onglets.dansBarre')} pied={apercu.plus ? tr('onglets.piedPlus') : tr('onglets.piedCinq')}/>
      <ListeOrdonnee mode="montrees" elements={ids.map(element)} onBasculer={retirer} onDeplacer={deplacer} libelles={libelles}
        attrs={{ 'data-onglets-barre': ids.join(',') }} attrsElement={(x) => ({ 'data-onglets-ecran': x.cle, 'data-onglets-seul': ids.length <= 1 ? '' : undefined })}/>
      {autres.length ? <Groupe titre={tr('onglets.autres')} pied={tr('onglets.piedAutres')}/> : null}
      {autres.length ? <ListeOrdonnee mode="ajout" elements={autres.map(element)} onBasculer={ajouter} libelles={libelles}
        attrs={{ 'data-onglets-autres': autres.join(',') }} attrsElement={(x) => ({ 'data-onglets-ecran': x.cle })}/> : null}
      {estDefaut ? null : <Groupe><Rangee titre={tr('onglets.defaut')} onClick={() => choix.parDefaut()} attrs={{ 'data-onglets-defaut': '' }}/></Groupe>}
    </Feuille>
  );
}

export default ModifierBarre;
