// ── src/retourAction/RetoursAction.jsx — LE RETOUR D'UNE ACTION, DANS VRM (11 déc., ext. 5.599 `retourrassurant`) ─────────
// Julien : « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le pop-up
// ou une info […] et même quand ça réussit pas, dire où ça en est », avec le petit robot de l'extension.
// Chargé à la demande (rien au démarrage) quand l'extension a publié un retour que l'app n'a pas encore dit (aMontrer.js).
// (11 déc., Julien en voyant la feuille : « Tu peux juste faire le robot qui parle ») — PLUS de feuille ni de voile :
//   LE ROBOT (src/robot/Robot.jsx) et UNE bulle de parole à côté de lui, non bloquante (rien derrière n'est couvert ni éteint) :
//   · au téléphone, au-dessus de la barre d'onglets (mesurée : jamais sur elle ni sur un bouton plein du bas) ; à l'ordinateur,
//     en bas à droite ;
//   · RÉUSSI (prouvé par l'extension) : `role="status"`, la carte se referme seule (tenue sous le doigt/la souris) ;
//   · ÉCHEC / PAS SU : `role="alert"`, elle RESTE jusqu'à son geste ou la croix — ce qui n'a pas marché · l'état RÉEL d'après
//     (la phrase choisie PAR L'EXTENSION après sa relecture : l'app ne la choisit jamais) · le geste court dans la bulle ;
//   · plusieurs retours ⇒ UNE bulle qui dit le compte (« 3 retours ») et se déplie, jamais une pile ;
//   · la croix est DESSINÉE ici (un trait SVG), jamais un glyphe posé par l'app (une croix vide ne se voit pas : 11 déc.).
// (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux », « comme quand je reçois un message »)
//   PLUS DE ROBOT : la bulle devient une NOTIFICATION D'IPHONE en haut de l'écran — l'icône de VRM, « VRM · maintenant », le
//   titre en gras (ce qui s'est passé), la ligne (l'état réel). Le comportement ne change pas (réussi : part seule ; échec : reste
//   jusqu'à son geste ou la croix). L'humeur du retour reste une DONNÉE (`data-retour-humeur`), plus un visage.
// ⚠️ (24 déc., Julien : « les pop-ups ne sont plus en Dynamic Island, ce sont des blocs en haut ») LA CARTE DU HAUT DEVIENT L'ÎLE
//   (src/natif/ile.js, rendue par src/natif/Ile.jsx — la pilule du haut que Julien a choisie le 13 déc. « pour toutes les
//   notifications ») : plus aucune carte à soi. Le comportement reste : RÉUSSI ⇒ l'île part seule (4 s, tenue sous le doigt,
//   la souris, le focus) ; ÉCHEC / PAS SU ⇒ elle reste (`garder`) jusqu'à son geste, un toucher ou un balayage vers le haut ;
//   le geste passe toujours par la porte (`peutAgir`) : éteint, il dit sa raison courte à côté ; plusieurs retours ⇒ UNE île qui
//   dit le compte (« 3 retours ») et se déplie au toucher (une ligne par retour, son geste). Données sur l'île : `data-retour-*`.
// Les mots : textes.gen.js, copie refabriquée de vinted-sync-extension/vrm-ui.js (les MÊMES que la page du site).
import React from 'react';
import { langueCourante, localeCourante, tr } from '../i18n/index.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { MOTS_RETOUR, retourTextes } from './textes.gen.js';
import { noterRetourVu } from './aMontrer.js';
import { usePeutAgir } from '../agir/porte.js';
import { GESTES_AGIR } from '../agir/peutAgir.js';
import { texteCourt, texteRaison } from '../agir/Agir.jsx';
import { montrerIle, retirerIle, dureeIle } from '../natif/ile.js';
import './retour-action.css';

const T = (cle, vars) => { const m = MOTS_RETOUR[cle]; const s = m ? (m[langueCourante()] || m.fr) : String(cle); return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
const F = {
  heure: (ms) => { try { return new Date(Number(ms)).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } },
  euros: (n) => { try { return Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }); } catch (_) { return n + ' €'; } },
};
export const motsRetour = (r) => retourTextes(r, T, F);

