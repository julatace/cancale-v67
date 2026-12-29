#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  FAVORIS : LA PAGE DE LA DEMANDE (3 déc., ext. 5.521.0)
//
//  Julien (3 déc., 21:17) : « Page Vinted pas reconnue — rien n'est parti » ; « c'est juste prendre la souris et le clavier et
//  envoyer un message et une offre ». MESURÉ dans sa base (lecture seule, formes seulement) : dernier favori parti le 1er déc.
//  09:00 UTC (avant la 5.476, qui a retiré le chemin par requêtes) ; depuis le 2 déc., 100 % finis « élément introuvable ·
//  conversation-pas-ouverte(-item-want-it) ». L'adresse native du favori (`/items/{article}/want_it/new?offering_id={personne}`)
//  reste sur la page de la DEMANDE, un composeur : Vinted ne crée la conversation qu'au premier message envoyé.
//
//  A. Le VRAI background.js (scripts/_fond-vm.cjs) devant la fausse page (`messagerie:'demande'`) :
//   A1  avec offre : le message TAPÉ dans le composeur, « Envoyer » (la PAGE crée la conversation), puis l'offre dans la
//       conversation créée ⇒ ENVOYÉ ; tout vient de la page (rien de VRM vers Vinted) ;
//   A2  sans offre : le message seul ⇒ envoyé ;
//   A3  la page de la demande d'une AUTRE personne ⇒ rien d'écrit ;
//   A4  le message pas vu à l'écran ⇒ « à vérifier », aucune offre ;
//   A5  plancher au-dessus du prix ⇒ rien d'écrit.
//  Correctifs du 4 déc. (ext. 5.523.0), sur le même vrai fond :
//   A4  (refait) le message pas vu, la conversation créée connue ⇒ l’offre annoncée suit, « à vérifier », `envoi` noté ;
//   A6  (5.534, décision du 4 déc.) sur la page de la demande, le message part AVANT l’offre : seule une version qui n’annonce
//       PAS l’offre peut partir (la 5.523 remplissait {prix_offre} ici ; ces versions-là partent dans une conversation) ;
//   A9  toutes SES versions annoncent l’offre ⇒ un texte par défaut SANS offre (src/favorisDefauts.js, sa graine) part, puis
//       l’offre ; dit une fois au journal (coordination, 4 déc. : « Julien ne doit rien avoir à régler ») ;
//   A10 la même chose avec SES textes par défaut rangés (ils annoncent tous l’offre).
//   A7  le message parti, l’offre ne suit pas (refus 422, transaction introuvable) ⇒ `offre_apres_message`, jamais
//       « le message n’a PAS été envoyé », jamais relu comme « envoyé » ;
//   A8  sans offre, le message pas vu ⇒ `faits[nid].envoi` écrit : la relecture « à vérifier » le reprend.
//  B. Les VRAIS scripts de la page (inject.js, vrm-formulaire.js) dans Chromium, sur une page de demande au format d'aujourd'hui :
//   B1  `favoriOuvrir` direct ⇒ « conversation pas ouverte », `demande` reconnue (article + personne de l'adresse) ;
//   B2  `messageDemande` : tapé (rien n'envoyé), puis « Envoyer » ⇒ la page crée la conversation : uuid, ancien n°, transaction ;
//   B3  `offre` dans la conversation créée ⇒ l'offre faite et VUE — message + offre de bout en bout ;
//   B4  une autre personne dans l'adresse ⇒ `identite`, rien tapé.
//   B5  (5.523, Julien 4 déc. : « des fois ça marche, des fois ça marche pas ») le favori ouvre une CONVERSATION (`/inbox/{uuid}`,
//       l'ancien n° relu par la page) ⇒ rendue telle quelle (la 5.501–5.521 rendait « conversation pas ouverte » : « Page Vinted
//       pas reconnue »), puis un 2ᵉ favori sur la même page (deux uuid vus : plus de piste possible) ⇒ rendu lui aussi.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (le code d'avant : rouge) ; `--prouve` joue chaque mutation.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // Le fond ne prend plus la page de la demande.
  'sans-demande': [`${EXT}/background.js`, "creation.demande===true&&!repriseMoitie){", "false&&creation.demande===true&&!repriseMoitie){"],
  // La personne de l'adresse n'est plus vérifiée par le fond.
  'fond-sans-personne': [`${EXT}/background.js`, "if(!pD||pD.itemId!==body.itemId||destinataireLienFavori(pD)!==body.recipientId)", "if(!pD||pD.itemId!==body.itemId)"],
  // La page ne reconnaît plus le composeur de la demande.
  'page-sans-composeur': [`${EXT}/vrm-formulaire.js`, "const demande = surDemande(itemId, receiverId) && !!composeur().el;", "const demande = false;"],
  // La page ne vérifie plus la personne de l'adresse.
  'page-sans-personne': [`${EXT}/vrm-formulaire.js`, "return /^[1-9]\\d{0,19}$/.test(v) && v === String(receiverId) && v !== String(itemId);", "return /^[1-9]\\d{0,19}$/.test(v);"],
  // « Envoyer » n'est plus touché.
  'page-sans-envoyer': [`${EXT}/vrm-formulaire.js`, "      const att = reponseDe('POST', RE_CREE, 30000, d && d.cle);\n      clic(w.el);", "      const att = reponseDe('POST', RE_CREE, 30000, d && d.cle);"],
  // L'offre n'est plus faite après le message.
  'sans-offre': [`${EXT}/background.js`, "  const o = await interfaceVinted(acc, 'offre', { conv, route, tx, prix: Number(op.prix), garde: gp.ticket, favori: true });", "  const o = { ok: true, vu: true, status: 200, json: { code: 0 } };"],
  // 5.534 — A6/A9 (décision du 4 déc.) : un texte qui ANNONCE l'offre peut de nouveau partir avant elle sur la page de la demande.
  //    (Remplace la mutation « choix-sans-offre » de la 5.523 : sur cette page, un texte avec {prix_offre} ne part plus du tout.)
  // 5.534 — A9/A10 : plus de repli sur une version par défaut sans offre (rien ne partirait).
  'sans-defaut-sans-offre': [`${EXT}/background.js`, "  if (!owner) return null;\n  const l = GARDES_APP.defautsFavorisSansOffre(", "  return null;\n  const l = GARDES_APP.defautsFavorisSansOffre("],
  'demande-annonce-permise': [`${EXT}/background.js`, "|| (x.sansAnnonceOffre === true && annonceOffreFavori(m)), derniere });", ", derniere });"],
  // 5.523 — A7 : l'offre qui ne suit pas redit « le message n'a PAS été envoyé ».
  'raison-ancienne': [`${EXT}/background.js`, "const sansOffre = (st) => rep('incertain', st || 0, 'offre_apres_message');", "const sansOffre = (st) => rep('incertain', st || 0, 'offre_incertaine');"],
  // 5.523 — A8 : l'envoi d'un message pas vu (sans offre) n'est plus noté pour la relecture.
  'sans-envoi-note': [`${EXT}/background.js`, "{ if (!op) await noterEnvoi(); return rep('incertain', r.status, 'reponse_inconnue'); }", "{ return rep('incertain', r.status, 'reponse_inconnue'); }"],
  // 5.523 — A4 : un message pas vu n'est plus suivi de l'offre qu'il annonce.
  'pas-vu-sans-offre': [`${EXT}/background.js`, "if (!op || (!conv && !route)) {", "if (true) {"],
  // 5.523 — A4 : l'offre faite après un message pas vu n'est plus notée pour la relecture.
  // 5.523 — B5 : la garde `if (!conv)` perdue (5.501) : une conversation montrée redevient « pas ouverte ».
  'conv-montree-pas-ouverte': [`${EXT}/vrm-formulaire.js`, '      if (!conv) {\n      const cand = uuidsVusDepuis(_depuisUuid);', '      if (true) {\n      const cand = uuidsVusDepuis(_depuisUuid);'],
  'pas-vu-offre-sans-envoi': [`${EXT}/background.js`, "if (!vu) { await noterEnvoi(); return rep('incertain', o.status, 'reponse_inconnue'); }", "if (!vu) { return rep('incertain', o.status, 'reponse_inconnue'); }"],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m, ...(arg('--racine') ? ['--racine', arg('--racine')] : [])], { encoding: 'utf8', timeout: 900000 });
    const rouge = r.status === 1 && /❌ [AB]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + ((r.stdout || '').match(/❌ [AB]\d+/g) || []).join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'favdemande-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  fs.writeFileSync(f, s.split(M[1]).join(M[2]));
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
// La fausse page et le fond de CET arbre s'il les a, sinon ceux d'ici (le code d'avant n'a pas l'étape : il doit être rouge).
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };

