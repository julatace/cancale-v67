// ── src/natif/ecrans/liensVente.jsx — LES DEUX LIENS D'UNE VENTE (2 déc. 2026, lot ventes-relier-achat) ──────────────────────
// Julien, capture de Ventes « À envoyer » sur iPhone : « On ne doit pas avoir le bouton Relier à l'annonce : c'est plutôt RELIER
// UN ACHAT. […] On ne relie jamais une vente à une annonce, puisque l'application le fait automatiquement. »
//  · L'ANNONCE : reliée SEULE, par identité (`identiteAnnonce` : l'identifiant donné par Vinted, sinon la photo exacte — §5).
//    Aucun geste : « Annonce · Reliée ✓ » ou « Annonce · En attente » (Vinted n'a pas encore donné l'identité) + « Pourquoi ? ».
//  · L'ACHAT : SON geste. « Relier un achat » ouvre « Relier achats et ventes » sur CETTE vente (`a.ouvrir`, posé par l'app) ;
//    relié (`a.relie === true`, la même source que le reliage) ⇒ « ✓ Relié » en vert, le toucher montre l'achat et permet de
//    délier, confirmé (`a.voir`). « Pas su » (`a` absent) ⇒ rien.
// Une VUE : aucune lecture, aucune règle ; `r.annonce` et `r.achat` viennent de l'écran (src/ventes/modeleVentes.js).
import React from 'react';
import { tr } from '../../i18n/index.js';
import BoutonRelie, { Coche } from '../BoutonRelie.jsx';
import { Groupe, Rangee } from '../index.js';
import { Pourquoi } from '../Actions.jsx';
import '../relie.css';

const stop = (e) => { if (e && e.key === 'Escape') return; if (e && e.stopPropagation) e.stopPropagation(); };

// « Relier un achat » : petit, au contour, la cible au doigt de 44 px (la même forme que « Relié »).
// (7 déc., telephone-moins-texte — Julien : « pour le téléphone trop de texte ») `court` : sur une LISTE au téléphone, le libellé répété
// sur chaque rangée se replie (l'icône seule, le nom entier dit par `aria-label` et au survol) ; seul, il reste écrit.
export function BoutonRelierAchat({ titre = '', onClick, Icon = null, court = false }) {
  if (!onClick) return null;
  return (
    <button type="button" className="vrm-relier-achat" data-vl-relier-achat="" data-vl-court={court && Icon ? '1' : undefined} title={court && Icon ? tr('vl.relierAchat') : undefined} aria-label={tr('vl.relierAria', { titre: String(titre || '').slice(0, 80) })}
      onClick={(e) => { stop(e); onClick(e); }} onKeyDown={stop}>
      {Icon ? <Icon name="relier" size={court ? 18 : 15}/> : null}<span className={court && Icon ? 'n-lu-seul' : undefined}>{tr('vl.relierAchat')}</span>
    </button>
  );
}

// Le pied d'une rangée de vente : l'achat (Relier un achat · ✓ Relié), puis ce que le balayage a ouvert (le champ du prix).
export function AchatRangee({ a, titre = '', Icon = null, pied = null, court = false }) {
  let geste = null;
  if (a && a.relie === true) geste = <BoutonRelie titre={a.titre || titre} detail={a.prix || ''} onClick={a.voir || a.ouvrir || null} attrs={{ 'data-vt-relier': 'relie' }}/>;
  else if (a && a.ouvrir) geste = <BoutonRelierAchat titre={a.titre || titre} onClick={a.ouvrir} Icon={Icon} court={court}/>;
  if (!geste && !pied) return null;
  return <span className="vrm-vl-pied" data-vl-pied={a && a.relie === true ? 'relie' : geste ? 'libre' : ''}>{geste}{pied}</span>;
}

// (8 déc., ventes-moins-texte) « Relier un achat » (l'icône seule, `court`) ne prend plus une ligne SOUS la rangée (~50 px de plus
// par vente, 138 px au lieu de 84 : banc ventes-rangee H ≤ 104) : il est posé DANS la rangée, au bout de sa ligne d'état
// (src/natif/relie.css `.n-vr-relier-dans`), toujours visible (décision du 2 déc. : jamais caché au balayage). Le champ « Prix
// d'achat » ouvert au balayage garde sa ligne de pied.
export const relierDans = (a, achat) => !!(a && a.relie !== true && a.ouvrir && !(achat && achat.pied));

// La fiche d'une vente : « Annonce » et « Achat », chacun son état en un mot.
export function LiensVente({ r, Icon = null }) {
  if (!r) return null;
  const an = r.annonce || '';
  // (30 déc., v18-lotapp2) Une vente EN LOT relie son achat ARTICLE PAR ARTICLE (« Dans le colis ») : pas de rangée « Achat » ici.
  const a = r.achat && !r.achat.lot ? r.achat : null;
  if (!an && !a) return null;
  const reliee = an === 'reliee';
  const etatAnnonce = an ? <span className={'vrm-vl-etat' + (reliee ? ' is-fait' : '')} data-vl-annonce={an}>{reliee ? <Coche/> : null}{tr(reliee ? 'vl.reliee' : 'vl.attente')}</span> : null;
  let finAchat = null;
  // (21 déc., lot vente-achat-kops) Un achat Kops relié : « Acheté via Kops · 80 € · le 12/12 » est le titre de la rangée (le prix
  // n'est pas redit dans « Relié »), « — » + la raison quand le montant n'est pas lu.
  const kops = a && a.relie === true && a.kops ? a.kops : null;
  if (a && a.relie === true) finAchat = <BoutonRelie titre={a.titre || r.titre || ''} detail={kops ? '' : (a.prix || '')} onClick={a.voir || a.ouvrir || null} attrs={{ 'data-vt-relier': 'relie' }}/>;
  // (31 déc., v18-lotapp3) La rangée ENTIÈRE ouvre LE tableau (règle de `Rangee` : jamais un bouton dans une rangée qui se touche) —
  // à l'ordinateur, toucher « Achat » ne faisait rien : seul le petit lien de droite répondait.
  else if (a && a.ouvrir) finAchat = <span className="vrm-relier-achat" data-vl-relier-achat="">{Icon ? <Icon name="relier" size={15}/> : null}<span>{tr('vl.relierAchat')}</span></span>;
  else if (a) finAchat = <span className="vrm-vl-etat" data-vl-achat-etat="arelier">{tr('vl.aRelier')}</span>;
  return (
    <>
      <Groupe attrs={{ 'data-vl-liens': r.cle }}>
        {an ? <Rangee icone={Icon ? <Icon name="tag" size={22}/> : null} titre={tr('vl.annonce')} fin={etatAnnonce} attrs={{ 'data-vl-ligne': 'annonce' }}/> : null}
        {a ? <Rangee icone={Icon ? <Icon name="relier" size={22}/> : null} titre={kops ? kops.texte : tr('vl.achat')} lignes={kops ? 2 : 1} sousTitre={kops && kops.raisonTexte ? kops.raisonTexte : ''} fin={finAchat} onClick={a.relie !== true && a.ouvrir ? a.ouvrir : null} attrs={{ 'data-vl-ligne': 'achat', 'data-vl-achat': a.relie === true ? 'relie' : 'arelier', 'data-vak-achat': kops ? (kops.raison || 'lu') : undefined }}/> : null}
      </Groupe>
      {an && !reliee ? <Groupe nu attrs={{ 'data-vl-pourquoi': 'attente' }}><Pourquoi>{tr('vl.pourquoi.attente')}</Pourquoi></Groupe> : null}
    </>
  );
}
