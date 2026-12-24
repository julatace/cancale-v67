// ════════════════════════════════════════════════════════════════════════════
//  COMPTE RESTREINT / SUSPENDU : LE BANDEAU DE LA PAGE (5 déc., 5.553, capacité `compterestreint`)
//
//  Julien (5 déc.) : « l'extension doit être capable de détecter quand un compte est restreint ou totalement banni ».
//  Vinted écrit « ⚠ Compte restreint jusqu'au 09 12 2026 — Ton compte est restreint… » dans un BANDEAU. Aucun champ
//  du profil n'est prouvé pour une restriction : on lit donc ce que LUI voit, la page qu'il a ouverte.
//
//  LECTURE SEULE : aucun clic, aucune frappe, aucune requête, rien d'écrit dans la page. Seuls les éléments d'alerte /
//  de bandeau (role="alert" ou "status", data-testid ou classe « banner » / « alert » / « notification ») sont lus,
//  jamais une conversation ni une annonce. Le texte part au fond, qui juge (la règle <compte-restreint-regle>) et le
//  rattache au compte CONNECTÉ dans l'onglet. Sur SA page de profil (`/member/{uid}`), une page rendue SANS bandeau
//  est dite aussi : c'est la seule lecture qui puisse LEVER une restriction (après sa date).
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.top !== window) return;
  if (window.__vrmRestriction) return; window.__vrmRestriction = true;
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;
  const SEL = '[role="alert"],[role="status"],[data-testid*="banner" i],[data-testid*="alert" i],[data-testid*="notification" i],[class*="banner" i],[class*="Banner"]';
  const HORS = '[data-testid*="conversation" i],[data-testid*="message" i],[data-testid*="item-description" i],[class*="conversation" i],[data-vrm-dp],[data-vrm]';
  // Le même repère que la règle (src/compteRestreint.js) : un MOT de compte, pour ne pas envoyer chaque alerte au fond.
  const MOT = /(compte|account|cuenta|konto)/i;
  const membre = () => { const m = /^\/member\/(\d{1,20})(?:[-/]|$)/.exec(location.pathname); return m ? m[1] : ''; };
  // (24 déc.) La langue que la page déclare : le fond ne conclut rien d'une page qu'il ne sait pas lire (crLangueLue).
  const langue = () => { try { return String(document.documentElement.getAttribute('lang') || '').slice(0, 12); } catch (_) { return ''; } };
  const envoyer = (m) => { if (!vivant()) return; try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-restriction', action: 'vu', membre: membre(), langue: langue() }, m), () => { void chrome.runtime.lastError; }); } catch (_) {} };
  function bandeaux() {
    const out = [];
    for (const el of document.querySelectorAll(SEL)) {
      if (el.closest(HORS)) continue;
      const t = String(el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length < 8 || t.length > 900 || !MOT.test(t)) continue;
      if (out.some((x) => x.includes(t))) continue;
      out.push(t);
    }
    return out;
  }
  let dits = new Set(), cheminDit = '', minuteur = 0;
  function lire() {
    minuteur = 0;
    if (!vivant()) return;
    const bs = bandeaux();
    for (const t of bs) if (!dits.has(t)) { dits.add(t); envoyer({ texte: t }); }
    // SA page de profil, rendue (des annonces ou le titre du profil), sans aucun bandeau de compte : dit une fois par page.
    const m = membre();
    if (m && !bs.length && cheminDit !== location.pathname && document.readyState === 'complete' && document.querySelector('a[href*="/items/"], h1, [data-testid*="profile" i]')) {
      cheminDit = location.pathname; envoyer({ texte: '' });
    }
  }
  const plusTard = (ms) => { if (!minuteur) minuteur = setTimeout(lire, ms); };
  // Vinted est une application d'une page : le chemin change sans recharger (une nouvelle page = tout redire).
  let chemin = location.pathname;
  const obs = new MutationObserver(() => {
    if (!vivant()) { try { obs.disconnect(); } catch (_) {} return; }
    if (location.pathname !== chemin) { chemin = location.pathname; dits = new Set(); cheminDit = ''; }
    plusTard(2500);
  });
  try { obs.observe(document.documentElement, { childList: true, subtree: true }); } catch (_) {}
  plusTard(4000);
})();
