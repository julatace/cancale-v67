#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (5 déc.) — LE SUJET D'ABORD, ET UNE CONDITION NE CONSTATE RIEN (§5 « Les emails »)
//  Revue des familles de api/email-inbound.js. Trois défauts reproduits en EXÉCUTANT la vraie route
//  sur une fausse base, avec des e-mails INVENTÉS à la forme des vrais (aucune vraie donnée) :
//   V  le VERSEMENT (`email_final_*`, une source de la date de versement ⇒ du CA déclaré) était décidé
//      par un mot du CORPS, même dans une phrase au futur ou sous condition : « l'argent sera disponible
//      dans ton porte-monnaie une fois que… » faisait d'une VENTE (« Tu as vendu… ») un versement (ni vente
//      rangée, ni anti double vente) ; « si l'acheteur ne signale rien, 41,00 € seront disponibles… »
//      (commande livrée) et « sera viré sur ton compte bancaire » (le transfert bancaire, famille connue
//      PAR SON SUJET) devenaient un « argent reçu ».
//   F  le FAVORI était décidé par le mot « favoris » n'importe où dans le corps : « Ajoute-le à tes
//      favoris » (un membre suivi a mis en ligne un article, famille connue par son sujet) ou un lien
//      « tes favoris » (Confirmation requise, qui ne sonnait plus) sonnaient « ❤️ Nouveau favori ! ».
//   O  l'OFFRE : la lecture ratée de sa ligne (clé compatible) n'écrivait rien et répondait 200 — l'offre
//      n'était rangée nulle part et le collecteur ne rejouait pas (§5 : jamais 200 sur un e-mail pas rangé).
//  Et ce qui doit rester : une vraie finalisation (sujet, ou phrase qui la CONSTATE), un vrai favori,
//  une vraie offre rangée.
//    node scripts/audit-email-sujet-dabord.cjs            (AUDIT_RACINE=<arbre> pour un autre arbre)
//    node scripts/audit-email-sujet-dabord.cjs --prouve   chaque mutation doit rendre ROUGE
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'condition-constate': [['api/_lib/versement-email.js', '.some((p) => !CONDITION.test(p) && !FUTUR.test(p) && VERSEMENT.some((r) => r.test(p)))', '.some((p) => VERSEMENT.some((r) => r.test(p)))']],
  'corps-avant-sujet': [['api/email-inbound.js', 'const corpsMetier = (sujetConversation || familleDuSujet) ? \'\' : corpsTexte;', 'const corpsMetier = sujetConversation ? \'\' : corpsTexte;']],
  'condition-oubliee': [['api/_lib/versement-email.js', '!CONDITION.test(p) && !FUTUR.test(p)', '!FUTUR.test(p)']],
  'futur-oublie': [['api/_lib/versement-email.js', '!CONDITION.test(p) && !FUTUR.test(p)', '!CONDITION.test(p)']],
  'favori-par-un-mot': [['api/email-inbound.js', 'const favoriConstate = !familleDuSujet && (/favoris?\\b/i.test(subject) || FAVORI_AJOUTE.test(corpsTexte));', 'const favoriConstate = /favoris?\\b/i.test(textAll);']],
  'favori-constat-oublie': [['api/email-inbound.js', '(/favoris?\\b/i.test(subject) || FAVORI_AJOUTE.test(corpsTexte))', '(/favoris?\\b/i.test(subject))']],
  'offre-200-sans-ligne': [['api/email-inbound.js', "if (idOffre === undefined) { marquerEcritureRatee(); await repondre(res, 503,", "if (false) { marquerEcritureRatee(); await repondre(res, 503,"],
    ['api/email-inbound.js', "const key = idOffre.slice('email_offer_'.length);", "const key = idOffre ? idOffre.slice('email_offer_'.length) : 'm0';"]],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };
