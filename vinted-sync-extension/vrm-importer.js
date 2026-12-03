// ════════════════════════════════════════════════════════════════════════════
//  « IMPORTER DES PHOTOS PRÉPARÉES » — L'ONGLET VRM DE LA PAGE « VENDRE » (ext. 5.480.0, 1er déc. — `importerphotos`)
//
//  Julien (1er déc.) : « je veux être sûr que l'app reconnaisse l'annonce. Quand on est sur Vinted et qu'on publie, je
//  veux un onglet qui propose d'importer les photos qu'on avait préparées dans VRM. » Puis : « après, quand on publie,
//  l'app demande si on va mettre sur un autre site, sinon elle supprime ».
//  Sur SA page « Vendre » (vinted.fr `/items/new` ; Leboncoin « Déposer une annonce » ; Vestiaire « Vendre ») : un petit
//  onglet « VRM » en bas à droite. Il ouvre la liste de SES dossiers en attente (compte de l'onglet sur Vinted) : photo,
//  N°, nombre de photos, modèle. Un toucher ⇒ TOUTES les photos du dossier, dans SON ordre (jusqu'au maximum du site),
//  posées dans le champ de photos de la page — comme s'il les avait choisies ; la page les envoie. Puis, sur SON OK,
//  titre, description (et sa référence) et prix ; la catégorie Vinted seulement si elle est certaine. Le reste est nommé.
//  JAMAIS « Publier » : c'est son geste. La reconnaissance de l'annonce publiée se fait dans le fond (background.js,
//  `noterPublication` : par l'ONGLET et les photos envoyées — jamais un titre).
//  Après une publication reliée : LA question, une fois — « Publier aussi ailleurs ? Leboncoin · eBay · Vestiaire · Non ».
//  « Non » : les photos du dossier seront effacées, avec « Annuler » quelques secondes avant (rien ne part pendant).
//  Style : la feuille commune (VRM_UI), gris foncé de l'app ; cibles ≥ 44 px ; textes en 5 langues (`im_*`).
//  Aucune requête vers le site ici ; aucune donnée lue de la page hors des champs du formulaire.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.__vrmImporter) return;
  globalThis.__vrmImporter = true;
  const UI = globalThis.VRM_UI || null;
  if (!UI) return;
  const T = UI.T, esc = UI.esc;
  const H = location.hostname;
  const SITE = /(^|\.)vinted\.(fr|com|it|de)$/.test(H) ? 'vinted' : /(^|\.)leboncoin\.fr$/.test(H) ? 'leboncoin' : /(^|\.)vestiairecollective\.com$/.test(H) ? 'vestiaire' : '';
  if (!SITE) return;
  const estVente = () => {
    const p = location.pathname;
    if (SITE === 'vinted') return /^\/items\/new\/?$/.test(p);
    if (SITE === 'leboncoin') return /\/deposer-une-annonce/i.test(p) && !/\/(confirmation|options)/i.test(p);
    return /smart-listing|\/sell\b|\/vendre/i.test(p);
  };
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const demander = (msg) => new Promise((res) => {
    if (!vivant()) return res(null);
    try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-importer' }, msg), (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); }
  });
  const NOM_SITE = { leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective', vinted: 'Vinted' };
  const NOM_CHAMP = { categorie: 'im_c_categorie', marque: 'im_c_marque', taille: 'im_c_taille', etat: 'im_c_etat', couleurs: 'im_c_couleurs', colis: 'im_c_colis' };

  // ── LA PIÈCE : un hôte, une ombre OUVERTE (lisible par les bancs), le gris foncé de l'app ────────────────────────────
  let hote = null, racine = null;
  const CSS = `
  :host{all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483000;display:block;font-family:var(--vu-police)}
  *{box-sizing:border-box;margin:0;font-family:var(--vu-police)}
  .onglet{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 8px;border-radius:24px;cursor:pointer;
    background:var(--n-carte);color:var(--n-encre);border:1px solid var(--n-bord);box-shadow:0 1px 2px rgb(0 0 0/.3),0 14px 32px -12px rgb(0 0 0/.6);font:600 15px/1.2 var(--vu-police)}
  .onglet:focus-visible,.b:focus-visible,.r:focus-visible,.x:focus-visible{outline:none;box-shadow:0 0 0 3px var(--n-encre-3)}
  .logo{display:inline-grid;place-items:center;height:32px;min-width:32px;padding:0 8px;border-radius:16px;background:var(--n-plein);color:var(--n-sur-plein);font:800 12px/1 var(--vu-police);letter-spacing:.05em}
  .tiroir{position:fixed;right:16px;bottom:16px;width:min(400px,calc(100vw - 32px));max-height:min(640px,calc(100vh - 32px));display:flex;flex-direction:column;
    background:var(--n-fond);color:var(--n-encre);border:1px solid var(--n-bord);border-radius:22px;box-shadow:0 1px 2px rgb(0 0 0/.3),0 40px 80px -28px rgb(0 0 0/.75);overflow:hidden}
  @media (max-width:560px){.tiroir{left:0;right:0;bottom:0;width:100vw;max-height:82vh;border-radius:22px 22px 0 0;border-left:0;border-right:0;border-bottom:0}
    :host{right:12px;bottom:12px}}
  .tete{display:flex;align-items:center;gap:10px;padding:12px 8px 8px 16px}
  .tete h2{flex:1;font:700 17px/1.25 var(--vu-police);color:var(--n-encre)}
  .x{all:unset;box-sizing:border-box;display:grid;place-items:center;width:44px;height:44px;border-radius:22px;cursor:pointer;color:var(--n-encre-2)}
  .x svg{width:20px;height:20px}
  .sous{padding:0 16px 10px;font:500 13px/1.4 var(--vu-police);color:var(--n-encre-2)}
  .corps{overflow:auto;padding:0 12px 12px;overscroll-behavior:contain}
  .liste{display:flex;flex-direction:column;background:var(--n-carte);border-radius:16px;border:1px solid var(--n-trait);overflow:hidden}
  .r{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:72px;padding:8px 12px;cursor:pointer;color:var(--n-encre)}
  .r + .r{border-top:1px solid var(--n-trait)}
  .r[aria-pressed="true"]{background:var(--n-appui)}
  .vig{flex:none;width:56px;height:56px;border-radius:12px;background:var(--n-carte-2);object-fit:cover;display:block}
  .vig.vide{display:grid;place-items:center;color:var(--n-encre-3);font:600 11px/1 var(--vu-police)}
  .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
  .m{font:600 15px/1.3 var(--vu-police);color:var(--n-encre);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .s{font:500 13px/1.3 var(--vu-police);color:var(--n-encre-2);font-variant-numeric:tabular-nums}
  .n{flex:none;display:inline-flex;align-items:baseline;gap:2px;padding:6px 10px;border-radius:10px;background:linear-gradient(180deg,var(--n-carte-2),var(--n-carte));
    border:1px solid var(--n-bord);box-shadow:inset 0 1px 0 rgb(255 255 255/.08);font:700 16px/1 var(--vu-police);color:var(--n-encre);font-variant-numeric:tabular-nums}
  .n small{font:600 10px/1 var(--vu-police);color:var(--n-encre-2)}
  .pied{display:flex;flex-direction:column;gap:8px;padding:12px 16px 16px;border-top:1px solid var(--n-trait);background:var(--n-fond)}
  .b{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border-radius:24px;cursor:pointer;
    font:600 15px/1.2 var(--vu-police);text-align:center}
  .b.plein{background:var(--n-plein);color:var(--n-sur-plein)}
  .b.sec{background:var(--n-carte-2);color:var(--n-encre);border:1px solid var(--n-bord)}
  .b[disabled]{opacity:.55;cursor:default}
  .grille{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .dit{font:500 14px/1.4 var(--vu-police);color:var(--n-encre)}
  .dit.doux{color:var(--n-encre-2);font-size:13px}
  .reste{display:flex;flex-wrap:wrap;gap:6px}
  .reste span{padding:6px 10px;border-radius:12px;background:var(--n-carte-2);border:1px solid var(--n-trait);font:500 13px/1.2 var(--vu-police);color:var(--n-encre)}
  .barre{height:4px;border-radius:2px;background:var(--n-carte-2);overflow:hidden}.barre i{display:block;height:100%;background:var(--n-encre);transition:width 1s linear}
  @media (prefers-reduced-motion:reduce){.barre i{transition:none}}
  `;
  const ICONE_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function monterHote() {
    if (hote && hote.isConnected) return;
    hote = document.createElement('div');
    hote.setAttribute('data-vrm-importer', SITE);
    hote.setAttribute('data-theme', 'sombre');
    racine = hote.attachShadow({ mode: 'open' });
    try { UI.monter(racine); } catch (_) {}
    const st = document.createElement('style'); st.textContent = CSS; racine.appendChild(st);
    try { UI.couleursApp && UI.couleursApp(racine); } catch (_) {}
    const zone = document.createElement('div'); zone.className = 'zone vu-racine'; zone.setAttribute('data-theme', 'sombre'); racine.appendChild(zone);
    (document.body || document.documentElement).appendChild(hote);
  }
  const zone = () => racine && racine.querySelector('.zone');
  const etat = { ouvert: false, dossiers: null, raison: '', choisi: '', fait: null, champs: null, en: '', question: null, compte: 0, minuteur: null };
  const plaque = (n) => `<span class="n" data-im-num="${esc(n)}"><small>N°</small>${esc(n)}</span>`;
  const phraseRaison = (code) => T({ compte: 'im_e_compte', lecture: 'im_e_lecture', page: 'im_e_page', dossier: 'im_e_dossier', photos: 'im_e_photos', photo: 'im_e_photo', champ: 'im_e_champ', stockage: 'im_e_lecture' }[code] || 'im_e_pause');

  function dessiner() {
    monterHote();
    const z = zone(); if (!z) return;
    hote.setAttribute('data-im-etat', etat.question ? 'question' : etat.ouvert ? (etat.fait ? 'fait' : 'liste') : 'ferme');
    if (etat.question) { z.innerHTML = vueQuestion(); return lierQuestion(z); }
    if (!etat.ouvert) {
      if (!estVente()) { z.innerHTML = ''; return; }
      z.innerHTML = `<button type="button" class="onglet" data-im-onglet aria-haspopup="dialog" aria-label="${esc(T('im_onglet_aria'))}"><span class="logo" aria-hidden="true">VRM</span><span>${esc(T('im_onglet'))}</span></button>`;
      z.querySelector('[data-im-onglet]').addEventListener('click', ouvrir);
      return;
    }
    let corps = '', pied = '';
    if (etat.fait) {
      const f = etat.fait;
      corps = `<div class="liste"><div class="r" aria-disabled="true" style="cursor:default">${f.vignette ? `<img class="vig" alt="" src="${esc(f.vignette)}">` : '<span class="vig vide"></span>'}<span class="t"><span class="m">${esc(f.titre || T('im_sans_titre'))}</span><span class="s" data-im-fait="${f.n}">${esc(T('im_poses', { n: String(f.n) }))}</span></span>${plaque(f.numero)}</div></div>`;
      if (f.coupees) corps += `<p class="dit doux" style="padding:10px 4px 0">${esc(T('im_coupees', { n: String(f.coupees), max: String(f.max) }))}</p>`;
      if (etat.champs && etat.champs.ok) {
        const reste = (etat.champs.aFinir || []).map((k) => `<span>${esc(T(NOM_CHAMP[k] || 'im_c_categorie'))}</span>`).join('');
        corps += `<p class="dit" style="padding:12px 4px 6px" data-im-rempli="${esc((etat.champs.poses || []).join(','))}">${esc(T('im_remplis', { l: (etat.champs.poses || []).map((k) => T('im_c_' + k)).join(', ') || '—' }))}</p>`;
        if (reste) corps += `<p class="dit doux" style="padding:0 4px 6px">${esc(T('im_a_toi'))}</p><div class="reste" data-im-reste>${reste}</div>`;
      }
      corps += `<p class="dit doux" style="padding:12px 4px 0">${esc(T('im_publier_toi'))}</p>`;
      pied = etat.champs ? `<button type="button" class="b sec" data-im-fermer>${esc(T('im_fermer'))}</button>`
        : `<button type="button" class="b plein" data-im-remplir ${etat.en ? 'disabled' : ''}>${esc(etat.en === 'champs' ? T('im_en_cours') : T('im_remplir'))}</button><button type="button" class="b sec" data-im-fermer>${esc(T('im_pas_maintenant'))}</button>`;
    } else if (etat.dossiers === null) {
      corps = `<p class="dit doux" style="padding:8px 4px" role="status">${esc(etat.raison ? phraseRaison(etat.raison) : T('im_lecture'))}</p>`;
    } else if (!etat.dossiers.length) {
      corps = `<p class="dit" style="padding:8px 4px" data-im-vide>${esc(T(SITE === 'vinted' ? 'im_vide' : 'im_vide_site', { site: NOM_SITE[SITE] }))}</p>`;
    } else {
      corps = `<div class="liste" role="list">${etat.dossiers.map((d) => `<button type="button" class="r" role="listitem" data-im-dossier="${esc(d.id)}" data-im-n="${esc(d.numero)}" aria-pressed="${etat.choisi === d.id}">
        ${d.vignette ? `<img class="vig" alt="" src="${esc(d.vignette)}" loading="lazy">` : '<span class="vig vide" aria-hidden="true">—</span>'}
        <span class="t"><span class="m">${esc(d.titre || d.marque || T('im_sans_titre'))}</span><span class="s">${esc(d.nPhotos === 1 ? T('im_1photo') : T('im_nphotos', { n: String(d.nPhotos) }))}</span></span>${plaque(d.numero)}</button>`).join('')}</div>`;
      const d = etat.dossiers.find((x) => x.id === etat.choisi);
      pied = `${etat.raison ? `<p class="dit" role="alert">${esc(phraseRaison(etat.raison))}</p>` : ''}<button type="button" class="b plein" data-im-importer ${!d || etat.en ? 'disabled' : ''}>${esc(etat.en === 'photos' ? T('im_en_cours') : d ? T('im_importer_n', { n: String(d.nPhotos), num: d.numero }) : T('im_choisir'))}</button>`;
    }
    z.innerHTML = `<section class="tiroir" role="dialog" aria-modal="false" aria-labelledby="im-titre" data-im-tiroir>
      <div class="tete"><span class="logo" aria-hidden="true">VRM</span><h2 id="im-titre">${esc(T('im_titre'))}</h2><button type="button" class="x" data-im-fermer aria-label="${esc(T('im_fermer'))}">${ICONE_X}</button></div>
      ${etat.fait ? '' : `<p class="sous">${esc(T(SITE === 'vinted' ? 'im_sous' : 'im_sous_site'))}</p>`}
      <div class="corps">${corps}</div>${pied ? `<div class="pied">${pied}</div>` : ''}</section>`;
    for (const b of z.querySelectorAll('[data-im-fermer]')) b.addEventListener('click', fermer);
    for (const b of z.querySelectorAll('[data-im-dossier]')) b.addEventListener('click', () => { etat.choisi = b.getAttribute('data-im-dossier'); etat.raison = ''; dessiner(); });
    const bi = z.querySelector('[data-im-importer]'); if (bi) bi.addEventListener('click', importer);
    const br = z.querySelector('[data-im-remplir]'); if (br) br.addEventListener('click', remplir);
  }
  async function ouvrir() {
    etat.ouvert = true; etat.dossiers = null; etat.raison = ''; etat.fait = null; etat.champs = null; dessiner();
    try { const f = zone() && zone().querySelector('[data-im-fermer]'); if (f) f.focus(); } catch (_) {}
    const r = await demander({ action: 'dossiers' });
    if (!r || !r.ok) { etat.raison = (r && r.code) || 'lecture'; dessiner(); return; }
    etat.dossiers = Array.isArray(r.dossiers) ? r.dossiers : [];
    if (etat.dossiers.length === 1) etat.choisi = etat.dossiers[0].id;
    dessiner();
  }
  function fermer() { etat.ouvert = false; etat.fait = null; etat.champs = null; etat.choisi = ''; etat.raison = ''; dessiner(); try { const o = zone() && zone().querySelector('[data-im-onglet]'); if (o) o.focus(); } catch (_) {} }

  // ── LES PHOTOS DANS LE CHAMP DE LA PAGE (comme s'il les avait choisies ; la page les envoie) ───────────────────────────
  function champPhotos() {
    const l = [...document.querySelectorAll('input[type="file"]')].filter((i) => !i.closest('[data-vrm-importer]'));
    const img = l.filter((i) => !i.accept || /image/i.test(i.accept));
    if (!img.length) return null;
    const multi = img.filter((i) => i.multiple);
    return (multi.length ? multi : img)[0];
  }
  function fichierDe(p) {
    const bin = atob(String(p.b64 || '')); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new File([u8], String(p.nom || 'photo.jpg'), { type: p.type || 'image/jpeg', lastModified: Date.now() });
  }
  async function importer() {
    const d = (etat.dossiers || []).find((x) => x.id === etat.choisi);
    if (!d || etat.en) return;
    const champ = champPhotos();
    if (!champ) { etat.raison = 'champ'; dessiner(); return; }
    etat.en = 'photos'; etat.raison = ''; dessiner();
    const r = await demander({ action: 'importer', fiche: d.id });
    etat.en = '';
    if (!r || !r.ok || !Array.isArray(r.photos) || !r.photos.length) { etat.raison = (r && r.code) || 'lecture'; dessiner(); return; }
    const c2 = champPhotos() || champ;
    try {
      const dt = new DataTransfer();
      for (const p of r.photos) dt.items.add(fichierDe(p));
      c2.files = dt.files;
      c2.dispatchEvent(new Event('input', { bubbles: true }));
      c2.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) { etat.raison = 'champ'; dessiner(); return; }
    if (SITE === 'vinted') { try { document.dispatchEvent(new CustomEvent('vrm-import-numero', { detail: { numero: String(r.numero) } })); } catch (_) {} }
    etat.fait = { fiche: d.id, numero: String(r.numero), n: r.photos.length, coupees: Number(r.coupees) || 0, max: r.photos.length, titre: d.titre || d.marque, vignette: d.vignette };
    hote.setAttribute('data-im-importe', String(r.numero));
    dessiner();
  }
  // ── SUR SON OK : titre, description, prix (et la catégorie Vinted si elle est certaine) ─────────────────────────────────
  const SEL_CHAMPS = {
    vinted: { titre: 'input[name="title"], #title, input[data-testid*="title" i]', description: 'textarea[name="description"], #description, textarea[data-testid*="description" i]', prix: 'input[name="price"], #price, input[data-testid*="price" i]' },
    leboncoin: { titre: 'input[name="subject"], input[name="title"], #subject', description: 'textarea[name="body"], textarea[name="description"], #body', prix: 'input[name="price"], #price' },
    vestiaire: { titre: 'input[name="title"], input[name="name"]', description: 'textarea[name="description"], textarea', prix: 'input[name="price"], input[name*="price" i]' },
  };
  function unSeul(sel) { const l = [...document.querySelectorAll(sel)].filter((e) => !e.closest('[data-vrm-importer]')); const u = [...new Set(l)]; return u.length === 1 ? u[0] : null; }   // deux champs : on ne devine pas
  function poser(el, v) {
    try {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const set = Object.getOwnPropertyDescriptor(proto, 'value').set;
      el.focus(); set.call(el, String(v));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
      return el.value === String(v);
    } catch (_) { return false; }
  }
  async function remplir() {
    if (!etat.fait || etat.en) return;
    etat.en = 'champs'; dessiner();
    const r = await demander({ action: 'champs', fiche: etat.fait.fiche, categorie: SITE === 'vinted' });
    etat.en = '';
    if (!r || !r.ok) { etat.champs = { ok: true, poses: [], aFinir: ['categorie', 'marque', 'taille', 'etat', 'couleurs', 'colis'] }; dessiner(); return; }
    const S = SEL_CHAMPS[SITE] || {};
    const poses = [], manques = [];
    const essai = (k, v) => { if (v == null || v === '') return; const el = unSeul(S[k]); if (el && poser(el, k === 'prix' ? String(v).replace('.', ',') : v)) poses.push(k); else manques.push(k); };
    essai('titre', r.titre); essai('description', r.description); essai('prix', r.prix);
    if (r.categorie) poses.push('categorie');
    etat.champs = { ok: true, poses, aFinir: [...manques, ...(Array.isArray(r.aFinir) ? r.aFinir : [])] };
    dessiner();
  }

  // ── LA QUESTION, UNE FOIS, APRÈS UNE PUBLICATION RELIÉE ──────────────────────────────────────────────────────────────
  function vueQuestion() {
    const q = etat.question;
    if (q.etape === 'non') {
      const pc = Math.round((etat.compte / 8) * 100);
      return `<section class="tiroir" role="dialog" aria-modal="false" aria-labelledby="im-q" data-im-question="non">
        <div class="tete"><span class="logo" aria-hidden="true">VRM</span><h2 id="im-q">${esc(T('im_q_non_titre'))}</h2></div>
        <div class="corps"><p class="dit" data-im-compte="${etat.compte}">${esc(T('im_q_non_dit', { s: String(etat.compte) }))}</p><p class="dit doux" style="padding-top:6px">${esc(T('im_q_non_garde'))}</p>
        <div class="barre" style="margin-top:12px"><i style="width:${pc}%"></i></div></div>
        <div class="pied"><button type="button" class="b plein" data-im-annuler>${esc(T('im_annuler'))}</button></div></section>`;
    }
    if (q.etape === 'fin') {
      return `<section class="tiroir" role="dialog" aria-modal="false" aria-labelledby="im-q" data-im-question="fin">
        <div class="tete"><span class="logo" aria-hidden="true">VRM</span><h2 id="im-q">${esc(q.fin)}</h2><button type="button" class="x" data-im-q="fermer" aria-label="${esc(T('im_fermer'))}">${ICONE_X}</button></div></section>`;
    }
    const sites = ['leboncoin', 'ebay', 'vestiaire'];
    return `<section class="tiroir" role="dialog" aria-modal="false" aria-labelledby="im-q" data-im-question="choix">
      <div class="tete"><span class="logo" aria-hidden="true">VRM</span><h2 id="im-q">${esc(T('im_q_titre'))}</h2>${plaque(q.numero)}</div>
      <p class="sous">${esc(T('im_q_sous'))}</p>
      <div class="pied" style="border-top:0"><div class="grille">${sites.map((s) => `<button type="button" class="b sec" data-im-q="${s}">${esc(NOM_SITE[s] === 'Vestiaire Collective' ? 'Vestiaire' : NOM_SITE[s])}</button>`).join('')}
      <button type="button" class="b sec" data-im-q="non">${esc(T('im_q_non'))}</button></div>
      <button type="button" class="b" style="min-height:44px;color:var(--n-encre-2)" data-im-q="plustard">${esc(T('im_q_plustard'))}</button></div></section>`;
  }
  function lierQuestion(z) {
    for (const b of z.querySelectorAll('[data-im-q]')) b.addEventListener('click', () => repondre(b.getAttribute('data-im-q')));
    const a = z.querySelector('[data-im-annuler]'); if (a) a.addEventListener('click', annulerNon);
  }
  async function repondre(choix) {
    const q = etat.question; if (!q) return;
    if (choix === 'fermer') { etat.question = null; dessiner(); return; }
    if (choix === 'non') {
      // Rien ne part pendant le délai : « Annuler » garde tout ; à la fin seulement, les photos sont effacées.
      q.etape = 'non'; etat.compte = 8; dessiner();
      etat.minuteur = setInterval(async () => {
        etat.compte -= 1;
        if (etat.compte > 0) { dessiner(); return; }
        clearInterval(etat.minuteur); etat.minuteur = null;
        const r = await demander({ action: 'suite', fiche: q.fiche, choix: 'non', confirme: true });
        q.etape = 'fin'; q.fin = r && r.ok ? T('im_q_non_fait') : T('im_e_lecture'); dessiner();
      }, 1000);
      return;
    }
    const r = await demander({ action: 'suite', fiche: q.fiche, choix });
    if (choix === 'plustard') { etat.question = null; dessiner(); return; }
    q.etape = 'fin'; q.fin = r && r.ok ? T('im_q_garde', { site: NOM_SITE[choix] || choix }) : T('im_e_lecture'); dessiner();
  }
  function annulerNon() {
    if (etat.minuteur) { clearInterval(etat.minuteur); etat.minuteur = null; }
    if (etat.question) { etat.question.etape = 'choix'; }
    dessiner();
  }
  async function chercherQuestion() {
    if (SITE !== 'vinted' || etat.question) return;
    const r = await demander({ action: 'question' });
    if (r && r.ok && r.question && r.question.fiche) { etat.question = Object.assign({ etape: 'choix' }, r.question); etat.ouvert = false; dessiner(); }
  }

  // Les pages du site changent sans recharger (application d'une seule page) : on suit l'adresse.
  let derniere = '';
  function suivre() {
    const a = location.pathname;
    if (a === derniere) return;
    derniere = a;
    if (!estVente() && etat.ouvert) { etat.ouvert = false; etat.fait = null; etat.champs = null; }
    dessiner();
    chercherQuestion();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && etat.ouvert) fermer(); });
  suivre();
  setInterval(suivre, 1000);
  // La question arrive quelques secondes après la publication (le fond relie d'abord) : on regarde de temps en temps.
  if (SITE === 'vinted') setInterval(() => { if (document.visibilityState === 'visible') chercherQuestion(); }, 5000);
  globalThis.__vrmImporterTest = { etat, dessiner, chercherQuestion };
})();
