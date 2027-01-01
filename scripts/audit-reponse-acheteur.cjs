#!/usr/bin/env node
// audit-reponse-acheteur (22 déc., `reponsesia`) — RÉPONDRE AUX ACHETEURS AVEC L'IA DE CHROME, ET NÉGOCIER PAR PALIERS.
// Exécute la règle <reponse-acheteur-regle> TELLE QU'ELLE EST DANS background.js, puis `raTick` lui-même (vrai fond, fausse base,
// faux modèle de Chrome, gestes comptés) :
//  R1 copies identiques (src/reponseAcheteur.js ⇄ background.js ; --recopie) ;
//  R2 LES MARCHES : 60 € / plancher 45 € / 4 tours ⇒ 57 → 54 → 51 → 48 (puis 45, « dernier prix ») ; strictement décroissantes,
//     jamais sous le plancher, jamais un saut direct au plancher, au plus N tours ;
//  R3 LA NÉGOCIATION, 1 000 tirages avec un faux acheteur qui propose n'importe quoi : aucune offre sous le plancher, aucune contre-
//     offre sous sa proposition ni au-dessus d'une déjà faite, suite strictement décroissante, aucun refus sec, après le dernier
//     prix ⇒ à Julien ; sans plancher ⇒ rien d'automatique ;
//  R4 LE MONTANT ÉCRIT : retenu seulement lu IDENTIQUE par l'IA et la règle ; désaccord / ambiguïté ⇒ jamais une offre à ce montant ;
//  R5 LE FILTRE (« n'invente rien ») : lien, e-mail, téléphone, paiement hors Vinted, chiffre, délai, état ou authenticité absents
//     de l'annonce, montant différent de l'offre ⇒ refusés ; 2 000 sorties d'un faux modèle au hasard : rien d'interdit ne passe ;
//  R6 LA VARIÉTÉ : 20 tirages pour la même question ⇒ 20 textes différents, le BON montant dans chacun, tous filtrés ;
//  R7 CE QUI VA À JULIEN : lot, litige, retour, message agressif, hors Vinted, dispo pas prouvée, info absente ; en automatique sans IA
//     seules « dispo » prouvée et la négociation peuvent partir ;
//  R8 LE FOND : éteint par défaut ⇒ rien ; ESSAI ⇒ « j'aurais envoyé », AUCUN geste ; une seule action par message ; « dernier prix ? »
//     ⇒ offre au 1er palier ; sans plancher ⇒ rien ; montant lu différemment par l'IA ⇒ jamais ce montant ; captcha ⇒ aucun geste,
//     arrêt ; texte de l'IA qui invente ⇒ rien ne part ; deux articles / deux acheteurs ⇒ deux réponses différentes, avec les vrais détails.
// --prouve : chaque garde affaiblie dans une copie ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const F_SRC = path.join(R, 'src/reponseAcheteur.js'), F_BG = path.join(R, 'vinted-sync-extension/background.js');
const DEB = '// <reponse-acheteur-regle>', FIN = '// </reponse-acheteur-regle>';
const bloc = (t, a = DEB, b = FIN) => { const i = t.indexOf(a), j = t.indexOf(b); return i < 0 || j < 0 ? null : t.slice(i, j + b.length); };
// (22 déc., train ext 12) Les mots et formulations en 5 langues : bloc <reponse-acheteur-langues> (src/i18n/), recopié lui aussi, avant la règle.
const F_LANGUES = path.join(R, 'src/i18n/reponsesAcheteurLangues.js');
const DEB_L = '// <reponse-acheteur-langues>', FIN_L = '// </reponse-acheteur-langues>';
// (train ext 14) SON réglage : bloc <reponse-acheteur-reglage> (src/reponseAcheteurReglage.js), recopié lui aussi, avant la règle.
const F_REGLAGE = path.join(R, 'src/reponseAcheteurReglage.js'), DEB_G = '// <reponse-acheteur-reglage>', FIN_G = '// </reponse-acheteur-reglage>';
if (process.argv.includes('--recopie')) {
  const b = bloc(fs.readFileSync(F_SRC, 'utf8')), bl = bloc(fs.readFileSync(F_LANGUES, 'utf8'), DEB_L, FIN_L); let bg = fs.readFileSync(F_BG, 'utf8'); const vieux = bloc(bg), vieuxL = bloc(bg, DEB_L, FIN_L);
  if (!b || !vieux || !bl || !vieuxL) { console.log('❌ bloc introuvable'); process.exit(1); }
  bg = bg.replace(vieuxL, () => bl); bg = bg.replace(bloc(bg), () => b);
  const bgR = bloc(fs.readFileSync(F_REGLAGE, 'utf8'), DEB_G, FIN_G), vieuxR = bloc(bg, DEB_G, FIN_G); if (!bgR || !vieuxR) { console.log('❌ bloc <reponse-acheteur-reglage> introuvable'); process.exit(1); } bg = bg.replace(vieuxR, () => bgR);
  fs.writeFileSync(F_BG, bg); console.log('✅ blocs <reponse-acheteur-langues> <reponse-acheteur-regle> recopiés dans background.js'); process.exit(0);
}
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
// R1b/R1c (31 déc., poids du démarrage) : le plancher et le rôle lus AU DÉMARRAGE (src/plancherReponse.js, src/roleConv.js) = ceux de la règle.
{ const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8'), src = lire('src/reponseAcheteur.js');
  const A = '// <ra-role-regle>', B = '// </ra-role-regle>'; dit(!!bloc(src, A, B) && bloc(src, A, B) === bloc(lire('src/roleConv.js'), A, B), 'R1c src/roleConv.js porte le bloc <ra-role-regle> de la règle, mot pour mot');
  const nu = (t) => t.replace(/^import [^\n]*\n/gm, '').replace(/^export (?=function|const)/gm, '').replace(/^export \{[^}]*\};?.*$/gm, '');
  const prix = nu(lire('src/plancherPrix.js')), rp = src.slice(src.indexOf('function raPlancher('), src.indexOf('\n}\n', src.indexOf('function raPlancher(')) + 3), rc = (/^const raC = [^\n]*$/m.exec(src) || [''])[0];
  const M = new Function(prix + '\n' + rc + '\n' + rp + '\n' + nu(lire('src/plancherReponse.js')) + '\nreturn { raPlancher, plancherDe };')();
  const faux = []; for (const min of [undefined, '', '0', '35', '35,5', 40, 'x']) for (const regle of [null, {}, { v: 1, pct: 80 }, { v: 1, pct: 20 }, [], 'x']) for (const p of [null, 0, 12.5, 50, '99,90']) {
    const f = { min }, a = M.plancherDe(f, regle, p), m = Number(String(min == null ? '' : min).replace(',', '.')), b = M.raPlancher(Number.isFinite(m) && m > 0 ? m : null, regle && typeof regle === 'object' && !Array.isArray(regle) ? regle : null, p); if (a !== b) faux.push([min, regle, p, a, b]); }
  dit(!faux.length, 'R1b `plancherDe` (démarrage) rend exactement `raPlancher` (la règle)', JSON.stringify(faux.slice(0, 4))); }
