// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LE CHAT D'AIDE (18 déc. 2026, lot chat-aide)
//         node scripts/audit-aide-chat.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « avec 1000 utilisateurs qui se plaignent sans cesse, ce n'est pas gérable. Fais un chat dans lequel je pourrai
// répondre » ; puis « pas d'IA, je réponds moi-même » et « mets un truc qui empêche les personnes de s'insulter ».
// EXÉCUTE la règle (src/aideChat.js), le filtre (src/aideChatPolitesse.js) et le serveur (api/_lib/aide-chat.js) sur une
// fausse table app_data à la forme de PostgREST (scripts/_faux-app-data.cjs) :
//   C1 le filtre : insultes fr/en/es/it/de, l33t, lettres séparées, étoile ⇒ bloqué ; jurons d'agacement et mots qui
//      CONTIENNENT une insulte ⇒ passent ;
//   C2 l'envoi : rangé chez LUI (owner = sa session), scellé, contexte en mots fermés, secrets masqués, aucun champ inconnu ;
//      20 par heure tenus par la base ; texte trop long borné ; capture validée (type, taille, premiers octets) ;
//   C3 le filtre au serveur : insulte ⇒ 422 « courtois », rien rangé, compté chez le propriétaire ; 3 dans l'heure ⇒ pause
//      d'une heure (même un message poli est refusé) ;
//   C4 qui lit quoi : le vendeur SON fil ; une ligne posée à la main (sans sceau) n'est pas montrée ; un vendeur n'ouvre ni la
//      boîte, ni le fil d'un autre, ni sa capture (403) ; le propriétaire voit tout, non lus d'abord, recherche, compteur de bloqués ;
//   C5 répondre, lu, résolu (rouvert par un nouveau message), réponses rapides ; le délai mesuré ⇒ « en général sous X h » ;
//   C6 aucune IA, aucune clé, aucun appel externe ; jamais `select=data` sur un message ; la route `mode=aide-chat`.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_CHAT_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };
const imp = (f) => import('file://' + path.join(R, f) + '?t=' + Date.now());
const { fauxAppData } = require(path.join(R, 'scripts', '_faux-app-data.cjs'));

const PROPRIO = 'aaaaaaaa-0000-4000-8000-00000000000a';
const VENDEUR = '11111111-1111-4111-8111-111111111111';
const AUTRE = '22222222-2222-4222-8222-222222222222';
const ENV = { SUPABASE_URL: 'https://base.exemple.test', SUPABASE_SERVICE_KEY: 'cle-de-service-du-banc', VRM_OWNER_UID: PROPRIO };
// Une vraie petite image PNG (1×1) en base64, répétée pour passer la longueur minimale : les PREMIERS octets comptent.
const PNG = 'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUg'.padEnd(200, 'A');
const T0 = Date.parse('2026-12-18T09:05:00Z');

async function filtre() {
  const P = await imp('src/aideChatPolitesse.js');
  const bloques = ['Espèce de connard', 'c0nn4rd', 'c o n n a r d', 'c.o.n.n.a.r.d', 'ENCULÉÉÉ', 'fils de pute', 'f*ck you', 'you are an asshole', 'b!tch',
    'eres un gilipollas', 'hijo de puta', 'sei uno stronzo', 'vaffanculo', 'du Arschloch', 'fick dich', 'Hurensohn', 'ta gueule', 'connnnnnard'];
  const passent = ['Bonjour, ma vente ne remonte pas', 'putain, ça ne marche toujours pas', 'merde, le bordereau a disparu', 'consulter la console',
    'Scunthorpe', 'Johnny Depp', 'con', 'question idiote peut-être', 'Prix 45€ réf 2024', 'mierda, no funciona', 'cazzo, non va', 'pas de con-nexion'];
  const rates = bloques.filter((t) => !P.jugerPolitesse(t).insultant);
  dit(!rates.length, `C1 ${bloques.length} insultes (5 langues, l33t, lettres séparées, étoile) : toutes bloquées`, rates.join(' | '));
  const faux = passent.filter((t) => P.jugerPolitesse(t).insultant);
  dit(!faux.length, `C1b ${passent.length} messages polis ou fâchés sans insulte : tous passent`, faux.map((t) => t + ' ⇒ ' + P.jugerPolitesse(t).trouve).join(' | '));
  dit(P.LANGUES_POLITESSE.join(',') === 'fr,en,es,it,de', 'C1c la liste couvre fr, en, es, it, de');
  const t = Date.parse('2026-12-18T10:00:00Z');
  dit(P.finDePause([new Date(t - 50 * 60e3).toISOString(), new Date(t - 10 * 60e3).toISOString()], t) === 0 && P.finDePause([new Date(t - 50 * 60e3).toISOString(), new Date(t - 20 * 60e3).toISOString(), new Date(t - 60e3).toISOString()], t) === t - 60e3 + 3600e3,
    'C1d deux bloqués dans l’heure : pas de pause ; le 3e : pause d’une heure à partir de lui');
}

