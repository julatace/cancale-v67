#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « <TITRE> A ÉTÉ LIVRÉ » : LE NOUVEL E-MAIL DE VINTED ET SON CODE (14 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien (14 déc., capture) : « Regarde pour les codes de retrait, Vinted Go, j'ai l'impression qu'ils ont changé de
// forme… tu dois être capable de t'adapter à tout type de mail… c'est le nouveau. »
// Mesuré (lecture seule, sa base, 14 déc.) : 1 e-mail de cette forme, de `no-reply@vinted.fr`, rangé « aucune règle ne
// le reconnaît » — sujet « <titre> a été livré », « Récupère ton colis à l'adresse suivante : <NOM>, <VILLE>, <CP>. »,
// un QR, « Ou utilise ce code : » puis le code SEUL sur la ligne d'après ; le n° de suivi seulement dans le lien de
// suivi du transporteur (`links.vinted.com/e/t/<base64>` ⇒ `vintedgo.com/tracking/<n°>`).
// Ce banc EXÉCUTE la vraie route `api/email-inbound.js` (§4.10) contre une fausse base (forme app_data owner/id/data),
// sur des e-mails FABRIQUÉS de cette forme (texte, HTML, MIME quoted-printable) — valeurs INVENTÉES (le dépôt est
// public : aucun code, n°, adresse ni nom réels).
//   A  la forme du 14 déc. (texte) ⇒ une ligne de colis À RETIRER : code, lieu, n° du lien, libellé ;
//   H  la même en HTML seul (deux <p>, &nbsp;, &#39;), en MIME brut quoted-printable, en MAJUSCULES, code sur la
//      même ligne, entouré d'astérisques ;
//   L  les langues de Vinted (anglais, espagnol, italien, allemand) ;
//   U  un colis, une ligne : avec l'e-mail Vinted Go du même n° (dans les deux ordres), la date limite gardée ;
//      un colis RETIRÉ ne redescend jamais ;
//   S  « livré » ne dit plus « retiré » : la ligne rangée, relue (etat-colis-email.js, suivi-colis.js `finDeLigne`) ;
//   N  ce qui n'en est pas un : « livré » à domicile (ni code ni invitation) n'est pas un colis à retirer — et il est
//      GARDÉ (journal), jamais jeté ; deux codes différents ⇒ aucun ; sans lien de suivi ⇒ « à vérifier » avec son code ;
//   O  les anciennes formes ne bougent pas (Vinted Go « Rappel : récupère ton colis avant le… #n° ») ;
//   E  écriture ratée ⇒ 503.
// `--prouve` : réaffaiblit chaque correction, chacune doit rendre ROUGE. §6.1 : lancé sur l'arbre d'avant
// (AUDIT_RACINE=<arbre>), il est rouge.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'transporteur-ignore': ['api/email-inbound.js', "    if (liv) carrier = liv.carrier || 'autre';", ''],
  'livre-dit-retire': ['api/_lib/etat-colis-email.js', "  if(lire(c)==='available')return 'available';", ''],
  'statut-force-ignore': ['api/email-inbound.js', "  if (livreAuPoint && lu !== 'retour') lu = 'available';", ''],
  'suivi-du-lien-ignore': ['api/email-inbound.js', "  if (!suivi && livreAuPoint) { const s = suiviDesLiens(mail); if (s) suivi = s.suivi; }", ''],
  'code-ligne-suivante-ignore': ['api/_lib/livre-au-point.js', "      cand = l ? l.replace(DECOR, '') : '';", "      cand = '';"],
  'code-deux-choisit': ['api/_lib/livre-au-point.js', "  return c.length === 1 ? c[0] : '';", "  return c[0] || '';"],
  'langues-ignore': ['api/_lib/livre-au-point.js', "  String.raw`use\\s+(?:this|the)\\s+(?:code|pin)`,", ''],
  'insecables-gardes': ['api/_lib/livre-au-point.js', ".replace(INVISIBLES, ' ')", ''],
  'lieu-ignore': ['api/email-inbound.js', "  if (!lieu) { const l = lieuAdresseSuivante(txt); if (l) lieu = l; }", ''],
  'deux-codes-route-choisit': ['api/email-inbound.js', '  if (livreAuPoint && livreAuPoint.codesMultiples) code = null;', ''],
  'domicile-accepte': ['api/_lib/livre-au-point.js', '  if (!codes.length && !invite) return null;', ''],
};
if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-livre-'));
    for (const x of ['api', 'src', 'vinted-sync-extension', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    const src = fs.readFileSync(path.join(t, f), 'utf8');
    if (!src.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${f}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), src.replace(de, vers));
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
  let livreLib = {};
  try { livreLib = await import('file://' + path.join(R, 'api/_lib/livre-au-point.js')); } catch (_) {}
  const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-livre' }, body }, res); return res; };
  const pistes = () => [...base.keys()].filter((x) => x.startsWith(J + '|email_track_')).map((x) => ({ id: x.split('|')[1], d: base.get(x) }));
  const gardes = () => [...base.keys()].filter((x) => /\|email_(?:inconnu|reception)_/.test(x));
  const unePiste = () => { const p = pistes(); return p.length === 1 ? p[0] : null; };

  await essaie('A — la forme du 14 déc. (texte)', async () => {
    base = new Map();
    const r = await envoyer(json());
    const p = pistes();
    dit(r.code === 200 && r.corps && r.corps.type === 'suivi', 'A1 « <titre> a été livré » de Vinted : classé COLIS (plus « aucune règle ne le reconnaît »), 200', JSON.stringify(r.corps).slice(0, 200));
    dit(p.length === 1 && p[0].id === `email_track_vinted_${SUIVI}`, 'A2 UNE ligne, clé = le n° lu dans le lien de suivi du transporteur (Vinted Go)', p.map((x) => x.id).join(','));
    const d = (p[0] && p[0].d) || {};
    dit(d.status === 'available', 'A3 À RETIRER — « livré » au point n’est pas « retiré »', String(d.status));
    dit(d.code === CODE, 'A4 le code lu sur la ligne qui SUIT « Ou utilise ce code : » (une ligne vide entre les deux)', String(d.code));
    dit(d.lieu === `${LIEU.nom}, ${LIEU.ville}, ${LIEU.cp}`, 'A5 le lieu lu après « à l’adresse suivante : » (ligne coupée recollée, point final ôté)', String(d.lieu));
    dit(d.carrier === 'vinted' && d.artTitle === 'Baskets Banc 9 r' && !d.limite, 'A6 transporteur Vinted Go (l’hôte du lien) ; le titre n’est qu’un libellé ; aucune date limite inventée', JSON.stringify({ c: d.carrier, t: d.artTitle, l: d.limite }));
  });

  await essaie('H — HTML, MIME, majuscules, espaces', async () => {
    base = new Map();
    await envoyer(json({ html: true, htmlSeul: true }));
    let p = unePiste();
    dit(p && p.d.status === 'available' && p.d.code === CODE && p.d.lieu === `${LIEU.nom}, ${LIEU.ville}, ${LIEU.cp}` && p.id === `email_track_vinted_${SUIVI}`, 'H1 HTML seul (deux <p>, &nbsp;, &#39;) : même colis, même code, même lieu', JSON.stringify(p && { id: p.id, s: p.d.status, c: p.d.code, l: p.d.lieu }));
    base = new Map();
    await envoyer({ raw: mime({}) });
    p = unePiste();
    dit(p && p.d.status === 'available' && p.d.code === CODE && p.id === `email_track_vinted_${SUIVI}`, 'H2 MIME brut, HTML quoted-printable (liens coupés par =\\r\\n), sujet encodé : même ligne, même code', JSON.stringify(p && { id: p.id, s: p.d.status, c: p.d.code }));
    base = new Map();
    await envoyer(json({ majuscules: true, codeMemeLigne: true, etoiles: true, code: 'ZK48213' }));
    p = unePiste();
    dit(p && p.d.code === 'ZK48213', 'H3 « OU UTILISE CE CODE : *ZK48213* » (majuscules, même ligne, gras markdown)', JSON.stringify(p && p.d.code));
    base = new Map();
    const t = TEXTE().replace('Ou utilise ce code :\n\nQ12345', 'Ou utilise ce code :\n ​\nQ12345 ');
    await envoyer({ ...json(), text: t });
    p = unePiste();
    dit(p && p.d.code === CODE, 'H4 espaces insécables et zéro-largeur (ligne « vide » qui n’en a que l’air)', JSON.stringify(p && p.d.code));
  });

  await essaie('L — les langues de Vinted', async () => {
    for (const l of ['en', 'es', 'it', 'de']) {
      base = new Map();
      const r = await envoyer(json({ l, code: 'Q2468' + l.length }));
      const p = unePiste();
      dit(r.corps && r.corps.type === 'suivi' && p && p.d.status === 'available' && p.d.code === 'Q2468' + l.length && p.id === `email_track_vinted_${SUIVI}`, `L ${l} : « ${PHRASES[l].sujet('…')} » + « ${PHRASES[l].code} » ⇒ à retirer, code lu`, JSON.stringify(p && { id: p.id, s: p.d.status, c: p.d.code }));
    }
  });

  await essaie('U — un colis, une ligne', async () => {
    base = new Map();
    await envoyer(vintedGo({ sourceDate: '2026-12-14T17:34:00.000Z' }));
    await envoyer(json({ sourceDate: '2026-12-14T17:19:00.000Z' }));
    let p = pistes();
    dit(p.length === 1 && p[0].d.status === 'available' && p[0].d.code === CODE && p[0].d.limite === '2026-12-20', 'U1 l’e-mail Vinted Go puis « a été livré » (même n°) : UNE ligne, à retirer, la date limite gardée', JSON.stringify(p.map((x) => ({ id: x.id, s: x.d.status, l: x.d.limite }))));
    base = new Map();
    await envoyer(json({ sourceDate: '2026-12-14T17:19:00.000Z' }));
    await envoyer(vintedGo({ sourceDate: '2026-12-14T17:34:00.000Z' }));
    p = pistes();
    dit(p.length === 1 && p[0].d.status === 'available' && p[0].d.code === CODE && p[0].d.limite === '2026-12-20', 'U2 dans l’autre ordre : UNE ligne, code et date limite', JSON.stringify(p.map((x) => ({ id: x.id, s: x.d.status, l: x.d.limite }))));
    base.set(k(J, p[0].id), { ...p[0].d, status: 'delivered', statusLabel: 'Livré / retiré', subject: 'Ton colis a été récupéré #' + SUIVI });
    await envoyer(json({ sourceDate: '2026-12-14T17:19:00.000Z' }));
    dit(base.get(k(J, p[0].id)).status === 'delivered', 'U3 un colis RETIRÉ ne redescend jamais « à retirer » (e-mail en retard)', base.get(k(J, p[0].id)).status);
  });

  await essaie('S — « livré » relu ne dit plus « retiré »', async () => {
    const f = etatLib.etatColisDepuisTexte;
    dit(f && f('Baskets Banc 9 r a été livré', TEXTE()) === 'available', 'S1 sujet « a été livré » + corps « Récupère ton colis… utilise ce code » ⇒ à retirer', f && f('Baskets Banc 9 r a été livré', TEXTE()));
    dit(f && f('Baskets Banc 9 r a été livré', 'Arrivé au point de retrait') === 'available', 'S2 la ligne rangée (sujet + étiquette « Arrivé au point de retrait ») relue ⇒ à retirer', f && f('Baskets Banc 9 r a été livré', 'Arrivé au point de retrait'));
    dit(f && f('Baskets Banc 9 r a été livré', 'Livré / retiré') === 'delivered' && f('Ton colis a été récupéré', 'Arrivé au point de retrait') === 'delivered', 'S3 (témoin) une ligne RETIRÉE le reste ; « récupéré » du sujet garde la main');
    dit(f && f('Votre colis a été livré', 'Votre colis a été livré à votre domicile.') === 'delivered', 'S4 (témoin) « livré » à domicile reste « livré »', f && f('Votre colis a été livré', 'Votre colis a été livré à votre domicile.'));
    const fin = suiviLib.finDeLigne;
    dit(fin && fin({ status: 'available', subject: 'Baskets Banc 9 r a été livré', statusLabel: 'Arrivé au point de retrait' }) === null, 'S5 `finDeLigne` (suivi-colis.js) : la ligne n’est pas FINIE — elle reste dans « À retirer »', fin && String(fin({ status: 'available', subject: 'Baskets Banc 9 r a été livré', statusLabel: 'Arrivé au point de retrait' })));
  });

  await essaie('N — ce qui n’en est pas un', async () => {
    base = new Map();
    const r = await envoyer(json({ domicile: true, sujet: 'Baskets Banc 9 r a été livré' }));
    dit(pistes().length === 0, 'N1 « a été livré » sans code ni invitation (à domicile) : AUCUN colis à retirer', pistes().map((x) => x.id + ' ' + x.d.status).join(','));
    dit(r.code === 200 && gardes().length > 0, 'N2 … et l’e-mail est GARDÉ (journal), jamais jeté (§5)', String(r.code) + ' ' + gardes().length);
    base = new Map();
    await envoyer(json({ deuxCodes: true }));
    let p = unePiste();
    const deux = livreLib.codeApresUtilise ? livreLib.codeApresUtilise(TEXTE({ deuxCodes: true })) : null;
    dit(deux === '' && livreLib.codeApresUtilise(TEXTE()) === CODE, 'N3a la règle partagée (livre-au-point.js) : deux codes ⇒ "" ; un code ⇒ lui', JSON.stringify(deux));
    dit(p && p.d.status === 'available' && !p.d.code, 'N3 deux codes différents : AUCUN code (on ne choisit pas), le colis reste à retirer', JSON.stringify(p && { s: p.d.status, c: p.d.code }));
    base = new Map();
    await envoyer(json({ sansSuivi: true }));
    p = unePiste();
    dit(p && p.d.code === CODE && !p.d.suivi && p.d.status !== 'delivered', 'N4 sans lien de suivi : une ligne avec SON code, sans n° inventé (à vérifier, jamais « retiré »)', JSON.stringify(p && { id: p.id, s: p.d.status, su: p.d.suivi, c: p.d.code }));
    base = new Map();
    const promo = { ...json(), subject: 'Ta commande a été livrée', text: 'Ta commande a été livrée.\nMerci pour ton achat !\nUtilise ce code : SAVE20 pour 20 % sur ta prochaine commande.\n' };
    await envoyer(promo);
    dit(pistes().length === 0, 'N5 « a été livrée » + un code PROMO sur la même ligne qu’une phrase : pas un code de retrait, aucun colis', pistes().map((x) => x.id + ' ' + x.d.code).join(','));
  });

  await essaie('O — les anciennes formes ne bougent pas', async () => {
    base = new Map();
    await envoyer(vintedGo({ suivi: '9990005556667778', code: 'C49341' }));
    const p = unePiste();
    dit(p && p.id === 'email_track_vinted_9990005556667778' && p.d.status === 'available' && p.d.code === 'C49341' && p.d.limite === '2026-12-20', 'O1 Vinted Go « Rappel : récupère ton colis avant le… #n° » : code, date limite, inchangés', JSON.stringify(p && { id: p.id, s: p.d.status, c: p.d.code, l: p.d.limite }));
  });

  await essaie('E — écriture ratée', async () => {
    base = new Map();
    const r = await envoyer(json(), { ecritureKO: 'email_track_' });
    dit(r.code === 503 && pistes().length === 0, 'E1 écriture de la ligne ratée : 503 (le service rejoue), rien d’écrit', String(r.code));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