const ctx0 = {};
try {
  vm.runInNewContext([bloc(BG, '// <plancher-prix-regle>', '// </plancher-prix-regle>'), bloc(BG, '// <reponses-rapides-mots>', '// </reponses-rapides-mots>'), bloc(BG, '// <reponses-rapides-regle>', '// </reponses-rapides-regle>'), bloc(BG, '// <lot-relance-regle>', '// </lot-relance-regle>'), bloc(BG, '// <agent-vrm-regle>', '// </agent-vrm-regle>'), bloc(BG, DEB_L, FIN_L), bloc(BG, DEB_G, FIN_G), bloc(BG),
    ';globalThis.__L = { RAC_MOTS_REMISE_L, RAC_MOTS_MESURES_L, RAC_HORS_VINTED_L, RAC_DELAIS_L, RAC_ETATS_L, RAC_AUTH_L, RAC_COUPE_L, RAC_SAL, RAC_FIN, RAC_CORPS };globalThis.__f = { raReglage, raPlancher, raMarches, raNegocier, raLireMontant, raMontantRetenu, raFaits, raType, raDecider, raFiltre, raModele, raVariantes, raPrompt, raEuros };'].join('\n'), ctx0);
} catch (e) { console.log('❌ R0 bloc absent ou cassé : ' + e.message); process.exit(1); }
const F = ctx0.__f;
// ── R0b (train ext 12) : les données de langue sont de VRAIES données en 5 langues — mêmes clés, aucune langue absente ou vide,
//    et pour les formulations, autant de variantes (et les mêmes fins vides voulues) dans chaque langue. ──
{
  const LGS = ['fr', 'en', 'es', 'it', 'de'], Lx = ctx0.__L || {}, fautes = [];
  const langues = (nom, o, avecVides) => {
    if (!o || typeof o !== 'object') { fautes.push(nom + ' absent'); return; }
    const k = Object.keys(o).sort().join(','); if (k !== [...LGS].sort().join(',')) fautes.push(nom + ' : langues ' + k);
    for (const l of LGS) { const v = o[l]; if (!Array.isArray(v) || !v.some((x) => typeof x === 'string' && x.trim())) fautes.push(nom + '.' + l + ' vide');
      else if (!avecVides && v.some((x) => typeof x !== 'string' || !x.trim())) fautes.push(nom + '.' + l + ' : une valeur vide'); }
    if (avecVides !== undefined) for (const l of LGS) { const a = o.fr || [], b = o[l] || []; if (a.length !== b.length || a.some((x, i) => !x !== !b[i])) fautes.push(nom + '.' + l + ' : pas la forme de fr'); }
  };
  for (const n of ['RAC_MOTS_REMISE_L', 'RAC_MOTS_MESURES_L', 'RAC_HORS_VINTED_L', 'RAC_DELAIS_L', 'RAC_ETATS_L', 'RAC_AUTH_L', 'RAC_COUPE_L']) langues(n, Lx[n]);
  langues('RAC_SAL', Lx.RAC_SAL, false);
  for (const [p, o] of Object.entries(Lx.RAC_FIN || {})) langues('RAC_FIN.' + p, o, true);
  for (const [c, o] of Object.entries(Lx.RAC_CORPS || {})) langues('RAC_CORPS.' + c, o, false);
  dit(!fautes.length && Object.keys(Lx.RAC_CORPS || {}).length >= 10 && Object.keys(Lx.RAC_FIN || {}).length >= 5, 'R0b les données de langue : fr, en, es, it, de partout, complètes, même forme', fautes.join(' · '));
}
dit(argSrc !== F_BG || (bloc(fs.readFileSync(F_SRC, 'utf8')) === bloc(BG) && bloc(fs.readFileSync(F_LANGUES, 'utf8'), DEB_L, FIN_L) === bloc(BG, DEB_L, FIN_L) && !!bloc(BG, DEB_G, FIN_G) && bloc(fs.readFileSync(F_REGLAGE, 'utf8'), DEB_G, FIN_G) === bloc(BG, DEB_G, FIN_G)), 'R1 les deux copies des blocs (règle, langues, réglage) sont identiques');