async function serveur() {
  const S = await imp('api/_lib/aide-chat.js');
  const A = await imp('src/aideChat.js');
  const base = fauxAppData({ emails: { [VENDEUR]: 'vendeur@exemple.test', [AUTRE]: 'autre@exemple.test' } });
  const pousses = [];
  const pousser = async (n, o) => { pousses.push({ ...n, o }); return { sent: 1 }; };
  let t = T0;
  const route = (u, methode, corps, query = {}) => S.routeAideChat({ methode, utilisateur: { id: u }, query, corps, env: ENV, fetcher: base.fetcher, pousser, maintenant: t, adresseDe: async (o) => (o === VENDEUR ? 'vendeur@exemple.test' : null) });
  const ctx = { version: '18 décembre à 09:00', extension: '5.646.0', ecran: 'ventes', navigateur: 'Safari', appareil: 'telephone', systeme: 'iOS', pseudo: 'x', email: 'y@z.fr', motdepasse: 'abc' };

  // C2 envoi
  const r1 = await route(VENDEUR, 'POST', { texte: 'Ma vente ne remonte pas. token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghij password: hunter22', ...ctx });
  const l1 = base.table.find((x) => x.owner === VENDEUR && A.ID_MSG_VENDEUR.test(x.id));
  dit(r1.code === 200 && l1 && l1.id === 'aide_msg_v_2026121809_1' && l1.data.de === 'vendeur', 'C2 le message est rangé chez LUI, identifiant de l’heure, rang 1', JSON.stringify(r1));
  dit(l1 && !/hunter22|eyJhbGci/.test(JSON.stringify(l1.data)) && /\{masqué\}|\{jeton\}/.test(l1.data.texte), 'C2b jeton et mot de passe tapés : masqués avant d’être rangés', l1 && l1.data.texte);
  const champs = l1 ? Object.keys(l1.data).sort().join(',') : '';
  dit(champs === [...A.CHAMPS_MSG, 'sceau', 'sceauTete'].sort().join(','), 'C2c rien d’autre n’est rangé que les champs du message (ni pseudo, ni e-mail, ni mot de passe)', champs);
  dit(l1 && l1.data.navigateur === 'Safari' && l1.data.ecran === 'ventes' && l1.data.extension === '5.646.0' && l1.data.appareil === 'telephone', 'C2d le contexte joint est rangé en mots fermés');
  const r2 = await route(VENDEUR, 'POST', { texte: 'x', navigateur: '<script>alert(1)</script>', ecran: '<img onerror=1>', appareil: 'toaster' });
  const l2 = base.table.find((x) => x.id === 'aide_msg_v_2026121809_2');
  dit(r2.code === 200 && l2 && l2.data.navigateur === 'inconnu' && l2.data.ecran === '' && l2.data.appareil === 'inconnu', 'C2e une valeur libre dans le contexte ne passe pas (« inconnu »)');
  const r3 = await route(VENDEUR, 'POST', { texte: 'a'.repeat(5000) });
  const l3 = base.table.find((x) => x.id === 'aide_msg_v_2026121809_3');
  dit(r3.code === 200 && l3 && l3.data.texte.length === A.TEXTE_CHAT_MAX && l3.data.extrait.length <= A.EXTRAIT_MAX, 'C2f un texte trop long est borné (2 000), l’extrait (120)');
  dit((await route(VENDEUR, 'POST', { texte: '   ' })).code === 400, 'C2g rien à dire, pas de capture : 400');
  dit((await route(VENDEUR, 'POST', { texte: 'voir', image: 'data:image/png;base64,' + 'A'.repeat(500) })).code === 400, 'C2h une « image » dont les octets ne sont pas une image : refusée');
  dit((await route(VENDEUR, 'POST', { texte: 'voir', image: 'data:image/svg+xml;base64,' + 'PHN2Zz4='.repeat(20) })).code === 400, 'C2i un SVG (qui peut porter du code) : refusé');
  dit((await route(VENDEUR, 'POST', { texte: 'voir', image: PNG.slice(0, 22) + 'iVBOR'.padEnd(A.IMAGE_MAX + 10, 'A') })).code === 400, 'C2j une capture trop lourde : refusée');
  const r4 = await route(VENDEUR, 'POST', { texte: '', image: PNG });
  const l4 = base.table.find((x) => x.id === 'aide_msg_v_2026121809_4');
  dit(r4.code === 200 && l4 && l4.data.image === PNG && Number(l4.data.imageOctets) > 0 && r4.corps.message.image && !('image' in r4.corps.message && typeof r4.corps.message.image === 'string'), 'C2k une capture seule : rangée, rendue « il y en a une » (jamais en ligne)');
  // 20 par heure : 4 déjà ; 16 de plus passent, le 21e ⇒ 429.
  let codes = [];
  for (let i = 0; i < 17; i++) codes.push((await route(VENDEUR, 'POST', { texte: 'encore ' + i })).code);
  dit(codes.slice(0, 16).every((c) => c === 200) && codes[16] === 429, 'C2l 20 messages par heure, tenus par la base : le 21e est refusé (429)', codes.join(','));
  dit(pousses.filter((p) => p.o === PROPRIO && /Nouveau message/.test(p.title)).length === 20 && pousses.every((p) => !/hunter22/.test(p.body)), 'C2m le propriétaire est prévenu à chaque message (sa notification, sans secret)');

  // C3 filtre au serveur (une heure plus tard, nouvelles places)
  t = T0 + 3600e3;
  { const b2 = fauxAppData();
    const usurpe = await S.routeAideChat({ methode: 'POST', utilisateur: { id: VENDEUR }, corps: { texte: 'Je me fais passer pour un autre', owner: AUTRE, de: 'vrm' }, env: ENV, fetcher: b2.fetcher, maintenant: T0 });
    dit(usurpe.code === 200 && !b2.table.some((x) => x.owner === AUTRE) && b2.table.some((x) => x.owner === VENDEUR && x.id === 'aide_msg_v_2026121809_1' && x.data.de === 'vendeur'), 'C2n `owner` et `de` dans le corps : ignorés (rangé chez LUI, en son nom)'); }
  const avant = base.table.length;
  const i1 = await route(AUTRE, 'POST', { texte: 'Espèce de connard, rien ne marche' });
  dit(i1.code === 422 && i1.corps.raison === 'courtois' && base.table.filter((x) => x.owner === AUTRE && /^aide_msg_/.test(x.id)).length === 0, 'C3 une insulte : 422 « courtois », RIEN rangé', JSON.stringify(i1.corps));
  const suivi = () => (base.table.find((x) => x.owner === PROPRIO && x.id === A.ID_SUIVI_CHAT) || { data: {} }).data;
  dit(suivi().bloques && suivi().bloques[AUTRE] && suivi().bloques[AUTRE].total === 1, 'C3b compté chez le propriétaire (1 bloqué pour ce compte)');
  const ok1 = await route(AUTRE, 'POST', { texte: 'Pardon. Mon bordereau ne s’imprime pas.' });
  dit(ok1.code === 200, 'C3c reformulé poliment : envoyé');
  t += 60e3; await route(AUTRE, 'POST', { texte: 'sale con' });
  t += 60e3; const i3 = await route(AUTRE, 'POST', { texte: 'c0nn4rd' });
  dit(i3.code === 422 && i3.corps.raison === 'pause' && i3.corps.jusqua === new Date(t + 3600e3).toISOString(), 'C3d la 3e insulte dans l’heure : envoi suspendu une heure', JSON.stringify(i3.corps));
  t += 5 * 60e3; const poli = await route(AUTRE, 'POST', { texte: 'Bonjour, je voulais juste demander' });
  dit(poli.code === 429 && poli.corps.raison === 'pause', 'C3e pendant la pause, même un message poli ne part pas (429 « pause »)');
  const filA = await route(AUTRE, 'GET', null, { vue: 'fil' });
  dit(filA.code === 200 && filA.corps.pause, 'C3f son fil dit la pause (la fin)');
  t += 3600e3; dit((await route(AUTRE, 'POST', { texte: 'Bonjour, c’est reparti ?' })).code === 200, 'C3g une heure après : il peut écrire de nouveau');
  dit(base.table.length > avant, 'C3h (contrôle) des messages ont bien été rangés pendant ce scénario');

  // C4 qui lit quoi
  base.table.push({ owner: VENDEUR, id: 'aide_msg_j_20261218100000000_abcdef', data: { de: 'vrm', at: new Date(T0 + 60e3).toISOString(), texte: 'Réponse inventée par le vendeur', extrait: 'Réponse inventée', sceau: 'faux', sceauTete: 'faux' } });
  const fv = await route(VENDEUR, 'GET', null, { vue: 'fil' });
  dit(fv.code === 200 && fv.corps.messages.length === 20 && fv.corps.ecartes === 1 && !fv.corps.messages.some((m) => /inventée/.test(m.texte)), 'C4 son fil : ses 20 messages ; une « réponse de VRM » posée à la main (sans sceau) n’est pas montrée', JSON.stringify({ n: fv.corps.messages && fv.corps.messages.length, e: fv.corps.ecartes }));
  dit(fv.corps.messages.every((m) => typeof m.texte === 'string' && (m.image === null || typeof m.image === 'object')), 'C4b aucune capture dans le fil (lue à part, une à la fois)');
  dit((await route(VENDEUR, 'GET', null, { vue: 'boite' })).code === 403, 'C4c un vendeur n’ouvre pas la boîte (403)');
  dit((await route(VENDEUR, 'GET', null, { vue: 'fil', de: AUTRE })).code === 403, 'C4d un vendeur n’ouvre pas le fil d’un autre (403)');
  dit((await route(AUTRE, 'GET', null, { vue: 'image', id: 'aide_msg_v_2026121809_4', de: VENDEUR })).code === 403, 'C4e ni la capture d’un autre (403)');
  const imSienne = await route(AUTRE, 'GET', null, { vue: 'image', id: 'aide_msg_v_2026121809_4' });
  dit(imSienne.code === 404, 'C4f sans `de`, l’identifiant d’un autre ne mène à rien (cherché chez LUI : 404)');
  const im = await route(VENDEUR, 'GET', null, { vue: 'image', id: 'aide_msg_v_2026121809_4' });
  dit(im.code === 200 && im.corps.image === PNG, 'C4g sa capture, à la demande');
  dit((await route(VENDEUR, 'POST', { action: 'repondre', de: AUTRE, texte: 'je me fais passer pour VRM' })).code === 403, 'C4h un vendeur ne peut pas « répondre » (403)');
  dit((await route(VENDEUR, 'POST', { action: 'statut', de: VENDEUR, statut: 'resolu' })).code === 403, 'C4i ni marquer résolu (403)');
  const bt = await route(PROPRIO, 'GET', null, { vue: 'boite' });
  const fA = bt.corps.fils && bt.corps.fils.find((f) => f.de === AUTRE), fV = bt.corps.fils && bt.corps.fils.find((f) => f.de === VENDEUR);
  dit(bt.code === 200 && fA && fV && fA.nonLu && fV.nonLu && fA.bloques === 3 && fV.bloques === 0 && fV.email === 'vendeur@exemple.test', 'C4j la boîte du propriétaire : les deux fils, non lus, le compteur de bloqués (3), l’adresse lue', JSON.stringify(bt.corps).slice(0, 300));
  dit(bt.corps.ecartes === 1, 'C4k la ligne sans sceau est écartée de la boîte aussi (et dite)');
  const rq = await route(PROPRIO, 'GET', null, { vue: 'boite', q: 'bordereau' });
  dit(rq.code === 200 && rq.corps.fils.length === 1 && rq.corps.fils[0].de === AUTRE, 'C4l la recherche : seul le fil qui parle de « bordereau »', JSON.stringify(rq.corps.fils && rq.corps.fils.map((f) => f.de)));
  const rqInj = await route(PROPRIO, 'GET', null, { vue: 'boite', q: 'a*,or(id.eq.x)' });
  dit(rqInj.code === 200, 'C4m une recherche avec des caractères de PostgREST est neutralisée');

  // C5 répondre, lu, résolu, rapides, délai
  t = T0 + 30 * 60e3;   // 30 min après le 1er message du vendeur resté sans réponse
  const rep = await route(PROPRIO, 'POST', { action: 'repondre', de: VENDEUR, texte: 'Bonjour ! Ouvre un onglet vinted.fr, ça repart.' });
  dit(rep.code === 200 && rep.corps.delaiMinutes === 30 && pousses.some((p) => p.o === VENDEUR && /répondu/.test(p.title) && p.url === '/?aide=chat'), 'C5 la réponse : rangée chez le vendeur, délai mesuré (30 min), le vendeur prévenu (lien vers le chat)', JSON.stringify(rep.corps));
  const fv2 = await route(VENDEUR, 'GET', null, { vue: 'fil' });
  dit(fv2.corps.messages.some((m) => m.de === 'vrm' && /onglet/.test(m.texte)), 'C5b il lit la réponse dans SON fil');
  const et = await route(VENDEUR, 'GET', null, { vue: 'etat' });
  dit(et.code === 200 && et.corps.nonLus === 1, 'C5c « 1 réponse non lue »', JSON.stringify(et.corps));
  await route(VENDEUR, 'POST', { action: 'vu' });
  dit((await route(VENDEUR, 'GET', null, { vue: 'etat' })).corps.nonLus === 0, 'C5d après lecture : 0');
  const bt2 = await route(PROPRIO, 'GET', null, { vue: 'boite' });
  dit(!bt2.corps.fils.find((f) => f.de === VENDEUR).nonLu && bt2.corps.fils[0].de === AUTRE, 'C5e répondu ⇒ lu ; les non lus d’abord');
  await route(PROPRIO, 'POST', { action: 'statut', de: VENDEUR, statut: 'resolu' });
  dit((await route(PROPRIO, 'GET', null, { vue: 'boite' })).corps.fils.find((f) => f.de === VENDEUR).statut === 'resolu', 'C5f marqué résolu');
  t += 3 * 3600e3;
  await route(VENDEUR, 'POST', { texte: 'Merci, mais ça recommence' });
  const bt3 = await route(PROPRIO, 'GET', null, { vue: 'boite' });
  const f3 = bt3.corps.fils.find((f) => f.de === VENDEUR);
  dit(f3.statut === 'ouvert' && f3.nonLu, 'C5g un nouveau message ROUVRE le fil (et le dit non lu)');
  const rp = await route(PROPRIO, 'POST', { action: 'rapides', rapides: ['Ouvre un onglet vinted.fr.', 'Ouvre un onglet vinted.fr.', ' ', 'x'.repeat(900)] });
  dit(rp.code === 200 && rp.corps.rapides.length === 2 && rp.corps.rapides[1].length === A.RAPIDE_TEXTE_MAX, 'C5h réponses rapides : enregistrées, sans doublon ni vide, bornées');
  dit(A.delaiHabituel([25]) === null && A.delaiHabituel([25, 40, 300]) === 1 && A.delaiHabituel([100, 200, 400, 900]) === 5, 'C5i « en général sous X h » : la médiane, seulement dès 3 mesures (sinon rien)');
  // Base en panne : rien n'est rangé, « pas su ».
  const pan = fauxAppData({ panne: { lecture: true } });
  const rp2 = await S.routeAideChat({ methode: 'POST', utilisateur: { id: VENDEUR }, corps: { texte: 'bonjour' }, env: ENV, fetcher: pan.fetcher, maintenant: T0 });
  dit(rp2.code === 503 && pan.table.length === 0, 'C5j base illisible : 503, rien n’est rangé');
  const sansCle = await S.routeAideChat({ methode: 'GET', utilisateur: { id: VENDEUR }, query: { vue: 'fil' }, env: { VRM_OWNER_UID: PROPRIO }, fetcher: base.fetcher });
  dit(sansCle.code === 503, 'C5k serveur sans clé de service : 503 (jamais une liste vide inventée)');
}

