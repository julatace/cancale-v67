#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'APP SUR IPHONE (27 déc. 2026, lot v18-iphone)
// ═════════════════════════════════════════════════════════════════════════════
// Julien, sur une offre acceptée et pas payée : « Il n'y a pas la moindre trace d'une vente, pourquoi il me dit d'envoyer la facture ? ».
//   F  la rangée « Facture » n'existe que pour une vente PROUVÉE (la VRAIE règle, exécutée) — et les deux composants passent par elle ;
//   P  en tête d'une conversation, le prix ACCEPTÉ, l'ancien barré ; l'état dans la carte de l'article ;
//   O  la pastille « Ouverture… » : au-dessus de la barre d'onglets, jamais pour un défilement, jamais sans fin ;
//   S  l'offre du fil : une seule surface, du côté de qui l'a faite ; le petit avatar n'est plus couvert par la marque du site ;
//   T  un toucher sur la copie d'un écran n'est jamais perdu, ni refait ailleurs que sur le même bouton ;
//   M  une seule gouttière.
// Le rendu (textes coupés, trous, boutons qui ne répondent pas) : scripts/bancs/iphone-sans-defaut.cjs. Données inventées.
// `--mutation` : chaque règle réaffaiblie doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.resolve(__dirname, '..');
const LUS = ['src/ventes/RetoursAssembles.jsx', 'src/facturePro/envoiAcheteur.js', 'src/FacturePro.jsx', 'src/FactureAcheteur.jsx', 'src/ecrans/Comptabilite.jsx', 'src/App.jsx', 'src/styles-chargement.css', 'src/messages/messages-21dec.css', 'src/messages/BulleOffre.jsx', 'src/natif/CompteV4.jsx', 'src/natif/v4.css', 'src/composants/AideEcran.jsx', 'src/toucherCopie.js', 'src/AttenteEcran.jsx', 'src/main.jsx', 'src/ecrans/VentesToutes.jsx', 'src/natif/ecrans/RetoursVentes.jsx', 'src/litiges/LitigesSite.jsx', 'src/litiges/montresVentes.js'];
const sansCom = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

