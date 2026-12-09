// ── ACHATS, LE DESSIN v3 (8 déc. — Julien : « vas-y applique ça », les maquettes iPhone « droite » et ordinateur « B ») ──────
// Téléphone (390), de haut en bas : le grand titre et ses trois ronds (Calculette, Relier, ⋯ — la coque) ; les puces « À jour » et
// « Données du … ? » (src/achats/PucesAchats.jsx, la coque) ; Plateformes · Comptes (la coque) ; PUIS ici :
//   · les compteurs « À retirer · En route · À relier » (une case de 52 : le nombre sur le libellé ; l'active pleine d'encre) ;
//   · la recherche « Achat, N°, code », le tri (Priorité) et « Liste » (deux ronds) ;
//   · la liste : À retirer groupée PAR POINT RELAIS (épingle, nom, nombre ; une rangée par colis : vignette, titre,
//     « Jusqu'au … », le code en plaque à chasse fixe — « QR » quand le code est un QR) ; En route, À relier : leurs achats ;
//   · « N remboursés ou plus anciens › » ; la carte « Argent à revenir » EN BAS.
// Ordinateur (≥ 1024, « B ») : la barre d'outils (compteurs sur une ligne, recherche, Priorité ⌄), puis deux colonnes — la liste à
// gauche ; à droite (360) la carte « Argent à revenir », la carte « Points relais » (nom, nombre ; toucher met le point en vue) et
// le lien des remboursés.
// AUCUN NOMBRE N'EST CALCULÉ ICI : la vitrine (src/natif/ecrans/AchatsVitrine.jsx) passe ses comptes — « À retirer » = les colis
// COMPTÉS des points (`colisDuPoint`, la règle de la section, du widget et de Ma journée, §5 ; null = pas su ⇒ « — ») ; « En route »
// = les achats en route ou « arrivée à confirmer » ; « À relier » = les achats libres de la série. Chaque case montre la liste de SON
// nombre. Code et relais par identité seulement (ceux du colis du point) ; le QR est celui FOURNI (jamais fabriqué), en grand
// dans le comptoir des codes (`Guichet`), qui porte aussi « Retiré ».
// Rien n'est perdu : « Liste » ramène le tableau détaillé (arrivés, payés, annulés, autres sites : tout y est) ; les colis « à
// vérifier » restent dits (une ligne, ils se déplient dans leur point) ; « ⋯ » porte Ajouter, Retrouver, Arrivée, Points relais,
// le compte et l'aide.
import React from 'react';
import { tr, date as dateLangue } from '../../i18n/index.js';
import { Pilule, PiluleMenu, IconeV3, ListeGroupee, LigneListe, LigneAlerte, Compteurs, Capsule, Tuiles, Tuile, EnteteListe, RangeePilules } from '../v3.jsx';
import { ouvrirRetrouver } from '../../retrouverColis.js';
import { poserVueAchats } from '../../achats/vitrineRetraits.js';
import { mentionVerif } from '../../retraitsVue.js';
import { nomPlateforme } from '../../plateformes.js';
import './achats-v3.css';

const PAR_PAGE = 30;
const jourCourt = (j) => { try { return dateLangue(new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(j)) ? j + 'T12:00:00' : j), { day: 'numeric', month: 'short' }); } catch (_) { return String(j || ''); } };
const jourMs = (ms) => (ms ? jourCourt(ms) : '');
// Le code lu « 482913 » s'écrit « 482 913 » (lisible au comptoir) ; un autre format reste tel quel.
const codeLisible = (c) => String(c || '').replace(/^(\d{3})(\d{3})$/, '$1 $2');

const SansPhoto = () => <span className="av3-sans-photo" aria-hidden="true"><IconeV3 nom="chaussure" taille={22}/></span>;

