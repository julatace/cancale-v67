#!/usr/bin/env node
// audit-favoris-ecrits — Julien, 29 déc. (photos : « Vous aimeriez le vendre bientôt », « …juste une nouvelle maison… ! ») ; son choix :
// « Messages écrits par VRM ». On EXÉCUTE la règle (src/favorisIa.js) et le vrai background.js (scripts/_fond-vm.cjs) :
//   A  les quatre séries (vous / tu, sans offre / avec offre) : 30 chacune, toutes passent le validateur de SON style, courtes, sans « vendre »,
//      sans pression, guillemets appariés, aucun chiffre, un « ! » au plus ;
//   B  rien de choisi ⇒ le lot qui SERT est celui de VRM : l'envoi en prend un, AUCUNE IA appelée ; le panneau les lit tout de suite ;
//   C  il retire / modifie un message de VRM : SA copie, les autres restent ; « Remettre » = les trente, sans IA, même hors offre IA ;
//   D  la pression est refusée en 5 langues (« je souhaite vendre cette blouse bientôt », « last chance », « date prisa »…) ;
//   E  une IA CHOISIE garde son chemin d'avant (son lot, ou l'IA pour chaque article).
// Données inventées, aucun appel réel. `--mutation` : la règle affaiblie doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'); const { faireFond } = require('./_fond-vm.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'), BG = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), SRC = process.env.AUDIT_SRC || path.join(R, 'src/favorisIa.js');
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const UID = '111', S = { tab: { id: 7, url: 'https://www.vinted.fr/' } }, iso = () => new Date().toISOString(), LIGNE = `vrm_favoris_lot_${UID}`;
(async () => {
  const F = await import('file://' + SRC);
  // ── A ──
  const E = F.FAVORI_ECRITS || {};
  for (const k of ['vous', 'tu', 'vousOffre', 'tuOffre']) {
    const L = Array.isArray(E[k]) ? E[k] : [], offre = /Offre$/.test(k), st = { adresse: k.startsWith('tu') ? 'tu' : 'vous' };
    const refus = L.filter((t) => typeof F.unDuLotFavori !== 'function' || F.unDuLotFavori(t, offre, st) !== t);
    const laid = L.filter((t) => t.length > 160 || /vendr|vendu|bient[ôo]t/i.test(t) || /\d/.test(t.replace(/\{[a-z_]+\}/g, '')) || (t.match(/!/g) || []).length > 1 || (t.match(/«/g) || []).length !== (t.match(/»/g) || []).length || /["\\]/.test(t) || (offre !== t.includes('{prix_offre}')));
    dit(L.length === 30 && new Set(L.map((t) => t.toLowerCase())).size === 30 && !refus.length && !laid.length, `A ${k} : 30 messages différents, tous acceptés par le validateur de son style, courts, sans « vendre » ni pression`, { n: L.length, refus: refus.slice(0, 3), laid: laid.slice(0, 3) });
    dit(L.filter((t) => t.includes('{article}')).length >= 10 && L.every((t) => t.includes('{pseudo}')), `A ${k} : {pseudo} partout, {article} dans au moins un tiers`);
  }
  { const a = typeof F.lotEcritParVrm === 'function' ? F.lotEcritParVrm(false, null) : null, b = a && F.lotEcritParVrm(true, { adresse: 'tu', ton: 'direct' });
    dit(!!a && a.textes.length === 30 && a.ia === 'ecrit' && a.offre === false && a.style.adresse === 'vous' && !!b && b.offre === true && b.textes.every((t) => t.includes('{prix_offre}')) && b.textes.every((t) => !/\b(vous|votre|vos)\b/i.test(t)), 'A rien choisi ⇒ vous ; « tu » ⇒ la série tu ; avec offre ⇒ la série avec {prix_offre}', { a: a && a.textes.length, b: b && b.textes.length }); }
  // ── D ──
  { const sens = typeof F.sensFavori === 'function' ? F.sensFavori : () => true;
    const P = ['Bonjour {pseudo}, je souhaite vendre cette blouse bientôt.', 'Bonjour {pseudo}, il partira bientôt, ne tardez pas.', 'Bonjour {pseudo}, dépêchez-vous, dernière chance.', 'Hi {pseudo}, hurry, last chance before it’s gone.', 'Hi {pseudo}, it will be gone soon.', 'Hola {pseudo}, date prisa, es tu última oportunidad.', 'Ciao {pseudo}, sbrigati, ultima occasione.', 'Hallo {pseudo}, beeil dich, letzte Chance.', 'Bonjour {pseudo}, super !!! Merci !', 'Bonjour {pseudo}. Merci. Vraiment. Encore. Bonne journée.'];
    const passe = P.filter((t) => sens(t));
    dit(!passe.length, 'D la pression et l’excès sont refusés en 5 langues (« vendre… bientôt », « last chance », « date prisa », « sbrigati », « beeil dich », « !!! »)', passe);
    dit(sens('Bonjour {pseudo}, merci d’avoir ajouté mon article en favori. Je peux l’expédier rapidement. Bonne journée.'), 'D le ton qu’il aime passe : « merci d’avoir ajouté mon article en favori, je peux l’expédier rapidement, bonne journée »'); }
  // ── B, C, E : le vrai background.js ──
  const monter = (plus = {}) => { const appels = []; const f = faireFond({ src: BG, lignes: Object.assign({ main: { capturedAt: iso() }, vrm_reglages_auto: { v: 1, cles: {} }, [`harvest_${UID}_listings`]: { capturedAt: iso(), payload: { items: [{ id: 7001, title: 'Blazer banc', brand_title: 'Banc', size_title: '36', status: 'Bon état', price: { amount: '49' } }] } } }, plus), connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
    f.ctx.iaDansOffre = async () => f.offre || 'oui'; f.ctx.raAppelEnLigne = async (c) => { if (c.action === 'demande') appels.push(c.sorte); return { ok: false, raison: 'pas-prete' }; };
    f.ctx.fiaMoteurChrome = async () => { appels.push('chrome'); return null; }; f.ctx.fiaMoteurEnLigne = async () => { appels.push('ligne'); return null; }; return Object.assign(f, { appels }); };
  const envoi = (f) => f.ctx.texteFavoriIa({ uid: UID, body: { messageIa: true, itemId: '7001', recipientId: '9', notificationId: 'n1', message: 'Bonjour' }, fav: { article: 'Blazer banc', titre: 'Blazer banc', marque: 'Banc', pseudo: 'lea' }, op: null, r: { ok: true, cas: 'x', version: { modele: 'Bonjour', texte: 'Bonjour', n: 1 } }, perso: null, lotPermis: false, sur: () => true, refusee: () => false });
  const FN = await import('file://' + path.join(R, 'src/favorisNaturels.js'));
  const D0 = typeof F.lotEcritParVrm === 'function' ? (FN.fnLotMontre ? FN.fnLotMontre(F.lotEcritParVrm(false, null)) : F.lotEcritParVrm(false, null) || { textes: [] }).textes : [];   // (2 janv. 2027) la liste MONTRÉE, qui part mot pour mot
  { const f = monter(); let r = null; try { r = await envoi(f); } catch (e) { r = { err: String(e && e.message) }; }
    const modele = r && r.modele;
    dit(!!modele && D0.includes(modele) && !/\{prix_offre\}/.test(r.texte) && f.appels.length === 0, 'B rien choisi, aucun lot : un message ÉCRIT PAR VRM part ({pseudo} et {article} posés à l’envoi), AUCUNE IA appelée', { r, a: f.appels });
    let l = null; try { l = await f.ctx.favorisLotCarte({ quoi: 'lire' }, S); } catch (e) { l = { err: String(e && e.message) }; }
    dit(l && l.ok && l.lot && l.lot.textes.length === 30 && l.lot.ia === 'ecrit' && l.lot.defaut === true && l.source === 'ecrit', 'B le panneau lit les trente de VRM tout de suite (rien à générer)', l && (l.err || { ok: l.ok, n: l.lot && l.lot.textes.length, ia: l.lot && l.lot.ia }));
    let e = null; try { e = await f.ctx.favorisLotCarte({ quoi: 'etat' }, S); } catch (x) { e = { err: String(x && x.message) }; }
    dit(e && e.ok && e.ia === 'ecrit', 'B « qui écrit » : les messages de VRM par défaut', e); }
  { const f = monter(); let r = null; try { r = await f.ctx.favorisLotCarte({ quoi: 'retirer', texte: D0[0] }, S); } catch (e) { r = { err: String(e && e.message) }; }
    const L = f.lignes[LIGNE] && f.lignes[LIGNE].lot;
    dit(r && r.ok && L && L.textes.length === 29 && !L.textes.includes(D0[0]) && L.ia === 'ecrit', 'C il retire un message de VRM : SA copie garde les 29 autres', r && (r.err || r.code));
    let m = null; try { m = await f.ctx.favorisLotCarte({ quoi: 'modifier', texte: D0[1], nouveau: 'Bonjour {pseudo}, merci pour le favori, je reste disponible.' }, S); } catch (e) { m = { err: String(e && e.message) }; }
    dit(m && m.ok && f.lignes[LIGNE].lot.textes.includes('Bonjour {pseudo}, merci pour le favori, je reste disponible.') && f.lignes[LIGNE].lot.textes.length === 29, 'C il modifie un message de VRM : vérifié, mis à sa place', m && (m.err || m.code || m.pourquoi));
    let u = null; try { u = await f.ctx.favorisLotCarte({ quoi: 'regenerer', texte: D0[2] }, S); } catch (e) { u = { err: String(e && e.message) }; }
    dit(u && u.ok && u.neuf === D0[0] && f.appels.length === 0, 'C la flèche d’un message de VRM : un autre message de VRM (celui qu’il avait retiré), aucune IA', u && (u.err || u.code));
    f.offre = 'non'; let g = null; try { g = await f.ctx.favorisLotCarte({ quoi: 'generer' }, S); } catch (e) { g = { err: String(e && e.message) }; }
    dit(g && g.ok && g.lot && g.lot.textes.length === 30 && f.lignes[LIGNE].lot === null && f.appels.length === 0, '« Remettre les messages de VRM » : les trente, tout de suite, sans IA (même sans l’IA dans son offre)', g && (g.err || g.code)); }
  // ── X : SES exemples ⇒ une trentaine dans le même style. Sans IA : par règles, chacune vérifiée ; IA choisie : ses exemples lui sont donnés ──
  { const EX = ['Bonjour, merci d’avoir ajouté mon article en favori, je peux l’expédier rapidement, bonne journée', 'Bonjour {pseudo}, merci pour le favori. Il est toujours disponible. Bonne soirée.'];
    const v = typeof F.variantesFavoriParRegles === 'function' ? F.variantesFavoriParRegles(EX, false, { adresse: 'vous' }) : [];
    const mauvais = v.filter((t) => !EX.includes(t)).filter((t) => F.unDuLotFavori(t, false, { adresse: 'vous' }) !== t || !/^(Bonjour|Salut)/.test(t) || /\.\s+[a-zà-ÿ]/.test(t) || /,\s*bonne journée/.test(t.slice(9)));
    const motsLui = (t) => t.replace(/\{[a-z_]+\}|[«»]/g, ' ').toLowerCase().split(/[^a-zà-ÿ’']+/).filter(Boolean), siens = new Set(motsLui(EX.join(' ')).concat(['bonjour', 'salut', 'bonne', 'belle', 'journée', 'soirée', 'mon', 'article']));
    const invente = v.filter((t) => motsLui(t).some((m) => !siens.has(m)));
    dit(v.length >= 25 && !mauvais.length && !invente.length && new Set(v).size === v.length, `X par règles : ${v.length} variantes de SES deux exemples, toutes vérifiées, phrases en majuscule, aucun mot qui ne vient pas de lui`, { n: v.length, mauvais, invente });
    const o = typeof F.variantesFavoriParRegles === 'function' ? F.variantesFavoriParRegles(['Salut {pseudo}, merci pour le favori. Je peux l’envoyer vite.'], true, { adresse: 'tu' }) : [];
    dit(o.length >= 5 && o.every((t) => t.includes('{prix_offre}') && F.unDuLotFavori(t, true, { adresse: 'tu' }) === t), 'X avec une offre : chaque variante annonce l’offre (sa phrase, sinon une de VRM), tutoiement gardé', o);
    const p = F.variantesFavoriParRegles ? F.variantesFavoriParRegles(['Bonjour, il partira bientôt, dépêchez-vous !!'], false, null) : ['x'];
    dit(p.length === 0, 'X un exemple qui presse : aucune variante (le validateur refuse)', p);
    const f = monter(); let r = null; try { r = await f.ctx.favorisLotCarte({ quoi: 'exemples', exemples: EX }, S); } catch (e) { r = { err: String(e && e.message) }; }
    const L = f.lignes[LIGNE] && f.lignes[LIGNE].lot;
    dit(r && r.ok && L && L.ia === 'ecrit' && L.textes.length >= 25 && Array.isArray(L.exemples) && L.exemples.length === 2 && f.appels.length === 0, 'X l’extension : « Préparer depuis mes exemples » écrit SA trentaine (écrite par VRM, ses exemples gardés), aucune IA', r && (r.err || r.code || { n: L && L.textes.length }));
    const v1 = L ? L.textes[2] : ''; let u = null; try { u = await f.ctx.favorisLotCarte({ quoi: 'regenerer', texte: v1 }, S); } catch (e) { u = { err: String(e && e.message) }; }
    dit(u && u.ok && u.neuf && F.variantesFavoriParRegles(EX, false, { adresse: 'vous' }, 200).includes(u.neuf), 'X la flèche d’un de ces messages : une autre variante de SES exemples', u && (u.err || u.code || u.neuf));
    const g = monter({ [LIGNE]: { v: 1, lot: null, ia: 'chrome' } }); let vu = null; g.ctx.favIaChromeEtat = async () => ({ etat: 'prete' }); g.ctx.fiaAvecDelai = (p) => p; g.ctx.fiaMoteurChrome = async (d) => { vu = d && d.donnees; return null; };
    try { await g.ctx.favorisLotCarte({ quoi: 'exemples', exemples: ['Bonjour {pseudo}, merci pour le favori. Je reste disponible.'] }, S); } catch (_) {}
    dit(typeof vu === 'string' && /je reste disponible/i.test(vu), 'X l’IA de Chrome choisie : SES exemples sont dans sa demande', String(vu).slice(0, 200)); }
  { const f = monter({ [LIGNE]: { v: 1, lot: null, ia: 'chrome' } }); let r = null; try { r = await envoi(f); } catch (e) { r = { err: String(e && e.message) }; }
    dit(f.appels.includes('chrome'), 'E il a CHOISI l’IA de Chrome, sans lot : c’est elle qui écrit pour cet article (le chemin d’avant)', { r, a: f.appels });
    const g = monter({ [LIGNE]: { v: 1, lot: { at: 1, offre: false, style: { adresse: 'vous' }, textes: ['Bonjour {pseudo}, ancien message d’une IA, à ne plus servir.'] } } }); let q = null; try { q = await envoi(g); } catch (e) { q = { err: String(e && e.message) }; }
    dit(q && D0.includes(q.modele), 'E un vieux lot écrit par une IA, sans choix posé : les messages de VRM le remplacent', q); }
  // ── T : le ton des RÉPONSES de l'IA dans Messages (src/reponseAcheteur.js `raTonIa`, recopié dans background.js) ──
  { const RA = await import('file://' + path.join(R, 'src/reponseAcheteur.js')), ton = typeof RA.raTonIa === 'function' ? RA.raTonIa : () => '';
    const mauvais = { 'Super !!! Merci !': 'ton_exclamations', 'Oui elle est dispo ! Foncez !': 'ton_exclamations', 'Bonjour. Oui. Elle est là. Merci. Bonne journée.': 'ton_long', 'Oui, elle est disponible, mais elle partira bientôt.': 'ton_pression', 'Yes, hurry, last chance.': 'ton_pression' };
    const r = Object.entries(mauvais).filter(([t, k]) => ton(t) !== k);
    dit(!r.length && ton('Bonjour, oui, elle est toujours disponible. Je peux l’expédier rapidement.') === '', 'T réponses de l’IA : un « ! » au plus, trois phrases au plus, aucune pression ; le ton simple passe', r);
    const f = monter(); let n = 0; f.ctx.raDemanderIA = async () => { n++; return { texte: 'Oui elle est dispo !! Foncez, elle partira bientôt !' }; };
    const faits = f.ctx.raFaitsDe({ title: 'Blazer banc', size_title: '36', status: 'Bon état', price: { amount: '49' } }).faits;
    let x = null; try { x = await f.ctx.raRediger({ plan: { geste: 'repondre', type: 'autre', question: 'Le tissu est doux ?', langue: 'fr', sansIA: false }, faits, messages: [], pseudo: 'lea', R: { profil: 'gentil' }, deja: [], auto: true, contexteTexte: '', regles: [], article: '1' }); } catch (e) { x = { err: String(e && e.message) }; }
    dit(n === 1 && x && x.texte === null && /^filtre_ton_/.test(String(x.raison)), 'T l’extension : une réponse de l’IA trop expressive ne part pas, la raison est dite', x); }
  if (process.argv.includes('--mutation')) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'favecrits-')), src = fs.readFileSync(path.join(R, 'src/favorisIa.js'), 'utf8');
    const muts = [['pression', (s) => s.replace('if (PRESSION_FAVORI.test(t)) return false;', '')], ['défaut IA', (s) => s.replace("const sourceLotFavori = (choix) => (choix === 'chrome' || choix === 'vrm' ? choix : 'ecrit');", "const sourceLotFavori = (choix) => (choix === 'chrome' ? choix : 'vrm');")]];
    for (const [nom, f] of muts) {
      const m = f(src); if (m === src) { console.log('  ❌ mutation « ' + nom + ' » : rien à muter'); ko++; continue; }
      fs.writeFileSync(path.join(dir, 'favorisIa.js'), m);
      const bg = fs.readFileSync(BG, 'utf8'), a = bg.indexOf('// <favoris-ia-regle>'), b = bg.indexOf('// </favoris-ia-regle>'), ma = m.indexOf('// <favoris-ia-regle>'), mb = m.indexOf('// </favoris-ia-regle>');
      fs.writeFileSync(path.join(dir, 'background.js'), bg.slice(0, a) + m.slice(ma, mb) + bg.slice(b));
      const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { AUDIT_SRC: path.join(dir, 'favorisIa.js'), AUDIT_BG: path.join(dir, 'background.js') }), encoding: 'utf8' });
      dit(r.status !== 0, 'mutation « ' + nom + ' » : l’audit devient rouge');
    }
  }
  console.log(ko ? `\n❌ audit-favoris-ecrits : ${ko} rouge(s)` : '\n✅ audit-favoris-ecrits : tout est vert');
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌', e && e.stack); process.exitCode = 1; });
