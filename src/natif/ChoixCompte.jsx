// ── src/natif/ChoixCompte.jsx — LE choix de compte de toute l'app (4 déc., lot sélecteur de comptes) ─────────────────────
// Julien (écran E-mails, ordinateur, filtre des comptes ouvert) : « Une liste comme ça n'est pas possible ». Un seul
// composant pour chaque filtre « Compte » (E-mails, Ventes, Achats, Messages, Annonces, Stock, eBay…) :
//   · un bouton « compte_1 ▾ » / « Tous les comptes ▾ » (44 au doigt) qui ouvre une FEUILLE : plein écran au téléphone
//     (`FermeAuRetour` : la Feuille le pose seule), carte centrée à l'ordinateur ;
//   · « Tous les comptes » en tête ; puis un groupe par site (logo + nom), chaque compte UNE fois sous son pseudo,
//     l'adresse e-mail seulement en petit sous-titre ; le compte de l'onglet, puis les comptes actifs, puis l'alphabet ;
//   · le nombre à droite quand l'écran le donne ; la recherche dès 8 lignes ;
//   · en bas, à part, les « Adresses non reliées » (aucune identité ne les relie à un compte) avec le geste pour les relier.
// La règle (dédoublonner, grouper, trier, chercher) : src/choixCompte.js. Les couleurs : les jetons `--n-*` seulement (le
// composant suit la piste de style choisie sans réécriture). Rien n'est décidé ici : `valeur` et `onChange` sont ceux de
// l'écran (son identité de compte, jamais un nom deviné).
//
//   <ChoixCompte comptes={[{ id:'123', nom:'vendeur_1', site:'vinted', sousTitre:'a@exemple.fr', n:12, actif:true, connecte:true }]}
//                nonRelies={[{ adresse:'b@exemple.fr' }]} valeur="" onChange={setSel} onRelier={ouvrirRelier}/>
import React from 'react';
import { tr } from '../i18n/index.js';
import { nomPlateforme } from '../plateformes.js';
import { rangerComptes, filtrerRangement, SEUIL_RECHERCHE } from '../choixCompte.js';
import { Feuille } from './Feuille.jsx';
import { Groupe } from './Groupe.jsx';
import { Rangee } from './Rangee.jsx';
import { ChampRecherche } from './Page.jsx';
import { LogoSite } from './LogoSite.jsx';
import { useOrdinateur } from './Coque.jsx';
import { BadgeCompte } from './BadgeCompte.jsx';   // (1er janv. 2027) le compte choisi, avec sa photo
import { AvatarCompte, cleAvatar, useComptesConnectes } from './CompteV4.jsx';   // (26 déc.) à l'ordinateur : la photo carrée du compte, en surbrillance s'il est connecté
import { etiquetteKopsSeulDe, abonnerKopsSeul } from '../comptesKopsSeul.js';

const Chevron = () => <svg className="n-contour-menu" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const Personne = () => <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className="vrm-ui-menu-compte-ic"><circle cx="8" cy="5.4" r="2.9" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M2.6 14c.6-2.7 2.8-4.3 5.4-4.3s4.8 1.6 5.4 4.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>;

const nomSite = (site) => (site === 'autre' ? tr('cc.autres') : nomPlateforme(site));
export const titreCompte = (c) => (c.titre ? c.titre : tr('cc.sansPseudo', { site: nomSite(c.site) }));

