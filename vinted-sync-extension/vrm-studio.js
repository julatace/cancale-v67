// ════════════════════════════════════════════════════════════════════════════
//  LE STUDIO DE L'EXTENSION (5.630.0 `articlesext`, 12 déc.) — « Nouvel article » du panneau.
//  Julien : « dans l'extension, on puisse ajouter un article … en prenant les photos de studio avec le numéro du coup déjà
//  étiqueté ». Une page de l'extension (la caméra de l'ORDINATEUR : jamais demandée sur la page d'un site) :
//   · à l'ouverture, le fond RÉSERVE le N° (`articleNouveau` : la règle des réservations, jamais redonné) — la plaque du N°
//     est dans le viseur dès la 1re photo ; un rechargement de la page reprend le MÊME article (sessionStorage) ;
//   · photos : la caméra (getUserMedia, cadre 3:4, 1 200 px, JPEG 0,84 — le format du studio de l'app) ou des fichiers ;
//   · « Enregistrer » : chaque photo reçoit la marque à clé du vendeur PAR LE FOND (`articleMarquer`, « Marquage · n sur N »
//     suit les vraies fins), puis UNE écriture du dossier (`articleEnregistrer` : la ligne studio du N°, puis la fiche).
//     (5.633.0, 12 déc.) La marque est RELUE par le fond sur le JPEG produit ; ratée ⇒ RIEN n'est enregistré, et c'est dit
//     (« Filigrane non posé ») — jamais une photo sans marque en silence. Seul SON « Marquer mes photos » éteint l'enlève.
//  Rien n'est publié d'ici. Textes en 5 langues (langue du navigateur, comme le panneau).
// ════════════════════════════════════════════════════════════════════════════
(() => {
  'use strict';
  const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  const LANGUE = (() => { try { const l = String(navigator.language || 'fr').slice(0, 2).toLowerCase(); return LANGUES.includes(l) ? l : 'fr'; } catch (_) { return 'fr'; } })();
  const MOTS = {
    titre: { fr: 'Nouvel article', en: 'New item', es: 'Nuevo artículo', it: 'Nuovo articolo', de: 'Neuer Artikel' },
    importer: { fr: 'Importer', en: 'Import', es: 'Importar', it: 'Importa', de: 'Importieren' },
    camera: { fr: 'Caméra', en: 'Camera', es: 'Cámara', it: 'Fotocamera', de: 'Kamera' },
    prendre: { fr: 'Prendre la photo', en: 'Take the photo', es: 'Hacer la foto', it: 'Scatta la foto', de: 'Foto aufnehmen' },
    reserve: { fr: 'Je réserve le N°…', en: 'Reserving the No.…', es: 'Reservo el N.º…', it: 'Prenoto il N.…', de: 'Nr. wird reserviert…' },
    pret: { fr: 'N° réservé : les photos vont sous ce N°, marquées.', en: 'No. reserved: photos go under this No., marked.', es: 'N.º reservado: las fotos van bajo este N.º, marcadas.', it: 'N. prenotato: le foto vanno sotto questo N., marcate.', de: 'Nr. reserviert: Fotos kommen unter diese Nr., markiert.' },
    pretSansMarque: { fr: 'N° réservé : les photos vont sous ce N°.', en: 'No. reserved: photos go under this No.', es: 'N.º reservado: las fotos van bajo este N.º.', it: 'N. prenotato: le foto vanno sotto questo N.', de: 'Nr. reserviert: Fotos kommen unter diese Nr.' },
    camOff: { fr: 'Touche Caméra ou Importer.', en: 'Tap Camera or Import.', es: 'Toca Cámara o Importar.', it: 'Tocca Fotocamera o Importa.', de: 'Tippe auf Kamera oder Importieren.' },
    camRefus: { fr: 'Caméra indisponible. Importe tes photos.', en: 'Camera unavailable. Import your photos.', es: 'Cámara no disponible. Importa tus fotos.', it: 'Fotocamera non disponibile. Importa le foto.', de: 'Kamera nicht verfügbar. Importiere deine Fotos.' },
    compte: { fr: '{n}/{max}', en: '{n}/{max}', es: '{n}/{max}', it: '{n}/{max}', de: '{n}/{max}' },
    couv: { fr: 'Couverture', en: 'Cover', es: 'Portada', it: 'Copertina', de: 'Titelbild' },
    retirer: { fr: 'Retirer la photo {n}', en: 'Remove photo {n}', es: 'Quitar la foto {n}', it: 'Rimuovi la foto {n}', de: 'Foto {n} entfernen' },
    enregistrer0: { fr: 'Prends au moins une photo', en: 'Take at least one photo', es: 'Haz al menos una foto', it: 'Scatta almeno una foto', de: 'Mach mindestens ein Foto' },
    enregistrer1: { fr: 'Enregistrer 1 photo', en: 'Save 1 photo', es: 'Guardar 1 foto', it: 'Salva 1 foto', de: '1 Foto speichern' },
    enregistrerN: { fr: 'Enregistrer {n} photos', en: 'Save {n} photos', es: 'Guardar {n} fotos', it: 'Salva {n} foto', de: '{n} Fotos speichern' },
    note: { fr: 'Rien n’est publié d’ici.', en: 'Nothing is published from here.', es: 'Aquí no se publica nada.', it: 'Da qui non si pubblica nulla.', de: 'Hier wird nichts veröffentlicht.' },
    marquage: { fr: 'Marquage · {i} sur {n}', en: 'Marking · {i} of {n}', es: 'Marcando · {i} de {n}', it: 'Marcatura · {i} di {n}', de: 'Markierung · {i} von {n}' },
    ecriture: { fr: 'J’enregistre le dossier…', en: 'Saving the folder…', es: 'Guardo la carpeta…', it: 'Salvo la cartella…', de: 'Ordner wird gespeichert…' },
    finTitre: { fr: 'N°{num} enregistré', en: 'No. {num} saved', es: 'N.º {num} guardado', it: 'N. {num} salvato', de: 'Nr. {num} gespeichert' },
    finSous1: { fr: '1 photo · dans tes brouillons', en: '1 photo · in your drafts', es: '1 foto · en tus borradores', it: '1 foto · nelle tue bozze', de: '1 Foto · in deinen Entwürfen' },
    finSousN: { fr: '{n} photos · dans tes brouillons', en: '{n} photos · in your drafts', es: '{n} fotos · en tus borradores', it: '{n} foto · nelle tue bozze', de: '{n} Fotos · in deinen Entwürfen' },
    encore: { fr: 'Nouvel article', en: 'New item', es: 'Nuevo artículo', it: 'Nuovo articolo', de: 'Neuer Artikel' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    trop: { fr: '20 photos au plus.', en: '20 photos at most.', es: '20 fotos como máximo.', it: '20 foto al massimo.', de: 'Höchstens 20 Fotos.' },
    illisible: { fr: 'Photo illisible, ignorée.', en: 'Unreadable photo, skipped.', es: 'Foto ilegible, ignorada.', it: 'Foto illeggibile, ignorata.', de: 'Foto unlesbar, übersprungen.' },
    c_session: { fr: 'Connecte l’extension à VRM.', en: 'Connect the extension to VRM.', es: 'Conecta la extensión a VRM.', it: 'Collega l’estensione a VRM.', de: 'Verbinde die Erweiterung mit VRM.' },
    c_marque: { fr: 'Filigrane non posé : rien n’est enregistré. Réessaie.', en: 'Watermark not applied: nothing saved. Try again.', es: 'Marca de agua no aplicada: no se guardó nada. Reinténtalo.', it: 'Filigrana non applicata: niente salvato. Riprova.', de: 'Wasserzeichen nicht gesetzt: nichts gespeichert. Versuch es erneut.' },
    c_cle: { fr: 'Ouvre VRM une fois pour créer ta clé de filigrane.', en: 'Open VRM once to create your watermark key.', es: 'Abre VRM una vez para crear tu clave de marca de agua.', it: 'Apri VRM una volta per creare la chiave della filigrana.', de: 'Öffne VRM einmal, um deinen Wasserzeichen-Schlüssel zu erstellen.' },
    c_lecture: { fr: 'VRM n’a pas répondu. Réessaie.', en: 'VRM did not answer. Try again.', es: 'VRM no respondió. Reinténtalo.', it: 'VRM non ha risposto. Riprova.', de: 'VRM hat nicht geantwortet. Versuch es erneut.' },
    c_ecrit: { fr: 'Tu numérotes toi-même : crée-le dans VRM.', en: 'You number yourself: create it in VRM.', es: 'Numeras tú: créalo en VRM.', it: 'Numeri tu: crealo in VRM.', de: 'Du nummerierst selbst: lege ihn in VRM an.' },
    c_trop: { fr: '20 photos au plus.', en: '20 photos at most.', es: '20 fotos como máximo.', it: '20 foto al massimo.', de: 'Höchstens 20 Fotos.' },
    pasParti: { fr: 'Rien n’est enregistré. Réessaie.', en: 'Nothing saved. Try again.', es: 'No se guardó nada. Reinténtalo.', it: 'Nulla salvato. Riprova.', de: 'Nichts gespeichert. Versuch es erneut.' },
  };
  const T = (k, v) => { const m = MOTS[k]; const s = m ? (m[LANGUE] || m.fr) : k; return v ? String(s).replace(/\{(\w+)\}/g, (x, c) => (c in v ? String(v[c]) : x)) : s; };
  const $ = (s) => document.querySelector(s);
  const MAX = 20, COTE = 1200, QUALITE = 0.84, RATIO = 3 / 4;
  const SESSION = 'vrmStudioArticle';
  const fond = (msg) => new Promise((ok) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-studio' }, msg), (r) => { void chrome.runtime.lastError; ok(r || null); }); } catch (_) { ok(null); } });
  const raison = (r) => (r && r.code && MOTS['c_' + r.code]) ? T('c_' + r.code) : T('pasParti');
  const etat = (t) => { $('[data-studio-etat]').textContent = t || ''; };
  let article = null;          // { id, numero, marque }
  let photos = [];             // dataURL JPEG
  let flux = null, enCours = false;

  document.documentElement.lang = LANGUE;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = T(el.getAttribute('data-t'));
  document.title = 'VRM · ' + T('titre');
  $('[data-studio-declencheur]').setAttribute('aria-label', T('prendre'));
  $('[data-studio-note]').textContent = T('note');
  $('[data-studio-encore]').textContent = T('encore');
  $('[data-studio-fermer]').textContent = T('fermer');

  function plaques() {
    const n = article ? article.numero : '';
    for (const [b, v] of [['[data-studio-num]', '[data-studio-num-v]'], ['[data-studio-plaque]', '[data-studio-plaque-v]']]) { $(v).textContent = n; $(b).hidden = !n; }
    if (article) $('[data-studio-num]').setAttribute('data-num', n);
  }
  function rendre() {
    const bande = $('[data-studio-bande]');
    bande.innerHTML = '';
    photos.forEach((src, i) => {
      const li = document.createElement('li'); li.setAttribute('data-couv', T('couv')); li.setAttribute('data-studio-photo', String(i));
      const im = document.createElement('img'); im.src = src; im.alt = ''; li.appendChild(im);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'retirer'; b.setAttribute('data-studio-retirer', String(i)); b.setAttribute('aria-label', T('retirer', { n: i + 1 }));
      const s = document.createElement('span'); s.textContent = '×'; s.setAttribute('aria-hidden', 'true'); b.appendChild(s); li.appendChild(b);
      b.addEventListener('click', () => { if (enCours) return; photos.splice(i, 1); rendre(); });
      bande.appendChild(li);
    });
    const c = $('[data-studio-compte]'); c.hidden = !photos.length; c.textContent = T('compte', { n: photos.length, max: MAX });
    const ap = $('[data-studio-apercu]');
    if (!flux && photos.length) { ap.src = photos[photos.length - 1]; ap.hidden = false; } else ap.hidden = true;
    $('[data-studio-vide]').hidden = !!flux || photos.length > 0;
    const en = $('[data-studio-enregistrer]');
    en.textContent = photos.length === 0 ? T('enregistrer0') : photos.length === 1 ? T('enregistrer1') : T('enregistrerN', { n: photos.length });
    en.disabled = !article || !photos.length || enCours;
    $('[data-studio-declencheur]').disabled = !flux || !article || photos.length >= MAX || enCours;
    $('[data-studio-importer]').disabled = !article || photos.length >= MAX || enCours;
    $('[data-studio-camera]').disabled = enCours;
    $('[data-studio-camera]').setAttribute('aria-pressed', flux ? 'true' : 'false');
  }
  // Une image (fichier ou vidéo) ⇒ JPEG 0,84, 1 200 px au plus sur le grand côté. `cadre` : le cadre 3:4 du viseur.
  function versJpeg(source, w, h, cadre) {
    let sx = 0, sy = 0, sw = w, sh = h;
    if (cadre) { if (w / h > RATIO) { sw = Math.round(h * RATIO); sx = Math.round((w - sw) / 2); } else { sh = Math.round(w / RATIO); sy = Math.round((h - sh) / 2); } }
    const k = Math.min(1, COTE / Math.max(sw, sh));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(source, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    const u = cv.toDataURL('image/jpeg', QUALITE);
    return /^data:image\/jpeg;base64,/.test(u) ? u : '';
  }
  function vignette(src) {
    return new Promise((ok) => { const im = new Image(); im.onload = () => { const k = 160 / Math.max(im.naturalWidth, im.naturalHeight); const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const u = cv.toDataURL('image/jpeg', 0.7); ok(u.length <= 24000 ? u : ''); }; im.onerror = () => ok(''); im.src = src; });
  }
  async function demarrerCamera() {
    if (flux) return;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('absente');
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      const v = $('[data-studio-video]'); v.srcObject = flux; v.hidden = false; try { await v.play(); } catch (_) {}
    } catch (_) { flux = null; $('[data-studio-vide]').textContent = T('camRefus'); }
    rendre();
  }
  function arreterCamera() {
    if (flux) { try { flux.getTracks().forEach((t) => t.stop()); } catch (_) {} }
    flux = null; const v = $('[data-studio-video]'); v.hidden = true; try { v.srcObject = null; } catch (_) {}
    rendre();
  }
  function prendre() {
    const v = $('[data-studio-video]');
    if (!flux || !v.videoWidth || photos.length >= MAX) return;
    const u = versJpeg(v, v.videoWidth, v.videoHeight, true);
    if (!u) { etat(T('illisible')); return; }
    photos.push(u); rendre();
  }
  async function importer(fichiers) {
    for (const f of Array.from(fichiers || [])) {
      if (photos.length >= MAX) { etat(T('trop')); break; }
      try { const bm = await createImageBitmap(f); const u = versJpeg(bm, bm.width, bm.height, false); try { bm.close(); } catch (_) {} if (u) photos.push(u); else etat(T('illisible')); }
      catch (_) { etat(T('illisible')); }
    }
    rendre();
  }
  function graver() { const g = $('[data-studio-grave]'); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); }
  async function enregistrer() {
    if (!article || !photos.length || enCours) return;
    enCours = true; arreterCamera(); rendre();
    const finales = []; let toutes = true;
    const ap = $('[data-studio-apercu]');
    for (let i = 0; i < photos.length; i++) {
      etat(T('marquage', { i: i + 1, n: photos.length }));
      const r = await fond({ action: 'articleMarquer', id: article.id, img: photos[i] });
      if (!r || r.ok !== true || typeof r.img !== 'string') { enCours = false; etat(raison(r)); rendre(); return; }
      if (r.marquee !== true) toutes = false;
      finales.push(r.img); ap.src = r.img; ap.hidden = false; graver();
    }
    etat(T('ecriture'));
    const vig = await vignette(finales[0]);
    const r = await fond({ action: 'articleEnregistrer', id: article.id, photos: finales, marquees: toutes && article.marque === true, vignette: vig });
    enCours = false;
    if (!r || r.ok !== true) { etat(raison(r)); rendre(); return; }
    try { sessionStorage.removeItem(SESSION); } catch (_) {}
    $('[data-studio-prise]').hidden = true; $('[data-studio-pied]').hidden = true; etat('');
    $('[data-studio-fin-titre]').textContent = T('finTitre', { num: r.numero || article.numero });
    $('[data-studio-fin-sous]').textContent = Number(r.n) === 1 ? T('finSous1') : T('finSousN', { n: Number(r.n) || finales.length });
    const fin = $('[data-studio-fin]'); fin.hidden = false; fin.setAttribute('data-studio-fini', String(r.numero || article.numero));
    $('[data-studio-fermer]').focus();
  }
  async function reserver() {
    let s = null; try { s = JSON.parse(sessionStorage.getItem(SESSION) || 'null'); } catch (_) { s = null; }
    if (s && /^e[a-z0-9]{6,30}$/.test(String(s.id || '')) && s.numero) { article = s; }
    else {
      etat(T('reserve'));
      const r = await fond({ action: 'articleNouveau' });
      if (!r || r.ok !== true) { etat(raison(r)); rendre(); return; }
      article = { id: r.id, numero: r.numero, marque: r.marque === true };
      try { sessionStorage.setItem(SESSION, JSON.stringify(article)); } catch (_) {}
    }
    plaques(); etat(article.marque ? T('pret') : T('pretSansMarque')); rendre();
    demarrerCamera();
  }

  $('[data-studio-vide]').textContent = T('camOff');
  $('[data-studio-declencheur]').addEventListener('click', prendre);
  $('[data-studio-importer]').addEventListener('click', () => $('[data-studio-fichiers]').click());
  $('[data-studio-fichiers]').addEventListener('change', (e) => { importer(e.target.files); e.target.value = ''; });
  $('[data-studio-camera]').addEventListener('click', () => (flux ? arreterCamera() : demarrerCamera()));
  $('[data-studio-enregistrer]').addEventListener('click', enregistrer);
  $('[data-studio-encore]').addEventListener('click', () => { try { sessionStorage.removeItem(SESSION); } catch (_) {} location.reload(); });
  $('[data-studio-fermer]').addEventListener('click', () => { try { window.close(); } catch (_) {} });
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && flux && !enCours && e.target === document.body) { e.preventDefault(); prendre(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreterCamera(); });
  window.addEventListener('pagehide', arreterCamera);
  rendre();
  reserver();
})();
