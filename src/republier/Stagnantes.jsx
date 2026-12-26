// ── « CES N ANNONCES STAGNENT » (24 déc. 2026 — Julien : « un bouton republier en un clic pour remonter les annonces qui
// stagnent ») ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Une VUE : la liste vient de `annoncesStagnantes` (src/republier/stagnantes.js, <stagnantes-regle> = `quoiRepublier` :
// ancienneté, vues et favoris LUS). Par compte : « Ces N annonces stagnent », les trois premières avec leur raison chiffrée,
// et UN bouton « Republier ces N ». Ce bouton ne fait RIEN partir : `onRepublier(selection)` ouvre l'atelier existant
// (src/agir/ChoixRepublier.jsx) avec ces annonces, par identité — SES réglages, SON chemin, SA confirmation de l'ordre
// coffre → brouillon → suppression → mise en ligne (§3). Aucun effet ici : rien n'est appelé au rendu.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Vignette, Plaque, Pourquoi, Actions } from '../natif/index.js';
import { raisonRepublier } from '../quoiRepublier.js';
import { selectionStagnantes } from './stagnantes.js';

const MONTREES = 3;
export const texteRaisonStagnante = (l) => {
  const r = raisonRepublier(l);
  if (!r) return '';
  return [tr('qr.raison.jours', { n: r.jours }), tr('qr.raison.vues', { n: r.vues }), tr('qr.raison.favoris', { n: r.favoris })].join(' · ');
};

function GroupeStagnant({ g, plusieurs, onRepublier, Photo, Icon, res }) {
  const [tout, setTout] = React.useState(false);
  const sel = selectionStagnantes(g);
  const n = sel.length;
  const montrees = tout ? g.lignes : g.lignes.slice(0, MONTREES);
  const titre = plusieurs && g.pseudo ? tr('stag.titreCompte', { n: g.n, pseudo: g.pseudo }) : tr('stag.titre', { n: g.n });
  const r = res.reglage;
  return (
    <Groupe titre={titre} attrs={{ 'data-stag-compte': g.compte, 'data-stag-n': String(g.n), 'data-stag-envoi': String(n), 'data-stag-reste': String(g.reste) }}
      pied={<>{g.reste > 0 ? tr('stag.reste', { n: g.reste }) + ' ' : ''}<Pourquoi attrs={{ 'data-stag-pourquoi': '' }}>{tr('stag.pourquoi', { j: r.jours, v: r.vues, f: r.favoris })}{res.pasSu ? ' ' + tr('stag.pasSu', { n: res.pasSu }) : ''}</Pourquoi></>}>
      {montrees.map((l) => (
        <Rangee key={l.cle} vignette={<Vignette src={l.photo || ''} alt="" taille={44} image={Photo && l.photo ? Photo(l.photo) : null}/>} titre={l.titre || tr('egalite.sansTitre')} lignes={1}
          plaque={l.numero ? <Plaque numero={l.numero}/> : null} sousTitre={texteRaisonStagnante(l)}
          attrs={{ 'data-stag-ligne': l.id, 'data-stag-jours': String(l.age), 'data-stag-vues': String(l.vues), 'data-stag-favoris': String(l.favoris) }}/>
      ))}
      {g.lignes.length > MONTREES ? (
        <Rangee titre={tout ? tr('stag.moins') : tr('stag.voirTout', { n: g.lignes.length })} fin="chevron" onClick={() => setTout((v) => !v)} attrs={{ 'data-stag-voir': '' }}/>
      ) : null}
      {/* LE geste : ouvre l'atelier pré-rempli. Rien ne part sans SON chemin et SA confirmation, dans l'atelier. */}
      <Actions elements={[{ cle: 'stag-republier', icone: Icon ? <Icon name="sync" size={18}/> : null, libelle: tr('stag.republierN', { n }), indisponible: !n,
        onClick: () => { if (n) onRepublier(sel); }, attrs: { 'data-stag-republier': String(n), 'data-stag-uid': g.compte } }]}/>
    </Groupe>
  );
}

// res : la sortie de `annoncesStagnantes` (null / undefined ⇒ rien n'est rendu : pas su, rien dit ici — l'écran le dit ailleurs).
export default function Stagnantes({ res, onRepublier, Photo = null, Icon = null }) {
  if (!res || !res.n || !Array.isArray(res.groupes) || !res.groupes.length || typeof onRepublier !== 'function') return null;
  const plusieurs = res.groupes.length > 1;
  return (
    <div data-stagnantes={String(res.n)} data-stag-jours={String(res.reglage.jours)} data-stag-vues-max={String(res.reglage.vues)} data-stag-fav-max={String(res.reglage.favoris)} data-stag-pas-su={String(res.pasSu || 0)}>
      {res.groupes.map((g) => <GroupeStagnant key={g.compte} g={g} plusieurs={plusieurs} onRepublier={onRepublier} Photo={Photo} Icon={Icon} res={res}/>)}
    </div>
  );
}
