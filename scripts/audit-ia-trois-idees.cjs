#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-ia-trois-idees (22 déc. 2026) — les trois conseils validés par Julien : src/iaConseils/.
//  EXÉCUTE les trois règles pures sur des données FICTIVES (rien de la base) :
//    A. signauxArnaque / estSuspect : vrais signaux (5 langues), messages normaux muets, ses propres messages jamais lus,
//       une conversation suspecte ⇒ estSuspect vrai (aucune réponse automatique), un douteux écarté par l'IA de Chrome ⇒ faux ;
//       une seule notification par conversation.
//    H. meilleuresHeures : moins de MIN_VENTES ventes ⇒ AUCUN conseil (et c'est dit) ; un créneau qui se vend vite est trouvé
//       avec sa preuve ; pas de date de mise en ligne ⇒ la vente n'est pas mesurée ; moment tiré au hasard DANS le créneau.
//    P. meilleurePhoto : une photo nette, entière, sur fond uni passe devant une photo floue et coupée ; rien de proposé si la
//       couverture est déjà la meilleure ; l'ordre d'origine n'est pas modifié en place.
//    I. aucune IA en ligne : aucun fetch / route /api/ai dans src/iaConseils ; le second avis ne part que si le modèle de Chrome
//       est DÉJÀ prêt, et jamais par le réseau.
//  `--racine <dossier>` : juge un autre arbre (git archive origin/main ⇒ rouge : les règles n'existent pas).
//  `--mutations` : recopie les règles, les affaiblit une par une, et exige qu'au moins un contrôle rougisse à chaque fois.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const argv = process.argv.slice(2);
const iR = argv.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(argv[iR + 1]) : path.resolve(__dirname, '..');

