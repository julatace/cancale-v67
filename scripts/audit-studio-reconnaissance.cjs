// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA RECONNAISSANCE DES PHOTOS D'UN ARTICLE DU STUDIO (11 déc. 2026, lot studio-photo-11dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc., définitif) : « Une photo porte le filigrane VRM : c'est cet article, à 100 %. Une annonce dont aucune
// photo ne porte le filigrane : c'est un NOUVEL article, qui reçoit un nouveau N° attribué par VRM. » Aucun état « doute »
// ni « à trancher ». Garde-fous de CLAUDE.md §5 au-dessus : un N° déjà porté par une identité prouvée est GARDÉ ; un N°
// n'est jamais réattribué ; `prochainLibre` part du plus haut.
//
// EXÉCUTE les vraies règles (src/atelier/reconnaissance.js, src/enAttente.js, `prochainLibre` extrait de src/App.jsx) :
//   R1  registre : 50 dossiers IDENTIQUES (même titre, même photo) ⇒ 50 identifiants, aucun confondu ; doublon, pas
//       filigrané, retiré ⇒ hors registre ;
//   R2  50 annonces identiques, chacune une photo filigranée de SON dossier ⇒ chacune SON N° (50/50, 0 faux) ;
//   R3  toutes les photos d'une annonce sont l'article de la 1re photo filigranée ; une photo d'un AUTRE dossier est dite
//       « autre-article » ; aucune photo filigranée ⇒ aucun article ;
//   R4  sans filigrane NI identité ⇒ N° NEUF, du plus haut (`prochainLibre`), jamais un trou, jamais un ancien N° ;
//   R5  sans filigrane mais DÉJÀ numérotée par identité ⇒ GARDE son N° (même si une photo filigranée dit autre chose) ;
//   R6  pas encore lue alors qu'un dossier filigrané l'attend (≤ 72 h) ⇒ « lire » (aucun N°, aucune question) ; lue en
//       entier sans filigrane, ou plus de 72 h ⇒ N° neuf ;
//   R7  decisionEnAttente ne rend JAMAIS « attendre » ni de candidates (plus de « C'est celle-ci ? ») ; la marque l'emporte
//       sur une référence ; le N° du dossier déjà porté par une AUTRE annonce présente ⇒ rien (§5 doublon) ;
//   R8  la photo exacte DANS son article : octets, sinon empreinte ≤ seuil ; jamais une photo d'un autre article ;
//   R9  câblage : l'écran de numérotation passe `lire` et saute l'annonce à lire ; aucun texte « C'est celle-ci » visible
//       dans le studio.
//   R10 identité à la publication (11 déc.) : « Publier » depuis un dossier relie l'identifiant que le site rend AU N° du
//       dossier, au moment de la création — Vinted : `lierNumeroFiche(draftId, numero, uid, ficheId)` appelé après
//       `idDeBrouillon`, lu par la numérotation (`reservesNum.parItem[item]`) AVANT la reconnaissance par filigrane ;
//       Leboncoin / Vestiaire : tâche « faite » ⇒ `relierLbcFiche` / `relierVcFiche` ; eBay : SKU `VRM-{n°}`.
//   R11 trace (11 déc.) : une photo qui porte un DÉBUT de code de CE vendeur (synchro ≥ SEUIL_TRACE_V2) sans se lire ⇒
//       jamais « sans filigrane », relue, jamais un N° neuf (aucune limite de temps).
// `--prouve` : chaque règle réaffaiblie (mutation) DOIT rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = [
  { nom: 'identite-perdue', fichier: 'src/atelier/reconnaissance.js', de: "if (str(numeroIdentite)) return { numero: str(numeroIdentite), source: 'identite' };", vers: '' },
  { nom: 'neuf-casse', fichier: 'src/atelier/reconnaissance.js', de: "return n == null || !str(n) ? { numero: null, source: 'lire' } : { numero: str(n), source: 'neuf' };", vers: "return { numero: null, source: 'lire' };" },
  { nom: 'vote', fichier: 'src/atelier/reconnaissance.js', de: "const premiere = lues.find((x) => x.statut === 'filigrane');", vers: "const premiere = lues.filter((x) => x.statut === 'filigrane').pop();" },
  { nom: 'doublon-garde', fichier: 'src/atelier/reconnaissance.js', de: 'for (const id of doubles) par.delete(id);', vers: '' },
  { nom: 'photo-sans-seuil', fichier: 'src/atelier/reconnaissance.js', de: 'if (d != null && d <= seuil && (!best || d < best.d)) best', vers: 'if (d != null && (!best || d < best.d)) best' },
  { nom: 'question', fichier: 'src/enAttente.js', de: "  if (lire) return { action: 'lire' };\n  return { action: 'aucune' };", vers: "  if (lire) return { action: 'lire' };\n  if (candidats.length) return { action: 'attendre', candidats };\n  return { action: 'aucune' };" },
  { nom: 'lire-sans-fin', fichier: 'src/enAttente.js', de: 'if (t == null || maintenant - t > LECTURE_MAX_MS) return false;', vers: 'if (t == null) return false;' },
  { nom: 'reference-gagne', fichier: 'src/enAttente.js', de: "const parMarqueLue = trouves.find((t) => t.par === 'marque');", vers: 'const parMarqueLue = null;' },
  { nom: 'publication-sans-lien', fichier: 'vinted-sync-extension/background.js', de: 'const lien = await lierNumeroFiche(draftId, numero, uid, ficheId);', vers: "const lien = { ok: false, raison: '' };" },
  { nom: 'reserve-apres-filigrane', fichier: 'src/ecrans/Comptabilite.jsx', de: 'const r = reservesNum.parItem[String(it.id)];', vers: 'const r = null;' },
  { nom: 'lbc-pas-relie', fichier: 'src/atelier/Publier.jsx', de: "m[fn](M, fiche, String(t.id), cle, 'publication');", vers: '' },
  { nom: 'trace-oubliee', fichier: 'src/enAttente.js', de: "  if (lecture === 'trace') return true;", vers: '' },
  { nom: 'trace-sans', fichier: 'src/enAttente/marquesLues.js', de: 'for (const id of traces) out.delete(id);', vers: '' },
  { nom: 'trace-seuil', fichier: 'src/enAttente/filigraneCle.js', de: "export const traceMarque = (r) => !!r && r.etat !== 'lu' && Number(r.sync) >= SEUIL_TRACE_V2;", vers: 'export const traceMarque = () => false;' },
  { nom: 'doublon-n', fichier: 'src/enAttente.js', de: 'if (parMarqueLue) return porteAilleurs(cle(parMarqueLue.fiche.numero)) ? { conflit: true, porte: true } :', vers: 'if (parMarqueLue) return false ? null :' },
];

