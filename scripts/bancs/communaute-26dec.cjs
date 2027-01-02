// ════════════════════════════════════════════════════════════════════════════
//  BANC : LA COMMUNAUTÉ DU 26 DÉC. — classement par catégorie, carte au hasard, étape d'arrivée, lien de groupe, porte-monnaie
//    npx vite --port 5317 &  puis  BANC_PORT=5317 node scripts/bancs/communaute-26dec.cjs     (serveur de développement)
//    ou, après `npm run build` :  node scripts/bancs/communaute-26dec.cjs                       (dist/)
//    CAPTURES=dossier · SCENES=carte,classement,podium,groupes,etape,reglage,argent · FORMATS=1440s,1280s,1440c,390s
//  Serveur INVENTÉ (pseudos, villes, montants, photos dessinées) ; réseau fermé ; rien n'est écrit nulle part.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fixtureCarte } = require('./_carte-fond.cjs');
let FIX = null;
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist'), CAPTURES = process.env.CAPTURES || '';
const VITE = Number(process.env.BANC_PORT) || 0;
const veut = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SCENES = veut('SCENES', 'carte,classement,podium,groupes,annuaire,etape,lien,reglage,argent'), FORMATS = veut('FORMATS', '1440s,1280s,1440c,390s');
const NOUV = [...fs.readFileSync(path.join(RACINE, 'src/nouveautes.js'), 'utf8').matchAll(/\bid: '([a-z0-9-]+)'/g)].map((m) => m[1]);   // déjà vues : l'île « Nouveau » ne couvre pas les captures
let PORT = VITE, ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 260) : '')); };
let PAGE = null, ERREURS = [];
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n').slice(0, 3).join(' ') + ' ' + ERREURS.join(' | ')); if (CAPTURES && PAGE) await PAGE.screenshot({ path: path.join(CAPTURES, 'ECHEC-' + nom.replace(/\W+/g, '-') + '.png') }).catch(() => {}); } };

const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000c6', H64 = 'ab'.repeat(32);
const pid = (n) => `c6000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const photo = (n) => `/api/compte?mode=avatar-public&pid=${pid(n)}&v=${H64}&exp=1799999999999&signature=${H64}`;
const VILLES = [['Lyon', 45.75, 4.85], ['Nantes', 47.2, -1.55], ['Paris', 48.85, 2.35], ['Bordeaux', 44.85, -0.6], ['Rennes', 48.1, -1.7], ['Marseille', 43.3, 5.35], ['Lille', 50.65, 3.05], ['Lyon', 45.75, 4.85]];
const NOMS = ['banc_moi', 'atelier.nord', 'lea_revend', 'cuir&co', 'miko_shop', 'la petite cave', 'rue42', 'sofia.r', 'drop_banc', 'vestiaire bis', 'tom_vend', 'nina'];
const PROFILS = NOMS.map((nom, i) => { const v = VILLES[i % VILLES.length]; return { pid: pid(i), pseudo: nom, ville: v[0], pays: 'FR', lat: v[1], lon: v[2], moi: i === 0, premier: i === 1, discord: null, avatar: i % 3 === 2 ? '' : photo(i) }; });
const dessin = (n) => { const g = [38, 62, 86, 110, 134, 158][n % 6]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="rgb(${g + 60},${g + 66},${g + 74})"/><circle cx="48" cy="37" r="17" fill="rgb(${g},${g + 4},${g + 10})"/><path d="M12 96c3-25 18-34 36-34s33 9 36 34z" fill="rgb(${g},${g + 4},${g + 10})"/></svg>`; };
const G1 = 'aaaaaaaa-1111-4111-8111-00000000c601';
const CODE_GROUPE = 'BCDF2345', CODE_PARRAIN = 'K7MQ4RZP';

