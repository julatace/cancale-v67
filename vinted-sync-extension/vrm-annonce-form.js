// ════════════════════════════════════════════════════════════════════════════
//  LE FORMULAIRE D'UNE ANNONCE (26 déc. — Julien : « le même rendu, avec les catégories et tout ça, quand on modifie une annonce »)
//
//  UN formulaire pour créer (« Photos en vrac », vrm-vrac.js) et modifier (le tiroir du panneau) : photos en grille (glisser,
//  couverture), titre et description avec compteur, catégorie en arbre par étapes avec recherche, puis LES CHAMPS QUE VINTED SERT
//  POUR CETTE CATÉGORIE, dans SON ordre (VRM_VRAC_REGLES.formulaireCategorie, la règle de l'app), prix, colis. Pas encore lus ⇒
//  marque, état, couleur, et c'est dit. Un champ qui disparaît garde sa valeur en mémoire et ne part pas.
//  Ce fichier est une VUE : il montre `v` (la fiche) et prévient (`surChange`) ; rien n'est lu ni envoyé d'ici hors catégories,
//  marques et champs de Vinted (messages du fond). Aucun texte ici : vrm-ui.js, clés `fo9_*`, 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_FORMULAIRE) return;
  const U = globalThis.VRM_UI, R = globalThis.VRM_VRAC_REGLES; if (!U || !R) return;
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const ETATS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
  const COLIS = ['petit', 'moyen', 'grand'];
  const norm = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const plein = (x) => (Array.isArray(x) ? x.length > 0 : String(x == null ? '' : x).trim() !== '');
  const valeursDe = (v) => ({ taille: v.taille, etat: v.etat, marque: v.marque, couleurs: v.couleurs || [], matiere: (v.matieres || [])[0] || '', mesures: v.mesuresCm || {}, attributs: (v.choixVinted && v.choixVinted.attributs) || {} });
  // Ce qui manque pour publier : les champs de toute annonce, puis ce que SA catégorie exige. [{ k, nom }]
  function manque(v, champs, nPhotos) {
    const m = []; const F = R.formulaireCategorie(champs);
    if (!(nPhotos > 0)) m.push('photos'); if (!plein(v.titre)) m.push('titre'); if (String(v.description || '').trim().length < 5) m.push('description'); if (!plein(v.categorie)) m.push('categorie');
    for (const k of ['marque', 'etat']) if (!plein(v[k])) m.push(k);
    if (!(v.couleurs || []).length) m.push('couleur');
    for (const c of R.manqueCategorie(valeursDe(v), champs) || []) if (!m.includes(c.cle)) m.push(c.cle);
    if (F.lu) for (const k of R.valeursQuiPartent(valeursDe(v), champs).refuses) if (!m.includes(k)) m.push(k);   // tapé, mais pas dans la liste de Vinted
    if (!(Number(String(v.prix == null ? '' : v.prix).replace(',', '.')) > 0)) m.push('prix'); if (!COLIS.includes(v.colis)) m.push('colis');
    return m.map((k) => ({ k, nom: nomChamp(k, F) }));
  }
  function nomChamp(k, F) { const c = F && F.champs.find((x) => x.cle === k); if (c && k.startsWith('attr:')) return c.nom || c.code.replace(/_/g, ' '); return T('fo9_' + (k.startsWith('attr:') ? 'champ' : k)); }

  const CSS = `
  .fo9 { display: flex; flex-direction: column; gap: 14px; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); }
  .fo9 * { box-sizing: border-box; }
  .fo9-b { border: 1px solid var(--fo-f); border-radius: 8px; background: var(--fo-1); padding: 14px; display: flex; flex-direction: column; gap: 12px; }
  .fo9-t > .iac-r { width: 44px; height: 44px; margin: -14px 0 -12px 8px; border-color: transparent; }
  .fo9-l { display: flex; flex-direction: column; gap: 6px; min-width: 0; margin: 0; } .fo9-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .fo9-t { display: flex; align-items: baseline; gap: 8px; font: 500 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); } .fo9-t em { font-style: normal; font-size: 12px; } .fo9-t .fo9-k { margin-left: auto; font: 400 12px/18px var(--n-police, system-ui); font-variant-numeric: tabular-nums; }
  .fo9-pi { color: var(--vif); font-weight: 500; } .fo9 .fo9-ia { position: relative; align-self: center; display: grid; place-items: center; flex: none; width: 28px; height: 18px; margin: 0 -6px 0 auto; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--n-encre-2); cursor: pointer; transition: color .2s; } .fo9-k + .fo9-ia.fo9-ia { margin-left: 0; } .fo9-ia::after { content: ''; position: absolute; inset: -13px -8px; } .fo9 .fo9-ia:hover:not(:disabled) { color: var(--vif); } .fo9-ia:focus-visible { outline: 2px solid var(--vif); outline-offset: 2px; } .fo9 .fo9-ia:disabled { opacity: .45; cursor: default; } .fo9 .fo9-ia[data-tourne] { color: var(--vif); opacity: 1; } .fo9-ia[data-tourne] svg { animation: fo9-tour .9s linear infinite; } @keyframes fo9-tour { to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { .fo9-ia svg { animation: none !important; } }
  .fo9 :is(input, textarea, select).fo9-c { width: 100%; min-width: 0; min-height: 44px; margin: 0; padding: 11px 12px; border: 1px solid var(--fo-f2) !important; border-radius: 6px !important; background-color: var(--fo-0) !important; color: var(--n-encre) !important; font: 400 14px/20px var(--n-police, system-ui) !important; box-shadow: none !important; outline: none !important; } .fo9 select.fo9-c option { background: var(--n-fond); color: var(--n-encre); }
  .fo9 textarea.fo9-c { min-height: 132px; resize: vertical; } .fo9 .fo9-c:is(input, textarea, select):focus { border-color: var(--vif) !important; box-shadow: 0 0 0 1px var(--vif) !important; } .fo9 .fo9-c::placeholder { color: var(--n-encre-2); opacity: .8; } .fo9 [data-manque] :is(input, textarea, select).fo9-c { border-color: var(--n-encre-2) !important; }
  .fo9-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
  .fo9-g li { position: relative; aspect-ratio: 3 / 4; border: 1px solid var(--fo-f); border-radius: 6px; overflow: hidden; background: var(--fo-2); cursor: grab; } .fo9-g li[data-sur] { outline: 2px solid var(--vif); outline-offset: -2px; } .fo9-g li[data-sort] img { opacity: .25; }
  .fo9-g img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
  .fo9-g .fo9-cv { position: absolute; left: 6px; bottom: 6px; padding: 2px 7px; border-radius: 4px; background: rgb(10 10 11 / .82); color: #fff; font: 500 11px/16px var(--n-police, system-ui); }
  .fo9-g button { position: absolute; top: 4px; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 4px; background: rgb(10 10 11 / .78); color: #fff; font: 500 14px/28px var(--n-police, system-ui); cursor: pointer; } .fo9-g button::after { content: ""; position: absolute; inset: -8px -2px; } .fo9-g .fo9-x { right: 4px; } .fo9-g .fo9-e { left: 4px; } .fo9-g button:disabled { opacity: .35; cursor: default; }
  .fo9-cases { display: flex; flex-wrap: wrap; gap: 8px; } .fo9-case { min-height: 44px; padding: 0 14px; border: 1px solid var(--fo-f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .fo9-case:hover { background: var(--fo-2); } .fo9-case[aria-pressed="true"] { border-color: var(--vif); box-shadow: inset 0 0 0 1px var(--vif); color: var(--vif); } .fo9-case:disabled { opacity: .5; cursor: default; }
  .fo9-cat { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 48px; padding: 8px 12px; border: 1px solid var(--fo-f2); border-radius: 6px; background: var(--fo-0); color: var(--n-encre); font: 500 14px/20px var(--n-police, system-ui); text-align: left; cursor: pointer; } .fo9-cat span { flex: 1; min-width: 0; } .fo9-cat[aria-expanded="true"] { border-color: var(--vif); } .fo9-cat svg { flex: none; }
  .fo9-ar { border: 1px solid var(--fo-f2); border-radius: 6px; overflow: hidden; background: var(--fo-0); } .fo9-ar > .fo9-c { border: 0 !important; border-bottom: 1px solid var(--fo-f) !important; border-radius: 0 !important; box-shadow: none !important; }
  .fo9-fil { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 4px 8px; border-bottom: 1px solid var(--fo-f); } .fo9-fil button { min-height: 36px; padding: 0 6px; border: 0; border-radius: 4px; background: transparent; color: var(--n-encre-2); font: 500 13px/20px var(--n-police, system-ui); cursor: pointer; } .fo9-fil button:last-of-type { color: var(--n-encre); }
  .fo9-no { margin: 0; padding: 0; list-style: none; max-height: 264px; overflow-y: auto; overscroll-behavior: contain; } .fo9-no button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--fo-f); background: transparent; color: var(--n-encre); font: 400 14px/20px var(--n-police, system-ui); text-align: left; cursor: pointer; } .fo9-no li:last-child button { border-bottom: 0; } .fo9-no button:hover { background: var(--fo-2); } .fo9-no button span { flex: 1; } .fo9-no button[aria-pressed="true"] { color: var(--vif); }
  .fo9-p { margin: 0; font: 400 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); } .fo9-p.pad { padding: 12px; } .fo9-v { color: var(--n-encre); font-weight: 600; }
  .fo9-pr { position: relative; } .fo9-pr::after { content: "€"; position: absolute; right: 12px; top: 12px; color: var(--n-encre-2); } .fo9-pr .fo9-c { padding-right: 30px !important; } .fo9-pr[data-u="cm"]::after { content: "cm"; }
  :is(.fo9, .vc9, .pa9, .rt9) { --fo-f: color-mix(in srgb, var(--n-encre) 12%, transparent); --fo-f2: color-mix(in srgb, var(--n-encre) 22%, transparent); --fo-0: color-mix(in srgb, var(--n-encre) 2%, transparent); --fo-1: transparent; --fo-2: color-mix(in srgb, var(--n-encre) 7%, transparent); }
  @media (max-width: 760px) { .fo9-g { grid-template-columns: repeat(4, minmax(0, 1fr)); } .fo9 :is(input, textarea, select).fo9-c { font-size: 16px !important; } }`;

  // creer({ demander(message, cb), rendre(), surChange(v, quoi), couleurs? }) ⇒ { html(v, o), lier(racine, v, o), manque }
  //   o : { photos: [{ id, src }], champs, etatChamps ('lu'|'lecture'|'pas-lu'|''), fige: { champ: true }, sansPhotos, retirer: 'une'|'' , sort: id }
  function creer({ demander, rendre, surChange }) {
    let arbre = null, tour = 0, marques = null, couleurs = null, ouvreMarque = false, glisse = '', focusQ = false;
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    function chargerCouleurs() { if (couleurs !== null) return; couleurs = []; dem({ action: 'vracChercher', quoi: 'couleurs' }, (r) => { couleurs = r && r.ok ? r.couleurs : []; rendre(); }); }
    function chargerArbre(chemin, q) {
      const t = ++tour; arbre = { etat: arbre && arbre.noeuds ? 'ok' : 'lecture', chemin: chemin || [], q: q || '', noeuds: arbre && arbre.noeuds, feuilles: arbre && arbre.feuilles }; if (!arbre.noeuds && !arbre.feuilles) rendre();
      dem({ action: 'pretCategories', chemin: chemin || [], q: q || '' }, (r) => { if (!arbre || t !== tour) return; arbre = !r || !r.ok ? { etat: 'absent', chemin: [], q: '' } : r.feuilles ? { etat: 'ok', q: r.q, feuilles: r.feuilles, chemin: [] } : { etat: 'ok', q: '', chemin: r.chemin || [], noeuds: r.noeuds || [] }; rendre(); });
    }
    // (27 déc., Julien : « une flèche qui régénère ») `o.refaire` : une flèche par champ que l'IA sait remplir ; `o.parIa` : ce qu'elle a posé, dit « IA ».
    const AVEC_IA = ['titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleur', 'matiere'];
    const lib = (k, nom, o, plus = '') => `<span class="fo9-t">${esc(nom)}${(o.verifier || []).includes(k) ? `<em class="fo9-v" data-fo9-verifier="${esc(k)}">${esc(T('fo9_verifier'))}</em>` : (o.parIa || []).includes(k) ? `<em class="fo9-pi" data-fo9-par-ia="${esc(k)}">${esc(T('fo9_par_ia'))}</em>` : ''}${plus}${o.refaire && AVEC_IA.includes(k) ? `<button type="button" class="fo9-ia" data-fo9-refaire="${esc(k)}" title="${esc(T('fo9_refaire', { c: nom }))}" aria-label="${esc(T('fo9_refaire', { c: nom }))}"${o.refait === k ? ' data-tourne' : ''}${o.refaireOccupe ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/></svg></button>` : ''}</span>`;
    const ligne = (k, nom, corps, o, plus) => `<div class="fo9-l" data-fo9-champ="${esc(k)}"${(o.manque || []).some((m) => m.k === k) ? ' data-manque' : ''}>${lib(k, nom, o, plus)}${corps}</div>`;
    const off = (o, k) => (o.occupe || (o.fige && o.fige[k]) ? ' disabled' : '');
    // Une liste de Vinted : des cases quand elle est courte, un menu sinon.
    function choix(k, nom, options, valeur, o, { multi = false, vide = true, max = 1 } = {}) {
      const l = (Array.isArray(valeur) ? valeur : [valeur]).filter(plein); const a = (x) => l.some((y) => norm(y) === norm(x.t) || String(y) === String(x.id));
      const inconnue = !multi && l[0] && !options.some(a) ? l[0] : '';
      if (multi || options.length <= 6) return ligne(k, nom, `<div class="fo9-cases" role="group" aria-label="${esc(nom)}">${options.map((x) => `<button type="button" class="fo9-case" data-fo9-case="${esc(k)}" data-v="${esc(x.v)}" aria-pressed="${a(x)}"${off(o, k)}${multi && !a(x) && l.length >= max ? ' disabled' : ''}>${esc(x.t)}</button>`).join('')}</div>`, o);
      return ligne(k, nom, `<select class="fo9-c" data-fo9-menu="${esc(k)}" aria-label="${esc(nom)}"${off(o, k)}>${vide || !l.length ? `<option value="">${esc(T('fo9_choisir'))}</option>` : ''}${inconnue ? `<option value="${esc(inconnue)}" selected>${esc(inconnue)}</option>` : ''}${options.map((x) => `<option value="${esc(x.v)}"${a(x) ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}</select>`, o);
    }
    const opts = (l) => l.map((x) => (typeof x === 'string' ? { id: '', t: x, v: x } : { id: x.id, t: x.t, v: x.t }));
    function champCategorie(c, v, o) {
      const nom = nomChamp(c.cle, { champs: [c] });
      if (c.cle === 'marque') {
        const sug = ouvreMarque && marques && marques.length ? `<ul class="fo9-no" data-fo9-marques style="border:1px solid var(--fo-f2);border-radius:6px">${marques.map((m) => `<li><button type="button" data-fo9-marque="${esc(m.id)}" data-nom="${esc(m.t)}"><span>${esc(m.t)}</span></button></li>`).join('')}</ul>` : '';
        return ligne('marque', nom, `<input class="fo9-c" type="text" maxlength="60" autocomplete="off" data-fo9="marque" value="${esc(v.marque || '')}" aria-label="${esc(nom)}"${off(o, 'marque')}>${sug}`, o);
      }
      if (c.cle === 'etat') return choix('etat', nom, opts(c.options.length ? c.options : ETATS), v.etat, o, { vide: false });
      if (c.cle === 'couleur') { chargerCouleurs(); const l = c.options.length ? c.options : couleurs || []; const deux = (i) => `<select class="fo9-c" data-fo9-couleur="${i}" aria-label="${esc(T(i ? 'fo9_couleur2' : 'fo9_couleur'))}"${off(o, 'couleur')}><option value="">${esc(T(i ? 'fo9_aucune' : 'fo9_choisir'))}</option>${opts(l).map((x) => `<option value="${esc(x.v)}"${norm((v.couleurs || [])[i]) === norm(x.t) ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}${(v.couleurs || [])[i] && !opts(l).some((x) => norm(x.t) === norm(v.couleurs[i])) ? `<option selected>${esc(v.couleurs[i])}</option>` : ''}</select>`; return ligne('couleur', nom, `<div class="fo9-2">${deux(0)}${deux(1)}</div>`, o); }
      if (c.cle === 'taille') return c.options.length ? choix('taille', nom, opts(c.options), v.taille, o) : ligne('taille', nom, `<input class="fo9-c" type="text" maxlength="30" data-fo9="taille" value="${esc(v.taille || '')}" aria-label="${esc(nom)}"${off(o, 'taille')}>`, o);
      if (c.cle === 'matiere') return choix('matiere', nom, opts(c.options), (v.matieres || [])[0], o);
      if (c.cle === 'mesures') return `<div class="fo9-2" data-fo9-mesures>${R.formulaireCategorie(o.champs).mesures.map((k) => ligne('mesures', T('fo9_' + k), `<span class="fo9-pr" data-u="cm"><input class="fo9-c" type="text" inputmode="decimal" maxlength="6" data-fo9-mesure="${k}" value="${esc(((v.mesuresCm || {})[k]) || '')}" aria-label="${esc(T('fo9_' + k))}"${off(o, 'mesures')}></span>`, o)).join('')}</div>`;
      const ids = (((v.choixVinted || {}).attributs || {})[c.code] || []).map(String), l = c.options.map((x) => ({ id: x.id, t: x.t, v: String(x.id) }));
      return l.length ? choix(c.cle, nom, l, ids, o, { multi: c.multi, max: c.max }) : ligne(c.cle, nom, `<p class="fo9-p">${esc(T('fo9_sur_vinted'))}</p>`, o);
    }
    function photosHtml(o) {
      const l = o.photos || []; if (o.sansPhotos) return '';
      return `<section class="fo9-b" data-fo9-bloc="photos">${lib('photos', T('fo9_photos'), o, `<span class="fo9-k">${l.length}/20</span>`)}<ul class="fo9-g" data-fo9-photos="${l.length}">${l.map((p, i) => `<li draggable="${o.occupe ? 'false' : 'true'}" data-fo9-photo="${esc(p.id)}"${o.sort === p.id ? ' data-sort' : ''}>${p.src ? `<img src="${esc(p.src)}" alt="${esc(T('fo9_photo_n', { n: i + 1 }))}" referrerpolicy="no-referrer" decoding="async">` : ''}${i ? `<button type="button" class="fo9-e" data-fo9-couv="${esc(p.id)}" title="${esc(T('fo9_en_couv'))}" aria-label="${esc(T('fo9_en_couv'))}"${o.occupe ? ' disabled' : ''}>★</button>` : `<span class="fo9-cv">${esc(T('fo9_couverture'))}</span>`}${o.retirer && !(o.retirer === 'une' && i === 0) ? `<button type="button" class="fo9-x" data-fo9-retirer="${esc(p.id)}" aria-pressed="${o.sort === p.id}" aria-label="${esc(T('fo9_retirer', { n: i + 1 }))}"${o.occupe || (o.retirer === 'une' && o.sort && o.sort !== p.id) ? ' disabled' : ''}>${o.sort === p.id ? '+' : '×'}</button>` : ''}</li>`).join('')}</ul><p class="fo9-p">${esc(T('fo9_glisser'))}</p></section>`;
    }
    function arbreHtml(v) {
      if (!arbre) return '';
      const fil = arbre.q ? '' : `<div class="fo9-fil"><button type="button" data-fo9-fil="-1">${esc(T('fo9_tout'))}</button>${(arbre.chemin || []).map((x, i) => `<span aria-hidden="true">›</span><button type="button" data-fo9-fil="${i}">${esc(x)}</button>`).join('')}</div>`;
      const c = arbre.etat === 'lecture' ? `<p class="fo9-p pad" role="status">${esc(T('fo9_lecture'))}</p>` : arbre.etat === 'absent' ? `<p class="fo9-p pad" role="status" data-fo9-arbre-absent>${esc(T('fo9_cat_absente'))}</p>`
        : arbre.feuilles ? (arbre.feuilles.length ? `<ul class="fo9-no">${arbre.feuilles.map((f) => `<li><button type="button" data-fo9-feuille="${esc(f.chemin)}" data-id="${esc(f.id)}" aria-pressed="${norm(f.chemin) === norm(v.categorie)}"><span>${esc(String(f.chemin).replace(/ > /g, ' › '))}</span></button></li>`).join('')}</ul>` : `<p class="fo9-p pad">${esc(T('fo9_cat_rien'))}</p>`)
          : `<ul class="fo9-no">${(arbre.noeuds || []).map((n) => `<li><button type="button" data-fo9-noeud="${esc(n.titre)}" data-feuille="${n.feuille ? 1 : 0}"><span>${esc(n.titre)}</span>${n.feuille ? '' : '<i aria-hidden="true">›</i>'}</button></li>`).join('')}</ul>`;
      return `<div class="fo9-ar" data-fo9-arbre><input class="fo9-c" type="search" data-fo9-q value="${esc(arbre.q || '')}" placeholder="${esc(T('fo9_chercher'))}" aria-label="${esc(T('fo9_chercher'))}">${fil}${c}</div>`;
    }
    function html(v, o0) {
      const o = Object.assign({ photos: [], champs: null, etatChamps: '', verifier: v.verifier || [] }, o0 || {}); o.manque = o.montrerManque ? manque(v, o.champs, o.photos.length) : [];
      const F = R.formulaireCategorie(o.champs);
      const nb = (k, max) => `<span class="fo9-k" data-fo9-n="${k}">${String(v[k] || '').length}/${max}</span>`;
      const chemin = String(v.categorie || '').split(/\s*>\s*/).filter(Boolean);
      const cat = `<button type="button" class="fo9-cat" data-fo9-cat aria-expanded="${!!arbre}"${off(o, 'categorie')}><span>${chemin.length ? `${esc(chemin.slice(0, -1).map((x) => x + ' › ').join(''))}<b>${esc(chemin[chemin.length - 1])}</b>` : esc(T('fo9_choisir'))}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${arbre ? 'm6 15 6-6 6 6' : 'm9 6 6 6-6 6'}"/></svg></button>${arbreHtml(v)}`;
      const note = plein(v.categorie) && !F.lu ? `<p class="fo9-p" role="status" data-fo9-champs="${esc(o.etatChamps || 'pas-lu')}">${esc(T('fo9_lit'))}${o.etatChamps === 'pas-lu' ? ` <button type="button" class="vu-lien" data-fo9-relire>${esc(T('fo9_relire'))}</button>` : ''}</p>` : '';
      return `<div class="fo9" data-fo9-form data-fo9-lu="${F.lu ? 1 : 0}" data-fo9-codes="${esc(F.champs.map((c) => c.cle).join(' '))}">${photosHtml(o)}
        <section class="fo9-b" data-fo9-bloc="texte">${ligne('titre', T('fo9_titre'), `<input class="fo9-c" type="text" maxlength="100" data-fo9="titre" value="${esc(v.titre || '')}" aria-label="${esc(T('fo9_titre'))}"${off(o, 'titre')}>`, o, ((o.refaire && o.refaire.titre) || '') + nb('titre', 100))}${ligne('description', T('fo9_description'), `<textarea class="fo9-c" maxlength="5000" data-fo9="description" aria-label="${esc(T('fo9_description'))}"${off(o, 'description')}>${esc(v.description || '')}</textarea>`, o, ((o.refaire && o.refaire.description) || '') + nb('description', 5000))}</section>
        <section class="fo9-b" data-fo9-bloc="categorie">${ligne('categorie', T('fo9_categorie'), cat, o)}${note}${F.champs.map((c) => champCategorie(c, v, o)).join('')}</section>
        <section class="fo9-b" data-fo9-bloc="prix"><div class="fo9-2">${ligne('prix', T('fo9_prix'), `<span class="fo9-pr"><input class="fo9-c" type="text" inputmode="decimal" maxlength="9" data-fo9="prix" value="${esc(v.prix == null ? '' : String(v.prix).replace('.', ','))}" aria-label="${esc(T('fo9_prix'))}"${off(o, 'prix')}></span>`, o)}${choix('colis', T('fo9_colis'), COLIS.map((k) => ({ id: k, t: T('fo9_colis_' + k), v: k })), v.colis, o)}</div></section></div>`;
    }
    function lier(E, v, o) {
      const f = E.querySelector('[data-fo9-form]'); if (!f || f.__lie) return; f.__lie = true; const q = (s, fn) => f.querySelectorAll(s).forEach(fn);
      const vu = (k) => { if (Array.isArray(v.verifier)) v.verifier = v.verifier.filter((x) => x !== k); };
      const dire = (k, redessiner) => { vu(k); surChange(v, k); if (redessiner) rendre(); };
      let tm = 0;
      q('[data-fo9]', (e) => e.addEventListener('input', () => {
        const k = e.getAttribute('data-fo9'); if (k === 'prix') { const p = e.value.replace(/[^\d.,]/g, ''); if (p !== e.value) e.value = p; }
        v[k] = e.value; const n = f.querySelector(`[data-fo9-n="${k}"]`); if (n) n.textContent = `${e.value.length}/${e.maxLength}`;
        if (k === 'marque') { const c = v.choixVinted || (v.choixVinted = { attributs: {} }); delete c.brand_id; delete c.brand; clearTimeout(tm); tm = setTimeout(() => dem({ action: 'vracChercher', quoi: 'marques', q: e.value }, (r) => { if (v.marque !== e.value) return; marques = r && r.ok ? r.marques : []; ouvreMarque = marques.length > 0 && !marques.some((m) => m.t === v.marque); const a = f.getRootNode().activeElement === e, i = e.selectionStart; rendre(); if (a) { const e2 = (E.isConnected ? E : f.getRootNode()).querySelector('[data-fo9="marque"]'); if (e2) { e2.focus({ preventScroll: true }); try { e2.setSelectionRange(i, i); } catch (_) {} } } }), 260); }
        dire(k, false);
      }));
      q('[data-fo9-marque]', (b) => b.addEventListener('click', () => { v.marque = b.getAttribute('data-nom'); const c = v.choixVinted || (v.choixVinted = { attributs: {} }); c.brand_id = Number(b.getAttribute('data-fo9-marque')); c.brand = v.marque; ouvreMarque = false; marques = null; dire('marque', true); }));
      const poser = (k, x) => { if (k === 'matiere') v.matieres = x ? [x] : []; else if (k.startsWith('attr:')) { const c = v.choixVinted || (v.choixVinted = {}); const a = c.attributs || (c.attributs = {}); a[k.slice(5)] = x ? [Number(x)] : []; } else v[k] = x; };
      q('[data-fo9-menu]', (e) => e.addEventListener('change', () => { const k = e.getAttribute('data-fo9-menu'); poser(k, e.value); dire(k, true); }));
      q('[data-fo9-case]', (b) => b.addEventListener('click', () => {
        const k = b.getAttribute('data-fo9-case'), x = b.getAttribute('data-v'), on = b.getAttribute('aria-pressed') === 'true'; const F = R.formulaireCategorie(o.champs).champs.find((c) => c.cle === k);
        if (F && F.multi) { const c = v.choixVinted || (v.choixVinted = {}); const a = c.attributs || (c.attributs = {}); const l = (a[F.code] || []).map(Number); a[F.code] = on ? l.filter((y) => y !== Number(x)) : [...l, Number(x)].slice(0, F.max); } else poser(k, on && k !== 'etat' && k !== 'colis' ? '' : x);
        dire(k, true);
      }));
      q('[data-fo9-couleur]', (e) => e.addEventListener('change', () => { const l = (v.couleurs || []).slice(0, 2); l[Number(e.getAttribute('data-fo9-couleur'))] = e.value; v.couleurs = [...new Set(l.filter(Boolean))]; dire('couleur', true); }));
      q('[data-fo9-mesure]', (e) => e.addEventListener('input', () => { const p = e.value.replace(/[^\d.,]/g, ''); if (p !== e.value) e.value = p; v.mesuresCm = Object.assign({}, v.mesuresCm || {}, { [e.getAttribute('data-fo9-mesure')]: e.value }); dire('mesures', false); }));
      const cat = f.querySelector('[data-fo9-cat]'); if (cat) cat.addEventListener('click', () => { if (arbre) { arbre = null; rendre(); } else { const c = String(v.categorie || '').split(/\s*>\s*/).filter(Boolean); chargerArbre(c.slice(0, -1), ''); } });
      const choisir = (chemin, id) => { arbre = null; v.categorie = chemin; v.catalogId = id || ''; dire('categorie', true); };   // le reste de la fiche reste en mémoire (champsCategorie)
      q('[data-fo9-noeud]', (b) => b.addEventListener('click', () => { const c = [...(arbre.chemin || []), b.getAttribute('data-fo9-noeud')]; if (b.getAttribute('data-feuille') === '1') choisir(c.join(' > '), ''); else { arbre.noeuds = null; chargerArbre(c, ''); } }));
      q('[data-fo9-feuille]', (b) => b.addEventListener('click', () => choisir(b.getAttribute('data-fo9-feuille'), b.getAttribute('data-id'))));
      q('[data-fo9-fil]', (b) => b.addEventListener('click', () => { const i = Number(b.getAttribute('data-fo9-fil')); chargerArbre(i < 0 ? [] : arbre.chemin.slice(0, i + 1), ''); }));
      const cq = f.querySelector('[data-fo9-q]'); if (cq) { let t = 0; if (focusQ) { cq.focus({ preventScroll: true }); cq.setSelectionRange(cq.value.length, cq.value.length); } cq.addEventListener('input', () => { clearTimeout(t); const x = cq.value; t = setTimeout(() => { const y = x.trim(); if (y.length === 1) return; focusQ = true; chargerArbre([], y); }, 260); }); cq.addEventListener('blur', () => { if (cq.isConnected) focusQ = false; }); cq.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); arbre = null; rendre(); } }); }
      q('[data-fo9-refaire]', (b) => b.addEventListener('click', () => { if (o.surRefaire) o.surRefaire(b.getAttribute('data-fo9-refaire')); }));
      const rl = f.querySelector('[data-fo9-relire]'); if (rl) rl.addEventListener('click', () => surChange(v, 'relire-champs'));
      // Les photos : glisser une photo devant une autre ; ★ ⇒ couverture.
      const ordre = () => (o.photos || []).map((p) => p.id), poserOrdre = (l) => { if (o.surOrdre) o.surOrdre(l); };
      q('[data-fo9-photo]', (li) => {
        const id = li.getAttribute('data-fo9-photo');
        li.addEventListener('dragstart', (e) => { glisse = id; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); } catch (_) {} });
        li.addEventListener('dragover', (e) => { if (!glisse || glisse === id) return; e.preventDefault(); li.setAttribute('data-sur', ''); }); li.addEventListener('dragleave', () => li.removeAttribute('data-sur')); li.addEventListener('dragend', () => { glisse = ''; });
        li.addEventListener('drop', (e) => { if (!glisse) return; e.preventDefault(); e.stopPropagation(); const l = ordre().filter((x) => x !== glisse); const av = ordre(); l.splice(av.indexOf(glisse) < av.indexOf(id) ? l.indexOf(id) + 1 : l.indexOf(id), 0, glisse); glisse = ''; poserOrdre(l); });
      });
      q('[data-fo9-couv]', (b) => b.addEventListener('click', () => { const id = b.getAttribute('data-fo9-couv'); poserOrdre([id, ...ordre().filter((x) => x !== id)]); }));
      q('[data-fo9-retirer]', (b) => b.addEventListener('click', () => { if (o.surRetirer) o.surRetirer(b.getAttribute('data-fo9-retirer')); }));
    }
    return { html, lier, fermer: () => { arbre = null; ouvreMarque = false; marques = null; } };
  }
  globalThis.VRM_FORMULAIRE = Object.freeze({ creer, manque, valeursDe, CSS });
})();
