// ══════════════════════════════════════════════════════════════════════════════
//  RÉPONSES RAPIDES DANS L'ÉCRAN MESSAGES DE L'APP (21 nov. 2026, ext. 5.421, `reponsesrapides`)
// ══════════════════════════════════════════════════════════════════════════════
// La MÊME règle que le panneau (src/reponsesRapides.js : mots-clés, sans IA, SES modèles `vrm_reponses_rapides`
// recopiés dans le navigateur par la ligne `vrm_reglages_auto`), remplie avec les infos de CETTE paire (par identité :
// l'annonce de la conversation). L'app n'envoie rien (décision du 20 nov. : tout geste de plateforme se fait dans le
// panneau) : elle MONTRE la réponse ; « Envoyer depuis le panneau » ouvre la conversation dans le panneau, où la même
// réponse attend son toucher « Envoyer ».
import React, { useMemo, Suspense } from 'react';
import { lazySur } from './chargementSur.js';
import { apiModele } from './iaNavigateur.js';
import { tr, langueCourante } from './i18n/index.js';
import { rrPropositions } from './reponsesRapides.js';
import { risquesMessage } from './messageSur.js';
import { Glyphe } from './natif/index.js';   // (3 déc., messages-beaux 2) chaque réponse rapide porte son icône (une rangée calme, pas une puce orpheline)
// (28 nov., ia-sans-cle) « ✦ Proposer » : l'IA du navigateur, sans clé. Chargée À LA DEMANDE, et seulement si le
// navigateur a l'API (Safari, Firefox n'en téléchargent rien ; le démarrage ne porte pas son code).
const ReponseNavigateur = lazySur(() => import('./ReponseNavigateur.jsx'));
// (22 déc.) La porte du plan (`apiModele` la porte) : Gratuit et Extension n'ont aucune IA.
const apiIaPresente = () => { try { return !!apiModele(); } catch (_) { return false; } };
// (23 déc., parcours 9,99 €) L'offre ferme l'IA : la puce reste, éteinte, avec l'offre qui l'ouvre (ReponseNavigateur).
let _horsOffre = null; import('./abonnement/IaHorsOffre.jsx').then((H) => { _horsOffre = H.iaHorsOffreIci; }).catch(() => {});
const iaHorsOffreIci = () => { try { return !!(_horsOffre && _horsOffre()); } catch (_) { return false; } };

// (24 nov., lot agir-si-connecte) `onChoisir(texte)` : une réponse touchée REMPLIT le champ « Répondre » de VRM (rien ne part).
export default function ReponsesRapidesApp({ messages = [], vars = {}, partie = false, reglage = null, site = 'vinted', bouton = null, onChoisir = null, puces = false, sansIA = false }) {
  const r = useMemo(() => rrPropositions({ messages, reglage, vars, partie, langueUi: langueCourante(), sur: (t) => !risquesMessage(String(t || ''), site).length, hasard: () => 0 }),
    [messages, reglage, vars, partie, site]);
  const l = r.propositions || [];
  // (28 nov., ia-sans-cle) La puce de l'IA du navigateur (seulement si le modèle est prêt sur l'appareil) — même sans
  // réponse rapide reconnue.
  // (29 déc., revue messages n° 16) « Réponse proposée » est montrée pour ce message (`sansIA`) : elle utilise déjà l'IA — pas une 2de
  // proposition du même modèle dans les puces (§7, un geste une fois).
  const iaNav = puces && onChoisir && !sansIA && (apiIaPresente() || iaHorsOffreIci()) ? <Suspense fallback={null}><ReponseNavigateur messages={messages} vars={vars} sur={(t) => !risquesMessage(String(t || ''), site).length} onChoisir={onChoisir}/></Suspense> : null;
  if (!l.length) return iaNav ? <div className="vrm-mp-puces" data-rr-app={0} data-rr-puces="" role="group" aria-label={tr('rr.app.titre')}>{iaNav}</div> : null;
  // (24 nov., lot messages-pro) `puces` : une rangée de puces qui défile au doigt, au-dessus du champ — la puce porte le
  // NOM de la réponse (« Taille »), le texte entier va dans le champ au toucher (rien ne part). Une réponse qu'il manque
  // une info pour remplir est une puce éteinte, sa raison en titre (jamais cachée).
  if (puces) return (
    <div className="vrm-mp-puces" data-rr-app={l.length} data-rr-puces="" role="group" aria-label={tr('rr.app.titre')}>
      {l.map((p) => p.texte
        ? <button key={p.cat} type="button" className="vrm-mp-rr" data-rr-app-cat={p.cat} data-rr-app-remplir="" data-n-famille="second" title={p.texte} onClick={onChoisir ? () => onChoisir(p.texte) : undefined}><Glyphe nom="chat" taille={15}/><span>{tr('rr.app.cat.' + p.cat)}</span></button>
        : <button key={p.cat} type="button" className="vrm-mp-rr" data-rr-app-manque={p.manque || ''} aria-disabled="true" title={tr('rr.app.manque', { cat: tr('rr.app.cat.' + p.cat) })}><Glyphe nom="chat" taille={15}/><span>{tr('rr.app.cat.' + p.cat)}</span></button>)}
      {iaNav}
    </div>
  );
  return (
    <div className="vrm-aide-rep" data-rr-app={l.length} role="group" aria-label={tr('rr.app.titre')}>
      <p className="vrm-aide-rep-q">{tr('rr.app.titre')}</p>
      {l.map((p) => p.texte
        ? (onChoisir
          ? <button key={p.cat} type="button" className="vrm-rr-choix" data-rr-app-cat={p.cat} data-rr-app-remplir="" onClick={() => onChoisir(p.texte)} style={{ display: 'block', width: '100%', textAlign: 'left', margin: '4px 0', padding: '8px 10px', minHeight: 44, fontSize: 14, lineHeight: '19px', font: 'inherit', color: 'inherit', background: 'var(--n-carte, transparent)', border: '1px solid var(--n-filet, rgba(60,60,67,0.18))', borderRadius: 12, cursor: 'pointer' }}><small style={{ display: 'block', opacity: 0.7 }}>{tr('rr.app.cat.' + p.cat)}</small>{p.texte}</button>
          : <p key={p.cat} data-rr-app-cat={p.cat} style={{ margin: '4px 0', fontSize: 14, lineHeight: '19px' }}><small style={{ display: 'block', opacity: 0.7 }}>{tr('rr.app.cat.' + p.cat)}</small>{p.texte}</p>)
        : <p key={p.cat} data-rr-app-manque={p.manque || ''} style={{ margin: '4px 0', fontSize: 13, opacity: 0.75 }}>{tr('rr.app.manque', { cat: tr('rr.app.cat.' + p.cat) })}</p>)}
      {l.some((p) => p.texte) ? <p style={{ margin: '4px 0 0', fontSize: 12, opacity: 0.7 }} data-rr-app-note="">{onChoisir ? tr('agir.rr.note') : tr('rr.app.note')}</p> : null}
      {bouton}
    </div>
  );
}
