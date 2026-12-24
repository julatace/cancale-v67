// ═════════════════════════════════════════════════════════════════════════════
//  « QUESTIONS FRÉQUENTES » DANS L'ANNONCE eBAY (23 déc. 2026, lot idees-dix), EXÉCUTÉ.
//        node scripts/audit-faq-annonce.cjs [--src dossier] [--sans-mutation]
//
//  Le VRAI module pur (src/ebay/faqAnnonce.js) et la VRAIE route (api/_lib/ebay-faq.js, creerFaqEbay) avec un faux
//  Trading à la forme documentée (GetItem : Description, ItemSpecifics/NameValueList, ConditionDisplayName,
//  BestOfferDetails, DispatchTimeMax ; GetMemberMessages : MemberMessageExchange/Question/Body). Données INVENTÉES.
//  Exigé :
//    A. un sujet n'entre que s'il a été DEMANDÉ (1 fois ici, ou 2 fois ailleurs) ; jamais sans question ;
//    B. une réponse n'est écrite que si l'annonce la dit ; sinon le sujet est écarté et DIT (`manque`) ;
//    C. tout type d'article : un vêtement (Taille), un sac (Longueur, Largeur), une montre (Diamètre du boîtier) ;
//    D. le bloc posé deux fois est REMPLACÉ, le reste de la description gardé à l'octet ;
//    E. la route : l'aperçu ne rend aucun texte ni pseudo d'acheteur ; sans confirmation ⇒ rien envoyé ; description
//       changée depuis l'aperçu ⇒ 409, rien envoyé ; le bloc est REFAIT au serveur (un texte envoyé par le navigateur
//       n'entre jamais) ; « fait » seulement relu ; questions pas lues ⇒ 503 (pas « aucune question ») ;
//    M. MUTATIONS : sujet sans question · réponse inventée · bloc ajouté deux fois · empreinte non vérifiée ⇒ ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUTATION = process.argv.includes('--sans-mutation');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ITEM = '123456789012';
function getItem({ desc, specs = [], etat = 'Occasion', detail = '', offres = 'true', delai = '2', statut = 'Active' }) {
  return `<?xml version="1.0"?><GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><Item><ItemID>${ITEM}</ItemID><Title>Veste en laine</Title>`
    + `<Description>${esc(desc)}</Description><ItemSpecifics>${specs.map(([n, v]) => `<NameValueList><Name>${n}</Name><Value>${v}</Value></NameValueList>`).join('')}</ItemSpecifics>`
    + `<ConditionDisplayName>${etat}</ConditionDisplayName>${detail ? `<ConditionDescription>${detail}</ConditionDescription>` : ''}`
    + `<BestOfferDetails><BestOfferEnabled>${offres}</BestOfferEnabled></BestOfferDetails><DispatchTimeMax>${delai}</DispatchTimeMax>`
    + `<SellingStatus><ListingStatus>${statut}</ListingStatus></SellingStatus></Item></GetItemResponse>`;
}
const messages = (l) => `<?xml version="1.0"?><GetMemberMessagesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><MemberMessage>${l.map(([item, body]) => `<MemberMessageExchange><Item><ItemID>${item}</ItemID></Item><Question><SenderID>acheteur_secret</SenderID><Body>${esc(body)}</Body></Question></MemberMessageExchange>`).join('')}</MemberMessage></GetMemberMessagesResponse>`;

