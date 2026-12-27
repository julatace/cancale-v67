// ══ vrm-taches.js — « TÂCHES », LE BLOC EN BAS À DROITE DE LA PAGE VINTED (26 déc., `taches`) ═════════════════════════════
//  Julien : « une seule liste de tâches, la même aux deux endroits, avec le vrai résultat ». La liste vient du fond
//  (`vueTaches`, background.js, bloc <taches-regle>) ; le même bloc existe dans VRM à l'ordinateur (src/taches/Taches.jsx), avec
//  les mêmes phrases (vrm-ui.js <taches-mots>). Ici : le DESSIN et SES touches. Rien n'est décidé ni deviné ici.
//  · n'apparaît que s'il y a une tâche en cours, en attente, ou un échec à regarder (tout fini ⇒ il disparaît) ; se replie (gardé) ; jamais sur le téléphone ;
//  · se pose au-dessus du logo VRM, d'une barre fixée en bas de la page, et de l'écran « action en cours ».
(() => {
  'use strict';
  const U = globalThis.VRM_UI;
  if (!U || !U.T) return;
  const { T, esc } = U;
  const STATUTS = ['cours', 'attente', 'echec', 'fait', 'annule'];
  const n1 = (cle, n, v) => T('tch_' + cle + (Number(n) === 1 && U.MOTS['tch_' + cle + '_1'] ? '_1' : ''), Object.assign({ n }, v || {}));
  const heure = (ms) => { const d = new Date(Number(ms)), auj = d.toDateString() === new Date().toDateString(); try { return new Intl.DateTimeFormat(U.langue(), auj ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(d); } catch (_) { return ''; } };
  const image = (u) => /^https:\/\/[\w.-]*(vinted\.net|vestiairecollective\.com|leboncoin\.fr)\//.test(String(u || ''));
  const type = (x) => T(U.MOTS['tch_t_' + x.type] ? 'tch_t_' + x.type : 'tch_t_autre');
  const titre = (x) => x.titre || (x.type === 'programme' ? n1('n_articles', x.n) : x.num ? 'N° ' + x.num : T(['favori', 'message', 'accepter', 'refuser', 'contre', 'photo', 'reponse', 'offre', 'relance', 'agent', 'evaluation'].includes(x.type) ? 'tch_sans_nom' : 'tch_sans_titre'));
  // « pseudo · 137,20 € » : le montant d'une offre, d'une contre-offre.
  const nom = (x) => titre(x) + (x.prix > 0 ? ' · ' + euros(x.prix) : '');
  const euros = (n) => { try { return Number(n).toLocaleString(U.langue(), { style: 'currency', currency: 'EUR' }); } catch (_) { return n + ' €'; } };
  const etape = (x) => { const e = x.etape || {}; return n1('e_' + e.c, e.n, { k: e.k, h: e.h ? heure(e.h) : '' }); };
  // La raison d'un échec : celle de la file, ou le code du favori dit avec les mots de l'écran « action en cours ».
  const raison = (x) => { const r = x.rfav ? (U.MOTS['fa_r_' + x.rfav] ? T('fa_r_' + x.rfav) : '') : String(x.raison || ''); return r ? r.charAt(0).toUpperCase() + r.slice(1) : ''; };
  const ROND = { attente: '<circle cx="8" cy="8" r="6.25"/>', cours: '<circle cx="8" cy="8" r="6.25" opacity=".25"/><path class="tourne" d="M8 1.75A6.25 6.25 0 0 1 14.25 8"/>', fait: '<circle cx="8" cy="8" r="6.25"/><path d="M5.4 8.2l1.8 1.8 3.5-3.8"/>', echec: '<circle cx="8" cy="8" r="6.25"/><path d="M8 4.9v3.7M8 11h.01"/>', annule: '<circle cx="8" cy="8" r="6.25"/><path d="M5.5 8h5"/>' };
  const rond = (s) => `<svg class="rond" data-rond="${esc(s)}" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${ROND[s] || ROND.attente}</svg>`;
  const CHEVRON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.5 6.5L8 10l3.5-3.5"/></svg>';
  // Un échec sur Vinted : la conversation, sinon l'annonce, à un toucher (l'identité de la tâche, jamais cherchée).
  const voir = (x) => (x.statut !== 'echec' || x.site !== 'vinted' ? '' : /^[\w-]{4,40}$/.test(String(x.conv || '')) ? '/inbox/' + x.conv : /^\d{4,20}$/.test(String(x.itemId || '')) && x.geste !== 'reprendre_retiree' ? '/items/' + x.itemId : '');
  function ligneHtml(x, vol) {
    const r = raison(x), fini = x.statut === 'echec' || (x.statut === 'annule' && r);
    return `<li class="ligne" data-tache="${esc(x.id)}" data-statut="${esc(x.statut)}" data-etape="${esc((x.etape || {}).c)}">
      <span class="ronds">${x.ronds.map(rond).join('<i></i>')}</span>
      ${image(x.photo) ? `<img class="vig" src="${esc(x.photo)}" alt="" referrerpolicy="no-referrer" decoding="async">` : '<span class="vig" aria-hidden="true"></span>'}
      <span class="txt"><b title="${esc(nom(x))}">${esc(nom(x))}</b><small>${esc([type(x), x.compte].filter(Boolean).join(' · '))}</small>
        <small class="etape">${esc(etape(x))}${fini && r ? ' · ' + esc(r) : ''}</small>
        ${x.geste && !(x.src === 'atelier' && x.geste !== 'regarder' && x.id) ? `<small>${esc(T('tch_g_' + x.geste))}</small>` : ''}
        ${x.src === 'atelier' && x.statut === 'echec' ? `<button type="button" class="b" data-reprendre="${esc(x.itemId)}"${vol ? ' disabled' : ''}>${esc(T('tch_reprendre'))}</button>` : voir(x) ? `<a class="b" data-voir href="${esc(voir(x))}" target="_blank" rel="noopener">${esc(T('tch_voir'))}</a>` : ''}</span>
    </li>`;
  }
  // Le bloc entier (fonction pure : la liste du fond + l'état de l'écran ⇒ du HTML). `ui` : { plie, filtre, menu, vol, mot }.
  function html(v, ui) {
    if (!v || !Array.isArray(v.taches) || !v.taches.length) return '';
    const l = v.taches, p = v.par, f = ui.filtre || 'tous', vus = f === 'tous' ? l : l.filter((x) => x.statut === f);
    const pct = v.n ? Math.round(v.finies / v.n * 100) : 0, off = ui.vol ? ' disabled' : '';
    const effacer = v.finies ? n1('effacer', v.finies) : '';
    const gestes = v.annulables ? `<span class="double"><button type="button" class="b" data-geste="annuler"${off}>${esc(n1('annuler', v.annulables))}</button>${effacer ? `<button type="button" class="b fl" data-menu="plus" aria-haspopup="menu" aria-expanded="${ui.menu === 'plus'}" aria-label="${esc(T('tch_plus'))}"${off}>${CHEVRON}</button>` : ''}</span>`
      : effacer ? `<button type="button" class="b" data-geste="effacer"${off}>${esc(effacer)}</button>` : '';
    const tete = `<header><b class="t">${esc(T(v.echecs ? 'tch_titre_echec' : 'tch_titre'))}</b><span class="n">${v.n}</span><span class="g">${ui.plie ? '' : gestes}<button type="button" class="b nu${ui.plie ? '' : ' ouvert'}" data-plier aria-expanded="${!ui.plie}" aria-label="${esc(T(ui.plie ? 'tch_deplier' : 'tch_plier'))}">${CHEVRON}</button></span>
      ${ui.menu === 'plus' && !ui.plie && effacer && v.annulables ? `<div class="menu droite" role="menu"><button type="button" role="menuitem" data-geste="effacer">${esc(effacer)}</button></div>` : ''}</header>`;
    // (27 déc. — la photo de Julien : « Tâches 14/14 » couvrait le code de retrait et la touche d'un colis) Replié SUR le panneau : une seule
    // ligne étroite. Le compte, la touche « déplier » et la liste restent ; seule la place prise change.
    if (ui.plie && ui.mince) return `<section class="bloc plie mince" data-taches="${v.n}" aria-label="${esc(T('tch_titre'))}"><header><b class="t">${esc(T(v.echecs ? 'tch_titre_echec' : 'tch_titre'))}</b><span class="n" data-finies="${v.finies}" aria-label="${esc(T('tch_finies', { f: v.finies, n: v.n }))}">${v.echecs ? v.n : v.finies + ' / ' + v.n}</span><span class="g"><button type="button" class="b nu" data-plier aria-expanded="false" aria-label="${esc(T('tch_deplier'))}">${CHEVRON}</button></span></header></section>`;
    const avance = `<div class="avance"><span>${esc(T('tch_finies', { f: v.finies, n: v.n }))}</span><i role="progressbar" aria-valuemin="0" aria-valuemax="${v.n}" aria-valuenow="${v.finies}" aria-label="${esc(T('tch_titre'))}"><u style="width:${pct}%"></u></i></div>`;
    const cours = l.find((x) => x.statut === 'cours');
    if (ui.plie) return `<section class="bloc plie" data-taches="${v.n}" aria-label="${esc(T('tch_titre'))}">${tete}${v.echecs ? '' : avance}${cours ? `<p class="mini">${esc(titre(cours))} · ${esc(etape(cours))}</p>` : ''}</section>`;
    const choix = [['tous', v.n]].concat(STATUTS.map((s) => [s, p[s]]));
    const prets = l.filter((x) => x.gardee && x.statut === 'attente').length;
    return `<section class="bloc" data-taches="${v.n}" aria-label="${esc(T('tch_titre'))}">${tete}
      <div class="barre"${v.echecs && !ui.mot ? ' hidden' : ''}>${p.cours + p.attente ? avance : ''}<div class="filtre"${v.echecs ? ' hidden' : ''}><button type="button" class="b" data-menu="filtre" aria-haspopup="menu" aria-expanded="${ui.menu === 'filtre'}" aria-label="${esc(T('tch_filtre'))} : ${esc(T('tch_f_' + f))}">${esc(T('tch_f_' + f))}${CHEVRON}</button>
        ${ui.menu === 'filtre' ? `<div class="menu" role="menu">${choix.map(([s, n]) => `<button type="button" role="menuitemradio" aria-checked="${s === f}" data-filtre="${s}"><span>${esc(T('tch_f_' + s))}</span><em>${n}</em></button>`).join('')}</div>` : ''}</div>
        ${prets ? `<p class="note" data-gardees="${prets}">${esc(n1('gardees', prets))}</p>` : ''}${ui.mot ? `<p class="note" role="status" data-mot>${esc(ui.mot)}</p>` : ''}</div>
      <ul class="liste${vus.some((x) => x.ronds.length > 1) ? ' deux' : ''}" tabindex="0" aria-label="${esc(T('tch_titre'))}">${vus.map((x) => ligneHtml(x, ui.vol)).join('') || `<li class="rien">${esc(T('tch_vide'))}</li>`}</ul></section>`;
  }
  const CSS = `:host{all:initial;--ro-1:#101012;--ro-2:#17171A;--ro-3:#212125;--ro-filet:#1E1E22;--ro-filet-2:#2C2C32;--ro-t:#F4F4F5;--ro-t2:#A6A6AF;--ro-t3:#8E8E96;--ro-menu:#131316;--ombre:0 16px 40px rgb(0 0 0/.5)}
  :host([data-clair]){--ro-1:#FFFFFF;--ro-2:#F4F4F5;--ro-3:#E4E4E7;--ro-filet:#E7E7EA;--ro-filet-2:#D4D4D9;--ro-t:#131316;--ro-t2:#55555E;--ro-t3:#6A6A73;--ro-menu:#FFFFFF;--ombre:0 16px 40px rgb(0 0 0/.16)}
  *{box-sizing:border-box;margin:0;font:400 13px/18px Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
  svg{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
  .bloc{width:min(420px,calc(100vw - 32px));max-height:min(560px,var(--place,70vh));display:flex;flex-direction:column;background:var(--ro-1);color:var(--ro-t);border:1px solid var(--ro-filet-2);border-radius:12px;box-shadow:var(--ombre)}
  header{position:relative;display:flex;align-items:center;gap:8px;min-height:52px;padding:0 8px 0 16px;flex:none}
  .t{font-weight:600;font-size:14px}.n{color:var(--ro-t2);font-variant-numeric:tabular-nums}.g{margin-left:auto;display:flex;align-items:center;gap:4px;min-width:0}
  [hidden]{display:none!important}a.b{text-decoration:none}.b{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;background:transparent;border:1px solid var(--ro-filet-2);border-radius:8px;color:var(--ro-t);font-weight:500;cursor:pointer;white-space:nowrap}
  .b:hover:not(:disabled){background:var(--ro-2)}.b:disabled{opacity:.5;cursor:default}
  button:focus-visible,.liste:focus-visible{outline:2px solid var(--ro-t);outline-offset:-2px}
  .double{display:inline-flex}.double .b:not(:only-child):first-child{border-radius:8px 0 0 8px}.double .fl{border-radius:0 8px 8px 0;border-left:0;padding:0 7px}
  .nu{border-color:transparent;padding:0 7px;color:var(--ro-t2)}.nu svg{transform:rotate(180deg)}.nu.ouvert svg{transform:none}
  .avance{display:flex;align-items:center;gap:12px;color:var(--ro-t2);font-variant-numeric:tabular-nums}.avance span{white-space:nowrap}
  .avance i{flex:1;height:4px;border-radius:2px;background:var(--ro-3);overflow:hidden}.avance u{display:block;height:100%;border-radius:2px;background:var(--ro-t);transition:width 240ms cubic-bezier(.23,1,.32,1)}
  .barre{display:grid;gap:10px;padding:12px 16px;border-block:1px solid var(--ro-filet);flex:none}.filtre{position:relative;justify-self:start}.note{color:var(--ro-t2);font-size:12px;line-height:16px}
  .plie{width:min(320px,calc(100vw - 32px))}.plie .avance{padding:0 16px 14px}.plie .mini{padding:0 16px 14px;margin-top:-6px;color:var(--ro-t2);font-size:12px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mince{width:auto}.mince header{min-height:44px;padding:0 2px 0 14px}.mince .g{margin-left:2px}.mince .b{width:44px;height:42px;justify-content:center;padding:0}
  .menu{position:absolute;z-index:3;top:calc(100% + 4px);left:0;min-width:220px;padding:4px;background:var(--ro-menu);border:1px solid var(--ro-filet-2);border-radius:10px;box-shadow:var(--ombre)}.menu.droite{left:auto;right:44px;top:46px;min-width:0}
  .menu button{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;height:34px;padding:0 10px;border:0;border-radius:7px;background:transparent;color:var(--ro-t);cursor:pointer;white-space:nowrap;text-align:left}
  .menu button *{color:inherit}.menu button:hover{background:var(--ro-2)}.menu button[aria-checked="true"]{background:var(--ro-3)}.menu em{font-style:normal;color:var(--ro-t2);font-variant-numeric:tabular-nums}
  .liste{list-style:none;padding:4px 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--ro-filet-2) transparent;min-height:0}
  .ligne{display:grid;grid-template-columns:16px 40px minmax(0,1fr);gap:12px;padding:10px 16px;align-items:start}.deux .ligne{grid-template-columns:42px 40px minmax(0,1fr)}
  .ligne+.ligne{border-top:1px solid var(--ro-filet)}
  .ronds{display:flex;align-items:center;gap:2px;height:40px;color:var(--ro-t)}.ronds i{width:6px;height:1px;background:var(--ro-filet-2);flex:none}.rond[data-rond="attente"],.rond[data-rond="annule"]{color:var(--ro-t3)}
  .vig{width:40px;height:40px;border-radius:6px;object-fit:cover;background:var(--ro-3);display:block}
  .txt{display:grid;min-width:0;justify-items:start}.txt b{font-weight:500;color:var(--ro-t);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.txt small{color:var(--ro-t2);font-size:12px;line-height:17px;overflow-wrap:anywhere}
  .ligne[data-statut="cours"] .etape,.ligne[data-statut="echec"] .etape{color:var(--ro-t);font-weight:500}.txt .b{margin-top:8px}.rien{padding:20px 16px;color:var(--ro-t2)}
  .tourne{transform-origin:8px 8px;animation:tourne 900ms linear infinite}@keyframes tourne{to{transform:rotate(360deg)}}
  @media (pointer:coarse){.b,.menu button{height:44px;min-width:44px}}@media (prefers-reduced-motion:reduce){.tourne{animation:none}.avance u{transition:none}}`;
  globalThis.VRM_TACHES = Object.freeze({ html, CSS });

  // ── LA PAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  if (window.top !== window || (U.telephone && U.telephone())) return;
  const vivant = () => { try { return !!chrome.runtime.id; } catch (_) { return false; } };
  const hote = document.createElement('div');
  hote.id = 'vrm-taches'; hote.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;display:none;';
  const ombre = hote.attachShadow({ mode: 'closed' });
  ombre.innerHTML = `<style>${CSS}</style><div data-c></div>`;
  const c = ombre.querySelector('[data-c]');
  const ui = { plie: false, pliePanneau: true, filtre: 'tous', menu: '', vol: false, mot: '' };
  let v = null, dernier = '', minut = null, luAt = 0;
  const demander = (m) => new Promise((ok) => { if (!vivant()) return ok(null); try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-taches' }, m), (r) => { void chrome.runtime.lastError; ok(r || null); }); } catch (_) { ok(null); } });
  const petit = () => window.innerWidth < 761;
  // L'écran « action en cours » (vrm-action.js) tient le milieu de la page : sans place à côté, le bloc reste replié.
  const pleinEcran = () => { const a = document.getElementById('vrm-action'); return !!a && a.style.display !== 'none' && document.documentElement.style.overflow === 'hidden' && window.innerWidth < 1500; };
  // Le grand panneau VRM ouvert dessous : le bloc y est replié d'abord (déplié, il couvrirait ses boutons) ; SON choix y est gardé à part.
  const surPanneau = () => { const b = document.getElementById('vrm-badge'); return !!b && document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2) === b; };
  function placer() {
    const a = document.getElementById('vrm-action');
    if (a && hote.isConnected && (hote.compareDocumentPosition(a) & 4)) a.after(hote);   // au-dessus de l'écran « action en cours »
    const H = window.innerHeight, W = window.innerWidth; let bas = 16;
    const b = document.getElementById('vrm-badge'), r = b && b.getBoundingClientRect();
    if (r && r.width > 0 && r.width < 160 && r.height < 160 && r.right > W - 440 && r.top > H / 2) bas = Math.max(bas, H - r.top + 12);
    // La place : au-dessus de toute commande FIXE du bas (répondre, barre de sélection, « Acheter »…). Une commande dans une zone qui
    // défile n'est pas fixe : la fin de cette zone remonte au-dessus du bloc.
    const sous = (x, y) => [].concat(...document.elementsFromPoint(x, y).map((e) => (e === hote || e === a || e.id === 'vrm-robot' ? [] : e === b ? (globalThis.VRM_PANNEAU_SOUS ? globalThis.VRM_PANNEAU_SOUS(x, y).filter((k) => !k.closest('.btn')) : []) : [e])));
    const fixe = (e) => { for (let n = e, i = 0; n && n !== document.body && n !== document.documentElement && i < 40; n = n.parentElement, i++) { const s = getComputedStyle(n); if (s.position === 'fixed' || (s.position === 'sticky' && s.bottom !== 'auto')) return n.getBoundingClientRect().height < H * 0.4; if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 4 && n.tagName !== 'TEXTAREA') return false; } return e.getRootNode() !== document || document.documentElement.scrollHeight <= H + 4; };   // la page entière défile : rien n'y est fixe
    for (let tour = 0; tour < 3; tour++) {
      let haut = bas;
      for (let y = H - bas; y > H - bas - 110; y -= 22) for (let x = W - 24; x > W - 336; x -= 36) for (const el of sous(x, y)) {
        const c = el.closest && el.closest('button, a[href], input, textarea, select, [role="button"]'); if (!c || !fixe(c)) continue;
        const q = c.getBoundingClientRect(); if (q.height && q.height < H * 0.3 && q.width < W * 0.8) haut = Math.max(haut, Math.round(H - q.top + 12));
      }
      if (haut === bas) break; bas = haut;
    }
    if (bas > H * 0.6) bas = 16;
    hote.style.bottom = Math.round(bas) + 'px'; hote.style.setProperty('--place', Math.max(220, Math.round(H - bas - 24)) + 'px');
  }
  let placeVue = '', placeAt = 0;
  // La place se remesure si quelque chose a pu bouger : le logo, la fenêtre, la page, le défilement (et une fois par 20 s, une barre
  // du site qui apparaît). (27 déc.) Avant : ~135 mesures toutes les 2 s, même immobile, jusqu'à 24 h pour un seul échec gardé.
  const signePlace = () => { const b = document.getElementById('vrm-badge'), r = b && b.getBoundingClientRect(); return [innerWidth, innerHeight, location.pathname, Math.round(scrollY), r ? Math.round(r.top) + ':' + Math.round(r.right) + ':' + Math.round(r.width) : '', !!document.getElementById('vrm-action')].join('|'); };
  function rendre() {
    const sur = surPanneau();
    const h = petit() ? '' : html(v, Object.assign({}, ui, { mince: sur, plie: pleinEcran() || (sur ? ui.pliePanneau : ui.plie) }));
    const change = h !== dernier;
    if (change) {
      const li = c.querySelector('.liste'), y = li ? li.scrollTop : 0, foc = ombre.activeElement, sel = foc && ['data-geste', 'data-menu', 'data-filtre', 'data-plier', 'data-reprendre'].map((k) => (foc.hasAttribute(k) ? `[${k}="${CSS_ID(foc.getAttribute(k))}"]` : '')).find(Boolean);
      dernier = h; c.innerHTML = h;
      const l2 = c.querySelector('.liste'); if (l2) l2.scrollTop = y;
      if (sel) { const e = c.querySelector(sel); if (e) e.focus({ preventScroll: true }); }
    }
    hote.style.display = h ? 'block' : 'none';
    if (h) { const s = signePlace(); if (change || s !== placeVue || Date.now() - placeAt > 20000) { placer(); placeVue = signePlace(); placeAt = Date.now(); } }
    const b = document.getElementById('vrm-badge'); if (b) b.toggleAttribute('data-taches', !!h);   // la fin du panneau défile au-dessus du bloc
  }
  const CSS_ID = (s) => String(s).replace(/["\\]/g, '\\$&');
  async function lire() {
    if (document.hidden && v) return;
    luAt = Date.now(); const r = await demander({ action: 'lire' });
    if (r && r.ok && r.taches) { const avant = v ? v.par.cours + v.par.attente : 0; v = r.taches; if (!avant) ui.mot = ''; rendre(); }   // pas de réponse : ce qui était montré reste
  }
  const bientot = () => { if (minut) return; minut = setTimeout(() => { minut = null; lire(); }, Math.max(150, 700 - (Date.now() - luAt))); };
  async function geste(quoi) {
    if (ui.vol || !v) return;
    const ids = v.taches.filter((x) => (quoi === 'annuler' ? x.annulable : x.statut !== 'cours' && x.statut !== 'attente')).map((x) => x.id);
    ui.vol = true; ui.menu = ''; ui.mot = ''; rendre();
    const r = await demander({ action: 'geste', quoi, ids });
    ui.vol = false; if (r && r.taches) v = r.taches; if (!(r && r.ok)) ui.mot = (r && r.raison) || T('tch_ko'); ui.filtre = 'tous'; rendre();
  }
  c.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b || b.disabled) { if (ui.menu) { ui.menu = ''; rendre(); } return; }
    if (b.hasAttribute('data-geste')) return geste(b.getAttribute('data-geste'));
    if (b.hasAttribute('data-plier')) { const k = surPanneau() ? 'pliePanneau' : 'plie'; ui[k] = !ui[k]; ui.menu = ''; try { chrome.storage.local.set({ vrmTachesPlie: ui.plie, vrmTachesPliePanneau: ui.pliePanneau }); } catch (_) {} return rendre(); }
    if (b.hasAttribute('data-menu')) { const m = b.getAttribute('data-menu'); ui.menu = ui.menu === m ? '' : m; return rendre(); }
    if (b.hasAttribute('data-filtre')) { ui.filtre = b.getAttribute('data-filtre'); ui.menu = ''; return rendre(); }
    if (b.hasAttribute('data-reprendre')) { ui.vol = true; ui.mot = ''; rendre(); const r = await demander({ action: 'reprendre', id: b.getAttribute('data-reprendre'), confirme: true }); ui.vol = false; if (!(r && r.ok)) ui.mot = (r && r.raison) || T('tch_ko'); rendre(); lire(); }
  });
  c.addEventListener('error', (ev) => { if (ev.target && ev.target.classList && ev.target.classList.contains('vig')) ev.target.replaceWith(Object.assign(document.createElement('span'), { className: 'vig' })); }, true);
  document.addEventListener('click', () => setTimeout(rendre, 250), true);   // le panneau vient peut-être de s'ouvrir ou de se fermer
  c.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ui.menu) { ev.stopPropagation(); ui.menu = ''; rendre(); } });
  document.addEventListener('pointerdown', (ev) => { if (ui.menu && !ev.composedPath().includes(hote)) { ui.menu = ''; rendre(); } }, true);
  window.addEventListener('resize', () => rendre());
  const teinte = (m) => { const clair = m === 'clair' || (m === 'auto' && matchMedia('(prefers-color-scheme: light)').matches); if (clair) hote.setAttribute('data-clair', ''); else hote.removeAttribute('data-clair'); };
  const CLES = ['vrmFile', 'vrmAtelierRepub', 'vrmAtelierProg', 'vrmRepubAttente', 'vrmActionEnCours', 'vrmFavorisCarte', 'vrmTaches'];
  try {
    chrome.storage.local.get(['vrmTachesPlie', 'vrmTachesPliePanneau', 'vrmApparence'], (g) => { void chrome.runtime.lastError; ui.plie = !!(g && g.vrmTachesPlie === true); ui.pliePanneau = !(g && g.vrmTachesPliePanneau === false); teinte(g && g.vrmApparence); rendre(); });
    chrome.storage.onChanged.addListener((ch, zone) => { if (zone !== 'local' || !ch) return; if (ch.vrmApparence) teinte(ch.vrmApparence.newValue); if (CLES.some((k) => ch[k])) bientot(); });
  } catch (_) {}
  (document.documentElement || document.body).appendChild(hote);
  lire();
  // Les heures passent sans qu'aucune clé ne change ; la place aussi (logo déplacé, barre de Vinted).
  const t = setInterval(() => { if (!vivant()) { clearInterval(t); hote.remove(); return; } if (document.hidden) return; if (v && v.taches.length) { rendre(); if (v.par.cours + v.par.attente && Date.now() - luAt > 15000) lire(); } }, 2000);
})();
