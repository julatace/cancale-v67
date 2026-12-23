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
    // (23 déc.) « pas su » ferme l'IA : le banc publie un plan avec IA (19,99 €) avant de juger le modèle.
    await import(pathToFileURL(path.join(racine, 'src/abonnement/porteIa.js')).href);
    (await import(pathToFileURL(path.join(racine, 'src/abonnement/etatAbonnement.js')).href)).publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active' });
    S = await imp('src/iaConseils/signauxArnaque.js');
    H = await imp('src/iaConseils/meilleuresHeures.js');
    P = await imp('src/iaConseils/meilleurePhoto.js');
    A = await imp('src/iaConseils/avisChrome.js');
    var L = await imp('src/iaConseils/litige.js');
    var G = await imp('src/iaConseils/publierGroupe.js');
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

  // ── L. LITIGE ──
  ok('L1', L.estLitige([{ t: 'Article pas conforme, je veux un remboursement', deMoi: false }]) === true, 'réclamation reçue ⇒ estLitige vrai (aucune réponse automatique)');
  ok('L2', L.estLitige([{ t: 'Never received the parcel', deMoi: false }]) && L.estLitige([{ t: 'Il pacco è arrivato danneggiato', deMoi: false }]) && L.estLitige([{ t: 'Der Artikel ist kaputt', deMoi: false }]) && L.estLitige([{ t: 'No lo he recibido', deMoi: false }]), 'cinq langues');
  ok('L3', L.estLitige({ messages: [], transaction: { status_title: 'Litige en cours' } }) && L.estLitige({ messages: [], litige: true }), 'état de transaction lu ou carte prouvée ⇒ litige');
  ok('L4', !L.estLitige([{ t: 'Je veux un remboursement', deMoi: true }]) && !L.estLitige([{ t: 'Super, merci, reçu !', deMoi: false }]), 'ses messages ou un acheteur content ⇒ pas de litige');
  const faits = { titre: 'Nike Air Max 1 taille 42', defauts: [], photos: ['https://x.test/1.jpg', 'https://x.test/2.jpg'], suivi: { numero: 'AB123456789FR', depot: '2026-12-10T10:00:00Z', livraison: '2026-12-12T10:00:00Z' } };
  const b = L.brouillonLitige(faits, { langue: 'fr', ton: 'tu' });
  ok('L5', b && /Aucun défaut/.test(b.texte) && b.texte.includes('AB123456789FR') && /10 décembre 2026/.test(b.texte) && b.preuves.length === 2, 'brouillon : aucun défaut déclaré, suivi, dates, deux photos-preuves');
  const sansDefauts = L.brouillonLitige({ titre: 'Gazelle', defauts: null }, { langue: 'fr' });
  ok('L6', sansDefauts && !/défaut/i.test(sansDefauts.texte), 'défauts pas sus ⇒ rien n’est dit (jamais « aucun défaut » inventé)');
  ok('L7', L.LANGUES_LITIGE.every((lg) => { const x = L.brouillonLitige(faits, { langue: lg }); return x && L.sortieSure(x.texte, x.permis).ok && !/rembours|refund|reembols|rimbors|erstatt/i.test(x.texte); }), 'cinq langues, aucune promesse de remboursement, filtre de sortie vert');
  ok('L8', !L.sortieSure('Je te rembourse demain.', []).ok && L.sortieSure('Je te rembourse demain.', []).raison === 'promesse', 'filtre : une promesse de remboursement est refusée');
  ok('L9', !L.sortieSure('Colis livré le 14 décembre.', ['12 décembre 2026']).ok, 'filtre : un chiffre hors des faits est refusé');
  ok('L10', L.brouillonLitige({ titre: 'Remboursé si pas content' }) === null, 'un fait qui contient une promesse ⇒ aucun brouillon (jamais un texte douteux)');
  const comp = fs.readFileSync(path.join(racine, 'src/iaConseils/IaConseils.jsx'), 'utf8');
  const blocLit = comp.slice(comp.indexOf('export function BrouillonLitige'), comp.indexOf('export function PublierGroupe'));
  ok('L11', /onClick=\{\(\) => \{ onUtiliser\(b\.texte\)/.test(blocLit) && (blocLit.match(/onUtiliser\(/g) || []).length === 1 && !/useEffect/.test(blocLit), 'le brouillon ne part que par SON toucher (aucun envoi au montage)');

  // ── G. PUBLIER UN GROUPE ──
  const arts = Array.from({ length: 20 }, (_, i) => ({ id: 'x' + i, prix: 10 + i }));
  const t0 = new Date(2026, 11, 22, 10, 0).getTime();
  const verifie = (p, parJourMax) => {
    const h = p.plan.map((x) => x.a).sort((a, b) => a - b);
    const ecarts = h.slice(1).map((x, i) => x - h[i]);
    const parJ = new Map(); for (const x of h) { const d = new Date(x); const k = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); parJ.set(k, (parJ.get(k) || 0) + 1); }
    const heureMax = Math.max(...h.map((x) => h.filter((y) => y > x - 3600000 && y <= x).length));
    return { min: Math.min(...ecarts), distincts: new Set(ecarts).size, parJour: Math.max(...parJ.values()), heureMax, futur: h[0] > t0, okJour: Math.max(...parJ.values()) <= parJourMax };
  };
  for (const mode of ['suite', 'date', 'etaler', 'meilleur']) {
    const reg = { mode, date: t0 + 86400000, etaler: { jours: 7, parJour: 4 }, joursExclus: mode === 'meilleur' ? [0] : [6] };
    const p = G.planifierGroupe({ articles: arts, reglages: reg, creneaux: r, maintenant: t0 });
    if (!p.ok) { ok('G1', false, `${mode} : plan (${p.raison})`); continue; }
    const v = verifie(p, mode === 'etaler' ? 4 : G.PLAFOND_JOUR);
    ok('G1', v.min >= 60000 && v.heureMax <= G.PLAFOND_HEURE && v.okJour && v.futur, `${mode} : plafonds tenus (écart mini ${Math.round(v.min / 1000)} s, ${v.heureMax}/h, ${v.parJour}/jour)`);
    ok('G2', v.distincts > Math.min(5, p.plan.length - 2), `${mode} : délais au hasard (${v.distincts} écarts différents)`);
    ok('G3', p.plan.every((x) => (new Date(x.a).getDay() + 6) % 7 !== reg.joursExclus[0]), `${mode} : jour exclu respecté`);
    if (mode === 'meilleur') ok('G3b', p.plan.every((x) => { const d = new Date(x.a); return d.getDay() === 0 && d.getHours() >= 18 && d.getHours() < 21; }), 'au meilleur moment : dans SON créneau (dimanche 18-21 h)');
  }
  const dim = new Date(2026, 11, 27, 10, 0).getTime();   // un dimanche
  const pd = G.planifierGroupe({ articles: arts, reglages: { mode: 'suite', joursExclus: [6] }, maintenant: dim });
  ok('G3c', pd.ok && pd.plan.every((x) => new Date(x.a).getDay() === 1), 'tout de suite, mais un dimanche exclu ⇒ dès lundi');
  const cent = Array.from({ length: 60 }, (_, i) => ({ id: i }));
  const pc = G.planifierGroupe({ articles: cent, reglages: { mode: 'suite', suite: { min: 1, max: 1 } }, maintenant: t0 });
  ok('G4', pc.ok && verifie(pc, G.PLAFOND_JOUR).heureMax <= G.PLAFOND_HEURE, 'même réglé au plus vite, jamais plus que le plafond par heure');
  ok('G5', G.planifierGroupe({ articles: arts, reglages: { mode: 'etaler', etaler: { jours: 2, parJour: 3 } }, maintenant: t0 }).raison === 'place', 'trop pour la place ⇒ refusé et dit, jamais tassé');
  ok('G6', G.planifierGroupe({ articles: arts, reglages: { mode: 'meilleur' }, creneaux: peu, maintenant: t0 }).raison === 'sans-conseil', 'au meilleur moment sans conseil ⇒ refusé et dit');
  const pn = G.planifierGroupe({ articles: arts, reglages: { mode: 'suite' }, maintenant: new Date(2026, 11, 22, 2, 30).getTime() });
  ok('G7', pn.ok && new Date(pn.plan[0].a).getHours() === 2, 'aucun blocage nocturne imposé (sans plage posée, la nuit reste permise)');
  const pp = G.planifierGroupe({ articles: arts, reglages: { mode: 'suite', plage: { debut: 18, fin: 21 } }, maintenant: t0 });
  ok('G8', pp.ok && pp.plan.every((x) => { const hh = new Date(x.a).getHours(); return hh >= 18 && hh < 21; }), 'sa plage préférée est respectée');
  ok('G9', G.ordonner(arts, 'prix')[0].id === 'x19' && G.ordonner(arts, 'prepare')[0].id === 'x0', 'ordre : les plus chères d’abord, ou comme préparé');
  const stock = { m: {}, getItem(k) { return this.m[k] || null; }, setItem(k, v) { this.m[k] = v; } };
  G.poserReglages('111', { mode: 'etaler', etaler: { jours: 5, parJour: 2 } }, stock);
  ok('G10', G.lireReglages('111', stock).mode === 'etaler' && G.lireReglages('222', stock).mode === 'suite', 'réglages gardés PAR COMPTE');
  ok('G11', G.reglagesValides({ suite: { min: 0, max: 0 }, etaler: { parJour: 999 } }).suite.min >= 1 && G.reglagesValides({ etaler: { parJour: 999 } }).etaler.parJour <= G.PLAFOND_JOUR, 'un réglage hors bornes retombe dans les gardes');
  const blocPg = comp.slice(comp.indexOf('export function PublierGroupe'));
  ok('G12', (blocPg.match(/onLancer\(/g) || []).length === 1 && /onClick=\{\(\) => \{ if \(plan\.ok && onLancer\) onLancer\(plan, R\)/.test(blocPg), 'aucune publication sans SON toucher « Lancer »');
  const srcG = fs.readFileSync(path.join(racine, 'src/iaConseils/publierGroupe.js'), 'utf8');
  ok('G13', !/\bfetch\s*\(|postMessage|dispatchEvent|chrome\./.test(srcG), 'le planificateur ne lance rien (aucun envoi)');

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
  ['src/iaConseils/litige.js', "if (PROMESSE.test(n)) return { ok: false, raison: 'promesse' };", ''],
  ['src/iaConseils/litige.js', "return messagesDe(c).some((m) => m && m.deMoi === false &&", "return messagesDe(c).some((m) => m && m.deMoi !== null &&"],
  ['src/iaConseils/litige.js', "if (!sortieSure(texte, permis).ok) return null;", ''],
  ['src/iaConseils/publierGroupe.js', 'if (dansHeure >= PLAFOND_HEURE)', 'if (dansHeure >= 999)'],
  ['src/iaConseils/publierGroupe.js', 'if (s === avant) s = s >= hi ? s - 1 : s + 1;', 's = lo;'],
  ['src/iaConseils/publierGroupe.js', "if (R.joursExclus.includes(jourDe(t))) {", "if (false) {"],
  ['src/iaConseils/publierGroupe.js', 'cap: Math.min(parJour,', 'cap: Math.min(999,'],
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
      // (23 déc.) src/ entier : iaNavigateur → iaEnLigne → publier/… (une copie partielle rendait chaque mutation « tuée » par l'import).
      for (const rel of ['src', 'api/_lib']) fs.cpSync(path.join(RACINE, rel), path.join(tmp, rel), { recursive: true });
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