async function batterie() {
  const F = await import(pathToFileURL(path.join(RACINE, 'src/ebay/faqAnnonce.js')).href);
  // A
  const s1 = F.sujetsDemandes({ ici: ['Bonjour, quelle taille ?'], ailleurs: ['Envoi rapide ?', 'Expédition quand ?', 'Dispo ?'] });
  const noms = s1.map((x) => x.sujet);
  dit(noms.includes('taille') && noms.includes('envoi') && !noms.includes('dispo') && !noms.includes('etat') && !noms.includes('mesures'), 'A. seuls les sujets DEMANDÉS entrent (1 fois ici, 2 fois ailleurs) ; jamais sans question', JSON.stringify(s1));
  dit(F.sujetsDemandes({ ici: [], ailleurs: [] }).length === 0, 'A. aucune question ⇒ aucun sujet');
  // B
  const fVide = F.faitsAnnonce({ enLigne: true });
  const { lignes: l0, manques: m0 } = F.lignesFaq({ sujets: [{ sujet: 'taille' }, { sujet: 'envoi' }, { sujet: 'prix' }, { sujet: 'etat' }, { sujet: 'mesures' }], faits: fVide, langue: 'fr' });
  dit(l0.length === 0 && m0.length === 5 && m0.every((m) => m.manque), 'B. l\'annonce ne dit rien ⇒ aucune réponse inventée, chaque sujet écarté et DIT', JSON.stringify({ l0, m0 }));
  // C
  const veste = F.faitsAnnonce({ enLigne: true, specifiques: [{ nom: 'Taille', valeur: 'M' }, { nom: 'Couleur', valeur: 'Bleu' }], delaiJours: 2, offres: true, etat: 'Occasion', etatDetail: 'Très bon état' });
  const sac = F.faitsAnnonce({ enLigne: true, specifiques: [{ nom: 'Longueur', valeur: '32 cm' }, { nom: 'Largeur', valeur: '12 cm' }, { nom: 'Matière', valeur: 'Cuir' }] });
  const montre = F.faitsAnnonce({ enLigne: true, specifiques: [{ nom: 'Diamètre du boîtier', valeur: '40 mm' }, { nom: 'Ring size', valeur: '' }] });
  const lv = F.lignesFaq({ sujets: ['taille', 'envoi', 'prix', 'etat'], faits: veste, langue: 'fr' }).lignes;
  const ls = F.lignesFaq({ sujets: ['mesures', 'taille'], faits: sac, langue: 'en' });
  const lm = F.lignesFaq({ sujets: ['mesures'], faits: montre, langue: 'de' }).lignes;
  dit(lv.length === 4 && /Taille : M/.test(lv[0].reponse) && /2 jour/.test(lv[1].reponse) && /Très bon état/.test(lv[3].reponse), 'C. un vêtement : taille, délai, offres, état — tous lus dans l\'annonce', JSON.stringify(lv));
  dit(ls.lignes.length === 1 && /Longueur : 32 cm · Largeur : 12 cm/.test(ls.lignes[0].reponse) && ls.manques[0].sujet === 'taille' && /measurements/i.test(ls.lignes[0].question), 'C. un sac : ses mesures (en anglais pour eBay.co.uk), pas de taille inventée', JSON.stringify(ls));
  dit(lm.length === 1 && /40 mm/.test(lm[0].reponse) && /Maße/.test(lm[0].question), 'C. une montre : le diamètre du boîtier (en allemand pour eBay.de)', JSON.stringify(lm));
  const srcF = fs.readFileSync(path.join(RACINE, 'src/ebay/faqAnnonce.js'), 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/sneaker|basket|semelle|paire/i.test(srcF), 'C. aucune règle ni aucun mot propre à un type d\'article (sneakers, paire, semelle)');
  // D
  const desc = '<p>Belle veste.</p>\n<ul><li>Laine</li></ul>';
  const h1 = F.htmlFaq(lv.slice(0, 2), 'fr'), h2 = F.htmlFaq(lv.slice(0, 3), 'fr');
  const d1 = F.descriptionAvecFaq(desc, h1), d2 = F.descriptionAvecFaq(d1, h2);
  dit(d1.startsWith(desc) && d2.startsWith(desc) && (d2.match(/data-vrm-faq/g) || []).length === 1 && d2.includes(h2) && !d2.includes(h1 + h2), 'D. posé deux fois : le bloc est REMPLACÉ, le reste gardé à l\'octet', d2);
  dit(F.htmlFaq([{ question: '<script>', reponse: 'a&b' }], 'fr').includes('&lt;script&gt;') && F.htmlFaq([], 'fr') === '', 'D. le texte est échappé ; aucune ligne ⇒ aucun bloc');

  // E — la route
  const R = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-faq.js')).href);
  let etat = { desc, revise: [], questionsKo: false, specs: [['Taille', 'M']] };
  const fetcher = async (url, o) => {
    const appel = o.headers['X-EBAY-API-CALL-NAME'];
    const corps = String(o.body || '');
    const x = (t) => new Response(t, { status: 200, headers: { 'content-type': 'text/xml' } });
    if (appel === 'GetItem') return x(getItem({ desc: etat.desc, specs: etat.specs }));
    if (appel === 'GetMemberMessages') {
      if (etat.questionsKo) return x('<GetMemberMessagesResponse><Ack>Failure</Ack></GetMemberMessagesResponse>');
      return x(corps.includes('<ItemID>') ? messages([[ITEM, 'Bonjour, quelle taille svp ?'], [ITEM, 'Vous envoyez quand ?']]) : messages([['999999999999', 'Faites-vous un prix ?'], ['999999999998', 'Prix négociable ?'], [ITEM, 'quelle taille ?']]));
    }
    if (appel === 'ReviseItem') {
      etat.revise.push(corps);
      const m = /<Description><!\[CDATA\[([\s\S]*?)\]\]><\/Description>/.exec(corps);
      if (m) etat.desc = m[1];
      return x('<ReviseItemResponse><Ack>Success</Ack></ReviseItemResponse>');
    }
    return x('<R><Ack>Failure</Ack></R>');
  };
  const faq = R.creerFaqEbay({ accessToken: async () => ({ ok: true, token: 'jeton-banc' }), fetcher, marche: () => ({ marketplace: 'EBAY_FR', siteId: 71 }), origine: 'https://banc.invalid' });
  const ctx = { owner: '11111111-1111-4111-8111-111111111111', compte: { suffixe: '' } };
  const ap = await faq.apercu({ itemId: ITEM }, ctx);
  const sujetsAp = (ap.body.lignes || []).map((l) => l.sujet);
  dit(ap.status === 200 && sujetsAp.includes('taille') && sujetsAp.includes('envoi') && sujetsAp.includes('prix') && ap.body.questionsIci === 2 && ap.body.questionsAilleurs === 2, 'E. l\'aperçu : les sujets demandés, leurs réponses lues dans l\'annonce, les nombres de questions', JSON.stringify(ap.body));
  dit(!/acheteur_secret|svp|Faites-vous/.test(JSON.stringify(ap.body)), 'E. l\'aperçu ne rend aucun texte ni pseudo d\'acheteur');
  let r = await faq.ajouter({ itemId: ITEM, sujets: ['taille'], empreinte: ap.body.empreinte }, ctx);
  dit(r.status === 400 && etat.revise.length === 0, 'E. sans confirmation ⇒ 400, rien envoyé', JSON.stringify(r));
  r = await faq.ajouter({ itemId: ITEM, sujets: ['taille'], empreinte: 'autre', confirme: true }, ctx);
  dit(r.status === 409 && r.body.reason === 'description-changee' && etat.revise.length === 0, 'E. description changée depuis l\'aperçu ⇒ 409, rien envoyé', JSON.stringify(r));
  r = await faq.ajouter({ itemId: ITEM, sujets: ['taille', 'envoi'], empreinte: ap.body.empreinte, confirme: true, html: '<b>FAUX</b>', lignes: [{ question: 'Q', reponse: 'inventée' }] }, ctx);
  const envoye = etat.revise[0] || '';
  dit(r.status === 200 && r.body.relu === true && etat.revise.length === 1 && /Taille : M/.test(envoye) && !/FAUX|inventée/.test(envoye) && envoye.includes('Belle veste.'), 'E. SON toucher : le bloc REFAIT au serveur (rien du navigateur), la description gardée, « fait » relu', JSON.stringify({ r, envoye: envoye.slice(0, 400) }));
  const ap2 = await faq.apercu({ itemId: ITEM }, ctx);
  r = await faq.ajouter({ itemId: ITEM, sujets: ['taille'], empreinte: ap2.body.empreinte, confirme: true }, ctx);
  dit(ap2.body.deja === true && r.status === 200 && (etat.desc.match(/data-vrm-faq/g) || []).length === 1, 'E. ajouté une 2e fois : remplacé, jamais deux blocs', etat.desc);
  etat.questionsKo = true;
  const ap3 = await faq.apercu({ itemId: ITEM }, ctx);
  dit(ap3.status === 503 && ap3.body.reason === 'questions-pas-lues', 'E. questions pas lues ⇒ 503 (« pas su » n\'est pas « aucune question »)', JSON.stringify(ap3));
}