function serveur(o) {
  const etat = { moi: o.moi !== false, inscrit: o.inscrit !== false, partage: o.partage !== false, cree: false, appels: [] };
  const profils = () => PROFILS.filter((p) => etat.moi || !p.moi);
  const valeurs = { vendu: [3120, 8450.5, 6210, 5104.2, 3920, 2980, 2511, 2210, 1804, 1320, 990, null], panier_vente: [41.5, 96.4, 81, 77.2, 64, 58, 49.9, 44, 38, 32, 29, null], depense: [1480, 4310, 3890, 2904, 2210, 1980, 1511, 1210, 904, 720, 410, 0], panier_achat: [22, 61.4, 52, 47, 38, 34, 31, 27, 19, 17, 14, null], achats: [66, 141, 122, 98, 71, 62, 54, 41, 33, 28, 19, 4], ventes: [74, 188, 161, 140, 96, 71, 60, 52, 44, 31, 18, 6] };
  // (1er janv. 2027) `o.ventes` : { pseudo: nombre } — un petit classement choisi, rangs comme `rank()` en SQL (ex æquo : 1, 1, 3).
  const peu = () => { const l = PROFILS.filter((p) => p.pseudo in o.ventes).map((p) => ({ pid: p.pid, pseudo: p.pseudo, ville: p.ville, pays: 'FR', avatar: p.avatar, moi: p.moi, valeur: o.ventes[p.pseudo], manque: 0 })).sort((a, b) => b.valeur - a.valeur); return l.map((x) => ({ ...x, rang: 1 + l.filter((y) => y.valeur > x.valeur).length })); };
  const lignes = (cle) => { if (o.ventes) return peu(); const l = profils().filter((p) => !p.moi || etat.inscrit).map((p) => ({ pid: p.pid, pseudo: p.pseudo, ville: p.ville, pays: 'FR', avatar: p.avatar, moi: p.moi, valeur: valeurs[cle][NOMS.indexOf(p.pseudo)], manque: cle === 'vendu' && p.pseudo === 'miko_shop' ? 3 : 0 }));
    l.sort((a, b) => (b.valeur ?? -1) - (a.valeur ?? -1)); let r = 0; return l.map((x) => ({ ...x, rang: x.valeur === null ? null : ++r })); };
  const G = { id: G1, nom: 'Atelier du banc', code: CODE_GROUPE, description: 'Quatre semaines pour vendre régulièrement.', visibilite: 'invitation', regles: 'Respect. Un bilan par semaine.', plafond: 5000, membres: 24, attente: 2, coachs: 1, partagent: 17, silencieux: 7, role: 'proprietaire', createur_moi: true, cree_le: '2026-12-01T00:00:00Z' };
  const repondre = (c) => {
    etat.appels.push(c || { action: '(lecture)' });
    const a = c && c.action;
    if (!a) return { ok: true, discordConnexion: true, carte: { moi: etat.moi ? PROFILS[0] : null, profils: profils(), groupes: [] } };
    if (a === 'discord-compte') return { ok: true, discord: '' };
    if (a === 'dd-lire') return { ok: true, demandes: { acces: true, plafond: 10, envoyees24h: 1, recues: [{ id: pid(901), pid: pid(7), pseudo: 'sofia.r', ville: 'Lyon' }], envoyees: [], contacts: [], bloques: [] } };
    if (a === 'ville') return { ok: true, villes: [{ nom: 'Lyon', pays: 'FR', region: 'Rhône, Auvergne-Rhône-Alpes', lat: 45.75, lon: 4.85 }, { nom: 'Lyons-la-Forêt', pays: 'FR', region: 'Eure, Normandie', lat: 49.4, lon: 1.5 }] };
    if (a === 'rejoindre') { etat.moi = true; etat.inscrit = false; etat.partage = false; return { ok: true, pid: pid(0), pseudo: c.pseudo }; }
    if (a === 'quitter') { etat.moi = false; etat.inscrit = false; etat.partage = false; return { ok: true, retire: true }; }
    if (a === 'inscrire') { if (!etat.moi) return { ok: false, erreur: 'invisible', message: 'Mets-toi sur la carte.' }; etat.inscrit = c.oui; return { ok: true, classement: c.oui }; }
    if (a === 'partage') { etat.partage = c.oui; return { ok: true, partage: c.oui }; }
    if (a === 'classement') { const l = lignes('ventes').map((x) => ({ ...x, ventes: x.valeur })); const m = l.find((x) => x.moi); return { ok: true, classement: { periode: c.periode, n: l.length, inscrit: etat.moi && etat.inscrit, visible: etat.moi, moi: m || null, lignes: l } }; }
    if (a === 'palmares') { const l = lignes(c.critere); const m = l.find((x) => x.moi); return { ok: true, palmares: { periode: c.periode, critere: c.critere, n: l.length, masques: 4, inscrit: etat.moi && etat.inscrit, visible: etat.moi, partage: etat.partage, moi: m || null, lignes: l } }; }
    if (a === 'pro-lire') return { ok: true, pro: { equipe: (o.sansGroupe || o.role === 'membre') && !etat.cree ? [] : [G], rejoints: o.role === 'membre' ? [{ id: pid(800), groupe: G1, nom: G.nom, description: G.description, createur: 'Camille', moi: 'Banc', statut: 'accepte', partage: etat.niveau || 'rien', role: 'membre', ferme: false, visibilite: 'invitation', regles: '', classement: false, analyses: false, membres: 12 }] : [], niveau: 0, analyses: false, publie: null } };
    if (a === 'pro-creer') { etat.cree = true; return { ok: true, id: G1, code: CODE_GROUPE, nom: c.nom }; }
    if (a === 'pro-apercu') return { ok: true, nom: G.nom, createur: 'Camille', membres: 24, description: G.description, regles: '', visibilite: 'invitation', statut: null, createur_moi: false };
    if (a === 'pro-demander') return { ok: true, nom: G.nom, statut: 'attente' };
    if (a === 'pro-membres') return { ok: true, total: 6, page: 0, taille: 50, compte: { accepte: 24, attente: 2, coachs: 1, partagent: 17 }, lignes: ['Inès', 'Hugo', 'Maël', 'Zoé', 'Amina', 'Paul'].map((nom, i) => ({ id: pid(700 + i), nom, statut: i < 2 ? 'attente' : 'accepte', role: i === 2 ? 'coach' : 'membre', partage: i === 5 ? 'rien' : 'chiffres', demande_le: '2026-12-20T00:00:00Z', actif_le: i < 2 ? null : '2026-12-25T00:00:00Z' })) };
    if (a === 'pro-classement') return { ok: true, classement: { membres: 24, partagent: 17, lignes: [] } };
    if (/^ann-/.test(a || '')) {
      if (o.sans081) return { ok: false, erreur: 'non-installe', message: 'Bientôt.' };
      const cles = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 11 + i, 15)); return d.toISOString().slice(0, 7); });
      const v = [120, 131, 118, 152, 170, 164, 190, 214, 207, 251, 290, 312];
      const F = { id: G1, nom: G.nom, description: G.description + '\nUn appel par semaine, un salon privé, des retours sur tes annonces.', createur: 'Camille', sorte: 'formation', annuaire: true, lien: 'https://www.exemple.test/atelier-du-banc?ref=camille', partenaire: true, photo: photo(4), banniere: '/api/compte?mode=banniere-banc', chemins: { photo: '', banniere: '' }, membres: 12,
        role: o.role === undefined ? 'proprietaire' : o.role, statut: o.role === 'membre' ? 'accepte' : etat.demande ? 'attente' : null, adhesion: pid(800), accord_tous: !!etat.tous,
        somme: o.peu ? { portee: 'tous', assez: false } : { portee: 'groupe', assez: true, comptes: 7, ventes: 2319, ca: 5120400, caches: 0, mois: cles.map((k, i) => [k, v[i], v[i] * 2200]) } };
      if (a === 'ann-liste') { const L = [F, { ...F, id: pid(601), nom: 'Vintage pas à pas', sorte: 'accompagnement', photo: '', membres: 41, createur: 'Sam', description: 'Trouver, laver, photographier, vendre : un parcours en six étapes avec un suivi individuel et des lives.' }, { ...F, id: pid(602), nom: 'Rendez-vous des revendeurs de Bretagne et des Pays de la Loire', sorte: 'accompagnement', photo: photo(3), membres: 5, createur: 'Léa', description: '' }].filter((x) => (!c.sorte || x.sorte === c.sorte) && x.nom.toLowerCase().includes(String(c.recherche || '').toLowerCase())).map(({ somme, role, lien, ...x }) => ({ ...x, a_moi: false, statut: null }));
        return { ok: true, total: L.length, page: 0, taille: 24, lignes: L }; }
      if (a === 'ann-fiche') return { ok: true, fiche: F };
      if (a === 'ann-demander') { etat.demande = true; return { ok: true, statut: 'attente', nom: G.nom }; }
      if (a === 'ann-accord') { etat.tous = c.tous; return { ok: true, tous: c.tous }; }
      return { ok: true, partenaire: true };
    }
    if (a === 'accomp-partage') { etat.niveau = c.partage; return { ok: true, partage: c.partage, niveau: 1 }; }
    if (a === 'accomp-coucou-lire') return { ok: false, erreur: 'non-installe' };
    return { ok: false, erreur: 'non-installe', message: 'Bientôt.' };
  };
  return { etat, repondre };
}
const REGLE = { pourcent: 20, remise: 10, seuilCentimes: 5000, delaiJours: 14 };
function parrainage({ dispo = 0, attente = 0, deduit = 0, verse = 0, mode = 'virement', lu = true } = {}) {
  const parMois = Array.from({ length: 12 }, (_, i) => ({ mois: i === 11 ? '2026-12' : `2026-${String(i + 1).padStart(2, '0')}`, centimes: i * 210, n: i }));
  return { ok: true, installe: true, ouvert: true, code: CODE_PARRAIN, modeTest: false, regle: REGLE, nom: 'Camille', filleul: null, suivi: { inscrits: 3, payes: 2, moisOfferts: 0, enAttente: 0 },
    filleuls: [{ rang: 1, inscritLe: '2026-10-02', etat: 'paye' }],
    gains: lu ? { installe: true, mode, abonne: true, filleuls: [], chiffres: { filleulsPayants: 2, moisCentimes: 880, totalCentimes: dispo + attente + deduit + verse, attenteCentimes: attente, crediteCentimes: deduit, aCrediterCentimes: mode === 'virement' ? 0 : dispo, verseCentimes: verse, aVerserCentimes: mode === 'virement' ? dispo : 0, seuilCentimes: 5000, virementPret: mode === 'virement' && dispo >= 5000, parMois, historique: [] },
      cagnotte: { totalCentimes: dispo + attente + deduit + verse, disponibleCentimes: dispo, attenteCentimes: attente, deduitCentimes: deduit, verseCentimes: verse }, courbe: [], prochains: null, evenements: [], versements: [] } : { installe: false } };
}