// LA LISTE (le corps de la feuille, ou d'un menu déroulant du tableau de travail à l'ordinateur).
// `onChoisir(valeur)` ; `attrsChoix(c)` : les attributs d'une ligne (les bancs d'avant gardent les leurs).
export function ListeChoixCompte({ comptes = [], nonRelies = [], valeur = '', onChoisir, tous = true, libelleTous = '', onRelier = null, nonReliesChoisissables = true, attrsChoix = null, attrsTous = null, autoFocus = false }) {
  const [q, setQ] = React.useState('');
  const ordinateur = useOrdinateur(), connectes = useComptesConnectes();
  // (11 déc., ext. 5.619 `kopsbilan`) Un compte vu par Kops SEULEMENT (src/comptesKopsSeul.js, décidé sur les listes lues,
  // jamais deviné ; pas su ⇒ rien) porte « Kops · achats » en sous-titre : un compte d'achat, sans connexion directe.
  const [, setKs] = React.useState(0);
  React.useEffect(() => abonnerKopsSeul(() => setKs((x) => x + 1)), []);
  const r = React.useMemo(() => rangerComptes(comptes, nonRelies), [comptes, nonRelies]);
  const vu = React.useMemo(() => filtrerRangement(r, q), [r, q]);
  const v = String(valeur == null ? '' : valeur);
  const recherche = r.total >= SEUIL_RECHERCHE;
  const refChamp = React.useRef(null);
  React.useEffect(() => { if (autoFocus && recherche && refChamp.current) { const i = refChamp.current.querySelector('input'); if (i) try { i.focus({ preventScroll: true }); } catch (_) { /* rien */ } } }, [autoFocus, recherche]);
  const rien = q && !vu.groupes.length && !vu.nonRelies.length;
  return (
    <div className="n-cc" data-cc="" data-cc-total={r.total}>
      {recherche ? <div className="n-cc-cherche" ref={refChamp}><ChampRecherche valeur={q} onChange={setQ} placeholder={tr('cc.chercher')} libelle={tr('cc.chercher')} micro={false} attrs={{ 'data-cc-cherche': '' }}/></div> : null}
      {tous && !q ? <Groupe attrs={{ 'data-cc-groupe': 'tous' }}>
        <Rangee titre={libelleTous || tr('cc.tous')} fin={v === '' ? 'coche' : null} onClick={() => onChoisir && onChoisir('')}
          attrs={{ 'aria-pressed': v === '' ? 'true' : 'false', 'data-cc-choix': 'tous', 'data-ui-compte-choix': 'tous', ...(attrsTous || {}) }}/>
      </Groupe> : null}
      {vu.groupes.map((g) => (
        <Groupe key={g.site} titre={<span className="n-cc-site"><LogoSite site={g.site} taille={16}/>{nomSite(g.site)}</span>} attrs={{ 'data-cc-groupe': g.site, 'data-cc-n': String(g.comptes.length) }}>
          {g.comptes.map((c) => {
            const oui = c.valeur === v;
            const ke = c.site === 'vinted' ? etiquetteKopsSeulDe({ id: c.id, nom: c.titre }) : null, ks = ke ? ke.via : null;   // l'étiquette dit ce qui a été CAPTÉ
            const cv = { uid: String(c.id == null ? '' : c.id).split(':').pop(), login: titreCompte(c), site: c.site };
            const co = !!c.connecte || connectes.has(cleAvatar(cv));
            return <Rangee key={c.cle} icone={ordinateur && c.site !== 'autre' ? <AvatarCompte compte={cv} taille={32} site={false}/> : null} titre={titreCompte(c)} sousTitre={[ordinateur ? (co ? tr('aj.co.connecte') : '') : c.connecte ? tr('cc.onglet') : '', ks ? tr(ks === 'souk' ? 'kseul.etiqSouk' : 'kseul.etiq') : '', c.sousTitre].filter(Boolean).join(' · ')}
              valeur={c.n != null ? String(c.n) : null} fin={oui ? 'coche' : null} onClick={() => onChoisir && onChoisir(c.valeur)}
              attrs={{ 'aria-pressed': oui ? 'true' : 'false', 'data-cc-choix': c.cle, 'data-cc-site': c.site, 'data-cc-actif': c.actif ? '1' : '0', 'data-cc-connecte': c.connecte ? '1' : undefined, 'data-compte-connecte': ordinateur && co ? '1' : undefined, 'data-cc-titre': c.titre || '', 'data-kops-seul': ks || undefined, translate: 'no', ...((attrsChoix && attrsChoix(c)) || {}) }}/>;
          })}
        </Groupe>
      ))}
      {vu.nonRelies.length || (onRelier && r.nonRelies.length && !q) ? (
        <Groupe titre={tr('cc.nonRelies')} pied={tr('cc.nonReliesPied')} attrs={{ 'data-cc-groupe': 'non-relies', 'data-cc-n': String(vu.nonRelies.length) }}>
          {vu.nonRelies.map((a) => {
            const oui = a.valeur === v;
            return <Rangee key={a.cle} titre={a.adresse} sousTitre={a.raison === 'retire' ? tr('cc.retire') : tr('cc.aucunCompte')}
              valeur={a.n != null ? String(a.n) : null} fin={oui ? 'coche' : null} onClick={nonReliesChoisissables ? () => onChoisir && onChoisir(a.valeur) : null}
              attrs={{ 'aria-pressed': nonReliesChoisissables ? (oui ? 'true' : 'false') : undefined, 'data-cc-adresse': a.cle, translate: 'no' }}/>;
          })}
          {onRelier ? <Rangee titre={tr('cc.relier')} fin="chevron" onClick={onRelier} attrs={{ 'data-cc-relier': '' }}/> : null}
        </Groupe>) : null}
      {rien ? <p className="n-cc-rien" data-cc-rien="">{tr('cc.aucun', { q })}</p> : null}
    </div>
  );
}