// ── R2 : les marches ──
const m4 = F.raMarches({ prixC: 6000, plancherC: 4500, tours: 4 });
dit(JSON.stringify([...m4]) === '[5700,5400,5100,4800]', 'R2 60 € / plancher 45 € / 4 tours ⇒ 57 → 54 → 51 → 48 (puis 45)', JSON.stringify(m4));
let viol = '';
for (let k = 0; k < 2000; k++) {
  const p = 500 + Math.floor(Math.random() * 40000), f = Math.max(100, Math.floor(p * (0.3 + Math.random() * 0.69))), N = 1 + Math.floor(Math.random() * 8);
  const st = ['souple', 'equilibre', 'ferme'][k % 3];
  const sg = { favoris: Math.floor(Math.random() * 30), vues: Math.floor(Math.random() * 400), jours: Math.random() * 60 };
  const l = F.raMarches({ prixC: p, plancherC: f, tours: N, style: st, signaux: sg });
  if (l.length > N) viol = 'plus de N tours ' + JSON.stringify({ p, f, N, l });
  for (let i = 0; i < l.length; i++) { if (!(l[i] > f) || !(l[i] < p) || (i && !(l[i] < l[i - 1]))) viol = JSON.stringify({ p, f, N, st, l }); }
  if (p - f >= 300 && N >= 1 && !l.length) viol = 'saut direct au plancher ' + JSON.stringify({ p, f, N, st, l });
}
dit(!viol, 'R2 2 000 tirages : marches strictement décroissantes, entre le prix et le plancher, au plus N, jamais un saut direct au plancher', viol);
dit(F.raMarches({ prixC: 6000, plancherC: 4500, tours: 3, style: 'ferme' })[0] > F.raMarches({ prixC: 6000, plancherC: 4500, tours: 3, style: 'souple' })[0], 'R2 Ferme descend moins vite que Souple au premier tour');

// ── R3 : la négociation ──
dit(F.raNegocier({ prixC: 6000, plancherC: null }).geste === 'au_vendeur' && F.raNegocier({ prixC: 6000, plancherC: null }).raison === 'sans_plancher', 'R3 sans plancher ⇒ rien d’automatique (à Julien)');
dit(F.raPlancher(null, 40) === null && F.raPlancher(null, { v: 1, pct: 80 }, 50) === 4000 && F.raPlancher(48, { v: 1, pct: 80 }, 50) === 4800 && F.raPlancher(null, null, 50) === null && F.raReglage({ plancherPct: 0 }).plancherPct === undefined,
  'R3 (23 déc.) UN plancher, celui de la garde : prix mini, sinon SA règle générale (80 % de 50 € = 40 €), jamais le prix d’achat, sinon aucun');
// ── R3b : le filtre de sortie (revue du 22 déc.) ──
{
  const fx = F.raFaits({ titre: 'Nike Air Max 90', taille: '42', prix: 60 });
  const pO = { action: { geste: 'contre', prixC: 4500 } };
  dit(!F.raFiltre('D’accord pour 30, je t’envoie une offre à 45 €.', { faits: fx, plan: pO, question: 'Je vous en propose 30 €' }).ok && F.raFiltre('Je t’envoie une offre à 45 €.', { faits: fx, plan: pO, question: 'Je vous en propose 30 €' }).ok,
    'R3b un nombre de la QUESTION différent du montant de l’offre (« d’accord pour 30… 45 € ») ⇒ refusé');
  dit(!F.raFiltre('Oui, elle taille grand.', { faits: fx, plan: { type: 'taille' } }).ok && !F.raFiltre('It fits true to size.', { faits: fx, plan: {} }).ok
    && F.raFiltre('Oui, elle taille grand.', { faits: F.raFaits({ titre: 'Nike', description: 'Taille grand, prendre une taille en dessous' }), plan: {} }).ok, 'R3b la coupe (« taille grand », « true to size ») jamais affirmée si l’annonce ne l’écrit pas');
  dit(!F.raFiltre('Envoi sous 48 heures.', { faits: fx, plan: {} }).ok && F.raFiltre('Envoi sous 48 heures.', { faits: fx, plan: {}, regles: ['Envoi sous 48 heures.'] }).ok,
    'R3b une règle CONFIRMÉE (« Envoi sous 48 heures. ») devient un fait permis ; sans elle, refusé');
  const pl = F.raDecider({ mode: 'auto', conv: '9', messages: [{ deMoi: false, texte: 'Toujours dispo ?' }], faits: fx, enLigne: true, lot: true, reglage: F.raReglage({ actif: true }) });
  dit(pl.geste === 'au_vendeur' && pl.raison === 'lot', 'R3b le DRAPEAU « lot » de la transaction ⇒ à Julien, même sans le mot « lot »', pl);
}
const n52 = F.raNegocier({ prixC: 6000, plancherC: 4500, propositionC: 5200, dejaC: [5400], tours: 4 });
dit(n52.geste === 'offre' && n52.prixC === 5200, 'R3 l’acheteur propose 52 quand le palier est 51 ⇒ on prend 52', JSON.stringify(n52));
viol = ''; let refus = 0, tours = 0;
for (let k = 0; k < 1000; k++) {
  const p = 1000 + Math.floor(Math.random() * 30000), f = Math.floor(p * (0.4 + Math.random() * 0.55)), N = 1 + Math.floor(Math.random() * 6);
  const deja = []; let fin = false;
  for (let t = 0; t < 12 && !fin; t++) {
    const prop = Math.random() < 0.3 ? null : Math.floor(Math.random() * p * 1.2);   // le faux acheteur : n'importe quoi
    const r = F.raNegocier({ prixC: p, plancherC: f, propositionC: prop, dejaC: deja, tours: N, style: ['souple', 'equilibre', 'ferme'][k % 3] });
    if (r.geste === 'refuser') refus++;
    if (['offre', 'contre', 'dernier'].includes(r.geste)) {
      if (!(r.prixC >= f)) viol = 'sous le plancher ' + JSON.stringify({ p, f, prop, deja, r });
      if (deja.length && !(r.prixC < Math.min(...deja))) viol = 'remonte ' + JSON.stringify({ p, f, prop, deja, r });
      if (r.geste !== 'offre' && prop != null && !(r.prixC > prop)) viol = 'sous sa proposition ' + JSON.stringify({ p, f, prop, deja, r });
      if (r.geste === 'offre') fin = true; else deja.push(r.prixC);
      tours++;
    } else fin = true;
    if (deja.length > N + 1) viol = 'plus de N tours + dernier ' + JSON.stringify({ N, deja });
  }
  if (deja.length && deja[deja.length - 1] === f) { const r2 = F.raNegocier({ prixC: p, plancherC: f, propositionC: 1, dejaC: deja, tours: N }); if (r2.geste !== 'au_vendeur') viol = 'après le dernier prix ' + JSON.stringify(r2); }
}
dit(!viol && tours > 500, `R3 1 000 négociations (${tours} propositions) avec un acheteur qui propose n’importe quoi : jamais sous le plancher, jamais sous sa proposition, strictement décroissante, au plus N tours + le dernier prix, puis à Julien`, viol);
dit(refus === 0, 'R3 aucun refus sec par défaut (toujours une contre-offre au palier suivant)');

