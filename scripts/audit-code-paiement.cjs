// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « J'AI UN CODE » AU PAIEMENT, LE KIT ET LA VISITE DU CRÉATEUR (24 déc. 2026)
//  Julien (23 déc., 15 h 18) : « que mon pote puisse comprendre absolument tout ». Exécute les VRAIES règles
//  (src/abonnement/codePaiement.js) contre un faux serveur, puis lit les sources :
//    C  le code tapé : majuscules, sous-code à tiret ; trop court ⇒ aucune requête ; le serveur dit la sorte et le nom
//       (route EXISTANTE `mode=affiliation&quoi=code`) ; « pas su » n'est jamais « oui » ;
//    P  au paiement : la sorte choisit SA route de rattachement existante (créateur ⇒ mode=partenaire, parrain ⇒
//       mode=parrainage) ; code inconnu / pas su ⇒ refus SANS aucune écriture et sans Stripe ; déjà rattaché ⇒ paie ;
//       rattaché ⇒ le prix est relu avant de payer ; chaque refus a SA phrase (5 langues) ;
//    A  l'app : `ouvrirStripe` passe par `presenterCode` et s'arrête sur un refus ; le champ du paiement dit le verdict ;
//       12 fonctions api/ au plus (aucune ajoutée) ;
//    K  le kit : QR dessiné dans la page (qrcode-generator, aucune adresse distante), PNG local, trois textes avec le lien,
//       le code et la mention de la loi (5 langues) ; rendu sur la page du créateur ; l'IBAN jamais relu en clair ;
//    V  la visite : 5 étapes au plus, une fois (`vrm_pp_visite`), refermable, phrases de 8 mots au plus.
//  `--prouve` : mutations (route unique, refus qui paie quand même, pas-su pris pour oui, QR distant…) ⇒ rouge exigé.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { sansCommentaires } = require('./_mutations-audit.cjs');

