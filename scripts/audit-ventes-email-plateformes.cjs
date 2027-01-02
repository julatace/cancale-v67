#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES VENTES LEBONCOIN, EBAY, VESTIAIRE LUES DANS LEUR E-MAIL, SANS GABARIT (10 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « ça ne sert à rien que je t'envoie le modèle du mail, il est sûrement amené à changer […] fais quelque
// chose de vraiment intelligent qui reconnaît le mail de la vente. Pareil pour Leboncoin, pareil pour eBay. »
//
// EXÉCUTE la vraie route `api/email-inbound.js` (loi 10) contre une fausse base servie dans sa forme réelle (app_data
// owner/id/data, `owner=eq.`, `id=in.(…)`, `data->>rev`, PATCH `return=representation`), sur des e-mails INVENTÉS — aucune
// donnée réelle, aucune forme réelle recopiée (aucun e-mail de vente de ces trois sites n'est jamais arrivé en base).
//
//   V  pour CHAQUE plateforme, ≥ 6 mises en page / langues du MÊME évènement (texte seul, HTML en tableaux, HTML moderne
//      avec données schema.org, sujet changé, blocs dans un autre ordre, autre langue, e-mail brut MIME) ⇒ une vente SÛRE,
//      la même identité (n° de commande / annonce), jamais le titre ;
//   X  pièges ⇒ jamais une vente : marketing, offre, « aime », mise en vente, achat (lui acheteur), faux expéditeur
//      (nom affiché, domaine voisin, DMARC en échec), annulation sans vente connue ;
//   C  champ manquant ⇒ « pas su » (montant null, limite vide), jamais un faux ; autre devise gardée, jamais convertie ;
//   D  doublons : le même e-mail rejoué ⇒ une vente ; deux e-mails (vente puis étiquette) ⇒ une vente ; annulation sûre
//      d'une vente connue ⇒ la vente est défaite ; Vestiaire ⇒ aussi dans `vc_ventes` (une seule, clé de l'extension) ;
//   P  probable : transféré par lui, ou sujet de vente sans identité ⇒ « à confirmer », e-mail gardé entier ;
//   E  lecture ratée / écriture ratée ⇒ 503, rien rangé ;
//   N  la notification « Nouvelle vente Vestiaire · 120 € » (une fois) ;
//   W  Vinted inchangé : la vente Vinted suit son chemin (`email_sale_`), le classeur la reconnaît aussi.
//   I  (28 déc., mail-ebay — Julien : « Erreur ») le conseil d'eBay « Cet objet n'a pas encore été vendu ? Voici quelques
//      idées 💡 » (le sujet exact, lien d'objet, désinscription) et ses négations en cinq langues ⇒ JAMAIS une vente (ni sûre, ni
//      à confirmer), l'e-mail gardé ; les vrais avis de vente d'eBay en cinq langues ⇒ sûrs ; un lien d'objet sous un sujet
//      qui n'est pas un avis de vente ⇒ rien ; une ligne sans montant, article ni commande ⇒ « à vérifier », hors totaux.
// Usage : node scripts/audit-ventes-email-plateformes.cjs   (VRM_RACINE=<arbre> pour juger un autre code)
//         node scripts/audit-ventes-email-plateformes.cjs --prouve   (chaque mutation de la règle doit être attrapée)
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');

