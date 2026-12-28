// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE CLIC DE L'APP » (28 déc., lot v18-clics-app)
//
//  Julien, 28 déc. : « tu dois tester chaque bouton, chaque truc ». L'extension a eu son banc (`extension-chaque-clic.cjs`,
//  363 clics perdus trouvés) ; ici, l'APP : le vrai build (`BANC_DIST`), un vendeur INVENTÉ (`_base-volume.cjs`, jamais une
//  donnée réelle), toute la base et toute l'API servies par le banc (aucune requête ne sort : `_garde-reseau.cjs`), mode SOMBRE,
//  390 tactile (vrai doigt) et 1512 souris (vraie souris). Chaque écran (`?tab=` de chaque écran monté), chaque feuille qu'il
//  ouvre (un niveau), le Menu, la barre latérale et le disque « + ».
//
//  Pour chaque contrôle visible (les outils de page du robot `chaque-bouton.cjs` : recensement, cible, effet) :
//   · CIBLE    le point touché appartient au contrôle (`elementFromPoint`) — jamais couvert par une autre couche ;
//   · TAILLE   ≥ 44 px au doigt (390) ;
//   · GRISÉ    un contrôle désactivé dit pourquoi (title, aria-describedby, phrase voisine) ; il n'est pas touché ;
//   · A        un clic : il se passe QUELQUE CHOSE (navigation, feuille, état, focus, requête, message, sortie) ;
//   · B        PENDANT UN RAFRAÎCHISSEMENT : appuyer, faire relire les données (ce que font l'extension, le retour sur l'onglet,
//              la relecture du nuage : `vrm:ext`, `focus`, `visibilitychange`, `vrm:save` distant), attendre que l'écran se soit
//              redessiné, relâcher. Si le nœud appuyé a été REMPLACÉ ou déplacé pendant l'appui, le navigateur ne fait aucun clic :
//              le clic doit être rattrapé (`vrm:clic-rattrape`, src/clicsSurs.js) ou l'effet de A doit être là — sinon PERDU ;
//   · C        DOUBLE CLIC : une écriture, une sortie (fenêtre, impression, copie, téléchargement) ne part pas deux fois ; une
//              feuille ouverte par le premier clic n'est pas refermée par le second, et le second ne touche pas ce qui vient
//              d'apparaître sous le doigt (le « Oui » d'une confirmation) ;
//   · ERREUR   aucune erreur de page ni de console pendant ces gestes.
//  Un geste qui engage (supprimer, envoyer, payer, publier, se déconnecter…) : la confirmation qu'il ouvre est REFERMÉE (jamais
//  acceptée) ; s'il écrit vers l'extérieur sans aucune confirmation, c'est rapporté (`sans-confirmation`).
//
//  Usage : node scripts/bancs/app-chaque-clic.cjs
//   VUES=tel-sombre,ordi-sombre (défaut)  ECRANS=journee,annonces (défaut : tous)  SEUL=<regex libellé/clé>  PROFONDEUR=1
//   MAX_SEMBLABLES=2  DUREE_MAX=<s par vue>  SORTIE=<dossier : JSON + tableau .md + captures JPEG>  BANC_DIST=<dist d'avant>
//   MUTATION=double   la garde du double clic éteinte dans la page (`__vrmSansGardeDouble`) ⇒ C doit rougir ;
//   MUTATION=rattrape le rattrapage du clic perdu éteint (`__vrmSansRattrapage`) ⇒ B doit rougir.
//  Sortie ≠ 0 s'il reste un défaut. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const { DANS_LA_PAGE, cleTexte, RACINES_TOUTES } = require('./chaque-bouton.cjs');