async function ouvrir(nav, f, { url = '/?tab=communaute', serv = {}, parrain = parrainage({ dispo: 3240, attente: 840, verse: 5085 }), cree = '2026-10-01T00:00:00Z', session = true, stock = {}, main = {} } = {}) {
  const W = parseInt(f, 10), sombre = !/c$/.test(f), tel = W < 600, S = serveur(serv);
  const user = { id: UID, email: 'banc@exemple.test', created_at: cree, user_metadata: {}, identities: [] };
  const sess = { access_token: 'jeton-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user };
  const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 900 }, isMobile: tel, hasTouch: tel, deviceScaleFactor: 1, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  const pg = await ctx.newPage(); const erreurs = [], ecrits = []; PAGE = pg; ERREURS = erreurs;
  pg.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 200))); pg.on('dialog', (d) => d.accept()); await pg.addInitScript(() => setInterval(() => { const b = document.querySelector('[data-confirmation] [data-confirmer-ok]'); if (b) b.click(); }, 300));   // (31 déc.) la feuille de VRM remplace la boîte du navigateur
  const at = '2026-11-01T10:00:00.000Z';
  const DONNEES = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at, vu: at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at }, vrm_parcours_nouveau: { etape: 'fin', fini: true, at }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_bilan_annee_vu: { at }, vrm_prenom: 'Camille', vrm_nouveautes_vues: { vues: Object.fromEntries(NOUV.map((n) => [n, at])) }, ...main };
  await pg.addInitScript(([s, d, sombre, stock]) => { try {
    if (sessionStorage.getItem('banc_init')) return; sessionStorage.setItem('banc_init', '1');
    if (s) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); for (const k of Object.keys(d)) localStorage.setItem(k, JSON.stringify(d[k])); }
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_aide_installation_vue', '1');
    for (const k of Object.keys(stock)) localStorage.setItem(k, stock[k]);
  } catch (_) {} }, [session ? sess : null, DONNEES, sombre, stock]);
  const J = (r, o, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/1' }, body: JSON.stringify(o) });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = decodeURIComponent(r.request().url()), m = r.request().method();
    if (/\/auth\/v1\/settings/.test(u)) return J(r, { external: { email: true, google: true }, disable_signup: false });
    if (/\/auth\/v1\/user/.test(u)) return session ? J(r, user) : J(r, {}, 401);
    if (/\/auth\/v1\//.test(u)) return session ? J(r, { ...sess, expires_in: 3600 }) : J(r, {}, 401);
    if (/\/rpc\/vrm_acces$/.test(u)) return J(r, { obligatoire: false, proprietaire: false, acces: true });
    if (/\/rest\/v1\/rpc\//.test(u)) return J(r, null);
    if (/\/vinted_accounts/.test(u)) return J(r, [{ vinted_user_id: '1', login: 'banc', owner: UID }]);
    if (/\/app_data/.test(u) && m !== 'GET' && m !== 'HEAD') { ecrits.push(r.request().postData() || ''); return J(r, m === 'PATCH' ? [{ id: 'main' }] : [], m === 'POST' ? 201 : 200); }
    if (/\/app_data/.test(u) && /id=eq\.main/.test(u)) return J(r, [{ id: 'main', owner: UID, data: DONNEES, updated_at: at }]);
    if (/^https:\/\/tiles\.openfreemap\.org\//.test(u)) {   // le fond servi par le banc (_carte-fond.cjs), jamais le réseau
      const c = new URL(u).pathname, H = { 'access-control-allow-origin': '*' };
      const st = c.match(/^\/styles\/([a-z]+)$/), t = c.match(/^\/planet\/[^/]+\/(\d+)\/(\d+)\/(\d+)\.pbf$/), g = c.match(/^\/fonts\/([^/]+)\/(\d+-\d+)\.pbf$/);
      if (!FIX) return r.abort();
      if (st) return J(r, FIX.style(st[1] === 'dark'));
      if (c === '/planet') return J(r, FIX.tilejson());
      if (t) return r.fulfill({ status: 200, contentType: 'application/x-protobuf', headers: H, body: FIX.tuile(+t[1], +t[2], +t[3]) || Buffer.alloc(0) });
      if (g) { const b = FIX.glyphe(decodeURIComponent(g[1]), g[2]); if (b) return r.fulfill({ status: 200, contentType: 'application/x-protobuf', headers: H, body: b }); }
      if (/\.json$/.test(c)) return J(r, {});
      return r.fulfill({ status: 404, headers: H, body: '' });
    }
    if (/\/rest\/v1\//.test(u)) return J(r, []);
    return r.abort();
  });
  await pg.route((u) => u.pathname.startsWith('/api/'), async (r) => {
    const u = new URL(r.request().url()); if (/_lib/.test(u.pathname)) return r.continue();
    const mode = u.searchParams.get('mode'); let c = null; try { c = r.request().postData() ? JSON.parse(r.request().postData()) : null; } catch (_) {}
    if (mode === 'avatar-public') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: dessin(Number(u.searchParams.get('pid').slice(-3))) });
    if (mode === 'banniere-banc') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="400" fill="#39434a"/><path d="M0 300L400 180 760 280 1120 120 1600 250V400H0z" fill="#52606a"/><path d="M0 360L500 270 900 340 1300 230 1600 310V400H0z" fill="#6f7f89"/></svg>' });
    if (mode === 'confidentialite') return J(r, { ok: true, uid: UID });
    if (mode === 'communaute') return J(r, S.repondre(c));
    if (mode === 'parrainage') { if (c) { S.etat.appels.push({ parrainage: c }); return J(r, { ok: true }); } return u.searchParams.has('code') ? J(r, { ok: true, ouvert: true, connu: true, nom: 'Camille' }) : parrain ? J(r, parrain) : J(r, { ok: false }, 503); }
    if (mode === 'abonnement') return J(r, { ok: true, proprietaire: false, configure: true, obligatoire: true, statut: 'active', actif: true, acces: true, lecture: true, lectureSeule: false, plan: 'pro', offre: 'pro' });
    return J(r, { ok: true });
  });
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  if (session) await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {});
  if (session && W >= 1000) await pg.waitForFunction(() => [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => /rc-hasard/.test(r.cssText) && /vrm-ordi/.test(r.cssText)); } catch (_) { return false; } }), null, { timeout: 60000 }).catch(() => console.log('  (feuille ordinateur pas chargée)'));
  return { ctx, pg, erreurs, ecrits, S, tel };
}
const vue = async (pg, nom, { entier = false } = {}) => { if (!CAPTURES) return; fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: entier }); };
const attend = (pg, s, t = 60000) => pg.waitForSelector(s, { timeout: t });
const lire = (pg, f, a) => pg.evaluate(f, a);

