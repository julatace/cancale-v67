#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — LES MESSAGES AUX FAVORIS ÉCRITS PAR L'IA (24 déc. 2026, lot favoris-ia)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « à 19,99 l'IA booste ces messages favoris ; à 9,99 c'est juste automatique, une template ».
// Ce que l'audit EXÉCUTE (src/favorisIa.js, api/_lib/ia-en-ligne.js `routeIaEnLigne` avec un FAUX fournisseur,
// api/_lib/favoris-file.js, src/favorisAuto.js) :
//   A. à 9,99 € (et Gratuit, plan pas su) : le MODÈLE part, aucun moteur d'IA n'est appelé ; le serveur ne pose
//      `messageIa` que par `iaPermise` du plan lu par la porte ; la route de l'IA en ligne REFUSE la sorte favori à 9,99 €
//      (sans appeler le fournisseur) ;
//   B. à 19,99 € et plus : le message est celui de l'IA (Chrome d'abord, puis en ligne), mis en cache PAR ARTICLE ;
//   C. l'IA échoue (exception, rien, délai, réponse illisible, fait inventé) ⇒ le MODÈLE part, mot pour mot ;
//   D. aucun fait inventé : l'IA ne reçoit aucun prix ; un prix écrit, un nombre hors de la taille et du titre, une offre
//      promise sans offre ⇒ refusé ; le prix n'arrive que par {prix_offre} (posé par l'extension avec l'offre FAITE) ;
//   E. la demande est bornée : données ≤ 1 100 caractères, ≤ 3 exemples, sortie 120 jetons, 1 demande par génération,
//      aucune image ni contexte ; la consigne est celle du serveur ; l'empreinte du banc ne bouge pas ;
//   F. les plafonds sont inchangés : rythme 40–90 s / 2–4 min (serveur), plage 20 s – 4 min, 15/h au plus (mode auto).
//   G. si l'extension porte le bloc <favoris-ia-regle>, il est IDENTIQUE à src/favorisIa.js.
// `--mutation` : réaffaiblit chaque règle dans une copie (liens + --preserve-symlinks) et exige que l'audit rougisse.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const imp = (rel) => import(pathToFileURL(path.join(R, rel)).href);
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

let rouge = 0;
const ok = (c, m) => { if (c) console.log('  ✓ ' + m); else { rouge++; console.log('  ✗ ' + m); } };