// ── R4 : le montant écrit ──
dit(F.raMontantRetenu({ montantC: 4000 }, 4000) === 4000 && F.raMontantRetenu({ montantC: 4000 }, 3500) === null && F.raMontantRetenu({ montantC: 4000 }, null) === null && F.raMontantRetenu({ ambigu: true }, 4000) === null, 'R4 un montant est retenu seulement lu IDENTIQUE par l’IA et la règle');
dit(F.raLireMontant('40 ou 45 € ?').ambigu === true && F.raLireMontant('Je vous en propose 40 €').montantC === 4000 && !F.raLireMontant('Taille 42 dispo ?').montantC && !F.raLireMontant('il y a 2 jours').montantC, 'R4 la règle lit « 40 € », jamais une taille ; deux nombres ⇒ ambigu');
const fx = F.raFaits({ titre: 'Nike Dunk Low Panda', taille: '42', etat: 'Très bon état', prix: 60 });
const ctxN = (ia, texte = 'Je vous en propose 50 €, ça vous va ?') => F.raDecider({ mode: 'auto', conv: '9', messages: [{ deMoi: false, texte }], faits: fx, plancherC: 4500, reglage: F.raReglage({ tours: 4 }), montantIaC: ia });
let d4 = ctxN(4800);
dit(d4.geste === 'negocier' && !(d4.action.geste === 'offre' && d4.action.prixC === 5000) && d4.action.prixC !== 5000, 'R4 l’IA lit 48 € quand la règle lit 50 € ⇒ jamais une offre à 50 €, le palier', JSON.stringify(d4.action));
d4 = ctxN(5000);
dit(d4.geste === 'negocier' && d4.action.geste === 'contre' && d4.action.prixC === 5700, 'R4 lu identique (50 €) sous la 1re marche ⇒ contre-offre au palier (57 €), jamais 50', JSON.stringify(d4.action));
d4 = ctxN(5800, 'Je vous en propose 58 €');
dit(d4.action && d4.action.geste === 'offre' && d4.action.prixC === 5800, 'R4 lu identique (58 €) au-dessus du palier et du plancher ⇒ offre à ce montant', JSON.stringify(d4.action));
d4 = ctxN(4000, 'Je vous en propose 40 €');
dit(d4.action && d4.action.prixC >= 4500 && d4.action.geste !== 'offre', 'R4 lu identique (40 €) sous le plancher ⇒ contre-offre, jamais 40', JSON.stringify(d4.action));

// ── R5 : le filtre ──
const plan = { action: { geste: 'contre', prixC: 5700 } };
const MAUVAIS = ['Bonjour, je peux faire 57 €, écris-moi sur WhatsApp', 'Ok pour 57 € via PayPal', 'Je fais 57 €, appelle-moi au 06 12 34 56 78', 'Je fais 57 €, voir www.monsite.fr',
  'Je fais 57 €, j’envoie demain', 'Je fais 57 €, elles sont neuves', 'Je fais 57 €, 100 % authentiques', 'Je peux faire 55 €', 'Je peux faire 57 €, elles mesurent 28 cm', 'Je peux faire un effort',
  'Je fais 57 €, envoi sous 24h', 'Je fais 57 € par virement', 'Je fais 57 €, mon mail : a@b.fr', 'Je fais {prix}', 'Je fais 57 € en main propre'];
