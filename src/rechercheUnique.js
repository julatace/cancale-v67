// ═══════════════════════════════════════════════════════════════════════════
// LA RECHERCHE UNIQUE (3 novembre) — une loupe qui trouve tout
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « une seule loupe qui trouve tout ». Le N° de rangement garde son bloc
// « Tout sur le N° » (src/rechercheNumero.js, par `cleNum`) ; ce module cherche le
// RESTE dans un index préparé une fois :
//   · le pseudo de l'acheteur (e-mail de vente `email_sale_*` : pseudo + n° de
//     transaction ; champ de la commande s'il existe) ;
//   · le n° de suivi (bordereau de la vente `email_bord_*`, e-mail transporteur
//     `email_track_*`) et le code de retrait (`email_track_*`) ;
//   · le n° de transaction / de commande ;
//   · le titre (mots, sans accents, dans n'importe quel ordre).
// ⚠️ Le titre ne sert qu'à CHERCHER (une liste de résultats où il CHOISIT) —
//    jamais à relier : une ligne trouvée par son titre ouvre SA vente (sa
//    transaction), jamais celle d'une jumelle (§5). Un pseudo, un suivi ou un
//    code ne s'attache à une vente que par le n° de transaction écrit À CÔTÉ
//    (même e-mail, même bordereau) — jamais par ressemblance.
// Rapide sur des milliers d'articles : l'index (chaînes déjà normalisées) est
// mémorisé tant que les sources sont les mêmes objets (`indexMemo`) ; une
// frappe = un parcours linéaire sans allocation lourde.
// Module PUR, sans React : l'écran et `scripts/audit-recherche-unique.cjs`
// appellent les mêmes fonctions.
//
// (6 nov., v36 « loupe universelle ») LE POINT D'ENTRÉE UNIQUE : la même loupe
// trouve aussi
//   · les PAIRES (fiches N°, `vinted_annonce_numeros`) — une entrée par ANNONCE
//     (son id), jamais par titre : 50 fiches au même titre = 50 lignes ;
//   · les ANNONCES en ligne sans N° (le dressing lu, règle « en ligne ») — une
//     annonce qui a une fiche N° est CETTE paire (même id d'annonce), pas une
//     seconde ligne ;
//   · les FACTURES (n° de facture, article, acheteur, montant) ;
//   · un MONTANT (« 52 € », « 52,00 », « 52.5 ») : égalité au centime, jamais
//     « à peu près » ;
//   · la marque et la taille d'une annonce (écrites par Vinted à côté du titre).
// Les E-MAILS ne sont pas ici : ils sont cherchés côté base par le moteur de
// l'écran E-mails (api/_lib/reception-email.js `filtreRecherche`, sur toutes ses
// lignes) — pas de second moteur pour ce qui existe.
// Le N° EXACT reste à « Tout sur le N° » (src/rechercheNumero.js) : une fiche
// trouvée par son N° exact est marquée `exact` (l'écran la laisse au bloc).

