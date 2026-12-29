// vc-depot.js — sur vestiairecollective.com, dans TON navigateur (27 octobre, 5.235).
//
// Julien : « je veux pouvoir le faire sur VRM directement, pouvoir publier ».
// Quand il clique « Préparer sur Vestiaire » dans l'app, l'extension ouvre
// Vestiaire ; dans CET onglet seulement, ce fichier attend le formulaire de
// dépôt, remplit les champs qu'il RECONNAÎT, attache les photos (détourées dans le
// Studio photo de VRM quand il l'a choisi — 5.690, sans clé ni service tiers) et relève la structure de chaque
// étape (`panel_vc_form` : noms de champs, jamais un contenu saisi). Le bandeau
// dit le CHIFFRE de ce qui est rempli.
//
// ⚠️ JE N'AI JAMAIS VU CE FORMULAIRE : rien n'est promis, rien n'est deviné.
// ⚠️ 5.236 : VRM PUBLIE tout seul, SANS BOOSTER (`publierSansBooster`), quand
//    tout est rempli ; une catégorie ou un modèle obligatoires restent à lui.
// ⚠️ 28 oct. : LA CATÉGORIE vient de celle de Vinted (`ad.vcCategorie`, calculée
//    par le fond sur le catalogue de dépôt capté : univers › catégorie ›
//    sous-catégorie, libellés EXACTS). On ne clique qu'une option au libellé
//    exactement égal ; ce que le fond ne sait pas (souvent l'univers femme /
//    homme) reste à choisir et le bandeau le NOMME. Le MODÈLE n'est jamais choisi.
// ⚠️ 28 oct. : le dépôt de Vestiaire est le SMART LISTING (`/smart-listing/`,
//    mesuré le 27 : une page d'envoi de photos). Après les photos, on avance
//    d'une étape par « Continuer / Suivant / Générer » — jamais un bouton qui
//    publie, paye ou nomme une option ; Vestiaire pré-remplit, puis VRM corrige
//    avec SES valeurs (catégorie, prix, état, marque, taille).
// Ce fichier est une copie d'ebay.js : ses commentaires « eBay » disent pourquoi
// chaque garde existe ; ils valent ici aussi.
(function () {
  // 5.361 (revue, 110-115 — famille « minuteries et écouteurs orphelins ») :
  // une minuterie permanente de la page s'ARRÊTE quand l'extension a été mise à
  // jour ou retirée (`chrome.runtime.id` disparu) — sinon elle tournait pour
  // rien jusqu'à la fermeture de l'onglet, à côté de la nouvelle copie.
  const extVivante = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const minuterieVivante = (fn, ms) => { const id = setInterval(() => { if (!extVivante()) { clearInterval(id); return; } try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} }, ms); return id; };
  if (window.__vrmVcDepotLoaded) return; window.__vrmVcDepotLoaded = true;
  // §8 : chaque relevé porte la VERSION de l'extension qui l'a écrit, sinon une
  // étape manquante me fait deviner « défaut ou version trop ancienne ».
  const EXT_VER = (() => { try { return chrome.runtime.getManifest().version; } catch (_) { return ''; } })();
  const send = (m) => new Promise((res) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'cancale-vcdepot' }, m), (r) => res(r || { ok: false })); } catch (_) { res({ ok: false }); } });
  // ⚠️⚠️ « TITRE COPIÉ » SANS RIEN COPIER. `navigator.clipboard.writeText` échoue
  //    en rendant une promesse REJETÉE (document pas au premier plan, permission
  //    refusée, contexte non sécurisé) : un `try/catch` ne l'attrape pas. Ce
  //    fichier n'avait même pas de repli — le panneau annonçait « copié » et le
  //    presse-papier restait vide. Et c'est le texte qui porte la référence
  //    VRM-{n°}, le seul filet quand le formulaire n'a pas de champ pour elle.
  //    Même défaut mesuré et corrigé sur `lbc.js` le 13 septembre.
  function copyLegacy(t) {
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
    (document.body || document.documentElement).appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copy(t) {
    try {
      const p = navigator.clipboard && navigator.clipboard.writeText(t);
      if (p && typeof p.then === 'function') { await p; return true; }
    } catch (_) {}
    return copyLegacy(t);
  }
  // On DIT ce qui s'est passé, on ne le suppose pas.
  const copyDire = async (t, quoi) => {
    toast(await copy(t) ? quoi + ' copié' + (/description/i.test(quoi) ? 'e' : '')
      : 'Je n\'ai pas pu accéder à ton presse-papier (' + quoi.toLowerCase() + '). Clique dans la page puis réessaie.');
  };


  function toast(msg) {
    // 5.519 (3 déc., popups-beaux) : l'île dynamique de l'extension (vrm-ui.js `ile`), comme dans l'app.
    if (globalThis.VRM_UI && globalThis.VRM_UI.ile) { globalThis.VRM_UI.ile(msg); return; }
    let el = document.getElementById('vrm-vc-toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'vrm-vc-toast';
      if (globalThis.VRM_UI) globalThis.VRM_UI.habiller(el, 'toast'); else el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:2147483647;background:#10141B;color:#E8ECF2;border:1px solid #1E2530;font:600 13px/1.4 system-ui,sans-serif;padding:11px 16px;border-radius:10px;box-shadow:0 1px 2px rgba(0,0,0,.35),0 12px 30px rgba(0,0,0,.3);max-width:min(420px,92vw)';   // 5.406 : la feuille commune (vrm-ui.js)
      document.documentElement.appendChild(el);
    }
    el.textContent = msg; el.style.display = 'block';
    clearTimeout(el.__t); el.__t = setTimeout(() => { el.style.display = 'none'; }, 5000);
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 5.188 : le HTML de nos propres gabarits (valeurs passées par `esc`) est posé
  // par DOMParser plutôt que `innerHTML =` — même résultat, et c'est la forme que
  // les boutiques (Firefox, Edge) relisent sans avertissement.
  const poserHtml = (el, html) => { const d = new DOMParser().parseFromString('<body>' + String(html) + '</body>', 'text/html'); el.replaceChildren(...Array.from(d.body.childNodes)); };





  // ── REMPLISSAGE DU FORMULAIRE DE MISE EN VENTE ────────────────────────────
  // L'adresse du formulaire n'est pas mesurée : c'est la PRÉSENCE d'un champ de
  // dépôt (photo, description ou prix) qui décide, et seulement dans l'onglet
  // ouvert pour la paire (le fond ne rend la paire qu'à lui).
  const estFormulaire = () => true;
  const formulaireVisible = () => champsFichier().length > 0 || !!champ([/description/]) || !!champ([/prix|price/]);
  function setField(el, val) {
    if (!el || !val) return false;
    if (String(el.value || '').trim()) return false;          // on n'écrase jamais une correction
    try {
      const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (_) { return false; }
  }
  // ⚠️ MESURÉ SUR LA VRAIE PAGE (12 septembre, `curl https://www.ebay.fr/sl/sell`) :
  //    la barre de recherche du haut est un `<input name="_nkw" id="gh-ac">`
  //    présent sur TOUTES les pages d'eBay, dans l'en-tête `#gh`. Un champ vide
  //    et bien visible : exactement ce que mon remplissage aurait pu viser. On
  //    écarte donc tout ce qui vit dans l'en-tête, la recherche ou un pied de
  //    page — le formulaire de mise en vente, lui, n'y est jamais.
  const DANS_ENTETE = (el) => !!el.closest('header, footer, [role="search"], [role="banner"], [role="navigation"], nav');
  // ⚠️ ET UN CHAMP DE FILTRE N'EST PAS UN CHAMP DE MISE EN VENTE. Une page de
  //    résultats d'eBay porte « Prix min » et « Prix max », qui correspondent
  //    parfaitement à `/prix|price|montant/`. On les écarte par ce qu'ils SONT,
  //    pas par l'adresse — même garde que sur Leboncoin, où le prix d'une paire
  //    atterrissait pour de vrai dans `price_min` (prouvé au banc).
  const PAS_UN_CHAMP_DE_DEPOT = /recherch|search|\bmin\b|\bmax\b|filtr|\btri\b|code.?postal|mot.?cl|newsletter|e-?mail|password|mot.?de.?passe/i;
  function champ(patterns) {
    const els = Array.from(document.querySelectorAll('input, textarea'));
    for (const p of patterns) for (const el of els) {
      if (el.type === 'hidden' || el.disabled) continue;
      if (DANS_ENTETE(el)) continue;
      const lab = (el.labels && el.labels[0] && el.labels[0].innerText) || '';
      const hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.placeholder || '') + ' ' + lab).toLowerCase();
      if (PAS_UN_CHAMP_DE_DEPOT.test(hay)) continue;
      if (p.test(hay)) return el;
    }
    return null;
  }
  // ══════════════════════════════════════════════════════════════════════════
  // LES PHOTOS S'ATTACHENT (mesuré dans Chromium, voir l'en-tête du fichier)
  // ══════════════════════════════════════════════════════════════════════════
  // Le fond lit les octets (le CDN de Vinted ne renvoie aucun en-tête CORS : la
  // page seule ne peut pas), on fabrique les `File` ici, et on les attache.
  // ⚠️ Ce n'est pas un faux clic de souris : `input.files` + un `change` sont
  //    l'API du navigateur. Ce qui est refusé (§3) c'est piloter la souris à
  //    l'aveugle, et ça n'a rien à voir.
  function champsFichier() {
    return Array.from(document.querySelectorAll('input[type="file"]'))
      .filter((el) => !el.disabled && !DANS_ENTETE(el));
  }
  // 27 oct. — Julien : « doit être au format JPG, JPEG ou PNG pour Vestiaire, et
  // on doit les détourer avant de les publier ». On ne garde donc qu'une photo
  // DÉTOURÉE (`detoure: true`, rendue par le fond) dont les OCTETS sont un vrai
  // JPEG (FF D8 FF) ou PNG (89 50 4E 47) — l'en-tête annoncé ne suffit pas.
  // Jamais une photo d'origine du CDN (souvent WebP), jamais un autre format.
  const FORMAT_DES_OCTETS = (buf) => (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) ? 'jpg'
    : (buf.length > 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) ? 'png' : '';
  // 28 oct. — « ça ne veut pas faire de smart listing » : sans photo détourée,
  // AUCUNE photo n'était attachée, et le smart listing (qui commence par les
  // photos) ne démarrait jamais. La règle de Julien reste (détourées d'abord) ;
  // mais sur SON clic (« Attacher mes photos sans détourage »), les photos
  // d'origine partent, converties en JPEG si le CDN les sert en WebP.
  // 5.690 (18 déc.) : plus de service tiers ni de clé — une photo se détoure dans le Studio photo de VRM.
  const RAISONS_DETOURAGE = {
    studio: 'détoure-les dans le Studio photo de VRM (Annonces → Outils)',
  };
  const raisonDetourageLisible = (r) => RAISONS_DETOURAGE[String(r || '')] || 'détoure-les dans le Studio photo de VRM (Annonces → Outils)';
  async function enJpeg(buf) {
    try {
      const bmp = await createImageBitmap(new Blob([buf]));
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
      return b ? new Uint8Array(await b.arrayBuffer()) : null;
    } catch (_) { return null; }
  }
  async function fichiersDepuis(photos, numero, origine) {
    const out = [];
    for (let i = 0; i < photos.length; i++) {
      const ph = photos[i];
      if (!ph || !ph.b64 || (ph.detoure !== true && !origine)) continue;
      try {
        const bin = atob(ph.b64);
        const buf = new Uint8Array(bin.length);
        for (let j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
        let ext = FORMAT_DES_OCTETS(buf), octets = buf;
        if (!ext && origine && ph.detoure !== true) { const j = await enJpeg(buf); if (j && FORMAT_DES_OCTETS(j) === 'jpg') { octets = j; ext = 'jpg'; } }
        if (!ext) continue;
        out.push(new File([octets], `VRM-${numero}-${i + 1}.${ext}`, { type: ext === 'png' ? 'image/png' : 'image/jpeg' }));
      } catch (_) {}
    }
    return out;
  }
  async function attacherPhotos(ad, opts) {
    const origine = !!(opts && opts.origine);
    const urls = (ad.photos || []).slice(0, 12);
    if (!urls.length) return { n: 0, raison: 'aucune photo à attacher' };
    const cible = champsFichier()[0];
    const zone = document.querySelector('[class*="drop"],[class*="Drop"],[data-testid*="photo"],[class*="photo"],[class*="Photo"]');
    if (!cible && !zone) return { n: 0, raison: 'aucun champ photo sur cette étape' };
    const r = await send({ action: 'photoBytes', urls, max: 12 });
    const photos = (r && r.ok && Array.isArray(r.photos)) ? r.photos : [];
    // ⚠️ Une photo que le CDN refuse n'est PAS une photo attachée : on le dit.
    const rates = photos.filter((ph) => ph && ph.erreur).length;
    // Une photo lue mais PAS détourée n'est jamais attachée : on dit combien, et pourquoi.
    const pasDetourees = photos.filter((ph) => ph && ph.b64 && ph.detoure !== true);
    const raisonDetourage = pasDetourees.length ? raisonDetourageLisible(pasDetourees[0].detourage) : '';
    const fichiers = await fichiersDepuis(photos, ad.numero, origine);
    const horsFormat = photos.filter((ph) => ph && ph.b64 && (origine || ph.detoure === true)).length - fichiers.length;
    // Sur son clic, les photos d'origine sont SON choix : elles ne bloquent plus la publication.
    const etat = { rates, pasDetourees: origine ? 0 : pasDetourees.length, origine: origine ? pasDetourees.length : 0, raisonDetourage, horsFormat };
    if (!fichiers.length) return Object.assign({ n: 0, raison: pasDetourees.length ? 'photos pas détourées (' + raisonDetourage + ') — Vestiaire les veut détourées' : (rates ? 'les photos n\'ont pas pu être lues' : 'aucune photo en JPG ou PNG') }, etat);
    try {
      const dt = new DataTransfer();
      fichiers.forEach((f) => dt.items.add(f));
      if (cible) {
        cible.files = dt.files;
        cible.dispatchEvent(new Event('input', { bubbles: true }));
        cible.dispatchEvent(new Event('change', { bubbles: true }));
        if (cible.files && cible.files.length) return Object.assign({ n: cible.files.length }, etat);
      }
      if (zone) {
        const dt2 = new DataTransfer();
        fichiers.forEach((f) => dt2.items.add(f));
        zone.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt2 }));
        zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt2 }));
        return Object.assign({ n: fichiers.length, voie: 'glisser-déposer' }, etat);
      }
      return Object.assign({ n: 0, raison: 'le champ n\'a pas accepté les fichiers' }, etat);
    } catch (e) { return Object.assign({ n: 0, raison: String((e && e.message) || e).slice(0, 60) }, etat); }
  }
  // Une liste déroulante : on ne retient une option que si son libellé correspond
  // VRAIMENT. Jamais « le premier de la liste » — laisser vide vaut toujours
  // mieux que choisir faux (§5).
  // ⚠️⚠️ ET AUCUNE CATÉGORIE N'EST CHOISIE ICI, exprès : eBay la propose à partir
  //    du titre et se trompe moins que moi, qui n'ai jamais vu son arbre de
  //    catégories. C'est la règle du dossier, pas un oubli de symétrie avec
  //    Leboncoin (où la liste est courte et connue).
  function choisirListe(motifs, valeurs) {
    const sels = Array.from(document.querySelectorAll('select')).filter((el) => !el.disabled && !DANS_ENTETE(el));
    for (const m of motifs) {
      for (const el of sels) {
        const lab = (el.labels && el.labels[0] && el.labels[0].innerText) || '';
        const hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + lab).toLowerCase();
        if (!m.test(hay)) continue;
        if (String(el.value || '').trim()) return false;          // déjà choisi : on ne touche pas
        for (const v of (valeurs || [])) {
          const cible = String(v || '').trim().toLowerCase();
          if (!cible) continue;
          const opt = Array.from(el.options || []).find((o) => {
            const t = String(o.textContent || '').trim().toLowerCase();
            return t === cible;   // Vestiaire : le libellé EXACT seulement (« Bon état » ⊂ « Très bon état »)
          });
          if (opt) {
            el.value = opt.value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        return false;                                             // champ trouvé, aucune option qui colle
      }
    }
    return false;
  }
  // ⚠️⚠️ eBAY UTILISE DES LISTES REACT, PAS DES `<select>` NATIFS — exactement
  //    comme Leboncoin (mesuré le 19 sept.). `choisirListe` (ci-dessus) ne voit
  //    que les `<select>` : sur le vrai formulaire eBay il ne remplit RIEN, le
  //    défaut « ça ne met pas la catégorie ni le reste ». Même correctif que
  //    Leboncoin : on OUVRE le combobox et on CLIQUE l'option au texte EXACT —
  //    le geste d'un humain, jamais une valeur posée en douce, jamais « le
  //    premier qui ressemble » (§5 : un attribut faux sur une annonce publiée
  //    est le coût le plus élevé du projet).
  function labelCombobox(el) {
    let lbl = el.getAttribute('aria-label') || '';
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { try { for (const id of lb.split(/\s+/)) { const e = document.getElementById(id); if (e) lbl += ' ' + (e.innerText || ''); } } catch (_) {} }
    const id = el.getAttribute('id');
    if (id) { try { const l = document.querySelector('label[for="' + ((window.CSS && CSS.escape) ? CSS.escape(id) : id) + '"]'); if (l) lbl += ' ' + (l.innerText || ''); } catch (_) {} }
    const f = el.closest('div,fieldset,section'); if (f) { const l = f.querySelector('label'); if (l) lbl += ' ' + (l.innerText || ''); }
    return lbl.toLowerCase();
  }
  async function choisirComposant(motif, valeurExacte) {
    const cible = String(valeurExacte || '').trim();
    if (!cible) return false;
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el));
    for (const box of boxes) {
      if (!motif.test(labelCombobox(box))) continue;
      const val = String(box.value || box.getAttribute('data-choisi') || '').trim();
      if (val) return false;                            // déjà choisi : on ne touche pas
      try { box.focus(); box.click(); } catch (_) {}
      await new Promise((r) => setTimeout(r, 160));      // le menu React s'ouvre
      const opt = Array.from(document.querySelectorAll('[role="option"]'))
        .find((o) => String(o.textContent || '').trim().toLowerCase() === cible.toLowerCase());
      if (opt) { try { opt.click(); } catch (_) {} return true; }
      try { box.blur(); } catch (_) {}                   // referme le menu, rien choisi
      return false;
    }
    return false;
  }
  // Une seule fois par paire (le minuteur rappelle `remplir` chaque seconde —
  // sans ça on rouvrirait le menu en boucle). Remis à zéro par « Re-remplir ».
  let _composFaits = new Set(); let _composEnCours = false; let composFaits = 0;
  async function remplirComposants(ad) {
    if (_composEnCours) return 0; _composEnCours = true;
    let k = 0;
    try {
      const cle = (q) => String(ad.id || ad.sku || '') + ':' + q;
      const etat = String(ad.etat || '').trim();
      if (etat && !_composFaits.has(cle('e')) && await choisirComposant(/[ée]tat|condition/, etat)) { _composFaits.add(cle('e')); k++; }
      const marque = String(ad.marque || '').trim();
      if (marque && !_composFaits.has(cle('m')) && await choisirComposant(/marque|brand/, marque)) { _composFaits.add(cle('m')); k++; }
      const taille = String(ad.taille || '').trim();
      if (taille && !_composFaits.has(cle('p')) && await choisirComposant(/pointure|taille|\bsize\b/, taille)) { _composFaits.add(cle('p')); k++; }
      const couleur = String(ad.couleur || '').trim();
      if (couleur && !_composFaits.has(cle('c')) && await choisirComposant(/couleur|colou?r/, couleur)) { _composFaits.add(cle('c')); k++; }
    } catch (_) {}
    _composEnCours = false; composFaits += k; return k;
  }
  function remplir(ad) {
    let n = 0;
    if (!formulaireVisible()) return composFaits;
    if (setField(champ([/titre|title/]), ad.title)) n++;
    if (setField(champ([/description|texte|détail|detail/]), ad.description)) n++;
    if (setField(champ([/prix|price|montant/]), String(ad.price || ''))) n++;
    // ⚠️ « ça ne met pas la catégorie ni le reste » (Julien, 13 septembre, sur
    //    Leboncoin) : les listes déroulantes ne sont pas des `input`, `champ()`
    //    ne les voyait même pas. L'état, la marque et la pointure en sont, et
    //    eBay les demande. La CATÉGORIE, non — voir `choisirListe`.
    //    Les `<select>` natifs d'abord ; les comboboxes React suivent
    //    (`remplirComposants`, async, appelé par le minuteur).
    // L'état : seulement le libellé EXACT de Vinted (jamais « le plus proche »).
    if (choisirListe([/[ée]tat|condition/], [ad.etat])) n++;
    if (choisirListe([/marque|brand/], [ad.marque])) n++;
    if (choisirListe([/pointure|taille|\bsize\b/], [ad.taille])) n++;
    return n + composFaits;
  }
  // ── LA CATÉGORIE DE DÉPÔT (28 oct.) ─────────────────────────────────────────
  // Trois niveaux, dans l'ordre (univers › catégorie › sous-catégorie). Pour
  // chacun : un `<select>` (option au texte exact), une liste React (on l'ouvre,
  // on clique l'option exacte), ou un choix cliquable (bouton, radio, option,
  // tuile) dont le texte est EXACTEMENT le libellé — et un seul sur la page :
  // deux éléments au même texte, on ne tranche pas. Jamais un lien (`<a>`).
  const normTxt = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const visible = (el) => { try { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (_) { return false; } };
  const estChoisi = (el) => el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true' || !!(el.querySelector && el.querySelector('input:checked'));
  let _catFaits = new Set(); let _catEnCours = false;
  async function choisirNiveauVc(motif, libelle) {
    const cible = normTxt(libelle);
    if (!cible) return false;
    if (choisirListe([motif], [libelle])) return true;
    if (await choisirComposant(motif, libelle)) return true;
    const cands = Array.from(document.querySelectorAll('button,[role="option"],[role="radio"],[role="menuitem"],[role="tab"],label,li'))
      .filter((el) => !DANS_ENTETE(el) && !NOTRE_UI_VC(el) && !el.closest('a[href]') && visible(el) && normTxt(el.innerText || el.textContent) === cible);
    const uniques = cands.filter((el) => !cands.some((o) => o !== el && el.contains(o)));
    if (uniques.length !== 1) return false;
    const el = uniques[0];
    if (estChoisi(el)) return true;
    try { el.click(); } catch (_) { return false; }
    return true;
  }
  async function choisirCategorieVc(ad) {
    const c = ad && ad.vcCategorie;
    if (!c || _catEnCours) return 0;
    _catEnCours = true; let k = 0;
    try {
      const niveaux = [['u', /univers|genre|pour qui|gender|department/, c.univers], ['c', /cat[ée]gorie|category|type/, c.categorie], ['s', /sous.?cat|cat[ée]gorie|type|subcategory/, c.sous]];
      for (const [cle, motif, lib] of niveaux) {
        if (!lib) continue;
        if (_catFaits.has(cle)) continue;
        if (await choisirNiveauVc(motif, lib)) { _catFaits.add(cle); k++; await attendreVc(400); }
        else break;            // le niveau suivant n'apparaît qu'après celui-ci
      }
    } catch (_) {}
    _catEnCours = false; return k;
  }
  // ── LE SMART LISTING : avancer d'une étape, jamais publier ────────────────
  const AVANCER_VC = /^(continuer|suivant|[ée]tape suivante|next|continue|g[ée]n[ée]rer( (mon|l['’]) ?annonce)?|analyser( mes| les)? photos)$/i;
  const JAMAIS_AVANCER = /publier|mettre en vente|mettre en ligne|soumettre|submit|publish|payer|paiement/i;
  const _avances = new Set();
  function avancerVc() {
    if (!(photosEtat && photosEtat.n > 0)) return false;          // les photos d'abord
    if (_avances.size >= 6) return false;
    const btns = Array.from(document.querySelectorAll('button,[role="button"],input[type="submit"]')).filter((b) => !DANS_ENTETE(b) && !NOTRE_UI_VC(b) && visible(b));
    for (const b of btns) {
      const t = String((b.innerText || b.value || '') || '').replace(/\s+/g, ' ').trim();
      if (!t || !AVANCER_VC.test(t)) continue;
      if (JAMAIS_AVANCER.test(t) || PRIX_ARGENT_VC.test(t) || NOM_BOOST_VC.test(t)) continue;
      if (b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
      const cle = location.pathname + '|' + t + '|' + (derniereEtape || '');
      if (_avances.has(cle)) return false;
      _avances.add(cle);
      try { b.click(); } catch (_) {}
      return true;
    }
    return false;
  }
  // ══════════════════════════════════════════════════════════════════════════
  // LES FICHES DU SMART LISTING : TAILLE, ÉTAT, PRIX (28 oct., 5.269)
  // ══════════════════════════════════════════════════════════════════════════
  // MESURÉ (panel_vc_form, 28 oct. 23 h 06) : l'écran « Détails » est une liste
  // de lignes-boutons « Marque Nike », « Taille Ajouter », « État Ajouter »,
  // « Prix Ajouter »… Chaque « Ajouter » ouvre une fiche (« Retourner en
  // arrière » pour fermer). Julien : « que l'extension fasse tout elle-même ».
  // La FORME d'une fiche n'a jamais été vue : on l'ouvre, on la relève
  // (`rapporterEtape`), et on ne clique QUE l'option au texte EXACT de la donnée
  // de Vinted (la taille « 40 » = « 40 », « EU 40 », « FR 40 » ; l'état mot pour
  // mot ; le prix tapé dans le seul champ de la fiche). Rien d'exact ⇒ on
  // referme la fiche et on le DIT ; un seul essai par champ et par onglet.
  // Jamais « Mettre en vente » ici (JAMAIS_AVANCER), jamais un bouton à prix.
  // Le texte d'une ligne, ses morceaux séparés par une espace (« Taille » et
  // « Ajouter » sont deux éléments : `innerText` les colle parfois).
  const texteLigne = (b) => { try { const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); const p = []; let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t) p.push(t); } return normTxt(p.join(' ')); } catch (_) { return normTxt(b.innerText || b.textContent); } };
  const ligneDetail = (libelle) => {
    const re = new RegExp('^' + libelle + '\\s+(.+)$', 'i');
    const c = Array.from(document.querySelectorAll('button,[role="button"]'))
      .filter((b) => !DANS_ENTETE(b) && !NOTRE_UI_VC(b) && visible(b) && re.test(texteLigne(b)));
    const u = c.filter((b) => !c.some((o) => o !== b && b.contains(o)));
    return u.length === 1 ? u[0] : null;
  };
  const valeurLigne = (b, libelle) => b ? texteLigne(b).replace(new RegExp('^' + libelle + '\\s+', 'i'), '') : '';
  const boutonRetour = () => Array.from(document.querySelectorAll('button,[role="button"]')).find((b) => visible(b) && !NOTRE_UI_VC(b) && /^retourner en arri[èe]re$|^retour$|^fermer$/i.test(String(b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').trim())) || null;
  const conteneurFiche = (retour) => {
    if (!retour) return null;
    const d = retour.closest('[role="dialog"],[aria-modal="true"]');
    if (d) return d;
    let el = retour.parentElement;
    for (let i = 0; el && i < 8; i++, el = el.parentElement) if (el.querySelectorAll('button,[role="option"],[role="radio"],li,label,input').length >= 3) return el;
    return null;
  };
  const sansSysteme = (t) => normTxt(t).replace(/^(eu|fr|taille|pointure)\s*:?\s*/, '').replace(/\s*(eu|fr)$/, '').replace(',', '.');
  async function ouvrirFiche(libelle) {
    const ligne = ligneDetail(libelle);
    if (!ligne) return null;
    try { ligne.click(); } catch (_) { return null; }
    for (let i = 0; i < 15; i++) { await attendreVc(200); const r = boutonRetour(); const c = conteneurFiche(r); if (c) { try { rapporterEtape(); } catch (_) {} return { retour: r, c }; } }
    return null;
  }
  async function fermerFiche(f) { try { const r = boutonRetour() || (f && f.retour); if (r) r.click(); } catch (_) {} await attendreVc(400); }
  async function confirmerFiche(f) {
    await attendreVc(500);
    const r = boutonRetour(); const c = r ? conteneurFiche(r) : null;
    if (!c) return;   // la fiche s'est refermée d'elle-même
    const ok = Array.from(c.querySelectorAll('button,[role="button"]')).find((b) => { const t = String(b.innerText || '').replace(/\s+/g, ' ').trim(); return visible(b) && /^(enregistrer|valider|confirmer|appliquer|ok|termin[ée])$/i.test(t) && !JAMAIS_AVANCER.test(t) && !PRIX_ARGENT_VC.test(t) && !b.disabled; });
    if (ok) { try { ok.click(); } catch (_) {} await attendreVc(500); }
    if (boutonRetour() && conteneurFiche(boutonRetour())) await fermerFiche(f);
  }
  function optionExacte(c, egal) {
    const cands = Array.from(c.querySelectorAll('button,[role="option"],[role="radio"],[role="menuitem"],label,li'))
      .filter((el) => visible(el) && !el.closest('a[href]') && egal(el.innerText || el.textContent || ''));
    const u = cands.filter((el) => !cands.some((o) => o !== el && el.contains(o)));
    return u.length === 1 ? u[0] : null;
  }
  async function choisirDansFiche(libelle, egal, systeme) {
    const f = await ouvrirFiche(libelle);
    if (!f) return 'pas-de-fiche';
    let el = optionExacte(f.c, egal);
    if (!el && systeme) {    // un onglet de système de tailles (EU / FR), unique : on l'essaie une fois
      const sys = optionExacte(f.c, (t) => /^(eu|fr)$/i.test(normTxt(t)));
      if (sys) { try { sys.click(); } catch (_) {} await attendreVc(600); el = optionExacte(f.c, egal); }
    }
    if (!el) { await fermerFiche(f); return 'pas-trouve'; }
    try { el.click(); } catch (_) {}
    await confirmerFiche(f);
    return 'fait';
  }
  async function prixDansFiche(prix) {
    const f = await ouvrirFiche('prix');
    if (!f) return 'pas-de-fiche';
    const ins = Array.from(f.c.querySelectorAll('input')).filter((i) => visible(i) && !i.disabled && /^(text|number|tel|)$/i.test(i.type || ''));
    if (ins.length !== 1) { await fermerFiche(f); return 'pas-trouve'; }
    const el = ins[0];
    if (!String(el.value || '').trim()) {
      try {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, String(prix));
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (_) { await fermerFiche(f); return 'pas-trouve'; }
    }
    await confirmerFiche(f);
    return 'fait';
  }
  let fiches = { taille: '', etat: '', prix: '' }; let _fichesEnCours = false;
  const FICHE_NOMS = { taille: 'Taille', etat: 'État', prix: 'Prix' };
  async function remplirFiches(ad) {
    if (_fichesEnCours || !['taille', '[ée]tat', 'prix'].some((l) => ligneDetail(l))) return 0;
    if (boutonRetour() && conteneurFiche(boutonRetour())) return 0;   // une fiche est déjà ouverte (lui, ou nous)
    _fichesEnCours = true; let k = 0;
    try {
      const essai = async (cle, libelle, faire) => {
        if (fiches[cle]) return;
        const l = ligneDetail(libelle);
        if (!l) return;
        if (!/^ajouter$/.test(valeurLigne(l, libelle))) { fiches[cle] = 'deja'; return; }
        let deja = false; const sk = 'vrmVcFiche:' + String(ad.id) + ':' + cle;
        try { deja = !!sessionStorage.getItem(sk); sessionStorage.setItem(sk, '1'); } catch (_) { deja = true; }
        if (deja) { fiches[cle] = 'pas-trouve'; return; }
        const r = await faire();
        const apres = ligneDetail(libelle);
        fiches[cle] = r === 'fait' && apres && !/^ajouter$/.test(valeurLigne(apres, libelle)) ? 'fait' : (r === 'fait' ? 'pas-su' : r);
        if (fiches[cle] === 'fait') k++;
        await attendreVc(400);
      };
      const taille = String(ad.taille || '').trim();
      if (taille) await essai('taille', 'taille', () => choisirDansFiche('taille', (t) => sansSysteme(t) === sansSysteme(taille), true));
      const etat = String(ad.etat || '').trim();
      if (etat) await essai('etat', '[ée]tat', () => choisirDansFiche('[ée]tat', (t) => normTxt(t) === normTxt(etat), false));
      const prix = Number(String(ad.price || '').replace(',', '.'));
      if (isFinite(prix) && prix > 0) await essai('prix', 'prix', () => prixDansFiche(String(ad.price).replace('.', ',')));
    } catch (_) {}
    _fichesEnCours = false; return k;
  }
  const lignesAChoisir = () => {
    const out = [];
    for (const [re, nom] of [['cat[ée]gorie', 'Catégorie'], ['mod[èe]le', 'Modèle'], ['taille', 'Taille'], ['[ée]tat', 'État'], ['prix', 'Prix'], ['votre adresse', 'Votre adresse']]) {
      const l = ligneDetail(re);
      if (l && /^ajouter$/.test(valeurLigne(l, re))) out.push(nom);
    }
    return out;
  };
  // ══════════════════════════════════════════════════════════════════════════
  // PUBLIER SANS BOOSTER (27 octobre, 5.236)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « je veux que ça publie tout seul sans booster ». Même garde que
  // Leboncoin (`lbc.js`, `publierSansBooster`), parce que le risque est le même :
  // DÉPENSER SON ARGENT. Le formulaire de Vestiaire n'a JAMAIS été vu d'ici :
  //   · toute option payante (boost, mise en avant, vitrine, sponsorisé…, ou un
  //     libellé qui porte un PRIX) est décochée, puis relue deux fois ; encore
  //     active ⇒ rien n'est cliqué ;
  //   · on ne clique qu'un bouton qui dit publier / mettre en vente / soumettre,
  //     jamais un bouton à prix, jamais un bouton qui nomme une option, jamais
  //     « annuler / brouillon / aperçu » ;
  //   · un champ OBLIGATOIRE resté vide (catégorie, modèle… que VRM ne devine
  //     pas) ⇒ on attend et on le DIT ; le prix affiché doit être celui de VRM ;
  //   · un clic par onglet (`sessionStorage`), noté AVANT de cliquer : une page
  //     rechargée ne republie jamais. Si Vestiaire REFUSE le formulaire (champ en
  //     erreur, bouton toujours là), le clic est rendu et on réessaie quand le
  //     champ est rempli — 3 fois au plus.
  //   · « publiée » n'est noté que sur une CONFIRMATION vue (la page quitte le
  //     formulaire, ou dit « soumis / en cours de vérification ») — jamais deviné.
  const PRIX_ARGENT_VC = /€|\beuros?\b|\beur\b|\d[.,]\d{2}\b|booster|boost|payer|paiement|premium|\bpack\b|mise en avant|mettre en avant|sponsoris|vitrine|spotlight|featur|promot/i;
  const NOM_BOOST_VC = /(boost|promot|featur|spotlight|sponsor|vitrine|mise en avant|mettre en avant|premium|\bpack\b|visibilit|highlight|top.?liste|remont|bump)/i;
  const NOTRE_UI_VC = (el) => !!(el.closest && el.closest('#vrm-vc-b,#vrm-vc-toast,#vrm-ile,#vrm-badge,[data-vrm]'));
  const attendreVc = (ms) => new Promise((r) => setTimeout(r, ms));
  function libelleDe(el) {
    try {
      let t = (el.labels && el.labels[0] && el.labels[0].innerText) || el.getAttribute('aria-label') || '';
      if (!t) { const l = el.closest('label'); if (l) t = l.innerText || ''; }
      if (!t) { const lb = el.getAttribute('aria-labelledby'); if (lb) t = lb.split(/\s+/).map((id) => { const e = document.getElementById(id); return e ? e.innerText : ''; }).join(' '); }
      if (!t && el.parentElement) t = el.parentElement.innerText || '';
      return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    } catch (_) { return ''; }
  }
  function optionsPayantes() {
    const tous = Array.from(document.querySelectorAll('input[type="checkbox"],input[type="radio"],[role="checkbox"],[role="switch"],[role="radio"],[aria-pressed]')).filter((cb) => {
      if (DANS_ENTETE(cb) || NOTRE_UI_VC(cb)) return false;
      const nom = ((cb.name || cb.getAttribute('name') || '') + ' ' + (cb.id || '') + ' ' + (cb.getAttribute('aria-label') || '')).toLowerCase();
      const lib = libelleDe(cb);
      if (NOM_BOOST_VC.test(nom) || NOM_BOOST_VC.test(lib)) return true;
      // Un choix qui porte un PRIX est payant — sauf « 0 € / gratuit », et sauf
      // un mode de LIVRAISON (on n'y touche jamais : il peut porter un prix).
      if (/livr|exp[ée]di|shipping|delivery|colis/i.test(nom + ' ' + lib)) return false;
      return /€|\beuros?\b/i.test(lib) && !/\b0(?:[.,]00)?\s*€|gratuit|free/i.test(lib);
    });
    return tous.filter((cb) => !(cb.tagName === 'INPUT' && tous.some((o) => o !== cb && o.tagName !== 'INPUT' && o.contains(cb))));
  }
  const estCoche = (cb) => {
    if (cb.tagName === 'INPUT') return !!cb.checked || cb.getAttribute('aria-checked') === 'true';
    if (cb.getAttribute('aria-checked') === 'true' || cb.getAttribute('aria-pressed') === 'true') return true;
    const inp = cb.querySelector && cb.querySelector('input[type="checkbox"],input[type="radio"]');
    return !!(inp && inp.checked);
  };
  // Les champs obligatoires restés vides : VRM ne les devine pas, il les NOMME.
  function obligatoiresVides() {
    const out = lignesAChoisir();
    document.querySelectorAll('input,select,textarea,[role="combobox"]').forEach((el) => {
      try {
        if (DANS_ENTETE(el) || NOTRE_UI_VC(el) || el.type === 'hidden' || el.disabled) return;
        const req = el.required || el.getAttribute('aria-required') === 'true';
        if (!req) return;
        if (el.type === 'file') return;   // les photos ont leur propre suivi
        if (el.type === 'checkbox' || el.type === 'radio') return;
        const v = String(el.value || el.getAttribute('data-choisi') || (el.getAttribute('role') === 'combobox' ? (el.getAttribute('aria-valuetext') || '') : '') || '').trim();
        if (!v) out.push((libelleDe(el) || el.name || el.id || 'un champ').slice(0, 40));
      } catch (_) {}
    });
    return out;
  }
  const enErreur = () => Array.from(document.querySelectorAll('[aria-invalid="true"]')).filter((el) => !DANS_ENTETE(el) && !NOTRE_UI_VC(el)).map((el) => (libelleDe(el) || el.name || '').slice(0, 40));
  // Le prix AFFICHÉ doit être celui de VRM (un champ prérempli ailleurs part tel quel sinon).
  function prixRefusVc(ad) {
    const el = champ([/prix|price|montant/]);
    // Smart listing : le prix vit dans la LIGNE « Prix 89 € » (fiche), pas un champ.
    const lp = el ? null : ligneDetail('prix');
    if (!el && !lp) return 'je ne vois pas le champ du prix — rien n\'est publié';
    const brut = el ? String(el.value || '') : valeurLigne(lp, 'prix');
    const lu = Number(brut.replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, ''));
    const voulu = Number(String(ad.price || '').replace(',', '.'));
    if (!isFinite(voulu) || voulu <= 0) return 'le prix de VRM est illisible — rien n\'est publié';
    if (!isFinite(lu) || Math.abs(lu - voulu) > 0.005) return `le prix sur la page (${esc(brut)}) n'est pas celui de VRM (${voulu} €) — rien n'est publié`;
    return '';
  }
  const PAGE_CONFIRMEE = /merci|f[ée]licitations|a bien [ée]t[ée]|soumis|en cours de (v[ée]rification|validation|mod[ée]ration)|submitted|under review|bient[ôo]t en ligne/i;
  let publication = { etat: '', raison: '', essais: 0, bouton: '', urlClic: '' };
  async function publierSansBooster(ad) {
    if (!ad || ad.publier !== true) return { ok: false, raison: '' };
    const cle = 'vrmVcPublieClique:' + String(ad.id);
    let deja = true;
    try { deja = !!sessionStorage.getItem(cle); } catch (_) { deja = true; }
    if (deja) return { ok: false, raison: `j'ai déjà cliqué « Publier » pour ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'} dans cet onglet — je ne reclique jamais (une seconde publication est pire)` };
    const vides = obligatoiresVides();
    if (vides.length) return { ok: false, attente: true, raison: 'il reste à choisir : ' + vides.slice(0, 3).join(', ') + ' — VRM ne le devine pas, choisis-le et je publie' };
    const pk = prixRefusVc(ad); if (pk) return { ok: false, raison: pk };
    for (const cb of optionsPayantes()) {
      if (!estCoche(cb)) continue;
      if (cb.getAttribute('role') === 'radio' || cb.type === 'radio') continue;   // un radio ne se décoche pas
      try { cb.click(); } catch (_) {}
      await attendreVc(120);
    }
    await attendreVc(450);
    if (optionsPayantes().some(estCoche)) return { ok: false, raison: 'une option payante est encore active — rien n\'est publié : publie toi-même, sans booster' };
    await attendreVc(300);
    const opts = optionsPayantes();
    if (opts.some(estCoche)) return { ok: false, raison: 'une option payante est encore active — rien n\'est publié : publie toi-même, sans booster' };
    const PUBLIER = /publier|mettre en vente|mettre en ligne|soumettre|envoyer (?:mon|l['’])\s*article|publish|submit|list (?:my )?item/i;
    const NEG = /annuler|retour|pr[ée]c[ée]dent|revenir|\bback\b|supprim|brouillon|draft|plus tard|aper[çc]u|pr[ée]visualis|ajouter|s[ée]lectionner|choisir|enregistrer/i;
    const lib = (b) => (((b.innerText || b.value || '') + ' ' + (b.getAttribute('aria-label') || '')) || '').replace(/\s+/g, ' ').trim();
    const actif = (b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !!lib(b);
    // Le bouton est-il celui d'une OPTION (dans sa carte) ? Le plus petit bloc qui
    // le contient et contient une option payante — mais pas le FORMULAIRE entier
    // (un bloc qui porte la description, le prix ou les photos n'est pas une carte).
    const dansCarte = (b) => { let el = b.parentElement; for (let i = 0; el && i < 6; i++, el = el.parentElement) { const n = opts.filter((o) => el.contains(o)).length; if (n > 1) return false; if (n === 1) return !el.querySelector('textarea,input[type="file"]') && !el.matches('form'); } return false; };
    const sur = (b) => actif(b) && !PRIX_ARGENT_VC.test(lib(b)) && !NOM_BOOST_VC.test(lib(b)) && !NEG.test(lib(b)) && !dansCarte(b);
    const btns = Array.from(document.querySelectorAll('button,[role="button"],input[type="submit"]')).filter((el) => !DANS_ENTETE(el) && !NOTRE_UI_VC(el));
    const b = btns.find((x) => sur(x) && PUBLIER.test(lib(x)));
    if (!b) return { ok: false, attente: true, raison: 'je ne vois pas encore de bouton de publication gratuite — rien n\'est cliqué' };
    if (optionsPayantes().some(estCoche)) return { ok: false, raison: 'une option payante s\'est activée — rien n\'est publié' };
    publication.urlClic = location.href; publication.bouton = lib(b).slice(0, 40);
    try { sessionStorage.setItem(cle, JSON.stringify({ at: Date.now(), url: publication.urlClic, bouton: publication.bouton })); } catch (_) { return { ok: false, raison: 'je ne peux pas retenir le clic dans cet onglet — rien n\'est publié' }; }
    try { b.click(); } catch (_) {}
    return { ok: true, bouton: publication.bouton, cle };
  }
  // Après le clic : confirmation vue ⇒ notée « publiée » ; formulaire refusé
  // (un champ en erreur, le même bouton toujours là) ⇒ le clic est rendu.
  async function suivreApresClic(ad, cle) {
    for (let i = 0; i < 60; i++) {
      await attendreVc(500);
      const texte = String((document.body && document.body.innerText) || '').slice(0, 20000);
      const quitte = location.href !== publication.urlClic && !formulaireVisible();
      if (quitte || (PAGE_CONFIRMEE.test(texte) && !formulaireVisible())) {
        publication.etat = 'publiee'; publication.raison = '';
        const r = await send({ action: 'publiee', url: location.href });
        if (!(r && r.ok)) publication.raison = 'publiée, mais VRM n\'a pas pu la noter — clique « Déjà publiée » dans VRM';
        return;
      }
      const err = enErreur();
      if (i >= 3 && err.length && formulaireVisible()) {
        try { sessionStorage.removeItem(cle); } catch (_) {}
        publication.etat = 'refusee'; publication.raison = 'Vestiaire demande encore : ' + err.slice(0, 3).join(', ') + ' — complète et je republie';
        return;
      }
    }
    publication.etat = 'pas-su'; publication.raison = 'j\'ai cliqué « ' + publication.bouton + ' » mais je n\'ai vu aucune confirmation — vérifie dans tes articles, je ne reclique pas';
  }
  let _pubEnCours = false;
  async function tenterPublication(ad) {
    if (_pubEnCours || !ad || ad.publier !== true) return;
    if (publication.etat === 'publiee' || publication.etat === 'clic' || publication.etat === 'pas-su' || publication.etat === 'stop') return;
    // Les photos d'abord : sans elles Vestiaire refuse (ou publie sans).
    if (!(photosEtat && photosEtat.n > 0)) { publication.raison = 'j\'attends que les photos soient attachées avant de publier'; return; }
    // Toutes détourées, toutes en JPG/PNG — sinon VRM ne publie pas (sa règle du 27 oct.).
    if (photosEtat.pasDetourees > 0 || photosEtat.horsFormat > 0) { publication.etat = 'stop'; publication.raison = (photosEtat.pasDetourees ? photosEtat.pasDetourees + ' photo(s) pas détourée(s) (' + photosEtat.raisonDetourage + ')' : photosEtat.horsFormat + ' photo(s) ni JPG ni PNG') + ' — je ne publie pas'; return; }
    if (publication.essais >= 3) { publication.etat = 'stop'; publication.raison = 'Vestiaire a refusé 3 fois — publie toi-même, sans booster'; return; }
    _pubEnCours = true;
    try {
      const r = await publierSansBooster(ad);
      if (r.ok) { publication.essais++; publication.etat = 'clic'; publication.raison = ''; bandeau(faits, ad); await suivreApresClic(ad, r.cle); }
      else { publication.raison = r.raison || ''; if (!r.attente && r.raison) publication.etat = 'stop'; }
    } finally { _pubEnCours = false; bandeau(faits, ad); }
  }
  function bandeau(n, ad) {
    // 29 déc. (revue ext-panneau) : dans la langue de l'écran (VRM_UI.T, clés `vd29_*`) ; en français, le texte d'origine.
    const UIv = globalThis.VRM_UI, FRv = !UIv || typeof UIv.langue !== 'function' || UIv.langue() === 'fr';
    const TV = (k, fr, v) => (FRv || !(UIv.MOTS && UIv.MOTS[k]) ? fr : UIv.T(k, v));
    let el = document.getElementById('vrm-vc-b');
    if (!el) {
      el = document.createElement('div'); el.id = 'vrm-vc-b';
      if (globalThis.VRM_UI) globalThis.VRM_UI.habiller(el, 'bandeau'); else el.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483646;max-width:min(420px,92vw);background:#10141B;color:#E8ECF2;border:1px solid #1E2530;border-radius:12px;padding:11px 14px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 1px 2px rgba(0,0,0,.35),0 16px 40px rgba(0,0,0,.36)';   // 5.406 : la feuille commune (vrm-ui.js)
      document.documentElement.appendChild(el);
    }
    // 29 déc. (revue ext-panneau) : ni émoji, ni orange (un geste = du gras, l'encre du bandeau).
    // ⚠️ ON DIT LE CHIFFRE, PAS « C'EST PRÊT ». Zéro champ reconnu est une
    //    information utile — et la seule honnête quand c'est le cas.
    const photos = photosEtat
      ? (photosEtat.n > 0
          ? (FRv ? `<b>${photosEtat.n} photo${photosEtat.n > 1 ? 's' : ''} attachée${photosEtat.n > 1 ? 's' : ''}</b>${photosEtat.origine ? ' (sans détourage, ton choix)' : (photosEtat.n > 1 ? ' détourées' : ' détourée')}${photosEtat.rates ? ` (${photosEtat.rates} illisible${photosEtat.rates > 1 ? 's' : ''})` : ''}${photosEtat.pasDetourees ? ` · ${photosEtat.pasDetourees} pas détourée${photosEtat.pasDetourees > 1 ? 's' : ''} (${esc(photosEtat.raisonDetourage)}), laissée${photosEtat.pasDetourees > 1 ? 's' : ''} de côté` : ''}.`
            : `<b>${esc(TV('vd29_ph_n', '', { n: photosEtat.n }))}</b>${esc(photosEtat.origine ? TV('vd29_ph_sans', '') : TV('vd29_ph_det', ''))}${photosEtat.rates ? esc(TV('vd29_ph_rates', '', { n: photosEtat.rates })) : ''}${photosEtat.pasDetourees ? esc(TV('vd29_ph_pasdet', '', { n: photosEtat.pasDetourees, r: photosEtat.raisonDetourage })) : ''}.`)
          : esc(TV('vd29_ph_aucune', `aucune photo attachée — ${photosEtat.raison || 'raison inconnue'}.`, { r: photosEtat.raison || TV('vd29_raison_inconnue', 'raison inconnue') })))
      : esc(TV('vd29_ph_attente', `j'attache les photos dès que l'étape photo s'affiche.`));
    // ⚠️ L'ARRÊT AU BOUT DE 90 s SE DISAIT EN SILENCE. La mise en vente eBay se
    //    fait en étapes : passé ce délai, le remplissage attendait des champs
    //    qu'il ne surveillait plus, et rien ne le disait. Même défaut mesuré et
    //    corrigé sur Leboncoin — « Re-remplir » RELANCE la surveillance, sans
    //    quoi il ne servirait qu'une fois.
    const fini = arrete
      ? `<div style="font-weight:600;margin-top:6px">${FRv ? `Je ne remplis plus tout seul (c'est fini après 10 min). Le dépôt se fait peut-être en plusieurs étapes : à chaque nouvelle étape, clique <b>Re-remplir</b>.` : esc(TV('vd29_fini', ''))}</div>`
      : '';
    const pub = ad.publier !== true ? ''
      : publication.etat === 'publiee' ? `<div data-vc-pub="publiee" style="margin-top:6px"><b>${esc(TV('vd29_publiee', 'Publiée sans booster.'))}</b> ${publication.raison ? esc(publication.raison) : esc(TV('vd29_notee', 'VRM l\'a notée publiée.'))}</div>`
      : publication.etat === 'clic' ? `<div data-vc-pub="clic" style="margin-top:6px">${esc(TV('vd29_clic', `J'ai cliqué « ${publication.bouton} » (sans booster) — j'attends la confirmation de Vestiaire…`, { b: publication.bouton }))}</div>`
      : publication.raison ? `<div data-vc-pub="${esc(publication.etat || 'attente')}" style="font-weight:600;margin-top:6px">${esc(publication.raison)}</div>`
      : `<div data-vc-pub="attente" style="margin-top:6px">${esc(TV('vd29_auto', 'Je publie tout seul, sans booster, dès que tout est rempli.'))}</div>`;
    const vcCat = ad.vcCategorie || null;
    const cheminCat = vcCat ? [vcCat.univers, vcCat.categorie, vcCat.sous].filter(Boolean).join(' › ') : '';
    const manqueCat = vcCat && Array.isArray(vcCat.manque) ? vcCat.manque : [];
    const ligneCat = !vcCat ? ''
      : `<div data-vc-categorie="${catChoisis ? 'choisie' : (cheminCat ? 'attente' : 'inconnue')}" style="margin-top:6px">${cheminCat ? `${esc(TV('vd29_cat', 'Catégorie (d\'après Vinted) :'))} <b>${esc(cheminCat)}</b>${catChoisis ? (FRv ? ` — ${catChoisis} niveau${catChoisis > 1 ? 'x' : ''} choisi${catChoisis > 1 ? 's' : ''}.` : esc(TV('vd29_cat_n', '', { n: catChoisis }))) : esc(TV('vd29_cat_attente', ' — je la choisis dès qu\'elle s\'affiche.'))}` : esc(TV('vd29_cat_inconnue', 'Catégorie : je n\'ai pas pu la déduire de Vinted.'))}${manqueCat.length ? ` <span style="font-weight:600">${esc(TV('vd29_a_choisir', `À choisir toi-même : ${manqueCat.join(', ')}.`, { l: manqueCat.join(', ') }))}</span>` : ''}</div>`;
    const fl = Object.entries(fiches).filter(([, v]) => v);
    const ligneFiches = !fl.length ? '' : `<div data-vc-fiches style="margin-top:6px">${fl.map(([c, v]) => { const nom = TV('vd29_f_' + c, FICHE_NOMS[c]); return v === 'fait' || v === 'deja' ? `${esc(nom)} ✓` : `<span style="font-weight:600">${esc(v === 'pas-trouve' ? TV('vd29_f_choisir_pt', `${nom} : à choisir toi-même (pas d'option identique à Vinted)`, { f: nom }) : TV('vd29_f_choisir', `${nom} : à choisir toi-même`, { f: nom }))}</span>`; }).join(' · ')}</div>`;
    const ligneEtiq = ad.etiquette === 'placee' ? `<div data-vc-etiq="placee" style="margin-top:6px">${esc(TV('vd29_etiq_ok', 'Photo de l\'étiquette mise en 2ᵉ (case « Étiquette »).'))}</div>`
      : ad.etiquette === 'pas-choisie' ? `<div data-vc-etiq="pas-choisie" style="margin-top:6px;font-weight:600">${esc(TV('vd29_etiq_pas', 'Photo de l\'étiquette pas choisie dans VRM : glisse-la sur la case « Étiquette » (ou choisis-la dans VRM → Vestiaire).'))}</div>`
      : ad.etiquette === 'introuvable' ? `<div data-vc-etiq="introuvable" style="margin-top:6px;font-weight:600">${esc(TV('vd29_etiq_perdue', 'La photo d\'étiquette choisie dans VRM n\'est plus dans l\'annonce : choisis-en une autre.'))}</div>` : '';
    poserHtml(el, (n > 0
      ? `<b>N°${esc(ad.numero)}</b> — ${FRv ? `${n} champ${n > 1 ? 's' : ''} rempli${n > 1 ? 's' : ''}.` : esc(TV(n > 1 ? 'vd29_champs_n' : 'vd29_champs_1', '', { n }))} ${photos}${ad.publier === true ? '' : esc(TV('vd29_relis', ' Relis tout, vérifie la catégorie et choisis le modèle, puis publie.'))}`
      : (formulaireVisible()
        ? `<b>N°${esc(ad.numero)}</b> — ${esc(TV('vd29_aucun_champ', 'je n\'ai reconnu aucun champ sur cette page.'))} ${photos} ${esc(TV('vd29_copie', 'Copie la description ci-dessous et colle-la.'))}`
        : (/smart-listing/i.test(location.pathname)
          ? `<b>N°${esc(ad.numero)}</b> — ${esc(TV('vd29_attends', 'j\'attends l\'étape des photos du dépôt Vestiaire. Si tu vois une page de connexion, connecte-toi : je reprends ensuite.'))}`
          : `<b>N°${esc(ad.numero)}</b> — ${FRv ? `clique <b>« Vendre un article »</b> sur Vestiaire : je remplis dès que le formulaire s'affiche.` : esc(TV('vd29_vendre', ''))}`)))
      + ligneCat + ligneFiches + ligneEtiq + pub + fini
      + (photosEtat && photosEtat.n === 0 && photosEtat.pasDetourees > 0
        ? `<button id="vrm-vc-orig" data-vc-photos-origine style="display:block;width:100%;min-height:54px;margin-top:9px;border:0;background:#F5F5F7;color:#000;border-radius:27px;padding:8px 16px;font:600 14px system-ui,sans-serif;cursor:pointer">${esc(TV('vd29_orig', 'Attacher mes photos sans détourage'))}</button>`
        : '')
      + `<div style="display:flex;gap:6px;margin-top:9px">
           <button id="vrm-vc-refill" style="flex:1;border:1px solid #1E2530;background:transparent;color:#E8ECF2;border-radius:9px;padding:7px;font:600 11.5px system-ui,sans-serif;cursor:pointer">${esc(TV('vd29_refill', 'Re-remplir'))}</button>
           <button id="vrm-vc-cdesc" style="flex:1;border:1px solid #1E2530;background:transparent;color:#E8ECF2;border-radius:9px;padding:7px;font:600 11.5px system-ui,sans-serif;cursor:pointer">${esc(TV('vd29_cdesc', 'Copier la description'))}</button>
           <button id="vrm-vc-close" title="${esc(TV('vd29_fermer', 'Fermer'))}" aria-label="${esc(TV('vd29_fermer', 'Fermer'))}" style="border:1px solid #1E2530;background:transparent;color:#8A93A3;border-radius:9px;padding:7px 9px;font:11.5px system-ui,sans-serif;cursor:pointer">✕</button>
         </div>
         <div style="color:#8A93A3;font-size:10px;margin-top:7px">${esc(ad.publier === true ? TV('vd29_pied_auto', 'VRM ne coche jamais d\'option payante (boost, mise en avant) et ne clique jamais un bouton qui porte un prix. La catégorie suit celle de Vinted ; le modèle, VRM ne le devine pas.') : TV('vd29_pied', 'VRM ne publie pas à ta place ici : relis et clique toi-même. Une fois publiée, note-la « Déjà publiée » dans VRM.'))}</div>`);
    el.querySelector('#vrm-vc-refill').onclick = () => { relancer(ad); };
    const orig = el.querySelector('#vrm-vc-orig');
    if (orig) orig.onclick = () => { orig.disabled = true; orig.textContent = TV('vd29_attache', 'J\'attache les photos…'); attacherPhotos(ad, { origine: true }).then((r2) => { photosEtat = r2; bandeau(faits, ad); }); };
    el.querySelector('#vrm-vc-cdesc').onclick = () => { copyDire(ad.description || '', 'Description'); };
    el.querySelector('#vrm-vc-close').onclick = () => { clearInterval(minuteur); el.remove(); send({ action: 'fini' }); };
  }
  // eBay reconstruit son formulaire au fil des étapes : on réessaie, sans jamais
  // écraser ce qui est déjà saisi. On s'arrête au bout de 90 s — et on le DIT.
  let essais = 0, faits = 0, minuteur = null, arrete = false, catChoisis = 0;
  let photosFaites = false, photosEtat = null;
  function surveiller(ad) {
    clearInterval(minuteur);
    minuteur = setInterval(() => {
      essais++;
      // Les comboboxes React (état/marque/pointure) se remplissent en async ;
      // leur compte s'ajoute à `composFaits`, que `remplir` additionne.
      remplirComposants(ad).then((k) => { if (k) { const nn = remplir(ad); if (nn > faits) { faits = nn; bandeau(faits, ad); } } });
      choisirCategorieVc(ad).then((k) => { if (k) { catChoisis += k; faits += k; bandeau(faits, ad); } });
      if (essais % 3 === 0 && avancerVc()) bandeau(faits, ad);
      if (essais % 2 === 1 && photosEtat && photosEtat.n > 0) remplirFiches(ad).then((k) => { if (k) faits += k; bandeau(faits, ad); });
      const n = remplir(ad);
      if (n > faits) { faits = n; bandeau(faits, ad); }
      // Les photos : dès qu'une étape porte un champ fichier, on attache. UNE
      // seule fois — ré-attacher écraserait ce qu'il vient d'ajouter lui-même.
      if (!photosFaites && champsFichier().length) {
        photosFaites = true;
        attacherPhotos(ad).then((r2) => { photosEtat = r2; bandeau(faits, ad); });
      }
      if (/smart-listing/i.test(location.pathname) && !formulaireVisible()) rapporterEtape();
      if (formulaireVisible()) { rapporterEtape(); if (essais % 2 === 0) tenterPublication(ad); }
      if (essais > 600) { clearInterval(minuteur); arrete = true; bandeau(faits, ad); }
    }, 1000);
  }
  function relancer(ad) {
    arrete = false; essais = 0;
    _composFaits = new Set(); composFaits = 0;   // « Re-remplir » rouvre les menus
    _catFaits = new Set(); catChoisis = 0;
    fiches = { taille: '', etat: '', prix: '' };
    try { ['taille', 'etat', 'prix'].forEach((c) => sessionStorage.removeItem('vrmVcFiche:' + String(ad.id) + ':' + c)); } catch (_) {}
    if (publication.etat === 'stop' || publication.etat === 'refusee') publication = { etat: '', raison: '', essais: 0, bouton: '', urlClic: '' };
    faits = remplir(ad);
    if (!photosFaites && champsFichier().length) {
      photosFaites = true;
      attacherPhotos(ad).then((r2) => { photosEtat = r2; bandeau(faits, ad); });
    }
    surveiller(ad);
    bandeau(faits, ad);
  }
  async function auto() {
    if (!estFormulaire()) return;
    const r = await send({ action: 'getPending' });
    const ad = (r && r.ok && r.ad) ? r.ad : null;
    // 5.243 : la STRUCTURE du formulaire (noms de champs, libellés et codes des
    // options — jamais une saisie) se relève aussi quand le dépôt est ouvert à
    // la main, sans paire lancée depuis VRM : c'est elle qui permettra de
    // choisir la catégorie tout seul. Rien n'est rempli ni cliqué ici.
    if (!ad) { releverSansDepot(); return; }
    // 5.268 : une page « vendre » SANS formulaire (l'accueil `/sell-clothes-online/`,
    // où VRM t'envoyait jusqu'ici) ne fait rien d'elle-même. On va au smart
    // listing (`/smart-listing/`, mesuré), UNE fois par paire et par onglet —
    // une navigation dans le même site, jamais un clic sur un bouton.
    if (!/smart-listing/i.test(location.pathname) && /sell|vendre/i.test(location.pathname)) {
      const cleNav = 'vrmVcVersSmart:' + String(ad.id);
      let deja = true; try { deja = !!sessionStorage.getItem(cleNav); } catch (_) { deja = true; }
      await new Promise((res) => setTimeout(res, 1500));
      if (!deja && !formulaireVisible()) {
        try { sessionStorage.setItem(cleNav, '1'); } catch (_) {}
        toast('VRM ouvre le formulaire de dépôt de Vestiaire…');
        location.assign('/smart-listing/');
        return;
      }
    }
    bandeau(0, ad);
    surveiller(ad);
    // Un clic « Publier » déjà fait dans cet onglet (la page a rechargé après) :
    // on ne reclique pas, on regarde si la confirmation est là.
    if (ad.publier === true && publication.etat === '') {
      let note = null; const cle = 'vrmVcPublieClique:' + String(ad.id);
      try { note = JSON.parse(sessionStorage.getItem(cle) || 'null'); } catch (_) { note = null; }
      if (note && note.url) { publication.etat = 'clic'; publication.urlClic = note.url; publication.bouton = String(note.bouton || '').slice(0, 40); bandeau(0, ad); suivreApresClic(ad, cle).then(() => bandeau(faits, ad)); }
    }
  }
  // La STRUCTURE du formulaire me revient — noms de champs, libellés d'options,
  // présence d'un champ fichier ; AUCUN contenu saisi. C'est ce qui permettra de
  // viser juste au lieu de deviner (je n'ai jamais vu ce formulaire : il est
  // derrière la connexion).
  // ⚠️ CHAQUE ÉTAPE DISTINCTE, pas une seule : la mise en vente eBay se fait en
  //    plusieurs écrans, et n'en garder qu'un revient à ne rien savoir des
  //    autres — c'est exactement le défaut corrigé pour `lbc_recon.etapes`.
  let derniereEtape = '';
  // ⚠️⚠️ CE RELEVÉ N'AVAIT APPRIS AUCUNE DES LEÇONS DE LEBONCOIN (1er oct.) :
  //   1. il captait la BARRE DE RECHERCHE (`_nkw`) et les champs cachés comme s'ils
  //      étaient des champs du formulaire — alors que `champ()` les écarte déjà par
  //      `DANS_ENTETE`/`PAS_UN_CHAMP_DE_DEPOT`/hidden. Un relevé pollué me fait
  //      viser un faux champ au prochain passage. On applique les MÊMES gardes.
  //   2. il ne lisait que les `<select>` natifs — or le formulaire de mise en vente
  //      d'eBay (comme Leboncoin) utilise des listes REACT (`role="combobox"` +
  //      `role="option"`), que `document.querySelectorAll('select')` ne voit pas.
  //      C'est « ça ne met pas la catégorie » : la liste existe, on ne la mesurait
  //      pas. On relève son libellé, ses options ET le CODE réel de chaque option
  //      (`value`/`data-value`/`data-qa-id`/id) — jamais une valeur saisie.
  //   3. il ne portait PAS la version de l'extension qui l'a écrit. §8 : sans elle,
  //      une étape manquante me fait DEVINER « défaut ou version trop ancienne ».
  function champDepot(el) {
    try {
      if (el.type === 'hidden' || el.disabled) return false;
      if (DANS_ENTETE(el)) return false;
      const lab = (el.labels && el.labels[0] && el.labels[0].innerText) || '';
      const hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.placeholder || '') + ' ' + lab).toLowerCase();
      return !PAS_UN_CHAMP_DE_DEPOT.test(hay);
    } catch (_) { return false; }
  }
  let _releveMinuteur = null;
  function releverSansDepot() {
    if (_releveMinuteur || !/sell|deposit|vendre|smart-listing/i.test(location.pathname)) return;
    let tours = 0;
    _releveMinuteur = setInterval(() => {
      tours += 1;
      try { if (formulaireVisible() || /smart-listing/i.test(location.pathname)) rapporterEtape(); } catch (_) {}
      if (tours > 90) { clearInterval(_releveMinuteur); _releveMinuteur = null; }
    }, 2000);
  }
  function rapporterEtape() {
    try {
      const fields = [];
      document.querySelectorAll('input, select, textarea').forEach((el) => {
        if (!champDepot(el)) return;
        // ⚠️ AUCUNE valeur saisie : on note SI le champ est rempli et sa LONGUEUR
        //    (un booléen, un nombre), jamais le texte — et `multiple`/`accept` d'un
        //    champ photo, qui décide si on pose les photos d'un coup ou une par une.
        const val = (() => { try { return String(el.value || ''); } catch (_) { return ''; } })();
        fields.push({ tag: el.tagName.toLowerCase(), type: el.type || '', name: el.name || '', id: el.id || '',
          ph: el.placeholder || '', aria: el.getAttribute('aria-label') || '',
          label: ((el.labels && el.labels[0] && el.labels[0].innerText) || '').slice(0, 60),
          qa: el.getAttribute('data-testid') || el.getAttribute('data-test-id') || '',
          rempli: !!val.trim(), len: val.length,
          multiple: el.type === 'file' ? !!el.multiple : undefined,
          accept: el.type === 'file' ? (el.accept || '') : undefined });
      });
      const selects = [];
      document.querySelectorAll('select').forEach((el) => {
        if (!champDepot(el)) return;
        selects.push({ name: el.name || '', id: el.id || '', forme: 'select',
          label: ((el.labels && el.labels[0] && el.labels[0].innerText) || '').slice(0, 50),
          options: Array.from(el.options || []).slice(0, 25).map((o) => String(o.textContent || '').trim().slice(0, 40)),
          optcodes: Array.from(el.options || []).slice(0, 25).filter((o) => o.value).map((o) => ({ t: String(o.textContent || '').trim().slice(0, 40), v: String(o.value).slice(0, 40) })) });
      });
      // Les listes REACT (combobox/listbox) — invisibles à `querySelectorAll('select')`.
      // ⚠️ Une `listbox` rattachée à un `combobox` par `aria-controls` est le
      //    conteneur d'options de ce combobox, pas une seconde liste : on l'écarte
      //    pour ne pas compter la même liste deux fois.
      const boxesControlees = new Set();
      document.querySelectorAll('[role="combobox"][aria-controls]').forEach((c) => { const id = c.getAttribute('aria-controls'); if (id) boxesControlees.add(id); });
      document.querySelectorAll('[role="combobox"],[role="listbox"]').forEach((el) => {
        if (!champDepot(el)) return;
        if ((el.getAttribute('role') || '') === 'listbox' && el.id && boxesControlees.has(el.id)) return;
        const g = (a) => { try { return el.getAttribute(a) || ''; } catch (_) { return ''; } };
        const lib = (((el.labels && el.labels[0] && el.labels[0].innerText) || '') || g('aria-label') || String(el.textContent || '')).slice(0, 50);
        // Les options d'un combobox ouvert OU rattaché par aria-controls.
        let opts = [];
        try {
          const ctrl = g('aria-controls'); const box = ctrl && document.getElementById(ctrl);
          const scope = box || el.parentElement || document;
          opts = Array.from(scope.querySelectorAll('[role="option"]')).slice(0, 30);
        } catch (_) {}
        selects.push({ name: el.name || '', id: el.id || '', forme: 'composant', role: g('role'), controls: g('aria-controls'),
          label: lib,
          options: opts.map((o) => String(o.textContent || '').trim().slice(0, 40)),
          optcodes: opts.map((o) => ({ t: String(o.textContent || '').trim().slice(0, 40), v: String(o.getAttribute('data-value') || o.getAttribute('value') || o.getAttribute('data-qa-id') || o.id || '').slice(0, 40) })).filter((o) => o.v) });
      });
      const fileInputs = Array.from(document.querySelectorAll('input[type="file"]')).filter((el) => !el.disabled && !DANS_ENTETE(el));
      const fichiers = fileInputs.length;
      const fichiersMultiple = fileInputs.some((el) => el.multiple);
      // 28 oct. : le smart listing avance par BOUTONS et tuiles, pas par champs :
      // on relève leurs LIBELLÉS (textes de l'interface, 40 caractères, 40 au
      // plus) et les titres de l'étape — jamais une saisie.
      const boutons = Array.from(document.querySelectorAll('button,[role="button"],[role="option"],[role="radio"],[role="tab"]'))
        .filter((b) => !DANS_ENTETE(b) && !NOTRE_UI_VC(b) && visible(b))
        .map((b) => String(b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean);
      const boutonsUniques = Array.from(new Set(boutons)).slice(0, 40);
      const titres = Array.from(document.querySelectorAll('h1,h2,h3')).filter((h) => !DANS_ENTETE(h) && !NOTRE_UI_VC(h)).map((h) => String(h.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 10);
      const signature = fields.map((f) => f.name || f.id).join('|') + '#' + selects.length + '#' + fichiers + '#' + titres.join('/').slice(0, 60) + '#' + boutonsUniques.length;
      if (!fields.length && !selects.length && !fichiers && !boutonsUniques.length) return;
      if (signature === derniereEtape) return;
      derniereEtape = signature;
      send({ action: 'vcForm', url: location.href, fields, selects, fichiers, fichiersMultiple, boutons: boutonsUniques, titres, ver: EXT_VER, etape: signature.slice(0, 120) });
    } catch (_) {}
  }

  auto();
  // eBay est une application à page unique : l'URL change sans rechargement.
  let derniere = location.href;
  minuterieVivante(() => {
    if (location.href === derniere) return;
    derniere = location.href; essais = 0; faits = 0; arrete = false;
    if (!minuteur || arrete) auto();
  }, 1500);
})();
