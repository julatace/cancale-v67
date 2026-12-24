// ════════════════════════════════════════════════════════════════════════════
//  LES MODÈLES DE BORDEREAU, UN PAR TRANSPORTEUR (24 déc. 2026, Julien : « fais un modèle par type de bordereau, pas le
//  vrai : un modèle avec des données floutées. Je veux que ça ressemble à un vrai bordereau Mondial Relay et à un vrai
//  Chronopost […] pour TOUS les transporteurs »).
//   · Dessiné ICI, en SVG (aucune image de bordereau, rien de copié d'un vrai PDF, aucune requête) : la DISPOSITION de
//     l'étiquette du transporteur (en-tête et couleurs, gros code-barres, code de tri ou point relais, blocs
//     expéditeur / destinataire, produit) au format 10 × 15 cm.
//   · AUCUNE donnée personnelle : le composant ne reçoit QUE la clé du transporteur (`cle`). Les noms, adresses, n° de
//     suivi sont des barres grises floutées ; le code-barres et les matrices sont décoratifs, flous et pâles (ils ne se
//     scannent pas et ne se prennent pas pour un vrai).
//   · Le modèle est choisi par la clé MACHINE du transporteur (`transporteurCle` de la rangée, `cleTransporteur` de
//     src/transporteursVisuels.js), jamais par le titre. Inconnu ⇒ le modèle générique neutre (carton gris).
//   · Mondial Relay et InPost = UN SEUL modèle (Julien, 24 déc. : « quand il fait avec Mondial Relay, c'est InPost ») :
//     la clé rangée `inpost` est relue `mondialrelay` (même règle que `cleTransporteur`).
//   · Logos : la tuile que l'app montre déjà pour le transporteur (`marqueDuTransporteur`, aucun logo importé du web).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { marqueDuTransporteur, TRANSPORTEURS, LISERE_TUILE } from '../transporteursVisuels.js';

// La famille de chaque transporteur connu (TRANSPORTEURS) : sa disposition et sa marque. L'audit exige une entrée par clé.
// Couleurs de MARQUE des transporteurs (lignes `logo-marque`, audit-style-vintex) ; aucun rouge ni violet de marque :
// DPD, DHL, BRT et FedEx dans leur variante neutre, comme src/transporteursVisuels.js (audit-rouge-doublon, audit-violet).
export const MODELES = Object.freeze({
  mondialrelay: { dispo: 'relais', mot: 'Mondial Relay', sous: 'by InPost', c: '#C8105F', c2: '#F4B9CC' }, // logo-marque
  inpost: { alias: 'mondialrelay' },
  chronopost: { dispo: 'chrono', mot: 'chronopost', produit: 'Chrono Relais', c: '#009BDE', c2: '#006FB1' }, // logo-marque
  shop2shop: { dispo: 'chrono', mot: 'chronopost', produit: 'SHOP2SHOP', c: '#009BDE', c2: '#006FB1' }, // logo-marque
  colissimo: { dispo: 'colissimo', mot: 'colissimo', sous: 'La Poste', c: '#FFC627', c2: '#F25C19', encre: '#1D1D1F' }, // logo-marque
  laposte: { dispo: 'colissimo', mot: 'La Poste', sous: 'Lettre suivie', c: '#FFCD00', c2: '#003DA5', encre: '#003DA5' }, // logo-marque
  vinted: { dispo: 'vinted', mot: 'Vinted Go', c: '#007782', c2: '#09B1BA' }, // logo-marque
  relaiscolis: { dispo: 'relaiscolis', mot: 'Relais Colis', c: '#1D1D1F', c2: '#FFD200' }, // logo-marque
  ups: { dispo: 'ups', mot: 'UPS', produit: 'UPS STANDARD', c: '#351C15', c2: '#FFB500' }, // logo-marque
  dpd: { dispo: 'dpd', mot: 'dpd', produit: 'Pickup', c: '#414042', c2: '#414042' }, // logo-marque
  gls: { dispo: 'gls', mot: 'GLS', produit: 'ShopDelivery', c: '#061AB1', c2: '#FFD100' }, // logo-marque
  dhl: { dispo: 'dhl', mot: 'DHL', produit: 'PARCEL', c: '#FFCC00', c2: '#1D1D1B' }, // logo-marque
  colisprive: { dispo: 'bande', mot: 'Colis Privé', c: '#EE7203', c2: '#FFFFFF', encre: '#FFFFFF' }, // logo-marque
  fedex: { dispo: 'bande', mot: 'FedEx', c: '#1D1D1F', c2: '#FF6200', encre: '#FFFFFF' }, // logo-marque
  amazon: { dispo: 'bande', mot: 'amazon', c: '#232F3E', c2: '#FF9900', encre: '#FFFFFF' }, // logo-marque
  brt: { dispo: 'bande', mot: 'BRT', c: '#1D1D1F', c2: '#FFFFFF', encre: '#FFFFFF' }, // logo-marque
  seur: { dispo: 'bande', mot: 'SEUR', c: '#003DA5', c2: '#FFD100', encre: '#FFFFFF' }, // logo-marque
});
export const GENERIQUE = 'generique';