// LE BOUTON + LA FEUILLE.
export function ChoixCompte({ comptes = [], nonRelies = [], valeur = '', onChange, tous = true, libelleTous = '', titre = '', court = false, onRelier = null,
  nonReliesChoisissables = true, className = '', attrsChoix = null, attrsTous = null, attrsFeuille = null, ...attrs }) {
  const [ouvert, setOuvert] = React.useState(false);
  const ordinateur = useOrdinateur();
  const r = React.useMemo(() => rangerComptes(comptes, nonRelies), [comptes, nonRelies]);
  const v = String(valeur == null ? '' : valeur);
  const choisi = v ? r.groupes.flatMap((g) => g.comptes).find((c) => c.valeur === v) : null;
  const adr = v && !choisi ? r.nonRelies.find((a) => a.valeur === v) : null;
  const nom = choisi ? titreCompte(choisi) : adr ? adr.adresse : (libelleTous || tr('cc.tous'));
  const nomVu = choisi || adr ? nom : court ? tr('listes.tousComptesCourt') : nom;
  const choisir = (val) => { setOuvert(false); if (String(val) !== v && onChange) onChange(val); };
  return (
    <>
      <button type="button" className={'vrm-ui-menu-compte sb-touche n-cc-bouton n-contour' + (className ? ' ' + className : '')} aria-haspopup="dialog" aria-expanded={ouvert}
        aria-label={tr('listes.choisirCompte', { nom })} data-ui-menu-compte={v || 'tous'} data-cc-bouton={v || 'tous'} onClick={() => setOuvert(true)} {...attrs}>
        {court && !choisi ? <Personne/> : null}{choisi ? <>{choisi.site !== 'autre' ? <BadgeCompte comptes={[{ uid: String(choisi.id == null ? '' : choisi.id).split(':').pop(), login: nom, site: choisi.site }]} taille={22} sansNom/> : null}<LogoSite site={choisi.site} taille={16}/></> : null}<span translate={choisi || adr ? 'no' : undefined}>{nomVu}</span><Chevron/>
      </button>
      <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={titre || tr('cc.titre')} detente={ordinateur ? 'auto' : 'pleine'}
        attrs={{ 'data-ui-menu-compte-feuille': '', 'data-cc-feuille': '', ...(attrsFeuille || {}) }}>
        {ouvert ? <ListeChoixCompte comptes={comptes} nonRelies={nonRelies} valeur={v} onChoisir={choisir} tous={tous} libelleTous={libelleTous}
          onRelier={onRelier ? () => { setOuvert(false); onRelier(); } : null} nonReliesChoisissables={nonReliesChoisissables} attrsChoix={attrsChoix} attrsTous={attrsTous} autoFocus={ordinateur}/> : null}
      </Feuille>
    </>
  );
}
export default ChoixCompte;