async function audit() {
  const F = await imp('src/favorisIa.js');
  const P = await imp('api/_lib/plan-regle.js');
  const M = await imp('api/_lib/ia-en-ligne.js');
  const FF = await imp('api/_lib/favoris-file.js');
  const FA = await imp('src/favorisAuto.js');
  const MODELE = 'Bonjour {pseudo}, ton favori t’attend !';
  const fav = { titre: 'Nike Air Max 90 blanche', marque: 'Nike', taille: '42', etat: 'Très bon état', prix: 80 };
  const offre = { prix: 68 };
  const BON = '{"message":"Bonjour {pseudo}, ta Nike Air Max taille 42 te plaît ? Je te la laisse à {prix_offre}."}';
  const cacheMem = () => { const m = new Map(); return { m, lire: async (k) => m.get(k) || null, ecrire: async (k, v) => { m.set(k, v); } }; };
  const espion = (rep) => { const f = async (d) => { f.n++; f.d = d; return typeof rep === 'function' ? rep(d) : rep; }; f.n = 0; return f; };

  console.log('A. 9,99 € : le modèle');
  for (const [nom, travail] of [['Essentiel 9,99 €', { messageIa: false }], ['plan pas su', {}], ['extension d’avant (rien dit)', null], ['« true » en texte', { messageIa: 'true' }]]) {
    const m = espion(BON);
    const r = await F.messageFavoriFinal({ travail, modele: MODELE, itemId: '123', fav, offre, moteurs: [m], cache: cacheMem() });
    ok(r.source === 'modele' && r.texte === MODELE && m.n === 0, `${nom} ⇒ le modèle mot pour mot, aucune IA appelée`);
  }
  ok(P.iaPermise('extension') === false && P.iaPermise('gratuit') === false && P.iaPermise(null) === false, 'iaPermise : 9,99 €, Gratuit et « pas su » fermés');
  ok(P.iaPermise('pro') === true && P.iaPermise('illimite') === true, 'iaPermise : 19,99 € et 24,99 € ouverts');
  const route = sansCommentaires(fs.readFileSync(path.join(R, 'api/_lib/favoris.js'), 'utf8'));
  ok(/r\.valeur\.travail\.messageIa\s*=\s*iaPermise\(planGeste\)/.test(route) && /planGeste\s*=\s*g\.plan\|\|null/.test(route)
    && /let planGeste\s*=\s*null/.test(route), 'la file : `messageIa` = iaPermise(plan lu par la porte), sinon faux');

  console.log('B. 19,99 € : l’IA');
  {
    const chrome = espion(BON), enLigne = espion(BON), cache = cacheMem();
    const r = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '123', fav, offre, moteurs: [chrome, enLigne], cache });
    ok(r.source === 'ia' && r.texte.includes('{prix_offre}') && r.texte.includes('42') && chrome.n === 1 && enLigne.n === 0, 'Tout VRM ⇒ le message de l’IA de Chrome (l’IA en ligne pas appelée)');
    const r2 = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '123', fav, offre, moteurs: [chrome, enLigne], cache });
    ok(r2.source === 'ia' && r2.raison === 'cache' && chrome.n === 1 && enLigne.n === 0, 'le même article ⇒ le cache, aucune nouvelle demande');
    const r3 = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '124', fav, offre, moteurs: [chrome], cache });
    ok(r3.source === 'ia' && chrome.n === 2, 'un autre article ⇒ une nouvelle demande');
    const sansChrome = espion(null), en2 = espion(BON);
    const r4 = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '125', fav, offre, moteurs: [sansChrome, en2], cache: cacheMem() });
    ok(r4.source === 'ia' && sansChrome.n === 1 && en2.n === 1, 'Chrome muette ⇒ l’IA en ligne');
    ok(en2.d && en2.d.article === 'annonce:125' && en2.d.donnees.includes('Taille : 42'), 'la demande porte l’identité de l’article (annonce:<id>) et ses faits');
  }

  console.log('C. l’IA échoue ⇒ le modèle');
  const cas = [
    ['exception', async () => { throw new Error('x'); }],
    ['rien', async () => null],
    ['JSON illisible', async () => '{"message": '],
    ['texte vide', async () => '{"message":""}'],
    ['trop long', async () => JSON.stringify({ message: 'a'.repeat(400) })],
    ['un lien', async () => '{"message":"Vois www.exemple.fr pour la taille 42"}'],
  ];
  for (const [nom, m] of cas) {
    const r = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '200', fav, offre, moteurs: [m, m], cache: cacheMem() });
    ok(r.source === 'modele' && r.texte === MODELE, `${nom} ⇒ le modèle mot pour mot`);
  }
  {
    const t0 = Date.now();
    // Le chien de garde garde la boucle vivante : sans borne dans le module, la promesse ne se résout jamais ⇒ « bloqué ».
    let garde; const bloque = new Promise((v) => { garde = setTimeout(() => v({ source: 'bloque', texte: '' }), F.FAVORI_IA.delaiMs + 20000); });
    const r = await Promise.race([F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '201', fav, offre, moteurs: [() => new Promise(() => {})], cache: cacheMem() }), bloque]);
    clearTimeout(garde);
    const ms = Date.now() - t0;
    ok(r.source === 'modele' && r.texte === MODELE,   // le chien de garde (délai + 20 s) rend « bloque » : la borne est dans le module, pas dans une mesure d'horloge (machine chargée)
       `IA qui ne répond jamais ⇒ le modèle après ${Math.round(ms / 100) / 10} s (borne ${F.FAVORI_IA.delaiMs / 1000} s)`);
  }

  console.log('D. aucun fait inventé');
  const faits = F.faitsFavori(fav, offre);
  ok(!('prix' in faits) && faits.taille === '42' && faits.marque === 'Nike' && faits.offre === true, 'les faits : titre, marque, taille, état, « offre oui/non » — aucun prix');
  const don = F.donneesFavoriIa(faits, ['Salut {pseudo}, je te fais {prix} !']);
  ok(!/\b80\b|\b68\b|€/.test(don) && !/\{(?!prix_offre\})/.test(don) && don.includes('[prix]') && !/\b80\b/.test(F.donneesFavoriIa({ ...faits, prix: 80 }, [])), 'les données envoyées à l’IA ne portent ni prix ni variable brute (ses exemples : [prix])');
  const refus = [
    ['un prix en euros', '{"message":"Ta Nike taille 42 est à 45 € pour toi"}'],
    ['un nombre inventé', '{"message":"Ta Nike taille 44 te va ?"}'],
    ['« prix » écrit', '{"message":"Je baisse le prix de ta Nike taille 42"}'],
    ['une autre variable', '{"message":"Bonjour {pseudo}, ta Nike à {prix} !"}'],
  ];
  for (const [nom, b] of refus) ok(F.validerMessageFavoriIa(b, faits) === null, `${nom} ⇒ refusé`);
  const faitsSans = F.faitsFavori(fav, null);
  ok(F.validerMessageFavoriIa('{"message":"Bonjour {pseudo}, ta Nike à {prix_offre}"}', faitsSans) === null, '{prix_offre} sans offre ⇒ refusé');
  ok(F.validerMessageFavoriIa('{"message":"Bonjour {pseudo}, une petite remise sur ta Nike ?"}', faitsSans) === null, 'une remise promise sans offre ⇒ refusée');
  const bon = F.validerMessageFavoriIa(BON, faits);
  ok(typeof bon === 'string' && (bon.match(/\d+/g) || []).every((n) => n === '42' || n === '90'), 'accepté : seuls les nombres de la taille et du titre');
  {
    const r = await F.messageFavoriFinal({ travail: { messageIa: true }, modele: MODELE, itemId: '300', fav, offre, moteurs: [async () => '{"message":"Ta Nike taille 42 à 45 €, ça te dit ?"}'], cache: cacheMem() });
    ok(r.source === 'modele' && r.texte === MODELE, 'un prix inventé par l’IA ⇒ le modèle part');
  }

  console.log('E. la demande est bornée');
  {
    const long = F.donneesFavoriIa(F.faitsFavori({ titre: 'x'.repeat(5000), marque: 'y'.repeat(500), taille: '4'.repeat(100), etat: 'z'.repeat(900) }, offre), Array(20).fill('w'.repeat(5000)));
    ok(long.length <= F.FAVORI_IA.donneesMax && F.FAVORI_IA.donneesMax <= 1200, `données ≤ ${F.FAVORI_IA.donneesMax} caractères, même avec des faits démesurés`);
    ok(long.includes('Offre jointe : oui') && (long.match(/^- /gm) || []).length <= F.FAVORI_IA.exemplesMax && F.donneesFavoriIa(F.faitsFavori(fav, null), ['v'.repeat(5000)]).split('\n').every((x) => x.length <= 2 + 220), 'chaque fait est borné (aucun n’en chasse un autre), 3 exemples au plus');
    ok(F.FAVORI_IA.exemplesMax <= 3 && F.FAVORI_IA.sortieJetons <= 150 && P.IA_BORNES.sortieFavori === F.FAVORI_IA.sortieJetons, `sortie ${P.IA_BORNES.sortieFavori} jetons (client = serveur), ≤ 3 exemples`);
    ok(F.CONSIGNE_FAVORI.length < 900, `consigne courte (${F.CONSIGNE_FAVORI.length} caractères)`);
    const d = M.lireDemande({ sorte: 'favori', generation: 'gen00000001', article: 'annonce:123', texte: don, schema: F.SCHEMA_FAVORI });
    ok(!d.erreur && d.sortieMax === P.IA_BORNES.sortieFavori && d.systeme === M.IA_CONSIGNES_HORS_BANC.favori && d.systeme.startsWith(F.CONSIGNE_FAVORI) && d.sorte === 'reponse', 'route : consigne du SERVEUR (src/favorisIa.js), sortie bornée, comptée en réponse');
    ok(M.lireDemande({ sorte: 'favori', generation: 'gen00000001', article: 'annonce:123', texte: 'a'.repeat(F.FAVORI_IA.donneesMax + 1) }).erreur === 'taille', 'route : données trop longues ⇒ refus');
    ok(M.lireDemande({ sorte: 'favori', generation: 'gen00000001', article: 'annonce:123', texte: don, contexte: 'x' }).erreur === 'taille', 'route : un contexte ⇒ refus');
    ok(M.lireDemande({ sorte: 'favori', generation: 'gen00000001', article: 'annonce:123', texte: don, systeme: 'autre chose' }).erreur === 'systeme', 'route : une consigne du navigateur ⇒ refus');
    ok(M.lireDemande({ sorte: 'favori', generation: 'gen00000001', article: 'annonce:123', texte: don, images: ['/9j/4AAQSkZJRgABAQ=='] }).erreur === 'images', 'route : une image ⇒ refus');
    ok(P.IA_DEMANDES_PAR_GENERATION.favori === 1 && M.lireIdentite('annonce:123', 'favori') && !M.lireIdentite('conv:1', 'favori'), '1 demande par génération, identité annonce:<id> seule');
    ok(!Object.prototype.hasOwnProperty.call(M.IA_CONSIGNES, 'favori'), 'la consigne favori est HORS de l’empreinte du banc (l’IA en ligne ouverte ne se referme pas)');
  }
  {
    // La ROUTE exécutée avec un faux fournisseur : 9,99 € refusé sans appel ; 19,99 € servi, sortie bornée.
    const appels = [];
    const FIN = '2027-06-01T00:00:00Z';
    const abos = { a: { plan: 'extension', statut: 'active', fin_periode: FIN }, b: { plan: 'pro', statut: 'active', fin_periode: FIN } };
    const deps = {
      utilisateurDe: async (req) => ({ id: req.headers.authorization }), cle: 'AIzaCleDeTestJamaisReelle0000000000000', modele: 'gemini-2.5-flash',
      maintenant: () => Date.parse('2026-12-24T10:00:00Z'), lireAbonnement: async (o) => abos[o] || null, lireCompteurs: async () => ({ annonce: 0, reponse: 0 }),
      lireGlobal: async () => 0, rpc: async (nom) => (nom === 'vrm_ia_prendre' ? { ok: true, data: { ok: true, credit: true, utilise: 1 } } : { ok: true }),
      articleConnu: async () => true, proprietaire: async () => 'personne', palier: 'payant',
      verdictsBanc: async () => ({ 'gemini-2.5-flash': { pret: true, reel: true, complet: true, consignes: M.EMPREINTE_CONSIGNES } }),
      fournisseur: async (x) => { appels.push(x); return { ok: true, texte: BON, usage: { promptTokenCount: 300, candidatesTokenCount: 40 } }; },
    };
    const appeler = async (o) => { const r = { code: 0, corps: null, setHeader() {}, status(c) { r.code = c; return r; }, json(j) { r.corps = j; return r; } };
      await M.routeIaEnLigne({ method: 'POST', headers: { authorization: o } }, r, { action: 'demande', sorte: 'favori', article: 'annonce:123', generation: 'gen' + o + '0000001', texte: don, schema: F.SCHEMA_FAVORI }, deps); return r; };
    const a = await appeler('a');
    ok(a.code === 403 && appels.length === 0, `route, 9,99 € : refusé (${a.code} ${a.corps && a.corps.raison}), fournisseur jamais appelé`);
    const b = await appeler('b');
    ok(b.code === 200 && appels.length === 1 && appels[0].sortieMax === P.IA_BORNES.sortieFavori && appels[0].images.length === 0 && appels[0].systeme === M.IA_CONSIGNES_HORS_BANC.favori,
      `route, 19,99 € : servi (${b.code}), sortie ${appels[0] && appels[0].sortieMax} jetons, aucune image, consigne du serveur`);
  }

  console.log('F. les plafonds sont inchangés');
  ok(JSON.stringify(FF.RYTHMES_FAVORIS) === '{"normal":[40000,90000],"prudent":[120000,240000]}', 'rythme de la file : 40–90 s, « Plus prudent » 2–4 min');
  ok(JSON.stringify(FF.PLAGE_BORNES_MS) === '[20000,240000]', 'sa cadence : 20 s à 4 min');
  {
    let dedans = true, prec = null, deuxFois = false;
    for (let i = 0; i < 300; i++) { const d = FF.delaiRythme('normal', 'jeton' + i, prec); if (d < 40000 || d > 90000) dedans = false; if (d === prec) deuxFois = true; prec = d; }
    ok(dedans && !deuxFois, 'delaiRythme : toujours au hasard dans 40–90 s, jamais deux fois le même');
  }
  {
    let refuse16 = false; try { FA.validerAutoFavoris({ ...FA.AUTO_DEFAUT, parHeure: 16, parJour: 30 }); } catch (_) { refuse16 = true; }
    let accepte15 = false; try { accepte15 = FA.validerAutoFavoris({ ...FA.AUTO_DEFAUT, parHeure: 15, parJour: 30 }).parHeure === 15; } catch (_) {}
    ok(refuse16 && accepte15 && FA.AUTO_HEURE_MS === 3600000, 'mode auto : 15 messages/heure au plus (16 refusé)');
  }
  const srcIa = sansCommentaires(fs.readFileSync(path.join(R, 'src/favorisIa.js'), 'utf8'));
  ok(!/RYTHMES_FAVORIS|delaiRythme|parHeure|plafond|vinted_cadence|RESERVE_GESTES/i.test(srcIa), 'src/favorisIa.js ne touche à aucun plafond ni rythme');

  console.log('G. la copie de l’extension');
  {
    const bloc = (s) => { const m = /\/\/ <favoris-ia-regle>\n([\s\S]*?)\/\/ <\/favoris-ia-regle>/.exec(s); return m ? m[1] : null; };
    const ici = bloc(fs.readFileSync(path.join(R, 'src/favorisIa.js'), 'utf8'));
    ok(!!ici && !/^\s*(import|export)\b/m.test(ici), 'le bloc <favoris-ia-regle> existe, sans import ni export (recopiable)');
    const bg = path.join(R, 'vinted-sync-extension/background.js');
    const la = fs.existsSync(bg) ? bloc(fs.readFileSync(bg, 'utf8')) : null;
    if (la == null) console.log('  · pas encore recopié dans vinted-sync-extension/background.js (train extension)');
    else ok(la === ici, 'la copie de l’extension est identique');
  }
}

