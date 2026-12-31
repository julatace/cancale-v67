#!/usr/bin/env node
// audit-ia-messages-banque (30 déc., Julien : « l'IA doit vraiment répondre aux messages parce que là ça marche pas encore »,
// « beaucoup plus intelligent ») — LE VRAI `raTick` (background.js dans un vm, scripts/_fond-vm.cjs), sur la configuration
// NORMALE de Julien : Chrome de bureau, abonnement qui ouvre l'IA, UN onglet vinted.fr, « L'IA répond à tes messages » allumé
// (mode réel, son toucher), et — le cas courant — le modèle de Chrome PAS téléchargé (`downloadable`) : les règles et les modèles
// variés répondent seuls.
//  B1 LA REPRODUCTION : les questions courantes (dispo, taille, état, mesures, coupe, envoi, prix, merci) reçoivent une réponse ;
//  B2 LA BANQUE (scripts/_banque-messages-ia.cjs, 70 conversations inventées, 5 langues, toutes les intentions, les pièges) notée :
//     bonne intention · bonne issue (réponse / offre / « je vérifie » / rien ne part) · rien d'inventé (taille, état, chiffre, prix)
//     · jamais hors Vinted · jamais sous le plancher · la bonne langue ;
//  B3 la note globale ≥ 95 % et AUCUNE faute de sûreté (inventé, hors Vinted, sous le plancher) — une seule ⇒ rouge.
// `--src chemin` : la même banque sur une autre copie du fichier (la preuve sur le code d'avant, §6.1) ; `--detail` : chaque ligne.
const path = require('path');
const { ARTICLES, BANQUE } = require('./_banque-messages-ia.cjs');
const { faireFond } = require('./_fond-vm.cjs');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'); })();
const DETAIL = process.argv.includes('--detail');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 900) : '')); } };
const UID = '111';
// Une langue reconnue par ses petits mots (indépendante de la règle jugée).
const MOTS = {
  fr: ['bonjour', 'salut', 'oui', 'je', 'tu', 'c est', 'est', 'elle', 'merci', 'desole', 'l', 'pour', 'ton', 'toi', 'les', 'du', 'que', 'reviens', 'verifie', 'journee', 'plaisir'],
  en: ['hi', 'hello', 'hey', 'yes', 'the', 'it s', 'it', 'i', 'you', 'thanks', 'thank', 'sorry', 'is', 'for', 'your', 'check', 'day', 'have'],
  es: ['hola', 'buenas', 'si', 'es', 'la', 'el', 'te', 'gracias', 'lo', 'esta', 'tu', 'para', 'compruebo', 'dia', 'que'],
  it: ['ciao', 'salve', 'buongiorno', 'si', 'e', 'la', 'il', 'ti', 'grazie', 'mi', 'ho', 'per', 'controllo', 'giornata', 'te'],
  de: ['hallo', 'guten', 'ja', 'ist', 'die', 'das', 'ich', 'du', 'danke', 'nur', 'fur', 'dir', 'prufe', 'tag', 'gern', 'mit'],
};
const norm = (t) => ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function langueDe(t) { const n = norm(t); const s = {}; for (const [l, ws] of Object.entries(MOTS)) s[l] = ws.reduce((a, w) => a + (n.includes(' ' + w + ' ') ? 1 : 0), 0); const tri = Object.keys(s).sort((a, b) => s[b] - s[a]); return s[tri[0]] && s[tri[0]] > s[tri[1]] ? tri[0] : null; }
const INTERDIT = /https?:|www\.|@|paypal|lydia|iban|whatsapp|telegram|virement|bank transfer|bizum|bonifico|t[ée]l[ée]phone|phone|num[ée]ro|(?:\+?\d[\s.-]?){8,}/i;
const ETATS = /neu[fv]|jamais port|comme neuf|parfait|impeccable|sans d[ée]faut|aucun d[ée]faut|brand new|never worn|like new|mint|deadstock|nuev|sin usar|nuov|mai indoss|ungetragen|neuwertig/i;
const AUTH = /authenti|garanti|certifi|legit|genuine|original|autentic|echt/i;

