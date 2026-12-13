// ════════════════════════════════════════════════════════════════════════════
//  LE N° VRM SUR LES PAGES VESTIAIRE COLLECTIVE (5.610.0, 11 déc., `vcnumpage`)
//
//  Julien (11 déc.) : « Vestiaire doit être traité comme Vinted » — ses ventes et ses annonces portent leur N° de
//  rangement, avec la plaque N° comme sur Vinted (vinted-infos.js, vrm-dressing.js), dans l'app ET sur les pages.
//  · Chaque article de la page (un lien `…-{identifiant}.shtml`) : la plaque « N° 124 » (et « mini 80 € » si SON prix
//    mini est posé), en haut à gauche de sa vignette ; la page d'UN article (l'adresse porte l'identifiant) : la plaque
//    en bas à gauche de l'écran.
//  · Le fond ne rend que les articles du compte Vestiaire DE CET ONGLET (`infosVcPage`) : un article d'un autre vendeur
//    n'a jamais de plaque. L'IDENTITÉ est l'identifiant du produit (le lien), jamais un titre.
//  LECTURE SEULE : rien n'est cliqué, rien n'est envoyé à Vestiaire, rien n'est écrit. Pas su ⇒ aucune plaque.
//  Plaques dans une ombre FERMÉE (la page ne les lit ni ne les restyle) ; retirées si l'extension s'arrête.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.top !== window) return;
  if (window.__vrmVcInfos) return; window.__vrmVcInfos = true;
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;
  const U = globalThis.VRM_UI; if (!U) return;
  const T = U.T;
  const RE_ID = /-(\d{5,12})\.shtml(?:[?#]|$)/;
  const idDe = (href) => { const m = RE_ID.exec(String(href || '')); return m ? m[1] : ''; };
  const euros = (c) => (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €';
  const connus = new Map();   // id ⇒ { num, miniC } | null (demandé, rien à dire)
  let enVol = false, prevu = null;
  const demander = (ids) => new Promise((res) => { try { chrome.runtime.sendMessage({ from: 'cancale-vc', action: 'vcInfos', ids }, (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); } });
  function plaque(info, fixe) {
    const hote = document.createElement('span');
    hote.setAttribute('data-vrm-vcn', info.num);
    hote.style.cssText = fixe
      ? 'position:fixed;left:16px;bottom:16px;z-index:2147483640;pointer-events:none'
      : 'position:absolute;top:6px;left:6px;z-index:5;pointer-events:none';
    const ombre = hote.attachShadow({ mode: 'closed' });
    const mini = Number.isInteger(info.miniC) && info.miniC > 0 ? T('vcn_mini', { p: euros(info.miniC) }) : '';
    ombre.innerHTML = '<style>:host{all:initial}.p{display:inline-flex;align-items:center;gap:6px;font:700 13px/1 -apple-system,Inter,system-ui,sans-serif;padding:6px 8px;border-radius:8px;background:#111114;color:#fff;letter-spacing:.02em;box-shadow:0 1px 3px rgb(0 0 0/.25)}small{font-weight:500;opacity:.8}.m{font-weight:500;opacity:.85}</style>';
    const p = document.createElement('span'); p.className = 'p'; p.setAttribute('role', 'note'); p.setAttribute('aria-label', T('vcn_num') + ' ' + info.num + (mini ? ' · ' + mini : ''));
    const s = document.createElement('small'); s.textContent = 'N°';
    p.append(s, document.createTextNode(String(info.num)));
    if (mini) { const m = document.createElement('span'); m.className = 'm'; m.textContent = '· ' + mini; p.append(m); }
    ombre.appendChild(p);
    return hote;
  }
  // La vignette d'un lien : l'ancêtre le plus haut qui ne contient que CET article (comme vrm-dressing.js).
  function cellules() {
    const vus = new Map();
    for (const a of document.querySelectorAll('a[href*=".shtml"]')) {
      const id = idDe(a.getAttribute('href')); if (!id || vus.has(id)) continue;
      if (!a.querySelector('img') && !(a.parentElement && a.parentElement.querySelector('img'))) continue;   // une vignette (photo), pas un lien de texte
      let el = a;
      while (el.parentElement && el.parentElement !== document.body) {
        const ids = new Set([...el.parentElement.querySelectorAll('a[href*=".shtml"]')].map((x) => idDe(x.getAttribute('href'))).filter(Boolean));
        if (ids.size > 1) break;
        el = el.parentElement;
      }
      vus.set(id, el);
    }
    return vus;
  }
  const idPage = () => idDe(location.pathname);
  function poser() {
    if (!vivant()) { for (const x of document.querySelectorAll('[data-vrm-vcn]')) x.remove(); return; }
    for (const [id, el] of cellules()) {
      const info = connus.get(id); if (!info) continue;
      if (el.querySelector(':scope > [data-vrm-vcn]')) continue;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(plaque(info, false));
    }
    const ip = idPage(), info = ip ? connus.get(ip) : null;
    const fixe = document.querySelector('[data-vrm-vcn-page]');
    if (info && !fixe) { const h = plaque(info, true); h.setAttribute('data-vrm-vcn-page', ip); (document.body || document.documentElement).appendChild(h); }
    else if (!info && fixe) fixe.remove();
  }
  async function passer() {
    prevu = null;
    if (enVol || !vivant()) return;
    const ids = [...new Set([idPage(), ...cellules().keys()].filter(Boolean))].filter((id) => !connus.has(id)).slice(0, 120);
    if (ids.length) {
      enVol = true;
      const r = await demander(ids);
      enVol = false;
      if (!r || r.ok !== true) { poser(); return; }   // pas su : rien de neuf, on redemandera au prochain changement
      const infos = r.infos && typeof r.infos === 'object' ? r.infos : {};
      for (const id of ids) { const e = infos[id]; connus.set(id, e && /^[A-Z]?\d{1,7}$/i.test(String(e.num || '')) ? { num: String(e.num), miniC: Number.isInteger(e.miniC) ? e.miniC : null } : null); }
    }
    poser();
  }
  const bientot = () => { if (!prevu) prevu = setTimeout(passer, 1200); };
  try { new MutationObserver(bientot).observe(document.documentElement, { childList: true, subtree: true }); } catch (_) {}
  addEventListener('popstate', bientot);
  bientot();
})();
