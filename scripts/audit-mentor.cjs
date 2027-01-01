#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « LE CONSEILLER » (15 déc. 2026) — chaque manque NOMMÉ a sa raison et son geste ; rien quand la donnée est là
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « je peux voir l'achat… mais pas la facture. Montre-le à l'utilisateur pour lui dire de connecter son
// adresse mail » ; « tu dois me remplacer en tant que mentor » ; « chaque cas mène à un vrai geste » ; « prends le petit robot ».
// Cet audit EXÉCUTE la règle pure (src/mentor/regle.js, src/mentor/mention.js) et lit le branchement :
//   A. la règle du reçu : le reçu là ⇒ rien ; « pas su » ⇒ rien (jamais « pas de boîte » inventé) ; boîte pas reliée, compte
//      muet, achat d'avant la boîte, reçu attendu : chacun son état ; un achat annulé ne se justifie pas ; la boîte « reliée »
//      seulement sur une preuve (adresse retenue, ou un e-mail déjà reçu) ;
//   B. chaque état nommé a SA phrase (≤ 8 mots, 5 langues), SA raison (« Pourquoi ? », 5 langues) et SON geste ; le résumé de
//      Factures ne compte que les manques de connexion ; rien quand il n'y en a pas ;
//   C. le branchement : les lignes d'Achats portent l'état (par SON n° de transaction), la ligne le dit (sans ligne de plus),
//      la fiche porte le conseiller, Factures porte LE résumé, une fois (il ne se répète pas d'un écran à l'autre) ;
//   D. le robot : les formes de celui de l'extension (vinted-sync-extension/vrm-capte.js), sans clignement ;
//   E. la finition : aucune position collante ni fixe, aucune transformation hors de l'entrée, mouvement réduit respecté,
//      touche de 44 px, aucune couleur interdite ;
//   F. les mots : ni « versement », ni « paire », ni invitation à écrire un N°.
//
//   node scripts/audit-mentor.cjs                  tout
//   node scripts/audit-mentor.cjs --mutation=NOM   une règle réaffaiblie (doit rougir)
//   node scripts/audit-mentor.cjs --prouve         chaque mutation doit rougir
//   node scripts/audit-mentor.cjs --arbre=DOSSIER  juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'recu-ignore': ['src/mentor/regle.js', "  if (recu) return 'la';", "  if (false) return 'la';"],
  'passu-accuse': ['src/mentor/regle.js', '  if (boite === null) return null;', "  if (boite === null) return 'sansBoite';"],
  'muet-ignore': ['src/mentor/regle.js', "  if (ligne && ligne.statut === 'muet') return 'compteMuet';", ''],
  'avant-ignore': ['src/mentor/regle.js', "  if (Number.isFinite(t) && Number.isFinite(debut) && t < debut) return 'avantBoite';", ''],
  'declaree-vaut-reliee': ['src/mentor/regle.js', "(a) => a && (a.retenue === true || a.etat === 'prouvee')", '(a) => a'],
  'annule-justifie': ['src/mentor/regle.js', '  if (ECHEC.test(str(achat.transaction_user_status))) return null;\n', ''],
  'resume-tout': ['src/mentor/regle.js', '(x) => x && ETATS_CONNEXION.includes(x.etat) &&', "(x) => x && x.etat !== 'la' &&"],
  'geste-perdu': ['src/mentor/regle.js', "  if (etat === 'avantBoite') return 'attestation';", ''],
  'mention-la': ['src/mentor/mention.js', "  if (etat === 'attendu') return tr('mentor.recu.mention.attendu');", "  if (etat === 'la') return tr('mentor.recu.mention');\n  if (etat === 'attendu') return tr('mentor.recu.mention.attendu');"],
  'resume-toujours': ['src/mentor/RecuAchat.jsx', '  if (!r || !r.n) return null;', '  if (!r) return null;'],
  'resume-deux-ecrans': ['src/ecrans/Comptabilite.jsx', "import { MentorRecuFiche } from '../mentor/RecuAchat.jsx';", "import { MentorRecuFiche, ResumeRecusFactures } from '../mentor/RecuAchat.jsx';\nconst __double = <ResumeRecusFactures lireAchats={() => []}/>;"],
  'ligne-sans-etat': ['src/ecrans/Comptabilite.jsx', 'return { cle: tx, o, tk, recuEtat,', 'return { cle: tx, o, tk,'],
  'robot-redessine': ['src/mentor/Robot.jsx', 'crane: { x: 3, y: 7, width: 38, height: 34, rx: 14 },', 'crane: { x: 2, y: 6, width: 40, height: 36, rx: 8 },'],
  'touche-collante': ['src/mentor/conseiller.css', '.mentor-touche { flex: none; min-height: 44px; }', '.mentor-touche { flex: none; min-height: 44px; position: sticky; left: 0; }'],
  'clignote': ['src/mentor/conseiller.css', '.mentor-robot { display: block; overflow: visible; }', '.mentor-robot { display: block; overflow: visible; animation: cligne 5.2s infinite; }'],
  'phrase-longue': ['src/i18n/langues/fr/mentor.js', '"mentor.recu.attendu": "Reçu pas encore arrivé."', '"mentor.recu.attendu": "Ton reçu n’est pas encore arrivé dans ta boîte, patience."'],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const brut = {};
