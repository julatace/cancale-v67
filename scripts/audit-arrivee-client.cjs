// Audit « ARRIVÉE D'UN CLIENT » (24 déc., lot arrivee-client — validé par Julien) : exécute le VRAI code (aucun envoi réel,
// aucune base ; des faux pour les lectures et l'envoi) :
//   A1 (66) la bienvenue suit le site choisi : Vinted ⇒ l'extension + 3 astuces ; eBay (ouvert) ⇒ relier eBay ; les deux ⇒ les
//      deux ; eBay fermé aux clients ⇒ Vinted ; « pas su » ne vaut jamais « à faire » ; une seule part (clé `bvn-j0:`) ;
//   A2 (78) « {site} est ouvert » : rien tant que le site est fermé ; UN e-mail le jour où il s'ouvre, à qui l'a demandé ; jamais deux ;
//   A3 (97) la lettre : OPT-IN (rien sans `lettre: true`), du 1er au 7 du mois, les nouveautés du mois passé dans SA langue,
//      lien « ne plus recevoir » vers `mode=lettre` + List-Unsubscribe en un clic ; une fois par mois ;
//   A4 l'inscription est RELUE au moment d'envoyer (désinscrit entre-temps ⇒ rien) ;
//   A5 l'accroche de la limite par personne : `deps.lissage` qui dit « plus tard » ⇒ rien ne part, la clé reste libre ;
//   A6 la ligne de choix : demande illisible ⇒ rien d'écrit ; jeton signé, falsifié ⇒ refusé ; « un clic » coupe tout ;
//   A7 (64) les navigateurs intégrés (TikTok, Instagram, Facebook, Messenger) repérés, Safari/Chrome, geste par app et système ;
//   A8 (54) « première lecture finie » : seulement une lecture COMPLÈTE, une fois, compte nouveau, jamais au propriétaire ;
//   A9 (77) la photo d'une vente captée : celle de LA commande, adresse Vinted seulement, preuve `meme-commande` acceptée.
// `AUDIT_RACINE=<arbre>` : lancer sur un autre arbre (le code d'avant doit rendre du rouge).
const path = require('path');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333', P = '99999999-9999-4999-8999-999999999999';
const J = 864e5, T0 = Date.parse('2027-01-03T06:00:00Z');
const imp = async (rel) => { try { return await import('file://' + path.join(RACINE, rel) + '?v=' + Math.random()); } catch (e) { return { __erreur: String(e && e.message || e) }; } };