// La clé du modèle pour une clé de transporteur (machine). Inconnue, vide, « pickup » ambigu ⇒ générique.
export function modeleDe(cle) {
  const k = String(cle || '').trim().toLowerCase();
  const m = k && Object.prototype.hasOwnProperty.call(MODELES, k) ? MODELES[k] : null;
  if (!m) return GENERIQUE;
  return m.alias || k;
}
// Pour l'audit : chaque transporteur connu de l'app a son modèle.
export const transporteursSansModele = () => Object.keys(TRANSPORTEURS).filter((k) => !MODELES[k]);

// ── Le hasard stable (même dessin pour un même transporteur, rien de lu) ─────
function hasard(graine) {
  let s = 7; for (const ch of String(graine)) s = (s * 31 + ch.charCodeAt(0)) % 2147483647; if (s <= 0) s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const GRIS = '#B4BAC2', NOIR = '#16181D';

// Une donnée masquée : une barre grise arrondie (dans le groupe flouté).
const Masque = ({ x, y, w, h = 2.6, f = GRIS }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={f}/>;
// Des lignes de données masquées (adresse : la 1re plus épaisse).
function Lignes({ x, y, larg = [40, 34, 28], pas = 5, h = 2.6, fort = false, f }) {
  return <>{larg.map((w, i) => <Masque key={`y${y + i * pas}`} x={x} y={y + i * pas} w={w} h={fort && i === 0 ? h + 1.2 : h} f={f}/>)}</>;
}
// Un code-barres DÉCORATIF (flou et pâle : il ne se scanne pas).
function CodeBarres({ x, y, w, h, graine }) {
  const r = hasard('cb' + graine); const bars = []; let bx = 0;
  while (bx < 160) { const bw = 1 + ((r() * 3) | 0); bars.push([bx, bw]); bx += bw + 1 + ((r() * 3) | 0); }
  return (
    <svg x={x} y={y} width={w} height={h} viewBox="0 0 160 40" preserveAspectRatio="none" opacity=".5">
      {bars.map(([a, b]) => <rect key={a} x={a} y="0" width={b} height="40" fill={NOIR}/>)}
    </svg>
  );
}
// Une matrice 2D décorative (DataMatrix : bord plein en L, bord pointillé).
function Matrice({ x, y, s, graine, n = 14 }) {
  const r = hasard('dm' + graine); const c = s / n; const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const bord = i === 0 || j === n - 1;
    const pointille = (j === 0 && i % 2 === 0) || (i === n - 1 && j % 2 === 1);
    if (bord || pointille || (i > 0 && j < n - 1 && i < n - 1 && j > 0 && r() > 0.52)) out.push(<rect key={i + '-' + j} x={x + i * c} y={y + j * c} width={c + 0.05} height={c + 0.05}/>);
  }
  return <g fill={NOIR} opacity=".5">{out}</g>;
}
// Un QR décoratif (trois repères + modules au hasard).
function Qr({ x, y, s, graine, n = 21 }) {
  const r = hasard('qr' + graine); const c = s / n; const out = [];
  const repere = (i, j) => (i < 7 && j < 7) || (i >= n - 7 && j < 7) || (i < 7 && j >= n - 7);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!repere(i, j) && r() > 0.55) out.push(<rect key={i + '-' + j} x={x + i * c} y={y + j * c} width={c + 0.05} height={c + 0.05}/>);
  const R = (i, j) => <g key={'r' + i + j}><rect x={x + i * c} y={y + j * c} width={7 * c} height={7 * c} fill="none" stroke={NOIR} strokeWidth={c}/><rect x={x + (i + 2) * c} y={y + (j + 2) * c} width={3 * c} height={3 * c}/></g>;
  return <g fill={NOIR} opacity=".55">{out}{R(0.5, 0.5)}{R(n - 7.5, 0.5)}{R(0.5, n - 7.5)}</g>;
}
// La MaxiCode d'UPS : la cible au centre, des points autour.
function MaxiCode({ x, y, s, graine }) {
  const r = hasard('mx' + graine); const cx = x + s / 2, cy = y + s / 2; const pts = [];
  for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) {
    const px = x + 1 + i * (s - 2) / 14 + (j % 2 ? 0.9 : 0), py = y + 1 + j * (s - 2) / 14;
    if (Math.hypot(px - cx, py - cy) > s * 0.2 && r() > 0.5) pts.push(<circle key={i + '-' + j} cx={px} cy={py} r=".75"/>);
  }
  return <g fill={NOIR} opacity=".5">{pts}{[0.17, 0.11, 0.05].map((k) => <circle key={k} cx={cx} cy={cy} r={s * k} fill="none" stroke={NOIR} strokeWidth="1.3"/>)}</g>;
}
// La tuile de marque de l'app (src/transporteursVisuels.js), posée dans l'étiquette.
function Tuile({ cle, x, y, s }) {
  const m = marqueDuTransporteur(cle);
  if (!m) return null;
  return <svg x={x} y={y} width={s} height={s} viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: `<rect width="32" height="32" rx="6" fill="${m.fond}"/>${m.svg || ''}${LISERE_TUILE}` }}/>;
}
const Mot = ({ x, y, t, taille = 7, f = NOIR, gras = 800, ancre = 'start', italique = false }) => (
  <text x={x} y={y} fontSize={taille} fontWeight={gras} fill={f} textAnchor={ancre} fontStyle={italique ? 'italic' : 'normal'}
    fontFamily="-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif" letterSpacing="-.02em">{t}</text>
);
const Petit = ({ x, y, t, f = '#5B636E', ancre = 'start' }) => <Mot x={x} y={y} t={t} taille={3.1} gras={600} f={f} ancre={ancre}/>;
const Trait = ({ y, e = 0.6, x1 = 4, x2 = 96 }) => <rect x={x1} y={y} width={x2 - x1} height={e} fill={NOIR}/>;

