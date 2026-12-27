// LES DONNÉES DES ONGLETS REFAITS (26 déc.) — ENTIÈREMENT INVENTÉES. Elles complètent la base de démonstration (_base-demo-v4.cjs) :
// étagères remplies, favoris, e-mails, parrainage, missions, performances eBay. `poser(b)` range les lignes ; `repondre(url, corps)` rend
// la réponse d'une route du serveur (ou null). Les morceaux déjà inventés par un autre banc sont RELUS chez lui, jamais recopiés.
'use strict';
const fs = require('fs'), path = require('path');
const BANCS = path.join(__dirname, '..');
const morceau = (fichier, debut, fin, rend) => { const s = fs.readFileSync(path.join(BANCS, fichier), 'utf8'); const i = s.indexOf(debut), j = s.indexOf(fin, i); if (i < 0 || j < 0) throw new Error(fichier + ' : morceau introuvable'); return new Function('MAINTENANT', s.slice(i, j) + ';return {' + rend + '};')(Date.now()); };
let mail, parrain;
const lireMail = () => mail || (mail = morceau('emails-mail.cjs', 'const H = (min)', "const srv = http", 'E,RUB,dans,COMPTEURS,ADRESSES,TEXTE'));
const lireParrain = () => parrain || (parrain = morceau('parrainage-ecran.cjs', "const CODE = '", 'const VIDE = ', 'PARRAIN'));
const UID = '3150000000', APP = '0123456789abcdef', J = 86400000;
const iso = (t) => new Date(t).toISOString();
const PHOTO = (n) => `https://images1.vinted.net/t/fav${n}/f800/v.jpeg?s=demo`;
const TITRES = ['Asics Gel-Kayano 14 crème et argent', 'Nike P-6000 noire', 'Adidas Samba OG blanche semelle gomme', 'New Balance 550', 'Nike Dunk Low Panda', 'Salomon XT-6 Expanse', 'Vans Old Skool', 'Veste Carhartt Detroit marron délavé taille L', 'New Balance 2002R', 'Adidas Gazelle bleu ciel'];
const PSEUDOS = ['jade_m', 'lea_42', 'zoe.b', 'nina', 'tom_r', 'ana', 'max', 'le_dressing_de_margaux_35', 'karim77', 'sofia.p'];
const favoris = () => Array.from({ length: 34 }, (_, i) => ({ id: 'n' + (i + 1), itemId: String(7100000200 + ((i * 3) % 10)), pseudo: PSEUDOS[i % 10] + (i > 9 ? i : ''), titre: TITRES[(i * 3) % 10], prix: 40 + ((i * 17) % 90), photo: PHOTO((i * 3) % 10),
  envoi: i < 22 ? 'a_envoyer' : i < 31 ? 'envoye' : 'pas_envoye', cochable: i < 22, ...(i >= 31 ? { raisonEnvoi: 'conversation' } : {}), date: iso(Date.now() - (i * 3.7 + 0.4) * 3600000) }));

