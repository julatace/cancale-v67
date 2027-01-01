// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » DANS LE PANNEAU (31 déc., v18-relier-ext, `relierpanneau`) — fichier du panneau ouvert (FICHIERS_PANNEAU).
//  Julien : « relier les achats aux ventes aussi dans l'extension » ; « il n'y a que les articles du compte » (celui de l'onglet).
//  LE tableau de l'app, en deux colonnes : à gauche les achats du compte de l'onglet ; à droite Ventes · En ligne · Préparées
//  (un article de lot = sa ligne). Il touche un achat, puis un article, puis « Oui » : c'est le SEUL geste qui écrit. « Annuler »
//  repose le lien d'avant ; « Délier » retire CE lien. Les autres comptes : un lien vers LE tableau de l'app (vrm.center/?relier=…).
//  Tout est relu par le fond (`relierTableau` / `relierPoser`, background.js) : rien n'est écrit sur ce que la page croit savoir.
//  Textes : clés `rl31_*`, 5 langues, versées dans le dictionnaire du panneau (vrm-ui.js). Styles : VRM_PAGES.css31 (`.rl31*`).
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_RELIER) return;
  const U = globalThis.VRM_UI; if (!U || !U.MOTS) return;
  const L = ['fr', 'en', 'es', 'it', 'de'], M = {
    rl31_titre: ['Relier achats et articles', 'Link purchases and items', 'Vincular compras y artículos', 'Collega acquisti e articoli', 'Einkäufe und Artikel verknüpfen'],
    rl31_relier: ['Relier', 'Link', 'Vincular', 'Collega', 'Verknüpfen'],
    rl31_achats: ['Achats', 'Purchases', 'Compras', 'Acquisti', 'Einkäufe'],
    rl31_ventes: ['Ventes', 'Sales', 'Ventas', 'Vendite', 'Verkäufe'],
    rl31_enligne: ['En ligne', 'Online', 'En línea', 'In vendita', 'Online'],
    rl31_preparees: ['Préparées', 'Prepared', 'Preparados', 'Preparati', 'Vorbereitet'],
    rl31_relie: ['Relié · {a}', 'Linked · {a}', 'Vinculado · {a}', 'Collegato · {a}', 'Verknüpft · {a}'],
    rl31_delier: ['Délier', 'Unlink', 'Desvincular', 'Scollega', 'Trennen'],
    rl31_choisir: ['Touche un achat, puis un article.', 'Tap a purchase, then an item.', 'Toca una compra y luego un artículo.', 'Tocca un acquisto, poi un articolo.', 'Tippe einen Einkauf, dann einen Artikel an.'],
    rl31_question: ['Relier « {a} » à « {b} » ?', 'Link “{a}” to “{b}”?', '¿Vincular «{a}» con «{b}»?', 'Collegare «{a}» a «{b}»?', '„{a}“ mit „{b}“ verknüpfen?'],
    rl31_oui: ['Oui', 'Yes', 'Sí', 'Sì', 'Ja'],
    rl31_non: ['Non', 'No', 'No', 'No', 'Nein'],
    rl31_fait: ['Relié.', 'Linked.', 'Vinculado.', 'Collegato.', 'Verknüpft.'],
    rl31_delie: ['Délié.', 'Unlinked.', 'Desvinculado.', 'Scollegato.', 'Getrennt.'],
    rl31_annuler: ['Annuler', 'Undo', 'Deshacer', 'Annulla', 'Rückgängig'],
    rl31_annule: ['Annulé : le lien d’avant est revenu.', 'Undone: the previous link is back.', 'Deshecho: el vínculo anterior ha vuelto.', 'Annullato: il collegamento precedente è tornato.', 'Rückgängig: die vorherige Verknüpfung ist zurück.'],
    rl31_autres: ['Les autres comptes : dans l’app VRM', 'Other accounts: in the VRM app', 'Las demás cuentas: en la app VRM', 'Gli altri account: nell’app VRM', 'Andere Konten: in der VRM-App'],
    rl31_pas_compte: ['Compte Vinted de l’onglet inconnu : rien n’est relié ici.', 'Vinted account of this tab unknown: nothing is linked here.', 'Cuenta de Vinted de la pestaña desconocida: aquí no se vincula nada.', 'Account Vinted della scheda sconosciuto: qui non si collega nulla.', 'Vinted-Konto dieses Tabs unbekannt: hier wird nichts verknüpft.'],
    rl31_pas_connecte: ['Connecte l’extension à VRM pour relier.', 'Connect the extension to VRM to link.', 'Conecta la extensión a VRM para vincular.', 'Collega l’estensione a VRM per collegare.', 'Verbinde die Erweiterung mit VRM, um zu verknüpfen.'],
    rl31_lecture: ['Lecture impossible : rien n’a changé.', 'Could not read: nothing changed.', 'No se pudo leer: nada ha cambiado.', 'Lettura impossibile: nulla è cambiato.', 'Lesen nicht möglich: nichts wurde geändert.'],
    rl31_pas_ecrit: ['Pas écrit : rien n’a changé.', 'Not saved: nothing changed.', 'No guardado: nada ha cambiado.', 'Non salvato: nulla è cambiato.', 'Nicht gespeichert: nichts wurde geändert.'],
    rl31_lot: ['Lot · prix de l’article à saisir', 'Bundle · item price to enter', 'Lote · precio del artículo por introducir', 'Lotto · prezzo dell’articolo da inserire', 'Paket · Artikelpreis eingeben'],
    rl31_vide: ['Rien ici.', 'Nothing here.', 'Nada aquí.', 'Niente qui.', 'Nichts hier.'],
    rl31_charge: ['Lecture…', 'Reading…', 'Leyendo…', 'Lettura…', 'Wird gelesen…'],
    rl31_fermer: ['Fermer', 'Close', 'Cerrar', 'Chiudi', 'Schließen'],
  };
  for (const [k, v] of Object.entries(M)) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const APP = 'https://vrm.center', LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
  const RE_CIBLE = /^(?:a:\d{4,20}|v:\d{4,20}|ea:[\w-]{1,80})$/;
  const S = { ouvert: false, d: undefined, achat: '', art: '', confirmer: false, dernier: null, msg: '', vol: false, ecrit: false };
  let R0 = null, envoyer = null;
  const court = (t, n = 38) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s || '—'; };
  const vig = (u) => (/^https:\/\/[\w.-]+\//.test(String(u || '')) ? `<img src="${esc(u)}" alt="" width="40" height="40" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<span aria-hidden="true"></span>');
  const articles = () => (S.d && S.d.ok && S.d.compte ? [...S.d.ventes, ...S.d.enligne, ...S.d.preparees] : []);
  const artDe = (c) => articles().find((x) => x.cle === c) || null;
  const achatDe = (tx) => (S.d && S.d.ok && S.d.compte ? S.d.achats.find((a) => a.tx === tx) || null : null);
  const lienApp = (c) => `${APP}/?relier=${encodeURIComponent(RE_CIBLE.test(String(c || '')) ? c : 'tout')}`;
  function demander(m) { return new Promise((ok) => { try { (envoyer || ((x, f) => chrome.runtime.sendMessage({ from: 'vrm-badge', ...x }, (r) => { try { void chrome.runtime.lastError; } catch (_) {} f(r); })))(m, (r) => ok(r || null)); } catch (_) { ok(null); } }); }
  async function charger() {
    S.vol = true; peindre();
    const r = await demander({ action: 'relierTableau' });
    S.vol = false; S.d = r && typeof r === 'object' ? r : { ok: false };
    if (S.achat && !achatDe(S.achat)) S.achat = '';
    if (S.art && !artDe(S.art)) S.art = '';
    peindre(); if (R0) R0.querySelectorAll('[data-rl31-ligne]').forEach((x) => x.remove()); decorer();
  }
  function ouvrir(focus) {
    S.ouvert = true; S.confirmer = false; S.msg = ''; S.dernier = null; S.achat = '';
    S.art = RE_CIBLE.test(String(focus || '')) ? String(focus) : '';
    peindre(); return charger();
  }
  function fermer() { S.ouvert = false; S.confirmer = false; const o = R0 && R0.querySelector('[data-rl31-boite]'); if (o) o.remove(); }
  // Choisir ne fait RIEN d'autre que choisir : seul « Oui » écrit.
  function choisirAchat(tx) { if (!achatDe(tx)) return; S.achat = S.achat === tx ? '' : tx; S.msg = ''; S.confirmer = !!(S.achat && S.art); peindre(); }
  function choisirArticle(c) { if (!artDe(c)) return; S.art = S.art === c ? '' : c; S.msg = ''; S.confirmer = !!(S.achat && S.art); peindre(); }
  async function poser(m, apres) {
    if (S.ecrit) return null; S.ecrit = true; peindre();
    const r = await demander({ action: 'relierPoser', ...m });
    S.ecrit = false;
    if (r && r.ok) { apres(); await charger(); } else { S.msg = T(r && r.code === 'lecture' ? 'rl31_lecture' : 'rl31_pas_ecrit'); peindre(); }
    return r;
  }
  function oui() {
    const a = achatDe(S.achat), x = artDe(S.art); if (!S.confirmer || !a || !x) return Promise.resolve(null);
    const avant = x.lien && x.lien.achat ? x.lien.achat : null, cible = x.cle, achat = a.tx;
    return poser({ geste: 'oui', cible, achat }, () => { S.dernier = { cible, avant, apres: achat }; S.msg = T('rl31_fait'); S.confirmer = false; S.achat = ''; });
  }
  function non() { S.confirmer = false; S.achat = ''; peindre(); }
  function delier(c) {
    const x = artDe(c); if (!x || !x.lien || !x.lien.achat) return Promise.resolve(null);
    const avant = x.lien.achat;
    return poser({ geste: 'delier', cible: c, achat: avant }, () => { S.dernier = { cible: c, avant, apres: null }; S.msg = T('rl31_delie'); });
  }
  // « Annuler » : le lien d'AVANT revient (ou plus aucun lien s'il n'y en avait pas) — un geste plus récent, jamais un effacement.
  function annuler() {
    const d = S.dernier; if (!d) return Promise.resolve(null);
    const m = d.avant ? { geste: 'annuler', op: 'relier', cible: d.cible, achat: d.avant } : { geste: 'annuler', op: 'delier', cible: d.cible, achat: d.apres };
    return poser(m, () => { S.dernier = null; S.msg = T('rl31_annule'); });
  }
  const rangAchat = (a) => `<li><button type="button" class="rl31-r" data-rl31-achat="${esc(a.tx)}" aria-pressed="${S.achat === a.tx}">${vig(a.photo)}<span><b>${esc(court(a.titre, 60))}</b><small>${esc([a.date ? new Date(a.date).toLocaleDateString(LOC[U.langue ? U.langue() : 'fr'] || 'fr-FR', { day: 'numeric', month: 'short' }) : '', a.lot ? T('rl31_lot') : ''].filter(Boolean).join(' · ') || '—')}</small></span></button></li>`;
  const rangArt = (x) => `<li${x.lien ? ' data-rl31-relie' : ''}><button type="button" class="rl31-r" data-rl31-art="${esc(x.cle)}" aria-pressed="${S.art === x.cle}">${vig(x.photo)}<span><b>${esc(court(x.titre, 60))}</b><small>${x.lien ? esc(T('rl31_relie', { a: court(x.lien.titre || x.lien.achat, 30) })) : x.num ? esc('N° ' + x.num) : '&nbsp;'}</small></span></button>${x.lien ? `<button type="button" class="vu-btn vu-sec rl31-d" data-rl31-delier="${esc(x.cle)}">${esc(T('rl31_delier'))}</button>` : ''}</li>`;
  const section = (k, l, f) => `<h3 class="ux-titre">${esc(T(k))}<span>${l.length}</span></h3>${l.length ? `<ul class="rl31-u">${l.map(f).join('')}</ul>` : `<p class="rl31-v">${esc(T('rl31_vide'))}</p>`}`;
  function html() {
    const d = S.d;
    const etat = S.vol && d === undefined ? `<p class="rl31-v" role="status">${esc(T('rl31_charge'))}</p>`
      : !d || !d.ok ? `<p class="rl31-v" role="status" data-rl31-etat="lecture">${esc(T('rl31_lecture'))}</p>`
      : d.connecte === false ? `<p class="rl31-v" role="status" data-rl31-etat="deconnecte">${esc(T('rl31_pas_connecte'))}</p>`
      : !d.compte ? `<p class="rl31-v" role="status" data-rl31-etat="sans-compte">${esc(T('rl31_pas_compte'))}</p>` : '';
    const corps = etat || `<div class="rl31-c"><div class="rl31-col" data-rl31-col="achats">${section('rl31_achats', d.achats, rangAchat)}</div><div class="rl31-col" data-rl31-col="articles">${section('rl31_ventes', d.ventes, rangArt)}${section('rl31_enligne', d.enligne, rangArt)}${section('rl31_preparees', d.preparees, rangArt)}</div></div>`;
    const a = achatDe(S.achat), x = artDe(S.art);
    const pied = S.confirmer && a && x ? `<p class="rl31-q" data-rl31-question>${esc(T('rl31_question', { a: court(a.titre), b: court(x.titre) }))}</p><button type="button" class="vu-btn vu-sec" data-rl31-non>${esc(T('rl31_non'))}</button><button type="button" class="vu-btn vu-plein" data-rl31-oui${S.ecrit ? ' disabled aria-busy="true"' : ''}>${esc(T('rl31_oui'))}</button>`
      : `<p class="rl31-q" role="status">${esc(S.msg || (etat ? '' : T('rl31_choisir')))}</p>${S.dernier ? `<button type="button" class="vu-btn vu-sec" data-rl31-annuler>${esc(T('rl31_annuler'))}</button>` : ''}`;
    return `<div class="rl31-o" data-rl31-boite><div class="rl31-voile" data-rl31-fermer></div><section class="rl31" role="dialog" aria-modal="true" aria-labelledby="rl31-t" data-rl31 data-rl31-compte="${esc((d && d.compte && d.compte.id) || '')}">
      <header class="rl31-h"><span><h2 id="rl31-t">${esc(T('rl31_titre'))}</h2>${d && d.compte && d.compte.nom ? `<small>${esc(d.compte.nom)}</small>` : ''}</span><button type="button" class="rond6 rl31-x" data-rl31-fermer aria-label="${esc(T('rl31_fermer'))}" title="${esc(T('rl31_fermer'))}">×</button></header>
      ${corps}<footer class="rl31-f">${pied}</footer><a class="rl31-autres" href="${esc(lienApp(S.art))}" target="_blank" rel="noopener" data-rl31-app>${esc(T('rl31_autres'))} ›</a></section></div>`;
  }
  function peindre() {
    if (!S.ouvert || !R0) return;
    const hote = R0.querySelector('.vx6') || R0;
    const vieux = R0.querySelector('[data-rl31-boite]');
    const fl = vieux && vieux.querySelector('[data-rl31-col="articles"]'), fa = vieux && vieux.querySelector('[data-rl31-col="achats"]'), sa = [fa && fa.scrollTop, fl && fl.scrollTop];
    const t = document.createElement('div'); t.innerHTML = html(); const n = t.firstElementChild;
    if (vieux) vieux.replaceWith(n); else hote.appendChild(n);
    const a2 = n.querySelector('[data-rl31-col="achats"]'), l2 = n.querySelector('[data-rl31-col="articles"]'); if (a2 && sa[0]) a2.scrollTop = sa[0]; if (l2 && sa[1]) l2.scrollTop = sa[1];
    n.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rl31-fermer],[data-rl31-achat],[data-rl31-art],[data-rl31-oui],[data-rl31-non],[data-rl31-annuler],[data-rl31-delier]'); if (!b) return;
      if (b.hasAttribute('data-rl31-fermer')) fermer();
      else if (b.hasAttribute('data-rl31-achat')) choisirAchat(b.getAttribute('data-rl31-achat'));
      else if (b.hasAttribute('data-rl31-art')) choisirArticle(b.getAttribute('data-rl31-art'));
      else if (b.hasAttribute('data-rl31-oui')) oui();
      else if (b.hasAttribute('data-rl31-non')) non();
      else if (b.hasAttribute('data-rl31-annuler')) annuler();
      else if (b.hasAttribute('data-rl31-delier')) delier(b.getAttribute('data-rl31-delier'));
    });
    n.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } });
  }
  // Les écrans Ventes, Achats, Annonces : « Relier » dans la ligne du titre ; la fiche ouverte d'une vente / annonce dit son lien.
  function decorer() {
    if (!R0) return;
    R0.querySelectorAll('[data-rl31-accueil]').forEach((b) => { if (!b.rl31) { b.rl31 = 1; b.addEventListener('click', (e) => { e.stopPropagation(); ouvrir(''); }); } });   // l'Accueil : le bénéfice sans prix d'achat ouvre ce geste
    const tete = R0.querySelector('.vx6:not([data-page="accueil"]) .tete6');
    if (tete && !tete.querySelector('[data-rl31-ouvrir]')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vu-btn vu-sec rl31-e'; b.setAttribute('data-rl31-ouvrir', ''); b.textContent = T('rl31_relier');
      b.addEventListener('click', () => ouvrir('')); const maj = tete.querySelector('.maj6'); if (maj) tete.insertBefore(b, maj); else tete.appendChild(b);
    }
    R0.querySelectorAll('li[data-ouverte]').forEach((li) => {
      const f = li.querySelector('[data-fiche-b]'), k = f ? String(f.getAttribute('data-fiche-b') || '') : ''; if (!RE_CIBLE.test(k) || li.querySelector('[data-rl31-ligne]')) return;
      const x = artDe(k), div = document.createElement('div'); div.className = 'rl31-ligne'; div.setAttribute('data-rl31-ligne', k);
      div.innerHTML = x && x.lien ? `<span>${esc(T('rl31_relie', { a: court(x.lien.titre || x.lien.achat, 40) }))}</span><button type="button" class="vu-btn vu-sec" data-rl31-delier-f>${esc(T('rl31_delier'))}</button>` : `<button type="button" class="vu-btn vu-sec" data-rl31-relier-f>${esc(T('rl31_relier'))}</button>`;
      div.addEventListener('click', (e) => { if (e.target.closest('[data-rl31-delier-f]')) { S.ouvert = true; peindre(); delier(k); } else if (e.target.closest('[data-rl31-relier-f]')) ouvrir(k); });
      li.appendChild(div);
    });
  }
  // Après chaque rendu du panneau (vrm-badge.js) : `ctx` = { onglet, envoyer? }.
  function lier(R, ctx = {}) {
    R0 = R; if (typeof ctx.envoyer === 'function') envoyer = ctx.envoyer;
    if (!['ventes', 'achats', 'annonces', 'accueil'].includes(ctx.onglet)) { if (S.ouvert) fermer(); return; }
    decorer(); if (S.ouvert) peindre();
    else if (S.d === undefined && R.querySelector('li[data-ouverte]')) charger();
  }
  globalThis.VRM_RELIER = Object.freeze({ lier, ouvrir, fermer, html, _etat: () => S, _choisirAchat: choisirAchat, _choisirArticle: choisirArticle, _oui: oui, _non: non, _annuler: annuler, _delier: delier, _lienApp: lienApp });
})();
