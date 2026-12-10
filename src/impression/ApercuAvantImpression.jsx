// ════════════════════════════════════════════════════════════════════════════
//  L'APERÇU AVANT IMPRESSION (16 nov., lot tampons-parametres ; refait le 1er déc., lot apercu-bordereaux)
//  Julien, 16 nov. : « je sélectionne ce que je veux imprimer, et après ça m'ouvre une vignette […] le N° / le
//  tamponnage je peux le régler là où je veux ; et quand je touche Imprimer, les réglages sont appliqués ».
//  Julien, 1er déc. : « je veux que tu fasses une animation le temps que la génération du bordereau soit finie, je
//  veux que tout soit parfait parce que là je n'aime pas le design ».
//
//  · PENDANT : une pile de bordereaux miniatures qui se remplit au rythme RÉEL de la préparation (chaque PDF
//    récupéré, chaque tampon posé — `progression.etats`, posé par `composerLot`), un compteur « 3/5 » ; un bordereau
//    qui échoue est DIT avec sa raison et « Réessayer ». Dès que le PDF est prêt, l'aperçu s'affiche (aucune attente
//    ajoutée) ; mouvement réduit ⇒ aucun déplacement.
//  · APRÈS : l'ÉTIQUETTE d'abord, en grand (`pose.etiquette`, la partie utile ; les consignes du transporteur restent
//    dans le PDF, « Page entière » les montre) ; un ruban de vignettes avec leur N° pour passer de l'un à l'autre ;
//    une phrase (le reste sous « Pourquoi ? ») ; UN bouton plein « Imprimer N bordereaux ».
//  · le N° se déplace / s'agrandit sur l'étiquette (`SceneTampons` : aimantation, zones interdites hachurées et
//    refusées) ; « Appliquer à tous les bordereaux de ce type » (coché : la place est gardée pour la forme,
//    `vrm_tampons`) ; « N° à sa place d'origine ».
//  · RIEN ne s'imprime avant « Imprimer » : ce toucher ouvre le PDF fait avec EXACTEMENT ces placements.
//  · (2 déc., lot bordereau-format — Julien : « Pourquoi ici j'ai un bordereau d'imprimante thermique alors que j'ai
//    sélectionné classique ? ») L'aperçu montre EXACTEMENT la feuille qui sortira : la page A4 entière en imprimante
//    classique (l'étiquette 10×15 à sa taille réelle, en haut, son pointillé, le N° à côté), une étiquette 10×15 par page
//    en thermique — plus de cadrage sur l'étiquette seule, plus de bascule « Étiquette / Page entière ». Le papier est
//    rappelé par UNE pastille (« Classique · A4 », le libellé de Colis), touchable pour le changer (`onPapier`).
//    Un bordereau Vinted sans N° (la vente n'a pas encore son identité) dit « Attente Vinted », jamais « — ».
//  · (9 déc., lot v4-bordereaux — animation et geste validés par Julien) L'ATTENTE est `AttenteBordereaux` (la pile,
//    le tampon qui se pose, « n sur N » = PDF reçus, la coche, l'étiquette qui va sur sa feuille A4) ; l'en-tête n'a plus
//    de titre (la croix, la pastille du papier) ; sous la feuille, UNE fente à place fixe : « N°32 Modèle · taille 1 / 6 »,
//    remplacée pendant le geste par l'indice en 3 mots (« Pas sur l'adresse », « 12 mm au minimum ») ; « N° déplacé ·
//    Annuler » 4 s ; le bouton blanc « Imprimer N bordereaux » est là dès la première image, éteint, et s'allume à la fin.
//  Composant PUR d'affichage : l'état et les gestes viennent du moteur de Colis.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import SceneTampons from './SceneTampons.jsx';
import AttenteBordereaux, { raisonCourte } from './AttenteBordereaux.jsx';
import { titreTaille } from '../natif/v4.jsx';
import '../natif/v4-bordereaux.css';
import { ouvrirLiaison } from '../liaisonEtat.js';   // (5 déc.) « Relier » d'un bordereau sans N° hors Vinted
const NOM_SITE_APX = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
import { absentsDuLot } from './lotSimple.js';
import { Z_APERCU_IMPRESSION } from './couches.js';
import '../styles-tampons.css';