const lire = (rel) => {
  if (brut[rel] !== undefined) return brut[rel];
  let s = null; try { s = fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { s = null; }
  if (s != null && mut && MUTATIONS[mut] && MUTATIONS[mut][0] === rel) {
    const [, de, a] = MUTATIONS[mut];
    if (!s.includes(de)) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    s = s.replace(de, a);
  }
  brut[rel] = s; return s;
};
if (mut && !MUTATIONS[mut]) { console.log('mutation inconnue : ' + mut); process.exit(2); }

(async () => {
  const srcRegle = lire('src/mentor/regle.js');
  dit(!!srcRegle, 'la règle existe : src/mentor/regle.js (le reçu d’un achat, le conseiller)');
  if (!srcRegle) { dit(false, 'sans la règle, aucun accompagnement ne peut se juger'); fin(); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-mentor-'));
  let R, M, langues = {};
  try {
    fs.writeFileSync(path.join(dir, 'regle.mjs'), srcRegle);
    R = await import(pathToFileURL(path.join(dir, 'regle.mjs')).href);
    const srcM = lire('src/mentor/mention.js') || '';
    fs.writeFileSync(path.join(dir, 'mention.mjs'), srcM.replace(/^import \{ tr \} from [^\n]*\n/m, 'const tr = (k) => k;\n'));
    M = await import(pathToFileURL(path.join(dir, 'mention.mjs')).href);
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const s = lire(`src/i18n/langues/${l}/mentor.js`);
      if (!s) { langues[l] = null; continue; }
      fs.writeFileSync(path.join(dir, `${l}.mjs`), s);
      langues[l] = (await import(pathToFileURL(path.join(dir, `${l}.mjs`)).href)).default;
    }
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  // ── A. La règle du reçu ────────────────────────────────────────────────────
  const T = Date.UTC(2026, 11, 15, 10);
  const jours = (j) => new Date(T - j * 86400000).toISOString();
  const achat = (o = {}) => ({ transaction_id: 812345678, date: jours(10), transaction_user_status: 'completed', _acc: { vinted_user_id: '111' }, ...o });
  const emailsLus = (o = {}) => ({ etat: 'lu', debut: jours(60), lignes: [{ uid: '111', statut: 'recoit' }, { uid: '222', statut: 'muet' }], ...o });
  const e = (o) => R.etatRecuAchat({ achat: achat(o.achat), recu: o.recu || null, recusLus: 'recusLus' in o ? o.recusLus : true, boite: 'boite' in o ? o.boite : true, emails: o.emails || emailsLus() });
  dit(e({ recu: { id: 'email_achat_1' } }) === 'la', 'A1 le reçu de CET achat est là ⇒ « la » (rien n’est dit)');
  dit(e({ boite: null }) === null, 'A2 la boîte « pas sue » ⇒ rien (jamais « pas reliée » inventé)', String(e({ boite: null })));
  dit(e({ boite: undefined }) === undefined, 'A2b la boîte en lecture ⇒ on attend (rien n’est dit)');
  dit(e({ recusLus: undefined }) === undefined && e({ recusLus: false }) === null, 'A2c les reçus en lecture ⇒ on attend ; pas lus ⇒ rien');
  dit(e({ boite: false }) === 'sansBoite', 'A3 aucune boîte reliée ⇒ « Pas de reçu, boîte e-mail pas reliée »', String(e({ boite: false })));
  dit(e({ achat: { _acc: { vinted_user_id: '222' } } }) === 'compteMuet', 'A4 boîte reliée mais compte muet (la règle des comptes muets) ⇒ « ce compte n’envoie aucun e-mail »', String(e({ achat: { _acc: { vinted_user_id: '222' } } })));
  dit(e({ achat: { date: jours(90) } }) === 'avantBoite', 'A5 un achat d’avant le premier e-mail reçu ⇒ son reçu ne viendra pas (« Attestation »)', String(e({ achat: { date: jours(90) } })));
  dit(e({}) === 'attendu', 'A6 boîte reliée, compte qui reçoit ⇒ « Reçu pas encore arrivé » (pas un problème de connexion)', String(e({})));
  dit(e({ achat: { transaction_user_status: 'failed' }, boite: false }) === null, 'A7 un achat annulé ou remboursé ne se justifie pas (rien n’est dit)');
  dit(R.etatRecuAchat({ achat: { title: 'sans n°' }, recu: null, boite: false, emails: emailsLus() }) === null, 'A7b un achat sans n° de transaction : rien (le reçu se relie par SON n° seulement)');
  { const b = R.boiteReliee;
    dit(b({ preuves: { ok: true, cloisonnee: true, adresses: { 'a@exemple.fr': { etat: 'envoye', retenue: false } } }, emails: { etat: 'lu', debut: null, lignes: [] } }) === false, 'A8 une adresse déclarée pas prouvée et aucun e-mail reçu ⇒ boîte PAS reliée');
    dit(b({ preuves: { ok: true, cloisonnee: true, adresses: { 'a@exemple.fr': { etat: 'prouvee', retenue: true } } }, emails: { etat: 'lu', debut: null, lignes: [] } }) === true, 'A8b une adresse prouvée ⇒ reliée');
    dit(b({ preuves: { ok: true, cloisonnee: true, adresses: {} }, emails: { etat: 'lu', debut: jours(3), lignes: [] } }) === true, 'A8c un e-mail déjà reçu (l’adresse VRM unique) ⇒ reliée');
    dit(b({ preuves: { ok: true, cloisonnee: false, adresses: {} }, emails: { etat: 'lu', debut: null } }) === true, 'A8d une seule boutique (base non cloisonnée) ⇒ reliée');
    dit(b({ preuves: null, emails: { etat: 'pasSu' } }) === null, 'A8e les deux lectures ratées ⇒ « pas su »');
    dit(b({ preuves: null, emails: { etat: 'lu', debut: null } }) === null, 'A8f une lecture ratée ⇒ jamais « pas reliée »');
    dit(b({ preuves: undefined, emails: { etat: 'encours' } }) === undefined, 'A8g en lecture ⇒ on attend'); }

  // ── B. Chaque manque nommé : sa phrase, sa raison, son geste ────────────────
  const nommes = R.ETATS_RECU.filter((x) => x !== 'la');
  for (const et of nommes) {
    const g = R.gesteRecu(et, { achat: achat({ date: jours(10) }), maintenant: T });
    dit(!!g, `B1 « ${et} » mène à un geste réel`, String(g));
    dit(!!M.mentionRecu(et), `B2 « ${et} » se dit sur la ligne`);
    for (const l of Object.keys(langues)) {
      const d = langues[l];
      if (!d) { dit(false, `B3 les phrases du conseiller existent en ${l} (src/i18n/langues/${l}/mentor.js)`); continue; }
      const p = d['mentor.recu.' + et], q = d['mentor.recu.p.' + et];
      dit(typeof p === 'string' && p.length > 0 && R.nbMots(p) <= R.MOTS_MAX, `B3 ${l} « ${et} » : une phrase de 8 mots au plus`, String(p));
      dit(typeof q === 'string' && q.length > 20, `B4 ${l} « ${et} » : sa raison sous « Pourquoi ? »`, String(q));
    }
  }
  dit(M.mentionRecu('la') === null && M.mentionRecu(null) === null && M.mentionRecu(undefined) === null, 'B5 le reçu là, ou « pas su » ⇒ aucune mention, aucun conseiller');
  dit(R.gesteRecu('attendu', { achat: achat({ date: jours(0.5) }), maintenant: T }) === null, 'B6 un achat d’il y a quelques heures : « Reçu pas encore arrivé » sans touche (il arrive)');
  for (const l of Object.keys(langues)) {
    const d = langues[l] || {};
    for (const k of ['mentor.recu.recevoir', 'mentor.recu.attestation', 'mentor.recu.mention', 'mentor.recu.mention.attendu']) dit(typeof d[k] === 'string' && R.nbMots(d[k]) <= 4, `B7 ${l} « ${k} » : un verbe court`, String(d[k]));
    const r = d['mentor.recus.resume'];
    dit(r && typeof r.one === 'string' && typeof r.other === 'string' && R.nbMots(r.other) <= R.MOTS_MAX && r.other.includes('{n}'), `B8 ${l} le résumé de Factures : son nombre, 8 mots au plus`, JSON.stringify(r));
  }
  { const L = [
      { achat: achat({ date: jours(3) }), etat: 'sansBoite' }, { achat: achat({ date: jours(4) }), etat: 'compteMuet' },
      { achat: achat({ date: jours(5) }), etat: 'attendu' }, { achat: achat({ date: jours(6) }), etat: 'avantBoite' }, { achat: achat({ date: jours(7) }), etat: 'la' }];
    const an = new Date(T).getUTCFullYear();
    const r = R.resumeRecus(L, { annee: an });
    dit(r && r.n === 2, 'B9 le résumé de Factures ne compte que les achats sans reçu FAUTE DE BOÎTE', JSON.stringify(r));
    dit(R.resumeRecus([{ achat: achat(), etat: 'la' }, { achat: achat(), etat: 'attendu' }], { annee: an }).n === 0, 'B10 tous les reçus là (ou attendus) ⇒ 0 : rien n’est montré');
    dit(R.resumeRecus([{ achat: achat(), etat: undefined }], { annee: an }) === undefined && R.resumeRecus(null) === null, 'B11 en lecture ⇒ on attend ; pas su ⇒ rien'); }

  // ── C. Le branchement ──────────────────────────────────────────────────────
  const compta = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  const comptaF = sansCommentaires(lire('src/ecrans/Compta.jsx'));
  const recuA = sansCommentaires(lire('src/mentor/RecuAchat.jsx'));
  const v3 = sansCommentaires(lire('src/natif/ecrans/AchatsV3.jsx'));
  const tab = sansCommentaires(lire('src/natif/ecrans/AchatsTableau.jsx'));
  dit(/const recuEtat = etatRecuAchat\(\{ achat: o, recu: Array\.isArray\(recusAchat\) \? receiptFor\(o\)/.test(compta) && /return \{ cle: tx, o, tk, recuEtat,/.test(compta), 'C1 chaque ligne d’Achats porte l’état de SON reçu (relié par SON n° : `receiptFor`)');
  dit(/useBoiteRecus\(accounts, curSub === 'achats'\)/.test(compta), 'C2 la boîte n’est lue que sur Achats (aucune lecture de plus ailleurs)');
  dit((compta.match(/<MentorRecuFiche lignes=\{lignesP\}\/>/g) || []).length === 2, 'C3 la fiche d’un achat porte le conseiller (vitrine et tableau)');
  dit(/mentionRecu\(l\.recuEtat, [lt]\.t\)/.test(v3) && /mentionRecu\(l\.recuEtat, [lt]\.t\)/.test(tab), 'C4 la ligne dit « Pas de reçu » (vitrine, tableau, carte du téléphone)');
  dit(/if \(!mentionRecu\(etat\)\) return null;/.test(recuA), 'C5 le conseiller d’un achat ne se montre pas quand le reçu est là');
  dit(/if \(!r \|\| !r\.n\) return null;/.test(recuA), 'C6 le résumé ne se montre pas quand rien ne manque (il disparaît SEUL)');
  { const tous = [];
    const parcourir = (d) => { for (const n of fs.readdirSync(path.join(arbre, d), { withFileTypes: true })) { const r = path.join(d, n.name); if (n.isDirectory()) { if (n.name !== 'i18n') parcourir(r); } else if (/\.(jsx?|mjs)$/.test(n.name)) tous.push(r); } };
    try { parcourir('src'); } catch (_) { /* rien */ }
    const ou = tous.filter((f) => /<ResumeRecusFactures\b/.test(sansCommentaires(lire(f))));
    dit(ou.length === 1 && ou[0] === path.join('src', 'ecrans', 'Compta.jsx'), 'C7 LE résumé vit sur Argent → Factures seulement (il ne se répète pas d’un écran à l’autre)', ou.join(', '));
    const cas = tous.flatMap((f) => [...sansCommentaires(lire(f)).matchAll(/<Conseiller\s+cas="([a-z-]+)"/g)].map((m) => m[1] + '@' + f));
    const parCas = {};
    for (const x of cas) { const [c, f] = x.split('@'); (parCas[c] = parCas[c] || new Set()).add(f); }
    dit(Object.keys(parCas).length > 0 && Object.keys(parCas).every((c) => R.CAS_MENTOR[c] && parCas[c].size === 1), 'C8 chaque cas du conseiller est déclaré (CAS_MENTOR) et rendu d’un seul endroit', JSON.stringify(Object.fromEntries(Object.entries(parCas).map(([k, v]) => [k, [...v]])))); }
  { // C9 : CHAQUE branche de Factures (téléphone v4, v2, celle d'avant) monte le résumé — jamais une seule.
    const inv = (/\nfunction Invoices\(([\s\S]*?)\n}\n/.exec(comptaF) || [])[1] || '';
    const branches = inv.split('data-argent-factures=""').slice(1).map((b) => b.split('\n  );')[0]);
    const sans = branches.filter((b) => !/<ResumeRecusFactures lireAchats=\{lireAchatsResumeRecus\}\/>/.test(b)).length;
    dit(branches.length >= 3 && !sans, 'C9 chaque branche de Factures monte le résumé', `${branches.length} branches, ${sans} sans`); }
  dit(/compteEcarteChoix\(o && o\._uid, h, \{\}\)/.test(comptaF), 'C10 un compte masqué n’entre pas dans le résumé');
  dit(/relierBoiteDe\(/.test(recuA) && /ouvrirEmailsRelier\('reception'\)/.test(recuA) && /generateAchatJustificatif\(achat/.test(recuA), 'C11 les gestes sont les VRAIS gestes : E-mails → Relier ma boîte, la boîte DE ce compte, l’attestation de VRM');
  dit(!/withOwner|modifierDonnee|method: 'POST'|save\(/.test(recuA + sansCommentaires(lire('src/mentor/useBoite.js'))), 'C12 le conseiller n’écrit rien');

  // ── D. Le robot de l'extension ─────────────────────────────────────────────
  { const ext = lire('vinted-sync-extension/vrm-capte.js') || '';
    const robot = sansCommentaires(lire('src/mentor/Robot.jsx') || '');
    const crane = /<rect class="crane" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"/.exec(ext);
    const yeux = [...ext.matchAll(/<rect class="oeil" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"/g)].slice(0, 2);
    const m = /crane: \{ x: ([\d.]+), y: ([\d.]+), width: ([\d.]+), height: ([\d.]+), rx: ([\d.]+) \}/.exec(robot);
    const my = [...robot.matchAll(/\{ x: ([\d.]+), y: ([\d.]+), width: ([\d.]+), height: ([\d.]+), rx: ([\d.]+) \}/g)].slice(1, 3);
    dit(!!crane && !!m && crane.slice(1).join() === m.slice(1).join(), 'D1 le crâne du robot = celui de l’extension', `${crane && crane.slice(1)} / ${m && m.slice(1)}`);
    dit(yeux.length === 2 && my.length === 2 && yeux.map((y) => y.slice(1).join()).join('|') === my.map((y) => y.slice(1).join()).join('|'), 'D2 les yeux du robot = ceux de l’extension');
    dit(/viewBox="0 0 44 44"/.test(robot) && /x1="22" y1="7" x2="22" y2="2.6"/.test(robot) && /cx="22" cy="2.4" r="2.2"/.test(robot), 'D3 l’antenne et le cadre (44 × 44) de l’extension');
    dit(!/cligne|animation/.test(robot), 'D4 le robot de l’app ne cligne pas'); }

  // ── E. La finition ─────────────────────────────────────────────────────────
  { const css = (lire('src/mentor/conseiller.css') || '').replace(/\/\*[\s\S]*?\*\//g, '');
    const horsEntree = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/, '').replace(/@keyframes[^{]*\{[^}]*\{[^}]*\}[^}]*\{[^}]*\}\s*\}/g, '');
    dit(!/position:\s*(sticky|fixed)/.test(css), 'E1 aucune position collante ni fixe : la bulle et sa touche suivent la page, jamais un défilement');
    dit(!/transform|animation|transition/.test(horsEntree), 'E2 aucune transformation, animation ni transition hors de l’entrée (rien ne bouge pendant un swipe)', (horsEntree.match(/.*(transform|animation|transition).*/) || [''])[0]);
    dit(/@media \(prefers-reduced-motion: no-preference\)/.test(css), 'E3 l’entrée n’existe qu’en mouvement non réduit');
    dit(!/height|max-height/.test((css.match(/@keyframes[\s\S]*?\}\s*\}/g) || []).join('')), 'E4 l’entrée n’anime aucune hauteur (rien ne saute)');
    dit(/\.mentor-touche \{[^}]*min-height: 44px/.test(css), 'E5 la touche fait 44 px');
    dit(!/#0068D6|#0071E3|#0A84FF|#409CFF|uppercase/i.test(css), 'E6 aucune couleur interdite, aucune capitale'); }

  // ── F. Les mots ────────────────────────────────────────────────────────────
  for (const l of Object.keys(langues)) {
    const t = JSON.stringify(langues[l] || {});
    if (l === 'fr') { dit(!/versement/i.test(t), 'F1 fr : jamais « versement » dans un texte visible'); dit(!/\bpaires?\b/i.test(t), 'F2 fr : « article », jamais « paire »'); }
    dit(!/(écri[st]|write|escrib|scriv|schreib)[^"]{0,30}(N°|number|número|numero|Nummer)/i.test(t), `F3 ${l} : aucune invitation à écrire un N°`);
  }
  fin();
})().catch((err) => { console.log('❌ l’audit a planté : ' + (err && err.stack || err)); process.exit(1); });