// Une rangée d'achat (En route, À relier) : photo, titre · taille, icône + point (ou transporteur) · date, prix.
function RangeeAchat({ t, Photo, onToucher }) {
  const l = t.ligne;
  const lieu = l ? ((l.point && l.point.nom) || (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || '') : '';
  const ic = t.cat === 'route' || t.cat === 'confirmer' ? 'camion' : t.cat === 'relier' ? 'lien' : 'colis';
  const sous = [t.cat === 'route' && lieu ? lieu : t.etat, jourMs(t.t)].filter(Boolean).join(' · ');
  return (
    <LigneListe image={t.photo && Photo ? Photo(t.photo) : <SansPhoto/>} titre={[t.titre || tr('av.sansTitre'), t.taille].filter(Boolean).join(' · ')}
      sous={<><IconeV3 nom={ic}/><span>{sous}</span></>} valeur={t.prix || null} onClick={onToucher || null}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '' }}/>
  );
}

// La raison d'un colis « à vérifier », les MÊMES mots que la liste des points (src/natif/RetraitsPoints.jsx `MENTION`).
const MENTION_VERIF = { depasse: 'retraits.m.depasse', 'trop-long': 'retraits.m.tropLong', 'sans-code': 'retraits.m.sansCode', transporteur: 'retraits.m.transporteur', doute: 'retraits.m.doute', autre: 'retraits.m.autre' };

// Une rangée « à retirer » : la vignette (l'achat relié par identité, sinon le logo du transporteur), le titre, « Jusqu'au … » (la
// date LUE sur SA ligne), le code en plaque. Toute la rangée ouvre le comptoir des codes (le QR en grand, « Retiré »).
function RangeeCode({ c, l, Photo, nomTransp, onOuvrir, ordi = false, retirer = null }) {
  const [qrKo, setQrKo] = React.useState(false);
  const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]) || '';
  const nomT = transp ? nomTransp(transp) : '';
  const photo = (l && l.photo) || c.photo || '';
  const num = (l && l.num) || (c.x && c.x.num) || '';
  const prix = (l && l.prix) || c.prix || '';
  const titre = [num ? 'N°' + num : '', (l && l.titre) || c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre')), l && l.champs ? l.champs.taille : ''].filter(Boolean).join(' · ');
  // « À vérifier » : SA raison en mots (la même règle et les mêmes mots que la liste des points, `mentionVerif`), jamais proposé au retrait.
  const raison = c.compte ? '' : (mentionVerif(c.x) || 'autre');
  const sous = [!c.compte ? tr(MENTION_VERIF[raison] || MENTION_VERIF.autre) : c.limite ? tr('av3.jusquau', { date: jourCourt(c.limite) }) : tr('av.etat.auPoint'), ordi ? prix : ''].filter(Boolean).join(' · ');
  const code = codeLisible(c.code);
  // Le QR FOURNI (rien plutôt qu'une image cassée) : un petit carré ; le toucher ouvre le comptoir, où il est en grand avec « Retiré ».
  const qr = c.qr && !qrKo ? <span className="av3-qr" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null;
  const plaque = code ? <span className="av3-plaque" data-av-code={c.code}>{code}</span> : null;
  // Au téléphone : la plaque du code (le QR est dans le comptoir, d'un toucher) ; sans code, le QR en petit. À l'ordinateur : les deux.
  const valeur = ordi ? (plaque || qr ? <span className="av3-code-bloc">{plaque}{qr}</span> : null) : (plaque || qr);
  // Pas de photo prouvée (aucun achat relié par identité) : la case neutre à la chaussure (comme le Stock), jamais un logo vif.
  const image = photo && Photo ? Photo(photo) : <SansPhoto/>;
  // (8 déc., CI) Ce qu'on ne sait pas se DIT : un colis sans achat relié par identité ⇒ « Contenu pas encore lu » sous le point.
  const pasLu = !(l || c.contenuLu);
  const sousN = pasLu ? <>{sous}{sous ? ' · ' : ''}<span data-av-pas-lu-texte="">{tr('retraits.c.pasLuCourt')}</span></> : sous;
  // « Retiré » : à l'ordinateur au bout de la rangée (le geste du comptoir, annulable) ; au téléphone, le ROND coché de la maquette
  // v3 (« À retirer ») — le même geste, le même nom accessible.
  const fin = retirer && c.compte ? (ordi ? (
    <button type="button" className="sb-touche av3-retire" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => retirer(c)}>
      <IconeV3 nom="coche" taille={15}/><span>{tr('retraits.g.retire')}</span>
    </button>) : (
    <button type="button" className="av3-coche" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => retirer(c)}>
      <IconeV3 nom="coche" taille={15}/>
    </button>)) : null;
  // (8 déc., Julien : « exactement comme la maquette v3 ») Au téléphone, la rangée de la maquette « À retirer » : la tuile du QR à
  // gauche (sans QR fourni : la vignette d'hier), le CODE en grand comme titre, puis le titre d'hier et SA date sur la ligne d'en
  // dessous, le rond coché au bout. Rien n'est retiré : les mêmes mots, le même toucher (le comptoir).
  if (!ordi && code) {
    const tuile = c.qr && !qrKo ? <span className="av3-qr av3-qr-grand" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null;
    return (
      <LigneListe image={tuile || image} className={tuile ? 'av3-ligne-code av3-ligne-qr' : 'av3-ligne-code'} titre={plaque} sous={<><span data-av-titre="">{titre}</span>{sousN ? ' · ' : ''}{sousN}</>} onClick={onOuvrir} fin={fin}
        attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined }}/>
    );
  }
  return (
    <LigneListe image={image} titre={<span data-av-titre="">{titre}</span>} sous={sousN} onClick={onOuvrir} valeur={valeur} fin={fin}
      attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined }}/>
  );
}

