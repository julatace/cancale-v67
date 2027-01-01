// vrm-visite.js — (20 déc.) — LA VISITE DU ROBOT, LA PREMIÈRE FOIS, DANS LA FENÊTRE DE L'EXTENSION
//
// Julien, 20 déc. : « des animations qui permettent à l'utilisateur de beaucoup mieux comprendre […] et pareil, faire ça
// aussi dans l'extension pour pouvoir mieux expliquer aux utilisateurs comment se servir de l'extension ».
//
// Cinq pas, le robot qui parle, une petite scène animée par pas (transform / opacity seulement) :
//   1. ce que fait l'extension (Vinted, Leboncoin, Vestiaire → VRM) ;
//   2. elle n'agit qu'au nom du compte ouvert dans l'onglet (la garde) ;
//   3. les plafonds par défaut (50 actions par heure et par compte, 15 favoris par heure ; réglables dans Paramètres) ;
//   4. l'arrêt au premier captcha ;
//   5. relier chaque site (ouvrir le site une fois, connecté ; eBay se relie dans VRM).
// Ce fichier n'envoie RIEN et ne lit rien d'autre que son propre repère (`vrmVisiteExt` dans chrome.storage.local) :
//   { fini: <date> } après « Passer » ou « C'est compris » ⇒ plus jamais montrée d'elle-même ; « Revoir la visite » (Détails)
//   la rejoue. Une fenêtre fermée en cours de route (la fenêtre de l'icône se ferme dès qu'on clique ailleurs) reprend au
//   pas atteint, trois ouvertures au plus, puis elle se tait.
// Chargé par popup.js (chrome.runtime.getURL), seulement connectée, ni carte ni réparation ni fenêtre Kops.
// Mouvement réduit ⇒ fondus seuls, aucun déplacement.
(() => {
  'use strict';
  const G = typeof globalThis !== 'undefined' ? globalThis : window;
  if (G.VRM_VISITE) return;
  const CLE = 'vrmVisiteExt';
  const OUVERTURES_MAX = 3;

  const MOTS = {
    t1: { fr: 'Bonjour, je suis le robot de VRM', en: 'Hi, I’m the VRM robot', es: 'Hola, soy el robot de VRM', it: 'Ciao, sono il robot di VRM', de: 'Hallo, ich bin der VRM-Roboter' },
    p1: { fr: 'Je lis Vinted, Leboncoin et Vestiaire pour VRM.', en: 'I read Vinted, Leboncoin and Vestiaire for VRM.', es: 'Leo Vinted, Leboncoin y Vestiaire para VRM.', it: 'Leggo Vinted, Leboncoin e Vestiaire per VRM.', de: 'Ich lese Vinted, Leboncoin und Vestiaire für VRM.' },   // (21 déc.) ≤ 8 mots (banc extension-sobre S4)
    p1_vinted: { fr: 'Je lis Vinted pour VRM.', en: 'I read Vinted for VRM.', es: 'Leo Vinted para VRM.', it: 'Leggo Vinted per VRM.', de: 'Ich lese Vinted für VRM.' },   // (30 déc., lancement) Leboncoin et Vestiaire cachés
    t2: { fr: 'Seulement pour le compte ouvert', en: 'Only for the open account', es: 'Solo para la cuenta abierta', it: 'Solo per l’account aperto', de: 'Nur für das offene Konto' },
    p2: { fr: 'J’agis au nom du compte connecté dans l’onglet. Un compte à la fois.', en: 'I act for the account signed in on the tab. One account at a time.', es: 'Actúo en nombre de la cuenta conectada en la pestaña. Una cuenta a la vez.', it: 'Agisco per l’account connesso nella scheda. Un account alla volta.', de: 'Ich handle für das im Tab angemeldete Konto. Ein Konto nach dem anderen.' },
    t3: { fr: 'Je vais doucement', en: 'I go gently', es: 'Voy con calma', it: 'Vado piano', de: 'Ich mache langsam' },
    p3: { fr: 'Au plus 50 actions par heure et par compte, 15 favoris par heure. Tu règles ça dans Paramètres.', en: 'At most 50 actions per hour per account, 15 favourites per hour. You set this in Settings.', es: 'Como máximo 50 acciones por hora y por cuenta, 15 favoritos por hora. Se ajusta en Ajustes.', it: 'Al massimo 50 azioni all’ora per account, 15 preferiti all’ora. Si regola in Impostazioni.', de: 'Höchstens 50 Aktionen pro Stunde und Konto, 15 Favoriten pro Stunde. Einstellbar unter Einstellungen.' },
    t4: { fr: 'Au premier captcha, je m’arrête', en: 'At the first captcha, I stop', es: 'Al primer captcha, me detengo', it: 'Al primo captcha, mi fermo', de: 'Beim ersten Captcha halte ich an' },
    p4: { fr: 'Je m’arrête tout seul et je te préviens.', en: 'I stop by myself and let you know.', es: 'Me detengo solo y te aviso.', it: 'Mi fermo da solo e ti avviso.', de: 'Ich halte von selbst an und sage dir Bescheid.' },
    t5: { fr: 'Relier tes sites', en: 'Link your sites', es: 'Vincular tus sitios', it: 'Collega i tuoi siti', de: 'Deine Seiten verbinden' },
    p5: { fr: 'Ouvre chaque site une fois, connecté. eBay se relie dans VRM.', en: 'Open each site once, signed in. eBay is linked in VRM.', es: 'Abre cada sitio una vez, con sesión iniciada. eBay se vincula en VRM.', it: 'Apri ogni sito una volta, connesso. eBay si collega in VRM.', de: 'Öffne jede Seite einmal, angemeldet. eBay wird in VRM verbunden.' },
    actions_h: { fr: 'actions / heure', en: 'actions / hour', es: 'acciones / hora', it: 'azioni / ora', de: 'Aktionen / Std.' },
    favoris_h: { fr: 'favoris / heure', en: 'favourites / hour', es: 'favoritos / hora', it: 'preferiti / ora', de: 'Favoriten / Std.' },
    pause: { fr: 'En pause', en: 'Paused', es: 'En pausa', it: 'In pausa', de: 'Pausiert' },
    onglet: { fr: 'Compte de l’onglet', en: 'Tab account', es: 'Cuenta de la pestaña', it: 'Account della scheda', de: 'Konto im Tab' },
    autre: { fr: 'Autre compte', en: 'Other account', es: 'Otra cuenta', it: 'Altro account', de: 'Anderes Konto' },
    ouvrir_fois: { fr: 'Ouvrir une fois', en: 'Open once', es: 'Abrir una vez', it: 'Aprire una volta', de: 'Einmal öffnen' },
    relie: { fr: 'Relié', en: 'Linked', es: 'Vinculado', it: 'Collegato', de: 'Verbunden' },
    dans_vrm: { fr: 'Dans VRM', en: 'In VRM', es: 'En VRM', it: 'In VRM', de: 'In VRM' },
    suivant: { fr: 'Suivant', en: 'Next', es: 'Siguiente', it: 'Avanti', de: 'Weiter' },
    compris: { fr: 'C’est compris', en: 'Got it', es: 'Entendido', it: 'Ho capito', de: 'Verstanden' },
    passer: { fr: 'Passer', en: 'Skip', es: 'Saltar', it: 'Salta', de: 'Überspringen' },
    revoir: { fr: 'Revoir la visite du robot', en: 'Replay the robot tour', es: 'Volver a ver la visita del robot', it: 'Rivedi il giro del robot', de: 'Roboter-Rundgang erneut ansehen' },
    etape: { fr: 'Étape {i} sur {n}', en: 'Step {i} of {n}', es: 'Paso {i} de {n}', it: 'Passo {i} di {n}', de: 'Schritt {i} von {n}' },
    region: { fr: 'Visite du robot VRM', en: 'VRM robot tour', es: 'Visita del robot VRM', it: 'Giro del robot VRM', de: 'VRM-Roboter-Rundgang' },
  };
  const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  const langue = () => {
    try { const l = G.VRM_UI && G.VRM_UI.langue && G.VRM_UI.langue(); if (LANGUES.includes(l)) return l; } catch (_) {}
    const n = String((G.navigator && G.navigator.language) || 'fr').slice(0, 2).toLowerCase();
    return LANGUES.includes(n) ? n : 'fr';
  };
  const T = (k, v) => { const m = MOTS[k]; let s = m ? (m[langue()] || m.fr) : k; if (v) for (const x of Object.keys(v)) s = s.split('{' + x + '}').join(String(v[x])); return s; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const logo = (s) => { const A = G.VRM_ACCUEIL; return (A && A.LOGOS && A.LOGOS[s]) || ''; };
  const nomSite = (s) => { const A = G.VRM_ACCUEIL; return (A && A.SITES && A.SITES[s]) || s; };

  const PAS = ['capte', 'onglet', 'plafonds', 'captcha', 'relier'];

  // ── Le repère : rien d'autre n'est lu ni écrit ────────────────────────────────────────────────────────────────────────
  const stock = () => { try { return G.chrome && G.chrome.storage && G.chrome.storage.local; } catch (_) { return null; } };
  const lire = () => new Promise((res) => {
    const s = stock(); if (!s) return res(null);
    try { s.get([CLE], (o) => { void (G.chrome.runtime && G.chrome.runtime.lastError); res((o && o[CLE]) || {}); }); } catch (_) { res(null); }
  });
  const ecrire = (v) => new Promise((res) => {
    const s = stock(); if (!s) return res(false);
    try { s.set({ [CLE]: v }, () => { void (G.chrome.runtime && G.chrome.runtime.lastError); res(true); }); } catch (_) { res(false); }
  });

  // ── Les dessins ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const ROBOT = `<svg class="vv-tete" viewBox="0 0 44 44" aria-hidden="true">
    <line x1="22" y1="7" x2="22" y2="2.6" stroke="#0B0B0D" stroke-width="2" stroke-linecap="round"/><circle class="vv-antenne" cx="22" cy="2.4" r="2.2" fill="#0B0B0D" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
    <rect x="3" y="7" width="38" height="34" rx="14" fill="#0B0B0D" stroke="rgba(255,255,255,.16)" stroke-width="1"/>
    <g class="vv-yeux"><rect x="13.5" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/><rect x="25" y="18" width="5.5" height="9" rx="2.75" fill="#F5F5F7"/></g>
    <g class="vv-joie" fill="none" stroke="#F5F5F7" stroke-width="2.4" stroke-linecap="round"><path d="M13 24.5q3-4.2 6 0"/><path d="M25 24.5q3-4.2 6 0"/><path d="M18.5 31q3.5 2.6 7 0"/></g>
  </svg>`;
  const COCHE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';

  // (30 déc., lancement) une plateforme cachée (VRM_UI.plateformeCachee, copie de src/plateformesVisibles.js) n'est ni nommée ni dessinée.
  const visibleIci = (x) => !(globalThis.VRM_UI && typeof globalThis.VRM_UI.plateformeCachee === 'function' && globalThis.VRM_UI.plateformeCachee(x));
  function scene(p) {
    if (p === 'capte') {
      const sites = ['vinted', 'leboncoin', 'vestiaire'].filter(visibleIci);
      return `<div class="vv-capte">
        <div class="vv-col">${sites.map((s, i) => `<i class="vv-logo vv-in" style="--i:${i}" data-site="${s}" title="${esc(nomSite(s))}">${logo(s)}</i>`).join('')}</div>
        <div class="vv-voies" aria-hidden="true">${sites.map((s, i) => `<span class="vv-voie"><b class="vv-grain" style="--i:${i}"></b></span>`).join('')}</div>
        <img class="vv-vrm vv-in" style="--i:3" src="logo-vrm-96.png" alt="" width="40" height="40">
      </div>`;
    }
    if (p === 'onglet') {
      return `<div class="vv-onglets">
        <div class="vv-onglet vv-in" style="--i:0" data-vv-actif><i class="vv-logo petit">${logo('vinted')}</i><span>${esc(T('onglet'))}</span><b class="vv-ok vv-pop" style="--i:2">${COCHE}</b></div>
        <div class="vv-onglet vv-in is-eteint" style="--i:1"><i class="vv-logo petit">${logo('vinted')}</i><span>${esc(T('autre'))}</span><b class="vv-non">–</b></div>
      </div>`;
    }
    if (p === 'plafonds') {
      return `<div class="vv-plafonds">
        <div class="vv-jauge vv-in" style="--i:0"><b class="vv-n">50</b><small>${esc(T('actions_h'))}</small><span class="vv-barre"><i style="--i:0"></i></span></div>
        <div class="vv-jauge vv-in" style="--i:1"><b class="vv-n">15</b><small>${esc(T('favoris_h'))}</small><span class="vv-barre"><i style="--i:1"></i></span></div>
      </div>`;
    }
    if (p === 'captcha') {
      return `<div class="vv-captcha">
        <span class="vv-arret vv-in" style="--i:0" aria-hidden="true"><i></i><i></i><em class="vv-onde"></em></span>
        <span class="vv-pause vv-in" style="--i:1">${esc(T('pause'))}</span>
      </div>`;
    }
    // Une coche = un compte VU par l'extension sur ce site (`accueilEtat`, l'état réel du fond) ; pas relié ou pas su ⇒ aucune
    // coche, le geste à faire. eBay se relie dans VRM : l'extension n'en sait rien, jamais de coche ici.
    return `<div class="vv-relier">${['vinted', 'leboncoin', 'vestiaire', 'ebay'].filter(visibleIci).map((s, i) => {
      const e = relieDe(s);
      return `<div class="vv-site vv-in" style="--i:${i}" data-vv-site="${s}" data-vv-relie="${e === true ? 'oui' : e === false ? 'non' : 'pas-su'}">
        <i class="vv-logo petit">${logo(s)}</i><span class="vv-nom">${esc(nomSite(s))}</span>
        ${e === true ? `<span class="vv-geste">${esc(T('relie'))}</span><b class="vv-ok vv-pop" style="--i:${i + 1}">${COCHE}</b>` : `<span class="vv-geste vv-a-faire">${esc(s === 'ebay' ? T('dans_vrm') : T('ouvrir_fois'))}</span>`}</div>`;
    }).join('')}</div>`;
  }

  const CSS = `
  .vv { margin: 0 0 18px; padding: 16px; border-radius: 22px; background: var(--n-carte); color: var(--n-encre); overflow: hidden;
    animation: vv-entre 320ms cubic-bezier(.23,1,.32,1) both; }
  .vv[data-sortie] { animation: vv-sort 200ms cubic-bezier(.23,1,.32,1) both; }
  @keyframes vv-entre { from { opacity: 0; transform: translateY(8px) scale(.98); } }
  @keyframes vv-sort { to { opacity: 0; transform: translateY(-6px) scale(.98); } }
  .vv-haut { display: flex; gap: 12px; align-items: flex-start; }
  .vv-robot { flex: 0 0 44px; width: 44px; height: 44px; }
  .vv-robot .vv-tete { width: 44px; height: 44px; display: block; overflow: visible; }
  .vv-robot.is-saut { animation: vv-saut 420ms cubic-bezier(.23,1,.32,1); }
  @keyframes vv-saut { 40% { transform: translateY(-6px) rotate(-4deg); } }
  .vv-yeux { transform-box: fill-box; transform-origin: center; animation: vv-cligne 4.2s 1.2s infinite; }
  @keyframes vv-cligne { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(.15); } }
  .vv-joie { opacity: 0; } .vv[data-vv-pas="relier"] .vv-joie { opacity: 1; } .vv[data-vv-pas="relier"] .vv-yeux { opacity: 0; }
  .vv-bulle { flex: 1; min-width: 0; position: relative; padding: 10px 12px; border-radius: 4px 16px 16px 16px; background: var(--n-carte-2); }
  .vv-bulle h2 { margin: 0; font-size: 15px; line-height: 20px; font-weight: 700; letter-spacing: -.01em; }
  .vv-bulle p { margin: 4px 0 0; font-size: 13px; line-height: 18px; color: var(--n-encre-2); }
  .vv-texte { animation: vv-texte 260ms cubic-bezier(.23,1,.32,1) both; }
  @keyframes vv-texte { from { opacity: 0; transform: translateX(8px); } }
  .vv-scene { height: 104px; margin: 14px 0 4px; display: flex; align-items: center; justify-content: center; }
  .vv-in { animation: vv-in 360ms cubic-bezier(.23,1,.32,1) both; animation-delay: calc(var(--i, 0) * 70ms + 80ms); }
  @keyframes vv-in { from { opacity: 0; transform: translateY(8px) scale(.96); } }
  .vv-pop { animation: vv-pop 300ms cubic-bezier(.23,1,.32,1) both; animation-delay: calc(var(--i, 0) * 160ms + 380ms); }
  @keyframes vv-pop { from { opacity: 0; transform: scale(.6); } }
  .vv-logo { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--n-carte-2); color: var(--n-encre); padding: 7px; box-sizing: border-box; }
  .vv-logo svg { width: 100%; height: 100%; display: block; }
  .vv-logo.petit { width: 26px; height: 26px; padding: 6px; flex-shrink: 0; }
  .vv-capte { display: flex; align-items: center; gap: 10px; width: 100%; }
  .vv-col { display: flex; flex-direction: column; gap: 4px; }
  .vv-voies { flex: 1; display: flex; flex-direction: column; gap: 4px; }
  .vv-voie { position: relative; height: 30px; display: flex; align-items: center; }
  .vv-voie::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; border-top: 1.5px dashed var(--n-trait, #2c2f35); }
  .vv-grain { position: relative; width: 8px; height: 8px; border-radius: 50%; background: var(--n-encre); opacity: 0;
    animation: vv-grain 1.6s cubic-bezier(.77,0,.175,1) 3 both; animation-delay: calc(var(--i) * 260ms + 520ms); }
  @keyframes vv-grain { 0% { opacity: 0; transform: translateX(0); } 15% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; transform: translateX(var(--vv-voie, 150px)); } }
  .vv-vrm { width: 40px; height: 40px; border-radius: 11px; }
  .vv-onglets { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .vv-onglet { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; border-radius: 14px; background: var(--n-carte-2); font-size: 14px; font-weight: 600; }
  .vv-onglet span { flex: 1; }
  .vv-onglet.is-eteint { opacity: .45; }
  .vv-onglet.is-eteint.vv-in { animation-name: vv-in-eteint; }
  @keyframes vv-in-eteint { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: .45; } }
  .vv-ok { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--n-plein); color: var(--n-sur-plein); flex-shrink: 0; }
  .vv-non { width: 22px; text-align: center; color: var(--n-encre-2); }
  .vv-plafonds { display: flex; gap: 10px; width: 100%; }
  .vv-jauge { flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 16px; background: var(--n-carte-2); }
  .vv-n { font-size: 28px; line-height: 32px; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .vv-jauge small { font-size: 12px; color: var(--n-encre-2); }
  .vv-barre { position: relative; height: 6px; margin-top: 8px; border-radius: 3px; background: var(--n-carte); overflow: hidden; }
  .vv-barre i { position: absolute; inset: 0; border-radius: 3px; background: var(--n-encre); transform-origin: left center; transform: scaleX(1);
    animation: vv-remplit 1100ms cubic-bezier(.77,0,.175,1) both; animation-delay: calc(var(--i) * 140ms + 300ms); }
  @keyframes vv-remplit { from { transform: scaleX(0); } }
  .vv-captcha { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .vv-arret { position: relative; width: 56px; height: 56px; border-radius: 50%; background: var(--n-plein); display: flex; align-items: center; justify-content: center; gap: 6px; }
  .vv-arret i { width: 6px; height: 20px; border-radius: 3px; background: var(--n-sur-plein); }
  .vv-onde { position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--n-encre); opacity: 0; animation: vv-onde 1400ms cubic-bezier(.23,1,.32,1) 2 both; animation-delay: 600ms; }
  @keyframes vv-onde { 0% { opacity: .5; transform: scale(1); } 100% { opacity: 0; transform: scale(1.6); } }
  .vv-pause { font-size: 13px; font-weight: 600; color: var(--n-encre-2); }
  .vv-relier { display: flex; flex-direction: column; gap: 2px; width: 100%; }
  .vv-site { display: flex; align-items: center; gap: 8px; min-height: 26px; font-size: 13px; }
  .vv-nom { flex: 1; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vv-geste { color: var(--n-encre-2); font-size: 12px; white-space: nowrap; }
  .vv-site .vv-ok { width: 18px; height: 18px; } .vv-site .vv-ok svg { width: 11px; height: 11px; }
  .vv-scene:has(.vv-relier) { height: 116px; }
  .vv-bas { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
  .vv-points { flex: 1; display: flex; gap: 6px; }
  .vv-points i { width: 6px; height: 6px; border-radius: 50%; background: var(--n-carte-2); transition: transform 200ms cubic-bezier(.23,1,.32,1), background-color 200ms ease; }
  .vv-points i.is-la { background: var(--n-encre); transform: scale(1.25); }
  .vv-passer, .vv-suivant { min-height: 44px; border: 0; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; border-radius: 11px; transition: transform 140ms cubic-bezier(.23,1,.32,1); }
  :root[data-vv-premiere] [data-ac-depuis="pas-su"] { display: none; }
  .vv-passer { padding: 0 12px; background: transparent; color: var(--n-encre-2); }
  .vv-suivant { padding: 0 20px; background: var(--n-carte-2); color: var(--n-encre); }
  .vv-passer:active, .vv-suivant:active { filter: brightness(.93); }
  .vv-revoir { display: block; min-height: 44px; margin: 0 0 4px; padding: 0 4px; border: 0; background: transparent; color: var(--n-encre-2); font: inherit; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  @media (prefers-reduced-motion: reduce) {
    .vv, .vv[data-sortie], .vv-texte, .vv-in, .vv-pop { animation-name: vv-fondu !important; animation-duration: 200ms !important; animation-delay: 0ms !important; }
    .vv-onglet.is-eteint.vv-in { animation-name: vv-fondu-eteint !important; }
    .vv[data-sortie] { animation-name: vv-fondu-sort !important; }
    .vv-grain, .vv-onde, .vv-yeux, .vv-robot.is-saut { animation: none !important; }
    .vv-grain { opacity: 0 !important; }
    .vv-barre i { animation: vv-fondu 200ms ease both !important; }
    .vv-points i { transition: background-color 200ms ease; } .vv-points i.is-la { transform: none; }
    @keyframes vv-fondu { from { opacity: 0; } }
    @keyframes vv-fondu-eteint { from { opacity: 0; } to { opacity: .45; } }
    @keyframes vv-fondu-sort { to { opacity: 0; } }
  }`;

  let racine = null, pas = 0, repere = {};
  // L'état réel des sites (le même que l'Accueil de la fenêtre) : undefined pas encore lu · null pas su · { site: true/false }.
  let sitesEtat;
  const relieDe = (s) => { if (s === 'ebay' || !sitesEtat) return null; return Object.prototype.hasOwnProperty.call(sitesEtat, s) ? sitesEtat[s] : null; };
  function lireSites() {
    if (sitesEtat !== undefined) return;
    sitesEtat = null;
    try {
      if (!G.chrome || !G.chrome.runtime || typeof G.chrome.runtime.sendMessage !== 'function') return;
      G.chrome.runtime.sendMessage({ from: 'cancale-popup', action: 'accueilEtat' }, (r) => {
        void G.chrome.runtime.lastError;
        if (!r || !r.ok || !Array.isArray(r.sites)) return;
        const m = {}; for (const x of r.sites) if (x && x.site) m[x.site] = !!x.compte;
        sitesEtat = m;
        const sc = racine && racine.querySelector('[data-vv-scene="relier"]'); if (sc) sc.innerHTML = scene('relier');
      });
    } catch (_) {}
  }
  const posterCss = () => {
    if (document.getElementById('vv-css')) return;
    const st = document.createElement('style'); st.id = 'vv-css'; st.textContent = CSS; document.head.appendChild(st);
  };
  const ancre = () => document.getElementById('auth');

  function dessiner(premier) {
    if (!racine) return;
    const p = PAS[pas], n = PAS.length, dernier = pas === n - 1;
    racine.setAttribute('data-vv-pas', p);
    racine.setAttribute('data-vv-rang', (pas + 1) + '/' + n);
    racine.innerHTML = `<div class="vv-haut">
        <span class="vv-robot${premier ? '' : ' is-saut'}" data-vv-robot>${ROBOT}</span>
        <div class="vv-bulle" aria-live="polite"><div class="vv-texte"><h2>${esc(T('t' + (pas + 1)))}</h2><p>${esc(T('p' + (pas + 1) + (pas === 0 && !visibleIci('leboncoin') && !visibleIci('vestiaire') ? '_vinted' : '')))}</p></div></div>
      </div>
      <div class="vv-scene" data-vv-scene="${p}">${scene(p)}</div>
      <div class="vv-bas">
        <span class="vv-points" role="img" aria-label="${esc(T('etape', { i: pas + 1, n }))}">${PAS.map((_, i) => `<i class="${i === pas ? 'is-la' : ''}"></i>`).join('')}</span>
        ${dernier ? '' : `<button type="button" class="vv-passer" data-vv-passer>${esc(T('passer'))}</button>`}
        <button type="button" class="vv-suivant" data-vv-suivant>${esc(dernier ? T('compris') : T('suivant'))}</button>
      </div>`;
    // La longueur de la voie (les grains vont jusqu'au logo de VRM), mesurée, jamais devinée.
    const voie = racine.querySelector('.vv-voie');
    if (voie) racine.style.setProperty('--vv-voie', Math.max(40, Math.round(voie.getBoundingClientRect().width - 8)) + 'px');
    racine.querySelector('[data-vv-suivant]').addEventListener('click', suivant);
    const ps = racine.querySelector('[data-vv-passer]'); if (ps) ps.addEventListener('click', () => terminer('passe'));
  }
  function suivant() {
    if (pas >= PAS.length - 1) return terminer('fini');
    pas++;
    repere = Object.assign({}, repere, { pas });
    ecrire(repere);
    dessiner(false);
  }
  function terminer(comment) {
    repere = { fini: Date.now(), comment };
    ecrire(repere);
    const r = racine; racine = null;
    if (!r) return;
    r.setAttribute('data-sortie', '');
    const fin = () => { r.remove(); poserRevoir(); };
    const reduit = G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(fin, reduit ? 200 : 210);
  }
  function monter(depuis) {
    const a = ancre(); if (!a || !a.parentNode) return false;
    posterCss();
    if (racine) racine.remove();
    racine = document.createElement('section');
    racine.className = 'vv';
    racine.setAttribute('data-visite-ext', '');
    racine.setAttribute('aria-label', T('region'));
    a.parentNode.insertBefore(racine, a);
    pas = Math.max(0, Math.min(PAS.length - 1, depuis | 0));
    lireSites();
    dessiner(true);
    const rv = document.querySelector('[data-vv-revoir]'); if (rv) rv.remove();
    return true;
  }
  // « Revoir la visite » : rangé dans « Détails » (visible seulement connectée), jamais un bouton de plus sur la fenêtre.
  function poserRevoir() {
    const d = document.getElementById('details-diag');
    if (!d || d.querySelector('[data-vv-revoir]')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'vv-revoir'; b.setAttribute('data-vv-revoir', ''); b.textContent = T('revoir');
    b.addEventListener('click', () => { repere = { pas: 0, ouvertures: 0, revu: Date.now() }; ecrire(repere); d.open = false; monter(0); try { racine.scrollIntoView({ block: 'nearest' }); } catch (_) {} });
    const sum = d.querySelector('summary');
    if (sum && sum.nextSibling) d.insertBefore(b, sum.nextSibling); else d.appendChild(b);
  }

  // Appelée par popup.js à chaque rendu « connectée ». Une seule visite par fenêtre ouverte.
  let decide = false;
  async function peutEtre() {
    if (decide) { if (!racine) poserRevoir(); return; }
    decide = true;
    const r = await lire();
    if (r === null) return;              // pas su lire son repère ⇒ on se tait (jamais une visite à chaque ouverture)
    repere = r;
    const ouvertures = (r.ouvertures | 0) + 1;
    if (r.fini || ouvertures > OUVERTURES_MAX) { poserRevoir(); return; }
    repere = Object.assign({}, r, { ouvertures });
    await ecrire(repere);
    if (document.body.getAttribute('data-connexion') !== 'connecte') { decide = false; return; }
    // Une première visite n'a pas de « dernière visite » : l'Accueil n'affiche pas « Depuis ta dernière visite · Pas su ».
    if (!r.ouvertures && !r.pas) try { document.documentElement.setAttribute('data-vv-premiere', ''); } catch (_) {}
    monter(r.pas | 0);
  }

  // Déconnectée pendant la visite : elle s'efface sans rien noter (elle reprendra au même pas).
  try {
    new MutationObserver(() => {
      if (racine && document.body.getAttribute('data-connexion') !== 'connecte') { racine.remove(); racine = null; decide = false; }
    }).observe(document.body, { attributes: true, attributeFilter: ['data-connexion'] });
  } catch (_) {}

  G.VRM_VISITE = Object.freeze({ peutEtre, monter, CLE, PAS, MOTS, OUVERTURES_MAX });
})();