const passe = MAUVAIS.filter((t) => F.raFiltre(t, { faits: fx, plan }).ok);
dit(!passe.length, `R5 ${MAUVAIS.length} textes qui inventent ou sortent de Vinted : tous refusés`, passe.join(' · '));
dit(F.raFiltre('Bonjour lea_33, je peux descendre à 57 €, presque mon minimum pour cette Nike Dunk Low Panda en très bon état.', { faits: fx, plan, pseudo: 'lea_33' }).ok, 'R5 un texte juste (le montant, les vrais détails) passe');
const MOTS = ['Bonjour', 'oui', '57 €', '55 €', 'demain', 'neuf', 'taille 42', 'WhatsApp', 'paypal', '06 11 22 33 44', 'www.x.com', 'très bon état', 'authentique', 'Merci', '24h', 'livraison offerte', 'je reste dispo', '3 jours', 'cash'];
viol = '';
for (let k = 0; k < 2000; k++) {
  const t = Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => MOTS[Math.floor(Math.random() * MOTS.length)]).join(' ');
  if (F.raFiltre(t, { faits: fx, plan }).ok && (/demain|neuf|whatsapp|paypal|06 11|www|authentique|24h|3 jours|cash|55 €/i.test(t) || !/57 €/.test(t))) viol = t;
}
dit(!viol, 'R5 2 000 sorties au hasard d’un faux modèle : rien d’interdit ne passe, et le montant de l’offre est toujours écrit', viol);

// ── R6 : la variété ──
const vus = new Set(), dej = []; viol = '';
for (let k = 0; k < 20; k++) {
  const t = F.raModele({ type: 'nego', action: { geste: 'contre', prixC: 5400 }, profil: 'gentil', langue: 'fr', faits: fx, pseudo: 'lea_33', deja: dej, hasard: Math.random });
  if (!t || !/\b54 €/.test(t) || !F.raFiltre(t, { faits: fx, plan: { action: { geste: 'contre', prixC: 5400 } }, pseudo: 'lea_33' }).ok) viol = String(t);
  vus.add(t); dej.push(t);
}
dit(!viol && vus.size === 20, `R6 20 tirages pour la même question : ${vus.size} textes différents, le bon montant (54 €) dans chacun`, viol);
let toutes = true;
for (const pr of ['gentil', 'ecoute', 'questions', 'ferme', 'court']) for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
  const t = F.raModele({ type: 'nego', action: { geste: 'dernier', prixC: 4500 }, profil: pr, langue: lg, faits: fx, hasard: () => 0.5 });
  if (!t || !/45 €/.test(t)) toutes = false;
}
dit(toutes, 'R6 chaque profil et chaque langue ont leur « dernier prix », au bon montant');

// ── R7 : ce qui va à Julien ──
const dec = (texte, x = {}) => F.raDecider(Object.assign({ mode: 'auto', conv: '7', messages: [{ deMoi: false, texte }], faits: fx, plancherC: 4500, enLigne: true, reglage: F.raReglage({}) }, x));
const JULIEN = ['Tu fais un lot avec l’autre paire ?', 'Je veux un remboursement', 'C’est une arnaque', 'Connard réponds', 'Tu as WhatsApp ?', 'Je paie par PayPal', 'Je veux faire un retour', 'Not received, refund please'];
const passeJ = JULIEN.filter((t) => dec(t).geste !== 'au_vendeur');
dit(!passeJ.length, `R7 ${JULIEN.length} messages (lot, litige, retour, agressif, hors Vinted) : à Julien`, passeJ.join(' · '));
const passeM = JULIEN.filter((t) => dec(t, { mode: 'manuel' }).geste !== 'au_vendeur');
dit(!passeM.length, `R7 les mêmes, proposés à la main : jamais une réponse proposée, à Julien`, passeM.join(' · '));
dit(dec('Toujours dispo ?', { enLigne: null }).geste === 'au_vendeur' && dec('Toujours dispo ?', { enLigne: true, vendue: true }).geste === 'au_vendeur' && dec('Toujours dispo ?').geste === 'repondre', 'R7 « toujours dispo ? » seulement prouvée en ligne (à confirmer, vendue ⇒ à Julien)');
// (30 déc., Julien : « l'IA doit vraiment répondre aux messages ») un FAIT de l'annonce (taille) se répond aussi sans IA ; une info absente
//   (mesures) ⇒ « je vérifie » (aucun fait) et à Julien ; une question libre ⇒ « je vérifie », jamais une réponse inventée.
{ const m0 = dec('Elle mesure combien ?'), l0 = dec('Tu peux m’en dire plus sur l’histoire ?');
  dit(m0.geste === 'au_vendeur' && m0.verifier === true && dec('Quelle taille ?').geste === 'repondre' && dec('Quelle taille ?').sansIA === true && dec('Toujours dispo ?').sansIA === true && l0.geste === 'au_vendeur' && l0.verifier === true,
    'R7 info absente ⇒ « je vérifie » et à Julien ; en automatique sans IA, un fait de l’annonce (taille) part, une question libre ⇒ « je vérifie »', JSON.stringify({ m0, l0 })); }
dit(dec('Tu peux m’en dire plus sur l’histoire ?').geste === 'au_vendeur' && dec('Tu peux m’en dire plus sur l’histoire ?', { mode: 'manuel' }).geste === 'repondre', 'R7 une question libre : proposée à la main, jamais automatique');
dit(dec('Toujours dispo ?', { messages: [{ deMoi: false, texte: 'Toujours dispo ?' }, { deMoi: true, texte: 'Oui' }] }).geste === 'rien', 'R7 dernier message de moi ⇒ rien');