// « Photos · Liste » à l'ordinateur : la capsule au bout de la rangée des plateformes (posée par la coque).
export { VueAchatsCapsule } from './VueAchatsCapsule.jsx';

export default function AchatsV3({ tuiles, duSite, nRoute, nRelier, nRetirer, nArrive = 0, estArrive = () => false, gestes = {}, vintedVu, groupesPoints, aRetirer, lignes, nomTransp, nomPoint, Logo,
  Photo, toucher, ouvrirGuichet, q, setQ, tri, setTri, ordi = false, argent = null, rembourses = null, retirer = null }) {
  const [choix, setChoix] = React.useState('');   // '' : la première case qui a quelque chose
  const [voir, setVoir] = React.useState(PAR_PAGE);
  const [verifOuvert, setVerifOuvert] = React.useState(false);
  // Retoucher l'onglet Achats revient à la première case (comme les autres onglets reviennent en haut).
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === 'achats') setChoix(''); };
    window.addEventListener('vrm:onglet-retouche', f); return () => window.removeEventListener('vrm:onglet-retouche', f);
  }, []);

  const nRet = vintedVu ? nRetirer : null;
  const auto = nRet ? 'retirer' : nRoute ? 'route' : nRelier ? 'relier' : 'retirer';
  const vue = choix || auto;
  const choisir = (v) => { setChoix(v); setVoir(PAR_PAGE); };

  const vus = tuiles.filter(duSite);
  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const trouve = (t) => !mots.length || mots.every((m) => [t.titre, t.taille, t.num ? 'n°' + t.num : '', t.code, t.ligne && t.ligne.point && t.ligne.point.nom, t.site ? nomPlateforme(t.site) : ''].join(' ').toLowerCase().includes(m));
  const trier = (l) => [...l].sort((a, b) => (tri === 'prix-haut' ? (b.prixN ?? -1) - (a.prixN ?? -1) : tri === 'prix-bas' ? (a.prixN ?? Infinity) - (b.prixN ?? Infinity) : (b.t || 0) - (a.t || 0)));
  const route = trier(vus.filter((t) => (t.cat === 'route' || t.cat === 'confirmer') && trouve(t)));
  const relier = trier(vus.filter((t) => t.cat === 'relier' && trouve(t)));

  // À retirer, par point : les colis COMPTÉS (et « à vérifier », dépliés) de chaque point, dans l'ordre point · transporteur.
  const parCle = new Map((aRetirer || []).map((c) => [c.x, c]));
  const ligneDe = (c) => (c.tx ? (lignes || []).find((x) => String(x.cle) === c.tx) || null : null);
  const voitCode = (c) => !mots.length || mots.every((m) => [c.titre, c.code, c.p && c.p.nom, (ligneDe(c) || {}).titre].join(' ').toLowerCase().includes(m));
  const points = vintedVu ? (groupesPoints || []).map((g) => {
    const tous = g.colis.map((x) => parCle.get(x)).filter(Boolean);
    return { g, l: tous.filter((c) => (c.compte || verifOuvert) && voitCode(c)), n: tous.filter((c) => c.compte).length, nom: g.inconnu ? tr('retraits.tri.pointInconnu') : nomPoint(g.p) };
  }) : [];
  // Sous le nom du point, en gris : la ville (quand le nom ne la dit pas) · le(s) transporteur(s) de SES colis.
  const sousPoint = (g) => { if (g.inconnu || !g.p) return '';
    const v = g.p.ville && g.p.nom && !String(g.p.nom).includes(g.p.ville) ? g.p.ville : '';
    const t = [...new Set((g.transporteurs || []).map((o) => o.transp).filter(Boolean).map((k) => nomTransp(k) || k))].join(', ');
    return [v, t].filter(Boolean).join(' · '); };
  const verif = vintedVu ? (aRetirer || []).filter((c) => !c.compte) : [];

  const liste = (l, cle) => (l.length ? (
    <ListeGroupee attrs={{ 'data-av3-liste': cle, 'data-av-grille': String(l.length) }}>
      {l.slice(0, voir).map((t) => <RangeeAchat key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)}/>)}
    </ListeGroupee>
  ) : null);
  const plus = (n) => (n > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, n - voir) })}</Pilule></div> : null);
  const vide = (cle) => <p className="av3-vide" data-av-vide="">{mots.length ? tr('av.rienIci') : tr(cle)}</p>;

  const libTri = { recent: tr('av.tri.recent'), 'prix-haut': tr('av.tri.prixHaut'), 'prix-bas': tr('av.tri.prixBas') };
  const optionsTri = [{ cle: 'recent', libelle: libTri.recent }, { cle: 'prix-haut', libelle: libTri['prix-haut'] }, { cle: 'prix-bas', libelle: libTri['prix-bas'] }];

  const compteurs = (
    <Compteurs libelle={tr('av3.etapes')} valeur={vue} onChange={choisir} ligne={ordi} className="av3-compteurs"
      options={[
        { cle: 'retirer', libelle: tr('av.p.retirer'), n: nRet, attrs: { 'data-av-pastille': 'retirer', 'data-av-n': nRet == null ? '' : String(nRet), 'data-v3-achats': 'retirer' } },
        { cle: 'route', libelle: tr('av.p.route'), n: nRoute, attrs: { 'data-av-pastille': 'route', 'data-av-n': String(nRoute) } },
        { cle: 'relier', libelle: tr('av.p.relier'), n: nRelier, attrs: { 'data-av-pastille': 'relier', 'data-av-n': String(nRelier) } },
      ]}/>
  );
  const recherche = (
    <label className="av3-cherche">
      <IconeV3 nom="loupe" taille={16}/>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('av3.chercher')} aria-label={tr('av.chercher')} autoComplete="off" data-av-cherche=""/>
    </label>
  );
  const outils = ordi ? (
    <div className="av3-outils av3-outils-ordi" data-av3-outils="">
      {compteurs}
      {recherche}
      <PiluleMenu libelle={libTri[tri] || libTri.recent} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-tri" attrs={{ 'data-av-tri': tri }}/>
    </div>
  ) : (
    <>
      {compteurs}
      <div className="av3-outils" data-av3-outils="">
        {recherche}
        <PiluleMenu rond icone={<IconeV3 nom="lignes" taille={16}/>} libelle={tr('av.trierPar') + ' · ' + (libTri[tri] || libTri.recent)} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-rond" attrs={{ 'data-av-tri': tri }}/>
        <Pilule rond icone={<IconeV3 nom="grille" taille={16}/>} libelle={tr('av3.vueListe')} onClick={() => poserVueAchats('tableau')} className="av3-rond" attrs={{ 'data-av-vue-choix': 'liste' }}/>
      </div>
    </>
  );

  const retirerL = (
    <>
      {points.map(({ g, l, n, nom }) => (l.length ? (
        <div key={g.cle} className="av3-groupe" data-av-point={g.cle} data-av-point-nom={nom}>
          <div className="av3-point"><IconeV3 nom="epingle" taille={15}/><span className="av3-point-nom">{nom}</span><span className="av3-point-n">{n}</span></div>
          {sousPoint(g) ? <p className="av3-point-sous" data-av-point-sous="">{sousPoint(g)}</p> : null}
          <ListeGroupee attrs={{ 'data-av3-liste': 'retirer' }}>
            {l.map((c) => <RangeeCode key={c.cle} c={c} l={ligneDe(c)} Photo={Photo} nomTransp={nomTransp} onOuvrir={() => ouvrirGuichet(c)} ordi={ordi} retirer={retirer}/>)}
          </ListeGroupee>
        </div>
      ) : null))}
      {verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
        onClick={() => setVerifOuvert((v) => !v)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null}
      {!points.some((p) => p.l.length) && !verif.length ? vide('av3.rienRetirer') : null}
    </>
  );
  const listeVue = vue === 'retirer' ? retirerL
    : vue === 'route' ? (route.length ? <>{liste(route, 'route')}{plus(route.length)}</> : vide('av3.rienRoute'))
      : (relier.length ? <>{liste(relier, 'relier')}{plus(relier.length)}</> : vide('av3.rienRelier'));

  const enVue = (cle) => { setChoix('retirer'); setTimeout(() => { try { const el = document.querySelector(`[data-av-point="${String(cle).replace(/["\\]/g, '')}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 30); };
  const avecColis = points.filter((p) => p.n > 0);
  const pointsCarte = ordi && avecColis.length ? (
    <div className="av3-carte av3-points-carte" data-av3-points="">
      <h3 className="av3-carte-titre">{tr('pr.titre')}</h3>
      {avecColis.map(({ g, n, nom }) => (
        <button key={g.cle} type="button" className="av3-point-ligne" onClick={() => enVue(g.cle)} aria-label={tr('av3.pointsVoir') + ' · ' + nom} data-av3-point-ligne={g.cle}>
          <span>{nom}</span><b>{n}</b>
        </button>
      ))}
    </div>
  ) : null;
  const argentN = argent ? argent({ ordi }) : null;
  const attrsSection = { 'data-av3': vue, 'data-av': '', 'data-av-retirer': nRet == null ? '' : String(nRet), 'data-av-route': String(nRoute), 'data-av-relier': String(nRelier), 'data-av-arrive': nArrive == null ? '' : String(nArrive) };

  if (ordi) return (
    <section className="av3 av3-ordi" {...attrsSection}>
      {outils}
      <div className="av3-colonnes">
        <div className="av3-gauche">{listeVue}</div>
        <aside className="av3-droite">
          {argentN}
          {pointsCarte}
          {rembourses}
        </aside>
      </div>
    </section>
  );
  return <AchatsV3Tel {...{ ouvrirGuichet, vus, trouve, trier, liste, plus, vide, nRoute, nArrive, estArrive, nRet, gestes, points, verif, verifOuvert, setVerifOuvert, ligneDe,
    nomTransp, Photo, retirer, sousPoint, argentN, rembourses, attrsSection, tri, setTri, optionsTri, q, setQ, recherche, choix, choisir }}/>;
}

// ── LE TÉLÉPHONE, EXACTEMENT LA MAQUETTE v3 (8 déc., Julien : « Achats + À retirer exactement comme la maquette ») ──────────────
// De haut en bas : (la coque) le titre et Scanner · + · Messages, les plateformes ; PUIS ici : trois tuiles En route · À retirer ·
// Arrivés (« À retirer » cerclée quand un colis attend : la toucher ouvre la page « À retirer ») ; Action ⌄ · Récents ⌄ · filtre · ⋯ ;
// « En route · N » (ou « Arrivés · N ») et ses rangées ; puis « Relier achats et ventes » et « Points relais ». Le reste d'Achats
// (hors plateforme, sources, carnet, recherche, reçus…) est derrière « ⋯ » (la feuille d'Achats). Mêmes nombres que la vitrine.
// LA PAGE « À RETIRER » : le titre devient « À retirer » ; l'alerte « N colis à vérifier » ; par point (nom · ville), une carte par
// colis — le QR FOURNI (jamais fabriqué), le code en grand, transporteur · limite, et la coche « Retiré » ; « Scanner un code ».
function AchatsV3Tel({ ouvrirGuichet, vus, trouve, trier, liste, plus, vide, nRoute, nArrive, estArrive, nRet, gestes, points, verif, verifOuvert, setVerifOuvert, ligneDe,
  nomTransp, Photo, retirer, sousPoint, argentN, rembourses, attrsSection, tri, setTri, optionsTri, q, setQ, recherche, choix, choisir }) {
  const [filtre, setFiltre] = React.useState(false);
  const page = choix === 'retirer' ? 'retirer' : choix === 'arrive' ? 'arrive' : 'route';
  // Le titre de la tête : « À retirer » sur sa page, « Achats » sinon (src/App.jsx `vrm:titre-v3`).
  React.useEffect(() => {
    try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: page === 'retirer' ? { tab: 'achats', titre: tr('av.p.retirer') } : null })); } catch (_) {}
  }, [page]);
  React.useEffect(() => () => { try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: null })); } catch (_) {} }, []);
  // Un drapeau sur la racine (pas de `:has()` non-sujet, scripts/audit-has-non-sujet.cjs) : la page « À retirer » de la maquette
  // n'a pas la rangée des plateformes (achats-v3.css).
  React.useEffect(() => {
    try { document.documentElement.setAttribute('data-vrm-av3-page', page); } catch (_) {}
    return () => { try { document.documentElement.removeAttribute('data-vrm-av3-page'); } catch (_) {} };
  }, [page]);
  const g = gestes || {};

  if (page === 'retirer') {
    return (
      <section className="av3 av3-tel av3-page-retirer" {...attrsSection} data-av3-page="retirer">
        {verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
          onClick={() => setVerifOuvert((v) => !v)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null}
        {points.map(({ g: gp, l, nom }) => (l.length ? (
          <div key={gp.cle} className="av3-groupe" data-av-point={gp.cle} data-av-point-nom={nom}>
            <EnteteListe titre={[nom, sousPoint(gp)].filter(Boolean).join(' · ')}/>
            {l.map((c) => <CarteCode key={c.cle} c={c} l={ligneDe(c)} nomTransp={nomTransp} retirer={retirer} onOuvrir={() => ouvrirGuichet(c)}/>)}
          </div>
        ) : null))}
        {!points.some((p) => p.l.length) && !verif.length ? vide('av3.rienRetirer') : null}
        <RangeePilules className="av3-retirer-gestes">
          <Pilule icone={<IconeV3 nom="scan" taille={16}/>} onClick={() => ouvrirRetrouver('achats')} attrs={{ 'data-av3-scanner': '' }}>{tr('v3.ach.scanner')}</Pilule>
        </RangeePilules>
      </section>
    );
  }

  const l = trier(vus.filter((t) => (page === 'arrive' ? estArrive(t) : (t.cat === 'route' || t.cat === 'confirmer')) && trouve(t)));
  const actions = [
    g.onRelier ? { cle: 'relier', libelle: tr('glisser.entree') } : null,
    g.onCalculette ? { cle: 'calculette', libelle: tr('achats.calculette') } : null,
    g.onAjouter ? { cle: 'ajouter', libelle: tr('av3.ajouterAchat') } : null,
    g.onListe ? { cle: 'liste', libelle: tr('v3.ach.liste') } : null,
  ].filter(Boolean);
  const faire = (k) => { const f = { relier: g.onRelier, calculette: g.onCalculette, ajouter: g.onAjouter, liste: g.onListe }[k]; if (f) f(); };
  const plusDActions = () => { try { const b = document.querySelector('[data-ach-plus]'); if (b) b.click(); } catch (_) {} };
  const tuile = (cle, libelle, n, attrs) => (
    <Tuile libelle={libelle} valeur={n == null ? null : String(n)} onClick={() => choisir(cle)}
      actif={cle === 'retirer' ? !!nRet : undefined}
      attrs={{ ...(cle === 'retirer' ? {} : { 'aria-pressed': page === cle ? 'true' : 'false' }), 'data-av3-tuile': cle, ...attrs }}/>
  );
  return (
    <section className="av3 av3-tel" {...attrsSection} data-av3-page={page}>
      <Tuiles colonnes={3} className="av3-tuiles">
        {tuile('route', tr('av.p.route'), nRoute, { 'data-av-pastille': 'route', 'data-av-n': String(nRoute) })}
        {tuile('retirer', tr('av.p.retirer'), nRet, { 'data-av-pastille': 'retirer', 'data-av-n': nRet == null ? '' : String(nRet), 'data-v3-achats': 'retirer' })}
        {tuile('arrive', tr('av3.arrives'), nArrive, { 'data-av-pastille': 'arrive', 'data-av-n': String(nArrive) })}
      </Tuiles>
      <RangeePilules className="av3-outils-tel" attrs={{ 'data-av3-outils': '' }}>
        {actions.length ? <PiluleMenu icone={<IconeV3 nom="action" taille={16}/>} libelle={tr('v3.ach.action')} options={actions} valeur="" onChoisir={faire} attrs={{ 'data-av3-action': '' }}/> : null}
        <PiluleMenu icone={<IconeV3 nom="tri" taille={16}/>} libelle={tri === 'recent' ? tr('v3.ach.recents') : (optionsTri.find((o) => o.cle === tri) || {}).libelle} valeur={tri}
          options={optionsTri.map((o) => (o.cle === 'recent' ? { ...o, libelle: tr('v3.ach.recents') } : o))} onChoisir={setTri} attrs={{ 'data-av-tri': tri }}/>
        <Pilule rond presse={filtre} icone={<IconeV3 nom="filtre" taille={16}/>} libelle={tr('av3.filtrer')} onClick={() => { if (filtre) setQ(''); setFiltre((v) => !v); }} attrs={{ 'data-av3-filtre': filtre ? '1' : '0' }}/>
        <Pilule rond icone={<IconeV3 nom="points" taille={16}/>} libelle={tr('ach.plus.bouton')} onClick={plusDActions} attrs={{ 'data-av3-plus': '' }}/>
      </RangeePilules>
      {filtre || q ? <div className="av3-outils">{recherche}</div> : null}
      <EnteteListe titre={(page === 'arrive' ? tr('av3.arrives') : tr('av.p.route')) + ' · ' + l.length}/>
      {l.length ? <>{liste(l, page)}{plus(l.length)}</> : vide(page === 'arrive' ? 'av3.rienArrive' : 'av3.rienRoute')}
      <ListeGroupee plate className="av3-portes">
        {g.onRelier ? <LigneListe icone={<IconeV3 nom="lien"/>} titre={tr('glisser.entree')} fin="chevron" onClick={g.onRelier} attrs={{ 'data-av3-relier': '' }}/> : null}
        {g.onPoints ? <LigneListe icone={<IconeV3 nom="epingle"/>} titre={tr('pr.titre')} fin="chevron" onClick={g.onPoints} attrs={{ 'data-av3-points': '' }}/> : null}
      </ListeGroupee>
      {/* Sous la maquette : les remboursés puis « Annulés et retours » (l'argent à revenir), comme avant (achats-vitrine AR4). */}
      {rembourses}
      {argentN ? <div className="av3-bas">{argentN}</div> : null}
    </section>
  );
}

// La carte d'un colis à retirer (page « À retirer ») : le QR fourni (sinon l'icône du code), le code en grand, « transporteur · limite »
// (ou SA raison « à vérifier »), et la coche ronde « Retiré » (annulable, le geste du comptoir). Rien d'autre ne se touche.
function CarteCode({ c, l, nomTransp, retirer, onOuvrir = null }) {
  const [qrKo, setQrKo] = React.useState(false);
  const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]) || '';
  const nomT = transp ? nomTransp(transp) : '';
  const raison = c.compte ? '' : (mentionVerif(c.x) || 'autre');
  const quand = !c.compte ? tr(MENTION_VERIF[raison] || MENTION_VERIF.autre) : c.limite ? tr('av3.jusquau', { date: jourCourt(c.limite) }) : tr('av.etat.auPoint');
  const code = codeLisible(c.code);
  const qr = c.qr && !qrKo ? <img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/> : <IconeV3 nom="scan" taille={28}/>;
  const titre = (l && l.titre) || c.titre || '';
  // Mêmes faits que la rangée (RangeeCode) : la photo prouvée (aucune devinée) et « contenu pas encore lu » sans achat relié.
  const photo = (l && l.photo) || c.photo || '';
  const pasLu = !(l || c.contenuLu);
  return (
    <div className="av3-code-carte" data-av-rangee={c.cle} data-av-rangee-code={c.code || ''} data-av-rangee-tx={c.tx || ''} data-av-compte={c.compte ? '1' : '0'}
      data-av-photo={photo ? String(photo) : ''} data-av-date={c.compte && c.limite ? String(c.limite) : undefined} data-av-pas-lu={pasLu ? '' : undefined}
      data-av-verif-colis={c.compte ? undefined : c.cle} data-av-verif-raison={raison || undefined}>
      {/* (8 déc. soir) Le QR et le code ouvrent le comptoir (le QR en grand pour la caisse, « Retiré » dedans) — le geste d'hier. */}
      <button type="button" className="av3-code-ouvrir" onClick={onOuvrir || undefined} disabled={!onOuvrir} aria-label={tr('av3.qr') + (code ? ' · ' + code : '')}>
        <span className="av3-code-qr" data-av-qr={c.qr && !qrKo ? '' : undefined}>{qr}</span>
        <span className="av3-code-textes">
          <span className="av3-code-n" data-av-code={c.code || ''}>{code || '—'}</span>
          <span className="av3-code-sous">{[nomT, quand].filter(Boolean).join(' · ')}</span>
          {titre ? <span className="av3-code-titre">{titre}</span> : pasLu ? <span className="av3-code-titre" data-av-pas-lu-texte="">{tr('retraits.c.pasLuCourt')}</span> : null}
        </span>
      </button>
      {retirer && c.compte ? <Pilule rond icone={<IconeV3 nom="coche" taille={18}/>} libelle={tr('retraits.g.retire') + (code ? ' · ' + code : '')} onClick={() => retirer(c)} className="av3-code-coche" attrs={{ 'data-av-retire': c.cle }}/> : null}
    </div>
  );
}