const J = '22222222-2222-4222-8222-222222222222';
const ADR = 'boutique-banc_7q@icloud.com';
let base = new Map();
let panneLecture = null;   // préfixe d'id dont la LECTURE échoue (500)
const k = (o, i) => o + '|' + i;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url));
  if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
  const q = u.searchParams;
  const methode = (o.method || 'GET').toUpperCase();
  const id = (q.get('id') || '').replace(/^eq\./, '');
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  if (methode === 'GET') {
    if (panneLecture && id.startsWith(panneLecture)) return rep({ message: 'panne' }, 500);
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
    if (id === 'vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
    if (/vrm_email_preuve_/.test(u.search)) {
      const { idPreuve } = await import('file://' + path.join(R, 'api/_lib/preuve-adresse.js'));
      return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]);
    }
    if (!id || !owner) return rep([]);
    const d = base.get(k(owner, id));
    return rep(d === undefined ? [] : [{ id, data: d }]);
  }
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body || '[]');
    const ignore = /ignore-duplicates/.test(((o.headers || {}).Prefer) || '');
    const out = [];
    for (const l of lignes) {
      if (!l.owner) return rep({ message: 'sans vendeur' }, 400);
      if (ignore && base.has(k(l.owner, l.id))) continue;
      base.set(k(l.owner, l.id), JSON.parse(JSON.stringify(l.data))); out.push({ id: l.id });
    }
    return rep(ignore ? out : '', 201);
  }
  if (methode === 'PATCH') {
    const kk = k(owner, id);
    if (!owner || !base.has(kk)) return rep([]);
    base.set(kk, JSON.parse(o.body).data);
    return rep([{ id }]);
  }
  return rep([]);
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
// L'expéditeur relayé par une adresse masquée (la forme mesurée des e-mails Vinted reçus chez lui).
const FROM = `"Vinted" <no-reply_at_vinted_fr_banc000_xyz@icloud.com>`;
let n = 0;
const mail = (subject, text) => ({ messageId: `<sujet-dabord-${++n}@banc>`, from: FROM, to: ADR, subject, text, html: '', attachments: [], source: 'gmail-v2', authentification: 'mx.google.com; dkim=pass header.i=@icloud.com; dmarc=pass header.from=icloud.com', sourceDate: '2026-11-20T09:15:00.000Z' });
const ART = 'Baskets banc blanches taille 41';
const TX = '9000000001';

