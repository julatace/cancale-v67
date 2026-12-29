#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LE CENTRE DES FAVORIS DE L'APP (17 déc., favoris-centre)
//  Julien : « voir absolument tout depuis l'application, mieux sélectionner pour envoyer ».
//  La feuille « Écrire » DIT avant l'envoi l'offre qui partira et le temps de l'envoi : ce qu'elle dit doit être
//  EXACTEMENT ce que l'extension fera. On EXÉCUTE donc le vrai `background.js` (scripts/_fond-vm.cjs) :
//   A. l'offre : `offreFavoriDetail` (la vraie, son plancher remplacé par le même plancher inventé) = `offreDetail`
//      de src/favorisPilote/centre.js, sur des milliers de cas ; et JAMAIS une offre sous le plancher (prix mini, sinon
//      achat + 10 %) — ni dans l'extension, ni dans la feuille (`composer`) ; plancher ≥ prix ⇒ rien ne part.
//   B. le plancher : `plancherDe` (app) = `plancherBaisse` (extension) sur des fiches inventées.
//   C. le temps : `finSerie` (app) = `estimerFinSerie` (extension).
//   D. les bornes NE BOUGENT PAS : 15 par envoi (= FAVORIS_CARTE_MAX), cadence par défaut (= RA_CADENCE_DEFAUT de
//      src/reglagesAutoLigne.js : 15/h, 50/h, pause 20–60 s), « Plus prudent » 2–4 min (= RYTHMES_FAVORIS.prudent),
//      15 s par favori (= FAVORI_DUREE_MS).
//   E. l'envoi passe par la file existante : la feuille appelle `deposer('favoris', …)` (peutAgir, l'extension) ; aucun
//      appel direct au serveur ni à Vinted depuis le centre ; le bouton est éteint tant que la porte est fermée.
//   --mutation : le plancher retiré, la borne à 20, la pause à 10 s, l'envoi direct… ⇒ chaque contrôle passe au ROUGE.
//  Aucune donnée réelle : prix, fiches et planchers sont inventés (le dépôt est public).
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const MUTATION = process.argv.includes('--mutation');

