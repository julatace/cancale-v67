// ════════════════════════════════════════════════════════════════════════════
//  « CLOUD » DANS LE PANNEAU (26 déc. — Julien : « ajoute le cloud ») : les annonces du compte de l'onglet, gardées en entier chez VRM.
//  La règle est celle de l'app (<cloud-ext-regle> du fond) ; ici le dessin. Liste projetée ; texte et photos d'UNE sauvegarde lus à son
//  ouverture. « Remettre en vente » : une annonce PROUVÉE vendue, sur SA confirmation, par le moteur existant (rien n'est supprimé) ;
//  encore en ligne ⇒ jamais proposé ; plus en ligne sans vente ⇒ à la main, dans VRM. Pas su ⇒ « — ». Textes : vrm-ui.js, clés `cl9_*`.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_CLOUD) return;
  const U = globalThis.VRM_UI; if (!U) return; const T = (k, x) => U.T(k, x), esc = U.esc;
  const CSS = `
  .cl9 { --f: color-mix(in srgb, var(--n-encre) 12%, transparent); --f2: color-mix(in srgb, var(--n-encre) 22%, transparent); display: flex; flex-direction: column; gap: 14px; padding: 16px 16px 28px; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); } .cl9 * { box-sizing: border-box; } .cl9 :is(p, ul, h2) { margin: 0; padding: 0; } .cl9 ul { list-style: none; }
  .cl9-h { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .cl9-h input { flex: 0 1 320px; min-width: 0; min-height: 40px; padding: 0 12px; border: 1px solid var(--f2); border-radius: 8px; background: transparent; color: var(--n-encre); font: 400 13.5px/20px var(--n-police, system-ui); } .cl9-h input:focus { outline: 0; border-color: var(--vif, #5EC8CF); }
  .cl9-s { display: inline-flex; border: 1px solid var(--f2); border-radius: 8px; overflow: hidden; } .cl9-s button { min-height: 38px; padding: 0 14px; border: 0; border-left: 1px solid var(--f2); background: transparent; color: var(--n-encre-2); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .cl9-s button:first-child { border-left: 0; } .cl9-s button[aria-pressed="true"] { color: var(--vif, #5EC8CF); background: color-mix(in srgb, var(--n-encre) 7%, transparent); } .cl9-s b { font-weight: 600; margin-left: 4px; font-variant-numeric: tabular-nums; }
  .cl9 .cl9-b { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--f2); border-radius: 8px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--n-police, system-ui); text-decoration: none; cursor: pointer; white-space: nowrap; } .cl9 .cl9-b:hover { background: color-mix(in srgb, var(--n-encre) 7%, transparent); } .cl9 .cl9-b:disabled { opacity: .5; cursor: default; } .cl9 .cl9-b[data-plein] { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; } .cl9-h > .cl9-b { margin-left: auto; }
  .cl9-l { border: 1px solid var(--f); border-radius: 10px; overflow: hidden; } .cl9-l > li { border-top: 1px solid var(--f); } .cl9-l > li:first-child { border-top: 0; }
  .cl9-r { display: grid; grid-template-columns: minmax(0, 1fr) 84px 104px 132px 170px; align-items: center; gap: 12px; min-height: 64px; padding: 8px 12px; } .cl9-r > span { color: var(--n-encre-2); } .cl9-r > b { font-weight: 600; font-variant-numeric: tabular-nums; } .cl9-r > :last-child { justify-self: end; } .cl9-a { display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 48px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; } .cl9-a img, .cl9-a i { flex: none; width: 48px; height: 48px; border-radius: 6px; object-fit: cover; background: var(--f); } .cl9-a > span { min-width: 0; display: flex; flex-direction: column; } .cl9-a b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .cl9-a small, .cl9-p { color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); }
  .cl9-d { padding: 4px 12px 16px; display: flex; flex-direction: column; gap: 12px; } .cl9-ph { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; } .cl9-ph img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; background: var(--f); } .cl9-d > p { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 80ch; }
  .cl9-q { border: 1px solid var(--vif, #5EC8CF); border-radius: 8px; padding: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; } .cl9-q p { flex: 1 1 260px; }
  @media (max-width: 760px) { .cl9-r { grid-template-columns: minmax(0, 1fr) auto; } .cl9-r > .cl9-a { grid-column: 1 / -1; } .cl9-r > span[data-d] { display: none; } .cl9 :is(.cl9-b, .cl9-h input, .cl9-s button) { min-height: 44px; } .cl9-h input { flex: 1 1 100%; } }`;
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }, loc = () => LOC[U.langue()] || 'fr-FR';
  const jour = (t) => (Number(t) > 0 ? new Date(Number(t)).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: '2-digit' }) : '—');
  const eur = (n) => (n == null ? '—' : Number(n).toLocaleString(loc(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }));
  const pl = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const img = (u) => (/^https:\/\/([\w-]+\.)*vinted\.net\//.test(String(u || '')) ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<i aria-hidden="true"></i>');
  const REMETTRE = ['revenue', 'vendue', 'absente'];
  function creer({ demander, rendre, telephone, recreer }) {
    let v, at = 0, filtre = 'tout', cherche = '', ouvert = '', fiches = {}, confirme = '', vol = '', dit = null, max = 100;
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    function charger(force) { if (!force && at && Date.now() - at < 120000) return; at = Date.now(); if (force) v = undefined; dem({ action: 'cloudVue' }, (r) => { v = r && r.ok ? r : { ko: true, texte: (r && r.raison) || T('cl9_pas_su') }; rendre(); }); }
    const vus = () => { const q = pl(cherche).trim().split(/\s+/).filter(Boolean); return v.lignes.filter((l) => (filtre === 'tout' || (filtre === 'en-ligne' ? l.etat === 'en-ligne' : REMETTRE.includes(l.etat))) && q.every((m) => pl([l.titre, l.marque, l.taille, l.id, l.num].join(' ')).includes(m))); };
    const geste = (l) => (l.voie === 'auto' ? (telephone && telephone() ? '' : `<button type="button" class="cl9-b" data-cl9-remettre="${esc(l.id)}"${vol ? ' disabled' : ''}>${esc(T('cl9_remettre'))}</button>`) : l.voie === 'main' && recreer && !(telephone && telephone()) ? `<button type="button" class="cl9-b" data-cl9-recreer="${esc(l.id)}"${vol ? ' disabled' : ''}>${esc(T(vol === l.id ? 'cl9_photos_lit' : 'cl9_main'))}</button>` : '');
    function detail(l) {
      const f = fiches[l.id]; const at2 = [l.marque, l.taille, l.etatArticle].filter(Boolean).join(' · ');
      return `<div class="cl9-d" data-cl9-fiche="${esc(l.id)}">${f === undefined ? `<p role="status">${esc(T('fo9_lecture'))}</p>` : !f ? `<p>— ${esc(T('cl9_pas_su'))}</p>` : `<div class="cl9-ph" data-n="${f.photos.length}">${f.photos.map(img).join('')}</div>${at2 ? `<p class="cl9-p">${esc(at2)}</p>` : ''}<p>${esc(f.desc || T('cl9_sans_texte'))}</p>`}</div>`;
    }
    function html() {
      charger(false); let c;
      if (v === undefined) c = `<p role="status">${esc(T('fo9_lecture'))}</p>`;
      else if (v.ko) c = `<p role="status" data-cl9-ko>— ${esc(v.texte)}</p><div><button type="button" class="cl9-b" data-cl9-relire>${esc(T('vc9_reessayer'))}</button></div>`;
      else {
        const n = v.n, L = vus(), seg = [['tout', v.lignes.length], ['en-ligne', n ? n['en-ligne'] : null], ['remettre', n ? n.revenue + n.vendue + n.absente : null]];
        const lc = confirme ? v.lignes.find((l) => l.id === confirme) : null;
        c = `<div class="cl9-h"><input type="search" data-cl9-cherche value="${esc(cherche)}" placeholder="${esc(T('cl9_chercher'))}" aria-label="${esc(T('cl9_chercher'))}"><div class="cl9-s" role="group">${seg.map(([k, x]) => `<button type="button" data-cl9-filtre="${k}" aria-pressed="${filtre === k}">${esc(T('cl9_f_' + k.replace('-', '')))}<b>${x == null ? '—' : x}</b></button>`).join('')}</div><button type="button" class="cl9-b" data-plein data-cl9-tout${vol ? ' disabled' : ''}>${esc(T(vol === 'tout' ? 'cl9_en_cours' : 'cl9_tout'))}</button></div>`
          + (n ? '' : `<p class="cl9-p" role="status">${esc(T('cl9_etat_pas_su'))}</p>`) + (dit ? `<p role="status" data-cl9-dit="${dit.ok ? 'ok' : 'ko'}">${esc(dit.texte)}</p>` : '')
          + (lc ? `<div class="cl9-q" role="alertdialog" aria-label="${esc(T('cl9_conf_q'))}" data-cl9-confirme="${esc(lc.id)}"><p><b>${esc(T('cl9_conf_q'))}</b><br>${esc(lc.titre)} · ${esc(eur(lc.prix))}<br><span class="cl9-p">${esc(T('cl9_conf_dit'))}</span></p><button type="button" class="cl9-b" data-cl9-non>${esc(T('a_annuler'))}</button><button type="button" class="cl9-b" data-plein data-cl9-oui${vol ? ' disabled' : ''}>${esc(T('cl9_remettre'))}</button></div>` : '')
          + (L.length ? `<ul class="cl9-l" data-cl9-liste="${L.length}">${L.slice(0, max).map((l) => `<li data-cl9="${esc(l.id)}" data-etat="${esc(l.etat)}"><div class="cl9-r"><button type="button" class="cl9-a" data-cl9-ouvrir="${esc(l.id)}" aria-expanded="${ouvert === l.id}">${img(l.photo)}<span><b>${esc(l.titre || '—')}</b><small>${esc([l.num ? 'N° ' + l.num : '', l.marque, l.taille, (() => { const n = fiches[l.id] ? fiches[l.id].photos.length : l.nPhotos; return n ? T(n > 1 ? 'cl9_photos' : 'cl9_photo', { n }) : ''; })()].filter(Boolean).join(' · '))}</small></span></button><b>${esc(eur(l.prix))}</b><span data-d>${esc(jour(l.majLe))}</span><span>${esc(T('cl9_e_' + l.etat.replace('-', '')))}</span><div>${geste(l)}</div></div>${ouvert === l.id ? detail(l) : ''}</li>`).join('')}</ul>${L.length > max ? `<div><button type="button" class="cl9-b" data-cl9-plus>${esc(T('cl9_plus', { n: L.length - max }))}</button></div>` : ''}` : `<p>${esc(T(v.lignes.length ? 'a_aucune' : 'cl9_vide'))}</p>`);
      }
      return `<style data-vrm-cloud-css>${CSS}</style><section class="cl9" data-cl9-page="${v === undefined ? 'lecture' : v.ko ? 'pas-su' : 'lu'}">${c}</section>`;
    }
    function lier(R) {
      const E = R.querySelector('[data-cl9-page]'); if (!E || E.__lie) return; E.__lie = true;
      const sur = (s, f) => E.querySelectorAll(s).forEach((b) => b.addEventListener('click', () => f(b)));
      const i = E.querySelector('[data-cl9-cherche]'); if (i) i.addEventListener('input', () => { cherche = i.value; max = 100; const p = i.selectionStart; rendre(); const j = R.querySelector('[data-cl9-cherche]'); if (j) { j.focus({ preventScroll: true }); try { j.setSelectionRange(p, p); } catch (_) {} } });
      sur('[data-cl9-relire]', () => { charger(true); rendre(); }); sur('[data-cl9-filtre]', (b) => { filtre = b.getAttribute('data-cl9-filtre'); max = 100; rendre(); }); sur('[data-cl9-plus]', () => { max += 200; rendre(); });
      sur('[data-cl9-ouvrir]', (b) => { const id = b.getAttribute('data-cl9-ouvrir'); ouvert = ouvert === id ? '' : id; if (ouvert && !fiches[id]) { fiches[id] = undefined; dem({ action: 'cloudFiche', id }, (r) => { fiches[id] = r && r.ok ? r : null; rendre(); }); } rendre(); });
      sur('[data-cl9-recreer]', (b) => { if (vol) return; const id = b.getAttribute('data-cl9-recreer'); vol = id; dit = null; rendre(); const rate = (t) => { vol = ''; dit = { ok: false, texte: t || T('cl9_pas_su') }; rendre(); };
        dem({ action: 'cloudFiche', id, recreer: true }, (r) => { if (!r || !r.ok || !r.champs) { rate(r && r.raison); return; } recreer({ champs: r.champs, nPhotos: r.photos.length }, (i) => new Promise((ok) => dem({ action: 'cloudPhoto', id, i }, (x) => ok(x && x.ok ? x.img : ''))), (ok) => { vol = ''; if (!ok) rate(T('cl9_recreer_ko')); }); }); });
      sur('[data-cl9-remettre]', (b) => { confirme = b.getAttribute('data-cl9-remettre'); dit = null; rendre(); }); sur('[data-cl9-non]', () => { confirme = ''; rendre(); });
      sur('[data-cl9-oui]', () => { if (vol) return; vol = confirme; rendre(); dem({ action: 'cloudRemettre', id: confirme, confirme: true }, (r) => { vol = ''; confirme = ''; dit = r && r.ok ? { ok: true, texte: T(r.etape === 'fait' ? 'cl9_remise' : 'cl9_partie') } : { ok: false, texte: (r && r.raison) || T('cl9_pas_su') }; charger(true); rendre(); }); });
      sur('[data-cl9-tout]', () => { if (vol) return; vol = 'tout'; dit = null; rendre(); dem({ action: 'cloudTout' }, (r) => { vol = ''; dit = r && r.ok ? { ok: true, texte: T('cl9_tout_ok', { n: r.n }) } : { ok: false, texte: r && r.code === 'partiel' ? T('cl9_tout_partiel', { n: r.reste }) : (r && r.raison) || T('cl9_pas_su') }; charger(true); rendre(); }); });
    }
    return { html, lier, nombre: () => (v && !v.ko && v.lignes ? v.lignes.length : null) };
  }
  // ══ 31 déc. <repub-relu-regle> (Julien : « ça met encore mon manteau en brouillon alors que je l'ai publié à la main ») — la ligne
  //    de la carte de la série : ce que la relecture chez Vinted a trouvé pour CET article (publiée à la main · brouillon supprimé ·
  //    pas su · l'ancienne) et quand (« Je relis Vinted… » · « Vérifié sur Vinted à 14:32 » · « Relu plus tard, vers 15:10 »). Le fond
  //    décide (`a.relu`, `a.paires[id].parLui | brouillonParti`), rien n'est deviné ici. Les mots, versés dans le dictionnaire du panneau.
  const L = ['fr', 'en', 'es', 'it', 'de'], MR = {
    rlv_relis: ['Je relis Vinted…', 'Checking Vinted again…', 'Vuelvo a leer Vinted…', 'Rileggo Vinted…', 'Ich lese Vinted neu…'],
    rlv_verifie: ['Vérifié sur Vinted à {h}', 'Checked on Vinted at {h}', 'Comprobado en Vinted a las {h}', 'Verificato su Vinted alle {h}', 'Auf Vinted geprüft um {h}'],
    rlv_plus_tard: ['Relu plus tard, vers {h}', 'Checked again later, around {h}', 'Se vuelve a leer más tarde, hacia las {h}', 'Riletto più tardi, verso le {h}', 'Später neu gelesen, gegen {h}'],
    rlv_main: ['Publiée sur Vinted, à la main', 'Published on Vinted, by hand', 'Publicado en Vinted, a mano', 'Pubblicato su Vinted, a mano', 'Auf Vinted veröffentlicht, von Hand'],
    rlv_pas_su: ['Pas su : Vinted n’a pas répondu', 'Not known: Vinted did not answer', 'No se sabe: Vinted no respondió', 'Non si sa: Vinted non ha risposto', 'Unbekannt: Vinted hat nicht geantwortet'],
    rlv_ancienne_partie: ['L’ancienne n’est plus en ligne', 'The old listing is no longer online', 'El anuncio antiguo ya no está en línea', 'Il vecchio annuncio non è più online', 'Die alte Anzeige ist nicht mehr online'],
    rlv_ancienne_la: ['L’ancienne est encore en ligne', 'The old listing is still online', 'El anuncio antiguo sigue en línea', 'Il vecchio annuncio è ancora online', 'Die alte Anzeige ist noch online'],
    rlv_relancer: ['Relancer', 'Start again', 'Volver a lanzar', 'Rilancia', 'Neu starten'],
    'rt_c_brouillon-supprime': ['Brouillon supprimé sur Vinted', 'Draft deleted on Vinted', 'Borrador eliminado en Vinted', 'Bozza eliminata su Vinted', 'Entwurf auf Vinted gelöscht'],
  };
  if (U.MOTS) for (const [k, v] of Object.entries(MR)) if (!U.MOTS[k]) U.MOTS[k] = Object.fromEntries(L.map((l, i) => [l, v[i]]));
  function relu(a, id) {
    const r = a && a.relu; if (!r || typeof r !== 'object') return '';
    const now = Date.now(), P = (a.paires && typeof a.paires === 'object') ? a.paires : {};
    const hm = (t) => { try { return new Date(Number(t)).toLocaleTimeString(U.langue ? U.langue() : 'fr', { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
    const pid = id || (Array.isArray(a.ids) ? a.ids : []).find((x) => P[x] && P[x].parLui) || '', p = (pid && P[pid]) || {}, v = pid && r.paires ? r.paires[pid] : null;
    const b = [];
    if (p.parLui) b.push(T('rlv_main')); else if (!p.brouillonParti && v && v.etat === null) b.push(T('rlv_pas_su'));   // « supprimé » : la phrase de l'arrêt le dit déjà
    if (v && v.ancienne) b.push(T(v.ancienne === 'partie' ? 'rlv_ancienne_partie' : 'rlv_ancienne_la'));
    let e = '';
    if (Number(r.enVol) > 0 && now - Number(r.enVol) < 120000) { e = 'vol'; b.push(T('rlv_relis')); }
    else if (Number(r.jusqua) > now && /lecture|budget/.test(String(r.code || ''))) { e = 'tard'; b.push(T('rlv_plus_tard', { h: hm(r.jusqua) })); }
    else if (Number(r.at) > 0) { e = 'ok'; b.push(T('rlv_verifie', { h: hm(r.at) })); }
    if (!b.length) return '';
    return `<p class="sr30-rp" role="status" aria-live="polite" data-sr30-relu="${e}"${p.parLui ? ' data-sr30-relu-main' : p.brouillonParti ? ' data-sr30-relu-parti' : ''}>${e === 'vol' ? '<i class="sr30-tourne" aria-hidden="true"></i>' : ''}${esc(b.join(' · '))}</p>`;
  }
  // « Relancer » quand le brouillon n'est plus sur Vinted (le même geste que « Reprendre » : le fond le refait depuis la sauvegarde).
  const geste = (a, id) => (a && a.paires && a.paires[id] && a.paires[id].brouillonParti ? 'rlv_relancer' : 'g6_reprendre');
  globalThis.VRM_CLOUD = Object.freeze({ creer, relu, geste });
})();
