// ════════════════════════════════════════════════════════════════════════════
// L'IA DANS L'EXTENSION (5.801.0, 24 déc.) — `favorisia` et `redigeria`
//   node scripts/audit-ext-ia.cjs [--src background.js] [--prouve]
// Julien (24 déc.) : « l'intégration de l'IA pour l'abonnement à 19,99 booste ces messages favoris avec de l'IA » ;
// « pour le simple abonnement à 9,99, c'est juste automatique, une template » ; « à 9,99 € Vinted, tout se fait dans
// l'extension » et « l'IA de Chrome, elle peut [l']utiliser pour les 10 annonces gratuites ».
// Le VRAI background.js dans un vm (scripts/_fond-vm.cjs), un faux VRM (la route /api/ai?mode=en-ligne : action « chrome »
// qui compte 10 annonces à 9,99 €, sorte « favori »), une fausse IA de Chrome (globalThis.LanguageModel). Tout est inventé.
//   A  9,99 € (aucun `messageIa`) ⇒ le MODÈLE, l'IA jamais appelée (ni Chrome ni en ligne) ;
//   B  19,99 € (`messageIa: true`) ⇒ le texte ÉCRIT PAR L'IA (Chrome prêt), clé de version du modèle gardée, cache par article ;
//      Chrome seulement téléchargeable ⇒ jamais de session ouverte (aucun téléchargement), l'IA en ligne (sorte favori, sans `systeme`) ;
//   C  IA en panne (Chrome lève, en ligne 503) ou réponse qui écrit un prix ⇒ le modèle MOT POUR MOT ; le texte qu'il a tapé jamais réécrit ;
//   D  « Rédiger avec l'IA » : 9,99 € ⇒ 10 annonces écrites, la 11e REFUSÉE (rien écrit, Chrome pas appelé) ; Chrome pas prêt
//      ⇒ aucune place prise ; 19,99 € ⇒ écrit sans compteur ; SA saisie jamais écrasée ; le prix jamais écrit ; une sortie
//      avec un prix ⇒ rien écrit ; Gratuit / réponse illisible ⇒ refus (« pas su » ne vaut pas oui) ;
//   E  le bloc <favoris-ia-regle> de background.js est IDENTIQUE à celui de src/favorisIa.js.
// `--prouve` : rouge sur le code d'AVANT (5.800.0, c6e6d804e) et sur chaque mutation.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const copie = (x) => JSON.parse(JSON.stringify(x));
const RE_GEN = /^[A-Za-z0-9_-]{8,64}$/;

