// ═══════════════════════════════════════════════════════════════════════════
//  VRM — LEBONCOIN, VESTIAIRE, eBAY HORS OFFRE (21 déc. soir)
//  Julien : « l'extension marche pour Leboncoin, Vestiaire sur l'offre à 20 euros » ; « oui eBay aussi à 20 € ».
//  Sur une page de ces sites, une seule question au fond : `plateformeDansOffre` (background.js, tranchée par le serveur).
//  Dans l'offre : rien ne s'affiche. Hors offre : UNE ligne calme (« Leboncoin et Vestiaire : avec Tout VRM ») et le
//  bouton vers les offres. Offre pas lue : la même ligne, dite UNE fois, sans bouton. Ni capture, ni geste, ni erreur
//  (le fond répond `offre-plateforme` à tout le reste). Aucune lecture de la page, aucune requête.
// ═══════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.__vrmOffreSite || window.top !== window || /(^|\.)vinted\./.test(location.hostname)) return;
  globalThis.__vrmOffreSite = true;
  const MOTS = {
    ligne: { fr: 'Leboncoin et Vestiaire : avec Tout VRM', en: 'Leboncoin and Vestiaire: with All of VRM', es: 'Leboncoin y Vestiaire: con Todo VRM', it: 'Leboncoin e Vestiaire: con Tutto VRM', de: 'Leboncoin und Vestiaire: mit VRM komplett' },
    ligneEbay: { fr: 'eBay : avec Tout VRM', en: 'eBay: with All of VRM', es: 'eBay: con Todo VRM', it: 'eBay: con Tutto VRM', de: 'eBay: mit VRM komplett' },
    // (22 déc., lancement Vinted seul) Leboncoin, Vestiaire, eBay ne sont pas encore ouverts aux clients : une ligne, aucun bouton.
    bientot: { fr: 'Leboncoin, Vestiaire et eBay : bientôt dans VRM', en: 'Leboncoin, Vestiaire and eBay: coming soon to VRM', es: 'Leboncoin, Vestiaire y eBay: pronto en VRM', it: 'Leboncoin, Vestiaire ed eBay: presto in VRM', de: 'Leboncoin, Vestiaire und eBay: bald in VRM' },
    passu: { fr: 'Offre pas lue : rien n’est capté ici pour l’instant.', en: 'Plan not read: nothing is captured here for now.', es: 'Plan no leído: por ahora no se capta nada aquí.', it: 'Piano non letto: per ora qui non si rileva nulla.', de: 'Tarif nicht gelesen: hier wird vorerst nichts erfasst.' },
    voir: { fr: 'Voir les offres', en: 'See plans', es: 'Ver planes', it: 'Vedi i piani', de: 'Tarife ansehen' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
  };
  const L = (() => { const l = String((navigator.language || 'fr')).slice(0, 2).toLowerCase(); return ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : 'fr'; })();
  const T = (k) => (MOTS[k] && (MOTS[k][L] || MOTS[k].fr)) || '';
  const ebay = /(^|\.)ebay\./.test(location.hostname);
  const CLE_DIT = 'vrm_offre_site_dit';
  const montrer = (raison) => {
    if (document.getElementById('vrm-offre-site')) return;
    if (document.documentElement.hasAttribute('data-vrm-offre-panneau')) return;   // le panneau ouvert la dit déjà (5.746)
    // « Pas su » se dit UNE fois par onglet ; « hors offre » reste (fermable).
    if (raison !== 'offre') { try { if (sessionStorage.getItem(CLE_DIT)) return; sessionStorage.setItem(CLE_DIT, '1'); } catch (_) {} }
    const hote = document.createElement('div');
    hote.id = 'vrm-offre-site';
    hote.setAttribute('data-vrm-offre-site', raison);
    const sr = hote.attachShadow({ mode: 'closed' });
    const st = document.createElement('style');
    st.textContent = `:host{all:initial;position:fixed;left:16px;bottom:16px;z-index:2147483000}
      .l{display:flex;align-items:center;gap:10px;max-width:min(440px,calc(100vw - 32px));min-height:44px;padding:6px 6px 6px 14px;border-radius:14px;background:#17171A;color:#F4F4F5;font:500 14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
      .l span{flex:1;min-width:0}
      a{display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border-radius:10px;background:#2A2A2F;color:#F4F4F5;text-decoration:none;font-weight:600;white-space:nowrap}
      button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;color:#A1A1AA;font-size:18px}
      a:focus-visible,button:focus-visible{outline:2px solid #F4F4F5;outline-offset:2px}`;
    const l = document.createElement('div'); l.className = 'l'; l.setAttribute('role', 'note');
    const t = document.createElement('span'); t.textContent = raison === 'offre' ? T(ebay ? 'ligneEbay' : 'ligne') : raison === 'bientot' ? T('bientot') : T('passu');
    l.appendChild(t);
    if (raison === 'offre') { const a = document.createElement('a'); a.href = 'https://vrm.center/?tab=settings&reglage=abonnement'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T('voir'); a.setAttribute('data-passer-offre', 'pro'); l.appendChild(a); }
    const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', T('fermer')); x.textContent = '×'; x.addEventListener('click', () => hote.remove()); l.appendChild(x);
    sr.appendChild(st); sr.appendChild(l);
    (document.body || document.documentElement).appendChild(hote);
  };
  const demander = () => {
    try {
      chrome.runtime.sendMessage({ from: 'vrm-offre-site', action: 'plateformeDansOffre' }, (r) => {
        if (chrome.runtime.lastError) return;   // extension rechargée : rien à dire
        if (r && r.ok === false) montrer(r.raison === 'offre' ? 'offre' : r.raison === 'bientot' ? 'bientot' : 'pas-su');
      });
    } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demander, { once: true }); else demander();
})();
