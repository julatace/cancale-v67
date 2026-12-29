// vinted-infos.js — CE QUE VRM SAIT, AU BON ENDROIT SUR VINTED (11 nov., lot AA, 5.339).
//
// Propositions 40 et 41, validées par Julien (« fais tout », 9 nov.) :
//  1. Sur SES annonces (son dressing, la page d'une de ses annonces) : une ligne
//     discrète « N°124 · acheté 60 € · en ligne depuis 23 j ».
//  2. Sur la page d'une annonce d'un AUTRE vendeur : un encart replié « VRM » —
//     la calculette d'achat (la règle de l'app, `calculer` → `cascadeVente`) et
//     « peut-être N paires proches en ligne chez toi » (`pairesDuModele`, lot F).
//  3. (14 nov., 5.376, lot messages-achats-plus) Dans le même encart, sans rien ouvrir :
//     « Dans ta liste de recherche » (sa liste rangée chez VRM, comparée à l'annonce
//     DÉJÀ ouverte par `correspondances` — marque, modèle saisi, taille, prix ≤ max :
//     un SIGNAL, jamais une identité) et « Déjà achetée le … » (ses achats de CETTE
//     annonce, par son identifiant exact, `achatsDeLAnnonce`). Aucune requête Vinted.
//
// LECTURE SEULE : rien n'est envoyé à Vinted, rien n'est cliqué, rien n'est
// écrit. Aucune requête Vinted : la page est lue telle qu'elle est affichée, le
// reste vient de la base VRM par le fond (`infosVintedPage`, `stockPourModele`).
// L'IDENTITÉ d'une annonce est son identifiant Vinted (le lien /items/{id}) —
// jamais un titre. Le fond ne rend que les annonces du compte CONNECTÉ dans
// l'onglet. Pas su ⇒ le champ n'est pas écrit (jamais 0, jamais deviné).
// Les règles viennent de vrm-regles-achat.js (copie refabriquée par
// scripts/regles-achat-extension.cjs) : aucune formule ici.
// Tout est dans une ombre FERMÉE (la page ne lit ni ne restyle rien), classes à
// part : la page de Vinted n'est pas touchée.

