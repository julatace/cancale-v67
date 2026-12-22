// ════════════════════════════════════════════════════════════════════════════
//  audit-lignes-geste — la route `POST /api/compte?mode=lignes-geste` (api/_lib/lignes-geste.js) EXÉCUTÉE, avec un
//  faux serveur en mémoire (aucune base, aucune clé réelle), et la liste de l'extension comparée à celle du serveur.
//   G1 abonnement pas obligatoire, offre complète, propriétaire, « pas su » : rien n'est écrit (409 / 503) ;
//   G2 Gratuit et Extension : seules les lignes de travail d'un geste (coffre, brouillon, trace, catégorie, ce que
//      relit la file des favoris, présence) et les VENTES Vinted sont rangées ; achats, `main` refusés ;
//   G7 (21 déc., décision de Julien, « 1 oui » : un compte Gratuit GARDE l'enregistrement de ses nouvelles ventes Vinted)
//      la liste des ventes et le détail d'une transaction VENDEUR (même n°) sont rangés ; un détail acheteur, sans côté,
//      d'un autre n°, la liste des achats : refusés — ROUGE sur le code d'avant (qui refusait toute vente) ;
//   G3 le propriétaire de la ligne est TOUJOURS le vendeur de la session (jamais un champ du corps) ;
//   G4 bornes : sans session 401, trop de lignes 400, trop gros 413, écriture ratée 503 (jamais 200) ;
//   G5 l'extension (`LIGNES_GESTE_RE`, background.js) n'envoie que ce que le serveur accepterait ;
//   G6 le VRAI background.js (vm) : refus de la base (403) ⇒ un coffre, la liste des ventes, un détail vendeur passent par
//      la route ; un détail acheteur non ; 409 retenu ; 429 (hors fenêtre, plafond) ⇒ l'extension se tait.
//   ⚠️ (22 déc., Julien, « gratuits légers », api/_lib/gratuits-legers.js) G2/G7 suivent la règle PAR PLAN : le Gratuit
//      n'a plus la LISTE de ses ventes (historique) ni bordereau ni achat — seulement le détail d'une vente RÉCENTE ;
//      l'Extension (10 €) a ventes, bordereaux, colis achetés ; G8 : fenêtre de lecture du Gratuit, plafonds.
//  Preuve : `--prouve` rejoue 9 mutations (dans une copie) qui doivent toutes rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.join(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE || RACINE_DEPOT;

