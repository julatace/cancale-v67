// ═══════════════════════════════════════════════════════════════════════════
// SANS ABONNEMENT, CE QUI S'OUVRE PAR-DESSUS L'ÉCRAN SUIT LA MÊME RÈGLE (2 janv. 2027)
// ═══════════════════════════════════════════════════════════════════════════
// CLAUDE.md §3 « Sans abonnement » (Julien, 21 déc. : « tout sera flouté, quoi. Ça montrera pas les vraies informations »).
// L'aperçu (apercu.js) ne couvrait que l'écran (`[data-attente-ecran]`). La recherche (Ctrl+K), la feuille d'outils de Ventes
// (« Exporter les ventes »), les notifications, le Cloud… sont posés AILLEURS dans la page (coque, portails) : titres, N°, prix de
// vente et d'achat y restaient nets, les exports touchables. Ici, toute couche ouverte hors de l'écran est marquée et ses gestes arrêtés.
//   · quand : l'abonnement est FINI (ou ancien abonné redescendu au Gratuit) — jamais le Gratuit jamais abonné (ses ventes et achats
//     sont nets, 23 déc.), ni le propriétaire, ni « pas su » ;
//   · sur Paramètres (jamais en aperçu : se réabonner, l'export RGPD) seules les couches de la COQUE qui portent des données ;
//   · jamais : la carte, les offres et le paiement, les menus de navigation (`LIBRES`) ; fermer reste possible partout.
import { marquerApercu, effacerApercu, bloquerGestes } from './apercu.js';
import { abonnementFiniDe } from './lectureSeule.js';

export const COUCHES = '[role="dialog"], .vrm-global-search, .v2-feuille-hote, .vrm-fp-depuis-ligne, .vrm-ledger-drawer-host:not([hidden]), .vrm-photo-viewer, .n-mail-feuille';
export const COUCHES_COQUE = '.vrm-global-search, [data-centre-notifs], [data-ea-creer], [data-pub-feuille], [data-fgs], [data-cloud], [data-voyant-feuille], [data-scan-r]';
export const LIBRES = '[data-carte-apercu], [data-apercu-libre], [data-esp-feuille-plus], [data-ie-feuille], [data-proposer-feuille], [data-risques-feuille], [data-retr-etape], [data-od-feuille], [data-quelle-plateforme], [data-offres-vitrine]';
const FERMER = '.n-feuille-croix, .n-feuille-poignee, .n-feuille-terminer';
// Le seul geste qui reste avec les offres : un bouton nommé « Fermer », ou dont l'étiquette commence ainsi (« Fermer le scanner » : une croix
// sans texte), dans les cinq langues. Un bouton au TEXTE plus long (« Fermer l'accès ») est une action : arrêté.
const MOT_FERMER = /^(fermer|close|cerrar|chiudi|schließen)$/i;
const CROIX_FERMER = /^(fermer|close|cerrar|chiudi) |schließen$/i;

export const couchesFermees = (x) => abonnementFiniDe(x) || (!!x && typeof x === 'object' && !x.proprietaire && x.plan === 'gratuit' && !!x.finAncien);

// Les couches ouvertes, les plus hautes seulement (une feuille DANS une couche suit sa couche).
export function couchesOuvertes(doc, tab) {
  const sel = tab === 'settings' ? COUCHES_COQUE : COUCHES;
  const l = Array.from(doc.querySelectorAll(sel)).filter((e) => !e.closest(LIBRES) && !e.closest('[data-attente-ecran]') && e.getClientRects().length);
  return l.filter((e) => !l.some((p) => p !== e && p.contains(e)));
}

// Suit la page : marque chaque couche ouverte, arrête ses gestes. `surCouche(n)` : combien sont ouvertes. Rend la fin du suivi.
export function suivreCouches({ tab, netLigne = null, surCouche, surGeste }) {
  const suivies = new Map();
  let rendu = 0, mort = false, n = -1;
  const garder = (r) => r.querySelectorAll('button, [role="button"]').forEach((b) => {
    if (b.matches(FERMER) || MOT_FERMER.test((b.getAttribute('aria-label') || b.textContent || '').trim()) || (!(b.textContent || '').trim() && CROIX_FERMER.test(b.getAttribute('aria-label') || ''))) b.setAttribute('data-apercu-garde', 'fermer');
  });
  const garderLibres = (r) => r.querySelectorAll(LIBRES).forEach((b) => { if (!b.hasAttribute('data-apercu-garde')) b.setAttribute('data-apercu-garde', 'offre'); });
  const passer = () => {
    rendu = 0; if (mort) return;
    const ouvertes = couchesOuvertes(document, tab);
    for (const [e, s] of suivies) if (!ouvertes.includes(e)) { s.defaire(); effacerApercu(e); suivies.delete(e); }
    for (const e of ouvertes) {
      let s = suivies.get(e);
      if (!s) { s = { sale: true, defaire: bloquerGestes(e, surGeste) }; suivies.set(e, s); }
      if (s.sale || !e.hasAttribute('data-apercu')) { s.sale = false; garder(e); garderLibres(e); marquerApercu(e, undefined, netLigne); }
    }
    if (ouvertes.length !== n) { n = ouvertes.length; surCouche(n); }
  };
  const obs = new MutationObserver((recs) => {
    let utile = false;
    for (const m of recs) {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!el || el.closest('[data-apercu-floute]')) continue;
      utile = true;
      for (const [e, s] of suivies) if (e.contains(el)) s.sale = true;
    }
    if (utile && !rendu) rendu = requestAnimationFrame(passer);
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  passer();
  return () => { mort = true; obs.disconnect(); if (rendu) cancelAnimationFrame(rendu); for (const [e, s] of suivies) { s.defaire(); effacerApercu(e); } suivies.clear(); surCouche(0); };
}

// « Reprendre l'abonnement » touché pendant qu'une couche est ouverte : elle se ferme d'abord (sa croix, sinon Échap), pour que l'écran
// Abonnement soit devant.
export function fermerCouches(tab) {
  for (const e of couchesOuvertes(document, tab)) {
    const croix = e.querySelector('.n-feuille-croix, .n-feuille-terminer') || e.querySelector('[data-apercu-garde="fermer"]:not(.n-feuille-poignee)');
    if (croix) croix.click(); else e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  }
}
