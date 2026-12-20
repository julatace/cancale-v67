// ════════════════════════════════════════════════════════════════════════════
//  VRM APPRENTIE — CE QUE JULIEN FAIT SUR LA PAGE, GESTE PAR GESTE (monde isolé de l'extension).
//
//  ⚠️ ON NE FAIT QUE REGARDER : aucun clic, aucune touche, aucun envoi, aucun événement fabriqué (CLAUDE.md §3).
//     Seuls SES gestes comptent (`isTrusted` exigé : un événement fabriqué par la page ou un autre outil n'est pas noté).
//  ⚠️ Allumé seulement dans l'onglet ouvert par SON toucher « Apprendre Leboncoin / Vestiaire » (le fond le dit).
//  ⚠️ Ce qu'il tape reste ICI, en mémoire, le temps de l'enregistrement, pour être sûr qu'aucun repère ne le recopie
//     (`saisies`) ; seule sa LONGUEUR part au fond. Un champ sensible (mot de passe, carte, IBAN, téléphone, adresse,
//     e-mail, nom) ne donne rien, pas même sa longueur.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.__vrmApprentie) return;
  window.__vrmApprentie = true;
  const R = globalThis.VrmApprentieRegle;
  const site = R && R.siteDeHote(location.hostname);
  if (!R || !site) return;

  let actif = false, n = 0, mo = null, sonde = null, hrefVu = location.href, dernierChamp = null, envoyeA = 0;
  const saisies = new Set();
  let apparus = [];
  const enCours = new Map();   // champ ⇒ sa valeur au début (en mémoire, jamais envoyée)

  const envoyer = (msg) => new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); } });
  const deNous = (el) => { try { return !!(el && el.closest && el.closest('[data-vrm-apprentie-hote]')); } catch (_) { return false; } };
  const visible = (el) => { try { if (!el || !el.isConnected || deNous(el)) return false; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) { if (el.type === 'file') return true; return false; } const st = getComputedStyle(el); return st.display !== 'none' && st.visibility !== 'hidden'; } catch (_) { return false; } };
  const attr = (el, k) => { try { return el.getAttribute(k) || ''; } catch (_) { return ''; } };
  const role = (el) => { const r = attr(el, 'role'); return /^[a-z]{2,20}$/.test(r) ? r : ''; };
  const dansDialogue = (el) => { try { return !!el.closest('dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"]'); } catch (_) { return false; } };
  const TEXTE_TYPES = /^(?:text|search|number|email|tel|url|password|)$/;
  const estTexte = (el) => !!el && ((el.tagName === 'INPUT' && TEXTE_TYPES.test(String(el.type || '').toLowerCase()) && !/^(?:checkbox|radio|file|submit|button)$/.test(el.type)) || el.tagName === 'TEXTAREA' || el.isContentEditable === true);
  const valeurDe = (el) => { try { return el.isContentEditable ? String(el.innerText || '') : String(el.value == null ? '' : el.value); } catch (_) { return ''; } };
  const sur = (s) => R.texteSur(s, saisies);

  // ── L'ÉTIQUETTE d'un champ : <label for>, aria-labelledby, le label qui l'entoure, la légende du groupe. ──
  function etiquette(el) {
    const parts = [];
    try { for (const l of el.labels || []) parts.push(l.innerText || l.textContent || ''); } catch (_) {}
    const lb = attr(el, 'aria-labelledby');
    if (lb) for (const id of lb.split(/\s+/)) { const x = document.getElementById(id); if (x) parts.push(x.innerText || x.textContent || ''); }
    try { const fs = el.closest('fieldset'); const lg = fs && fs.querySelector('legend'); if (lg) parts.push(lg.innerText || lg.textContent || ''); } catch (_) {}
    try { const g = el.closest('[role="radiogroup"],[role="group"],[role="listbox"]'); if (g && g !== el) parts.push(attr(g, 'aria-label')); } catch (_) {}
    return parts.map((s) => String(s).trim()).filter(Boolean).join(' · ').slice(0, 200);
  }
  function nomCourt(el) {
    let t = attr(el, 'aria-label');
    if (!t && !estTexte(el)) t = String(el.innerText || el.textContent || '').trim();
    if (!t) t = attr(el, 'title') || attr(el, 'placeholder');
    return sur(t);
  }
  function ancreDe(el) {
    let p = el.parentElement, k = 0;
    while (p && k++ < 12) { const t = attr(p, 'data-testid') || attr(p, 'data-qa') || attr(p, 'data-test'); if (R.stable(t)) return t; p = p.parentElement; }
    return '';
  }
  // Les mêmes règles que `trouver(sig)` de l'extension principale (vrm-appris.js) : la signature retrouve UN élément.
  function candidats(sig) {
    let l = [];
    try { l = [...document.querySelectorAll(sig.tag)]; } catch (_) { return []; }
    return l.filter((el) => {
      if (!visible(el)) return false;
      if (sig.testid && attr(el, 'data-testid') !== sig.testid) return false;
      if (sig.id && el.id !== sig.id) return false;
      if (sig.role && role(el) !== sig.role) return false;
      if (sig.type && attr(el, 'type') !== sig.type) return false;
      if (sig.name && attr(el, 'name') !== sig.name) return false;
      if (sig.texte && nomCourt(el) !== sig.texte) return false;
      if (typeof sig.dialogue === 'boolean' && dansDialogue(el) !== sig.dialogue) return false;
      if (sig.ancre && ancreDe(el) !== sig.ancre) return false;
      return true;
    });
  }
  function signature(el) {
    const tag = String(el.tagName || '').toLowerCase();
    const sig = { tag, dialogue: dansDialogue(el) };
    const tid = attr(el, 'data-testid'); if (R.stable(tid)) sig.testid = tid;
    if (R.idStable(el.id)) sig.id = el.id;
    const r = role(el); if (r) sig.role = r;
    const ty = attr(el, 'type'); if (/^[a-z]{2,12}$/.test(ty)) sig.type = ty;
    const nm = attr(el, 'name'); if (R.stable(nm) && /^[\w-]+$/.test(nm)) sig.name = nm;
    const tx = nomCourt(el); if (tx) sig.texte = tx;
    const an = ancreDe(el); if (an) sig.ancre = an;
    const l = candidats(sig);
    if (l.length > 1) { const i = l.indexOf(el); if (i >= 0 && l.length <= 50) { sig.rang = i; sig.nb = l.length; } }
    return sig;
  }
  function cheminCss(el) {
    const parts = [];
    let x = el, k = 0;
    while (x && x.nodeType === 1 && x !== document.body && k++ < 6) {
      let s = x.tagName.toLowerCase();
      if (R.idStable(x.id)) { parts.unshift(s + '#' + x.id); break; }
      const tid = attr(x, 'data-testid'); if (R.stable(tid)) { parts.unshift(s + '[data-testid="' + tid + '"]'); break; }
      const cl = [...(x.classList || [])].filter(R.classeStable).slice(0, 2); if (cl.length) s += '.' + cl.join('.');
      const p = x.parentElement;
      if (p) { const pareils = [...p.children].filter((c) => c.tagName === x.tagName); if (pareils.length > 1) s += ':nth-of-type(' + (pareils.indexOf(x) + 1) + ')'; }
      parts.unshift(s); x = p;
    }
    return parts.join(' > ');
  }
  function reperes(el, et) {
    const l = [];
    const tid = attr(el, 'data-testid'); if (R.stable(tid)) l.push({ par: 'testid', v: tid });
    const nm = attr(el, 'name'); if (R.stable(nm)) l.push({ par: 'name', v: nm });
    if (R.idStable(el.id)) l.push({ par: 'id', v: el.id });
    const lab = sur(et); if (lab) l.push({ par: 'label', v: lab });
    const r = role(el) || ({ BUTTON: 'button', A: 'link', SELECT: 'combobox', TEXTAREA: 'textbox' })[el.tagName] || (el.tagName === 'INPUT' ? ({ checkbox: 'checkbox', radio: 'radio', file: '', submit: 'button' })[el.type] ?? 'textbox' : '');
    const nomR = nomCourt(el);
    if (r) l.push(nomR ? { par: 'role', role: r, nom: nomR } : { par: 'role', role: r });
    const ph = sur(attr(el, 'placeholder')); if (ph) l.push({ par: 'placeholder', v: ph });
    const ar = sur(attr(el, 'aria-label')); if (ar) l.push({ par: 'aria', v: ar });
    if (!estTexte(el)) { const tx = sur(el.innerText || el.textContent || ''); if (tx) l.push({ par: 'texte', v: tx }); }
    const css = cheminCss(el); if (css) l.push({ par: 'css', v: css });
    return l;
  }
  function decrire(el, contexte) {
    const et = etiquette(el);
    const texte = [et, attr(el, 'name'), el.id || '', attr(el, 'placeholder'), attr(el, 'aria-label'), attr(el, 'data-testid'), contexte || ''].join(' ');
    const d = { tag: el.tagName.toLowerCase(), type: String(el.type || attr(el, 'type') || '').toLowerCase(), role: role(el), texte, autocomplete: attr(el, 'autocomplete') };
    d.sensible = (estTexte(el) || el.tagName === 'SELECT') && R.estSensible(d);   // une case, un bouton : rien de privé à garder
    d.genre = R.genreDe(d);
    return { el, et, genre: d.genre, sensible: d.sensible, d };
  }

  // ── Une étape, au fond. ──
  async function noter(action, el, extra) {
    if (!actif) return;
    const desc = el ? (extra && extra.desc) || decrire(el) : null;
    const e = { action, page: R.formePage(location.href), genre: desc ? desc.genre : 'texte' };
    if (el) e.cible = { sig: signature(el), reperes: reperes(el, desc.et) };
    if (extra) Object.assign(e, extra.e || {});
    e.attente = { apparu: apparus.slice(0, 4) };
    apparus = [];
    if (action === 'envoyer') envoyeA = Date.now();
    const r = await envoyer({ type: 'etape', etape: e, t: Date.now() });
    if (r && Number.isInteger(r.n)) { n = r.n; pastille(); }
  }

  // ── SES gestes. ──
  const CONTROLES = 'button, [role="button"], [role="option"], [role="menuitem"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"], [role="link"], a[href], input, textarea, select, [contenteditable="true"], label, [role="listbox"] li, [role="menu"] li, [onclick]';
  const controle = (t) => { try { return (t && t.closest && t.closest(CONTROLES)) || t; } catch (_) { return t; } };
  const MOTS_ENVOI = /\b(?:publier|deposer (?:mon|l'|l |votre )?annonce|deposer|mettre en vente|mettre en ligne|valider (?:mon |l'|l )?annonce|soumettre|publish|submit|list (?:my )?item|sell (?:my )?item)\b/;
  function surClic(ev) {
    if (!actif || !ev.isTrusted) return;
    const el = controle(ev.target);
    if (!el || el.nodeType !== 1 || deNous(el)) return;
    if (!el.matches(CONTROLES)) return;                                                            // un titre, un fond : pas un geste
    if (estTexte(el) || el.tagName === 'SELECT') { dernierChamp = decrire(el); return; }        // un champ qu'on touche : la saisie suivra
    if (el.tagName === 'INPUT' && /^(?:checkbox|radio|file)$/.test(el.type)) return;              // `change` le dira
    if (el.tagName === 'LABEL') { const c = el.control; if (c && (/^(?:checkbox|radio|file)$/.test(c.type) || estTexte(c))) return; }
    const groupe = (() => { try { const g = el.closest('[role="listbox"],[role="radiogroup"],[role="menu"],[role="group"],fieldset,ul'); return g && g !== el ? g : null; } catch (_) { return null; } })();
    const r = role(el);
    const estOption = r === 'option' || r === 'menuitem' || (el.tagName === 'LI' && groupe && role(groupe) === 'listbox');
    let desc = decrire(el, groupe ? etiquette(groupe) + ' ' + attr(groupe, 'aria-label') : '');
    const nom = R.norm(el.innerText || el.textContent || attr(el, 'aria-label'));
    const bouton = el.tagName === 'BUTTON' || el.tagName === 'A' || r === 'button' || r === 'link' || (el.tagName === 'INPUT' && /^(?:submit|button)$/.test(el.type));
    if (bouton && MOTS_ENVOI.test(nom)) { noter('envoyer', el, { desc: Object.assign(desc, { genre: 'bouton' }) }); return; }
    if (estOption || (groupe && desc.genre !== 'bouton' && R.GENRES_CONTENU.has(desc.genre))) {
      // Une option : son genre est celui de la liste (ou du dernier champ ouvert) ; son texte n'est jamais gardé s'il est l'annonce.
      if ((desc.genre === 'bouton' || desc.genre === 'texte' || desc.genre === 'liste') && dernierChamp) desc = Object.assign({}, desc, { genre: dernierChamp.genre });
      const nb = groupe ? groupe.querySelectorAll('[role="option"], li, button, [role="menuitem"]').length : 0;
      noter('choisir', el, { desc, e: { option: { modele: '{' + desc.genre + '}', nb, texte: sur(el.innerText || el.textContent || '') } } });
      return;
    }
    if (r === 'combobox' || attr(el, 'aria-haspopup')) dernierChamp = desc;
    noter('cliquer', el, { desc });
  }
  function surChange(ev) {
    if (!actif || !ev.isTrusted) return;
    const el = ev.target;
    if (!el || el.nodeType !== 1 || deNous(el)) return;
    if (el.tagName === 'INPUT' && el.type === 'file') {
      const f = [...(el.files || [])];
      noter('televerser', el, { e: { fichiers: { nombre: f.length, types: [...new Set(f.map((x) => x.type))] } } });
      return;
    }
    if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) {
      const desc = decrire(el);
      if (el.type === 'radio' && R.GENRES_CONTENU.has(desc.genre)) noter('choisir', el, { desc, e: { option: { modele: '{' + desc.genre + '}', nb: el.name ? document.querySelectorAll('input[type="radio"][name="' + CSS.escape(el.name) + '"]').length : 0 } } });
      else noter('cocher', el, { desc, e: { coche: !!el.checked } });
      return;
    }
    if (el.tagName === 'SELECT') {
      const desc = decrire(el);
      noter('choisir', el, { desc, e: { option: { modele: '{' + desc.genre + '}', nb: el.options ? el.options.length : 0, texte: sur(el.selectedOptions && el.selectedOptions[0] ? el.selectedOptions[0].text : '') } } });
      return;
    }
    if (estTexte(el)) finSaisie(el);
  }
  function surFocus(ev) { if (!actif || !ev.isTrusted) return; const el = ev.target; if (estTexte(el) && !deNous(el) && !enCours.has(el)) enCours.set(el, valeurDe(el)); }
  function surInput(ev) { if (!actif || !ev.isTrusted) return; const el = ev.target && ev.target.isContentEditable ? ev.target.closest('[contenteditable="true"]') || ev.target : ev.target; if (estTexte(el) && !deNous(el) && !enCours.has(el)) enCours.set(el, ''); }
  function finSaisie(el) {
    if (!enCours.has(el)) return;
    const avant = enCours.get(el); enCours.delete(el);
    const v = valeurDe(el);
    if (v === avant) return;
    const desc = decrire(el);
    if (v.trim().length >= 1) saisies.add(v.trim());     // en mémoire seulement : pour qu'aucun repère ne la recopie
    dernierChamp = desc;
    if (desc.sensible) { noter('saisir', el, { desc }); return; }
    const nature = el.isContentEditable ? 'contenteditable' : el.tagName === 'TEXTAREA' ? 'textarea' : (attr(el, 'inputmode') || el.type || 'text');
    const mx = Number(attr(el, 'maxlength')) > 0 ? Number(attr(el, 'maxlength')) : null;
    const mn = Number(attr(el, 'minlength')) > 0 ? Number(attr(el, 'minlength')) : null;
    noter('saisir', el, { desc, e: { saisie: { modele: '{' + desc.genre + '}', longueur: v.length, max: mx, min: mn, nature } } });
  }
  function surSortie(ev) { if (!actif || !ev.isTrusted) return; const el = ev.target && ev.target.isContentEditable ? ev.target.closest('[contenteditable="true"]') || ev.target : ev.target; if (estTexte(el)) finSaisie(el); }
  function surDepot(ev) {
    if (!actif || !ev.isTrusted) return;
    const f = ev.dataTransfer && ev.dataTransfer.files ? [...ev.dataTransfer.files] : [];
    if (!f.length) return;
    const el = controle(ev.target);
    noter('deposer', el, { desc: Object.assign(decrire(el), { genre: 'photos' }), e: { fichiers: { nombre: f.length, types: [...new Set(f.map((x) => x.type))] } } });
  }
  function surEnvoi(ev) {
    if (!actif || !ev.isTrusted) return;
    if (Date.now() - envoyeA < 1500) return;
    const b = ev.submitter || (ev.target && ev.target.querySelector && ev.target.querySelector('[type="submit"]'));
    if (b) noter('envoyer', b, { desc: Object.assign(decrire(b), { genre: 'bouton' }) });
  }

  // ── Ce qui APPARAÎT entre deux gestes (fenêtre, liste, alerte, titre) : l'attente avant le geste suivant. ──
  const ROLES_VUS = 'dialog, [role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"], [role="alert"], [role="status"], h1, h2';
  function surMutation(liste) {
    for (const m of liste) for (const x of m.addedNodes || []) {
      if (!x || x.nodeType !== 1 || deNous(x)) continue;
      const els = x.matches && x.matches(ROLES_VUS) ? [x] : [...(x.querySelectorAll ? x.querySelectorAll(ROLES_VUS) : [])].slice(0, 2);
      for (const el of els) {
        if (apparus.length >= 4) return;
        const rl = role(el) || (el.tagName === 'DIALOG' ? 'dialog' : el.tagName === 'H1' || el.tagName === 'H2' ? 'heading' : '');
        if (!rl) continue;
        const nom = sur(attr(el, 'aria-label') || (rl === 'heading' ? el.textContent : ''));
        const o = { role: rl }; if (nom) o.nom = nom;
        try { const s = signature(el); if (s.testid || s.id) o.sig = s; } catch (_) {}
        apparus.push(o);
      }
    }
  }
  // La page qui change sans se recharger (application d'une seule page).
  function surche() {
    if (location.href === hrefVu) return;
    hrefVu = location.href;
    envoyer({ type: 'page', page: R.formePage(location.href), t: Date.now() }).then((r) => { if (r && Number.isInteger(r.n)) { n = r.n; pastille(); } });
    if (envoyeA) confirmation();
  }
  // L'écran de confirmation : le titre qu'il affiche, seulement s'il est fait de mots d'interface connus.
  const MOTS_CONF = new Set(("votre ton ta annonce article a bien ete est en ligne publiee publie deposee depose envoyee envoye merci felicitations bravo c'est c "
    + "cours de verification validation moderation sera visible bientot enregistree enregistre succes reussi la le les l pour vente mise mis "
    + "your item listing has been is live submitted under review thank you thanks published online now pending approval our team will check it "
    + "et vos vos annonces mes ici voir quelques minutes heures").split(' '));
  function titreSur(s) {
    const t = R.norm(s).replace(/[!.,]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 80) return '';
    const mots = t.split(/[\s'’-]+/).filter(Boolean);
    return mots.length && mots.every((w) => MOTS_CONF.has(w)) ? t : '';
  }
  function confirmation() {
    setTimeout(() => {
      if (!actif) return;
      const el = [...document.querySelectorAll('[role="alert"], [role="status"], h1, h2')].find((x) => visible(x) && String(x.textContent || '').trim());
      envoyer({ type: 'confirmation', page: R.formePage(location.href), titre: el ? titreSur(el.textContent) : '' });
    }, 1500);
  }

  // ── La pastille « Enregistrement en cours » sur la page (ne capte aucun clic, ne cache rien d'important). ──
  let hote = null;
  function pastille() {
    if (!actif) { if (hote) { hote.remove(); hote = null; } return; }
    if (!hote) {
      hote = document.createElement('div');
      hote.setAttribute('data-vrm-apprentie-hote', '');
      hote.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;pointer-events:none;';
      const ombre = hote.attachShadow({ mode: 'closed' });
      ombre.innerHTML = '<style>.p{font:600 13px/18px Inter,-apple-system,system-ui,sans-serif;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#16181D;color:#F2F3F5;box-shadow:0 1px 2px rgb(0 0 0/.2),0 8px 24px rgb(0 0 0/.18)}.d{width:8px;height:8px;border-radius:50%;background:#3FD49A;animation:b 1.4s ease-in-out infinite}@keyframes b{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.d{animation:none}}.n{color:#B0B4BB;font-weight:500}</style><div class="p" role="status" aria-live="polite"><span class="d"></span><span>Enregistrement en cours</span><span class="n"></span></div>';
      hote.__n = ombre.querySelector('.n');
      (document.body || document.documentElement).appendChild(hote);
    }
    hote.__n.textContent = '· ' + n + (n > 1 ? ' gestes' : ' geste');
  }

  function demarrer(etat) {
    if (actif) return;
    actif = true; n = Number(etat && etat.n) || 0;
    try { document.documentElement.setAttribute('data-vrm-apprentie', '1'); } catch (_) {}
    document.addEventListener('click', surClic, true);
    document.addEventListener('change', surChange, true);
    document.addEventListener('focusin', surFocus, true);
    document.addEventListener('input', surInput, true);
    document.addEventListener('focusout', surSortie, true);
    document.addEventListener('drop', surDepot, true);
    document.addEventListener('submit', surEnvoi, true);
    window.addEventListener('message', surReseau);
    const go = () => { try { mo = new MutationObserver(surMutation); mo.observe(document.body || document.documentElement, { childList: true, subtree: true }); } catch (_) {} pastille(); };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
    sonde = setInterval(surche, 400);
    envoyer({ type: 'page', page: R.formePage(location.href), t: Date.now() }).then((r) => { if (r && Number.isInteger(r.n)) { n = r.n; pastille(); } });
    if (etat && etat.envoye) { envoyeA = Date.now(); confirmation(); }
  }
  function arreter() {
    if (!actif) return;
    for (const el of [...enCours.keys()]) { try { finSaisie(el); } catch (_) {} }
    actif = false;
    try { document.documentElement.removeAttribute('data-vrm-apprentie'); } catch (_) {}
    document.removeEventListener('click', surClic, true);
    document.removeEventListener('change', surChange, true);
    document.removeEventListener('focusin', surFocus, true);
    document.removeEventListener('input', surInput, true);
    document.removeEventListener('focusout', surSortie, true);
    document.removeEventListener('drop', surDepot, true);
    document.removeEventListener('submit', surEnvoi, true);
    window.removeEventListener('message', surReseau);
    if (mo) { mo.disconnect(); mo = null; }
    if (sonde) { clearInterval(sonde); sonde = null; }
    saisies.clear(); enCours.clear();
    pastille();
  }
  // Les requêtes vues par le monde de la page (reseau-page.js) : leur forme, rebâtie au fond.
  function surReseau(ev) {
    if (!actif || ev.source !== window || !ev.data || ev.data.__vrmApprentieReseau !== 1) return;
    const q = ev.data.q;
    if (!q || typeof q !== 'object') return;
    if (!R.requeteUtile(q.m, { h: String(q.h || ''), p: String(q.p || '') }, site)) return;
    envoyer({ type: 'requete', q, t: Date.now() });
  }

  async function relire() {
    const e = await envoyer({ type: 'etat' });
    if (e && e.actif && e.moi && e.site === site) demarrer(e); else arreter();
  }
  try {
    chrome.storage.onChanged.addListener((ch, zone) => {
      if (zone !== 'local' || !ch.apprentieDrapeau) return;
      const d = ch.apprentieDrapeau.newValue;
      if (actif && d && d.actif && Number.isInteger(d.n)) { n = d.n; pastille(); return; }
      relire();
    });
  } catch (_) {}
  relire();
})();