async function verifier(src, { muet = false } = {}) {
  let ko = 0;
  const dit = (c, m, d) => { if (!muet) console.log((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); if (!c) ko++; };
  const garde = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' : l’audit a levé', String(e && e.stack || e).slice(0, 300)); } };

  // ── La fausse IA de Chrome (état partagé, réglé par chaque cas) ──
  const LM = { dispo: 'available', sortie: null, leve: false, crees: 0, prompts: 0 };
  const LanguageModel = {
    availability: async () => LM.dispo,
    create: async () => { LM.crees++; if (LM.dispo !== 'available') throw new Error('téléchargement exigé'); return { prompt: async () => { LM.prompts++; if (LM.leve) throw new Error('panne'); return typeof LM.sortie === 'function' ? LM.sortie() : LM.sortie; }, destroy() {} }; },
  };
  // ── Le faux VRM : /api/ai?mode=en-ligne ──
  const SRV = { plan: '9,99', utilise: 0, favori: null, chromeVus: [], favoriVus: [] };
  const vrm = async (req) => {
    if (req.mode !== 'en-ligne') return null;
    const c = req.corps || {};
    if (c.action === 'chrome') {
      SRV.chromeVus.push(c);
      if (!RE_GEN.test(String(c.generation || '')) || c.sorte !== 'annonce' || !/^num:[A-Z]{0,3}\d{1,7}$/.test(String(c.article || ''))) return { status: 400, body: { ok: false, raison: 'demande' } };
      if (SRV.plan === 'illisible') return { status: 200, body: 'pas du json' };
      if (SRV.plan === '19,99') return { status: 200, body: { ok: true, credit: false, compte: false } };
      if (SRV.plan === 'gratuit') return { status: 403, body: { ok: false, raison: 'hors-offre', message: 'À 9,99 €…' } };
      if (SRV.utilise >= 10) return { status: 403, body: { ok: false, raison: 'quota', utilise: SRV.utilise, total: 10, message: 'Tes 10 annonces IA offertes de ce mois sont faites.' } };
      SRV.utilise++;
      return { status: 200, body: { ok: true, credit: true, compte: true, utilise: SRV.utilise, total: 10 } };
    }
    if (c.action === 'demande' && c.sorte === 'favori') {
      SRV.favoriVus.push(c);
      if (!SRV.favori) return { status: 503, body: { ok: false, raison: 'pas-prete' } };
      return { status: 200, body: { ok: true, texte: SRV.favori } };
    }
    return null;
  };
  const MODELE = 'Bonjour {pseudo}, ton favori est toujours disponible, n’hésite pas !';
  const IA_OK = '{"message":"Bonjour {pseudo}, la Nike Air Max 90 en taille 42 vous attend encore, elle est en très bon état."}';
  const ITEM = '7000000001';
  const fond = () => {
    const F = faireFond({ src, connecte: '111', vrm, globales: { LanguageModel } });
    // (29 déc.) Rien choisi ⇒ les messages écrits par VRM (audit-favoris-ecrits.cjs) ; ici, le chemin de l'IA pour CET article, quand il a CHOISI une IA sans lot.
    F.ctx.lotFavoriChoix = async () => 'chrome';
    F.ctx.dressingLu = async () => ({ items: [{ id: ITEM, title: 'Nike Air Max 90 blanche', brand_title: 'Nike', size_title: '42', status: 'Très bon état' }, { id: '7000000002', title: 'Adidas Samba', brand_title: 'Adidas', size_title: '43', status: 'Bon état' }] });
    return F;
  };
  const choix = (F, { messageIa, item = ITEM, perso = null, texteTape = null } = {}) => F.ctx.choixMessageFavori({
    uid: '111', body: { itemId: item, recipientId: '5000001', message: MODELE, variantes: [], ...(messageIa === undefined ? {} : { messageIa }) },
    c: { opposite_user: { id: '5000001', login: 'acheteuse_banc' }, transaction: { item_title: item === ITEM ? 'Nike Air Max 90 blanche' : 'Adidas Samba' } },
    prixAnnonce: 60, offre: null, tx: '', perso: texteTape ? { un: [{ id: 'envoi', texte: texteTape }], lot: [], regles: [] } : perso, lotPermis: false, lotTexte: '', refusees: new Set(),
  });
  const reset = () => { Object.assign(LM, { dispo: 'available', sortie: IA_OK, leve: false, crees: 0, prompts: 0 }); Object.assign(SRV, { favori: null, chromeVus: [], favoriVus: [] }); };

  if (!muet) console.log('— Messages aux favoris —');
  await garde('A', async () => {
    reset(); const F = fond();
    if (typeof F.ctx.choixMessageFavori !== 'function') { dit(false, 'choixMessageFavori est exécutable'); return; }
    const r = await choix(F, {});
    dit(r && r.ok && r.version && r.version.texte === MODELE && !r.ia, 'A 9,99 € (aucun messageIa) : le MODÈLE part tel quel', JSON.stringify(r && r.version));
    dit(LM.crees === 0 && LM.prompts === 0 && SRV.favoriVus.length === 0, 'A 9,99 € : l’IA n’est jamais appelée (ni Chrome ni en ligne)', JSON.stringify({ crees: LM.crees, en: SRV.favoriVus.length }));
    const r2 = await choix(F, { messageIa: 'true' });
    dit(r2 && r2.version && r2.version.texte === MODELE && LM.prompts === 0, 'A « pas su » (messageIa autre que true) ⇒ le modèle', JSON.stringify(r2 && r2.version));
  });
  await garde('B', async () => {
    reset(); const F = fond();
    if (typeof F.ctx.choixMessageFavori !== 'function') { dit(false, 'choixMessageFavori est exécutable'); return; }
    const r0 = await choix(F, {});
    const r = await choix(F, { messageIa: true });
    const attendu = 'Bonjour {pseudo}, la Nike Air Max 90 en taille 42 vous attend encore, elle est en très bon état.';
    dit(r && r.ok && r.ia === true && r.version.texte === attendu, 'B 19,99 € : le texte ÉCRIT PAR L’IA (Chrome prêt) remplace le modèle', JSON.stringify(r && r.version));
    dit(r && r0 && r.version.cle === r0.version.cle, 'B la clé de version reste celle du modèle tiré (« jamais la même », statistiques)', JSON.stringify([r && r.version.cle, r0 && r0.version.cle]));
    dit(LM.prompts === 1 && SRV.favoriVus.length === 0, 'B Chrome d’abord : l’IA en ligne pas appelée', JSON.stringify({ p: LM.prompts, en: SRV.favoriVus.length }));
    const r3 = await choix(F, { messageIa: true });
    dit(r3 && r3.version.texte === attendu && LM.prompts === 1, 'B cache par ARTICLE : le 2e favori du même article ne redemande rien', JSON.stringify({ p: LM.prompts }));
    // Chrome seulement téléchargeable ⇒ aucune session (jamais un téléchargement lancé par un envoi) ⇒ l'IA en ligne.
    reset(); LM.dispo = 'downloadable'; SRV.favori = '{"message":"Bonjour {pseudo}, la Nike Air Max 90 est toujours là."}';
    const G = fond();
    const r4 = await choix(G, { messageIa: true });
    dit(LM.crees === 0, 'B Chrome téléchargeable : AUCUNE session ouverte (aucun téléchargement lancé)', 'create appelé ' + LM.crees + ' fois');
    const c = SRV.favoriVus[0] || {};
    dit(r4 && r4.ia === true && r4.version.texte === 'Bonjour {pseudo}, la Nike Air Max 90 est toujours là.', 'B sans Chrome : l’IA en ligne écrit', JSON.stringify(r4 && r4.version));
    dit(SRV.favoriVus.length === 1 && c.sorte === 'favori' && !('systeme' in c) && /^annonce:\d+$/.test(String(c.article)) && RE_GEN.test(String(c.generation)) && typeof c.texte === 'string' && !/60|€/.test(c.texte),
      'B la demande en ligne : sorte favori, identité annonce:<id>, JAMAIS de consigne du navigateur, aucun prix dans les faits', JSON.stringify(c).slice(0, 300));
  });
  await garde('C', async () => {
    reset(); LM.leve = true; const F = fond();
    if (typeof F.ctx.choixMessageFavori !== 'function') { dit(false, 'choixMessageFavori est exécutable'); return; }
    const r = await choix(F, { messageIa: true });
    dit(r && r.ok && r.version.texte === MODELE && !r.ia && SRV.favoriVus.length === 1, 'C IA en panne (Chrome lève, en ligne 503) ⇒ le modèle MOT POUR MOT', JSON.stringify(r && r.version));
    reset(); LM.sortie = '{"message":"Salut {pseudo}, je te la laisse à 45 € si tu veux."}'; SRV.favori = '{"message":"Bonjour {pseudo}, prix cassé : 40 euros."}';
    const G = fond();
    const r2 = await choix(G, { messageIa: true, item: '7000000002' });
    dit(r2 && r2.version.texte === MODELE && !r2.ia, 'C une réponse qui ÉCRIT UN PRIX (Chrome puis en ligne) ⇒ le modèle mot pour mot', JSON.stringify(r2 && r2.version));
    reset(); const H = fond();
    const r3 = await choix(H, { messageIa: true, texteTape: 'Coucou {pseudo}, mon texte à moi.' });
    dit(r3 && r3.version && r3.version.texte === 'Coucou {pseudo}, mon texte à moi.' && LM.prompts === 0, 'C le texte qu’IL a tapé pour cet envoi part mot pour mot (jamais réécrit)', JSON.stringify(r3 && r3.version));
  });

  if (!muet) console.log('— « Rédiger avec l’IA » (À publier) —');
  const fiche = (id, numero, extra = {}) => ({ id, numero, origine: 'en-attente', titre: '', description: '', marque: 'Nike', modele: 'Air Force 1', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', categorie: 'Hommes > Chaussures > Baskets', prix: 80, creeAt: '2026-12-20T09:00:00Z', depot: { photos: ['p1'] }, ...extra });
  const fiches = {};
  for (let i = 0; i < 11; i++) fiches['eia' + (1000 + i)] = fiche('eia' + (1000 + i), String(301 + i));
  fiches.eiamoi01 = fiche('eiamoi01', '320', { titre: 'Mon titre à moi' });
  fiches.eiaprix1 = fiche('eiaprix1', '321');
  const REDAC = '{"titre":"Nike Air Force 1 blanche taille 42","description":"Baskets Nike Air Force 1 blanches, taille 42.\\nTrès bon état, portées avec soin.\\nEnvoi soigné."}';
  const fondR = () => faireFond({ src, connecte: '111', vrm, globales: { LanguageModel }, lignes: copie({ main: { vrm_fiches_neuves: fiches, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} } }) });
  const ecrit = (F, id) => { const l = F.lignes.vrm_fiches_modifs; const d = l && l.data ? l.data : l; return d && d.fiches ? d.fiches[id] || null : null; };
  const rediger = (F, id) => F.ctx.prIaRediger({ id, langue: 'fr' });
  await garde('D', async () => {
    reset(); LM.sortie = REDAC; SRV.plan = '9,99'; SRV.utilise = 0;
    const F = fondR();
    if (typeof F.ctx.prIaRediger !== 'function') { dit(false, 'prIaRediger (action pretIaRediger) est exécutable'); return; }
    let okN = 0; const reps = [];
    for (let i = 0; i < 10; i++) { const r = await rediger(F, 'eia' + (1000 + i)); reps.push(r); if (r && r.ok && ecrit(F, 'eia' + (1000 + i)) && ecrit(F, 'eia' + (1000 + i)).titre) okN++; }
    dit(okN === 10 && reps[9].utilise === 10 && reps[9].total === 10, 'D 9,99 € : les 10 annonces offertes sont écrites (titre et description) et le compteur dit 10/10', JSON.stringify(reps[9]));
    const e0 = ecrit(F, 'eia1000') || {};
    dit(e0.titre && e0.titre.v === 'Nike Air Force 1 blanche taille 42' && e0.description && /Très bon état/.test(e0.description.v) && !('prix' in e0) && !('min' in e0), 'D écrit par pretModifier : titre et description, JAMAIS le prix', JSON.stringify(e0).slice(0, 300));
    const p0 = LM.prompts;
    const r11 = await rediger(F, 'eia1010');
    dit(r11 && r11.ok === false && r11.code === 'epuise' && !ecrit(F, 'eia1010') && LM.prompts === p0, 'D la 11e annonce offerte est REFUSÉE : rien écrit, l’IA de Chrome pas appelée', JSON.stringify(r11));
    dit(SRV.chromeVus.every((c) => c.sorte === 'annonce' && /^num:3\d\d$/.test(c.article)), 'D la place est prise avec l’identité de l’article (num:<N°>), sorte annonce', JSON.stringify(SRV.chromeVus.slice(-1)));
    // Chrome pas prêt ⇒ aucune place prise.
    reset(); LM.dispo = 'downloadable'; SRV.plan = '19,99';
    const G = fondR();
    const rc = await rediger(G, 'eia1000');
    dit(rc && rc.ok === false && rc.code === 'chrome' && SRV.chromeVus.length === 0 && LM.crees === 0 && !ecrit(G, 'eia1000'), 'D Chrome pas prêt ⇒ AUCUNE place prise au serveur, aucune session, rien écrit', JSON.stringify({ rc, vus: SRV.chromeVus.length }));
    // 19,99 € : sans compteur ; SA saisie jamais écrasée.
    reset(); LM.sortie = REDAC; SRV.plan = '19,99';
    const H = fondR();
    const rm = await rediger(H, 'eiamoi01');
    const em = ecrit(H, 'eiamoi01') || {};
    dit(rm && rm.ok && !em.titre && em.description && em.description.v.length > 20, 'D 19,99 € : écrit sans compteur ; SON titre n’est jamais réécrit (seuls les champs vides)', JSON.stringify({ rm, em }).slice(0, 300));
    // Une sortie qui écrit un prix ⇒ rien écrit.
    reset(); LM.sortie = '{"titre":"Nike Air Force 1 petit prix","description":"Baskets Nike Air Force 1, taille 42, à petit prix, très bon état."}'; SRV.plan = '19,99';
    const P = fondR();
    const rp = await rediger(P, 'eiaprix1');
    dit(rp && rp.ok === false && rp.code === 'ia-refusee' && !ecrit(P, 'eiaprix1'), 'D une sortie de l’IA qui écrit un PRIX ⇒ rien écrit (la raison dite)', JSON.stringify(rp));
    // Gratuit, réponse illisible ⇒ refus ; rien écrit.
    for (const plan of ['gratuit', 'illisible']) {
      reset(); LM.sortie = REDAC; SRV.plan = plan;
      const X = fondR();
      const rx = await rediger(X, 'eia1001');
      dit(rx && rx.ok === false && !ecrit(X, 'eia1001') && LM.prompts === 0, `D ${plan === 'gratuit' ? 'Gratuit (hors offre)' : 'réponse illisible (« pas su »)'} ⇒ refusé, l’IA pas appelée, rien écrit`, JSON.stringify(rx));
    }
  });

  if (!muet) console.log('— La copie de la règle —');
  await garde('E', async () => {
    const bg = fs.readFileSync(src, 'utf8');
    const bloc = (t) => { const a = t.indexOf('// <favoris-ia-regle>'), b = t.indexOf('// </favoris-ia-regle>'); return a >= 0 && b > a ? t.slice(a, b) : null; };
    let ref = null, d = '';
    const local = path.join(R, 'src', 'favorisIa.js');
    if (fs.existsSync(local)) { ref = fs.readFileSync(local, 'utf8'); d = 'src/favorisIa.js'; }
    else { const g = spawnSync('git', ['show', 'origin/claude/favoris-ia-24dec:src/favorisIa.js'], { cwd: R, encoding: 'utf8' }); if (g.status === 0) { ref = g.stdout; d = 'origin/claude/favoris-ia-24dec:src/favorisIa.js'; } }
    if (ref === null) { if (!muet) console.log('--  E la règle de référence (src/favorisIa.js) est introuvable ici : copie non comparée (rien conclu)'); return; }
    dit(bloc(bg) !== null && bloc(bg) === bloc(ref), 'E le bloc <favoris-ia-regle> de background.js est identique à ' + d);
  });
  return ko;
}