// ── --prouve : chaque mutation de la règle doit faire passer l'audit au ROUGE ──────────────
if (process.argv.includes('--prouve')) {
  const MUT_TOUTES = [
    ['faux expéditeur accepté', 'api/_lib/vente-email-classeur.js', "if (exp.verdict === 'imite') return rendu(", "if (false) return rendu("],
    ['sûre sans identité', 'api/_lib/vente-email-classeur.js', 'EXP_SURS.includes(exp.verdict) && identite && !marketing', 'EXP_SURS.includes(exp.verdict) && !marketing'],
    ['une condition au futur constate une annulation', 'api/_lib/vente-email-classeur.js', '(FUTUR.test(p) || !FIN_CONSTATEE.test(p))', '(false)'],
    ['deux n° différents : le premier gagne', 'api/_lib/vente-email-classeur.js', "let commande = toutesCmd.size === 1 ? [...toutesCmd][0] : '';", "let commande = toutesCmd.size >= 1 ? [...toutesCmd][0] : '';"],
    ['« mis en vente » pris pour une vente', 'api/_lib/vente-email-classeur.js', "if (F.annonce.test(s)) return 'annonce';", ''],
    ['une fin crée une vente', 'api/email-inbound.js', "if (!existe || cls.issue !== 'sure') return false;", ''],
    ['écriture ratée acquittée', 'api/email-inbound.js', "const r = await modifierCas(id, (cur) => { nouvelle = !cur; return fusionVenteEmail(cur, cls, { messageId, emailAt, recuLe: now }); });\n  if (r === null) { await ko503(); return true; }", "const r = await modifierCas(id, (cur) => { nouvelle = !cur; return fusionVenteEmail(cur, cls, { messageId, emailAt, recuLe: now }); });"],
    ['un montant ambigu gardé', 'api/_lib/vente-email-classeur.js', 'r[k] = null;   // deux valeurs : pas su', 'r[k] = r[k];'],
    ['un rejeu réécrit la ligne', 'api/_lib/vente-email-classeur.js', 'if (prev && JSON.stringify(n) === JSON.stringify(prev)) return undefined;', ''],
    ['probable sans sujet ni identité', 'api/_lib/vente-email-classeur.js', 'score >= SEUIL_PROBABLE && (!!fs || identite)', 'score >= SEUIL_PROBABLE'],
    ['une négation « pas encore vendu » lue comme une vente (mail-ebay)', 'api/_lib/vente-email-classeur.js', "  if (F.invendu.test(s)) return 'invendu';\n", ''],
    ['un conseil eBay lu comme une vente (mail-ebay)', 'api/_lib/vente-email-classeur.js', "  if (F.conseil.test(s) && !VENTE_EBAY.test(s)) return 'invendu';\n", ''],
    ['eBay sûre sur un simple lien d’objet (mail-ebay)', 'api/_lib/vente-email-classeur.js', "const preuveEbay = site !== 'ebay' || (avisEbay && identite) || !!commande;", 'const preuveEbay = true;'],
    ['eBay « à confirmer » sans avis ni commande (mail-ebay)', 'api/_lib/vente-email-classeur.js', "site === 'ebay' ? !marketing && (avisEbay || !!commande) : (!!fs || identite)", '(!!fs || identite)'],
    ['un vrai avis de vente eBay pas reconnu (mail-ebay)', 'api/_lib/vente-email-classeur.js', "return !!s && VENTE_EBAY.test(s) && !F.invendu.test(s);", 'return false;'],
    ['la vente vide reste « à expédier » (mail-ebay)', 'api/_lib/ventes-email-sites.js', "{ x.issue = 'probable'; x.aVerifier = true; }", '{ }'],
  ];
  // VEP_MUT=<mot> : seulement les mutations dont le nom contient ce mot (une machine chargée) ; sans lui, toutes.
  const MUT = process.env.VEP_MUT ? MUT_TOUTES.filter((m) => m[0].includes(process.env.VEP_MUT)) : MUT_TOUTES;
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUT) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vep-mut-'));
    execFileSync('cp', ['-r', path.join(R, 'api'), path.join(R, 'src'), path.join(R, 'package.json'), dir]);
    try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
    const f = path.join(dir, fichier);
    const t = fs.readFileSync(f, 'utf8');
    if (!t.includes(avant)) { console.log('⚠️  mutation introuvable : ' + nom); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, t.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, VRM_RACINE: dir }, stdio: 'pipe', timeout: 240000 }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ attrapée : ' : '❌ PAS attrapée : ') + nom);
    if (rouge) attrapees++;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUT.length} mutations attrapées`);
  process.exit(attrapees === MUT.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };

const J = '11111111-1111-4111-8111-111111111111';
const ADR = 'ventes-banc_7q@privaterelay.appleid.com';

// ── La fausse base (la forme de audit-vestiaire-email, plus `id=in.(…)`) ──────────────────
let base = new Map();
let etat = {};
const k = (o, i) => o + '|' + i;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': status >= 500 ? 'text/html' : 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url));
  if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
  const q = u.searchParams;
  const methode = (o.method || 'GET').toUpperCase();
  const idq = q.get('id') || '';
  const id = idq.replace(/^eq\./, '');
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  if (methode === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
    if (id === 'vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
    if (String(idq).startsWith('like.vrm_email_preuve_') || /vrm_email_preuve_/.test(u.search)) {
      const { idPreuve } = await import(path.join(R, 'api/_lib/preuve-adresse.js'));
      return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]);
    }
    if (etat.lectureKO && (id.startsWith(etat.lectureKO) || (idq.startsWith('in.(') && idq.includes(etat.lectureKO)))) return rep('<html>522</html>', 522);
    if (!owner) return rep([]);
    if (idq.startsWith('in.(')) {
      const ids = decodeURIComponent(idq.slice(4, -1)).split(',');
      return rep(ids.filter((x) => base.has(k(owner, x))).map((x) => ({ id: x })));
    }
    if (!id) return rep([]);
    const d = base.get(k(owner, id));
    return rep(d === undefined ? [] : [{ id, data: d }]);
  }
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body || '[]');
    if (etat.ecritureKO && lignes.some((l) => String(l.id).startsWith(etat.ecritureKO))) return rep('<html>503</html>', 503);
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
    const d = base.get(kk);
    const rev = q.get('data->>rev');
    if (rev === 'is.null' ? d.rev != null : rev && String(d.rev) !== rev.replace(/^eq\./, '')) return rep([]);
    if (etat.ecritureKO && id.startsWith(etat.ecritureKO)) return rep('<html>503</html>', 503);
    base.set(kk, JSON.parse(o.body).data);
    return rep([{ id }]);
  }
  return rep([]);
};

// ── Les e-mails INVENTÉS ─────────────────────────────────────────────────────────────────
const AUTH = (d) => `mx.google.com; dkim=pass header.i=@${d} header.s=s1 header.b=abc; spf=pass smtp.mailfrom=${d}; dmarc=pass (p=REJECT) header.from=${d}`;
let n = 0;
const mail = (o) => ({ messageId: o.messageId || `<banc-${++n}@vep>`, from: o.from, to: ADR, subject: o.subject, text: o.text || '', html: o.html || '', attachments: [], sourceDate: o.date || '2026-12-10T09:15:00.000Z', ...(o.auth ? { authentification: o.auth } : {}) });

// eBay : commande 12-34567-89012, objet 254433221100, 89,00 €, à expédier avant le 14 déc.
const EB = { cmd: '12-34567-89012', itm: '254433221100' };
const ebFrom = 'eBay <ebay@ebay.fr>';
const ebLiens = `https://www.ebay.fr/mesh/ord/details?orderid=${EB.cmd}&source=email`;
const ebItm = `https://www.ebay.fr/itm/${EB.itm}?mkevt=1`;
const EBAY = {
  texte: mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Vous avez vendu Nike Air Max 90 blanche 42 !', text: `Bonne nouvelle !\nVotre objet a été vendu.\nNike Air Max 90 blanche 42\nPrix de vente : 89,00 €\nNuméro de commande : ${EB.cmd}\nExpédiez l'objet avant le 14 déc.\nVoir la commande : ${ebLiens}\nSi l'acheteur ne paie pas, la vente sera annulée.` }),
  tables: mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Votre objet est vendu : Nike Air Max 90 blanche 42', html: `<table><tr><td><img src="https://ir.ebaystatic.com/logo.png"></td></tr><tr><td><h1>Félicitations, votre objet a été vendu</h1></td></tr><tr><td>Prix de vente</td><td>89,00&nbsp;EUR</td></tr><tr><td>N° de commande</td><td>${EB.cmd}</td></tr><tr><td><a href="${ebItm}">Nike Air Max 90 blanche 42</a></td></tr><tr><td>Expédiez avant le 14 décembre 2026</td></tr><tr><td><a href="${ebLiens}">Voir les détails</a></td></tr><tr><td style="font-size:10px">Données inventées pour le banc</td></tr></table>` }),
  moderne: mail({ from: 'eBay <ebay@reply.ebay.fr>', auth: AUTH('reply.ebay.fr'), subject: 'C’est vendu ! Préparez l’envoi', html: `<div style="display:flex;flex-direction:column"><section><p>Votre acheteur a payé.</p></section><section><a href="${ebLiens}">Commande</a></section><section><span>Total : 96,50 €</span></section></div><script type="application/ld+json">{"@context":"https://schema.org","@type":"Order","orderNumber":"${EB.cmd}","orderStatus":"https://schema.org/OrderProcessing","acceptedOffer":{"@type":"Offer","price":"89.00","priceCurrency":"EUR","itemOffered":{"@type":"Product","name":"Nike Air Max 90 blanche 42"}}}</script>` }),
  sujetChange: mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Une action est attendue de votre part', html: `<p>Vous avez vendu cet objet : Nike Air Max 90 blanche 42.</p><p>Prix de vente : 89,00 €</p><p><a href="${ebLiens}">Voir la commande</a></p>` }),
  ordre: mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Objet vendu', html: `<p><a href="${ebLiens}">Commande ${EB.cmd}</a></p><p>Prix de vente : 89,00 €</p><p>Expédiez avant le 14/12/2026.</p><h2>Votre objet a été vendu</h2><p><a href="${ebItm}">Nike Air Max 90</a></p>` }),
  anglais: mail({ from: 'eBay <ebay@ebay.com>', auth: AUTH('ebay.com'), subject: 'You sold: Nike Air Max 90 white 42', html: `<table><tr><td>Congratulations, your item sold!</td></tr><tr><td>Order number: ${EB.cmd}</td></tr><tr><td>Sale price: €89.00</td></tr><tr><td>Ship by Dec 14, 2026</td></tr><tr><td><a href="https://www.ebay.com/mesh/ord/details?orderid=${EB.cmd}">View order</a></td></tr></table>` }),
  allemand: mail({ from: 'eBay <ebay@ebay.de>', auth: AUTH('ebay.de'), subject: 'Ihr Artikel wurde verkauft: Nike Air Max 90 weiß 42', text: `Glückwunsch, Ihr Artikel wurde verkauft.\nBestellnummer: ${EB.cmd}\nVerkaufspreis: 89,00 EUR\nBitte versenden bis zum 14.12.2026.\n${ebLiens.replace('ebay.fr', 'ebay.de')}` }),
};
// Leboncoin : transaction 2600123456, annonce 2789012345, 65 €.
const LB = { tx: '2600123456', ad: '2789012345' };
const lbFrom = 'leboncoin <no-reply@leboncoin.fr>';
const lbTx = `https://www.leboncoin.fr/compte/part/transaction/${LB.tx}?utm_source=email`;
const lbAd = `https://www.leboncoin.fr/ad/chaussures/${LB.ad}`;
const LBC = {
  texte: mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Votre article a été vendu !', text: `Bonne nouvelle : votre article « New Balance 550 blanche 41 » a été vendu.\nL'acheteur a payé avec le paiement sécurisé.\nPrix de vente : 65 €\nVous recevrez : 65,00 €\nExpédiez votre colis avant le 15 décembre.\n${lbTx}` }),
  tables: mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Vous avez une nouvelle vente', html: `<table><tr><td><h1>Vous avez vendu « New Balance 550 blanche 41 »</h1></td></tr><tr><td>Montant de la vente</td></tr><tr><td>Prix de vente : 65,00 €</td></tr><tr><td><a href="${lbTx}">Voir la transaction</a></td></tr><tr><td><a href="${lbAd}">Voir l'annonce</a></td></tr></table>` }),
  moderne: mail({ from: 'leboncoin <transactions@mail.leboncoin.fr>', auth: AUTH('mail.leboncoin.fr'), subject: 'Vendu ! Il ne reste plus qu’à expédier', html: `<div><div><a href="${lbTx}" style="border-radius:8px">Expédier</a></div><div>New Balance 550 blanche 41</div><div>Prix de vente : 65 €</div></div>` }),
  sujetChange: mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Bonne nouvelle', html: `<p>L'acheteur a payé votre article New Balance 550.</p><p>Prix de vente : 65,00 €</p><p><a href="${lbTx}">Suivre la transaction</a></p>` }),
  ordre: mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Article vendu', html: `<p><a href="${lbTx}">Transaction</a></p><p>Prix de vente : 65 €</p><p>Votre article a été vendu.</p>` }),
  anglais: mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Your item has been sold', text: `Good news, you sold New Balance 550.\nSale price: 65.00 EUR\nShip before December 15.\n${lbTx}` }),
  mime: null,
};
// Le même e-mail Leboncoin en BRUT MIME (sujet RFC 2047 en base64, HTML en quoted-printable).
const qp = (s) => Buffer.from(s, 'utf8').toString('binary').split('').map((c) => { const b = c.charCodeAt(0); return (b > 126 || c === '=') ? '=' + b.toString(16).toUpperCase().padStart(2, '0') : c; }).join('').replace(/(.{70})/g, '$1=\r\n');
LBC.mime = { raw: ['From: ' + lbFrom, 'To: ' + ADR, 'Subject: =?UTF-8?B?' + Buffer.from('Votre article a été vendu !').toString('base64') + '?=', `Message-ID: <lbc-mime-${++n}@vep>`, 'Date: Thu, 10 Dec 2026 10:15:00 +0100', 'MIME-Version: 1.0', 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: quoted-printable', '', qp(`<p>Votre article New Balance 550 a été vendu.</p><p>Prix de vente : 65,00 €</p><p><a href="${lbTx}">Voir</a></p>`), ''].join('\r\n') };
// Vestiaire (une forme NOUVELLE : le sujet n'est plus « Votre article vient d'être vendu (#…) ») : article 40001234.
const VC = { pid: '40001234' };
const vcFrom = '"Vestiaire Collective" <noreply_at_vestiairecollective_com_ab12cd34ef@privaterelay.appleid.com>';
const vcAuth = 'mx.google.com; dkim=pass header.i=@privaterelay.appleid.com; dmarc=pass header.from=privaterelay.appleid.com';
const vcLien = `https://www.vestiairecollective.com/femme-sacs/sacs-a-main/longchamp/sac-le-pliage-noir-${VC.pid}.shtml`;
const VEST = {
  texte: mail({ from: vcFrom, auth: vcAuth, subject: 'Félicitations, votre article est vendu', text: `Votre article a trouvé preneur !\nRéf. article : ${VC.pid}\nLongchamp Sac Le Pliage noir\nVotre prix de vente : 150,00 €\nVous gagnez : 120,00 €\nMerci d'expédier votre article avant le vendredi 18 décembre.` }),
  tables: mail({ from: vcFrom, auth: vcAuth, subject: 'Vendu ! Expédiez votre article', html: `<table><tr><td>Vente confirmée</td></tr><tr><td><a href="${vcLien}">Longchamp Sac Le Pliage noir</a></td></tr><tr><td>Vous gagnez&nbsp;:</td><td>120,00&nbsp;€</td></tr><tr><td>Expédiez avant le 18 décembre</td></tr></table>` }),
  moderne: mail({ from: 'Vestiaire Collective <noreply@e.vestiairecollective.com>', auth: AUTH('e.vestiairecollective.com'), subject: 'Bonne nouvelle : c’est vendu', html: `<div class="card"><a href="${vcLien}"><img src="https://images.vestiairecollective.com/produit/${VC.pid}-1.jpg"></a><div>Longchamp Sac Le Pliage noir</div><div><span>Vous gagnez</span> <strong>120,00 €</strong></div></div>` }),
  sujetChange: mail({ from: vcFrom, auth: vcAuth, subject: 'Prochaine étape pour votre article', html: `<p>Votre article a été vendu.</p><p>Vous gagnez : 120,00 €</p><p><a href="${vcLien}">Voir l'article</a></p>` }),
  ordre: mail({ from: vcFrom, auth: vcAuth, subject: 'Article vendu', html: `<p>Vous gagnez : 120,00 €</p><p><a href="${vcLien}">Longchamp</a></p><p>Expédiez avant le 18 décembre.</p><h1>Votre article a été vendu</h1>` }),
  anglais: mail({ from: vcFrom, auth: vcAuth, subject: 'Your item has sold!', html: `<p>Great news, your item sold.</p><p>You earn: €120.00</p><p>Please ship before December 18.</p><p><a href="${vcLien}">View item</a></p>` }),
  italien: mail({ from: vcFrom, auth: vcAuth, subject: 'Il tuo articolo è stato venduto', html: `<p>Hai venduto il tuo articolo.</p><p>Guadagni: 120,00 €</p><p>Spedisci entro il 18/12/2026.</p><p><a href="${vcLien}">Articolo</a></p>` }),
  espagnol: mail({ from: vcFrom, auth: vcAuth, subject: '¡Tu artículo se ha vendido!', text: `Has vendido tu artículo.\nRecibirás: 120,00 €\n${vcLien}` }),
};

const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };

