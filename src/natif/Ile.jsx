// ── src/natif/Ile.jsx — L'ÎLE DYNAMIQUE : LE SEUL POP-UP DE L'APP (3 déc., popups-beaux) ──────────────────────────────────
// Julien, devant la galerie des douze styles : « Île dynamique je veux que des pop up comme ça donc applique à tout ».
// Une pilule NOIRE en haut, au centre (à l'ordinateur : au centre de la zone de contenu, à droite de la barre latérale).
// Elle naît petite (une capsule), s'ouvre sur un ressort, le contenu se pose un instant après (fondu + net) :
//   [rond 40 : photo de l'article par identité · initiale · icône]  petite ligne grise   [montant]
//                                                                    ligne forte blanche
// le montant est VERT seulement pour l'argent d'une vente (§7 : une seule couleur, rare). Elle reste le temps de la lire
// (./ile.js `dureeIle`), puis se referme en capsule et disparaît ; la suivante s'ouvre ensuite (une à la fois, en file).
// Un toucher ouvre l'écran de l'élément (sinon la referme) ; balayer vers le haut ou de côté la renvoie ; Échap aussi.
// Souris dessus, doigt posé, focus clavier, onglet caché : le temps s'arrête. Mouvement réduit : un fondu, rien d'autre.
// La zone `aria-live` reste montée même vide (une zone créée avec son texte n'est pas annoncée par VoiceOver).
// (3 déc., animations-voyage — Julien : « je veux que ça soit modifié avec le visuel du pop-up ») L'île porte aussi un
// TRAVAIL qui change d'état sur place : `enPlace` (la même clé rafraîchie se remodèle sans repasser par la capsule, ressort
// vif ≤ 0,4 s), `compact` (la petite pilule : rond 28, une ligne), `progres` (un fil fin : vrai = en cours, 0..1 = la part
// faite), `photos: [a, b]` + `fusion` (deux photos côte à côte qui glissent l'une dans l'autre), `t2` (une 2e ligne grise :
// la raison), `garder` (pas de minuterie : elle reste jusqu'à ce qu'on la touche ou la balaie), `fermer` (posé par
// `fermerIle` : elle se referme comme d'habitude), `actionDroite` (UNE pilule à droite de la ligne : l'île reste basse). Voir src/natif/voyage.js et src/natif/relier-anim.js.
// (11 déc., lot decisions-expliquees — Julien : « des petits pop-up en haut, comme les notifications d'iPhone », il ADORE ceux-ci
// et leur animation d'apparition) L'île porte aussi un GROUPE : `detail: [{ cle, photo, t0, t1, t2, t3, ouvrir, actions, attrs }]`.
// Fermée, elle dit le groupe (« 3 colis partis ») ; un toucher la DÉPLIE sur le même ressort (le détail, une ligne par élément,
// chacune touchable avec son geste) et la garde ouverte ; touchée dépliée, elle part. `t3` : une ligne cachée (le n° de suivi)
// montrée par un APPUI LONG (450 ms) — sur une île seule ou une ligne du détail. L'animation d'apparition ne change pas.
// (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux. Les pop-up ne sont pas comme ça d'habitude.
// C'est un peu comme quand je reçois un message ») LE DESSIN DEVIENT CELUI D'UNE NOTIFICATION D'IPHONE ; le comportement (file,
// minuterie, balayage, toucher, groupe, gestes, appui long) ne change pas. Une carte arrondie et translucide qui DESCEND du haut :
//   [icône de VRM (ou la photo de l'article, l'icône de VRM en pastille)]  VRM ·························· maintenant
//                                                                           Titre en gras
//                                                                           une ligne de texte
// Le titre est `t0` (qui / quoi) s'il existe, sinon `t1` ; la ligne est alors `t1`, sinon `t2`. Plusieurs en file : les bords
// des suivantes dépassent sous la carte (la pile d'iOS). Plus de capsule ni de pilule noire.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Glyphe } from './icones.jsx';
import { abonnerIle, retirerIle, noterMontree, poserRessortIle } from './ile.js';
import { annoncerDansModale } from './annonce.js';
import { MQ_ORDINATEUR } from '../coque.js';
// (14 déc., filigrane-dossiers) Le petit robot, SEULEMENT pour « Reconnu par VRM » (`robot: ['lit', 'relie']`, src/reconnu/annoncer.js).
import Robot from '../robot/Robot.jsx';
// (29 déc., robot-anim — Julien : « plus d'animation pour qu'on comprenne à toutes les actions ») le kit du mouvement des actions :
//   `compteur: { n, m }` ⇒ « 3 sur 15 » qui ROULE ; `coche` ⇒ la coche du succès se dessine dans le rond (src/natif/mouvement.css).
import { Roule, Coche } from './Mouvement.jsx';
const RE_PHOTO_DUO = /^(https:\/\/[^\s"'<>]{8,600}|\/exemple\/[a-z0-9-]{3,80}\.webp|data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]{20,})$/i;
import './ile.css';

const CAPSULE_MS = 60;     // la capsule posée avant de s'ouvrir (le temps d'une image)
const FERME_MS = 440;      // la pilule se resserre
const PARTI_MS = 180;      // la capsule s'efface
const LONG_MS = 450;       // l'appui long qui déplie (n° de suivi, détail)
const RE_PHOTO = /^(https:\/\/[^\s"'<>]{8,600}|\/exemple\/[a-z0-9-]{3,80}\.webp|data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]{20,})$/i;
const COUVRANT = '[role="dialog"][aria-modal="true"], [data-n-poussee]:not([data-n-volet]), .vrm-fp';
const couvert = () => { try { return !!document.querySelector(COUVRANT); } catch (_) { return false; } };
const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };

// (14 déc., filigrane-dossiers) `robot` : la suite d'attitudes du robot (['lit', 'bien'] : il lit la marque, puis sourit) — la
// première ~900 ms, la dernière ensuite ; mouvement réduit ⇒ la dernière tout de suite. Rien d'autre ne change dans l'île.
// La largeur la plus petite d'une île repliée. (14 déc.) L'île du robot (« N° 231 reconnu ») épouse son texte : la même marge
// à gauche et à droite (à 232, le texte court laissait un vide à droite).
const largeurMini = (x) => (x && x.compact ? 168 : x && x.robot ? 120 : 232);
function RondRobot({ suite }) {
  const l = (Array.isArray(suite) ? suite : [suite]).filter(Boolean);
  const [i, setI] = React.useState(() => (reduit() ? Math.max(0, l.length - 1) : 0));
  React.useEffect(() => {
    if (i >= l.length - 1) return undefined;
    const t = setTimeout(() => setI((x) => x + 1), 900);
    return () => clearTimeout(t);
  }, [i, l.length]);
  return (
    <span className="n-ile-rond n-ile-rond-robot" data-n-ile-rond="robot" data-n-ile-robot={l[i] || ''} aria-hidden="true">
      <Robot attitude={l[i] || 'bien'} taille={44} className="sur-sombre"/>
    </span>
  );
}

function Rond({ e }) {
  if (e && e.robot) return <RondRobot suite={e.robot}/>;
  return <RondImage e={e}/>;
}
function RondImage({ e }) {
  const [photo, setPhoto] = React.useState(() => (RE_PHOTO.test(String(e.photo || '')) ? String(e.photo) : ''));
  const [rate, setRate] = React.useState(false);
  React.useEffect(() => {
    if (photo || typeof e.photoDe !== 'function') return undefined;
    let vivant = true;
    Promise.resolve().then(() => e.photoDe()).then((u) => { if (vivant && RE_PHOTO.test(String(u || ''))) setPhoto(String(u)); }).catch(() => {});
    return () => { vivant = false; };
  }, [e, photo]);
  const ini = String(e.initiale || '').trim().slice(0, 1).toUpperCase();
  return (
    <span className="n-ile-rond" data-n-ile-rond={photo && !rate ? 'photo' : ini ? 'initiale' : 'icone'} aria-hidden="true">
      {photo && !rate ? <img src={photo} alt="" width="40" height="40" decoding="async" draggable="false" referrerPolicy="no-referrer" onError={() => setRate(true)}/>
        : ini ? <span className="n-ile-ini">{ini}</span> : e.coche ? <Coche taille={24}/> : <Glyphe nom={e.icone || 'bell2'} taille={20}/>}
    </span>
  );
}

// Deux photos côte à côte (deux articles qu'on relie) ; `fusion` : elles glissent l'une dans l'autre (une seule reste).
function Duo({ e }) {
  const p = Array.isArray(e.photos) ? e.photos.slice(0, 2) : [];
  const a = React.useMemo(() => ({ photo: RE_PHOTO_DUO.test(String(p[0] || '')) ? p[0] : '', icone: e.icone || 'link' }), [p[0], e.icone]); // eslint-disable-line react-hooks/exhaustive-deps
  const b = React.useMemo(() => ({ photo: RE_PHOTO_DUO.test(String(p[1] || '')) ? p[1] : '', icone: e.icone || 'link' }), [p[1], e.icone]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className="n-ile-duo" data-n-ile-fusion={e.fusion ? '1' : '0'} aria-hidden="true">
      <span className="n-ile-duo-a"><Rond e={a}/></span>
      <span className="n-ile-duo-b"><Rond e={b}/></span>
    </span>
  );
}

// ⚠️ (13 déc., Julien : « avant, c'était avec les bords arrondis, pas très épais, une petite animation ; ça s'appelait île »)
// L'ÎLE REVIENT (la pilule gris foncé qui s'ouvre sur son ressort, à la taille de son contenu) et remplace la carte « notification
// d'iPhone » du 12 déc. ; le comportement et les corrections du 12 déc. (accessibilité, souris, feuille) restent.
// Jamais sur un bouton dont on a besoin : la croix d'une feuille (ou un bouton du haut) posée dans la bande de l'île limite sa
// largeur — l'île reste centrée et s'arrête 8 px avant lui (son texte passe à la ligne).
const HAUT_BOUTONS = '.n-feuille-croix, [role="dialog"] button, [data-n-poussee] button, .vrm-barre-haut button';
// (14 déc., ordi-sobre — coordinateur : « l'île ne couvre jamais le titre ») Le GRAND TITRE de l'écran compte aussi : on prend la
// boîte de ses LETTRES (pas celle du bloc, qui court sur toute la largeur). L'île s'arrête 16 px avant lui ; s'il ne lui laisse pas
// sa largeur minimale (titre long, ou sous le centre), elle descend juste sous le titre (`bas`) au lieu de se poser dessus.
function lettres(h) {
  try { const rg = document.createRange(); rg.selectNodeContents(h); const r = rg.getBoundingClientRect(); return r.width > 0 ? r : null; } catch (_) { return null; }
}
const coqueOrdinateur = () => { try { return !!(window.matchMedia && window.matchMedia(MQ_ORDINATEUR).matches); } catch (_) { return false; } };
function libre(el, haut, mini) {
  try {
    const z = el.closest('.n-ile-zone'); const q = z.getBoundingClientRect(); const cx = (q.left + q.right) / 2, bas = q.top + haut + 4;   // seulement ce que l'île couvrirait vraiment
    let demi = Infinity, dessous = 0;
    for (const b of document.querySelectorAll(HAUT_BOUTONS)) {
      if (b.closest('.n-ile-zone')) continue;
      const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.top > bas || r.bottom < q.top) continue;
      const d = r.left >= cx ? r.left - cx : r.right <= cx ? cx - r.right : 0;
      if (d > 0) demi = Math.min(demi, d - 8);
    }
    // (1er janv., bancs-4) La pilule « Annuler » est montée en haut (une fiche ouverte) : l'île s'ouvre SOUS elle. Posée dessus, elle
    // prenait le toucher : « Annuler » ne défaisait plus rien. La zone se mesure, pas la pilule (elle arrive en glissant).
    for (const p of document.querySelectorAll('.vrm-pil-zone[data-pilule-place="haut"]')) {
      const r = p.getBoundingClientRect(); if (r.height < 1 || r.top > bas || r.bottom < q.top) continue;
      dessous = Math.max(dessous, Math.ceil(r.bottom - q.top + 8));
    }
    // ⚠️ (24 déc., Julien : « les pop-ups ne sont plus en Dynamic Island, ce sont des blocs en haut ») SEULEMENT dans la coque
    // d'ordinateur (MQ_ORDINATEUR, la même règle que la coque) : là, l'île vit au centre de la zone de contenu et le titre est à
    // gauche. Au TÉLÉPHONE, le grand titre est toujours dans la bande de l'île (en haut, sous l'encoche) : depuis le 14 déc., elle
    // descendait sous lui (`bas`), au milieu des cartes — un bloc de la couleur des cartes, plus une île. Au téléphone l'île reste
    // EN HAUT, par-dessus le titre le temps de se lire, comme celle de l'iPhone (audit-ile-en-haut, banc ile-en-haut).
    if (!z.hasAttribute('data-n-ile-feuille') && coqueOrdinateur()) {
      for (const h of document.querySelectorAll('.vrm-main h1')) {
        const r = lettres(h); if (!r || r.top > bas || r.bottom < q.top) continue;
        const d = r.left >= cx ? r.left - cx : r.right <= cx ? cx - r.right : 0;
        if (d - 16 >= (mini || 0) / 2) demi = Math.min(demi, d - 16);
        else dessous = Math.max(dessous, Math.ceil(r.bottom - q.top + 8));
      }
    }
    return { l: demi === Infinity ? 380 : Math.max(200, Math.floor(demi * 2)), bas: dessous };
  } catch (_) { return { l: 380, bas: 0 }; }
}
// Le titre en gras et la ligne d'une notification (et d'une ligne du détail) : `t0` est le titre s'il existe.
// (revue du 12 déc.) Le nom du bouton reprend le texte VU, dans l'ordre (« VRM maintenant », titre, lignes, montant) : un nom
// qui ne contient pas ce qu'on lit trompe la commande vocale (axe « label-content-name-mismatch ») ; des espaces VRAIS entre
// les morceaux de Textes (sinon « VRMmaintenantColis… » pour qui lit le texte).
const nomAccessible = (e, deplie) => [e.t0, e.t1, e.t2, deplie ? e.t3 : '', e.droite].filter(Boolean).join(' · ');

function Textes({ x, montrerT3, tete }) {
  const titre = x.t0 || x.t1, corps = x.t0 ? x.t1 : x.t2, encore = x.t0 ? x.t2 : '';
  return (
    <span className="n-ile-col">
      {tete ? <span className="n-ile-tete" data-n-ile-tete=""><span className="n-ile-nom-app">{tr('pop.app')}</span>{' '}<span className="n-ile-quand">{tr('pop.maintenant')}</span></span> : null}{' '}
      <span className={(x.t0 ? 'n-ile-t0' : 'n-ile-t1') + ' n-ile-titre'} data-n-ile-titre="">{x.compteur && x.t0 ? <><Roule valeur={x.compteur.n}/>{' '}{tr('mv.sur', { m: x.compteur.m })}</> : titre}</span>{' '}
      {corps ? <span className={(x.t0 ? 'n-ile-t1' : 'n-ile-t2') + ' n-ile-corps'} data-n-ile-corps="">{String(corps)}</span> : null}{' '}
      {encore ? <span className="n-ile-t2">{String(encore)}</span> : null}{' '}
      {x.t3 && montrerT3 ? <span className="n-ile-t2" data-n-ile-t3="">{String(x.t3)}</span> : null}
    </span>
  );
}

// Un geste de l'île. ÉTEINT (`eteint`, la porte `peutAgir` a dit non) : visible, `aria-disabled`, rien ne part, et sa raison
// COURTE est dite à côté (`raison`) ; la phrase longue (`raisonLongue`) en infobulle et pour le lecteur d'écran (11 déc.).
// (14 déc., Julien : « finitions ») `forme: 'plein' | 'touche'` : un VRAI bouton de l'app (§7 : le plein, une touche), 44 px,
// jamais un lien souligné — pour les gestes d'une île qui demande une réponse (« Reconnu par VRM »).
function Action({ a, ouvert, partir, discret = false }) {
  const id = React.useId();
  const forme = a.forme === 'plein' || a.forme === 'touche' ? a.forme : '';
  // Les formes du plein et de la touche v4 (rayon plein, 44 px), en classes de l'île : `.sb-touche`/`.sb-btn-plein` portent des
  // règles globales en !important (studio.css, ui.css : rayon, fond, encre du thème studio) qui casseraient les couleurs de l'île.
  const cls = forme ? 'n-ile-geste'
    : 'n-ile-action' + (discret ? ' n-ile-action-discret' : '');
  const fAttrs = forme ? { 'data-n-ile-geste': forme } : {};
  if (a.eteint) {
    return (
      <span className="n-ile-action-eteinte">
        <button type="button" className={cls} tabIndex={ouvert ? 0 : -1} aria-disabled="true" aria-describedby={a.raison ? id : undefined}
          title={a.raisonLongue || a.raison || undefined} data-n-ile-eteint="" {...fAttrs} {...(a.attrs || {})} onClick={(x) => x.stopPropagation()}>
          {a.icone ? <Glyphe nom={a.icone} taille={15}/> : null}<span>{a.libelle}</span>
        </button>
        {a.raison ? <span className="n-ile-raison" id={id} data-n-ile-raison="">{a.raison}</span> : null}
      </span>
    );
  }
  return (
    <button type="button" className={cls} tabIndex={ouvert ? 0 : -1} {...fAttrs} {...(a.attrs || {})}
      onClick={(x) => { x.stopPropagation(); partir('action'); try { a.faire(); } catch (_) {} }}>
      {a.icone ? <Glyphe nom={a.icone} taille={15}/> : null}<span>{a.libelle}</span>
    </button>
  );
}

// Une ligne du détail d'un groupe : touchée, elle ouvre SON élément ; un appui long montre sa ligne cachée (`t3`) ; ses
// gestes (« Pas parti ? ») à droite, discrets.
function LigneDetail({ l, ouvert, partir }) {
  const [vu, setVu] = React.useState(false);
  const t = React.useRef(0), long = React.useRef(false);
  const attrs = l.attrs && typeof l.attrs === 'object' ? Object.fromEntries(Object.entries(l.attrs).filter(([k]) => /^data-[a-z0-9-]+$/.test(k)).map(([k, v]) => [k, String(v)])) : {};
  const actions = Array.isArray(l.actions) ? l.actions.filter((a) => a && a.libelle && typeof a.faire === 'function') : [];
  return (
    <li className="n-ile-ligne" {...attrs}>
      <button type="button" className="n-ile-ligne-toucher" tabIndex={ouvert ? 0 : -1} aria-label={[l.t0, l.t1, l.t2].filter(Boolean).join(' · ')}
        onPointerDown={() => { long.current = false; clearTimeout(t.current); if (l.t3) t.current = setTimeout(() => { long.current = true; setVu(true); }, LONG_MS); }}
        onPointerUp={() => clearTimeout(t.current)} onPointerLeave={() => clearTimeout(t.current)}
        onClick={(x) => { x.stopPropagation(); if (long.current) { long.current = false; return; } partir('ouverte'); if (typeof l.ouvrir === 'function') { try { l.ouvrir(); } catch (_) {} } }}>
        <Rond e={l}/>
        <Textes x={l} montrerT3={vu}/>
      </button>
      {actions.length ? (
        <span className="n-ile-ligne-gestes" data-n-ile-gestes={actions.some((a) => a.forme) ? 'boutons' : actions.length > 1 || actions.some((a) => a.eteint) ? 'rangee' : undefined}
          data-n-ile-touches={actions.some((a) => a.forme) ? String(actions.filter((a) => a.forme === 'touche').length) : undefined}>
          {actions.map((a) => <Action key={a.libelle} a={a} ouvert={ouvert} partir={partir} discret/>)}
        </span>
      ) : null}
    </li>
  );
}

export function Ile() {
  useLangue();
  const [file, setFile] = React.useState([]);
  const [estCouvert, setCouvert] = React.useState(false);
  const [phase, setPhase] = React.useState('');           // '' · capsule · ouvert · ferme · parti
  const [dims, setDims] = React.useState(null);           // { l, h } mesurés sur le contenu
  const [tire, setTire] = React.useState(null);           // { x, y } pendant un balayage
  const [deplie, setDeplie] = React.useState(false);      // le détail d'un groupe, ou la ligne cachée (`t3`)
  const longT = React.useRef(0);
  const contenu = React.useRef(null);
  const tenue = React.useRef({ souris: false, doigt: false, focus: false, cache: false, deplie: false });
  const minuteur = React.useRef({ t: 0, reste: 0, depuis: 0 });
  const geste = React.useRef(null), sansClic = React.useRef(false);
  const fermeT = React.useRef([]);                         // les minuteries de fermeture (annulées si l'île est rafraîchie)
  const vuRafr = React.useRef({ id: 0, r: 0 });
  React.useEffect(() => { poserRessortIle(); return abonnerIle(setFile); }, []);

  // Une île qui attend une feuille : on regarde toutes les 600 ms si la voie est libre.
  const attente = file.some((x) => x.attendre);
  React.useEffect(() => {
    if (!attente) { setCouvert(false); return undefined; }
    const f = () => setCouvert(couvert()); f();
    const t = setInterval(f, 600);
    return () => clearInterval(t);
  }, [attente]);
  // (1er janv.) Une île qui attend et qu'une feuille vient recouvrir se retire, garde sa place et revient une fois la feuille fermée
  // (« Première fois ici » restait posée par-dessus « Compte relié »).
  const choisie = file.find((x) => x.montree && !(x.attendre && estCouvert)) || file.find((x) => !x.attendre || !estCouvert) || null;
  const e = choisie;
  const id = e ? e.id : 0;
  const ref = React.useRef({}); ref.current = { e, phase };

  const partir = React.useCallback((raison, vite) => {
    const cur = ref.current.e; if (!cur) return;
    clearTimeout(minuteur.current.t); minuteur.current.t = 0;
    const fin = () => { setPhase('parti'); fermeT.current.push(setTimeout(() => { setPhase(''); setDims(null); setTire(null); retirerIle(cur.id, raison); }, PARTI_MS)); };
    if (vite || reduit()) { fin(); return; }
    setPhase('ferme'); fermeT.current.push(setTimeout(fin, FERME_MS));
  }, []);
  const lancer = React.useCallback(() => {
    const m = minuteur.current; if (m.t || !(m.reste > 0)) return;
    const r = tenue.current; if (r.souris || r.doigt || r.focus || r.cache || r.deplie) return;
    if (ref.current.e && ref.current.e.garder) return;   // elle reste jusqu'à ce qu'on la touche, la balaie ou la ferme
    m.depuis = Date.now(); m.t = setTimeout(() => { m.t = 0; partir('seule'); }, m.reste);
  }, [partir]);
  const arreter = React.useCallback(() => { const m = minuteur.current; if (!m.t) return; clearTimeout(m.t); m.t = 0; m.reste -= Date.now() - m.depuis; }, []);
  const tenir = React.useCallback((k, v) => { tenue.current[k] = v; if (v) arreter(); else if (ref.current.phase === 'ouvert') lancer(); }, [arreter, lancer]);

  // Une nouvelle île : capsule, mesure du contenu, puis ouverture.
  React.useLayoutEffect(() => {
    if (!e) return undefined;
    noterMontree(e.id);
    // La même île rafraîchie, `enPlace` : elle se remodèle à sa nouvelle taille sans repasser par la capsule.
    const rafr = vuRafr.current.id === e.id && (e.rafraichie || 0) !== vuRafr.current.r;
    vuRafr.current = { id: e.id, r: e.rafraichie || 0 };
    if (rafr) { fermeT.current.forEach(clearTimeout); fermeT.current = []; }
    const el = contenu.current;
    let l = 0, h = 0, bas = 0;
    if (el) {
      el.style.width = 'max-content';
      const max0 = Math.min(380, Math.max(200, (window.innerWidth || 390) - 24));
      el.style.width = Math.round(Math.min(max0, Math.max(largeurMini(e), el.offsetWidth + 1))) + 'px';
      const h0 = el.offsetHeight; el.style.width = 'max-content';
      const lib = libre(el, h0, largeurMini(e)); bas = lib.bas;
      const max = Math.min(max0, bas ? max0 : lib.l);
      l = Math.round(Math.min(max, Math.max(largeurMini(e), el.offsetWidth + 1)));
      el.style.width = l + 'px';
      h = Math.round(el.offsetHeight);
    }
    setDims({ l, h, bas });
    if (rafr && e.enPlace) { clearTimeout(minuteur.current.t); minuteur.current = { t: 0, reste: Math.max(1500, Number(e.duree) || 2800), depuis: 0 }; setPhase('ouvert'); return undefined; }
    minuteur.current = { t: 0, reste: Math.max(1500, Number(e.duree) || 2800), depuis: 0 };
    if (reduit()) { setPhase('ouvert'); return undefined; }
    setPhase('capsule');
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setTimeout(() => setPhase((p) => (p === 'capsule' ? 'ouvert' : p)), CAPSULE_MS)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [id, e && e.rafraichie]); // eslint-disable-line react-hooks/exhaustive-deps
  // Une pilule « Annuler » qui arrive en haut pendant qu'une île est ouverte : l'île descend dessous (src/PiluleAnnuler.jsx le dit).
  React.useEffect(() => {
    const f = () => { const el = contenu.current, x = ref.current.e; if (!el || !x) return; const b = libre(el, el.offsetHeight, largeurMini(x)).bas; setDims((d) => (d && b > (d.bas || 0) ? { ...d, bas: b } : d)); };
    window.addEventListener('vrm:pilule-haut', f);
    // Née en bas (« Relier » ouvert), elle monte quand ce tableau se ferme : un drapeau de <body> change (src/drapeauxRacine.js).
    let mo = null; if (id && typeof MutationObserver !== 'undefined') { mo = new MutationObserver(f); mo.observe(document.body, { attributes: true }); }
    return () => { window.removeEventListener('vrm:pilule-haut', f); if (mo) mo.disconnect(); };
  }, [id]);
  // (revue du 12 déc.) Une nouvelle île repart sans « souris dessus » : renvoyée à la souris, l'ancienne laissait la tenue
  // collée (même nœud sous le pointeur, aucun pointerleave) et la suivante ne partait plus.
  React.useEffect(() => { setDeplie(false); tenue.current.deplie = false; tenue.current.souris = false; }, [id]);
  // Dépliée (ou repliée) : l'île se remesure et se remodèle sur place (le ressort vif), sans repasser par la capsule ; le
  // temps s'arrête tant qu'elle est dépliée.
  const deplieAvant = React.useRef(false);
  React.useLayoutEffect(() => {
    tenue.current.deplie = deplie;
    if (deplieAvant.current === deplie) return;
    deplieAvant.current = deplie;
    if (deplie) arreter(); else if (ref.current.phase === 'ouvert') lancer();
    const el = contenu.current; if (!el || !ref.current.e) return;
    el.style.width = 'max-content';
    const max0 = Math.min(380, Math.max(200, (window.innerWidth || 390) - 24));
    const lib = libre(el, el.offsetHeight, largeurMini(ref.current.e)); const max = Math.min(max0, lib.bas ? max0 : lib.l);
    const l = Math.round(Math.min(max, Math.max(deplie ? max : largeurMini(ref.current.e), el.offsetWidth + 1)));
    el.style.width = l + 'px';
    setDims({ l, h: Math.round(el.offsetHeight), bas: lib.bas });
  }, [deplie]); // eslint-disable-line react-hooks/exhaustive-deps
  // (14 déc.) Dépliée, la hauteur SUIT le contenu (une photo, une police chargée après la mesure) : jamais de vide dessous.
  React.useEffect(() => {
    const el = contenu.current; if (!deplie || !el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => { const h = Math.round(el.offsetHeight); setDims((d) => (d && d.h !== h ? { ...d, h } : d)); });
    ro.observe(el); return () => ro.disconnect();
  }, [deplie, id]);
  React.useEffect(() => { if (phase === 'ouvert') lancer(); }, [phase, id, lancer, e && e.rafraichie]);
  // (12 déc., lot accessibilite) Une feuille modale ouverte : la zone de l'île, dehors, est élaguée par le lecteur d'écran ⇒ le message
  // est dit DANS la feuille du dessus (src/natif/annonce.js) ; la zone d'ici se tait (aria-live="off") pour ne pas le dire deux fois.
  React.useEffect(() => { if (phase === 'ouvert' && e && couvert()) annoncerDansModale([e.t0, e.t1, e.t2, e.droite].filter(Boolean).join(' · ')); }, [phase, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // `fermerIle(id)` : son écran la referme (rien d'affirmé), comme une fin de minuterie.
  React.useEffect(() => { if (e && e.fermer && (phase === 'ouvert' || phase === 'capsule')) partir('fermee'); }, [e && e.fermer, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // La même île rafraîchie (un lot qui grandit) : son temps repart.
  React.useEffect(() => { if (e && e.rafraichie && phase === 'ouvert') { arreter(); minuteur.current.reste = Math.max(1500, Number(e.duree) || 2800); lancer(); } }, [e && e.rafraichie]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { clearTimeout(minuteur.current.t); fermeT.current.forEach(clearTimeout); }, []);
  // Retirée de la file par son écran pendant qu'elle est là : on repart à zéro pour la suivante.
  React.useEffect(() => { if (!e) { clearTimeout(minuteur.current.t); minuteur.current.t = 0; setPhase(''); setDims(null); setTire(null); } }, [e]);
  React.useEffect(() => {
    const vis = () => tenir('cache', document.visibilityState === 'hidden');
    const echap = (k) => { if (k.key === 'Escape' && ref.current.e && ref.current.phase === 'ouvert' && !couvert()) partir('echap'); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('keydown', echap);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('keydown', echap); };
  }, [tenir, partir]);

  // Balayer : vers le haut ou de côté, elle part ; vers le bas, elle résiste.
  const bas = (x) => {
    if (!e || (x.button != null && x.button > 0) || (x.target && x.target.closest && x.target.closest('.n-ile-action'))) return;
    geste.current = { x: x.clientX, y: x.clientY, t: performance.now(), axe: '', id: x.pointerId };
    tenir('doigt', true);
    clearTimeout(longT.current);
    if (e.t3 || (Array.isArray(e.detail) && e.detail.length)) longT.current = setTimeout(() => { const g = geste.current; if (g && !g.axe) { sansClic.current = true; setDeplie(true); } }, LONG_MS);
  };
  const bouge = (x) => {
    const g = geste.current; if (!g || x.pointerId !== g.id) return;
    const dx = x.clientX - g.x, dy = x.clientY - g.y;
    if (!g.axe) { if (Math.hypot(dx, dy) < 8) return; clearTimeout(longT.current); g.axe = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; try { x.currentTarget.setPointerCapture(x.pointerId); } catch (_) {} }
    g.dx = dx; g.dy = dy;
    setTire(g.axe === 'x' ? { x: dx, y: 0 } : { x: 0, y: dy < 0 ? dy : Math.sqrt(dy) * 3 });
  };
  const haut = () => {
    const g = geste.current; geste.current = null; tenir('doigt', false); clearTimeout(longT.current);
    if (sansClic.current && g && !g.axe) { setTimeout(() => { sansClic.current = false; }, 60); return; }
    if (!g || !g.axe) return;
    sansClic.current = true; setTimeout(() => { sansClic.current = false; }, 60);
    const v = Math.hypot(g.dx || 0, g.dy || 0) / Math.max(1, performance.now() - g.t);
    const part = g.axe === 'x' ? (Math.abs(g.dx) > 80 || v > 0.5) : ((g.dy || 0) < -30 || ((g.dy || 0) < -8 && v > 0.3));
    if (part) { partir('balayee', true); return; }
    setTire(null);
  };
  const toucher = () => {
    if (sansClic.current || !e) return;
    // Un groupe : le premier toucher le déplie (le détail) ; touché déplié, il part.
    if (Array.isArray(e.detail) && e.detail.length && !deplie) { setDeplie(true); return; }
    if (Array.isArray(e.detail) && e.detail.length) { partir('touchee'); return; }
    const o = e.ouvrir;
    partir(o ? 'ouverte' : 'touchee');
    if (typeof o === 'function') { try { o(); } catch (_) {} }
  };

  if (typeof document === 'undefined') return null;
  const ouvert = phase === 'ouvert';
  const style = dims ? { '--n-ile-l': dims.l + 'px', '--n-ile-h': dims.h + 'px', '--n-ile-r': (dims.h <= 80 ? dims.h / 2 : 30) + 'px', ...(dims.bas ? { top: dims.bas + 'px' } : {}) } : {};
  if (tire) { style.transform = `translate3d(${tire.x}px, ${Math.min(tire.y, 24)}px, 0)`; style.opacity = Math.max(0.3, 1 - Math.abs(tire.x) / 300 + Math.min(0, tire.y) / 120); style.transition = 'none'; }
  // Une feuille ouverte (à l'ordinateur, centrée sur l'écran) : l'île se centre sur l'écran, au-dessus d'elle.
  const surFeuille = !!e && couvert();
  const actions = e && Array.isArray(e.actions) ? e.actions.filter((a) => a && a.libelle && typeof a.faire === 'function') : [];
  const attrs = e && e.attrs && typeof e.attrs === 'object' ? Object.fromEntries(Object.entries(e.attrs).filter(([k]) => /^data-[a-z0-9-]+$/.test(k)).map(([k, v]) => [k, String(v)])) : {};
  const zone = (
    <div className="n-ile-zone" role="status" aria-live={surFeuille ? 'off' : 'polite'} aria-atomic="true" aria-label={tr('pop.region')} data-n-ile-n={String(file.length)} data-n-ile-feuille={surFeuille ? '1' : undefined}>
      {e ? (
        <div key={e.id} className="n-ile" style={style} data-n-ile={e.sorte || 'info'} data-n-ile-phase={phase || 'capsule'} data-n-ile-cle={e.cle}
          data-n-ile-compact={e.compact ? '1' : undefined} data-n-ile-enplace={e.enPlace ? '1' : undefined} data-n-ile-adroite={e.actionDroite && actions.length === 1 ? '1' : undefined}
          data-n-ile-ouvrir={e.ouvrir ? '1' : '0'} data-n-ile-glisse={tire ? '1' : undefined} data-n-ile-forme={e.forme || undefined}
          data-n-ile-groupe={Array.isArray(e.detail) && e.detail.length ? String(e.detail.length) : undefined} data-n-ile-deplie={deplie ? '1' : undefined}
          data-n-ile-boutons={Array.isArray(e.detail) && e.detail.some((l) => Array.isArray(l.actions) && l.actions.some((a) => a && a.forme)) ? '1' : undefined} {...attrs}
          onPointerEnter={(x) => { if (x.pointerType === 'mouse') tenir('souris', true); }} onPointerLeave={(x) => { if (x.pointerType === 'mouse') tenir('souris', false); }}
          onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut}
          onFocus={(x) => { let clavier = false; try { clavier = x.target.matches(':focus-visible'); } catch (_) {} if (clavier) tenir('focus', true); }}
          onBlur={(x) => { if (!x.currentTarget.contains(x.relatedTarget)) tenir('focus', false); }}>
          <div ref={contenu} className="n-ile-contenu" aria-hidden={ouvert ? undefined : 'true'}>
            {/* (29 déc., clics-partout) Une petite île d'INFORMATION (compacte, rien à ouvrir : « Mis à jour à 14:02 ») ne prend aucun
                toucher (ile.css) : elle n'est donc pas un bouton « — Fermer » qu'on ne peut pas toucher. Son texte reste lu par la zone
                `role=status` ; elle part seule. */}
            {React.createElement(e.compact && !e.ouvrir ? 'div' : 'button', e.compact && !e.ouvrir ? { className: 'n-ile-toucher', 'data-n-ile-info': '' } : { type: 'button', className: 'n-ile-toucher', onClick: toucher, tabIndex: ouvert ? 0 : -1,
              'aria-label': nomAccessible(e, deplie) + (e.ouvrir ? ' — ' + tr('pop.voir') : ' — ' + tr('pop.fermer')) },
              <>{Array.isArray(e.photos) ? <Duo e={e}/> : <Rond e={e}/>}
              <Textes x={e} montrerT3={deplie}/>{' '}
              {e.droite ? <span className="n-ile-droite" data-ton={e.vert ? 'vert' : undefined} data-n-ile-montant="">{e.droite}</span> : null}</>
            )}
            {deplie && Array.isArray(e.detail) && e.detail.length ? (
              <ul className="n-ile-detail" data-n-ile-detail="">
                {e.detail.map((l) => <LigneDetail key={l.cle} l={l} ouvert={ouvert} partir={partir}/>)}
              </ul>
            ) : null}
            {actions.length ? (
              <span className="n-ile-actions">
                {actions.map((a) => <Action key={a.libelle} a={a} ouvert={ouvert} partir={partir}/>)}
              </span>
            ) : null}
            {e.progres != null && e.progres !== false ? (
              <span className="n-ile-progres" data-n-ile-progres={typeof e.progres === 'number' ? 'part' : 'cours'} aria-hidden="true">
                <span className="n-ile-progres-i" style={typeof e.progres === 'number' ? { transform: `scaleX(${Math.max(0.04, Math.min(1, e.progres)).toFixed(3)})` } : undefined}/>
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
  return createPortal(zone, document.body);
}
export default Ile;
