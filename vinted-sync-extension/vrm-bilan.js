// vrm-bilan.js — 5.584 (8 déc., `bilanlecture`) — « AJOUTÉ À VRM » et la LECTURE VUE, sur la page lue (Kops, V-tools, vinted.fr)
//
// Julien (8 déc.) : « on doit voir en pop up les informations ajoutées à VRM afin de voir s'il y a des anomalies » et
// « sur l'extension dans Kops on doit voir une animation qui prend toutes les infos de Kops et qui vont dans l'extension ».
//   · Le fond (background.js <bilan-lecture>) envoie, après CHAQUE écriture d'une passe, le bilan et ses `lignes` : les
//     identités lues (n° de transaction, n° d'article, photo EXACTE) et leur sort (nouveau, mis à jour, identique, écarté).
//     Rien d'autre ne pilote l'écran : pas de lignes ⇒ pas d'animation ; aucune fausse progression.
//   · Chaque rangée de la page qui porte CETTE identité (lien, texte exact, image au même fichier — jamais une ressemblance)
//     reçoit un contour ardoise et une coche, l'une après l'autre ; un jeton (la photo, sinon un point) glisse d'elle vers
//     la pastille VRM en bas à droite, dont le compteur monte. Écartée ⇒ une marque neutre « écarté », la raison au survol
//     ou au toucher ; aucun rouge.
//   · À la fin, la pastille devient la carte « Ajouté à VRM » : le compte, les nouveaux, les mis à jour, les comptes, les
//     écartés, une ligne par anomalie, « Voir dans VRM ». Elle se ferme seule (ou sur son toucher).
//   · Ombre FERMÉE, hôte `pointer-events: none` : rien ne bloque un clic de la page ; seules la pastille et la carte se
//     touchent. `prefers-reduced-motion` ⇒ aucun mouvement : les contours et le compteur seulement.
(() => {
  'use strict';
  if (window.__vrmBilanLecture) return; window.__vrmBilanLecture = true;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;

  // ── LES MOTS (fr, en, es, it, de) ──
  const MOTS = {
    titre: { fr: 'Ajouté à VRM', en: 'Added to VRM', es: 'Añadido a VRM', it: 'Aggiunto a VRM', de: 'Zu VRM hinzugefügt' },
    lecture: { fr: 'VRM lit cette page', en: 'VRM is reading this page', es: 'VRM lee esta página', it: 'VRM legge questa pagina', de: 'VRM liest diese Seite' },
    n_achats: { fr: '{n} achats', en: '{n} purchases', es: '{n} compras', it: '{n} acquisti', de: '{n} Käufe' },
    n_comptes: { fr: '{n} comptes', en: '{n} accounts', es: '{n} cuentas', it: '{n} account', de: '{n} Konten' },
    n_commandes: { fr: '{n} commandes', en: '{n} orders', es: '{n} pedidos', it: '{n} ordini', de: '{n} Bestellungen' },
    n_annonces: { fr: '{n} annonces', en: '{n} listings', es: '{n} anuncios', it: '{n} annunci', de: '{n} Anzeigen' },
    nouv_achats: { fr: 'Nouveaux achats', en: 'New purchases', es: 'Compras nuevas', it: 'Nuovi acquisti', de: 'Neue Käufe' },
    nouv_ventes: { fr: 'Nouvelles ventes', en: 'New sales', es: 'Ventas nuevas', it: 'Nuove vendite', de: 'Neue Verkäufe' },
    nouv_annonces: { fr: 'Nouvelles annonces', en: 'New listings', es: 'Anuncios nuevos', it: 'Nuovi annunci', de: 'Neue Anzeigen' },
    maj: { fr: 'Mis à jour', en: 'Updated', es: 'Actualizados', it: 'Aggiornati', de: 'Aktualisiert' },
    comptes: { fr: 'Comptes trouvés', en: 'Accounts found', es: 'Cuentas encontradas', it: 'Account trovati', de: 'Gefundene Konten' },
    // 5.785 (`botstout`) : la lecture couvre-t-elle tout ? les comptes lus en partie ; déjà lus ailleurs ; prix pas lu.
    lecture: { fr: 'Lecture', en: 'Read', es: 'Lectura', it: 'Lettura', de: 'Abfrage' },
    lecture_complete: { fr: 'jusqu’à la dernière page', en: 'to the last page', es: 'hasta la última página', it: 'fino all’ultima pagina', de: 'bis zur letzten Seite' },
    lecture_partielle: { fr: 'partielle, rien conclu', en: 'partial, nothing concluded', es: 'parcial, nada concluido', it: 'parziale, nulla concluso', de: 'teilweise, nichts gefolgert' },
    lus_en_partie: { fr: 'Lus en partie', en: 'Partly read', es: 'Leídas en parte', it: 'Letti in parte', de: 'Teilweise gelesen' },
    compte_partiel: { fr: '{nom} : {lus} lus sur {att}', en: '{nom}: {lus} read of {att}', es: '{nom}: {lus} leídas de {att}', it: '{nom}: {lus} letti su {att}', de: '{nom}: {lus} von {att} gelesen' },
    'a-prix-pas-lu': { fr: '{n} prix pas lus : « — » dans VRM', en: '{n} prices not read: “—” in VRM', es: '{n} precios no leídos: «—» en VRM', it: '{n} prezzi non letti: «—» in VRM', de: '{n} Preise nicht gelesen: „—“ in VRM' },
    'a-lecture-partielle': { fr: '{n} listes pas lues jusqu’au bout', en: '{n} lists not read to the end', es: '{n} listas no leídas hasta el final', it: '{n} elenchi non letti fino in fondo', de: '{n} Listen nicht bis zum Ende gelesen' },
    'a-prix-pas-lu-1': { fr: '1 prix pas lu : « — » dans VRM', en: '1 price not read: “—” in VRM', es: '1 precio no leído: «—» en VRM', it: '1 prezzo non letto: «—» in VRM', de: '1 Preis nicht gelesen: „—“ in VRM' },
    'a-lecture-partielle-1': { fr: '1 liste pas lue jusqu’au bout', en: '1 list not read to the end', es: '1 lista no leída hasta el final', it: '1 elenco non letto fino in fondo', de: '1 Liste nicht bis zum Ende gelesen' },
    'a-compte-partiel-1': { fr: '1 compte lu en partie', en: '1 account partly read', es: '1 cuenta leída en parte', it: '1 account letto in parte', de: '1 Konto teilweise gelesen' },
    'a-compte-partiel': { fr: '{n} comptes lus en partie', en: '{n} accounts partly read', es: '{n} cuentas leídas en parte', it: '{n} account letti in parte', de: '{n} Konten teilweise gelesen' },
    'a-deja-ailleurs': { fr: '{n} déjà lus dans un autre outil : comptés une fois', en: '{n} already read in another tool: counted once', es: '{n} ya leídas en otra herramienta: contadas una vez', it: '{n} già letti in un altro strumento: contati una volta', de: '{n} schon in einem anderen Tool gelesen: einmal gezählt' },
    comptes_zero: { fr: '{n} · {z} sans achat', en: '{n} · {z} without purchase', es: '{n} · {z} sin compra', it: '{n} · {z} senza acquisti', de: '{n} · {z} ohne Kauf' },
    ecartes: { fr: 'Écartés', en: 'Set aside', es: 'Apartados', it: 'Scartati', de: 'Ausgelassen' },
    ecarte: { fr: 'écarté', en: 'set aside', es: 'apartado', it: 'scartato', de: 'ausgelassen' },
    pas_su: { fr: '— ({r})', en: '— ({r})', es: '— ({r})', it: '— ({r})', de: '— ({r})' },
    voir: { fr: 'Voir dans VRM', en: 'View in VRM', es: 'Ver en VRM', it: 'Vedi in VRM', de: 'In VRM ansehen' },
    fermer: { fr: 'Fermer', en: 'Close', es: 'Cerrar', it: 'Chiudi', de: 'Schließen' },
    rien: { fr: 'Rien de nouveau, tout est à jour', en: 'Nothing new, all up to date', es: 'Nada nuevo, todo al día', it: 'Niente di nuovo, tutto aggiornato', de: 'Nichts Neues, alles aktuell' },
    'r-vente': { fr: 'une vente, pas un achat', en: 'a sale, not a purchase', es: 'una venta, no una compra', it: 'una vendita, non un acquisto', de: 'ein Verkauf, kein Kauf' },
    'r-pas-un-achat': { fr: 'pas un achat', en: 'not a purchase', es: 'no es una compra', it: 'non è un acquisto', de: 'kein Kauf' },
    'r-autre-devise': { fr: 'autre devise que l’euro', en: 'currency other than euro', es: 'otra moneda distinta del euro', it: 'valuta diversa dall’euro', de: 'andere Währung als Euro' },
    'r-sans-identite': { fr: 'sans n° de transaction ni d’article', en: 'no transaction or item number', es: 'sin n.º de transacción ni de artículo', it: 'senza n. di transazione né di articolo', de: 'ohne Transaktions- oder Artikelnummer' },
    'a-ecartes': { fr: '{n} écartés : {r}', en: '{n} set aside: {r}', es: '{n} apartados: {r}', it: '{n} scartati: {r}', de: '{n} ausgelassen: {r}' },
    'a-plus-petite': { fr: 'Lecture plus courte que la précédente : rien effacé', en: 'Shorter read than the last one: nothing erased', es: 'Lectura más corta que la anterior: nada borrado', it: 'Lettura più corta della precedente: niente cancellato', de: 'Kürzer gelesen als zuletzt: nichts gelöscht' },
    'a-lecture-404': { fr: 'Vinted a répondu 404 à une lecture', en: 'Vinted answered 404 to a read', es: 'Vinted respondió 404 a una lectura', it: 'Vinted ha risposto 404 a una lettura', de: 'Vinted antwortete 404 auf eine Abfrage' },
    'a-lecture-403': { fr: 'Vinted a refusé une lecture (403) : pause', en: 'Vinted refused a read (403): paused', es: 'Vinted rechazó una lectura (403): pausa', it: 'Vinted ha rifiutato una lettura (403): pausa', de: 'Vinted hat eine Abfrage abgelehnt (403): Pause' },
    'a-lecture-autre': { fr: 'Une lecture n’a pas répondu', en: 'A read did not answer', es: 'Una lectura no respondió', it: 'Una lettura non ha risposto', de: 'Eine Abfrage kam nicht an' },
    'a-forme-inconnue': { fr: 'Forme jamais vue : notée, rien conclu', en: 'Never-seen shape: noted, nothing concluded', es: 'Forma nunca vista: anotada, nada concluido', it: 'Forma mai vista: annotata, nulla concluso', de: 'Unbekanntes Format: notiert, nichts gefolgert' },
    'a-a-verifier': { fr: '{n} états à vérifier', en: '{n} statuses to check', es: '{n} estados por verificar', it: '{n} stati da verificare', de: '{n} Status zu prüfen' },
    'a-prix-non-pose': { fr: '{n} prix vus, pas posés (incertains)', en: '{n} prices seen, not set (uncertain)', es: '{n} precios vistos, no puestos (inciertos)', it: '{n} prezzi visti, non inseriti (incerti)', de: '{n} Preise gesehen, nicht gesetzt (unsicher)' },
    // 5.802 (24 déc., <tiers-lignes-regle>) un compte Vinted lu chez l'outil est déjà relié à un AUTRE compte VRM : rien de lui n'est rangé.
    'a-compte-autre': { fr: '{n} compte(s) Vinted déjà relié(s) à un autre compte VRM : rien d’eux n’est rangé ici. Écris au support si c’est le tien.', en: '{n} Vinted account(s) already linked to another VRM account: nothing from them is stored here. Contact support if it is yours.', es: '{n} cuenta(s) de Vinted ya vinculada(s) a otra cuenta VRM: no se guarda nada de ellas aquí. Escribe al soporte si es tuya.', it: '{n} account Vinted già collegato/i a un altro account VRM: nulla viene salvato qui. Scrivi al supporto se è tuo.', de: '{n} Vinted-Konto/-Konten bereits mit einem anderen VRM-Konto verknüpft: davon wird hier nichts gespeichert. Schreib dem Support, wenn es deins ist.' },
    'a-ecriture-ratee': { fr: 'La base a refusé l’écriture : rien d’ajouté', en: 'The database refused the write: nothing added', es: 'La base rechazó la escritura: nada añadido', it: 'La base ha rifiutato la scrittura: niente aggiunto', de: 'Die Datenbank hat das Schreiben abgelehnt: nichts hinzugefügt' },
    'a-lecture-ratee': { fr: 'La base n’a pas répondu : pas encore dans VRM', en: 'The database did not answer: not in VRM yet', es: 'La base no respondió: aún no está en VRM', it: 'La base non ha risposto: non ancora in VRM', de: 'Die Datenbank antwortete nicht: noch nicht in VRM' },
    'p-ecriture-ratee': { fr: 'pas écrit', en: 'not written', es: 'no escrito', it: 'non scritto', de: 'nicht geschrieben' },
    'p-premiere': { fr: 'première lecture ici', en: 'first read here', es: 'primera lectura aquí', it: 'prima lettura qui', de: 'erste Abfrage hier' },
    'p-lecture-ratee': { fr: 'base muette', en: 'database silent', es: 'base sin respuesta', it: 'base muta', de: 'Datenbank stumm' },
    ventes: { fr: 'ventes', en: 'sales', es: 'ventas', it: 'vendite', de: 'Verkäufe' },
    achats: { fr: 'achats', en: 'purchases', es: 'compras', it: 'acquisti', de: 'Käufe' },
    annonces: { fr: 'annonces', en: 'listings', es: 'anuncios', it: 'annunci', de: 'Anzeigen' },
  };
  const LANGUE = (() => { let l = ''; try { l = chrome.i18n.getUILanguage(); } catch (_) {} l = String(l || navigator.language || 'fr').slice(0, 2).toLowerCase(); return ['fr', 'en', 'es', 'it', 'de'].includes(l) ? l : 'fr'; })();
  const T = (k, v) => { const m = MOTS[k] || {}; let t = m[LANGUE] || m.fr || k; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
  const NOMS = { vinted: 'Vinted', t1: 'Kops', t2: 'V-tools', t3: 'Kops', t4: 'Souk' };   // 5.785 : + Souk (avant : « t4 » à l'écran)
  const VUES = { achats: 'achats', ventes: 'ventes', comptes: 'vintedaccounts', annonces: 'annonces' };
  const RAPIDE = (() => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return true; } })();

  // ── L'HÔTE : ombre fermée, rien ne capte la souris sauf la pastille et la carte ──
  let hote = null, ombre = null;
  const CSS = `
    :host { all: initial; }
    .racine { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; font: 500 13px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      /* 23 déc. (ext-design) : le noir de VRM (« Ma journée ») par défaut, comme l'app ; le clair si l'appareil est clair. Le bouton
         plein est blanc (texte noir) ; les touches de l'app : une rangée LUE et ajoutée = sauge (fait), le jeton qui vole vers VRM =
         glacier (bouge seul), une anomalie = sable (à regarder) — en contour, point ou jeton, jamais un aplat. */
      --ar: #F5F5F7; --sur-ar: #000000; --fond: #17171A; --texte: #F5F5F7; --doux: #8E8E95; --ligne: #26262B; --neutre: #8E8E95; --ombre: 0 0 0 1px rgba(255,255,255,.08), 0 18px 40px rgba(0,0,0,.45);
      --sauge: #9ED7B5; --glacier: #9BD1E1; --sable: #DAC593; --doux-m: cubic-bezier(.23, 1, .32, 1); }
    @media (prefers-color-scheme: light) { .racine { --ar: #16181D; --sur-ar: #FFFFFF; --fond: #FFFFFF; --texte: #16181D; --doux: #6B6B73; --ligne: #E6E6EA; --neutre: #6B6B73; --ombre: 0 1px 2px rgba(22,24,29,.06), 0 14px 34px rgba(22,24,29,.16);
      --sauge: #29734E; --glacier: #1D6E82; --sable: #6E6418; } }
    .contour { position: fixed; z-index: 1; border: 2px solid var(--sauge); border-radius: 12px; box-sizing: border-box; opacity: 0; transition: opacity 220ms var(--doux-m); }
    .contour.on { opacity: 1; }
    .contour .coche { position: absolute; top: -9px; right: -9px; width: 18px; height: 18px; border-radius: 50%; background: var(--sauge); color: #000; font: 700 11px/18px sans-serif; text-align: center; }
    .contour.ecarte { border: 2px dashed var(--neutre); }
    .marque { position: absolute; top: -10px; right: 8px; pointer-events: auto; cursor: help; background: var(--fond); color: var(--doux); border: 1px solid var(--ligne);
      border-radius: 8px; padding: 1px 8px; font: 600 11px/16px inherit; white-space: nowrap; }
    .marque[data-ouvert] { white-space: normal; max-width: 240px; }
    .jeton { position: fixed; z-index: 3; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 8px; background: var(--glacier) center/cover no-repeat; box-shadow: 0 2px 8px rgba(0,0,0,.25);
      transition: transform .5s cubic-bezier(.4,.0,.2,1), opacity .5s var(--doux-m); }
    .jeton.point { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; }
    .boite { position: fixed; z-index: 2; right: 16px; bottom: 16px; pointer-events: auto; background: var(--fond); color: var(--texte); border: 1px solid var(--ligne); box-shadow: var(--ombre);
      border-radius: 16px; padding: 8px 14px 8px 10px; display: flex; align-items: center; gap: 8px; max-width: calc(100vw - 32px); box-sizing: border-box;
      transition: border-radius 260ms var(--doux-m), transform 200ms var(--doux-m); }
    .boite.pouls { transform: scale(1.06); }
    .logo { width: 30px; height: 22px; border-radius: 6px; background: var(--ar); color: var(--sur-ar); font: 800 9px/22px sans-serif; letter-spacing: .02em; text-align: center; flex: none; }
    .compteur { font-variant-numeric: tabular-nums; white-space: nowrap; }
    .boite.carte { border-radius: 22px; display: block; width: 340px; padding: 16px 18px; }
    .tete { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .tete h2 { all: unset; font: 700 15px/1.2 inherit; flex: 1; }
    .qui { color: var(--doux); font-size: 12px; margin-top: 2px; }
    .x { all: unset; cursor: pointer; width: 44px; height: 44px; margin: -6px -8px -6px 0; border-radius: 50%; text-align: center; line-height: 44px; color: var(--doux); font-size: 18px; }
    .x:focus-visible, .voir:focus-visible { outline: 2px solid var(--ar); outline-offset: 2px; }
    .ligne { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-top: 1px solid var(--ligne); }
    .ligne .v { font-weight: 700; font-variant-numeric: tabular-nums; text-align: right; }
    .anom { padding: 6px 0 0; border-top: 1px solid var(--ligne); color: var(--texte); }
    .anom div { padding: 3px 0 3px 14px; position: relative; font-size: 12.5px; }
    .anom div::before { content: ''; position: absolute; left: 2px; top: 9px; width: 6px; height: 6px; border-radius: 50%; background: var(--sable); }
    .rien { color: var(--doux); padding: 4px 0 2px; }
    .voir svg { width: 16px; height: 16px; flex: none; }
    .voir { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; text-align: center; margin-top: 12px; background: var(--ar); color: var(--sur-ar); border-radius: 12px; padding: 11px 16px; font-weight: 600; min-height: 22px; transition: transform 160ms var(--doux-m); }
    .voir:active { transform: scale(.97); }
    @media (prefers-reduced-motion: reduce) { .voir, .boite, .contour { transition: none; } .voir:active { transform: none; } }
    @media (max-width: 480px) { .boite.carte { width: auto; left: 16px; } }
  `;
  function monter() {
    if (hote && hote.isConnected) return;
    hote = document.createElement('vrm-bilan');
    hote.setAttribute('data-vrm-bilan', '');
    hote.style.cssText = 'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;';
    ombre = hote.attachShadow({ mode: 'closed' });
    const st = document.createElement('style'); st.textContent = CSS; ombre.appendChild(st);
    const r = document.createElement('div'); r.className = 'racine'; ombre.appendChild(r);
    (document.body || document.documentElement).appendChild(hote);
  }
  const racine = () => { monter(); return ombre.querySelector('.racine'); };
  // L'ombre est fermée : ce qui se passe est recopié sur l'hôte (data-*), pour les bancs et le diagnostic — jamais une valeur
  // lue chez l'outil, seulement des compteurs et l'état.
  const cpt = { contours: 0, ecartes: 0, jetons: 0 };
  const etat = (k, v) => { try { monter(); hote.setAttribute('data-vrm-bilan-' + k, String(v)); } catch (_) {} };
  const compter = (k) => { cpt[k]++; etat(k, cpt[k]); };
  // Une icône au trait (aucun innerHTML : une page à Trusted Types le refuserait).
  const icone = (d) => { const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('fill', 'none'); g.setAttribute('stroke', 'currentColor'); g.setAttribute('stroke-width', '2'); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); g.appendChild(p); return g; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ── TROUVER LA RANGÉE D'UNE IDENTITÉ (exacte : lien, texte, image au même fichier) ──
  const reIdent = (id) => new RegExp('(^|\\D)' + id + '(\\D|$)');
  function noeudDe(l) {
    if (l.photo) { for (const im of document.images) { if (im.currentSrc === l.photo || im.src === l.photo || im.getAttribute('src') === l.photo) return im; } }
    for (const id of [l.tx].concat(l.items || []).filter(Boolean)) {
      const re = reIdent(id);
      for (const a of document.querySelectorAll('a[href]')) { if (re.test(a.getAttribute('href') || '')) return a; }
      const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
      let n, k = 0;
      while ((n = w.nextNode()) && k++ < 40000) { if (n.nodeValue && n.nodeValue.indexOf(id) >= 0 && re.test(n.nodeValue) && n.parentElement && !(hote && hote.contains(n.parentElement))) return n.parentElement; }
    }
    return null;
  }
  function rangeeDe(n) {
    let x = n, meilleur = n, k = 0;
    const vw = innerWidth;
    while (x && x !== document.body && k++ < 9) {
      if (/^(TR|LI|ARTICLE)$/.test(x.tagName) || /^(row|listitem|article)$/.test(x.getAttribute && (x.getAttribute('role') || ''))) return x;
      const r = x.getBoundingClientRect();
      if (r.width >= vw * 0.4 && r.height >= 32 && r.height <= 260) meilleur = x;
      if (r.height > 260) break;
      x = x.parentElement;
    }
    return meilleur;
  }
  const visible = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

  // ── LA PASSE EN COURS (une par source et compte ; les lots qui arrivent pendant s'additionnent) ──
  let passe = null, minFermer = 0;
  const cleDe = (b) => b.source + ':' + b.compte;
  function additionner(a, b) {
    if (!a) return JSON.parse(JSON.stringify(b));
    const o = JSON.parse(JSON.stringify(b));
    for (const k of Object.keys(Object.assign({}, a.nouveaux, b.nouveaux))) { const x = a.nouveaux[k], y = b.nouveaux[k]; o.nouveaux[k] = x === null || y === null ? null : (x || 0) + (y || 0); }
    o.maj = a.maj === null || b.maj === null ? null : (a.maj || 0) + (b.maj || 0);
    o.lus = (a.lus || 0) + (b.lus || 0);
    o.ecartes = Object.assign({}, a.ecartes); for (const [k, v] of Object.entries(b.ecartes || {})) o.ecartes[k] = Math.max(o.ecartes[k] || 0, v);
    // 5.817 : « lu en partie » se dit de la DERNIÈRE lecture seulement — un début de lecture restait affiché une fois tout lu (« jusqu’à la dernière page » et « pas lues jusqu’au bout » sur la même carte).
    const DERNIERE = ['lecture-partielle', 'compte-partiel'];
    o.anomalies = (a.anomalies || []).filter((x) => !DERNIERE.includes(x.code)); for (const x of b.anomalies || []) if (!o.anomalies.some((y) => y.code === x.code && y.type === x.type)) o.anomalies.push(x);
    o.montrer = !!(a.montrer || b.montrer); o.premier = !!(a.premier || b.premier); o.pasSu = a.pasSu || b.pasSu;
    return o;
  }
  function compteurTexte(b, n) {
    if (b.source === 'vinted') return T(b.vue === 'annonces' ? 'n_annonces' : 'n_commandes', { n });
    return T('n_achats', { n }) + (b.comptes != null ? ' · ' + T('n_comptes', { n: b.comptes }) : '');
  }
  function pastille() {
    const r = racine();
    let p = r.querySelector('.boite');
    if (!p) {
      p = el('div', 'boite'); p.setAttribute('data-bilan-pastille', ''); p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite');
      p.append(el('div', 'logo', 'VRM'), el('span', 'compteur'));
      p.addEventListener('mouseenter', () => { minFermer = Date.now() + 60000; });
      p.addEventListener('mouseleave', () => { minFermer = Date.now() + 4000; });
      r.appendChild(p);
    }
    return p;
  }
  function poserCompteur(n) {
    const p = pastille(); if (p.classList.contains('carte')) return;
    p.setAttribute('data-bilan-n', String(n)); etat('n', n); etat('etat', 'lecture');
    p.querySelector('.compteur').textContent = compteurTexte(passe.b, n);
    if (RAPIDE) { p.classList.add('pouls'); setTimeout(() => p.classList.remove('pouls'), 160); }
  }
  async function jouer(lignes) {
    const r = racine();
    const cible = () => { const q = pastille().getBoundingClientRect(); return { x: q.left + 20, y: q.top + q.height / 2 }; };
    for (const l of lignes.slice(0, 60)) {
      if (!passe) return;
      const n = noeudDe(l);
      const rg = n ? rangeeDe(n) : null;
      const rect = rg ? rg.getBoundingClientRect() : null;
      if (rect && visible(rect)) {
        const c = el('div', 'contour' + (l.v === 'ecarte' ? ' ecarte' : ''));
        c.setAttribute('data-bilan-rangee', l.v);
        Object.assign(c.style, { left: rect.left - 3 + 'px', top: rect.top - 3 + 'px', width: rect.width + 6 + 'px', height: rect.height + 6 + 'px' });
        if (l.v === 'ecarte') {
          const m = el('button', 'marque', T('ecarte')); m.type = 'button'; m.title = T('r-' + (l.raison || 'sans-identite'));
          m.addEventListener('click', () => { if (m.hasAttribute('data-ouvert')) { m.removeAttribute('data-ouvert'); m.textContent = T('ecarte'); } else { m.setAttribute('data-ouvert', ''); m.textContent = m.title; } });
          c.appendChild(m);
        } else c.appendChild(el('span', 'coche', '✓'));
        r.appendChild(c); compter(l.v === 'ecarte' ? 'ecartes' : 'contours');
        requestAnimationFrame(() => c.classList.add('on'));
        setTimeout(() => { c.classList.remove('on'); setTimeout(() => c.remove(), 300); }, l.v === 'ecarte' ? 6000 : 1600);
        if (RAPIDE && l.v !== 'ecarte') {
          const j = el('div', 'jeton' + (l.photo ? '' : ' point'));
          if (l.photo) j.style.backgroundImage = 'url("' + l.photo.replace(/["\\\n]/g, '') + '")';
          const x0 = rect.left + Math.min(rect.width, 60) / 2 + 8, y0 = rect.top + rect.height / 2;
          Object.assign(j.style, { left: x0 + 'px', top: y0 + 'px' });
          r.appendChild(j); compter('jetons');
          const t = cible();
          requestAnimationFrame(() => requestAnimationFrame(() => { j.style.transform = `translate(${t.x - x0}px, ${t.y - y0}px) scale(.55)`; j.style.opacity = '.2'; }));
          setTimeout(() => j.remove(), 560);
          await new Promise((ok) => setTimeout(ok, 480));
        } else await new Promise((ok) => setTimeout(ok, RAPIDE ? 140 : 0));
      }
      if (l.v !== 'ecarte' && passe) { passe.vus++; poserCompteur(passe.vus); }
    }
  }

  // ── LA CARTE « AJOUTÉ À VRM » ──
  const valeur = (v, b) => (v === null || v === undefined ? T('pas_su', { r: T('p-' + (b.pasSu || 'lecture-ratee')) }) : String(v));
  function anomalieTexte(a, b) {
    if (a.code === 'ecartes') {
      const rs = Object.keys(b.ecartes || {}).map((k) => T('r-' + k)).join(', ');
      // Le nombre est déjà sur la ligne « Écartés » : la puce ne dit plus que les raisons (§7, un nombre une fois).
      if (Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0) > 0) return rs || '—';
      return T('a-ecartes', { n: a.n || Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0), r: rs || '—' });
    }
    const t = T('a-' + a.code + (Number(a.n) === 1 && MOTS['a-' + a.code + '-1'] ? '-1' : ''), { n: a.n || 0 });
    return a.type ? t + ' · ' + T(a.type) : t;
  }
  function carte(b) {
    const p = pastille();
    p.classList.add('carte'); p.setAttribute('data-bilan-carte', b.source); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', T('titre'));
    p.setAttribute('data-bilan-anomalies', String((b.anomalies || []).length));
    p.replaceChildren();
    const tete = el('div', 'tete');
    const tt = el('div'); tt.style.flex = '1';
    const h = el('h2', '', T('titre')); tt.append(h, el('div', 'qui', [NOMS[b.source] || b.source, b.compte].filter(Boolean).join(' · ')));
    const x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', T('fermer')); x.setAttribute('data-bilan-fermer', ''); x.addEventListener('click', fermer);
    tete.append(el('div', 'logo', 'VRM'), tt, x);
    p.appendChild(tete);
    const ligne = (lab, v, attr) => { const d = el('div', 'ligne'); d.setAttribute('data-bilan-ligne', attr); d.append(el('span', '', lab), el('span', 'v', v)); p.appendChild(d); };
    const nv = b.nouveaux || {};
    for (const k of ['achats', 'ventes', 'annonces']) if (k in nv) ligne(T('nouv_' + k), valeur(nv[k], b), 'nouv-' + k);
    ligne(T('maj'), valeur(b.maj, b), 'maj');
    if (b.comptes != null) ligne(T('comptes'), b.comptesZero ? T('comptes_zero', { n: b.comptes, z: b.comptesZero }) : String(b.comptes), 'comptes');
    // 5.785 (`botstout`) : « Lecture : jusqu'à la dernière page » seulement quand le bot l'a DIT ; partielle ⇒ dit ; pas su ⇒ rien.
    if (b.complet === true || b.complet === false) ligne(T('lecture'), T(b.complet ? 'lecture_complete' : 'lecture_partielle'), 'lecture-' + (b.complet ? 'complete' : 'partielle'));
    for (const c of (b.comptesPartiels || []).slice(0, 3)) ligne(T('lus_en_partie'), T('compte_partiel', { nom: c.nom || '—', lus: c.lus, att: c.attendus }), 'compte-partiel');
    const ne = Object.values(b.ecartes || {}).reduce((s, v) => s + v, 0);
    if (ne) ligne(T('ecartes'), String(ne), 'ecartes');
    const ch = Object.values(nv).some((v) => v > 0) || b.maj > 0;
    if (!ch && !(b.anomalies || []).length && !b.premier) p.appendChild(el('div', 'rien', T('rien')));
    if ((b.anomalies || []).length) {
      const a = el('div', 'anom'); a.setAttribute('data-bilan-anomalie-liste', '');
      for (const x of b.anomalies) { const d = el('div', '', anomalieTexte(x, b)); d.setAttribute('data-bilan-anomalie', x.code); a.appendChild(d); }
      p.appendChild(a);
    }
    const v = el('button', 'voir'); v.appendChild(icone('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5')); v.appendChild(el('span', '', T('voir'))); v.type = 'button'; v.setAttribute('data-bilan-voir', VUES[b.vue] || 'achats');
    v.addEventListener('click', () => { try { window.open('https://vrm.center/?tab=' + encodeURIComponent(VUES[b.vue] || 'achats'), '_blank', 'noopener'); } catch (_) {} fermer(); });
    p.appendChild(v);
    minFermer = Math.max(minFermer, Date.now() + ((b.anomalies || []).length ? 20000 : 12000));
    etat('etat', 'carte'); etat('anomalies', (b.anomalies || []).length); etat('vue', VUES[b.vue] || 'achats');
    requestAnimationFrame(() => { try { const q = v.getBoundingClientRect(), z = x.getBoundingClientRect(); etat('voir', [q.left, q.top, q.width, q.height].map(Math.round).join(',')); etat('fermer', [z.left, z.top, z.width, z.height].map(Math.round).join(',')); } catch (_) {} });
    attendreFermer();
  }
  let tFermer = 0;
  function attendreFermer() { clearTimeout(tFermer); tFermer = setTimeout(() => { if (Date.now() < minFermer) attendreFermer(); else fermer(); }, 1000); }
  function fermer() {
    clearTimeout(tFermer); passe = null;
    try { const p = ombre && ombre.querySelector('.boite'); if (p) p.remove(); } catch (_) {}
    etat('etat', 'ferme');
  }

  async function recevoir(b, lignes) {
    const cle = cleDe(b);
    if (passe && passe.cle === cle) { passe.b = additionner(passe.b, b); passe.lignes.push(...lignes); }
    else { if (passe) fermer(); passe = { cle, b: additionner(null, b), lignes: lignes.slice(), vus: 0, joue: false }; }
    const ici = passe;
    if (ici.joue) return;   // la boucle en cours prendra les nouvelles lignes
    ici.joue = true;
    if (ici.lignes.length) poserCompteur(0);
    while (ici.lignes.length && passe === ici) { const lot = ici.lignes.splice(0, ici.lignes.length); await jouer(lot); }
    if (passe !== ici) return;
    ici.joue = false;
    await new Promise((ok) => setTimeout(ok, 700));   // un autre lot de la même passe peut arriver
    if (passe !== ici || ici.joue || ici.lignes.length) return;
    if (ici.b.montrer) carte(ici.b);
    else if (ombre && ombre.querySelector('.boite')) { minFermer = Date.now() + 2500; attendreFermer(); }
  }

  chrome.runtime.onMessage.addListener((m, s) => {
    try {
      if (!m || m.from !== 'vrm-bilan-fond' || m.action !== 'bilan' || !s || s.id !== chrome.runtime.id || s.tab) return;
      const b = m.bilan; if (!b || typeof b !== 'object' || typeof b.source !== 'string') return;
      recevoir(b, Array.isArray(m.lignes) ? m.lignes : []).catch(() => {});
    } catch (_) {}
  });
})();