async function controler(T) {
  const out = []; const dit = (c, l) => out.push([!!c, l]);
  const S = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, sansCom(v)]));
  // ── F ── la vraie règle, chargée depuis le texte donné (ses voisins viennent du dépôt).
  const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'v18-')); let V = null;
  try { const src = T['src/facturePro/envoiAcheteur.js'].replace(/from '(\.\.?\/[^']+)'/g, (m, p) => `from '${pathToFileURL(path.join(R, 'src/facturePro', p)).href}'`); fs.writeFileSync(path.join(d, 'm.mjs'), src); V = (await import(pathToFileURL(path.join(d, 'm.mjs')).href)).venteProuveePourFacture; } catch (_) { V = null; } finally { fs.rmSync(d, { recursive: true, force: true }); }
  const v = (o) => (typeof V === 'function' ? V({ tx: '900', ...o }) : 'absente');
  const tr = (statut, cote = 'seller', tx = '900') => ({ transaction_id: tx, statut, cote });
  dit(v({}) === false, 'F1 rien de lu ⇒ pas de facture');
  dit(v({ etatVinted: { cote: 'seller', statut: 1 } }) === false, 'F2 une offre acceptée, pas payée (état 1) ⇒ pas de facture');
  dit(v({ etatVinted: { cote: 'seller', statut: 230 } }) === true, 'F3 transaction payée, côté vendeur ⇒ facture');
  dit(v({ etatVinted: { cote: 'seller', statut: 520 } }) === false && v({ transactions: [tr(520)], mails: [{ transaction: '900' }] }) === false, 'F4 transaction annulée ⇒ pas de facture, même avec un e-mail de vente');
  dit(v({ etatVinted: { cote: 'buyer', statut: 230 } }) === false, 'F5 un ACHAT ⇒ pas de facture');
  dit(v({ etatVinted: { cote: '', statut: 230 } }) === false, 'F6 côté pas su ⇒ pas de facture');
  dit(v({ mails: [{ transaction: '900' }] }) === true && v({ mails: [{ transaction: '901' }] }) === false, 'F7 l’e-mail de vente de CE n° prouve la vente ; celui d’un autre n°, jamais');
  dit(v({ commandes: [{ transaction_id: '900', status: 'Bordereau envoyé' }] }) === true && v({ commandes: [{ transaction_id: '900', status: 'Commande annulée' }], mails: [{ transaction: '900' }] }) === false, 'F8 la liste des ventes : un état vivant ⇒ oui ; annulée ⇒ non, l’e-mail d’avant n’y change rien');
  dit(v({ commandes: [{ transaction_id: '900', status: '' }] }) === false && v({ commandes: [{ transaction_id: '901', status: 'Payée' }] }) === false, 'F9 sans état, ou la vente d’un autre n° ⇒ rien');
  dit(v({ emise: true, commandes: [{ transaction_id: '900', status: 'Commande annulée' }] }) === true, 'F10 une facture déjà émise se revoit toujours');
  dit((S['src/FacturePro.jsx'].match(/venteProuveePourFacture\(\{/g) || []).length >= 2, 'F11 les deux composants de facture passent par la règle');
  dit(/etatVinted:\s*l\.etatVinted/.test(S['src/FactureAcheteur.jsx']) && /etatVinted:\s*\{\s*cote:\s*tF\.current_user_side/.test(S['src/ecrans/Comptabilite.jsx']), 'F12 la conversation transmet l’état lu de SA transaction');
  // ── P ──
  const C = S['src/ecrans/Comptabilite.jsx'];
  dit(/prixAccepteDuFil=\(pc\)=>\{[^\n]*prixDe==='vente'\) return null;[^\n]*etatCarteOffre\(m\.offre\)==='acceptee'/.test(C), 'P1 le prix accepté : l’offre ACCEPTÉE la plus récente ; une vente lue garde son prix');
  dit(/data-fil-prix-avant=/.test(C) && /data-fil-prix-accepte=/.test(C), 'P2 le prix accepté s’écrit, l’ancien barré');
  dit(/etatNegoDuFil\(!!carteOffre\); return suivi&&!\(telV4Msg&&bandeauArticleDuFil\(\)\)/.test(C) && /vrm-chat-paire-etat/.test(C), 'P3 l’état de la négociation est dans la carte de l’article, jamais posé entre deux cartes');
  // ── O ──
  const A = S['src/App.jsx'], css = S['src/styles-chargement.css'];
  dit(/for \(const ev of \['click', 'keydown'\]\) window\.addEventListener\(ev, \(\) => \{ _dernierGesteMs/.test(A), 'O1 un défilement n’est pas un geste : la pastille répond à un vrai toucher');
  dit(/setTimeout\(fin, OUVERTURE_FIN_MS\)/.test(A) && /addEventListener\('vrm:aller', fin\)/.test(A) && /addEventListener\('popstate', fin\)/.test(A) && Number((/OUVERTURE_FIN_MS = (\d+)/.exec(A) || [])[1]) <= 12000, 'O2 elle part au changement d’écran, au retour, et au bout de 12 s au plus');
  dit(/bottom:\s*calc\(24px \+ var\(--vrm-pastille-barre/.test(css) && /--vrm-pastille-barre:\s*(\d+)px/.test(css) && Number(/--vrm-pastille-barre:\s*(\d+)px/.exec(css)[1]) >= 49, 'O3 au téléphone elle est au-dessus de la barre d’onglets (49 px)');
  dit(!/position: 'fixed'[^\n]*Ouverture…/.test(S['src/composants/AideEcran.jsx']) && /vrm-morceau-pastille/.test(S['src/composants/AideEcran.jsx']), 'O4 le « ? » a la même pastille, pas une seconde écrite à part');
  // ── S ──
  const M = S['src/messages/messages-21dec.css'];
  dit(/\.vmo\.vrm-chat-offer-event\s*\{[^}]*background:\s*none !important[^}]*border:\s*0 !important/.test(M) && /\.vmo-eux\.vrm-chat-offer-event\s*\{[^}]*align-self:\s*flex-start !important/.test(M), 'S1 l’enveloppe de l’offre ne peint rien ; celle de l’acheteur est à gauche');
  dit(/vmo-carte">[\s\S]*vmo-heure[\s\S]*\{gestes/.test(S['src/messages/BulleOffre.jsx']), 'S2 l’heure est DANS la carte, comme dans un message');
  dit(/horsPhoto=\{taille <= 22\}/.test(S['src/natif/CompteV4.jsx']) && /!petitSansPhoto && !aCote \? <i/.test(S['src/natif/CompteV4.jsx']), 'S3 sur un avatar de 22 px, la marque du site est à côté, jamais posée dessus');
  dit(/\.vrm-chat-overlay \.vrm-chat-panel\s*\{\s*padding-bottom:\s*0 !important/.test(M), 'S4 la zone du bas de l’iPhone n’est comptée qu’une fois sous le champ');
  // ── T ── un toucher sur la copie d'un écran : la vraie règle, sur de faux boutons.
  let K = null; { const d2 = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'v18t-')); try { fs.writeFileSync(path.join(d2, 'm.mjs'), T['src/toucherCopie.js']); K = await import(pathToFileURL(path.join(d2, 'm.mjs')).href); } catch (_) { K = null; } finally { fs.rmSync(d2, { recursive: true, force: true }); } }
  const el = (texte, at = {}, parent = null, copie = false) => { const L = Object.entries(at).map(([name, value]) => ({ name, value })); return { tagName: 'BUTTON', attributes: L, textContent: texte, parentElement: parent, isConnected: true, disabled: false, getAttribute: (n) => (at[n] == null ? null : at[n]), closest: () => (copie ? {} : null) }; };
  const doc = (L) => ({ querySelectorAll: () => L }); global.document = { body: null };
  const rangA = el('', { 'data-ligne': 'v:900001' }), rangB = el('', { 'data-ligne': 'v:900002' });
  const sig = K && K.signature(el('Ouvrir', { 'data-g': 'ouvrir' }, rangA), null), vraiA = el('Ouvrir', { 'data-g': 'ouvrir' }, rangA), vraiB = el('Ouvrir', { 'data-g': 'ouvrir' }, rangB);
  dit(K && K.memeBouton(sig, doc([vraiB, vraiA])) === vraiA, 'T1 le toucher est refait sur le même bouton, dans la même rangée');
  dit(K && K.memeBouton(sig, doc([vraiB])) === null && K.memeBouton(sig, doc([vraiA, el('Ouvrir', { 'data-g': 'ouvrir' }, rangA)])) === null && K.memeBouton(sig, doc([el('Ouvrir', { 'data-g': 'ouvrir' }, rangA, true)])) === null, 'T2 une autre rangée, deux candidats, ou une copie ⇒ rien n’est touché');
  dit(K && K.memeBouton(K.signature(el('À répondre 7', { 'data-v': 'rep' }), null), doc([el('À répondre 13', { 'data-v': 'rep' }), el('Non lues 13', { 'data-v': 'rep2' })])) !== null, 'T3 un nombre qui a changé n’empêche pas de reconnaître le bouton');
  dit(K && ['Supprimer', 'Envoyer', 'Accepter l’offre', 'Publier', 'Imprimer 2 bordereaux', 'Delete', 'Löschen', 'Rifiuta'].every((t) => K.engage(el(t))) && !K.engage(el('À retirer 3', { 'aria-pressed': 'false' })) && !['Terminées 12', 'Filtres', 'Stock', 'En route'].some((t) => K.engage(el(t))), 'T4 un geste qui engage n’est jamais refait tout seul ; une navigation, oui');
  dit(/import '\.\/toucherCopie\.js'/.test(S['src/main.jsx']) && /touchee > 0 && hotePlein && \(tout \|\| touchee > 1\)/.test(S['src/AttenteEcran.jsx']) && Number((/PLAFOND_TOUCHEE_MS = (\d+)/.exec(S['src/AttenteEcran.jsx']) || [])[1]) <= 5000, 'T5 la copie touchée cède la place à l’écran vrai (5 s au plus)');
  // ── R ── Ventes : un retour, un litige = UNE carte, par n° de transaction.
  dit(/!dejaHaut\.has\(l\.site === 'vinted' \? String\(l\.id\) : l\.site \+ ':' \+ l\.id\)/.test(S['src/ecrans/VentesToutes.jsx']) && /usePublierMontrees\(ouvert && [^\n]*\.map\(\(r\) => r\.montre \|\| r\.tx\)/.test(S['src/natif/ecrans/RetoursVentes.jsx']) && /usePublierMontrees\(vus\.flatMap\([^\n]*identite\.sorte === 'transaction'/.test(S['src/ventes/RetoursAssembles.jsx']), 'R1 une vente déjà montrée par sa carte de retour ou de litige n’a pas une seconde rangée (n° de transaction)');
  dit(!/titre/.test(S['src/litiges/montresVentes.js']) && /par\.delete\(id\)/.test(S['src/litiges/montresVentes.js']), 'R2 jamais par titre ; la carte repliée rend sa rangée');
  // ── M ──
  const v4 = S['src/natif/v4.css'];
  dit(/\[data-ecran="journee"\]\s*\{\s*--n-gouttiere:\s*22px/.test(v4) && /\.n-v4-col\s*\{[^}]*padding:\s*0 var\(--n-gouttiere, 16px\)/.test(v4) && /\.n-v3-pilules\s*\{\s*padding:\s*0 var\(--n-gouttiere, 16px\)/.test(v4), 'M1 une seule gouttière (16) ; Aujourd’hui garde la sienne (22)');
  return out;
}
const MUT = [
  ['src/facturePro/envoiAcheteur.js', 'x.n >= 200 && x.n < 500', 'x.n >= 1 && x.n < 500'],
  ['src/facturePro/envoiAcheteur.js', "x.cote === 'buyer' || x.n >= 500", 'false'],
  ['src/facturePro/envoiAcheteur.js', "x.cote === 'seller' && x.n >= 200", 'x.n >= 200'],
  ['src/facturePro/envoiAcheteur.js', 'if (c.length) return !c.some(annulee);', 'if (c.length) return true;'],
  ['src/facturePro/envoiAcheteur.js', 'm && txt(m.transaction) === t)) return true', 'm)) return true'],
  ['src/facturePro/envoiAcheteur.js', '  if (emise) return true;\n  const t = txt(tx); if (!t) return false;\n  const c', '  const t = txt(tx); if (!t) return false;\n  const c'],
  ['src/FacturePro.jsx', '  if (!venteProuveePourFacture({', '  if (false && !({'],
  ['src/ecrans/Comptabilite.jsx', ', etatVinted: { cote: tF.current_user_side', ', autre: { cote: tF.current_user_side'],
  ['src/ecrans/Comptabilite.jsx', "etatCarteOffre(m.offre)==='acceptee'", 'true'],
  ['src/ecrans/Comptabilite.jsx', 'return suivi&&!(telV4Msg&&bandeauArticleDuFil())', 'return suivi'],
  ['src/App.jsx', "for (const ev of ['click', 'keydown'])", "for (const ev of ['pointerdown', 'keydown', 'touchstart'])"],
  ['src/App.jsx', 'b = setTimeout(fin, OUVERTURE_FIN_MS)', 'b = 0'],
  ['src/styles-chargement.css', '--vrm-pastille-barre: 56px', '--vrm-pastille-barre: 0px'],
  ['src/toucherCopie.js', 's.rangee === sig.rangee', 'true'],
  ['src/toucherCopie.js', 'c.length === 1 ? c[0] : null', 'c[0] || null'],
  ['src/toucherCopie.js', "&& !e.closest(exclure)", ''],
  ['src/toucherCopie.js', 'RE_ENGAGE.test(nomDe(e))', 'false'],
  ['src/AttenteEcran.jsx', '(touchee > 0 && hotePlein && (tout || touchee > 1)) || ', ''],
  ['src/main.jsx', "import './toucherCopie.js';", ''],
  ['src/ecrans/VentesToutes.jsx', 'dejaHaut.has(String(l.id))', 'dejaHaut.has(String(l.titre))'],
  ['src/litiges/montresVentes.js', 'par.delete(id);', ''],
  ['src/messages/messages-21dec.css', 'align-self: flex-start !important', 'align-self: center !important'],
  ['src/natif/CompteV4.jsx', 'horsPhoto={taille <= 22}', ''],
  ['src/natif/v4.css', '.n-v4-col { display: block !important; padding: 0 var(--n-gouttiere, 16px)', '.n-v4-col { display: block !important; padding: 0 22px'],
];
(async () => {
  const T = Object.fromEntries(LUS.map((f) => [f, fs.readFileSync(path.join(R, f), 'utf8')]));
  const r = await controler(T); let ko = 0;
  for (const [ok, l] of r) { console.log((ok ? '✅ ' : '❌ ') + l); if (!ok) ko++; }
  if (process.argv.includes('--mutation')) for (const [f, a, b] of MUT) {
    if (!T[f].includes(a)) { console.log('❌ mutation introuvable : ' + f + ' · ' + a.slice(0, 60)); ko++; continue; }
    const rouge = (await controler({ ...T, [f]: T[f].replace(a, b) })).filter(([ok]) => !ok).map(([, l]) => l.split(' ')[0]);
    if (rouge.length) console.log('✅ mutation rouge (' + rouge.join(', ') + ') : ' + a.slice(0, 60).replace(/\n/g, ' ')); else { console.log('❌ mutation restée VERTE : ' + a.slice(0, 80)); ko++; }
  }
  console.log(ko ? `❌ ${ko} rouge(s)` : '✅ iPhone : règles tenues'); process.exit(ko ? 1 : 0);
})();
