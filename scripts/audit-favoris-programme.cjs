#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES FAVORIS DANS MESSAGES : « PROGRAMMER POUR LA PROCHAINE FOIS » (21 déc., lot messages-favoris-21dec)
//  Julien : « la prochaine fois, tu envoies ce message si la personne n'a pas déjà envoyé de message entre-temps ».
//   A. la règle `trierProgramme` (src/messages/favorisMessages.js, exécutée) : une personne qui a écrit APRÈS la programmation
//      ⇒ rien ; liste des conversations pas lue, ratée ou trop vieille, ou personne sans identifiant ⇒ « pas su », RIEN ne part ;
//      un programme de plus de 7 jours ne part plus ; l'identité est l'identifiant Vinted (jamais le pseudo).
//   B. `programmer` : SON clic, 15 au plus, cochables seulement, texte vide ⇒ ses modèles (null), 2000 caractères au plus.
//   C. la 2ᵉ garde, dans l'extension (le VRAI background.js, fonction extraite et exécutée) : `messagesEcritsMessagerie` compte
//      le message de l'ACHETEUR et son offre ; une conversation illisible rend −1 (⇒ `fil_non_relu`, rien ne part).
//   D. la porte : l'écran n'envoie QUE par la file existante (`deposer('favoris', …, true)` ⇒ `envoyerGeste`, porte
//      `peutAgir`), jamais `fetch` vers Vinted ni vers la file ; extension pas connectée ⇒ « Envoyer » éteint (data-vmf-permis="non")
//      avec la raison ; « Envoyé » n'est dit qu'à un envoi RELU (état `envoye` de la file) ; les bornes ne bougent pas
//      (PROGRAMME_MAX = PILOTE_MAX = 15 ; rythme 20–60 s de api/_lib/favoris-file.js inchangé).
//  --mutation : chaque règle retirée ⇒ ROUGE. Aucune donnée réelle (identifiants inventés).
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const { chargerModule } = require('./_module-mute.cjs');
const RACINE = path.join(__dirname, '..');
const FICHIER = path.join(RACINE, 'src/messages/favorisMessages.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const MUTATION = process.argv.includes('--mutation');

// Extrait une fonction de premier niveau du vrai background.js (accolades équilibrées, chaînes et regex ignorées au mieux).
function extraire(src, nom) {
  const i = src.indexOf(`\nfunction ${nom}(`);
  if (i < 0) throw new Error('fonction introuvable : ' + nom);
  let j = src.indexOf('{', i), p = 0, k = j;
  for (; k < src.length; k++) { const c = src[k]; if (c === '{') p++; else if (c === '}') { p--; if (!p) break; } }
  return src.slice(i + 1, k + 1);
}
function fondMessages(bg) {
  const code = ['montantMessageOffre', 'auteurMessageFavori', 'messagesEcritsMessagerie'].map((n) => extraire(bg, n)).join('\n');
  const ctx = vm.createContext({});
  vm.runInContext(code + '\nthis.messagesEcritsMessagerie = messagesEcritsMessagerie;', ctx);
  return ctx;
}

async function verifier(M, S, bgCtx) {
  const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d: d == null ? '' : String(d) });
  const T0 = 1_766_300_000_000, min = 60000;
  const prog = { v: 1, uid: '111', at: T0, texte: 'Bonjour', cibles: [
    { id: 'n1', personne: '9001' }, { id: 'n2', personne: '9002' }, { id: 'n3', personne: '9003' }, { id: 'n4', personne: '' }] };
  const conv = { lueA: T0 + 60 * min, liste: [{ personne: '9001', at: T0 + 30 * min }, { personne: '9002', at: T0 - 30 * min }] };
  const t = M.trierProgramme(prog, conv, T0 + 70 * min);
  dit(t.ecrit.join() === 'n1', 'A1 a écrit APRÈS la programmation ⇒ rien n\'est envoyé', JSON.stringify(t));
  dit(t.envoyer.join() === 'n2,n3', 'A2 conversation plus ancienne que le programme, ou aucune ⇒ envoyé', JSON.stringify(t));
  dit(t.pasSu.join() === 'n4', 'A3 personne sans identifiant ⇒ « pas su », rien ne part', JSON.stringify(t));
  for (const [nom, c] of [['pas encore lue', undefined], ['lecture ratée', null], ['lue il y a 2 h', { ...conv, lueA: T0 - 60 * min }]]) {
    const x = M.trierProgramme(prog, c, T0 + 70 * min);
    dit(!x.envoyer.length && x.pasSu.length === 4, `A4 liste des conversations ${nom} ⇒ « pas su » pour tous, rien ne part`, JSON.stringify(x));
  }
  const vieux = M.trierProgramme(prog, conv, T0 + 8 * 864e5);
  dit(vieux.perime && !vieux.envoyer.length, 'A5 programme de plus de 7 jours ⇒ ne part plus (dit)', JSON.stringify(vieux));
  const pseudo = M.trierProgramme({ ...prog, cibles: [{ id: 'p', personne: '9009', pseudo: 'jeanne' }] }, { lueA: T0 + 60 * min, liste: [{ personne: '7777', pseudo: 'jeanne', at: T0 + 10 * min }] }, T0 + 70 * min);
  dit(pseudo.envoyer.join() === 'p', 'A6 l\'identité est l\'identifiant Vinted, jamais le pseudo', JSON.stringify(pseudo));
  // B.
  const ch = Array.from({ length: 20 }, (_, i) => ({ id: 'f' + i, acheteurId: String(9100 + i), cochable: i !== 3, itemId: '5' + i }));
  const p = M.programmer({ uid: '111', texte: '  ', choisis: ch, maintenant: T0 });
  dit(p && p.cibles.length === 15 && !p.cibles.some((c) => c.id === 'f3') && p.texte === null && p.at === T0, 'B1 15 au plus, cochables seulement, texte vide ⇒ ses modèles', p && JSON.stringify({ n: p.cibles.length, texte: p.texte }));
  dit(M.programmer({ uid: '111', texte: 'x'.repeat(2001), choisis: ch }) === null && M.programmer({ uid: 'abc', choisis: ch }) === null && M.programmer({ uid: '111', choisis: [] }) === null, 'B2 rien de valide ⇒ aucun programme', '');
  dit(M.PROGRAMME_MAX === 15 && /PILOTE_MAX\s*=\s*15\b/.test(S.pilote), 'B3 la borne d\'un envoi reste 15 (= PILOTE_MAX)', M.PROGRAMME_MAX);
  // C. la 2ᵉ garde de l'extension
  const ecrits = (l) => bgCtx.messagesEcritsMessagerie(l, '111');
  dit(ecrits([{ entity_type: 'message', content: 'Bonjour, toujours dispo ?', user_id: 9001 }]) > 0, 'C1 extension : le message de l\'acheteur compte (rien ne part par-dessus)', '');
  dit(ecrits([{ entity_type: 'offer_request_message', entity: { price: { amount: '40.0' } } }]) > 0, 'C2 extension : l\'offre de l\'acheteur compte', '');
  dit(ecrits(null) < 0, 'C3 extension : conversation illisible ⇒ −1 (« pas su », rien ne part)', '');
  dit(ecrits([{ entity_type: 'status_message', content: '' }]) === 0, 'C4 extension : un message du système ne compte pas', '');
  dit(/fil_non_relu/.test(S.bg) && /conversation_deja_contactee/.test(S.bg), 'C5 extension : les raisons « fil_non_relu » et « conversation_deja_contactee » existent', '');
  // D. la porte et l'envoi
  const fm = sansCommentaires(S.fm), pf = sansCommentaires(S.pf);
  dit(!/fetch\(|envoyerGeste|vinted\.fr|\/api\//.test(fm), 'D1 l\'écran des favoris n\'envoie rien lui-même (ni fetch, ni Vinted, ni la file)', '');
  dit(/deposer\('favoris',\s*\{\s*ids,/.test(pf) && /const deposer = async[\s\S]{0,600}envoyerGeste\(/.test(pf), 'D2 l\'envoi programmé passe par la MÊME commande (deposer ⇒ envoyerGeste, porte peutAgir)', '');
  dit(/passerProgramme\(\{ programme, conversations: conv, cochables:/.test(pf) && /trierProgramme\(programme,\s*conversations,/.test(S.regle) && /const ids = t\.envoyer\.filter/.test(S.regle) && /lotsParTexte\(programme, ids\)/.test(S.regle), 'D3 la commande ne part qu\'aux personnes que la règle laisse passer', '');
  dit(/if \(!vueMessages \|\| !programme \|\| p\.porte/.test(pf), 'D4 porte fermée ⇒ le programme attend (rien ne part)', '');
  dit(/indisponible=\{!porteOk \|\| /.test(fm) && /'data-vmf-permis': porteOk && n \? 'oui' : 'non'/.test(fm), 'D5 extension pas connectée ⇒ « Envoyer » visible, éteint, la raison dite', '');
  dit(/const relus = S\.envoyes\.filter\(\(x\) => x\.etat === 'envoye'\)/.test(fm) && /some\(\(id\) => !vus\.has\(id\)\)/.test(fm) && /etatBouton === 'envoye'/.test(fm), 'D6 « Envoyé » et l\'avion seulement quand la file RELIT un envoi', '');
  dit(S.file.includes('export const RYTHMES_FAVORIS=Object.freeze({normal:Object.freeze([40000,90000]),prudent:Object.freeze([120000,240000])});') && S.file.includes('export const PLAGE_BORNES_MS=Object.freeze([20000,240000]);')
    && /pauseMin:\s*20\b/.test(S.cadence) && /pauseMax:\s*60\b/.test(S.cadence), 'D7 rythmes et bornes inchangés (file : 40–90 s / 2–4 min, plage 20 s–4 min ; cadence par défaut 20–60 s)', '');
  return res;
}

(async () => {
  const S = { regle: sansCommentaires(lire('src/messages/favorisMessages.js')), pilote: lire('src/favorisPilote/pilote.js'), bg: lire('vinted-sync-extension/background.js'), fm: lire('src/messages/FavorisMessages.jsx'), pf: lire('src/favorisPilote/PiloteFavoris.jsx'), file: lire('api/_lib/favoris-file.js'), cadence: lire('src/reglagesAutoLigne.js') };
  const bgCtx = fondMessages(S.bg);
  const res = await verifier(await chargerModule(FICHIER), S, bgCtx);
  let rouges = 0;
  for (const r of res) { console.log(`${r.ok ? '✅' : '❌'} ${r.quoi}${r.ok ? '' : '  → ' + r.d}`); if (!r.ok) rouges++; }
  if (MUTATION) {
    const muts = [
      ['« a écrit entre-temps » retiré', [['(bouge ? out.ecrit : out.envoyer).push(c.id);', 'out.envoyer.push(c.id);']], /^A1/],
      ['« pas su » vaut oui', [['if (!lue || !c.personne) { out.pasSu.push(c.id); continue; }', 'if (!c.personne) { out.pasSu.push(c.id); continue; }']], /^A4/],
      ['liste périmée acceptée', [['&& maintenant - Number(conversations.lueA) <= LISTE_FRAICHE_MS', '']], /^A4/],
      ['programme sans âge', [['if (maintenant - Number(programme.at || 0) > PROGRAMME_VIE_MS) { out.perime = true; return out; }', '']], /^A5/],
      ['borne relevée', [['export const PROGRAMME_MAX = 15;', 'export const PROGRAMME_MAX = 20;']], /^B1|^B3/],
    ];
    for (const [nom, m, attendu] of muts) {
      let r; try { r = await verifier(await chargerModule(FICHIER, m), S, bgCtx); } catch (e) { r = [{ ok: false, quoi: 'A4 B1 B3 A1 A5 levée : ' + e.message }]; }
      const rouge = r.filter((x) => !x.ok && (attendu.test(x.quoi) || / levée : /.test(x.quoi)));
      console.log(`${rouge.length ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge`); if (!rouge.length) rouges++;
    }
    const sMut = [
      ['envoi direct par fetch', { fm: S.fm.replace('export default function FavorisMessages', "const x = () => fetch('/api/compte');\nexport default function FavorisMessages") }, /^D1/],
      ['programme sans la règle', { regle: S.regle.replace('const ids = t.envoyer.filter', 'const ids = programme.cibles.map((c) => c.id).filter') }, /^D3/],
      ['bouton allumé sans porte', { fm: S.fm.replace('indisponible={!porteOk || ', 'indisponible={') }, /^D5/],
      ['porte ignorée', { pf: S.pf.replace('if (!vueMessages || !programme || p.porte', 'if (!vueMessages || !programme') }, /^D4/],
      ['« Envoyé » au toucher', { fm: S.fm.replace("const relus = S.envoyes.filter((x) => x.etat === 'envoye')", "const relus = S.envoyes.filter((x) => x.etat === 'attente')") }, /^D6/],
      ['l\'acheteur ne compte plus (extension)', { bgMut: true }, /^C1/],
    ];
    for (const [nom, o, attendu] of sMut) {
      let ctx = bgCtx;
      if (o.bgMut) ctx = fondMessages(S.bg.replace("if (/^(message|text|text_message|user_message|reply)$/.test(t)) { n++; continue; }", "if (/^(message|text|text_message|user_message|reply)$/.test(t)) { continue; }"));
      const r = await verifier(await chargerModule(FICHIER), { ...S, ...o }, ctx);
      const rouge = r.filter((x) => !x.ok && attendu.test(x.quoi));
      console.log(`${rouge.length ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge`); if (!rouge.length) rouges++;
    }
  }
  console.log(rouges ? `\n❌ audit-favoris-programme : ${rouges} rouge(s)` : '\n✅ audit-favoris-programme : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
