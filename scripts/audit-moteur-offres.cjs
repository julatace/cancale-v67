// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR D'ACCEPTATION AUTOMATIQUE DES OFFRES (Vinted) — EXÉCUTÉ (§4.10)
//
//  Décision de Julien, 27 octobre (« Moteur auto (accepte seul) », le risque sous
//  les yeux ; il a aussi dit, en propriétaire du compte, que l'acceptation auto
//  n'est PAS ce qui a bloqué `leax5723`). On NE vérifie donc pas que « rien
//  n'accepte » — on vérifie que ce qui accepte reste SOUS GARDE, en EXÉCUTANT le
//  vrai `autoAccepterOffres` de `background.js` dans un `vm` (faux Vinted qui
//  COMPTE les requêtes, fausse base à état) :
//    · offre ≥ mini  ⇒ UNE acceptation part (PUT …/accept), et elle est mémorisée ;
//    · offre < mini · interrupteur éteint · « pas su » · autre compte connecté ·
//      pause Vinted · offre déjà traitée  ⇒ RIEN ne part ;
//    · volume borné (OFFRES_MAX_PAR_VISITE) : 4 offres éligibles ⇒ 3 au plus ; depuis la 5.366
//      (pas de rafale) une seule par passage.
//
//  20 déc. (Julien : « en envoyant un message “Bonjour, je viens d'accepter votre offre” si la conversation n'a pas été
//  engagée ») — §M : après une acceptation au prix mini, SON message part (prérempli de ses mots) seulement quand le fil
//  RELU dit que le vendeur n'a pas encore écrit ; engagée, « pas su », texte vidé ⇒ l'offre est acceptée, rien n'est écrit.
//  `--mutation` réaffaiblit <conversation-engagee-regle> (un message du vendeur ne compte plus, puis « pas su » vaut « oui »)
//  et exige le rouge.
//
//  §6.1 — `--prouve` rejoue la scène « offre ≥ mini » sur le background.js de
//  `origin/main` (où le moteur n'existe pas) : 0 acceptation ⇒ la preuve est
//  rouge sur le code d'avant.
// ════════════════════════════════════════════════════════════════════════════
const { faireFond } = require('./_fond-vm.cjs');

let ok = 0, ko = 0;
const dit = (c, msg, det) => { if (c) { ok++; console.log('✅ ' + msg); } else { ko++; console.log('❌ ' + msg + (det ? '  → ' + det : '')); } };

const UID = '111';
const MEMBRE = 700111;   // (26 déc., 5.806) la vraie forme : l'auteur d'un message est `user.id` du PROFIL, jamais l'id de la session (mesuré sur tous ses comptes)
const nowISO = () => new Date().toISOString();

// Une conversation captée qui porte UNE offre en attente de CE compte.
function conv({ item, tx, oid, price, user = 500, avant = [], titre = '' }) {
  return {
    capturedAt: nowISO(),
    payload: { conversation: {
      id: '8' + oid, description: 'Nike Air',
      opposite_user: { id: user, login: 'acheteur', feedback_reputation: 0.96, review_count: 40 },   // 5.430 : la vraie forme (★ 4,8 · 40)
      transaction: { item_id: String(item), ...(titre ? { item_title: titre } : {}) },
      messages: [...avant, {
        entity_type: 'offer_request_message',
        entity: { user_id: user, current: true, status: 10, status_title: '',
          price: { amount: String(price), currency_code: 'EUR' },
          transaction_id: Number(tx), offer_request_id: Number(oid) },
      }],
    } },
  };
}

