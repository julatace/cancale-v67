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
//  Composant PUR d'affichage : l'état et les gestes viennent du moteur de Colis.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { nomFormatImpression } from './nomFormat.js';   // (9 déc., lot thermique-imprimante) le VRAI papier
import { useLangue } from '../i18n/react.js';
import { Pourquoi } from '../natif/Actions.jsx';
import SceneTampons from './SceneTampons.jsx';
import { ouvrirLiaison } from '../liaisonEtat.js';   // (5 déc.) « Relier » d'un bordereau sans N° hors Vinted
const NOM_SITE_APX = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
import { absentsDuLot } from './lotSimple.js';
import { etiquetteSansNum } from './tampons.js';
// (20 déc., lot etiquetage) « Ma référence » cochée et rien lu par SA règle : l'aperçu le DIT (rien n'est tamponné à sa place).
const raisonSkuApx = (r) => (r === 'ambigu' ? tr('etiq.raison.ambigu') : r === 'descriptionPasLue' ? tr('etiq.raison.descriptionPasLue') : r === 'prefixeVide' ? tr('etiq.raison.prefixeVide') : tr('etiq.raison.pasTrouve'));
const skuManque = (pg) => !!(pg && pg.etiquetage && pg.etiquetage.sku !== 'lu');   // (14 déc.) sans N° : « <titre> · N° ? », comme le tampon
import { Z_APERCU_IMPRESSION } from './couches.js';
import '../styles-tampons.css';
import '../styles-impression.css';   // (9 déc.) le lien « Régler l'imprimante »