const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'app-chaque-clic');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
// Les écrans montés (`tab===` de src/App.jsx) en plus des racines du robot ; un même écran atteint deux fois n'est joué qu'une.
const EN_PLUS = ['inventory', 'sales', 'ebay', 'leboncoin', 'connexions', 'messites', 'premierspas', 'administration', 'serveur', 'adistance', 'ia', 'etiquetage', 'comptabilite', 'cat_bord', 'cat_msg', 'ebay_annonces', 'vinted_annonces', 'plat_ebay'];
const RACINES = process.env.ECRANS ? String(process.env.ECRANS).split(',').map((x) => x.trim()).filter(Boolean) : [...new Set([...RACINES_TOUTES, ...EN_PLUS])];
const SEUL = process.env.SEUL ? new RegExp(process.env.SEUL, 'i') : null;
const PROFONDEUR = Number(process.env.PROFONDEUR == null ? 1 : process.env.PROFONDEUR);
const MAX_SEMBLABLES = Number(process.env.MAX_SEMBLABLES || 2);
const DUREE_MAX = Number(process.env.DUREE_MAX || 3 * 3600) * 1000;
const MUTATION = process.env.MUTATION || '';
if (MUTATION && !/^(double|rattrape)$/.test(MUTATION)) { console.error('MUTATION inconnue (double | rattrape)'); process.exit(2); }

// Ce qu'une donnée relue fait dans l'app, sans geste du vendeur : l'extension signale, l'onglet revient, le nuage est relu.
const RAFRAICHIR = () => {
  const quoi = ['ventes', 'annonces', 'achats', 'messages', 'favoris', 'colis', 'ebay', 'leboncoin', 'vestiaire', 'compta', 'offres'];
  for (const q of quoi) { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: q, source: 'banc' } })); } catch (_) {} }
  try { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); } catch (_) {}
  const cles = []; try { for (let i = 0; i < localStorage.length && cles.length < 80; i++) { const k = localStorage.key(i); if (/^(vinted_|vrm_|harvest_|lbc_|ebay_|vc_)/.test(k)) cles.push(k); } } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('vrm:nuage-relu', { detail: { cles } })); } catch (_) {}
  for (const k of cles) { try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k, distant: true } })); } catch (_) {} }
};

// Ce qui tourne dans la page en plus des outils du robot : l'appui (qui est sous le doigt), les rattrapages et doubles arrêtés.
const DANS_LA_PAGE_CLIC = (mut) => {
  if (mut === 'double') window.__vrmSansGardeDouble = true;
  if (mut === 'rattrape') window.__vrmSansRattrapage = true;
  const Q = 'button,a[href],[role=button],[role=tab],[role=switch],[role=menuitem],[role=menuitemradio],[role=option],[role=link],[role=checkbox],[role=radio],input,select,textarea,summary,[onclick]';
  const M = (window.__clic = { rattrapes: 0, doubles: 0, appui: null });
  window.addEventListener('vrm:clic-rattrape', () => { M.rattrapes++; });
  window.addEventListener('vrm:double-arrete', () => { M.doubles++; });
  M.poser = (x, y) => { const t = document.elementFromPoint(x, y); const el = (t && t.closest && t.closest(Q)) || t; M.appui = { el, x, y }; return !!el; };
  M.tenu = () => { const a = M.appui; if (!a || !a.el) return { connecte: false, sous: false }; const t = document.elementFromPoint(a.x, a.y); return { connecte: a.el.isConnected, sous: !!t && (t === a.el || a.el.contains(t)) }; };
};

const LECTURE = /^(GET|HEAD)$/;
const ENGAGE = /supprim|effac|envo[iy]|accept|refus|pa[iy]e[rz]?\b|payer|publi|retir|vider|r[ée]initialis|d[ée]connect|r[ée]sili|annuler l.abonnement|fusionner|d[ée]finitiv/i;
const TOGGLE = (o, e) => /^(switch|checkbox|radio|tab|option|menuitemradio)$/.test(o.role) || /^(checkbox|radio)$/.test(o.type) || o.tag === 'SUMMARY' || (e && e.attrs && (e.attrs['aria-pressed'] != null || e.attrs['aria-expanded'] != null || e.attrs['aria-checked'] != null));
const REPETE = (o) => /^(INPUT|SELECT|TEXTAREA)$/.test(o.tag) || /vrm-cp-t|data-repete|stepper|pas-plus|pas-moins/i.test(o.fam + ' ' + o.sig) || /^[+−\-]$/.test(o.lib.trim());
// Les effets FORTS (ce que B doit retrouver tel quel) et faibles (une retouche de l'écran, que le rafraîchissement fait aussi).
const FORT = /^(navigation|feuille|fermeture|onglet|dialogue|fichier|telechargement|ouvrir|imprimer|copier|partager|lien|lien-local|attr|focus)$/;

