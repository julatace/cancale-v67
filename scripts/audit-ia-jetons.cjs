#!/usr/bin/env node
// Audit : L'IA EN LIGNE MOINS CHÈRE PAR APPEL, LE MÊME RÉSULTAT (24 déc. 2026, lot ia-jetons). Récit :
// docs/passation/2026-12-24-ia-jetons.md. Mesure : scripts/mesure-ia-jetons.cjs.
// La VRAIE route (api/_lib/ia-en-ligne.js `routeIaEnLigne`) et la VRAIE lecture de secours (api/_lib/email-ia-secours.js
// `lireParIa`) sont EXÉCUTÉES avec un faux fournisseur (aucun réseau, aucune clé réelle) :
//   J1 RÉPONSES IDENTIQUES : la même demande du MÊME vendeur ⇒ un seul appel, le même texte ; le crédit est PRIS comme avant
//      (vrm_ia_prendre à chaque demande) et la dépense réservée rendue (vrm_ia_regler, réel 0) ; un AUTRE vendeur, un autre
//      article, d'autres données, une autre photo, `nouvelle: true` ⇒ un nouvel appel ; une panne n'est jamais gardée ;
//      sans `deps.cache` (le banc) ⇒ chaque demande appelle ; la mémoire expire (30 min) et reste bornée ;
//   J2 LE PLUS PETIT MODÈLE : une question à choix (`choix` dans une liste fermée) part sur gemini-2.5-flash-lite SEULEMENT
//      si le banc l'a dit PRÊT (réel, complet, consignes du jour) ; pas prêt, autres consignes, verdicts illisibles, ou une
//      demande qui n'est pas une question à choix ⇒ le modèle en service ; le propriétaire suit la même règle ;
//   J3 LA SORTIE AU BESOIN RÉEL : une question à choix est plafonnée bien sous l'ancien plafond ; un schéma non borné garde
//      l'ancien plafond ; jamais au-dessus ; marge plus large pour un Gemini 3 (réflexion minimale) ;
//   J4 E-MAILS : le même e-mail rejoué pour le même vendeur ⇒ un appel ; un autre vendeur ⇒ un autre appel ;
//   J5 les consignes (empreinte du banc) n'ont PAS changé : aucun verdict « PRÊT » n'est périmé par ce lot.
// `--mutation` : chaque garde réaffaiblie dans une COPIE ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
// L'empreinte des consignes au moment de ce lot (24 déc.) : la changer referme l'IA aux clients jusqu'au prochain banc.
// (24 déc., train app 7) Les consignes « prix » (ia-prix-propose) et « favori » (favoris-ia) changent l'empreinte EXPRÈS : l'IA en
// ligne reste fermée aux clients jusqu'à ce que Julien relance le banc qualité (Administration). Ce lot-ci (jetons) n'y touche pas.
const EMPREINTE_24DEC = 'c12f4a9701272156';

let verts = 0, rouges = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`  ${ok ? '✓' : '✗'} ${quoi}${!ok && detail ? ' — ' + detail : ''}`); };