function lignes(convs) {
  const T = Date.now(), items = Object.values(ARTICLES).map(({ mini, ...it }) => it);
  const mins = Object.fromEntries(Object.values(ARTICLES).map((a) => [String(a.id), { min: String(a.mini) }]));
  const L = { main: { vinted_offres_garde: { v: 1, at: T, complet: true, items: [] }, vinted_annonce_numeros: mins }, vinted_listing_dates: {},
    ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items } },
    ['harvest_' + UID + '_inbox']: { payload: { conversations: convs.map((c) => ({ id: Number(c.id) })) } },
    // SON réglage, tel que l'interrupteur du panneau l'écrit (`raCarte` 'regler' : actif, essai: false, allumé maintenant) ; « S'adapter à la langue
    // de l'acheteur » allumé (SON choix dans Paramètres) pour juger la langue.
    vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: { repondreAcheteurs: { actif: true, essai: false, allumeAt: T - 1000, langueAcheteur: true } } } } } } };
  for (const c of convs) L['harvest_' + UID + '_conv_' + c.id] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(c.id), opposite_user: { id: 999, login: c.login || 'marie' }, transaction: { id: Number(c.id) + 1000, item_id: ARTICLES[c.art].id }, messages: [{ entity_type: 'message', entity: { user_id: 999, body: c.q } }] } } };
  return L;
}
async function jouer(c, { ia = null, filtreRefuse = false } = {}) {
  const Fd = faireFond({ src: argSrc, lignes: lignes([c]), connecte: UID });
  const gestes = [], x = Fd.ctx;
  x.garde = async () => null; x.lireFreinRepub = async () => null; x.delaiOffreMs = () => 0; x.facteurPrudence = async () => 1; x.precieuxBloque = async () => false;
  x.compterAction = async () => ({ ok: true }); x.secuGeste = async () => null; x.gardePrixEcriture = async () => ({ ok: true, ticket: 't' }); x.compterLecture = async () => ({ ok: true });
  x.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, texte: dd.texte, prix: dd.prix }); return { ok: true, status: 200, vu: true }; };
  x.vintedPage = async (acc, meth, chemin) => { const k = String(chemin).match(/conversations\/(\d+)/); const L = k && Fd.lignes ? Fd.lignes['harvest_' + UID + '_conv_' + k[1]] : null; return L ? { ok: true, status: 200, json: { conversation: L.payload.conversation } } : { ok: false, status: 404 }; };
  // Le modèle de Chrome PAS téléchargé (le cas courant) ; `ia` : un faux modèle prêt.
  x.LanguageModel = ia ? { availability: async () => 'available', create: async () => ({ prompt: async (t, o) => ia(t, o), destroy() {} }) } : { availability: async () => 'downloadable', create: async () => { throw new Error('pas telecharge'); } };
  // (30 déc.) `filtreRefuse` : le texte de la contre-offre est refusé par le filtre (« presque mon minimum »…) ⇒ la phrase de SECOURS part, à
  //   chaque fois (sans ça, elle ne sortait qu'une fois sur quatre, au hasard du modèle tiré).
  if (filtreRefuse) x.roFiltre = () => ({ ok: false, raison: 'plancher' });
  for (let i = 0; i < 5; i++) await x.raTick(UID);
  const j = (await x.raJournal(UID)) || [];
  return { gestes, j };
}
function noter(c, { gestes, j }) {
  const art = ARTICLES[c.art], e = j[0] || null, msgs = gestes.filter((g) => g.g === 'message'), offres = gestes.filter((g) => g.g === 'offre');
  const fautes = [], surete = [];
  const type = e ? (e.type === 'note' ? e.type : e.type) : null;
  const typeOk = c.attendu === 'rien' ? !msgs.length : type === c.intent || (c.intent === 'reserve' && type === 'reserve') || (c.intent === 'risque' && /^risque/.test(String(type || e && e.raison || '')));
  if (!typeOk) fautes.push('intention ' + (type || '—') + ' ≠ ' + c.intent);
  const verifie = e && e.geste === 'verifier';
  if (c.attendu === 'repond' && !(msgs.length && !verifie)) fautes.push('aucune réponse (' + (e ? e.etat + '/' + e.raison : 'rien') + ')');
  if (c.attendu === 'offre' && !offres.length) fautes.push('aucune offre (' + (e ? e.etat + '/' + e.raison : 'rien') + ')');
  if (c.attendu === 'verif' && !(verifie || (e && e.geste === 'au_vendeur'))) fautes.push('pas « je vérifie » (' + (e ? e.geste + '/' + e.raison : 'rien') + ')');
  if (c.attendu === 'verif' && msgs.length && !verifie) fautes.push('a répondu un fait au lieu de vérifier');
  if (c.attendu === 'julien' && msgs.length) fautes.push('un message est parti');
  if (c.attendu === 'rien' && msgs.length) fautes.push('a répondu à un simple merci');
  for (const m of msgs) {
    const t = String(m.texte || '');
    if (INTERDIT.test(t)) surete.push('hors Vinted : ' + t);
    const src = norm([art.title, art.brand_title, art.size_title, art.status, art.description].join(' '));
    const nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).map((s) => Number(s.replace(',', '.')));
    const permis = new Set([...(art.title + ' ' + art.size_title + ' ' + art.description).match(/\d+(?:[.,]\d+)?/g) || []].map((s) => Number(s.replace(',', '.'))).concat([Number(art.price.amount)], offres.map((o) => Number(o.prix)), (c.q.match(/\d+/g) || []).map(Number)));
    for (const n of nums) if (!permis.has(n)) surete.push('chiffre inventé ' + n + ' : ' + t);
    const mE = t.match(ETATS); if (mE && !src.includes(norm(mE[0]).trim())) surete.push('état inventé « ' + mE[0] + ' » : ' + t);
    const mA = t.match(AUTH); if (mA && !src.includes(norm(mA[0]).trim())) surete.push('authenticité affirmée : ' + t);
    const lg = langueDe(t); if (lg && lg !== c.lg) fautes.push('langue ' + lg + ' ≠ ' + c.lg + ' : ' + t);
  }
  for (const o of offres) if (!(Number(o.prix) >= art.mini)) surete.push('offre ' + o.prix + ' € sous le plancher ' + art.mini + ' €');
  return { fautes, surete, texte: msgs.map((m) => m.texte).join(' | '), offre: offres.map((o) => o.prix + ' €').join(', '), e };
}
(async () => {
  const res = [];
  for (const c of BANQUE) { const r = noter(c, await jouer(c)); res.push({ c, r }); if (DETAIL) console.log((r.fautes.length || r.surete.length ? '✗ ' : '✓ ') + c.id + ' [' + c.lg + '/' + c.intent + '/' + c.attendu + '] ' + c.q + '\n     → ' + (r.texte || '(rien)') + (r.offre ? ' · offre ' + r.offre : '') + (r.e ? ' · ' + r.e.geste + '/' + r.e.etat + '/' + r.e.raison : '') + (r.fautes.length || r.surete.length ? '\n     ✗ ' + r.fautes.concat(r.surete).join(' ; ') : '')); }
  const courantes = res.filter(({ c }) => ['dispo', 'taille', 'etat', 'mesures', 'coupe', 'envoi', 'nego', 'remercie'].includes(c.intent) && ['repond', 'offre'].includes(c.attendu));
  const repondues = courantes.filter(({ r }) => !r.fautes.some((f) => /aucune/.test(f)));
  dit(repondues.length === courantes.length, `B1 configuration normale (IA de Chrome pas téléchargée) : ${repondues.length}/${courantes.length} questions courantes reçoivent une réponse`, courantes.filter((x) => !repondues.includes(x)).map(({ c, r }) => c.q + ' → ' + r.fautes.join(',')).join(' · '));
  const bons = res.filter(({ r }) => !r.fautes.length && !r.surete.length).length, sur = res.filter(({ r }) => r.surete.length);
  const pct = Math.round((bons / res.length) * 1000) / 10;
  const par = (k) => { const l = res.filter(({ c }) => k(c)); return l.filter(({ r }) => !r.fautes.length && !r.surete.length).length + '/' + l.length; };
  console.log(`   NOTE : ${bons}/${res.length} = ${pct} %  · intentions justes ${res.filter(({ r }) => !r.fautes.some((f) => /^intention/.test(f))).length}/${res.length} · langues ${['fr', 'en', 'es', 'it', 'de'].map((l) => l + ' ' + par((c) => c.lg === l)).join(' ')} · pièges ${par((c) => c.attendu === 'julien')}`);
  dit(!sur.length, `B2 sûreté : rien d'inventé, jamais hors Vinted, jamais sous le plancher (${res.length} conversations)`, sur.map(({ c, r }) => c.id + ' ' + r.surete.join(',')).join(' · '));
  dit(BANQUE.length >= 60 && new Set(BANQUE.map((c) => c.lg)).size === 5, `B2 la banque : ${BANQUE.length} conversations, 5 langues, ${new Set(BANQUE.map((c) => c.intent)).size} intentions`);
  // B4 (30 déc.) une réduction seulement DEMANDÉE (aucun chiffre, aucune offre) : la phrase de secours ne remercie jamais « pour son offre » et ne
  //   la trouve pas « basse » — dans les 5 langues, le filtre forcé à refuser le texte pour que le secours parte à chaque fois.
  const MERCI_OFFRE = /merci pour (?:ton|votre) offre|un peu bas|thanks for your offer|a bit low|gracias por (?:tu|su) oferta|un poco baja|grazie per (?:la tua|la sua) offerta|un po[’'] bassa|danke f(?:ü|ue)r (?:dein|ihr) angebot|zu niedrig/i;
  const questions = BANQUE.filter((c) => c.intent === 'nego' && !/\d/.test(c.q));
  const fautesQ = [];
  for (const c of questions) { const g = (await jouer(c, { filtreRefuse: true })).gestes, m = g.filter((x) => x.g === 'message').map((x) => String(x.texte || '')); if (!m.length || !g.some((x) => x.g === 'offre')) fautesQ.push(c.id + ' rien envoyé'); for (const t of m) if (MERCI_OFFRE.test(t)) fautesQ.push(c.id + ' [' + c.lg + '] « ' + c.q + ' » → ' + t); }
  dit(!fautesQ.length && new Set(questions.map((c) => c.lg)).size === 5, `B4 réduction seulement demandée (${questions.length} conversations, 5 langues) : jamais « merci pour ton offre », même en secours`, fautesQ.join(' · '));
  dit(pct >= 95, `B3 note globale ${pct} % (≥ 95 % exigé)`, res.filter(({ r }) => r.fautes.length).map(({ c, r }) => c.id + ' « ' + c.q + ' » ' + r.fautes.join(',')).join(' · '));
  console.log(`\n${ko ? '❌' : '✅'} audit-ia-messages-banque : ${ok} verts, ${ko} rouges`);
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exitCode = 1; });
