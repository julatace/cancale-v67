// Pictos au trait (24 × 24), dessinés pour les maquettes : aucun dessin de chaussure.
(function () {
  const P = {
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 9v6M11 9v6M14 9v6M17 9v6"/>',
    cherche: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    bulle: '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1.3-4A7.5 7.5 0 1 1 20 11.5Z"/>',
    moi: '<circle cx="12" cy="9" r="3.5"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/>',
    chevron: '<path d="m9.5 6 6 6-6 6"/>',
    retour: '<path d="m14.5 6-6 6 6 6"/>',
    bas: '<path d="m7 10 5 5 5-5"/>',
    imprime: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    soleil: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 7V5M6.3 9.3 5 8M17.7 9.3 19 8"/>',
    boite: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    sac: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
    panier: '<path d="M3 4h2l2.2 11h11l2-8H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
    euro: '<path d="M17.5 6.5A7 7 0 1 0 17.5 17.5"/><path d="M4 10h9M4 14h9"/>',
    filtre: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    tri: '<path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3"/>',
    plusieurs: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    micro: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5"/>',
    camion: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
    coche: '<path d="m6 12.5 4 4 8-9"/>',
    attention: '<path d="M12 4 3 19h18L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
    question: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.5a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 2-2.2 3.4M12 16.8h.01"/>',
    cadenas: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    coeur: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    place: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11Z"/><circle cx="12" cy="10" r="2.2"/>',
    tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8-9-9Z"/><circle cx="8" cy="9" r="1.3"/>',
    horloge: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    ext: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/><path d="M14 4h6v6M20 4l-9 9"/>',
  };
  const s = Object.entries(P).map(([k, v]) => `<symbol id="${k}" viewBox="0 0 24 24">${v}</symbol>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${s}</svg>`);
})();
// La barre d'onglets, la même partout : <nav class="onglets" data-actif="ventes" data-ventes="30"></nav>
(function () {
  document.querySelectorAll('nav.onglets').forEach((n) => {
    const a = n.dataset.actif, nv = n.dataset.ventes;
    const o = (cle, ic, lib, pas) => `<button class="onglet" ${a === cle ? 'aria-current="page"' : ''} aria-label="${lib}"><svg class="i"><use href="#${ic}"/></svg>${lib}${pas ? `<span class="pastille num">${pas}</span>` : ''}</button>`;
    n.innerHTML = o('journee', 'soleil', 'Aujourd’hui') + o('annonces', 'boite', 'Annonces') + '<button class="plus" aria-label="Ajouter"><svg class="i"><use href="#plus"/></svg></button>' + o('ventes', 'sac', 'Ventes', nv) + o('achats', 'panier', 'Achats') + o('argent', 'euro', 'Argent');
  });
})();