(async () => {
  process.env.VRM_OWNER_UID = J;
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-sujet';
  const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?sujet-dabord');
  const envoyer = async (body) => { const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-sujet' }, body }, res); return res; };
  const lignes = (prefixe) => [...base.entries()].filter(([x]) => x.startsWith(J + '|' + prefixe)).map(([x, d]) => ({ id: x.split('|')[1], d }));
  const journal = () => { const j = base.get(k(J, 'push_journal')); return j && Array.isArray(j.entrees) ? j.entrees : []; };
  // Ce qui a sonné : le journal des notifications ET les clés réservées (`push_dedup`, posées même quand
  // la catégorie « favori » est éteinte chez lui ne sonne pas — ici, une clé `fav-` = un favori constaté).
  const dedup = () => { const d = base.get(k(J, 'push_dedup')); return d && Array.isArray(d.keys) ? d.keys : []; };
  const pushs = (re) => [...journal().map((e) => String(e && e.cle || '') + ' ' + String(e && e.titre || '')), ...dedup()].filter((x) => re.test(x));
  const type = (r) => String(r && r.corps && r.corps.type);

  await essaie('V — le versement se constate', async () => {
    // V1 · une VENTE dont le corps annonce l'argent POUR PLUS TARD.
    base = new Map();
    let r = await envoyer(mail('Tu as vendu un article sur Vinted !', `Bonjour vendeurbanc,\n\nacheteurbanc a acheté ${ART} 45,00 €\n\nEnvoie la commande sous 5 jours ouvrés. Une fois que l'acheteur aura confirmé la réception, l'argent sera disponible dans ton porte-monnaie Vinted.\n\nVoir la commande <https://www.vinted.fr/transactions/${TX}>\n`));
    dit(type(r) === 'vente' && lignes('email_sale_').length === 1, 'V1a une VENTE (sujet « Tu as vendu ») reste une vente, rangée', `${r.code} ${type(r)} · ventes ${lignes('email_sale_').length}`);
    dit(lignes('email_final_').length === 0, 'V1b « l’argent sera disponible… une fois que » ne range AUCUN versement (ni date de versement, ni CA)', JSON.stringify(lignes('email_final_').map((x) => x.d.transaction)));
    // V2 · « Commande livrée » : la finalisation est une CONDITION.
    base = new Map();
    r = await envoyer(mail(`La commande « ${ART} » a été livrée`, `Bonjour vendeurbanc,\n\nLa commande a été livrée à l'acheteur. Si l'acheteur ne signale aucun problème sous 2 jours, la transaction sera finalisée et 41,00 € seront disponibles dans ton porte-monnaie.\n`));
    dit(type(r) !== 'finalisation' && lignes('email_final_').length === 0, 'V2 « si… la transaction sera finalisée et 41,00 € seront disponibles » ne constate aucun versement', `${type(r)} · ${lignes('email_final_').length}`);
    dit(r.code === 200 && lignes('email_inconnu_').length === 1, 'V2b l’e-mail n’est pas jeté (gardé, 200)', `${r.code} · ${lignes('email_inconnu_').length}`);
    // V2c · la condition seule (présent) ; V2d · le futur seul.
    for (const [nom, corps] of [['V2c « dès que l’acheteur confirme, les 41,00 € sont ajoutés » (condition au présent)', "Dès que l'acheteur confirme la réception, les 41,00 € sont ajoutés à ton porte-monnaie."],
      ['V2d « les 41,00 € seront disponibles dans ton porte-monnaie d’ici 2 jours » (futur)', "Les 41,00 € seront disponibles dans ton porte-monnaie d'ici 2 jours."]]) {
      base = new Map();
      r = await envoyer(mail('Ta commande avance', `Bonjour vendeurbanc,\n\n${corps}\n`));
      dit(type(r) !== 'finalisation' && lignes('email_final_').length === 0, nom + ' : aucun versement', `${type(r)} · ${lignes('email_final_').length}`);
    }
    // V3 · le transfert bancaire : une famille connue PAR SON SUJET.
    base = new Map();
    r = await envoyer(mail('Le transfert bancaire est en cours', `Bonjour vendeurbanc,\n\nTon transfert bancaire est en cours.\nMontant viré sur ton compte bancaire : 120,00 €\nIl arrivera sous 3 à 5 jours ouvrés.\n`));
    dit(type(r) === 'connu-sans-action' && lignes('email_final_').length === 0, 'V3 « Le transfert bancaire est en cours » (sujet) reste un virement vers sa banque, jamais un versement compté deux fois', `${type(r)} · ${lignes('email_final_').length}`);
    // V4–V5 · ce qui doit rester : la finalisation par son sujet, ou par une phrase qui la CONSTATE.
    base = new Map();
    r = await envoyer(mail('La transaction est finalisée', `Bonjour vendeurbanc,\n\nLa vente de ${ART} a été réalisée.\nViré sur ton compte Vinted : 41,00 €\nN° de transaction : ${TX}\n`));
    const f = lignes('email_final_');
    dit(type(r) === 'finalisation' && f.length === 1 && f[0].d.montant === '41,00' && f[0].d.transaction === TX, 'V4 une vraie finalisation est rangée (montant, n° de transaction)', `${type(r)} · ${JSON.stringify(f.map((x) => [x.d.montant, x.d.transaction]))}`);
    base = new Map();
    r = await envoyer(mail('Bonne nouvelle !', `Bonjour vendeurbanc,\n\nL'acheteur a confirmé la commande. Les 41,00 € ont été ajoutés à ton porte-monnaie.\n`));
    dit(type(r) === 'finalisation' && lignes('email_final_').length === 1, 'V5 une phrase du corps qui CONSTATE le versement suffit (sujet neutre)', type(r));
  });

  await essaie('F — le favori se constate', async () => {
    base = new Map();
    let r = await envoyer(mail('membrebanc a mis en ligne un nouvel article', `Découvre le nouvel article de membrebanc. Ajoute-le à tes favoris pour ne pas le rater.\n`));
    dit(type(r) === 'connu-sans-action' && pushs(/favori|\bfav-/i).length === 0, 'F1 « a mis en ligne un nouvel article » (sujet) : famille connue, aucun « Nouveau favori »', `${type(r)} · ${JSON.stringify(pushs(/favori|\bfav-/i))}`);
    base = new Map();
    r = await envoyer(mail(`${ART} - Confirmation requise`, `Ta commande a été livrée. Tu as jusqu'au 22 nov. pour signaler un problème.\nRetrouve aussi tes favoris dans l'application.\n`));
    dit(type(r) === 'action' && pushs(/favori|\bfav-/i).length === 0, 'F2 « Confirmation requise » sonne SA demande, pas un favori (un lien « tes favoris » ne constate rien)', `${type(r)} · ${JSON.stringify(journal().map((e) => e.titre))}`);
    base = new Map();
    r = await envoyer(mail('membrebanc a ajouté ton article à ses favoris', `membrebanc a ajouté ton article « ${ART} » dans ses favoris.\n`));
    dit(type(r) === 'favori', 'F3 un vrai favori est toujours un favori', type(r));
    base = new Map();
    r = await envoyer(mail('Bonne nouvelle !', `membrebanc a ajouté ton article « ${ART} » dans ses favoris. Fais-lui une offre !\n`));
    dit(type(r) === 'favori', 'F4 le corps qui CONSTATE « a ajouté ton article … dans ses favoris » suffit (sujet neutre)', type(r));
  });

  await essaie('O — une offre pas rangée n’est jamais « reçue »', async () => {
    base = new Map(); panneLecture = 'email_offer_';
    let r = await envoyer(mail(`Nouvelle offre pour ${ART}`, `acheteurbanc t'a fait une offre de 38,00 € pour ${ART}.\n`));
    panneLecture = null;
    dit(r.code === 503, 'O1 lecture de sa ligne ratée ⇒ 503 (le collecteur rejoue), jamais 200', `${r.code} ${JSON.stringify(r.corps).slice(0, 120)}`);
    base = new Map();
    r = await envoyer(mail(`Nouvelle offre pour ${ART}`, `acheteurbanc t'a fait une offre de 38,00 € pour ${ART}.\n`));
    const o = lignes('email_offer_');
    dit(r.code === 200 && type(r) === 'offre' && o.length === 1 && o[0].d.montant === '38,00', 'O2 base saine : l’offre est rangée (montant)', `${r.code} · ${JSON.stringify(o.map((x) => x.d.montant))}`);
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
