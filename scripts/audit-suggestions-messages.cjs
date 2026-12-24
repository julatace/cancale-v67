// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES SUGGESTIONS DE RÉPONSE DANS MESSAGES SONT BONNES (23 déc. — Julien : « c'est une catastrophe… les suggestions sont
//         pas ouf »)        node scripts/audit-suggestions-messages.cjs [--prouve] [--src <background.js>] [--table]
// ═══════════════════════════════════════════════════════════════════════════
// Les deux sources, telles que LIVRÉES dans vinted-sync-extension/background.js (les mêmes blocs que l'app) :
//   · les RÉPONSES RAPIDES (puces au-dessus du champ, `rrPropositions`, src/reponsesRapides.js) ;
//   · la « RÉPONSE PROPOSÉE » par règles (`raDecider` + `raModele`, src/reponseAcheteur.js — le repli sans IA, celui qu'on voit
//     sans l'IA de Chrome ; l'IA passe par le même filtre et la même décision).
// Jouées sur 26 conversations INVENTÉES de revendeur de sneakers (taille, coupe, pointure, dernier prix, offre basse, dispo,
// vendue, photo, retard de colis, envoi, lot, échange, acheteur agressif, remerciement, état, authenticité, mesure, PayPal…),
// jugées comme un vrai revendeur : PERTINENTE (le sujet de la question, jamais hors sujet), EXACTE (aucun chiffre qui ne vienne
// de la fiche, de la question ou de la règle d'offre), COURTE (≤ 120 signes), NATURELLE (ni « Coucou » ni « Hello », pas de
// pseudo d'identifiant « lea_92 », pas de phrase répétée), 2 puces au plus, la meilleure d'abord, AUCUNE quand rien ne convient.
// ROUGE sur le code d'avant (5.783 : « taille 42 » à « elle taille grand ? », « l'envoi se fait par Vinted » à un merci, une
// réponse de prix à un « arnaqueur »…) et par mutation.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const argv = process.argv;
const argSrc = (() => { const i = argv.indexOf('--src'); return i > 0 ? path.resolve(argv[i + 1]) : path.join(R, 'vinted-sync-extension/background.js'); })();
const bloc = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b); return i < 0 || j < 0 ? null : t.slice(i, j + b.length); };
const BLOCS = [['// <reponses-rapides-mots>', '// </reponses-rapides-mots>'], ['// <reponses-rapides-regle>', '// </reponses-rapides-regle>'], ['// <lot-relance-regle>', '// </lot-relance-regle>'], ['// <agent-vrm-regle>', '// </agent-vrm-regle>'],
  ['// <reponse-acheteur-langues>', '// </reponse-acheteur-langues>'], ['// <reponse-acheteur-reglage>', '// </reponse-acheteur-reglage>'], ['// <reponse-acheteur-regle>', '// </reponse-acheteur-regle>']];