function fauxDeps({ langues = {}, registre = new Map(), envoyes = [], lettre = {}, lissage } = {}) {
  return {
    cfg: { pret: true, modeTest: false, port: 465, manque: [] }, service: 'cle-de-service-de-banc', registre, envoyes,
    adresse: async (o) => ({ etat: 'ok', email: `${o.slice(0, 4)}@exemple.test`, langue: langues[o] || 'fr' }),
    lireChoix: async () => ({ desinscrit: false }),
    lireLettre: async (o) => (o in lettre ? lettre[o] : {}),
    lireEnvois: async (o) => Object.fromEntries([...registre].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.split('|')[1], v])),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; const x = registre.get(k); if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { const k = `${o}|${cle}`; if (issue === 'refuse') registre.delete(k); else registre.set(k, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    // (24 déc., train app 7) Depuis mails-lissage, un e-mail NON VITAL (tous ceux-ci) entre dans la FILE (api/_lib/mails-file.js)
    // qui l'envoie au passage `groupe` sous la règle par personne (1/jour, 3/semaine, regroupés) — c'est elle, la « limite par
    // personne » dont parlait l'accroche `deps.lissage`. Le banc simule la file qui le sert tout de suite, avec les mêmes en-têtes
    // (passageFile : List-Unsubscribe + -Post) et le registre réservé sous la même clé (« jamais deux fois »).
    enfiler: async (o, item) => {
      const k = `${o}|${item.cle}`; if (registre.has(k)) return 'déjà en file';
      if (!/^https:\/\//.test(String(item.desinscription || ''))) return 'sans désinscription';
      registre.set(k, { issue: 'envoye' });
      envoyes.push({ a: `${o.slice(0, 4)}@exemple.test`, sujet: item.sujet, texte: item.texte, html: item.html, file: true,
        entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${item.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
      return 'en file';
    },
    ...(lissage ? { lissage } : {}),
  };
}
const pour = (d, o) => d.envoyes.filter((m) => m.a.startsWith(o.slice(0, 4)));

(async () => {
  const BV = await imp('api/_lib/bienvenue-mails.js');
  const AR = await imp('api/_lib/arrivee-mails.js');
  const LC = await imp('api/_lib/lettre-choix.js');
  const NI = await imp('src/navigateurIntegre.js');
  const PL = await imp('src/premiereLecture.js');
  const PC = await imp('api/_lib/push-capte.js');
  const NB = await imp('api/_lib/notif-belle.js');
  for (const [n, m] of Object.entries({ BV, AR, LC, NI, PL, PC, NB })) if (m.__erreur) dit(false, `module ${n} présent`, m.__erreur.slice(0, 120));

  // ── A1 ──
  const passeB = async ({ comptes, ext = {}, ebay = {}, sites = {}, ouvertes = ['vinted'], deps = fauxDeps() }) => {
    await BV.passageBienvenue({ maintenant: T0, deps, env: {}, proprio: new Set([P]), ouvertes,
      crees: async () => comptes.map((id) => ({ id, creeLe: new Date(T0).toISOString() })),
      extension: async (o) => (o in ext ? ext[o] : null), ebay: async (o) => (o in ebay ? ebay[o] : null),
      choisis: async (o) => (o in sites ? sites[o] : null), abonnement: async () => null, essais: async () => [] });
    return deps;
  };
  let d = await passeB({ comptes: [A, B, C], ext: { [A]: false, [B]: false, [C]: false }, ebay: { [B]: false, [C]: false }, sites: { [A]: ['vinted'], [B]: ['ebay'], [C]: ['vinted', 'ebay'] }, ouvertes: ['vinted', 'ebay'] });
  const mA = pour(d, A)[0] || {}, mB = pour(d, B)[0] || {}, mC = pour(d, C)[0] || {};
  dit(/extension/i.test(mA.sujet || '') && /vinted\.fr/.test(mA.texte || '') && (mA.texte || '').split('\n').filter((l) => l.startsWith('· ')).length === 3, 'A1 Vinted : l’extension et 3 astuces (connecter, onglet vinted.fr, premiers gestes)', mA.sujet);
  dit(/eBay/.test(mB.sujet || '') && /tab=ebay/.test(mB.html || '') && !/vinted\.fr/.test(mB.texte || ''), 'A1 eBay : relier eBay, le bouton mène à eBay', mB.sujet);
  dit(/Vinted/.test(mC.sujet || '') && /eBay/.test(mC.sujet || ''), 'A1 les deux : Vinted et eBay dans le même e-mail', mC.sujet);
  d = await passeB({ comptes: [B], ext: { [B]: false }, ebay: { [B]: false }, sites: { [B]: ['ebay'] }, ouvertes: ['vinted'] });
  dit(/extension/i.test((pour(d, B)[0] || {}).sujet || ''), 'A1 eBay fermé aux clients : la bienvenue Vinted, jamais « reliez eBay »');
  d = await passeB({ comptes: [A, B], ext: { [A]: null, [B]: true }, ebay: { [B]: null }, sites: { [B]: ['ebay'] }, ouvertes: ['vinted', 'ebay'] });
  dit(d.envoyes.length === 0, '« pas su » (extension, eBay) ne vaut jamais « à faire » : rien', String(d.envoyes.length));
  d = await passeB({ comptes: [C], ext: { [C]: false }, ebay: { [C]: false }, sites: { [C]: ['vinted', 'ebay'] }, ouvertes: ['vinted', 'ebay'] });
  await passeB({ comptes: [C], ext: { [C]: false }, ebay: { [C]: false }, sites: { [C]: ['vinted'] }, ouvertes: ['vinted', 'ebay'], deps: d });
  dit(pour(d, C).length === 1 && [...d.registre.keys()].some((k) => k.endsWith('|bvn-j0:' + C)), 'A1 une seule bienvenue J+0 (clé commune `bvn-j0:`)');

  // ── A2 ──
  const lignesDe = (m) => async () => Object.entries(m).map(([owner, data]) => ({ owner, data }));
  const passeN = async ({ choix, ouvertes = ['vinted'], maintenant = T0, deps }) => { deps = deps || fauxDeps({ lettre: choix }); await AR.passageNouvelles({ maintenant, deps, env: {}, proprio: new Set([P]), lignes: lignesDe(choix), ouvertes }); return deps; };
  const att = { attente: { leboncoin: '2026-12-24T10:00:00Z' } };
  d = await passeN({ choix: { [A]: att, [B]: {} } });
  dit(d.envoyes.length === 0, 'A2 Leboncoin encore fermé : aucun e-mail');
  d = await passeN({ choix: { [A]: att, [B]: {}, [P]: att }, ouvertes: ['vinted', 'leboncoin'] });
  dit(pour(d, A).length === 1 && /Leboncoin/.test(pour(d, A)[0].sujet) && pour(d, B).length === 0 && pour(d, P).length === 0, 'A2 le jour où il s’ouvre : un e-mail à qui l’a demandé (jamais au propriétaire)', JSON.stringify(d.envoyes.map((m) => m.sujet)));
  await passeN({ choix: { [A]: att }, ouvertes: ['vinted', 'leboncoin'], maintenant: T0 + J, deps: d });
  dit(pour(d, A).length === 1, 'A2 jamais deux fois');

  // ── A3 ──
  d = await passeN({ choix: { [A]: { lettre: false }, [B]: { lettre: true }, [C]: { lettre: true } }, deps: fauxDeps({ lettre: { [A]: { lettre: false }, [B]: { lettre: true }, [C]: { lettre: true } }, langues: { [C]: 'de' } }) });
  const lB = pour(d, B)[0] || {}, lC = pour(d, C)[0] || {};
  dit(pour(d, A).length === 0 && !!lB.sujet, 'A3 opt-in : rien sans « lettre: true », envoyée à qui l’a allumée');
  dit(/décembre 2026/.test(lB.sujet || '') && (lB.texte || '').split('\n').filter((l) => l.startsWith('· ')).length >= 2, 'A3 le mois PASSÉ, une liste de nouveautés', lB.sujet);
  dit(/Dezember/.test(lC.sujet || '') && !/ Le | la | les /.test((lC.texte || '').split('\n').filter((l) => l.startsWith('· ')).join(' ')), 'A3 dans SA langue (allemand), jamais du français dedans', lC.sujet);
  const lu = (lB.entetes || {})['List-Unsubscribe'] || '';
  dit(/mode=lettre&d=/.test(lu) && (lB.entetes || {})['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click' && /mode=lettre&(amp;)?d=/.test(lB.html || ''), 'A3 désinscription en un clic (lien mode=lettre + List-Unsubscribe-Post)', lu);
  await passeN({ choix: { [B]: { lettre: true } }, maintenant: T0 + 2 * J, deps: d });
  dit(pour(d, B).length === 1, 'A3 une fois par mois');
  const d10 = await passeN({ choix: { [B]: { lettre: true } }, maintenant: Date.parse('2027-01-10T06:00:00Z') });
  dit(d10.envoyes.length === 0, 'A3 hors du 1er au 7 : rien');

  if (!AR.__erreur) {
    dit(AR.lignesLettre('2026-12', 'de', [{ id: 'x-fr-seul', date: '2026-12-02', titre: 'Titre seulement en français', phrase: 'Phrase', pour: 'tous' }], {}).length === 0
      && AR.lignesLettre('2026-12', 'fr', [{ id: 'x-fr-seul', date: '2026-12-02', titre: 'Titre seulement en français', phrase: 'Phrase', pour: 'tous' }], {}).length === 1, 'A3 une nouveauté sans traduction n’entre pas dans la lettre allemande (jamais du français ailleurs)');
    dit(!AR.aEnvoyer({ owner: B, choix: { lettre: false }, maintenant: T0 }).some((e) => e.type === 'lettre-mois') && AR.aEnvoyer({ owner: B, choix: { lettre: true }, maintenant: T0 }).some((e) => e.type === 'lettre-mois'), 'A3 la règle elle-même : pas de lettre sans « lettre: true »');
  }
  if (BV.varianteBienvenue) dit(BV.varianteBienvenue({ sites: ['vinted'], extension: null }) === null && BV.varianteBienvenue({ sites: ['ebay'], extension: false, ebay: null, ouvertes: ['vinted', 'ebay'] }) === null, 'A1 la règle elle-même : « pas su » ⇒ aucune variante');
  // ── A4 ──
  d = fauxDeps({ lettre: { [B]: { lettre: false } } });
  await AR.passageNouvelles({ maintenant: T0, deps: d, env: {}, proprio: new Set([P]), lignes: lignesDe({ [B]: { lettre: true } }) });
  dit(d.envoyes.length === 0, 'A4 désinscrit entre la liste et l’envoi : rien ne part (relu au moment d’envoyer)');

  // ── A5 ──
  d = fauxDeps({ lettre: { [B]: { lettre: true } }, lissage: async () => 'plus tard' });
  await AR.passageNouvelles({ maintenant: T0, deps: d, env: {}, proprio: new Set([P]), lignes: lignesDe({ [B]: { lettre: true } }) });
  dit(d.envoyes.length === 0 && d.registre.size === 0, 'A5 la limite par personne (deps.lissage) dit « plus tard » : rien ne part, la clé reste libre');
  d = fauxDeps({ lettre: { [B]: { lettre: true } }, lissage: async () => true });
  await AR.passageNouvelles({ maintenant: T0, deps: d, env: {}, proprio: new Set([P]), lignes: lignesDe({ [B]: { lettre: true } }) });
  dit(d.envoyes.length === 1, 'A5 elle dit « oui » : l’e-mail part');

  // ── A6 ──
  if (!LC.__erreur) {
    dit(LC.appliquerDemande({}, { lettre: 'oui' }) === null && LC.appliquerDemande({}, { attente: { ebay: true } }) === null && LC.appliquerDemande({}, null) === null, 'A6 demande illisible : rien d’écrit');
    const n = LC.appliquerDemande({ lettre: true }, { attente: { vestiaire: true } }, T0);
    dit(n && n.lettre === true && !!n.attente.vestiaire, 'A6 la demande fusionne la ligne lue (la lettre reste allumée)');
    const j = LC.jetonLettre(A, 'k');
    dit(LC.lireJetonLettre(j, 'k') === A && LC.lireJetonLettre(j.slice(0, -1) + (j.endsWith('A') ? 'B' : 'A'), 'k') === null && LC.lireJetonLettre(j, 'autre') === null, 'A6 jeton signé ; falsifié ou autre clé ⇒ refusé');
    const t = LC.toutCoupe(T0);
    dit(t.lettre === false && Object.keys(t.attente).length === 0, 'A6 « un clic » coupe la lettre et les attentes');
    // (24 déc., revue sécurité) Le passage du matin ne lit JAMAIS `data` entier de lignes que le client écrit lui-même (RLS) :
    // des scalaires projetés seulement (une ligne gonflée ne pèse plus sur l'égress ni la mémoire du cron).
    const urls = [];
    const faux = async (u) => { urls.push(String(u)); return { ok: true, json: async () => [{ owner: A, lettre: 'true', lb: '2026-12-20T10:00:00.000Z', vc: null }] }; };
    const lu = await LC.listerLignesLettre({ fetcher: faux, service: 'k' });
    const sel = urls[0] ? new URL(urls[0]).searchParams.get('select') || '' : '';
    dit(!!sel && !sel.split(',').some((x) => /(^|:)data$/.test(x.trim())) && /data->>lettre/.test(sel), 'A6 le passage du matin projette des scalaires (jamais select=data)', sel);
    const c0 = lu && lu[0] ? LC.lireChoixLettre(lu[0].data) : null;
    dit(!!c0 && c0.lettre === true && !!c0.attente.leboncoin && !c0.attente.vestiaire && lu[0].owner === A, 'A6 la ligne projetée se relit comme avant (lettre, attentes)', JSON.stringify(lu));
  }

  // ── A7 ──
  if (!NI.__erreur) {
    const UA = {
      tiktokIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_32.5.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/fr Region/FR',
      tiktokAnd: 'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 trill_320500 JsSdk/1.0 BytedanceWebview/d8a21c6',
      instaIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 312.0.0.32.112 (iPhone15,2; iOS 17_1; fr_FR)',
      instaAnd: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 Instagram 312.0.0.34.111 Android',
      fbIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/442.0.0;FBBV/1;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/17.1;FBSS/3;FBCR/;FBID/phone;FBLC/fr_FR;FBOP/5]',
      msgAnd: 'Mozilla/5.0 (Linux; Android 13; SM-A536B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/440.0.0;]',
      safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
      chrome: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
    };
    const att7 = { tiktokIos: 'tiktok', tiktokAnd: 'tiktok', instaIos: 'instagram', instaAnd: 'instagram', fbIos: 'facebook', msgAnd: 'messenger', safari: null, chrome: null };
    dit(Object.entries(att7).every(([k, v]) => NI.navigateurIntegre(UA[k]) === v), 'A7 TikTok, Instagram, Facebook, Messenger repérés ; Safari et Chrome laissés tranquilles', JSON.stringify(Object.fromEntries(Object.keys(att7).map((k) => [k, NI.navigateurIntegre(UA[k])]))));
    const ci = NI.conseilNavigateur(UA.instaIos, 'https://vrm.center/?p=X'), ca = NI.conseilNavigateur(UA.instaAnd, 'https://vrm.center/?p=X');
    dit(ci.navigateur === 'Safari' && ci.geste === 'nav.integre.geste.instagram.ios' && !ci.intentChrome, 'A7 iPhone : « Ouvre dans Safari », le geste d’Instagram sur iOS, aucun lien intent');
    dit(ca.navigateur === 'Chrome' && /^intent:\/\/vrm\.center\/\?p=X#Intent;scheme=https;package=com\.android\.chrome;end$/.test(ca.intentChrome || ''), 'A7 Android : « Ouvre dans Chrome » + lien intent vers la même adresse', ca.intentChrome);
    const FR = (await imp('src/i18n/langues/fr-accueil.js')).default || {};
    const cles = ['tiktok', 'instagram', 'facebook', 'messenger'].flatMap((a) => ['ios', 'android'].map((s) => `nav.integre.geste.${a}.${s}`));
    dit(cles.every((k) => typeof FR[k] === 'string' && FR[k].length > 10), 'A7 un geste écrit pour chaque app et chaque système');
  }

  // ── A8 ──
  if (!PL.__erreur) {
    const base = { complete: true, dite: null, proprietaire: false, inscritLe: new Date(T0 - 2 * J).toISOString(), maintenant: T0 };
    dit(PL.premiereLectureADire(base) === true, 'A8 lecture complète, compte nouveau, jamais dite : on la dit');
    dit(!PL.premiereLectureADire({ ...base, complete: null }) && !PL.premiereLectureADire({ ...base, complete: false }), 'A8 partielle ou pas sue : rien');
    dit(!PL.premiereLectureADire({ ...base, dite: { at: 'x' } }) && !PL.premiereLectureADire({ ...base, proprietaire: true }) && !PL.premiereLectureADire({ ...base, proprietaire: null }) && !PL.premiereLectureADire({ ...base, inscritLe: new Date(T0 - 40 * J).toISOString() }) && !PL.premiereLectureADire({ ...base, pret: false }), 'A8 déjà dite, propriétaire, pas su, compte ancien, nuage pas prêt : rien');
    dit(PL.lectureCompleteDe({ complets: { 1: true } }) === true && PL.lectureCompleteDe({ complets: {} }) === false && PL.lectureCompleteDe({ items: [1] }) === null, 'A8 la preuve est `complets[uid]` (jamais « des annonces sont là »)');
    const iles = []; const notifs = [];
    const v = PL.direPremiereLecture({ montrerIle: (x) => iles.push(x), textes: { t0: 'a', t1: 'b', titre: 'c', corps: 'd' }, doc: { visibilityState: 'hidden' }, nav: { serviceWorker: { ready: Promise.resolve({ showNotification: (t) => notifs.push(t) }) } }, Notif: { permission: 'granted' } });
    await new Promise((r) => setTimeout(r, 5));
    const v2 = PL.direPremiereLecture({ montrerIle: () => {}, textes: { t0: 'a', t1: 'b' }, doc: { visibilityState: 'hidden' }, nav: { serviceWorker: { ready: Promise.resolve({ showNotification: (t) => notifs.push(t) }) } }, Notif: { permission: 'default' } });
    await new Promise((r) => setTimeout(r, 5));
    dit(iles.length === 1 && notifs.length === 1 && v.notif === true && v2.notif === false, 'A8 île toujours ; notification du système seulement si PERMISE (jamais demandée ici)');
  }

  // ── A9 ──
  const o = { transaction_id: '9', photo: { url: 'https://images1.vinted.net/t/01_abc/f800/1.jpeg?s=x', thumbnails: [{ type: 'thumb310x430', url: 'https://images1.vinted.net/t/01_abc/310x430/1.jpeg?s=x' }] } };
  const u = PC.photoCommandeVinted ? PC.photoCommandeVinted(o) : null;
  dit(!!u && /310x430/.test(u) && (PC.photoCommandeVinted ? PC.photoCommandeVinted({ photo: { url: 'https://pirate.example/x.jpg' } }) : 1) === null, 'A9 la photo de LA commande, adresse Vinted seulement', String(u));
  dit(NB.imageSure({ url: u, preuve: 'meme-commande' }) === u && NB.imageSure({ url: u, preuve: 'titre' }) === null, 'A9 preuve « même commande » acceptée ; sans preuve, aucune photo');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { dit(false, 'le banc a pu aller au bout', String(e && e.message || e).slice(0, 160)); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); });
