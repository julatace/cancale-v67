// vrm-capte.js — 5.594 (10 déc., `captevol`) — LE PETIT ROBOT VRM ET LES BANDEAUX, SUR VINTED, LEBONCOIN ET VESTIAIRE
//
// Julien, 10 déc. : « Quand je connecte l'extension à Vestiaire Collective, ça me dit “l'extension est allumée sur Vestiaire
// Collective et j'ai capté une vente” avec un petit pop-up. Et après on voit une animation qui envoie la vente vers le logo
// de VRM. » Puis : « Je veux un petit agent, un petit robot qui parle et qui dit “oh voilà, bravo, j'ai capté ça” […] des
// pop-up classe en noir qui arrivent et qui repartent comme ceux d'iPhone […] pour l'extension, mais pas pour l'application. »
//
// LA RÈGLE (qui parle, quand) :
//   · LE ROBOT dit ce que l'extension a VU : bonjour à la première page d'un site (« Je suis allumé sur Vestiaire, compte X »),
//     ce qu'elle a capté (« Bravo, 1 vente captée ! » + la fiche, qui vole jusqu'à lui ⇒ « C'est dans VRM. »), ce qu'elle
//     garde faute de réseau (« Je la garde, je la renvoie dès que VRM répond. ») et ce qui reste à lire (« Il me reste tes
//     ventes à lire » + « Ouvrir »). Une phrase à la fois, ~4 s à l'écran (tenue tant que la souris est dessus), une fois par
//     événement, jamais par-dessus le site (hôte `pointer-events: none` : seuls la bulle et le robot se touchent).
//   · LES BANDEAUX (noirs, arrondis, qui descendent du haut et repartent seuls après 3 s, deux au plus) disent ce que
//     l'extension a FAIT : une action demandée par VRM finie ou refusée (avec sa raison).
//   · « C'est dans VRM » ne se dit QUE pour un lot du fond (`capteLot`), qui n'existe qu'après une écriture que la base a
//     ACCEPTÉE (`annoncerCapte`, 5.377) — jamais avant, jamais deviné.
//   · Réglage « Le robot parle : oui · seulement les ventes · non » (`vrmRobot`, Paramètres du panneau). Coupé ⇒ il se tait
//     (le point reste, discret) ; « Dire ce que l'extension capte » coupé (5.377) ⇒ aucun lot, il ne dit rien non plus.
//   · `prefers-reduced-motion` ⇒ aucun vol, aucun clignement : des fondus.
(() => {
  'use strict';
  if (window.top !== window || window.__vrmRobot) return;
  window.__vrmRobot = true;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;

  const MOTS = {
    allume: { fr: 'Allumé sur {s} · {c}', en: 'On for {s} · {c}', es: 'Encendido en {s} · {c}', it: 'Acceso su {s} · {c}', de: 'Aktiv auf {s} · {c}' },
    allume_sans: { fr: 'Allumé sur {s}.', en: 'On for {s}.', es: 'Encendido en {s}.', it: 'Acceso su {s}.', de: 'Aktiv auf {s}.' },
    pas_relie: { fr: 'Pas relié à VRM.', en: 'Not linked to VRM.', es: 'Sin vincular a VRM.', it: 'Non collegato a VRM.', de: 'Nicht mit VRM verbunden.' },
    outil_bravo: { fr: ['{n} achat capté ici.', '{n} achats captés ici.'], en: ['{n} purchase picked up here.', '{n} purchases picked up here.'], es: ['{n} compra captada aquí.', '{n} compras captadas aquí.'], it: ['{n} acquisto rilevato qui.', '{n} acquisti rilevati qui.'], de: ['{n} Kauf hier erfasst.', '{n} Käufe hier erfasst.'] },
    outil_garde: { fr: 'Pas encore dans VRM.', en: 'Not in VRM yet.', es: 'Aún no en VRM.', it: 'Non ancora in VRM.', de: 'Noch nicht in VRM.' },
    sorte_ventes: { fr: 'Vente', en: 'Sale', es: 'Venta', it: 'Vendita', de: 'Verkauf' },
    sorte_achats: { fr: 'Achat', en: 'Purchase', es: 'Compra', it: 'Acquisto', de: 'Kauf' },
    bravo: { fr: 'Bravo, {x} !', en: 'Nice, {x}!', es: '¡Bien, {x}!', it: 'Ottimo, {x}!', de: 'Super, {x}!' },
    envoie: { fr: 'Je l’envoie à VRM…', en: 'Sending it to VRM…', es: 'Lo envío a VRM…', it: 'Lo invio a VRM…', de: 'Ich sende es an VRM…' },
    dans_vrm: { fr: 'C’est dans VRM.', en: 'It’s in VRM.', es: 'Ya está en VRM.', it: 'È in VRM.', de: 'Es ist in VRM.' },
    garde: { fr: 'Gardé ici, renvoyé plus tard.', en: 'Kept here, resent later.', es: 'Guardado aquí, reenvío luego.', it: 'Tenuto qui, rinvio dopo.', de: 'Hier behalten, später gesendet.' },
    reparti: { fr: 'Renvoyé : c’est dans VRM.', en: 'Resent: it’s in VRM.', es: 'Reenviado: está en VRM.', it: 'Rinviato: è in VRM.', de: 'Gesendet: in VRM.' },
    reste: { fr: 'À lire : {f}.', en: 'To read: {f}.', es: 'Por leer: {f}.', it: 'Da leggere: {f}.', de: 'Zu lesen: {f}.' },
    ouvrir: { fr: 'Ouvrir', en: 'Open', es: 'Abrir', it: 'Apri', de: 'Öffnen' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    robot: { fr: 'Le robot VRM', en: 'The VRM robot', es: 'El robot de VRM', it: 'Il robot VRM', de: 'Der VRM-Roboter' },
    f_ventes: { fr: 'Ventes', en: 'Sales', es: 'Ventas', it: 'Vendite', de: 'Verkäufe' },
    f_achats: { fr: 'Achats', en: 'Purchases', es: 'Compras', it: 'Acquisti', de: 'Käufe' },
    f_messages: { fr: 'Messages', en: 'Messages', es: 'Mensajes', it: 'Messaggi', de: 'Nachrichten' },
    f_annonces: { fr: 'Annonces', en: 'Listings', es: 'Anuncios', it: 'Annunci', de: 'Anzeigen' },
    // Les sortes, au singulier et au pluriel (« 1 vente captée », « 3 ventes captées »).
    ventes: { fr: ['{n} vente captée', '{n} ventes captées'], en: ['{n} sale picked up', '{n} sales picked up'], es: ['{n} venta captada', '{n} ventas captadas'], it: ['{n} vendita rilevata', '{n} vendite rilevate'], de: ['{n} Verkauf erfasst', '{n} Verkäufe erfasst'] },
    achats: { fr: ['{n} achat capté', '{n} achats captés'], en: ['{n} purchase picked up', '{n} purchases picked up'], es: ['{n} compra captada', '{n} compras captadas'], it: ['{n} acquisto rilevato', '{n} acquisti rilevati'], de: ['{n} Kauf erfasst', '{n} Käufe erfasst'] },
    messages: { fr: ['{n} nouveau message', '{n} nouveaux messages'], en: ['{n} new message', '{n} new messages'], es: ['{n} mensaje nuevo', '{n} mensajes nuevos'], it: ['{n} nuovo messaggio', '{n} nuovi messaggi'], de: ['{n} neue Nachricht', '{n} neue Nachrichten'] },
    offres: { fr: ['{n} offre reçue', '{n} offres reçues'], en: ['{n} offer received', '{n} offers received'], es: ['{n} oferta recibida', '{n} ofertas recibidas'], it: ['{n} offerta ricevuta', '{n} offerte ricevute'], de: ['{n} Angebot erhalten', '{n} Angebote erhalten'] },
    annonces: { fr: ['{n} annonce lue', '{n} annonces lues'], en: ['{n} listing read', '{n} listings read'], es: ['{n} anuncio leído', '{n} anuncios leídos'], it: ['{n} annuncio letto', '{n} annunci letti'], de: ['{n} Anzeige gelesen', '{n} Anzeigen gelesen'] },
    bordereaux: { fr: ['{n} bordereau récupéré', '{n} bordereaux récupérés'], en: ['{n} label fetched', '{n} labels fetched'], es: ['{n} etiqueta obtenida', '{n} etiquetas obtenidas'], it: ['{n} etichetta recuperata', '{n} etichette recuperate'], de: ['{n} Etikett geholt', '{n} Etiketten geholt'] },
    codes: { fr: ['{n} code de retrait', '{n} codes de retrait'], en: ['{n} pickup code', '{n} pickup codes'], es: ['{n} código de recogida', '{n} códigos de recogida'], it: ['{n} codice di ritiro', '{n} codici di ritiro'], de: ['{n} Abholcode', '{n} Abholcodes'] },
    versements: { fr: ['{n} versement daté', '{n} versements datés'], en: ['{n} payout dated', '{n} payouts dated'], es: ['{n} pago fechado', '{n} pagos fechados'], it: ['{n} pagamento datato', '{n} pagamenti datati'], de: ['{n} Auszahlung datiert', '{n} Auszahlungen datiert'] },
    numerotes: { fr: ['{n} numéro donné', '{n} numéros donnés'], en: ['{n} number given', '{n} numbers given'], es: ['{n} número asignado', '{n} números asignados'], it: ['{n} numero assegnato', '{n} numeri assegnati'], de: ['{n} Nummer vergeben', '{n} Nummern vergeben'] },
    // Les bandeaux (ce que l'extension a FAIT).
    b_fait: { fr: 'Fait', en: 'Done', es: 'Hecho', it: 'Fatto', de: 'Erledigt' },
    b_fait_l: { fr: 'Action de VRM faite.', en: 'VRM action done.', es: 'Acción de VRM hecha.', it: 'Azione VRM fatta.', de: 'VRM-Aktion erledigt.' },
    b_pas_fait: { fr: 'Pas fait', en: 'Not done', es: 'No hecho', it: 'Non fatto', de: 'Nicht erledigt' },
    b_pas_fait_l: { fr: 'Action de VRM pas partie.', en: 'VRM action not sent.', es: 'Acción de VRM no enviada.', it: 'Azione VRM non partita.', de: 'VRM-Aktion nicht gesendet.' },
  };
  const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', kops: 'Kops', vtools: 'V-tools' };
  // « Le robot parle » : tout · essentiel (ventes, achats, messages, et ce qu'il range sur Kops / V-tools — PAR DÉFAUT) · ventes · non.
  const REGLAGES = ['tout', 'essentiel', 'ventes', 'non'];
  const ESSENTIEL = new Set(['ventes', 'achats', 'messages']);
  const ORDRE = ['ventes', 'achats', 'messages', 'offres', 'codes', 'bordereaux', 'versements', 'annonces', 'numerotes'];
  const langue = () => { try { const l = window.VRM_UI && window.VRM_UI.langue && window.VRM_UI.langue(); if (['fr', 'en', 'es', 'it', 'de'].includes(l)) return l; } catch (_) {} const l = String(navigator.language || 'fr').slice(0, 2); return ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : 'fr'; };
  const T = (k, v) => { const m = MOTS[k] || {}; let t = m[langue()] || m.fr || k; if (Array.isArray(t)) t = t[Number(v && v.n) > 1 ? 1 : 0]; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
  const euros = (x) => { try { return Number(x).toLocaleString(({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' })[langue()], { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(x) % 1 ? 2 : 0 }); } catch (_) { return x + ' €'; } };
  const reduit = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const envoyer = (action, extra) => new Promise((ok) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-capte', action }, extra || {}), (r) => { void chrome.runtime.lastError; ok(r || null); }); } catch (_) { ok(null); } });

  // ── LE DESSIN (ombre fermée ; l'hôte ne prend aucun clic) ─────────────────────────────────────────────────────────────
  const hote = document.createElement('vrm-robot');
  hote.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483600;pointer-events:none;';
  const ombre = hote.attachShadow({ mode: 'closed' });
  const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  ombre.innerHTML = `<style>
    :host{all:initial}
    [hidden]{display:none!important}
    *{box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
    .coin{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:10px;pointer-events:none}
    .bot{pointer-events:auto;position:relative;width:30px;height:30px;background:transparent;cursor:pointer;border:0;padding:0;transition:width 320ms ${EASE},height 320ms ${EASE};flex:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.28))}
    .bot::before{content:"";position:absolute;inset:-8px}
    .tete{width:100%;height:100%;display:block;overflow:visible}
    .coin[data-parle] .bot,.coin[data-reveil] .bot{width:48px;height:48px}
    .yeux{transform-box:fill-box;transform-origin:50% 50%;transition:transform 260ms ${EASE},opacity 160ms ease}
    .oeil{transform-box:fill-box;transform-origin:50% 50%;animation:cligne 5.2s 1.4s infinite}
    @keyframes cligne{0%,94%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.1)}}
    .joie{opacity:0;transition:opacity 160ms ease}
    .coin[data-humeur="regarde"] .yeux{transform:translate(2.5px,-1px)}
    .coin[data-humeur="content"] .yeux{opacity:0}
    .coin[data-humeur="content"] .joie{opacity:1}
    .antenne{transform-box:fill-box;transform-origin:50% 100%}
    .bulle{pointer-events:auto;max-width:min(300px,calc(100vw - 150px));background:#0B0B0D;color:#F5F5F7;border-radius:20px 20px 20px 6px;padding:12px 14px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.30);opacity:0;transform:translateY(6px) scale(.97);transform-origin:0 100%;transition:opacity 220ms ease,transform 260ms ${EASE};visibility:hidden}
    .coin[data-parle] .bulle{opacity:1;transform:none;visibility:visible}
    .dit{font-size:14px;line-height:1.4;font-weight:500;letter-spacing:-.005em;min-height:20px}
    .fiches{position:relative;margin-top:10px;padding-bottom:0}
    .fiches[data-pile="2"]{padding-bottom:6px}.fiches[data-pile="3"]{padding-bottom:12px}
    .fiche{position:relative;z-index:3;display:flex;align-items:center;gap:10px;padding:7px 10px 7px 7px;border-radius:16px;background:#17171A;box-shadow:0 0 0 1px rgba(255,255,255,.06)}
    .fiche.dessous{position:absolute;left:0;right:0;top:0;bottom:0;z-index:2;transform:translateY(6px) scale(.96);opacity:.7}
    .fiche.dessous>*{visibility:hidden}
    .fiche.dessous+.fiche.dessous{z-index:1;transform:translateY(12px) scale(.92);opacity:.45}
    .fiche img,.fiche .ph{width:46px;height:46px;border-radius:11px;object-fit:cover;background:#202024;flex:none}
    .fiche .txt{display:flex;flex-direction:column;min-width:0;gap:1px}
    .fiche .sur{display:flex;align-items:center;gap:5px;font-size:12px;color:#8E8E95;font-weight:500}
    .fiche .sur svg{width:12px;height:12px;display:block}
    .fiche .sur i{display:inline-grid;font-style:normal}
    .fiche .sur i[data-site="vinted"]{color:#2FB4BE}.fiche .sur i[data-site="leboncoin"]{color:#FF7A3D}.fiche .sur i[data-site="vestiaire"]{color:#F5F5F7}
    .fiche b{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px}
    .fiche small{font-size:14px;color:#F5F5F7;font-weight:600;font-variant-numeric:tabular-nums}
    .fiche .nb{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#F5F5F7;color:#000;font-size:12px;font-weight:700;display:grid;place-items:center}
    .acts{display:flex;gap:8px;margin-top:10px}
    .act{min-height:36px;padding:0 14px;border:0;border-radius:18px;background:#F5F5F7;color:#000;font-size:14px;font-weight:600;cursor:pointer;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
    .act:active{transform:scale(.97)}
    .ok{display:inline-grid;place-items:center;width:18px;height:18px;margin-right:6px;border-radius:50%;background:#F5F5F7;color:#000;vertical-align:-3px}
    .vol{position:fixed;left:0;top:0;pointer-events:none;z-index:2}
    .bandeaux{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;width:min(380px,calc(100vw - 24px));pointer-events:none}
    .bandeau{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:22px;background:rgba(11,11,13,.94);color:#F5F5F7;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 14px 36px rgba(0,0,0,.32);-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);touch-action:pan-y;cursor:default}
    .bandeau .ico{width:30px;height:30px;border-radius:9px;background:#202024;display:grid;place-items:center;flex:none;font-size:12px;font-weight:800;letter-spacing:-.03em}
    .bandeau b{display:block;font-size:14px;font-weight:600}
    .bandeau small{display:block;font-size:13px;color:#C9C9CF;line-height:1.35}
    @media (prefers-reduced-motion: reduce){.bot,.bulle{transition:opacity 200ms ease}.coin[data-parle] .yeux i{animation:none}}
  </style>
  <div class="bandeaux" data-bandeaux></div>
  <div class="coin" data-coin>
    <button class="bot" type="button" data-bot aria-label="${T('robot')}"><svg class="tete" viewBox="0 0 44 44" aria-hidden="true">
      <line x1="22" y1="7" x2="22" y2="2.6" stroke="#0B0B0D" stroke-width="2" stroke-linecap="round"/><circle class="antenne" cx="22" cy="2.4" r="2.2" fill="#0B0B0D" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
      <rect class="crane" x="3" y="7" width="38" height="34" rx="14" fill="#0B0B0D" stroke="rgba(255,255,255,.16)" stroke-width="1"/>
      <g class="yeux"><rect class="oeil" x="13.5" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/><rect class="oeil" x="25" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/></g>
      <g class="joie" fill="none" stroke="#F5F5F7" stroke-width="2.4" stroke-linecap="round"><path d="M13 24.5q3-4.2 6 0"/><path d="M25 24.5q3-4.2 6 0"/><path d="M18.5 31q3.5 2.6 7 0"/></g>
    </svg></button>
    <div class="bulle" role="status" aria-live="polite" data-bulle><div class="dit" data-dit></div><div class="fiches" data-fiches hidden></div><div class="acts" data-acts hidden></div></div>
  </div>`;
  const coin = ombre.querySelector('[data-coin]'), bot = ombre.querySelector('[data-bot]'), bulle = ombre.querySelector('[data-bulle]');
  const dit = ombre.querySelector('[data-dit]'), fiches = ombre.querySelector('[data-fiches]'), acts = ombre.querySelector('[data-acts]'), bandeaux = ombre.querySelector('[data-bandeaux]');
  const poser = () => { if (!hote.isConnected) (document.body || document.documentElement).appendChild(hote); };
  if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser, { once: true });

  // ── PARLER : une phrase à la fois, tapée vite ; la file ne se mélange jamais ─────────────────────────────────────────────
  let file = Promise.resolve(), survol = false, reglage = 'essentiel';
  bulle.addEventListener('pointerenter', () => { survol = true; });
  bulle.addEventListener('pointerleave', () => { survol = false; });
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function tenir(ms) { const fin = Date.now() + ms; while (Date.now() < fin || survol) await attendre(120); }
  function taper(texte) {
    coin.setAttribute('data-parle', '');
    if (!reduit() && bot.animate) bot.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    if (reduit()) { dit.textContent = texte; return attendre(10); }
    return new Promise((ok) => {
      const pas = Math.max(8, Math.min(18, 420 / Math.max(1, texte.length)));
      let i = 0; dit.textContent = '';
      const t = setInterval(() => { i += 2; dit.textContent = texte.slice(0, i); if (i >= texte.length) { clearInterval(t); ok(); } }, pas);
    });
  }
  function taire() { coin.removeAttribute('data-parle'); coin.removeAttribute('data-humeur'); fiches.hidden = true; acts.hidden = true; fiches.replaceChildren(); acts.replaceChildren(); }
  function dire(etapes) {
    if (reglage === 'non') return file;
    file = file.then(async () => {
      for (const e of etapes) {
        if (e.fiches) poserFiches(e.fiches, e.site, e.total); else if (!e.garderFiches) { fiches.hidden = true; fiches.replaceChildren(); }
        if (e.humeur) coin.setAttribute('data-humeur', e.humeur); else coin.removeAttribute('data-humeur');
        if (e.actes) { acts.replaceChildren(...e.actes); acts.hidden = false; } else { acts.hidden = true; acts.replaceChildren(); }
        await taper(e.texte, e.coche);
        if (e.coche) { const s = document.createElement('span'); s.className = 'ok'; s.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; dit.prepend(s); }
        if (e.vol) await voler();
        await tenir(e.ms || 1600);
      }
      taire();
      await attendre(360);
    }).catch(() => { taire(); });
    return file;
  }
  // La fiche RANGÉE (titre, prix, photo lus dans la base par le fond) : le logo du site, « Vente », puis la pile s'il y en a
  //   plusieurs (deux cartes dessous, décalées) et leur nombre.
  function poserFiches(l, site, total) {
    fiches.replaceChildren();
    const A = window.VRM_ACCUEIL;
    const vues = l.slice(0, 3);
    vues.forEach((f, i) => {
      const d = document.createElement('div'); d.className = 'fiche' + (i ? ' dessous' : ''); d.setAttribute('data-fiche', f.id || '');
      if (f.photo) { const im = document.createElement('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = f.photo; d.appendChild(im); } else { const p = document.createElement('i'); p.className = 'ph'; d.appendChild(p); }
      const s = document.createElement('span'); s.className = 'txt';
      const sur = document.createElement('span'); sur.className = 'sur';
      const lg = document.createElement('i'); lg.setAttribute('data-site', site || ''); if (A && A.LOGOS && A.LOGOS[site]) lg.innerHTML = A.LOGOS[site];
      sur.append(lg, document.createTextNode([NOM_SITE[site] || '', T('sorte_' + (f.sorte || 'ventes'))].filter(Boolean).join(' · ')));
      const b = document.createElement('b'); b.textContent = f.titre || ''; const m = document.createElement('small'); m.textContent = f.prix != null ? euros(f.prix) : '';
      s.append(sur, b, m); d.appendChild(s);
      if (!i && total > 1) { const nb = document.createElement('span'); nb.className = 'nb'; nb.textContent = String(total); d.appendChild(nb); }
      fiches.appendChild(d);
    });
    // L'ordre du dessin : la première devant (les « dessous » sont posées après pour le z-index, et se cachent derrière).
    fiches.setAttribute('data-pile', String(Math.min(3, vues.length)));
    fiches.hidden = !vues.length;
  }
  // LE VOL : chaque fiche (ou la bulle entière s'il n'y en a pas) part vers le robot sur une courbe courte, rétrécit et s'efface ;
  // le robot fait un petit bond à l'arrivée. 520 ms, une fois par groupe ; mouvement réduit ⇒ un fondu.
  async function voler() {
    const cibles = Array.from(fiches.querySelectorAll('.fiche'));
    const depart = cibles.length ? cibles : [bulle];
    const rb = bot.getBoundingClientRect();
    if (reduit()) { for (const c of depart) { if (c.animate) c.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 200, fill: 'forwards' }); } await attendre(220); return; }
    const rects = depart.map((c) => c.getBoundingClientRect());
    const clones = depart.map((c, i) => { const r = rects[i]; const clone = c.cloneNode(true); clone.classList.add('vol'); clone.classList.remove('dessous'); clone.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:${10 - i};`; ombre.appendChild(clone); return clone; });
    // La bulle se resserre aussitôt sur sa phrase (jamais un grand vide pendant le vol).
    if (cibles.length) { fiches.hidden = true; fiches.replaceChildren(); }
    coin.setAttribute('data-humeur', 'regarde');
    const vols = clones.map((clone, i) => {
      const r = rects[i];
      const dx = rb.left + rb.width / 2 - (r.left + r.width / 2), dy = rb.top + rb.height / 2 - (r.top + r.height / 2);
      const a = clone.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'blur(0px)' },
        { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 56}px) scale(.6)`, opacity: 1, filter: 'blur(1.2px)', offset: 0.45 },
        { transform: `translate(${dx}px,${dy}px) scale(.1)`, opacity: 0, filter: 'blur(0px)' },
      ], { duration: 560, delay: i * 70, easing: EASE, fill: 'forwards' });
      return a.finished.then(() => clone.remove(), () => clone.remove());
    });
    await Promise.all(vols);
    coin.setAttribute('data-humeur', 'content');
    if (bot.animate) bot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  const bouton = (texte, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'act'; b.textContent = texte; b.addEventListener('click', fn); return b; };

  // ── LES BANDEAUX (ce que l'extension a FAIT) : du haut, ressort ; 3 s ; deux au plus ; glisser vers le haut ⇒ il part ─────
  function bandeau(titre, ligne, icone) {
    while (bandeaux.children.length >= 2) bandeaux.firstElementChild.remove();
    const b = document.createElement('div'); b.className = 'bandeau'; b.setAttribute('role', 'status'); b.setAttribute('data-bandeau', '');
    const i = document.createElement('span'); i.className = 'ico'; i.textContent = icone || 'VRM';
    const t = document.createElement('span'); const bb = document.createElement('b'); bb.textContent = titre; const s = document.createElement('small'); s.textContent = ligne || ''; t.append(bb, s);
    b.append(i, t); bandeaux.appendChild(b);
    if (!reduit() && b.animate) b.animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    let y0 = null, tenu = false;
    const partir = () => { if (!b.isConnected) return; const a = !reduit() && b.animate ? b.animate([{ transform: getComputedStyle(b).transform === 'none' ? 'none' : getComputedStyle(b).transform, opacity: 1 }, { transform: 'translateY(-130%)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }) : null; if (a) a.finished.then(() => b.remove(), () => b.remove()); else b.remove(); };
    b.addEventListener('pointerenter', () => { tenu = true; }); b.addEventListener('pointerleave', () => { tenu = false; });
    b.addEventListener('pointerdown', (e) => { y0 = e.clientY; try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    b.addEventListener('pointermove', (e) => { if (y0 == null) return; const d = Math.min(0, e.clientY - y0); b.style.transform = `translateY(${d}px)`; });
    b.addEventListener('pointerup', (e) => { const d = y0 == null ? 0 : e.clientY - y0; y0 = null; if (d < -24) partir(); else b.style.transform = ''; });
    const fin = Date.now() + 3200;
    const t2 = setInterval(() => { if (!b.isConnected) { clearInterval(t2); return; } if (Date.now() > fin && !tenu) { clearInterval(t2); partir(); } }, 200);
    return b;
  }

  // ── CE QUE DIT LE FOND ─────────────────────────────────────────────────────────────────────────────────────────────────
  let gardeAvant = null, lotDit = '', ici = null;
  const phraseLot = (n) => ORDRE.filter((s) => Number(n[s]) > 0).slice(0, 2).map((s) => T(s, { n: Number(n[s]) }));
  async function lireLot() {
    if (document.visibilityState !== 'visible') return;
    const r = await envoyer('capteLot');
    if (!r || r.ok === false) return;
    // Gardé ici (la base n'a pas pris l'écriture) puis reparti : dit une fois chacun.
    if (Number.isFinite(r.garde)) {
      if (r.garde > 0 && !(gardeAvant > 0) && reglage !== 'non') dire([{ texte: T('garde'), ms: 2600 }]);
      if (r.garde === 0 && gardeAvant > 0 && reglage !== 'non') dire([{ texte: T('reparti'), coche: true, ms: 1800 }]);
      gardeAvant = r.garde;
    }
    const l = r.lot;
    if (!l || !l.lot || l.lot === lotDit) return;
    lotDit = l.lot;
    envoyer('capteVu', { lot: l.lot });
    const n = Object.assign({}, l.n || {});
    if (reglage === 'ventes') for (const s of Object.keys(n)) { if (s !== 'ventes') delete n[s]; }
    if (reglage === 'essentiel') for (const s of Object.keys(n)) { if (!ESSENTIEL.has(s)) delete n[s]; }
    const morceaux = phraseLot(n);
    if (!morceaux.length) return;
    const fiches = Array.isArray(l.details) ? l.details : [];
    const total = fiches.length ? Number((l.n || {})[fiches[0].sorte || 'ventes']) || fiches.length : 0;
    dire([
      { texte: T('bravo', { x: morceaux.join(', ') }), fiches, site: l.p, total, humeur: 'content', ms: fiches.length ? 1600 : 1200 },
      { texte: T('envoie'), garderFiches: true, vol: true, humeur: 'regarde', ms: 200 },
      { texte: T('dans_vrm'), coche: true, humeur: 'content', ms: 1600 },
    ]);
  }
  async function bonjour() {
    const r = await envoyer('capteIci');
    if (!r || !r.ok || !r.site) return;
    ici = r;
    gardeAvant = Number.isFinite(r.garde) ? r.garde : null;
    if (r.coupe === true || !r.premier) return;
    coin.setAttribute('data-reveil', '');
    const s = NOM_SITE[r.site];
    const etapes = [{ texte: !r.relie ? T('pas_relie', { s }) : r.nom ? T('allume', { s, c: r.nom }) : T('allume_sans', { s }), ms: 2400 }];
    if (r.relie) {
      const a = await envoyer('accueilEtat');
      const m = a && Array.isArray(a.reste) ? a.reste.find((x) => x.site === r.site && (x.etat === 'jamais' || x.etat === 'ancien')) : null;
      if (m) etapes.push({ texte: T('reste', { f: T('f_' + m.famille) }), actes: [bouton(T('ouvrir'), () => { try { location.href = m.url; } catch (_) {} })], ms: 3800 });
    }
    await dire(etapes);
    coin.removeAttribute('data-reveil');
  }
  bot.addEventListener('click', () => { if (coin.hasAttribute('data-parle')) { survol = false; taire(); return; } if (ici && ici.site) dire([{ texte: ici.relie ? (ici.nom ? T('allume', { s: NOM_SITE[ici.site], c: ici.nom }) : T('allume_sans', { s: NOM_SITE[ici.site] })) : T('pas_relie', { s: NOM_SITE[ici.site] }), ms: 2200 }]); });

  // Le réglage, puis le bonjour ; les lots et les bandeaux suivent le stockage (aucune minuterie qui tourne pour rien).
  const BANDEAUX_VUS = new Set();
  function lireBandeaux(liste) {
    if (document.visibilityState !== 'visible' || !Array.isArray(liste)) return;
    for (const x of liste.slice(-2)) {
      if (!x || !x.id || BANDEAUX_VUS.has(x.id) || !(Date.now() - Number(x.at || 0) < 30000)) continue;
      BANDEAUX_VUS.add(x.id);
      bandeau(x.ton === 'ok' ? T('b_fait') : T('b_pas_fait'), x.ligne || (x.ton === 'ok' ? T('b_fait_l') : T('b_pas_fait_l')), 'VRM');
    }
  }
  try {
    chrome.storage.local.get(['vrmRobot', 'vrmBandeaux'], (g) => {
      void chrome.runtime.lastError;
      reglage = g && REGLAGES.includes(g.vrmRobot) ? g.vrmRobot : g && g.vrmRobot === 'oui' ? 'tout' : 'essentiel';
      for (const x of (g && Array.isArray(g.vrmBandeaux) ? g.vrmBandeaux : [])) if (x && x.id) BANDEAUX_VUS.add(x.id);   // déjà dits ailleurs : pas à l'arrivée
      setTimeout(bonjour, 900);
    });
    chrome.storage.onChanged.addListener((ch, zone) => {
      if (zone !== 'local') return;
      if (ch.vrmRobot) { const v = ch.vrmRobot.newValue; reglage = REGLAGES.includes(v) ? v : v === 'oui' ? 'tout' : 'essentiel'; if (reglage === 'non') taire(); }
      if (ch.vrmCapteLots || ch.vrmFileCaptures) setTimeout(lireLot, 300);
      if (ch.vrmBandeaux) lireBandeaux(ch.vrmBandeaux.newValue);
    });
  } catch (_) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(lireLot, 600); });
  // 5.594 : sur Kops / V-tools, le bilan d'une lecture (le fond l'envoie APRÈS l'écriture : « nouveaux » = ce que la base a pris).
  try {
    chrome.runtime.onMessage.addListener((m, s) => {
      try {
        if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
        const b = m.bilan || {};
        if (!['t1', 't2', 't3'].includes(b.source) || reglage === 'non' || reglage === 'ventes') return;
        const ratee = Array.isArray(b.anomalies) && b.anomalies.some((a) => a && (a.code === 'ecriture-ratee' || a.code === 'lecture-ratee'));
        const n = Object.values(b.nouveaux || {}).reduce((x, v) => x + (Number(v) > 0 ? Number(v) : 0), 0);
        if (ratee) { dire([{ texte: T('outil_garde'), ms: 2600 }]); return; }
        if (n > 0) dire([{ texte: T('outil_bravo', { n }), humeur: 'content', ms: 1600 }, { texte: T('dans_vrm'), coche: true, humeur: 'content', ms: 1600 }]);
      } catch (_) {}
    });
  } catch (_) {}
  // ══ 5.599 (`retourrassurant`, 11 déc. — Julien : « quand une action ne réussit pas […] un pop-up qui rassure »,
  //    « quand une action réussit, on reçoit le pop-up ou une info », « mets le petit robot ») — LE RETOUR D'UNE ACTION ════
  //  La même carte noire que les bandeaux (du haut, ressort), avec le robot à la place du sigle :
  //   · RÉUSSI : une ligne (« Prix passé à 49 € »), 3 s, elle s'efface seule (UNE par série, jamais une par message) ;
  //   · ÉCHEC : 3 lignes — ce qui n'a pas marché · l'état RÉEL d'après (prouvé par le fond, jamais un texte fixe) · UN plein
  //     (« Réessayer », « Reprendre », « Ouvrir Vinted ») + « Fermer ». Elle reste jusqu'à son toucher (un échec = un pop-up).
  //  Source : `vrmRetours` (le fond, <retour-action-regle>) ; un retour AUTOMATIQUE (`auto`, une règle) n'est jamais dit ici ;
  //  un retour est dit UNE fois (`retourVu`) dans l'onglet visible, seulement s'il a moins de 2 min.
  const hoteR = document.createElement('vrm-retour');
  hoteR.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
  const ombreR = hoteR.attachShadow({ mode: 'closed' });
  ombreR.innerHTML = `<style>
    :host{all:initial}
    *{box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
    .pile{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;width:min(400px,calc(100vw - 24px));pointer-events:none}
    .carte{pointer-events:auto;display:flex;align-items:flex-start;gap:12px;padding:12px 14px;border-radius:22px;background:rgba(11,11,13,.96);color:#F5F5F7;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 14px 36px rgba(0,0,0,.32);-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);touch-action:pan-y}
    .carte[data-retour="ok"]{align-items:center}
    .tete{flex:none;width:34px;height:34px;display:block;overflow:visible}
    [data-humeur]{flex:none;width:34px;height:34px;display:block}
    .txt{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
    .txt b{display:block;font-size:14px;line-height:1.35;font-weight:600}
    .txt small{display:block;font-size:13px;line-height:1.4;color:#C9C9CF}
    .acts{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
    button{min-height:44px;padding:0 16px;border:0;border-radius:22px;font-size:14px;font-weight:600;cursor:pointer;transition:transform 160ms cubic-bezier(0.23,1,0.32,1)}
    button:active{transform:scale(.97)}
    button:focus-visible{outline:2px solid #F5F5F7;outline-offset:2px}
    .plein{background:#F5F5F7;color:#000}
    .doux{background:#202024;color:#F5F5F7}
    .yeux{transform-box:fill-box;transform-origin:50% 50%;transition:transform 260ms cubic-bezier(0.32,0.72,0,1),opacity 160ms ease}
    .oeil{transform-box:fill-box;transform-origin:50% 50%;animation:cligne 5.2s 1.4s infinite}
    @keyframes cligne{0%,94%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.1)}}
    .joie{opacity:0;transition:opacity 160ms ease}
    [data-humeur="content"] .yeux{opacity:0}[data-humeur="content"] .joie{opacity:1}
    [data-humeur="souci"] .yeux{transform:scaleY(.45)}[data-humeur="souci"] .oeil{animation:none}
    [data-humeur="doute"] .yeux{opacity:.38}[data-humeur="doute"] .oeil{animation:none}
    @media (prefers-reduced-motion: reduce){.oeil{animation:none}.yeux,.joie{transition:none}}
    @media (prefers-reduced-motion: reduce){button{transition:none}}
  </style><div class="pile" data-retours></div>`;
  const pileR = ombreR.querySelector('[data-retours]');
  const poserR = () => { if (!hoteR.isConnected || hoteR.nextSibling) (document.documentElement || document.body).appendChild(hoteR); };
  const UI = () => window.VRM_UI || null;
  const RETOURS_DITS = new Set();
  function partirR(b) {
    if (!b || !b.isConnected) return;
    const a = !reduit() && b.animate ? b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-130%)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }) : null;
    if (a) a.finished.then(() => b.remove(), () => b.remove()); else b.remove();
  }
  function ouvrirSite(x) {
    const site = (x.vars && x.vars.site) || 'vinted';
    const u = site === 'leboncoin' ? 'https://www.leboncoin.fr/compte/part/mes-annonces' : site === 'vestiaire' ? 'https://www.vestiairecollective.com/'
      : /^\d{1,20}$/.test(String(x.uid || '')) ? 'https://' + (/(^|\.)vinted\.[a-z.]+$/i.test(location.hostname) ? location.hostname : 'www.vinted.fr') + '/member/' + x.uid : 'https://www.vinted.fr/';
    try { if (new URL(u).hostname === location.hostname) location.href = u; else window.open(u, '_blank', 'noopener'); } catch (_) {}
  }
  function carteRetour(x) {
    const ui = UI(); if (!ui || typeof ui.retour !== 'function') return null;
    const m = ui.retour(x); if (!m) return null;
    poserR();
    while (pileR.children.length >= 3) pileR.firstElementChild.remove();
    const b = document.createElement('div'); b.className = 'carte';
    b.setAttribute('data-retour', m.issue); if (m.etat) b.setAttribute('data-retour-etat', m.etat);
    b.setAttribute('data-retour-action', x.action); b.setAttribute('data-retour-phrase', x.phrase);
    b.setAttribute('role', m.issue === 'echec' ? 'alertdialog' : 'status'); b.setAttribute('aria-live', m.issue === 'echec' ? 'assertive' : 'polite');
    const tete = document.createElement('span'); tete.setAttribute('data-humeur', m.humeur); tete.setAttribute('aria-hidden', 'true'); tete.innerHTML = bot.innerHTML;
    const txt = document.createElement('span'); txt.className = 'txt';
    const l1 = document.createElement('b'); l1.textContent = m.quoi; l1.setAttribute('data-retour-quoi', ''); txt.appendChild(l1);
    if (m.phrase) { const l2 = document.createElement('small'); l2.textContent = m.phrase; l2.setAttribute('data-retour-rassure', ''); txt.appendChild(l2); }
    if (m.issue === 'echec') {
      b.setAttribute('aria-label', m.quoi);
      const acts = document.createElement('span'); acts.className = 'acts';
      if (m.geste) {
        const g = document.createElement('button'); g.type = 'button'; g.className = 'plein'; g.textContent = m.geste; g.setAttribute('data-retour-geste', m.cleGeste);
        g.addEventListener('click', () => {
          g.disabled = true;
          if (m.cleGeste === 'ouvrir') { envoyer('retourVu', { id: x.id }); ouvrirSite(x); partirR(b); return; }
          if (m.cleGeste === 'connecter') { envoyer('retourVu', { id: x.id }); try { window.open('https://vrm.center/?tab=extension', '_blank', 'noopener'); } catch (_) {} partirR(b); return; }
          envoyer('retourGeste', { id: x.id, geste: m.cleGeste }).then(() => partirR(b));
        });
        acts.appendChild(g);
      }
      const f = document.createElement('button'); f.type = 'button'; f.className = m.geste ? 'doux' : 'plein'; f.textContent = m.fermer; f.setAttribute('data-retour-fermer', '');
      f.addEventListener('click', () => partirR(b));
      acts.appendChild(f); txt.appendChild(acts);
    }
    b.append(tete, txt);
    pileR.appendChild(b);
    if (!reduit() && b.animate) b.animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    // Glisser vers le haut ⇒ il part (comme les bandeaux).
    let y0 = null;
    b.addEventListener('pointerdown', (e) => { if (e.target && e.target.closest && e.target.closest('button')) return; y0 = e.clientY; });
    b.addEventListener('pointerup', (e) => { if (y0 != null && e.clientY - y0 < -24) partirR(b); y0 = null; });
    if (m.issue !== 'echec') {
      let tenu = false; b.addEventListener('pointerenter', () => { tenu = true; }); b.addEventListener('pointerleave', () => { tenu = false; });
      const fin = Date.now() + 3200;
      const t2 = setInterval(() => { if (!b.isConnected) { clearInterval(t2); return; } if (Date.now() > fin && !tenu) { clearInterval(t2); partirR(b); } }, 200);
    } else { try { (b.querySelector('[data-retour-geste]') || b.querySelector('[data-retour-fermer]')).focus({ preventScroll: true }); } catch (_) {} }
    return b;
  }
  function lireRetoursPage(liste) {
    if (document.visibilityState !== 'visible' || !Array.isArray(liste)) return;
    for (const x of liste.slice(-3)) {
      if (!x || !x.id || x.vu || RETOURS_DITS.has(x.id) || x.origine === 'auto' || x.issue === 'cours' || !(Date.now() - Number(x.at || 0) < 120000)) continue;
      RETOURS_DITS.add(x.id);
      if (carteRetour(x)) envoyer('retourVu', { id: x.id });
    }
  }
  try {
    chrome.storage.local.get('vrmRetours', (g) => { void chrome.runtime.lastError; setTimeout(() => lireRetoursPage(g && g.vrmRetours), 700); });
    chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch.vrmRetours) lireRetoursPage(ch.vrmRetours.newValue); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chrome.storage.local.get('vrmRetours', (g) => { void chrome.runtime.lastError; lireRetoursPage(g && g.vrmRetours); }); });
  } catch (_) {}
  // Pour les bancs : le même chemin que le stockage.
  window.addEventListener('vrm:robot-relire', () => { lireLot(); });
})();