// ── Les dispositions (10 × 15 cm, unités en mm) ──────────────────────────────
// `F` : le groupe flouté (données masquées et codes) ; tout ce qui est une donnée passe dedans.
const DISPOS = {
  // Mondial Relay (by InPost) : logo et marque en haut, le gros cartouche noir du point relais, les adresses, le code-barres.
  relais: (m, cle, F) => <>
    <Tuile cle={cle} x={4} y={4} s={13}/>
    <Mot x={20} y={11} t={m.mot} f={m.c} taille={6.2}/>
    <Mot x={20} y={16} t={m.sous} f="#5B636E" taille={3.6} gras={600}/>
    <rect x={64} y={4} width={32} height={18} rx={2} fill={NOIR}/>
    <rect x={4} y={25} width={92} height={1.4} fill={m.c}/>
    <Petit x={4} y={32} t={tr('ab.m.exp')}/>
    <Petit x={56} y={32} t={tr('ab.m.dest')}/>
    <rect x={54} y={29} width={0.4} height={30} fill="#C9CDD2"/>
    <rect x={4} y={62} width={92} height={22} rx={2} fill="none" stroke={NOIR} strokeWidth=".8"/>
    <rect x={4} y={62} width={26} height={22} rx={2} fill={m.c}/>
    {F(<>
      <Masque x={68} y={8} w={24} h={4.2} f="#FFFFFF"/><Masque x={70} y={15} w={14} h={2.6} f="#9AA0A8"/>
      <Lignes x={4} y={36} larg={[34, 40, 26, 22]}/>
      <Lignes x={57} y={36} larg={[32, 38, 30, 20]} fort/>
      <Masque x={9} y={68} w={16} h={9} f="#FFFFFF"/>
      <Masque x={35} y={67} w={40} h={6}/><Masque x={35} y={77} w={26} h={3}/>
      <CodeBarres x={8} y={90} w={84} h={28} graine={cle}/>
      <Masque x={30} y={121} w={40} h={2.8}/>
      <Matrice x={78} y={128} s={18} graine={cle}/>
      <Masque x={4} y={137} w={22}/><Masque x={4} y={142} w={30}/>
    </>)}
    <Petit x={4} y={133} t={tr('ab.m.poids')}/>
  </>,
  // Chronopost / Shop2Shop : la marque et le cube, le cartouche noir du produit, la matrice, le code de tri, le code-barres.
  chrono: (m, cle, F) => <>
    <Tuile cle={cle} x={4} y={4} s={12}/>
    <Mot x={18.5} y={13} t={m.mot} f={m.c2} taille={7.4}/>
    <rect x={4} y={19} width={92} height={0.9} fill={m.c}/>
    <rect x={58} y={23} width={38} height={12} rx={1.5} fill={NOIR}/>
    <Mot x={77} y={31} t={m.produit} f="#FFFFFF" taille={m.produit.length > 10 ? 4.6 : 5.2} ancre="middle"/>
    <Petit x={4} y={42} t={tr('ab.m.dest')}/>
    <Petit x={4} y={83} t={tr('ab.m.exp')}/>
    {F(<>
      <Masque x={4} y={24} w={30} h={4}/><Masque x={4} y={31} w={46}/>
      <Lignes x={4} y={46} larg={[52, 58, 44, 30]} fort pas={5.4}/>
      <Matrice x={70} y={44} s={26} graine={cle} n={16}/>
      <rect x={4} y={70} width={30} height={9} rx={1.5} fill={m.c}/><Masque x={8} y={73} w={22} h={3.2} f="#FFFFFF"/>
      <Masque x={38} y={72} w={26} h={4.6}/>
      <Lignes x={4} y={87} larg={[30, 36, 24]} h={2.2} pas={4}/>
      <CodeBarres x={6} y={102} w={88} h={30} graine={cle}/>
      <Masque x={28} y={136} w={44} h={3}/>
    </>)}
    <rect x={4} y={143} width={92} height={0.9} fill={m.c}/>
  </>,
  // Colissimo / La Poste : la bande jaune de la marque, la grosse matrice, le destinataire, le code-barres.
  colissimo: (m, cle, F) => <>
    <rect x={0} y={0} width={100} height={20} fill={m.c}/>
    <Tuile cle={cle} x={4} y={3.5} s={13}/>
    <Mot x={20} y={13} t={m.mot} f={m.encre} taille={8}/>
    <Mot x={96} y={13} t={m.sous} f={m.c2} taille={4.2} ancre="end"/>
    <Petit x={42} y={30} t={tr('ab.m.dest')}/>
    <Petit x={4} y={124} t={tr('ab.m.exp')}/>
    {F(<>
      <Matrice x={4} y={25} s={32} graine={cle} n={18}/>
      <Lignes x={42} y={34} larg={[44, 50, 40, 34, 22]} fort pas={5}/>
      <rect x={4} y={64} width={92} height={10} fill={NOIR} opacity=".85"/><Masque x={30} y={67.5} w={40} h={3} f="#FFFFFF"/>
      <CodeBarres x={6} y={80} w={88} h={30} graine={cle}/>
      <Masque x={26} y={113} w={48} h={3}/>
      <Lignes x={4} y={128} larg={[30, 36, 26]} h={2.2} pas={4}/>
      <Masque x={70} y={130} w={26} h={8}/>
    </>)}
  </>,
  // Vinted Go : la bande de la marque, le gros QR du casier ou du point, le code de dépôt, le destinataire.
  vinted: (m, cle, F) => <>
    <rect x={0} y={0} width={100} height={22} fill={m.c}/>
    <Tuile cle={cle} x={4} y={4.5} s={13}/>
    <Mot x={20} y={14.5} t={m.mot} f="#FFFFFF" taille={8.4}/>
    <Petit x={50} y={110} t={tr('ab.m.dest')} ancre="middle"/>
    {F(<>
      <Qr x={22} y={30} s={56} graine={cle}/>
      <rect x={18} y={91} width={64} height={11} rx={5.5} fill={m.c} opacity=".9"/><Masque x={30} y={95} w={40} h={3.2} f="#FFFFFF"/>
      <Masque x={25} y={114} w={50} h={3.6}/><Masque x={32} y={120} w={36}/>
      <CodeBarres x={14} y={128} w={72} h={12} graine={cle}/>
    </>)}
  </>,
  // Relais Colis : la marque noire soulignée de jaune, le cartouche du relais, les adresses, le code-barres.
  relaiscolis: (m, cle, F) => <>
    <Tuile cle={cle} x={4} y={4} s={13}/>
    <Mot x={20} y={13} t={m.mot} f={m.c} taille={7.6}/>
    <rect x={20} y={15.5} width={36} height={1.8} fill={m.c2}/>
    <rect x={64} y={4} width={32} height={18} rx={2} fill={m.c2}/>
    <Trait y={25} e={1}/>
    <Petit x={4} y={32} t={tr('ab.m.dest')}/>
    <Petit x={4} y={122} t={tr('ab.m.exp')}/>
    {F(<>
      <Masque x={68} y={8} w={24} h={4.4} f={NOIR}/><Masque x={70} y={15} w={16} h={2.6} f="#8A7A20"/>
      <Lignes x={4} y={36} larg={[50, 58, 42, 30]} fort pas={5.4}/>
      <rect x={60} y={58} width={36} height={22} rx={2} fill={NOIR}/><Masque x={66} y={65} w={24} h={7} f="#FFFFFF"/>
      <CodeBarres x={6} y={86} w={88} h={28} graine={cle}/>
      <Lignes x={4} y={126} larg={[30, 36]} h={2.2} pas={4}/>
      <Matrice x={78} y={124} s={18} graine={cle}/>
    </>)}
  </>,
  // UPS : expéditeur en haut, SHIP TO, MaxiCode + code de routage, le produit en gros, le pavé noir, le code-barres.
  ups: (m, cle, F) => <>
    <Petit x={4} y={30} t={tr('ab.m.dest')}/>
    <Trait y={56} e={1.4}/>
    <Trait y={88} e={1.4}/>
    <Mot x={4} y={99} t={m.produit} taille={7.6}/>
    <rect x={82} y={90.5} width={14} height={11} fill={NOIR}/>
    <Trait y={104} e={0.6}/>
    <Trait y={134} e={1.4}/>
    <Tuile cle={cle} x={4} y={137} s={10}/>
    {F(<>
      <Lignes x={4} y={5} larg={[30, 34, 26, 20]} h={2} pas={3.6}/>
      <Masque x={72} y={5} w={24} h={2.4}/><Masque x={80} y={10} w={16} h={2.4}/>
      <Lignes x={8} y={34} larg={[50, 58, 46, 34]} fort pas={5}/>
      <MaxiCode x={4} y={59} s={27} graine={cle}/>
      <Masque x={36} y={63} w={56} h={9}/><Masque x={36} y={77} w={30} h={6}/>
      <Masque x={4} y={107} w={40} h={2.4}/>
      <CodeBarres x={8} y={111} w={84} h={21} graine={cle}/>
      <Masque x={18} y={140} w={30} h={2.4}/>
    </>)}
  </>,
  // DPD : la marque rouge, le pavé du produit, le grand code de routage, le code-barres et son numéro.
  dpd: (m, cle, F) => <>
    <Tuile cle={cle} x={4} y={4} s={13}/>
    <Mot x={20} y={14} t={m.mot} f={m.c} taille={9}/>
    <rect x={62} y={5} width={34} height={11} rx={1.5} fill={m.c}/>
    <Mot x={79} y={12.6} t={m.produit} f="#FFFFFF" taille={5} ancre="middle"/>
    <Trait y={20} e={0.8}/>
    <Petit x={4} y={27} t={tr('ab.m.dest')}/>
    <Trait y={52} e={0.8}/>
    <Trait y={84} e={0.8}/>
    {F(<>
      <Lignes x={4} y={31} larg={[50, 58, 42, 30]} fort pas={4.8}/>
      <Matrice x={74} y={26} s={22} graine={cle}/>
      <Masque x={4} y={57} w={60} h={12}/><Masque x={4} y={73} w={40} h={6}/>
      <rect x={72} y={56} width={24} height={24} fill={NOIR} opacity=".85"/><Masque x={76} y={64} w={16} h={7} f="#FFFFFF"/>
      <CodeBarres x={6} y={90} w={88} h={34} graine={cle}/>
      <Masque x={22} y={128} w={56} h={3.4}/>
      <Lignes x={4} y={137} larg={[30, 24]} h={2.2} pas={4}/>
    </>)}
  </>,
  // GLS : la bande bleue de la marque, la grille des codes, le destinataire, le code-barres.
  gls: (m, cle, F) => <>
    <rect x={0} y={0} width={100} height={18} fill={m.c}/>
    <Mot x={6} y={13} t={m.mot} f={m.c2} taille={10}/>
    <Mot x={96} y={11.5} t={m.produit} f="#FFFFFF" taille={4} ancre="end" gras={650}/>
    <rect x={4} y={22} width={92} height={24} fill="none" stroke={NOIR} strokeWidth=".7"/>
    <rect x={34.6} y={22} width={0.7} height={24} fill={NOIR}/><rect x={65.6} y={22} width={0.7} height={24} fill={NOIR}/>
    <Petit x={4} y={53} t={tr('ab.m.dest')}/>
    {F(<>
      <Masque x={8} y={28} w={22} h={10}/><Masque x={40} y={28} w={20} h={10}/><Masque x={70} y={28} w={22} h={10}/>
      <Lignes x={4} y={57} larg={[50, 58, 44, 30]} fort pas={5}/>
      <Matrice x={72} y={56} s={24} graine={cle}/>
      <CodeBarres x={6} y={86} w={88} h={34} graine={cle}/>
      <Masque x={24} y={124} w={52} h={3}/>
      <Lignes x={4} y={134} larg={[30, 22]} h={2.2} pas={4}/>
    </>)}
  </>,
  // DHL : la bande jaune, le mot rouge, le produit, le destinataire, le code de routage, le code-barres.
  dhl: (m, cle, F) => <>
    <rect x={0} y={0} width={100} height={20} fill={m.c}/>
    <Mot x={6} y={14.5} t={m.mot} f={m.c2} taille={11} italique/>
    <Mot x={96} y={13} t={m.produit} f={m.c2} taille={4.6} ancre="end"/>
    <Petit x={4} y={28} t={tr('ab.m.dest')}/>
    <Trait y={56} e={1.2}/>
    {F(<>
      <Lignes x={4} y={32} larg={[50, 58, 44, 30]} fort pas={5}/>
      <Masque x={4} y={62} w={56} h={10}/>
      <Qr x={70} y={60} s={24} graine={cle}/>
      <CodeBarres x={6} y={90} w={88} h={34} graine={cle}/>
      <Masque x={24} y={128} w={52} h={3}/>
    </>)}
  </>,
  // Les autres marques (Colis Privé, FedEx, Amazon, BRT, SEUR) : la bande de la marque, les blocs, le code-barres.
  bande: (m, cle, F) => <>
    <rect x={0} y={0} width={100} height={20} fill={m.c}/>
    <Tuile cle={cle} x={4} y={3.5} s={13}/>
    <Mot x={20} y={13.5} t={m.mot} f={m.encre || '#FFFFFF'} taille={8}/>
    <rect x={0} y={20} width={100} height={1.4} fill={m.c2}/>
    <Petit x={4} y={30} t={tr('ab.m.dest')}/>
    {F(<>
      <Lignes x={4} y={34} larg={[50, 58, 44, 30]} fort pas={5}/>
      <Matrice x={72} y={30} s={24} graine={cle}/>
      <Masque x={4} y={62} w={56} h={10}/>
      <CodeBarres x={6} y={82} w={88} h={34} graine={cle}/>
      <Masque x={24} y={120} w={52} h={3}/>
      <Lignes x={4} y={132} larg={[30, 22]} h={2.2} pas={4}/>
    </>)}
  </>,
};
// Le modèle générique NEUTRE (transporteur inconnu) : aucune marque, un carton gris, des blocs, un code-barres.
const generique = (F) => <>
  <rect x={4} y={4} width={13} height={13} rx={3} fill="#E6E8EB"/>
  <g fill="none" stroke="#8E8E93" strokeWidth=".9" strokeLinejoin="round"><path d="M6.6 8.6 10.5 6.6l3.9 2v4.4l-3.9 2-3.9-2z"/><path d="M6.6 8.6 10.5 10.6l3.9-2M10.5 10.6v4.4"/></g>
  <Trait y={21} e={0.6}/>
  <Petit x={4} y={28} t={tr('ab.m.dest')}/>
  {F(<>
    <Masque x={22} y={7} w={36} h={4}/><Masque x={22} y={13} w={24}/>
    <Lignes x={4} y={32} larg={[50, 58, 44, 30]} fort pas={5}/>
    <CodeBarres x={6} y={64} w={88} h={34} graine="generique"/>
    <Masque x={24} y={102} w={52} h={3}/>
    <Lignes x={4} y={116} larg={[30, 36, 22]} h={2.2} pas={4}/>
  </>)}
</>;

// LE MODÈLE : seule entrée, la clé du transporteur. Rien d'autre n'entre (aucun nom, aucune adresse, aucun n°).
export default function ModeleBordereau({ cle }) {
  const k = modeleDe(cle);
  const m = k === GENERIQUE ? null : MODELES[k];
  const id = 'vrm-ab-flou-' + React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const F = (enfants) => <g filter={`url(#${id})`}>{enfants}</g>;
  return (
    <svg className="vrm-ab-modele" viewBox="0 0 100 150" data-ab-modele={k} aria-hidden="true" focusable="false">
      <defs><filter id={id} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".55"/></filter></defs>
      <rect width="100" height="150" fill="#FFFFFF"/>
      {m ? DISPOS[m.dispo](m, k, F) : generique(F)}
    </svg>
  );
}