function genreDe(avant, apres, ext, attrs0, attrs1, o) {
  if (!apres) return ['navigation', 'page rechargée'];
  if (ext.dialogues.length) return ['dialogue', ext.dialogues[0]];
  const kA = cleTexte(avant.cle), kB = cleTexte(apres.cle);
  if (apres.cle.ecran !== avant.cle.ecran) return ['navigation', '→ ' + apres.cle.ecran];
  if (apres.cle.n > avant.cle.n || (apres.cle.couches.join('›') !== avant.cle.couches.join('›') && apres.cle.n >= avant.cle.n && apres.cle.n > 0)) return ['feuille', '« ' + apres.cle.couches[apres.cle.couches.length - 1] + ' »'];
  if (apres.cle.n < avant.cle.n) return ['fermeture', 'feuille fermée'];
  if (kA !== kB) return ['onglet', kB.slice(0, 80)];
  const ev = apres.evts.find((v) => /^(ouvrir|imprimer|copier|partager|lien|lien-local|telechargement)$/.test(v.type));
  if (ev) return [ev.type, ev.d];
  if (ext.fichiers) return ['fichier', 'choix d’un fichier'];
  if (ext.telech) return ['telechargement', 'téléchargement'];
  const ch = attrs0 && attrs1 ? Object.keys(attrs1).filter((a) => String(attrs1[a]) !== String(attrs0[a]) && !(a === 'value' && !/^(checkbox|radio|range)$/.test(o.type))) : [];
  if (ch.length) return ['attr', ch.join(',')];
  if (apres.champ && (apres.champ !== avant.champ || apres.cible) && !/^(checkbox|radio)$/.test(o.type) && o.role !== 'switch') return ['focus', apres.champ];
  if (apres.toasts !== avant.toasts && apres.toasts) return ['toast', apres.toasts.slice(0, 60)];
  if (apres.mut) return ['ecran', apres.detail.join(' ; ')];
  if (ext.ecritures || ext.requetes) return ['requete', ext.ecritures + ' écriture(s), ' + ext.requetes + ' requête(s)'];
  if (apres.defile !== avant.defile) return ['defile', ''];
  if (['aria-checked', 'aria-selected', 'aria-pressed', 'aria-current'].some((a) => /^(true|page)$/.test(String(attrs0 && attrs0[a])))) return ['choisi', 'déjà choisi'];
  return ['', ''];
}
const sorties = (apres) => (apres ? apres.evts.filter((v) => /^(ouvrir|imprimer|copier|partager|lien|lien-local|telechargement)$/.test(v.type)).length : 0);