function code() {
  const L = lire('api/_lib/aide-chat.js'), Ap = lire('src/aideChat.js'), Po = lire('src/aideChatPolitesse.js'), C = lire('src/composants/AideChat.jsx'), Co = lire('api/compte.js');
  const sans = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const tout = sans(L + Ap + Po + C);
  dit(!/openai|anthropic|api\.openai|gpt-|claude|OPENAI|ANTHROPIC|_API_KEY|generativelanguage|mistral/i.test(tout), 'C6 aucune IA, aucune clé, aucun service d’IA dans le chat');
  dit(!/https?:\/\/(?!base\.exemple)/.test(sans(Ap + Po + C)), 'C6b aucun appel externe depuis l’app (seulement /api/compte)');
  dit(!/select=data[&,]|select=data`|select=\*/.test(sans(L)), 'C6c jamais `select=data` sur un message (chaque lecture projette)');
  dit(!/dangerouslySetInnerHTML|innerHTML/.test(sans(C)), 'C6d aucun HTML interprété dans le chat');
  dit(/mode === 'aide-chat'/.test(Co) && /routeAideChat/.test(Co), 'C6e la route `mode=aide-chat` (aucune fonction api/ de plus)');
  dit(fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js')).length <= 12, 'C6f toujours 12 fonctions api/ au plus');
}

const MUT = [
  ['filtre éteint', 'api/_lib/aide-chat.js', '  if (jugerPolitesse(d.texte).insultant) {', '  if (false && jugerPolitesse(d.texte).insultant) {'],
  ['pause oubliée', 'api/_lib/aide-chat.js', '  if (finAvant) return', '  if (false && finAvant) return'],
  ['20/h retiré', 'api/_lib/aide-chat.js', '    if (j.length === 1) id = essai;', '    id = essai;'],
  ['sceau pas vérifié', 'api/_lib/aide-chat.js', "    if (!bonId || !egal(sceauMessage(owner, id, x, service), String(x.sceau || ''))) { ecartes++; continue; }", '    if (!bonId) { ecartes++; continue; }'],
  ['boîte ouverte à tous', 'api/_lib/aide-chat.js', "  if (String((utilisateur && utilisateur.id) || '').toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };", ''],
  ['owner pris du corps', 'api/_lib/aide-chat.js', '  const owner = ownerDe(utilisateur);\n  if (!owner) return { code: 401, corps: { ok: false, raison: \'session\' } };\n  const c = objet(corps);', "  const c = objet(corps);\n  const owner = String(c.owner || ownerDe(utilisateur));"],
  ['secrets pas masqués', 'src/aideChat.js', '  return masquerSecrets(propre(v))', '  return (propre(v))'],
  ['l33t oublié', 'src/aideChatPolitesse.js', "  if (/[a-z]/.test(m)) m = m.replace(", "  if (false) m = m.replace("],
  ['capture sans contrôle des octets', 'src/aideChat.js', '  if (lu.length < att.length || att.some((o, i) => lu[i] !== o)) return null;', ''],
  ['contexte libre', 'src/aideChat.js', "    navigateur: dans(NAVIGATEURS_CHAT, x.navigateur, 'inconnu'),", '    navigateur: String(x.navigateur || ""),'],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_CHAT_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── Le filtre de politesse'); await essaie('filtre', filtre);
  console.log('── Le serveur'); await essaie('serveur', serveur);
  console.log('── Le code'); await essaie('code', async () => code());
  console.log(ko ? `❌ audit-aide-chat : ${ok} verts, ${ko} rouge(s)` : `✅ audit-aide-chat : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
