// ════════════════════════════════════════════════════════════════════════════
//  eBAY « TRÈS SIMPLE » (9 déc. 2026, lot ebay-import-reussite) — EXÉCUTÉ + STATIQUE
//
//  1. « Importer mes annonces Vinted » : il coche, VRM crée des BROUILLONS eBay, rien n'est publié sans son toucher ;
//  2. l'écran de réussite à la PREMIÈRE vente eBay, montré UNE fois ;
//  3. la part eBay du récap de la semaine (écran « Ma semaine » et notification du dimanche, qui existe déjà).
//
//  On exige :
//    I  CE QUI S'IMPORTE (src/ebay/importVinted.js, exécuté) : en ligne PROUVÉE (« chez moi » ne suffit pas), un N°
//       porté par UNE annonce (50 annonces identiques : seule l'identité compte), pas vendue, pas déjà sur eBay (SKU),
//       pas déjà en brouillon (même annonce OU même N°), pas la jumelle par photo ; une source pas lue ⇒ RIEN proposé ;
//    P  LE PLANCHER : jamais franchi — ni à l'import (prix Vinted sous le prix mini / l'achat + 10 % ⇒ écartée), ni à
//       la publication d'un brouillon dont il a baissé le prix (`gardePublication`, jamais confirmable) ;
//    B  BROUILLONS SEULEMENT : le chemin de l'import (la feuille, `creerBrouillonImport`, `preparerBrouillonPartout`)
//       n'appelle JAMAIS la publication ; « Publier » passe par askConfirm, `confirme: true`, l'identifiant d'envoi
//       RANGÉ avant l'appel (488 d'eBay) ; plafond par geste = celui de l'agent eBay (20) ;
//    D  JAMAIS DEUX FOIS : un lot s'ARRÊTE au premier échec (rien d'autre ne part) ; un envoi incertain arrête aussi ;
//       `preparerBrouillonPartout` refuse un second brouillon pour le même N° ;
//    F  LA FÊTE UNE FOIS : montrée pour la seule vente eBay, jamais avant le nuage, jamais en mode exemple, jamais
//       si le marqueur est posé, jamais « fêtée en retard » (plusieurs ventes ⇒ marquée en silence) ; le marqueur est
//       synchronisé (SYNC_KEYS) et écrit À L'OUVERTURE ;
//    R  LE RÉCAP : un tri des lignes « vendu » (net eBay), « au moins » nommé, eBay pas lu ⇒ pas de chiffre ; la ligne
//       entre dans la notification EXISTANTE (aucune seconde notification) ;
//    T  les textes : tous par tr() dans les 5 langues ; aucun « paire », « pointure », « encaissé » ; VRM n'achète
//       jamais d'étiquette.
//  `--mutations` : chaque mutation (réaffaiblir une règle) doit faire rougir au moins un contrôle.
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// Le corps d'une fonction (jusqu'à l'accolade qui la ferme), lu dans une source.
function corps(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return '';
  const m = /\)\s*(?:=>\s*)?\{/.exec(src.slice(i)); if (!m) return '';
  const a = i + m.index + m[0].length - 1;
  let n = 0;
  for (let k = a; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) return src.slice(i, k + 1); } }
  return '';
}

const FICHIERS_MODULES = ['src/ebay/importVinted.js', 'src/ebay/premiereVente.js', 'src/ebay/recapSemaine.js', 'src/gardePrix.js', 'src/plancherPrix.js', 'src/photosAnnonce.js'];
const FICHIERS_TEXTE = { ebay: 'src/ecrans/Ebay.jsx', feuille: 'src/ebay/ImportVinted.jsx', fete: 'src/ebay/PremiereVenteEbay.jsx', app: 'src/App.jsx',
  bilan: 'api/_lib/bilan-semaine.js', semaine: 'src/maSemaine.js', semaineVue: 'src/MaSemaine.jsx', agent: 'src/agentEbay.js', fr: 'src/i18n/langues/fr/ebayImport.js', journee: 'src/ecrans/Comptabilite.jsx' };