// ── A. Le vrai fond ──────────────────────────────────────────────────────────
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const UU = 'f0e1d2c3-aaaa-4bbb-8ccc-ddddeeeeffff';
function monter(o = {}) {
  const item = '1010101', qui = '201';
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: o.plancher || '40' } } } };
  const travail = () => ({ notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour ! Elle est toujours dispo.', ...(o.sansOffre ? {} : { offre: { mode: 'pct', valeur: 10, arrondi: false } }) });
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store: Object.assign({ __commeBleamDefaut: true }, o.store || {}),
    vinted: (e) => {
      if (e.methode === 'POST' && /\/messaging\/main\/inquiries$/.test(e.chemin)) return { status: 201, body: { conversation_id: UU, transaction_id: 5002, inquiry_id: 9 } };
      if (e.methode === 'GET' && e.chemin === '/messaging/main/conversations/' + UU) return { status: 200, body: { conversation: { id: UU, core_id_deprecated: 302, allow_reply: true, opposite_users: [{ id: Number(qui), login: 'pseudo_banc' }], data: { items: [{ id: Number(item) }] }, transaction_id: 5002, messages: [] } } };
      if (e.methode === 'GET' && /\/api\/v2\/items\/1010101$/.test(e.chemin)) return { status: 200, body: { item: { id: 1010101, price: { amount: '50.0', currency_code: 'EUR' } } } };
      if (e.methode === 'GET' && /\/content-detection-tools\//.test(e.chemin)) return { status: 200, body: { hidden: false } };
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return o.offreStatut ? { status: o.offreStatut, body: { code: 1, message: 'refus du banc' } } : { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/replies$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/api\/v2\/conversations$/.test(e.chemin)) return { status: 500, body: {} };
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: travail(c) } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__vrmPage = Object.assign({ messagerie: 'demande', prixArticle: 50 }, o.page || {});
  // SES versions écrites (Favoris → Réglages) : la règle de normalisation du VRAI fond.
  if (o.perso) f.ctx.favPersoCompte = async () => f.ctx.fpReglage({ un: o.perso.map((t, i) => ({ id: 'u' + (i + 1), texte: t })) });
  return f;
}
const JETON = (n) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, '0')}`;
const jouer = (f, n = 1) => f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(n) }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const deVrm = (f) => f.j.vinted.filter((v) => !v.parPage);
const ecrit = (f, re) => f.j.vinted.filter((v) => v.methode !== 'GET' && re.test(v.chemin));
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);
const etapes = (f) => (f.j.etapesPage || []).map((x) => x.etape + (x.taper ? ':taper' : ''));

async function partieA() {
  console.log('\nA1. Avec offre : message tapé dans le composeur de la demande, « Envoyer », puis l’offre');
  { const f = monter(); const r = await jouer(f);
    const q = ecrit(f, /\/inquiries$/), o = ecrit(f, /\/offers$/);
    dit(r && r.json && r.json.resultat === 'envoye' && q.length === 1 && o.length === 1 && f.j.vinted.indexOf(q[0]) < f.j.vinted.indexOf(o[0]), 'A1 ENVOYÉ : la page crée la conversation avec le message, puis l’offre (avant : « élément introuvable · conversation-pas-ouverte-item-want-it »)', court(r) + ' ' + JSON.stringify(etapes(f)));
    dit(/"message":"Bonjour ! Elle est toujours dispo\./.test(String(q[0] && q[0].corps || JSON.stringify(q[0] || {}))) || etapes(f).includes('messageDemande:taper'), 'A1 le message est TAPÉ d’abord (rien n’envoyé), puis « Envoyer »', JSON.stringify(etapes(f)));
    const iT = etapes(f).indexOf('messageDemande:taper'), iE = etapes(f).lastIndexOf('messageDemande'), iO = etapes(f).indexOf('offre');
    dit(iT >= 0 && iE > iT && iO > iE, 'A1 l’ordre des gestes : taper → Envoyer → offre', JSON.stringify(etapes(f)));
    dit(f.j.vinted.length > 0 && deVrm(f).length === 0, `A1 tout ce qui part vers Vinted vient de la PAGE (${f.j.vinted.length} de la page, ${deVrm(f).length} de VRM)`, JSON.stringify(deVrm(f).map((v) => v.methode + ' ' + v.chemin)));
    const corps = o[0] ? JSON.parse(o[0].corps || o[0].body || '{}') : {};
    dit(!o[0] || Number((corps.offer || {}).price) === 45, 'A1 l’offre au prix de SA règle (−10 % de 50 € = 45 €)', JSON.stringify(corps)); }
  console.log('\nA2. Sans offre : le message seul');
  { const f = monter({ sansOffre: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && ecrit(f, /\/inquiries$/).length === 1 && ecrit(f, /\/offers$/).length === 0 && deVrm(f).length === 0, 'A2 ENVOYÉ, aucune offre, rien de VRM', court(r) + ' ' + JSON.stringify(etapes(f))); }
  console.log('\nA3. La demande d’une AUTRE personne');
  { const f = monter({ page: { demandePour: '999' } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && ecrit(f, /./).length === 0 && !etapes(f).some((x) => /^messageDemande|^offre/.test(x)), 'A3 autre personne dans l’adresse ⇒ rien tapé, rien d’écrit', court(r) + ' ' + JSON.stringify(etapes(f))); }
  console.log('\nA4. Le message pas vu à l’écran, la conversation créée connue');
  { const f = monter({ page: { demandeVu: false } }); const r = await jouer(f);
    const fa = (await f.ctx.faitsFavoris(UID))['n-1010101'] || {};
    dit(r && r.json && r.json.resultat === 'incertain' && ecrit(f, /\/inquiries$/).length === 1 && ecrit(f, /\/offers$/).length === 1 && Number(fa.px) === 45 && fa.envoi && fa.envoi.conv === '302', 'A4 « à vérifier » (message pas vu), l’offre annoncée FAITE une fois, l’envoi noté pour la relecture', court(r) + ' ' + JSON.stringify(fa)); }
  // ── Correctifs du 4 déc. (ext. 5.523.0) ──
  console.log('\nA6. SES versions : une annonce l’offre ({prix_offre}), une autre non — offre de 10 % (décision du 4 déc.)');
  { const f = monter({ perso: ['Je t’ai fait une offre à {prix_offre} ({remise}), elle t’attend !', 'Bonjour ! Elle est toujours dispo si tu veux.'] }); const r = await jouer(f);
    const q = ecrit(f, /\/inquiries$/), o = ecrit(f, /\/offers$/);
    const msg = (() => { try { return String(JSON.parse(q[0].corps || q[0].body || '{}').message || ''); } catch (_) { return ''; } })();
    dit(r && r.json && r.json.resultat === 'envoye' && q.length === 1 && o.length === 1 && /toujours dispo si tu veux/.test(msg) && !/offre|45/.test(msg), 'A6 ENVOYÉ : la version qui n’annonce PAS l’offre part (le message part avant l’offre sur cette page), puis l’offre', court(r) + ' ' + JSON.stringify(msg)); }
  console.log('\nA9. Toutes SES versions annoncent l’offre, sur la page de la demande (coordination, 4 déc. : « rien à régler »)');
  for (const [nom, textes] of [['A9', ['Je t’ai fait une offre à {prix_offre} ({remise}), elle t’attend !', 'Une petite réduction pour toi : regarde l’offre !']], ['A10', null]]) {
    // A10 : les textes PAR DÉFAUT rangés dans ses réglages (src/favorisDefauts.js : chacun annonce l’offre).
    const perso = textes || (await import(require('url').pathToFileURL(path.join(ICI, 'src', 'favorisDefauts.js')).href)).defautsFavorisUniques('compte-banc', 'fr', 3);
    const f = monter({ perso }); const r = await jouer(f);
    const q = ecrit(f, /\/inquiries$/), o = ecrit(f, /\/offers$/);
    const msg = (() => { try { return String(JSON.parse(q[0].corps || q[0].body || '{}').message || ''); } catch (_) { return ''; } })();
    const sansOffre = !!msg && !/\boffr|\br[ée]duc|\bremise\b|\{/i.test(msg);
    const journal = (f.j.journal || []).map(String).join(' | ');
    const dits = (journal.match(/tes textes annoncent l’offre/g) || []).length;
    dit(r && r.json && r.json.resultat === 'envoye' && q.length === 1 && o.length === 1 && sansOffre && f.j.vinted.indexOf(q[0]) < f.j.vinted.indexOf(o[0]), `${nom} ${textes ? 'SES versions' : 'ses textes PAR DÉFAUT'} annoncent toutes l’offre ⇒ un texte par défaut SANS offre part, puis l’offre — jamais « rien », jamais l’offre annoncée seule`, court(r) + ' ' + JSON.stringify(msg));
    if (nom === 'A9') dit(dits === 1, 'A9 dit UNE fois au journal (« tes textes annoncent l’offre, VRM a pris un texte sans offre »)', String(dits) + ' ' + journal.slice(0, 300));
  }
  console.log('\nA7. Le message parti, l’offre ne suit pas (jamais « le message n’a PAS été envoyé »)');
  for (const [nom, o2] of [['offre refusée par Vinted (422)', { offreStatut: 422 }], ['transaction introuvable', { page: { demandeSansTx: true }, store: {} }]]) {
    const f = monter(o2); const r = await jouer(f);
    const q = ecrit(f, /\/inquiries$/);
    const fa = (await f.ctx.faitsFavoris(UID))['n-1010101'] || {};
    const sansTx = !!(o2.page && o2.page.demandeSansTx), o = ecrit(f, /\/offers$/);
    dit(r && r.json && r.json.resultat === 'incertain' && r.json.raison === 'offre_apres_message' && q.length === 1 && (sansTx || o.length === 1) && Number(fa.m) > 0 && !fa.envoi, `A7 ${nom} : « à vérifier · le message est parti, l’offre n’a pas suivi » (raison \`offre_apres_message\`), jamais « refusé », jamais relu comme « envoyé »`, court(r) + ' ' + JSON.stringify(fa)); }
  console.log('\nA8. Sans offre, le message pas vu : l’envoi noté pour la relecture par la page');
  { const f = monter({ sansOffre: true, page: { demandeVu: false } }); const r = await jouer(f);
    const fa = (await f.ctx.faitsFavoris(UID))['n-1010101'] || {};
    dit(r && r.json && r.json.resultat === 'incertain' && fa.envoi && fa.envoi.conv === '302' && fa.envoi.item === '1010101' && fa.envoi.qui === '201' && /Bonjour/.test(String(fa.envoi.t || '')), 'A8 `faits[nid].envoi` écrit (conversation, article, personne, texte) : la relecture « à vérifier » le reprendra', court(r) + ' ' + JSON.stringify(fa)); }
  console.log('\nA5. Plancher au-dessus du prix');
  { const f = monter({ plancher: '60' }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye', 'A5 (29 déc., Julien, 20 h 44 : « 5 % par rapport au prix auquel ça s’affichait… pas de question de prix minimum ») un prix mini au-dessus du prix ne bloque plus : le message et SA réduction partent', court(r)); }
}

// ── B. Les vrais scripts de la page dans Chromium ───────────────────────────
// Une page de DEMANDE au format d'aujourd'hui (formes seulement) : en-tête de l'article, « Faire une offre », composeur et « Envoyer ».
// « Envoyer » : la page envoie `POST …/messaging/main/inquiries` (le message), passe sur `/inbox/{uuid}`, relit la conversation.
// 5.523 (B5) : deux conversations DÉJÀ là (uuid → [uuid, ancien n°, personne, article, transaction]) : toucher le favori les montre.
const UV1 = 'a1a1a1a1-0000-4000-8000-000000000001', UV2 = 'a1a1a1a1-0000-4000-8000-000000000002';
const CONVS = { [UU]: [UU, 302, 201, 101, 5002], [UV1]: [UV1, 311, 211, 102, 5011], [UV2]: [UV2, 312, 212, 102, 5012] };
const PAGE = () => `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title></head>
<body><header>Vinted</header><main id="m"></main><script>
(function () {
  const m = document.getElementById('m');
  const conv = (u) => {
    m.innerHTML = '<h1>Conversation</h1><div id="fil"></div><button type="button" id="fo">Faire une offre</button><form id="f2"><textarea data-testid="conversation-message-input"></textarea><button type="submit">Envoyer</button></form>';
    fetch('https://www.vinted.fr/messaging/main/conversations/' + u).then(() => { const t = sessionStorage.getItem('bancMsg'); if (t) document.getElementById('fil').insertAdjacentHTML('beforeend', '<p></p>'), document.querySelector('#fil p:last-child').textContent = t; });
    document.getElementById('fo').onclick = () => {
      m.insertAdjacentHTML('beforeend', '<div role="dialog" id="dl"><input name="price" inputmode="decimal"><button type="button" id="pp">Proposer</button><button type="button">Fermer</button></div>');
      document.getElementById('pp').onclick = async () => { const v = document.querySelector('#dl input').value; const r = await fetch('/api/v2/transactions/5002/offers', { method: 'POST', body: JSON.stringify({ offer: { price: v } }) }); if (r.ok) { document.getElementById('dl').remove(); document.getElementById('fil').insertAdjacentHTML('beforeend', '<p>Offre : ' + v + ' €</p>'); } };
    };
  };
  const p = location.pathname; let x;
  if (/^\\/items\\/101\\/want_it\\/new$/.test(p)) {
    m.innerHTML = '<h1>Nouveau message</h1><section data-testid="item-header">nike p-6000</section><form id="f"><textarea placeholder="Écris ton message"></textarea><button type="submit" disabled>Envoyer</button></form>';
    fetch('/api/v2/transactions/0/offers/seller_options');
    const ta = m.querySelector('textarea'), b = m.querySelector('button');
    ta.addEventListener('input', () => { b.disabled = !ta.value.trim(); });
    document.getElementById('f').onsubmit = async (e) => { e.preventDefault(); const t = ta.value;
      const r = await fetch('https://api.vinted.fr/messaging/main/inquiries', { method: 'POST', body: JSON.stringify({ item_ids: ['101'], receiver_id: new URLSearchParams(location.search).get('offering_id'), message: t }) });
      const j = await r.json(); sessionStorage.setItem('bancMsg', t); history.pushState({}, '', '/inbox/' + j.conversation_id); conv(j.conversation_id); };
  } else if ((x = /^\\/items\\/102\\/want_it\\/new$/.exec(p))) {
    // 5.523 (B5) : la conversation existe déjà : Vinted la MONTRE (son uuid dans l'adresse), sans composeur de demande.
    const u = new URLSearchParams(location.search).get('offering_id') === '212' ? '${UV2}' : '${UV1}';
    history.replaceState({}, '', '/inbox/' + u); conv(u);
  } else if ((x = /^\\/inbox\\/([0-9a-f-]{36})$/.exec(p))) conv(x[1]);
})();
</script></body></html>`;

async function partieB() {
  let chromium;
  try { require(path.join(__dirname, 'bancs', '_porte-banc.cjs')); ({ chromium } = require(path.join(ICI, 'node_modules', 'playwright'))); } catch (e) { dit(false, 'B0 Playwright introuvable', String(e)); return; }
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const INJ = fs.readFileSync(path.join(RACINE, EXT, 'inject.js'), 'utf8'), FORM = fs.readFileSync(path.join(RACINE, EXT, 'vrm-formulaire.js'), 'utf8');
  const ouvrir = async (chemin) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const pg = await ctx.newPage();
    const ecr = [];
    await pg.addInitScript({ content: INJ });
    await pg.route('**/*', (r) => {
      const rq = r.request(), u = new URL(rq.url()); const json = (s, b2) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b2) });
      if (rq.method() !== 'GET') ecr.push(rq.method() + ' ' + u.pathname + ' ' + (rq.postData() || ''));
      if (/\/messaging\/main\/inquiries$/.test(u.pathname)) return json(201, { conversation_id: UU, transaction_id: 5002, inquiry_id: 9 });
      if (/^\/messaging\/main\/conversations\//.test(u.pathname)) { const k = CONVS[u.pathname.split('/').pop()] || [UU, 302, 201, 101, 5002]; return json(200, { conversation: { id: k[0], core_id_deprecated: k[1], opposite_users: [{ id: k[2], login: 'p' }], data: { items: [{ id: k[3] }] }, transaction_id: k[4], messages: [] } }); }
      if (/\/offers$/.test(u.pathname)) return json(200, { code: 0 });
      if (/seller_options/.test(u.pathname)) return json(200, { code: 0 });
      return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE() });
    });
    await pg.goto('https://www.vinted.fr' + chemin);
    await pg.waitForTimeout(500);
    return { ctx, pg, ecr };
  };
  const etape = async (pg, e, d) => { await pg.addScriptTag({ content: FORM }); return (await pg.evaluate(([e2, d2]) => globalThis.__vrmFormulaire(e2, d2), [e, d || {}])) || {}; };
  const TXT = 'Bonjour ! Elle est toujours dispo.';
  try {
    console.log('\nB1. L’adresse du favori : la page de la demande (composeur), reconnue par identité');
    { const { ctx, pg } = await ouvrir('/items/101/want_it/new?offering_id=201');
      const r = await etape(pg, 'favoriOuvrir', { itemId: '101', receiverId: '201', direct: true });
      dit(r.ok === false && r.manque === 'conversation-pas-ouverte-item-want-it' && r.demande === true && r.demandeChemin === '/items/101/want_it/new?offering_id=201', 'B1 `demande` reconnue (article du chemin, personne de l’adresse, composeur montré)', JSON.stringify(r).slice(0, 300));
      await ctx.close(); }
    console.log('\nB2–B3. Le message tapé, « Envoyer », la conversation créée par la page, puis l’offre — de bout en bout');
    { const { ctx, pg, ecr } = await ouvrir('/items/101/want_it/new?offering_id=201');
      const d = { itemId: '101', receiverId: '201', texte: TXT, favori: true, humain: true, frappeMs: 300 };
      const t = await etape(pg, 'messageDemande', Object.assign({ taper: true }, d));
      const val = await pg.$eval('textarea', (x) => x.value).catch(() => '');
      dit(t.ok === true && t.tape === true && val === TXT && ecr.length === 0, 'B2 tapé lettre à lettre dans le composeur, RIEN envoyé', JSON.stringify({ t, val, ecr }));
      const r = await etape(pg, 'messageDemande', d);
      const q = ecr.filter((x) => /inquiries/.test(x));
      dit(r.ok === true && r.vu === true && r.route === UU && r.conv === '302' && r.tx === '5002' && q.length === 1 && q[0].includes(TXT), 'B2 « Envoyer » touché : la PAGE crée la conversation (uuid, ancien n°, transaction lus), le message VU', JSON.stringify({ r: Object.assign({}, r, { rep: undefined }), ecr }).slice(0, 500));
      const o = await etape(pg, 'offre', { conv: '302', route: UU, tx: '5002', prix: 45, favori: true, humain: true });
      const of = ecr.filter((x) => /\/offers /.test(x));
      dit(o.ok === true && o.vu === true && of.length === 1 && /"price":"45"/.test(of[0]), 'B3 l’offre (45 €) faite dans la conversation créée, VUE dans le fil', JSON.stringify({ o: Object.assign({}, o, { rep: undefined }), ecr }).slice(0, 500));
      await pg.screenshot({ path: path.join(os.tmpdir(), 'favoris-demande-fin.png') }).catch(() => {});
      await ctx.close(); }
    console.log('\nB4. Une autre personne dans l’adresse');
    { const { ctx, pg, ecr } = await ouvrir('/items/101/want_it/new?offering_id=999');
      const r = await etape(pg, 'messageDemande', { itemId: '101', receiverId: '201', texte: TXT, favori: true, humain: true, taper: true });
      const val = await pg.$eval('textarea', (x) => x.value).catch(() => '');
      dit(r.ok === false && r.code === 'identite' && val === '' && ecr.length === 0, 'B4 `identite`, rien tapé, rien envoyé', JSON.stringify({ r, val }));
      await ctx.close(); }
    console.log('\nB5. Le favori ouvre une CONVERSATION déjà là (/inbox/{uuid}), puis un 2ᵉ favori du même article sur la même page');
    { const { ctx, pg } = await ouvrir('/items/102/want_it/new?offering_id=211');
      const r1 = await etape(pg, 'favoriOuvrir', { itemId: '102', receiverId: '211', direct: true });
      dit(r1.ok === true && r1.conv === '311' && r1.route === UV1 && !r1.manque, 'B5 la conversation montrée (ancien n° relu par la page) est RENDUE — jamais « pas ouverte » (« Page Vinted pas reconnue »)', JSON.stringify(Object.assign({}, r1, { rep: undefined })).slice(0, 300));
      // Le 2ᵉ favori : même article, autre personne, dans le MÊME document (la page a vu deux uuid : aucune piste possible).
      await pg.evaluate((u) => { history.pushState({}, '', '/items/102/want_it/new?offering_id=212'); history.replaceState({}, '', '/inbox/' + u); }, UV2);
      await pg.evaluate((u) => fetch('https://www.vinted.fr/messaging/main/conversations/' + u), UV2);
      await pg.waitForTimeout(300);
      const r2 = await etape(pg, 'favoriOuvrir', { itemId: '102', receiverId: '212', direct: true });
      dit(r2.ok === true && r2.conv === '312' && r2.route === UV2 && !r2.manque, 'B5 le 2ᵉ favori du même article (deux uuid vus) : SA conversation rendue', JSON.stringify(Object.assign({}, r2, { rep: undefined })).slice(0, 300));
      await ctx.close(); }
  } finally { await b.close(); }
}

(async () => {
  try { await partieA(); } catch (e) { dit(false, 'A0 a levé', String(e && e.stack || e)); }
  try { await partieB(); } catch (e) { dit(false, 'B0 a levé', String(e && e.stack || e)); }
  console.log(ko ? `❌ favoris, page de la demande : ${ko} rouge(s), ${ok} vert(s)` : `✅ favoris, page de la demande : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