function charger(bg) {
  const c = {};
  vm.runInNewContext(BLOCS.map(([a, b]) => bloc(bg, a, b) || '').join('\n') + '\n;globalThis.__f = { raReglage, raFaits, raDecider, raModele, rrPropositions };', c);
  return c.__f;
}
const A = (o) => Object.assign({ titre: 'Nike Air Max 90 blanche', marque: 'Nike', taille: '42', etat: 'Très bon état', prix: 85, description: 'Portées quelques fois, boîte d’origine.' }, o || {});
// attend : puces permises (dans l'ordre de préférence) ; t : la réponse proposée attendue (RegExp) ou null (aucune : au vendeur).
const CAS = [
  { id: 'taille-simple', q: 'Bonjour, c’est quelle taille ?', puces: ['taille'], t: /taille (indiquée est )?42|du 42/ },
  { id: 'taille-grand', q: 'Elle taille grand ? Je fais du 42', puces: [], t: /vérifie|regarde/ },
  { id: 'taille-petit-desc', q: 'Elles taillent petit ?', art: A({ description: 'Taille normalement, portées 3 fois.' }), puces: [], t: /taille normalement/i },
  { id: 'pointure-43', q: 'Vous les avez en 43 ?', puces: ['taille'], t: /qu’en 42|que du 42/ },
  { id: 'pointure-42', q: 'Vous l’avez en 42 ?', puces: ['taille'], t: /taille (indiquée est )?42|du 42/, sans: /qu’en|que du/ },
  { id: 'dernier-prix', q: 'Dernier prix ?', plancher: 7000, puces: ['prix'], t: /\d+ €/ },
  { id: 'offre-basse', q: 'Je vous en propose 40 €', plancher: 7000, puces: [], t: /\d+ €/ },
  { id: 'prix-sans-plancher', q: 'Vous pouvez baisser un peu ?', puces: ['prix'], t: null },
  { id: 'dispo', q: 'Toujours dispo ?', enLigne: true, puces: ['dispo'], t: /disponible|en vente/ },
  { id: 'dispo-vendue', q: 'Elles sont toujours disponibles ?', vendue: true, puces: [], t: null },
  { id: 'photo-semelle', q: 'Vous pouvez m’envoyer une photo de la semelle ?', puces: ['photos'], t: /envoie/, sans: /vérifie/ },
  { id: 'photo-portees', q: 'Tu aurais des photos portées ?', puces: ['photos'], t: /envoie/ },
  { id: 'retard-colis', q: 'Bonjour, je n’ai toujours pas reçu mon colis, c’est normal ?', puces: [], t: null },
  { id: 'colis-quand', q: 'Vous envoyez quand ?', puces: ['envoi'], t: /envoi|envoie/ },
  { id: 'lot', q: 'Si je prends les deux paires vous me faites un prix ?', puces: ['lot', 'prix'], t: null, premiere: 'lot' },
  { id: 'echange', q: 'Tu échangerais contre des Jordan 1 en 42 ?', puces: ['echange'], t: /échange/ },
  { id: 'agressif', q: 'Vous êtes sérieux à ce prix là ? C’est du vol, arnaqueur', puces: [], t: null },
  { id: 'merci', q: 'Bien reçues, merci beaucoup !', puces: [], t: /merci/i, sans: /envoi/ },
  { id: 'merci-envoi', q: 'Super, merci pour l’envoi rapide 👍', puces: [], t: /merci/i, sans: /envoi se fait|suivi/ },
  { id: 'etat-defaut', q: 'Il y a des défauts ?', puces: ['etat'], t: /très bon état/ },
  { id: 'authentique', q: 'Elles sont authentiques ?', puces: ['authenticite'], t: null },
  { id: 'mesure-semelle', q: 'Combien mesure la semelle intérieure ?', puces: [], t: /vérifie|regarde/ },
  { id: 'paypal', q: 'On peut faire par PayPal en direct ?', puces: [], t: null },
  { id: 'bonjour-seul', q: 'Bonjour', puces: [], t: null },
  { id: 'trois-questions', q: 'C’est quelle taille, toujours dispo, et tu envoies quand ?', enLigne: true, puces: ['dispo', 'taille', 'envoi'], t: /42/ },
  { id: 'boite', q: 'La boîte est incluse ?', puces: [], t: null },
];
function jouer(F, c, hasard) {
  const art = c.art || A();
  const messages = [{ deMoi: false, texte: c.q }];
  const vars = { pseudo: 'lea_92', article: art.titre, taille: art.taille, prix: art.prix };
  const rr = F.rrPropositions({ messages, vars, partie: c.vendue === true, hasard: () => 0 });
  const Rg = F.raReglage({ actif: true });
  const faits = F.raFaits(art);
  const plan = F.raDecider({ mode: 'manuel', conv: 'x', messages, faits, enLigne: c.enLigne === true, vendue: c.vendue === true, plancherC: c.plancher == null ? null : c.plancher, reglage: Rg, langueUi: 'fr' });
  let t = null;
  if (plan.geste === 'au_vendeur' && plan.verifier) t = F.raModele({ type: 'verifier', profil: Rg.profil, langue: plan.langue, faits, pseudo: 'lea_92', hasard });
  else if (plan.geste === 'repondre' || plan.geste === 'negocier') t = F.raModele({ type: plan.type, action: plan.action, plan, profil: Rg.profil, langue: plan.langue, faits, pseudo: 'lea_92', question: plan.question, hasard });
  return { puces: rr.propositions.filter((p) => p.texte).map((p) => p.cat), textesPuces: rr.propositions.filter((p) => p.texte).map((p) => p.texte), t, plan };
}
function juger(c, r) {
  const fautes = [];
  if (r.puces.length > 2) fautes.push('plus de 2 puces');
  const hors = r.puces.filter((p) => !c.puces.includes(p)); if (hors.length) fautes.push('puce hors sujet : ' + hors.join(','));
  if (c.premiere && r.puces[0] !== c.premiere) fautes.push('la meilleure puce n’est pas d’abord');
  if (c.t === null && r.t) fautes.push('une réponse là où il n’en faut aucune : « ' + r.t + ' »');
  if (c.t && !r.t) fautes.push('aucune réponse proposée');
  for (const t of [r.t, ...r.textesPuces].filter(Boolean)) {
    if (t === r.t && c.t && !c.t.test(t)) fautes.push('hors sujet : « ' + t + ' »');
    if (t === r.t && c.sans && c.sans.test(t)) fautes.push('à côté : « ' + t + ' »');
    if (t.length > (t === r.t ? 120 : 140)) fautes.push('trop long (' + t.length + ') : « ' + t + ' »');
    if (/\b(Coucou|Hello)\b/.test(t) && t === r.t) fautes.push('pas naturel : « ' + t + ' »');
    if (t === r.t && /lea_92/.test(t)) fautes.push('pseudo d’identifiant écrit : « ' + t + ' »');
    // (les puces sont SES modèles, à {pseudo} : le pseudo n'est pas un chiffre inventé)
    const nums = (t.replace(/lea_92/g, '').match(/\d+(?:[.,]\d+)?/g) || []).filter((n) => !['42', '85', '90', '1'].includes(n));
    const permis = new Set([...(c.q.match(/\d+/g) || [])]); const pr = r.plan && r.plan.action && r.plan.action.prixC; if (pr) permis.add(String(pr / 100));
    const inventes = nums.filter((n) => !permis.has(n)); if (inventes.length) fautes.push('chiffre inventé ' + inventes.join(',') + ' : « ' + t + ' »');
    const ph = t.split(/(?<=[.!?])\s+/).map((x) => x.toLowerCase()); if (new Set(ph).size !== ph.length) fautes.push('phrase répétée : « ' + t + ' »');
  }
  return fautes;
}
function passer(bg, { dire = false, hasards = [() => 0, () => 0.5, () => 0.99] } = {}) {
  let F; try { F = charger(bg); } catch (e) { return { ko: CAS.length, detail: ['blocs cassés : ' + e.message], resultats: [] }; }
  let ko = 0; const detail = [], resultats = [];
  for (const c of CAS) {
    let fautes = []; let r0 = null;
    for (const h of hasards) { const r = jouer(F, c, h); if (!r0) r0 = r; fautes = fautes.concat(juger(c, r)); }
    fautes = [...new Set(fautes)];
    resultats.push({ id: c.id, q: c.q, r: r0 });
    if (fautes.length) { ko++; detail.push(c.id + ' : ' + fautes.join(' · ')); }
    if (dire) console.log((fautes.length ? '❌ ' : '✅ ') + c.id.padEnd(18) + ' puces [' + r0.puces.join(', ') + '] · « ' + (r0.t || '—') + ' »' + (fautes.length ? '\n      → ' + fautes.join(' · ') : ''));
  }
  return { ko, detail, resultats };
}
const BG = fs.readFileSync(argSrc, 'utf8');
if (argv.includes('--table')) {
  // Avant (fichier --avant) / après (le livré), 8 cas.
  const iA = argv.indexOf('--avant'); const av = passer(fs.readFileSync(path.resolve(argv[iA + 1]), 'utf8')).resultats, ap = passer(BG).resultats;
  for (const id of ['taille-grand', 'pointure-43', 'photo-semelle', 'merci-envoi', 'agressif', 'echange', 'dispo', 'etat-defaut']) {
    const a = av.find((x) => x.id === id), b = ap.find((x) => x.id === id);
    console.log(`| ${a.q} | ${a.r.puces.join(', ') || '—'} · ${a.r.t || '—'} | ${b.r.puces.join(', ') || '—'} · ${b.r.t || '—'} |`);
  }
  process.exit(0);
}
const res = passer(BG, { dire: true });
let ok = res.ko === 0;
console.log(ok ? `\n✅ audit-suggestions-messages : ${CAS.length} conversations, toutes les suggestions justes` : `\n❌ audit-suggestions-messages : ${res.ko}/${CAS.length} conversations à revoir`);
if (argv.includes('--prouve')) {
  const MUT = [
    ['merci-ignore', (s) => s.replace("if (rrRemerciement(question) || rrHostile(question)) return { question, propositions: [] };", "if (rrHostile(question)) return { question, propositions: [] };").replace("if (rrRemerciement(q)) return { type: 'remercie' };", '')],
    ['hostile-ignore', (s) => s.replace("if (rrRemerciement(question) || rrHostile(question)) return { question, propositions: [] };", "if (rrRemerciement(question)) return { question, propositions: [] };").replace("if (rrHostile(q)) return { type: 'risque', risque: 'insulte' };", '')],
    ['coupe-ignoree', (s) => s.replace("if (rrCoupe(q)) return { type: 'coupe' };", '').replace("return coupe || out.some((x) => x.cat === 'echange') ? out.filter((x) => x.cat !== 'taille') : out;", 'return out;')],
    ['photo-apres-mesure', (s) => s.replace("if (cats.includes('photos') && !cats.includes('prix')) return { type: 'photos' };", '')],
    ['salut-coucou', (s) => s.replace("fr: ['Bonjour {p}', 'Salut {p}', 'Bonjour {p}', 'Bonjour {p}']", "fr: ['Bonjour {p}', 'Salut {p}', 'Hello {p}', 'Coucou {p}']")],
    ['pseudo-identifiant', (s) => s.replace("const ps = /[\\d_.-]/.test(ps0) ? '' : ps0;", 'const ps = ps0;')],
    ['puces-3', (s) => s.replace('RR_PROPOSITIONS_MAX = 2;', 'RR_PROPOSITIONS_MAX = 3;')],
  ];
  for (const [nom, f] of MUT) {
    const m = f(BG);
    if (m === BG) { ok = false; console.log(`❌ mutation « ${nom} » : rien n'a été muté (le code a changé)`); continue; }
    const r = passer(m);
    if (r.ko) console.log(`✅ mutation « ${nom} » ⇒ rouge (${r.detail[0].slice(0, 140)})`); else { ok = false; console.log(`❌ mutation « ${nom} » ⇒ reste vert`); }
  }
}
process.exit(ok ? 0 : 1);