// Les mutations : chacune réaffaiblit une règle ; l'audit doit devenir rouge.
const MUTATIONS = [
  ["function modeMessageFavori(travail) { return travail && travail.messageIa === true ? 'ia' : 'modele'; }", "function modeMessageFavori(travail) { return 'ia'; }", '9,99 € reçoit l’IA'],
  ['if (r.ok && avecIa) {', 'if (r.ok && false) {', 'l’IA jamais branchée'],
  ["    if (a !== 'available') return null;\n", '', 'Chrome téléchargeable ouvre une session'],
  ["  const j = await raAppelEnLigne({ action: 'demande', sorte: 'favori',", "  const j = await raAppelEnLigne({ systeme: demande.consigne, action: 'demande', sorte: 'favori',", 'la consigne du navigateur part au serveur'],
  ["  if (/€|\\$|£|\\beur(?:os?)?\\b|\\bprix\\b(?!_)/i.test(t.replace(/\\{prix_offre\\}/g, ''))) return null;  // aucun prix écrit\n", '', 'un prix écrit par l’IA accepté (favori)'],
  ["  if (r.version.cle === 'envoi') return null;", '', 'le texte qu’il a tapé réécrit'],
  ["  if (j.ok === true) return {", "  if (true) return {", 'la 11e annonce acceptée'],
  ["  if (etat !== 'available') return { ok: false, code: 'chrome'", "  if (false) return { ok: false, code: 'chrome'", 'place prise sans Chrome prêt'],
  ["    if (/€|\\$|£|\\beur(?:os?)?\\b|\\bprix\\b|\\bprice\\b|\\bprezzo\\b|\\bprecio\\b|\\bpreis\\b/i.test(t)) return false;  // aucun prix\n", '', 'un prix écrit dans l’annonce accepté'],
  ['  if (vide.titre && out.titre) champs.titre = out.titre;', '  if (out.titre) champs.titre = out.titre;', 'SA saisie écrasée'],
  [["  const avecIa = !!(body && body.messageIa === true);", "function modeMessageFavori(travail) { return travail && travail.messageIa === true ? 'ia' : 'modele'; }"],
    ["  const avecIa = true;", "function modeMessageFavori(travail) { return 'ia'; }"], 'la porte du serveur ignorée (appelant et règle)'],
];