const MUTATIONS = {
  'cle-sans-vendeur': ['api/_lib/ia-en-ligne.js', 'JSON.stringify([String(owner), d.consigne', 'JSON.stringify([String(""), d.consigne'],
  'cle-sans-donnees': ['api/_lib/ia-en-ligne.js', 'd.sortieMax, d.texte, d.schema || null,', 'd.sortieMax, d.schema || null,'],
  'cache-toujours': ['api/_lib/ia-en-ligne.js', "!(corps && corps.nouvelle === true) ? deps.cache : null", 'deps.cache'],
  'panne-gardee': ['api/_lib/ia-en-ligne.js', "      if (pris.data.credit === true) await Promise.resolve(deps.rpc('vrm_ia_rendre'", "      if (cache) cache.ecrire(cleC, 'panne', maintenant);\n      if (pris.data.credit === true) await Promise.resolve(deps.rpc('vrm_ia_rendre'"],
  'leger-sans-banc': ['api/_lib/ia-en-ligne.js', 'if (verdicts && iaOuverteDe(verdicts, MODELE_SIMPLE)) modele = MODELE_SIMPLE;', 'modele = MODELE_SIMPLE;'],
  'leger-partout': ['api/_lib/ia-en-ligne.js', 'if (questionSimple(d.schema) && modeleService !== MODELE_SIMPLE) {', 'if (modeleService !== MODELE_SIMPLE) {'],
  'sortie-sans-plafond': ['api/_lib/ia-en-ligne.js', 'return Math.max(64, Math.min(plafond, b + marge));', 'return Math.max(64, b + marge);'],
  'sortie-non-bornee': ['api/_lib/ia-en-ligne.js', "if (s.type === 'string') return Number.isFinite(s.maxLength) ? Math.ceil(s.maxLength / 2) + 2 : null;", "if (s.type === 'string') return Number.isFinite(s.maxLength) ? Math.ceil(s.maxLength / 2) + 2 : 20;"],
  'email-sans-vendeur': ['api/_lib/email-ia-secours.js', "JSON.stringify(['email', String(owner),", "JSON.stringify(['email', '',"],
  'regler-oublie': ['api/_lib/ia-en-ligne.js', 'if (deja) { sortie = { ok: true, texte: deja, usage: null }; reel = 0; }', 'if (deja) { sortie = { ok: true, texte: deja, usage: null }; }'],
};

const PROPRIO = '00000000-0000-4000-8000-0000000000aa';
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const FIN = '2099-12-31T00:00:00Z';
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9, 1, 2]).toString('base64');
const JPEG2 = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9, 3, 4]).toString('base64');
const SCHEMA_CHOIX = { type: 'object', properties: { choix: { type: 'string', enum: ['Baskets', 'Bottes', 'aucune'] } }, required: ['choix'] };
const SCHEMA_LIBRE = { type: 'object', properties: { titre: { type: 'string' }, description: { type: 'string' } }, required: ['titre'] };