function poser(b) {
  const m = b.main[0].data;
  const nums = Object.values(m.vinted_annonce_numeros || {}).map((x) => String(x.numero));
  for (const [k, x] of Object.entries(m.vinted_annonce_numeros || {})) if (!x.photo) x.photo = `https://images1.vinted.net/t/${k}/f800/v.jpeg?s=demo`;
  // Trois étagères et un portant : ~150 places, quelques trous, le reste « à ranger ».
  m.vrm_meubles = [{ id: 'mA', name: 'Étagère A', cols: 8, rows: 6, type: 'etagere' }, { id: 'mB', name: 'Étagère B', cols: 8, rows: 6, type: 'etagere' }, { id: 'mC', name: 'Étagère du couloir', cols: 6, rows: 5, type: 'etagere' }, { id: 'mP', name: 'Portant', cols: 12, rows: 2, type: 'portant' }];
  const slots = {}; let k = 0; const enLigne = nums.filter((n) => Number(n) > 95), envoi = nums.filter((n) => Number(n) <= 24); const file = [...envoi, ...enLigne];
  for (const mb of m.vrm_meubles) for (let i = 0; i < mb.cols * mb.rows; i++) { if ((i * 7 + mb.cols) % 11 === 0) continue; if (file[k]) slots[file[k++]] = { m: mb.id, i }; }
  m.vrm_slots = slots;
  const t = Date.now();
  b.rows.push({ id: 'presence_' + APP, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.805.0', code: '5.805.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'vinted', id: UID, nom: 'atelier_sneakers' }], retenues: [], enCours: '', rt: 'joint', lus: {},
    favoris: { uid: UID, actif: false, fait: 0, total: 0, cours: '', pause: '', vintedJusqua: 0, verification: false, attente: '', prochain: 0, fin: '', finAt: 0, maj: t } } });
  const app = b.rows.find((r) => /^ext_appareil/.test(r.id)); if (app) { app.data.ver = '5.805.0'; app.data.code = '5.805.0'; }
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'atelier_sneakers_fr', type: 'particulier', site: 'FR' }] } }, { id: 'ebay_listings', data: { items: [{ itemId: '110000000001', title: 'Nike Air Max 90 blanche', price: '95.0', sku: 'VRM-12' }], capturedAt: t } }, { id: 'ebay_orders', data: { orders: [], capturedAt: t } }, { id: 'ebay_messages', data: { nonLus: 3, complet: true, capturedAt: t } });
  m.vrm_plateformes_affichees = { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' };
  return b;
}
const EBAY = {
  status: { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'atelier_sneakers_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] },
  sante: { ok: true, niveau: { niveau: 'ABOVE_STANDARD', prevu: 'TOP_RATED', evalueLe: iso(Date.now() - 6 * J), metriques: [
    { cle: 'DEFECTIVE_TRANSACTION_RATE', nom: 'Défauts', type: 'RATE', valeur: 0.4, seuil: 2, borne: 'max', niveau: 'TOP_RATED' }, { cle: 'SHIPPING_MISS_RATE', nom: 'Retards', type: 'RATE', valeur: 2.6, seuil: 3, borne: 'max', niveau: 'ABOVE_STANDARD' },
    { cle: 'CASES_CLOSED_WITHOUT_SELLER_RESOLUTION', nom: 'Dossiers', type: 'RATE', valeur: 0, seuil: 0.3, borne: 'max', niveau: 'TOP_RATED' }, { cle: 'TRACKING_UPLOADED_ON_TIME_AND_VALIDATED_RATE', nom: 'Suivi', type: 'RATE', valeur: 97, seuil: 95, borne: 'min', niveau: 'TOP_RATED' },
    { cle: 'MIN_TXN_COUNT', nom: 'Ventes', type: 'COUNT', valeur: 126, seuil: 100, borne: 'min', niveau: 'TOP_RATED' }, { cle: 'MIN_GMV', nom: 'Montant', type: 'AMOUNT', valeur: 7480, seuil: 1000, borne: 'min', niveau: 'TOP_RATED' }] },
    nonConforme: { note: 'AVERAGE', lignes: [] }, nonRecu: { note: 'LOW', lignes: [] }, conformite: [{ type: 'ASPECTS', n: 2 }], aCorriger: [{ itemId: '256100000001', sku: 'VRM-112', type: 'ASPECTS_ADOPTION', problemes: [{ manque: ['Couleur', 'Style'], suggestions: [], message: '' }] }, { itemId: '256100000002', sku: 'VRM-140', type: 'ASPECTS_ADOPTION', problemes: [{ manque: ['Pointure EU'], suggestions: [{ nom: 'Pointure EU', valeurs: ['42'] }], message: '' }] }] },
  litiges: { ok: true, paiement: [], cas: [], reclamations: [{ id: 'R1', etat: 'WAITING_FOR_SELLER', motif: 'ITEM_NOT_RECEIVED', orderId: '12-12345-12345', repondreAvant: iso(Date.now() + 2 * J), ouvertLe: iso(Date.now() - 2 * J), montant: { v: 74, d: 'EUR' } }] },
  evaluationsrecues: { ok: true, score: 412, pourcent: 99.3, an: { positives: 121, neutres: 1, negatives: 1 }, dernieres: ['Envoi rapide, chaussures conformes.', 'Parfait, merci !', 'Très bien emballé, je recommande.', 'Pointure un peu petite.'].map((texte, i) => ({ id: 'e' + i, texte, titre: TITRES[i], date: iso(Date.now() - (i + 1) * 4 * J), type: i === 3 ? 'Neutral' : 'Positive' })) },
};
function repondre(url, corps) {
  const u = new URL(url), q = Object.fromEntries(u.searchParams.entries()); let c = {}; try { c = JSON.parse(corps || '{}'); } catch (_) {}
  if (u.pathname === '/api/email-rattacher' && q.mode === 'adresse-unique') return { ok: true, pret: true, adresse: 'atelier-k7p2@recu-vrm.exemple', actif: true, dernier: iso(Date.now() - 180000), essai: null, code: null };
  if (u.pathname === '/api/email-rattacher' && q.mode === 'journal') { const M = lireMail();
    for (const e of M.E) if (e.resume && e.resume.t === 'suivi' && e.resume.code) e.resume.lim = iso(Date.now() + 3 * J).slice(0, 10);   // un délai de retrait à venir
    if (q.lire) { const e = M.E.find((x) => x.id === q.lire); return { ok: true, id: q.lire, email: e ? { ...e, receivedAt: e.at, pieces: [], texte: M.TEXTE[e.id] || 'Bonjour,\n\nTon article est en route.', texteCoupe: false } : null }; }
    let l = M.E.filter((e) => M.dans(e, q.boite || '')); if (q.etat === 'a-verifier') l = l.filter((e) => e.etat === 'a-verifier'); const n = Number(q.parPage || 50), p = Number(q.page || 0);
    return { ok: true, page: p, parPage: n, suite: l.length > (p + 1) * n, emails: l.slice(p * n, p * n + n), compteurs: M.COMPTEURS, adresses: M.ADRESSES, lus: 'lu', dernierAt: M.E[0].at }; }
  if (q.mode === 'favoris') return c.action === 'apercu' ? { ok: true, uid: UID, apercu: { etat: 'pret', tous: favoris(), total: 34, reglages: { version: 1 } }, serveur: Date.now() } : { ok: true, uid: UID, vue: { active: false, lot: '', prochain: 0, raison: '', jobs: favoris().filter((f) => f.envoi === 'envoye').map((f, i) => ({ notificationId: f.id, etat: 'envoye', lot: 'L1', envoyeLe: Date.now() - (i + 1) * 5400000 })) }, serveur: Date.now() };
  if (q.mode === 'parrainage') return lireParrain().PARRAIN;
  if (q.mode === 'operations') { const d = iso(Date.now() - J), ms = (id, titre, etat, categorie, h) => ({ id, titre, etat, categorie, consigne: '', attribution: '', echeance: iso(Date.now() + h * 3600000), creeLe: d, majLe: d, etapes: [], historique: [] });
    return { ok: true, donnees: { version: 1, revision: 4, missions: [ms('m1', 'Photographier les 12 vestes du lot', 'en_cours', 'photos', 5), ms('m2', 'Retirer 3 colis au relais du Port', 'attribuee', 'retrait', 26), ms('m3', 'Contrôler la livraison de cartons', 'terminee', 'controle', -3)], reservations: [], lots: [], consommables: [], veilles: [], receptions: [], dossiers: [], journal: [], commandes: [] }, equipe: [], serveur: iso(Date.now()), confirmees: [] }; }
  if (u.pathname === '/api/ebay') return EBAY[c.action || q.action] || { ok: false, reason: 'pas-su' };
  return null;
}
module.exports = { poser, repondre, favoris };