const SCENE = {
  async carte(nav, f) {
    for (const [cas, moi] of [['membre', true], ['visiteur', false]]) {
      const { ctx, pg, erreurs, tel } = await ouvrir(nav, f, { serv: { moi } });
      await essaie(`${f} carte ${cas}`, async () => {
        await attend(pg, '[data-cm-carte="prete"], [data-cm-liste-secours]'); await pg.waitForTimeout(1200);
        await vue(pg, `carte-${cas}-${f}`, { entier: tel });
        const e = await lire(pg, () => ({ pins: [...document.querySelectorAll('[data-cm-pin]')].reduce((s, b) => s + Number(b.getAttribute('data-cm-pin')), 0), hasard: (document.querySelector('[data-cm-hasard]') || {}).textContent || '', activer: !!document.querySelector('[data-cm-apparaitre]'), ligne: document.documentElement.scrollWidth - innerWidth }));
        dit(e.pins === (moi ? 12 : 11), `${f} ${cas} : tous les membres visibles sur la carte (${e.pins})`, e.pins);
        dit(/hasard/.test(e.hasard) && /jamais ton adresse/.test(e.hasard), `${f} ${cas} : « Point au hasard dans la ville, jamais ton adresse »`, e.hasard);
        dit(e.activer === !moi, `${f} ${cas} : « Activer ma position » seulement quand on n'y est pas`);
        dit(e.ligne <= 1, `${f} ${cas} : rien ne déborde`, e.ligne);
        dit(!erreurs.length, `${f} ${cas} : aucune erreur`, erreurs[0]);
        // Toucher un point : photo, pseudo, ville, et le geste existant.
        for (let i = 0; i < 6 && !(await pg.$('[data-cm-personnes]')); i++) { await lire(pg, () => { const b = [...document.querySelectorAll('[data-cm-pin]')].filter((x) => !x.classList.contains('moi')); const un = b.find((x) => x.getAttribute('data-cm-pin') === '1') || b[0]; if (un) un.click(); }); await pg.waitForTimeout(900); }
        await vue(pg, `point-${cas}-${f}`);
        const p = await lire(pg, () => { const d = document.querySelector('[data-cm-personnes]'); return d ? { avatar: d.querySelectorAll('.vrm-cm-avatar').length, n: d.querySelectorAll('li').length } : null; });
        dit(p && p.n >= 1 && p.avatar === p.n, `${f} ${cas} : toucher un point montre la photo, le pseudo et la ville`, JSON.stringify(p));
      });
      await ctx.close();
    }
  },
  async classement(nav, f) {
    const { ctx, pg, erreurs, tel } = await ouvrir(nav, f);
    await essaie(`${f} classement`, async () => {
      await attend(pg, '[data-cm-vue="classement"]'); await pg.click('[data-cm-vue="classement"]'); await attend(pg, '[data-cm-podium]');
      await vue(pg, `classement-ventes-${f}`, { entier: tel });
      // (31 déc., « atroce, moche ») les deux catégories sont deux onglets : les trois critères de celle qui est ouverte.
      const cats = {}; for (const c of ['vendeurs', 'acheteurs']) { await pg.click(`[data-rc-cat="${c}"]`); await pg.waitForTimeout(150); cats[c] = await lire(pg, () => [...document.querySelectorAll('[data-pm-critere]')].map((b) => b.getAttribute('data-pm-critere')).join()); }
      const choisir = async (k) => { const c = ['depense', 'achats', 'panier_achat'].includes(k) ? 'acheteurs' : 'vendeurs'; if (!(await pg.$(`[data-pm-critere="${k}"]`))) await pg.click(`[data-rc-cat="${c}"]`); await pg.click(`[data-pm-critere="${k}"]`); };
      dit(cats.vendeurs === 'vendu,ventes,panier_vente' && cats.acheteurs === 'depense,achats,panier_achat', `${f} : deux catégories, trois critères chacune`, JSON.stringify(cats));
      for (const k of ['vendu', 'panier_vente', 'depense', 'achats', 'panier_achat']) {
        await choisir(k); await attend(pg, `[data-pm="lu"][data-pm-de="${k}"]`, 15000);
        if (k === 'vendu' || k === 'depense') await vue(pg, `classement-${k}-${f}`, { entier: tel });
      }
      await choisir('vendu'); await attend(pg, '[data-pm="lu"][data-pm-de="vendu"]');
      const e = await lire(pg, () => { const r = (s) => { const x = document.querySelector(s); if (!x) return null; const b = x.getBoundingClientRect(), c = getComputedStyle(x); return { w: Math.round(b.width), h: Math.round(b.height), rayon: parseFloat(c.borderTopLeftRadius) }; };
        return { un: r('.cr-marche.m1 .vrm-cm-avatar'), deux: r('.cr-marche.m2 .vrm-cm-avatar'), pasSu: (document.querySelector('[data-pm-rang="sans"] .cr-val') || {}).textContent, auMoins: !!document.querySelector('.cr-aumoins'), masques: document.querySelector('[data-pm]').getAttribute('data-pm-masques'), moi: !!document.querySelector('[data-pm-moi]'), dit: !!document.querySelector('[data-pm-masques-dit]') }; });
      if (!tel) dit(e.un && e.un.w >= 150 && e.un.w === e.un.h && e.un.rayon <= 12 && e.un.w > 2 * e.deux.w, `${f} : la photo du premier est grande et carrée (${e.un && e.un.w} px)`, JSON.stringify(e.un));
      dit(e.pasSu === '—' && e.auMoins && e.masques === '4' && e.dit && e.moi, `${f} : « — », « au moins », membres masqués comptés, ma place`, JSON.stringify(e));
      dit(!erreurs.length, `${f} classement : aucune erreur`, erreurs[0]);
      if (!tel) dit(await lire(pg, () => { const l = [...document.querySelectorAll('[data-pm-ligne]')].filter((x) => x.offsetParent); return l.length > 0 && l[0].getAttribute('data-pm-rang') === '4'; }), `${f} : le tableau commence au 4e`);
      if (!tel) { await lire(pg, () => { const m = document.querySelector('.vrm-main'); const l = [...document.querySelectorAll('[data-pm-ligne]')].pop(); l.scrollIntoView({ block: 'end' }); if (m) m.scrollTop += 0; }); await vue(pg, `classement-bas-${f}`);
        const y = await lire(pg, () => { const b = document.querySelector('[data-pm-moi]').getBoundingClientRect(); return b.top >= -1 && b.bottom <= innerHeight + 1; }); dit(y, `${f} : ma place reste visible en bas du tableau`); }
    });
    await ctx.close();
  },
  // (1er janv. 2027, Julien : « une liste avec un podium, avec une petite médaille de numéro 1, 2, 3 ») Zéro, un, deux vendeurs, ex æquo.
  async podium(nav, f) {
    const CAS = [
      ['zéro vente', { banc_moi: 0, 'atelier.nord': 0 }, [], 0],
      ['un seul', { 'atelier.nord': 7, banc_moi: 0 }, [1], 0],
      ['deux', { 'atelier.nord': 7, banc_moi: 4 }, [1, 2], 0],
      ['ex æquo en tête', { 'atelier.nord': 7, lea_revend: 7, banc_moi: 4, miko_shop: 1 }, [1, 1, 3], 0],
      ['ex æquo à la 3e place', { 'atelier.nord': 9, lea_revend: 7, banc_moi: 4, miko_shop: 4, nina: 1 }, [1, 2, 3], 1],
    ];
    for (const [nom, ventes, rangs, enListe] of CAS) {
      const { ctx, pg, erreurs, tel } = await ouvrir(nav, f, { serv: { ventes } });
      await essaie(`${f} podium ${nom}`, async () => {
        await attend(pg, '[data-cm-vue="classement"]'); await pg.click('[data-cm-vue="classement"]'); await attend(pg, '[data-cr-critere="ventes"]'); await pg.waitForTimeout(700);
        await vue(pg, `podium-${nom.replace(/\W+/g, '-')}-${f}`, { entier: tel });
        const e = await lire(pg, () => { const R = (x) => x.getBoundingClientRect(); const m = [...document.querySelectorAll('.cr-marche')];
          return { rangs: m.map((x) => Number(x.getAttribute('data-cm-podium'))), med: m.map((x) => Number((x.querySelector('[data-cr-medaille]') || { getAttribute: () => 0 }).getAttribute('data-cr-medaille'))),
            noms: m.map((x) => (x.querySelector('[data-cr-medaille]') || { getAttribute: () => '' }).getAttribute('aria-label')), h: m.map((x) => Math.round(R(x.querySelector('.cr-socle')).height)), bas: new Set(m.map((x) => Math.round(R(x).bottom))).size,
            liste: document.querySelectorAll('.cr-ligne [data-cr-medaille]').length, lignes: document.querySelectorAll('.cr-ligne').length, couvre: m.some((x) => { const a = R(x.querySelector('[data-cr-medaille]')), b = R(x.querySelector('.cr-nom')); return a.bottom > b.top + 1; }), deborde: document.documentElement.scrollWidth - innerWidth }; });
        dit(JSON.stringify(e.rangs) === JSON.stringify(rangs) && JSON.stringify(e.med) === JSON.stringify(rangs), `${f} ${nom} : marches et médailles = les rangs ${JSON.stringify(rangs)}`, JSON.stringify(e));
        dit(e.liste === enListe && e.rangs.length + e.lignes === Object.keys(ventes).length, `${f} ${nom} : personne en double ni perdu, ${enListe} médaille(s) dans la liste`, JSON.stringify(e));
        dit(e.h.every((h, i) => i === 0 || (e.rangs[i] === e.rangs[i - 1] ? h === e.h[i - 1] : h < e.h[i - 1])) && e.bas <= 1, `${f} ${nom} : même rang, même hauteur ; le bas est commun`, JSON.stringify(e.h));
        dit(e.noms.every((x) => x && x.length > 5) && !e.couvre && e.deborde <= 1, `${f} ${nom} : chaque médaille se dit, n'écrit sur aucun nom, rien ne déborde`, JSON.stringify(e.noms));
        dit(!erreurs.length, `${f} ${nom} : aucune erreur`, erreurs[0]);
      });
      await ctx.close();
    }
  },
  async groupes(nav, f) {
    const { ctx, pg, erreurs, S, tel } = await ouvrir(nav, f, { serv: { sansGroupe: true } });
    await essaie(`${f} groupes`, async () => {
      await attend(pg, '[data-cm-portee-choix="groupes"]'); await pg.click('[data-cm-portee-choix="groupes"]'); await attend(pg, '[data-gp-creer]');
      await vue(pg, `groupes-vide-${f}`, { entier: tel });
      await pg.click('[data-gp-creer]'); await attend(pg, '[data-gp-champ="gp-nom"]'); await pg.fill('[data-gp-champ="gp-nom"]', 'Atelier du banc'); await vue(pg, `groupe-creer-${f}`);
      await pg.click('[data-gp-creer-direct]'); await attend(pg, '[data-gp-cree]');
      await pg.waitForFunction((c) => { const l = document.querySelector('[data-gp-lien]'); return l && l.textContent.includes('parrain=' + c); }, CODE_PARRAIN, { timeout: 8000 }).catch(() => {});
      await vue(pg, `groupe-cree-${f}`);
      const e = await lire(pg, () => ({ lien: document.querySelector('[data-gp-lien]').textContent, com: (document.querySelector('[data-gp-commission]') || {}).textContent || '' }));
      dit(e.lien.includes(`groupe=${CODE_GROUPE}`) && e.lien.includes(`parrain=${CODE_PARRAIN}`), `${f} : créé en un nom, le lien porte le groupe ET le parrainage`, e.lien);
      dit(/20/.test(e.com), `${f} : la commission du créateur est dite`, e.com);
      dit(S.etat.appels.some((a) => a.action === 'pro-creer'), `${f} : une seule création envoyée`);
      await pg.click('[data-gp-ouvrir]'); await attend(pg, '[data-gp-page]'); await pg.waitForTimeout(1200); await vue(pg, `groupe-page-${f}`, { entier: tel });
      await pg.click('[data-gp-inviter]'); await attend(pg, '[data-gp-feuille="inviter"]'); await vue(pg, `groupe-inviter-${f}`);
      dit(!erreurs.length, `${f} groupes : aucune erreur`, erreurs[0]);
    });
    await ctx.close();
    const m = await ouvrir(nav, f); await essaie(`${f} groupe plein`, async () => { await attend(m.pg, '[data-cm-portee-choix="groupes"]'); await m.pg.click('[data-cm-portee-choix="groupes"]'); await attend(m.pg, '[data-gp-groupe]'); await vue(m.pg, `groupes-${f}`, { entier: tel }); }); await m.ctx.close();
  },
  async annuaire(nav, f) {
    const versGroupes = async (pg) => { await attend(pg, '[data-cm-portee-choix="groupes"]'); await pg.click('[data-cm-portee-choix="groupes"]'); };
    let o = await ouvrir(nav, f, { serv: { sansGroupe: true, role: null } });
    await essaie(`${f} annuaire`, async () => { const { pg, S, tel, erreurs } = o;
      await versGroupes(pg); await attend(pg, '[data-gp-annuaire]'); await pg.click('[data-gp-annuaire]'); await attend(pg, '[data-ann-groupe]'); await vue(pg, `annuaire-${f}`, { entier: tel });
      dit((await pg.$$('[data-ann-groupe]')).length === 3, `${f} annuaire : les groupes visibles`);
      await pg.click('[data-ann-sorte="formation"]'); await pg.waitForFunction(() => document.querySelectorAll('[data-ann-groupe]').length === 1, null, { timeout: 6000 }); dit(true, `${f} annuaire : le filtre « formation » trie`);
      await pg.click('[data-ann-groupe]'); await attend(pg, '[data-ann-fiche]'); await pg.waitForTimeout(500); await vue(pg, `fiche-${f}`, { entier: tel });
      const e = await lire(pg, () => { const a = document.querySelector('[data-ann-lien] a'), s = document.querySelector('[data-ann-somme]'); return { rel: a.rel, texte: a.textContent, part: !!document.querySelector('[data-ann-partenaire]'), comptes: s.getAttribute('data-ann-comptes'), courbe: !!s.querySelector('[data-ann-courbe] path'), d: document.documentElement.scrollWidth - innerWidth }; });
      dit(['noopener', 'nofollow', 'sponsored'].every((x) => e.rel.includes(x)) && /exemple\.test/.test(e.texte) && !/ref=/.test(e.texte) && e.part, `${f} fiche : le domaine du lien, « Lien partenaire » à côté`, JSON.stringify(e));
      dit(e.comptes === '7/12' && e.courbe && e.d <= 1, `${f} fiche : « 7 membres sur 12 » et l'évolution`, JSON.stringify(e));
      await pg.click('[data-ann-demander]'); await attend(pg, '[data-ann-form]'); await vue(pg, `fiche-demande-${f}`); await pg.click('[data-ann-envoyer]'); await attend(pg, '[data-ann-statut="attente"]', 8000);
      dit(S.etat.appels.some((a) => a.action === 'ann-demander') && !S.etat.appels.some((a) => a.action === 'pro-demander'), `${f} fiche : demander sans code ⇒ en attente`); dit(!erreurs.length, `${f} annuaire : aucune erreur`, erreurs[0]); });
    await o.ctx.close();
    o = await ouvrir(nav, f, { serv: { role: 'membre' } });
    await essaie(`${f} accords`, async () => { const { pg, S, tel } = o;
      await versGroupes(pg); await attend(pg, '[data-gp-rejoint-ouvrir]'); await pg.click('[data-gp-rejoint-ouvrir]'); await attend(pg, '[data-gp-onglet="partage"]'); await pg.click('[data-gp-onglet="partage"]'); await attend(pg, '[data-ann-accord]'); await lire(pg, () => document.querySelector('[data-ann-accord]').scrollIntoView({ block: 'center' })); await vue(pg, `accords-${f}`);
      dit((await pg.getAttribute('[data-ann-accord]', 'data-ann-accord')) === 'non' && (await pg.getAttribute('[data-gp-vitrine-classement]', 'data-gp-vitrine-classement')) === 'non', `${f} accords : deux réponses séparées, éteintes au départ`);
      await pg.click('[data-ann-accord] input'); await attend(pg, '[data-ann-accord="oui"]', 8000);
      dit(S.etat.appels.some((a) => a.action === 'ann-accord' && a.tous === true) && !S.etat.appels.some((a) => a.action === 'pro-vitrine'), `${f} accords : « pour tout le monde » n'allume pas « dans mon groupe »`); });
    await o.ctx.close();
    o = await ouvrir(nav, f);
    await essaie(`${f} fiche du propriétaire`, async () => { const { pg, tel } = o;
      await versGroupes(pg); await attend(pg, '[data-gp-groupe-ouvrir]'); await pg.click('[data-gp-groupe-ouvrir]'); await attend(pg, '[data-gp-fiche-regler]'); await pg.waitForTimeout(500); await vue(pg, `groupe-fiche-${f}`, { entier: tel });
      const t = await lire(pg, () => { const h = document.querySelector('.gp-page-titre h2'), l = parseFloat(getComputedStyle(h).lineHeight); return { lignes: Math.round(h.getBoundingClientRect().height / l), d: document.documentElement.scrollWidth - innerWidth }; }); dit(t.lignes === 1 && t.d <= 1, `${f} page du groupe : son nom tient sur une ligne, rien ne déborde`, JSON.stringify(t));
      await pg.click('[data-gp-fiche-regler]'); await attend(pg, '[data-ann-regler]'); await vue(pg, `fiche-regler-${f}`);
      await pg.fill('[data-ann-lien-champ]', 'http://exemple.test'); await pg.click('[data-ann-enregistrer]'); dit(!!(await pg.$('[data-ann-regler] [role="alert"]')), `${f} fiche : un lien http est refusé et dit`); });
    await o.ctx.close();
    o = await ouvrir(nav, f, { serv: { sans081: true } });
    await essaie(`${f} sans la 081`, async () => { const { pg } = o; await versGroupes(pg); await attend(pg, '[data-gp-annuaire]'); await pg.click('[data-gp-annuaire]'); await attend(pg, '[data-ann="non-installe"]'); await vue(pg, `annuaire-sans-${f}`);
      await pg.click('[data-ann-fermer]'); await pg.click('[data-gp-groupe-ouvrir]'); await attend(pg, '[data-gp-page]'); await pg.waitForTimeout(800); dit(!(await pg.$('[data-gp-fiche-regler]')) && !(await pg.$('[data-ann-somme]')), `${f} sans la 081 : « bientôt », la page du groupe reste celle d'avant`); });
    await o.ctx.close();
  },
  async etape(nav, f) {
    const cree = '2026-12-28T00:00:00Z';
    const { ctx, pg, S, erreurs, tel } = await ouvrir(nav, f, { url: '/?tab=journee', cree, serv: { moi: false } });
    await essaie(`${f} étape`, async () => {
      await attend(pg, '[data-rc-etape]', 90000); await vue(pg, `etape-${f}`);
      const e = await lire(pg, () => ({ c: document.querySelector('[data-rc-carte]').getAttribute('data-rc-carte'), k: document.querySelector('[data-rc-classement]').getAttribute('data-rc-classement'), h: [...document.querySelectorAll('[data-rc-etape] button')].map((b) => Math.round(b.getBoundingClientRect().height)), vu: JSON.parse(localStorage.getItem('vrm_communaute_accueil') || 'null') }));
      dit(e.c === 'non' && e.k === 'non', `${f} étape : les deux choix éteints au départ`, JSON.stringify(e));
      dit(e.vu && e.vu.vu, `${f} étape : marquée vue dès l'ouverture (réglage synchronisé)`, JSON.stringify(e.vu));
      if (tel) dit(e.h.every((h) => h >= 44), `${f} étape : cibles de 44 px`, e.h.join());
      dit(!S.etat.appels.some((a) => ['rejoindre', 'inscrire', 'partage'].includes(a.action)), `${f} étape : rien envoyé avant son geste`);
      await pg.click('[data-rc-classement]'); await pg.waitForTimeout(300); await pg.fill('[data-rc-ville-q]', 'Lyon'); await attend(pg, '[data-rc-ville-choix="Lyon"]', 8000); await vue(pg, `etape-ville-${f}`);
      await pg.click('[data-rc-ville-choix="Lyon"]'); await pg.waitForTimeout(200); await vue(pg, `etape-prete-${f}`); { const c = await lire(pg, () => [...document.querySelectorAll('[data-rc-ville] input')].map((x) => { const b = x.getBoundingClientRect(); return [Math.round(b.height), Math.round(b.left), Math.round(innerWidth - b.right), parseFloat(getComputedStyle(x).paddingLeft)]; })); dit(c.length === 2 && c.every((x) => x[0] >= 44 && x[1] >= 12 && x[2] >= 12 && x[3] >= 12), `${f} étape : deux champs de 44 px, jamais collés aux bords`, JSON.stringify(c)); } await pg.click('[data-rc-valider]'); await pg.waitForSelector('[data-rc-etape]', { state: 'detached', timeout: 10000 });
      const a = S.etat.appels.map((x) => x.action + (x.oui === true ? '+' : '')).filter((x) => /rejoindre|inscrire|partage/.test(x)).join();
      dit(a === 'rejoindre,inscrire+,partage+', `${f} étape : carte, classement, partage — dans cet ordre`, a);
      await pg.reload({ waitUntil: 'domcontentloaded' }); await attend(pg, '.vrm-main'); await pg.waitForTimeout(9000);
      dit(!(await pg.$('[data-rc-etape]')), `${f} étape : jamais remontrée`);
      dit(!erreurs.length, `${f} étape : aucune erreur`, erreurs[0]);
    });
    await ctx.close();
    if (f === FORMATS[0]) { const v = await ouvrir(nav, f, { url: '/?tab=journee', cree: '2026-12-01T00:00:00Z', serv: { moi: false } }); await essaie('ancien compte', async () => { await v.pg.waitForTimeout(12000); dit(!(await v.pg.$('[data-rc-etape]')), `${f} : un compte existant ne la voit pas`); }); await v.ctx.close(); }
  },
  async lien(nav, f) {
    const url = `/?tab=communaute&groupe=${CODE_GROUPE}&parrain=${CODE_PARRAIN}`;
    const n = await ouvrir(nav, f, { url, session: false });
    await essaie(`${f} lien, nouveau`, async () => {
      await attend(n.pg, '[data-parrain-offert]', 60000); await vue(n.pg, `lien-inscription-${f}`);
      const e = await lire(n.pg, () => ({ g: localStorage.getItem('vrm_groupe_lien'), p: localStorage.getItem('vrm_parrain_code'), t: (document.querySelector('[data-parrain-groupe]') || {}).textContent || '' }));
      dit(e.p === CODE_PARRAIN && /BCDF2345/.test(e.g || ''), `${f} lien : un nouveau garde le parrainage ET le groupe`, JSON.stringify(e));
      dit(/commission/.test(e.t), `${f} lien : la commission du créateur est dite avant de s'inscrire`, e.t);
    });
    await n.ctx.close();
    const c = await ouvrir(nav, f, { url, serv: { sansGroupe: true } });
    await essaie(`${f} lien, déjà client`, async () => {
      await attend(c.pg, '[data-gp-rejoindre="' + CODE_GROUPE + '"]', 60000); await vue(c.pg, `lien-client-${f}`);
      const e = await lire(c.pg, () => ({ p: localStorage.getItem('vrm_parrain_code'), com: !!document.querySelector('[data-gp-rej-commission]') }));
      dit(!e.p && !e.com && !c.S.etat.appels.some((a) => a.parrainage && a.parrainage.action === 'rattacher'), `${f} lien : un client connecté rejoint le groupe, sans parrainage`, JSON.stringify(e));
      await c.pg.click('[data-gp-rej-demander]'); await c.pg.waitForTimeout(800);
      dit(c.S.etat.appels.some((a) => a.action === 'pro-demander') && !(await lire(c.pg, () => localStorage.getItem('vrm_groupe_lien'))), `${f} lien : sa demande part, le lien est oublié`);
    });
    await c.ctx.close();
    const a = await ouvrir(nav, f, { url: '/?tab=journee', cree: '2026-12-28T00:00:00Z', serv: { sansGroupe: true, moi: false }, stock: { vrm_groupe_lien: JSON.stringify({ code: CODE_GROUPE, parraine: true, le: new Date().toISOString() }) } });
    await essaie(`${f} lien, après l'inscription`, async () => {
      await attend(a.pg, '[data-gp-rejoindre="' + CODE_GROUPE + '"]', 90000); await vue(a.pg, `lien-apres-${f}`);
      dit(!!(await a.pg.$('[data-gp-rej-commission]')), `${f} lien : inscrit, son groupe s'ouvre seul et la commission est redite`);
    });
    await a.ctx.close();
  },
  async reglage(nav, f) {
    const { ctx, pg, S, erreurs } = await ouvrir(nav, f, { url: '/?tab=settings&reglage=communaute-visible', serv: { moi: false } });
    await essaie(`${f} réglage`, async () => {
      await attend(pg, '.vrm-main'); await pg.waitForTimeout(2500);
      if (!(await pg.$('[data-rc-reglage]'))) { await lire(pg, () => { const c = document.querySelector('[data-reglage-communaute]'); if (c) (c.closest('button') || c.querySelector('button') || c).click(); }); }
      await attend(pg, '[data-rc-reglage="lu"]', 20000); await vue(pg, `reglage-${f}`);
      dit((await pg.getAttribute('[data-rc-carte]', 'data-rc-carte')) === 'non' && (await pg.getAttribute('[data-rc-classement]', 'data-rc-classement')) === 'non', `${f} réglage : les mêmes deux interrupteurs, éteints`);
      await pg.click('[data-rc-carte]'); await pg.fill('[data-rc-ville-q]', 'Lyon'); await attend(pg, '[data-rc-ville-choix="Lyon"]', 8000); await pg.click('[data-rc-ville-choix="Lyon"]'); await vue(pg, `reglage-ville-${f}`); await pg.click('[data-rc-valider]'); await attend(pg, '[data-rc-ou]', 10000);
      dit(!S.etat.appels.some((a) => a.action === 'inscrire'), `${f} réglage : la carte seule n'inscrit pas au classement`);
      await pg.click('[data-rc-classement]'); await attend(pg, '[data-rc-classement="oui"]', 10000); await vue(pg, `reglage-oui-${f}`);
      dit(S.etat.inscrit && S.etat.partage, `${f} réglage : le classement s'allume avec le partage`);
      dit(!erreurs.length, `${f} réglage : aucune erreur`, erreurs[0]);
    });
    await ctx.close();
  },
  async argent(nav, f) {
    const cas = f === FORMATS[0] ? [['32', { dispo: 3240, attente: 840, verse: 5085 }], ['0', {}], ['4999', { dispo: 4999 }], ['50', { dispo: 5000, attente: 300 }], ['pas-su', { lu: false }]] : [['32', { dispo: 3240, attente: 840, verse: 5085 }], ['50', { dispo: 5000, attente: 300 }]];
    for (const [nom, p] of cas) {
      const { ctx, pg, erreurs, tel } = await ouvrir(nav, f, { url: '/?tab=parrainage', parrain: parrainage(p) });
      await essaie(`${f} porte-monnaie ${nom}`, async () => {
        await attend(pg, '[data-parrainage-portemonnaie]'); await pg.waitForTimeout(1200); if (process.env.TRACE) console.log(await lire(pg, () => { const o = []; let e = document.querySelector('[data-parrainage-portemonnaie]'); while (e) { const r = e.getBoundingClientRect(); o.push(`${e.tagName}.${String(e.className).slice(0, 60)} haut=${Math.round(r.top)} h=${Math.round(r.height)} defile=${e.scrollTop}`); e = e.parentElement; } return o.join('\n') + '\n' + [...document.querySelectorAll('h1')].map((h) => h.textContent + ' ' + h.getBoundingClientRect().top + ' ' + getComputedStyle(h).display).join('|'); })); await vue(pg, `portemonnaie-${nom}-${f}`, { entier: false });
        const e = await lire(pg, () => { const s = document.querySelector('[data-parrainage-portemonnaie]'); return { etat: s.getAttribute('data-parrainage-portemonnaie'), v: s.querySelector('.vrm-pr-pm-valeur').textContent.replace(/\s/g, ' '), pct: s.getAttribute('data-pct'), retirer: !!s.querySelector('[data-parrainage-retirer]'), n: document.querySelectorAll('[data-parrainage-retirer]').length, d: document.documentElement.scrollWidth - innerWidth }; });
        const att = { 32: ['en-cours', '32,40 €', '64', false], 0: ['en-cours', '0,00 €', '0', false], 4999: ['en-cours', '49,99 €', '99', false], 50: ['atteint', '50,00 €', '100', true], 'pas-su': ['pas-su', '—', '', false] }[nom];
        dit(e.etat === att[0] && e.v === att[1] && e.pct === att[2] && e.retirer === att[3] && e.n <= 1 && e.d <= 1, `${f} porte-monnaie ${nom} : ${att[1]}, ${att[2] || '—'} %`, JSON.stringify(e));
        if (!tel) dit(await lire(pg, () => { const h = document.querySelector('.vrm-tache-tete h1'), p = document.querySelector('[data-parrainage-portemonnaie]'); return !!h && h.getBoundingClientRect().bottom <= p.getBoundingClientRect().top && p.getBoundingClientRect().top >= 60; }), `${f} porte-monnaie ${nom} : le titre est au-dessus, rien sous les ronds du haut`);
        dit(!erreurs.length, `${f} porte-monnaie ${nom} : aucune erreur`, erreurs[0]);
      });
      await ctx.close();
    }
  },
};
(async () => {
  let srv = null;
  if (!VITE) {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de dist/ (npm run build, ou BANC_PORT=<port de vite>)'); process.exit(1); }
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
    await new Promise((res) => srv.listen(0, res)); PORT = srv.address().port;
  }
  if (SCENES.includes('carte')) FIX = await fixtureCarte();
  if (FIX && !FIX.pret) console.log('  (fond de carte indisponible hors ligne : la liste de secours sera montrée)');
  const nav = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const s of SCENES) for (const f of FORMATS) { console.log(`\n── ${s} · ${f}`); await SCENE[s](nav, f); }
  await nav.close(); if (srv) srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
