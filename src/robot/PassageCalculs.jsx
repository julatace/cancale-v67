// ═══════════════════════════════════════════════════════════════════════════
// LE ROBOT QUI REFAIT TOUS LES CALCULS — AU PASSAGE À L'OFFRE QUI LES OUVRE (24 déc. 2026, lot passage-1999)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 23) : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
//   · Le passage est dit par le SERVEUR (`passageCalculs`, api/_lib/passage-calculs.js), une seule fois ; l'app ne le déduit
//     jamais (ni du prix, ni d'un plan gardé sur l'appareil).
//   · À sa lecture, DANS le même tour que la publication de l'abonnement : `relancerCalculs()` (l'app se remonte, chaque calcul
//     se refait depuis les données ; les écrans de calculs se montent).
//   · Le robot (./Robot.jsx, le dessin de l'extension) refait les étapes (./passage/etapes.js) une par une : il LIT (« lit »),
//     puis sourit (« bien ») à la fin. Chaque étape attend la publication de SA ligne par son propriétaire (au plus
//     `ATTENTE_MS` après la relance), puis lit cette ligne : nombre lu, sinon « — ». Rien n'est inventé.
//   · Fini (ou fermé) ⇒ « vu » au serveur (`mode=passage-calculs-vu`) et sur l'appareil : plus jamais montré.
//   · `prefers-reduced-motion` : aucune animation (ni rythme d'étapes, ni attitude animée) ; l'état final seul.
// Monté HORS de la clé de l'app (PorteAbonnement, App.jsx) : le remontage ne le tue pas.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import Robot from './Robot.jsx';
import { ETAPES, passageAMontrer, resultatEtape } from './passage/etapes.js';
import { relancerCalculs } from './passage/relance.js';
import { abonnementPublie, suivreAbonnement } from '../abonnement/etatAbonnement.js';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import { Bouton } from '../natif/Bouton.jsx';
import { tr } from '../i18n/index.js';
import './passage.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

export const CLE_VU = 'vrm_passage_calculs_vu';
export const ATTENTE_MS = 6000;      // la fenêtre où les propriétaires republient après la relance
export const PAS_MS = 650;           // le temps d'une étape à l'écran (mouvement permis seulement)
const NOMMES = ['gratuit', 'extension', 'pro', 'illimite'];
const nomOffre = (p) => (NOMMES.includes(p) ? tr(cleNomOffre(p)) : '—');
const mouvementReduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
const lireVu = () => { try { return localStorage.getItem(CLE_VU) || ''; } catch (_) { return ''; } };
const dort = (ms) => new Promise((r) => setTimeout(r, ms));

function valeurTexte(r) {
  if (!r || !r.fait) return '';
  if (r.id === 'offre' || r.id === 'analyses') return tr('pc.val.fait');
  if (r.n == null) return '—';
  return r.unite === 'ventes' ? tr('pc.val.ventes', { n: r.n }) : tr('pc.val.mois', { n: r.n });
}