async function charger(racine, mut) {
  const tmp = [];
  const imp = async (rel) => {
    let f = path.join(racine, rel);
    if (mut && mut.fichier === rel) {
      const s = fs.readFileSync(f, 'utf8');
      if (!s.includes(mut.de)) throw new Error('ancre introuvable : ' + mut.nom);
      const g = path.join(path.dirname(f), `.mut-${process.pid}-${path.basename(f)}`);
      fs.writeFileSync(g, s.replace(mut.de, mut.vers)); tmp.push(g); f = g;
    }
    return import(pathToFileURL(f).href + '?v=' + Math.random());
  };
  try {
    const R = await imp('src/atelier/reconnaissance.js');
    const E = await imp('src/enAttente.js');
    const ML = await imp('src/enAttente/marquesLues.js');
    const FC = await imp('src/enAttente/filigraneCle.js');
    const texte = (rel) => { const s = fs.readFileSync(path.join(racine, rel), 'utf8'); return mut && mut.fichier === rel ? (s.includes(mut.de) ? s.replace(mut.de, mut.vers) : (() => { throw new Error('ancre introuvable : ' + mut.nom); })()) : s; };
    const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
    const i = app.indexOf('const prochainLibre = (');
    const corps = app.slice(i, app.indexOf('\n};', i) + 3);
    const prochainLibre = new Function(corps + '\nreturn prochainLibre;')();
    return { R, E, ML, FC, texte, prochainLibre };
  } finally { for (const g of tmp) try { fs.unlinkSync(g); } catch (_) {} }
}