// Un générateur fixe (les mêmes cas à chaque passage).
function alea(graine) { let s = graine >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

async function verifier({ C, sources, fond }) {
  const res = [];
  const dit = (ok, quoi, detail) => { res.push({ ok: !!ok, quoi, detail }); };
  const { ctx } = fond;
  const R = alea(17122026);

  // ── A. L'offre : la vraie fonction de l'extension, le même plancher ─────────────────────────────────────────
  const ecarts = [], sousPlancher = [], partiAuDessus = [];
  let n = 0;
  for (let i = 0; i < 4000; i++) {
    const prix = Math.round((5 + R() * 400) * 100) / 100;
    const mode = R() < 0.7 ? 'pct' : (R() < 0.5 ? 'euros' : 'prix');
    const valeur = mode === 'pct' ? 1 + Math.floor(R() * 90) : Math.round(R() * prix * 100) / 100;
    const offre = { mode, valeur, arrondi: R() < 0.2 };
    const r = R();
    const pl = r < 0.25 ? null : { c: Math.round(prix * 100 * (0.3 + R() * 0.9)), de: r < 0.6 ? 'mini' : 'achat' };
    ctx.plancherFavori = async () => pl;
    const vrai = JSON.parse(JSON.stringify(await ctx.offreFavoriDetail('123456', prix, offre)));
    const app = JSON.parse(JSON.stringify(C.offreDetail(prix, offre, pl)));
    n++;
    if (JSON.stringify(vrai) !== JSON.stringify(app)) ecarts.push({ prix, offre, pl, vrai, app });
    for (const [qui, d] of [['extension', vrai], ['app', app]]) {
      // (29 déc., Julien, 20 h 44 : « 5 % par rapport au prix auquel ça s’affichait… pas de question de prix minimum ») : l'offre d'un favori est le prix × (1 − SA réduction), jamais remontée — le plancher n'y entre plus.
      if (d.prix && d.remontee) sousPlancher.push({ qui, prix, pl, d });
      if (d.prix && Math.round(Number(d.prix) * 100) >= Math.round(prix * 100)) partiAuDessus.push({ qui, prix, d });
    }
  }
  dit(!ecarts.length, `A1 l'offre dite par la feuille = celle du vrai background.js (offreFavoriDetail), ${n} cas`, ecarts.slice(0, 3));
  dit(!sousPlancher.length, 'A2 (29 déc., Julien, 20 h 44 : « 5 % par rapport au prix auquel ça s’affichait… pas de question de prix minimum ») aucune offre remontée au plancher, ni extension ni app', sousPlancher.slice(0, 3));
  dit(!partiAuDessus.length, 'A3 une offre est toujours SOUS le prix de l’annonce ; plancher ≥ prix ⇒ rien ne part', partiAuDessus.slice(0, 3));

  // La feuille elle-même (`composer`), sur des fiches : prix mini posé, ou achat + 10 %, ou rien.
  const choisis = [], fiches = {}, achats = {};
  for (let i = 0; i < 300; i++) {
    const id = String(1000 + i), prix = Math.round((10 + R() * 200) * 100) / 100, num = 'N' + i;
    const t = R();
    if (t < 0.35) fiches[id] = { numero: num, min: (prix * (0.5 + R() * 0.7)).toFixed(2) };
    else if (t < 0.7) { fiches[id] = { numero: num }; achats[num] = Math.round(prix * (0.3 + R() * 0.8) * 100) / 100; }
    choisis.push({ cle: 'vinted:1:' + i, id: 'n' + i, itemId: id, prix, cochable: true });
  }
  const fautes = [];
  let remontees = 0, rienQuandPlancherHaut = 0, plHaut = 0;
  for (const taux of [5, 10, 15, 20, 40, 90]) {
    const c = C.composer({ choisis, taux, fiches, achatParNum: achats });
    for (const l of c.lignes) {
      const x = choisis.find((y) => y.cle === l.cle);
      const pl = C.plancherDe(x.itemId, fiches, achats);
      if (l.part && l.offre != null && pl && Math.round(l.offre * 100) < pl.c) fautes.push({ l, pl });
      if (pl && pl.c >= Math.round(x.prix * 100)) { plHaut++; if (!l.part) rienQuandPlancherHaut++; }
      if (l.remontee) remontees++;
    }
    if (c.partent.length + c.sansMessage.length !== choisis.length) fautes.push({ taux, compte: 'partent + sansMessage ≠ choisis' });
  }
  // (29 déc., Julien, 20 h 44 : « 5 % par rapport au prix auquel ça s’affichait… pas de question de prix minimum ») : la feuille ne remonte plus rien ; un prix mini n'empêche plus le message.
  dit(fautes.filter((f) => f.compte).length === 0 && remontees === 0,
    `A4 la feuille « Écrire » : aucune ligne remontée (${remontees}), chaque favori choisi part ou est dit (plancher ≥ prix : ${plHaut - rienQuandPlancherHaut}/${plHaut} partent)`, fautes.slice(0, 3));

  // ── B. Le plancher : la même règle des deux côtés ──────────────────────────────────────────────────────────
  const ecartsPl = [];
  for (let i = 0; i < 500; i++) {
    const num = String(i), t = R();
    const fiche = t < 0.3 ? { numero: num, min: (R() * 200).toFixed(2) } : t < 0.6 ? { numero: num, buyPrice: (R() * 150).toFixed(2) } : t < 0.8 ? { numero: num } : {};
    const achat = R() < 0.5 ? { [num]: Math.round(R() * 15000) / 100 } : null;
    const a = JSON.stringify(C.plancherDe('9', { 9: fiche }, achat)), b = JSON.stringify(ctx.plancherBaisse(fiche, achat));
    if (a !== b) ecartsPl.push({ fiche, achat, app: a, ext: b });
  }
  dit(!ecartsPl.length, 'B1 le plancher de la feuille = plancherBaisse du vrai background.js (500 fiches)', ecartsPl.slice(0, 3));

  // ── C. Le temps annoncé ────────────────────────────────────────────────────────────────────────────────────
  const ecartsT = [];
  for (let i = 0; i < 1000; i++) {
    const a = { reste: Math.floor(R() * 60), maintenant: 1.8e12 + Math.floor(R() * 1e6), prochain: R() < 0.5 ? 0 : 1.8e12 + Math.floor(R() * 2e6), pauseMin: 20 + Math.floor(R() * 100), pauseMax: 60 + Math.floor(R() * 180), parHeure: 1 + Math.floor(R() * 15) };
    const x = C.finSerie(a), y = ctx.estimerFinSerie(a);
    if (x !== y) ecartsT.push({ a, app: x, ext: y });
  }
  dit(!ecartsT.length, 'C1 le temps dit par la feuille = estimerFinSerie du vrai background.js (1 000 cas)', ecartsT.slice(0, 3));
  // Un envoi = 15 au plus ; 15 messages au rythme par défaut (20–60 s + 15 s chacun) ≈ 13 min ; 16 passent la borne de l'heure.
  const d15 = C.dureeEnvoi(15, C.FC_CADENCE_DEFAUT), d16 = C.dureeEnvoi(16, C.FC_CADENCE_DEFAUT);
  dit(d15 >= 12 && d15 <= 14 && d16 >= 60, `C2 15 messages au rythme par défaut ≈ 13 min (dit : ${d15} min) ; un 16e attend l'heure suivante (${d16} min)`, { d15, d16 });

  // ── D. Les bornes ne bougent pas ───────────────────────────────────────────────────────────────────────────
  const carteMax = vm.runInContext('FAVORIS_CARTE_MAX', ctx), dureeExt = vm.runInContext('FAVORI_DUREE_MS', ctx);
  dit(C.FC_MAX === 15 && carteMax === 15, `D1 15 personnes au plus par envoi (app ${C.FC_MAX}, extension ${carteMax})`);
  const m = /const RA_CADENCE_DEFAUT = (\{[^}]*\})/.exec(sources.reglages);
  const raDef = m ? vm.runInNewContext('(' + m[1] + ')') : null;
  dit(raDef && JSON.stringify(raDef) === JSON.stringify(C.FC_CADENCE_DEFAUT) && raDef.favorisHeure === 15 && raDef.pauseMin === 20 && raDef.pauseMax === 60 && raDef.actionsHeure === 50,
    'D2 la cadence par défaut dite = RA_CADENCE_DEFAUT (15/h, 50/h, 20–60 s) — inchangée', { app: C.FC_CADENCE_DEFAUT, regle: raDef });
  const pr = /prudent:Object\.freeze\(\[(\d+),(\d+)\]\)/.exec(sources.file);
  dit(pr && C.FC_PRUDENT.pauseMin * 1000 === Number(pr[1]) && C.FC_PRUDENT.pauseMax * 1000 === Number(pr[2]) && Number(pr[1]) === 120000,
    'D3 « Plus prudent » dit = RYTHMES_FAVORIS.prudent (2–4 min)', pr && pr.slice(1));
  dit(C.FC_DUREE_FAVORI_MS === dureeExt && dureeExt === 15000, `D4 15 s par favori (app ${C.FC_DUREE_FAVORI_MS}, extension ${dureeExt})`);
  // Le choix : jamais plus de 15, jamais deux comptes, jamais une personne non cochable.
  const gens = Array.from({ length: 40 }, (_, i) => ({ cle: 'vinted:' + (i < 30 ? '1' : '2') + ':' + i, uid: i < 30 ? '1' : '2', id: 'n' + i, cochable: i % 7 !== 3 }));
  const t = C.toutSelectionner(gens, new Set());
  const pris = [...t.choix].map((k) => gens.find((g) => g.cle === k));
  dit(t.choix.size <= 15 && t.choix.size > 0 && pris.every((g) => g && g.cochable) && new Set(pris.map((g) => g && g.uid)).size <= 1 && t.restent > 0,
    `D5 « Tout sélectionner » : ${t.choix.size} (15 au plus), un seul compte, aucune personne non cochable, le reste dit (${t.restent})`);
  let ch = new Set(), refus = '';
  for (const g of gens.filter((x) => x.cochable && x.uid === '1')) { const r = C.basculerChoix(ch, g); ch = r.choix; if (r.refus) refus = r.refus; }
  dit(ch.size === 15 && refus === 'plein', 'D6 cocher un par un s’arrête à 15 et le dit (« plein »)', { n: ch.size, refus });

  // ── E. L'envoi passe par la file, peutAgir et l'extension ──────────────────────────────────────────────────
  const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const Cx = sansCom(sources.centreJsx), Fx = sansCom(sources.feuille), Px = sansCom(sources.pilote);
  dit(!/fetch\(|mode=favoris|\/api\/compte|envoyerGeste\(/.test(Cx + Fx), 'E1 le centre et la feuille n’appellent ni le serveur ni Vinted : ils passent la main');
  dit(/deposer\(\s*'favoris'\s*,/.test(Px) && /onEnvoyer=\{envoyerCentre\}/.test(Px), 'E2 « Envoyer » dépose la commande « favoris » (file, peutAgir, l’extension)');
  dit(/indisponible=\{!!porte\}/.test(Cx) && /indisponible=\{!peut\}/.test(Fx), 'E3 porte fermée (extension, onglet, pause) ⇒ bouton éteint, la raison dite');
  return res;
}

const charger = (f) => import(pathToFileURL(f).href + '?v=' + Math.random());

(async () => {
  const fond = faireFond({});
  const sources = {
    reglages: lire('src/reglagesAutoLigne.js'), file: lire('api/_lib/favoris-file.js'),
    centreJsx: lire('src/favorisPilote/Centre.jsx'), feuille: lire('src/favorisPilote/FeuilleEcrire.jsx'), pilote: lire('src/favorisPilote/PiloteFavoris.jsx'),
  };
  const fichier = path.join(RACINE, 'src/favorisPilote/centre.js');
  const C = await charger(fichier);
  const res = await verifier({ C, sources, fond });
  let rouges = 0;
  for (const r of res) { console.log((r.ok ? '✅ ' : '❌ ') + r.quoi); if (!r.ok) { rouges++; if (r.detail) console.log('   ', JSON.stringify(r.detail).slice(0, 600)); } }

  if (MUTATION) {
    // Chaque mutation affaiblit UNE règle : le contrôle qui la garde doit passer au rouge.
    const src = fs.readFileSync(fichier, 'utf8');
    const mutations = [
      { nom: 'plancher retiré de l’offre', de: 'if (pl && c < pl.c) c = pl.c;', vers: '', attend: /^A[124]/ },
      { nom: 'borne d’un envoi à 20', de: 'export const FC_MAX = PILOTE_MAX;', vers: 'export const FC_MAX = 20;', attend: /^D[156]/ },
      { nom: 'pause par défaut 10 s', de: 'pauseMin: 20, pauseMax: 60, repubJour: 30 });', vers: 'pauseMin: 10, pauseMax: 60, repubJour: 30 });', attend: /^D2/ },
      { nom: 'temps d’un favori à 5 s', de: 'export const FC_DUREE_FAVORI_MS = 15000;', vers: 'export const FC_DUREE_FAVORI_MS = 5000;', attend: /^(C1|D4)/ },
      { nom: 'plancher pris sans l’achat', de: 'return plancherBaisse(f || {}, achatParNum || null);', vers: 'return plancherBaisse(f || {}, null);', attend: /^B1/ },
      { nom: 'envoi direct au serveur', feuille: true, attend: /^E1/ },
      { nom: 'bouton allumé porte fermée', centreJsx: true, attend: /^E3/ },
    ];
    for (const mu of mutations) {
      let Cm = C;
      const sm = Object.assign({}, sources);
      if (mu.de) {
        if (!src.includes(mu.de)) { console.log(`❌ mutation « ${mu.nom} » : le texte à muter est introuvable`); rouges++; continue; }
        const tmp = path.join(path.dirname(fichier), `.centre-mutant-${process.pid}.js`);
        fs.writeFileSync(tmp, src.replace(mu.de, mu.vers));
        try { Cm = await charger(tmp); } finally { fs.unlinkSync(tmp); }
      } else if (mu.feuille) sm.feuille = sources.feuille + "\nfetch('/api/compte?mode=favoris');\n";
      else sm.centreJsx = sources.centreJsx.split('indisponible={!!porte}').join('indisponible={false}');
      const r = await verifier({ C: Cm, sources: sm, fond });
      const rouge = r.filter((x) => !x.ok && mu.attend.test(x.quoi));
      if (rouge.length) console.log(`✅ mutation « ${mu.nom} » ⇒ rouge (${rouge.map((x) => x.quoi.slice(0, 2)).join(', ')})`);
      else { console.log(`❌ mutation « ${mu.nom} » : aucun contrôle ne rougit`); rouges++; }
    }
  }
  console.log(rouges ? `\n❌ audit-favoris-centre : ${rouges} rouge(s)` : '\n✅ audit-favoris-centre : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('❌ audit-favoris-centre :', e && e.stack || e); process.exit(1); });
