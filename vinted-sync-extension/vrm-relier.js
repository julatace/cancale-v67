// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » DEPUIS LE PANNEAU (2 janv. ; remplace le tableau du 31 déc.) — fichier du panneau ouvert (FICHIERS_PANNEAU).
//  Julien : « enlève le bouton Relier dans l'extension […] dans l'application […] quand on appuie sur relier ça emmène dans l'application
//  avec toutes les données regroupées ». ⇒ plus de bouton dans la ligne du titre, plus de tableau ici : la fiche ouverte d'une vente ou
//  d'une annonce, et la carte du bénéfice de l'Accueil, mènent à LE tableau de l'app (vrm.center/?relier=…), posé sur cet article,
//  TOUS les comptes réunis. Rien n'est écrit d'ici.
//  (2 janv., Julien : « on verra bien la facture d'achat ») La fiche dit l'ACHAT RELIÉ à cet article — prix, d'où il vient (Kops, Vinted et le
//  compte acheteur, eBay…), date, titre — et ouvre sa facture ou son reçu, même si l'achat est celui d'un autre de ses comptes (le fond :
//  `achatRelie`, <achat-relie-regle>). Une lecture par fiche ouverte, gardée 60 s ; lecture ratée ⇒ « — » ; pas de pièce ⇒ pas de bouton.
//  Textes : clés `rl31_*`, 5 langues, versées dans le dictionnaire du panneau (vrm-ui.js). Styles : VRM_PAGES.css31 (`.rl31-ligne`).
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_RELIER) return;
  const U = globalThis.VRM_UI; if (!U || !U.MOTS) return;
  const L = ['fr', 'en', 'es', 'it', 'de'], M = {
    rl31_relier: ['Relier dans VRM', 'Link in VRM', 'Vincular en VRM', 'Collega in VRM', 'In VRM verknüpfen'],
    rl31_changer: ['Changer dans VRM', 'Change in VRM', 'Cambiar en VRM', 'Cambia in VRM', 'In VRM ändern'],
    rl31_achete: ['Acheté', 'Bought', 'Comprado', 'Acquistato', 'Gekauft'],
    rl31_achat: ['Achat', 'Purchase', 'Compra', 'Acquisto', 'Einkauf'],
    rl31_recu: ['Voir le reçu', 'View receipt', 'Ver el recibo', 'Vedi la ricevuta', 'Beleg ansehen'],
    rl31_facture: ['Voir la facture', 'View invoice', 'Ver la factura', 'Vedi la fattura', 'Rechnung ansehen'],
    rl31_pas_lu: ['pas lu', 'not read', 'no leído', 'non letto', 'nicht gelesen'],
    rl31_recu_non: ['Reçu : —', 'Receipt: —', 'Recibo: —', 'Ricevuta: —', 'Beleg: —'],
  };
  for (const [k, v] of Object.entries(M)) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const APP = 'https://vrm.center', RE_CIBLE = /^(?:a:\d{4,20}|v:\d{4,20}|ea:[\w-]{1,80})$/;
  let R0 = null, envoyer = null, piece = null; const lus = new Map(), vols = new Set(), FRAIS = 60000;
  const lienApp = (c) => `${APP}/?relier=${encodeURIComponent(RE_CIBLE.test(String(c || '')) ? c : 'tout')}`;
  const ouvrir = (c) => { try { window.open(lienApp(c), '_blank', 'noopener'); } catch (_) {} };
  const SITES = { kops: 'Kops', vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }, loc = () => LOC[U.langue ? U.langue() : 'fr'] || 'fr-FR';
  const euros = (n) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString(loc(), { style: 'currency', currency: 'EUR' }) : '—');
  const jour = (t) => { const d = new Date(t); return t && !isNaN(d) ? d.toLocaleDateString(loc(), { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }).replace(/ /g, '\u00a0') : ''; };
  function charger(k) {
    if (vols.has(k)) return; vols.add(k);
    const fin = (r) => { vols.delete(k); lus.set(k, { at: Date.now(), r: r && typeof r === 'object' ? r : { ok: false } }); if (R0) R0.querySelectorAll('[data-rl31-ligne]').forEach((x) => x.remove()); decorer(); };
    try { (envoyer || ((x, f) => chrome.runtime.sendMessage({ from: 'vrm-badge', ...x }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} f(r); })))({ action: 'achatRelie', cle: k }, fin); } catch (_) { fin(null); }
  }
  // « Acheté 12,00 € · Kops · 3 déc. », le titre de l'achat dessous, SA pièce au bout. `r` : la réponse du fond (absente ⇒ en cours : rien de dit).
  function achatHtml(a) {
    const b = a.piece === 'facture' || a.piece === 'recu' ? `<button type="button" class="vu-btn vu-sec" data-rl31-piece="${a.piece}" data-rl31-tx="${esc(a.achat)}">${esc(T('rl31_' + a.piece))}</button>` : a.piece === null ? `<small data-rl31-piece-pas-su>${esc(T('rl31_recu_non'))}</small>` : '';
    return `<div class="rl31-a" data-rl31-achat="${esc(a.achat)}" data-rl31-source="${esc(a.source)}"><span><b>${esc([T('rl31_achete') + ' ' + euros(a.prix), (SITES[a.source] || 'Vinted') + (a.compte ? ' (' + a.compte + ')' : ''), jour(a.date)].filter(Boolean).join(' · '))}</b>${a.titre ? `<small>${esc(a.titre)}</small>` : ''}</span>${b}</div>`;
  }
  function decorer() {
    if (!R0) return;
    R0.querySelectorAll('[data-rl31-accueil]').forEach((b) => { if (!b.rl31) { b.rl31 = 1; b.addEventListener('click', (e) => { e.stopPropagation(); ouvrir(''); }); } });   // l'Accueil : le bénéfice sans prix d'achat ouvre ce geste
    R0.querySelectorAll('[data-fiche]').forEach((f) => {
      const k = String(f.getAttribute('data-fiche') || ''); if (!RE_CIBLE.test(k) || f.querySelector('[data-rl31-ligne]')) return;
      const x = lus.get(k), r = x && x.r, L = r && r.ok && Array.isArray(r.achats) ? r.achats : [], div = document.createElement('div'); div.className = 'rl31-ligne'; div.setAttribute('data-rl31-ligne', k);
      div.innerHTML = (r && !r.ok && r.code !== 'pas-du-compte' ? `<div class="rl31-a" data-rl31-pas-lu><span><b>${esc(T('rl31_achat'))} : —</b><small>${esc(T('rl31_pas_lu'))}</small></span></div>` : L.map(achatHtml).join(''))
        + `<a class="vu-btn vu-sec" href="${esc(lienApp(k))}" target="_blank" rel="noopener" data-rl31-app>${esc(T(L.length ? 'rl31_changer' : 'rl31_relier'))} ›</a>`;
      div.querySelectorAll('[data-rl31-piece]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); if (piece) piece(b, b.getAttribute('data-rl31-piece') === 'facture' ? 'factureAchat' : 'recuAchat', b.getAttribute('data-rl31-tx')); }));
      const g = f.querySelector('.g5'), t = L.length === 1 && L[0].prix != null && f.querySelector('[data-fait="achat"]'); if (t) { t.hidden = true; if (g && g.lastElementChild) g.lastElementChild.setAttribute('data-rl31-large', ''); }   // le prix est dans la ligne : jamais deux fois ; la dernière case prend sa place (pas de trou)
      if (g) g.after(div); else f.appendChild(div);
    });
  }
  // Après chaque rendu du panneau (vrm-badge.js) : `ctx` = { onglet, envoyer?, piece? } — `piece(bouton, action, n° d'achat)` ouvre la facture ou le reçu.
  function lier(R, ctx = {}) {
    R0 = R; if (typeof ctx.envoyer === 'function') envoyer = ctx.envoyer;
    if (!['ventes', 'achats', 'annonces', 'accueil'].includes(ctx.onglet)) return;
    if (typeof ctx.piece === 'function') piece = ctx.piece;
    decorer();
    R.querySelectorAll('[data-fiche]').forEach((f) => { const k = String(f.getAttribute('data-fiche') || ''), x = lus.get(k); if (RE_CIBLE.test(k) && !(x && Date.now() - x.at < FRAIS)) charger(k); });   // relié dans l'app entre-temps : relu à l'ouverture suivante
  }
  globalThis.VRM_RELIER = Object.freeze({ lier, ouvrir, _lienApp: lienApp });
})();