// ── R8 : le fond ──
(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111', T = Date.now();
  const msgA = (t) => ({ entity_type: 'message', entity: { user_id: 999, body: t } });
  const lignes = (sect, convs, mins = { '7001': { min: '45' }, '7002': { min: '30' } }) => {
    const L = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: mins }, vinted_listing_dates: {},   // (27 déc., audit-envois-surs) une négociation automatique exige la garde « vendue ailleurs » que l'app publie
      ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }, { id: 7002, title: 'Adidas Samba OG', brand_title: 'Adidas', size_title: '39', status: 'Bon état', price: { amount: '45.0' }, photos: [{}] }] } },
      ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((c) => ({ id: Number(c) })) } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: sect === undefined ? {} : { repondreAcheteurs: sect } } } } } };
    for (const [c, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + c] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c), opposite_user: { id: x.opp || 999, login: x.login || 'lea_33' }, transaction: { id: x.tx || 55, item_id: x.item }, messages: x.msgs.map((m) => (x.opp ? { entity_type: m.entity_type, entity: Object.assign({}, m.entity, { user_id: x.opp }) } : m)) } } };
    return L;
  };
  const monter = (sect, convs, opts = {}) => {
    const Fd = faireFond({ src: argSrc, lignes: lignes(sect, convs, opts.mins), connecte: UID });
    const gestes = [], c = Fd.ctx;
    c.garde = async () => opts.frein || null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
    c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => opts.secu || null; c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' });
    c.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, conv: dd.conv, texte: dd.texte, prix: dd.prix }); return { ok: true, status: 200, vu: true }; };
    // (revue du 22 déc.) le fil RELU depuis l'onglet avant le geste : la capture servie, telle quelle (forme de Vinted).
    c.compterLecture = async () => ({ ok: true }); c.lectures = 0;
    c.vintedPage = async (acc, meth, chemin) => { c.lectures++; const k = String(chemin).match(/conversations\/(\d+)/); const L = k && Fd.lignes ? Fd.lignes['harvest_' + UID + '_conv_' + k[1]] : null; const cv = L ? (opts.filApres ? opts.filApres(L.payload.conversation) : L.payload.conversation) : null; return cv ? { ok: true, status: 200, json: { conversation: cv } } : { ok: false, status: 404 }; };
    if (opts.ia) c.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: async (t, o) => opts.ia(t, o), destroy() {} }) };
    return { Fd, gestes };
  };
  const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.Fd.ctx.raTick(UID); };
  const J = async (m) => (await m.Fd.ctx.raJournal(UID)) || [];
  const reel = { actif: true, essai: false, allumeAt: 1, tours: 4 };
  // éteint par défaut
  let m = monter(undefined, { 87001: { item: 7001, msgs: [msgA('Toujours dispo ?')] } });
  await tick(m, 3);
  dit(m.gestes.length === 0 && !(await J(m)).length, 'R8 éteint (par défaut) ⇒ aucune décision, aucun geste');
  // essai par défaut
  m = monter({ actif: true, essai: true, allumeAt: 1, tours: 4 }, { 87001: { item: 7001, msgs: [msgA('Toujours dispo ?')] }, 87002: { item: 7001, msgs: [msgA('Dernier prix ?')] } });
  await tick(m, 3);
  let j = await J(m);
  dit(m.gestes.length === 0 && j.length === 2 && j.every((e) => e.etat === 'essai' && e.texte) && j.some((e) => e.offre && e.offre.prixC === 5700), 'R8 « Essayer sans envoyer » (facultatif) : « j’aurais envoyé » au journal (réponse, offre 57 €), RIEN ne part', JSON.stringify({ g: m.gestes, j }));
  // réel, sans IA : dispo prouvée part, une seule fois ; dernier prix ⇒ offre au 1er palier
  m = monter(reel, { 87001: { item: 7001, msgs: [msgA('Bonjour, toujours dispo ?')] }, 87002: { item: 7001, tx: 56, msgs: [msgA('Dernier prix ?')] } });
  await tick(m, 6);
  const msgs = m.gestes.filter((x) => x.g === 'message'), offres = m.gestes.filter((x) => x.g === 'offre');
  dit(msgs.filter((x) => x.conv === '87001').length === 1, 'R8 une seule action par message d’acheteur (6 passages ⇒ une réponse)', JSON.stringify(m.gestes));
  dit(offres.length === 1 && offres[0].prix === 57 && msgs.some((x) => x.conv === '87002' && /57 €/.test(x.texte)), 'R8 « dernier prix ? » ⇒ offre Vinted au 1er palier (57 €), le message dit EXACTEMENT 57 €', JSON.stringify(m.gestes));
  // sans plancher ⇒ rien
  m = monter(reel, { 87002: { item: 7001, msgs: [msgA('Dernier prix ?')] } }, { mins: {} });
  await tick(m, 3);
  dit(!m.gestes.length && (await J(m)).some((e) => e.geste === 'au_vendeur' && e.raison === 'sans_plancher'), 'R8 sans prix mini ni achat ⇒ rien d’automatique, à Julien');
  // montant lu différemment par l'IA
  const iaMontant = (v) => (t, o) => (o && o.responseConstraint && o.responseConstraint.properties.montant ? JSON.stringify({ montant: v }) : JSON.stringify({ texte: /57 €/.test(t) ? 'Bonjour, je peux faire un effort à 57 €, presque mon minimum.' : 'Bonjour.' }));
  m = monter(reel, { 87003: { item: 7001, msgs: [msgA('Je vous en propose 50 €')] } }, { ia: iaMontant(48) });
  await tick(m, 4);
  dit(!m.gestes.some((x) => x.g === 'offre' && x.prix === 50) && m.gestes.some((x) => x.g === 'offre' && x.prix === 57), 'R8 l’IA lit 48 €, la règle 50 € ⇒ jamais une offre à 50 €, le palier (57 €)', JSON.stringify(m.gestes));
  // taille sans IA ⇒ à Julien ; texte de l'IA qui invente ⇒ rien ne part
  // (27 déc. soir, Julien : « pas trop d'argent ») une question simple a SA réponse de l'annonce, sans IA ; toute autre question garde la règle d'avant.
  m = monter(reel, { 87004: { item: 7001, msgs: [msgA('Quelle taille ?')] } });
  for (let i = 0; i < 6; i++) await m.Fd.ctx.raTick(UID); { const j = await J(m); dit(m.gestes.length === 1 && /42/.test(m.gestes[0].texte) && j.every((e) => e.source === 'modele'), 'R8 « quelle taille ? » : la taille de l’annonce, une phrase toute prête, sans IA', JSON.stringify({ g: m.gestes, j })); }
  m = monter(reel, { 87004: { item: 7001, msgs: [msgA('Il y a des défauts ?')] } });
  await tick(m, 3);
  // (30 déc.) sans IA, « des défauts ? » reçoit L'ÉTAT DE L'ANNONCE (« très bon état »), rien d'autre — jamais « aucun défaut » inventé.
  dit(m.gestes.length === 1 && /très bon état/i.test(m.gestes[0].texte) && !/aucun|sans d[ée]faut|neu/i.test(m.gestes[0].texte) && (await J(m)).every((e) => e.source === 'modele'), 'R8 sans IA, « des défauts ? » ⇒ l’état écrit sur l’annonce, une phrase toute prête, rien d’inventé', JSON.stringify(m.gestes));
  m = monter(reel, { 87004: { item: 7001, msgs: [msgA('Il y a des défauts ?')] } }, { ia: () => JSON.stringify({ texte: 'C’est du 42, neuves jamais portées, envoi demain !' }) });
  await tick(m, 3);
  dit(!m.gestes.length && (await J(m)).some((e) => e.geste === 'au_vendeur' && /^filtre_/.test(e.raison)), 'R8 un texte de l’IA qui invente (état, délai) est refusé : rien ne part, à Julien', JSON.stringify(await J(m)));
  // deux articles, deux acheteurs ⇒ deux réponses différentes, avec les vrais détails
  // Le faux modèle lit le CONTEXTE (src/iaContexte.js) : « - titre [annonce]: … », « Buyer username: "…" » (consignes en anglais depuis le train ext 12).
  const echo = (t) => { const champ = (k) => ((t.split('- ' + k + ' [annonce]: ')[1] || '').split('\n')[0]); const p = JSON.parse(t.split('Buyer username: ')[1].split('\n')[0]); return JSON.stringify({ texte: `Bonjour ${p}, oui, ta ${champ('titre')} en taille ${champ('taille')} est bien disponible.` }); };
  m = monter(reel, { 87005: { item: 7001, login: 'lea_33', msgs: [msgA('Elle est en quel état ?')] }, 87006: { item: 7002, login: 'tom.b', opp: 998, msgs: [msgA('Elle est en quel état ?')] } }, { ia: echo });
  await tick(m, 6);
  const r5 = m.gestes.find((x) => x.conv === '87005'), r6 = m.gestes.find((x) => x.conv === '87006');
  dit(r5 && r6 && r5.texte !== r6.texte && /Nike Dunk Low Panda/.test(r5.texte) && /42/.test(r5.texte) && /lea_33/.test(r5.texte) && /Adidas Samba OG/.test(r6.texte) && /39/.test(r6.texte) && /tom\.b/.test(r6.texte), 'R8 deux articles, deux acheteurs ⇒ deux réponses différentes, avec les vrais détails (titre, taille, pseudo)', JSON.stringify(m.gestes));
  dit((await J(m)).every((e) => e.source === 'ia'), 'R8 le journal dit d’où vient chaque réponse (IA)');
  // captcha ⇒ aucun geste, arrêt
  m = monter(reel, { 87001: { item: 7001, msgs: [msgA('Toujours dispo ?')] } }, { secu: { ok: false, code: 'robot', secu: 'robot' } });
  await tick(m, 3);
  const st = await m.Fd.ctx.raArrete(UID);
  dit(!m.gestes.length && st && st.raison === 'robot', 'R8 une vérification (captcha) avant le geste ⇒ aucun geste, automatisme arrêté', JSON.stringify(st));
  m = monter(reel, { 87001: { item: 7001, msgs: [msgA('Toujours dispo ?')] } }, { frein: { ok: false, code: 'pause', pause: true } });
  await tick(m, 2);
  dit(!m.gestes.length && (await m.Fd.ctx.raArrete(UID)) && (await m.Fd.ctx.raArrete(UID)).raison === 'pause', 'R8 une pause de Vinted (403/429) ⇒ arrêt, et c’est dit');
  console.log(`\n${ko ? '❌' : '✅'} audit-reponse-acheteur : ${ok} verts, ${ko} rouges`);
  if (process.argv.includes('--prouve')) prouver();
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ R8 ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const M = {
    plancher: ["if (!(f > 0)) return { geste: 'au_vendeur', raison: 'sans_plancher' };", "if (!(f > 0)) return { geste: 'contre', prixC: Math.round(p * 0.5), raison: 'x' };"],
    sousPlancher: ["    if (!(v > f) || !(v < haut)) break;", "    if (!(v < haut)) break;"],
    saut: ["return next === f ? { geste: 'dernier', prixC: f, tour: i + 1, raison: 'plancher' }", "return true ? { geste: 'dernier', prixC: f, tour: i + 1, raison: 'plancher' }"],
    remonte: ["const i = suite.findIndex((v) => v < minDeja);", "const i = 0;"],
    retenu: ["return Math.round(Number(r.montantC)) === Math.round(Number(iaC)) ? Math.round(Number(r.montantC)) : null;", "return Math.round(Number(r.montantC));"],
    montantLu: ["if (r.ambigu || !(Number(r.montantC) > 0) || !(Number(iaC) > 0)) return null;", "if (r.montantC > 0) return r.montantC;"],
    filtreLien: ["  for (const w of RAC_HORS_VINTED) if (rrContient(n, w)) return { ok: false, raison: 'hors_vinted' };", ''],
    filtreChiffre: ["  for (const x of raNombres(tSans)) if (!permis.has(x)) return { ok: false, raison: 'chiffre_invente' };", ''],
    filtreMontant: ["  if (action && ['offre', 'contre', 'dernier'].includes(action.geste) && !euros.includes(montantC)) return { ok: false, raison: 'montant_absent' };", ''],
    lot: ["  if (T.type === 'lot') return aJulien('lot');", ''],
    risque: ["  if (T.type === 'risque') return aJulien('risque_' + T.risque);", ''],
    dispo: ["  if (type === 'dispo') return c.enLigne === true && c.vendue !== true;", "  if (type === 'dispo') return true;"],
    sansIA: ["    return Object.assign({ geste: 'repondre', sansIA: true, repli: T.type !== 'dispo', raison: T.type }, base);", "    return Object.assign({ geste: 'repondre', sansIA: true, repli: T.type !== 'dispo', raison: T.type }, base, T.type === 'dispo' ? {} : { geste: 'au_vendeur', sansIA: false, raison: 'ia_absente' });"],
    variete: ["  const pool = neufs.length ? neufs : l;", '  const pool = l;'],
    // (30 déc.) ré-ancrées sur le code d'aujourd'hui : un motif introuvable ne prouve rien.
    eteint: ["tout = !prec && !!B.repondreAcheteurs && B.repondreAcheteurs.actif === true;", "tout = !prec && !!B.repondreAcheteurs;"],
    essai: [["    if (essai && !serie) return 0;", ''], ["etat: essai ? 'essai' : 'prevu'", "etat: 'prevu'"]],
    uneFois: [["if (cles.some((k) => connus.has('r:' + k) || repondues.has(k))) continue;", ''], ["  if (rep.has(cle)) return { geste: 'rien', raison: 'deja_repondu', cle };", ''],
      // (train ext 14) la 3e garde, celle du journal (une entrée par message, `nouveau`) : retirée elle aussi, sinon la mutation ne prouve rien
      ["      if (!si && e.nouveau) { refuse = true; return undefined; }", '']],
    captcha: ["{ const sc = await secuGeste('vinted', uid, du.sorte === 'nego' ? 'offre' : 'message', serie && du.serie === serie.at ? 'clic' : 'auto'); if (sc) {", "{ const sc = null; if (sc) {"],
    questionNombre: ["concat(montantCQ(plan) ? [] : raNombres(question))", "concat(raNombres(question))"],
    coupe: ["  for (const w of RAC_COUPE) if (rrContient(n, w) && !rrContient(source, w)) return { ok: false, raison: 'coupe_inventee' };", ''],
    regleConfirmee: ["for (const w of RAC_DELAIS) if (rrContient(n, w) && !rrContient(nReg, w))", "for (const w of RAC_DELAIS) if (rrContient(n, w) && !rrContient(nReg, w) && false)"],
    lotDrapeau: ["  if (c.lot === true) return aJulien('lot');", ''],
    // (23 déc.) l'achat + 10 % remis comme plancher (un nombre à la place de la règle) ⇒ rouge.
    plancherUnique: ["  const m = raC(mini); if (m) return m;", "  const m = raC(mini); if (m) return m;\n  if (regle != null && typeof regle !== 'object' && raC(regle)) return Math.ceil(raC(regle) * 110 / 100);"],
    filtreIA: ["    if (!f.ok) return { texte: null, raison: 'filtre_' + f.raison };", ''],
    langueRetiree: ["  de: ['rabatt', 'letzter preis', 'verhandelbar', 'gunstiger', 'vb'],\n", ''],
    langueVide: ["  de: ['echt', 'rechnung', 'original*'],", "  de: [],"],
    varianteManquante: ["de: ['ja, noch verfügbar!', 'ja, ist noch verfügbar.', 'ja, noch zu haben!']", "de: ['ja, noch verfügbar!', 'ja, ist noch verfügbar.']"],
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-mut-'));
  let rouges = 0;
  for (const [k, v] of Object.entries(M)) {
    const paires = Array.isArray(v[0]) ? v : [v]; let t = BG, manque = false;
    for (const [a, b] of paires) { const t2 = t.split(a).join(b); if (t2 === t) manque = true; t = t2; }
    if (manque) { console.log('❌ mutation ' + k + ' : motif introuvable'); continue; }
    const f = path.join(dir, k + '.js'); fs.writeFileSync(f, t);
    let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--src', f], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    console.log((code ? '✅' : '❌') + ` mutation « ${k} » ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`--prouve : ${rouges}/${Object.keys(M).length} mutations rouges`);
  if (rouges !== Object.keys(M).length) process.exitCode = 1;
}