function mutant(nom, fichier, de, vers) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-faq-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'src'));
  for (const e of fs.readdirSync(path.join(RACINE, 'src'))) { if (e === 'ebay') fs.cpSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e), { recursive: true }); else fs.symlinkSync(path.join(RACINE, 'src', e), path.join(tmp, 'src', e)); }
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  if (fs.existsSync(path.join(RACINE, 'package.json'))) fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
  const f = path.join(tmp, fichier);
  const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(de)) { fs.rmSync(tmp, { recursive: true, force: true }); return { nom, rouges: -1 }; }
  fs.writeFileSync(f, s.replace(de, vers));
  const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-mutation'], { encoding: 'utf8', timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { nom, rouges: ((r.stdout || '').match(/^❌/gm) || []).length + (r.status && !/vert/.test(r.stdout || '') ? 1 : 0) };
}

(async () => {
  await batterie();
  if (!SANS_MUTATION) {
    const P = 'src/ebay/faqAnnonce.js', S = 'api/_lib/ebay-faq.js';
    for (const m of [
      mutant('sujet sans question', P, '.filter((x) => x.ici >= 1 || x.ailleurs >= SEUIL_AILLEURS)', '.filter(() => true)'),
      mutant('réponse inventée', P, "f.delaiJours != null && f.delaiJours > 0 ? { texte: R.envoi[l].replace('{n}', String(f.delaiJours)) } : { manque: 'delai' }", "{ texte: R.envoi[l].replace('{n}', String(f.delaiJours || 2)) }"),
      mutant('bloc ajouté deux fois', P, 'if (BLOC.test(d)) return d.replace(BLOC, () => html);', ''),
      mutant('empreinte non vérifiée', S, "if (String(b.empreinte || '') !== empreinte(t.a.description))", 'if (false)'),
    ]) dit(m.rouges > 0, `M. mutation « ${m.nom} » ⇒ l'audit passe au rouge — ${m.rouges} contrôle(s) rouge(s)`);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