// Construit un fond : une liste d'offres, chacune avec son mini / refus sur l'annonce.
// (2 nov., 5.308) La garde publiée par l'app (src/offresGarde.js) : par défaut une
// garde COMPLÈTE et fraîche qui ne nomme aucune annonce (sinon rien n'est accepté).
const GARDE_OK = () => ({ v: 1, at: Date.now(), items: [], complet: true, manques: [], ambigus: 0 });
function monter({ offres, actif = true, msgRefus = '', store = {}, lectureKO, connecte = UID, src, garde = GARDE_OK(), extraMain = {}, ligneReglages = null } = {}) {
  const nums = {};
  const lignes = {};
  for (const o of offres) {
    nums[String(o.item)] = { num: String(o.item), min: o.min, refuse: o.refuse };
    lignes[`harvest_${UID}_conv_${o.oid}`] = conv(o);
  }
  lignes.main = { capturedAt: nowISO(), vinted_offres_auto: actif, vinted_annonce_numeros: nums, vinted_offre_refus_msg: msgRefus, vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } }, ...extraMain };
  if (garde !== undefined) lignes.main.vinted_offres_garde = garde;
  // (22 nov., intégration) 5.432 (garde du prix) : une acceptation SEULE exige le prix ACTUEL lu (« pas su » ⇒ rien) et pas plus de
  // 40 % sous lui : le dressing LU de ce compte sert chaque annonce à 1,2 × l'offre (inventé, comme le reste).
  lignes[`harvest_${UID}_listings`] = { capturedAt: nowISO(), payload: { items: offres.map((o) => ({ id: Number(o.item), title: 'Paire', price: { amount: String(Math.round(Number(o.price) * 120) / 100) } })) } };
  lignes[`harvest_${UID}_profile`] = { capturedAt: nowISO(), payload: { user: { id: MEMBRE, login: 'compte_a' } } };
  if (ligneReglages) lignes.vrm_reglages_auto = { v: 1, cles: ligneReglages };
  return faireFond({
    src, lignes, connecte, store, lectureKO,
    // Le faux Vinted accepte tout ce qu'on lui demande (200) — on mesure ce qui PART.
    // (5.398) Il rend aussi le FIL tel qu'il est chez lui (le moteur le relit juste avant le geste).
    vinted: (e) => { const m = /^\/api\/v2\/conversations\/(8\d+)$/.exec(e.chemin); const l = m && e.methode === 'GET' ? lignes[`harvest_${UID}_conv_${m[1].slice(1)}`] : null; return l ? { status: 200, body: { conversation: l.payload.conversation } } : { status: 200, body: {} }; },
  });
}

const accepts = (j) => j.vinted.filter((v) => v.methode === 'PUT' && /\/offer_requests\/\d+\/accept$/.test(v.chemin)).length;
const refus = (j) => j.vinted.filter((v) => v.methode === 'PUT' && /\/offer_requests\/\d+\/reject$/.test(v.chemin)).length;
const messages = (j) => j.vinted.filter((v) => v.methode === 'POST' && /\/conversations\/[^/]+\/replies$/.test(v.chemin)).length;