(async () => {
  const src = cheminSource();
  if (!process.argv.includes('--prouve')) {
    const ko = await verifier(src);
    console.log(ko ? `\n❌ IA dans l’extension : ${ko} rouge(s)` : '\n✅ IA dans l’extension : tout est vert');
    process.exit(ko ? 1 : 0);
  }
  // ── --prouve : rouge sur l'avant, rouge sur chaque mutation ──
  let faux = 0;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-ia-'));
  const avant = path.join(dir, 'background-avant.js');
  const g = spawnSync('git', ['show', 'c6e6d804e:vinted-sync-extension/background.js'], { cwd: R, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (g.status === 0) { fs.writeFileSync(avant, g.stdout); const k = await verifier(avant, { muet: true }); console.log((k > 0 ? 'OK  ' : 'KO  ') + `le code d’AVANT (5.800.0) est rouge (${k} rouge(s))`); if (!(k > 0)) faux++; }
  else { console.log('--  le code d’avant (c6e6d804e) est introuvable ici : non prouvé'); }
  const base = fs.readFileSync(src, 'utf8');
  for (const [de0, vers0, nom] of MUTATIONS) {
    const de = [].concat(de0), vers = [].concat(vers0);
    if (!de.every((x) => base.includes(x))) { console.log('KO  mutation introuvable (le code a changé) : ' + nom); faux++; continue; }
    const f = path.join(dir, 'background-mut.js'); fs.writeFileSync(f, de.reduce((t, x, i) => t.replace(x, vers[i]), base));
    const k = await verifier(f, { muet: true });
    console.log((k > 0 ? 'OK  ' : 'KO  ') + `mutation « ${nom} » ⇒ ${k} rouge(s)`); if (!(k > 0)) faux++;
  }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  console.log(faux ? `\n❌ preuve : ${faux} contrôle(s) qui ne peuvent pas échouer` : '\n✅ preuve : rouge sur l’avant et sur chaque mutation');
  process.exit(faux ? 1 : 0);
})();
