// ════════════════════════════════════════════════════════════════════════════
//  LES BROUILLONS DE L'EXTENSION (5.630.0 `articlesext`, 12 déc.) — Annonces → « Brouillons ».
//
//  Julien : « dans l'extension, on puisse ajouter un article, publier un article sur les plateformes en prenant les photos
//  de studio avec le numéro du coup déjà étiqueté. Comme ça, on peut mettre en brouillon plein d'articles et après on les
//  publie après. » Ce fichier est la VUE (rien n'écrit d'ici, le fond refait toutes les gardes) :
//   · « Nouvel article » ouvre le studio de l'extension (vrm-studio.html : N° réservé, photos marquées) ;
//   · la liste : TOUS les articles pas encore en ligne, par N° — ceux du studio de l'app (« Pas encore en ligne ») et ceux
//     de l'extension, la même liste (`articlesLister` lit les fiches de VRM + la ligne de l'extension) ; couverture,
//     nombre de photos, titre, prix, ce qui manque, l'état de la file par site ;
//   · « Publier N » : SA feuille — les sites (Vinted, Leboncoin, Vestiaire ; eBay se publie dans VRM), « Publier » ou
//     « Brouillon Vinted », les champs qui MANQUENT demandés ici (jamais devinés), puis UNE confirmation. Le fond pose une
//     demande par article × site dans la file de publication (`vrm_aussi_file`) : une à la fois, son rythme au hasard.
//  Composants communs (`VRM_UI` : vu-plaque, vu-btn, vu-seg, vu-n) ; textes en 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_ARTICLES) return;
  const UI = globalThis.VRM_UI || null;
  const esc = UI ? UI.esc : (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LANGUE = UI ? UI.langue() : 'fr';
  const MOTS = {
    enLigne: { fr: 'En ligne', en: 'Online', es: 'En línea', it: 'Online', de: 'Online' },
    brouillons: { fr: 'Brouillons', en: 'Drafts', es: 'Borradores', it: 'Bozze', de: 'Entwürfe' },
    brouillonsN: { fr: 'Brouillons · {n}', en: 'Drafts · {n}', es: 'Borradores · {n}', it: 'Bozze · {n}', de: 'Entwürfe · {n}' },
    vue: { fr: 'Annonces ou brouillons', en: 'Listings or drafts', es: 'Anuncios o borradores', it: 'Annunci o bozze', de: 'Anzeigen oder Entwürfe' },
    nouveau: { fr: 'Nouvel article', en: 'New item', es: 'Nuevo artículo', it: 'Nuovo articolo', de: 'Neuer Artikel' },
    lecture: { fr: 'Je lis tes brouillons…', en: 'Reading your drafts…', es: 'Leyendo tus borradores…', it: 'Leggo le tue bozze…', de: 'Entwürfe werden gelesen…' },
    pasLu: { fr: 'Brouillons pas lus. Réessaie.', en: 'Drafts not read. Try again.', es: 'Borradores no leídos. Reinténtalo.', it: 'Bozze non lette. Riprova.', de: 'Entwürfe nicht gelesen. Versuch es erneut.' },
    reessayer: { fr: 'Réessayer', en: 'Try again', es: 'Reintentar', it: 'Riprova', de: 'Erneut versuchen' },
    aucun: { fr: 'Aucun brouillon. Touche « Nouvel article ».', en: 'No drafts. Tap “New item”.', es: 'Ningún borrador. Toca «Nuevo artículo».', it: 'Nessuna bozza. Tocca «Nuovo articolo».', de: 'Keine Entwürfe. Tippe auf „Neuer Artikel“.' },
    tout: { fr: 'Tout choisir', en: 'Choose all', es: 'Elegir todo', it: 'Scegli tutto', de: 'Alle wählen' },
    choisir: { fr: 'Choisir N°{n}', en: 'Choose No. {n}', es: 'Elegir N.º {n}', it: 'Scegli N. {n}', de: 'Nr. {n} wählen' },
    sansTitre: { fr: 'Sans titre', en: 'Untitled', es: 'Sin título', it: 'Senza titolo', de: 'Ohne Titel' },
    photo1: { fr: '1 photo', en: '1 photo', es: '1 foto', it: '1 foto', de: '1 Foto' },
    photoN: { fr: '{n} photos', en: '{n} photos', es: '{n} fotos', it: '{n} foto', de: '{n} Fotos' },
    photo0: { fr: 'Aucune photo', en: 'No photo', es: 'Sin fotos', it: 'Nessuna foto', de: 'Kein Foto' },
    aCompleter: { fr: 'À compléter : {l}', en: 'To complete: {l}', es: 'Por completar: {l}', it: 'Da completare: {l}', de: 'Zu ergänzen: {l}' },
    pret: { fr: 'Prêt', en: 'Ready', es: 'Listo', it: 'Pronto', de: 'Bereit' },
    publierN: { fr: 'Publier {n}', en: 'Publish {n}', es: 'Publicar {n}', it: 'Pubblica {n}', de: '{n} veröffentlichen' },
    publier0: { fr: 'Choisis des articles', en: 'Choose items', es: 'Elige artículos', it: 'Scegli articoli', de: 'Artikel wählen' },
    feuille1: { fr: 'Publier 1 article', en: 'Publish 1 item', es: 'Publicar 1 artículo', it: 'Pubblica 1 articolo', de: '1 Artikel veröffentlichen' },
    feuilleN: { fr: 'Publier {n} articles', en: 'Publish {n} items', es: 'Publicar {n} artículos', it: 'Pubblica {n} articoli', de: '{n} Artikel veröffentlichen' },
    ou: { fr: 'Où ?', en: 'Where?', es: '¿Dónde?', it: 'Dove?', de: 'Wo?' },
    commentV: { fr: 'Sur Vinted', en: 'On Vinted', es: 'En Vinted', it: 'Su Vinted', de: 'Auf Vinted' },
    modePublier: { fr: 'Publier', en: 'Publish', es: 'Publicar', it: 'Pubblica', de: 'Veröffentlichen' },
    modeBrouillon: { fr: 'Brouillon Vinted', en: 'Vinted draft', es: 'Borrador de Vinted', it: 'Bozza Vinted', de: 'Vinted-Entwurf' },
    ebayVrm: { fr: 'eBay : publie-le dans VRM', en: 'eBay: publish it in VRM', es: 'eBay: publícalo en VRM', it: 'eBay: pubblicalo in VRM', de: 'eBay: in VRM veröffentlichen' },
    aRemplir: { fr: 'À remplir avant de publier', en: 'Fill in before publishing', es: 'Rellena antes de publicar', it: 'Compila prima di pubblicare', de: 'Vor dem Veröffentlichen ausfüllen' },
    photosStudio: { fr: 'Sans photo : prends-les au studio.', en: 'No photo: take them in the studio.', es: 'Sin fotos: hazlas en el estudio.', it: 'Senza foto: scattale nello studio.', de: 'Kein Foto: nimm sie im Studio auf.' },
    rythme: { fr: 'Une à la fois, 1 à 3 min au hasard entre deux.', en: 'One at a time, 1 to 3 min at random between two.', es: 'Una a la vez, de 1 a 3 min al azar entre dos.', it: 'Uno alla volta, da 1 a 3 min a caso tra due.', de: 'Einer nach dem anderen, 1 bis 3 Min. zufällig dazwischen.' },
    confirmer: { fr: 'Confirmer · {n}', en: 'Confirm · {n}', es: 'Confirmar · {n}', it: 'Conferma · {n}', de: 'Bestätigen · {n}' },
    confirmer0: { fr: 'Choisis un site', en: 'Choose a site', es: 'Elige un sitio', it: 'Scegli un sito', de: 'Wähle eine Seite' },
    confirmerManque: { fr: 'Remplis ce qui manque', en: 'Fill in what is missing', es: 'Rellena lo que falta', it: 'Compila ciò che manca', de: 'Ergänze, was fehlt' },
    retour: { fr: 'Retour', en: 'Back', es: 'Volver', it: 'Indietro', de: 'Zurück' },
    envoi: { fr: 'Envoi…', en: 'Sending…', es: 'Enviando…', it: 'Invio…', de: 'Wird gesendet…' },
    poses1: { fr: '1 publication en file.', en: '1 publication queued.', es: '1 publicación en cola.', it: '1 pubblicazione in coda.', de: '1 Veröffentlichung in der Warteschlange.' },
    posesN: { fr: '{n} publications en file.', en: '{n} publications queued.', es: '{n} publicaciones en cola.', it: '{n} pubblicazioni in coda.', de: '{n} Veröffentlichungen in der Warteschlange.' },
    deja: { fr: 'Déjà en file : {n}.', en: 'Already queued: {n}.', es: 'Ya en cola: {n}.', it: 'Già in coda: {n}.', de: 'Schon in der Warteschlange: {n}.' },
    rien: { fr: 'L’extension n’a pas répondu : rien n’est parti.', en: 'The extension did not answer: nothing was sent.', es: 'La extensión no respondió: no se envió nada.', it: 'L’estensione non ha risposto: non è partito nulla.', de: 'Die Erweiterung hat nicht geantwortet: nichts wurde gesendet.' },
    studioKo: { fr: 'Le studio n’a pas pu s’ouvrir.', en: 'The studio could not open.', es: 'El estudio no se pudo abrir.', it: 'Lo studio non si è aperto.', de: 'Das Studio ließ sich nicht öffnen.' },
    f_attente: { fr: 'en file', en: 'queued', es: 'en cola', it: 'in coda', de: 'wartet' },
    f_cours: { fr: 'en cours', en: 'in progress', es: 'en curso', it: 'in corso', de: 'läuft' },
    f_fait: { fr: 'publié', en: 'published', es: 'publicado', it: 'pubblicato', de: 'veröffentlicht' },
    f_brouillon: { fr: 'brouillon prêt', en: 'draft ready', es: 'borrador listo', it: 'bozza pronta', de: 'Entwurf bereit' },
    f_arret: { fr: 'arrêté', en: 'stopped', es: 'detenido', it: 'fermato', de: 'gestoppt' },
    s_vinted: { fr: 'Vinted', en: 'Vinted', es: 'Vinted', it: 'Vinted', de: 'Vinted' },
    s_leboncoin: { fr: 'Leboncoin', en: 'Leboncoin', es: 'Leboncoin', it: 'Leboncoin', de: 'Leboncoin' },
    s_vestiaire: { fr: 'Vestiaire', en: 'Vestiaire', es: 'Vestiaire', it: 'Vestiaire', de: 'Vestiaire' },
    c_titre: { fr: 'Titre', en: 'Title', es: 'Título', it: 'Titolo', de: 'Titel' },
    c_prix: { fr: 'Prix (€)', en: 'Price (€)', es: 'Precio (€)', it: 'Prezzo (€)', de: 'Preis (€)' },
    c_description: { fr: 'Description', en: 'Description', es: 'Descripción', it: 'Descrizione', de: 'Beschreibung' },
    c_categorie: { fr: 'Catégorie', en: 'Category', es: 'Categoría', it: 'Categoria', de: 'Kategorie' },
    c_marque: { fr: 'Marque', en: 'Brand', es: 'Marca', it: 'Marca', de: 'Marke' },
    c_taille: { fr: 'Taille', en: 'Size', es: 'Talla', it: 'Taglia', de: 'Größe' },
    c_etat: { fr: 'État', en: 'Condition', es: 'Estado', it: 'Condizioni', de: 'Zustand' },
    c_couleurs: { fr: 'Couleur', en: 'Colour', es: 'Color', it: 'Colore', de: 'Farbe' },
    c_colis: { fr: 'Colis', en: 'Parcel', es: 'Paquete', it: 'Pacco', de: 'Paket' },
    c_photos: { fr: 'Photos', en: 'Photos', es: 'Fotos', it: 'Foto', de: 'Fotos' },
    choisirV: { fr: 'Choisir…', en: 'Choose…', es: 'Elegir…', it: 'Scegli…', de: 'Wählen…' },
    e0: { fr: 'Neuf avec étiquette', en: 'New with tags', es: 'Nuevo con etiquetas', it: 'Nuovo con cartellino', de: 'Neu mit Etikett' },
    e1: { fr: 'Neuf sans étiquette', en: 'New without tags', es: 'Nuevo sin etiquetas', it: 'Nuovo senza cartellino', de: 'Neu ohne Etikett' },
    e2: { fr: 'Très bon état', en: 'Very good', es: 'Muy bueno', it: 'Ottime condizioni', de: 'Sehr gut' },
    e3: { fr: 'Bon état', en: 'Good', es: 'Bueno', it: 'Buone condizioni', de: 'Gut' },
    e4: { fr: 'Satisfaisant', en: 'Satisfactory', es: 'Satisfactorio', it: 'Discrete', de: 'Zufriedenstellend' },
    k_petit: { fr: 'Petit', en: 'Small', es: 'Pequeño', it: 'Piccolo', de: 'Klein' },
    k_moyen: { fr: 'Moyen', en: 'Medium', es: 'Mediano', it: 'Medio', de: 'Mittel' },
    k_grand: { fr: 'Grand', en: 'Large', es: 'Grande', it: 'Grande', de: 'Groß' },
  };
  const T = (cle, vars) => { const m = MOTS[cle]; const s = m ? (m[LANGUE] || m.fr) : String(cle); return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
  const SITES = ['vinted', 'leboncoin', 'vestiaire'];
  // Les valeurs rangées restent celles de la règle du dépôt (`ETATS_DEPOT`, `COLIS_DEPOT`) : seul le libellé se traduit.
  const ETATS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
  const COLIS = ['petit', 'moyen', 'grand'];
  const CHAMP = { couleurs: 'couleur' };   // le manque « couleurs » se remplit par le champ `couleur` de la fiche
  const euros = (n) => { const x = Number(n); if (!(x > 0)) return ''; const c = Math.round(x * 100); return (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €'; };
  const etiquette = (n) => (UI && UI.etiquette ? UI.etiquette(n) : `<span class="vu-n"><small>N°</small>${esc(n)}</span>`);
  const CSS = `
  .ar-seg { margin: 0 0 12px; }
  .ar-seg button { min-height: 36px; }
  .ar { margin: 0 0 12px; padding: 4px 0; }
  .ar-tete { display: flex; align-items: center; gap: 10px; padding: 6px 14px; }
  .ar-tete .ar-n { flex: 1; color: var(--vu-muet); font-size: 13px; }
  .ar-tete .vu-btn { width: auto; min-height: 44px; padding: 0 14px; }
  .ar-liste { list-style: none; margin: 0; padding: 0; }
  .ar-r { display: flex; align-items: center; gap: 10px; min-height: 64px; padding: 8px 14px; border-top: .5px solid var(--vu-filet); }
  .ar-case { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: -6px; flex: none; }
  .ar-case input { width: 20px; height: 20px; accent-color: var(--vu-barre); }
  .ar-couv { width: 48px; height: 48px; border-radius: 10px; flex: none; object-fit: cover; background: var(--vu-filet); }
  .ar-txt { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .ar-txt b { font-weight: 600; overflow-wrap: anywhere; }
  .ar-txt b[data-sans-titre] { color: var(--vu-muet); font-weight: 500; }
  .ar-txt small { color: var(--vu-muet); font-size: 13px; }
  .ar-txt small[data-ton="ambre"] { color: var(--vu-ambre); }
  .ar-file { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12px; color: var(--vu-muet); }
  .ar-file span[data-etat="arret"] { color: var(--vu-ambre); font-weight: 600; }
  .ar-file span[data-etat="fait"], .ar-file span[data-etat="brouillon"] { color: var(--vu-encre); }
  .ar-tout { display: flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 14px; font-size: 14px; border-top: .5px solid var(--vu-filet); }
  .ar-pied { display: grid; gap: 8px; padding: 10px 14px 6px; }
  .ar-note { margin: 0; padding: 4px 14px 8px; color: var(--vu-muet); font-size: 13px; }
  .ar-err { margin: 0; padding: 8px 14px; color: var(--vu-ambre); font-size: 13px; }
  .ar-ok { font-size: 13px; font-weight: 600; color: var(--vu-encre); }
  .ar-f h3 { margin: 0; padding: 8px 14px 4px; font-size: 17px; font-weight: 650; }
  .ar-bloc { display: grid; gap: 8px; padding: 10px 14px; border-top: .5px solid var(--vu-filet); }
  .ar-bloc > span { color: var(--vu-muet); font-size: 13px; }
  .ar-sites { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .ar-site { appearance: none; min-height: 44px; border-radius: 10px; border: 1px solid var(--vu-filet); background: transparent; color: var(--vu-encre); font: inherit; font-weight: 600; cursor: pointer; }
  .ar-site[aria-pressed="true"] { border-color: var(--vu-encre); box-shadow: inset 0 0 0 1px var(--vu-encre); }
  .ar-site:focus-visible { outline: none; box-shadow: var(--vu-anneau); }
  .ar-ebay { color: var(--vu-muet); font-size: 13px; min-height: 44px; display: inline-flex; align-items: center; }
  .ar-art { display: grid; gap: 8px; padding: 10px 14px; border-top: .5px solid var(--vu-filet); }
  .ar-art-t { display: flex; align-items: center; gap: 8px; }
  .ar-art-t b { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
  .ar-champs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ar-champs label { display: grid; gap: 4px; font-size: 12px; color: var(--vu-muet); }
  .ar-champs label[data-large] { grid-column: 1 / -1; }
  .ar-champs input, .ar-champs select, .ar-champs textarea { min-height: 40px; border-radius: 8px; border: 1px solid var(--vu-filet); background: transparent; color: var(--vu-encre); font: inherit; font-size: 14px; padding: 6px 10px; }
  .ar-champs textarea { min-height: 72px; resize: vertical; }
  .ar-champs select option { color: #111; }
  `;
  function creer({ demander, rendre }) {
    let vue = 'enligne', arts, total = 0, erreur = '', enVol = false, sel = new Set(), feuille = false, sites = new Set(), modeV = 'publier';
    let saisies = {}, envoi = false, refus = '', bilan = '', minut = null;
    const suivre = () => { clearTimeout(minut); if (vue === 'brouillons' && Array.isArray(arts) && arts.some((a) => Object.values(a.file || {}).some((j) => j.etat === 'attente' || j.etat === 'cours'))) minut = setTimeout(() => charger(true), 15000); };
    function charger(force) {
      if (enVol || (!force && arts !== undefined)) return;
      enVol = true;
      demander({ from: 'vrm-badge', action: 'articlesLister' }, (r) => {
        enVol = false;
        if (r && r.ok && Array.isArray(r.articles)) { arts = r.articles; total = Number(r.total) || arts.length; erreur = ''; for (const id of [...sel]) if (!arts.some((a) => a.id === id)) sel.delete(id); }
        else { if (arts === undefined) arts = null; erreur = (r && r.code) || 'muet'; }
        suivre(); rendre();
      });
    }
    const actif = () => vue === 'brouillons';
    // Ce qui manque à UN article pour les sites choisis (la règle vient du fond : `manque` par site, Vinted selon le mode).
    const manqueDe = (a, pour) => {
      const s = pour || sites;
      const m = new Set();
      for (const site of s) for (const k of ((a.manque || {})[site === 'vinted' && modeV === 'brouillon' ? 'vintedBrouillon' : site] || [])) m.add(k);
      // Ce qu'il vient de saisir compte (le fond relira tout de toute façon).
      const sa = saisies[a.id] || {};
      return [...m].filter((k) => { const c = CHAMP[k] || k; const v = sa[c]; if (k === 'photos') return true; if (k === 'description') return !(String(v || '').trim().length >= 5); if (k === 'prix') return !(Number(String(v || '').replace(',', '.')) > 0); return !String(v || '').trim(); });
    };
    const segHtml = () => {
      if (arts === undefined) charger(false);
      const n = Array.isArray(arts) ? total : null;
      return `<style data-vrm-articles-css>${CSS}</style><div class="vu-seg ar-seg" role="group" aria-label="${esc(T('vue'))}" data-art-seg><button type="button" data-art-vue="enligne" aria-pressed="${vue === 'enligne'}">${esc(T('enLigne'))}</button><button type="button" data-art-vue="brouillons" aria-pressed="${vue === 'brouillons'}" data-art-n="${n == null ? '' : n}">${esc(n == null ? T('brouillons') : T('brouillonsN', { n }))}</button></div>`;
    };
    function fileHtml(a) {
      const f = a.file || {};
      const l = SITES.filter((s) => f[s]).map((s) => { const j = f[s]; const e = j.etat === 'fait' && j.brouillon ? 'brouillon' : ['attente', 'cours', 'fait'].includes(j.etat) ? j.etat : 'arret'; return `<span data-art-file="${s}" data-etat="${e}"${e === 'arret' && j.raison ? ` title="${esc(j.raison)}"` : ''}>${esc(T('s_' + s))} · ${esc(T('f_' + e))}</span>`; });
      return l.length ? `<span class="ar-file">${l.join('')}</span>` : '';
    }
    const nomChamp = (k) => T('c_' + k).replace(/ \(€\)$/, '').toLowerCase();
    function ligne(a) {
      const pour = sites.size ? sites : new Set(['vinted']);
      const mq = manqueDe(a, pour);
      const sous = [a.nPhotos > 0 ? T(a.nPhotos === 1 ? 'photo1' : 'photoN', { n: a.nPhotos }) : T('photo0'), euros(a.prix)].filter(Boolean).join(' · ');
      const couv = a.vignette && /^data:image\//.test(a.vignette) ? `<img class="ar-couv" src="${esc(a.vignette)}" alt="" loading="lazy" decoding="async" width="48" height="48">` : '<span class="ar-couv" aria-hidden="true"></span>';
      return `<li class="ar-r" data-art="${esc(a.id)}" data-art-source="${esc(a.source)}" data-art-manque="${esc(mq.join(' '))}">`
        + `<label class="ar-case"><input type="checkbox" data-art-cocher="${esc(a.id)}"${sel.has(a.id) ? ' checked' : ''} aria-label="${esc(T('choisir', { n: a.numero }))}"></label>`
        + couv + etiquette(a.numero)
        + `<span class="ar-txt">${a.titre ? `<b>${esc(a.titre)}</b>` : `<b data-sans-titre>${esc(T('sansTitre'))}</b>`}<small>${esc(sous)}</small>`
        + (mq.length ? `<small data-ton="ambre" title="${esc(mq.map(nomChamp).join(', '))}">${esc(T('aCompleter', { l: mq.slice(0, 3).map(nomChamp).join(', ') + (mq.length > 3 ? ' +' + (mq.length - 3) : '') }))}</small>` : '')
        + fileHtml(a) + '</span></li>';
    }
    function champHtml(a, k) {
      const c = CHAMP[k] || k;
      const v = (saisies[a.id] || {})[c];
      const val = v == null ? (c === 'prix' ? (a.prix || '') : a[c] || '') : v;
      const at = `data-art-champ="${esc(c)}" data-art-pour="${esc(a.id)}"`;
      if (k === 'photos') return `<p class="ar-note" data-art-sans-photo>${esc(T('photosStudio'))}</p>`;
      if (k === 'etat') return `<label>${esc(T('c_etat'))}<select ${at}><option value="">${esc(T('choisirV'))}</option>${ETATS.map((e, i) => `<option value="${esc(e)}"${val === e ? ' selected' : ''}>${esc(T('e' + i))}</option>`).join('')}</select></label>`;
      if (k === 'colis') return `<label>${esc(T('c_colis'))}<select ${at}><option value="">${esc(T('choisirV'))}</option>${COLIS.map((e) => `<option value="${e}"${val === e ? ' selected' : ''}>${esc(T('k_' + e))}</option>`).join('')}</select></label>`;
      if (k === 'description') return `<label data-large>${esc(T('c_description'))}<textarea ${at} maxlength="5000">${esc(val)}</textarea></label>`;
      if (k === 'prix') return `<label>${esc(T('c_prix'))}<input type="text" inputmode="decimal" ${at} value="${esc(val)}" autocomplete="off"></label>`;
      return `<label${k === 'titre' ? ' data-large' : ''}>${esc(T('c_' + k))}<input type="text" ${at} value="${esc(val)}" maxlength="${k === 'titre' ? 100 : 60}" autocomplete="off"></label>`;
    }
    function feuilleHtml() {
      const choisis = arts.filter((a) => sel.has(a.id));
      const aRemplir = choisis.map((a) => ({ a, mq: manqueDe(a) })).filter((x) => x.mq.length || Object.keys(saisies[x.a.id] || {}).length);
      const bloque = aRemplir.some((x) => x.mq.length);
      const nPub = choisis.length * sites.size;
      return `<section class="ar ar-f vu-plaque" data-art-feuille role="dialog" aria-label="${esc(T(choisis.length === 1 ? 'feuille1' : 'feuilleN', { n: choisis.length }))}">`
        + `<h3>${esc(T(choisis.length === 1 ? 'feuille1' : 'feuilleN', { n: choisis.length }))}</h3>`
        + `<div class="ar-bloc"><span>${esc(T('ou'))}</span><div class="ar-sites" role="group" aria-label="${esc(T('ou'))}">${SITES.map((s) => `<button type="button" class="ar-site" data-art-site="${s}" aria-pressed="${sites.has(s)}">${esc(T('s_' + s))}</button>`).join('')}</div>`
        + `<a class="ar-ebay" href="https://vrm.center/?tab=annonces&amp;site=ebay" target="_blank" rel="noopener" data-art-ebay>${esc(T('ebayVrm'))} ›</a></div>`
        + (sites.has('vinted') ? `<div class="ar-bloc"><span>${esc(T('commentV'))}</span><div class="vu-seg" role="group" aria-label="${esc(T('commentV'))}"><button type="button" data-art-mode="publier" aria-pressed="${modeV === 'publier'}">${esc(T('modePublier'))}</button><button type="button" data-art-mode="brouillon" aria-pressed="${modeV === 'brouillon'}">${esc(T('modeBrouillon'))}</button></div></div>` : '')
        + (aRemplir.length ? `<div class="ar-bloc" data-art-a-remplir="${aRemplir.length}"><span>${esc(T('aRemplir'))}</span></div>` + aRemplir.map(({ a, mq }) => `<div class="ar-art" data-art-saisie="${esc(a.id)}"><div class="ar-art-t">${etiquette(a.numero)}<b>${esc(a.titre || T('sansTitre'))}</b></div><div class="ar-champs">${[...new Set(mq.concat(Object.keys(saisies[a.id] || {}).map((c) => (c === 'couleur' ? 'couleurs' : c))))].filter((k) => manqueDe(a).includes(k) || (saisies[a.id] || {})[CHAMP[k] || k] != null).map((k) => champHtml(a, k)).join('')}</div></div>`).join('') : '')
        + (sites.size && !bloque ? `<p class="ar-note" data-art-rythme>${esc(T('rythme'))}</p>` : '')
        + (refus ? `<p class="ar-err" role="alert" data-art-refus>${esc(refus)}</p>` : '')
        + (!sites.size || bloque ? `<p class="ar-note" id="ar-pourquoi" data-art-pourquoi>${esc(!sites.size ? T('confirmer0') : T('confirmerManque'))}</p>` : '')
        + `<div class="ar-pied"><button type="button" class="vu-btn vu-plein" data-art-confirmer${!sites.size || bloque ? ' disabled aria-describedby="ar-pourquoi"' : envoi ? ' disabled' : ''}>${esc(envoi ? T('envoi') : T('confirmer', { n: nPub }))}</button><button type="button" class="vu-btn vu-sec" data-art-retour>${esc(T('retour'))}</button></div></section>`;
    }
    function html() {
      if (arts === undefined) { charger(false); return `<section class="ar vu-plaque" data-art-liste="lecture" role="status"><p class="ar-note">${esc(T('lecture'))}</p></section>`; }
      if (arts === null) return `<section class="ar vu-plaque" data-art-liste="pas-su"><p class="ar-err">${esc(T('pasLu'))}</p><div class="ar-pied"><button type="button" class="vu-btn vu-sec" data-art-relire>${esc(T('reessayer'))}</button></div></section>`;
      if (feuille && arts.some((a) => sel.has(a.id))) return feuilleHtml();
      feuille = false;
      const nSel = arts.filter((a) => sel.has(a.id)).length;
      const tout = arts.length && arts.every((a) => sel.has(a.id));
      const tete = `<div class="ar-tete"><span class="ar-n">${bilan ? `<b class="ar-ok" role="status" data-art-bilan>${esc(bilan)}</b>` : ''}</span><button type="button" class="vu-btn vu-sec" data-art-nouveau>+ ${esc(T('nouveau'))}</button></div>`;
      if (!arts.length) return `<section class="ar vu-plaque" data-art-liste="0">${tete}<p class="ar-note" data-art-aucun>${esc(T('aucun'))}</p></section>`;
      return `<section class="ar vu-plaque" data-art-liste="${arts.length}">${tete}`
        + `<label class="ar-tout"><span class="ar-case"><input type="checkbox" data-art-tout${tout ? ' checked' : ''}></span>${esc(T('tout'))}</label>`
        + `<ul class="ar-liste">${arts.map(ligne).join('')}</ul>`
        + (nSel ? `<div class="ar-pied"><button type="button" class="vu-btn vu-plein" data-art-publier>${esc(T('publierN', { n: nSel }))}</button></div>` : `<p class="ar-note" data-art-choisir>${esc(T('publier0'))}</p>`) + '</section>';
    }
    function lireSaisies(R) {
      R.querySelectorAll('[data-art-champ]').forEach((el) => { const id = el.getAttribute('data-art-pour'), c = el.getAttribute('data-art-champ'); (saisies[id] = saisies[id] || {})[c] = el.value; });
    }
    function lier(R) {
      R.querySelectorAll('[data-art-vue]').forEach((b) => b.addEventListener('click', () => { vue = b.getAttribute('data-art-vue') === 'brouillons' ? 'brouillons' : 'enligne'; if (actif()) charger(true); rendre(); }));
      if (!actif()) return;
      const q = (s) => R.querySelector(s);
      const nv = q('[data-art-nouveau]'); if (nv) nv.addEventListener('click', () => demander({ from: 'vrm-badge', action: 'articleStudioOuvrir' }, (r) => { if (!(r && r.ok)) { bilan = T('studioKo'); rendre(); } }));
      const rl = q('[data-art-relire]'); if (rl) rl.addEventListener('click', () => { arts = undefined; charger(true); rendre(); });
      R.querySelectorAll('[data-art-cocher]').forEach((c) => c.addEventListener('change', () => { const id = c.getAttribute('data-art-cocher'); if (c.checked) sel.add(id); else sel.delete(id); bilan = ''; rendre(); }));
      const to = q('[data-art-tout]'); if (to) to.addEventListener('change', () => { if (to.checked) arts.forEach((a) => sel.add(a.id)); else sel.clear(); rendre(); });
      const pb = q('[data-art-publier]'); if (pb) pb.addEventListener('click', () => { feuille = true; refus = ''; bilan = ''; if (!sites.size && /(^|\.)vinted\./.test(String(location.hostname || ''))) sites.add('vinted'); rendre(); });
      R.querySelectorAll('[data-art-site]').forEach((b) => b.addEventListener('click', () => { lireSaisies(R); const s = b.getAttribute('data-art-site'); if (sites.has(s)) sites.delete(s); else sites.add(s); refus = ''; rendre(); }));
      R.querySelectorAll('[data-art-mode]').forEach((b) => b.addEventListener('click', () => { lireSaisies(R); modeV = b.getAttribute('data-art-mode') === 'brouillon' ? 'brouillon' : 'publier'; rendre(); }));
      // Une saisie déverrouille « Confirmer » sans re-dessiner sous ses doigts : le rendu se fait quand il quitte le champ.
      R.querySelectorAll('[data-art-champ]').forEach((el) => el.addEventListener('change', () => { lireSaisies(R); rendre(); }));
      const rt = q('[data-art-retour]'); if (rt) rt.addEventListener('click', () => { lireSaisies(R); feuille = false; refus = ''; rendre(); });
      const cf = q('[data-art-confirmer]'); if (cf) cf.addEventListener('click', () => {
        if (envoi) return;
        lireSaisies(R);
        const choisis = arts.filter((a) => sel.has(a.id));
        if (!choisis.length || !sites.size || choisis.some((a) => manqueDe(a).length)) { rendre(); return; }
        envoi = true; refus = ''; rendre();
        // 1) SES saisies, une écriture par article (le fond les valide : un prix ou un état faux est refusé, rien n'est changé) ;
        // 2) puis UNE demande de publication (le fond relit tout et refuse s'il manque encore quelque chose).
        const aEcrire = choisis.filter((a) => saisies[a.id] && Object.keys(saisies[a.id]).length);
        const suite = (i) => {
          if (i < aEcrire.length) {
            const a = aEcrire[i];
            demander({ from: 'vrm-badge', action: 'articleModifier', id: a.id, champs: saisies[a.id] }, (r) => {
              if (!(r && r.ok)) { envoi = false; refus = (r && r.raison) || T('rien'); rendre(); return; }
              suite(i + 1);
            });
            return;
          }
          demander({ from: 'vrm-badge', action: 'articlesPublier', ids: choisis.map((a) => a.id), sites: [...sites], vintedMode: modeV, confirme: true }, (r) => {
            envoi = false;
            if (r && r.ok) {
              const n = (r.poses || []).length, d = (r.deja || []).length;
              bilan = T(n === 1 ? 'poses1' : 'posesN', { n }) + (d ? ' ' + T('deja', { n: d }) : '');
              feuille = false; sel.clear(); saisies = {}; charger(true);
            } else refus = (r && r.raison) || T('rien');
            rendre();
          });
        };
        suite(0);
      });
    }
    return { segHtml, html, lier, charger, actif, ouvrir: () => { vue = 'brouillons'; charger(true); rendre(); } };
  }
  globalThis.VRM_ARTICLES = Object.freeze({ creer, MOTS, CSS });
})();