async function run(opts) {
  const f = monter(opts);
  if (typeof f.ctx.autoAccepterOffres !== 'function') return { f, n: 0, absent: true };
  // (29 oct.) Premier passage : l'offre est PRÉVUE (délai au hasard), rien ne part.
  // On avance son heure prévue dans le passé, puis second passage : elle part.
  let n = 0; try { n = await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  const avant = f.j.vinted.length;
  const pv = f.store.vrmOffresPrevues || {};
  for (const k in pv) if (pv[k]) pv[k].at = Date.now() - 1000;
  try { n += await f.ctx.autoAccepterOffres(UID); } catch (_) {}
  return { f, n, avant, pvInit: opts && opts.garderPrevues };
}

const OFFRE = { item: 444, tx: 9001, oid: 7001, price: 45, min: 40 };   // 45 ≥ 40

const corpsMessages = (j) => j.vinted.filter((v) => v.methode === 'POST' && /\/conversations\/[^/]+\/replies$/.test(v.chemin)).map((v) => { try { return JSON.parse(v.corps).reply.body; } catch (_) { return '?'; } });
const MSG_VENDEUR = { entity_type: 'message', entity: { id: 1, user_id: MEMBRE, body: 'Bonjour, toujours disponible' } };
const MSG_ACHETEUR = { entity_type: 'message', entity: { id: 2, user_id: 500, body: 'Bonjour, elle taille grand ?' } };
const MSG_SYSTEME = { entity_type: 'status_message', entity: { title: 'Offre envoyée' } };
// Les scènes du message après l'acceptation (rendues en liste : `--mutation` les rejoue sur une règle réaffaiblie).
async function scenariosMessage(src) {
  const out = []; const dit2 = (ok, nom, det) => out.push({ ok, nom, det });
  { const { f } = await run({ offres: [OFFRE], src });
    const c = corpsMessages(f.j);
    dit2(accepts(f.j) === 1 && c.length === 1 && /^(Bonjour|Salut|Hello)?.*je viens d’accepter votre offre$/.test(c[0] || ''), "M1 conversation pas engagée, rien posé : l'offre est acceptée PUIS « Bonjour, je viens d'accepter votre offre » part", JSON.stringify({ acc: accepts(f.j), c })); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [MSG_ACHETEUR, MSG_SYSTEME] }], src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 1, "M2 l'ACHETEUR a écrit (et un message du système) : la conversation n'est pas engagée par toi, le message part", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [MSG_VENDEUR] }], src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 0, "M3 tu as déjà écrit dans la conversation : l'offre est acceptée, AUCUN message", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [{ entity_type: 'offer_message', entity: { user_id: MEMBRE, price: { amount: '50' } } }] }], src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 0, "M4 tu as déjà fait une offre dans la conversation : engagée, AUCUN message", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [{ entity_type: 'message', entity: { id: 3, body: 'auteur pas lu' } }] }], src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 0, "M5 un message sans auteur lisible : « pas su » ≠ « pas engagée », AUCUN message", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [{ entity_type: 'forme_jamais_vue', entity: { user_id: 500 } }] }], src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 0, "M6 un type de message inconnu : « pas su », AUCUN message", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [MSG_VENDEUR] }], ligneReglages: { vinted_offre_accepte_msg: { v: 1, texte: 'Merci, c’est accepté : {price}', siNonEngagee: false } }, src });
    const c = corpsMessages(f.j);
    dit2(accepts(f.j) === 1 && c.length === 1 && /c’est accepté : 45(,00)? €$/.test(c[0] || ''), "M7 son réglage « même si la conversation est engagée » + SON texte ({price}) : le message part", JSON.stringify(c)); }
  { const { f } = await run({ offres: [OFFRE], ligneReglages: { vinted_offre_accepte_msg: { v: 1, texte: '', siNonEngagee: true } }, src });
    dit2(accepts(f.j) === 1 && corpsMessages(f.j).length === 0, "M8 texte VIDÉ par lui : l'offre est acceptée, rien n'est écrit", JSON.stringify(corpsMessages(f.j))); }
  { const { f } = await run({ offres: [OFFRE], actif: false, src });
    dit2(accepts(f.j) === 0 && corpsMessages(f.j).length === 0, "M9 moteur éteint (défaut) : ni acceptation ni message", JSON.stringify(corpsMessages(f.j))); }
  return out;
}
// 20 déc. (Julien : « le petit robot dise : je viens d'accepter une offre … parce que tu avais mis un prix plancher ») : la ligne
//   du robot dit CE qui a été fait et POURQUOI, avec les valeurs de CETTE offre ; le message : envoyé / déjà discuté / pas su.
async function robotAuto(f) {
  const RJ = await import(require('url').pathToFileURL(require('path').join(__dirname, '..', 'src', 'robotJournal.js')).href);
  let j = null; for (let i = 0; i < 30; i++) { j = await f.ctx.lireJournalRobot(); if (Array.isArray(j) && j.some((e) => e && e.k === 'auto')) break; await new Promise((r) => setTimeout(r, 20)); }
  const e = (j || []).find((x) => x && x.k === 'auto');
  return { e, texte: e ? f.ctx.rjEnTexte(RJ.rjPhrase(e), 'fr', Date.now()) : '', parle: !!e && RJ.rjParle(e) };
}
async function scenariosRobot(src) {
  const out = []; const dit2 = (ok, nom, det) => out.push({ ok, nom, det });
  const numero = { vinted_annonce_numeros: { 444: { numero: '12', min: 40 } } };
  { const { f } = await run({ offres: [{ ...OFFRE, titre: 'Nike Air Max 90' }], extraMain: numero, src }); const r = await robotAuto(f);
    dit2(/^J’ai accepté une offre de 45\s€ pour Nike Air Max 90 \(N° 12\), parce que ton prix plancher est 40\s€\. Message envoyé : conversation pas commencée\.$/.test(r.texte) && r.parle,
      'R1 acceptée : « J’ai accepté une offre de 45 € pour … (N° 12), parce que ton prix plancher est 40 €. Message envoyé : conversation pas commencée. » (dit à voix haute)', r.texte || JSON.stringify(r.e)); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [MSG_VENDEUR] }], src }); const r = await robotAuto(f);
    dit2(/parce que ton prix plancher est 40\s€\. Message pas envoyé : vous aviez déjà discuté\.$/.test(r.texte), 'R2 conversation engagée : « … Message pas envoyé : vous aviez déjà discuté. »', r.texte); }
  { const { f } = await run({ offres: [{ ...OFFRE, avant: [{ entity_type: 'forme_jamais_vue', entity: { user_id: 500 } }] }], src }); const r = await robotAuto(f);
    dit2(/Message pas envoyé : je ne sais pas si vous aviez discuté\.$/.test(r.texte), 'R3 « pas su » : il le dit, jamais « envoyé »', r.texte); }
  { const { f } = await run({ offres: [{ item: 444, tx: 9001, oid: 7001, price: 20, refuse: 30 }], src }); const r = await robotAuto(f);
    dit2(/^J’ai refusé une offre de 20\s€ pour .+ : sous ton seuil de 30\s€\.$/.test(r.texte), 'R4 refusée : « J’ai refusé une offre de 20 € pour … : sous ton seuil de 30 €. »', r.texte); }
  { const { f } = await run({ offres: [OFFRE], src }); const r = await robotAuto(f);
    dit2(!!r.e && r.e.v.n === undefined && !/N° \d/.test(r.texte), 'R5 sans N° sur la fiche : aucun N° inventé', r.texte); }
  return out;
}


