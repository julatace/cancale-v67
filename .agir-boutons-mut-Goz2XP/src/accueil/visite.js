// ════════════════════════════════════════════════════════════════════════════
//  LE TRAFIC DE L'ACCUEIL — CE QUE LA PAGE ENVOIE (5 déc. 2026, Administration lot 2)
// ════════════════════════════════════════════════════════════════════════════
// Un événement = un objet { e, p, d } aux valeurs de listes FERMÉES (src/visitesAccueil.js,
// la même règle que le serveur). Rien d'autre ne part : ni cookie, ni stockage, ni
// identifiant, ni adresse complète (la provenance est réduite au nom d'un site connu,
// sinon « autre »). Une vue par chargement ; « Essayer » et « Se connecter » au toucher.
// Un envoi raté est oublié (jamais réessayé, jamais rangé).
import { provenanceDe, normaliserVisite, ROUTE_VISITE } from '../visitesAccueil.js';

const ESSAYER = '[data-cta^="inscription"], [data-cta-nav="inscription"]';
const CONNEXION = '[data-cta="connexion"], [data-cta-nav="connexion"]';

export function envoyerVisite(v) {
  const n = normaliserVisite(v);
  if (!n) return false;
  try {
    const corps = JSON.stringify(n);
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const ok = navigator.sendBeacon(ROUTE_VISITE, new Blob([corps], { type: 'application/json' }));
      if (ok) return true;
    }
    fetch(ROUTE_VISITE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corps, keepalive: true, credentials: 'omit' }).catch(() => {});
    return true;
  } catch (_) { return false; }
}

// Monte le suivi d'une page publique ; rend la fonction qui le démonte.
export function suivreVisites(page) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  // Un navigateur piloté par un robot (contrôle de prod, bancs, moteurs qui exécutent la page) n'est pas un visiteur :
  // rien n'est compté (et un contrôle qui bloque les écritures n'en voit aucune).
  try { if (typeof navigator !== 'undefined' && navigator.webdriver) return () => {}; } catch (_) {}
  let d = null;
  try { d = provenanceDe(document.referrer, window.location.hostname); } catch (_) { d = 'autre'; }
  // Venu du site lui-même (retour depuis Tarifs…) : la vue n'est pas recomptée ; les touchers comptent, en « direct ».
  if (d) envoyerVisite({ e: 'vue', p: page, d });
  const dTouche = d || 'direct';
  const auClic = (ev) => {
    const t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    if (t.closest(ESSAYER)) envoyerVisite({ e: 'essayer', p: page, d: dTouche });
    else if (t.closest(CONNEXION)) envoyerVisite({ e: 'connexion', p: page, d: dTouche });
  };
  document.addEventListener('click', auClic, true);
  return () => document.removeEventListener('click', auClic, true);
}
