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
    allume: { fr: 'Je suis allumé sur {s}, compte {c}.', en: 'I’m on for {s}, account {c}.', es: 'Estoy encendido en {s}, cuenta {c}.', it: 'Sono acceso su {s}, account {c}.', de: 'Ich bin auf {s} aktiv, Konto {c}.' },
    allume_sans: { fr: 'Je suis allumé sur {s}.', en: 'I’m on for {s}.', es: 'Estoy encendido en {s}.', it: 'Sono acceso su {s}.', de: 'Ich bin auf {s} aktiv.' },
    pas_relie: { fr: 'Je suis sur {s}, mais pas relié à VRM : ouvre l’extension pour me connecter.', en: 'I’m on {s}, but not linked to VRM: open the extension to connect me.', es: 'Estoy en {s}, pero sin vincular a VRM: abre la extensión para conectarme.', it: 'Sono su {s}, ma non collegato a VRM: apri l’estensione per collegarmi.', de: 'Ich bin auf {s}, aber nicht mit VRM verbunden: öffne die Erweiterung, um mich zu verbinden.' },
    bravo: { fr: 'Bravo, {x} !', en: 'Nice, {x}!', es: '¡Bien, {x}!', it: 'Ottimo, {x}!', de: 'Super, {x}!' },
    envoie: { fr: 'Je l’envoie à VRM…', en: 'Sending it to VRM…', es: 'Lo envío a VRM…', it: 'Lo invio a VRM…', de: 'Ich sende es an VRM…' },
    dans_vrm: { fr: 'C’est dans VRM.', en: 'It’s in VRM.', es: 'Ya está en VRM.', it: 'È in VRM.', de: 'Es ist in VRM.' },
    garde: { fr: 'Je la garde ici, je la renvoie dès que VRM répond.', en: 'I’m keeping it here and will resend it as soon as VRM answers.', es: 'La guardo aquí y la reenvío en cuanto VRM responda.', it: 'La tengo qui e la rimando appena VRM risponde.', de: 'Ich behalte es hier und sende es erneut, sobald VRM antwortet.' },
    reparti: { fr: 'VRM répond : c’est reparti, c’est dans VRM.', en: 'VRM is back: sent, it’s in VRM.', es: 'VRM responde: enviado, ya está en VRM.', it: 'VRM risponde: inviato, è in VRM.', de: 'VRM antwortet: gesendet, es ist in VRM.' },
    reste: { fr: 'Il me reste {f} à lire.', en: 'I still need to read {f}.', es: 'Me falta leer {f}.', it: 'Devo ancora leggere {f}.', de: 'Ich muss noch {f} lesen.' },
    ouvrir: { fr: 'Ouvrir', en: 'Open', es: 'Abrir', it: 'Apri', de: 'Öffnen' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    robot: { fr: 'Le robot VRM', en: 'The VRM robot', es: 'El robot de VRM', it: 'Il robot VRM', de: 'Der VRM-Roboter' },
    f_ventes: { fr: 'tes ventes', en: 'your sales', es: 'tus ventas', it: 'le tue vendite', de: 'deine Verkäufe' },
    f_achats: { fr: 'tes achats', en: 'your purchases', es: 'tus compras', it: 'i tuoi acquisti', de: 'deine Käufe' },
    f_messages: { fr: 'tes messages', en: 'your messages', es: 'tus mensajes', it: 'i tuoi messaggi', de: 'deine Nachrichten' },
    f_annonces: { fr: 'tes annonces', en: 'your listings', es: 'tus anuncios', it: 'i tuoi annunci', de: 'deine Anzeigen' },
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
    b_fait_l: { fr: 'L’action demandée dans VRM est faite.', en: 'The action requested in VRM is done.', es: 'La acción pedida en VRM está hecha.', it: 'L’azione richiesta in VRM è fatta.', de: 'Die in VRM angeforderte Aktion ist erledigt.' },
    b_pas_fait: { fr: 'Pas fait', en: 'Not done', es: 'No hecho', it: 'Non fatto', de: 'Nicht erledigt' },
    b_pas_fait_l: { fr: 'L’action demandée dans VRM n’est pas partie.', en: 'The action requested in VRM did not go out.', es: 'La acción pedida en VRM no salió.', it: 'L’azione richiesta in VRM non è partita.', de: 'Die in VRM angeforderte Aktion wurde nicht ausgeführt.' },
  };
  const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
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
    .bot{pointer-events:auto;position:relative;width:14px;height:14px;border-radius:7px;background:#0B0B0D;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 6px 20px rgba(0,0,0,.28);cursor:pointer;border:0;padding:0;transition:width 320ms ${EASE},height 320ms ${EASE},border-radius 320ms ${EASE};flex:none}
    .bot::before{content:"";position:absolute;inset:-15px}
    .coin[data-parle] .bot,.coin[data-reveil] .bot{width:44px;height:44px;border-radius:15px}
    .yeux{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;opacity:0;transition:opacity 200ms ease}
    .coin[data-parle] .yeux,.coin[data-reveil] .yeux{opacity:1}
    .yeux i{width:6px;height:9px;border-radius:3px;background:#F5F5F7;transform-origin:50% 50%}
    .coin[data-parle] .yeux i{animation:cligne 4.2s 1.2s infinite}
    @keyframes cligne{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.12)}}
    .bulle{pointer-events:auto;max-width:min(300px,calc(100vw - 150px));background:#0B0B0D;color:#F5F5F7;border-radius:20px 20px 20px 6px;padding:12px 14px;box-shadow:0 0 0 1px rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.30);opacity:0;transform:translateY(6px) scale(.97);transform-origin:0 100%;transition:opacity 220ms ease,transform 260ms ${EASE};visibility:hidden}
    .coin[data-parle] .bulle{opacity:1;transform:none;visibility:visible}
    .dit{font-size:14px;line-height:1.4;font-weight:500;letter-spacing:-.005em;min-height:20px}
    .fiches{display:flex;flex-direction:column;gap:6px;margin-top:10px}
    .fiche{display:flex;align-items:center;gap:10px;padding:6px;border-radius:14px;background:#17171A}
    .fiche img,.fiche .ph{width:40px;height:40px;border-radius:10px;object-fit:cover;background:#202024;flex:none}
    .fiche span{display:flex;flex-direction:column;min-width:0}
    .fiche b{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}
    .fiche small{font-size:13px;color:#8E8E95;font-variant-numeric:tabular-nums}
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
    <button class="bot" type="button" data-bot aria-label="${T('robot')}"><span class="yeux" aria-hidden="true"><i></i><i></i></span></button>
    <div class="bulle" role="status" aria-live="polite" data-bulle><div class="dit" data-dit></div><div class="fiches" data-fiches hidden></div><div class="acts" data-acts hidden></div></div>
  </div>`;
  const coin = ombre.querySelector('[data-coin]'), bot = ombre.querySelector('[data-bot]'), bulle = ombre.querySelector('[data-bulle]');
  const dit = ombre.querySelector('[data-dit]'), fiches = ombre.querySelector('[data-fiches]'), acts = ombre.querySelector('[data-acts]'), bandeaux = ombre.querySelector('[data-bandeaux]');
  const poser = () => { if (!hote.isConnected) (document.body || document.documentElement).appendChild(hote); };
  if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser, { once: true });

  // ── PARLER : une phrase à la fois, tapée vite ; la file ne se mélange jamais ─────────────────────────────────────────────
  let file = Promise.resolve(), survol = false, reglage = 'oui';
  bulle.addEventListener('pointerenter', () => { survol = true; });
  bulle.addEventListener('pointerleave', () => { survol = false; });
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function tenir(ms) { const fin = Date.now() + ms; while (Date.now() < fin || survol) await attendre(120); }
  function taper(texte) {
    coin.setAttribute('data-parle', '');
    if (reduit()) { dit.textContent = texte; return attendre(10); }
    return new Promise((ok) => {
      const pas = Math.max(8, Math.min(18, 420 / Math.max(1, texte.length)));
      let i = 0; dit.textContent = '';
      const t = setInterval(() => { i += 2; dit.textContent = texte.slice(0, i); if (i >= texte.length) { clearInterval(t); ok(); } }, pas);
    });
  }
  function taire() { coin.removeAttribute('data-parle'); fiches.hidden = true; acts.hidden = true; fiches.replaceChildren(); acts.replaceChildren(); }
  function dire(etapes) {
    if (reglage === 'non') return file;
    file = file.then(async () => {
      for (const e of etapes) {
        if (e.fiches) poserFiches(e.fiches); else if (!e.garderFiches) { fiches.hidden = true; fiches.replaceChildren(); }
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
  function poserFiches(l) {
    fiches.replaceChildren();
    for (const f of l.slice(0, 3)) {
      const d = document.createElement('div'); d.className = 'fiche'; d.setAttribute('data-fiche', f.id || '');
      if (f.photo) { const im = document.createElement('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = f.photo; d.appendChild(im); } else { const p = document.createElement('i'); p.className = 'ph'; d.appendChild(p); }
      const s = document.createElement('span'); const b = document.createElement('b'); b.textContent = f.titre || ''; const m = document.createElement('small'); m.textContent = f.prix != null ? euros(f.prix) : '';
      s.append(b, m); d.appendChild(s); fiches.appendChild(d);
    }
    fiches.hidden = !l.length;
  }
  // LE VOL : chaque fiche (ou la bulle entière s'il n'y en a pas) part vers le robot sur une courbe courte, rétrécit et s'efface ;
  // le robot fait un petit bond à l'arrivée. 520 ms, une fois par groupe ; mouvement réduit ⇒ un fondu.
  async function voler() {
    const cibles = Array.from(fiches.querySelectorAll('.fiche'));
    const depart = cibles.length ? cibles : [bulle];
    const rb = bot.getBoundingClientRect();
    if (reduit()) { for (const c of depart) { if (c.animate) c.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 200, fill: 'forwards' }); } await attendre(220); return; }
    const vols = depart.map((c, i) => {
      const r = c.getBoundingClientRect();
      const clone = c.cloneNode(true); clone.classList.add('vol');
      clone.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;`;
      ombre.appendChild(clone);
      c.style.visibility = 'hidden';
      const dx = rb.left + rb.width / 2 - (r.left + r.width / 2), dy = rb.top + rb.height / 2 - (r.top + r.height / 2);
      const a = clone.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 40}px) scale(.62)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: 0 },
      ], { duration: 520, delay: i * 60, easing: EASE, fill: 'forwards' });
      return a.finished.then(() => clone.remove(), () => clone.remove());
    });
    await Promise.all(vols);
    if (bot.animate) bot.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    fiches.hidden = true; fiches.replaceChildren();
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
      if (r.garde > 0 && !(gardeAvant > 0) && reglage === 'oui') dire([{ texte: T('garde'), ms: 2600 }]);
      if (r.garde === 0 && gardeAvant > 0 && reglage === 'oui') dire([{ texte: T('reparti'), coche: true, ms: 1800 }]);
      gardeAvant = r.garde;
    }
    const l = r.lot;
    if (!l || !l.lot || l.lot === lotDit) return;
    lotDit = l.lot;
    envoyer('capteVu', { lot: l.lot });
    if (reglage === 'ventes' && !(Number(l.n.ventes) > 0)) return;
    const morceaux = phraseLot(l.n || {});
    if (!morceaux.length) return;
    const fiches = Array.isArray(l.details) ? l.details : [];
    dire([
      { texte: T('bravo', { x: morceaux.join(', ') }), fiches, ms: fiches.length ? 1500 : 1200 },
      { texte: T('envoie'), garderFiches: true, vol: true, ms: 200 },
      { texte: T('dans_vrm'), coche: true, ms: 1600 },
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
      reglage = g && ['oui', 'ventes', 'non'].includes(g.vrmRobot) ? g.vrmRobot : 'oui';
      for (const x of (g && Array.isArray(g.vrmBandeaux) ? g.vrmBandeaux : [])) if (x && x.id) BANDEAUX_VUS.add(x.id);   // déjà dits ailleurs : pas à l'arrivée
      setTimeout(bonjour, 900);
    });
    chrome.storage.onChanged.addListener((ch, zone) => {
      if (zone !== 'local') return;
      if (ch.vrmRobot) { const v = ch.vrmRobot.newValue; reglage = ['oui', 'ventes', 'non'].includes(v) ? v : 'oui'; if (reglage === 'non') taire(); }
      if (ch.vrmCapteLots || ch.vrmFileCaptures) setTimeout(lireLot, 300);
      if (ch.vrmBandeaux) lireBandeaux(ch.vrmBandeaux.newValue);
    });
  } catch (_) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(lireLot, 600); });
  // Pour les bancs : le même chemin que le stockage.
  window.addEventListener('vrm:robot-relire', () => { lireLot(); });
})();