const MARGE_CADRE = 8;   // points de blanc autour de l'étiquette montrée
const RAISONS = ['pasLu', 'sansPdf', 'illisible', 'retourSansPdf', 'retourIllisible'];
const raisonDe = (r) => tr(`impr.raison.${RAISONS.includes(r) ? r : 'pasLu'}`);
const qui = (l) => (l && l.num ? `N°${l.num}` : tr('tampons.apx.sansNum'));
// Le papier retenu (`vrm_imprimante`) : normale (A4), thermique (10×15) ou planche4 (4 par A4).
const PAPIERS = ['normale', 'thermique', 'planche4'];
const papierDe = (f) => (PAPIERS.includes(String(f)) ? String(f) : 'normale');
// Un bordereau Vinted sans N° : la vente n'a pas encore l'identité de son annonce (« Attente Vinted », le libellé de Ventes) ;
// jamais deviné. Ailleurs (Leboncoin, eBay, un retour), « Sans N° ».
const attenteVinted = (it) => !!it && it.site === 'vinted' && !it.retour && !String(it.numero || '').trim();

// Le cadre montré d'une page : l'étiquette (et le tampon s'il en déborde), sinon la page entière.
export const cadreMontre = (pose, vue) => {
  const page = { x: 0, y: 0, w: pose.W, h: pose.H };
  const e = pose.etiquette;
  if (vue === 'page' || !e || !(e.w > 40 && e.h > 40)) return page;
  let x = e.x, y = e.y, X = e.x + e.w, Y = e.y + e.h;
  const b = pose.place;
  if (b) { x = Math.min(x, b.x); y = Math.min(y, b.y); X = Math.max(X, b.x + b.w); Y = Math.max(Y, b.y + b.h); }
  x = Math.max(0, x - MARGE_CADRE); y = Math.max(0, y - MARGE_CADRE); X = Math.min(pose.W, X + MARGE_CADRE); Y = Math.min(pose.H, Y + MARGE_CADRE);
  if ((X - x) * (Y - y) > pose.W * pose.H * 0.9) return page;
  return { x, y, w: X - x, h: Y - y };
};

const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Les bordereaux qui manquent : NOMMÉS, chacun sur UNE ligne (« N°27 · PDF pas reçu », ≤ 5 mots), et « Réessayer ».
function Manquants({ liste, onReessayer }) {
  if (!liste.length) return null;
  return (
    <div className="vrm-apx-manque-v4" role="alert" data-impr-apercu-manque={liste.length} aria-label={tr('tampons.apx.manque', { n: liste.length })}>
      {liste.map((m, i) => (
        <div key={m.cle} className="vrm-bx-manque" data-impr-apercu-manque-cle={m.cle} data-raison={m.raison || 'pasLu'} title={raisonDe(m.raison)}>
          <p><b>{qui(m)}</b> <span>{`· ${raisonCourte(m.raison)}`}</span></p>
          {i === 0 && onReessayer ? <button type="button" className="vrm-apx-reessayer" data-impr-apercu-reessayer="" onClick={onReessayer}>{tr('tampons.apx.reessayer')}</button> : null}
        </div>
      ))}
    </div>
  );
}

// ── UNE DIAPOSITIVE : la page du bordereau, entière (ce qui sort de l'imprimante) ─────────
function Diapo({ pg, pose, perso, res, largeurDispo, hauteurMax, dessiner, occupe, onPoser, onRefus, onIndice, onVignette, onPrendre, commandeTaille }) {
  const cadre = cadreMontre(pose, 'page');
  const ppt = Math.max(0.2, Math.min(largeurDispo / cadre.w, hauteurMax / cadre.h, 1400 / pose.W));
  const largeur = Math.round(pose.W * ppt);
  return (
    <div className="vrm-apx-fenetre" data-impr-apercu-cadre={cadre.w >= pose.W - 0.5 && cadre.h >= pose.H - 0.5 ? 'page' : 'etiquette'}
      style={{ width: Math.round(cadre.w * ppt), height: Math.round(cadre.h * ppt) }}>
      <div className="vrm-apx-decale" style={{ transform: `translate(${-Math.round(cadre.x * ppt)}px, ${-Math.round(cadre.y * ppt)}px)` }}>
        <SceneTampons octets={res.unitBytes || res.bytes} pose={pose} largeur={largeur} dessiner={dessiner} occupe={occupe}
          libres={{ n: !!perso.n || (pose.libre && !('n' in perso)), m: !!perso.m }} libelles={{ n: tr('tampons.el.n'), m: tr('tampons.el.m'), mVerrou: tr('tampons.el.mVerrou') }}
          onDessine={(cv) => onVignette(pg.cle, cv, pose, cadreMontre(pose, 'page'))}
          onPoser={onPoser} onRefus={onRefus} onIndice={onIndice} onPrendre={onPrendre} commandeTaille={commandeTaille}/>
      </div>
    </div>
  );
}