const MUTATIONS = [
  ['écrit sans abonnement obligatoire', 'api/_lib/lignes-geste.js', "  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };", ''],
  ['écrit pour une offre complète', 'api/_lib/lignes-geste.js', "  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };", ''],
  ['tout passe (main, achats)', 'api/_lib/lignes-geste.js', "{ nom: 'presence', re: new RegExp(`^presence_${NAV}$`) },", "{ nom: 'presence', re: new RegExp(`^presence_${NAV}$`) }, { nom: 'tout', re: /^(main|harvest_.*)$/ },"],
  ['extension : pas de route', 'vinted-sync-extension/background.js', "if (table === 'app_data' && res.status === 403 && await lignesGesteParServeur(list)) {", "if (false) {"],
  ['extension : tout part', 'vinted-sync-extension/background.js', "  const lignes = list.filter((r) => r && (LIGNES_GESTE_RE.test(String(r.id || '')) || detailVenteGeste(r))).map(", "  const lignes = list.filter((r) => r).map("],
  // (21 déc.) Le code d'avant : aucune vente ne passait.
  ['serveur : ventes refusées (avant le 21 déc.)', 'api/_lib/lignes-geste.js', "  { nom: 'ventes', re: new RegExp(`^harvest_${UID}_orders_sold$`) },", ''],
  // (22 déc.) Le Gratuit retrouve son historique ; la fenêtre de lecture disparaît ; les plafonds disparaissent.
  ['gratuit : la liste des ventes repasse', 'api/_lib/gratuits-legers.js', "  [PLAN_GRATUIT]: Object.freeze(['coffre', 'brouillon', 'repub-trace', 'categorie', 'favoris', 'conversation', 'favoris-reglages', 'presence', 'vente']),", "  [PLAN_GRATUIT]: Object.freeze(['coffre', 'brouillon', 'repub-trace', 'categorie', 'favoris', 'conversation', 'favoris-reglages', 'presence', 'vente', 'ventes', 'bordereau']),"],
  ['gratuit : une vente ancienne passe', 'api/_lib/gratuits-legers.js', "  if (plan === PLAN_GRATUIT && famille === 'vente') return venteRecente(data, maintenant);", ''],
  ['gratuit : lecture de fond acceptée', 'api/_lib/lignes-geste.js', "else { const f = decisionFenetre({ plan, famille: fam, fenetreJusqua, maintenant }); if (!f.ok) raison = f.raison; }", ''],
  ['plafond de taille retiré', 'api/_lib/lignes-geste.js', "else if (ligneTropGrosse(plan, l.data)) raison = 'trop-gros';", ''],
  ['plafond d’écritures ignoré', 'api/_lib/lignes-geste.js', "  if (!ce.ok) { try { res.setHeader('Retry-After', '3600'); } catch (_) {} return repondre(429, { ok: false, raison: ce.raison }); }", ''],
  ['extension : 429 renvoyé aussitôt', 'vinted-sync-extension/background.js', "  if (Date.now() < _lignesGestePauseJusqua) { noterDiag('lignes_geste_pause'); return false; }", ''],
  ['serveur : un achat passe pour une vente', 'api/_lib/lignes-geste.js', "t.user_side === 'seller' && String(t.id) === m[1]);\n};", "t.user_side);\n};"],
  ['extension : le détail d’une vente ne part pas', 'vinted-sync-extension/background.js', "LIGNES_GESTE_RE.test(String(r.id || '')) || detailVenteGeste(r))", "LIGNES_GESTE_RE.test(String(r.id || '')))"],
  // (21 déc., décision finale) les places de comptes Vinted et les achats de l'Extension.
  ['un brouillon pris pour un compte', 'api/_lib/lignes-geste.js', "|^vrm_favoris_reglages_(${UID})$`);", "|^(?:vinted_brouillon|vrm_favoris_reglages)_(${UID})$`);"],
  ['registre des places muet = écrit', 'api/_lib/lignes-geste.js', "    if ([...verdict.values()].includes('pas-su')) return repondre(503, { ok: false, raison: 'pas-su' });\n", ''],
  ['comptes illimités au Gratuit', 'api/_lib/lignes-geste.js', "  const max = droitsDuPlan(p.plan).comptesVinted;", "  const max = null;"],
  ['Extension sans ses achats', 'api/_lib/lignes-geste.js', "  { nom: 'achats', re: new RegExp(`^harvest_${UID}_orders_purchased$`) },", ''],
  ['propriétaire lu du corps', 'api/_lib/lignes-geste.js', "map((l) => ({ owner: u.id, id: String(l.id), data: l.data }))", "map((l) => ({ owner: l.owner || u.id, id: String(l.id), data: l.data }))"],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lignes-geste-'));
    for (const x of ['api', 'scripts', 'src', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(d, 'package.json'));
    const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-lignes-geste.cjs')], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe', timeout: 120000 }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert'}`);
    if (rouge) attrapees++;
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const MOI = '11111111-2222-4333-8444-555555555555';
const AUTRE = '99999999-2222-4333-8444-555555555555';
const GESTE = ['harvest_123_label_4400001', 'harvest_123_label_latest', 'coffre_123_456', 'vinted_brouillon_789',   // 789 : le n° d'un BROUILLON, pas un compte Vinted
  'repub_trace_123_nav-1', 'vinted_champs_1231', 'vinted_tailles_77',
  'harvest_123_notifications', 'harvest_123_favoris_archive', 'harvest_123_wreq_api_v2_conversations', 'harvest_123_inbox',
  'harvest_123_listings', 'harvest_123_conv_9876', 'vrm_favoris_reglages_123', 'presence_abc-DEF_1'];
const DONNEES = ['main', 'harvest_123_sales', 'harvest_123_orders', 'harvest_123_purchases', 'harvest_123_txn_55', 'vinted_accounts', 'harvest_123_orders_purchased', 'harvest_123_orders_sold_x',
  'coffre_123', 'coffre_abc_456', 'harvest_x_listings', 'vrm_urssaf_declare', 'vrm_operations_v1', 'harvest_123_listings_extra', 'presence_', 'import_vinted_123', 'harvest_123_label_', 'harvest_123_label_abc'];

(async () => {
  const L = await import('file://' + path.join(RACINE, 'api', '_lib', 'lignes-geste.js'));
  // (22 déc., fusion) le débit en mémoire (30/min) remis à zéro avant chaque appel : les contrôles jugent la RÈGLE, pas le rythme.
  const DV = await import('file://' + path.join(RACINE, 'api', '_lib', 'debit-vendeur.js')).catch(() => null);
  process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
  // (22 déc.) `fenetre` : la fenêtre de lecture du Gratuit (ouverte par défaut) ; `compte` : le compteur d'écritures.
  // (21 déc.) les places de comptes Vinted (064) : `places` = les comptes déjà placés, dans l'ordre ; 'PAS_SU' = registre muet.
  const appel = async ({ u = { id: MOI }, acc = { obligatoire: true, proprietaire: false }, plan = 'gratuit', corps, ecrire, fenetre = Date.now() + 600000, compte = 1, places = [] } = {}) => {
    if (DV && DV._viderDebits) DV._viderDebits();
    const ecrits = [];
    let code = 0, rendu = null;
    const res = { status(c) { code = c; return this; }, json(j) { rendu = j; return this; }, setHeader() {} };
    await L.routeLignesGeste({ headers: {} }, res, corps, {
      utilisateurDe: async () => u, accesDe: async () => (acc === 'PAS_SU' ? undefined : acc), planDe: async () => (plan === 'PAS_SU' ? { plan: undefined } : { plan }),
      ecrire: ecrire || (async (l) => { ecrits.push(...l); return true; }),
      lireFenetre: async () => fenetre, compterEcritures: async () => compte,
      // (22 déc., QA D3) la route LIT la place (`placeLue`), jamais ne la prend : 0 = une place libre l'attend (rien n'est posé).
      placeLue: async (o, pf, c, max) => { if (places === 'PAS_SU') return null; const i = places.indexOf(c); if (i >= 0) return i + 1 <= max ? i + 1 : -1; return places.length >= max ? -1 : 0; },
    });
    return { code, rendu, ecrits };
  };
  const tout = [...GESTE, ...DONNEES].map((id) => ({ id, data: { v: 1 }, owner: AUTRE }));

  // G1
  for (const [nom, o] of [['pas obligatoire', { acc: { obligatoire: false } }], ['offre Une plateforme', { plan: 'solo' }], ['offre Toutes', { plan: 'pro' }],
    ['plan pas su (null)', { plan: null }]]) {
    const r = await appel({ ...o, corps: { lignes: tout.slice(0, 5) } });
    dit(r.code === 409 && r.ecrits.length === 0, `G1 ${nom} : 409, rien d’écrit`, `${r.code} ${r.ecrits.length}`);
  }
  { const r = await appel({ acc: 'PAS_SU', corps: { lignes: tout.slice(0, 2) } }); dit(r.code === 503 && !r.ecrits.length, 'G1 accès pas su : 503, rien d’écrit'); }
  { const r = await appel({ plan: 'PAS_SU', corps: { lignes: tout.slice(0, 2) } }); dit(r.code === 503 && !r.ecrits.length, 'G1 plan illisible : 503, rien d’écrit'); }

  // G2 + G3 (par lots de 40 au plus)
  for (const plan of ['gratuit', 'extension']) {
    const r1 = await appel({ plan, corps: { lignes: tout.slice(0, 40) } });
    const ids = new Set(r1.ecrits.map((x) => x.id));
    // (21 déc.) l'Extension range aussi la liste de SES achats (`harvest_{uid}_orders_purchased`) ; le Gratuit non.
    const DONNEES_P = plan === 'extension' ? DONNEES.filter((id) => id !== 'harvest_123_orders_purchased') : DONNEES;
    const geste = GESTE.every((id) => ids.has(id)), aucune = DONNEES_P.every((id) => !ids.has(id));
    dit(r1.code === 200 && geste && aucune, `G2 ${plan} : les ${GESTE.length} lignes de geste rangées, aucune donnée de VRM`, JSON.stringify([...ids].filter((i) => !GESTE.includes(i))));
    dit(r1.rendu && DONNEES_P.every((id) => r1.rendu.refusees.includes(id)), `G2 ${plan} : chaque ligne refusée est NOMMÉE dans la réponse`);
    dit(r1.ecrits.length > 0 && r1.ecrits.every((x) => x.owner === MOI), `G3 ${plan} : le propriétaire est le vendeur de la session, jamais celui du corps`);
  }
  { const r = await appel({ corps: { lignes: [{ id: 'coffre_1_2', data: [1, 2] }, { id: 'coffre_1_3', data: null }] } }); dit(r.code === 200 && !r.ecrits.length, 'G2 une donnée qui n’est pas un objet : refusée'); }

  // G7 (22 déc., remplace le 21 déc.) : le Gratuit garde ses NOUVELLES ventes (détail vendeur récent), jamais la liste
  // (historique), ni un bordereau, ni un achat ; l'Extension (10 €) a ventes, bordereaux, colis achetés.
  const ilya = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const tx = (id, side, n = id.split('_').pop(), date = ilya(2)) => ({ id, data: { capturedAt: 1, payload: { transaction: side === undefined ? { id: Number(n), debit_processed_at: date } : { id: Number(n), user_side: side, debit_processed_at: date } } } });
  const lignesG7 = () => [{ id: 'harvest_123_orders_sold', data: { payload: { my_orders: [] } } }, tx('harvest_123_txn_55', 'seller'),
    tx('harvest_123_txn_56', 'buyer'), tx('harvest_123_txn_57', undefined), tx('harvest_123_txn_58', 'seller', '59'),
    { id: 'harvest_123_txn_60', data: { v: 1 } }, { id: 'harvest_123_orders_purchased', data: { payload: {} } },
    { id: 'harvest_123_label_55', data: { pdf: 'x' } }, tx('harvest_123_txn_61', 'seller', '61', ilya(45)), tx('harvest_123_txn_62', 'seller', '62', null)];
  for (const [plan, attendu] of [['gratuit', ['harvest_123_label_55', 'harvest_123_txn_55']],
    ['extension', ['harvest_123_label_55', 'harvest_123_orders_purchased', 'harvest_123_orders_sold', 'harvest_123_txn_55', 'harvest_123_txn_56', 'harvest_123_txn_61', 'harvest_123_txn_62']]]) {
    const r = await appel({ plan, corps: { lignes: lignesG7() } });
    const ids = [...new Set(r.ecrits.map((x) => x.id))].sort();
    dit(r.code === 200 && JSON.stringify(ids) === JSON.stringify(attendu) && r.ecrits.every((x) => x.owner === MOI),
      `G7 ${plan} : ${plan === 'gratuit' ? 'seul le détail d’une vente RÉCENTE (aucun historique : ni liste des ventes, ni vente ancienne ou sans date, ni achat) ; le bordereau passe toujours (QA D4)' : 'ventes, détail vendeur ou acheteur, bordereau, achats rangés ; sans côté, autre n° refusés'}`, JSON.stringify(ids));
  }
  { const r = await appel({ plan: 'gratuit', corps: { lignes: lignesG7() } }); dit(r.rendu && r.rendu.raisons && r.rendu.raisons.harvest_123_orders_sold === 'famille' && !!r.rendu.raisons.harvest_123_orders_purchased && !r.rendu.raisons.harvest_123_label_55, 'G7 gratuit : chaque refus d’historique porte SA raison (« famille »)'); }

  // G8f (22 déc.) : la fenêtre de lecture du Gratuit, les plafonds par plan.
  {
    const hors = await appel({ plan: 'gratuit', fenetre: null, corps: { lignes: [{ id: 'harvest_123_listings', data: { a: 1 } }, { id: 'harvest_123_notifications', data: { a: 1 } }] } });
    dit(hors.code === 429 && hors.rendu.raison === 'hors-fenetre' && !hors.ecrits.length, 'G8f gratuit : une lecture de fond (fenêtre fermée) ⇒ 429 « hors-fenetre », rien d’écrit', `${hors.code}`);
    const passee = await appel({ plan: 'gratuit', fenetre: Date.now() - 1000, corps: { lignes: [{ id: 'harvest_123_listings', data: { a: 1 } }] } });
    dit(passee.code === 429 && !passee.ecrits.length, 'G8f gratuit : fenêtre passée ⇒ refusée');
    const dedans = await appel({ plan: 'gratuit', corps: { lignes: [{ id: 'harvest_123_listings', data: { a: 1 } }] } });
    dit(dedans.code === 200 && dedans.ecrits.length === 1, 'G8f gratuit : à l’ouverture (fenêtre ouverte) ⇒ ses annonces actuelles rangées');
    const geste = await appel({ plan: 'gratuit', fenetre: null, corps: { lignes: [{ id: 'coffre_1_2', data: {} }, { id: 'vinted_brouillon_3', data: {} }] } });
    dit(geste.code === 200 && geste.ecrits.length === 2, 'G8f gratuit : un geste en cours (coffre, brouillon) passe même fenêtre fermée');
    const pasSu = await appel({ plan: 'gratuit', fenetre: undefined, corps: { lignes: [{ id: 'harvest_123_listings', data: { a: 1 } }] } });
    dit(pasSu.code === 200 && pasSu.ecrits.length === 1, 'G8f gratuit : fenêtre PAS SUE (migration absente) ⇒ passe comme avant (rien perdu)');
    const ext = await appel({ plan: 'extension', fenetre: null, corps: { lignes: [{ id: 'harvest_123_listings', data: { a: 1 } }] } });
    dit(ext.code === 200 && ext.ecrits.length === 1, 'G8f extension : pas de fenêtre (sa capture reste)');
    const P = await import('file://' + path.join(RACINE, 'api', '_lib', 'gratuits-legers.js'));
    const gros = (o) => ({ id: 'harvest_123_listings', data: { x: 'a'.repeat(o) } });
    const g1 = await appel({ plan: 'gratuit', corps: { lignes: [gros(P.PLAFONDS_PLAN.gratuit.octetsLigne + 10)] } });
    dit(!g1.ecrits.length && g1.rendu && g1.rendu.raisons && g1.rendu.raisons.harvest_123_listings === 'trop-gros', 'G8f gratuit : une ligne au-delà de son plafond de taille ⇒ refusée « trop-gros », jamais tronquée', JSON.stringify(g1.rendu && g1.rendu.raisons));
    const e1 = await appel({ plan: 'extension', corps: { lignes: [gros(P.PLAFONDS_PLAN.gratuit.octetsLigne + 10)] } });
    dit(e1.code === 200 && e1.ecrits.length === 1, 'G8f extension : la même ligne tient sous SON plafond (4 Mo)');
    const plein = await appel({ plan: 'gratuit', compte: -1, corps: { lignes: [{ id: 'coffre_1_2', data: {} }] } });
    dit(plein.code === 429 && plein.rendu.raison === 'plafond-heure' && !plein.ecrits.length, 'G8f plafond d’écritures par heure atteint ⇒ 429 dit, rien d’écrit');
    const cpPasSu = await appel({ plan: 'gratuit', compte: undefined, corps: { lignes: [{ id: 'coffre_1_2', data: {} }] } });
    dit(cpPasSu.code === 200 && cpPasSu.ecrits.length === 1, 'G8f compteur pas su ⇒ passe (le débit en mémoire reste)');
  }
  // G8 (21 déc.) les comptes Vinted de l'offre : Gratuit 1, Extension 5 ; un compte au-delà ⇒ ses lignes refusées ; registre muet ⇒ 503.
  {
    // Le 1er compte a pris SA place par un vrai geste (porte `permis`) : ici, aucune ligne n'en prend.
    const places = ['111'];
    const r1 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'coffre_111_1', data: {} }] } });
    const r2 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'coffre_222_1', data: {} }, { id: 'vinted_champs_9', data: {} }] } });
    const r3 = await appel({ plan: 'gratuit', places, corps: { lignes: [{ id: 'vinted_brouillon_55501', data: {} }, { id: 'vinted_brouillon_55502', data: {} }] } });
    dit(r1.code === 200 && r1.ecrits.length === 1 && r2.code === 200 && r2.ecrits.map((x) => x.id).join() === 'vinted_champs_9' && r2.rendu.refusees.includes('coffre_222_1') && r3.ecrits.length === 2 && places.length === 1,
      'G8 Gratuit : le compte qui a SA place range ses lignes ; un 2e compte est refusé ; une ligne d’aucun compte (catégorie, brouillon) passe', JSON.stringify([r1.ecrits.map((x) => x.id), r2.ecrits.map((x) => x.id), r2.rendu]));
    // (22 déc., QA D3) Une ligne captée d'un 2e compte, AVANT tout geste : rangée (une place est libre) mais AUCUNE place prise —
    // le compte principal garde la sienne pour son premier geste.
    const vides = [];
    const rv = await appel({ plan: 'gratuit', places: vides, corps: { lignes: [{ id: 'harvest_70009_listings', data: { payload: {} } }] } });
    dit(rv.code === 200 && rv.ecrits.length === 1 && vides.length === 0, 'G8b une ligne captée ne prend JAMAIS de place (seul un vrai geste en prend une)', JSON.stringify([rv.code, rv.ecrits.length, vides]));
    // (22 déc., QA D2/D4) Le BORDEREAU capté passe pour toutes les offres, même pour un compte au-delà des places.
    for (const plan of ['gratuit', 'extension']) {
      const pb = plan === 'gratuit' ? ['111'] : ['1', '2', '3', '4', '5'];
      const rb = await appel({ plan, places: pb, corps: { lignes: [{ id: 'harvest_70009_label_4400001', data: { pdfB64: 'JVBERi0=' } }, { id: 'harvest_70009_label_latest', data: { pdfB64: 'JVBERi0=' } }] } });
      dit(rb.code === 200 && rb.ecrits.map((x) => x.id).sort().join() === 'harvest_70009_label_4400001,harvest_70009_label_latest', `G9 ${plan} : le bordereau d’un compte au-delà des places est rangé (obligation d’envoi)`, JSON.stringify([rb.code, rb.rendu]));
    }
    { const rb = await appel({ plan: 'gratuit', places: 'PAS_SU', corps: { lignes: [{ id: 'harvest_70009_label_4400001', data: {} }] } }); dit(rb.code === 200 && rb.ecrits.length === 1, 'G9 registre des places muet : le bordereau passe quand même', JSON.stringify([rb.code, rb.rendu])); }
    const pl = ['901', '902', '903', '904', '905'];
    const rs = [];
    for (let i = 1; i <= 6; i++) rs.push(await appel({ plan: 'extension', places: pl, corps: { lignes: [{ id: `harvest_${900 + i}_listings`, data: {} }] } }));
    dit(rs.slice(0, 5).every((r) => r.ecrits.length === 1) && rs[5].ecrits.length === 0 && rs[5].rendu.comptes && rs[5].rendu.comptes.plafond === 5, 'G8 Extension : 5 comptes Vinted rangent, le 6e est refusé', JSON.stringify(rs.map((r) => r.ecrits.length)));
    const rp = await appel({ plan: 'gratuit', places: 'PAS_SU', corps: { lignes: [{ id: 'coffre_111_1', data: {} }] } });
    dit(rp.code === 503 && !rp.ecrits.length, 'G8 registre des places muet : 503, rien d’écrit (jamais une place offerte)', JSON.stringify([rp.code, rp.rendu]));
  }
  { const r = await appel({ plan: 'pro', corps: { lignes: [tx('harvest_123_txn_55', 'seller')] } }); dit(r.code === 409 && !r.ecrits.length, 'G7 offre complète : elle écrit elle-même (409), rien par la route'); }

  // G4
  { const r = await appel({ u: null, corps: { lignes: tout.slice(0, 1) } }); dit(r.code === 401 && !r.ecrits.length, 'G4 sans session : 401'); }
  { const r = await appel({ corps: { lignes: Array.from({ length: 41 }, (_, i) => ({ id: `coffre_1_${i + 1}`, data: {} })) } }); dit(r.code === 400 && !r.ecrits.length, 'G4 41 lignes : 400'); }
  { const r = await appel({ corps: { lignes: [{ id: 'harvest_1_listings', data: { x: 'a'.repeat(L.OCTETS_MAX + 10) } }] } }); dit(r.code === 413 && !r.ecrits.length, 'G4 plus de 4 Mo : 413'); }
  { const r = await appel({ corps: { lignes: [{ id: 'coffre_1_2', data: {} }] }, ecrire: async () => false }); dit(r.code === 503 && r.rendu && r.rendu.ok === false, 'G4 écriture ratée : 503, jamais 200'); }

  // G5 : l'extension n'envoie que ce que le serveur accepte.
  const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const m = /const LIGNES_GESTE_RE = (\/.+\/);\n/.exec(bg);
  dit(!!m, 'G5 la liste de l’extension est là');
  if (m) {
    const re = eval(m[1]);   // eslint-disable-line no-eval — un littéral d'expression régulière du dépôt
    const echant = [...GESTE, ...DONNEES, 'coffre_0_1', 'harvest_123_conv_', 'repub_trace_1_' + 'x'.repeat(65), 'vinted_champs_12345678901'];
    // (21 déc.) l'extension envoie aussi ce que l'offre Extension accepte (ses achats) : la route juge selon le plan.
    const ecarts = echant.filter((id) => re.test(id) !== !!(L.familleGeste(id) || L.familleDuPlan('extension', id)));
    dit(ecarts.length === 0, 'G5 extension = serveur sur chaque identifiant essayé', ecarts.join(', '));
  }
  // G6 : le VRAI background.js (vm) — la base refuse (403) ⇒ les lignes de geste passent par la route ; le reste non.
  const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
  const fondRefus = (reponse) => {
    const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), vrm: async (e) => (e.mode === 'lignes-geste' ? reponse(e) : null) });
    const fetch0 = f.ctx.fetch;
    f.ctx.fetch = async (url, opts = {}) => {
      if (/\/rest\/v1\/app_data\?on_conflict=/.test(String(url)) && String(opts.method || '').toUpperCase() === 'POST')
        return { ok: false, status: 403, headers: { get: () => 'application/json' }, json: async () => ({ code: '42501' }), text: async () => '{"code":"42501"}' };
      return fetch0(url, opts);
    };
    f.routes = () => f.j.vrmApi.filter((e) => e.mode === 'lignes-geste');
    return f;
  };
  const OUI = (e) => ({ status: 200, body: { ok: true, acceptees: (e.corps.lignes || []).map((l) => l.id), refusees: [] } });
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: { title: 'inventé' } }], 'id');
    const rt = f.routes();
    dit(r === true && rt.length === 1 && rt[0].corps.lignes[0].id === 'coffre_111_222' && /^Bearer /.test(String(rt[0].headers.Authorization || '')),
      'G6 extension : coffre refusé par la base ⇒ rangé par la route (session du vendeur), l’écriture réussit', JSON.stringify({ r, n: rt.length }));
  }
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'harvest_111_sales', data: {} }], 'id');
    dit(r === false && f.routes().length === 0, 'G6 extension : une ligne inconnue (« harvest_…_sales ») refusée ne part pas vers la route', JSON.stringify({ r, n: f.routes().length }));
  }
  // (21 déc., « 1 oui ») Les ventes Vinted captées, refusées par la base (Gratuit, abonnement exigé) ⇒ rangées par la route.
  for (const [id, data, attendu, nom] of [
    ['harvest_111_orders_sold', { payload: { my_orders: [{ transaction_id: 9 }] } }, true, 'la liste des ventes'],
    ['harvest_111_txn_9', { payload: { transaction: { id: 9, user_side: 'seller', status: 230 } } }, true, 'le détail d’une vente (côté vendeur)'],
    // (21 déc., décision finale) les achats partent aussi (l'offre Extension les range ; au Gratuit, la route les refuse).
    ['harvest_111_txn_8', { payload: { transaction: { id: 8, user_side: 'buyer', status: 230 } } }, true, 'le détail d’un achat (côté acheteur)'],
    ['harvest_111_orders_purchased', { payload: { my_orders: [] } }, true, 'la liste des achats'],
    ['harvest_111_txn_7', { payload: { transaction: { id: 7, status: 230 } } }, false, 'un détail sans côté'],
  ]) {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id, data }], 'id');
    const n = f.routes().length;
    dit(attendu ? (r === true && n === 1 && f.routes()[0].corps.lignes[0].id === id) : (r === false && n === 0),
      `G6 extension : ${nom} refusé par la base ⇒ ${attendu ? 'rangé par la route' : 'ne part pas vers la route'}`, JSON.stringify({ r, n }));
  }
  {
    const f = fondRefus(() => ({ status: 429, body: { ok: false, raison: 'hors-fenetre' } }));
    const r1 = await f.ctx.supabaseUpsert('app_data', [{ id: 'harvest_111_listings', data: {} }], 'id');
    const r2 = await f.ctx.supabaseUpsert('app_data', [{ id: 'harvest_111_listings', data: {} }], 'id');
    dit(r1 === false && r2 === false && f.routes().length === 1, 'G6 extension : 429 (hors fenêtre) ⇒ échec, la route n’est pas rappelée aussitôt', JSON.stringify({ r1, r2, n: f.routes().length }));
  }
  {
    const f = fondRefus(OUI);
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }, { id: 'main', data: {} }], 'id');
    dit(r === false && f.routes().length === 0, 'G6 extension : un envoi mêlé (geste + main) ne part pas', JSON.stringify({ r, n: f.routes().length }));
  }
  {
    const f = fondRefus(() => ({ status: 409, body: { ok: false, raison: 'ecriture-directe' } }));
    const r1 = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }], 'id');
    const r2 = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_333', data: {} }], 'id');
    dit(r1 === false && r2 === false && f.routes().length === 1, 'G6 extension : « écris toi-même » (409) retenu, la route n’est pas rappelée aussitôt', JSON.stringify({ r1, r2, n: f.routes().length }));
  }
  {
    const f = fondRefus((e) => ({ status: 200, body: { ok: true, acceptees: [], refusees: (e.corps.lignes || []).map((l) => l.id) } }));
    const r = await f.ctx.supabaseUpsert('app_data', [{ id: 'coffre_111_222', data: {} }], 'id');
    dit(r === false, 'G6 extension : le serveur refuse la ligne ⇒ l’écriture est un échec (le coffre manquant arrête la republication)', JSON.stringify({ r }));
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