async function verifier(racine, mut) {
  const { R, E, ML, FC, texte, prochainLibre } = await charger(racine, mut);
  const res = [];
  const dit = (ok, nom, det) => res.push({ ok: !!ok, nom, det });
  const cle = (n) => String(n == null ? '' : n).trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
  const t0 = Date.parse('2026-12-11T10:00:00Z');
  const EMP = 'a'.repeat(96);
  // 50 dossiers identiques (même titre, même empreinte), identifiants distincts.
  const fiches = {};
  for (let i = 0; i < 50; i++) fiches['d' + i] = { id: 'd' + i, numero: String(600 + i), origine: 'en-attente', titre: 'Nike Dunk Low Panda 42', marque: 'Nike', creeAt: new Date(t0).toISOString(), empreintes: [EMP], marquees: true, marqueId: 1000 + i * 37, registre: [{ id: 'p' + i + 'a', octets: (i.toString(16).padStart(2, '0')).repeat(32), empreinte: EMP }] };
  const reg = R.registreDe({ ...fiches, nm: { id: 'nm', numero: '700', marquees: false, marqueId: 5 }, rt: { id: 'rt', numero: '701', marquees: true, marqueId: 6, retireeAt: 'x' } });
  const regD = R.registreDe({ a: { id: 'a', numero: '1', marquees: true, marqueId: 9 }, b: { id: 'b', numero: '2', marquees: true, marqueId: 9 } });
  dit(reg.size === 50 && !reg.has(5) && !reg.has(6) && regD.size === 0, 'R1 registre : 50 dossiers identiques ⇒ 50 identifiants ; pas filigrané, retiré, identifiant en double ⇒ hors registre', { taille: reg.size, doublon: regD.size });

  // R2 : 50 annonces identiques, une photo filigranée chacune.
  let justes = 0, faux = 0;
  for (let i = 0; i < 50; i++) {
    const r = R.reconnaitreAnnonce({ photos: [{ cle: 'c', code: 'k' + (1000 + i * 37) }, { cle: 'x', code: '' }], registre: reg });
    if (r.article && r.article.numero === String(600 + i)) justes++; else if (r.article) faux++;
  }
  dit(justes === 50 && faux === 0, 'R2 50 annonces identiques, une photo filigranée de SON dossier chacune ⇒ 50/50 SON N°, 0 faux', { justes, faux });

  // R3 : l'article de l'annonce, photo par photo.
  const a3 = R.reconnaitreAnnonce({ photos: [{ cle: '1', code: '' }, { cle: '2', code: 'k1037' }, { cle: '3', code: undefined }, { cle: '4', code: 'k1074' }, { cle: '5', code: null }], registre: reg });
  const st = a3.photos.map((p) => p.statut).join(',');
  const a3b = R.reconnaitreAnnonce({ photos: [{ code: '' }, { code: 'k999999' }], registre: reg });
  dit(a3.article && a3.article.numero === '601' && st === 'annonce,filigrane,annonce,autre-article,annonce' && !a3b.article && a3b.photos[1].raison === 'hors-registre',
    'R3 toutes les photos sont l\'article de la 1re photo filigranée ; une photo d\'un autre dossier est dite ; sans filigrane connu ⇒ aucun article', { st, num: a3.article && a3.article.numero, b: a3b.photos.map((p) => p.raison).join(',') });

  // R4 : sans filigrane ni identité ⇒ N° neuf, du plus haut.
  const pris = new Set(['3', '12', '7', '640']), prisCles = new Set();
  const neufs = [];
  for (let i = 0; i < 5; i++) { const reco = R.reconnaitreAnnonce({ photos: [{ code: '' }, { code: '' }], registre: reg }); neufs.push(R.numeroDeLAnnonce({ reco, prochain: () => prochainLibre(pris, prisCles, '') })); }
  dit(neufs.map((n) => n.source + ':' + n.numero).join(',') === 'neuf:641,neuf:642,neuf:643,neuf:644,neuf:645',
    'R4 sans filigrane NI identité ⇒ N° NEUF du plus haut (641…645), jamais un trou (1, 2, 4…) ni un ancien N°', neufs);

  // R5 : déjà numérotée par identité ⇒ garde son N°.
  const g1 = R.numeroDeLAnnonce({ numeroIdentite: '230', reco: R.reconnaitreAnnonce({ photos: [{ code: '' }], registre: reg }), prochain: () => '999' });
  const g2 = R.numeroDeLAnnonce({ numeroIdentite: 'B230', reco: R.reconnaitreAnnonce({ photos: [{ code: 'k1000' }], registre: reg }), prochain: () => '999' });
  const g3 = R.numeroDeLAnnonce({ reco: R.reconnaitreAnnonce({ photos: [{ code: 'k1000' }], registre: reg }), prochain: () => '999' });
  dit(g1.numero === '230' && g1.source === 'identite' && g2.numero === 'B230' && g3.numero === '600' && g3.source === 'filigrane',
    'R5 sans filigrane mais déjà numérotée par identité ⇒ GARDE son N° (230, B230) ; filigrane seul ⇒ le N° du dossier', { g1, g2, g3 });

  // R6 : attendre la lecture, borné.
  const ouv = E.fichesOuvertes(fiches);
  const cible = { creeMs: t0 + 3600e3, uid: '' };
  const l1 = E.attendLecture({ cible, ouvertes: ouv, maintenant: t0 + 5 * 3600e3 });
  const l2 = E.attendLecture({ cible, ouvertes: ouv, lecture: 'sans', maintenant: t0 + 5 * 3600e3 });
  const l3 = E.attendLecture({ cible, ouvertes: ouv, maintenant: t0 + 80 * 3600e3 });
  const l4 = E.attendLecture({ cible, ouvertes: ouv.map((f) => ({ ...f, marquees: false })), maintenant: t0 + 5 * 3600e3 });
  const n6 = R.numeroDeLAnnonce({ lire: l1, prochain: () => '999' });
  dit(l1 === true && l2 === false && l3 === false && l4 === false && n6.source === 'lire' && n6.numero === null,
    'R6 pas encore lue, dossier filigrané ouvert ⇒ « lire » (aucun N°) ; lue sans filigrane, > 72 h, aucun dossier filigrané ⇒ N° neuf', { l1, l2, l3, l4, n6 });

  // R7 : aucune question ; la marque gagne ; doublon de N°.
  let questions = 0, relies = 0;
  for (let i = 0; i < 50; i++) {
    const idn = E.identiteEnAttente({ itemId: String(7000000 + i), lecture: { etat: 'rien' }, codePhoto: '', ouvertes: ouv, cle });
    const cand = E.candidatsEnAttente({ cible: { creeMs: t0 + 60e3, uid: '', marqueArticle: 'Nike', empreintes: [EMP] }, ouvertes: ouv });
    const d = E.decisionEnAttente({ identite: idn, candidats: cand, ouvertes: ouv, cle });
    if (d.action === 'attendre' || d.candidats) questions++; if (d.action === 'relier') relies++;
  }
  const ref = E.identiteEnAttente({ itemId: '1', lecture: { etat: 'lu', cle: '605' }, codePhoto: 'k' + (1000 + 9 * 37), ouvertes: ouv, cle });
  const dbl = E.identiteEnAttente({ itemId: '1', codePhoto: 'k1000', ouvertes: ouv, cle, porteAilleurs: (k) => k === '600' });
  const dd = E.decisionEnAttente({ identite: dbl, ouvertes: ouv, cle });
  dit(questions === 0 && relies === 0 && ref && ref.numero === '609' && ref.par === 'marque' && dd.action === 'aucune' && dd.conflit,
    'R7 aucune question ni candidate (50 identiques) ; la marque l\'emporte sur la référence ; N° du dossier déjà présent ailleurs ⇒ rien', { questions, relies, ref: ref && ref.numero, dd });

  // R8 : la photo exacte dans SON article.
  const art = reg.get(1000);
  const dist = (a, b) => { let d = 0; for (let i = 0; i < 96; i++) if (a[i] !== b[i]) d++; return d; };
  const p1 = R.photoDansArticle({ octets: '00'.repeat(32), article: art, distance: dist });
  const p2 = R.photoDansArticle({ empreinte: 'b' + EMP.slice(1), article: art, distance: dist });
  const p3 = R.photoDansArticle({ empreinte: 'b'.repeat(40) + EMP.slice(40), article: art, distance: dist });
  const p4 = R.photoDansArticle({ octets: '01'.repeat(32), article: art, distance: dist });
  dit(p1 && p1.par === 'octets' && p1.id === 'p0a' && p2 && p2.par === 'empreinte' && p3 === null && p4 === null,
    'R8 la photo exacte : octets, sinon empreinte ≤ seuil ; loin ⇒ rien ; les octets d\'une photo d\'un AUTRE article ne désignent rien ici', { p1, p2, p3, p4 });

  // R9 : câblage (lu dans la source).
  const comp = fs.readFileSync(path.join(racine, 'src/ecrans/Comptabilite.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const studio = ['src/atelier/Studio.jsx', 'src/atelier/Atelier.jsx'].map((f) => fs.readFileSync(path.join(racine, f), 'utf8')).join('\n');
  const frAt = fs.readFileSync(path.join(racine, 'src/i18n/langues/fr/atelierVente.js'), 'utf8');
  const cable = /decisionEnAttente\(\{[^}]*\blire\b[^}]*\}\)/.test(comp) && /eaDec\.action === 'lire'\) continue/.test(comp) && !/celle-ci|tranche/i.test(studio) && !/celle-ci \?|c'est toi qui tranches/i.test(frAt);
  dit(cable, 'R9 l\'écran de numérotation passe `lire` et saute l\'annonce à lire ; aucun « C\'est celle-ci ? » dans le studio', null);

  // R10 : l'identité à la publication (lue dans la source, commentaires retirés).
  const sansCom = (x) => x.replace(/\/\/[^\n]*/g, '');
  const bg = sansCom(texte('vinted-sync-extension/background.js'));
  const lier = (bg.match(/async function lierNumeroFiche\(draftId, numero, uid, ficheId\)[\s\S]*?\n}\n/) || [''])[0];
  const iLie = bg.indexOf('await lierNumeroFiche(draftId, numero, uid, ficheId)');
  const iId = iLie > 0 ? bg.lastIndexOf('const draftId = idDeBrouillon(rb.json);', iLie) : -1;
  const vinted = /r\.items\[String\(draftId\)\] = \{ numero: String\(numero\)[^}]*fiche: String\(ficheId\)/.test(lier) && iId > 0 && iLie > iId && iLie - iId < 3000;
  const compT = sansCom(texte('src/ecrans/Comptabilite.jsx'));
  const iRes = compT.search(/const r = reservesNum\.parItem\[String\(it\.id\)\]/), iDec = compT.indexOf('eaDec = decisionAnnonceEA(it,');
  const ordre = iRes > 0 && iDec > iRes;
  const pub = sansCom(texte('src/atelier/Publier.jsx'));
  const autres = /t\.etat !== 'fait'/.test(pub) && /m\[fn\]\(M, fiche, String\(t\.id\), cle, 'publication'\)/.test(pub) && /relierLbcFiche/.test(pub) && /relierVcFiche/.test(pub);
  const ebay = /const skuDe = \(numero\) => \{[^}]*'VRM-' \+ c/.test(fs.readFileSync(path.join(racine, 'api/ebay.js'), 'utf8'));
  dit(vinted && ordre && autres && ebay, 'R10 identité à la publication : l\'identifiant rendu par le site est relié au N° du dossier à la création (Vinted, Leboncoin, Vestiaire, SKU eBay) et lu AVANT le filigrane', { vinted, ordre, autres, ebay });

  // R11 : une trace de SA marque ⇒ relire, jamais « sans », jamais un N° neuf.
  const tr1 = E.attendLecture({ cible: { creeMs: t0 }, ouvertes: [], lecture: 'trace', maintenant: t0 + 900 * 3600e3 });
  const sm = ML.annoncesSansMarqueDe([{ id: 'photo_marque_12', s: { 111111: 1, 222222: 1 }, t: { 111111: 1 } }, { id: 'photo_marque_13', s: {}, t: { 333333: 1 } }]);
  const lect = (id) => (sm.traces.has(id) ? 'trace' : sm.has(id) ? 'sans' : undefined);
  const n11 = R.numeroDeLAnnonce({ lire: E.attendLecture({ cible: { creeMs: t0 }, ouvertes: [], lecture: lect('111111'), maintenant: t0 + 900 * 3600e3 }), prochain: () => '999' });
  const S = FC.SEUIL_TRACE_V2;
  const tm = [FC.traceMarque({ etat: 'rien', sync: S + 0.1 }), FC.traceMarque({ etat: 'rien', sync: S - 0.1 }), FC.traceMarque({ etat: 'lu', sync: 20 }), FC.traceMarque(null)];
  dit(tr1 === true && !sm.has('111111') && sm.has('222222') && sm.traces.has('333333') && lect('111111') === 'trace' && n11.source === 'lire' && n11.numero === null
    && tm.join() === 'true,false,false,false' && S > 0,
  'R11 une trace de SA marque (synchro ≥ seuil, code pas lu) ⇒ jamais « sans filigrane », relue, jamais un N° neuf', { tr1, sm: [...sm], tr: [...sm.traces], n11, tm, S });
  return res;
}

(async () => {
  const res = await verifier(RACINE, null);
  let rouges = 0;
  for (const r of res) { console.log((r.ok ? '✅ ' : '❌ ') + r.nom + (r.ok ? '' : ' — ' + JSON.stringify(r.det))); if (!r.ok) rouges++; }
  if (PROUVE) {
    let attrapees = 0;
    for (const m of MUTATIONS) {
      let rouge = false, err = '';
      try { const rm = await verifier(RACINE, m); rouge = rm.some((x) => !x.ok); } catch (e) { err = String(e.message || e); }
      if (err) { console.log('❌ mutation ' + m.nom + ' : ' + err); rouges++; continue; }
      console.log((rouge ? '✅ mutation attrapée : ' : '❌ mutation PAS attrapée : ') + m.nom);
      if (rouge) attrapees++; else rouges++;
    }
    console.log(`${attrapees}/${MUTATIONS.length} mutations attrapées`);
  }
  console.log(rouges ? `${rouges} rouge(s)` : 'audit-studio-reconnaissance : tout est vert');
  process.exit(rouges ? 1 : 0);
})();