// Les modules purs, copiés dans un dossier à part (une mutation ne touche que la copie).
async function chargerModules(mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ebay-import-'));
  try {
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); require('./_i18n-copie.cjs').copierI18n(path.join(dir, 'src'));
    for (const f of FICHIERS_MODULES) {
      let s = lire(f); if (!s) return null;
      if (mut && mut.fichier === f) { if (!s.includes(mut.de)) return { introuvable: true }; s = s.replace(mut.de, mut.vers); }
      const cible = path.join(dir, f); fs.mkdirSync(path.dirname(cible), { recursive: true }); fs.writeFileSync(cible, s);
    }
    const imp = (f) => import(pathToFileURL(path.join(dir, f)).href);
    return { I: await imp('src/ebay/importVinted.js'), F: await imp('src/ebay/premiereVente.js'), R: await imp('src/ebay/recapSemaine.js') };
  } catch (e) { return { erreur: String(e && e.message || e) }; }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}
function textes(mut) {
  const t = {};
  for (const [k, f] of Object.entries(FICHIERS_TEXTE)) {
    t[k] = lire(f);
    if (mut && mut.fichier === f) { if (!t[k].includes(mut.de)) t.__introuvable = true; t[k] = t[k].replace(mut.de, mut.vers); }
  }
  return t;
}

const cle = (v) => String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
const vendusVides = () => ({ vendus: new Map(), pasSu: [], enCours: false });
// Une annonce inventée.
const paire = (id, num, prix = 50, o = {}) => ({ id: String(id), num: num == null ? '' : String(num), title: 'Article test', prix: { amount: String(prix) }, nPhotos: 1, photos: ['https://exemple.invalid/p' + id + '.jpg'], cover: 'https://exemple.invalid/p' + id + '.jpg', ...o });
const base = (o = {}) => ({ paires: [], enLigne: new Set(), doubles: new Map(), ventes: vendusVides(), dejaSurEbay: new Map(), ebayLu: true, brouillons: {}, jumelles: new Map(), planchers: new Map(), majorer: null, cle, ...o });

