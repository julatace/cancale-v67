// ════════════════════════════════════════════════════════════════════════════
//  « PUBLIER » — PHOTOS EN VRAC DANS LE PANNEAU (26 déc. — Julien : « tu mets tes photos en vrac et ça trie, comme dans VRM »)
//
//  1. il dépose jusqu'à 150 photos ; chacune est lue ICI (heure, empreinte : les règles de l'app, VRM_VRAC_REGLES), réduite et gardée
//     par le fond sur cet ordinateur ; 2. VRM PROPOSE les articles, il corrige (glisser, séparer, fusionner, couverture) ; un article
//     douteux attend son « C'est bon » ; 3. pour chaque article, LE formulaire (vrm-annonce-form.js), rempli par l'IA s'il le demande
//     (la place est prise au serveur) ; 4. SON « Publier ces N » (ou « Garder en brouillon »), confirmé, part par la file de dépôt
//     existante du fond. Rien ne part tout seul. Cette page est une VUE : aucune requête à Vinted d'ici.
//  Textes : vrm-ui.js, clés `vc9_*`, 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_VRAC) return;
  const U = globalThis.VRM_UI, R = globalThis.VRM_VRAC_REGLES, F = globalThis.VRM_FORMULAIRE; if (!U || !R || !F) return;
  const T = (k, x) => U.T(k, x), esc = U.esc;
  const CSS = `
  .vc9 { display: flex; flex-direction: column; gap: 16px; padding: 18px 16px 0; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); max-width: 1240px; } .vc9 * { box-sizing: border-box; } .vc9 p { margin: 0; }
  .vc9-h { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; } .vc9-h h2 { margin: 0; font: 600 16px/24px var(--n-police, system-ui); } .vc9-h .vc9-s { flex: 1 1 220px; min-width: 0; color: var(--n-encre-2); font-size: 13px; }
  .vc9-e { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--fo-f); border-radius: 8px; overflow: hidden; } .vc9-e button { min-height: 44px; padding: 0 12px; border: 0; border-right: 1px solid var(--fo-f); background: transparent; color: var(--n-encre-2); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .vc9-e button:last-child { border-right: 0; } .vc9-e button[aria-current="step"] { color: var(--vif); box-shadow: inset 0 -2px 0 var(--vif); } .vc9-e button:disabled { opacity: .45; cursor: default; }
  .vc9-z { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 280px; padding: 28px 20px; border: 1px dashed var(--fo-f2); border-radius: 8px; text-align: center; } .vc9-z svg { color: var(--n-encre-2); } .vc9-z b { font: 600 17px/24px var(--n-police, system-ui); } .vc9-z small { font: 400 13px/19px var(--n-police, system-ui); color: var(--n-encre-2); max-width: 46ch; } .vc9-z[data-sur], .vc9-a[data-sur] { border-color: var(--vif); } .vc9-z input { display: none; }
  .vc9-bar { height: 3px; border-radius: 2px; background: var(--fo-2); overflow: hidden; } .vc9-bar i { display: block; height: 100%; background: var(--vif); transition: width .2s; }
  .vc9-d .vc18.vc18 { margin: 0 0 12px; font: 400 13px/19px var(--n-police, system-ui); color: var(--n-encre-2); }
  .vc9-m { padding: 12px 14px; border: 1px solid var(--fo-f); border-radius: 8px; font: 400 13.5px/20px var(--n-police, system-ui); display: flex; flex-wrap: wrap; align-items: center; gap: 10px; } .vc9-m > span { flex: 1 1 240px; } .vc9-m[data-ton="fort"] { border-color: var(--n-encre-2); font-weight: 500; }
  .vc9-l { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; } .vc9-a { border: 1px solid var(--fo-f); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 10px; min-width: 0; } .vc9-a[data-doute="1"] { border-color: var(--n-encre-2); }
  .vc9-ah { display: flex; align-items: center; gap: 8px; min-height: 32px; } .vc9-ah b { font: 600 14px/20px var(--n-police, system-ui); } .vc9-ah small { color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); } .vc9-ah .vc9-x { margin-left: auto; }
  .vc9-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; } .vc9-g button { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 1px solid var(--fo-f); border-radius: 6px; overflow: hidden; background: var(--fo-2); cursor: grab; } .vc9-g img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; } .vc9-g button[aria-pressed="true"] { border-color: var(--vif); box-shadow: 0 0 0 2px var(--vif); } .vc9-g li[data-sur] button { box-shadow: -3px 0 0 0 var(--vif); } .vc9-g .vc9-cv { position: absolute; left: 4px; bottom: 4px; padding: 1px 5px; border-radius: 3px; background: rgb(10 10 11 / .82); color: #fff; font: 500 10.5px/15px var(--n-police, system-ui); }
  .vc9-b { display: flex; flex-wrap: wrap; gap: 8px; } .vc9 .vc9-bt { min-height: 44px; padding: 0 14px; border: 1px solid var(--fo-f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .vc9 .vc9-bt:hover { background: var(--fo-2); } .vc9 .vc9-bt:disabled { opacity: .45; cursor: default; } .vc9 .vc9-pl { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; } .vc9 .vc9-pl:hover { background: var(--n-encre); }
  .vc9-d { display: grid; grid-template-columns: minmax(230px, 300px) minmax(0, 1fr); gap: 16px; align-items: start; } .vc9-c { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; border: 1px solid var(--fo-f); border-radius: 8px; overflow: hidden; position: sticky; top: 8px; max-height: calc(100vh - 220px); overflow-y: auto; } .vc9-c button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 60px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--fo-f); background: transparent; color: var(--n-encre); text-align: left; font: 500 13.5px/18px var(--n-police, system-ui); cursor: pointer; } .vc9-c li:last-child button { border-bottom: 0; } .vc9-c button:hover { background: var(--fo-2); } .vc9-c button[aria-current="true"] { box-shadow: inset 3px 0 0 var(--vif); background: var(--fo-2); } .vc9-c img { flex: none; width: 40px; height: 48px; object-fit: cover; border-radius: 4px; background: var(--fo-2); } .vc9-c span { min-width: 0; display: flex; flex-direction: column; } .vc9-c span b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .vc9-c small { color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); } .vc9-c small[data-pret] { color: var(--vif); }
  .vc9-f { position: sticky; bottom: -24px; margin-bottom: -24px; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 12px 0 36px; background: var(--n-fond); border-top: 1px solid var(--fo-f); } .vc9-f > span { flex: 1 1 200px; min-width: 0; color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); }
  .et9 { border: 1px solid var(--fo-f); border-radius: 8px; padding: 12px; display: grid; grid-template-columns: minmax(150px, 1fr) auto; align-items: center; gap: 10px 14px; } .et9-t b { display: block; font: 600 14px/20px var(--n-police, system-ui); } .et9-t small { color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); }
  .et9-s { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--fo-f2); border-radius: 6px; overflow: hidden; } .et9-s button { min-height: 44px; min-width: 92px; padding: 0 12px; border: 0; border-left: 1px solid var(--fo-f); background: transparent; color: var(--n-encre-2); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .et9-s button:first-child { border-left: 0; } .et9-s button[aria-checked="true"] { background: var(--fo-2); color: var(--n-encre); font-weight: 600; box-shadow: inset 0 -2px 0 var(--n-encre); } .et9-s button:focus-visible, .et9-e button:focus-visible { outline: 2px solid var(--n-encre); outline-offset: -2px; }
  .et9-e { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 6px; } .et9-e button { min-height: 44px; padding: 6px 10px; border: 1px solid var(--fo-f); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13px/18px var(--n-police, system-ui); cursor: pointer; } .et9-e button[aria-checked="true"] { border-color: var(--n-encre); box-shadow: inset 0 0 0 1px var(--n-encre); font-weight: 600; }
  .et9-g { grid-column: 1 / -1; justify-self: start; min-height: 44px; margin: -6px 0 -8px; padding: 0; border: 0; background: none; color: var(--n-encre); font: 600 13px/18px var(--n-police, system-ui); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; } .et9-g:disabled { color: var(--n-encre-2); text-decoration: none; cursor: default; }
  .et9-a { display: grid; gap: 12px; margin-bottom: 12px; } .et9-a:empty { display: none; }
  .et9-r { color: var(--n-encre-2); font: 500 13px/18px var(--n-police, system-ui); } .et9-d { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; } .et9-d img { width: 44px; height: 44px; object-fit: cover; border-radius: 6px; } .et9-d > span { flex: 1 1 180px; min-width: 0; } .et9-d small { display: block; color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); }
  @media (max-width: 760px) { .et9 { grid-template-columns: 1fr; } .et9-s button { min-width: 0; } .vc9-d { grid-template-columns: 1fr; } .vc9-c { position: static; max-height: 240px; } .vc9-l { grid-template-columns: 1fr; } }`;
  const VIDE = { titre: '', description: '', categorie: '', catalogId: '', marque: '', taille: '', etat: '', couleurs: [], matieres: [], colis: '', prix: '', mesuresCm: {}, choixVinted: { attributs: {} }, verifier: [], ia: '' };
  const alea = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-5);

  function creer({ demander, rendre, compte, offre }) {
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    let etat = undefined, lot = null, photos = [], vig = {}, groupes = [], fiches = {}, etape = 'photos', choisie = null, ici = '', champs = {}, depot = null;
    let lecture = null, dit = null, iaTous = null, confirme = '', envoi = false, minuterie = 0, tmRang = 0, vuManque = false, oublier = false, etatDef = null, etatLot = null, etatGarde = '';
    const art = (cle) => fiches[cle] || (fiches[cle] = Object.assign({}, VIDE, { choixVinted: { attributs: {} } }));
    const idDe = (g) => { if (!g.aid) { const f = groupesAid[g.cle] || (groupesAid[g.cle] = 'vx' + alea()); g.aid = f; } return g.aid; }; let groupesAid = {};
    const pids = (g) => [g.principale, ...g.photos.filter((x) => x !== g.principale)].map((i) => photos[i] && photos[i].id).filter(Boolean);
    const partie = (a) => !!(a && a.parti);
    const envoyables = () => groupes.filter((g) => !partie(fiches[idDe(g)]));
    // ── La série gardée par le fond ──
    function charger() {
      if (etat !== undefined) return; etat = null;
      dem({ action: 'vracEtat' }, (r) => {
        if (!r || !r.ok) { etat = r && r.code === 'pas-connecte' ? 'pas-connecte' : 'pas-su'; rendre(); return; }
        etat = 'ok'; etatDef = r.etatIA || null; lot = r.lot; etatLot = (lot && lot.etatIA) || null; depot = r.depot; reprendre(); rendre(); if (depot && depot.etat === 'cours') suivre();
      });
    }
    function reprendre() {
      photos = lot ? lot.photos.slice() : []; const rang = new Map(photos.map((p, i) => [p.id, i])); groupes = []; fiches = {}; groupesAid = {};
      for (const a of (lot && lot.articles) || []) { const l = a.photos.map((p) => rang.get(p)).filter((x) => x != null); if (!l.length) continue; const doute = (a.verifier || []).includes('groupe'); groupesAid[a.id] = a.id; groupes.push({ cle: a.id, aid: a.id, photos: l, principale: l[0], raisons: doute ? ['debut-douteux'] : [], doute, ok: !doute }); fiches[a.id] = Object.assign({}, VIDE, a, { prix: a.prix == null ? '' : String(a.prix), verifier: (a.verifier || []).filter((k) => k !== 'groupe') }); }
      if (photos.length && !groupes.length) regrouper();
      etape = !photos.length ? 'photos' : lot && lot.valide ? 'fiches' : 'tri';
      if (photos.length) dem({ action: 'vracVignettes', pids: photos.map((p) => p.id) }, (r) => { if (r && r.ok) { vig = r.vignettes; rendre(); } });
    }
    const pourRegles = () => photos.map((p) => ({ id: p.id, t: p.t, tSource: p.tSource, emp: p.emp, sep: null }));
    function regrouper() { const P = R.proposerGroupes(pourRegles()); groupes = P.groupes; groupesAid = {}; const s = Date.now().toString(36); groupes.forEach((g) => { groupesAid[g.cle] = 'vx' + s + alea(); }); }
    const mises = () => { const d = new Set(groupes.flatMap((g) => g.photos)); return photos.map((_, i) => i).filter((i) => !d.has(i)); };
    function ranger(valide) {
      clearTimeout(tmRang);
      const l = groupes.map((g) => { const id = idDe(g), f = art(id); return Object.assign({}, f, { id, photos: pids(g), verifier: [...(f.verifier || []), ...(g.doute ? ['groupe'] : [])] }); });
      const m = { action: 'vracRanger', articles: l, cote: mises().map((i) => photos[i].id), etatIA: etatLot }; if (valide !== undefined) m.valide = valide;
      const partir = (fin) => dem(m, (r) => { if (!r || !r.ok) { dit = { t: T('vc9_pas_garde'), fort: true }; rendre(); } if (typeof fin === 'function') fin(!!(r && r.ok)); });
      if (valide !== undefined) partir(); else tmRang = setTimeout(partir, 500);
      return partir;
    }
    // ── 1. Lire ses photos, ici ──
    const toile = (bm, max, q) => { const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k)); const g = c.getContext('2d', { willReadFrequently: max < 200 }); g.drawImage(bm, 0, 0, c.width, c.height); return q ? c.toDataURL('image/jpeg', q) : g.getImageData(0, 0, c.width, c.height); };
    async function ajouter(files) {
      const l = [...files].filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)); if (!l.length || lecture) return;
      const place = 150 - photos.length, pris = l.slice(0, Math.max(0, place)); dit = l.length > pris.length ? { t: T('vc9_trop', { n: 150 }), fort: true } : null; if (!pris.length) { rendre(); return; }
      lecture = { fait: 0, total: pris.length, rate: 0 }; const neuf = !groupes.length; rendre();
      for (const f of pris) {
        try {
          let t = null, s = 'fichier'; try { const e = R.heureExif(await f.slice(0, R.OCTETS_EXIF).arrayBuffer()); if (e) { t = e.ms; s = 'exif'; } } catch (_) {} if (t == null && f.lastModified > 0) t = f.lastModified;
          const bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); const p = toile(bm, R.COTE_EMPREINTE), emp = R.empreinte(p.data, p.width, p.height), id = 'p' + alea();
          const img = toile(bm, 1600, .9), v = toile(bm, 240, .78); try { bm.close(); } catch (_) {}
          const r = await new Promise((ok) => dem({ action: 'vracPhoto', pid: id, img, vignette: v, t, tSource: s, emp }, ok));
          if (r && r.ok) { photos.push({ id, t, tSource: s, emp }); vig[id] = v; } else { lecture.rate++; if (r && (r.code === 'stockage' || r.code === 'pas-connecte')) { dit = { t: T(r.code === 'stockage' ? 'vc9_plein' : 'vc9_connecte'), fort: true }; break; } }
        } catch (_) { lecture.rate++; }
        lecture.fait++; rendreDoux();
      }
      const n = lecture.rate; lecture = null; if (n && !dit) dit = { t: T(n === 1 ? 'vc9_illisible1' : 'vc9_illisibles', { n }), fort: true };
      if (photos.length) { if (neuf) regrouper(); else { const P = R.proposerGroupes(pourRegles().slice(photos.length - pris.length + n)); const d = photos.length - (pris.length - n); for (const g of P.groupes) { const c = 'g' + alea(); groupesAid[c] = 'vx' + alea(); groupes.push(Object.assign({}, g, { cle: c, photos: g.photos.map((i) => i + d), principale: g.principale + d })); } } etape = 'tri'; ranger(false); }
      rendre();
    }
    let tmDoux = 0; const rendreDoux = () => { if (tmDoux) return; tmDoux = setTimeout(() => { tmDoux = 0; rendre(); }, 180); };
    // ── 3. La fiche ──
    const cleChamps = (f) => f.catalogId || f.categorie;
    function chargerChamps(f, lire) { const k = cleChamps(f); if (!k || (champs[k] && !lire) ) return; champs[k] = { etat: 'lecture', champs: champs[k] ? champs[k].champs : null }; dem({ action: 'vracChamps', catalogId: f.catalogId, categorie: f.categorie, lire: true }, (r) => { champs[k] = r && r.champs ? { etat: 'lu', champs: r.champs } : { etat: 'pas-lu', champs: null }; if (r && r.cat && !f.catalogId && cleChamps(f) === k) { f.catalogId = r.cat; champs[r.cat] = champs[k]; ranger(); } rendre(); }); }
    const schema = (f) => (champs[cleChamps(f)] || {}).champs || null;
    const form = F.creer({ demander, rendre: () => rendre(), surChange: (v, k) => { if (k === 'relire-champs') { chargerChamps(v, true); rendre(); return; } if (k === 'etat') delete v.etatDe; if (k === 'categorie') chargerChamps(v, false); confirme = ''; ranger(); if (k !== 'titre' && k !== 'description' && k !== 'prix' && k !== 'marque' && k !== 'mesures' && k !== 'taille') return; pied(); } });
    const manqueDe = (g) => F.manque(art(idDe(g)), schema(art(idDe(g))), g.photos.length);
    const prets = () => envoyables().filter((g) => !manqueDe(g).length);
    let racine = null; function pied() { try { const e = racine && racine.querySelector('[data-vc9-pied]'); if (e) { e.outerHTML = piedHtml(); lierPied(racine); } const l = racine && racine.querySelector(`[data-vc9-art="${ici}"] small`), g = groupes.find((x) => idDe(x) === ici); if (l && g) { const m = manqueDe(g); l.textContent = m.length ? T('vc9_manque', { l: m.slice(0, 2).map((x) => x.nom).join(', ') + (m.length > 2 ? '…' : '') }) : T('vc9_pret'); l.toggleAttribute('data-pret', !m.length); } } catch (_) {} }
    // 5.818 (`iaclair`) : ce que l'IA a rempli dans CHAQUE article (dit sous le bouton), et refaire CE texte seul (la flèche) : refusé ⇒ l'ancien reste.
    const IC = U.iaClair, iaFaits = {}, iaVol = {}; let moteurs, moteursAt = 0;
    function bandeIA() {
      if (!IC) return ''; if (Date.now() - moteursAt > 60000) { moteursAt = Date.now(); dem({ action: 'iaVue' }, (r) => { moteurs = r && r.ok ? r : moteurs || null; rendre(); }); }
      const v = moteurs; return IC.bande({ lieu: 'vrac', mode: 'propose', moteur: v ? IC.moteur({ lieu: 'vrac', chrome: v.chromePhotos, etat: v.etat, hors: v.porte === 'non' && !(v.etat && v.etat.offertes) }) : { k: 'passu' } });
    }
    const NOMS_IA = { titre: 'titre', description: 'description', categorie: 'categorie', marque: 'marque', taille: 'taille', etat: 'etat', couleurs: 'couleur', matieres: 'matiere' };
    const faitsHtml = (id) => { const l = iaFaits[id]; if (!IC || !l) return ''; return `<p class="vc18" role="status" data-vc18-faits="${esc(l.join(' '))}">${esc(l.length ? IC.T('ecrit', { l: l.map((k) => T('ij_c_' + NOMS_IA[k]).toLowerCase()).join(', ') }) + '. ' + IC.T('ecrit.relis') : IC.T('ecrit.rien'))}${iaVol[id + ':dit'] ? ' ' + esc(iaVol[id + ':dit']) : ''}</p>`; };
    function refaireTexte(id, k) {
      const f = art(id), avant = f[k]; if (iaVol[id] || iaTous || f.ia === 'cours' || !String(avant || '').trim()) return; iaVol[id] = k; iaVol[id + ':dit'] = ''; rendre();
      dem({ action: 'vracIa', id, refaire: true }, (r) => { const v = r && r.ok && r.champs ? String(r.champs[k] || '').trim() : ''; delete iaVol[id]; if (v && v !== String(avant).trim() && f[k] === avant) { f[k] = v; iaFaits[id] = [...new Set([...(iaFaits[id] || []), k])]; iaVol[id + ':dit'] = IC.T('refaire.fait'); ranger(); } else iaVol[id + ':dit'] = r && r.code === 'epuise' ? T('vc9_ia_epuise') : IC.T('refaire.ko'); rendre(); });
    }
    function remplir(id, fin) {
      const f = art(id); clearTimeout(tmRang);
      ranger()((ok) => { if (!ok) { fin('stockage'); return; } dem({ action: 'vracIa', id }, (r) => {
        if (!r || !r.ok) { if (r && r.code === 'ia-muette') f.ia = 'refusee'; fin(r ? r.code : 'pas-su', r); return; }
        const poses = []; const etatVide = !f.etat, c = r.champs || {}, sur = r.sur || {}, vides = (k) => (Array.isArray(f[k]) ? !f[k].length : !String(f[k] || '').trim());
        for (const k of ['titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleurs', 'matieres']) if (c[k] && vides(k)) { f[k] = c[k]; poses.push(k); if (k === 'categorie') f.catalogId = c.catalogId || ''; if (k === 'marque' && c.choixVinted && c.choixVinted.brand_id) Object.assign(f.choixVinted, { brand_id: c.choixVinted.brand_id, brand: c.choixVinted.brand }); if (!sur[k]) f.verifier = [...new Set([...(f.verifier || []), k === 'couleurs' ? 'couleur' : k === 'matieres' ? 'matiere' : k])]; }
        for (const [k, l] of Object.entries((c.choixVinted && c.choixVinted.attributs) || {})) if (!(f.choixVinted.attributs[k] || []).length) { f.choixVinted.attributs[k] = l; f.verifier = [...new Set([...f.verifier, 'attr:' + k])]; }
        iaFaits[id] = [...new Set([...(iaFaits[id] || []), ...poses])]; f.defautsVus = r.defautsVus || []; f.etatLu = r.etatLu || ''; if (etatVide && f.etat) f.etatDe = 'vrm'; f.ia = 'faite'; suivreEtat(f); chargerChamps(f, false); ranger(); fin('', r);
      }); });
    }
    function direIa(code, r) { const q = r && Number.isInteger(r.utilise) && Number.isInteger(r.total) ? ' ' + T('vc9_ia_compte', { u: r.utilise, t: r.total }) : ''; const k = { '': 'vc9_ia_ok', epuise: 'vc9_ia_epuise', 'hors-offre': 'vc9_ia_hors', chrome: 'vc9_ia_chrome', 'trop-vite': 'vc9_ia_vite', 'ia-muette': 'vc9_ia_muette' }[code] || 'vc9_ia_pas_su'; dit = { t: T(k) + (code === 'epuise' ? '' : q), fort: !!code, offre: code === 'epuise' || code === 'hors-offre', k: code || 'ok' }; }
    function iaTout() { const l = envoyables().filter((g) => !art(idDe(g)).ia); if (!l.length || iaTous) return; iaTous = { fait: 0, total: l.length, stop: false }; dit = null; rendre();
      const suite = (i, dernier) => { if (i >= l.length || iaTous.stop) { iaTous = null; direIa('', dernier); rendre(); return; } remplir(idDe(l[i]), (code, r) => { if (!iaTous) return; if (code && code !== 'ia-muette') { iaTous = null; direIa(code, r); rendre(); return; } iaTous.fait++; rendre(); suite(i + 1, r || dernier); }); }; suite(0, null); }
    // ── (5.817) L'état : c'est LUI qui décide, avant l'analyse ; changé après, l'état posé par VRM suit (SA saisie jamais) ──
    const etatIA = (f) => R.etatIAPour(f && f.etatIA, etatLot, etatDef);
    function suivreEtat(f) {
      if (partie(f)) return; const v = f.verifier || [];
      if (!f.etat && f.ia !== 'faite' && etatIA(f).mode !== 'toujours') return;   // rien lu encore : l'IA le proposera
      const r = R.etatApresChoix({ etat: f.etat, marque: f.etatDe === 'vrm' ? (v.includes('etat') ? 'verifier' : 'sur') : null, lu: f.etatLu || '', defautsVus: defautsDe(f), etatIA: etatIA(f) });
      if (r && r.etat) { f.etat = r.etat; f.etatDe = 'vrm'; f.verifier = v.filter((k) => k !== 'etat').concat(r.marque === 'verifier' ? ['etat'] : []); }
      if (etatIA(f).mode !== 'toujours' && f.ia !== 'faite' && f.etatDe === 'vrm' && !f.etatLu) { f.etat = ''; delete f.etatDe; f.verifier = v.filter((k) => k !== 'etat'); }   // pas encore lu : la place revient à l'IA
    }
    // Les défauts vus, la photo par son RANG d'aujourd'hui (une photo retirée ⇒ le défaut ne se montre plus).
    const defautsDe = (f) => { const g = groupes.find((x) => fiches[idDe(x)] === f), l = g ? pids(g) : []; return (f.defautsVus || []).map((d) => Object.assign({}, d, { photo: l.indexOf(d.pid) })).filter((d) => d.photo >= 0); };
    function choisirEtat(ou, v) { etatGarde = ''; if (ou === 'article') { const f = art(ici); f.etatIA = v; suivreEtat(f); } else { etatLot = v; for (const g of groupes) suivreEtat(art(idDe(g))); } if (photos.length) ranger(); rendre(); }
    function choixEtat(ou) {
      const v = etatIA(ou === 'article' ? art(ici) : null), nom = T(ou === 'article' ? 'et9_article' : 'et9_lot'), differe = ou !== 'article' && etatDef && !R.memeEtatIA(v, etatDef);
      return `<section class="et9" data-et9="${ou}" data-et9-mode="${v.mode}" aria-label="${esc(nom)}"><div class="et9-t"><b>${esc(nom)}</b><small role="status">${esc(T('et9_d_' + v.mode))}</small></div>
        <div class="et9-s" role="radiogroup" aria-label="${esc(nom)}">${R.MODES_ETAT.map((m) => `<button type="button" role="radio" aria-checked="${v.mode === m}" data-et9-m="${m}">${esc(T('et9_' + m))}</button>`).join('')}</div>
        ${v.mode === 'toujours' ? `<div class="et9-e" role="radiogroup" aria-label="${esc(T('et9_lequel'))}">${R.ETATS_CHOISIS.map((e, i) => `<button type="button" role="radio" aria-checked="${v.etat === e}" data-et9-e="${i}">${esc(T('et9_e' + i))}</button>`).join('')}</div>` : ''}${differe || (etatGarde && ou !== 'article') ? `<button type="button" class="et9-g" data-et9-garder="${etatGarde || 'pret'}"${etatGarde === 'cours' || etatGarde === 'ok' ? ' disabled' : ''}>${esc(T(etatGarde === 'ok' ? 'et9_garde' : etatGarde === 'ko' ? 'et9_ko' : 'et9_garder'))}</button>` : ''}${ou === 'article' ? `<button type="button" class="et9-g" data-et9-comme>${esc(T('et9_comme'))}</button>` : ''}</section>`;
    }
    function defautsHtml(f) {
      const l = defautsDe(f), v = etatIA(f);
      if (v.mode === 'toujours') { const n = R.photosARegarder(l); return n.length ? `<p class="et9-r" data-et9-regarder="${n.join(',')}">${esc(T('et9_regarder', { n: n.join(', ') }))}</p>` : ''; }
      const a = l.filter((d) => d.statut === 'propose'); if (!a.length) return '';
      return `<section class="vc9-a" data-et9-defauts="${a.length}"><div class="vc9-ah"><b>${esc(T('et9_vus'))}</b><small>${esc(T('fo9_verifier'))}</small></div>${a.map((d) => `<div class="et9-d" data-et9-defaut="${esc(d.id)}">${vig[d.pid] ? `<img src="${esc(vig[d.pid])}" alt="">` : ''}<span>${esc(d.phrase)}<small>${esc(T('fo9_photo_n', { n: d.photo + 1 }))}</small></span><button type="button" class="vc9-bt" data-et9-ecrire="${esc(d.id)}">${esc(T('et9_ecrire'))}</button><button type="button" class="vc9-bt" data-et9-ignorer="${esc(d.id)}">${esc(T('et9_ignorer'))}</button></div>`).join('')}</section>`;
    }
    // SON toucher sur un défaut vu : écrit dans l'annonce, ou ignoré (il ne compte plus pour l'état).
    function trancherDefaut(id, statut) { const f = art(ici), d = (f.defautsVus || []).find((x) => x.id === id); if (!d) return; d.statut = statut; if (statut === 'garde') f.description = (String(f.description || '').trim() + '\n\n' + d.phrase + '.').trim(); suivreEtat(f); ranger(); rendre(); }
    // ── 4. Publier ──
    function publier(mode, seuls) {
      if (envoi) return; const l = seuls || prets().slice(0, 20).map(idDe); if (!l.length) return; envoi = true; rendre(); clearTimeout(tmRang);
      ranger()((ok) => { if (!ok) { envoi = false; rendre(); return; } dem({ action: 'vracPublier', ids: l, mode, confirme: true }, (r) => { envoi = false; confirme = ''; if (r && r.ok) { depot = r.lot; dit = null; suivre(); } else if (r && r.code === 'pas-pretes' && r.pas && r.pas.length) dit = { t: T('vc9_pas_pret', { a: r.pas[0].titre || 'N° ' + (r.pas[0].numero || '—'), r: r.pas[0].raison }) + (r.pas.length > 1 ? ' ' + T('vc9_pas_autres', { n: r.pas.length - 1 }) : ''), fort: true, k: 'pas-pretes', suite: (r.pretes || []).length ? { mode, ids: r.pretes } : null };
        else dit = { t: (r && r.raison) || T('vc9_ko'), fort: true }; rendre(); }); });
    }
    function suivre() { clearInterval(minuterie); minuterie = setInterval(() => dem({ action: 'vracEtat', suivi: true }, (r) => { if (!r || !r.ok) return; const av = JSON.stringify(depot); depot = r.depot; for (const a of (r.lot && r.lot.articles) || []) if (a.parti && fiches[a.id]) fiches[a.id].parti = a.parti; if (!depot || (depot.etat !== 'cours' && !Object.values(depot.fiches || {}).some((x) => x && x.etape === 'cours'))) clearInterval(minuterie);   /* arrêté : l'article en cours est suivi jusqu'au bout */ if (JSON.stringify(depot) !== av) rendre(); }), 4000); }

    // ── La vue ──
    const etapesHtml = () => `<nav class="vc9-e" aria-label="${esc(T('vc9_titre'))}">${[['photos', 'vc9_e1', true], ['tri', 'vc9_e2', photos.length > 0], ['fiches', 'vc9_e3', photos.length > 0 && R.peutValider(groupes).ok]].map(([k, t, ok]) => `<button type="button" data-vc9-etape="${k}"${etape === k ? ' aria-current="step"' : ''}${ok && !lecture ? '' : ' disabled'}>${esc(T(t))}</button>`).join('')}</nav>`;
    const ditHtml = () => (dit ? `<div class="vc9-m" role="status" data-vc9-dit="${esc(dit.k || '')}"${dit.fort ? ' data-ton="fort"' : ''}><span>${esc(dit.t)}</span>${dit.offre ? `<button type="button" class="vc9-bt" data-offres-ouvrir="">${esc(T('vc9_offre'))}</button>` : ''}${dit.suite ? `<button type="button" class="vc9-bt" data-vc9-suite>${esc(T(dit.suite.ids.length === 1 ? 'vc9_suite1' : 'vc9_suite', { n: dit.suite.ids.length }))}</button>` : ''}</div>` : '');
    function zone() {
      const L = lecture;
      return `<label class="vc9-z" data-vc9-zone><input type="file" accept="image/*" multiple data-vc9-fichiers${L ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="m3.5 16 5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9" r="1.4"/></svg>${L ? `<b role="status" data-vc9-lecture="${L.fait}/${L.total}">${esc(T('vc9_lit', { a: L.fait, b: L.total }))}</b><div class="vc9-bar" style="width:min(320px,80%)"><i style="width:${Math.round(L.fait / L.total * 100)}%"></i></div>` : `<b>${esc(T('vc9_depose'))}</b><small>${esc(T('vc9_depose_s', { n: 150 }))}</small><span class="vc9-bt vc9-pl" style="display:inline-flex;align-items:center">${esc(T(photos.length ? 'vc9_ajouter' : 'vc9_choisir'))}</span>`}</label>${choixEtat('lot')}<p class="fo9-p">${esc(T('vc9_astuce'))}</p>`;
    }
    const photoTri = (i, g, k) => { const p = photos[i]; return `<li data-vc9-li="${i}"><button type="button" draggable="true" data-vc9-photo="${i}" aria-pressed="${choisie === i}" aria-label="${esc(T('fo9_photo_n', { n: k + 1 }))}">${vig[p.id] ? `<img src="${esc(vig[p.id])}" alt="">` : ''}${g && g.principale === i ? `<span class="vc9-cv">${esc(T('fo9_couverture'))}</span>` : ''}</button></li>`; };
    function tri() {
      const d = groupes.filter((g) => g.doute).length, trop = groupes.some((g) => g.photos.length > R.MAX_PHOTOS_ARTICLE), pv = R.peutValider(groupes), cote = mises();
      const sel = choisie != null ? groupes.find((g) => g.photos.includes(choisie)) : null;
      const gestes = (g, n) => { const b = (a, t, x = '') => `<button type="button" class="vc9-bt" data-vc9-g="${a}" data-c="${esc(g.cle)}"${x}>${esc(T(t))}</button>`; const o = []; if (g.doute) o.push(b('ok', 'vc9_bon')); if (choisie != null && sel === g) { if (g.photos.length > 1 && pidsIdx(g).indexOf(choisie) > 0) o.push(b('couper', 'vc9_separer')); if (g.principale !== choisie) o.push(b('couv', 'fo9_en_couv')); o.push(b('retirer', 'vc9_retirer')); } else if (choisie != null) o.push(b('ici', 'vc9_ici')); else if (n) o.push(b('fusion', 'vc9_fusionner')); return o.join(''); };
      return `<div class="vc9-h"><h2>${esc(T('vc9_n', { p: photos.length, a: groupes.length }))}</h2><span class="vc9-s">${esc(T(choisie != null ? 'vc9_ou' : d ? (d === 1 ? 'vc9_doute1' : 'vc9_doutes') : 'vc9_tri_s', { n: d }))}</span><label class="vc9-bt" style="display:inline-flex;align-items:center"><input type="file" accept="image/*" multiple data-vc9-fichiers hidden>${esc(T('vc9_ajouter'))}</label><button type="button" class="vc9-bt" data-vc9-oublier>${esc(T('vc9_recommencer'))}</button></div>${oublier ? `<div class="vc9-m" role="alertdialog"><span>${esc(T('vc9_oublier_q'))}</span><button type="button" class="vc9-bt" data-vc9-oublier-non>${esc(T('ra_annuler'))}</button><button type="button" class="vc9-bt" data-vc9-oublier-oui>${esc(T('vc9_oublier_oui'))}</button></div>` : ''}
        <ul class="vc9-l" data-vc9-groupes="${groupes.length}">${groupes.map((g, n) => `<li class="vc9-a" data-vc9-groupe="${esc(g.cle)}" data-doute="${g.doute ? 1 : 0}"><div class="vc9-ah"><b>${esc(T('vc9_article', { n: n + 1 }))}</b><small>${esc(T(g.photos.length === 1 ? 'vc9_photo1' : 'vc9_photos', { n: g.photos.length }))}${g.photos.length > 20 ? ' · ' + esc(T('vc9_max20')) : g.doute ? ' · ' + esc(T('fo9_verifier')) : ''}</small></div><ul class="vc9-g">${pidsIdx(g).map((i, k) => photoTri(i, g, k)).join('')}</ul><div class="vc9-b">${gestes(g, n)}</div></li>`).join('')}<li class="vc9-a" data-vc9-groupe="+" style="border-style:dashed"><div class="vc9-ah"><b>${esc(T('vc9_nouveau'))}</b></div><p class="fo9-p">${esc(T('vc9_nouveau_s'))}</p>${choisie != null ? `<div class="vc9-b"><button type="button" class="vc9-bt" data-vc9-g="nouveau">${esc(T('vc9_ici'))}</button></div>` : ''}</li></ul>
        ${cote.length ? `<section class="vc9-a" data-vc9-cote="${cote.length}"><div class="vc9-ah"><b>${esc(T('vc9_cote'))}</b><small>${esc(T('vc9_cote_s'))}</small></div><ul class="vc9-g">${cote.map((i, k) => photoTri(i, null, k)).join('')}</ul></section>` : ''}
        <div class="vc9-f"><span role="status">${esc(pv.ok ? '' : T(trop ? 'vc9_max20' : d === 1 ? 'vc9_doute1' : 'vc9_doutes', { n: d }))}</span><button type="button" class="vc9-bt vc9-pl" data-vc9-valider${pv.ok ? '' : ' disabled'}>${esc(T(groupes.length === 1 ? 'vc9_continuer1' : 'vc9_continuer', { n: groupes.length }))}</button></div>`;
    }
    const pidsIdx = (g) => [g.principale, ...g.photos.filter((x) => x !== g.principale)];
    function etatArticle(g) {
      const id = idDe(g), f = art(id), d = depot && depot.fiches ? depot.fiches[id] : null;
      if (d && d.etape === 'cours') return { t: T('vc9_d_cours') }; if (d && d.etape === 'attente' && depot.etat === 'cours') return { t: T('vc9_d_attente') };
      if (f.parti) return { t: T(f.parti.enLigne ? 'vc9_d_enligne' : 'vc9_d_brouillon') + (d && d.raison ? ' · ' + d.raison : ''), pret: true }; if (d && ['arret', 'incertain', 'brouillon-arret'].includes(d.etape)) return { t: d.raison || T('vc9_d_arret') };
      const m = manqueDe(g); return m.length ? { t: T('vc9_manque', { l: m.slice(0, 2).map((x) => x.nom).join(', ') + (m.length > 2 ? '…' : '') }) } : { t: T('vc9_pret'), pret: true };
    }
    function piedHtml() {
      const cours = depot && depot.etat === 'cours' && (depot.ids || []).some((i) => /^vx/.test(i)), n = Math.min(20, prets().length), reste = envoyables().length - prets().length;
      if (cours) { const fait = Object.values(depot.fiches || {}).filter((x) => !['attente', 'cours'].includes(x.etape)).length; return `<div class="vc9-f" data-vc9-pied="cours"><span role="status">${esc(T('vc9_cours', { a: fait, b: depot.ids.length }))}${depot.attente ? ' · ' + esc(T('vc9_reprise', { h: new Date(depot.attente.jusqua).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) })) : ''}</span><button type="button" class="vc9-bt" data-vc9-arreter>${esc(T('vc9_arreter'))}</button></div>`; }
      if (confirme) return `<div class="vc9-f" data-vc9-pied="confirme" role="alertdialog"><span class="fo9-v">${esc(T((confirme === 'publier' ? 'vc9_conf_p' : 'vc9_conf_b') + (n === 1 ? '1' : ''), { n, c: compte() || '' }))} ${esc(n > 1 ? T('vc9_rythme') : '')}</span><button type="button" class="vc9-bt" data-vc9-non>${esc(T('ra_annuler'))}</button><button type="button" class="vc9-bt vc9-pl" data-vc9-oui="${confirme}"${envoi ? ' disabled' : ''}>${esc(T('vc9_confirmer'))}</button></div>`;
      return `<div class="vc9-f" data-vc9-pied="pret"><span role="status">${esc(!n ? T('vc9_aucun_pret') : prets().length > 20 ? T('vc9_vingt') : reste ? T(reste === 1 ? 'vc9_reste1' : 'vc9_reste', { n: reste }) : '')}</span><button type="button" class="vc9-bt" data-vc9-envoi="brouillon"${n && !envoi ? '' : ' disabled'}>${esc(T('vc9_brouillon'))}</button><button type="button" class="vc9-bt vc9-pl" data-vc9-envoi="publier"${n && !envoi ? '' : ' disabled'}>${esc(T(!n ? 'v6_publier' : n === 1 ? 'vc9_publier1' : 'vc9_publier', { n }))}</button></div>`;
    }
    function vueFiches() {
      if (!groupes.some((g) => idDe(g) === ici)) ici = groupes.length ? idDe(groupes[0]) : ''; const g = groupes.find((x) => idDe(x) === ici); if (!g) return '';
      const f = art(ici); if (f.categorie) chargerChamps(f, false); const c = champs[cleChamps(f)] || {}, part = partie(f), aFaire = envoyables().filter((x) => !art(idDe(x)).ia).length;
      return `<div class="vc9-h"><h2>${esc(T(groupes.length === 1 ? 'vc9_fiches1' : 'vc9_fiches', { n: groupes.length }))}</h2><span class="vc9-s" role="status">${esc(iaTous ? T('vc9_ia_cours', { a: Math.min(iaTous.total, iaTous.fait + 1), b: iaTous.total }) : T('vc9_fiches_s'))}</span>${iaTous ? `<button type="button" class="vc9-bt" data-vc9-ia-stop>${esc(T('vc9_arreter'))}</button>` : `<button type="button" class="vc9-bt" data-vc9-ia-tout${aFaire ? '' : ' disabled'}>${esc(T('vc9_ia_tout'))}</button>`}</div>
        ${bandeIA()}${choixEtat('lot')}
        <div class="vc9-d"><ul class="vc9-c">${groupes.map((x, n) => { const id = idDe(x), e = etatArticle(x), p = photos[x.principale]; return `<li><button type="button" data-vc9-art="${id}" aria-current="${id === ici}">${p && vig[p.id] ? `<img src="${esc(vig[p.id])}" alt="">` : '<img alt="">'}<span><b>${esc(art(id).titre || T('vc9_article', { n: n + 1 }))}</b><small${e.pret ? ' data-pret' : ''}>${esc(e.t)}</small></span></button></li>`; }).join('')}</ul>
        <div>${part ? `<p class="vc9-m" role="status">${esc(etatArticle(g).t)}</p>` : `<div class="vc9-b" style="margin-bottom:12px"><button type="button" class="vc9-bt" data-vc9-ia${iaTous || f.ia === 'cours' ? ' disabled' : ''}>${esc(T(f.ia === 'cours' ? 'vc9_ia_un' : 'vc9_ia'))}</button>${f.etatIA ? '' : `<button type="button" class="vc9-bt" data-et9-ouvrir>${esc(T('et9_article'))}</button>`}</div>${faitsHtml(ici)}<div class="et9-a">${f.etatIA ? choixEtat('article') : ''}${defautsHtml(f)}</div>`}${form.html(f, { photos: pids(g).map((id) => ({ id, src: vig[id] || '' })), champs: c.champs || null, etatChamps: c.etat || '', occupe: part, retirer: g.photos.length > 1 ? 'oui' : '', montrerManque: vuManque, refaire: IC && !part && f.ia ? Object.fromEntries(['titre', 'description'].filter((k) => String(f[k] || '').trim()).map((k) => [k, IC.refaire(`data-vc18-refaire="${k}"`, iaVol[ici] === k)])) : null })}</div></div>${piedHtml()}`;
    }
    function html() {
      charger();
      const st = `<style data-vrm-vrac-css>${F.CSS}${CSS}</style>`;
      const c = etat === null || etat === undefined ? `<p class="fo9-p" role="status">${esc(T('fo9_lecture'))}</p>` : etat === 'pas-connecte' ? `<p class="vc9-m">${esc(T('vc9_connecte'))}</p>` : etat === 'pas-su' ? `<p class="vc9-m"><span>${esc(T('vc9_pas_su'))}</span><button type="button" class="vc9-bt" data-vc9-reessayer>${esc(T('vc9_reessayer'))}</button></p>`
        : `${etapesHtml()}${ditHtml()}${etape === 'photos' || lecture ? zone() : etape === 'tri' ? tri() : vueFiches()}`;
      return `${st}<section class="vc9" data-vc9="${esc(etat === 'ok' ? (lecture ? 'lecture' : etape) : String(etat))}">${c}</section>`;
    }
    function lierPied(E) {
      const q = (s) => E.querySelector(s);
      E.querySelectorAll('[data-vc9-envoi]').forEach((b) => b.addEventListener('click', () => { confirme = b.getAttribute('data-vc9-envoi'); rendre(); }));
      const n = q('[data-vc9-non]'); if (n) n.addEventListener('click', () => { confirme = ''; rendre(); }); const y = q('[data-vc9-oui]'); if (y) y.addEventListener('click', () => publier(y.getAttribute('data-vc9-oui')));
      const a = q('[data-vc9-arreter]'); if (a) a.addEventListener('click', () => { a.disabled = true; dem({ action: 'depotArreter' }, (r) => { depot = (r && r.lot) || depot; rendre(); }); });
    }
    function lier(E) {
      const Z = E.querySelector('[data-vc9]'); if (!Z || Z.__lie) return; Z.__lie = true; racine = E; const on = (s, f, ev = 'click') => Z.querySelectorAll(s).forEach((b) => b.addEventListener(ev, (e) => f(b, e)));
      on('[data-vc9-suite]', () => { if (dit && dit.suite) publier(dit.suite.mode, dit.suite.ids); });
      on('[data-vc9-reessayer]', () => { etat = undefined; rendre(); });
      on('[data-vc9-etape]', (b) => { etape = b.getAttribute('data-vc9-etape'); choisie = null; confirme = ''; form.fermer(); if (etape === 'fiches') ranger(true); rendre(); });
      on('[data-vc9-fichiers]', (i) => { ajouter(i.files); }, 'change');
      // Déposer des fichiers n'importe où sur la page ; glisser une photo : sur une photo (devant elle) ou sur un article (à la fin).
      let gl = null; const fichiers = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
      Z.addEventListener('dragover', (e) => { if (fichiers(e)) { e.preventDefault(); const z = Z.querySelector('[data-vc9-zone]'); if (z) z.setAttribute('data-sur', ''); } }); Z.addEventListener('drop', (e) => { if (fichiers(e)) { e.preventDefault(); ajouter(e.dataTransfer.files); } });
      on('[data-vc9-photo]', (b, e) => { gl = Number(b.getAttribute('data-vc9-photo')); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(gl)); } catch (_) {} }, 'dragstart');
      const poser = (cle, avant) => { if (gl == null || gl === avant) return; const x = gl; gl = null; groupes = cle === '+' ? R.deplacerPhoto(groupes, x, '+', pourRegles()) : R.placerPhoto(groupes, x, cle, avant, pourRegles()); choisie = null; ranger(); rendre(); };
      on('[data-vc9-groupe]', (g, e) => { if (gl == null) return; e.preventDefault(); g.setAttribute('data-sur', ''); }, 'dragover'); on('[data-vc9-groupe]', (g) => g.removeAttribute('data-sur'), 'dragleave'); on('[data-vc9-groupe]', (g, e) => { if (gl == null) return; e.preventDefault(); e.stopPropagation(); poser(g.getAttribute('data-vc9-groupe'), null); }, 'drop');
      on('[data-vc9-groupe] [data-vc9-li]', (l, e) => { if (gl == null) return; e.preventDefault(); l.setAttribute('data-sur', ''); }, 'dragover'); on('[data-vc9-li]', (l) => l.removeAttribute('data-sur'), 'dragleave'); on('[data-vc9-groupe] [data-vc9-li]', (l, e) => { if (gl == null) return; e.preventDefault(); e.stopPropagation(); poser(l.closest('[data-vc9-groupe]').getAttribute('data-vc9-groupe'), Number(l.getAttribute('data-vc9-li'))); }, 'drop');
      on('[data-vc9-photo]', (b) => { const i = Number(b.getAttribute('data-vc9-photo')); choisie = choisie === i ? null : i; rendre(); });
      on('[data-vc9-g]', (b) => { const a = b.getAttribute('data-vc9-g'), c = b.getAttribute('data-c'), P = pourRegles(), x = choisie;
        const g0 = groupes.find((g) => g.cle === c);
        if (a === 'ok') groupes = R.confirmerGroupe(groupes, c, P); else if (a === 'fusion') groupes = R.fusionnerAvecPrecedent(groupes, c, P); else if (a === 'ici') groupes = R.deplacerPhoto(groupes, x, c, P); else if (a === 'nouveau') groupes = R.deplacerPhoto(groupes, x, '+', P); else if (a === 'retirer') groupes = R.retirerPhoto(groupes, x, P); else if (a === 'couv') groupes = R.choisirPrincipale(groupes, c, x, P);
        else if (a === 'couper') { groupes = groupes.map((g) => (g === g0 ? Object.assign({}, g, { photos: pidsIdx(g) }) : g)); groupes = R.couperA(groupes, c, x, P); }
        choisie = null; ranger(); rendre(); });
      on('[data-vc9-valider]', () => { if (!R.peutValider(groupes).ok) return; etape = 'fiches'; choisie = null; ranger(true); rendre(); });
      on('[data-vc9-oublier]', () => { oublier = true; rendre(); }); on('[data-vc9-oublier-non]', () => { oublier = false; rendre(); }); on('[data-vc9-oublier-oui]', () => dem({ action: 'vracOublier', confirme: true }, (r) => { oublier = false; if (r && r.ok) { etat = undefined; dit = null; vig = {}; } else dit = { t: T(r && r.code === 'en-cours' ? 'vc9_cours_oublier' : 'vc9_ko'), fort: true }; rendre(); }));
      on('[data-vc9-art]', (b) => { ici = b.getAttribute('data-vc9-art'); form.fermer(); vuManque = true; rendre(); });
      const prendreEtat = (b) => { const ou = b.closest('[data-et9]').getAttribute('data-et9'); if (b.hasAttribute('data-et9-m')) choisirEtat(ou, Object.assign({}, etatIA(ou === 'article' ? art(ici) : null), { mode: b.getAttribute('data-et9-m') })); else if (b.hasAttribute('data-et9-e')) choisirEtat(ou, { mode: 'toujours', etat: R.ETATS_CHOISIS[Number(b.getAttribute('data-et9-e'))] }); };
      on('[data-et9-m]', prendreEtat);
      on('[data-et9-e]', prendreEtat);
      on('.et9 [role="radiogroup"]', (z, e) => { const p = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!p) return; e.preventDefault(); const l = [...z.children], i = l.findIndex((x) => x.getAttribute('aria-checked') === 'true'); prendreEtat(l[(i + p + l.length) % l.length]); }, 'keydown');
      on('[data-et9-ouvrir]', () => choisirEtat('article', etatIA(null))); on('[data-et9-comme]', () => { const f = art(ici); delete f.etatIA; suivreEtat(f); ranger(); rendre(); });
      on('[data-et9-garder]', () => { const v = etatIA(null); etatGarde = 'cours'; rendre(); dem({ action: 'vracEtatIa', etatIA: v }, (r) => { etatGarde = r && r.ok ? 'ok' : 'ko'; if (r && r.ok) etatDef = v; rendre(); }); });
      on('[data-et9-ecrire]', (b) => trancherDefaut(b.getAttribute('data-et9-ecrire'), 'garde')); on('[data-et9-ignorer]', (b) => trancherDefaut(b.getAttribute('data-et9-ignorer'), 'retire'));
      on('[data-vc18-refaire]', (b) => refaireTexte(ici, b.getAttribute('data-vc18-refaire')));
      on('[data-vc9-ia-tout]', iaTout); on('[data-vc9-ia-stop]', (b) => { if (iaTous) iaTous.stop = true; b.disabled = true; });
      on('[data-vc9-ia]', () => { const id = ici, f = art(id); f.ia = 'cours'; dit = null; rendre(); remplir(id, (code, r) => { if (f.ia === 'cours') f.ia = ''; direIa(code, r); rendre(); }); });
      lierPied(Z);
      const g = groupes.find((x) => idDe(x) === ici); if (g && etape === 'fiches') { const f = art(ici), c = champs[cleChamps(f)] || {}; const P = pourRegles(), de = (id) => photos.findIndex((p) => p.id === id);
        form.lier(E, f, { photos: pids(g).map((id) => ({ id })), champs: c.champs || null, surOrdre: (l) => { groupes = groupes.map((x) => (x === g ? Object.assign({}, x, { photos: l.map(de), principale: de(l[0]) }) : x)); ranger(); rendre(); }, surRetirer: (id) => { groupes = R.retirerPhoto(groupes, de(id), P); ranger(); rendre(); } }); }
    }
    // (26 déc.) UN article prérempli depuis une annonce gardée (Cloud) : ses photos entrent par le même chemin que les siennes, dans UN seul
    //    article (jamais regroupées au hasard), sa fiche à côté. Rien ne part : « Publier » reste SON toucher.
    function preremplir(fiche, photo, fin) {
      charger(); const attendre = (n) => { if (etat === 'ok') { suite(); return; } if (n > 40 || (etat && etat !== 'ok')) { fin(false); return; } setTimeout(() => attendre(n + 1), 150); };
      const suite = async () => {
        if (lecture || (depot && depot.etat === 'cours')) { fin(false); return; }
        const files = []; for (let i = 0; i < fiche.nPhotos; i++) { const u = await photo(i); if (!u) continue; try { files.push(new File([await (await fetch(u)).blob()], 'photo' + i + '.jpg', { type: 'image/jpeg' })); } catch (_) {} }
        if (!files.length) { fin(false); return; }
        const de = photos.length, avant = groupes.slice(); await ajouter(files); const neufs = photos.map((_, i) => i).filter((i) => i >= de); if (!neufs.length) { fin(false); return; }
        const c = 'g' + alea(), aid = 'vx' + alea(); groupesAid[c] = aid; groupes = avant.concat([{ cle: c, aid, photos: neufs, principale: neufs[0], raisons: [], doute: false, ok: true }]);
        fiches[aid] = Object.assign({}, VIDE, { choixVinted: { attributs: {} } }, fiche.champs, { verifier: ['taille', 'etat'].filter((k) => fiche.champs[k]) }); ici = aid; etape = 'fiches'; vuManque = true; dit = null; chargerChamps(fiches[aid], false); ranger(true); fin(true);
      };
      attendre(0);
    }
    return { html, lier, preremplir, occupe: () => !!(lecture || envoi || iaTous) };
  }
  globalThis.VRM_VRAC = Object.freeze({ creer });
})();