// ── LES MUTATIONS ──
const MUTATIONS = [
  ['9,99 € qui passe à l’IA', 'src/favorisIa.js', "return travail && travail.messageIa === true ? 'ia' : 'modele';", "return travail && travail.messageIa !== 0 ? 'ia' : 'modele';"],
  ['19,99 € qui reste au modèle', 'src/favorisIa.js', "return travail && travail.messageIa === true ? 'ia' : 'modele';", "return 'modele';"],
  ['échec de l’IA ⇒ texte vide', 'src/favorisIa.js', "return { texte: modele, source: 'modele', raison };", "return { texte: '', source: 'modele', raison };"],
  ['nombres inventés acceptés', 'src/favorisIa.js', "if (!permis.has(n.replace(',', '.'))) return null;", 'void permis;'],
  ['prix écrit accepté', 'src/favorisIa.js', "if (/€|\\$|£|\\beur(?:os?)?\\b|\\bprix\\b(?!_)/i.test(t.replace(/\\{prix_offre\\}/g, ''))) return null;", ''],
  ['le prix envoyé à l’IA', 'src/favorisIa.js', "'Taille : ' + (f.taille || '—'),", "'Taille : ' + (f.taille || '—'), 'Prix : ' + (f.prix || ''),"],
  ['le prix dans les faits', 'src/favorisIa.js', 'offre: !!(offre && Number(offre.prix) > 0),\n  };', 'offre: !!(offre && Number(offre.prix) > 0), prix: f.prix,\n  };'],
  ['un fait non borné', 'src/favorisIa.js', 'titre: fiaPropre(f.titre != null ? f.titre : f.article, FAVORI_IA.faitMax),', 'titre: String(f.titre),'],
  ['exemples non bornés', 'src/favorisIa.js', '.filter(Boolean).slice(0, FAVORI_IA.exemplesMax);', '.filter(Boolean);'],
  ['exemple démesuré', 'src/favorisIa.js', '  exempleMax: 220,', '  exempleMax: 5000,'],
  ['délai de l’IA sans borne', 'src/favorisIa.js', 'const brut = await fiaAvecDelai(m(demande), FAVORI_IA.delaiMs);', 'const brut = await m(demande);'],
  ['sortie serveur élargie', 'api/_lib/plan-regle.js', '  sortieFavori: 120,', '  sortieFavori: 2048,'],
  ['contexte permis côté serveur', 'api/_lib/ia-en-ligne.js', "if (sorte === 'favori' && (brut.length > FAVORI_IA.donneesMax || (c.contexte != null && c.contexte !== '') || (c.memoire != null && c.memoire !== ''))) return { erreur: 'taille' };", ''],
  ['favori compté en annonce (offert à 9,99 €)', 'api/_lib/ia-en-ligne.js', "reponse: 'reponse', favori: 'reponse' });", "reponse: 'reponse', favori: 'annonce' });"],
  ['messageIa toujours vrai', 'api/_lib/favoris.js', 'r.valeur.travail.messageIa=iaPermise(planGeste);', 'r.valeur.travail.messageIa=true;'],
  ['rythme raccourci', 'api/_lib/favoris-file.js', 'normal:Object.freeze([40000,90000])', 'normal:Object.freeze([20000,90000])'],
  ['16 messages par heure', 'src/favorisAuto.js', "entier(v.parHeure, 1, 15,", "entier(v.parHeure, 1, 30,"],
];
function arbreLie(dest) {
  // src/ et api/ (et api/_lib/) en LIENS, fichier par fichier ; le fichier muté est une vraie copie.
  for (const d of ['src', 'api', 'api/_lib']) {
    fs.mkdirSync(path.join(dest, d), { recursive: true });
    for (const n of fs.readdirSync(path.join(R, d))) {
      const cible = path.join(dest, d, n);
      if (fs.existsSync(cible)) continue;
      if (d === 'api' && n === '_lib') continue;
      fs.symlinkSync(path.join(R, d, n), cible);
    }
  }
  fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true });
  for (const n of ['package.json', 'vinted-sync-extension']) if (fs.existsSync(path.join(R, n))) fs.symlinkSync(path.join(R, n), path.join(dest, n));
}
function mutations() {
  let survivantes = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'favia-'));
    try {
      arbreLie(tmp);
      const src = fs.readFileSync(path.join(R, fichier), 'utf8');
      if (!src.includes(avant)) { console.log(`  ✗ mutation « ${nom} » : motif introuvable dans ${fichier}`); survivantes++; continue; }
      fs.unlinkSync(path.join(tmp, fichier));
      fs.writeFileSync(path.join(tmp, fichier), src.replace(avant, apres));
      const r = spawnSync(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', __filename], { env: { ...process.env, AUDIT_RACINE: tmp }, encoding: 'utf8', timeout: 120000 });
      const tue = r.status !== 0;
      console.log(`  ${tue ? '✓' : '✗'} mutation « ${nom} » ${tue ? 'rougit l’audit' : 'SURVIT'}`);
      if (!tue) survivantes++;
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  return survivantes;
}

(async () => {
  process.exitCode = 1;   // seul le bout du chemin dit vert : un audit coupé en route (promesse jamais résolue) reste rouge
  try { await audit(); } catch (e) { rouge++; console.log('  ✗ exception : ' + (e && e.stack || e)); }
  if (process.argv.includes('--mutation')) {
    if (rouge) { console.log(`\n${rouge} contrôle(s) rouge(s) avant les mutations.`); process.exit(1); }
    console.log('\nMutations :');
    const s = mutations();
    console.log(s ? `\n✗ ${s} mutation(s) survivante(s).` : `\n✓ les ${MUTATIONS.length} mutations rougissent l’audit.`);
    process.exit(s ? 1 : 0);
  }
  console.log(rouge ? `\n✗ ${rouge} contrôle(s) rouge(s).` : '\n✓ audit-favoris-ia : tout est vert.');
  process.exit(rouge ? 1 : 0);
})();