// (12 déc., lot apercu-net — Julien : l'aperçu « complètement flou », N° illisible) Le MODE STREAM floute les bordereaux à
// l'écran (index.html, `data-stream-bordereaux`). Cette feuille sert à vérifier le N° : flouée, elle le DIT et un toucher
// « Montrer » la rend nette, ici seulement (le mode reste allumé ailleurs ; rien n'est écrit).
const flouBordereauxActif = () => {
  try { const d = document.documentElement; return d.getAttribute('data-stream') === '1' && d.getAttribute('data-stream-bordereaux') === '1'; } catch (_) { return false; }
};
function useFlouBordereaux() {
  const [flou, setFlou] = React.useState(flouBordereauxActif);
  React.useEffect(() => {
    if (typeof MutationObserver === 'undefined') return undefined;
    const o = new MutationObserver(() => setFlou(flouBordereauxActif()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-stream', 'data-stream-bordereaux'] });
    setFlou(flouBordereauxActif());
    return () => o.disconnect();
  }, []);
  return flou;
}
const MARGE_CADRE = 8;   // points de blanc autour de l'étiquette montrée
const RAISONS = ['pasLu', 'sansPdf', 'illisible', 'retourSansPdf', 'retourIllisible'];
const raisonDe = (r) => tr(`impr.raison.${RAISONS.includes(r) ? r : 'pasLu'}`);
const qui = (l) => (l && l.num ? `N°${l.num}` : tr('tampons.apx.numQ'));
// (14 déc., Julien : « attente Vinted ça veut rien dire ») Ce que le tampon écrit sans N° sûr, tous les sites : le titre de CETTE
// vente (son bordereau), puis « N° ? » — une aide pour trouver l'article, jamais une identité (src/impression/tampons.js).
const etiquetteDe = (it) => etiquetteSansNum(it && it.title, { avec: (t) => tr('tampons.apx.titreNumQ', { titre: t }), seul: tr('tampons.apx.numQ') });
// Le papier retenu (`vrm_imprimante`) : normale (A4), thermique (10×15) ou planche4 (4 par A4).
const PAPIERS = ['normale', 'thermique', 'planche4'];
const papierDe = (f) => (PAPIERS.includes(String(f)) ? String(f) : 'normale');
// Un bordereau Vinted sans N° : la vente n'a pas encore l'identité de son annonce ; jamais deviné (14 déc. : le tampon écrit
// « <titre> · N° ? » sur tous les sites — `etiquetteDe` ; ce drapeau ne décide plus que de la note et du bouton « Relier »).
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

// Les bordereaux qui manquent : NOMMÉS, avec leur raison et « Réessayer ».
function Manquants({ liste, onReessayer }) {
  if (!liste.length) return null;
  return (
    <div className="vrm-apx-manque" role="alert" data-impr-apercu-manque={liste.length}>
      <b>{tr('tampons.apx.manque', { n: liste.length })}</b>
      <ul>
        {liste.map((m) => (
          <li key={m.cle} data-impr-apercu-manque-cle={m.cle} data-raison={m.raison || 'pasLu'}>
            <span className="vrm-apx-manque-qui">{qui(m)}</span>
            {m.titre ? <span className="vrm-apx-manque-titre">{m.titre}</span> : null}
            <span className="vrm-apx-manque-raison">{raisonDe(m.raison)}</span>
          </li>
        ))}
      </ul>
      {onReessayer ? <button type="button" className="sb-touche vrm-apx-reessayer" data-impr-apercu-reessayer="" onClick={onReessayer}>{tr('tampons.apx.reessayer')}</button> : null}
    </div>
  );
}

// ── L'ATTENTE : la pile qui se remplit au rythme réel ───────────────────────
function AttenteBordereaux({ lignes, progression, onReessayer }) {
  const etats = (progression && progression.etats) || {}, raisons = (progression && progression.raisons) || {};
  const total = lignes.length;
  const lus = lignes.filter((l) => etats[l.cle] === 'lu' || etats[l.cle] === 'pose').length;
  const poses = lignes.filter((l) => etats[l.cle] === 'pose').length;
  const ko = lignes.filter((l) => etats[l.cle] === 'ko');
  const prets = poses + ko.length;
  const phase = lus + ko.length < total ? 'lecture' : prets < total ? 'tampon' : 'fin';
  const compte = phase === 'lecture' ? lus + ko.length : prets;
  const part = total ? (lus + poses + ko.length * 2) / (2 * total) : 0;
  const MAX = 8, vus = lignes.slice(0, MAX), reste = total - vus.length;
  return (
    <div className="vrm-apx-attente" data-acc-pendant="colis.imprimer" data-impr-apercu-prepare="" data-impr-attente={phase} data-impr-attente-fait={prets} data-impr-attente-total={total}>
      <div className="vrm-apx-pile" aria-hidden="true">
        {vus.map((l, i) => {
          const e = etats[l.cle] || 'attente';
          return (
            <div key={l.cle} className="vrm-apx-feuillet" data-impr-attente-carte={l.cle} data-etat={e} style={{ '--i': i }}>
              <span className="vrm-apx-feuillet-traits"><i/><i/><i/></span>
              <span className="vrm-apx-feuillet-code"/>
              {e === 'pose' ? <span className="vrm-apx-tampon">{l.num ? `N°${l.num}` : '✓'}</span> : null}
              {e === 'ko' ? <span className="vrm-apx-feuillet-ko">!</span> : null}
            </div>
          );
        })}
        {reste > 0 ? <div className="vrm-apx-feuillet vrm-apx-feuillet-plus" data-etat="plus">+{reste}</div> : null}
      </div>
      <div className="vrm-apx-compteur" role="status" aria-live="polite" aria-label={tr('tampons.apx.attente.aria', { fait: compte, total })}>
        <b className="vrm-apx-compteur-n">{compte}<span>/{total}</span></b>
        <span className="vrm-apx-compteur-phase">{tr(`tampons.apx.attente.${phase}`)}</span>
      </div>
      <div className="vrm-apx-barre" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} aria-label={tr(`tampons.apx.attente.${phase}`)}>
        <span style={{ transform: `scaleX(${Math.max(0.02, part)})` }}/>
      </div>
      {ko.length ? <Manquants liste={ko.map((l) => ({ cle: l.cle, num: l.num, titre: l.titre, raison: raisons[l.cle] }))} onReessayer={onReessayer}/> : null}
    </div>
  );
}

// ── UNE DIAPOSITIVE : la page du bordereau, cadrée sur son étiquette ─────────
function Diapo({ pg, pose, perso, res, largeurDispo, hauteurMax, dessiner, occupe, onPoser, onRefus, onVignette, flouStream = true }) {
  const cadre = cadreMontre(pose, 'page');
  const ppt = Math.max(0.2, Math.min(largeurDispo / cadre.w, hauteurMax / cadre.h, 1400 / pose.W));
  const largeur = Math.round(pose.W * ppt);
  return (
    <div className="vrm-apx-fenetre" data-impr-apercu-cadre={cadre.w >= pose.W - 0.5 && cadre.h >= pose.H - 0.5 ? 'page' : 'etiquette'}
      style={{ width: Math.round(cadre.w * ppt), height: Math.round(cadre.h * ppt) }}>
      <div className="vrm-apx-decale" style={{ transform: `translate(${-Math.round(cadre.x * ppt)}px, ${-Math.round(cadre.y * ppt)}px)` }}>
        <SceneTampons octets={res.unitBytes || res.bytes} pose={pose} largeur={largeur} dessiner={dessiner} occupe={occupe} flouStream={flouStream}
          libres={{ n: !!perso.n || (pose.libre && !('n' in perso)), m: !!perso.m }} libelles={{ n: tr('tampons.el.n'), m: tr('tampons.el.m'), mVerrou: tr('tampons.el.mVerrou') }}
          onDessine={(cv) => onVignette(pg.cle, cv, pose, cadreMontre(pose, 'page'))}
          onPoser={onPoser} onRefus={onRefus}/>
      </div>
    </div>
  );
}

export default function ApercuAvantImpression({ onMonte, Feuille, Bouton, etat, entree, dessiner, onPoser, onOrigine, onTous, onImprimer, onFermer, onPapier = null, occupe = false, progression = null }) {
  useLangue();
  React.useEffect(() => { if (onMonte) onMonte(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const [vu, setVu] = React.useState(null);      // le dernier PDF prêt montré (pas d'éclair pendant qu'on refait)
  React.useEffect(() => { if (entree && entree.etat === 'pret' && entree.res) setVu(entree.res); }, [entree && entree.res, entree && entree.etat]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [refus, setRefus] = React.useState(null);
  const flouStream = useFlouBordereaux();
  const [montre, setMontre] = React.useState(false);   // « Montrer » touché : nette dans CETTE feuille
  const flou = flouStream && !montre;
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
  const res = vu;
  const enCours = !entree || entree.etat === 'encours';
  const n = (etat.choisies || []).length;
  const pret = !!(entree && entree.etat === 'pret');
  const plages = res ? (res.plages || []) : [];
  const items = res ? (res.items || []) : [];
  const largeurEcran = typeof window !== 'undefined' ? window.innerWidth : 420;
  const [hauteurEcran] = React.useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  const mobile = largeurEcran < 640;
  const largeurDispo = Math.max(200, (largeurPiste || Math.min(680, largeurEcran - 48)) - 16);
  // (2 déc.) La feuille entière : une A4 est haute — à l'ordinateur on lui donne la hauteur de l'écran moins le titre et le pied.
  const hauteurMax = Math.max(300, mobile ? Math.round(hauteurEcran * 0.46) : Math.min(820, hauteurEcran - 510));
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
  }, [!!res]);   // eslint-disable-line react-hooks/exhaustive-deps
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
  const nImprime = res ? plages.length : n;
  const plageCourante = plages[Math.min(actif, Math.max(0, plages.length - 1))] || null;
  const itCourant = plageCourante ? (items.find((x) => String(x.cle) === String(plageCourante.cle)) || {}) : {};
  const poseCourante = plageCourante ? ((plageCourante.poses || [])[0] || null) : null;
  const etatFeuille = pret ? 'pret' : enCours ? 'encours' : (entree && entree.etat) || 'encours';
  const nSkuManque = plages.filter(skuManque).length;
  return (
    <Feuille onClose={onFermer} maxWidth={720} z={Z_APERCU_IMPRESSION} titre={tr('tampons.apx.titre')} data-impr-apercu={etatFeuille} data-impr-apercu-n={n} data-noswipe="1" className="vrm-impr-feuille vrm-tampons-apercu vrm-apx">
      {!res ? (
        entree && entree.etat === 'echec' ? <p role="alert" className="vrm-impr-sous">{tr('tampons.apercu.ko')}</p>
          : <AttenteBordereaux lignes={lignesAttente} progression={progression} onReessayer={etat.reessayer || null}/>
      ) : (
        <div className="vrm-apx-corps" data-impr-apercu-vue="page" data-impr-apercu-papier={papier} data-impr-apercu-actif={actif}>
          <div className="vrm-apx-tete">
            <div className="vrm-apx-tete-texte">
              <p className="vrm-apx-phrase">{tr('tampons.apx.phrase')}</p>
              <Pourquoi attrs={{ 'data-impr-apercu-pourquoi': '' }}>{tr('tampons.apx.pourquoi')}</Pourquoi>
            </div>
            <button type="button" className="vrm-apx-papier" data-impr-apercu-format={papier} disabled={!onPapier || occupe}
              aria-label={tr('impr.formatAria', { format: nomFormatImpression(papier) })} onClick={() => onPapier && onPapier()}>
              <span className="vrm-apx-papier-pastille">{nomFormatImpression(papier)}{onPapier ? <span className="vrm-apx-papier-fleche" aria-hidden="true">▾</span> : null}</span>
            </button>
            {/* (9 déc., lot thermique-imprimante) Lien discret : la carte « Régler ton imprimante, une fois » de Réglages. */}
            {papier === 'thermique' ? <button type="button" className="vrm-impr-lien vrm-apx-regler" data-impr-apercu-regler="" onClick={() => {
              try { sessionStorage.setItem('vrm_regler_imprimante_ouvrir', '1'); } catch (_) {}
              try { onFermer && onFermer(); } catch (_) {}
              try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=imprimante' })); } catch (_) {}
            }}>{tr('thimp.apercu.regler')}</button> : null}
          </div>
          <Manquants liste={absents.map((a) => ({ ...a, cle: String(a.cle) }))} onReessayer={etat.reessayer || null}/>
          {nSkuManque > 1 ? <p className="vrm-apx-note" role="status" data-impr-apercu-sku-manque={nSkuManque}><b>{tr('etiq.apx.pasTrouvees', { n: nSkuManque })}</b></p> : null}
          {flou ? (
            <div className="vrm-apx-stream" data-impr-apercu-stream="flou" data-stream-libre="">
              <p className="vrm-apx-note">{tr('tampons.apx.streamFlou')}</p>
              <button type="button" className="sb-touche vrm-apx-stream-montrer" data-impr-apercu-montrer="" onClick={() => setMontre(true)}>{tr('tampons.apx.streamMontrer')}</button>
            </div>
          ) : null}
          {refus ? <p role="alert" data-tampons-refus={refus} className="vrm-apx-note">{tr(`tampons.refus.${['qr', 'code', 'adresse'].includes(refus) ? refus : 'code'}`)}</p> : null}
          {entree && entree.etat === 'echec' ? <p role="alert" className="vrm-apx-note">{tr('tampons.apercu.ko')}</p> : null}
          <div className="vrm-apx-scene">
            <div ref={piste} className="vrm-apx-piste vrm-tampons-apercu-liste" role="list" onScroll={surDefile}>
              {plages.map((pg, i) => {
                const it = items.find((x) => String(x.cle) === String(pg.cle)) || {};
                const pose = (pg.poses || [])[0] || null;
                const perso = (etat.places || {})[pg.cle] || {};
                return (
                  <div key={pg.cle} role="listitem" aria-label={`${qui({ num: it.numero })} · ${tr('tampons.apx.position', { i: i + 1, n: plages.length })}`} className="vrm-apx-diapo vrm-tampons-apercu-item" data-impr-apercu-item={pg.cle} data-cle-forme={pose ? pose.cle : ''} data-mode={pose ? pose.mode : ''} data-zone={pose ? pose.zone || '' : ''}
                    data-cartouche-num={pg.cartouche ? pg.cartouche.numero : undefined} data-cartouche-titre={pg.cartouche ? pg.cartouche.titre : undefined} data-cartouche-grand={pg.cartouche && pg.cartouche.grand ? pg.cartouche.grand : undefined} data-sku={pg.etiquetage ? pg.etiquetage.sku : undefined}
                    data-n={pose && pose.place ? `${pose.place.x.toFixed(1)},${pose.place.y.toFixed(1)}` : ''} data-m={pose && pose.mentionBoite ? `${pose.mentionBoite.x.toFixed(1)},${pose.mentionBoite.y.toFixed(1)}` : ''}>
                    {pose ? <Diapo pg={pg} pose={pose} perso={perso} res={res} largeurDispo={largeurDispo} hauteurMax={hauteurMax} dessiner={dessiner} occupe={occupe || enCours} flouStream={flou}
                      onVignette={surVignette} onPoser={(quoi, b, f) => { setRefus(null); onPoser(pg.cle, quoi, b, pose, f); }} onRefus={(q) => setRefus(q)}/>
                      : <p className="vrm-impr-sous">{tr('tampons.apercu.sansPose')}</p>}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="vrm-apx-legende">
            {plages.length > 1 && !mobile ? (
              <div className="vrm-apx-fleches">
                <button type="button" className="sb-rond vrm-apx-fleche" aria-label={tr('tampons.apx.precedent')} disabled={actif <= 0} onClick={() => allerA(actif - 1)} data-impr-apercu-precedent=""><span aria-hidden="true">‹</span></button>
                <button type="button" className="sb-rond vrm-apx-fleche" aria-label={tr('tampons.apx.suivant')} disabled={actif >= plages.length - 1} onClick={() => allerA(actif + 1)} data-impr-apercu-suivant=""><span aria-hidden="true">›</span></button>
              </div>
            ) : null}
            <div className="vrm-apx-legende-texte">
              {itCourant.numero && plages.length <= 1 ? <b className="vrm-apx-num">N°{itCourant.numero}</b> : null}
              <span className="vrm-apx-titre">{itCourant.title || ''}</span>
            </div>
            {poseCourante ? <button type="button" className="sb-lien vrm-apx-origine" data-impr-apercu-origine={`${plageCourante.cle}:n`} disabled={occupe} onClick={() => onOrigine(plageCourante.cle, 'n', poseCourante)}>{tr('tampons.apercu.origine.n')}</button> : null}
          </div>
          {/* (5 déc., Julien : « jamais par le titre ») Sans N° prouvé : l'aperçu le DIT (le tampon écrit l'état, jamais le titre seul). */}
          {!itCourant.retour && !String(itCourant.numero || '').trim() ? (
            <div className="vrm-apx-sans-num" data-impr-apercu-sans-num={itCourant.site || ''}>
              <p className="vrm-apx-note"><b data-impr-apercu-etiquette="">{etiquetteDe(itCourant)}</b>{' — '}{attenteVinted(itCourant) ? tr('tampons.apx.attenteVintedNote') : tr('tampons.apx.sansNumNote')}</p>
              {/* Hors Vinted : « Relier » ouvre la liaison de CE site sur l'identité de SON annonce (le lien posé à la main, §5).
                  Vinted : aucun bouton (décision du 2 déc. : le N° vient seul de l'identité, audit-ventes-relier-achat). */}
              {!attenteVinted(itCourant) && NOM_SITE_APX[itCourant.site] ? (
                <button type="button" className="sb-lien vrm-apx-relier" data-impr-apercu-relier={itCourant.site} disabled={occupe}
                  onClick={() => { const id = itCourant.ligne && itCourant.ligne.annonceId; ouvrirLiaison(id ? { site: NOM_SITE_APX[itCourant.site], id } : { site: NOM_SITE_APX[itCourant.site] }); }}>{tr('tampons.apx.relier')}</button>
              ) : null}
              <details className="vrm-apx-pourquoi"><summary>{tr('acc.pourquoi')}</summary><p>{tr('tampons.apx.sansNumPourquoi')}</p></details>
            </div>
          ) : null}
          {skuManque(plageCourante) ? (
            <p className="vrm-apx-note" role="status" data-impr-apercu-sku="pas-trouvee" data-raison={plageCourante.etiquetage.raison || 'pasTrouve'}>
              <b>{tr('etiq.pasTrouvee')}</b>{' — '}{raisonSkuApx(plageCourante.etiquetage.raison)}
            </p>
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
                    aria-label={tr('tampons.apx.vignette', { qui: it.numero ? qui({ num: it.numero }) : qui({}) })} onClick={() => allerA(i)}>
                    <span className="vrm-apx-vignette-img">{vignettes[pg.cle] ? <img src={vignettes[pg.cle]} alt="" decoding="async" data-stream-image={flou ? 'bordereau' : undefined}/> : <i/>}</span>
                    {it.numero ? <span className="vrm-apx-vignette-num">{`N°${it.numero}`}</span>
                      : <span className="vrm-apx-vignette-num" data-impr-apercu-attente-vinted={attenteVinted(it) ? '' : undefined}>{tr('tampons.apx.numQ')}</span>}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      )}
      <div ref={pied} className="vrm-tampons-apercu-pied vrm-apx-pied">
        {res ? (
          <label className="vrm-tampon-case vrm-apx-tous">
            <input type="checkbox" data-impr-apercu-tous={etat.tous ? '1' : '0'} checked={!!etat.tous} onChange={(e) => onTous(e.target.checked)}/>
            {tr('tampons.apercu.tous')}
          </label>
        ) : <span/>}
        <Bouton variante="primaire" plein icone="printer" data-impr-apercu-imprimer="" data-imprime="1" disabled={occupe || !res} onClick={onImprimer}>{tr('tampons.apx.imprimer', { n: nImprime })}</Bouton>
      </div>
    </Feuille>
  );
}
