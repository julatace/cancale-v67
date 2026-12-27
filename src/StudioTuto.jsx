// ── LE TUTO DU STUDIO PHOTO + LE CHOIX DU DÉTOURAGE + SON FOND (18 déc., sans-cle-detourage) ─────────────────────────
// Julien (18 déc.) : « je veux un tuto clair, net et précis quand la personne fait ses photos ; elle choisit ou pas si
// elle veut détourer », « le fond personnalisable (couleurs, couleur libre, SA propre image) », « quelque chose de
// parfait, un accompagnement bien fait ». Les règles tenues ici :
//   · UNE décision par écran, une phrase ≤ 8 mots, le reste sous « Pourquoi ? » (CLAUDE.md §7) ;
//   · retour en arrière à chaque écran, « Passer » mène au choix (jamais un choix fait pour lui) ;
//   · les angles conseillés dépendent de la FAMILLE de l'article (une proposition tirée du titre, qu'il change) ;
//   · le choix Oui / Non est un RÉGLAGE (ligne `vrm_studio_detourage`), modifiable ensuite (« Changer ») ;
//   · le fond se voit EN DIRECT sur un article d'exemple (masque exact : rien n'est calculé par un modèle ici) ;
//   · SON image de fond est lue et réduite DANS le navigateur (≤ 1600 px), jamais envoyée à un tiers.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from './i18n/index.js';
import { Bouton, Pourquoi, Interrupteur } from './natif/index.js';
import { FONDS_PRETS, FAMILLES, ANGLES, reglageNet, preparerFondImage, rendreSurFond, chargerImage } from './studioDetourage.js';
import './StudioTuto.css';
import './design/debut.css';   // (27 déc.) le style commun des moments du début

