// ── src/favorisPilote/FavorisTableau.jsx — les favoris en TABLEAU DE TRAVAIL, à l'ordinateur (7 déc., tableaux-de-bord) ──────────
// Julien (7 déc., captures d'un outil de vendeur) : « même en termes de design, essaie de faire comme Vintex, en gardant les couleurs
// de VRM ». On reprend la DISPOSITION d'un tableau de bord (Choisir une action ▾, recherche, Statut à compteurs, période, « N favoris »,
// colonnes triables, Traitée / Non traitée), pas la marque ni ses couleurs.
//
// UNE VUE, aucune règle : les lignes sont celles de `vuePilote` (./pilote.js, la même règle que la liste du téléphone), la sélection
// est CELLE DE L'ÉCRAN (`choix` de PiloteFavoris : le même « Envoyer · n », la même borne de 15), et « Répondre aux favoris » appelle
// le MÊME `lancer` (SA confirmation, puis UNE commande `favoris` par `envoyerGeste`, la porte `peutAgir` relue au geste). Aucun
// nouveau chemin d'envoi. Statut : Traitée = parti (Envoyé) ou déjà contacté ; Non traitée = à choisir ou pas parti ; le détail de
// l'envoi reste dit dans sa colonne (✓ Envoyé · heure, Déjà contacté, Pas parti, En cours…).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { TableauTravail } from '../natif/TableauTravail.jsx';
import { heureCourte, PILOTE_MAX } from './pilote.js';
import { Bouton } from '../natif/index.js';

const JOUR = 86400000;
const GROUPE = { envoye: 'traitee', deja: 'traitee', choisir: 'nontraitee', pas: 'nontraitee', cours: 'encours', attente: 'encours', verifier: 'averifier', indispo: 'indispo' };
const euros = (n) => (n == null ? null : `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`);
const dateHeure = (t) => { try { return new Date(t).toLocaleString(localeCourante(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
// Le début du jour (heure du navigateur) il y a n-1 jours : « Aujourd'hui » = depuis minuit, « 3 jours » = aujourd'hui et les deux d'avant.
export const debutPeriode = (n, maintenant = Date.now()) => { const d = new Date(maintenant); d.setHours(0, 0, 0, 0); return d.getTime() - (n - 1) * JOUR; };

export function lignesTableauFavoris(lignes, { periode = 'tout', maintenant = Date.now() } = {}) {
  const n = periode === 'tout' ? null : Number(String(periode).replace(/^j/, ''));
  const depuis = n ? debutPeriode(n, maintenant) : null;
  return (lignes || []).filter((l) => depuis == null || (l.recu != null && l.recu >= depuis)).map((l) => {
    const detail = l.etat === 'choisir' ? null
      : l.etat === 'envoye' ? <span className="vfp-tt-envoi" data-fp-pastille={l.etat}><span aria-hidden="true">✓ </span>{tr('fp.etat.envoye')}{l.heure ? ' · ' + heureCourte(l.heure) : ''}</span>
      : <span className="vfp-tt-envoi" data-fp-pastille={l.etat}>{tr('fp.etat.' + l.etat)}</span>;
    return { cle: l.id, l, titre: l.titre, sous: l.pseudo, photo: l.photo, prix: l.prix, recu: l.recu, heure: l.heure, detail,
      statut: GROUPE[l.etat] || 'indispo', nonCochable: !l.cochable, sansCase: !l.cochable,
      texte: [l.titre, l.pseudo].join(' '), attrs: { 'data-fp-rangee': l.id, 'data-fp-etat': l.etat } };
  });
}

// (14 déc., simplifier 2) `outils` : les gestes de l'envoi, posés à DROITE de la barre d'outils (une seule ligne) ; `haut` : sous la tête.
export default function FavorisTableau({ vue: p, choix, onCocher, onRepondre, majLe, onRafraichir, rafraichit = false, Icon = null, outils = null, haut = null }) {
  const [periode, setPeriode] = React.useState('tout');
  const lignes = p.lecture && !p.lignes.length ? undefined : p.pasSu && !p.lignes.length ? null : lignesTableauFavoris(p.lignes, { periode });
  const statuts = [
    { cle: 'nontraitee', libelle: tr('fp.tt.nonTraitee'), ton: 'accent' },
    { cle: 'traitee', libelle: tr('fp.tt.traitee'), ton: 'neutre' },
    { cle: 'encours', libelle: tr('fp.etat.cours'), ton: 'neutre' },
    { cle: 'averifier', libelle: tr('fp.etat.verifier'), ton: 'neutre' },
    { cle: 'indispo', libelle: tr('fp.etat.indispo'), ton: 'neutre' },
  ];
  const colonnes = [
    { cle: 'prix', libelle: tr('egalite.col.prix'), num: true, tri: (l) => l.prix, rendu: (l) => euros(l.prix) },
    { cle: 'recu', libelle: tr('fp.tt.recu'), num: true, replieVide: true, tri: (l) => l.recu, rendu: (l) => (l.recu ? dateHeure(l.recu) : null) },
    { cle: 'envoi', libelle: tr('fp.tt.envoi'), tri: (l) => l.heure || null, rendu: (l) => l.detail },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => ['nontraitee', 'encours', 'averifier', 'traitee', 'indispo'].indexOf(l.statut) },
  ];
  const porteOk = !p.porte;
  const actions = [{ cle: 'repondre', libelle: tr('fp.tt.repondre'), aucune: tr('fp.tt.aucun'), pour: (l) => !!(l.l && l.l.cochable),
    juger: (ls) => (!porteOk ? { ok: false, raison: tr('fp.raison.' + p.porte) } : ls.length > PILOTE_MAX ? { ok: false, raison: tr('fp.tt.max', { n: PILOTE_MAX }) }
      : { ok: ls.length > 0, raison: ls.length ? '' : tr('tableau.cocheDAbord') }) }];
  const filtres = [{ cle: 'periode', libelle: tr('tableau.filtre.periode'), valeur: periode, onChange: setPeriode,
    options: [{ cle: 'tout', libelle: tr('tableau.filtre.toutePeriode') }, { cle: 'j1', libelle: tr('fp.tt.aujourdhui') },
      ...[2, 3, 4, 5, 6, 7].map((n) => ({ cle: 'j' + n, libelle: tr('tableau.filtre.jours', { n }) }))] }];
  return (
    <TableauTravail id="favoris" compte={null} majLe={majLe} onRafraichir={onRafraichir} rafraichit={rafraichit} lignes={lignes} statuts={statuts} filtres={filtres}
      colonnes={colonnes} actions={actions} actionsSurCoches statutsPilules coches={choix} onCocher={onCocher} onAction={(cle, ls) => { if (cle === 'repondre') onRepondre(ls.map((l) => l.cle)); }}
      grille={false} unite={(n) => tr('fp.tt.favoris', { n })} uniteSur={(n, total) => tr('fp.tt.favorisSur', { fait: n, n: total })} placeholder={tr('fp.tt.chercher')}
      vide={tr('fp.tt.vide')} pasSu={tr('fp.tt.pasSu')} iconeVide="heart" Icon={Icon}
      actionPasSu={onRafraichir ? <Bouton variante="texte" onClick={() => onRafraichir()} attrs={{ 'data-fp-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null} outilsPlus={outils} haut={haut} attrs={{ 'data-fp-tableau': '' }}/>
  );
}