(async () => {
  if (process.argv.includes('--mutation')) {
    const fs = require('fs'), os = require('os'), path = require('path');
    const vrai = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
    const MUTANTS = [
      ['un message du vendeur ne compte plus', "    if (auteur === moi) return 'non';\n", '\n'],
      ['« pas su » vaut « pas engagée »', "  return pasSu ? 'pas-su' : 'oui';", "  return 'oui';"],
      ['le réglage n’est plus lu (toujours engagée)', "reg.accepte.siNonEngagee ? conversationNonEngagee(", "reg.accepte.siNonEngagee ? 'oui' || conversationNonEngagee("],
      // 20 déc. : le robot ment sur le message (« envoyé » alors que vous aviez déjà discuté) ; il oublie le N° de la fiche.
      ['le robot dit « envoyé » sur une conversation engagée', ": eng === 'non' ? 'engagee' :", ": eng === 'non' ? 'envoye' :", 'robot'],
      ['le robot perd le N° de la fiche', "n: (o.item && reg.numeros && reg.numeros[o.item]) || ''", "n: ''", 'robot'],
    ];
    let rouges = 0;
    for (const [nom, a, b, quoi] of MUTANTS) {
      if (!vrai.includes(a)) { console.log('❌ mutant introuvable : ' + nom); process.exit(1); }
      const f = path.join(os.tmpdir(), 'bg-mutant-offres-' + process.pid + '.js'); fs.writeFileSync(f, vrai.replace(a, b));
      const r = quoi === 'robot' ? await scenariosRobot(f) : await scenariosMessage(f); const kos = r.filter((x) => !x.ok).map((x) => x.nom.slice(0, 3));
      console.log((kos.length ? '✅ rouge' : '❌ VERT') + ' — mutant « ' + nom + ' » : ' + (kos.join(', ') || 'aucun contrôle ne le voit'));
      if (kos.length) rouges++;
    }
    console.log(rouges === MUTANTS.length ? `\n✅ mutation : les ${rouges} mutants sont vus` : `\n❌ mutation : ${MUTANTS.length - rouges} mutant(s) invisible(s)`);
    process.exit(rouges === MUTANTS.length ? 0 : 1);
  }
  if (process.argv.includes('--prouve')) {
    const cp = require('child_process'), os = require('os'), fs = require('fs'), path = require('path');
    const avant = path.join(os.tmpdir(), 'bg-avant-moteur-offres.js');
    fs.writeFileSync(avant, cp.execSync('git show origin/main:vinted-sync-extension/background.js', { cwd: path.join(__dirname, '..'), maxBuffer: 64 * 1024 * 1024 }));
    const { f, n, absent } = await run({ offres: [OFFRE], src: avant });
    dit(accepts(f.j) === 0 && n === 0, "§6.1 — sur le code COMMITÉ (HEAD), aucune acceptation ne part (le moteur n'existe pas)",
      `accepts=${accepts(f.j)} n=${n} absent=${!!absent}`);
    console.log(ko ? `\n❌ preuve §6.1 : ${ko} rouge(s)` : `\n✅ preuve §6.1 : le moteur n'accepte RIEN sur le code d'avant — il fallait l'ajouter`);
    process.exit(ko ? 1 : 0);
  }

  // A — offre ≥ mini : UNE acceptation part, et elle est mémorisée.
  { const { f, n } = await run({ offres: [OFFRE] });
    dit(accepts(f.j) === 1 && n === 1, "offre ≥ mini : UNE acceptation part vers Vinted (PUT …/offer_requests/…/accept)", `accepts=${accepts(f.j)} n=${n}`);
    const memo = f.store.vrmOffresFaites || {};
    dit(!!memo[String(OFFRE.oid)], "l'offre acceptée est mémorisée (vrmOffresFaites) — jamais ré-acceptée", JSON.stringify(memo)); }

  // A2 — (29 oct.) délai aléatoire : au premier passage RIEN ne part, l'heure
  //      prévue tombe entre 3 et 20 min ; l'alarme ne relance rien avant l'heure.
  { const f = monter({ offres: [OFFRE] });
    const t0 = Date.now();
    await f.ctx.autoAccepterOffres(UID);
    const pv = (f.store.vrmOffresPrevues || {})[String(OFFRE.oid)];
    dit(accepts(f.j) === 0, "délai aléatoire : à la première vue de l'offre, RIEN n'est accepté", `accepts=${accepts(f.j)}`);
    // 5.370 (discrétion, validé par Julien) : la nuit (0 h-7 h, heure de Paris), la fourchette est 30-120 min.
    const nuitA2 = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(t0)).find((x) => x.type === 'hour').value) < 7;
    const [mnA2, mxA2] = [3, 20];   // 5.437 (22 nov., Julien) : la nuit au même rythme que le jour (contrôle ci-dessous)
    dit(pv && pv.at - t0 >= mnA2 * 60000 - 50 && pv.at - t0 <= mxA2 * 60000 + 1000, `l'acceptation est prévue entre ${mnA2} et ${mxA2} min plus tard (tiré au hasard${nuitA2 ? ', nuit' : ''})`, JSON.stringify(pv));
    // Les deux fourchettes, quelle que soit l'heure du banc (midi et 3 h du matin à Paris).
    const midi = Date.UTC(2026, 10, 12, 11, 0), trois = Date.UTC(2026, 10, 12, 2, 0);
    const jour = Array.from({ length: 40 }, () => f.ctx.delaiOffreMs(midi)), nuit = Array.from({ length: 40 }, () => f.ctx.delaiOffreMs(trois));
    dit(jour.every((d) => d >= 3 * 60000 && d <= 20 * 60000) && nuit.every((d) => d >= 3 * 60000 && d <= 20 * 60000), 'délai : 3-20 min le jour ET la nuit (5.437 : même rythme, jamais bloqué)', JSON.stringify({ jour: [Math.min(...jour), Math.max(...jour)], nuit: [Math.min(...nuit), Math.max(...nuit)] }));
    await f.ctx.offresTick();
    dit(accepts(f.j) === 0, "l'alarme d'1 min ne relance rien tant que l'heure prévue n'est pas passée", `accepts=${accepts(f.j)}`);
    const tires = new Set(); for (let i = 0; i < 40; i++) tires.add(f.ctx.delaiOffreMs());
    dit(tires.size > 30, 'le délai change d’une offre à l’autre (pas une valeur fixe)', String(tires.size)); }

  // B — offre < mini : rien.
  { const { f } = await run({ offres: [{ ...OFFRE, min: 50 }] });   // 45 < 50
    dit(accepts(f.j) === 0, "offre SOUS le mini : rien n'est accepté (c'est à toi de contrer)"); }

  // C — interrupteur éteint : rien.
  { const { f } = await run({ offres: [OFFRE], actif: false });
    dit(accepts(f.j) === 0, "interrupteur éteint (défaut) : rien n'est accepté"); }

  // D — « pas su » : la ligne `main` est illisible ⇒ offreAutoReglages rend null.
  { const { f } = await run({ offres: [OFFRE], lectureKO: (u) => /id=eq\.main/.test(u) });
    dit(accepts(f.j) === 0, "« pas su » (main illisible, 522) : rien n'est accepté — on n'allume pas sur un trou"); }

  // E — navigateur connecté à un AUTRE compte : garde bloque.
  { const { f } = await run({ offres: [OFFRE], connecte: '999' });
    dit(accepts(f.j) === 0, "navigateur sur un AUTRE compte Vinted : la garde bloque, rien n'est accepté (§3)"); }

  // F — Vinted a demandé de ralentir : pause active ⇒ rien.
  { const { f } = await run({ offres: [OFFRE], store: { vrmPauseVinted: { jusqua: Date.now() + 600000, niveau: 1, statut: 429 } } });
    dit(accepts(f.j) === 0, "pause Vinted (429/403) active : rien ne part (arrêt net — §3)"); }

  // G — offre déjà traitée : jamais deux fois.
  { const { f } = await run({ offres: [OFFRE], store: { vrmOffresFaites: { [String(OFFRE.oid)]: Date.now() } } });
    dit(accepts(f.j) === 0, "offre déjà traitée (mémo) : jamais acceptée deux fois"); }

  // H — volume borné : 4 offres éligibles, OFFRES_MAX_PAR_VISITE plafonne à 3.
  { const quatre = [0, 1, 2, 3].map((i) => ({ item: 500 + i, tx: 9100 + i, oid: 7100 + i, price: 60, min: 40 }));
    const { f } = await run({ offres: quatre });
    // (11 nov., 5.366, Julien : « jamais de rafale ») 40 s au moins (+ tirage) entre deux gestes
    // AUTOMATIQUES d'un même compte : un passage n'en accepte plus qu'UNE, les suivantes au
    // passage suivant (chaque minute) — et jamais plus de 3 par visite (OFFRES_MAX_PAR_VISITE).
    dit(accepts(f.j) === 1, "volume borné : 4 offres éligibles ⇒ 1 par passage (pas de rafale), jamais plus de 3", `accepts=${accepts(f.j)}`); }

  // I — offre SOUS le seuil de refus : UN refus part ; pas de message si aucun texte.
  { const { f } = await run({ offres: [{ item: 444, tx: 9001, oid: 7001, price: 20, refuse: 30 }] });  // 20 < 30
    dit(refus(f.j) === 1 && accepts(f.j) === 0, "offre < refuse : UN refus part (PUT …/reject), aucune acceptation", `refus=${refus(f.j)} acc=${accepts(f.j)}`);
    dit(messages(f.j) === 0, "aucun message configuré ⇒ refus SANS rien écrire à l'acheteur"); }

  // J — offre ENTRE le refuse et le mini : rien (à lui de négocier).
  { const { f } = await run({ offres: [{ item: 444, tx: 9001, oid: 7001, price: 35, min: 40, refuse: 30 }] });  // 30 ≤ 35 < 40
    dit(accepts(f.j) === 0 && refus(f.j) === 0, "offre entre le refuse et le mini : ni accepté ni refusé"); }

  // K — refus AVEC le message du vendeur : le refus ET son message partent.
  { const { f } = await run({ offres: [{ item: 444, tx: 9001, oid: 7001, price: 20, refuse: 30 }], msgRefus: 'Merci, trop bas pour moi 🙂' });
    dit(refus(f.j) === 1 && messages(f.j) === 1, "refus + message du vendeur : le refus ET SON message (POST …/replies) partent", `refus=${refus(f.j)} msg=${messages(f.j)}`); }

  // L — (2 nov., audit « plateformes » P2) LA GARDE : vendue ailleurs ⇒ jamais acceptée.
  { const { f } = await run({ offres: [OFFRE], garde: { ...GARDE_OK(), items: [String(OFFRE.item)] } });
    dit(accepts(f.j) === 0, "paire VENDUE AILLEURS (garde la nomme) : l'offre ≥ mini n'est PAS acceptée", `accepts=${accepts(f.j)}`);
    dit(!(f.store.vrmOffresFaites || {})[String(OFFRE.oid)], "l'offre n'est pas marquée « traitée » (rien n'a été répondu)"); }
  { const { f } = await run({ offres: [OFFRE], garde: { ...GARDE_OK(), complet: false, manques: ['Leboncoin non relu'] } });
    dit(accepts(f.j) === 0, "garde INCOMPLÈTE (une plateforme pas relue) : rien n'est accepté — pas su ≠ oui", `accepts=${accepts(f.j)}`); }
  { const { f } = await run({ offres: [OFFRE], garde: { ...GARDE_OK(), at: Date.now() - 49 * 3600 * 1000 } });
    dit(accepts(f.j) === 0, "garde PÉRIMÉE (plus de 48 h, VRM pas rouvert) : rien n'est accepté", `accepts=${accepts(f.j)}`); }
  { const { f } = await run({ offres: [OFFRE], garde: null });
    dit(accepts(f.j) === 0, "garde ABSENTE : rien n'est accepté", `accepts=${accepts(f.j)}`); }
  { const { f } = await run({ offres: [{ item: 444, tx: 9001, oid: 7001, price: 20, refuse: 30 }], garde: null });
    dit(refus(f.j) === 1, "garde absente : le REFUS sous le seuil part quand même (il ne vend rien)", `refus=${refus(f.j)}`); }
  { const { f } = await run({ offres: [OFFRE], garde: { ...GARDE_OK(), items: ['999999'] } });
    dit(accepts(f.j) === 1, "garde complète qui nomme une AUTRE annonce : l'offre est acceptée", `accepts=${accepts(f.j)}`); }


  // M — (20 déc.) LE MESSAGE APRÈS L'ACCEPTATION : prérempli de SES mots, seulement si la conversation n'a pas été engagée.
  for (const x of await scenariosMessage()) dit(x.ok, x.nom, x.det);
  console.log('\nLe robot dit ce qu’il a fait et pourquoi (20 déc.)');
  for (const x of await scenariosRobot()) dit(x.ok, x.nom, x.det);

  console.log(ko
    ? `\n❌ audit-moteur-offres : ${ko} contrôle(s) rouge(s), ${ok} vert(s)`
    : `\n✅ audit-moteur-offres : ${ok} contrôles — le moteur accepte sous garde, et rien ne part dans les six cas interdits`);
  process.exit(ko ? 1 : 0);
})();