(() => {
  if (window.__vrmInfosLoaded) return;
  window.__vrmInfosLoaded = true;
  const R = globalThis.__vrmReglesAchat || null;
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  // 5.361 (revue, 110-115 — famille « minuteries et écouteurs orphelins ») :
  // une minuterie permanente de la page s'ARRÊTE quand l'extension a été mise à
  // jour ou retirée (`chrome.runtime.id` disparu) — sinon elle tournait pour
  // rien jusqu'à la fermeture de l'onglet, à côté de la nouvelle copie.
  const extVivante = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const minuterieVivante = (fn, ms) => { const id = setInterval(() => { if (!extVivante()) { clearInterval(id); return; } try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} }, ms); return id; };

  const demander = (msg) => new Promise((res) => {
    if (!vivant()) return res(null);
    try { chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vinfos' }, msg), (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); }
  });

  // ── LE THÈME DE LA PAGE (clair ou sombre, selon ce que Vinted peint) ──────
  const sombre = () => {
    const lum = (el) => { if (!el) return null; const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(getComputedStyle(el).backgroundColor || ''); if (!m || (m[4] != null && Number(m[4]) < 0.5)) return null; return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255; };
    const l = lum(document.body); const l2 = l == null ? lum(document.documentElement) : l;
    if (l2 != null) return l2 < 0.4;
    try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (_) { return false; }
  };
  // 5.406 : la feuille COMMUNE (vrm-ui.js : jetons `--vu-*`, étiquette N° en kraft, contrôle
  // segmenté, porcelaine) — plus de couleurs propres à ce fichier. Le thème suit la PAGE (`data-theme`
  // posé sur l'hôte : ce que Vinted peint), jamais l'inverse.
  const STYLE = () => `
    :host{all:initial;display:block}
    *{box-sizing:border-box;margin:0;font-family:var(--vu-police)}
    .ligne{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;font-size:12px;line-height:1.35;font-weight:600;color:var(--vu-muet);padding:4px 2px 2px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
    .ligne .vu-n{height:20px;padding:2px 7px 0 12px;font-size:12.5px;line-height:16px}
    .ligne .vu-n::before{left:4px}
    .ligne b{color:var(--vu-encre);font-weight:700}
    .ligne .q{color:var(--vu-muet);font-weight:500;font-style:italic}
    .encart{margin:10px 0;max-width:420px;background:var(--vu-plaque);color:var(--vu-encre);border-radius:18px;box-shadow:var(--vu-ombre);border:1px solid var(--vu-filet)}
    .tete{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:0 14px;cursor:pointer;font:600 14px/1.2 var(--vu-police);color:inherit}
    .tete:focus-visible{box-shadow:var(--vu-anneau);border-radius:18px}
    .logo{flex:none;display:inline-grid;place-items:center;height:24px;padding:0 7px;border-radius:7px;background-color:var(--vu-coque-uni);background-image:var(--vu-coque);color:#fff;font:800 11px/1 var(--vu-police);letter-spacing:.04em}
    .tete .sous{color:var(--vu-muet);font-weight:500;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .chev{width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);opacity:.6;transition:transform .2s}
    .tete[aria-expanded="true"] .chev{transform:rotate(45deg)}
    .corps{padding:0 14px 14px}
    .corps[hidden]{display:none}
    .grille{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    label{display:block;font:600 12px/1.3 var(--vu-police);color:var(--vu-muet)}
    input{all:unset;box-sizing:border-box;display:block;width:100%;min-height:44px;margin-top:4px;padding:0 12px;border-radius:12px;background:var(--vu-plaque-2);color:inherit;font:600 16px/44px var(--vu-police);font-variant-numeric:tabular-nums;box-shadow:inset 0 0 0 1px var(--vu-filet)}
    input:focus-visible{box-shadow:var(--vu-anneau)}
    .sites{display:flex;gap:2px;margin:10px 0;padding:3px;border-radius:14px;background:var(--vu-socle)}
    .site{all:unset;box-sizing:border-box;flex:1;min-height:44px;text-align:center;border-radius:11px;cursor:pointer;font:600 13px/44px var(--vu-police);color:var(--vu-muet)}
    .site[aria-checked="true"]{background:var(--vu-plaque);color:var(--vu-encre);box-shadow:0 1px 2px rgb(0 0 0/.16),0 3px 8px -4px rgb(0 0 0/.3)}
    .site:focus-visible{box-shadow:var(--vu-anneau)}
    .res{margin-top:10px;padding:12px;border-radius:14px;background:var(--vu-plaque-2)}
    .res .t{font:600 12px/1.3 var(--vu-police);color:var(--vu-muet)}
    .res .m{font:800 28px/1.15 var(--vu-police);font-variant-numeric:tabular-nums;margin-top:2px}
    .res .m .b{font-size:15px;font-weight:600;color:var(--vu-muet)}
    .petit{font:500 12px/1.4 var(--vu-police);color:var(--vu-muet);margin-top:6px}
    .stock{margin-top:12px;font:600 13px/1.4 var(--vu-police)}
    .stock ul{list-style:none;padding:0;margin:4px 0 0}
    .stock li{font:500 12px/1.4 var(--vu-police);color:var(--vu-muet);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .signaux{display:flex;flex-direction:column;gap:6px;margin:0 0 10px}
    .signal{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:14px;background:var(--vu-plaque-2);font:600 13px/1.35 var(--vu-police)}
    .signal .pt{flex:none;width:8px;height:8px;border-radius:50%;margin-top:5px;background:var(--vu-ambre-point)}
    .signal .pt.n{background:var(--vu-muet)}
    .signal small{display:block;font-weight:500;color:var(--vu-muet);margin-top:2px}
    .tete .pt{flex:none;width:8px;height:8px;border-radius:50%;background:var(--vu-ambre-point)}
    @media (prefers-reduced-motion: reduce){.chev{transition:none}}
  `;
  // 29 déc. (revue ext-panneau) : hors français, les textes de l'encart et de la ligne dans la langue du navigateur (VRM_UI.T,
  //   clés `vi29_*`) ; en français, le texte d'origine tel quel (le mot de SON métier, VRM_MOTS, compris).
  const UI6 = globalThis.VRM_UI, FR6 = !UI6 || typeof UI6.langue !== 'function' || UI6.langue() === 'fr';
  const TI = (k, fr, v) => (FR6 ? fr : UI6.T(k, v));
  const LOC6 = FR6 ? 'fr-FR' : ({ en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' })[UI6.langue()] || 'fr-FR';
  const ombre = (hote) => { hote.setAttribute('data-theme', sombre() ? 'sombre' : 'clair'); const sr = hote.attachShadow({ mode: 'closed' }); if (globalThis.VRM_UI) globalThis.VRM_UI.monter(sr); const st = document.createElement('style'); st.textContent = STYLE(); sr.appendChild(st); return sr; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ── LES FORMES ──────────────────────────────────────────────────────────
  const euros = (n) => { const c = Math.round(n * 100) / 100; return (Number.isInteger(c) ? String(c) : c.toFixed(2).replace('.', ',')) + ' €'; };
  const idDe = (a) => { const m = /\/items\/(\d{4,15})(?:[-/?#]|$)/.exec(a.getAttribute('href') || ''); return m ? m[1] : ''; };
  const articleIci = () => { const m = /^\/items\/(\d{4,15})(?:[-/]|$)/.exec(location.pathname); return m && !/^\/items\/\d+\/edit/.test(location.pathname) ? m[1] : ''; };
  const surDressing = () => /^\/member\/\d+/.test(location.pathname);
  // Les morceaux de la ligne, chacun SEULEMENT s'il est su.
  function morceauxLigne(info, maintenant = Date.now()) {
    const p = [];
    if (info && info.numero) p.push({ cle: 'num', texte: 'N°' + info.numero, fort: true });
    let achat = null;
    if (R && info && (info.buyPrice != null || info.buyNum != null)) {
      const num = info.numero && !info.ecrit ? String(info.numero) : '';
      achat = R.prixAchatDe({ numero: num, buyPrice: info.buyPrice }, num && info.buyNum != null ? { [num]: info.buyNum } : {});
    }
    if (achat != null) p.push({ cle: 'achat', texte: TI('vi29_achete', 'acheté ' + euros(achat), { e: euros(achat) }), valeur: achat });
    else if (info && info.numero) p.push({ cle: 'achat', texte: TI('vi29_prix_achat', 'prix d’achat ?'), discret: true });
    const d = info && Number(info.depuis);
    if (d && isFinite(d) && d <= maintenant) { const j = Math.floor((maintenant - d) / 86400000); p.push({ cle: 'jours', texte: j < 1 ? TI('vi29_depuis_auj', 'en ligne depuis aujourd’hui') : TI('rv29_en_ligne_j', `en ligne depuis ${j} j`, { n: j }), valeur: j }); }
    return p;
  }
  function hoteLigne(id, info) {
    const p = morceauxLigne(info);
    if (!p.some((x) => x.cle === 'num' || x.cle === 'jours')) return null;
    const h = document.createElement('div');
    h.setAttribute('data-vrm-infos-pour', id);
    h.setAttribute('data-vrm-infos-num', info.numero || '');
    const a = p.find((x) => x.cle === 'achat' && x.valeur != null); h.setAttribute('data-vrm-infos-achat', a ? String(a.valeur) : '');
    const j = p.find((x) => x.cle === 'jours'); h.setAttribute('data-vrm-infos-jours', j ? String(j.valeur) : '');
    h.setAttribute('data-vrm-infos-texte', p.map((x) => x.texte).join(' · '));
    h.style.setProperty('display', 'block', 'important'); h.style.setProperty('position', 'static', 'important');
    const sr = ombre(h), l = el('span', 'ligne');
    l.setAttribute('title', TI('vi29_titre', 'VRM — visible par toi seul'));
    // 5.406 : le N° en étiquette KRAFT (la signature de VRM), le reste en texte.
    p.forEach((x, i) => {
      if (i) l.appendChild(el('span', '', '·'));
      if (x.cle === 'num') { const n = el('span', 'vu-n'); n.append(el('small', '', 'N°'), document.createTextNode(String(info.numero))); l.appendChild(n); return; }
      l.appendChild(el(x.fort ? 'b' : 'span', x.discret ? 'q' : '', x.texte));
    });
    sr.appendChild(l);
    return h;
  }
  // La cellule de la grille : le plus haut parent qui ne contient AUCUN lien vers
  // une autre annonce (jamais la grille entière, jamais la page).
  // (27 déc., audit panneau) Une remontée par lien, UNE fois par passage : chaque ancêtre porte l'annonce qu'il contient, ou MELE
  // (deux annonces). Avant, la grille entière était relue pour CHAQUE lien (600 annonces ⇒ plus d'une seconde figée, toutes les 1,2 s).
  const MELE = '*';
  function ancetresDesLiens(liens) {
    const m = new Map();
    for (const a of liens) {
      const id = idDe(a); if (!id) continue;
      for (let p = a.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const v = m.get(p);
        if (v === MELE || v === id) break;   // ses parents ont déjà reçu cette annonce (ou mieux)
        m.set(p, v === undefined ? id : MELE);
      }
    }
    return m;
  }
  function celluleDe(a, ancetres) {
    let c = a;
    for (let i = 0; i < 8; i++) {
      const p = c.parentElement;
      if (!p || p === document.body || p === document.documentElement || ancetres.get(p) === MELE) break;
      c = p;
    }
    return c;
  }
  // Le N° écrit une seule fois : la pastille posée par vinted-capture.js sur la
  // même carte se tait quand la ligne le dit (§7).
  const taireLaPastille = (zone) => { for (const e of zone.querySelectorAll('[data-vrm-num-pour],[data-vrm-num-page]')) e.style.setProperty('display', 'none', 'important'); };

  // ── 1. LA LIGNE SOUS SES ANNONCES ───────────────────────────────────────
  let chemin = location.pathname, connus = {}, demandes = new Set(), enVol = false, generation = 0, achatIci = false, membresVus = '';
  let rechercheIci = [], acheteIci = null;   // (5.376) sa liste de recherche · ses achats de cette annonce (null = pas su)
  const remettre = () => {
    chemin = location.pathname; generation++; connus = {}; demandes = new Set(); enVol = false; achatIci = false; membresVus = ''; stockLu = null; rechercheIci = []; acheteIci = null;
    document.querySelectorAll('[data-vrm-infos-pour],[data-vrm-achat]').forEach((e) => e.remove());
  };
  // (29 déc., revue vitesse) Un refus du fond (base VRM en panne, quota, session) n'est plus redemandé toutes les 1,2 s : 5 s, 30 s,
  //    puis 2 min entre deux essais (remis à zéro dès une réponse). Avant, chaque onglet entretenait lui-même la saturation.
  let echecs = 0, pasAvant = 0;
  const ATTENTES_ECHEC = [5000, 30000, 120000];
  async function demanderInfos() {
    if (chemin !== location.pathname) remettre();
    if (enVol || !vivant()) return;
    if (Date.now() < pasAvant) return;
    const ici = articleIci();
    if (!surDressing() && !ici) return;
    const items = [];
    for (const a of document.querySelectorAll('a[href*="/items/"]')) { const id = idDe(a); if (id && !demandes.has(id)) { demandes.add(id); items.push(id); } }
    if (ici && !demandes.has(ici)) { demandes.add(ici); items.push(ici); }
    const membres = ici ? [...new Set([...document.querySelectorAll('a[href*="/member/"]')].map((a) => (/\/member\/(\d{1,15})(?:[-/?#]|$)/.exec(a.getAttribute('href') || '') || [])[1]).filter(Boolean))].sort() : [];
    const mv = membres.join(',');
    const reDemander = ici && !connus[ici] && !achatIci && mv !== membresVus;
    if (!items.length && !reDemander) return;
    if (reDemander && !items.includes(ici)) items.push(ici);
    enVol = true; membresVus = mv;
    const g = generation;
    const r = await demander({ action: 'infos', items, membres });
    if (g !== generation) return;
    enVol = false;
    if (!r || !r.ok) { items.forEach((x) => demandes.delete(x)); membresVus = ''; pasAvant = Date.now() + ATTENTES_ECHEC[Math.min(echecs, ATTENTES_ECHEC.length - 1)]; echecs++; return; }
    echecs = 0; pasAvant = 0;
    if (r.portee !== 'compte') return;
    Object.assign(connus, r.infos || {});
    if (ici && r.achat === true && !connus[ici]) {
      achatIci = true;
      rechercheIci = Array.isArray(r.recherche) ? r.recherche : [];
      acheteIci = Array.isArray(r.achete) ? r.achete : null;
    }
  }
  function poserLignesInfos() {
    if (chemin !== location.pathname) return;
    const ici = articleIci();
    if (surDressing()) {
      const liens = [...document.querySelectorAll('a[href*="/items/"]')], ancetres = ancetresDesLiens(liens);
      for (const a of liens) {
        const id = idDe(a), info = id && connus[id];
        if (!info) continue;
        const c = celluleDe(a, ancetres);
        if (c.querySelector('[data-vrm-infos-pour="' + id + '"]') || (c.nextElementSibling && c.nextElementSibling.getAttribute('data-vrm-infos-pour') === id)) { if (info.numero) taireLaPastille(c); continue; }
        const h = hoteLigne(id, info); if (!h) continue;
        if (c.tagName === 'A') c.insertAdjacentElement('afterend', h); else c.appendChild(h);
        if (info.numero) taireLaPastille(c);
      }
    } else if (ici && connus[ici]) {
      const h1 = document.querySelector('h1');
      if (!h1 || document.querySelector('[data-vrm-infos-pour="' + ici + '"]')) { if (h1 && connus[ici].numero) taireLaPastille(h1); return; }
      const h = hoteLigne(ici, connus[ici]); if (!h) return;
      h1.insertAdjacentElement('afterend', h);
      if (connus[ici].numero) taireLaPastille(h1);
    }
  }

  // ── 2. L'ENCART D'ACHAT, SUR L'ANNONCE D'UN AUTRE VENDEUR ───────────────
  const texteDe = (s) => { const e = document.querySelector(s); if (!e) return ''; return String((e.tagName === 'META' ? e.getAttribute('content') : e.textContent) || '').replace(/\s+/g, ' ').trim(); };
  function lireAnnonce() {
    const h1 = document.querySelector('h1');
    const titre = (h1 ? String(h1.textContent || '').replace(/\s+/g, ' ').trim() : '') || texteDe('meta[property="og:title"]');
    const marque = texteDe('[itemprop="brand"] [itemprop="name"]') || texteDe('[itemprop="brand"]') || texteDe('[data-testid="item-attributes-brand"] [itemprop="name"]') || texteDe('[data-testid*="brand"] a') || '';
    const taille = texteDe('[itemprop="size"]') || texteDe('[data-testid="item-attributes-size"] [itemprop="size"]') || '';
    const brutPrix = texteDe('[data-testid="item-price"]') || texteDe('meta[property="product:price:amount"]') || texteDe('[itemprop="price"]');
    const m = /(\d{1,6})(?:[.,](\d{1,2}))?/.exec(String(brutPrix || '').replace(/\s/g, ''));
    const prix = m ? m[1] + (m[2] ? ',' + m[2].padEnd(2, '0') : '') : '';
    return { titre: titre.slice(0, 200), marque: marque.slice(0, 60), taille: taille.slice(0, 20), prix };
  }
  // (5.376) Les deux signaux de l'encart : les règles de l'app, recopiées (vrm-regles-achat.js).
  //   achete : ses achats de CETTE annonce (identifiant exact) · null = pas su (jamais publié) ;
  //   dansListe : les lignes de SA liste de recherche qui correspondent à l'annonce affichée.
  function signauxAchat(annonce, id) {
    const achete = acheteIci == null ? null : R.achatsDeLAnnonce({ ids: { [id]: acheteIci } }, id);
    const dansListe = R.correspondances(rechercheIci, annonce, { marqueDe: R.extractBrand });
    return { achete, dansListe };
  }
  let stockLu = null;   // undefined en cours · null pas encore · { ok, stock } lu
  function poserEncartAchat() {
    const ici = articleIci();
    if (!ici || !achatIci || !R || document.querySelector('[data-vrm-achat]')) return;
    const h1 = document.querySelector('h1');
    const hote = document.createElement('div');
    hote.setAttribute('data-vrm-achat', ici);
    hote.style.setProperty('display', 'block', 'important');
    if (h1) h1.insertAdjacentElement('afterend', hote);
    else { hote.style.cssText = 'position:fixed!important;left:16px;top:76px;z-index:2147483000;width:min(420px,calc(100vw - 32px))'; document.body.appendChild(hote); }
    const sr = ombre(hote);
    const boite = el('div', 'encart');
    const tete = el('button', 'tete'); tete.type = 'button'; tete.setAttribute('aria-expanded', 'false');
    const a = lireAnnonce();
    // (5.376) Les deux signaux, lus AVANT d'ouvrir : l'identifiant exact pour « déjà achetée »,
    // les critères structurés pour « dans ta liste ». Rien n'est écrit, rien n'est bloqué.
    const { achete, dansListe } = signauxAchat(a, ici);
    hote.setAttribute('data-vrm-deja-achete', achete == null ? 'pas-su' : String(achete.length));
    hote.setAttribute('data-vrm-recherche', String(dansListe.length));
    const dateCourte = (d) => { const t = Date.parse(String(d || '') + 'T12:00:00'); return Number.isFinite(t) ? new Date(t).toLocaleDateString(LOC6, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
    const sousTete = achete && achete.length ? (achete.length > 1 ? TI('vi29_deja_n', `Annonce déjà achetée ${achete.length} fois`, { n: achete.length }) : dateCourte(achete[0].d) ? TI('vi29_deja_le', `Annonce déjà achetée le ${dateCourte(achete[0].d)}`, { d: dateCourte(achete[0].d) }) : TI('vi29_deja', 'Annonce déjà achetée'))
      : dansListe.length ? TI('vi29_liste', 'Dans ta liste de recherche') : TI('vi29_calc', 'Calculette et ton stock');
    if ((achete && achete.length) || dansListe.length) tete.appendChild(el('span', 'pt'));
    tete.append(el('span', 'logo', 'VRM'), el('span', 'sous', sousTete), el('span', 'chev'));
    const corps = el('div', 'corps'); corps.hidden = true;
    boite.append(tete, corps); sr.appendChild(boite);
    const signaux = el('div', 'signaux');
    if (achete && achete.length) {
      const s = el('div', 'signal'); s.setAttribute('data-vrm-signal', 'deja-achete');
      const t = el('div', '', achete.length > 1 ? TI('vi29_tu_deja_n', `Tu as déjà acheté cette annonce ${achete.length} fois`, { n: achete.length }) : TI('vi29_tu_deja', 'Tu as déjà acheté cette annonce'));
      t.appendChild(el('small', '', achete.map((x) => dateCourte(x.d)).filter(Boolean).join(' · ') + (achete.some((x) => x.d) ? ' · ' : '') + TI('vi29_meme_id', 'même identifiant Vinted')));
      s.append(el('span', 'pt'), t); signaux.appendChild(s);
    }
    for (const x of dansListe.slice(0, 3)) {
      const s = el('div', 'signal'); s.setAttribute('data-vrm-signal', 'recherche');
      const t = el('div', '', TI('vi29_liste', 'Dans ta liste de recherche')); t.appendChild(el('small', '', R.resumeRecherche(x)));
      s.append(el('span', 'pt n'), t); signaux.appendChild(s);
    }
    hote.setAttribute('data-vrm-achat-prix-lu', a.prix || '');
    // La calculette : la règle de l'app (`calculer`), les deux prix tapés par lui.
    const champ = (id, lib, val, ph) => { const l = el('label', '', lib); const i = el('input'); i.id = id; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.value = val; i.placeholder = ph; l.appendChild(i); return [l, i]; };
    const [lA, iA] = champ('vrm-achat', TI('vi29_lab_achat', 'Je l’achète'), a.prix || '', '60');
    const [lR, iR] = champ('vrm-revente', TI('vi29_lab_revente', 'Je la revends'), '', '120');
    const grille = el('div', 'grille'); grille.append(lA, lR);
    let site = 'vinted';
    const sites = el('div', 'sites'); sites.setAttribute('role', 'radiogroup'); sites.setAttribute('aria-label', TI('vi29_plateforme', 'Sur quelle plateforme ?'));
    for (const s of R.SITES_CALCULETTE) {
      const b = el('button', 'site', s.nom); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-site', s.cle); b.setAttribute('aria-checked', String(s.cle === site));
      b.addEventListener('click', () => { site = s.cle; for (const x of sites.children) x.setAttribute('aria-checked', String(x.getAttribute('data-site') === site)); calcul(); });
      sites.appendChild(b);
    }
    const [lE, iE] = champ('vrm-emballage', TI('vi29_emballage', 'Emballage'), '', '0,80');
    const res = el('div', 'res'); res.setAttribute('aria-live', 'polite');
    const note = el('p', 'petit', a.prix ? TI('vi29_note_prix', 'Prix de l’annonce, sans port ni protection. Rien n’est enregistré.') : TI('vi29_note', 'Rien n’est enregistré.'));
    const stock = el('div', 'stock');
    if (signaux.children.length) corps.appendChild(signaux);
    corps.append(grille, sites, lE, res, note, stock);
    function calcul() {
      const r = R.calculer({ achat: iA.value, revente: iR.value, site, emballage: iE.value }, {});
      hote.setAttribute('data-vrm-calc-etat', r.etat);
      hote.setAttribute('data-vrm-calc-benefice', r.etat === 'ok' ? String(r.benefice) : '');
      hote.setAttribute('data-vrm-calc-borne', r.etat === 'ok' ? r.borne : '');
      res.textContent = '';
      if (r.etat === 'vide') { res.appendChild(el('p', 't', TI('vi29_tape', 'Tape le prix de revente.'))); return; }
      if (r.etat === 'illisible') { res.appendChild(el('p', 't', TI('vi29_illisible', 'Un montant ne se lit pas : par exemple 12,50.'))); return; }
      const perte = r.benefice < 0;
      res.appendChild(el('p', 't', perte ? TI('vi29_perds', 'Tu perds') : TI('vi29_gagnes', 'Tu gagnes')));
      const m = el('p', 'm');
      if (r.borne === 'au-plus') m.appendChild(el('span', 'b', TI('vi29_au_plus', 'au plus ')));
      else if (r.borne === 'environ') m.appendChild(el('span', 'b', TI('vi29_environ', 'environ ')));
      m.appendChild(document.createTextNode(R.eurosCalc(Math.abs(r.benefice))));
      res.appendChild(m);
      if (r.manque && r.manque.length) res.appendChild(el('p', 'petit', r.manque.join(' · ')));
    }
    for (const i of [iA, iR, iE]) i.addEventListener('input', calcul);
    // Les touches tapées restent dans l'encart : la page ne les entend pas.
    for (const ev of ['keydown', 'keyup', 'keypress']) hote.addEventListener(ev, (e) => e.stopPropagation());
    calcul();
    // « Peut-être N paires proches » — une PROPOSITION (§5), la règle du lot F.
    async function montrerStock() {
      if (stockLu !== null) return;
      stockLu = undefined;
      stock.textContent = ''; stock.appendChild(el('p', 'petit', TI('vi29_stock_lecture', 'Je regarde ton stock…')));
      const r = await demander({ action: 'stockModele' });
      stockLu = r || { ok: false };
      stock.textContent = '';
      if (!r || !r.ok || !Array.isArray(r.stock)) { hote.setAttribute('data-vrm-stock', 'pas-su'); stock.appendChild(el('p', 'petit', TI('vi29_stock_ko', 'Ton stock n’a pas pu être lu : recharge la page.'))); return; }
      const cible = { titre: a.titre, marque: a.marque, taille: a.taille };
      if (!(R.extractBrand(a.marque) || a.marque) && !R.extractBrand(a.titre)) { hote.setAttribute('data-vrm-stock', 'marque'); stock.appendChild(el('p', 'petit', TI('vi29_marque', 'Marque pas lue : je ne compare pas.'))); return; }
      const p = R.pairesDuModele({ cible, stock: r.stock, marqueDe: R.extractBrand, modeleDe: R.extractModel, couleursDe: R.extractColors });
      hote.setAttribute('data-vrm-stock', String(p.n));
      if (!p.n) { stock.appendChild(el('p', 'petit', !FR6 ? UI6.T(r.aConfirmer ? 'vi29_aucun_relire' : 'vi29_aucun') : r.aConfirmer ? `${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).Aucune || 'Aucun article'} proche en ligne. Des comptes sont à relire.` : `${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).Aucune || 'Aucun article'} proche en ligne chez toi.`)); return; }
      stock.appendChild(el('p', '', !FR6 ? UI6.T(p.n > 1 ? 'vi29_peut_n' : 'vi29_peut_1', { n: p.n }) : `Peut-être ${p.n} ${p.n > 1 ? ((globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).noms || 'articles') : ((globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).nom || 'article')} proche${p.n > 1 ? 's' : ''} en ligne chez toi`));
      const ul = el('ul');
      for (const x of p.paires.slice(0, 3)) ul.appendChild(el('li', '', x.titre + (x.taille ? ' · ' + x.taille : '')));
      stock.appendChild(ul);
    }
    tete.addEventListener('click', () => { const o = tete.getAttribute('aria-expanded') !== 'true'; tete.setAttribute('aria-expanded', String(o)); corps.hidden = !o; if (o) montrerStock(); });
  }

  minuterieVivante(async () => {
    if (!vivant() || document.hidden) return;   // onglet masqué : rien à dessiner, repris au retour
    try { await demanderInfos(); poserLignesInfos(); poserEncartAchat(); } catch (_) {}
  }, 1200);
})();