async function verifier(racine) {
  const S = await import(pathToFileURL(path.join(racine, 'api', '_lib', 'ia-en-ligne.js')).href);
  const E = await import(pathToFileURL(path.join(racine, 'api', '_lib', 'email-ia-secours.js')).href);
  const pret = { pret: true, reel: true, complet: true, consignes: S.EMPREINTE_CONSIGNES };
  let T = Date.parse('2026-12-24T10:00:00Z'), prochain = 100;
  function banc({ cache = S.creerCacheIa ? S.creerCacheIa() : undefined, verdicts = { 'gemini-2.5-flash': pret, 'gemini-2.5-flash-lite': pret }, modele = 'gemini-2.5-flash', echec = false } = {}) {
    const appels = [], rpcs = [];
    // Un vendeur neuf par banc : le frein en mémoire par vendeur (debit-vendeur.js, horloge réelle) n'est pas ce qu'on mesure.
    const base = (prochain += 10);
    let u = uid(base + 1);
    const deps = {
      utilisateurDe: async () => ({ id: u }), proprietaire: async () => PROPRIO, palier: 'payant',
      verdictsBanc: async () => (typeof verdicts === 'function' ? verdicts() : verdicts),
      lireAbonnement: async () => ({ plan: 'pro', statut: 'active', fin_periode: FIN }),
      lireCompteurs: async () => ({ annonce: 0, reponse: 0 }), lireGlobal: async () => 0, lireAlertes: async () => 0,
      articleConnu: async () => true,
      rpc: async (nom, p) => { rpcs.push([nom, p]); return nom === 'vrm_ia_prendre' ? { ok: true, data: { ok: true, credit: true, utilise: 1 } } : { ok: true, data: true }; },
      fournisseur: async (d) => { appels.push(d); if (b.echec) return { ok: false, raison: 'http' }; return { ok: true, texte: JSON.stringify({ choix: 'Baskets', n: appels.length }), usage: { promptTokenCount: 300, candidatesTokenCount: 10 } }; },
      cle: 'AIzaCleDeTestJamaisReelle0000000000000', modele, maintenant: () => T,
    };
    if (cache !== null) deps.cache = cache;
    const b = { deps, appels, rpcs, echec, set vendeur(x) { u = x === PROPRIO ? x : uid(base + x); } };
    b.demande = async (corps) => {
      T += 61000;   // le débit par minute n'est pas ce qu'on mesure
      const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(o) { this.corps = o; return this; } };
      await S.routeIaEnLigne({ headers: {} }, res, { action: 'demande', sorte: 'categorie', article: 'num:A12', generation: 'gen' + Math.random().toString(36).slice(2, 10), texte: 'Item: baskets blanches', images: [JPEG], schema: SCHEMA_CHOIX, ...corps }, deps);
      return res;
    };
    return b;
  }

  // J1
  {
    const b = banc();
    const r1 = await b.demande({}), r2 = await b.demande({});
    const prises = b.rpcs.filter(([n]) => n === 'vrm_ia_prendre').length;
    const reglage = b.rpcs.filter(([n]) => n === 'vrm_ia_regler').map(([, p]) => p);
    dit(r1.code === 200 && r2.code === 200 && b.appels.length === 1 && r1.corps.texte === r2.corps.texte, 'J1 la même demande du même vendeur ⇒ UN appel au fournisseur, le même texte', `${r1.code} ${r2.code} appels=${b.appels.length}`);
    dit(prises === 2 && r2.corps.credit === true, 'J1 le crédit est pris comme avant (vrm_ia_prendre à chaque demande)', `prises=${prises}`);
    const dernier = reglage[reglage.length - 1];
    dit(!!dernier && dernier.p_reel === 0 && dernier.p_reserve > 0, 'J1 réponse en mémoire ⇒ la dépense réservée est rendue (réel 0)', JSON.stringify(reglage));
    b.vendeur = 2; await b.demande({});
    dit(b.appels.length === 2, 'J1 cloisonné : un AUTRE vendeur, même demande ⇒ un nouvel appel', `appels=${b.appels.length}`);
    b.vendeur = 1;
    await b.demande({ article: 'num:A13' }); const a1 = b.appels.length;
    await b.demande({ texte: 'Item: bottes noires' }); const a2 = b.appels.length;
    await b.demande({ images: [JPEG2] }); const a3 = b.appels.length;
    await b.demande({ nouvelle: true }); const a4 = b.appels.length;
    dit(a1 === 3 && a2 === 4 && a3 === 5 && a4 === 6, 'J1 autre article, autres données, autre photo, `nouvelle: true` ⇒ un nouvel appel chacun', `${a1} ${a2} ${a3} ${a4}`);
    const bp = banc(); bp.echec = true; const p1 = await bp.demande({}); bp.echec = false; const p2 = await bp.demande({});
    dit(p1.code === 502 && p2.code === 200 && bp.appels.length === 2, 'J1 une panne n’est jamais gardée : la demande suivante rappelle le fournisseur', `${p1.code} ${p2.code} appels=${bp.appels.length}`);
    const sans = banc({ cache: null }); await sans.demande({}); await sans.demande({});
    dit(sans.appels.length === 2, 'J1 sans `deps.cache` (le banc qualité) ⇒ chaque demande appelle le fournisseur', `appels=${sans.appels.length}`);
    const c = S.creerCacheIa ? S.creerCacheIa({ max: 3, ttlMs: 1000 }) : null;
    if (c) { c.ecrire('a', 'x', 0); dit(c.lire('a', 500) === 'x' && c.lire('a', 1501) === null, 'J1 la mémoire expire'); for (const k of ['b', 'c', 'd', 'e']) c.ecrire(k, 'y', 0); dit(c.taille === 3, 'J1 la mémoire reste bornée', String(c.taille)); }
    else { dit(false, 'J1 la mémoire expire', 'creerCacheIa absente'); dit(false, 'J1 la mémoire reste bornée', 'creerCacheIa absente'); }
    const aiJs = fs.readFileSync(path.join(racine, 'api', 'ai.js'), 'utf8'), moteur = path.join(racine, 'scripts', 'ia-qualite', 'moteur.mjs');
    dit(aiJs.includes('cache: CACHE_IA') && !/cache\s*:/.test(fs.readFileSync(path.join(racine, 'api', '_lib', 'ia-banc.js'), 'utf8')) && (!fs.existsSync(moteur) || !/cache\s*:/.test(fs.readFileSync(moteur, 'utf8'))),
      'J1 la route de production a la mémoire ; le banc qualité n’en a pas (chaque cas va au vrai modèle)');
  }
  // J2
  {
    const cas = async (opts, corps = {}) => { const b = banc(opts); await b.demande(corps); return b.appels[0] ? b.appels[0].modele : '—'; };
    dit(await cas({}) === 'gemini-2.5-flash-lite', 'J2 question à choix + banc PRÊT pour flash-lite ⇒ flash-lite');
    dit(await cas({ verdicts: { 'gemini-2.5-flash': pret, 'gemini-2.5-flash-lite': { ...pret, pret: false } } }) === 'gemini-2.5-flash', 'J2 flash-lite PAS PRÊT ⇒ le modèle en service');
    dit(await cas({ verdicts: { 'gemini-2.5-flash': pret, 'gemini-2.5-flash-lite': { ...pret, consignes: 'autre' } } }) === 'gemini-2.5-flash', 'J2 verdict flash-lite d’autres consignes ⇒ le modèle en service');
    dit(await cas({ verdicts: { 'gemini-2.5-flash': pret, 'gemini-2.5-flash-lite': { ...pret, reel: false } } }) === 'gemini-2.5-flash', 'J2 verdict à blanc ⇒ le modèle en service');
    dit(await cas({}, { sorte: 'annonce', schema: SCHEMA_LIBRE }) === 'gemini-2.5-flash', 'J2 une demande qui n’est pas une question à choix ⇒ le modèle en service');
    dit(await cas({}, { schema: { type: 'object', properties: { choix: { type: 'string' } } } }) === 'gemini-2.5-flash', 'J2 un `choix` sans liste fermée ⇒ le modèle en service');
    // Le propriétaire passe la porte du banc ; pour lui, les verdicts sont lus pour le choix du modèle (illisibles ⇒ service).
    const bp = banc({ verdicts: () => undefined }); bp.vendeur = PROPRIO; const rp = await bp.demande({});
    dit(rp.code === 200 && bp.appels[0] && bp.appels[0].modele === 'gemini-2.5-flash', 'J2 verdicts illisibles (propriétaire) ⇒ le modèle en service, l’appel part quand même', `${rp.code} ${bp.appels[0] && bp.appels[0].modele}`);
    const bq = banc(); bq.vendeur = PROPRIO; await bq.demande({});
    dit(bq.appels[0] && bq.appels[0].modele === 'gemini-2.5-flash-lite', 'J2 propriétaire, flash-lite PRÊT ⇒ flash-lite');
    dit(await cas({ modele: 'gemini-2.5-flash-lite' }) === 'gemini-2.5-flash-lite', 'J2 le modèle en service est déjà flash-lite ⇒ inchangé');
  }
  // J3
  {
    const plafond = (opts, corps) => { const b = banc(opts); return b.demande(corps).then((r) => (b.appels[0] ? b.appels[0].sortieMax : 'code ' + r.code + ' ' + JSON.stringify(r.corps))); };
    const ancien = 2048;
    const choix = await plafond({}, {});
    dit(Number.isFinite(choix) && choix <= 400 && choix >= 64, 'J3 une question à choix : sortie plafonnée au besoin (≤ 400 jetons, contre 2 048)', String(choix));
    dit(await plafond({}, { sorte: 'annonce', schema: SCHEMA_LIBRE }) === ancien, 'J3 un schéma non borné garde l’ancien plafond (2 048)');
    const long = { type: 'object', properties: { t: { type: 'string', maxLength: 50000 } } };
    dit(await plafond({}, { sorte: 'annonce', schema: long }) === ancien, 'J3 jamais au-dessus de l’ancien plafond');
    const g3 = await plafond({ modele: 'gemini-3-flash-preview', verdicts: { 'gemini-3-flash-preview': pret } }, {});
    dit(Number.isFinite(g3) && g3 > choix && g3 <= ancien, 'J3 Gemini 3 (réflexion minimale) : marge plus large, toujours sous l’ancien plafond', `${g3} vs ${choix}`);
    const rep = await plafond({}, { sorte: 'reponse', article: 'conv:123', images: [], schema: { type: 'object', properties: { texte: { type: 'string', maxLength: 400 } } } });
    dit(rep === 400, 'J3 une réponse garde son plafond (400) quand le schéma en demande autant', String(rep));
  }
  // J4
  {
    const appels = [];
    const cache = S.creerCacheIa ? S.creerCacheIa() : undefined;
    const deps = {
      allumee: true, choixVendeur: async () => true, cle: 'AIzaCleDeTestJamaisReelle0000000000000', palier: 'payant', modele: 'gemini-2.5-flash', cache,
      verdictsBanc: async () => ({ 'gemini-2.5-flash': pret }),
      fournisseur: async (d) => { appels.push(d); return { ok: true, texte: JSON.stringify({ code: '', suivi: 'XY123456789FR', lieu: '', limite: '', transaction: '', montant: '' }) }; },
      lireAbonnement: async () => ({ plan: 'pro', statut: 'active', fin_periode: FIN }), prendrePlafond: async () => ({ ok: true }), lireGabarit: async () => null,
      consigner: async () => {}, maintenant: () => Date.parse('2026-12-24T10:00:00Z'),
    };
    const mail = { from: 'noreply@colissimo.fr', subject: 'Votre colis est en route', texte: 'Bonjour, votre colis XY123456789FR est en route vers votre point de retrait. Merci.', connus: {}, recuLe: '2026-12-24T09:00:00Z' };
    const a = await E.lireParIa({ ...mail, owner: uid(7) }, deps), b2 = await E.lireParIa({ ...mail, owner: uid(7) }, deps);
    dit(a.appele === true && b2.appele === true && appels.length === 1 && JSON.stringify(a.champs) === JSON.stringify(b2.champs), 'J4 le même e-mail rejoué pour le même vendeur ⇒ un seul appel, la même lecture', `${a.raison || ''} appels=${appels.length}`);
    await E.lireParIa({ ...mail, owner: uid(8) }, deps);
    dit(appels.length === 2, 'J4 un autre vendeur ⇒ un autre appel (cloisonné)', `appels=${appels.length}`);
  }
  // J5
  dit(S.EMPREINTE_CONSIGNES === EMPREINTE_24DEC, 'J5 les consignes du serveur n’ont pas changé (aucun verdict PRÊT périmé)', S.EMPREINTE_CONSIGNES);
}

async function principal() {
  if (process.argv.includes('--mutation')) {
    let toutRouge = true;
    for (const [nom, [fichier, avant, apres]] of Object.entries(MUTATIONS)) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'iaj-'));
      fs.cpSync(path.join(R, 'api'), path.join(dir, 'api'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const f = path.join(dir, fichier), src = fs.readFileSync(f, 'utf8');
      if (!src.includes(avant)) { console.log(`  ✗ mutation ${nom} : texte introuvable`); toutRouge = false; continue; }
      fs.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: dir }, encoding: 'utf8' });
      const rouge = r.status !== 0;
      console.log(`  ${rouge ? '✓' : '✗'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
      if (!rouge) toutRouge = false;
      fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(toutRouge ? '\naudit-ia-jetons --mutation : chaque mutation rougit' : '\naudit-ia-jetons --mutation : une mutation passe');
    process.exit(toutRouge ? 0 : 1);
  }
  try { await verifier(R); } catch (e) { dit(false, 'l’audit a pu s’exécuter', e && e.message); }
  console.log(`\naudit-ia-jetons : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
}
principal();
