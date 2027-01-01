#!/usr/bin/env node
// audit-mes-messages (30 déc.) — Julien : « ces messages font IA, c'est horrible… j'enverrai jamais ça à un acheteur. Donc on doit
// pouvoir beaucoup mieux paramétrer les messages que l'IA envoie » ; puis : « au début c'est une phase de test et après on valide et
// ça répond à tout le monde ».
//  N1 LES MESSAGES AUX FAVORIS PAR DÉFAUT, tels que le VRAI fond les envoie (fnVersionNaturelle puis personnaliserMessageFavori ; sur
//     le code d'avant : le texte par défaut tel quel) — pour 8 pays et 300 tirages chacun :
//       · jamais le titre entier (ni « », ni le titre, ni « Taille 40 ») ; au plus un nom court (« 9060 ») ;
//       · le prix écrit = l'offre faite, au centime ; aucune offre ⇒ aucun prix ;
//       · la langue suit le pays de l'acheteur (IT ⇒ italien, NL ⇒ néerlandais…), pas de pays ⇒ le français ;
//       · jamais deux fois de suite le même message pour un compte ; jamais « je reste disponible » ; « tu » au défaut ;
//       · SES modèles ne sont jamais remplacés ; 12 modèles ou plus par langue et par sorte.
//  N2 la recopie : le bloc <favoris-naturels-regle> de background.js est IDENTIQUE à src/favorisNaturels.js (--recopie le pose).
//  N3 L'IA, deux modes (vrai raTick, fausse base, gestes comptés) : ESSAI ⇒ un brouillon par vraie question, RIEN ne part ; SON
//     « Envoyer » ⇒ il part (mêmes gardes) ; « Bonjour ! » ⇒ aucun brouillon ; AUTOMATIQUE ⇒ chaque vraie question part, jamais un
//     merci ; « Mes messages » : sa signature au bout, un mot de « jamais » ⇒ rien ne part (à lui).
// --src <background.js> : un autre arbre (le code d'avant doit rougir). Aucune donnée réelle : tout est inventé.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js'), F_SRC = path.join(R, 'src/favorisNaturels.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const DEB = '// <favoris-naturels-regle>', FIN = '// </favoris-naturels-regle>';
const corps = (t) => { const i = t.indexOf(DEB), j = t.indexOf(FIN); if (i < 0 || j < 0) return null; return t.slice(t.indexOf('\n', i) + 1, j); };

// (31 déc.) les messages par langue : bloc <favoris-naturels-langues> (src/i18n/), recopié lui aussi.
const F_LANGUES = path.join(R, 'src/i18n/favorisNaturelsLangues.js');
const langues = (t) => { const a = t.indexOf('// <favoris-naturels-langues>'), f = '// </favoris-naturels-langues>', b = t.indexOf(f); return a < 0 || b < a ? null : t.slice(a, b + f.length); };

if (process.argv.includes('--recopie')) {
  const src = fs.readFileSync(F_SRC, 'utf8'), bg = fs.readFileSync(F_BG, 'utf8'), b = corps(src);
  const i = bg.indexOf(DEB), j = bg.indexOf(FIN);
  if (!b || i < 0 || j < 0) { console.log('❌ balises introuvables'); process.exit(1); }
  let neuf = bg.slice(0, bg.indexOf('\n', i) + 1) + b + bg.slice(j);
  const L = langues(fs.readFileSync(F_LANGUES, 'utf8')), vieux = langues(neuf); if (!L || !vieux) { console.log('❌ bloc <favoris-naturels-langues> introuvable'); process.exit(1); }
  neuf = neuf.replace(vieux, () => L);
  fs.writeFileSync(F_BG, neuf);
  console.log('✅ bloc <favoris-naturels-regle> recopié dans background.js'); process.exit(0);
}

let ok = 0, ko = 0;
const dit = (v, m, d) => { if (v) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '\n     ' + String(d).slice(0, 400) : '')); } };
const BG = fs.readFileSync(argSrc, 'utf8');