async function controles(racine) {
  const res = [];
  const ok = (id, cond, quoi) => res.push({ id, ok: !!cond, quoi });
  const imp = async (rel) => import(pathToFileURL(path.join(racine, rel)).href + '?t=' + Date.now() + Math.random());
  let S, H, P, A;
  try {
    S = await imp('src/iaConseils/signauxArnaque.js');
    H = await imp('src/iaConseils/meilleuresHeures.js');
    P = await imp('src/iaConseils/meilleurePhoto.js');
    A = await imp('src/iaConseils/avisChrome.js');
  } catch (e) { ok('X0', false, 'les règles se chargent (' + String(e.message).slice(0, 80) + ')'); return res; }

  // ── A. ARNAQUES ──
  const un = (t) => S.signauxArnaque([{ t, deMoi: false }]);
  const forts = {
    fauxLivraison: ['Bonjour, il y a un problème avec la livraison, cliquez sur le lien pour confirmer', 'There is a problem with the delivery, please click the link and pay the fee',
      'Hay un problema con el envío, haz clic en el enlace', 'C’è un problema con la spedizione, clicca il link', 'Es gibt ein Problem mit dem Versand, bitte klicke den Link'],
    horsEtiquette: ['Envoie-le par la poste sans l’étiquette Vinted', 'Please send it without the Vinted label', 'Envíalo sin la etiqueta de Vinted', 'Spediscilo senza etichetta Vinted', 'Schick es ohne Etikett von Vinted'],
    horsPlateforme: ['Ajoute-moi sur WhatsApp', 'Text me on WhatsApp please'],
    paiementHors: ['Je te paie par PayPal entre amis', 'Te pago por Bizum'],
    codeSms: ['Donne-moi le code que tu as reçu par SMS'],
    lienRaccourci: ['regarde ici bit.ly/abc123'],
  };
  for (const [id, l] of Object.entries(forts)) for (const t of l) {
    const r = un(t);
    ok('A1', r.niveau === 'prudence' && r.signaux.includes(id), `« ${t.slice(0, 50)} » ⇒ prudence, signal ${id} (lu : ${r.niveau} ${r.signaux.join(',')})`);
  }
  const normaux = ['Bonjour, elle taille grand ?', 'Je peux passer la commande ce soir, merci !', 'Is it still available?', 'Envío rápido por favor', 'Super, merci pour l’envoi rapide', 'Ist der Schuh noch da?', 'Il colis è arrivato, grazie'];
  for (const t of normaux) { const r = un(t); ok('A2', r.niveau === 'aucun', `message normal muet : « ${t} » (lu : ${r.niveau} ${r.signaux.join(',')})`); }
  const r3 = S.signauxArnaque([{ t: 'Ajoute-moi sur WhatsApp 0612345678', deMoi: true }, { t: 'Ajoute-moi sur WhatsApp', deMoi: null }]);
  ok('A3', r3.niveau === 'aucun', 'ses propres messages et ceux d’auteur pas su ne sont jamais lus');
  ok('A4', un('C’est urgent, dernière chance').niveau === 'douteux', 'un seul signal faible ⇒ douteux');
  const recent = { inscritLe: Date.now() - 5 * 86400000, avis: 0 };
  ok('A5', S.signauxArnaque({ messages: [{ t: 'urgent svp', deMoi: false }], acheteur: recent }).niveau === 'prudence', 'deux faibles (pression + compte neuf sans avis) ⇒ prudence');
  ok('A6', S.signauxArnaque({ messages: [{ t: 'urgent svp', deMoi: false }], acheteur: { inscritLe: null, avis: 0 } }).signaux.indexOf('compteRecent') < 0, 'compte pas su ⇒ aucun signal « compte neuf »');
  // estSuspect : la porte de l'automatisme de réponse.
  ok('A7', S.estSuspect([{ t: 'Ajoute-moi sur WhatsApp', deMoi: false }]) === true, 'conversation suspecte ⇒ estSuspect vrai (aucune réponse automatique)');
  ok('A8', S.estSuspect([{ t: 'urgent svp', deMoi: false }]) === true, 'douteux sans second avis ⇒ estSuspect vrai (dans le doute, Julien répond)');
  ok('A9', S.estSuspect([{ t: 'urgent svp', deMoi: false }], { avisIA: 'normal' }) === false, 'douteux écarté par l’IA de Chrome ⇒ estSuspect faux');
  ok('A10', S.estSuspect([{ t: 'Ajoute-moi sur WhatsApp', deMoi: false }], { avisIA: 'normal' }) === true, 'l’IA ne lève jamais un signal fort');
  ok('A11', S.estSuspect([{ t: 'Bonjour, dispo ?', deMoi: false }], { avisIA: 'arnaque' }) === false, 'l’IA ne lit pas une conversation sans signal');
  ok('A12', S.estSuspect([{ t: 'Bonjour, dispo ?', deMoi: false }]) === false, 'conversation normale ⇒ estSuspect faux');
  const dites = new Set(); const rp = un('Ajoute-moi sur WhatsApp');
  const n1 = S.notificationArnaque('c1', rp, dites); if (n1) dites.add('c1');
  ok('A13', !!n1 && S.notificationArnaque('c1', rp, dites) === null, 'une seule notification par conversation');
  ok('A14', S.notificationArnaque('c2', un('urgent'), dites) === null, 'aucune notification pour un simple doute');

  // ── H. MEILLEURE HEURE ──
  const J = 86400000;
  const dim19 = new Date(2026, 9, 4, 19, 0).getTime();   // dimanche 19 h (heure locale)
  const ventes = [];
  for (let i = 0; i < 10; i++) ventes.push({ item: 'a' + i, enLigne: dim19 + i * 7 * J, ts: dim19 + i * 7 * J + 5 * J });
  for (let i = 0; i < 15; i++) { const pub = new Date(2026, 9, 6 + (i % 5), 9, 0).getTime() + Math.floor(i / 5) * 7 * J; ventes.push({ item: 'b' + i, enLigne: pub, ts: pub + 12 * J }); }
  const r = H.meilleuresHeures(ventes);
  const c0 = r.creneaux && r.creneaux[0];
  ok('H1', r.etat === 'ok' && c0 && c0.jour === 6 && c0.debut === 18 && c0.fin === 21, `dimanche 18-21 h trouvé (lu : ${JSON.stringify(c0 || r)})`);
  ok('H2', c0 && c0.mediane === 5 && c0.medianeAutres === 12 && c0.n === 10, 'la preuve : 5 j contre 12 j sinon, sur 10 ventes');
  ok('H3', r.creneaux && r.creneaux.length <= 3, '3 créneaux au plus');
  const peu = H.meilleuresHeures(ventes.slice(0, H.MIN_VENTES - 1));
  ok('H4', peu.etat === 'peu' && !peu.creneaux && peu.min === 20, `moins de ${H.MIN_VENTES} ventes ⇒ aucun conseil, et c'est dit`);
  ok('H5', H.meilleuresHeures(ventes.map((v) => ({ ...v, enLigne: null }))).etat === 'peu', 'sans date de mise en ligne lue, aucune vente n’est mesurée');
  const parAnnonce = H.meilleuresHeures(ventes.map((v) => ({ item: v.item, ts: v.ts })), ventes.map((v) => ({ id: v.item, enLigne: v.enLigne })));
  ok('H6', parAnnonce.etat === 'ok', 'la date de mise en ligne se relie par IDENTIFIANT d’annonce');
  ok('H7', H.meilleuresHeures(undefined).etat === 'encours' && H.meilleuresHeures(null).etat === 'passu', 'en cours ≠ pas su');
  const plat = []; for (let i = 0; i < 30; i++) { const pub = dim19 + i * 13 * 3600000; plat.push({ item: 'p' + i, enLigne: pub, ts: pub + 8 * J }); }
  ok('H8', H.meilleuresHeures(plat).etat === 'plat', 'aucun moment ne se détache ⇒ rien d’affirmé');
  const now = new Date(2026, 11, 22, 10, 0).getTime();
  const tirs = [0.1, 0.5, 0.9].map((x) => H.momentDansCreneau(c0, { maintenant: now, rnd: () => x }));
  const dans = tirs.every((t) => { const d = new Date(t); return (d.getDay() + 6) % 7 === 6 && d.getHours() >= 18 && d.getHours() < 21 && t > now; });
  ok('H9', dans && new Set(tirs).size === 3, 'le moment est tiré au hasard DANS le créneau (trois tirages, trois heures)');

  // ── P. MEILLEURE PHOTO ── des images fictives 96 × 120
  const W = 96, Hh = 120;
  const image = ({ net = true, coupe = false, fondBruit = 0 }) => {
    const px = new Uint8ClampedArray(W * Hh * 4);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let v = 235 + (fondBruit ? Math.round((rnd() - 0.5) * fondBruit) : 0);
      const x0 = coupe ? -10 : 20, x1 = coupe ? W + 10 : 76, y0 = coupe ? 30 : 30, y1 = coupe ? Hh + 10 : 90;
      if (x >= x0 && x < x1 && y >= y0 && y < y1) v = ((x >> 2) + (y >> 2)) % 2 ? 40 : 120;   // un motif détaillé = l'article
      const i = (y * W + x) * 4; px[i] = px[i + 1] = px[i + 2] = Math.max(0, Math.min(255, v)); px[i + 3] = 255;
    }
    if (!net) {   // flou de boîte 7 × 7
      const src = Uint8ClampedArray.from(px);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        let s = 0, n = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue; s += src[(Y * W + X) * 4]; n++; }
        const i = (y * W + x) * 4; px[i] = px[i + 1] = px[i + 2] = s / n;
      }
    }
    return px;
  };
  const bonne = P.mesurerCouverture(image({}), W, Hh);
  const floueCoupee = P.mesurerCouverture(image({ net: false, coupe: true, fondBruit: 60 }), W, Hh);
  ok('P1', bonne && floueCoupee && bonne.score > floueCoupee.score, `nette, entière, fond uni > floue et coupée (${bonne && bonne.score} contre ${floueCoupee && floueCoupee.score})`);
  ok('P2', bonne && floueCoupee && bonne.cadre > floueCoupee.cadre && bonne.nettete > floueCoupee.nettete, `cadre et netteté mesurés (${JSON.stringify(bonne)} ${JSON.stringify(floueCoupee)})`);
  const ordre = ['k1', 'k2', 'k3'];
  const prop = P.propositionCouverture([{ k: 'k1', m: floueCoupee }, { k: 'k2', m: bonne }, { k: 'k3', m: null }]);
  ok('P3', prop && prop.k === 'k2' && prop.depuis === 'k1', 'la meilleure est PROPOSÉE en premier');
  ok('P4', P.propositionCouverture([{ k: 'k2', m: bonne }, { k: 'k1', m: floueCoupee }]) === null, 'couverture déjà la meilleure ⇒ rien de proposé');
  ok('P5', P.propositionCouverture([{ k: 'k1', m: bonne }, { k: 'k2', m: { ...bonne, score: bonne.score + 0.01 } }]) === null, 'un écart minuscule ⇒ on se tait');
  const nouvel = P.ordreAvecEnPremier(ordre, 'k2');
  ok('P6', nouvel.join() === 'k2,k1,k3' && ordre.join() === 'k1,k2,k3', 'nouvel ordre, l’ordre d’origine intact');
  ok('P7', P.mesurerCouverture(new Uint8ClampedArray(W * Hh * 4).fill(200), W, Hh) === null, 'image uniforme ⇒ pas su, rien de proposé');
  ok('P8', !!prop && !P.posableSeul(prop, false) && (prop.net ? P.posableSeul(prop, true) : true) && !P.posableSeul({ ...prop, net: false }, true), 'jamais posé seul hors mode autonome, ni quand l’écart n’est pas net');

  // ── I. AUCUNE IA EN LIGNE ──
  const dir = path.join(racine, 'src/iaConseils');
  const sources = fs.readdirSync(dir).filter((f) => /\.(js|jsx)$/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  ok('I1', !/\bfetch\s*\(|\/api\/ai\b|XMLHttpRequest|iaEnLigne|sendBeacon/.test(sources), 'aucun appel réseau ni route d’IA en ligne dans src/iaConseils');
  let reseau = 0; const fetch0 = global.fetch; global.fetch = () => { reseau++; return Promise.reject(new Error('interdit')); };
  try {
    const sansModele = await A.avisArnaqueChrome('x1', [{ t: 'urgent', deMoi: false }], { w: {} });
    ok('I2', sansModele === null, 'sans IA de Chrome : aucun avis (et rien d’autre n’est appelé)');
    let cree = 0;
    const telechargeable = { LanguageModel: { availability: async () => 'downloadable', create: async () => { cree++; return null; } } };
    await A.avisArnaqueChrome('x2', [{ t: 'urgent', deMoi: false }], { w: telechargeable });
    ok('I3', cree === 0, 'modèle à télécharger : rien n’est déclenché sans son geste');
    const pret = { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt: async () => '{"verdict":"normal"}', destroy() {} }) } };
    ok('I4', (await A.avisArnaqueChrome('x3', [{ t: 'urgent', deMoi: false }], { w: pret })) === 'normal', 'modèle prêt : son verdict, validé');
    const horsListe = { LanguageModel: { availability: async () => 'available', create: async () => ({ prompt: async () => '{"verdict":"peut-être"}', destroy() {} }) } };
    ok('I5', (await A.avisArnaqueChrome('x4', [{ t: 'urgent', deMoi: false }], { w: horsListe })) === null, 'une réponse hors liste est ignorée');
    ok('I6', reseau === 0, 'aucune requête réseau pendant le second avis');
  } finally { global.fetch = fetch0; }
  return res;
}