// ── Les dessins (traits, couleur du texte) ──
const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const Dessin = ({ children, label }) => (
  <svg className="vrm-tuto-dessin" viewBox="0 0 160 120" role="img" aria-label={label}>{children}</svg>
);
const SilhouetteFamille = ({ famille, x = 80, y = 70, k = 1 }) => {
  const g = { transform: `translate(${x} ${y}) scale(${k})` };
  if (famille === 'sacs') return <g {...g}><rect x="-30" y="-14" width="60" height="40" rx="7" {...T}/><path d="M-16 -14 C -16 -38, 16 -38, 16 -14" {...T}/><circle cx="0" cy="2" r="3" {...T}/></g>;
  if (famille === 'bijoux') return <g {...g}><rect x="-9" y="-40" width="18" height="80" rx="4" {...T}/><circle cx="0" cy="0" r="17" {...T}/><path d="M0 0 L0 -9 M0 0 L7 4" {...T}/></g>;
  if (famille === 'vetements') return <g {...g}><path d="M-14 -32 L-34 -22 L-42 -4 L-28 2 L-24 -8 L-24 34 L24 34 L24 -8 L28 2 L42 -4 L34 -22 L14 -32 C 10 -24, -10 -24, -14 -32 Z" {...T}/></g>;
  if (famille === 'accessoires') return <g {...g}><path d="M-34 8 C -34 -24, 34 -24, 34 8 Z" {...T}/><path d="M-34 8 L 46 8" {...T}/></g>;
  return <g {...g}><path d="M-44 14 L-44 -2 C -40 -10, -26 -12, -16 -8 L 0 -22 L 14 -22 L 18 -10 C 30 -6, 44 -2, 46 8 L 46 14 Z" {...T}/><path d="M-44 14 L 46 14" {...T}/><path d="M-2 -16 L 8 -10 M-8 -12 L 2 -6" {...T}/></g>;
};
const DESSINS = {
  fond: (f) => <><rect x="20" y="14" width="120" height="92" rx="10" {...T}/><SilhouetteFamille famille={f}/><path d="M28 96 L132 96" {...T} strokeDasharray="4 5"/></>,
  lumiere: (f) => <><circle cx="38" cy="30" r="12" {...T}/><path d="M38 8 V12 M38 48 V52 M16 30 H20 M56 30 H60 M22 14 L25 17 M51 43 L54 46 M54 14 L51 17 M25 43 L22 46" {...T}/><SilhouetteFamille famille={f} x={96} y={78} k={0.8}/></>,
  cadre: (f) => <><path d="M28 22 V14 H40 M120 14 H132 V22 M132 98 V106 H120 M40 106 H28 V98" {...T}/><SilhouetteFamille famille={f} k={0.9}/></>,
  defauts: (f) => <><SilhouetteFamille famille={f} x={70} k={0.9}/><circle cx="112" cy="44" r="18" {...T}/><path d="M125 57 L140 72" {...T}/><path d="M106 44 L118 44" {...T}/></>,
  choix: () => <><rect x="16" y="22" width="56" height="76" rx="8" {...T}/><rect x="88" y="22" width="56" height="76" rx="8" {...T}/><path d="M28 86 L60 86 M100 86 L132 86" {...T}/><path d="M76 60 L84 60 M80 56 L84 60 L80 64" {...T}/></>,
};
// Un angle : une vignette dessinée + son libellé court.
const DESSIN_ANGLE = {
  profil: <path d="M-24 8 L-24 0 C -20 -4, -12 -6, -6 -4 L 2 -12 L 10 -12 L 12 -6 C 18 -4, 24 -2, 26 4 L 26 8 Z" {...T}/>,
  face: <><rect x="-14" y="-14" width="28" height="26" rx="5" {...T}/><path d="M-6 -2 H6" {...T}/></>,
  dos: <><rect x="-14" y="-14" width="28" height="26" rx="5" {...T}/><path d="M-8 6 H8" {...T} strokeDasharray="2 3"/></>,
  semelle: <><ellipse cx="0" cy="0" rx="12" ry="20" {...T}/><path d="M-6 -8 H6 M-7 0 H7 M-6 8 H6" {...T}/></>,
  dessus: <><ellipse cx="0" cy="0" rx="10" ry="18" {...T}/><ellipse cx="0" cy="-4" rx="5" ry="7" {...T}/></>,
  dessous: <><rect x="-18" y="-10" width="36" height="20" rx="4" {...T}/><circle cx="-10" cy="6" r="2" {...T}/><circle cx="10" cy="6" r="2" {...T}/></>,
  interieur: <><path d="M-18 -6 L-18 14 L18 14 L18 -6" {...T}/><path d="M-18 -6 L-10 -16 L10 -16 L18 -6" {...T}/></>,
  etiquette: <><path d="M-14 -10 H8 L16 0 L8 10 H-14 Z" {...T}/><circle cx="-6" cy="0" r="2" {...T}/></>,
  serie: <><rect x="-18" y="-10" width="36" height="20" rx="3" {...T}/><path d="M-12 0 H-8 M-4 0 H0 M4 0 H8 M10 0 H12" {...T}/></>,
  matiere: <><path d="M-16 -12 L16 12 M-16 0 L4 14 M-4 -14 L16 0 M-16 12 L16 -12" {...T} strokeWidth="1.4"/></>,
  detail: <><circle cx="-2" cy="-2" r="11" {...T}/><path d="M6 6 L15 15" {...T}/></>,
  fermoir: <><circle cx="-6" cy="0" r="7" {...T}/><path d="M1 0 H14 M14 -4 V4" {...T}/></>,
  poincon: <><rect x="-12" y="-8" width="24" height="16" rx="3" {...T}/><path d="M-6 0 H6" {...T}/></>,
  defauts: <><circle cx="-2" cy="-2" r="11" {...T}/><path d="M6 6 L15 15 M-6 -2 H2" {...T}/></>,
};