// L'humeur du retour (celle de l'extension) : une donnée posée sur la notification, plus un visage (12 déc.).
const HUMEURS = ['content', 'souci', 'doute', 'regarde'];
// La phrase rassurante d'une commande (Agir, `EtatEnvoi`) : la MÊME que le pop-up.
export function PhraseRetour({ retour }) {
  const m = retour ? motsRetour(retour) : null;
  if (!m || m.issue !== 'echec' || !m.phrase) return null;
  return <span className="n-retour-phrase" data-retour-rassure="" data-retour-etat={m.etat}>{m.phrase}</span>;
}

// Le geste de la porte (`peutAgir`) que rouvre « Reprendre » / « Réessayer » : celui de l'action ratée, sinon le panneau complet.
const GESTE_DE_RETOUR = { republier: 'republier', prix: 'prix', masquer: 'masquer', message: 'repondre', offre: 'offre', favoris: 'favoris', bordereau: 'bordereau' };
function siteRetour(r) { const s = (r.vars && r.vars.site) || 'vinted'; return s === 'ebay' || !GESTES_AGIR[s] ? 'vinted' : s; }
function gestePorte(r) { const g = GESTE_DE_RETOUR[r.action]; return g && GESTES_AGIR[siteRetour(r)][g] ? g : 'automatisations'; }

function gesteRetour(r) {
  const site = siteRetour(r);
  const page = r.action === 'favoris' ? 'favoris' : r.action === 'offre' || r.action === 'message' ? 'messages' : r.action === 'bordereau' ? 'ventes' : 'annonces';
  const ids = r.cible ? [String(r.cible)] : [];
  if (r.geste === 'connecter') { try { window.dispatchEvent(new Event('vrm:extension-ouvrir')); } catch (_) {} return; }
  // « Reprendre » / « Réessayer » / « Ouvrir » : le panneau de l'extension, sur la bonne page — rien ne part sans SON toucher là-bas.
  try { ouvrirPanneau({ site, page, ids, action: r.geste === 'reprendre' && r.action === 'republier' ? 'republier' : '' }); } catch (_) {}
}

// Le verdict de la porte pour UN retour (un composant par retour : un crochet ne s'appelle pas dans une boucle).
function VerdictRetour({ r, surVerdict }) {
  const v = usePeutAgir(siteRetour(r), '*', gestePorte(r), 'panneau');
  const ok = r.geste === 'connecter' || !!(v && v.ok);
  const court = ok ? '' : texteCourt(v), long = ok ? '' : texteRaison(v);
  React.useEffect(() => { surVerdict(r.id, { ok, court, long, raison: (v && v.raison) || '' }); }, [r.id, ok, court, long, v && v.raison, surVerdict]);
  return null;
}

// Le geste d'un retour raté, pour l'île : libre ⇒ il fait le geste ; éteint ⇒ visible, sa raison courte à côté, rien ne part.
function gesteIle(x, verdict, onGeste) {
  if (x.m.issue !== 'echec' || !x.m.geste) return [];
  const libre = x.r.geste === 'connecter' || !!(verdict && verdict.ok);
  return [{ libelle: x.m.geste, faire: () => onGeste(x), eteint: !libre, raison: libre ? '' : (verdict && verdict.court) || '', raisonLongue: libre ? '' : (verdict && verdict.long) || '',
    attrs: { 'data-retour-geste': x.m.cleGeste || '', 'data-agir': libre ? 'ok' : 'lecture', ...(libre ? {} : { 'data-agir-raison': (verdict && verdict.raison) || '' }) } }];
}