const MUTATIONS = [
  ['src/iaConseils/meilleuresHeures.js', 'export const MIN_VENTES = 20;', 'export const MIN_VENTES = 0;'],
  ['src/iaConseils/meilleuresHeures.js', 'if (!(med <= FACTEUR * medA)) continue;', ''],
  ['src/iaConseils/signauxArnaque.js', "return !!r && r.niveau !== 'aucun';", 'return false;'],
  ['src/iaConseils/signauxArnaque.js', "if (!m || m.deMoi !== false) continue;", 'if (!m) continue;'],
  ['src/iaConseils/signauxArnaque.js', "const niveau = forts > 0 || faibles >= 2 ? 'prudence'", "const niveau = forts > 0 || faibles >= 1 ? 'prudence'"],
  ['src/iaConseils/signauxArnaque.js', "if (!k || !r || r.niveau !== 'prudence' || (dejaNotifiees && dejaNotifiees.has(k))) return null;", "if (!k || !r) return null;"],
  ['src/iaConseils/meilleurePhoto.js', 'if (ecart < ECART_PROPOSE) return null;', ''],
  ['src/iaConseils/meilleurePhoto.js', 'const tri = mes.slice().sort((a, b) => b.m.score - a.m.score);', 'const tri = mes.slice();'],
  ['src/iaConseils/meilleurePhoto.js', 'cadre = borne(1 - touche * 0.3', 'cadre = borne(1 - touche * 0'],
  ['src/iaConseils/avisChrome.js', "if ((await etatModele({ langue, w })) !== 'disponible') return null;", ''],
];