export default function PassageCalculs({ lire, entetes = () => ({}), z = 20000 }) {
  const [passage, setPassage] = React.useState(null);
  const [resultats, setResultats] = React.useState([]);
  const [active, setActive] = React.useState(-1);
  const [fini, setFini] = React.useState(false);
  const depart = React.useRef(0);
  const publiees = React.useRef(new Set());
  const ack = React.useRef('');
  const courant = React.useRef('');
  const reduit = React.useMemo(mouvementReduit, []);

  // Le passage, lu de la réponse du serveur. La relance part DANS ce rappel (même tour que la publication : un seul remontage).
  React.useEffect(() => {
    const voir = (x) => {
      const p = passageAMontrer(x, lireVu());
      if (!p || courant.current === p.id) return;
      courant.current = p.id; depart.current = Date.now(); publiees.current = new Set();
      relancerCalculs();
      setPassage(p);
    };
    voir(abonnementPublie());
    return suivreAbonnement(voir);
  }, []);

  // Les publications refaites après la relance (l'événement de `save`, App.jsx).
  React.useEffect(() => {
    if (!passage) return undefined;
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k && !e.detail.distant) publiees.current.add(k); };
    window.addEventListener('vrm:save', f);
    return () => window.removeEventListener('vrm:save', f);
  }, [passage]);

  const direVu = React.useCallback((p) => {
    if (!p || ack.current === p.id) return;
    ack.current = p.id;
    try { localStorage.setItem(CLE_VU, p.id); } catch (_) {}
    try { fetch('/api/compte?mode=passage-calculs-vu', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes() || {}) }, body: JSON.stringify({ id: p.id }) }).catch(() => {}); } catch (_) {}
  }, [entetes]);

  // Les étapes, une par une.
  React.useEffect(() => {
    if (!passage) return undefined;
    let mort = false;
    (async () => {
      const faits = [];
      for (let i = 0; i < ETAPES.length; i++) {
        if (mort) return;
        const e = ETAPES[i];
        setActive(i);
        const t0 = Date.now();
        if (e.cle) {
          while (!mort && !publiees.current.has(e.cle) && Date.now() - depart.current < ATTENTE_MS) await dort(150);
        }
        if (!reduit) { const reste = PAS_MS - (Date.now() - t0); if (reste > 0) await dort(reste); }
        if (mort) return;
        let v = null;
        if (e.cle) { try { v = typeof lire === 'function' ? lire(e.cle) : null; } catch (_) { v = null; } }
        faits.push(resultatEtape(e, v));
        setResultats(faits.slice());
      }
      if (mort) return;
      setActive(-1); setFini(true);
      direVu(passage);
    })();
    return () => { mort = true; };
  }, [passage, lire, reduit, direVu]);

  const fermer = React.useCallback(() => { direVu(passage); setPassage(null); }, [passage, direVu]);
  React.useEffect(() => {
    if (!passage) return undefined;
    const k = (e) => { if (e.key === 'Escape') fermer(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [passage, fermer]);

  if (!passage || typeof document === 'undefined') return null;
  const attitude = fini ? 'bien' : 'lit';
  return createPortal(
    <div className={'vrm-pc-voile' + (reduit ? ' vrm-pc-reduit' : '')} style={{ zIndex: z }} data-passage-calculs={passage.id} data-passage-fini={fini ? '1' : '0'} data-passage-reduit={reduit ? '1' : '0'}>
      <section className="vrm-pc-carte" role="dialog" aria-modal="true" aria-labelledby="vrm-pc-titre">
        <div className="vrm-pc-tete">
          {/* La tête bouge à chaque étape (clé) : l'attitude « lit » rejoue le balayage des yeux ; réduit ⇒ aucune animation (robot.css). */}
          <Robot key={fini ? 'fin' : 'e' + active} attitude={attitude} taille={44} className="vrm-pc-robot"/>
          <div className="vrm-pc-titres">
            <h2 id="vrm-pc-titre" className="vrm-pc-titre">{fini ? tr('pc.fini') : tr('pc.titre')}</h2>
            <p className="vrm-pc-offre" data-passage-de={passage.de} data-passage-vers={passage.vers}>{tr('pc.offre', { de: nomOffre(passage.de), vers: nomOffre(passage.vers) })}</p>
          </div>
        </div>
        <ol className="vrm-pc-etapes" aria-live="polite">
          {ETAPES.map((e, i) => {
            const r = resultats[i];
            const etat = r ? 'fait' : (i === active ? 'encours' : 'attente');
            return (
              <li key={e.id} className="vrm-pc-etape" data-etape={e.id} data-etape-etat={etat} data-etape-n={r && r.n != null ? String(r.n) : (r ? '' : undefined)}>
                <span className="vrm-pc-puce" aria-hidden="true"/>
                <span className="vrm-pc-nom">{tr('pc.etape.' + e.id)}</span>
                <span className="vrm-pc-val">{r ? valeurTexte(r) : (etat === 'encours' ? tr('pc.enCours') : '')}</span>
              </li>
            );
          })}
        </ol>
        {fini ? <p className="vrm-pc-note">{tr('pc.note')}</p> : null}
        <div className="vrm-pc-pied">
          <Bouton variante={fini ? 'plein' : 'teinte'} large onClick={fermer} attrs={{ 'data-passage-fermer': '' }}>{fini ? tr('pc.voir') : tr('pc.fermer')}</Bouton>
        </div>
      </section>
    </div>,
    document.body,
  );
}