const str = (v) => String(v == null ? '' : v);
// (15 nov., vendre plus — vitesse) Un texte tout en ASCII n'a ni accent ni espace insécable : il saute la
// décomposition NFD (la plus chère, mesurée : la moitié de la construction de l'index). Même résultat.
const ASCII = /^[\x00-\x7f]*$/;
export const normaliser = (s) => { const x = str(s); return (ASCII.test(x) ? x : x.normalize('NFD').replace(/[̀-ͯ]/g, '')).toLowerCase().replace(/[ \s]+/g, ' ').trim(); };
// Une identité (suivi, code, transaction) : lettres et chiffres seulement, en majuscules.
export const alnum = (s) => str(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
// La clé d'un N° (la même que `cleNum` de l'app) : « 007 » = « 7 », « b125 » = « B125 ».
// (29 nov., lot parcours-recherche) LE SKU DE VRM (« VRM-{n°} », écrit sur une annonce eBay) : la clé comparée à l'égalité
// (lettres et chiffres, majuscules : « vrm-128 » = « VRM128 »). Ce n'est PAS un N° : un « VRM-230 » écrit avant la remise à zéro
// du 11 oct. désigne l'ANCIENNE paire (`numeroExterne`) — le SKU trouve SON annonce ou SA commande eBay, et le N° est celui que
// la règle d'identité de l'app a donné à CET objet (jamais « 230 » pris tel quel). '' si ce n'est pas un SKU de VRM.
export const cleSku = (v) => { const a = alnum(v); return /^VRM[A-Z]?\d{1,7}$/.test(a) && /^\s*vrm/i.test(str(v)) ? a : ''; };
export const cleNumero = (v) => { let s = str(v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
// UN MONTANT TAPÉ, en centimes — seulement s'il se DIT montant : une virgule ou
// un point suivi de 1-2 chiffres, ou le signe « € » / « eur ». « 52 » seul est un
// N° (ou un mot du titre), jamais un prix. Rend null sinon.
export function montantCherche(q) {
  const s = str(q).trim().toLowerCase().replace(/\u00a0|\u202f/g, ' ');
  const m = /^(\d{1,6})(?:[.,](\d{1,2}))?\s*(€|eur|euros?)?$/.exec(s) || /^(?:€)\s*(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const dec = m[2], signe = m[3] || /^€/.test(s);
  if (dec == null && !signe) return null;
  return Number(m[1]) * 100 + (dec ? Number(dec.length === 1 ? dec + '0' : dec) : 0);
}
// Un montant lu (objet Vinted `{ amount }`, nombre, « 52,00 € ») en centimes ; null sinon.
export function centimes(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'object') return centimes(v.amount != null ? v.amount : v.value);
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[\s\u00a0\u202f€]|eur/gi, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
const montantsDe = (...vs) => [...new Set(vs.map(centimes).filter((x) => x != null && x > 0))];
// Le nom de domaine d'une photo n'est pas l'article : seule l'adresse est gardée pour la vignette.
const urlPhoto = (p) => { if (!p) return ''; if (typeof p === 'string') return p; return str(p.url || p.full_size_url || (p.thumbnails && p.thumbnails[0] && p.thumbnails[0].url) || ''); };

// (10 nov., lot AX) Les GROUPES de la loupe. Un colis du transporteur reste de type
// `colis` (sa clé, sa destination) mais se range dans « Retraits » quand il VIENT
// chez lui (tout ce qui n'est pas `sens: 'sortant'`) : `groupe` de l'entrée.
// (15 nov., vendre plus) + `stock` (un N° rangé sans fiche, et le lieu de rangement d'une paire)
// et `retour` (un retour d'achat à renvoyer, par SON n° de transaction et SON n° de suivi).
// (11 déc., recherche-historique) + `acheteur` (en dernier dans la liste ; l'écran suit `ordre`, le plus probable d'abord) : UN acheteur par son pseudo EXACT tel que lu (site + pseudo), jamais un
// morceau de pseudo ni une ressemblance — voir `acheteursTrouves`.
export const TYPES = ['paire', 'vente', 'achat', 'colis', 'retrait', 'message', 'annonce', 'facture', 'stock', 'retour', 'acheteur'];
export const GROUPES_LOUPE = [['paire', 'Paires'], ['vente', 'Ventes'], ['achat', 'Achats'], ['colis', 'Colis'], ['retrait', 'Retraits'], ['message', 'Messages'], ['annonce', 'Annonces sans N°'], ['facture', 'Factures'], ['stock', 'Stock'], ['retour', 'Retours'], ['acheteur', 'Acheteurs']];
export const groupeDe = (e) => (e && e.groupe) || (e && e.type) || '';

// (10 nov., lot AX) LES IDENTITÉS : une correspondance EXACTE sur l'une d'elles passe
// EN TÊTE de la loupe et le DIT (« Correspondance exacte · par son n° de suivi »).
// Le titre, le pseudo, le montant n'en sont PAS (22 % des ventes portent un titre en
// double, un acheteur achète plusieurs fois, deux paires ont le même prix) : ils
// trouvent, ils ne désignent jamais.
export const IDENTITES_EXACTES = { numero: 'son N°', suivi: 'son n° de suivi', code: 'son code de retrait', transaction: 'son n° de transaction', commande: 'son n° de commande', facture: 'son n° de facture', sku: 'son SKU' };
export const estIdentiteExacte = (r) => !!(r && r.exact === true && r.par !== 'titre' && Object.prototype.hasOwnProperty.call(IDENTITES_EXACTES, r.par));

// (10 nov., lot AX) CE QUI N'EST PAS ENCORE LU : une source absente (null/undefined)
// n'est pas « rien trouvé » — la loupe le DIT (« Achats pas encore lus »), jamais un
// silence qui ferait croire que l'achat n'existe pas (§5 « rien lu ne vaut pas rien »).
const SOURCES_LUES = [['ventes', 'Ventes', 'lues'], ['achats', 'Achats', 'lus'], ['colis', 'Colis et retraits', 'lus'], ['pseudos', 'Pseudos des acheteurs', 'lus'], ['bordereaux', 'N° de suivi des ventes', 'lus'], ['annonces', 'Annonces en ligne', 'lues'], ['messages', 'Messages', 'lus']];
// (15 nov.) Le stock et les retours ne sont dits « pas lus » que s'ils ont été DEMANDÉS
// (clé présente, `null`) : une source que l'écran ne donne pas n'est pas une lecture ratée.
const SOURCES_DEMANDEES = [['stock', 'Stock', 'lu'], ['retours', 'Retours', 'lus']];
export function sourcesNonLues(sources) {
  const S = sources || {};
  return SOURCES_LUES.filter(([k]) => !Array.isArray(S[k])).map(([k]) => k)
    .concat(SOURCES_DEMANDEES.filter(([k]) => Object.prototype.hasOwnProperty.call(S, k) && S[k] === null).map(([k]) => k));
}
// LA phrase (une seule) : « en cours » (la loupe lit encore) ou « pas lus » (la lecture n'a
// pas répondu). Une source : « Achats pas encore lus. » ; plusieurs : « Pas encore lus :
// achats, colis et retraits. » — '' si tout est lu.
export function phraseNonLues(cles, { enCours = false } = {}) {
  const l = SOURCES_LUES.concat(SOURCES_DEMANDEES).filter(([k]) => (cles || []).includes(k));
  if (!l.length) return '';
  const raison = enCours ? '' : ' — la lecture n’a pas répondu';
  if (l.length === 1) { const [, lib, acc] = l[0]; return `${lib} ${enCours ? 'pas encore ' : 'pas '}${acc}${raison}.`; }
  return `${enCours ? 'Pas encore lus' : 'Pas lus'}${raison} : ${l.map(([, lib]) => lib.charAt(0).toLowerCase() + lib.slice(1)).join(', ')}.`;
}

// (9 nov., recherche universelle) CE QUE LA REQUÊTE A L'AIR D'ÊTRE — pour le
// DIRE (« Je cherche : un N° · un n° de transaction »), jamais pour décider à la
// place de l'index : chaque genre reconnu est cherché, aucun n'est écarté sur
// cette seule forme. Les genres, du plus sûr au moins sûr :
//   montant · commande-ebay (12-34567-89012) · numero (cleNum : « b125 », « 007 »)
//   · transaction (que des chiffres, 8 et plus) · suivi (lettres ET chiffres, 10 et
//   plus) · code (4 à 8 lettres/chiffres) · pseudo · mots (le titre).
// `numero` : la clé du N° reconnue par l'app (`lireNumeroCherche`) — c'est elle
// qui fait foi pour les séries (préfixe, archive « B »), pas cette forme.
export const GENRES_REQUETE = { montant: 'un montant', sku: 'un SKU eBay', 'commande-ebay': 'un n° de commande eBay', numero: 'un N°', transaction: 'un n° de transaction ou de commande', suivi: 'un n° de suivi', code: 'un code de retrait', pseudo: 'un pseudo', mots: 'des mots du titre' };
export function reconnaitreRequete(q, { numero = null } = {}) {
  const brut = str(q).trim();
  if (!brut) return { genres: [], principal: null };
  const g = [];
  const qa = alnum(brut);
  if (montantCherche(brut) != null) return { genres: ['montant'], principal: 'montant' };
  // (29 nov., lot parcours-recherche) Un SKU de VRM (« VRM-128 », « vrm b125 ») : l'identité d'une annonce ou d'une commande eBay.
  if (cleSku(brut)) g.push('sku');
  if (/^\d{2}-\d{5}-\d{5}$/.test(brut.replace(/\s+/g, ''))) g.push('commande-ebay');
  if (numero) g.push('numero');
  const un = !/\s/.test(brut);
  // (10 nov., lot AX) Un n° recopié par blocs (« XW 300 000 007 FR », « 2299 9990 120 ») reste
  // une identité : lettres et chiffres seulement, au moins un chiffre — normalisé comme l'index.
  const blocs = un || (/^[a-z0-9\s-]+$/i.test(brut) && /\d/.test(brut));
  if (blocs && /^\d{8,}$/.test(qa)) g.push('transaction');
  if (blocs && qa.length >= 10 && /[A-Z]/.test(qa) && /\d/.test(qa)) g.push('suivi');
  else if (blocs && /^\d{10,}$/.test(qa)) g.push('suivi');
  if (un && qa.length >= 4 && qa.length <= 8 && !numero) g.push('code');
  if (un && /^[a-z0-9._-]{3,}$/i.test(brut) && /[a-z]/i.test(brut)) g.push('pseudo');
  if (/[a-z]/i.test(brut)) g.push('mots');
  return { genres: g, principal: g[0] || 'mots' };
}
export const MAX_PAR_GROUPE = 25;

// sources : { ventes, achats, pseudos: [{ tx, pseudo }], bordereaux: [{ tx, suivi }],
//             colis: [{ id, suivi, code, code2, lieu, art, status, sens, carrier, at }] }
//           (6 nov.) fiches: { [idAnnonce]: { numero, title, photo, price, buyPrice, accountId, brand, size } },
//           annonces: [{ id, title, brand, size, price, photo, uid }] (en ligne, lues) — `null` = pas lues,
//           factures: [{ id, number, refs (autres identités : n° de l'article), titre, acheteur, montant, date, pro }],
//           numerosTx: { [transaction]: N° } (la correction posée à la main, sinon transaction → annonce → fiche)
//           (9 nov.) autres: [{ site: 'ebay'|'leboncoin'|'vestiaire', id, ref, titre, pseudo, montant, date, numero, compte, photo }]
//             — les ventes hors Vinted, chacune par SON n° de commande (eBay : orderId ; Leboncoin :
//             l'id de la vente ; Vestiaire : l'id de la vente, la réf. du produit). Le N° n'y est
//             que s'il est porté par une IDENTITÉ (SKU `VRM-{n°}`, lien, référence), jamais par le titre ;
//           messages: [{ uid, conv, tx, titre, pseudo, date }] — une conversation Vinted par
//             (compte, n° de conversation) ; elle se trouve par SA transaction, son interlocuteur,
//             les mots de la paire — et ouvre CETTE conversation.
// Chaque source peut manquer (null/undefined) : on indexe ce qu'on a.
export function indexRecherche(sources) {
  const S = sources || {};
  const parTx = (rows, champ) => {
    const m = new Map();
    for (const r of Array.isArray(rows) ? rows : []) {
      const tx = alnum(r && r.tx); const v = str(r && r[champ]).trim();
      if (!tx || !v) continue;
      if (!m.has(tx)) m.set(tx, new Set());
      m.get(tx).add(v);
    }
    return m;
  };
  const pseudosTx = parTx(S.pseudos, 'pseudo');
  const numerosTx = S.numerosTx || null;
  const suivisTx = parTx(S.bordereaux, 'suivi');
  const entrees = [];
  const vus = new Set();
  const commande = (type, o) => {
    if (!o) return;
    const tx = alnum(o.transaction_id);
    const cle = type + ':' + (tx || entrees.length);
    if (tx && vus.has(cle)) return;
    vus.add(cle);
    const pseudos = new Set(pseudosTx.get(tx) || []);
    for (const p of [o.user_login, o.buyer && o.buyer.login, o.opposite_user && o.opposite_user.login]) if (str(p).trim()) pseudos.add(str(p).trim());
    const suivis = [...(suivisTx.get(tx) || [])].map(alnum).filter((x) => x.length >= 6);
    entrees.push({ type, cle, tx, o, titre: str(o.title), t: normaliser(o.title), pseudos: [...pseudos].map(normaliser).filter(Boolean), pseudosAff: [...pseudos], suivis, codes: [], date: str(o.date) });
    const ex = entrees[entrees.length - 1];
    ex.montants = montantsDe(o.price, o.total_item_price);
    ex.photo = urlPhoto(o.photo);
    const nt = tx && numerosTx ? (numerosTx instanceof Map ? numerosTx.get(tx) : numerosTx[tx]) : null;
    ex.numero = nt != null && str(nt).trim() ? str(nt).trim() : '';
  };
  for (const o of Array.isArray(S.ventes) ? S.ventes : []) commande('vente', o);
  for (const o of Array.isArray(S.achats) ? S.achats : []) commande('achat', o);
  // Les colis des e-mails de transporteur : une entrée par n° de suivi (le même
  // suivi reçu deux fois est UN colis), ou par ligne s'il n'y a pas de suivi.
  const parSuivi = new Map();
  for (const c of Array.isArray(S.colis) ? S.colis : []) {
    if (!c) continue;
    const s = alnum(c.suivi);
    const codes = [c.code, c.code2].map(alnum).filter((x) => x.length >= 3);
    const k = s ? 'colis:' + s : 'colis:' + str(c.id);
    const p = parSuivi.get(k);
    if (p) { for (const x of codes) if (!p.codes.includes(x)) p.codes.push(x); if (!p.titre && c.art) { p.titre = str(c.art); p.t = normaliser(c.art); } if (str(c.at) > p.date) { p.date = str(c.at); p.c = c; } continue; }
    const e = { type: 'colis', groupe: str(c.sens) === 'sortant' ? 'colis' : 'retrait', cle: k, tx: '', o: null, c, titre: str(c.art), t: normaliser(c.art), pseudos: [], pseudosAff: [], suivis: s.length >= 6 ? [s] : [], codes, date: str(c.at) };
    parSuivi.set(k, e); entrees.push(e);
  }
  for (const e of entrees) if (e.type === 'colis' && !e.montants) { e.montants = []; e.photo = ''; e.numero = ''; }
  // (9 nov.) LES VENTES HORS VINTED : une entrée par (site, id de la vente). Le n° de
  // commande est une IDENTITÉ (`nums`, cherchée comme un n° de facture) ; le titre ne
  // sert qu'à proposer.
  const vusAutres = new Set();
  for (const x of Array.isArray(S.autres) ? S.autres : []) {
    if (!x || !x.site || x.id == null || !str(x.id).trim()) continue;
    const cle = 'vente:' + x.site + ':' + str(x.id);
    if (vusAutres.has(cle)) continue; vusAutres.add(cle);
    const pseudo = str(x.pseudo).trim();
    entrees.push({ type: 'vente', site: str(x.site), cle, id: str(x.id), tx: '', o: null, x, titre: str(x.titre), t: normaliser(x.titre),
      numero: str(x.numero).trim(), commande: str(x.ref || x.id), nums: [...new Set([x.ref, x.id].map(alnum).filter((v) => v.length >= 5))], par0: 'commande',
      skus: [...new Set((Array.isArray(x.skus) ? x.skus : [x.sku]).map(cleSku).filter(Boolean))],
      photo: urlPhoto(x.photo), compte: str(x.compte || ''), pseudos: pseudo ? [normaliser(pseudo)] : [], pseudosAff: pseudo ? [pseudo] : [], suivis: [], codes: [],
      montants: x.montant != null && Number.isFinite(Number(x.montant)) && Number(x.montant) > 0 ? [Math.round(Number(x.montant))] : [], date: str(x.date) });
  }
  // (9 nov.) LES CONVERSATIONS VINTED : une entrée par (compte, conversation).
  const vusConv = new Set();
  for (const m of Array.isArray(S.messages) ? S.messages : []) {
    if (!m || m.conv == null || !str(m.conv).trim()) continue;
    const cle = 'message:' + (m.site === 'leboncoin' || m.site === 'vestiaire' ? m.site + ':' : '') + str(m.uid) + '_' + str(m.conv);
    if (vusConv.has(cle)) continue; vusConv.add(cle);
    const pseudo = str(m.pseudo).trim();
    entrees.push({ type: 'message', cle, id: str(m.conv), compte: str(m.uid || ''), tx: alnum(m.tx), o: null, m, titre: str(m.titre), t: normaliser(m.titre),
      // (22 nov., ext. 5.435) Leboncoin et Vestiaire aussi : le site de la conversation et le N° de SON annonce (par identité).
      ...(m.site === 'leboncoin' || m.site === 'vestiaire' ? { site: m.site } : {}),
      numero: str(m.numero).trim(), numK: str(m.numero).trim() ? cleNumero(m.numero) : '', photo: urlPhoto(m.photo), pseudos: pseudo ? [normaliser(pseudo)] : [], pseudosAff: pseudo ? [pseudo] : [], suivis: [], codes: [], montants: [], date: str(m.date) });
  }
  // (6 nov.) LES PAIRES : une entrée par fiche (l'id de SON annonce). Une annonce
  // en ligne qui a une fiche N° est la MÊME paire (même id) : elle allume
  // « en ligne » sur la fiche, jamais une seconde ligne. `null` = dressing pas lu.
  const annoncesLues = Array.isArray(S.annonces) ? S.annonces : null;
  const parId = new Map();
  for (const a of annoncesLues || []) { if (a && a.id != null) parId.set(str(a.id), a); }
  const fiches = S.fiches && typeof S.fiches === 'object' ? S.fiches : null;
  const avecFiche = new Set();
  if (fiches) {
    for (const [id, f] of Object.entries(fiches)) {
      if (!f || typeof f !== 'object' || !str(f.numero).trim()) continue;
      const a = parId.get(str(id)) || null;
      avecFiche.add(str(id));
      const titre = str(f.title || (a && a.title));
      const marque = str(f.brand || (a && a.brand)), taille = str(f.size || (a && a.size));
      entrees.push({ type: 'paire', cle: 'paire:' + id, id: str(id), tx: '', o: null, f, a, titre, t: normaliser([titre, marque, taille].join(' ')),
        numero: str(f.numero).trim(), numK: cleNumero(f.numero), compte: str(f.accountId || (a && a.uid) || ''),
        enLigne: annoncesLues ? !!a : null, photo: urlPhoto(f.photo) || urlPhoto(a && a.photo),
        pseudos: [], pseudosAff: [], suivis: [], codes: [], montants: montantsDe(f.price, f.buyPrice, a && a.price), date: '' });
    }
  }
  for (const a of annoncesLues || []) {
    if (!a || a.id == null || avecFiche.has(str(a.id))) continue;
    const titre = str(a.title);
    entrees.push({ type: 'annonce', cle: 'annonce:' + a.id, id: str(a.id), tx: '', o: null, a, titre, t: normaliser([titre, a.brand, a.size].map(str).join(' ')),
      numero: '', compte: str(a.uid || ''), enLigne: true, photo: urlPhoto(a.photo),
      pseudos: [], pseudosAff: [], suivis: [], codes: [], montants: montantsDe(a.price), date: '' });
  }
  // (29 nov., lot parcours-recherche) LES ANNONCES EBAY : une entrée par annonce (SON itemId), trouvée par SON SKU EXACT ;
  // le N° est celui que la règle d'identité de l'app lui donne (`numEbayLu`, passé par l'écran) — vide ⇒ aucun N°.
  const vusEbay = new Set();
  for (const a of Array.isArray(S.annoncesEbay) ? S.annoncesEbay : []) {
    if (!a || a.itemId == null || !str(a.itemId).trim()) continue;
    const cle = 'annonce:ebay:' + str(a.itemId); if (vusEbay.has(cle)) continue; vusEbay.add(cle);
    const titre = str(a.titre);
    entrees.push({ type: 'annonce', site: 'ebay', cle, id: str(a.itemId), tx: '', o: null, a: null, x: a, titre, t: normaliser(titre),
      numero: str(a.numero).trim(), compte: str(a.compte || ''), enLigne: true, photo: urlPhoto(a.photo), skus: cleSku(a.sku) ? [cleSku(a.sku)] : [],
      pseudos: [], pseudosAff: [], suivis: [], codes: [], montants: montantsDe(a.prix), date: str(a.depuis || '') });
  }
  // (6 nov.) LES FACTURES : leur n° (identité), l'article, l'acheteur, le montant.
  for (const x of Array.isArray(S.factures) ? S.factures : []) {
    if (!x || (!x.id && !x.number)) continue;
    const titre = str(x.titre);
    const ach = str(x.acheteur).trim();
    entrees.push({ type: 'facture', cle: 'facture:' + (x.pro ? 'p:' : 'l:') + str(x.id || x.number), id: str(x.id), tx: alnum(x.tx), o: null, x, titre, t: normaliser(titre),
      numero: '', facture: str(x.number), nums: [x.number, ...(Array.isArray(x.refs) ? x.refs : [])].map(alnum).filter((v) => v.length >= 3), photo: '',
      pseudos: ach ? [normaliser(ach)] : [], pseudosAff: ach ? [ach] : [], suivis: [], codes: [], montants: montantsDe(x.montant), date: str(x.date) });
  }
  // (15 nov., vendre plus) LE STOCK : [{ numero, lieu }] (le plan de rangement, par `cleNum`). Le lieu
  // d'une paire qui a une fiche s'ajoute à CETTE paire (même N°, jamais une seconde ligne) ; un N° rangé
  // sans fiche est une entrée `stock`. Deux lieux pour un N° : les deux sont dits (rien n'est choisi).
  if (Array.isArray(S.stock)) {
    const parNum = new Map();
    for (const e of entrees) if (e.type === 'paire' && e.numK) { if (!parNum.has(e.numK)) parNum.set(e.numK, []); parNum.get(e.numK).push(e); }
    const seuls = new Map();
    for (const r of S.stock) {
      const k = cleNumero(r && r.numero); const lieu = str(r && r.lieu).trim();
      if (!k) continue;
      const ps = parNum.get(k);
      if (ps) { for (const e of ps) { e.lieux = e.lieux || []; e.lieuxAff = e.lieuxAff || []; if (lieu && !e.lieuxAff.includes(lieu)) { e.lieux.push(normaliser(lieu)); e.lieuxAff.push(lieu); } } continue; }
      let e = seuls.get(k);
      if (!e) { e = { type: 'stock', cle: 'stock:' + k, id: k, tx: '', o: null, titre: '', t: '', numero: str(r.numero).trim(), numK: k, lieux: [], lieuxAff: [], photo: '', pseudos: [], pseudosAff: [], suivis: [], codes: [], montants: [], date: '' }; seuls.set(k, e); entrees.push(e); }
      if (lieu && !e.lieuxAff.includes(lieu)) { e.lieux.push(normaliser(lieu)); e.lieuxAff.push(lieu); }
      // (16 nov., lot ecrans-restes) Une paire IMPORTÉE d'un autre outil (src/stockImporteVue.js) porte son titre :
      // trouvée par son N° ET par ses mots ; `importe` le dit à la ligne.
      if (r.importe) { e.importe = true; if (!e.titre && str(r.titre)) { e.titre = str(r.titre); e.t = normaliser(e.titre); } }
    }
  }
  // (15 nov., vendre plus) LES RETOURS D'ACHAT : une entrée par n° de transaction (l'achat renvoyé) ;
  // trouvés par ce n°, par le n° de suivi DU BORDEREAU DE RETOUR, par les mots de l'article.
  const vusRet = new Set();
  for (const r of Array.isArray(S.retours) ? S.retours : []) {
    const tx = alnum(r && r.tx); const s = alnum(r && r.suivi);
    const cle = 'retour:' + (tx || s);
    if (!(tx || s) || vusRet.has(cle)) continue; vusRet.add(cle);
    const titre = str(r.titre);
    entrees.push({ type: 'retour', cle, id: tx, tx, o: null, r, titre, t: normaliser(titre), numero: str(r.numero).trim(), numK: r.numero ? cleNumero(r.numero) : '',
      photo: urlPhoto(r.photo), pseudos: [], pseudosAff: [], suivis: s.length >= 6 ? [s] : [], codes: [], montants: [], date: str(r.limite || r.at || '') });
  }
  return { entrees, n: entrees.length, annoncesLues: !!annoncesLues, nonLues: sourcesNonLues(S) };
}

// Mémo : le même index tant que les sources sont les MÊMES objets.
let _memo = { cles: null, index: null };
export function indexMemo(sources) {
  const S = sources || {};
  const cles = [S.ventes, S.achats, S.pseudos, S.bordereaux, S.colis, S.fiches, S.annonces, S.factures, S.numerosTx, S.autres, S.messages, S.stock, S.retours, S.annoncesEbay];
  if (_memo.cles && _memo.cles.length === cles.length && _memo.cles.every((x, i) => x === cles[i])) return _memo.index;
  const index = indexRecherche(S);
  _memo = { cles, index };
  return index;
}

// Le rang d'une trouvaille : une identité exacte d'abord, puis une identité
// partielle, le pseudo, enfin le titre.
// (15 nov.) `rangement` : le lieu où la paire est rangée (« étagère B »), entre le pseudo et le titre.
const RANG = { code: 0, sku: 0.5, numero: 0.5, suivi: 1, transaction: 1, commande: 1, facture: 1, montant: 2, pseudo: 3, rangement: 3.5, titre: 4 };
// (15 nov., vendre plus) LE PLUS PROBABLE D'ABORD, dans le titre : des mots ENTIERS (« dunk low »
// dans « nike dunk low panda ») passent devant un morceau de mot (« dunk » dans « dunkerque ») ;
// à égalité, une paire EN LIGNE passe devant une paire qui ne l'est plus. Ce n'est qu'un ordre :
// chaque ligne ouvre SON objet, rien n'est relié par ressemblance (§5).
const motsEntiers = (t, mots) => { const x = ' ' + t + ' '; for (const m of mots) if (!x.includes(' ' + m + ' ')) return false; return true; };

// (21 nov., prio-recherche — Julien, choix n° 15 : « jamais pour un N° : 7 ne trouve pas 70 ») UN NOMBRE SE COMPARE
// ENTIER. Dans un texte (titre, marque, taille, lieu de rangement), un mot tout en chiffres ne se trouve que s'il n'est
// collé à aucun autre chiffre : « 7 » trouve « taille 7 » et « 7,5 », jamais « 70 », « 270 » ni « 47 ». Un mot avec des
// lettres reste un morceau de mot (« dunk » dans « dunks »). Exporté : scripts/audit-recherche-partout.cjs l'exécute.
const CHIFFRES_SEULS = /^\d+$/;
const estChiffre = (c) => c >= 48 && c <= 57;
const nombreDans = (t, m) => {
  for (let i = t.indexOf(m); i >= 0; i = t.indexOf(m, i + 1)) {
    if (!estChiffre(t.charCodeAt(i - 1)) && !estChiffre(t.charCodeAt(i + m.length))) return true;
  }
  return false;
};
export function contientMot(t, m) {
  if (!m) return true;
  if (!CHIFFRES_SEULS.test(m)) return t.includes(m);
  return nombreDans(t, m);
}
// Vitesse : la forme de chaque mot tapé est jugée UNE fois par recherche (pas une fois par objet).
const testeurMot = (m) => (!m ? () => true : CHIFFRES_SEULS.test(m) ? (t) => nombreDans(t, m) : (t) => t.includes(m));
// (21 nov., prio-recherche) LES FAUTES DE FRAPPE, POUR LE TEXTE SEULEMENT. Un mot tapé de 4 lettres ou plus, SANS chiffre,
// qui n'est dans aucun mot du texte, trouve un mot à UNE faute près (une lettre en trop, en moins, changée ou deux lettres
// inversées : « addidas », « nkie », « spezail ») — deux fautes à partir de 8 lettres. Jamais un N°, un suivi, un code, une
// transaction, un montant : une identité se tape juste ou ne trouve rien (§5). Une trouvaille à peu près est marquée
// `approx`, rangée APRÈS toutes les trouvailles exactes du titre, et elle ne fait que PROPOSER (son clic choisit).
export const FAUTES_MIN_LETTRES = 4;
export const fautesPermises = (m) => (m.length >= 8 ? 2 : 1);
const floutable = (m) => m.length >= FAUTES_MIN_LETTRES && /^[a-z]+$/.test(m);
// La distance entre deux mots (lettre en trop / en moins / changée / deux voisines inversées), bornée : au-delà de `max`, max + 1.
export function distanceMots(a, b, max = 2) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let p2 = null, p1 = new Array(lb + 1), c = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) p1[j] = j;
  for (let i = 1; i <= la; i++) {
    c[0] = i; let mini = c[0];
    for (let j = 1; j <= lb; j++) {
      const k = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + k);
      if (p2 && i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v; if (v < mini) mini = v;
    }
    if (mini > max) return max + 1;
    const t = p2 || new Array(lb + 1); p2 = p1; p1 = c; c = t;
  }
  return p1[lb];
}
const motsDe = (e) => (e._mots || (e._mots = e.t ? e.t.split(/[^a-z0-9]+/).filter((x) => x.length >= 2) : []));
// Un mot tapé « à peu près » dans le texte de l'entrée : un mot du texte à `fautesPermises` près, ou le DÉBUT d'un mot plus
// long (« jordn » pour « jordans »). Jamais pour un mot qui a des chiffres.
// Le mot tapé est-il « à peu près » ce mot du texte ? (un mot à `fautesPermises` près, ou le DÉBUT d'un mot plus long).
function motProche(m, x) {
  const d = fautesPermises(m);
  if (Math.abs(x.length - m.length) <= d && distanceMots(m, x, d) <= d) return true;
  return m.length >= 5 && x.length > m.length + d && distanceMots(m, x.slice(0, m.length), d) <= d;
}
// Vitesse : le VOCABULAIRE de l'index (ses mots distincts, quelques milliers) est fait une fois par index ; un mot tapé est
// comparé à ce vocabulaire UNE fois par recherche (`prochesDe`), puis chaque entrée ne fait qu'un test d'appartenance.
function vocabulaire(index) {
  if (index._vocab) return index._vocab;
  const v = new Set();
  for (const e of index.entrees) for (const x of motsDe(e)) if (!/\d/.test(x)) v.add(x);   // un mot avec un chiffre n'est jamais « à peu près »
  index._vocab = v;
  return v;
}
function prochesDe(index, m) {
  const out = new Set();
  if (!floutable(m)) return out;
  for (const x of vocabulaire(index)) if (motProche(m, x)) out.add(x);
  return out;
}
const presDe = (e, proches) => !!proches && proches.size > 0 && motsDe(e).some((x) => proches.has(x));

// Cherche `q` dans l'index. Rend { q, groupes: { paire: [...], vente: [...], … }, totaux, total }
// chaque résultat = { e (l'entrée), par: 'code'|'numero'|'suivi'|'transaction'|'facture'|'montant'|'pseudo'|'titre', exact, valeur }.
// `max` : un nombre (le même pour chaque groupe) ou { type: nombre } (« Voir les N autres »).
// `numero` : la clé du N° tapé (`lireNumeroCherche` de l'app) — une fiche de CE N° est `exact`.
// (11 déc., recherche-historique — Julien : « fais tout ce que tu as dit ») L'ACHETEUR, PAR SON IDENTIFIANT.
// Seules les VENTES trouvées par leur pseudo, et seulement quand le pseudo lu est ÉGAL à la requête (`exact`, la clé
// normalisée) : « lili » ne donne jamais l'acheteur « lili75 ». Un acheteur = (site, pseudo) : le même pseudo sur deux
// sites n'est pas prouvé être la même personne, il fait deux lignes. Il ne RELIE rien : il liste les ventes déjà
// rattachées à ce pseudo par leur propre lecture (e-mail de vente, commande). Pas de fiche hors eBay (§3) : sur eBay,
// la fiche de l'acheteur (CRM, par identifiant) ; ailleurs, SA vente la plus récente, par son identité.
export function acheteursTrouves(trouve, qn) {
  const q = normaliser(qn);
  if (!q) return [];
  const par = new Map();
  for (const t of Array.isArray(trouve) ? trouve : []) {
    const e = t && t.e;
    if (!e || e.type !== 'vente' || t.par !== 'pseudo' || t.exact !== true) continue;
    const i = (e.pseudos || []).findIndex((p) => p === q);
    if (i < 0) continue;
    const site = e.site || 'vinted';
    const k = site + ':' + q + (site === 'ebay' ? ':' + str(e.compte || '') : '');
    let a = par.get(k);
    if (!a) { a = { type: 'acheteur', cle: 'acheteur:' + k, site, pseudo: str((e.pseudosAff || [])[i] || q), compte: site === 'ebay' ? str(e.compte || '') : '', ventes: [], titre: '', t: '', pseudos: [q], pseudosAff: [], suivis: [], codes: [], date: '' }; par.set(k, a); }
    a.ventes.push(e);
    if (!a.date || (e.date && e.date > a.date)) { a.date = str(e.date); a.derniere = e; }
  }
  return [...par.values()].map((a) => ({ e: { ...a, derniere: a.derniere || a.ventes[0] }, par: 'pseudo', exact: true, valeur: a.pseudo, rang: RANG.pseudo - 2.5 }));
}

// (10 nov., lot AX) `exactesEnTete` : les correspondances EXACTES d'identité
// (`estIdentiteExacte`) sortent de leur groupe et vont dans `exactes` (rendu en tête,
// jamais deux fois) ; sans l'option, `exactes` est rempli aussi mais les groupes gardent tout.
export function chercherPartout(index, q, { max = MAX_PAR_GROUPE, numero = null, exactesEnTete = false } = {}) {
  const groupes = {}; for (const t of TYPES) groupes[t] = [];
  const totaux = {}; for (const t of TYPES) totaux[t] = 0;
  const qn = normaliser(q);
  const qa = alnum(q);
  if (!index || !qn) return { q: qn, groupes, totaux, total: 0, exactes: [], ordre: [] };
  const mots = qn.split(' ').filter(Boolean);
  const chiffres = /^\d+$/.test(qa);
  const cents = montantCherche(q);
  const kNum = numero ? cleNumero(numero) : '';
  const numeroLike = cents == null && /^[A-Z]{0,3}\d{1,6}$/.test(qa) && qa.length <= 7;
  // (21 nov.) Les fautes de frappe ne jouent que pour des MOTS (au moins un mot de 4 lettres sans chiffre), jamais pour une identité.
  const flou = cents == null && mots.some(floutable);
  const proches = flou ? mots.map((m) => prochesDe(index, m)) : null;
  const tests = mots.map(testeurMot);
  const identBlocs = qa.length >= 6 && /\d/.test(qa);
  const skuQ = cleSku(q);
  const trouve = [];
  for (const e of index.entrees) {
    let par = null, exact = false, valeur = '';
    // Un MONTANT ne cherche QUE les montants : « 52,00 » n'est ni un code ni un suivi.
    if (cents != null) { if (e.montants && e.montants.includes(cents)) trouve.push({ e, par: 'montant', exact: true, valeur: cents, rang: RANG.montant - 0.5 }); continue; }
    // (21 nov., prio-recherche) Un N° se trouve ENTIER (sa clé `cleNum` : « 007 » = « 7 », « b125 » = « B125 ») — « 7 » ne trouve
    // jamais « 70 » ni « 17 » : un N° faux envoie la mauvaise chaussure (§5).
    if (e.numK && (kNum || numeroLike)) { if (kNum && e.numK === kNum) { par = 'numero'; exact = true; valeur = e.numero; } else if (numeroLike && e.numK === cleNumero(qa)) { par = 'numero'; valeur = e.numero; } }
    // (29 nov.) Un SKU de VRM : à l'ÉGALITÉ seulement (« VRM-12 » ne trouve jamais « VRM-128 »).
    if (!par && skuQ && e.skus && e.skus.length && e.skus.includes(skuQ)) { par = 'sku'; exact = true; valeur = skuQ; }
    if (!par && qa.length >= 4 && e.codes.length) { const c = e.codes.find((x) => x === qa); if (c) { par = 'code'; exact = true; valeur = c; } }
    if (!par && qa.length >= 6 && e.suivis.length) { const s = e.suivis.find((x) => x.includes(qa)); if (s) { par = 'suivi'; exact = s === qa; valeur = s; } }
    if (!par && chiffres && qa.length >= 5 && e.tx && e.tx.includes(qa)) { par = 'transaction'; exact = e.tx === qa; valeur = e.tx; }
    if (!par && qa.length >= 3 && e.nums && e.nums.length) {
      // (9 nov.) Un n° de commande (eBay, Leboncoin, Vestiaire) : cinq signes au moins, comme une transaction.
      if (e.par0 === 'commande') { if (qa.length >= 5) { const n = e.nums.find((x) => x.includes(qa)); if (n) { par = 'commande'; exact = n === qa; valeur = e.commande; } } }
      else { const n = e.nums.find((x) => x.includes(qa)); if (n) { par = 'facture'; exact = n === qa; valeur = e.facture; } }
    }
    // (26 nov., capture de Julien) « 262 » trouvait la conversation de « liza2627 » sous « Tout sur le N°262 » : des chiffres seuls
    // désignent un N°, un code ou une transaction — jamais un MORCEAU de pseudo (un pseudo se cherche avec au moins une lettre).
    if (!par && qn.length >= 3 && !chiffres && e.pseudos.length) { const i = e.pseudos.findIndex((p) => p.includes(qn)); if (i >= 0) { par = 'pseudo'; exact = e.pseudos[i] === qn; valeur = e.pseudosAff[i]; } }
    if (!par && qn.length >= 2 && e.lieux && e.lieux.length) { const i = e.lieux.findIndex((l) => tests.every((f) => f(l))); if (i >= 0) { par = 'rangement'; exact = e.lieux[i] === qn; valeur = e.lieuxAff[i]; } }
    let bonus = 0;
    // Un n° recopié par blocs (« XW 300 000 007 FR ») écrit DANS un titre : le titre le propose encore (jamais une identité).
    if (!par && e.t && (tests.every((f) => f(e.t)) || (identBlocs && (e._alnum || (e._alnum = alnum(e.t))).includes(qa)))) { par = 'titre'; bonus = (motsEntiers(e.t, mots) ? 0 : 0.2) + (e.enLigne === false ? 0.1 : 0); }
    // À peu près : chaque mot est dans le texte, ou à une faute près — au moins un mot floutable, aucun nombre en jeu autrement qu'entier.
    let approx = false;
    if (!par && flou && e.t && tests.every((f, k) => f(e.t) || presDe(e, proches[k]))) { par = 'titre'; approx = true; bonus = 0.6 + (e.enLigne === false ? 0.1 : 0); }
    if (par) trouve.push(approx ? { e, par, exact, valeur, rang: RANG[par] + bonus, approx: true } : { e, par, exact, valeur, rang: RANG[par] - (exact ? 0.5 : 0) + bonus });
  }
  // (11 déc., recherche-historique) LES ACHETEURS : un pseudo tapé EN ENTIER (égalité, sans accents ni majuscules) regroupe
  // les ventes de CET acheteur, site par site. Un morceau de pseudo trouve encore ses ventes, jamais un acheteur.
  for (const a of acheteursTrouves(trouve, qn)) trouve.push(a);
  const numVal = (e) => { const m = /(\d+)$/.exec(e.numK || ''); return m ? Number(m[1]) : Infinity; };
  trouve.sort((a, b) => a.rang - b.rang || (a.e.date < b.e.date ? 1 : a.e.date > b.e.date ? -1 : 0) || numVal(a.e) - numVal(b.e));
  const maxDe = (t) => (max && typeof max === 'object' ? (Number.isFinite(max[t]) ? max[t] : MAX_PAR_GROUPE) : max);
  const exactes = [];
  for (const t of trouve) {
    if (estIdentiteExacte(t)) { exactes.push(t); if (exactesEnTete) continue; }
    const k = groupeDe(t.e); totaux[k] = (totaux[k] || 0) + 1; const g = groupes[k]; if (g && g.length < maxDe(k)) g.push(t);
  }
  // (15 nov., vendre plus) L'ORDRE DES GROUPES : celui dont le meilleur résultat est le plus probable
  // d'abord (à égalité, l'ordre de GROUPES_LOUPE). L'écran le suit ; les groupes vides n'y sont pas.
  const meilleur = {};
  for (const t of trouve) { const k = groupeDe(t.e); if (meilleur[k] == null || t.rang < meilleur[k]) meilleur[k] = t.rang; }
  const ordre = GROUPES_LOUPE.map(([k]) => k).filter((k) => groupes[k] && groupes[k].length).sort((a, b) => meilleur[a] - meilleur[b] || TYPES.indexOf(a) - TYPES.indexOf(b));
  return { q: qn, groupes, totaux, total: trouve.length, exactes, ordre, approx: trouve.length > 0 && trouve.every((t) => t.approx) };
}

// (6 nov.) LES SUGGESTIONS du champ vide : tirées de l'index (des objets lus,
// chacun par son identité) — les colis à retirer qui ont un code (le plus récent
// d'abord), puis les dernières ventes.
export function suggestions(index, { n = 3 } = {}) {
  const e = (index && index.entrees) || [];
  const parDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const colis = e.filter((x) => groupeDe(x) === 'retrait' && x.codes.length && x.c && str(x.c.status) === 'available' && str(x.c.sens) !== 'sortant').sort(parDate).slice(0, n)
    .map((x) => ({ e: x, par: 'code', exact: true, valeur: x.codes[0], rang: 0 }));
  const ventes = e.filter((x) => x.type === 'vente').sort(parDate).slice(0, n).map((x) => ({ e: x, par: 'recent', exact: false, valeur: '', rang: 0 }));
  return { colis, ventes };
}

// Où mène un résultat (l'écran existant, par IDENTITÉ) : { tab, cible }.
export function destinationResultat(r) {
  const e = r && r.e; if (!e) return null;
  // (9 nov.) Une vente hors Vinted ouvre SA vente sur SON site, par SON n° de commande.
  if (e.type === 'vente' && e.site === 'ebay') return { tab: 'ebay_ventes', ebay: { compte: e.compte || null, orderId: e.id } };
  if (e.type === 'vente' && e.site === 'vestiaire') return { tab: 'vestiaire_ventes', sub: 'vestiaire', cible: { type: 'vcvente', vc: e.id } };
  if (e.type === 'vente' && e.site === 'leboncoin') return { tab: 'ventes', sub: 'leboncoin', cible: null };
  // (11 déc.) Un acheteur eBay : SA fiche (CRM, par identifiant + compte) ; ailleurs, SA vente la plus récente (son identité).
  if (e.type === 'acheteur') return e.site === 'ebay' ? { acheteurEbay: { acheteur: e.pseudo, compte: e.compte || 'principal' } } : (e.derniere ? destinationResultat({ e: e.derniere, par: 'pseudo' }) : null);
  if (e.type === 'vente') return e.tx ? { tab: 'ventes', sub: 'vinted', cible: { type: 'vente', tx: e.tx } } : { tab: 'ventes', sub: 'vinted', cible: null };
  // (9 nov.) Une conversation ouvre CETTE conversation (compte + n°).
  if (e.type === 'message') return { tab: 'cat_msg', cible: { type: 'conv', conv: e.id, compte: e.compte || '' } };
  if (e.type === 'achat') return e.tx ? { tab: 'achats', cible: { type: 'achat', tx: e.tx } } : { tab: 'achats', cible: null };
  if (e.type === 'colis') {
    const c = e.c || {};
    if (str(c.sens) === 'sortant') return { tab: 'cat_bord', cible: { type: 'colonne', colonne: 'partis' } };
    // (16 nov.) Un colis À EXPÉDIER trouvé par la phrase (« colis à expédier demain ») : la colonne « À envoyer ».
    if (str(c.sens) === 'aenvoyer') return { tab: 'cat_bord', cible: { type: 'colonne', colonne: 'envoyer' } };
    // (6 nov.) Trouvé par SON CODE : la carte de CE n° de suivi s'ouvre ET son code
    // passe « En grand » (le comptoir, le casier).
    return { tab: 'cat_bord', cible: str(c.suivi).trim() ? { type: 'retrait', suivi: str(c.suivi).trim(), tx: '', ...(r.par === 'code' ? { grand: true } : {}) } : { type: 'colonne', colonne: 'retirer' } };
  }
  // (6 nov.) Une paire ouvre SA fiche (son N°, `FichePaire`) ; une annonce sans N°,
  // SA carte dans Annonces (l'id de l'annonce) ; une facture, Factures sur SON n°.
  if (e.type === 'paire') return { fiche: e.numero };
  // (29 nov.) Une annonce eBay trouvée par SON SKU : la fiche de SON N° (donné par la règle d'identité), sinon l'écran eBay.
  if (e.type === 'annonce' && e.site === 'ebay') return e.numero ? { fiche: e.numero } : { tab: 'ebay_annonces' };
  if (e.type === 'annonce') return { tab: 'cat_annonces', cible: { type: 'annonce', id: e.id } };
  // Une facture saisie dans l'app : la liste cherchée sur SON n°. Une facture Pro : la liste
  // « Factures Pro émises », en tête de l'écran (la recherche de l'écran ne la voit pas).
  if (e.type === 'facture') return { tab: 'invoices', facture: e.x && e.x.pro ? '' : (e.facture || '') };
  // (15 nov.) Un N° rangé sans fiche : le Stock, sur CE N° ; un retour : SON achat (par son n° de transaction).
  // (16 nov.) Une paire importée d'un autre outil : sa fiche (« Tout sur le N° » la raconte), pas une case du Stock.
  if (e.type === 'stock') return e.importe ? { fiche: e.numero } : { stock: e.numero };
  if (e.type === 'retour') return { tab: 'achats', cible: e.tx ? { type: 'achat', tx: e.tx } : null };
  return null;
}

// ── (29 nov., lot parcours-recherche) COLLER UN CODE ⇒ OUVRIR SON OBJET ─────────────────────────────────────────
// Julien : « coller un code de suivi, un code de retrait, un n° de transaction, un SKU ou un N° ⇒ ouvre directement ».
// La décision, PURE : la requête est une IDENTITÉ (pas des mots, pas un montant), et les correspondances EXACTES
// (`estIdentiteExacte` — jamais le titre, jamais un morceau de n°) mènent à UN SEUL objet ⇒ ce résultat ; plusieurs
// objets ⇒ null (l'écran montre la liste) ; aucun ⇒ null (l'écran le dit, `identiteSansReponse`).
// `numero` : la clé du N° reconnue par l'app — un N° exact ne s'ouvre seul que si UNE seule fiche le porte (deux fiches
// sous un N° : la liste et le rouge, §5).
const cleDestination = (r) => { const d = destinationResultat(r); return d ? JSON.stringify(d) : ''; };
export function estRequeteIdentite(q, { numero = null } = {}) {
  const c = reconnaitreRequete(q, { numero });
  if (!c.genres.length || c.principal === 'montant') return false;
  // Une identité porte au moins un chiffre (« nike » n'est pas un code de retrait, ce sont des mots).
  if (!/\d/.test(alnum(q))) return false;
  return c.genres.some((g) => g === 'sku' || g === 'commande-ebay' || g === 'numero' || g === 'transaction' || g === 'suivi' || g === 'code');
}
export function ouvertureDirecte(trouve, q, { numero = null } = {}) {
  if (!trouve || !Array.isArray(trouve.exactes) || !trouve.exactes.length) return null;
  if (!estRequeteIdentite(q, { numero })) return null;
  const ex = trouve.exactes.filter(estIdentiteExacte);
  if (!ex.length) return null;
  const dests = new Set(ex.map(cleDestination).filter(Boolean));
  if (dests.size !== 1) return null;
  // Deux OBJETS différents qui mènent au même écran générique (deux colis « À envoyer ») : la liste, pas un choix.
  const objets = new Set(ex.map((r) => r.e && r.e.cle));
  if (objets.size !== 1) return null;
  return ex[0];
}
// Une identité collée qui ne désigne RIEN de lu : la phrase « rien ne porte ce code » (jamais « rien » quand une source
// manque : l'écran dit aussi ce qui n'est pas lu). Les mots du titre qui contiendraient ce code ne comptent pas.
export function identiteSansReponse(trouve, q, { numero = null } = {}) {
  if (!estRequeteIdentite(q, { numero })) return false;
  return !!trouve && Array.isArray(trouve.exactes) && trouve.exactes.filter(estIdentiteExacte).length === 0;
}