// Un article d'exemple pour l'aperçu en direct : une forme dessinée (masque EXACT), sur fond transparent.
function imageExemple(famille) {
  const w = 300, h = 400, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const grad = c.createLinearGradient(0, 100, 0, 320); grad.addColorStop(0, '#5E6673'); grad.addColorStop(1, '#2B3038');
  c.fillStyle = grad; c.strokeStyle = '#F2F3F5'; c.lineWidth = 6; c.lineJoin = 'round';
  c.beginPath();
  if (famille === 'sacs') { c.roundRect(60, 170, 180, 140, 18); c.fill(); c.beginPath(); c.lineWidth = 10; c.strokeStyle = '#2B3038'; c.arc(150, 172, 58, Math.PI, 0); c.stroke(); }
  else if (famille === 'bijoux') { c.fillRect(126, 70, 48, 260); c.beginPath(); c.arc(150, 200, 62, 0, Math.PI * 2); c.fill(); c.beginPath(); c.fillStyle = '#EDEFF2'; c.arc(150, 200, 46, 0, Math.PI * 2); c.fill(); }
  else if (famille === 'vetements') { c.moveTo(118, 90); c.lineTo(62, 118); c.lineTo(40, 170); c.lineTo(80, 186); c.lineTo(92, 158); c.lineTo(92, 330); c.lineTo(208, 330); c.lineTo(208, 158); c.lineTo(220, 186); c.lineTo(260, 170); c.lineTo(238, 118); c.lineTo(182, 90); c.quadraticCurveTo(150, 116, 118, 90); c.fill(); }
  else if (famille === 'accessoires') { c.moveTo(60, 250); c.bezierCurveTo(60, 150, 240, 150, 240, 250); c.closePath(); c.fill(); c.fillRect(60, 244, 200, 14); }
  else { c.moveTo(34, 280); c.lineTo(34, 236); c.bezierCurveTo(48, 214, 92, 210, 116, 220); c.lineTo(160, 178); c.lineTo(196, 178); c.lineTo(206, 214); c.bezierCurveTo(236, 224, 268, 236, 270, 262); c.lineTo(270, 280); c.closePath(); c.fill(); c.fillStyle = '#F2F3F5'; c.fillRect(34, 272, 236, 14); }
  return cv;
}

function Apercu({ famille, reglage }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let vivant = true;
    (async () => {
      const cv = imageExemple(famille); const w = cv.width, h = cv.height;
      const px = cv.getContext('2d').getImageData(0, 0, w, h).data;
      const masque = new Float32Array(w * h); for (let i = 0; i < w * h; i++) masque[i] = px[i * 4 + 3] / 255;
      const im = await chargerImage(cv.toDataURL('image/png'));
      const d = await rendreSurFond(im, masque, w, h, reglage).catch(() => null);
      if (vivant && d) setSrc(d);
    })();
    return () => { vivant = false; };
  }, [famille, reglage]);
  return (
    <div className="vrm-tuto-apercu" data-tuto-apercu={reglage.fond.type === 'image' ? 'image' : reglage.fond.couleur}>
      {src ? <img src={src} alt={tr('tuto.fond.apercuAlt')} width="300" height="400"/> : <span className="vrm-tuto-apercu-vide"/>}
    </div>
  );
}

