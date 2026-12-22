#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « <TITRE> A ÉTÉ LIVRÉ » (Vinted) : GARDÉ, JAMAIS UNE PREUVE D'ARRIVÉE (21 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Historique : le 14 déc. cette forme (« Ton colis a été livré », « Récupère ton colis à l'adresse suivante : <NOM>,
// <VILLE>, <CP>. », parfois « Ou utilise ce code : », « Accéder à la conversation », le n° seulement dans un lien de
// suivi `links.vinted.com/e/t/<base64>`) était devenue une ligne « À RETIRER ».
// ⚠️ DÉCISION DE JULIEN, 21 déc. (capture d'un e-mail sans code ni n°) : « tu faisais des erreurs avec ça… ça ne
// donne même pas le nom du transporteur. Donc, les articles comme ça, évite de les marquer comme arrivés, parce qu'on
// a déjà les vrais mails avec les codes de retrait. »
// MESURÉ (lecture seule, sa base, 21 déc., projections seulement) : 6 lignes de suivi au sujet « … a été livré » —
// 4 « disponible » (dont 2 Chronopost où cet e-mail avait RÉÉCRIT le sujet de la vraie ligne du transporteur : arrivée,
// horaires et QR antérieurs), 2 « info » sans n° ni code (la forme de sa capture) ; aucune ne garde le lien de la
// conversation ; les e-mails gardés (`email_reception_*`) n'ont que le résumé, pas le corps.
// Ce banc EXÉCUTE la vraie route `api/email-inbound.js` (§4.10) contre une fausse base (forme app_data owner/id/data),
// sur des e-mails FABRIQUÉS de cette forme (valeurs INVENTÉES : le dépôt est public).
//   A  la forme de SA capture (pas de code, pas de lien de suivi, « Accéder à la conversation ») ⇒ AUCUNE ligne de
//      suivi (ni « À retirer », ni anneau, ni article), l'e-mail GARDÉ « connu, sans action » (famille dite), 200 ;
//   B  la forme du 14 déc. (code + lien de suivi) ⇒ pareil : ni ligne, ni n° pris dans le lien ;
//   H  HTML seul, MIME brut quoted-printable ⇒ pareil ;
//   L  les langues de Vinted ⇒ pareil ;
//   T  deux achats au MÊME titre que l'e-mail ⇒ rien n'est relié, rien n'est écrit sur eux ;
//   U  la vraie ligne du transporteur (Vinted Go, même n°) n'est JAMAIS réécrite par cet e-mail (sujet, code, date
//      limite intacts), dans les deux ordres ;
//   S  (témoins) une ligne déjà rangée au sujet « … a été livré » + « Arrivé au point de retrait » ne devient pas
//      « retirée » à la relecture (etat-colis-email.js, suivi-colis.js `finDeLigne`) ;
//   N  « livré » à domicile, code promo : rien, gardé ;
//   O  les anciennes formes ne bougent pas (Vinted Go « Rappel : récupère ton colis avant le… #n° ») ;
//   E  écriture de l'e-mail gardé ratée ⇒ 503 (le service rejoue).
// `--prouve` : chaque mutation remet un morceau de l'ancienne règle, chacune doit rendre ROUGE. §6.1 : lancé sur l'arbre
// d'avant (AUDIT_RACINE=<arbre>), il est rouge.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const GARDE = '    if (await traiterLivreSansPreuve(res, corpsBrut, mail, corpsTexte)) return;';
const CARRIER_NEUF = "  // (`traiterLivreSansPreuve`), jamais une ligne de suivi. Ne pas remettre `carrier = liv.carrier` ici.";
const CARRIER_ANCIEN = CARRIER_NEUF + "\n  if (!carrier && fromVinted && !isBordereauSubject) { const liv = lireLivreAuPoint(mail, corpsTexte); if (liv) carrier = liv.carrier || 'autre'; }";
const STATUT_NEUF = "  if (livreAuPoint && lu !== 'retour') lu = null;";
const MUTATIONS = {
  // L'ancienne route entière (garde retirée, transporteur et « disponible » remis).
  'ancienne-regle': [['api/email-inbound.js', GARDE, ''], ['api/email-inbound.js', CARRIER_NEUF, CARRIER_ANCIEN], ['api/email-inbound.js', STATUT_NEUF, "  if (livreAuPoint && lu !== 'retour') lu = 'available';"]],
  // La garde retirée seule : l'e-mail n'est plus dit « connu, sans action » de sa famille.
  'garde-retiree': [['api/email-inbound.js', GARDE, '']],
  // La garde retirée et le transporteur remis, statut laissé « info » : une ligne de suivi revient (info + lieu + titre).
  'transporteur-remis': [['api/email-inbound.js', GARDE, ''], ['api/email-inbound.js', CARRIER_NEUF, CARRIER_ANCIEN]],
  // La garde qui ne garde rien : l'e-mail serait perdu (§5).
  'garde-jette': [['api/email-inbound.js', "  await garderInconnu(corpsBrut, mail, 'connu, sans action · « a été livré » sans preuve d’arrivée (21 déc.)', FAMILLE_LIVRE_SANS_PREUVE);", '']],
};
if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, rempl] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-livre-'));
    for (const x of ['api', 'src', 'vinted-sync-extension', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    let ancre = true;
    for (const [f, de, vers] of rempl) {
      const src = fs.readFileSync(path.join(t, f), 'utf8');
      if (!src.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${f}`); ancre = false; break; }
      fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    }
    if (!ancre) { fs.rmSync(t, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    const tombe = r.status !== 0 && rouges > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };
const J = '11111111-1111-4111-8111-111111111111';
const ADR = 'achats-banc_7q@icloud.com';

// ── La fausse base (forme app_data owner/id/data) ───────────────────────────
let base = new Map();
let etat = {};
const k = (o, i) => o + '|' + i;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': status >= 500 ? 'text/html' : 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url));
  if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
  const q = u.searchParams;
  const methode = (o.method || 'GET').toUpperCase();
  const id = (q.get('id') || '').replace(/^eq\./, '');
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  if (methode === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
    if (id === 'vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
    if (String(q.get('id') || '').startsWith('like.vrm_email_preuve_') || /vrm_email_preuve_/.test(u.search)) {
      const { idPreuve } = await import(path.join(R, 'api/_lib/preuve-adresse.js'));
      return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]);
    }
    if (!id || !owner) return rep([]);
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
const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };

// ── Les e-mails FABRIQUÉS (forme du 14 déc., valeurs inventées) ─────────────
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const SUIVI = '9990001112223334';
const CONVID = '0a1b2c3d-1111-7222-8333-000000000077';
const lien = (u, e = false) => `https://links.vinted.com/${e ? 'e/' : ''}t/${b64(`${u}|inv_00000000-0000-4000-8000-000000000000|SIGNATUREBANC00000000000000000000=`)}`;
const L_ACCUEIL = lien('https://www.vinted.fr');
const L_CONV = lien(`https://www.vinted.fr/e/conversation?id=${CONVID}`);
const L_SUIVI = (n = SUIVI) => lien(`https://vintedgo.com/tracking/${n}`, true);
const L_INSTA = lien('https://www.instagram.com/vinted', true);
const ZW = Array.from({ length: 30 }, () => '‌').join(' ');
const PHRASES = {
  fr: { sujet: (t) => `${t} a été livré`, titre: 'Ton colis a été livré', adr: "Récupère ton colis à l'adresse suivante :", code: 'Ou utilise ce code :', conv: 'Accéder à la conversation', suivi: 'Consulte les informations de suivi du transporteur' },
  en: { sujet: (t) => `${t} has been delivered`, titre: 'Your parcel has been delivered', adr: 'Pick up your parcel at the following address:', code: 'Or use this code:', conv: 'Go to conversation', suivi: 'Check the carrier tracking information' },
  es: { sujet: (t) => `${t} ha sido entregado`, titre: 'Tu paquete ha sido entregado', adr: 'Recoge tu paquete en la siguiente dirección:', code: 'O usa este código:', conv: 'Ir a la conversación', suivi: 'Consulta el seguimiento' },
  it: { sujet: (t) => `${t} è stato consegnato`, titre: 'Il tuo pacco è stato consegnato', adr: 'Ritira il tuo pacco al seguente indirizzo:', code: 'Oppure usa questo codice:', conv: 'Vai alla conversazione', suivi: 'Consulta il tracciamento' },
  de: { sujet: (t) => `${t} wurde zugestellt`, titre: 'Dein Paket wurde zugestellt', adr: 'Hol dein Paket unter der folgenden Adresse ab:', code: 'Oder verwende diesen Code:', conv: 'Zur Unterhaltung', suivi: 'Sendungsverfolgung ansehen' },
};
const LIEU = { nom: 'Le Kiosque Banc', ville: 'Portville-sur-Mer', cp: '99990' };
const CODE = 'Q12345';
// Le texte, forme exacte du 14 déc. : préheader (adresse sans point final, puis des zéro-largeur), titre, article,
// adresse coupée à 76 colonnes, « Code de retrait » + image, libellé, LIGNE VIDE, code seul.
const TEXTE = ({ l = 'fr', code = CODE, codeMemeLigne = false, majuscules = false, etoiles = false, sansSuivi = false, deuxCodes = false, domicile = false } = {}) => {
  const P = PHRASES[l];
  const lib = majuscules ? P.code.toUpperCase() : P.code;
  const c = etoiles ? `*${code}*` : code;
  const bloc = domicile ? '' : `${P.adr} ${LIEU.nom}, \n${LIEU.ville}, ${LIEU.cp}.\n\nCode de retrait\n[image: Code de retrait] \n\n${codeMemeLigne ? `${lib} ${c}` : `${lib}\n\n${c}`}\n${deuxCodes ? `\n${lib}\n\nR67890\n` : ''}`;
  return ` E-mail Vinted \n<${L_ACCUEIL}> \n\n${domicile ? '' : `${P.adr} ${LIEU.nom}, \n${LIEU.ville}, ${LIEU.cp}\n`}${ZW} \n${P.titre} \nBaskets Banc 9 r 45,00 € \n\n${bloc}${P.conv} \n<${L_CONV}> \n  Tu rencontres un problème lors du retrait ? \n\nProblème lié au code de retrait\n\nSi tu dois saisir un code mais que tu n'en as pas reçu ou qu'il ne \nfonctionne pas, contacte le transporteur.\n\n${P.suivi} \n${sansSuivi ? '' : `<${L_SUIVI()}> \n`}ainsi que les éventuels messages qu'il t'a envoyés.\n\nSi tu ne reçois pas ta commande, nous te rembourserons une fois que le \ncolis aura été renvoyé au vendeur.\n[image: Instagram] \n<${L_INSTA}> \nCet e-mail t'a été envoyé par Vinted, UAB, Švitrigailos g. 13, LT-03228, \nVilnius, Lituanie \n`;
};
// Le HTML : deux <p> (libellé, puis code en gros), entités, espaces insécables.
const HTML = ({ l = 'fr', code = CODE } = {}) => {
  const P = PHRASES[l];
  return `<html><head><style>.x{color:#000!important}</style></head><body><div id="preheader" style="display:none">${P.adr.replace(/'/g, '&#39;')} ${LIEU.nom}, ${LIEU.ville}, ${LIEU.cp}</div><div style="display:none">${ZW}</div>`
    + `<table><tr><td><h1>${P.titre}</h1></td></tr><tr><td>Baskets Banc 9 r</td><td>45,00&nbsp;€</td></tr></table>`
    + `<p>${P.adr.replace(/'/g, '&#39;')} ${LIEU.nom},&nbsp;${LIEU.ville}, ${LIEU.cp}.</p>`
    + `<table><tr><td><img src="https://example-banc.invalid/qr-banc.png" alt="Code de retrait" width="160" height="160"/></td></tr></table>`
    + `\r\n<p style="margin: 16px 0 0 0;">${P.code.replace(/ :/, '&nbsp;:')}</p>\r\n<p style="font-size: 24px; font-weight: bold;">${code}</p>\r\n`
    + `<table><tr><td><a href="${L_CONV}">${P.conv}</a></td></tr></table><p>Tu rencontres un problème lors du retrait ?</p>`
    + `<p><a href="${L_SUIVI()}">${P.suivi}</a></p><p><a href="${L_INSTA}">Instagram</a> Cet e-mail t&#39;a été envoyé par Vinted, UAB</p></body></html>`;
};
const FROM = `"L'équipe Vinted" <no-reply@vinted.fr>`;
const AUTH_BANC = 'mx.google.com; dkim=pass header.i=@vinted.fr; dkim=pass header.i=@vinted.com; dkim=pass header.i=@vintedgo.com; dmarc=pass header.from=vinted.fr';
let n = 0;
const json = (o = {}) => ({ messageId: o.mid || `<livre-${++n}@banc>`, from: o.from || FROM, to: ADR, subject: o.sujet || PHRASES[o.l || 'fr'].sujet(o.titre || 'Baskets Banc 9 r'), text: o.htmlSeul ? '' : TEXTE(o), html: o.html ? HTML(o) : '', attachments: [], source: 'gmail-v2', authentification: AUTH_BANC, sourceDate: o.sourceDate || '2026-12-14T17:19:00.000Z' });
const qp = (s) => Buffer.from(s, 'utf8').toString('binary').split('').map((c) => { const b = c.charCodeAt(0); return (b > 126 || c === '=') ? '=' + b.toString(16).toUpperCase().padStart(2, '0') : c; }).join('').replace(/(.{70})/g, '$1=\r\n');
const mime = (o = {}) => [`From: ${FROM}`, `To: ${ADR}`, 'Subject: =?UTF-8?Q?Baskets_Banc_9_r_a_=C3=A9t=C3=A9_livr=C3=A9?=', `Message-ID: <livre-mime-${++n}@banc>`, 'Date: Mon, 14 Dec 2026 18:19:00 +0100', 'MIME-Version: 1.0',
  `Authentication-Results: ${AUTH_BANC}`,
  'Content-Type: multipart/alternative; boundary="b1"', '', '--b1', 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: quoted-printable', '', qp(HTML(o)), '--b1--', ''].join('\r\n');
// L'e-mail Vinted Go d'avant (forme mesurée, inventée) : « Libère de la place… #n° », code, date limite.
const vintedGo = (o = {}) => ({ messageId: `<vgo-${++n}@banc>`, from: 'Vinted Go <noreply@vintedgo.com>', to: ADR, subject: `Rappel : récupère ton colis avant le 20/12/2026 #${o.suivi || SUIVI}`, text: `Ton colis t'attend dans la consigne Vinted Go.\n\nAdresse : ${LIEU.nom}, 1 Rue du Phare, ${LIEU.cp} ${LIEU.ville}\n\nRécupère-le avant le 20/12/2026.\n\nScanne ce QR code ou saisis le code suivant : ${o.code || CODE}\n`, html: '', attachments: [], source: 'gmail-v2', authentification: AUTH_BANC, sourceDate: o.sourceDate || '2026-12-14T17:34:00.000Z' });

(async () => {
  process.env.VRM_OWNER_UID = J;
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-livre';
  const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?livre');
  let etatLib = {}, suiviLib = {};
  try { etatLib = await import('file://' + path.join(R, 'api/_lib/etat-colis-email.js')); } catch (_) {}
  try { suiviLib = await import('file://' + path.join(R, 'api/_lib/suivi-colis.js')); } catch (_) {}
  const unePiste = () => { const p = pistes(); return p.length === 1 ? p[0] : null; };
  const FAMILLE = 'colis livré (Vinted) — pas une preuve d’arrivée';
  const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-livre' }, body }, res); return res; };
  const pistes = () => [...base.keys()].filter((x) => x.startsWith(J + '|email_track_')).map((x) => ({ id: x.split('|')[1], d: base.get(x) }));
  const gardes = () => [...base.keys()].filter((x) => /\|email_inconnu_/.test(x)).map((x) => base.get(x));
  const gardeLivre = () => gardes().filter((d) => d && d.famille === FAMILLE && d.type === 'connu-sans-action');
  // Aucune ligne hors l'e-mail gardé (texte, journal, index de réception) et les achats semés (comparés en T2) ne porte
  // le TITRE de l'article.
  const titreEcrit = (titre) => [...base.entries()].filter(([kk, d]) => !/\|(?:email_inconnu_|email_reception_|email_texte_|email_journal$|harvest_)/.test(kk) && JSON.stringify(d).includes(titre)).map(([kk]) => kk.split('|')[1]);
  // La forme de SA capture : ni code, ni lien de suivi ; l'invitation, le lieu, la conversation.
  const capture = (o = {}) => { const j = json({ sansSuivi: true, ...o }); j.text = j.text.replace(/\nCode de retrait\n\[image: Code de retrait\] \n\n(?:Ou utilise ce code :|Or use this code:|O usa este código:|Oppure usa questo codice:|Oder verwende diesen Code:)\n\n[A-Z0-9]+\n/, '\n'); return j; };
  const pasDeColis = (nom, r, titre = 'Baskets Banc 9 r') => {
    const p = pistes();
    dit(p.length === 0, `${nom} AUCUNE ligne de suivi (ni « À retirer », ni anneau, ni carte)`, p.map((x) => `${x.id} ${x.d.status} ${x.d.code || ''}`).join(','));
    dit(r.code === 200 && r.corps && r.corps.type === 'connu-sans-action' && r.corps.famille === FAMILLE, `${nom} 200, « connu, sans action », famille dite`, String(r.code) + ' ' + JSON.stringify(r.corps).slice(0, 160));
    dit(gardeLivre().length === 1, `${nom} l’e-mail est GARDÉ (jamais jeté, §5)`, String(gardes().length));
    const t = titreEcrit(titre);
    dit(t.length === 0, `${nom} aucun article relié (le titre n’est écrit sur aucune ligne)`, t.join(','));
  };

  await essaie('A — la forme de SA capture', async () => {
    base = new Map();
    const j = capture();
    dit(!/utilise ce code/i.test(j.text) && !j.text.includes(L_SUIVI()) && !/Code de retrait/.test(j.text.split('Tu rencontres')[0]) && /Accéder à la conversation/.test(j.text) && /adresse suivante/.test(j.text), 'A0 (témoin) la fixture a la forme de la capture : pas de code, pas de lien de suivi, la conversation et l’adresse');
    pasDeColis('A1', await envoyer(j));
    base = new Map();
    pasDeColis('A2 (sujet « Ton colis a été livré »)', await envoyer({ ...capture(), subject: 'Ton colis a été livré' }));
  });

  await essaie('B — la forme du 14 déc. (code + lien de suivi)', async () => {
    base = new Map();
    pasDeColis('B1', await envoyer(json()));
    const tout = JSON.stringify([...base.values()]);
    dit(!tout.includes(SUIVI), 'B2 le n° du lien de suivi n’est écrit nulle part (aucune identité tirée de cet e-mail)');
  });

  await essaie('H — HTML, MIME', async () => {
    base = new Map();
    pasDeColis('H1 HTML seul', await envoyer(json({ html: true, htmlSeul: true })));
    base = new Map();
    pasDeColis('H2 MIME brut quoted-printable', await envoyer({ raw: mime({}) }));
  });

  await essaie('L — les langues de Vinted', async () => {
    for (const l of ['en', 'es', 'it', 'de']) { base = new Map(); pasDeColis(`L ${l}`, await envoyer(capture({ l }))); }
  });

  await essaie('T — deux achats au même titre', async () => {
    base = new Map();
    const achats = [{ transaction_id: 9000000001, conversation_id: '0a1b2c3d-1111-7222-8333-000000000077', title: 'Baskets Jumelles 42' }, { transaction_id: 9000000002, conversation_id: '0a1b2c3d-1111-7222-8333-000000000078', title: 'Baskets Jumelles 42' }];
    base.set(k(J, 'harvest_123_orders_purchased'), { capturedAt: '2026-12-20T10:00:00.000Z', payload: { my_orders: achats } });
    const avant = JSON.stringify(base.get(k(J, 'harvest_123_orders_purchased')));
    pasDeColis('T1', await envoyer(capture({ titre: 'Baskets Jumelles 42' })), 'Baskets Jumelles 42');
    dit(JSON.stringify(base.get(k(J, 'harvest_123_orders_purchased'))) === avant, 'T2 les deux achats sont intacts (ni arrivée, ni lieu, ni code posés)');
  });

  await essaie('U — la vraie ligne du transporteur n’est jamais réécrite', async () => {
    base = new Map();
    await envoyer(vintedGo({ sourceDate: '2026-12-14T17:19:00.000Z' }));
    const avant = pistes();
    await envoyer(json({ sourceDate: '2026-12-14T17:34:00.000Z' }));
    const p = pistes();
    dit(avant.length === 1 && p.length === 1 && JSON.stringify(p[0].d) === JSON.stringify(avant[0].d), 'U1 Vinted Go puis « a été livré » (même n°, plus récent) : la ligne Vinted Go est INTACTE (sujet, code, date limite)', JSON.stringify(p.map((x) => ({ id: x.id, s: x.d.status, su: x.d.subject }))));
    dit(p[0] && p[0].d.status === 'available' && p[0].d.code === CODE && p[0].d.limite === '2026-12-20' && /^Rappel/.test(p[0].d.subject), 'U2 … toujours à retirer par SON e-mail (code, date limite)');
    base = new Map();
    await envoyer(json({ sourceDate: '2026-12-14T17:19:00.000Z' }));
    dit(pistes().length === 0, 'U3 « a été livré » d’abord : rien');
    await envoyer(vintedGo({ sourceDate: '2026-12-14T17:34:00.000Z' }));
    const q = pistes();
    dit(q.length === 1 && q[0].id === `email_track_vinted_${SUIVI}` && q[0].d.status === 'available' && q[0].d.code === CODE, 'U4 … puis l’e-mail Vinted Go : UNE ligne, la sienne', JSON.stringify(q.map((x) => x.id)));
  });

  await essaie('S — témoins de relecture', async () => {
    const f = etatLib.etatColisDepuisTexte;
    dit(f && f('Baskets Banc 9 r a été livré', 'Arrivé au point de retrait') === 'available', 'S1 une ligne déjà rangée (sujet réécrit le 14-21 déc. + « Arrivé au point de retrait ») ne devient pas « retirée »');
    dit(f && f('Votre colis a été livré', 'Votre colis a été livré à votre domicile.') === 'delivered', 'S2 « livré » à domicile reste « livré »');
    const fin = suiviLib.finDeLigne;
    dit(fin && fin({ status: 'available', subject: 'Baskets Banc 9 r a été livré', statusLabel: 'Arrivé au point de retrait' }) === null, 'S3 `finDeLigne` : une telle ligne n’est pas « finie »');
  });

  await essaie('N — ce qui n’en est pas un', async () => {
    base = new Map();
    const r = await envoyer(json({ domicile: true, sujet: 'Baskets Banc 9 r a été livré' }));
    dit(pistes().length === 0 && r.code === 200 && gardes().length > 0, 'N1 « a été livré » à domicile : rien, gardé', String(r.code));
    base = new Map();
    await envoyer({ ...json(), subject: 'Ta commande a été livrée', text: 'Ta commande a été livrée.\nMerci pour ton achat !\nUtilise ce code : SAVE20 pour 20 % sur ta prochaine commande.\n' });
    dit(pistes().length === 0, 'N2 un code PROMO : aucun colis');
  });

  await essaie('O — les anciennes formes ne bougent pas', async () => {
    base = new Map();
    await envoyer(vintedGo({ suivi: '9990005556667778', code: 'C49341' }));
    const p = unePiste();
    dit(p && p.id === 'email_track_vinted_9990005556667778' && p.d.status === 'available' && p.d.code === 'C49341' && p.d.limite === '2026-12-20', 'O1 Vinted Go « Rappel : récupère ton colis avant le… #n° » : code, date limite, inchangés', JSON.stringify(p && { id: p.id, s: p.d.status }));
  });

  await essaie('E — écriture ratée', async () => {
    base = new Map();
    const r = await envoyer(capture(), { ecritureKO: 'email_inconnu_' });
    dit(r.code === 503 && pistes().length === 0, 'E1 l’e-mail gardé n’a pas pu s’écrire : 503 (le service rejoue)', String(r.code));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
