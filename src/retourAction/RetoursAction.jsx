// ── src/retourAction/RetoursAction.jsx — LE RETOUR D'UNE ACTION, DANS VRM (11 déc., ext. 5.599 `retourrassurant`) ─────────
// Julien : « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le pop-up
// ou une info […] et même quand ça réussit pas, dire où ça en est », avec le petit robot de l'extension.
// Chargé à la demande (rien au démarrage) quand l'extension a publié un retour que l'app n'a pas encore dit (aMontrer.js).
//   · RÉUSSI : une ligne noire en haut, le robot content, 3 s, elle s'efface (UNE par série) ;
//   · ÉCHEC : le dialogue v4 — le robot (souci : état prouvé ; doute : pas su) · ce qui n'a pas marché · l'état RÉEL d'après
//     (la phrase choisie PAR L'EXTENSION après sa relecture : l'app ne la choisit jamais) · UN plein + « Fermer ».
// Les mots : textes.gen.js, copie refabriquée de vinted-sync-extension/vrm-ui.js (les MÊMES que la page du site).
import React from 'react';
import { createPortal } from 'react-dom';
import { V4Dialogue } from '../natif/V4Dialogue.jsx';
import { langueCourante, localeCourante } from '../i18n/index.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { MOTS_RETOUR, ROBOT_SVG, ROBOT_CSS, retourTextes } from './textes.gen.js';
import { noterRetourVu } from './aMontrer.js';
import './retour-action.css';

const T = (cle, vars) => { const m = MOTS_RETOUR[cle]; const s = m ? (m[langueCourante()] || m.fr) : String(cle); return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
const F = {
  heure: (ms) => { try { return new Date(Number(ms)).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } },
  euros: (n) => { try { return Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }); } catch (_) { return n + ' €'; } },
};
export const motsRetour = (r) => retourTextes(r, T, F);

let cssPose = false;
function poserCssRobot() { if (cssPose || typeof document === 'undefined') return; cssPose = true; const s = document.createElement('style'); s.setAttribute('data-vrm-robot', ''); s.textContent = '.n-robot ' + ROBOT_CSS.replace(/\}(?=[.\[@])/g, '}.n-robot ').replace(/\.n-robot @/g, '@').replace(/@keyframes vrm-cligne\{([^}]*\}[^}]*\})\}/, (x) => x); document.head.appendChild(s); }
// Le robot de l'extension (le MÊME dessin), dans une attitude : regarde · content · souci · doute.
export function Robot({ humeur = '', taille = 34 }) {
  poserCssRobot();
  return <span className="n-robot" data-humeur={humeur || undefined} aria-hidden="true" style={{ width: taille, height: taille }} dangerouslySetInnerHTML={{ __html: ROBOT_SVG }}/>;
}
// La phrase rassurante d'une commande (Agir, `EtatEnvoi`) : la MÊME que le pop-up.
export function PhraseRetour({ retour }) {
  const m = retour ? motsRetour(retour) : null;
  if (!m || m.issue !== 'echec' || !m.phrase) return null;
  return <span className="n-retour-phrase" data-retour-rassure="" data-retour-etat={m.etat}>{m.phrase}</span>;
}

function gesteRetour(r) {
  const site = (r.vars && r.vars.site) || 'vinted';
  const page = r.action === 'favoris' ? 'favoris' : r.action === 'offre' || r.action === 'message' ? 'messages' : r.action === 'bordereau' ? 'ventes' : 'annonces';
  const ids = r.cible ? [String(r.cible)] : [];
  if (r.geste === 'connecter') { try { window.dispatchEvent(new Event('vrm:extension-ouvrir')); } catch (_) {} return; }
  // « Reprendre » / « Réessayer » / « Ouvrir » : le panneau de l'extension, sur la bonne page — rien ne part sans SON toucher là-bas.
  try { ouvrirPanneau({ site: site === 'ebay' ? 'vinted' : site, page, ids, action: r.geste === 'reprendre' && r.action === 'republier' ? 'republier' : '' }); } catch (_) {}
}

function Reussi({ r, onFin }) {
  const m = motsRetour(r);
  const [part, setPart] = React.useState(false);
  React.useEffect(() => { const a = setTimeout(() => setPart(true), 3200); const b = setTimeout(onFin, 3500); return () => { clearTimeout(a); clearTimeout(b); }; }, [onFin]);
  if (!m) return null;
  return createPortal(
    <div className="n-retour-ok" role="status" aria-live="polite" data-retour="ok" data-retour-action={r.action} data-retour-part={part ? '' : undefined} onClick={onFin}>
      <Robot humeur="content" taille={30}/><span data-retour-quoi="">{m.quoi}</span>
    </div>, document.body);
}

export default function RetoursAction({ retours = [] }) {
  const [faits, setFaits] = React.useState(() => new Set());
  const l = retours.filter((x) => x && !faits.has(x.id));
  const r = l.find((x) => x.issue === 'echec') || l[0] || null;
  const finir = React.useCallback((id) => { noterRetourVu(id); setFaits((s) => new Set([...s, id])); }, []);
  if (!r) return null;
  if (r.issue === 'ok') return <Reussi key={r.id} r={r} onFin={() => finir(r.id)}/>;
  const m = motsRetour(r);
  if (!m) return null;
  return (
    <V4Dialogue ouverte onFermer={() => finir(r.id)} icone={<Robot humeur={m.humeur}/>} titre={m.quoi} texte={m.phrase}
      attrs={{ 'data-retour': 'echec', 'data-retour-etat': m.etat, 'data-retour-action': r.action, 'data-retour-phrase': r.phrase }}
      principal={m.geste ? { libelle: m.geste, onClick: () => { gesteRetour(r); finir(r.id); }, attrs: { 'data-retour-geste': m.cleGeste } } : { libelle: m.fermer, onClick: () => finir(r.id), attrs: { 'data-retour-fermer': '' } }}
      secondaire={m.geste ? { libelle: m.fermer, onClick: () => finir(r.id) } : null}/>
  );
}