// `etapeDepart` : 'debut' (le tuto entier) ou 'choix' (« Changer » : directement le choix).
export default function StudioTuto({ reglage: reglage0, famille: famille0, onFini, onFermer, etapeDepart = 'debut', enregistrement = false }) {
  const [famille, setFamille] = useState(FAMILLES.includes(famille0) ? famille0 : 'vetements');
  const [r, setR] = useState(() => reglageNet(reglage0));
  const [importRate, setImportRate] = useState(false);
  const etapes = useMemo(() => ['fond', 'lumiere', 'cadre', 'angles', 'defauts', 'choix', ...(r.choix === 'oui' ? ['fondChoix'] : [])], [r.choix]);
  const [i, setI] = useState(() => (etapeDepart === 'choix' ? 5 : 0));
  const etape = etapes[Math.min(i, etapes.length - 1)];
  const fichierRef = useRef(null);
  const titreRef = useRef(null);
  useEffect(() => { if (titreRef.current) titreRef.current.focus({ preventScroll: true }); }, [etape]);

  const finir = () => onFini && onFini({ ...r, tutoVu: new Date().toISOString() });
  const suivant = () => { if (i < etapes.length - 1) setI(i + 1); else finir(); };
  const retour = () => { if (i > 0) setI(i - 1); else onFermer && onFermer(); };
  const poser = (x) => setR((v) => reglageNet({ ...v, ...x }));
  const importer = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    const d = await preparerFondImage(f);
    if (!d) { setImportRate(true); return; }
    setImportRate(false); poser({ image: d, fond: { type: 'image' } });
  };

  const tete = (
    <div className="vrm-tuto-tete">
      <button type="button" className="sb-lien vrm-tuto-retour" data-tuto-retour="" onClick={retour}>{i > 0 ? tr('tuto.retour') : tr('tuto.fermer')}</button>
      <ol className="vrm-tuto-points" aria-label={tr('tuto.progression', { k: i + 1, n: etapes.length })}>
        {etapes.map((e, k) => <li key={e} data-actif={k === i ? '1' : undefined} data-fait={k < i ? '1' : undefined}/>)}
      </ol>
      {i < 5 ? <button type="button" className="sb-lien vrm-tuto-passer" data-tuto-passer="" onClick={() => setI(5)}>{tr('tuto.passerCourt')}</button> : <span className="vrm-tuto-passer"/>}
    </div>
  );
  const titre = (k) => <h2 className="vrm-tuto-titre" tabIndex={-1} ref={titreRef} data-tuto-titre="">{tr(k)}</h2>;

  let corps = null;
  if (['fond', 'lumiere', 'cadre', 'defauts'].includes(etape)) {
    corps = (<>
      <Dessin label={tr('tuto.' + etape + '.titre')}>{DESSINS[etape](famille)}</Dessin>
      {titre('tuto.' + etape + '.titre')}
      <Pourquoi attrs={{ 'data-tuto-pourquoi': etape }}>{tr('tuto.' + etape + '.pourquoi')}</Pourquoi>
    </>);
  } else if (etape === 'angles') {
    corps = (<>
      {titre('tuto.angles.titre')}
      <div className="vrm-tuto-familles" role="radiogroup" aria-label={tr('tuto.angles.famille')}>
        {FAMILLES.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={f === famille ? 'true' : 'false'} className="vrm-tuto-puce" data-tuto-famille={f} data-actif={f === famille ? '1' : undefined} onClick={() => setFamille(f)}>{tr('tuto.famille.' + f)}</button>
        ))}
      </div>
      <ul className="vrm-tuto-angles" data-tuto-angles={famille}>
        {ANGLES[famille].map((a) => (
          <li key={a} data-tuto-angle={a}>
            <svg viewBox="-24 -24 48 48" aria-hidden="true" className="vrm-tuto-angle-dessin">{DESSIN_ANGLE[a]}</svg>
            <span>{tr('tuto.angle.' + a)}</span>
          </li>
        ))}
      </ul>
      <Pourquoi attrs={{ 'data-tuto-pourquoi': 'angles' }}>{tr('tuto.angles.pourquoi.' + famille)}</Pourquoi>
    </>);
  } else if (etape === 'choix') {
    corps = (<>
      <Dessin label={tr('tuto.choix.titre')}>{DESSINS.choix()}</Dessin>
      {titre('tuto.choix.titre')}
      <div className="vrm-tuto-choix" role="radiogroup" aria-label={tr('tuto.choix.titre')}>
        {[['oui', 'tuto.choix.oui', 'tuto.choix.ouiSous'], ['non', 'tuto.choix.non', 'tuto.choix.nonSous']].map(([v, k, ks]) => (
          <button key={v} type="button" role="radio" aria-checked={r.choix === v ? 'true' : 'false'} className="vrm-tuto-option" data-tuto-choix={v} data-actif={r.choix === v ? '1' : undefined}
            onClick={() => poser({ choix: v })}>
            <span className="vrm-tuto-option-titre">{tr(k)}</span>
            <span className="vrm-tuto-option-sous">{tr(ks)}</span>
          </button>
        ))}
      </div>
      <Pourquoi attrs={{ 'data-tuto-pourquoi': 'choix' }}>{tr('tuto.choix.pourquoi')}</Pourquoi>
    </>);
  } else if (etape === 'fondChoix') {
    const couleurLibre = r.fond.type === 'couleur' && !FONDS_PRETS.some((f) => f.couleur === r.fond.couleur);
    corps = (<>
      {titre('tuto.fond2.titre')}
      <Apercu famille={famille} reglage={r}/>
      <div className="vrm-tuto-fonds" role="radiogroup" aria-label={tr('tuto.fond2.titre')}>
        {FONDS_PRETS.map((f) => {
          const actif = r.fond.type === 'couleur' && r.fond.couleur === f.couleur;
          return <button key={f.cle} type="button" role="radio" aria-checked={actif ? 'true' : 'false'} aria-label={tr('tuto.fond.' + f.cle)} className="vrm-tuto-pastille" data-tuto-fond={f.cle} data-actif={actif ? '1' : undefined}
            style={{ background: f.couleur }} onClick={() => poser({ fond: { type: 'couleur', couleur: f.couleur } })}/>;
        })}
        <label className="vrm-tuto-pastille vrm-tuto-pastille-libre" data-tuto-fond="libre" data-actif={couleurLibre ? '1' : undefined} style={couleurLibre ? { background: r.fond.couleur } : undefined}>
          <input type="color" aria-label={tr('tuto.fond.libre')} value={r.fond.type === 'couleur' ? r.fond.couleur.toLowerCase() : '#ffffff'}
            onChange={(e) => poser({ fond: { type: 'couleur', couleur: e.target.value } })}/>
          {couleurLibre ? null : <span aria-hidden="true">+</span>}
        </label>
        {r.image ? <button type="button" role="radio" aria-checked={r.fond.type === 'image' ? 'true' : 'false'} aria-label={tr('tuto.fond.tonImage')} className="vrm-tuto-pastille vrm-tuto-pastille-image" data-tuto-fond="image" data-actif={r.fond.type === 'image' ? '1' : undefined}
          style={{ backgroundImage: `url(${r.image})` }} onClick={() => poser({ fond: { type: 'image' } })}/> : null}
      </div>
      <input ref={fichierRef} type="file" accept="image/*" hidden data-tuto-fond-fichier="" onChange={importer}/>
      <div className="vrm-tuto-ligne">
        <Bouton variante="texte" onClick={() => fichierRef.current && fichierRef.current.click()} attrs={{ 'data-tuto-importer': '' }}>{r.image ? tr('tuto.fond.changerImage') : tr('tuto.fond.importer')}</Bouton>
        <label className="vrm-tuto-interrupteur"><span>{tr('tuto.fond.ombre')}</span>
          <Interrupteur actif={!!r.ombre} onChange={(v) => poser({ ombre: !!v })} libelle={tr('tuto.fond.ombre')} attrs={{ 'data-tuto-ombre': r.ombre ? '1' : '0' }}/></label>
      </div>
      {importRate ? <p className="vrm-tuto-note" role="status" data-tuto-import-rate="">{tr('tuto.fond.importRate')}</p> : null}
      <Pourquoi attrs={{ 'data-tuto-pourquoi': 'fond2' }}>{tr('tuto.fond2.pourquoi')}</Pourquoi>
    </>);
  }

  const dernier = i >= etapes.length - 1;
  const peutSuivre = etape !== 'choix' || !!r.choix;
  return (
    <section className="vrm-tuto" data-tuto={etape} aria-label={tr('tuto.nom')}>
      {tete}
      <div className="vrm-tuto-corps" key={etape}>{corps}</div>
      <div className="vrm-tuto-pied">
        <Bouton variante="plein" large indisponible={!peutSuivre || enregistrement} chargement={enregistrement} raison={!peutSuivre ? tr('tuto.choix.raison') : ''} onClick={suivant}
          attrs={{ 'data-tuto-suivant': dernier ? 'fin' : '' }}>{dernier ? tr('tuto.valider') : tr('tuto.suivant')}</Bouton>
      </div>
    </section>
  );
}
