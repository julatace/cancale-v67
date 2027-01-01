// ── « PUBLICATIONS EN ATTENTE » : L'ENTRÉE (27 déc., lot publications) ────────────────────────────────────────────────────
// Le geste qui ouvre la liste depuis n'importe quel écran (`ouvrirPublications`), le NOMBRE du menu (`useNbPublications` : lu dans la
// file, `null` = pas su ⇒ rien d'écrit, jamais un 0 inventé) et la rangée d'Annonces. La liste elle-même (src/enAttente/
// Publications.jsx) n'arrive qu'au toucher : rien ici ne pèse sur le démarrage.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Glyphe } from '../natif/icones.jsx';
import './publicationsEntree.css';

export const EVT_PUBLICATIONS = 'vrm:publications';
export function ouvrirPublications() { try { window.dispatchEvent(new Event(EVT_PUBLICATIONS)); } catch (_) {} }

// Le dernier nombre lu sur cet appareil, pour CE vendeur : la rangée est à sa place dès le premier rendu (rien ne pousse la liste).
const CLE_N = 'vrm_pub_n';
const moi = () => { try { return localStorage.getItem('vrm_local_owner') || ''; } catch (_) { return ''; } };
const memoire = () => { try { const x = JSON.parse(localStorage.getItem(CLE_N) || 'null'); return x && x.o && x.o === moi() && Number.isInteger(x.n) ? x.n : null; } catch (_) { return null; } };
// (29 déc., revue Menu n° 1) `nb` n'est QUE le nombre lu PENDANT cette session : `undefined` = pas encore lu, `null` = pas su (lecture
// ratée), un entier = lu. Le souvenir de l'appareil (`memoire`) ne s'écrit plus jamais comme un nombre : il ne sert qu'à garder la
// place de la rangée d'Annonces (« — ») le temps de la première lecture. Avant, la pastille du Menu montrait le nombre d'hier, et une
// relecture ratée le gardait (« 3 » alors que la file était vide).
let nb = undefined, luA = 0, enVol = false, relireApres = false, modules = null;
const abonnes = new Set();
export function poserNbPublications(n) { const v = Number.isInteger(n) ? n : null; if (v === nb) return; nb = v; try { if (v != null && moi()) localStorage.setItem(CLE_N, JSON.stringify({ o: moi(), n: v })); } catch (_) {} for (const f of abonnes) { try { f(v); } catch (_) {} } }
export function poserModulePublications(M) { modules = M; }   // ce que l'app fournit (base, session) — la coque, une fois
// (29 déc., revue Menu n° 24) Un signal forcé (« aussifile » de l'extension) qui arrive PENDANT une lecture n'est plus perdu : il est
// noté et relancé à la fin de celle-ci (la lecture en vol a pu partir avant le changement).
async function relire(force) {
  if (!modules) return;
  if (enVol) { if (force) relireApres = true; return; }
  if (!force && Date.now() - luA < 60000) return;
  enVol = true; luA = Date.now();
  let lu = false;
  try {
    const [{ lireFileAussi }, { pbNombre }] = await Promise.all([import('./fileAussiApp.js'), import('./publications.js')]);
    const j = await lireFileAussi(modules);
    if (j) { poserNbPublications(pbNombre(j)); lu = true; }
  } catch (_) {} finally {
    enVol = false;
    if (!lu) { poserNbPublications(null); luA = 0; }   // une lecture ratée ⇒ « pas su » (aucune pastille), jamais le vieux nombre
    if (relireApres) { relireApres = false; relire(true); }
  }
}
export function useNbPublications() {
  const [n, setN] = React.useState(() => nb);
  React.useEffect(() => {
    abonnes.add(setN); setN(nb);
    const t = setTimeout(() => relire(false), 2500);
    const v = () => { if (document.visibilityState === 'visible') relire(false); };
    const e = (ev) => { const x = ev && ev.detail; if (x && x.quoi === 'aussifile') relire(true); };
    document.addEventListener('visibilitychange', v); window.addEventListener('vrm:ext', e);
    return () => { abonnes.delete(setN); clearTimeout(t); document.removeEventListener('visibilitychange', v); window.removeEventListener('vrm:ext', e); };
  }, []);
  return n;
}
// Après « Préparer » : où retrouver ce qui attend, d'un toucher (l'écran courant se ferme d'abord).
export function VoirPublications({ avant = null }) {
  return <button type="button" className="pubf-voir" onClick={() => { if (avant) avant(); setTimeout(ouvrirPublications, avant ? 280 : 0); }} data-pub-voir=""><Glyphe nom="send" taille={16}/><span>{tr('pubf.voir')}</span></button>;
}
// En tête d'Annonces : seulement quand quelque chose attend (vide, elle se tait : la liste reste au Menu).
export function RangeePublications() {
  const n = useNbPublications();
  // Pas encore lu : la place gardée (souvenir de l'appareil) se dit « — », jamais le vieux nombre.
  if (n === undefined && memoire() > 0) return <Groupe attrs={{ 'data-pub-entree': '' }}><Rangee titre={tr('pubf.titre')} icone={<Glyphe nom="send" taille={20}/>} valeur="—" fin="chevron" onClick={ouvrirPublications} attrs={{ 'data-pub-ouvrir': '' }}/></Groupe>;
  if (!n) return null;
  return <Groupe attrs={{ 'data-pub-entree': String(n) }}><Rangee titre={tr('pubf.titre')} icone={<Glyphe nom="send" taille={20}/>} valeur={String(n)} fin="chevron" onClick={ouvrirPublications} attrs={{ 'data-pub-ouvrir': '' }}/></Groupe>;
}