(async () => {
  process.env.VRM_OWNER_UID = J;
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-vep';
  const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?vep');
  let C = null; try { C = await import('file://' + path.join(R, 'api/_lib/vente-email-classeur.js')); } catch (_) { C = null; }
  const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-vep' }, body: JSON.parse(JSON.stringify(body)) }, res); return res; };
  const lignes = (prefixe) => [...base.keys()].filter((x) => x.startsWith(J + '|' + prefixe)).map((x) => ({ id: x.split('|')[1], d: base.get(x) }));
  const ventesEmail = () => lignes('vente_email_');
  const inconnus = () => lignes('email_inconnu_').map((x) => x.d);

  // ── V : chaque plateforme, chaque mise en page ──────────────────────────────────────
  for (const [site, jeu, idAttendu] of [['ebay', EBAY, 'vente_email_ebay_c12_34567_89012'], ['leboncoin', LBC, 'vente_email_leboncoin_c' + LB.tx], ['vestiaire', VEST, 'vente_email_vestiaire_a' + VC.pid]]) {
    for (const [forme, m] of Object.entries(jeu)) {
      await essaie(`V ${site} · ${forme}`, async () => {
        base = new Map();
        const r = await envoyer(m);
        const v = ventesEmail();
        dit(r.code === 200 && r.corps && r.corps.type === 'vente-site' && r.corps.issue === 'sure' && r.corps.site === site, `V ${site} · ${forme} : vente SÛRE reconnue`, JSON.stringify(r.corps).slice(0, 240));
        dit(v.length === 1 && v[0].id === idAttendu && v[0].d.vente === true, `V ${site} · ${forme} : UNE ligne, identité ${idAttendu.split('_').pop()} (jamais le titre)`, v.map((x) => x.id).join(','));
        dit(!lignes('email_sale_').length, `V ${site} · ${forme} : jamais prise pour une vente Vinted`);
      });
    }
  }

  // ── Champs lus ──────────────────────────────────────────────────────────────────────
  await essaie('C — champs', async () => {
    base = new Map();
    await envoyer(EBAY.texte);
    let d = (ventesEmail()[0] || {}).d || {};
    dit(d.commande === EB.cmd && d.montant && d.montant.prix && d.montant.prix.valeur === 89 && d.montant.prix.devise === 'EUR', 'C1 eBay : n° de commande, prix 89,00 € EUR', JSON.stringify(d).slice(0, 300));
    dit(d.limite === '2026-12-14T23:59:59+01:00', 'C2 eBay : limite 14 déc. 23:59:59 heure de Paris (« si … sera annulée » n’annule rien)', d.limite);
    dit(!d.evenements.annulation, 'C3 la phrase au conditionnel n’est pas une annulation');
    base = new Map();
    await envoyer(EBAY.moderne);
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.titre === 'Nike Air Max 90 blanche 42' && d.montant.prix && d.montant.prix.valeur === 89 && d.montant.total && d.montant.total.valeur === 96.5, 'C4 données schema.org : titre et prix ; « Total » rangé à part', JSON.stringify(d.montant));
    base = new Map();
    await envoyer(LBC.texte);
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.montant.net && d.montant.net.valeur === 65 && d.montant.prix && d.montant.prix.valeur === 65 && d.limite === '2026-12-15T23:59:59+01:00', 'C5 Leboncoin : prix, « vous recevrez », limite', JSON.stringify(d).slice(0, 260));
    base = new Map();
    await envoyer(VEST.texte);
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.montant.net && d.montant.net.valeur === 120 && d.montant.prix && d.montant.prix.valeur === 150 && d.annonce === VC.pid && d.limite === '2026-12-18T23:59:59+01:00', 'C6 Vestiaire : « Vous gagnez » 120 (jamais le prix de vente 150 à sa place), article, limite', JSON.stringify(d).slice(0, 300));
    base = new Map();
    await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Vous avez vendu un objet', text: `Votre objet a été vendu.\nNuméro de commande : ${EB.cmd}` }));
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.vente === true && !d.montant.prix && !d.montant.net && !d.montant.total && d.limite === '' && d.titre === '', 'C7 champ manquant ⇒ « pas su » (montant null, limite vide, titre vide), jamais deviné', JSON.stringify(d).slice(0, 240));
    base = new Map();
    await envoyer(mail({ from: 'eBay <ebay@ebay.co.uk>', auth: AUTH('ebay.co.uk'), subject: 'You sold an item', text: `Order number: ${EB.cmd}\nSale price: £75.00` }));
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.montant.prix && d.montant.prix.valeur === 75 && d.montant.prix.devise === 'GBP', 'C8 autre devise : gardée telle quelle (GBP), jamais convertie', JSON.stringify(d.montant));
    base = new Map();
    await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Vous avez vendu', text: `Votre objet a été vendu.\nNuméro de commande : ${EB.cmd}\nPrix de vente : 89,00 €\nPrix de vente : 79,00 €` }));
    d = (ventesEmail()[0] || {}).d || {};
    dit(d.vente === true && !d.montant.prix, 'C9 deux prix différents sous le même libellé ⇒ pas su', JSON.stringify(d.montant));
    base = new Map();
    const r = await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Vous avez vendu deux objets', text: `Numéro de commande : ${EB.cmd}\nNuméro de commande : 12-34567-89099\nVotre objet a été vendu.` }));
    dit(r.corps && r.corps.issue !== 'sure' && !ventesEmail().some((x) => x.d.commande), 'C10 deux n° de commande différents ⇒ aucune identité, jamais « sûre »', JSON.stringify(r.corps).slice(0, 200));
  });

  // ── Pièges ──────────────────────────────────────────────────────────────────────────
  const pieges = [
    ['marketing eBay (liens d’objets, « vendus », désinscription)', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: '✨ Zéro frais, zéro effort : profitez-en', html: `<p>Des milliers d’articles vendus chaque jour.</p><a href="https://www.ebay.fr/itm/111111111111">A</a><a href="https://www.ebay.fr/itm/222222222222">B</a><p>Jusqu'à -50 %</p><a href="https://marketing.ebay.fr/unsubscribe">Se désabonner</a>` })],
    ['soldes Vestiaire', mail({ from: vcFrom, auth: vcAuth, subject: 'Soldes : jusqu’à -40 % sur les sacs', html: '<p>Découvrez la sélection.</p><a href="https://www.vestiairecollective.com/unsubscribe">Se désabonner</a>' })],
    ['offre reçue eBay', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Nouvelle offre pour votre objet Nike Air Max 90', text: `Un acheteur vous propose 70,00 €.\n${ebItm}` })],
    ['offre Leboncoin', mail({ from: lbFrom, auth: AUTH('leboncoin.fr'), subject: 'Vous avez reçu une offre de 50 €', text: `Pour votre annonce ${lbAd}` })],
    ['« aime » Vestiaire', mail({ from: vcFrom, auth: vcAuth, subject: 'Quelqu’un aime votre article', html: `<a href="${vcLien}">Voir</a>` })],
    ['mise en vente eBay (la forme mesurée : « a été mis en vente »)', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: "🏷️ L'objet Nike Air Max 90 a été mis en vente", html: `<a href="${ebItm}">Voir</a><p>Prix : 89,00 €</p>` })],
    ['achat (lui, acheteur) eBay', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Merci pour votre achat : Asics Gel 44', text: `Numéro de commande : 12-99999-11111\nTotal : 54,00 €` })],
    ['faux expéditeur : nom affiché eBay, adresse Gmail', mail({ from: 'eBay <ebay.ventes.fr@gmail.com>', subject: 'Vous avez vendu Nike Air Max 90 blanche 42 !', text: EBAY.texte.text })],
    ['faux expéditeur : domaine voisin', mail({ from: 'eBay <service@ebay.fr.verification-compte.com>', subject: 'Vous avez vendu Nike Air Max 90 blanche 42 !', text: EBAY.texte.text })],
    ['faux expéditeur : vrai domaine, DMARC en échec', mail({ from: ebFrom, auth: 'mx.google.com; dkim=fail header.d=ebay.fr; dmarc=fail (p=REJECT) header.from=ebay.fr', subject: 'Vous avez vendu Nike Air Max 90 blanche 42 !', text: EBAY.texte.text })],
    ['faux expéditeur : imite Vestiaire', mail({ from: 'Vestiaire Collective <ventes@vestiaire-collective-paiement.com>', subject: 'Votre article vient d’être vendu (#40001234)', html: '<p>Réf : 40001234</p><p>Vous gagnez : 120,00 €</p>' })],
    ['annulation sans vente connue', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Commande annulée', text: `La commande 12-34567-89077 a été annulée.\n${'https://www.ebay.fr/mesh/ord/details?orderid=12-34567-89077'}` })],
    ['lettre d’information sans désinscription (« articles vendus », un prix)', mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Votre semaine sur eBay', text: 'Plus de 1 000 articles vendus cette semaine dans votre catégorie.\nPrix moyen constaté : 45,00 €' })],
  ];
  for (const [nom, m] of pieges) {
    await essaie('X ' + nom, async () => {
      base = new Map();
      const r = await envoyer(m);
      // Aucune ligne de vente du tout (ni « à confirmer », ni une fin rangée seule).
      dit(r.code === 200 && !ventesEmail().length && !(base.get(k(J, 'vc_ventes')) && Object.keys(base.get(k(J, 'vc_ventes')).ventes || {}).length), 'X ' + nom + ' ⇒ jamais une vente', JSON.stringify(r.corps).slice(0, 220));
    });
  }
  await essaie('X — faux expéditeur gardé entier « à vérifier »', async () => {
    base = new Map();
    const r = await envoyer(pieges[7][1]);
    const g = inconnus();
    dit(r.corps && r.corps.type === 'vente-site-exclue' && g.length === 1 && g[0].type === 'inconnu' && /faux exp/.test(g[0].raison), 'X faux expéditeur : gardé entier, la raison dite', JSON.stringify(r.corps).slice(0, 200));
  });

  // ── Doublons, suite d'une vente ─────────────────────────────────────────────────────
  await essaie('D — doublons et suites', async () => {
    base = new Map();
    await envoyer(EBAY.texte);
    const r2 = await envoyer(EBAY.texte);
    dit(r2.code === 200 && ventesEmail().length === 1 && r2.corps.nouvelle === false && r2.corps.rejeu === true, 'D1 le même e-mail rejoué ⇒ toujours UNE vente, rien réécrit', JSON.stringify(r2.corps).slice(0, 160));
    await envoyer(EBAY.anglais);
    dit(ventesEmail().length === 1, 'D2 un autre e-mail (autre langue) de la même commande ⇒ la même vente');
    await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Votre étiquette d’expédition est prête', text: `Commande ${EB.cmd}\n${ebLiens}` }));
    let v = ventesEmail();
    dit(v.length === 1 && v[0].d.evenements.etiquette && v[0].d.evenements.vente, 'D3 l’étiquette de la même commande ⇒ la même vente, l’étape ajoutée', JSON.stringify(v.map((x) => x.d.evenements)));
    const ra = await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Commande annulée', text: `La commande ${EB.cmd} a été annulée par l’acheteur.\n${ebLiens}` }));
    v = ventesEmail();
    dit(ra.corps && ra.corps.type === 'vente-site' && v.length === 1 && v[0].d.evenements.annulation, 'D4 annulation SÛRE de la même commande ⇒ la vente est défaite (évènement daté)', JSON.stringify(ra.corps).slice(0, 200));
    // Vestiaire : aussi dans vc_ventes, une seule, sous l'identifiant de l'article.
    base = new Map();
    await envoyer(VEST.tables);
    await envoyer(VEST.anglais);
    const vc = (base.get(k(J, 'vc_ventes')) || {}).ventes || {};
    dit(Object.keys(vc).length === 1 && vc[VC.pid] && vc[VC.pid].aExpedier === true && vc[VC.pid].sources.includes('email') && vc[VC.pid].montant && vc[VC.pid].montant.valeur === 120, 'D5 Vestiaire : UNE vente dans vc_ventes (clé de l’extension), à expédier, « vous gagnez » 120', JSON.stringify(vc).slice(0, 300));
    dit(!vc[VC.pid].verseLe, 'D6 aucune date de versement posée (le CA déclaré reste daté au versement)');
    // L'extension avait déjà lu la vente : rien de ce qu'elle a lu n'est écrasé.
    base = new Map([[k(J, 'vc_ventes'), { ventes: { [VC.pid]: { productId: VC.pid, etat: 'shipmentInProgress', aExpedier: false, sources: ['ventes'], montant: { cle: 'sellerEarning', devise: 'EUR', valeur: 121 }, titre: 'Pliage' } } }]]);
    await envoyer(VEST.texte);
    const vc2 = base.get(k(J, 'vc_ventes')).ventes[VC.pid];
    dit(vc2.aExpedier === false && vc2.montant.valeur === 121 && vc2.titre === 'Pliage', 'D7 vente déjà lue par l’extension : rien d’écrasé, jamais ressuscitée « à expédier »', JSON.stringify(vc2));
    // Annulation Vestiaire d'une vente connue PAR E-MAIL seulement.
    base = new Map();
    await envoyer(VEST.texte);
    await envoyer(mail({ from: vcFrom, auth: vcAuth, subject: 'Votre vente a été annulée', html: `<p>La vente de votre article a été annulée.</p><p>Réf : ${VC.pid}</p>` }));
    const vc3 = base.get(k(J, 'vc_ventes')).ventes[VC.pid];
    dit(vc3.aExpedier === false && /annul/i.test(vc3.etat), 'D8 Vestiaire : annulation sûre d’une vente connue par e-mail seulement ⇒ plus à expédier', JSON.stringify(vc3).slice(0, 200));
  });

  // ── Probable ────────────────────────────────────────────────────────────────────────
  await essaie('P — à confirmer', async () => {
    base = new Map();
    const r = await envoyer(mail({ from: 'Julien <julien.banc@icloud.com>', subject: 'TR: Vous avez vendu Nike Air Max 90 !', text: `---------- Forwarded message ---------\nDe : eBay <ebay@ebay.fr>\nDate : 10 déc. 2026\n\nVotre objet a été vendu.\nNuméro de commande : ${EB.cmd}\nPrix de vente : 89,00 €` }));
    const v = ventesEmail();
    dit(r.corps && r.corps.issue === 'probable' && v.length === 1 && v[0].d.issue === 'probable', 'P1 transféré par lui ⇒ « à confirmer », jamais « sûre »', JSON.stringify(r.corps).slice(0, 200));
    dit(inconnus().length === 1, 'P2 l’e-mail « à confirmer » gardé ENTIER');
    base = new Map();
    const r2 = await envoyer(mail({ from: ebFrom, auth: AUTH('ebay.fr'), subject: 'Vous avez vendu un objet !', text: 'Bravo, rendez-vous dans votre espace vendeur.' }));
    dit(r2.corps && r2.corps.issue === 'probable' && ventesEmail().length === 1 && /_m/.test(ventesEmail()[0].id), 'P3 sujet de vente sans aucune identité ⇒ « à confirmer », rangée par SON e-mail', JSON.stringify(r2.corps).slice(0, 200));
    // Une fois l'identité connue par un autre e-mail, la vente sûre ne redescend jamais.
    base = new Map();
    await envoyer(EBAY.texte);
    await envoyer(mail({ from: 'Julien <julien.banc@icloud.com>', subject: 'TR: Vous avez vendu', text: `---------- Forwarded message ---------\nDe : eBay <ebay@ebay.fr>\n\nVotre objet a été vendu. Numéro de commande : ${EB.cmd}` }));
    dit(ventesEmail().length === 1 && ventesEmail()[0].d.issue === 'sure', 'P4 une vente sûre ne redescend jamais à « à confirmer »');
  });

  // ── Pannes ──────────────────────────────────────────────────────────────────────────
  await essaie('E — pannes', async () => {
    base = new Map();
    let r = await envoyer(LBC.texte, { ecritureKO: 'vente_email_' });
    dit(r.code === 503 && !ventesEmail().length, 'E1 écriture ratée ⇒ 503, rien rangé', r.code);
    base = new Map();
    r = await envoyer(EBAY.texte, { lectureKO: 'vente_email_' });
    dit(r.code === 503 && !ventesEmail().length, 'E2 lecture ratée (la ligne existe-t-elle ?) ⇒ 503, rien rangé', r.code);
    base = new Map();
    r = await envoyer(VEST.texte, { ecritureKO: 'vc_ventes' });
    dit(r.code === 503, 'E3 Vestiaire : vc_ventes pas écrite ⇒ 503 (le service rejoue ; le rejeu ne double rien)', r.code);
  });

  // ── Notification ────────────────────────────────────────────────────────────────────
  await essaie('N — notification', async () => {
    const { texteVenduSite } = await import('file://' + path.join(R, 'api/_lib/notif-apercus.js'));
    const t = texteVenduSite({ site: 'vestiaire', titre: 'Longchamp Sac Le Pliage noir', montant: 120 });
    dit(t && /^Nouvelle vente Vestiaire · 120\s€$/.test(t.title) && /e-mail/.test(t.body) && /Vestiaire/.test(t.body), 'N1 « Nouvelle vente Vestiaire · 120 € », le geste dit', JSON.stringify(t));
    base = new Map();
    await envoyer(LBC.tables);
    const dd = (base.get(k(J, 'push_dedup')) || {}).keys || [];
    dit(dd.some((x) => /^vente-email-leboncoin_c/.test(x)), 'N2 la vente sûre sonne une fois (clé posée)', JSON.stringify(dd));
    await envoyer(LBC.anglais);
    const dd2 = (base.get(k(J, 'push_dedup')) || {}).keys || [];
    dit(dd2.filter((x) => /^vente-email-/.test(x)).length === 1, 'N3 un second e-mail de la même vente ne sonne pas', JSON.stringify(dd2));
  });

  // ── Le premier e-mail de chaque site (le guide « Recevoir tes ventes par e-mail ») ──
  await essaie('M — marque du premier e-mail', async () => {
    base = new Map();
    await envoyer(EBAY.texte);
    const m1 = base.get(k(J, 'email_sites_vus'));
    dit(m1 && m1.ebay && m1.ebay.premier && !m1.vestiaire, 'M1 le premier e-mail eBay est noté (eBay seulement)', JSON.stringify(m1));
    const premier = m1 && m1.ebay && m1.ebay.premier;
    await envoyer(mail({ ...EBAY.anglais, date: '2026-12-11T09:00:00.000Z' }));
    const m2 = base.get(k(J, 'email_sites_vus'));
    dit(m2 && m2.ebay.premier === premier, 'M2 un e-mail suivant ne change jamais la date du premier');
    base = new Map();
    await envoyer(pieges[7][1]);
    dit(!base.has(k(J, 'email_sites_vus')), 'M3 un faux expéditeur ne compte jamais comme « e-mail eBay reçu »');
    base = new Map();
    await envoyer(VEST.texte);
    dit(base.get(k(J, 'email_sites_vus')) && base.get(k(J, 'email_sites_vus')).vestiaire, 'M4 Vestiaire par le relais Apple : noté');
  });

  // ── Z (2 janv. 2027, Julien : « la fausse vente eBay qui hante toute l'application ») un avis eBay n'a AUCUN effet ──
  await essaie('Z — avis eBay sans effet', async () => {
    for (const m of [EBAY.texte, EBAY.moderne]) { base = new Map(); await envoyer(m);
      const cles = (base.get(k(J, 'push_dedup')) || {}).keys || [], j = lignes('email_reception_').map((x) => x.d.type);
      dit(!cles.length && !j.includes('vente-site'), 'Z1 avis eBay : ni notification, ni « vente » dans E-mails', JSON.stringify({ cles, j })); }
    base = new Map(); await envoyer(LBC.texte); dit(((base.get(k(J, 'push_dedup')) || {}).keys || []).length > 0, 'Z2 témoin : la vente Leboncoin sonne toujours');
  });

  // ── I : le conseil « pas encore vendu » d'eBay et ses négations (28 déc., mail-ebay) ──────────────────────────
  {
    const pub = (subject) => mail({ from: 'eBay <ebay@ebay.com>', auth: AUTH('ebay.com'), subject,
      html: `<p>Votre objet est en ligne depuis 30 jours.</p><p><a href="https://www.ebay.fr/itm/${EB.itm}?mkevt=1">Nike Air Max 1</a></p><p>Prix : 89,00 €</p><p><a href="https://www.ebay.fr/sh/lst/active">Modifier</a></p><p><a href="https://www.ebay.fr/unsubscribe">Se désabonner</a></p>` });
    const negations = [
      ['le sujet EXACT du 28 déc.', 'Cet objet n\'a pas encore été vendu ? Voici quelques idées 💡'],
      ['la variante du journal', 'Cet objet n\'a pas encore été vendu ? Voyons comment améliorer Nike Air Max 1...'],
      ['fr « n’a pas été vendu »', 'Votre objet Nike Air Max 1 n’a pas été vendu'],
      ['fr invendu + remise en vente', 'Objet invendu : remettez-le en vente gratuitement'],
      ['fr conseil « vendre plus vite »', 'Vendu plus vite : nos conseils pour votre objet'],
      ['en', 'Your item hasn\'t sold yet? Here are some ideas'],
      ['en « not sold »', 'Nike Air Max 1 was not sold – relist it for free'],
      ['de', 'Ihr Artikel wurde noch nicht verkauft? Hier sind ein paar Tipps'],
      ['it', 'Il tuo oggetto non è ancora stato venduto? Ecco qualche consiglio'],
      ['es', '¿Tu artículo aún no se ha vendido? Aquí tienes algunas ideas'],
    ];
    for (const [nom, sujet] of negations) {
      await essaie('I ' + nom, async () => {
        base = new Map();
        const r = await envoyer(pub(sujet));
        dit(r.code === 200 && !ventesEmail().length && !(r.corps && r.corps.type === 'vente-site'), 'I ' + nom + ' ⇒ jamais une vente (ni sûre, ni à confirmer)', JSON.stringify(r.corps).slice(0, 220));
        dit(inconnus().length >= 1, 'I ' + nom + ' ⇒ l’e-mail est gardé (jamais jeté)', [...base.keys()].join(',').slice(0, 200));
      });
    }
    await essaie('I — le conseil est rangé dans sa famille', async () => {
      base = new Map();
      const r = await envoyer(pub(negations[0][1]));
      dit(r.corps && r.corps.type === 'connu-sans-action' && /conseil eBay/.test(String(r.corps.famille || '')), 'I famille « conseil eBay (objet pas encore vendu) »', JSON.stringify(r.corps).slice(0, 200));
    });
    // Les VRAIS avis de vente d'eBay, en cinq langues, avec leur n° de commande ⇒ sûrs.
    const vrais = [
      ['fr', 'eBay <ebay@ebay.fr>', 'ebay.fr', 'Vous avez vendu : Nike Air Max 1 blanche 43', `Numéro de commande : ${EB.cmd}\nPrix de vente : 89,00 €`],
      ['fr expédiez', 'eBay <ebay@ebay.fr>', 'ebay.fr', 'Expédiez maintenant : Nike Air Max 1 blanche 43', `Commande ${EB.cmd}\nL'acheteur a payé.\nPrix de vente : 89,00 €`],
      ['en', 'eBay <ebay@ebay.com>', 'ebay.com', 'You\'ve sold Nike Air Max 1 white 43!', `Order number: ${EB.cmd}\nSale price: €89.00`],
      ['de', 'eBay <ebay@ebay.de>', 'ebay.de', 'Sie haben Nike Air Max 1 weiß 43 verkauft', `Bestellnummer: ${EB.cmd}\nVerkaufspreis: 89,00 EUR`],
      ['it', 'eBay <ebay@ebay.it>', 'ebay.it', 'Hai venduto Nike Air Max 1 bianca 43', `Numero ordine: ${EB.cmd}\nPrezzo di vendita: 89,00 EUR`],
      ['es', 'eBay <ebay@ebay.es>', 'ebay.es', 'Has vendido Nike Air Max 1 blanca 43', `Número de pedido: ${EB.cmd}\nPrecio de venta: 89,00 EUR`],
    ];
    for (const [nom, from, dom, subject, text] of vrais) {
      await essaie('I vrai avis ' + nom, async () => {
        base = new Map();
        const r = await envoyer(mail({ from, auth: AUTH(dom), subject, text }));
        const v = ventesEmail();
        dit(r.corps && r.corps.type === 'vente-site' && r.corps.issue === 'sure' && v.length === 1 && v[0].id === 'vente_email_ebay_c12_34567_89012', 'I vrai avis de vente eBay (' + nom + ') ⇒ vente SÛRE, identité = n° de commande', JSON.stringify(r.corps).slice(0, 220));
        dit(v[0] && v[0].d.sujet === subject, 'I (' + nom + ') le sujet est rangé pour l’affichage', v[0] && v[0].d.sujet);
      });
    }
    await essaie('I — un lien d’objet seul sous un sujet qui n’est pas un avis de vente', async () => {
      base = new Map();
      const r = await envoyer(mail({ from: 'eBay <ebay@ebay.com>', auth: AUTH('ebay.com'), subject: 'Votre objet vendu en un clic : voici comment', html: `<p><a href="https://www.ebay.fr/itm/${EB.itm}">Nike Air Max 1</a></p>` }));
      dit(r.code === 200 && !ventesEmail().length, 'I lien d’objet sans commande ni avis de vente ⇒ aucune ligne de vente', JSON.stringify(r.corps).slice(0, 200));
    });
    await essaie('I — règle pure', async () => {
      if (!C || typeof C.estAvisVenteEbay !== 'function') { dit(false, 'I estAvisVenteEbay absente'); return; }
      dit(negations.every(([, x]) => !C.estAvisVenteEbay(x) && C.familleDuTexte(x) === 'invendu'), 'I les négations des cinq langues ⇒ famille « invendu », jamais un avis', negations.filter(([, x]) => C.familleDuTexte(x) !== 'invendu').map((x) => x[0]).join(','));
      dit(vrais.every((x) => C.estAvisVenteEbay(x[3])), 'I les avis de vente des cinq langues reconnus', vrais.filter((x) => !C.estAvisVenteEbay(x[3])).map((x) => x[0]).join(','));
    });
    // L'écran : une ligne « vente » SANS montant, SANS article, SANS commande (la forme mesurée le 28 déc., `_a{objet}`) ⇒ à vérifier.
    await essaie('I — la ligne vide est « à vérifier », jamais à expédier', async () => {
      const S = await import('file://' + path.join(R, 'api/_lib/ventes-email-sites.js'));
      const now = Date.parse('2026-12-28T12:00:00Z');
      const vide = { id: 'vente_email_ebay_a' + EB.itm, site: 'ebay', commande: '', annonce: EB.itm, titre: '', limite: '', issue: 'sure', vente: 'true', venduLe: '2026-12-28T11:40:04.000Z', montant: { net: null, prix: null, total: null }, ev: { vente: '2026-12-28T11:40:04.000Z' }, sujet: 'Cet objet n’a pas encore été vendu ?' };
      const pleine = { ...vide, id: 'vente_email_ebay_c12_34567_89012', commande: EB.cmd, titre: 'Nike Air Max 1', montant: { net: { valeur: 80, devise: 'EUR' }, prix: { valeur: 89, devise: 'EUR' }, total: null } };
      const l = S.ventesEmailSites({ sites: S.SITES_EMAIL, lignes: [vide, pleine], ebay: [], maintenant: now });
      const av = l.aConfirmer.find((x) => x.cle === vide.id);
      dit(!l.sures.some((x) => x.cle === vide.id) && av && av.aVerifier === true && av.sujet === vide.sujet, 'I vide ⇒ « à vérifier » avec son sujet, hors des sûres', JSON.stringify(l).slice(0, 260));
      dit(l.sures.length === 1 && l.sures[0].cle === pleine.id, 'I une vraie vente reste sûre');
      const col = S.colisEmailAEnvoyer(l);
      dit(col && col.ebay === 1, 'I « à expédier » eBay ne compte que la vraie vente', JSON.stringify(col));
      dit(!S.pourVendu(l.sures).some((x) => x.id === 'email:' + vide.id), 'I la ligne vide n’entre jamais dans VENDU');
      dit(/sujet:data->>sujet/.test(S.requeteVentesEmailSites()) && !/select=data(?:,|$)/.test(S.requeteVentesEmailSites()), 'I le sujet est projeté (jamais select=data)');
    });
  }

  // ── Vinted inchangé ────────────────────────────────────────────────────────────────
  await essaie('W — Vinted', async () => {
    base = new Map();
    const r = await envoyer(mail({ from: 'Vinted <no-reply@vinted.fr>', auth: AUTH('vinted.fr'), subject: 'Ton article s’est vendu !', text: 'acheteur_banc a acheté Nike Air Max N°142 44,00 €\nAdresse : Jean Banc, 1 rue du Banc, 35990 Cancale\nAdresse e-mail : jean.banc@exemple.fr' }));
    dit(r.code === 200 && r.corps && r.corps.type === 'vente' && lignes('email_sale_').length === 1 && !ventesEmail().length, 'W1 la vente Vinted suit son chemin (email_sale_), rien dans vente_email_', JSON.stringify(r.corps).slice(0, 200));
    dit(r.corps && r.corps.classeur && r.corps.classeur.site === 'vinted' && r.corps.classeur.evenement === 'vente', 'W2 le même socle la reconnaît (dit dans la réponse)', JSON.stringify(r.corps && r.corps.classeur));
  });

  // ── Fonctions pures ─────────────────────────────────────────────────────────────────
  await essaie('F — classeur pur', async () => {
    if (!C) { dit(false, 'F module api/_lib/vente-email-classeur.js absent'); return; }
    dit(C.familleDuTexte('Soldes d’hiver') === 'marketing' && C.familleDuTexte('Your item sold') === 'vente', 'F1 « soldes » n’est jamais « sold »');
    dit(C.familleDuCorps('Si vous n’expédiez pas, votre vente sera annulée.\nVotre article a été vendu.') === 'vente', 'F2 une condition au futur ne défait rien');
    dit(C.verdictExpediteurSite('eBay <ebay@ebay.fr>', AUTH('ebay.fr')).verdict === 'authentifie' && C.verdictExpediteurSite('eBay <ebay@ebay.fr>', '').verdict === 'domaine', 'F3 signé ⇒ authentifié ; sans en-tête ⇒ domaine (pas su ≠ faux)');
    dit(C.verdictExpediteurSite('leboncoin <x@leboncoin.fr.io>').verdict === 'imite' && C.verdictExpediteurSite('Mon eBay <a@b.com>').verdict === 'imite', 'F4 domaine voisin, nom affiché ⇒ imite');
    dit(C.nombre('1 234,56') === 1234.56 && C.nombre('1,234.56') === 1234.56 && C.nombre('123456') === 123456, 'F5 montants (6 chiffres compris)');
    dit(C.limiteEnvoi('expédiez avant le 4 janvier', '2026-12-28T10:00:00Z') === '2027-01-04T23:59:59+01:00', 'F6 limite de janvier pour un e-mail de décembre ⇒ année suivante');
    dit(C.limiteEnvoi('expédiez avant le 31 février', '2026-02-10T10:00:00Z') === '', 'F7 date impossible ⇒ rien');
    dit(C.familleDuCorps('Votre vente sera annulée automatiquement sans envoi sous 7 jours.\nVotre article a été vendu.') === 'vente', 'F8 « votre vente sera annulée » (un futur) ne défait rien');
    dit(C.familleDuTexte('L’objet Nike Air Max a été mis en vente : il sera vendu au plus offrant') === 'annonce', 'F9 « mis en vente » n’est jamais une vente, même suivi de « vendu »');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