async function parcourir(nav, relancer, ICI, vue, R) {
  const tactile = /^tel/.test(vue);
  const base = B.fabriquer({ volumeReel: true, annonces: 300 });
  let ctx, pg, J, mort = false, cdp = null;
  const ext = { requetes: 0, ecritures: 0, dialogues: [], fichiers: 0, telech: 0 };
  const naitre = async () => {
    if (ctx) await ctx.close().catch(() => {});
    try { ({ ctx, pg, J } = await B.ouvrir(nav(), vue, base)); } catch (_) { await relancer(); ({ ctx, pg, J } = await B.ouvrir(nav(), vue, base)); }
    mort = false; cdp = null;
    pg.on('crash', () => { mort = true; });
    pg.on('request', (r) => { const u = r.url(); if (!/\/rest\/v1\/|\/api\/|\/functions\/v1\//.test(u)) return; ext.requetes++; if (!LECTURE.test(r.method())) ext.ecritures++; });
    pg.on('dialog', (d) => ext.dialogues.push(d.type() + ' « ' + d.message().slice(0, 80) + ' »'));
    pg.on('filechooser', () => ext.fichiers++);
    pg.on('download', (d) => { ext.telech++; d.cancel().catch(() => {}); });
    await pg.addInitScript(DANS_LA_PAGE);
    await pg.addInitScript(DANS_LA_PAGE_CLIC, MUTATION);
    if (tactile) cdp = await ctx.newCDPSession(pg).catch(() => null);
  };
  await naitre();
  let ls0 = null, nCap = 0;
  const erreursVraies = () => J.erreurs.filter((e) => !/^warning /.test(e) && !/Service Worker|ResizeObserver loop|Permissions policy|getUserMedia|NotAllowedError|play\(\) request|AbortError/.test(e));
  const P = (f, ...a) => pg.evaluate(f, ...a).catch(() => null);
  const instant = () => P(() => window.__cb && window.__cb.instant());
  const cle = async () => (await P(() => window.__cb && window.__cb.cle())) || { ecran: '?', titre: '', sous: '', couches: [], n: 0 };
  const toucher = async (x, y) => { if (tactile) await pg.touchscreen.tap(x, y).catch(() => {}); else await pg.mouse.click(x, y).catch(() => {}); };
  const capture = async (n) => { const f = `${vue}-${String(++nCap).padStart(3, '0')}-${n.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.jpg`; await pg.screenshot({ path: path.join(SORTIE, f), type: 'jpeg', quality: 60 }).catch(() => {}); return f; };
  const remise = () => { ext.requetes = 0; ext.ecritures = 0; ext.dialogues = []; ext.fichiers = 0; ext.telech = 0; };

  const recharger = async (racine) => {
    if (mort || pg.isClosed()) { R.renaissances = (R.renaissances || 0) + 1; await naitre(); }
    if (ls0) await P((l) => { try { localStorage.clear(); for (const k in l) localStorage.setItem(k, l[k]); } catch (_) {} }, ls0);
    await B.demarrer(pg, ICI, racine);
    await pg.keyboard.press('Escape').catch(() => {});
    if (!ls0) { for (let i = 0; i < 60; i++) { if (!(await P(() => !!document.querySelector('[data-toast-numeros] .n-toast')))) break; await pg.waitForTimeout(250); } }
    await P(() => window.__cb && window.__cb.silence(1200, 6000));
    if (!ls0) { const i = await instant(); ls0 = i ? i.ls : null; }
  };
  const fermerTout = async () => {
    for (let i = 0; i < 5; i++) {
      const c = await cle(); if (!c.n) return true;
      const f = await P(() => window.__cb.fermeture());
      if (f) await toucher(f.x, f.y); else await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(400);
      const c2 = await cle(); if (c2.n >= c.n) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300); const c3 = await cle(); if (c3.n >= c.n) { await P(() => history.back()); await pg.waitForTimeout(400); } }
    }
    return !(await cle()).n;
  };
  const jouer = async (sig) => {
    if (!(await P((s) => window.__cb.trouver(s), sig))) return false;
    const e = await P((t) => window.__cb.examiner(t), tactile); if (!e || e.horsEcran) return false;
    await toucher(e.x, e.y); await pg.waitForTimeout(900); return true;
  };
  const etablir = async (S, dur) => {
    if (dur) await recharger(S.racine); else { await fermerTout(); await B.aller(pg, S.racine, 700); }
    for (const sig of S.chemin) if (!(await jouer(sig))) return null;
    return cleTexte(await cle());
  };
  // Revenir dans l'état S avec l'élément `sig` trouvable (le moins cher d'abord).
  const revenir = async (S, k, sig) => {
    let ici = cleTexte(await cle());
    if (ici === k && (await P((s) => window.__cb.trouver(s), sig))) return true;
    ici = await etablir(S, false).catch(() => null);
    if (ici === k && (await P((s) => window.__cb.trouver(s), sig))) return true;
    ici = await etablir(S, true).catch(() => null);
    return ici === k && !!(await P((s) => window.__cb.trouver(s), sig));
  };
  const propre = async (S, k) => {
    const fin = await instant();
    const sale = !fin || (ls0 && Object.keys({ ...ls0, ...fin.ls }).some((x) => ls0[x] !== fin.ls[x] && /langue|dark|sombre|session|auth|token|acces|cacher|masqu|design|style|onglets/i.test(x)));
    if (sale) await etablir(S, true).catch(() => null);
    else if (cleTexte(await cle()) !== k) await etablir(S, false).catch(() => null);
  };
  // Attendre l'effet d'un geste (jusqu'à `max` ms), puis que l'écran se pose.
  const attendreEffet = async (avant, max = 1500) => {
    let apres = null;
    for (let t = 0; t < max; t += 120) { await pg.waitForTimeout(120); apres = await instant(); if (!apres || apres.mut || apres.evts.length || cleTexte(apres.cle) !== cleTexte(avant.cle) || ext.dialogues.length || ext.fichiers) break; }
    await pg.waitForTimeout(450);
    return (await instant()) || apres;
  };
  // Une confirmation ouverte par un geste qui engage : refermée (Annuler / Échap), jamais acceptée.
  const refermerConfirmation = async () => { await fermerTout(); };

  const etats = RACINES.map((r) => ({ racine: r, chemin: [], prof: 0, nom: r }));
  const vusEtat = new Set(), vusElt = new Set();
  const FIN = Date.now() + DUREE_MAX;
  while (etats.length && Date.now() < FIN) {
    const S = etats.shift();
    let k = await etablir(S, true).catch(() => null);
    if (k == null && (mort || pg.isClosed())) k = await etablir(S, true).catch(() => null);
    if (k == null) { R.etats.push({ vue, nom: S.nom, rejoue: false }); continue; }
    if (vusEtat.has(k)) continue; vusEtat.add(k);
    let liste = [], emp = '';
    for (let i = 0; i < 8; i++) { liste = (await P(() => window.__cb.recenser())) || []; const em = liste.map((x) => x.sig).join('\n'); if (em === emp && liste.length) break; emp = em; await pg.waitForTimeout(700); }
    k = cleTexte(await cle());
    const c0 = await cle();
    const portee = (o) => (o.zone === 'coque' ? 'coque' : o.zone === 'couche' ? c0.ecran + ' › ' + c0.couches.join(' › ') : c0.ecran) + ' || ' + o.sig;
    const vuFam = new Map(), aFaire = [];
    for (const o of liste) {
      o.cle = portee(o);
      if (vusElt.has(o.cle)) continue;
      if (SEUL && !SEUL.test(o.lib) && !SEUL.test(o.cle)) continue;
      const nf = vuFam.get(o.fam) || 0; vuFam.set(o.fam, nf + 1);
      if (o.nFam > 6 && nf >= MAX_SEMBLABLES) { R.semblables++; vusElt.add(o.cle); continue; }
      vusElt.add(o.cle); aFaire.push(o);
    }
    const ligneEcran = R.ecrans[vue + ' · ' + (S.prof ? S.nom : c0.ecran || S.racine)] ||= { essayes: 0, morts: 0, couverts: 0, erreurs: 0, doubles: 0, perdus: 0, petits: 0, grises: 0 };
    R.etats.push({ vue, nom: S.nom, cle: k, rejoue: true, elements: liste.length, neufs: aFaire.length });
    console.log(`\n── ${new Date().toISOString().slice(11, 19)} [${vue}] ${S.nom} : ${k} — ${liste.length} contrôles, ${aFaire.length} à essayer (reste ${etats.length} états)`);

    for (const o of aFaire) {
      if (Date.now() > FIN) { R.horsDelai++; continue; }
      if (/^(INPUT|TEXTAREA)$/.test(o.tag) && !/^(checkbox|radio|button|submit|file)$/.test(o.type)) continue;   // les champs de saisie ont leur banc
      const L = { vue, etat: k, cle: o.cle, element: `${o.tag.toLowerCase()}${o.role ? '[' + o.role + ']' : ''} « ${o.lib} »`, A: '', B: '', C: '', defauts: [] };
      const defaut = async (type, detail) => { const d = { vue, type, detail: String(detail || '').slice(0, 300), element: L.element, etat: k, cle: o.cle }; d.capture = await capture(type); L.defauts.push(d); R.defauts.push(d); console.log(`  ❌ ${L.element} — ${type}${detail ? ' : ' + String(detail).slice(0, 200) : ''}`); };
      try {
        if (!(await revenir(S, k, o.sig))) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); continue; }
        let e = await P((t) => window.__cb.examiner(t), tactile);
        if (!e) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); continue; }
        ligneEcran.essayes++; R.essayes++;
        if (e.horsEcran) { L.A = 'hors écran'; R.lignes.push(L); continue; }
        if (tactile && e.petit) { ligneEcran.petits++; await defaut('petit', `cible de ${e.petit} au doigt (44 px attendus)`); }
        if (e.grise) { L.A = 'grisé' + (e.raison ? ' — ' + e.raison.slice(0, 50) : ''); ligneEcran.grises++; if (!e.raison) { ligneEcran.morts++; await defaut('grise-sans-raison', 'désactivé, rien ne dit pourquoi'); } R.lignes.push(L); continue; }
        if (e.recouvert) {
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
          if (await revenir(S, k, o.sig)) e = (await P((t) => window.__cb.examiner(t), tactile)) || e;
          if (e.recouvert) { ligneEcran.couverts++; await defaut('couvert', `le point touché appartient à ${e.par}`); L.A = 'couvert'; R.lignes.push(L); continue; }
        }
        const engage = ENGAGE.test(o.lib);

        // ── A : le clic ──
        await P(() => window.__cb.silence(400, 4000)); await P((t) => window.__cb.blanc(600, t), true);
        if (!(await revenir(S, k, o.sig))) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); continue; }
        e = (await P((t) => window.__cb.examiner(t), tactile)) || e;
        let nErr = erreursVraies().length; remise();
        const avA = await instant(); await P(() => window.__cb.armer());
        await toucher(e.x, e.y);
        const apA = await attendreEffet(avA);
        const atA = await P(() => window.__cb.attrs());
        const exA = { ...ext, dialogues: ext.dialogues.slice() };
        let [gA, dA] = genreDe(avA, apA, exA, e.attrs, atA, o);
        if (!gA) {
          // Un second essai, l'écran calmé : un clic tombé pendant un chargement n'est pas un bouton mort.
          await propre(S, k); if (await revenir(S, k, o.sig)) { await P(() => window.__cb.silence(500, 4000)); e = (await P((t) => window.__cb.examiner(t), tactile)) || e; remise(); const av2 = await instant(); await P(() => window.__cb.armer()); await toucher(e.x, e.y); const ap2 = await attendreEffet(av2); const at2 = await P(() => window.__cb.attrs()); [gA, dA] = genreDe(av2, ap2, ext, e.attrs, at2, o); }
        }
        L.A = gA ? gA + (dA ? ' : ' + String(dA).slice(0, 60) : '') : 'AUCUN EFFET';
        const errA = erreursVraies().slice(nErr);
        if (errA.length) { ligneEcran.erreurs++; await defaut('erreur', errA.slice(0, 2).join(' ¦ ')); }
        if (!gA) { ligneEcran.morts++; await defaut('mort', 'touché deux fois : rien ne change (ni écran, ni feuille, ni état, ni requête, ni message)'); }
        if (engage && exA.ecritures && !(apA && apA.cle.n > avA.cle.n) && !exA.dialogues.length) await defaut('sans-confirmation', `« ${o.lib} » a écrit (${exA.ecritures}) sans confirmation visible`);
        const finA = apA ? cleTexte(apA.cle) : '';
        const sortA = sorties(apA), ecrA = exA.ecritures, dlgA = exA.dialogues.length;
        if (engage && apA && apA.cle.n > avA.cle.n) await refermerConfirmation();
        await propre(S, k);
        if (!gA || gA === 'choisi') { R.lignes.push(L); continue; }

        // ── B : le clic PENDANT un rafraîchissement ──
        if (await revenir(S, k, o.sig)) {
          await P(() => window.__cb.silence(400, 4000));
          e = (await P((t) => window.__cb.examiner(t), tactile)) || e;
          nErr = erreursVraies().length; remise();
          const avB = await instant(); await P(() => window.__cb.armer());
          const r0 = (await P(() => window.__clic.rattrapes)) || 0;
          await P(([x, y]) => window.__clic.poser(x, y), [e.x, e.y]);
          if (tactile && cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: e.x, y: e.y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] }).catch(() => {});
          else { await pg.mouse.move(e.x, e.y); await pg.mouse.down(); }
          const auPress = await instant();
          const agitAppui = auPress && avB && (cleTexte(auPress.cle) !== cleTexte(avB.cle) || auPress.evts.length);
          await P(RAFRAICHIR);
          // L'écran se redessine (au plus 1,2 s ; au doigt 380 ms : au-delà, un toucher tenu devient un appui long).
          await P((ms) => window.__cb.silence(200, ms), tactile ? 380 : 1200);
          const tenu = (await P(() => window.__clic.tenu())) || { connecte: true, sous: true };
          if (tactile && cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
          else await pg.mouse.up();
          const apB = await attendreEffet(avB);
          const atB = await P(() => window.__cb.attrs());
          const [gB, dB] = genreDe(avB, apB, ext, e.attrs, atB, o);
          const rattrape = ((await P(() => window.__clic.rattrapes)) || 0) > r0;
          const remplace = !tenu.connecte || !tenu.sous;
          L.B = (remplace ? (tenu.connecte ? 'déplacé pendant l’appui' : 'remplacé pendant l’appui') + (rattrape ? ', rattrapé' : '') + ' · ' : '') + (gB || 'rien') + (dB ? ' : ' + String(dB).slice(0, 50) : '');
          const memeEffet = FORT.test(gA) ? gB === gA : true;
          if (!agitAppui && remplace && !rattrape && (!memeEffet || !FORT.test(gA))) { ligneEcran.perdus++; await defaut('perdu', `l’écran s’est redessiné pendant l’appui (${tenu.connecte ? 'bouton déplacé' : 'bouton remplacé'}) : attendu « ${L.A} », obtenu « ${gB || 'rien'} »`); }
          else if (!agitAppui && FORT.test(gA) && gB !== gA && !remplace) { /* un rafraîchissement peut lui-même changer l'écran : rapporté, pas jugé */ L.B += ' (≠ A, bouton tenu)'; }
          const errB = erreursVraies().slice(nErr);
          if (errB.length) { ligneEcran.erreurs++; await defaut('erreur', 'pendant le rafraîchissement : ' + errB.slice(0, 2).join(' ¦ ')); }
          if (engage && apB && apB.cle.n > avB.cle.n) await refermerConfirmation();
          await propre(S, k);
        } else L.B = 'pas retrouvé';

        // ── C : le double clic ──
        if (!REPETE(o) && (await revenir(S, k, o.sig))) {
          await P(() => window.__cb.silence(400, 4000)); await P((t) => window.__cb.blanc(500, t), true);
          e = (await P((t) => window.__cb.examiner(t), tactile)) || e;
          nErr = erreursVraies().length; remise();
          const avC = await instant(); await P(() => window.__cb.armer());
          if (tactile) { await pg.touchscreen.tap(e.x, e.y).catch(() => {}); await pg.waitForTimeout(90); await pg.touchscreen.tap(e.x, e.y).catch(() => {}); }
          else await pg.mouse.dblclick(e.x, e.y).catch(() => {});
          const apC = await attendreEffet(avC, 1200);
          await pg.waitForTimeout(600);
          const finC = apC ? cleTexte(apC.cle) : '';
          const sortC = sorties(apC), ecrC = ext.ecritures, dlgC = ext.dialogues.length;
          L.C = `${finC === finA ? 'comme A' : '≠ A : ' + finC.slice(0, 70)} · ${ecrC} écriture(s), ${sortC} sortie(s)`;
          const pb = [];
          if (ecrA > 0 && ecrC > ecrA) pb.push(`${ecrC} écritures au lieu de ${ecrA}`);
          if (sortC > sortA && sortA > 0) pb.push(`${sortC} sorties au lieu de ${sortA}`);
          if (dlgC > dlgA && dlgA > 0) pb.push('confirmation native ouverte deux fois');
          if (!TOGGLE(o, e) && /^(navigation|feuille|fermeture|onglet)$/.test(gA) && finC !== finA) pb.push(finC === cleTexte(avC.cle) ? `le second clic a défait le premier (« ${L.A} »)` : `le second clic a touché ce qui venait d’apparaître : « ${finC.slice(0, 70)} » au lieu de « ${finA.slice(0, 70)} »`);
          if (pb.length) { ligneEcran.doubles++; await defaut('double', pb.join(' ; ')); }
          const errC = erreursVraies().slice(nErr);
          if (errC.length) { ligneEcran.erreurs++; await defaut('erreur', 'au double clic : ' + errC.slice(0, 2).join(' ¦ ')); }
          await propre(S, k);
        }
        // Une feuille ouverte par ce contrôle devient un état exploré à son tour (un niveau).
        if (gA === 'feuille' && S.prof < PROFONDEUR && !engage) etats.push({ racine: S.racine, chemin: [...S.chemin, o.sig], prof: S.prof + 1, nom: `${S.nom} › ${o.lib.slice(0, 30)}` });
        R.lignes.push(L);
      } catch (err) {
        L.A = L.A || 'le banc a calé'; L.robot = String(err && err.message).slice(0, 200); R.lignes.push(L); R.cales++;
        console.log(`  ⚠️ ${L.element} — calé : ${L.robot}`);
        await etablir(S, true).catch(() => {});
      }
    }
    try { fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-en-cours-${vue}.json`), JSON.stringify(R)); } catch (_) {}
  }
  R.resteEtats += etats.length;
  await ctx.close().catch(() => {});
}

async function main() {
  const { srv, ICI } = await B.serveur();
  let navig = await B.navigateur();
  const nav = () => navig;
  const relancer = async () => { await navig.close().catch(() => {}); navig = await B.navigateur(); };
  const R = { vues: VUES, racines: RACINES, mutation: MUTATION, etats: [], lignes: [], defauts: [], ecrans: {}, essayes: 0, semblables: 0, pasRetrouves: 0, cales: 0, resteEtats: 0, horsDelai: 0 };
  try { for (const vue of VUES) { try { await parcourir(nav, relancer, ICI, vue, R); } catch (e) { console.log(`⚠️ [${vue}] parcours interrompu : ${e && e.stack}`); R.cales++; } } }
  finally { await navig.close().catch(() => {}); srv.close(); }
  const suff = VUES.join('+') + (process.env.ECRANS ? '-' + RACINES.join('+').slice(0, 40) : '') + (MUTATION ? '-mutation-' + MUTATION : '');
  fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-${suff}.json`), JSON.stringify(R, null, 1));
  const tab = ['| écran | essayés | morts | couverts | erreurs | doubles | perdus | petits (390) | grisés |', '|---|---|---|---|---|---|---|---|---|',
    ...Object.entries(R.ecrans).map(([n, c]) => `| ${n} | ${c.essayes} | ${c.morts} | ${c.couverts} | ${c.erreurs} | ${c.doubles} | ${c.perdus} | ${c.petits} | ${c.grises} |`)];
  const md = [`# Chaque clic de l'app — ${VUES.join(' + ')}${MUTATION ? ' (mutation ' + MUTATION + ')' : ''}`, '', `${R.essayes} contrôles essayés · ${R.etats.filter((e) => e.rejoue).length} états · ${R.semblables} rangées semblables non rejouées · ${R.pasRetrouves} pas retrouvés · ${R.cales} calés · ${R.resteEtats} états restés en file · ${R.horsDelai} hors délai`, '', ...tab, '', '## Défauts', '', '| vue | état | contrôle | défaut | détail | capture |', '|---|---|---|---|---|---|',
    ...R.defauts.map((d) => `| ${d.vue} | ${d.etat.replace(/\|/g, '/')} | ${d.element.replace(/\|/g, '/')} | ${d.type} | ${d.detail.replace(/\|/g, '/')} | ${d.capture || ''} |`), '', '## Tout ce qui a été cliqué', '', '| vue | état | contrôle | A | B (pendant un rafraîchissement) | C (double clic) |', '|---|---|---|---|---|---|',
    ...R.lignes.map((l) => `| ${l.vue} | ${l.etat.replace(/\|/g, '/').slice(0, 60)} | ${l.element.replace(/\|/g, '/')} | ${String(l.A).replace(/\|/g, '/')} | ${String(l.B).replace(/\|/g, '/')} | ${String(l.C).replace(/\|/g, '/')}${l.defauts.length ? ' ❌' : ''} |`)].join('\n');
  fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-${suff}.md`), md);
  const parType = {}; for (const d of R.defauts) parType[d.type] = (parType[d.type] || 0) + 1;
  console.log(`\n${tab.join('\n')}\n\napp-chaque-clic : ${R.essayes} contrôles essayés, ${R.defauts.length} défauts ${JSON.stringify(parType)} — rapport : ${path.join(SORTIE, `app-chaque-clic-${suff}.md`)}`);
  process.exitCode = R.defauts.length ? 1 : 0;
}
main().catch((e) => { console.error('app-chaque-clic : ' + (e && e.stack || e)); process.exitCode = 2; });
