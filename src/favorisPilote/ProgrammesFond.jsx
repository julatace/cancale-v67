// Le fond de l'app (rien à l'écran) : voir ./programmesFond.js. Monté une fois par src/App.jsx.
import React from 'react';
import { agirMaintenant, envoyerGeste } from '../agir/porte.js';
import { tourProgrammes } from './programmesFond.js';

async function passer(uid, programme) {
  // Chargés seulement quand un programme est prêt : les lectures et les règles de l'écran Favoris.
  const [E, R, V, C] = await Promise.all([import('./PiloteFavoris.jsx'), import('../messages/favorisMessages.js'), import('./pilote.js'), import('./centre.js')]);
  const [vue, apercu, conversations, reponses] = await Promise.all([E.lireFile(uid), E.lireApercu(uid), E.lireConversationsCompte(uid), E.lireReponses(uid)]);
  if (!vue || !apercu) return null;
  const p = V.vuePilote({ apercu, vue, presences: null, uid, porte: agirMaintenant('vinted', uid, 'favorisPilote', 'file'), choix: new Set() });
  if (p.actif) return null;   // un envoi est en cours : la suite au tour suivant
  const personnes = C.personnesVinted({ p, apercu, vue, uid, compte: uid, reponses, nums: {} });
  return R.passerProgramme({ programme, conversations, cochables: new Set(personnes.filter((x) => x.cochable).map((x) => x.id)),
    deposer: (args) => envoyerGeste({ site: 'vinted', compte: uid, geste: 'favoris', distGeste: 'favoris', args, confirme: true }) });
}

export default function ProgrammesFond({ load, save }) {
  const outils = React.useRef(null); outils.current = { load, save };
  React.useEffect(() => {
    const tour = () => { if (document.visibilityState === 'hidden') return; tourProgrammes({ load: (...a) => outils.current.load(...a), save: (...a) => outils.current.save(...a),
      ouverte: (uid) => agirMaintenant('vinted', uid, 'favoris', 'file').ok === true, passer,
      prevenir: (programmes) => { try { window.dispatchEvent(new CustomEvent('vrm:favoris-programmes', { detail: { programmes } })); } catch (_) {} } }).catch(() => {}); };
    const t0 = setTimeout(tour, 20000); const t = setInterval(tour, 60000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, []);
  return null;
}