// N2
{ const a = corps(fs.readFileSync(F_SRC, 'utf8')), b = corps(BG); dit(!!b && a === b, 'N2 le bloc <favoris-naturels-regle> de background.js est celui de src/favorisNaturels.js'); }

{ const a = langues(fs.readFileSync(F_LANGUES, 'utf8')), b = langues(BG); dit(!!a && a === b, 'N2b le bloc <favoris-naturels-langues> de background.js est celui de src/i18n/favorisNaturelsLangues.js');
  const T = a ? new Function(a + '\nreturn FN_MODELES;')() : {}, vides = [];
  const feuilles = (x) => (Array.isArray(x) ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(feuilles) : []);
  for (const l of ['fr', 'en', 'es', 'it', 'de', 'nl', 'pt', 'pl']) { const f = feuilles(T[l]); if (f.length < 4 || f.some((g) => g.length < 3 || g.some((t) => !String(t).trim()))) vides.push(l); }
  dit(!vides.length, 'N2c chaque langue a ses messages, complets (offre et sans offre, avec et sans nom)', vides.join(' ')); }

(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111', T = Date.now();
  // ── N1 ──
  try {
    const Fd = faireFond({ src: argSrc, lignes: { vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: {} } } } } }, connecte: UID });
    const c = Fd.ctx;
    const TITRE = 'New Balance 9060 x Joe Freshgoods Baby Shower Blue Taille 40';
    // Le texte par défaut que VRM envoyait (celui que Julien a reçu, mot pour mot : FAVORI_ECRITS.vousOffre).
    const DEFAUT = 'Bonjour {pseudo}, je vous envoie une offre à {prix_offre} pour « {article} ». Je reste disponible.';
    const defautOffre = c.FAVORI_ECRITS && c.FAVORI_ECRITS.vousOffre ? c.FAVORI_ECRITS.vousOffre.find((t) => /\{prix_offre\}/.test(t)) || DEFAUT : DEFAUT;
    const defautSans = c.FAVORI_ECRITS && c.FAVORI_ECRITS.vous ? c.FAVORI_ECRITS.vous[0] : 'Bonjour {pseudo}, merci pour votre favori sur « {article} ». Je reste disponible si vous avez une question.';
    const envoye = async (version, x) => {
      const v = typeof c.fnVersionNaturelle === 'function' ? (await c.fnVersionNaturelle(Object.assign({ uid: UID, version }, x))) || version : version;
      // Le prix posé comme le fait l'envoi (choisirMessageFavori pré-remplit {prix_offre}, personnaliserMessageFavori {prix}).
      const t = String(v.texte).replace(/\{prix_offre\}/g, x.offre ? c.prixTexteFavori(x.prix) : '');
      // 30 déc. : la langue du prix comme à l'envoi (`fnLangueVersion` : un modèle naturel de VRM seulement).
      const lgP = typeof c.fnLangueVersion === 'function' ? c.fnLangueVersion(v) : '';
      return { texte: c.personnaliserMessageFavori(t, 'lea', () => 0, { article: TITRE, prix: x.offre ? x.prix : null, langue: lgP }), v, lgP };
    };
    const MOTS = { fr: /\b(coucou|salut|hello|hey|bonjour|merci|je|te|tu|toi|ton|pour)\b/i, it: /\b(ciao|ehi|grazie|ti|per|te)\b/i, es: /\b(hola|buenas|hey|gracias|te|para)\b/i, de: /\b(hallo|hi|hey|danke|dir|du|dich)\b/i,
      en: /\b(hi|hey|thanks|you|your)\b/i, nl: /\b(hoi|hey|bedankt|je|jou)\b/i, pt: /(^|\s)(olá|boas|oi)[ ,!]|\b(te|teu|tiveres|quiseres|gostaste|gostas)\b/i, pl: /(^|\s)(hej|cześć|dzięki)[ ,!]|\b(ci|ciebie|chcesz|znać)\b/i };
    const PAYS = { FR: 'fr', IT: 'it', ES: 'es', DE: 'de', IE: 'en', NL: 'nl', PT: 'pt', PL: 'pl', AT: 'de', BE: 'fr', '': 'fr' };
    const ETR = /\b(ciao|hola|hallo|hoi|olá|cześć|thanks)\b/i;
    let titre = 0, prix = 0, langue = 0, deux = 0, dispo = 0, vous = 0, n = 0, ex = {};
    for (const [pays, lg] of Object.entries(PAYS)) {
      let avant = null;
      for (let i = 0; i < 150; i++) {
        const offre = i % 2 === 0, px = [60.8, 45, 119.99, 7.5][i % 4];
        const r = await envoye({ texte: offre ? defautOffre : defautSans, modele: offre ? defautOffre : defautSans, cle: 'x' }, { offre, prix: px, titre: TITRE, pays, acc: { domain: 'www.vinted.fr' }, reglage: null });
        const t = r.texte; n++;
        if (/[«»]/.test(t) || t.includes(TITRE) || /Joe Freshgoods|Taille 40/i.test(t)) titre++;
        const pT = c.prixTexteFavori(px, r.lgP), prixs = t.match(/\d+(?:[.,]\d+)?\s?€|€\s?\d+(?:[.,]\d+)?/g) || [];
        if (offre ? !(prixs.length === 1 && t.includes(pT)) : prixs.length !== 0) prix++;
        if (!MOTS[lg].test(t) || (lg === 'fr' && ETR.test(t))) { langue++; (ex.ko = ex.ko || []).push(pays + ': ' + t); }
        if (avant !== null && t === avant) deux++;
        if (/reste dispo/i.test(t)) dispo++;
        if (lg === 'fr' && /\bvous\b/i.test(t)) vous++;
        avant = t; (ex[lg] = ex[lg] || []).push(t);
      }
    }
    dit(titre === 0, `N1 jamais le titre entier ni « » (${n} messages)`, `${titre} fautif(s) — ex. : ${ex.fr && ex.fr[0]}`);
    dit(prix === 0, 'N1 le prix écrit = l’offre faite, au centime ; sans offre, aucun prix', `${prix} fautif(s)`);
    dit(langue === 0, 'N1 la langue suit le pays de l’acheteur (8 pays) ; pas de pays ⇒ le français', `${langue} fautif(s) — ${(ex.ko || []).slice(0, 4).join(' | ')}`);
    dit(deux === 0, 'N1 jamais deux fois de suite le même message pour un compte', `${deux} répétition(s)`);
    dit(dispo === 0 && vous === 0, 'N1 jamais « je reste disponible », jamais « vous » au défaut (tu)', `reste dispo ${dispo}, vous ${vous}`);
    // SES modèles : jamais remplacés.
    const sien = { texte: 'Yo {pseudo}, offre à {prix_offre} pour toi', modele: 'Yo {pseudo}, offre à {prix_offre} pour toi', cle: 'u1' };
    const rS = typeof c.fnVersionNaturelle === 'function' ? await c.fnVersionNaturelle({ uid: UID, version: sien, offre: true, titre: TITRE, pays: 'IT', reglage: null }) : null;
    dit(rS === null, 'N1 SON modèle (« Mes modèles ») n’est jamais remplacé, même pour un acheteur italien');
    // (31 déc.) Un compte vinted.it reçoit la série écrite par VRM en italien (FAVORI_ECRITS_LANGUES) : un acheteur allemand la reçoit en allemand.
    const itD = (/FAVORI_ECRITS_LANGUES = Object\.freeze\(\{[\s\S]*?\n  it: Object\.freeze\(\{[\s\S]*?offre: Object\.freeze\(\[\n\s*'((?:[^'\\]|\\.)*)'/.exec(BG) || [])[1];
    const rL = itD ? await c.fnVersionNaturelle({ uid: UID, version: { texte: itD, modele: itD, cle: 'x' }, offre: true, titre: TITRE, pays: 'DE', acc: { domain: 'www.vinted.it' }, reglage: null }) : null;
    dit(!!rL && rL.naturel === true && rL.langue === 'de', 'N1 le texte de VRM écrit dans la langue du SITE cède à la langue de l’ACHETEUR (compte .it, acheteur DE)', rL && rL.langue);
    // Le nombre de modèles et le ton « Poli ».
    const nM = (lg, o) => (typeof c.fnModeles === 'function' ? c.fnModeles(lg, o, 'decontracte', null).length : 0);
    dit(['fr', 'es', 'it', 'de', 'en', 'nl', 'pt', 'pl'].every((lg) => nM(lg, true) >= 12 && nM(lg, false) >= 12), 'N1 12 modèles ou plus par langue (8 langues), avec et sans offre');
    const rP = typeof c.fnChoisir === 'function' ? c.fnChoisir({ langue: 'fr', offre: 45, reglage: { ton: 'poli', emoji: 'non', signature: 'Julien' }, pseudo: 'lea', alea: () => 0.4 }) : null;
    dit(!!rP && /\bvous\b/.test(rP.texte) && /\nJulien$/.test(rP.texte) && rP.texte.includes('45 €'), 'N1 « Poli » ⇒ vous, sa signature au bout, le prix exact', rP && rP.texte);
    if (process.argv.includes('--exemples')) {
      const out = ['# Messages aux favoris — exemples générés (30 déc.)', '', 'Générés par la vraie règle, comme à l’envoi (`fnChoisir` puis `personnaliserMessageFavori` : le prix posé est celui de l’offre faite, écrit comme dans la langue du message : « 60,80 € », en anglais « €60.80 », en néerlandais « € 60,80 »), titre « ' + TITRE + ' », acheteur « lea », offre 60,80 € (une sur deux), réglage par défaut (Décontracté, emoji rares).', 'La langue vient du pays du profil Vinted de l’acheteur (`country_code`) ; pas de pays lu ⇒ la langue du site du compte, sinon le français.', ''];
      for (const [lg, nom] of [['fr', 'Français (FR, BE, LU, CH)'], ['es', 'Espagnol (ES)'], ['it', 'Italien (IT)'], ['de', 'Allemand (DE, AT)'], ['en', 'Anglais (IE, GB, et tout autre pays)'], ['nl', 'Néerlandais (NL)'], ['pt', 'Portugais (PT)'], ['pl', 'Polonais (PL)']]) {
        out.push('## ' + nom, ''); let d = null; const rec = [];
        for (let i = 0; i < 10; i++) { const offre = i % 2 === 0; const r = c.fnChoisir({ gabarit: true, langue: lg, offre, titre: TITRE, dernier: d, recents: rec, reglage: null }); d = r.cle; rec.push(r.cle); const tx = c.personnaliserMessageFavori(r.texte, 'lea', () => 0, { article: TITRE, prix: offre ? 60.8 : null, langue: lg }); out.push(`${i + 1}. ${offre ? '(offre 60,80 €) ' : '(sans offre) '}${tx.replace(/\n/g, ' / ')}`); }
        out.push('');
      }
      out.push('## Poli (vous) et Court, en français', ''); { let d = null; for (const ton of ['poli', 'poli', 'court', 'court']) { const r = c.fnChoisir({ langue: 'fr', offre: 60.8, titre: TITRE, pseudo: 'lea', dernier: d, reglage: { ton, emoji: 'non' } }); d = r.cle; out.push(`- ${ton} : ${r.texte}`); } }
      fs.writeFileSync(process.argv[process.argv.indexOf('--exemples') + 1], out.join('\n') + '\n');
      console.log('  · exemples écrits');
    }
  } catch (e) { dit(false, 'N1 le fond a planté : ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }

  // ── N4 (30 déc., revue) : LE PRIX ÉCRIT COMME DANS LE PAYS, et l'aperçu du panneau = l'offre réelle ──
  try {
    const Fd = faireFond({ src: argSrc, lignes: { vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: {} } } } } }, connecte: UID });
    const c = Fd.ctx, OK = { fr: '60,80 €', en: '€60.80', es: '60,80 €', it: '60,80 €', de: '60,80 €', nl: '€ 60,80', pt: '60,80 €', pl: '60,80 €' };
    const lus = Object.keys(OK).map((lg) => [lg, typeof c.fnPrix === 'function' ? c.fnPrix(60.8, lg) : '', c.prixTexteFavori(60.8, lg), new Intl.NumberFormat({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', nl: 'nl-NL', pt: 'pt-PT', pl: 'pl-PL' }[lg], { style: 'currency', currency: 'EUR' }).format(60.8).replace(/[\u00a0\u202f]/g, ' ')]);
    dit(lus.every(([lg, a, b, i]) => a === OK[lg] && b === OK[lg] && i === OK[lg]), 'N4 le prix comme dans le pays (Intl) : en « €60.80 », nl « € 60,80 », fr/de/es/it/pt/pl « 60,80 € » — modèles et envoi', JSON.stringify(lus));
    dit(c.prixTexteFavori(60.8) === '60,80 €' && c.prixTexteFavori(61) === '61 €' && (typeof c.fnPrix === 'function' && c.fnPrix(61, 'en') === '€61' && c.fnPrix(61, 'fr') === '61 €'), 'N4 sans langue : l’écriture d’avant (« 60,80 € », « 61 € ») ; un montant rond sans centimes', [c.prixTexteFavori(61), c.fnPrix && c.fnPrix(61, 'en')]);
    // l'envoi réel : un acheteur irlandais reçoit « €60.80 », un allemand « 60,80 € » ; SON modèle garde « 60,80 € »
    const D = (c.FAVORI_ECRITS && c.FAVORI_ECRITS.vousOffre ? c.FAVORI_ECRITS.vousOffre.find((t) => /\{prix_offre\}/.test(t)) : '') || 'Bonjour {pseudo}, je vous envoie une offre à {prix_offre} pour « {article} ». Je reste disponible.';
    const env = async (pays, version) => { const v = (await c.fnVersionNaturelle({ uid: UID, version, offre: true, titre: 'Nike Dunk Low Panda 42', pays, acc: { domain: 'www.vinted.fr' }, reglage: null })) || version; const t = String(v.texte).replace(/\{prix_offre\}/g, c.prixTexteFavori(60.8)); return c.personnaliserMessageFavori(t, 'liam', () => 0, { article: 'Nike Dunk Low Panda 42', prix: 60.8, langue: typeof c.fnLangueVersion === 'function' ? c.fnLangueVersion(v) : '' }); };
    const ie = await env('IE', { texte: D, modele: D, cle: 'x' }), de = await env('DE', { texte: D, modele: D, cle: 'x' }), sien = await env('IE', { texte: 'Hi {pseudo}, {prix} for you', modele: 'Hi {pseudo}, {prix} for you', cle: 'm1' });
    dit(ie.includes('€60.80') && de.includes('60,80 €') && sien === 'Hi liam, 60,80 € for you', 'N4 à l’envoi : Irlande « €60.80 », Allemagne « 60,80 € » ; SON modèle inchangé (« 60,80 € »)', JSON.stringify({ ie, de, sien }));
    // l'aperçu du panneau (`mesMessagesCarte · lire`) : le message tel qu'il part sur SON favori (64 €, son offre −5 % ⇒ 60,80 €)
    const L = await c.mesMessagesCarte({ quoi: 'lire', exemple: { pseudo: 'lea', titre: 'New Balance 9060 x Joe Freshgoods Taille 40', itemId: '5550001', prix: 64, reglageOffre: { mode: 'pct', valeur: 5 } } }, { tab: { id: 1, url: 'https://www.vinted.fr/' } });
    const ap = (L && L.apercus) || [], avec = ap.filter((a) => a.offre), sans = ap.filter((a) => !a.offre);
    dit(!!L && L.ok && L.offre && L.offre.montant === 60.8 && L.offre.texte === '60,80 €' && ap.length >= 9 && avec.length >= 6 && avec.every((a) => a.rendu && a.rendu.includes('60,80 €')) && sans.every((a) => !/€/.test(a.rendu)) && ap.every((a) => !/[{}]|\[prix/.test(a.rendu) && a.rendu.includes('lea')),
      'N4 l’aperçu du panneau : l’offre réelle (64 € − 5 % = 60,80 €), son pseudo, aucune variable ; 9 exemples ou plus (« Voir d’autres exemples »)', JSON.stringify(L && { offre: L.offre, ap: ap.slice(0, 3) }).slice(0, 600));
    const L2 = await c.mesMessagesCarte({ quoi: 'lire', exemple: { pseudo: 'lea', titre: 'Nike Dunk', prix: null, reglageOffre: { mode: 'pct', valeur: 5 } } }, { tab: { id: 1, url: 'https://www.vinted.fr/' } });
    dit(!!L2 && L2.ok && L2.offre === null && (L2.apercus || []).every((a) => !a.offre && !/€|\[prix/.test(a.rendu)), 'N4 prix pas lu ⇒ aucun montant inventé (seulement des exemples sans offre)', JSON.stringify(L2 && L2.apercus && L2.apercus.slice(0, 2)));
  } catch (e) { dit(false, 'N4 le fond a planté : ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }

  // ── N3 : l'IA, ESSAI et AUTOMATIQUE ──
  const msgA = (t, dt = 60) => ({ entity_type: 'message', created_at_ts: Math.floor(T / 1000) - dt, entity: { user_id: 999, body: t } });
  const lignes = (sect, convs, mm) => {
    const L = { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] }, vinted_annonce_numeros: { '7001': { min: '45' } } }, vinted_listing_dates: {},
      ['harvest_' + UID + '_listings']: { capturedAt: new Date(T - 3600000).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }] } },
      ['harvest_' + UID + '_inbox']: { payload: { conversations: Object.keys(convs).map((k) => ({ id: Number(k) })) } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: Object.assign({ repondreAcheteurs: sect }, mm ? { mesMessages: mm } : {}) } } } } };
    for (const [k, x] of Object.entries(convs)) L['harvest_' + UID + '_conv_' + k] = { capturedAt: new Date(T).toISOString(), payload: { conversation: { id: Number(k), opposite_user: { id: 999, login: x.login || 'lea_33' }, transaction: { id: x.tx || 55, item_id: 7001 }, messages: x.msgs } } };
    return L;
  };
  const monter = (sect, convs, mm) => {
    const Fd = faireFond({ src: argSrc, lignes: lignes(sect, convs, mm), connecte: UID });
    const gestes = [], c = Fd.ctx;
    c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => 0; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false;
    c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => null; c.gardePrixEcriture = async () => ({ ok: true, ticket: 't' });
    c.interfaceVinted = async (acc, g, dd) => { gestes.push({ g, conv: dd.conv, texte: dd.texte }); return { ok: true, status: 200, vu: true }; };
    c.compterLecture = async () => ({ ok: true });
    c.vintedPage = async (acc, meth, chemin) => { const k = String(chemin).match(/conversations\/(\d+)/); const L = k && Fd.lignes ? Fd.lignes['harvest_' + UID + '_conv_' + k[1]] : null; return L ? { ok: true, status: 200, json: { conversation: L.payload.conversation } } : { ok: false, status: 404 }; };
    return { Fd, gestes };
  };
  const tick = async (m, n = 1) => { for (let i = 0; i < n; i++) await m.Fd.ctx.raTick(UID); };
  const J = async (m) => (await m.Fd.ctx.raJournal(UID)) || [];
  const essai = { actif: true, essai: true, allumeAt: 1, tours: 4 }, auto = { actif: true, essai: false, allumeAt: 1, valideAt: 2, tours: 4 };
  try {
    const m = monter(essai, { 88101: { login: 'nina', msgs: [msgA('Bonjour, toujours dispo ?')] }, 88102: { login: 'camille.b', tx: 56, msgs: [msgA('Bonjour !')] } });
    await tick(m, 4);
    const j = await J(m), b = j.find((e) => String(e.conv) === '88101'), s = j.filter((e) => String(e.conv) === '88102');
    dit(m.gestes.length === 0, 'N3 ESSAI : AUCUN envoi (4 passages)', JSON.stringify(m.gestes));
    dit(!!b && b.etat === 'essai' && !!b.texte && b.question === 'Bonjour, toujours dispo ?', 'N3 ESSAI : la vraie question a SON brouillon (question + réponse proposée)', JSON.stringify(b));
    dit(!s.some((e) => e.etat === 'essai'), 'N3 ESSAI : « Bonjour ! » n’a pas de brouillon', JSON.stringify(s));
    // SON « Envoyer » (le geste du panneau, raCarte → brouillon) ⇒ il part, une fois, par le moteur.
    if (b && typeof m.Fd.ctx.raNoter === 'function') {
      await m.Fd.ctx.raNoter(UID, { id: b.id, etat: 'prevu', essai: false, approuve: 'tel', texte: b.texte, du: Date.now() }, 'essai');
      await tick(m, 3);
      dit(m.gestes.filter((g) => g.g === 'message').length === 1 && m.gestes[0].texte === b.texte, 'N3 ESSAI : SON « Envoyer » ⇒ ce brouillon part, une fois, tel quel', JSON.stringify(m.gestes));
    } else dit(false, 'N3 ESSAI : pas de brouillon à envoyer');
    dit(/quoi === 'brouillon'/.test(BG) && /quoi === 'mode'/.test(BG), 'N3 le panneau a ses gestes : « Envoyer / Modifier / Ne pas répondre » et le mode');
    // AUTOMATIQUE : la vraie question part, le merci non.
    const m2 = monter(auto, { 88201: { login: 'tom', msgs: [msgA('Toujours disponible ?')] }, 88202: { login: 'eva', tx: 57, msgs: [msgA('Merci beaucoup !')] } }, { signature: 'Julien' });
    await tick(m2, 4);
    const mg = m2.gestes.filter((g) => g.g === 'message');
    dit(mg.length === 1 && String(mg[0].conv) === '88201', 'N3 AUTOMATIQUE : la vraie question part seule, jamais le merci', JSON.stringify(m2.gestes));
    dit(mg.length === 1 && /\nJulien$/.test(mg[0].texte), 'N3 « Mes messages » : SA signature au bout de la réponse', mg[0] && mg[0].texte);
    // « Jamais » : un mot de sa liste dans la réponse ⇒ rien ne part, la conversation est à lui.
    const m3 = monter(auto, { 88301: { login: 'zoe', msgs: [msgA('Toujours disponible ?')] } }, { ia: { jamais: 'dispo, vente, oui' } });
    await tick(m3, 4);
    const e3 = (await J(m3)).find((e) => String(e.conv) === '88301');
    dit(m3.gestes.length === 0 && e3 && e3.etat === 'au_vendeur' && e3.raison === 'mm_jamais', 'N3 « Mes messages » : un mot de « jamais » ⇒ rien ne part, à lui', JSON.stringify({ g: m3.gestes, e3 }));
    // Allumer la PREMIÈRE fois = l'ESSAI.
    dit(/dejaValide \? R0\.essai === true : true/.test(BG), 'N3 allumer la première fois = l’ESSAI (déjà validé ⇒ son mode d’avant)');
  } catch (e) { dit(false, 'N3 le fond a planté : ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-mes-messages : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