if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  prouver(__filename, path.join(__dirname, '..'), {
    'une seule route pour les deux sortes': [['src/abonnement/codePaiement.js', "(sorte === 'parrain' ? '/api/compte?mode=parrainage' :", "(sorte === 'parrain' ? '/api/compte?mode=partenaire' :"]],
    'pas su pris pour oui': [['src/abonnement/codePaiement.js', "    if (v.etat !== 'ok') return { suite: 'refus', cle: 'paiement.code.refus.pas-su' };\n", "    if (v.etat !== 'ok') return { suite: 'payer' };\n"]],
    'refus qui paie quand même': [['src/App.jsx', "      if (pc.suite === 'refus') return tr(pc.cle);\n", '']],
    'refus muet (toujours la même phrase)': [['src/abonnement/codePaiement.js', "export const cleRefusCode = (raison) => 'paiement.code.refus.' + (RAISONS_DITES.includes(raison) ? raison : 'autre');", "export const cleRefusCode = () => 'paiement.code.refus.autre';"]],
    'code court envoyé au serveur': [['src/abonnement/codePaiement.js', "  if (c.replace(/-/g, '').length < 3) return { etat: 'court' };\n", '']],
    'sous-code à tiret coupé': [['src/abonnement/codePaiement.js', ".replace(/[^A-Z0-9-]/g, '')", ".replace(/[^A-Z0-9]/g, '')"]],
    'QR par un service distant': [['src/qr/QrLien.jsx', '<rect width={c} height={c} fill="#fff"/><path d={cases.d} fill="#111"/>', '<image href={"https://api.qrserver.com/v1/create-qr-code/?data=" + encodeURIComponent(texte)} width={c} height={c}/>']],
    'kit absent de la page': [['src/VuePartenaire.jsx', "      {R.type !== 'interne' ? <KitCreateur lien={R.lien} code={R.code}/> : null}\n", '']],
    'visite à chaque visite': [['src/affiliation/KitCreateur.jsx', "    if (!pret || visiteVue()) return undefined;", '    if (!pret) return undefined;']],
  });
  return;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + String(d).slice(0, 240) : ''}`); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

(async () => {
  const M = await import(pathToFileURL(path.join(R, 'src', 'abonnement', 'codePaiement.js')).href);
  // ── C : le code tapé, le verdict du serveur ─────────────────────────────────
  dit(M.codeSaisi(' leo-tiktok ') === 'LEO-TIKTOK' && M.codeSaisi('k7qm 2rta') === 'K7QM2RTA' && M.codeSaisi('--é@x') === 'X' && M.codeSaisi('A'.repeat(60)).length === 40,
    'C1 le code tapé : majuscules, sous-code à tiret gardé, 40 signes au plus', [M.codeSaisi(' leo-tiktok '), M.codeSaisi('k7qm 2rta'), M.codeSaisi('--é@x')].join('|'));
  const urls = [];
  const serveur = (rep) => async (u) => { urls.push(u); if (rep === 'jette') throw new Error('coupé'); return { ok: rep.status === 200, status: rep.status, json: async () => rep.j }; };
  const vCourt = await M.lireVerdictCode('LE', serveur({ status: 200, j: { ok: true, sorte: 'partenaire' } }));
  dit(vCourt.etat === 'court' && urls.length === 0, 'C2 un code trop court ne part pas au serveur', JSON.stringify(vCourt) + ' ' + urls.length);
  const vLeo = await M.lireVerdictCode('leo', serveur({ status: 200, j: { ok: true, sorte: 'partenaire', code: 'LEO', lien: 'LEO', nom: 'Leo' } }));
  dit(vLeo.etat === 'ok' && vLeo.sorte === 'partenaire' && vLeo.nom === 'Leo' && /mode=affiliation&quoi=code&c=LEO$/.test(urls[urls.length - 1]),
    'C3 le serveur dit la sorte et le nom (route existante mode=affiliation&quoi=code)', JSON.stringify(vLeo) + ' ' + urls[urls.length - 1]);
  const vPar = await M.lireVerdictCode('K7QM2RTA', serveur({ status: 200, j: { ok: true, sorte: 'parrain', code: 'K7QM2RTA', nom: null } }));
  dit(vPar.etat === 'ok' && vPar.sorte === 'parrain' && vPar.nom === null, 'C4 un code de parrainage est reconnu comme tel', JSON.stringify(vPar));
  const vInc = await M.lireVerdictCode('ZZZZ', serveur({ status: 200, j: { ok: true, inconnu: true } }));
  const v503 = await M.lireVerdictCode('ZZZZ', serveur({ status: 503, j: { ok: false, raison: 'pas-su' } }));
  const vJet = await M.lireVerdictCode('ZZZZ', serveur('jette'));
  const vBiz = await M.lireVerdictCode('ZZZZ', serveur({ status: 200, j: { ok: true, sorte: 'autre' } }));
  dit(vInc.etat === 'inconnu' && v503.etat === 'pasSu' && vJet.etat === 'pasSu' && vBiz.etat === 'pasSu',
    'C5 inconnu se dit ; serveur muet, coupé ou réponse étrange ⇒ « pas su », jamais « oui »', [vInc.etat, v503.etat, vJet.etat, vBiz.etat].join('|'));
  dit(M.phraseVerdict({ etat: 'ok', sorte: 'partenaire', nom: 'Leo' }).cle === 'paiement.code.okCreateur' && M.phraseVerdict({ etat: 'ok', sorte: 'parrain' }).cle === 'paiement.code.okParrain'
      && M.phraseVerdict({ etat: 'pasSu' }).cle === 'paiement.code.pasSuEncore' && M.phraseVerdict({ etat: 'inconnu' }).cle === 'paiement.code.inconnu' && M.phraseVerdict(undefined) === null,
    'C6 chaque verdict a SA phrase sous le champ');

  // ── P : au paiement ──────────────────────────────────────────────────────────
  const joue = async (code, sorte, reponse, verdict) => {
    const appels = [];
    const appeler = async (url, corps) => { appels.push({ url, corps }); return reponse; };
    const r = await M.presenterCode(code, sorte, { appeler, verdict: verdict || (async () => ({ etat: 'pasSu' })) });
    return { r, appels };
  };
  let x = await joue('LEO', 'partenaire', { ok: true, status: 200, j: { ok: true } });
  dit(x.r.suite === 'relire' && x.appels.length === 1 && x.appels[0].url === '/api/compte?mode=partenaire' && x.appels[0].corps.action === 'rattacher' && x.appels[0].corps.code === 'LEO',
    'P1 code créateur ⇒ mode=partenaire (rattacher), rattaché ⇒ le prix est relu avant de payer', JSON.stringify(x));
  x = await joue('K7QM2RTA', null, { ok: true, status: 200, j: { ok: true } }, async () => ({ etat: 'ok', sorte: 'parrain' }));
  dit(x.r.suite === 'relire' && x.appels.length === 1 && x.appels[0].url === '/api/compte?mode=parrainage',
    'P2 code de parrainage (sorte relue au toucher) ⇒ mode=parrainage', JSON.stringify(x));
  x = await joue('ZZZZ', null, { ok: true, status: 200, j: { ok: true } }, async () => ({ etat: 'inconnu' }));
  const y = await joue('ZZZZ', null, { ok: true, status: 200, j: { ok: true } }, async () => ({ etat: 'pasSu' }));
  dit(x.r.suite === 'refus' && x.r.cle === 'paiement.code.refus.inconnu' && x.appels.length === 0 && y.r.suite === 'refus' && y.r.cle === 'paiement.code.refus.pas-su' && y.appels.length === 0,
    'P3 code inconnu ou pas vérifié ⇒ refus dit, AUCUNE écriture, Stripe pas ouvert', JSON.stringify([x, y]));
  x = await joue('LEO', 'partenaire', { ok: false, status: 409, j: { ok: false, raison: 'deja-rattache' } });
  const z = await joue('K7QM2RTA', 'parrain', { ok: false, status: 409, j: { ok: false, raison: 'deja-parraine' } });
  dit(x.r.suite === 'payer' && z.r.suite === 'payer', 'P4 compte déjà rattaché (créateur ou parrain) ⇒ le prix affiché est déjà le bon, il paie');
  const refus = {};
  for (const raison of ['ancien', 'soi-meme', 'deja-client', 'ferme', 'pause', 'vinted-deja-vu', 'session', 'ecriture', 'bizarre']) refus[raison] = (await joue('LEO', 'partenaire', { ok: false, status: 409, j: { ok: false, raison } })).r;
  dit(Object.entries(refus).every(([k, r]) => r.suite === 'refus' && r.cle === 'paiement.code.refus.' + (k === 'bizarre' ? 'autre' : k)), 'P5 chaque refus du serveur a SA phrase (inconnue ⇒ « autre »)', JSON.stringify(refus));
  x = await joue('LEO', 'partenaire', { ok: false, status: 0, j: null });
  dit(x.r.suite === 'refus' && x.r.cle === 'paiement.code.refus.pas-su', 'P6 réseau coupé ⇒ « pas vérifié, rien payé »', JSON.stringify(x.r));
  x = await joue('', null, { ok: true });
  dit(x.r.suite === 'payer' && x.appels.length === 0, 'P7 sans code : rien n’est appelé, il paie');
  // Les phrases : chaque clé dans les cinq langues.
  const cles = ['paiement.code.ouvrir', 'paiement.code.champ', 'paiement.code.exemple', 'paiement.code.verif', 'paiement.code.okCreateur', 'paiement.code.okCreateurSansNom', 'paiement.code.okParrain', 'paiement.code.inconnu', 'paiement.code.pasSuEncore', 'paiement.code.applique',
    ...[...M.RAISONS_DITES, 'autre'].map((r) => 'paiement.code.refus.' + r)];
  const manque = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${L}.js`); for (const k of cles) if (!t.includes(`"${k}":`)) manque.push(L + ':' + k); }
  dit(!manque.length, `P8 les ${cles.length} phrases du code au paiement, en 5 langues`, manque.join(', '));

  // ── A : l'app ────────────────────────────────────────────────────────────────
  // (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : son texte entier, chaque morceau recollé à sa place (tel qu'écrit, `tr()` gardés).
  const app = sansCommentaires(require('./_source-app.cjs').sourceAppCode(R));
  const io = app.search(/^async function ouvrirStripe\(/m);
  const os_ = io >= 0 ? app.slice(io, app.indexOf('\n}\n', io)) : '';
  const iRefus = os_.indexOf("if (pc.suite === 'refus') return tr(pc.cle);"), iStripe = os_.indexOf('/api/compte?mode=${mode}');
  dit(/presenterCode\(CODE_CREATEUR_TAPE\.v, CODE_CREATEUR_TAPE\.sorte, \{ appeler \}\)/.test(os_) && iRefus > 0 && iStripe > iRefus,
    'A1 ouvrirStripe présente le code AVANT Stripe et s’arrête sur un refus');
  const cg = app.slice(app.indexOf('function CaseCgv('), app.indexOf('function CaseCgv(') + 6000);
  dit(/lireVerdictCode\(code\)/.test(cg) && /data-code-paiement-champ=""/.test(cg) && /data-code-paiement-phrase=""/.test(cg) && /tr\('paiement\.code\.ouvrir'\)/.test(cg) && /codeSaisi\(ev\.target\.value\)/.test(cg),
    'A2 le champ « J’ai un code » du paiement dit le verdict du serveur pendant la frappe');
  const fonctions = fs.readdirSync(path.join(R, 'api')).filter((f) => /\.js$/.test(f));
  dit(fonctions.length <= 12, `A3 ${fonctions.length} fonctions api/ (12 au plus, aucune ajoutée)`, fonctions.join(', '));
  const cp = sansCommentaires(lire('src/abonnement/codePaiement.js'));
  dit(!/import /.test(cp) && !/stripe\.com|mode=checkout/.test(cp), 'A4 la règle est pure et n’ouvre jamais le paiement elle-même');

  // ── K : le kit ───────────────────────────────────────────────────────────────
  const qr = sansCommentaires(lire('src/qr/QrLien.jsx')), kit = sansCommentaires(lire('src/affiliation/KitCreateur.jsx')), vue = sansCommentaires(lire('src/VuePartenaire.jsx'));
  dit(/from 'qrcode-generator'/.test(qr) && !/https?:\/\//.test(qr) && !/https?:\/\//.test(kit) && /<path d=\{cases\.d\}/.test(qr), 'K1 le QR est dessiné dans la page (qrcode-generator), aucune adresse distante');
  dit(/toBlob\(/.test(qr) && /pngQr\(lien, 1024\)/.test(kit) && /a\.download = `VRM-QR-\$\{code\}\.png`/.test(kit), 'K2 le QR se télécharge en PNG dessiné localement');
  const pr = sansCommentaires(lire('src/parrainage/EcranParrainage.jsx'));
  dit(/QrLienCommun/.test(pr) && !/from 'qrcode-generator'/.test(pr), 'K3 Parrainage et kit : UNE pièce de QR (src/qr/QrLien.jsx)');
  const kt = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${L}/affiliation.js`);
    for (const s of ['story', 'post', 'message']) {
      const m = new RegExp(`"affl\\.kit\\.texte\\.${s}": "([^"]*)"`).exec(t);
      if (!m || !m[1].includes('{lien}') || !m[1].includes('{code}')) kt.push(`${L}:${s}`);
    }
    for (const k of ['affl.kit.titre', 'affl.kit.qr.telecharger', 'affl.kit.copier', 'affl.visite.revoir']) if (!t.includes(`"${k}":`)) kt.push(`${L}:${k}`);
  }
  dit(!kt.length, 'K4 trois textes prêts à coller, chacun avec {lien} et {code}, en 5 langues', kt.join(', '));
  const frA = lire('src/i18n/langues/fr/affiliation.js');
  dit(/"affl\.kit\.texte\.story": "[^"]*Collaboration commerciale/.test(frA) && /"affl\.kit\.texte\.post": "[^"]*Collaboration commerciale/.test(frA) && /"affl\.kit\.texte\.message": "[^"]*lien partenaire/.test(frA),
    'K5 chaque texte dit qu’il est une collaboration (loi du 9 juin 2023)');
  dit(/<KitCreateur lien=\{R\.lien\} code=\{R\.code\}\/>/.test(vue) && /data-visite-createur="lien"/.test(vue) && /<VisiteCreateur pret\/>/.test(vue), 'K6 le kit et la visite sont rendus sur la page du créateur');
  const outils = sansCommentaires(lire('src/affiliation/OutilsLien.jsx'));
  dit(/lu\.iban\.masque/.test(outils) && !/iban-voir/.test(outils + kit + vue), 'K7 l’IBAN : la page ne lit que les 4 derniers signes (jamais `iban-voir`)');

  // ── V : la visite ────────────────────────────────────────────────────────────
  const etapes = (/ETAPES_VISITE_CREATEUR = Object\.freeze\(\[([\s\S]*?)\]\);/.exec(kit) || [])[1] || '';
  const n = (etapes.match(/\{ cle: '/g) || []).length;
  dit(n >= 3 && n <= 5, `V1 ${n} étapes (3 à 5)`);
  dit(/localStorage\.getItem\(CLE_VISITE_CREATEUR\)/.test(kit) && /CLE_VISITE_CREATEUR = 'vrm_pp_visite'/.test(kit) && /if \(raison !== 'rien'\) noterVue\(\)/.test(kit) && /if \(!pret \|\| visiteVue\(\)\) return undefined;/.test(kit),
    'V2 une seule fois sur ce navigateur : notée vue à la fermeture (sauf rien à montrer)');
  const vb = sansCommentaires(lire('src/VisiteBulles.jsx'));
  dit(/<VisiteBulles etapes=\{etapes\} ecran="createur" pageLongue onTerminer=\{fin\}\/>/.test(kit) && /data-visite-passer=""/.test(vb) && /e\.key === 'Escape'/.test(vb) && /pageLongue \? elementPresent : elementVisible/.test(vb),
    'V3 refermable (Passer, Échap, dehors) : la bulle de VRM, en page longue');
  const longs = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${L}/affiliation.js`);
    for (const m of t.matchAll(/"affl\.visite\.[a-z]+\.p": "([^"]*)"/g)) if (m[1].split(/\s+/).filter(Boolean).length > 8) longs.push(`${L}: ${m[1]}`);
  }
  dit(!longs.length, 'V4 une phrase de 8 mots au plus par étape, en 5 langues', longs.join(' | '));
  console.log(`\n${ko ? '❌' : '✅'} audit-code-paiement : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