const ICONE_IMPRIMER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z"/></svg>
);
const INDICES = ['adresse', 'code', 'qr', 'mini', 'glisse'];
// (9 déc.) « Glisse le N° » : montré au PREMIER usage seulement, effacé au premier geste — un confort de CET appareil
// (jamais une donnée), d'où le stockage du navigateur, protégé (navigation privée : on le remontre, sans plus).
const CLE_GLISSE_VU = 'vrm_bx_glisse_vu';
const glisseDejaVu = () => { try { return localStorage.getItem(CLE_GLISSE_VU) === '1'; } catch (_) { return false; } };
const ICONE_ENREGISTRER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>
);

export default function ApercuAvantImpression({ onMonte, Feuille, Bouton, etat, entree, dessiner, onPoser, onOrigine, onTous, onImprimer, onEnregistrer = null, onFermer, onPapier = null, occupe = false, progression = null }) {   // eslint-disable-line no-unused-vars
  useLangue();
  const [glisseVu, setGlisseVu] = React.useState(glisseDejaVu);
  const surPrendre = () => { if (glisseVu) return; setGlisseVu(true); try { localStorage.setItem(CLE_GLISSE_VU, '1'); } catch (_) {} };
  const [cmdTaille, setCmdTaille] = React.useState(null);   // les boutons −/+ (ordinateur) : { f, k } pour la diapositive montrée
  const tailleDe = (f) => { surPrendre(); setCmdTaille({ f, k: Date.now() + Math.random() }); };
  React.useEffect(() => { if (onMonte) onMonte(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const [vu, setVu] = React.useState(null);      // le dernier PDF prêt montré (pas d'éclair pendant qu'on refait)
  React.useEffect(() => { if (entree && entree.etat === 'pret' && entree.res) setVu(entree.res); }, [entree && entree.res, entree && entree.etat]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (9 déc.) L'attente reste montée jusqu'à la fin de SON animation (coche, l'étiquette sur sa feuille) ; un PDF déjà prêt à
  // l'ouverture (préparé d'avance au téléphone) montre l'aperçu tout de suite.
  const [attente, setAttente] = React.useState(() => !(entree && entree.etat === 'pret' && entree.res));
  const [refus, setRefus] = React.useState(null);
  const [indice, setIndice] = React.useState(null);
  const minuteurRefus = React.useRef(null);
  const [dernier, setDernier] = React.useState(null);   // « N° déplacé · Annuler » : { cle, quoi, avant, pose, libreAvant, k }
  React.useEffect(() => { if (!dernier) return undefined; const t = setTimeout(() => setDernier(null), 4000); return () => clearTimeout(t); }, [dernier]);
  React.useEffect(() => () => clearTimeout(minuteurRefus.current), []);
  const papier = papierDe(etat && etat.format);
  const [actif, setActif] = React.useState(0);
  const [vignettes, setVignettes] = React.useState({});
  const piste = React.useRef(null), pied = React.useRef(null);
  // Le pied collant prend le fond de SA feuille (clair ou sombre) : rien ne transparaît dessous quand on fait défiler.
  React.useLayoutEffect(() => {
    const el = pied.current; const f = el && el.closest('.vrm-fs'); if (!el || !f) return;
    try { const c = getComputedStyle(f).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') el.style.background = c; } catch (_) {}
  });
  const [largeurPiste, setLargeurPiste] = React.useState(0);
  const pret = !!(entree && entree.etat === 'pret');
  const res = vu || (pret && entree.res ? entree.res : null);
  const montreApercu = !!res && !attente;
  const enCours = !entree || entree.etat === 'encours';
  const n = (etat.choisies || []).length;
  const plages = res ? (res.plages || []) : [];
  const items = res ? (res.items || []) : [];
  const largeurEcran = typeof window !== 'undefined' ? window.innerWidth : 420;
  const [hauteurEcran] = React.useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  const mobile = largeurEcran < 640;
  const largeurDispo = Math.max(200, (largeurPiste || Math.min(680, largeurEcran - 48)) - 16);
  // La feuille entière : au téléphone toute la largeur (la maquette : 346 × 489 à 390 px), à l'ordinateur la hauteur de
  // l'écran moins l'en-tête et le pied.
  const hauteurMax0 = Math.max(300, mobile ? Math.min(hauteurEcran - 300, Math.round(largeurDispo * 1.42)) : Math.min(820, hauteurEcran - 420));
  // La largeur de la piste, mesurée UNE fois puis au redimensionnement de la fenêtre seulement (arrondie à 8 px) : une
  // largeur qui bouge redessine chaque page, et un dessin plus ancien qui finit après un plus récent décalerait la page
  // sous ses tampons.
  React.useLayoutEffect(() => {
    const el = piste.current; if (!el) return undefined;
    let t = null;
    const m = () => { const w = Math.floor((el.clientWidth || 0) / 8) * 8; setLargeurPiste((x) => (Math.abs(x - w) >= 16 ? w : x)); };
    m();
    const r = () => { clearTimeout(t); t = setTimeout(m, 180); };
    window.addEventListener('resize', r);
    return () => { clearTimeout(t); window.removeEventListener('resize', r); };
  }, [montreApercu]);   // eslint-disable-line react-hooks/exhaustive-deps
  const allerA = (i) => {
    const el = piste.current; if (!el) return;
    const k = Math.max(0, Math.min(plages.length - 1, i));
    setActif(k);
    const it = el.children[k]; const x = it ? it.offsetLeft - el.children[0].offsetLeft : k * el.clientWidth;
    try { el.scrollTo({ left: x, behavior: reduit() ? 'auto' : 'smooth' }); } catch (_) { el.scrollLeft = x; }
  };
  const surDefile = () => {
    const el = piste.current; if (!el || !el.children.length) return;
    const o = el.children[0].offsetLeft; let k = 0, d = Infinity;
    for (let i = 0; i < el.children.length; i++) { const dd = Math.abs(el.children[i].offsetLeft - o - el.scrollLeft); if (dd < d) { d = dd; k = i; } }
    if (k !== actif) setActif(k);
  };
  // La vignette du ruban : l'étiquette copiée du rendu de la diapositive (aucun second rendu du PDF).
  const surVignette = (cle, cv, pose, cadre) => {
    try {
      const k = cv.width / pose.W, W = 112, H = Math.max(1, Math.round(W * cadre.h / cadre.w));
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(cv, cadre.x * k, cadre.y * k, cadre.w * k, cadre.h * k, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/png');
      setVignettes((v) => (v[cle] === url ? v : { ...v, [cle]: url }));
    } catch (_) {}
  };
  const lignesAttente = (etat.choisies || []).map((l) => ({ cle: String(l.cle), num: l.num || '', titre: l.titre || '' }));
  const absents = res && res.lignes ? absentsDuLot(res.lignes, res.reussies || plages.map((p) => p.cle), res.raisons || {}) : [];
  // (maquette 03) la carte du raté prend sa place sous la feuille : la feuille rapetisse d'autant, rien n'est coupé.
  const hauteurMax = Math.max(300, hauteurMax0 - (absents.length ? 72 + 60 * (Math.min(absents.length, 3) - 1) : 0));
  // (9 déc., maquette « Un bordereau manque ») des ratés : « Imprimer les N » (les autres partent tout de suite), dès l'attente.
  const koAttente = Object.values((progression && progression.etats) || {}).filter((e) => e === 'ko').length;
  const manquent = res ? absents.length : koAttente;
  const nImprime = res ? plages.length : Math.max(0, n - koAttente);
  const texteImprimer = manquent ? (nImprime === 1 ? tr('tampons.bx.imprimerLe') : tr('tampons.bx.imprimerLes', { n: nImprime })) : tr('tampons.apx.imprimer', { n: nImprime });
  const plageCourante = plages[Math.min(actif, Math.max(0, plages.length - 1))] || null;
  const itCourant = plageCourante ? (items.find((x) => String(x.cle) === String(plageCourante.cle)) || {}) : {};
  const poseCourante = plageCourante ? ((plageCourante.poses || [])[0] || null) : null;
  const etatFeuille = pret && montreApercu ? 'pret' : enCours || (pret && !montreApercu) ? 'encours' : (entree && entree.etat) || 'encours';
  // Le refus dit sous la feuille (3 mots) ; l'attribut reste jusqu'au geste suivant, le mot s'efface après 1,6 s.
  const [refusVu, setRefusVu] = React.useState(false);
  const surRefus = (q) => { setRefus(q); setRefusVu(true); clearTimeout(minuteurRefus.current); minuteurRefus.current = setTimeout(() => setRefusVu(false), 1600); };
  const motIndice = indice && INDICES.includes(indice) ? indice : refusVu && refus ? (['qr', 'code', 'adresse'].includes(refus) ? refus : 'code') : !glisseVu && montreApercu && poseCourante ? 'glisse' : null;
  const annuler = () => {
    const d = dernier; if (!d) return; setDernier(null);
    if (!d.libreAvant && onOrigine) onOrigine(d.cle, d.quoi, d.pose); else onPoser(d.cle, d.quoi, d.avant, d.pose, 1);
  };
  const numLeg = itCourant.numero ? `N°${itCourant.numero}` : attenteVinted(itCourant) ? tr('vl.attenteVinted') : tr('tampons.apx.sansNum');
  return (
    <Feuille onClose={onFermer} maxWidth={720} z={Z_APERCU_IMPRESSION} croix aria-label={tr('tampons.apx.titre')} data-impr-apercu={etatFeuille} data-impr-apercu-n={n} data-noswipe="1" className="vrm-impr-feuille vrm-tampons-apercu vrm-apx">
      <div className="vrm-bx-haut">
        <button type="button" className="vrm-apx-papier" data-impr-apercu-format={papier} disabled={!onPapier || occupe || !montreApercu}
          aria-label={tr('impr.formatAria', { format: tr(`impr.format.${papier}`) })} onClick={() => onPapier && onPapier()}>
          <span className="vrm-apx-papier-pastille">{tr(`impr.format.${papier}`)}{onPapier ? <span className="vrm-apx-papier-fleche" aria-hidden="true">▾</span> : null}</span>
        </button>
      </div>
      {!montreApercu ? (
        <AttenteBordereaux lignes={lignesAttente} progression={progression} papier={papier} fini={!!res} echec={!!(entree && entree.etat === 'echec' && !res)} onFin={() => setAttente(false)} onReessayer={etat.reessayer || null}/>
      ) : (
        <div className="vrm-apx-corps" data-impr-apercu-vue="page" data-impr-apercu-papier={papier} data-impr-apercu-actif={actif}>
          {entree && entree.etat === 'echec' ? <p role="alert" className="vrm-apx-note">{tr('tampons.bx.echec')}</p> : null}
          <div className="vrm-apx-scene">
            <div ref={piste} className="vrm-apx-piste vrm-tampons-apercu-liste" role="list" onScroll={surDefile}>
              {plages.map((pg, i) => {
                const it = items.find((x) => String(x.cle) === String(pg.cle)) || {};
                const pose = (pg.poses || [])[0] || null;
                const perso = (etat.places || {})[pg.cle] || {};
                return (
                  <div key={pg.cle} role="listitem" aria-label={`${qui({ num: it.numero })} · ${tr('tampons.apx.position', { i: i + 1, n: plages.length })}`} className="vrm-apx-diapo vrm-tampons-apercu-item" data-impr-apercu-item={pg.cle} data-cle-forme={pose ? pose.cle : ''} data-mode={pose ? pose.mode : ''} data-zone={pose ? pose.zone || '' : ''}
                    data-n={pose && pose.place ? `${pose.place.x.toFixed(1)},${pose.place.y.toFixed(1)}` : ''} data-m={pose && pose.mentionBoite ? `${pose.mentionBoite.x.toFixed(1)},${pose.mentionBoite.y.toFixed(1)}` : ''}>
                    {pose ? <Diapo pg={pg} pose={pose} perso={perso} res={res} largeurDispo={largeurDispo} hauteurMax={hauteurMax} dessiner={dessiner} occupe={occupe || enCours}
                      onVignette={surVignette} onIndice={setIndice} onPrendre={surPrendre} commandeTaille={i === actif ? cmdTaille : null}
                      onPoser={(quoi, b, f, info) => { setRefus(null); setRefusVu(false); if (info && info.avant) setDernier({ cle: pg.cle, quoi, avant: info.avant, pose, libreAvant: !!info.libreAvant, k: Date.now() }); onPoser(pg.cle, quoi, b, pose, f); }} onRefus={surRefus}/>
                      : <p className="vrm-impr-sous">{tr('tampons.apercu.sansPose')}</p>}
                  </div>
                );
              })}
            </div>
          </div>
          {/* LA FENTE : une place fixe sous la feuille — la légende, ou l'indice du geste (jamais les deux, rien ne bouge). */}
          <div className="vrm-bx-fente" data-impr-apercu-fente="" data-indice={motIndice || undefined} data-tampons-refus={refus || undefined}>
            <div className="vrm-bx-leg vrm-apx-legende-texte">
              {plages.length > 1 && !mobile ? (
                <span className="vrm-apx-fleches">
                  <button type="button" className="sb-rond vrm-apx-fleche" aria-label={tr('tampons.apx.precedent')} disabled={actif <= 0} onClick={() => allerA(actif - 1)} data-impr-apercu-precedent=""><span aria-hidden="true">‹</span></button>
                  <button type="button" className="sb-rond vrm-apx-fleche" aria-label={tr('tampons.apx.suivant')} disabled={actif >= plages.length - 1} onClick={() => allerA(actif + 1)} data-impr-apercu-suivant=""><span aria-hidden="true">›</span></button>
                </span>
              ) : null}
              <b className="vrm-apx-num">{numLeg}</b>
              <span className="vrm-apx-titre">{titreTaille(itCourant.title || '', itCourant.taille || itCourant.size_title || null)}</span>
              {plages.length > 1 ? <em data-impr-apercu-position="">{`${actif + 1} / ${plages.length}`}</em> : null}
            </div>
            <div className="vrm-bx-indice" aria-live="polite"><span><i/>{motIndice ? tr(`tampons.bx.indice.${motIndice}`) : ''}</span></div>
          </div>
          {/* (maquette 03) la carte du raté SOUS la feuille, au-dessus du bouton blanc */}
          <Manquants liste={absents.map((a) => ({ ...a, cle: String(a.cle) }))} onReessayer={etat.reessayer || null}/>
          {/* (5 déc., Julien : « jamais par le titre ») Sans N° prouvé : l'aperçu le DIT (le tampon écrit l'état, jamais le titre seul). */}
          {!itCourant.retour && !String(itCourant.numero || '').trim() ? (
            <div className="vrm-apx-sans-num" data-impr-apercu-sans-num={itCourant.site || ''}>
              <p className="vrm-apx-note">{attenteVinted(itCourant) ? <><b>{tr('vl.attenteVinted')}</b>{' · '}{tr('tampons.apx.attenteVintedNote')}</> : tr('tampons.apx.sansNumNote')}</p>
              {/* Hors Vinted : « Relier » ouvre la liaison de CE site sur l'identité de SON annonce (le lien posé à la main, §5).
                  Vinted : aucun bouton (décision du 2 déc. : le N° vient seul de l'identité, audit-ventes-relier-achat). */}
              {!attenteVinted(itCourant) && NOM_SITE_APX[itCourant.site] ? (
                <button type="button" className="sb-lien vrm-apx-relier" data-impr-apercu-relier={itCourant.site} disabled={occupe}
                  onClick={() => { const id = itCourant.ligne && itCourant.ligne.annonceId; ouvrirLiaison(id ? { site: NOM_SITE_APX[itCourant.site], id } : { site: NOM_SITE_APX[itCourant.site] }); }}>{tr('tampons.apx.relier')}</button>
              ) : null}
              <details className="vrm-apx-pourquoi"><summary>{tr('acc.pourquoi')}</summary><p>{tr('tampons.apx.sansNumPourquoi')}</p></details>
            </div>
          ) : null}
          {poseCourante && (poseCourante.mode === 'marge' || poseCourante.mode === 'fiche') ? <p className="vrm-apx-note" data-impr-apercu-signal={poseCourante.mode}>{tr(`tampons.apx.${poseCourante.mode}`)}</p> : null}
          {plages.length > 1 ? (
            <div className="vrm-apx-ruban" role="tablist" aria-label={tr('tampons.apx.ruban')}
              onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); allerA(actif + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); allerA(actif - 1); } }}>
              {plages.map((pg, i) => {
                const it = items.find((x) => String(x.cle) === String(pg.cle)) || {};
                const pose = (pg.poses || [])[0] || null;
                return (
                  <button key={pg.cle} type="button" role="tab" aria-selected={i === actif ? 'true' : 'false'} tabIndex={i === actif ? 0 : -1} className="vrm-apx-vignette" data-impr-apercu-vignette={pg.cle} data-signal={pose && (pose.mode === 'marge' || pose.mode === 'fiche') ? pose.mode : undefined}
                    aria-label={tr('tampons.apx.vignette', { qui: it.numero ? qui({ num: it.numero }) : attenteVinted(it) ? tr('vl.attenteVinted') : qui({}) })} onClick={() => allerA(i)}>
                    <span className="vrm-apx-vignette-img">{vignettes[pg.cle] ? <img src={vignettes[pg.cle]} alt="" decoding="async"/> : <i/>}</span>
                    {it.numero ? <span className="vrm-apx-vignette-num">{`N°${it.numero}`}</span>
                      : <span className="vrm-apx-vignette-num" data-impr-apercu-attente-vinted={attenteVinted(it) ? '' : undefined}>{attenteVinted(it) ? tr('vl.attenteVinted') : tr('tampons.apx.sansNum')}</span>}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="vrm-bx-reglages">
            <label className="vrm-tampon-case vrm-apx-tous">
              <input type="checkbox" data-impr-apercu-tous={etat.tous ? '1' : '0'} checked={!!etat.tous} onChange={(e) => onTous(e.target.checked)}/>
              {tr('tampons.apercu.tous')}
            </label>
            {poseCourante ? <button type="button" className="sb-lien vrm-apx-origine" data-impr-apercu-origine={`${plageCourante.cle}:n`} disabled={occupe} onClick={() => onOrigine(plageCourante.cle, 'n', poseCourante)}>{tr('tampons.apercu.origine.n')}</button> : null}
            {/* À l'ordinateur : la taille aussi par −/+ (discrets ; la molette sur le N° fait pareil) — jamais sous 12 mm. */}
            {poseCourante && !mobile ? (
              <span className="vrm-bx-taille" data-impr-apercu-taille="">
                <button type="button" className="sb-rond" aria-label={tr('tampons.bx.plusPetit')} disabled={occupe} onClick={() => tailleDe(1 / 1.1)} data-impr-apercu-moins=""><span aria-hidden="true">−</span></button>
                <button type="button" className="sb-rond" aria-label={tr('tampons.bx.plusGrand')} disabled={occupe} onClick={() => tailleDe(1.1)} data-impr-apercu-plus=""><span aria-hidden="true">+</span></button>
              </span>
            ) : null}
          </div>
        </div>
      )}
      <div ref={pied} className="vrm-tampons-apercu-pied vrm-apx-pied">
        <div className="vrm-bx-toast" data-on={dernier ? '1' : undefined} data-impr-apercu-annuler-toast="" role="status" aria-hidden={dernier ? undefined : 'true'}>
          {tr('tampons.bx.deplace')}
          <button type="button" data-impr-apercu-annuler="" tabIndex={dernier ? 0 : -1} disabled={!dernier || occupe} onClick={annuler}><span>{tr('tampons.bx.annuler')}</span></button>
        </div>
        {/* Le bouton blanc est là dès la première image, éteint (rien ne bouge) ; il s'allume quand la fin est jouée (coche, feuille) et le PDF prêt.
            « Enregistrer » (le même PDF en fichier, par les mêmes portes qu'Imprimer) en touche discrète à côté. */}
        <div className="vrm-bx-actions">
          {onEnregistrer ? (
            <button type="button" className="sb-touche vrm-bx-enregistrer" data-impr-apercu-enregistrer="" disabled={occupe || !montreApercu} onClick={onEnregistrer}
              aria-label={tr('tampons.pret.enregistrer')}>
              <span className="vrm-bx-enregistrer-ic" aria-hidden="true">{ICONE_ENREGISTRER}</span><span className="vrm-bx-enregistrer-txt">{tr('tampons.pret.enregistrer')}</span>
            </button>
          ) : null}
          <button type="button" className="n-v4-plein vrm-bx-imprimer" data-impr-apercu-imprimer="" data-imprime="1" disabled={occupe || !montreApercu} onClick={onImprimer}>
            <span className="n-v4-plein-centre"><span className="n-v4-plein-ic" aria-hidden="true">{ICONE_IMPRIMER}</span><span className="n-v4-plein-txt">{texteImprimer}</span></span>
          </button>
        </div>
      </div>
    </Feuille>
  );
}
