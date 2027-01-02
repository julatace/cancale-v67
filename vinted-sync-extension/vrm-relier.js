// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » DEPUIS LE PANNEAU (2 janv. ; remplace le tableau du 31 déc.) — fichier du panneau ouvert (FICHIERS_PANNEAU).
//  Julien : « enlève le bouton Relier dans l'extension […] dans l'application […] quand on appuie sur relier ça emmène dans l'application
//  avec toutes les données regroupées ». ⇒ plus de bouton dans la ligne du titre, plus de tableau ici : la fiche ouverte d'une vente ou
//  d'une annonce, et la carte du bénéfice de l'Accueil, mènent à LE tableau de l'app (vrm.center/?relier=…), posé sur cet article,
//  TOUS les comptes réunis. Rien n'est écrit d'ici. La fiche dit le lien déjà posé (relu par le fond, `relierTableau`).
//  Textes : clés `rl31_*`, 5 langues, versées dans le dictionnaire du panneau (vrm-ui.js). Styles : VRM_PAGES.css31 (`.rl31-ligne`).
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_RELIER) return;
  const U = globalThis.VRM_UI; if (!U || !U.MOTS) return;
  const L = ['fr', 'en', 'es', 'it', 'de'], M = {
    rl31_relier: ['Relier dans VRM', 'Link in VRM', 'Vincular en VRM', 'Collega in VRM', 'In VRM verknüpfen'],
    rl31_changer: ['Changer dans VRM', 'Change in VRM', 'Cambiar en VRM', 'Cambia in VRM', 'In VRM ändern'],
    rl31_relie: ['Relié · {a}', 'Linked · {a}', 'Vinculado · {a}', 'Collegato · {a}', 'Verknüpft · {a}'],
  };
  for (const [k, v] of Object.entries(M)) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const APP = 'https://vrm.center', RE_CIBLE = /^(?:a:\d{4,20}|v:\d{4,20}|ea:[\w-]{1,80})$/;
  let R0 = null, envoyer = null, d, vol = false, luA = 0;
  const court = (t, n = 38) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s || '—'; };
  const artDe = (c) => (d && d.ok && d.compte ? [...d.ventes, ...d.enligne, ...d.preparees].find((x) => x.cle === c) || null : null);
  const lienApp = (c) => `${APP}/?relier=${encodeURIComponent(RE_CIBLE.test(String(c || '')) ? c : 'tout')}`;
  const ouvrir = (c) => { try { window.open(lienApp(c), '_blank', 'noopener'); } catch (_) {} };
  function charger() {
    if (vol) return; vol = true;
    const fin = (r) => { vol = false; luA = Date.now(); d = r && typeof r === 'object' ? r : { ok: false }; if (R0) R0.querySelectorAll('[data-rl31-ligne]').forEach((x) => x.remove()); decorer(); };
    try { (envoyer || ((x, f) => chrome.runtime.sendMessage({ from: 'vrm-badge', ...x }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} f(r); })))({ action: 'relierTableau' }, fin); } catch (_) { fin(null); }
  }
  function decorer() {
    if (!R0) return;
    R0.querySelectorAll('[data-rl31-accueil]').forEach((b) => { if (!b.rl31) { b.rl31 = 1; b.addEventListener('click', (e) => { e.stopPropagation(); ouvrir(''); }); } });   // l'Accueil : le bénéfice sans prix d'achat ouvre ce geste
    R0.querySelectorAll('li[data-ouverte]').forEach((li) => {
      const f = li.querySelector('[data-fiche-b]'), k = f ? String(f.getAttribute('data-fiche-b') || '') : ''; if (!RE_CIBLE.test(k) || li.querySelector('[data-rl31-ligne]')) return;
      const x = artDe(k), div = document.createElement('div'); div.className = 'rl31-ligne'; div.setAttribute('data-rl31-ligne', k);
      div.innerHTML = `${x && x.lien ? `<span>${esc(T('rl31_relie', { a: court(x.lien.titre || x.lien.achat, 40) }))}</span>` : ''}<a class="vu-btn vu-sec" href="${esc(lienApp(k))}" target="_blank" rel="noopener" data-rl31-app>${esc(T(x && x.lien ? 'rl31_changer' : 'rl31_relier'))} ›</a>`;
      li.appendChild(div);
    });
  }
  // Après chaque rendu du panneau (vrm-badge.js) : `ctx` = { onglet, envoyer? }.
  function lier(R, ctx = {}) {
    R0 = R; if (typeof ctx.envoyer === 'function') envoyer = ctx.envoyer;
    if (!['ventes', 'achats', 'annonces', 'accueil'].includes(ctx.onglet)) return;
    decorer();
    if (R.querySelector('li[data-ouverte]') && (d === undefined || Date.now() - luA > 60000)) charger();   // relié dans l'app entre-temps : relu à l'ouverture suivante
  }
  globalThis.VRM_RELIER = Object.freeze({ lier, ouvrir, _lienApp: lienApp });
})();