// L'île des retours (pure, exportée pour le banc) : une île pour UN retour, une île-groupe pour plusieurs.
export function ileDesRetours(items, verdicts, { onGeste, onFin } = {}) {
  if (!items.length) return null;
  const echec = items.some((x) => x.m.issue === 'echec');
  const premier = items[0];
  const attrs = { 'data-retour-bulle': '', 'data-retour-n': String(items.length), 'data-retour-issue': echec ? 'echec' : 'ok',
    'data-retour-humeur': HUMEURS.includes(premier.m.humeur) ? premier.m.humeur : 'regarde', 'data-retour-action': premier.r.action || '' };
  const commun = { cle: 'retours-action', sorte: 'retour', garder: echec, attendre: false, onFin, attrs };
  if (items.length === 1) {
    const actions = gesteIle(premier, verdicts[premier.r.id], onGeste);
    return { ...commun, t1: premier.m.quoi, t2: premier.m.phrase || '', icone: echec ? 'alert' : 'check', actions,
      duree: echec ? 10000 : 4000 };
  }
  return { ...commun, t0: tr('pop.app'), t1: T('rt_n_retours', { n: items.length }), icone: echec ? 'alert' : 'check', duree: echec ? 10000 : dureeIle(premier.m.quoi),
    detail: items.map((x) => ({ cle: String(x.r.id), t1: x.m.quoi, t2: x.m.phrase || '', icone: x.m.issue === 'echec' ? 'alert' : 'check',
      actions: gesteIle(x, verdicts[x.r.id], onGeste),
      attrs: { 'data-retour': x.m.issue === 'echec' ? 'echec' : 'ok', 'data-retour-etat': x.m.etat || '', 'data-retour-action': x.r.action || '', 'data-retour-phrase': x.r.phrase || '' } })) };
}

export default function RetoursAction({ retours = [] }) {
  const [faits, setFaits] = React.useState(() => new Set());
  const [verdicts, setVerdicts] = React.useState({});
  const items = retours.filter((x) => x && !faits.has(x.id)).map((r) => ({ r, m: motsRetour(r) })).filter((x) => x.m && (x.m.issue === 'echec' || x.m.issue === 'ok'))
    // l'échec d'abord (il attend un geste), le plus récent d'abord dans chaque groupe
    .sort((a, b) => (a.m.issue === 'echec' ? 0 : 1) - (b.m.issue === 'echec' ? 0 : 1) || Number(b.r.at || 0) - Number(a.r.at || 0));
  const cles = items.map((x) => x.r.id).join(',');
  const surVerdict = React.useCallback((id, v) => setVerdicts((o) => {
    const a = o[id]; if (a && a.ok === v.ok && a.court === v.court && a.long === v.long && a.raison === v.raison) return o;
    return { ...o, [id]: v };
  }), []);
  // L'île partie (touchée, balayée, son temps écoulé) : ces retours sont dits.
  const vusRef = React.useRef('');
  vusRef.current = cles;
  const finirTout = React.useCallback((raison) => {
    if (raison === 'remplacee') return;
    const l = vusRef.current ? vusRef.current.split(',') : [];
    for (const id of l) noterRetourVu(id);
    setFaits((s) => new Set([...s, ...l]));
  }, []);
  const geste = React.useCallback((x) => { gesteRetour(x.r); noterRetourVu(x.r.id); setFaits((s) => new Set([...s, x.r.id])); }, []);
  const idIle = React.useRef(0);
  const verdictsCles = items.map((x) => { const v = verdicts[x.r.id]; return v ? (v.ok ? '1' : '0') + v.court : '?'; }).join('|');
  React.useEffect(() => {
    const e = ileDesRetours(items, verdicts, { onGeste: geste, onFin: finirTout });
    if (!e) { if (idIle.current) { retirerIle(idIle.current, 'videe'); idIle.current = 0; } return; }
    const id = montrerIle(e);
    if (id) idIle.current = id;
  }, [cles, verdictsCles]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { if (idIle.current) retirerIle(idIle.current, 'retiree'); }, []);
  return <>{items.map((x) => (x.m.issue === 'echec' && x.m.geste ? <VerdictRetour key={x.r.id} r={x.r} surVerdict={surVerdict}/> : null))}</>;
}
