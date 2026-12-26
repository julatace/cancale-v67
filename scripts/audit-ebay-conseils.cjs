// Audit : LES CONSEILS DU ROBOT, côté eBay (11 déc., ebay-incroyable — Julien : « fais un robot qui conseille »).
// EXÉCUTE src/ebay/conseils.js sur des jeux INVENTÉS. Pour chaque règle : un cas vrai (le conseil, sa preuve n, l'écran qu'il ouvre),
// un cas faux (rien), un cas « pas su » (rien — jamais un 0 deviné). Puis : l'ordre (presse · vend · entretien), « tout est à jour »
// seulement quand TOUT est lu, « Pas maintenant » (le fait doit changer, et pas le jour même), aucun conseil refusé (§3, 11 oct.),
// chaque phrase traduite en 5 langues, aucun « paire » (décision du 11 déc. : « article »).
//   node scripts/audit-ebay-conseils.cjs            — vert attendu
//   node scripts/audit-ebay-conseils.cjs --mutation — chaque mutation doit rougir
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'ebay', 'conseils.js');
const MUTATIONS = {
  'pas-su-zero': ["if (!d || !entier(d.aExpedier) || d.aExpedier === 0) return null;", "if (!d || d.aExpedier === 0) return null;"],
  'offres-ko': ["const lu = (t, part) => (t && t.ok !== false && t[part] && !t[part].ko ? t[part] : null);", "const lu = (t, part) => (t && t[part] ? t[part] : null);"],
  'ordre': ["return out.sort((a, b) => URGENCES.indexOf(a.urgence) - URGENCES.indexOf(b.urgence));", "return out.reverse();"],
  'bien-sans-tout-lu': ["if (!liste.length && toutLu(d)) return { sorte: 'bien' };", "if (!liste.length) return { sorte: 'bien' };"],
  'ecarte-meme-jour': ["if (x && (x.e === empreinte(c) || x.j === jour)) continue;", "if (x && x.e === empreinte(c)) continue;"],
  'titre-pas-lu': ["if (t == null) continue;                       // un titre pas lu n'est ni court ni long", "if (t == null) { ids.push(String(x.itemId)); continue; }"],
  'jeton-ok': ["(c.jeton.etat === 'expire' || c.jeton.etat === 'bientot')", "(c.jeton.etat !== 'x')"],
  // Le contrat du moteur commun (Ma journée) :
  'vieux-frais': ["if (maintenant - v.at > FRAIS_MS || v.at > maintenant + 60000) return undefined;", ""],
  'pas-su-publie': ["if (v === undefined || v === null) return v;", "if (v === undefined || v === null) return { at: maintenant, conseils: [] };"],
  'requis': ["ecrans: Object.freeze(ecrans), requis: false,", "ecrans: Object.freeze(ecrans),"],
  // (11 déc. soir) une seule voie : l'espace eBay voit SES conseils par la ligne du moteur ; jamais sur un autre écran.
  'ecran-ebay': ["source = SOURCE_EBAY, ecrans = [ECRAN_EBAY], poids = 0) =>", "source = SOURCE_EBAY, ecrans = [], poids = 0) =>"],
  // (11 déc. nuit) une vente à envoyer passe avant des offres plus nombreuses (le moteur départage sinon par le nombre).
  'poids': ["regle('offres', 'presse', SOURCE_EBAY, [], 1)", "regle('offres', 'presse', SOURCE_EBAY, [], 0)"],
  // (11 déc. nuit) à envoyer, offres, 1re annonce : sur l'accueil de l'onglet, le robot ne les redit pas.
  'redit-envoyer': ["regle('envoyer', 'presse', SOURCE_EBAY, [], 0)", "regle('envoyer', 'presse', SOURCE_EBAY, [ECRAN_EBAY], 0)"],
  'porte-manquante': ["autorisation: 'compte', politiques: 'compte',", "politiques: 'compte',"],
  'source-compte': ["regle('autorisation', 'presse', SOURCE_EBAY_COMPTE, [])", "regle('autorisation', 'presse')"],
  'compte-sur-espace': ["regle('autorisation', 'presse', SOURCE_EBAY_COMPTE, [])", "regle('autorisation', 'presse', SOURCE_EBAY_COMPTE)"],
  'clic-partie': ["clic: partie ? `[data-ebe-partie-choix=\"${partie}\"]` : `[data-econ-ouvrir=\"${c.id}\"]`", "clic: null"],
};