async function controles(M, T) {
  const res = [];
  const dit = (ok, nom, detail = '') => res.push({ ok: !!ok, nom, detail });
  if (!M || M.erreur || !M.I || typeof M.I.annoncesAImporter !== 'function') { dit(false, 'I0 les règles de l\'import existent (src/ebay/importVinted.js)', M && M.erreur ? M.erreur : 'absentes'); return res; }
  const { I, F, R } = M;
  const A = I.annoncesAImporter;

  // ── I : CE QUI S'IMPORTE ──
  {
    const p = [paire(1, '12'), paire(2, '13', 50, { chezMoi: true })];
    const r = A(base({ paires: p, enLigne: new Set(['1']) }));
    dit(r.etat === 'lu' && r.liste.length === 1 && r.liste[0].id === '1' && r.ecartees['pas-en-ligne'] === 1, 'I1 seule une annonce EN LIGNE prouvée s\'importe (« chez moi » ne suffit pas)', JSON.stringify(r));
  }
  {
    // 50 annonces identiques (même titre, même prix, même photo de dossier) : seules les identités comptent.
    const p = Array.from({ length: 50 }, (_, i) => paire(100 + i, i < 2 ? '77' : (i === 2 ? '' : String(200 + i)), 50, { photos: ['https://exemple.invalid/x' + i + '.jpg'], cover: 'https://exemple.invalid/x' + i + '.jpg' }));
    const r = A(base({ paires: p, enLigne: new Set(p.map((x) => x.id)) }));
    const nums = r.liste ? r.liste.map((l) => l.cle) : [];
    dit(r.etat === 'lu' && r.liste.length === 47 && !nums.includes('77') && r.ecartees['numero-double'] === 2 && r.ecartees['sans-numero'] === 1 && new Set(nums).size === nums.length,
      'I2 50 annonces identiques : un N° porté deux fois ⇒ aucune des deux ; sans N° ⇒ écartée ; chaque N° une fois', JSON.stringify(r.ecartees));
  }
  {
    const p = [paire(1, '1'), paire(2, '2'), paire(3, '3'), paire(4, '4'), paire(5, '5'), paire(6, '6')];
    const ventes = { vendus: new Map([['2', { plateforme: 'vinted' }]]), pasSu: [], enCours: false };
    const r = A(base({ paires: p, enLigne: new Set(p.map((x) => x.id)), ventes,
      dejaSurEbay: new Map([['3', { etat: 'en-vente' }], ['4', { etat: 'programmee' }]]),
      brouillons: { a: { id: 'a', pairId: '5', numero: '99', etatBrouillon: 'brouillon' }, b: { id: 'b', pairId: '999', numero: '6', etatBrouillon: 'brouillon' } } }));
    dit(r.etat === 'lu' && r.liste.length === 1 && r.liste[0].cle === '1', 'I3 vendue, déjà sur eBay (en vente OU programmée), déjà en brouillon (même annonce OU même N°) ⇒ écartées', JSON.stringify(r.ecartees));
    dit(r.ecartees && r.ecartees.vendue === 1 && r.ecartees['deja-ebay'] === 2 && r.ecartees.brouillon === 2, 'I4 chaque raison est comptée (l\'écran les dit)', JSON.stringify(r.ecartees));
  }
  {
    const p = [paire(1, '1'), paire(2, '2')];
    const r = A(base({ paires: p, enLigne: new Set(['1', '2']), jumelles: new Map([['1', { gardeId: '2' }], ['2', { gardeId: '2' }]]) }));
    dit(r.etat === 'lu' && r.liste.length === 1 && r.liste[0].id === '2' && r.ecartees.jumelle === 1, 'I5 deux N° sur la même photo exacte ⇒ une seule annonce proposée', JSON.stringify(r));
  }
  {
    const p = [paire(1, '1')];
    const cas = [['annonces', { paires: null }], ['vinted', { enLigne: null }], ['ventes', { ventes: { vendus: new Map(), pasSu: ['leboncoin'], enCours: false } }], ['ebay', { ebayLu: false }], ['brouillons', { brouillons: null }]];
    const rates = cas.filter(([k, o]) => { const r = A(base({ paires: p, enLigne: new Set(['1']), ...o })); return !(r.etat === 'pas-su' && r.pasSu.includes(k) && !r.liste); }).map(([k]) => k);
    dit(!rates.length, 'I6 une source pas lue (annonces, en ligne, ventes, eBay, brouillons) ⇒ « pas su », RIEN proposé', rates.join(','));
    const enCours = [{ paires: undefined }, { enLigne: undefined }, { ebayLu: undefined }, { brouillons: undefined }, { ventes: { vendus: new Map(), pasSu: [], enCours: true } }]
      .filter((o) => A(base({ paires: p, enLigne: new Set(['1']), ...o })).etat !== 'en-cours').length;
    dit(enCours === 0, 'I7 une source en cours ⇒ « en cours » (pas « rien à importer »)');
  }

  // ── P : LE PLANCHER ──
  {
    const p = [paire(1, '1', 30), paire(2, '2', 50), paire(3, '3', 32)];
    const r = A(base({ paires: p, enLigne: new Set(['1', '2', '3']), planchers: new Map([['1', { c: 3500, de: 'mini' }], ['3', { c: 3300, de: 'achat' }]]) }));
    dit(r.etat === 'lu' && r.liste.length === 1 && r.liste[0].id === '2' && r.ecartees['sous-plancher'] === 2, 'P1 un prix Vinted sous le prix mini ou l\'achat + 10 % ⇒ écartée (le plancher n\'est jamais franchi)', JSON.stringify(r.ecartees));
    const r2 = A(base({ paires: [paire(1, '1', 30)], enLigne: new Set(['1']), planchers: new Map([['1', { c: 3500, de: 'mini' }]]), majorer: (x) => x * 1.2 }));
    dit(r2.etat === 'lu' && r2.liste.length === 1 && Math.round(r2.liste[0].prix * 100) === 3600, 'P2 son « + x % sur eBay » s\'applique (30 € + 20 % = 36 €, au-dessus du plancher 35 €)', JSON.stringify(r2.liste));
    const r3 = A(base({ paires: [paire(1, '1', 45)], enLigne: new Set(['1']) }));
    dit(r3.liste && r3.liste[0] && r3.liste[0].prix === 45, 'P3 sans réglage : le prix eBay = le prix Vinted');
  }
  {
    const G = I.gardePublication;
    const pl = { c: 3500, de: 'mini' };
    dit(typeof G === 'function' && G('34,99', pl).ok === false && G('34,99', pl).raison === 'plancher' && G('35', pl).ok === true && G('0', null).ok === false && G('40', null).ok === true,
      'P4 publier un brouillon sous son plancher (il a baissé le prix) ⇒ rien ne part ; 0 € ⇒ jamais');
    const sEbay = sansCommentaires(T.ebay);
    const pb = corps(sEbay, 'const publierBrouillons = async');
    dit(pb && /avant:\s*\(d\)\s*=>[\s\S]*gardePublication\(/.test(pb) && !/confirmeC/.test(pb), 'P5 « Publier » passe par `gardePublication` avant chaque envoi, sans « confirmer quand même »');
  }

  // ── B : BROUILLONS SEULEMENT ──
  {
    const sEbay = sansCommentaires(T.ebay), sF = sansCommentaires(T.feuille);
    const cr = corps(sEbay, 'const creerBrouillonImport = async');
    const pp = corps(sEbay, 'async function preparerBrouillonPartout(');
    dit(!!cr && /preparerBrouillonPartout\(/.test(cr) && !/publish|programmer|appelEbay/.test(cr), 'B1 créer un brouillon d\'import n\'appelle QUE `preparerBrouillonPartout` (aucune publication)');
    dit(!!pp && !/'publish'|"publish"|'programmer'/.test(pp), 'B2 `preparerBrouillonPartout` n\'écrit qu\'un brouillon (aucun appel « publish »)');
    dit(!!sF && !/appelEbay|fetch\(|'publish'|"publish"/.test(sF), 'B3 la feuille d\'import n\'appelle eBay nulle part (elle reçoit `creer`)');
    const pb = corps(sEbay, 'const publierBrouillons = async');
    const iConf = pb.indexOf('askConfirm('), iLot = pb.indexOf('publierLot('), iUuid = pb.indexOf('uuid: neuf'), iPub = pb.indexOf("action: 'publish'");
    dit(iConf > 0 && iLot > iConf && /if \(!ok\) return;/.test(pb.slice(iConf, iLot)), 'B4 « Publier » demande SA confirmation avant le moindre envoi');
    dit(iPub > 0 && /action: 'publish', item: b\.item, confirme: true, uuid/.test(pb) && iUuid > 0 && iUuid < iPub, 'B5 l\'identifiant d\'envoi est RANGÉ avant l\'appel « publish » (confirme: true, uuid)');
    const m = /AGENT_MAX_PAR_JOUR\s*=\s*(\d+)/.exec(T.agent);
    dit(m && Number(m[1]) === I.IMPORT_MAX_LOT && /slice\(0, IMPORT_MAX_LOT\)/.test(pb), 'B6 au plus 20 par geste : le plafond de l\'agent eBay (`AGENT_MAX_PAR_JOUR`)', m ? m[1] + ' / ' + I.IMPORT_MAX_LOT : '');
    const L = I.lotAImporter([{ id: 'a' }, { id: 'b' }, { id: 'c' }], new Set(['c', 'a', 'z']), 1);
    dit(L.lot.length === 1 && L.lot[0].id === 'a' && L.reste === 1, 'B7 le lot : ses coches seulement, dans l\'ordre, au plus le plafond (le reste est dit)');
  }

  // ── D : JAMAIS DEUX FOIS ──
  {
    const vus = [];
    const r = await I.publierLot([{ id: 1 }, { id: 2 }, { id: 3 }], { faire: async (e) => { vus.push(e.id); return e.id === 2 ? { ok: false, raison: 'refus', geste: 'x' } : { ok: true }; } });
    dit(vus.join() === '1,2' && r.faits.length === 1 && r.arret && r.arret.element.id === 2 && r.restants === 2, 'D1 le premier échec ARRÊTE le lot : rien d\'autre ne part', vus.join());
    const vus2 = [];
    const r2 = await I.publierLot([{ id: 1 }, { id: 2 }], { faire: async (e) => { vus2.push(e.id); throw new Error('coupure'); } });
    dit(vus2.join() === '1' && r2.arret && r2.arret.incertain === true, 'D2 une coupure ⇒ « incertain », arrêt, jamais reprise en douce');
    const vus3 = [];
    const r3 = await I.publierLot([{ id: 1 }, { id: 2 }], { avant: (e) => (e.id === 1 ? { ok: false, raison: 'plancher' } : { ok: true }), faire: async (e) => { vus3.push(e.id); return { ok: true }; } });
    dit(vus3.length === 0 && r3.arret && r3.arret.raison === 'plancher', 'D3 une garde qui refuse ⇒ RIEN n\'est envoyé');
    let enVol = 0, max = 0;
    await I.publierLot([1, 2, 3, 4].map((id) => ({ id })), { faire: async () => { enVol++; max = Math.max(max, enVol); await new Promise((ok) => setTimeout(ok, 5)); enVol--; return { ok: true }; } });
    dit(max === 1, 'D4 une requête à la fois');
    const pp = corps(sansCommentaires(T.ebay), 'async function preparerBrouillonPartout(');
    dit(/cleNum\(b\.numero\) === numero/.test(pp), 'D5 `preparerBrouillonPartout` refuse un second brouillon pour le même N° (pas seulement la même annonce)');
    const pb = corps(sansCommentaires(T.ebay), 'const publierBrouillons = async');
    dit(/incertain: true/.test(pb) && !/etatBrouillon: 'brouillon'[^}]*incertain/.test(pb), 'D6 un envoi incertain garde son identifiant d\'envoi et n\'est jamais remis « à publier »');
  }

  // ── F : LA FÊTE UNE FOIS ──
  {
    const P = F.premiereVenteEbay;
    const une = [{ plateforme: 'eBay', ts: 1, eur: 41.5, tx: 'O-1' }, { plateforme: 'Vinted', ts: 1, eur: 20, tx: 'v1' }];
    const a = P({ lignes: une, pret: true });
    dit(a.montrer === true && a.montant === 41.5 && a.tx === 'O-1', 'F1 la seule vente eBay ⇒ montrée, avec ce qu\'eBay lui verse', JSON.stringify(a));
    dit(P({ lignes: une, pret: true, marqueur: { at: 1, tx: 'O-1' } }).montrer === false, 'F2 marqueur posé ⇒ jamais deux fois');
    dit(P({ lignes: une, pret: false }).montrer === false && P({ lignes: une, pret: true, exemple: true }).montrer === false && P({ lignes: null, pret: true }).montrer === false,
      'F3 avant le nuage, en mode exemple, ventes pas lues ⇒ rien');
    const deux = P({ lignes: [...une, { plateforme: 'eBay', ts: 2, eur: 30, tx: 'O-2' }], pret: true });
    dit(deux.montrer === false && deux.marquer === true, 'F4 déjà plusieurs ventes eBay ⇒ jamais « fêtée en retard », marquée en silence');
    const nc = P({ lignes: [], nonComptees: [{ plateforme: 'eBay', ts: 3, raison: 'frais' }], pret: true });
    dit(nc.montrer === true && nc.montant === null, 'F5 frais pas lus ⇒ montrée, montant « — » (jamais deviné)');
    const sApp = sansCommentaires(T.app);
    const eff = (/useEffect\(\(\) => \{\s*if \(feteEbayDecidee[\s\S]{0,900}?\}, \[liveStatsVus/.exec(sApp) || [''])[0];
    // (1er janv. 2027) « Vue » = vraiment à l'écran : la décision ne note que le cas « plusieurs ventes, rien à fêter » ; la carte note le sien.
    const carte6 = (/function CarteFeteEbay\([\s\S]{0,1100}?\n\}/.exec(sApp) || [''])[0];
    dit(/if \(r\.marquer\) save\(CLE_PREMIERE_VENTE_EBAY/.test(eff) && !/r\.montrer \|\| r\.marquer\) save/.test(eff) && /onVue=\{[^}]*\{?[\s\S]{0,120}?save\(CLE_PREMIERE_VENTE_EBAY, marqueurPremiereVente\(\{ tx: v\.tx \}/.test(carte6)
      && /IntersectionObserver/.test(T.fete) && /visibilityState === 'visible'/.test(T.fete), 'F6 le marqueur est écrit quand la carte est VRAIMENT à l’écran (ni à la décision, ni à la fermeture)');
    { const j = sansCommentaires(T.journee), i = j.indexOf('<AujourdhuiAvecChiffresV2 liveStats'); dit(i > 0 && /<CarteFeteEbay onNav=\{onNav\}\/>/.test(j.slice(Math.max(0, i - 400), i)), 'F11 la carte est posée dans l’Aujourd’hui que voit le vendeur'); }
    dit(/Array\.isArray\(ebayCommandes\)/.test(eff) && /isCloudReady\(\)/.test(eff) && /exempleActif\(\)/.test(eff), 'F7 seulement commandes eBay LUES, nuage arrivé, hors exemple');
    const sync = (/const SYNC_KEYS\s*=\s*\[[\s\S]*?\];/.exec(sApp) || [''])[0];
    dit(/CLE_PREMIERE_VENTE_EBAY/.test(sync), 'F8 le marqueur est synchronisé (vu sur un appareil, vu partout)');
    const carte = (/function CarteFeteEbay\([\s\S]{0,1100}?\n\}/.exec(sApp) || [''])[0];
    const sFete0 = sansCommentaires(T.fete);
    // (10 déc. soir) la carte est devenue une BANDE d'une ligne flottant en bas (portail sur <body>, `.sj-alertes[data-ebay-fete-place]`) :
    // un portail est admis pour CETTE bande seulement — jamais une feuille (SheetShell, GardeEcran, Feuille) qui s'ouvre seule.
    const portailBande = /createPortal\(<div className="sj-alertes" data-ebay-fete-place="">/.test(carte) && (carte.match(/createPortal/g) || []).length === 1;
    dit(!!carte && !/SheetShell|GardeEcran|Feuille/.test(carte + sFete0) && !/createPortal/.test(sFete0) && (!/createPortal/.test(carte) || portailBande) && !/<GardeEcran nom="premiere-vente-ebay"/.test(sApp)
      && /<CarteFeteEbay onNav=\{onNav\}\/>\s*\{AF\.alertes \|\| null\}/.test(sansCommentaires(T.journee)),
      'F10 une CARTE (ou sa bande flottante) dans Aujourd\'hui, jamais une feuille qui s\'ouvre seule (règle « aucune feuille ne s\'ouvre seule »)');
    const sFete = sFete0;
    dit(/prefers-reduced-motion/.test(lire('src/ebay/espace-ebay.css')) && /onEtiquette/.test(sFete) && !/appelEbay|fetch\(/.test(sFete), 'F9 mouvement réduit respecté ; « Imprimer l\'étiquette eBay » mène à SES ventes (aucun achat d\'étiquette)');
  }

  // ── R : LE RÉCAP ──
  {
    const lignes = [{ plateforme: 'eBay', ts: 10, eur: 40 }, { plateforme: 'eBay', ts: 20, eur: 25.5 }, { plateforme: 'eBay', ts: 500, eur: 99 }, { plateforme: 'Vinted', ts: 10, eur: 70 }];
    const p = R.partEbaySemaine({ lignes, nonComptees: [], ebayLu: true, debut: 0, fin: 100 });
    dit(p.etat === 'su' && p.ventes === 2 && p.eur === 65.5, 'R1 les ventes eBay de la fenêtre, net eBay (les lignes « vendu », aucune autre règle)', JSON.stringify(p));
    const q = R.partEbaySemaine({ lignes, nonComptees: [{ plateforme: 'eBay', ts: 30 }], ebayLu: true, debut: 0, fin: 100 });
    dit(q.etat === 'partiel' && q.ventes === 3 && q.sansMontant === 1 && /au moins/.test(R.ligneEbaySemaine(q)), 'R2 frais pas lus ⇒ « au moins », le manque nommé');
    const z = R.partEbaySemaine({ lignes: [], nonComptees: [{ plateforme: 'eBay', ts: 30 }], ebayLu: true, debut: 0, fin: 100 });
    dit(!/au moins 0/.test(R.ligneEbaySemaine(z)), 'R3 jamais « au moins 0 € »');
    dit(R.partEbaySemaine({ lignes, ebayLu: false, debut: 0, fin: 100 }).eur === null && R.partEbaySemaine({ lignes: null, debut: 0, fin: 100 }).etat === 'pas-su', 'R4 eBay pas lu ⇒ aucun chiffre');
    const sB = sansCommentaires(T.bilan);
    dit(/out\.ebay = partEbaySemaine\(\{ lignes: vf\.lignes/.test(sB) && /l\.push\(ligneEbaySemaine\(b\.ebay\)\)/.test(sB), 'R5 la ligne eBay entre dans la notification EXISTANTE du dimanche (aucune seconde)');
    dit(!/sendPush|webpush|envoyerPush/.test(sansCommentaires(lire('src/ebay/recapSemaine.js'))), 'R6 la part eBay n\'envoie rien elle-même');
    dit(/partEbaySemaine\(/.test(sansCommentaires(T.semaine)) && /data-ms-chiffre|cle="ebay"/.test(T.semaineVue) && /eimp\.semaine\.hors/.test(T.semaineVue), 'R7 « Ma semaine » montre la part eBay et dit ce qu\'elle ne couvre pas (observateurs, offres)');
  }

  // ── T : LES TEXTES ──
  {
    let fr = {};
    try { const m = /export default (\{[\s\S]*\});?\s*$/.exec(T.fr); fr = m ? JSON.parse(m[1]) : {}; } catch (_) { fr = {}; }
    const vals = Object.values(fr).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)));
    dit(vals.length > 40 && !vals.some((v) => /\bpaires?\b|pointure|encaiss/i.test(v)), 'T1 aucun « paire », « pointure », « encaissé » dans les textes visibles');
    const utilisees = new Set();
    for (const s of [T.feuille, T.fete, T.ebay, T.semaineVue]) for (const m of String(s).matchAll(/tr\('(eimp\.[\w.]+)'/g)) utilisees.add(m[1]);
    const manquantes = [...utilisees].filter((k) => !(k in fr));
    dit(utilisees.size > 20 && !manquantes.length, 'T2 chaque texte eimp.* utilisé existe en français (et l\'audit-traduction tient les 5 langues)', manquantes.join(','));
    dit(!/livraison gratuite|FreeShipping|acheter.*étiquette/i.test(sansCommentaires(T.feuille) + sansCommentaires(T.fete)), 'T3 jamais « livraison gratuite », jamais un achat d\'étiquette');
  }
  return res;
}

const MUTATIONS = [
  { nom: '« chez moi » vaut « en ligne »', fichier: 'src/ebay/importVinted.js', de: "if (!x.enLigne.has(id)) { ecarte('pas-en-ligne'); continue; }", vers: "if (!x.enLigne.has(id) && !p.chezMoi) { ecarte('pas-en-ligne'); continue; }" },
  { nom: 'N° double accepté', fichier: 'src/ebay/importVinted.js', de: "if (n2 > 1) { ecarte('numero-double'); continue; }", vers: '' },
  { nom: 'déjà sur eBay ignoré', fichier: 'src/ebay/importVinted.js', de: "if (x.dejaSurEbay.get(k)) { ecarte('deja-ebay'); continue; }", vers: '' },
  { nom: 'brouillon par N° ignoré', fichier: 'src/ebay/importVinted.js', de: 'if (brPaire.has(id) || brNum.has(k))', vers: 'if (brPaire.has(id))' },
  { nom: 'pas su ⇒ on propose quand même', fichier: 'src/ebay/importVinted.js', de: 'if (pasSu.length) return { etat: \'pas-su\', pasSu };', vers: '' },
  { nom: 'plancher ignoré à l\'import', fichier: 'src/ebay/importVinted.js', de: "if (g.raisons.includes('plancher')) return { prix: null, raison: 'sous-plancher', plancherC: g.plancherC };", vers: '' },
  { nom: 'plancher ignoré à la publication', fichier: 'src/ebay/importVinted.js', de: "if (g.raisons.includes('plancher')) return { ok: false, raison: 'plancher', plancherC: g.plancherC };", vers: '' },
  { nom: 'le lot continue après un échec', fichier: 'src/ebay/importVinted.js', de: 'if (suite && !a.incertain) {', vers: 'if (!a.incertain) {' },
  { nom: 'fête sans marqueur', fichier: 'src/ebay/premiereVente.js', de: 'if (!pret || exemple || marqueur) return { montrer: false };', vers: 'if (!pret || exemple) return { montrer: false };' },
  { nom: 'fête en retard', fichier: 'src/ebay/premiereVente.js', de: 'if (vues.size > 1) return { montrer: false, marquer: true };', vers: '' },
  { nom: 'récap : frais pas lus ignorés', fichier: 'src/ebay/recapSemaine.js', de: "etat: sansMontant ? 'partiel' : 'su'", vers: "etat: 'su'" },
  { nom: 'import qui publie', fichier: 'src/ecrans/Ebay.jsx', de: "const r = await preparerBrouillonPartout(el.paire, { prix: el.prix, titre: el.titre, categorie });", vers: "const r = await preparerBrouillonPartout(el.paire, { prix: el.prix, titre: el.titre, categorie }); await appelEbay({ action: 'publish', confirme: true });" },
  { nom: 'publier sans confirmation', fichier: 'src/ecrans/Ebay.jsx', de: '    if (!ok) return;\n    setBusy(true); setMsg(\'\'); setPub({ i: 0, n: lot.length });', vers: '    setBusy(true); setMsg(\'\'); setPub({ i: 0, n: lot.length });' },
  { nom: 'publication sans garde du plancher', fichier: 'src/ecrans/Ebay.jsx', de: 'const g = gardePublication(d.prix, plancherDe(d));', vers: 'const g = { ok: true };' },
  { nom: 'second brouillon pour le même N°', fichier: 'src/ecrans/Ebay.jsx', de: '|| (b.numero != null && cleNum(b.numero) === numero', vers: '|| (false' },
  { nom: 'la fête redevient une feuille', fichier: 'src/App.jsx', de: '<PremiereVenteEbayLazy montant={v.montant}', vers: '<SheetShell onClose={() => poserFeteEbay(null)}/> || <PremiereVenteEbayLazy montant={v.montant}' },
  { nom: 'carte hors d\'Aujourd\'hui', fichier: 'src/ecrans/Comptabilite.jsx', de: '                <CarteFeteEbay onNav={onNav}/>\n', vers: '' },
  { nom: 'marqueur écrit à la fermeture', fichier: 'src/App.jsx', de: 'save(CLE_PREMIERE_VENTE_EBAY, marqueurPremiereVente({ tx: v.tx }, Date.now()));', vers: '' },
  { nom: 'marqueur écrit à la décision', fichier: 'src/App.jsx', de: 'if (r.marquer) save(CLE_PREMIERE_VENTE_EBAY', vers: 'if (r.montrer || r.marquer) save(CLE_PREMIERE_VENTE_EBAY' },
  { nom: 'carte absente du nouvel Aujourd\'hui', fichier: 'src/ecrans/Comptabilite.jsx', de: '{!baseKO ? <CarteFeteEbay onNav={onNav}/> : null}', vers: '' },
  { nom: 'marqueur pas synchronisé', fichier: 'src/App.jsx', de: '  CLE_PREMIERE_VENTE_EBAY,   // (9 déc.)', vers: '  // (9 déc.)' },
  { nom: 'récap absent de la notification', fichier: 'api/_lib/bilan-semaine.js', de: 'l.push(ligneEbaySemaine(b.ebay))', vers: 'void 0' },
];

(async () => {
  const mutations = process.argv.includes('--mutations');
  const M = await chargerModules(null);
  const res = await controles(M, textes(null));
  let rouges = 0;
  for (const r of res) { if (!r.ok) rouges++; console.log(`${r.ok ? '✅' : '❌'} ${r.nom}${!r.ok && r.detail ? '  → ' + r.detail : ''}`); }
  if (mutations) {
    console.log('\n── mutations : chacune doit faire rougir au moins un contrôle ──');
    for (const m of MUTATIONS) {
      const T = textes(m);
      const Mm = FICHIERS_MODULES.includes(m.fichier) ? await chargerModules(m) : M;
      if ((Mm && Mm.introuvable) || T.__introuvable) { rouges++; console.log(`❌ mutation « ${m.nom} » : le texte à muter est introuvable (${m.fichier})`); continue; }
      let r;
      try { r = await controles(Mm, T); } catch (e) { r = [{ ok: false, nom: 'EXCEPTION ' + String(e && e.message || e).slice(0, 60) }]; }
      const rouge = r.filter((x) => !x.ok).map((x) => x.nom.split(' ')[0]);
      if (!rouge.length) rouges++;
      console.log(`${rouge.length ? '✅' : '❌'} mutation « ${m.nom} » ${rouge.length ? '⇒ rouge : ' + rouge.join(', ') : '⇒ AUCUN contrôle ne rougit'}`);
    }
  }
  console.log(rouges ? `\n❌ audit-ebay-import-reussite : ${rouges} rouge(s)` : `\n✅ audit-ebay-import-reussite : tout est vert (${res.length} contrôles${mutations ? ', ' + MUTATIONS.length + ' mutations' : ''})`);
  process.exit(rouges ? 1 : 0);
})();