function afficher(res) {
  let rouges = 0;
  for (const r of res) { if (!r.ok) rouges++; console.log(`${r.ok ? '✅' : '❌'} ${r.id} ${r.quoi}`); }
  return rouges;
}

(async () => {
  if (argv.includes('--mutations')) {
    let survivantes = 0;
    for (const [f, a, b] of MUTATIONS) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ia3-mut-'));
      for (const rel of ['src/iaConseils', 'src/antiArnaque.js', 'src/qualitePhoto.js', 'src/iaNavigateur.js']) fs.cpSync(path.join(RACINE, rel), path.join(tmp, rel), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { console.log(`❌ mutation introuvable : ${a}`); survivantes++; continue; }
      fs.writeFileSync(p, s.replace(a, b));
      const res = await controles(tmp);
      const r = res.filter((x) => !x.ok).length;
      console.log(`${r ? '✅ tuée' : '❌ SURVIT'} (${r} rouge(s)) : ${path.basename(f)} « ${a.slice(0, 60)} »`);
      if (!r) survivantes++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    console.log(survivantes ? `\n❌ ${survivantes} mutation(s) survivent` : `\n✅ toutes les mutations (${MUTATIONS.length}) rougissent l'audit`);
    process.exit(survivantes ? 1 : 0);
  }
  const rouges = afficher(await controles(RACINE));
  console.log(rouges ? `\n❌ audit-ia-trois-idees : ${rouges} rouge(s)` : '\n✅ audit-ia-trois-idees : tout est vert');
  process.exit(rouges ? 1 : 0);
})();