async function charger(mut) {
  let src = fs.readFileSync(SRC, 'utf8');
  if (mut) { const [a, b] = MUTATIONS[mut]; if (!src.includes(a)) throw new Error('mutation introuvable : ' + mut); src = src.replace(a, b); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'econ-'));
  // La copie vit hors du dépôt : ses imports relatifs (`../dateParis.js`, la règle du jour de Paris) pointent vers les vrais fichiers.
  src = src.replace(/from '(\.\.?\/[^']+)'/g, (m, rel) => `from '${require('url').pathToFileURL(path.resolve(path.dirname(SRC), rel)).href}'`);
  const f = path.join(dir, 'conseils.mjs'); fs.writeFileSync(f, src);
  return import('file://' + f);
}

async function juger(mut) {
  const M = await charger(mut);
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; if (!mut || !c) console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 240) : '')); };
  const un = (id, d) => M.conseilsEbay(d).find((c) => c.id === id) || null;
  const T = (x) => ({ ok: true, offres: { n: 0 }, messages: { n: 0 }, sante: { aCorriger: [], niveau: { niveau: 'ABOVE_STANDARD' } }, ...x });
  const POL = { retour: [{ id: 1 }], expedition: [{ id: 2 }], activees: true };
  const BASE = { aExpedier: 0, tableau: T(), enLigne: { n: 12 }, politiques: POL, titres: { n: 0, ids: [] } };

  // Le contrat (lot robot-conseiller).
  const c0 = un('envoyer', { ...BASE, aExpedier: 3 });
  dit(c0 && c0.site === 'ebay' && c0.urgence === 'presse' && c0.phrase.cle && c0.geste.cle && c0.geste.ecran === 'ventes' && c0.preuve.n === 3 && c0.preuve.ouvre === 'ventes', 'contrat : { id, site, urgence, phrase:{cle,v}, geste:{cle,ecran}, preuve:{n,ouvre} }', JSON.stringify(c0));
  dit(Array.isArray(M.JUGES_EBAY) && M.JUGES_EBAY.length >= 8 && M.JUGES_EBAY.every((r) => typeof r === 'function'), 'JUGES_EBAY : un tableau de juges purs');

  // Le CONTRAT du moteur commun (src/conseils/moteur.js, exécuté tel quel) : REGLES_EBAY + donneesEbay.
  const Mo = await import('file://' + path.join(RACINE, 'src', 'conseils', 'moteur.js'));
  // (24 déc., ebay-quota) + la règle du quota eBay de tout VRM (`ebay-quota`, source `ebay.quota`, facultative) : jugée à part
  // par scripts/audit-ebay-quota.cjs ; le contrat ci-dessous porte sur les règles de l'espace.
  const R = M.REGLES_EBAY.filter((r) => r.id !== 'ebay-quota');
  dit(M.REGLES_EBAY.some((r) => r.id === 'ebay-quota' && r.source === M.SOURCE_EBAY_QUOTA && r.facultatif === true), 'REGLES_EBAY : la règle du quota eBay de tout VRM, facultative (jamais « en cours »)');
  dit(Array.isArray(R) && R.length === M.JUGES_EBAY.length && R.every((r) => r && typeof r.id === 'string' && [M.SOURCE_EBAY, M.SOURCE_EBAY_COMPTE].includes(r.source) && Mo.URGENCES.includes(r.urgence)
    && Array.isArray(r.ecrans) && r.ecrans.join() === (r.source === M.SOURCE_EBAY_COMPTE || ['ebay-envoyer', 'ebay-offres', 'ebay-premiere-annonce'].includes(r.id) ? '' : 'ebay') && r.ecrans.every((e) => Mo.ECRANS_ROBOT.includes(e)) && typeof r.juger === 'function' && !Mo.interditDe(r)),
    'REGLES_EBAY : { id, source, urgence, ecrans, juger } — aucune refusée par INTERDITS', JSON.stringify(R && R.map((r) => [r.id, r.source, r.urgence, r.ecrans, Mo.interditDe(r)])));
  const T0 = Date.parse('2026-12-11T10:00:00Z');
  const dP = { aExpedier: 2, limite: Date.parse('2026-12-12T16:00:00Z'), tableau: { ok: true, offres: { n: 1 }, messages: { n: 0 }, sante: { aCorriger: [], niveau: { niveau: 'ABOVE_STANDARD' } } }, enLigne: { n: 4 }, politiques: { retour: [1], expedition: [1], activees: true }, titres: { n: 0, ids: [] } };
  const pub = M.aPublier(dP, T0);
  const jour = (chiffres, t) => Mo.conseiller({ donnees: M.donneesEbay({ chiffres }, t), regles: R.map((r) => ({ site: 'ebay', ...r })), ecran: 'journee', maintenant: t });
  const rj = jour({ [M.SOURCE_EBAY]: pub }, T0 + 60000);
  const e0 = rj.liste[0] || {};
  dit(rj.etat === 'conseils' && rj.liste.map((c) => c.id).join() === 'ebay-envoyer,ebay-offres' && e0.site === 'ebay' && e0.phrase.cle === 'econ.j.envoyer.quand' && e0.phrase.v.quand === 'demain' && e0.preuve.n === 2 && e0.fait === 'envoyer:2',
    'Ma journée : publié ⇒ « 2 ventes eBay à envoyer, la première au plus tard demain », puis l’offre', JSON.stringify(rj.liste.map((c) => [c.id, c.phrase, c.fait])));
  dit(rj.liste.every((c) => c.geste && c.geste.tab === 'ebay' && typeof c.geste.clic === 'string' && c.preuve.ouvre && c.preuve.ouvre.tab === 'ebay'), 'Ma journée : chaque geste ouvre l’onglet eBay et SA partie en un toucher', JSON.stringify(rj.liste.map((c) => c.geste)));
  dit(rj.liste[0].geste.clic === '[data-ebe-partie-choix="ventes"]' && rj.liste[1].geste.clic === '[data-ebe-partie-choix="echanges"]', 'Ma journée : envoyer ⇒ la partie Ventes ; offres ⇒ Messages');
  const rv = jour({}, T0);
  dit(rv.etat !== 'conseils' && rv.pasSu.length === 0 && rv.enCours.length === 0, 'Ma journée : l’espace eBay pas ouvert ⇒ aucun conseil eBay, et rien ne bloque « Tout est à jour »', JSON.stringify(rv));
  const rx = jour({ [M.SOURCE_EBAY]: pub }, T0 + 31 * 60000);
  dit(rx.etat !== 'conseils', 'Ma journée : publié il y a 31 min ⇒ plus redit (un fait vieux ne passe pas pour frais)', JSON.stringify(rx.liste.map((c) => c.id)));
  dit(M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: null } }, T0)[M.SOURCE_EBAY] === null && M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: { at: T0 } } }, T0)[M.SOURCE_EBAY] === null, 'donneesEbay : pas su ⇒ null (jamais une liste vide)');
  const ec = Mo.ecarter(null, rj.liste[0], T0);
  const rE = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: pub } }, T0), regles: R, ecran: 'journee', memoire: ec, maintenant: T0 + 86400000 - 1 });
  dit(!rE.liste.some((c) => c.id === 'ebay-envoyer'), 'Ma journée : « Pas maintenant » tient tant que le fait n’a pas changé');

  // (11 déc. soir, coordination robot) UNE SEULE VOIE : l'espace eBay (`ebay`) montre SES conseils par la ligne du moteur ;
  // les règles des autres écrans s'y taisent ; Ventes ne montre aucun conseil eBay.
  const G = (await import('file://' + path.join(RACINE, 'src', 'conseils', 'regles.js'))).REGLES;
  const tousR = G.concat(R.map((r) => ({ site: 'ebay', ...r })));
  const rp = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: pub } }, T0), regles: tousR, ecran: 'ebay', maintenant: T0 + 60000 });
  dit(rp.etat !== 'conseils' && rp.pasSu.length === 0 && rp.enCours.length === 0, 'espace eBay : à envoyer et les offres ne sont PAS redits par le robot (l’accueil les montre), rien ne reste « en cours »', JSON.stringify(rp.liste.map((c) => c.id)));
  const pubT = M.aPublier({ ...dP, titres: { n: 2, ids: ['1', '2'] } }, T0);
  const rt = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: pubT } }, T0), regles: tousR, ecran: 'ebay', maintenant: T0 + 60000 });
  dit(rt.etat === 'conseils' && rt.liste.map((c) => c.id).join() === 'ebay-titres-courts' && rt.liste.every((c) => c.site === 'ebay'), 'espace eBay : la ligne du moteur dit SES autres conseils (titres courts), et seulement eux', JSON.stringify(rt.liste.map((c) => c.id)));
  const pub12 = M.aPublier({ ...dP, aExpedier: 1, tableau: { ...dP.tableau, offres: { n: 2 } } }, T0);
  const r12 = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: pub12 } }, T0), regles: tousR, ecran: 'journee', maintenant: T0 + 60000 });
  dit(r12.liste.map((c) => c.id).join() === 'ebay-envoyer,ebay-offres', 'Ma journée : 1 vente à envoyer passe AVANT 2 offres (poids, pas le nombre)', JSON.stringify(r12.liste.map((c) => c.id)));
  const rven = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY]: pub } }, T0), regles: tousR, ecran: 'ventes', maintenant: T0 + 60000 });
  dit(!rven.liste.some((c) => c.site === 'ebay'), 'Ventes : aucun conseil eBay (sa ligne reste la sienne)');
  // L'autorisation : publiée par « eBay relié » sous SA source ; son geste touche une porte de l'espace.
  const pubC = M.aPublier({ comptes: [{ pseudo: 'a', jeton: { etat: 'bientot', joursRestants: 4 } }] }, T0);
  const rc = Mo.conseiller({ donnees: M.donneesEbay({ chiffres: { [M.SOURCE_EBAY_COMPTE]: pubC } }, T0), regles: R, ecran: 'journee', maintenant: T0 + 60000 });
  dit(pubC.conseils.length === 1 && rc.liste.length === 1 && rc.liste[0].id === 'ebay-autorisation' && rc.liste[0].geste.clic === '[data-econ-ouvrir="autorisation"]', '« eBay relié » publie l’autorisation sous SA source ⇒ Ma journée la dit, le geste touche SA porte', JSON.stringify(rc.liste.map((c) => [c.id, c.geste])));
  const gros = M.conseilsEbay({ ...BASE, aExpedier: 1, enLigne: { n: 0 }, politiques: { retour: [], expedition: [], activees: false }, comptes: [{ jeton: { etat: 'expire', joursRestants: 0 } }], tableau: T({ offres: { n: 1 }, sante: { aCorriger: [1], niveau: { niveau: 'BELOW_STANDARD' } } }), titres: { n: 2 } });
  const sansPorte = gros.map((c) => M.versMoteur(c, T0)).filter((c) => c && !/data-ebe-partie-choix/.test(c.geste.clic)).filter((c) => { const id = /data-econ-ouvrir="([^"]+)"/.exec(c.geste.clic); return !id || !M.PORTES_EBAY[id[1]]; });
  dit(gros.length === 8 && !sansPorte.length, 'chaque geste sans partie de l’espace a SA porte (PORTES_EBAY)', JSON.stringify(sansPorte.map((c) => c.id)));
  if (!mut) {
    const env = fs.readFileSync(path.join(RACINE, 'src', 'ebay', 'ConseilEbay.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(!/Robot|econ-phrase|className=/.test(env) && /<div hidden/.test(env) && /tabIndex=\{-1\}/.test(env) && /PORTES_EBAY/.test(env), 'ConseilEbay : une enveloppe — publie et tient les portes, AUCUNE ligne dessinée (ni robot ni phrase)');
    const autres = ['src/ecrans/EspaceEbay.jsx', 'src/ecrans/Ebay.jsx', 'src/ebay/EspaceEbay.jsx'].filter((f) => /<Robot[\s/>]|data-econ=|LigneConseil/.test(fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\/.*$/gm, '')));
    dit(!autres.length, 'aucun écran eBay ne dessine son propre robot ni sa propre ligne de conseil', autres.join(', '));
    const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    dit(/const ECRANS_ROBOT = \[[^\]]*'ebay'\]/.test(app) && /<PlaceRobot ecran="ebay"\/>/.test(fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'EspaceEbay.jsx'), 'utf8')), 'la coque pose la ligne du moteur sur l’espace eBay, sous SON titre (PlaceRobot)');
  }

  // envoyer
  const lim = Date.parse('2026-12-12T17:00:00Z');
  const ce = un('envoyer', { ...BASE, aExpedier: 2, limite: lim });
  dit(ce && ce.phrase.cle === 'econ.envoyer.avant' && ce.phrase.v.limite === lim, 'envoyer : la date limite LUE est dite');
  dit(!un('envoyer', { ...BASE, aExpedier: 0 }), 'envoyer : 0 ⇒ rien');
  dit(!un('envoyer', { ...BASE, aExpedier: null }) && !un('envoyer', { ...BASE, aExpedier: undefined }), 'envoyer : pas su ⇒ rien (jamais un 0 deviné)');
  // offres
  const co = un('offres', { ...BASE, tableau: T({ offres: { n: 2, auMoins: true } }) });
  dit(co && co.preuve.n === 2 && co.phrase.v.plus === '+' && co.geste.ecran === 'echanges' && co.geste.cible === 'offres', 'offres : 2+ ⇒ « Répondre », ouvre les offres');
  dit(!un('offres', BASE), 'offres : 0 ⇒ rien');
  dit(!un('offres', { ...BASE, tableau: T({ offres: { ko: { raison: 'pas-su' } } }) }) && !un('offres', { ...BASE, tableau: { ok: false } }) && !un('offres', { ...BASE, tableau: undefined }) && !un('offres', { ...BASE, tableau: { ok: false, offres: { n: 2 } } }), 'offres : lecture en panne / en cours ⇒ rien');
  // autorisation
  const ca = un('autorisation', { ...BASE, comptes: [{ pseudo: 'a', jeton: { etat: 'ok', joursRestants: 300 } }, { pseudo: 'b', jeton: { etat: 'bientot', joursRestants: 5.6 } }] });
  dit(ca && ca.phrase.v.jours === 5 && ca.urgence === 'presse' && ca.geste.ecran === 'compte', 'autorisation : expire dans 5 j ⇒ « Reconnecter »', JSON.stringify(ca));
  dit(!un('autorisation', { ...BASE, comptes: [{ pseudo: 'a', jeton: { etat: 'ok', joursRestants: 300 } }] }), 'autorisation : loin ⇒ rien');
  dit(!un('autorisation', { ...BASE, comptes: [{ pseudo: 'a' }] }) && !un('autorisation', BASE), 'autorisation : jeton pas lu ⇒ rien');
  const cx = un('autorisation', { ...BASE, comptes: [{ pseudo: 'a', jeton: { etat: 'expire', joursRestants: -3 } }] });
  dit(cx && cx.phrase.cle === 'econ.autorisation.expiree', 'autorisation : expirée ⇒ « a expiré »');
  // première annonce
  dit(un('premiere-annonce', { ...BASE, enLigne: { n: 0 } }) && !un('premiere-annonce', BASE) && !un('premiere-annonce', { ...BASE, enLigne: null }), 'première annonce : 0 ⇒ « Publier » ; 12 ⇒ rien ; pas su ⇒ rien');
  // politiques
  dit(un('politiques', { ...BASE, politiques: { retour: [], expedition: [{}], activees: true } }).phrase.cle === 'econ.politiques.retour', 'politiques : retour manquant ⇒ dit');
  dit(!un('politiques', BASE) && !un('politiques', { ...BASE, politiques: null }) && !un('politiques', { ...BASE, politiques: { retour: null } }), 'politiques : posées ⇒ rien ; pas lues ⇒ rien');
  // à corriger
  dit(un('a-corriger', { ...BASE, tableau: T({ sante: { aCorriger: [1, 2, 3], niveau: {} } }) }).preuve.n === 3, 'à corriger : 3 selon eBay ⇒ dit, ouvre Santé');
  dit(!un('a-corriger', BASE) && !un('a-corriger', { ...BASE, tableau: T({ sante: { ko: {} } }) }), 'à corriger : 0 ⇒ rien ; panne ⇒ rien');
  // titres
  const lect = { items: [{ itemId: 1, title: 'Nike' }, { itemId: 2, title: 'x'.repeat(60) }, { itemId: 3 }, { itemId: 4, title: 'Asics', _compte: 'k2' }] };
  const tc = M.titresCourtsDe(lect, 'principal');
  dit(tc && tc.n === 1 && tc.ids[0] === '1', 'titres : un titre de 4 car. compté, un de 60 non, un titre PAS LU ni l’un ni l’autre, l’autre compte à part', JSON.stringify(tc));
  dit(M.titresCourtsDe(undefined) === undefined && M.titresCourtsDe(null) === null && M.titresCourtsDe({ items: [], illisibles: [{ ref: 'principal' }] }) === null, 'titres : en cours / pas su / compte illisible ⇒ pas de nombre');
  dit(un('titres-courts', { ...BASE, titres: { n: 4, ids: [] } }).preuve.ouvre === 'titres' && !un('titres-courts', BASE) && !un('titres-courts', { ...BASE, titres: null }), 'titres : 4 ⇒ « Compléter » ; 0 / pas su ⇒ rien');
  // niveau
  dit(un('niveau', { ...BASE, tableau: T({ sante: { aCorriger: [], niveau: { niveau: 'BELOW_STANDARD' } } }) }).urgence === 'entretien' && !un('niveau', BASE) && !un('niveau', { ...BASE, tableau: T({ sante: { aCorriger: [], niveau: { ko: {} } } }) }), 'niveau : sous le standard ⇒ entretien ; au-dessus / pas lu ⇒ rien');

  // L'ordre : presse avant vend avant entretien, quel que soit l'ordre des faits.
  const tous = M.conseilsEbay({ ...BASE, aExpedier: 1, tableau: T({ offres: { n: 1 }, sante: { aCorriger: [1], niveau: { niveau: 'BELOW_STANDARD' } } }), titres: { n: 2 } });
  const rangs = tous.map((c) => M.URGENCES.indexOf(c.urgence));
  dit(rangs.every((r, i) => i === 0 || rangs[i - 1] <= r) && tous[0].urgence === 'presse' && tous[tous.length - 1].urgence === 'entretien', 'ordre : presse · vend · entretien', tous.map((c) => c.id).join(','));
  // Le niveau sous le standard seul, l'envoi ensuite : l'envoi passe devant.
  const o2 = M.conseilsEbay({ ...BASE, aExpedier: 1, tableau: T({ sante: { aCorriger: [], niveau: { niveau: 'BELOW_STANDARD' } } }) });
  dit(o2[0].id === 'envoyer', 'ordre : l’argent / le délai d’abord');

  // « Tout est à jour » : seulement TOUT lu.
  const maint = Date.parse('2026-12-11T10:00:00Z');
  dit(JSON.stringify(M.conseilAMontrer(BASE, {}, maint)) === JSON.stringify({ sorte: 'bien' }), 'tout lu, rien à faire ⇒ « Rien à faire, tout est à jour »');
  dit(M.conseilAMontrer({ ...BASE, titres: undefined }, {}, maint) === null && M.conseilAMontrer({ ...BASE, tableau: { ok: false } }, {}, maint) === null && M.conseilAMontrer({}, {}, maint) === null, 'un fait pas lu ⇒ le robot se tait (jamais « tout est à jour »)');

  // « Pas maintenant » : jusqu'à ce que le fait change, et jamais le jour même.
  const d3 = { ...BASE, aExpedier: 3 };
  const c3 = M.conseilAMontrer(d3, {}, maint).conseil;
  const E = M.ecarter({}, c3, maint);
  const apres = M.conseilAMontrer(d3, E, maint);
  dit(!apres || apres.sorte !== 'conseil' || apres.conseil.id !== 'envoyer', 'écarté ⇒ plus montré');
  const lendemain = maint + 86400000;
  dit(!(M.conseilAMontrer(d3, E, lendemain) || {}).conseil, 'écarté, même fait le lendemain ⇒ toujours caché');
  const change = M.conseilAMontrer({ ...BASE, aExpedier: 5 }, E, maint);
  dit(!change || !change.conseil || change.conseil.id !== 'envoyer', 'le fait change le jour même ⇒ pas remontré le jour même');
  const change2 = M.conseilAMontrer({ ...BASE, aExpedier: 5 }, E, lendemain);
  dit(change2 && change2.conseil && change2.conseil.id === 'envoyer', 'le fait a changé, un autre jour ⇒ revient');
  const deux = M.conseilAMontrer({ ...BASE, aExpedier: 3, tableau: T({ offres: { n: 2 } }) }, E, maint);
  dit(deux && deux.conseil && deux.conseil.id === 'offres', 'écarté ⇒ le conseil suivant prend la place');

  // Les refus de Julien (§3, 11 oct.) : aucune règle n'en parle.
  const src = fs.readFileSync(SRC, 'utf8').replace(/\/\/.*$/gm, '');
  const interdits = /prixConseill|bonneAffaire|bonne-affaire|saison|fidele|evaluation|sansReponse|argentBloque|jamaisArrive|\bmessages\(/i;
  dit(!interdits.test(src), 'aucun conseil refusé le 11 oct. (prix conseillé, bonne affaire, saisonnalité, fidèles, évaluations, messages sans réponse, argent bloqué)');
  dit(!/fetch\(|\/api\/ai|anthropic|openai/i.test(src), 'aucune IA, aucune requête : des règles sur des faits lus (§2.9)');

  // Chaque phrase et chaque geste traduits en 5 langues ; « article », jamais « paire ».
  if (!mut) {
    const cles = new Set();
    for (const c of tous.concat(M.conseilsEbay({ ...BASE, enLigne: { n: 0 }, politiques: { retour: [], expedition: [], activees: false }, comptes: [{ jeton: { etat: 'expire', joursRestants: 0 } }] }))) { cles.add(c.phrase.cle); cles.add(c.geste.cle); }
    ['econ.bien', 'econ.pasMaintenant', 'econ.envoyer', 'econ.envoyer.avant', 'econ.autorisation', 'econ.politiques.retour', 'econ.politiques.expedition',
      'econ.j.envoyer', 'econ.j.envoyer.quand', 'econ.j.offres', 'econ.j.titres'].forEach((k) => cles.add(k));
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const f = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', l, 'espaceEbay.js'), 'utf8');
      const manque = [...cles].filter((k) => !f.includes('"' + k + '":'));
      dit(!manque.length, 'traduit en ' + l, manque.join(', '));
      const econ = f.split('\n').filter((x) => /"econ\./.test(x)).join('\n');
      dit(!/paire|pair\b|pares\b|paia|Paar/i.test(econ), l + ' : « article », jamais « paire »');
      // Le pluriel du contrat : { one, other }, {n} dans les DEUX formes, plus aucune clé « .un ».
      const D = (await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', l, 'espaceEbay.js'))).default;
      const plur = Object.entries(D).filter(([k, v]) => k.startsWith('econ.') && v && typeof v === 'object');
      dit(plur.length >= 9 && plur.every(([, v]) => /\{n\}/.test(v.one) && /\{n\}/.test(v.other)) && !Object.keys(D).some((k) => /^econ\..*\.un$/.test(k)), l + ' : pluriels { one, other } avec {n} dans les deux', plur.length);
    }
  }
  return { ok, ko };
}

(async () => {
  if (process.argv.includes('--mutation')) {
    let rouges = 0;
    for (const m of Object.keys(MUTATIONS)) { const r = await juger(m); console.log((r.ko ? '✅ rouge  ' : '❌ VERT   ') + m + ' (' + r.ko + ' KO)'); if (r.ko) rouges++; }
    console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rougissent`);
    process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
  }
  const r = await juger(null);
  console.log(`\n${r.ok} ✅ · ${r.ko} ❌`);
  process.exit(r.ko ? 1 : 0);
})();
