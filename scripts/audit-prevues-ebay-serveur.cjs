// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  L'HORLOGE SERVEUR DES ANNONCES eBAY « PRÉVUES » (23 déc. 2026, décision de Julien : « oui fais tout »).
//  Une annonce « Prévue » (programmation eBay payante / pas sue / au-delà de 3 semaines) part à l'heure MÊME APP FERMÉE :
//  api/_lib/ebay-prevues.js, appelé par `/api/ship-reminders?moment=ebayprevues` (pg_cron, migration 075, PAS appliquée).
//  Cet audit EXÉCUTE les vrais modules :
//   A. les règles (src/ebay/prevuesHorloge.js) : échéance d'une ligne, prochaine heure d'un geste = `gestePrevue` ;
//   B. le passage, contre une fausse base (comparer-et-échanger) et un faux eBay : prévue échue publiée UNE fois, rejouée =
//      rien ; lecture KO ⇒ rien envoyé ni écrit ; identifiant d'envoi rangé AVANT et réutilisé (muet puis repris) ; refus rangé
//      et dit une fois ; frais > 0 ⇒ rien ne part ; programmée chez eBay dite une fois après SON début, relue active ; une
//      prévue d'une app d'avant (sans annonce rangée) n'est pas touchée ; « déjà chez eBay » au premier envoi = refus ;
//   C. la route : `?moment=ebayprevues` exécutée (clé exigée, sélection pas lue ⇒ 503, rien de due ⇒ 200) ;
//   D. la migration 075 exécutée sur un PostgreSQL jetable après la 061 : une tâche, rejouable, le bon chemin, aucun secret,
//      sans la 061 ⇒ rien planifié ;
//   E. l'app : la prévue range l'annonce vérifiée et la numérotation, chaque écriture de la ligne pose `prochaine`, la carte
//      « Pas publiées » est montée dans eBay → Annonces ; la route ne prête que 3 gestes à ce chemin, portes recalculées.
//  `--prouve` : chaque mutation rougit.   Lancer : node scripts/audit-prevues-ebay-serveur.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const LIB = 'api/_lib/ebay-prevues.js', REG = 'src/ebay/prevuesHorloge.js', MIG = 'supabase/migrations/075-prevues-ebay-cron.sql';

const MUTATIONS = {
  'identifiant d’envoi pas rangé avant': [[LIB, "  let uuid = String(br.uuid || '');\n  if (!uuid) {", "  let uuid = String(br.uuid || '') || String(d.uuid());\n  if (!uuid) {"]],
  'lecture KO lue comme vide': [[LIB, "if (data === undefined) { b.echecs++; return; }", "if (data === undefined) { }"]],
  'partie mais prevu gardé': [[LIB, "const { prevu: _p, ...reste } = c;\n      return { ...reste,", "const reste = c;\n      return { ...reste,"]],
  'refus rejoué en boucle': [[REG, "return !!(objet(p) && !p.err && !(objet(d.programme) && d.programme.itemId));", "return !!(objet(p) && !(objet(d.programme) && d.programme.itemId));"]],
  'échec dit sans marque': [[LIB, "err: texteErr(code, detail), errAt: horloge(), errNotifie: horloge() } }", "err: texteErr(code, detail), errAt: horloge() } }"]],
  'en ligne dite deux fois': [[LIB, "...(prog ? {} : { notifie: t })", "...{}"]],
  'frais sans accord': [[LIB, "if (fees == null || (fees > 0.004 &&", "if (fees == null || (false &&"]],
  'programmée dite sans relecture': [[LIB, "  if (pr.demande && pr.enLigneMaintenant !== true) {\n    const q =", "  if (false) {\n    const q ="]],
  'déjà chez eBay pris pour la nôtre': [[LIB, "&& j.itemId && dejaEnvoyee)", "&& j.itemId)"]],
  'vieilles annonces dites': [[REG, "if (!Number.isFinite(t) || maintenant - t >= FENETRE_NOTIF_MS) return null;\n  return t;\n}\n// Quand dire « Pas publiée »", "if (!Number.isFinite(t)) return null;\n  return t;\n}\n// Quand dire « Pas publiée »"]],
  'échéance fausse (fenêtre eBay)': [[REG, "if (t - maintenant > MAX_MS) return t - MAX_MS;", "if (t - maintenant > MAX_MS) return t;"]],
  'sélection sans filtre d’échéance': [[LIB, "&data->>prochaine=lte.${String(Math.floor(maintenant)).padStart(13, '0')}&select=owner", "&select=owner"]],
  'moment absent de la route': [['api/ship-reminders.js', "if (moment === 'ebayprevues') {", "if (moment === 'ebayprevues-x') {"]],
  'route ouverte à un autre geste': [['api/ebay.js', "quantiteslire: (b, ctx) => handleQuantitesLire(b, ctx) });", "quantiteslire: (b, ctx) => handleQuantitesLire(b, ctx), publish: (b, ctx) => handlePublish(b, ctx) });"]],
  'porte « Bientôt » oubliée': [['api/ebay.js', "if (EBAY_FERME_CLIENT.has(action) && !plateformeOuverte({ proprietaire: proprio }, 'ebay')) return", "if (false) return"]],
  'autres tâches retirées': [[MIG, "select cron.unschedule(jobname) from cron.job where jobname = 'vrm-ebayprevues';", "select cron.unschedule(jobname) from cron.job where jobname like 'vrm-%';"]],
  'chemin de la tâche faux': [[MIG, "'/api/ship-reminders?moment=ebayprevues', 280000", "'/api/ship-reminders?moment=ebayprevue', 280000"]],
  'secret écrit dans la migration': [[MIG, "select cron.schedule('vrm-ebayprevues', '2-59/5 * * * *', $$select vrm_cron.appeler(", "-- Bearer Zq8Hk2LmP0vXa9TbC4dE7fGhJ1nR5sWy\nselect cron.schedule('vrm-ebayprevues', '2-59/5 * * * *', $$select vrm_cron.appeler("]],
  'app : annonce vérifiée pas rangée': [['src/ecrans/Ebay.jsx', "at: Date.now(), item: b.item, numerotation: versionNumerotation() } }", "at: Date.now() } }"]],
  'app : échéance pas écrite': [['src/ecrans/Ebay.jsx', "return { items, majAt: Date.now(), prochaine: prochaineEcheanceEbay(items, Date.now()) };", "return { items, majAt: Date.now() };"]],
};
if (process.argv.includes('--prouve')) { const { prouver } = require('./_mutations-audit.cjs'); prouver(__filename, R, MUTATIONS, ['supabase']); return; }

const { sansCommentaires } = require('./_mutations-audit.cjs');
let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 700)); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
const H = 3600e3, MIN = 60e3;
const T0 = Date.parse('2026-12-24T18:00:00Z');

(async () => {
  const regles = await import('file://' + path.join(R, REG)).catch((e) => ({ err: e }));
  const PE = await import('file://' + path.join(R, 'src/ebay/programmationEbay.js'));
  const P = await import('file://' + path.join(R, LIB)).catch((e) => ({ err: e }));

  // ── A. LES RÈGLES ────────────────────────────────────────────────────────────────────────────────────────────
  console.log('── A. les règles (src/ebay/prevuesHorloge.js)');
  await essaie('A', async () => {
    if (regles.err) { dit(false, 'A0 le module des règles existe', regles.err.message); return; }
    const { prochainGestePrevue, prochaineEcheanceEbay, prevueAEnvoyer, echeanceMiseEnLigne, FENETRE_NOTIF_MS } = regles;
    // La prochaine heure d'un geste concorde avec `gestePrevue` : juste avant ⇒ attendre, à l'instant ⇒ un geste.
    let concorde = true; const ecarts = [];
    for (const gratuit of [true, false, null]) for (const dt of [5 * MIN, 14 * MIN, 16 * MIN, 3 * H, 20 * 24 * H, 21 * 24 * H, 30 * 24 * H]) {
      const ms = T0 + dt, t = prochainGestePrevue({ ms, gratuit, maintenant: T0 });
      const avant = t > T0 ? PE.gestePrevue({ ms, gratuit, maintenant: t - 1000 }) : 'attendre';
      const a = PE.gestePrevue({ ms, gratuit, maintenant: Math.max(t, T0) });
      if (avant !== 'attendre' || a === 'attendre') { concorde = false; ecarts.push({ gratuit, dt, t: t - T0, avant, a }); }
    }
    dit(concorde, 'A1 la prochaine heure d’une prévue est l’instant où `gestePrevue` cesse d’attendre (gratuit, payant, pas su ; 5 min → 30 j)', ecarts);
    const item = { title: 'Air Max 90', categoryId: '15709', price: '80' };
    const items = {
      a: { prevu: { ms: T0 + 2 * H, gratuit: false, item } },
      b: { prevu: { ms: T0 + 30 * MIN, gratuit: false } },                                   // app d'avant : pas d'annonce rangée
      c: { prevu: { ms: T0 - H, gratuit: false, item, err: 'refus · x', errAt: T0 - 3 * H } }, // refus ancien : plus rien à dire
    };
    dit(prochaineEcheanceEbay(items, T0) === T0 + 2 * H - MIN, 'A2 échéance d’une ligne = la prévue la plus proche (une minute avant son heure)', prochaineEcheanceEbay(items, T0) - T0);
    dit(!prevueAEnvoyer(items.b) && !prevueAEnvoyer(items.c), 'A3 une prévue sans annonce rangée, ou refusée, n’est pas « à envoyer »');
    dit(prochaineEcheanceEbay({}, T0) === null && prochaineEcheanceEbay(null, T0) === null, 'A4 rien de prévu ⇒ échéance null');
    const vieille = { programme: { itemId: '1', demande: new Date(T0 - 5 * H).toISOString(), debut: new Date(T0 - 5 * H).toISOString(), enLigneMaintenant: false } };
    const recente = { programme: { itemId: '2', demande: new Date(T0 - 10 * MIN).toISOString(), debut: new Date(T0 - 10 * MIN).toISOString(), enLigneMaintenant: false } };
    dit(echeanceMiseEnLigne(vieille, T0) === null && echeanceMiseEnLigne(recente, T0) === T0 - 10 * MIN && FENETRE_NOTIF_MS === 2 * H, 'A5 « en ligne » : une programmée partie il y a 10 min est à dire ; il y a 5 h, plus jamais (pas de rafale)');
  });

  // ── B. LE PASSAGE, EXÉCUTÉ ───────────────────────────────────────────────────────────────────────────────────
  console.log('\n── B. le passage (api/_lib/ebay-prevues.js) contre une fausse base et un faux eBay');
  const OWNER = '11111111-2222-4333-8444-555555555555';
  const banc = (items, opts = {}) => {
    const base = { data: { items: JSON.parse(JSON.stringify(items)), rev: 1 } };
    base.data.prochaine = regles.prochaineEcheanceEbay ? regles.prochaineEcheanceEbay(base.data.items, opts.t0 || T0) : null;
    const journal = { ebay: [], push: [], ecritures: 0, lectures: 0, cheminsLus: [] };
    let horloge = opts.t0 || T0, uuidN = 0;
    const annonces = new Map();       // uuid → itemId : le faux eBay ne crée qu'une annonce par identifiant d'envoi
    const ebay = opts.ebay || (async (owner, compte, action, corps) => {
      journal.ebay.push({ action, uuid: corps.uuid, scheduleTime: corps.scheduleTime, numerotation: corps.numerotation, item: corps.item });
      if (action === 'pubverify') return { status: 200, body: { ok: true, fees: opts.frais == null ? 0 : opts.frais } };
      if (action === 'programmer') {
        if (opts.programmer) return opts.programmer(corps, annonces);
        if (!annonces.has(corps.uuid)) annonces.set(corps.uuid, String(900000000000 + annonces.size));
        return { status: 200, body: { ok: true, itemId: annonces.get(corps.uuid), sku: 'VRM-12', enLigneMaintenant: !corps.scheduleTime, debut: corps.scheduleTime || new Date(horloge).toISOString() } };
      }
      if (action === 'quantiteslire') return opts.statut === undefined ? { status: 200, body: { ok: true, statut: 'Active' } } : opts.statut;
      return { status: 400, body: { ok: false } };
    });
    const d = {
      maintenant: () => horloge,
      lire: async (chemin) => {
        journal.cheminsLus.push(chemin);
        if (opts.selectionKO) return null;
        const m = /data->>prochaine=lte\.(\d+)/.exec(chemin);
        const p = base.data.prochaine;
        const due = m ? (p != null && String(Math.floor(p)).padStart(13, '0') <= m[1]) : true;   // comparaison de TEXTE, comme PostgREST
        return due ? [{ owner: OWNER }] : [];
      },
      lireDonnee: async (id, owner) => { journal.lectures++; if (opts.lectureKO) return undefined; return id === 'ebay_brouillons' && owner === OWNER ? JSON.parse(JSON.stringify(base.data)) : null; },
      modifierDonnee: async (id, owner, fn) => {
        if (opts.lectureKO || (opts.modifKO && opts.modifKO())) return null;
        const neuf = fn(JSON.parse(JSON.stringify(base.data)));
        if (neuf === undefined) return true;
        base.data = { ...neuf, rev: (base.data.rev || 0) + 1 }; journal.ecritures++;
        return true;
      },
      ebay, pousser: async (owner, n) => { journal.push.push(n); },
      uuid: () => 'A'.repeat(31) + String(++uuidN), budgetMs: 60000,
    };
    return { base, journal, d, avancer: (ms) => { horloge += ms; }, annonces, regler: (k, v) => { opts[k] = v; } };
  };
  const ITEM = { title: 'Air Max 90 blanche', categoryId: '15709', price: '80', conditionId: '3000', photos: ['https://x/1.jpg'], numero: '12' };
  const prevue = (plus = {}) => ({ b1: { id: 'b1', titre: 'Air Max 90 blanche', numero: '12', etatBrouillon: 'prevu', prevu: { ms: T0 - 2 * MIN, gratuit: false, chemin: 'vrm', compte: 'principal', at: T0 - 5 * H, item: ITEM, numerotation: 3, ...plus } } });

  await essaie('B', async () => {
    if (P.err) { dit(false, 'B0 le passage existe', P.err.message); return; }
    // B1 — une prévue échue : publiée UNE fois, dite UNE fois.
    let k = banc(prevue());
    let r = await P.passagePrevuesEbay(k.d);
    const b1 = k.base.data.items.b1;
    const progs = k.journal.ebay.filter((x) => x.action === 'programmer');
    dit(r.fait && r.publiees === 1 && progs.length === 1 && b1.programme && b1.programme.itemId && !b1.prevu && b1.etatBrouillon === 'en-ligne', 'B1 prévue échue : vérifiée puis publiée une fois, rangée « en ligne » (prevu retiré, ItemID posé)', { r, progs: progs.length, b1 });
    dit(progs[0] && progs[0].uuid && progs[0].uuid === b1.uuid && progs[0].numerotation === 3 && progs[0].item && progs[0].item.title === ITEM.title && progs[0].scheduleTime === '', 'B1 l’envoi porte l’identifiant RANGÉ, la numérotation de la prévue et l’annonce vérifiée (publiée maintenant)', progs[0]);
    dit(k.journal.push.length === 1 && /^En ligne sur eBay · Air Max 90 blanche \(N° 12\)$/.test(k.journal.push[0].title) && k.journal.push[0].cat === 'enligne', 'B1 « En ligne sur eBay · titre (N° 12) » dit une fois (préférence « enligne »)', k.journal.push);
    const ecr = k.journal.ecritures, nEbay = k.journal.ebay.length;
    r = await P.passagePrevuesEbay(k.d); k.avancer(10 * MIN); await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.length === nEbay && k.journal.push.length === 1 && k.journal.ecritures === ecr, 'B2 rejouée (deux passages de plus) : aucun appel à eBay, aucune notification, aucune écriture', { ebay: k.journal.ebay.length - nEbay, push: k.journal.push.length, ecr: k.journal.ecritures - ecr });
    dit(k.base.data.prochaine === null, 'B2 la ligne n’est plus due (échéance null) : le passage ne la relit plus', k.base.data.prochaine);

    // B3 — lecture KO : rien envoyé, rien écrit.
    k = banc(prevue(), { lectureKO: true });
    r = await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.length === 0 && k.journal.ecritures === 0 && k.journal.push.length === 0 && k.base.data.items.b1.prevu, 'B3 lecture de la ligne KO : rien n’est envoyé à eBay, rien n’est écrit', { ebay: k.journal.ebay.length, ecr: k.journal.ecritures, r });
    dit(r.echecs >= 1, 'B3 … et le passage le compte en échec (la route répond 500 : la panne se voit, jamais « rien à faire »)', r);
    k = banc(prevue(), { selectionKO: true });
    r = await P.passagePrevuesEbay(k.d);
    dit(r.fait === false && k.journal.ebay.length === 0, 'B3 sélection pas lue ⇒ passage « pas su », rien envoyé', r);
    k = banc(prevue(), { modifKO: () => true });
    r = await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.length === 0, 'B3 l’identifiant d’envoi n’a pas pu être rangé (écriture KO) : rien n’est envoyé', k.journal.ebay.map((x) => x.action));

    // B4 — eBay muet au premier envoi : identifiant rangé, même identifiant au passage suivant, UNE annonce au total.
    let muet = true;
    k = banc(prevue(), { programmer: (corps, annonces) => {
      if (!annonces.has(corps.uuid)) annonces.set(corps.uuid, '900000000777');
      if (muet) { muet = false; return { status: 504, body: { ok: false, reason: 'incertain' } }; }
      return { status: 409, body: { ok: false, reason: 'deja-en-ligne', itemId: annonces.get(corps.uuid) } };
    } });
    await P.passagePrevuesEbay(k.d);
    const apres1 = JSON.parse(JSON.stringify(k.base.data.items.b1));
    k.avancer(5 * MIN); await P.passagePrevuesEbay(k.d);
    const envois = k.journal.ebay.filter((x) => x.action === 'programmer');
    dit(apres1.prevu && apres1.uuid && apres1.prevu.essais === 1 && !apres1.programme, 'B4 eBay muet : rien n’est dit « publié », l’identifiant reste rangé (essai noté)', apres1);
    dit(envois.length === 2 && envois[0].uuid === envois[1].uuid && k.annonces.size === 1 && k.base.data.items.b1.programme && k.base.data.items.b1.programme.itemId === '900000000777' && k.journal.push.length === 1, 'B4 repris au passage suivant avec le MÊME identifiant : une seule annonce chez eBay, rangée, dite une fois', { envois: envois.map((x) => x.uuid), annonces: k.annonces.size, push: k.journal.push.length });

    // B5 — refus d'eBay : rangé, dit UNE fois (« Pas publiée · raison · Réessayer »), jamais rejoué seul.
    k = banc(prevue(), { programmer: () => ({ status: 422, body: { ok: false, error: 'Le titre contient un mot interdit.' } }) });
    await P.passagePrevuesEbay(k.d);
    const pr5 = k.base.data.items.b1.prevu;
    dit(pr5 && /^refus · Le titre contient un mot interdit\.$/.test(pr5.err) && pr5.errNotifie && k.journal.push.length === 1 && /^Pas publiée sur eBay · Air Max 90 blanche \(N° 12\)$/.test(k.journal.push[0].title) && / · Réessayer$/.test(k.journal.push[0].body), 'B5 refus d’eBay : rangé, « Pas publiée · raison · Réessayer » dit une fois', { pr5, push: k.journal.push });
    const n5 = k.journal.ebay.length;
    k.avancer(5 * MIN); await P.passagePrevuesEbay(k.d); k.avancer(5 * MIN); await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.length === n5 && k.journal.push.length === 1, 'B5 aux passages suivants : ni nouvel envoi, ni nouvelle notification (pas de boucle)', { ebay: k.journal.ebay.length - n5, push: k.journal.push.length });

    // B6 — frais d'insertion > 0 sans SON accord : rien ne part.
    k = banc(prevue(), { frais: 0.35 });
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.every((x) => x.action !== 'programmer') && /^frais · 0,35 €$/.test(k.base.data.items.b1.prevu.err) && k.journal.push.length === 1, 'B6 frais d’eBay > 0 : rien ne part, « frais » rangé et dit une fois', k.base.data.items.b1.prevu);
    k = banc(prevue({ fraisOk: 0.35 }), { frais: 0.35 });
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.some((x) => x.action === 'programmer'), 'B6 témoin : le montant qu’il a accepté (`fraisOk`) part');

    // B7 — prévue gratuite qui entre dans la fenêtre d'eBay : envoyée PROGRAMMÉE ; dite après SON début, relue active, une fois.
    k = banc({ b1: { id: 'b1', titre: 'Dunk', numero: '7', etatBrouillon: 'prevu', prevu: { ms: T0 + 3 * H, gratuit: true, chemin: 'plus-tard', compte: 'principal', at: T0 - 30 * 24 * H, item: { ...ITEM, title: 'Dunk' }, numerotation: 3 } } });
    await P.passagePrevuesEbay(k.d);
    const pg = k.base.data.items.b1.programme;
    dit(pg && pg.demande === new Date(T0 + 3 * H).toISOString() && pg.enLigneMaintenant === false && k.journal.push.length === 0 && k.base.data.items.b1.etatBrouillon === 'programmee', 'B7 gratuite, dans la fenêtre d’eBay : envoyée programmée à SON heure, rien dit avant', pg);
    k.avancer(H); await P.passagePrevuesEbay(k.d);
    dit(k.journal.push.length === 0 && !k.journal.ebay.some((x) => x.action === 'quantiteslire'), 'B7 avant son heure : rien relu, rien dit');
    k.avancer(2 * H + 5 * MIN); await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.filter((x) => x.action === 'quantiteslire').length === 1 && k.journal.push.length === 1 && /^En ligne sur eBay · Dunk \(N° 7\)$/.test(k.journal.push[0].title), 'B7 après son heure : relue ACTIVE chez eBay, « En ligne sur eBay » dit une fois', k.journal.push);
    k.avancer(5 * MIN); await P.passagePrevuesEbay(k.d);
    dit(k.journal.push.length === 1 && k.journal.ebay.filter((x) => x.action === 'quantiteslire').length === 1, 'B7 rejouée : ni relue, ni redite');
    // Programmée annulée sur eBay : pas dite.
    const progItems = { p1: { id: 'p1', titre: 'Vans', numero: '9', etatBrouillon: 'programmee', programme: { itemId: '555', demande: new Date(T0 - 10 * MIN).toISOString(), debut: new Date(T0 - 10 * MIN).toISOString(), enLigneMaintenant: false, compte: 'principal' } } };
    k = banc(progItems, { statut: { status: 200, body: { ok: true, statut: 'Completed' } } });
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.push.length === 0 && /^pas-en-ligne/.test(String(k.base.data.items.p1.programme.notifie)), 'B7 programmée mais plus active chez eBay : rien dit (marquée, plus relue)', k.base.data.items.p1.programme);
    k = banc(progItems, { statut: { status: 503, body: { ok: false, reason: 'pas-su' } } });
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.push.length === 0 && !k.base.data.items.p1.programme.notifie, 'B7 statut pas lu : rien dit, rien marqué (redemandé ensuite)');

    // B8 — une prévue d'une app d'avant (sans annonce rangée) : pas touchée par le serveur.
    k = banc({ b1: { id: 'b1', titre: 'x', numero: '3', etatBrouillon: 'prevu', prevu: { ms: T0 - MIN, gratuit: false, compte: 'principal', at: T0 - H } } });
    k.base.data.prochaine = T0 - MIN;
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.ebay.length === 0 && k.base.data.items.b1.prevu && !k.base.data.items.b1.prevu.err && k.base.data.prochaine === null, 'B8 prévue d’une app d’avant (aucune annonce rangée) : rien envoyé, laissée à l’app, la ligne n’est plus due', { ebay: k.journal.ebay.length, prochaine: k.base.data.prochaine });

    // B9 — pas encore l'heure : la ligne n'est pas même relue.
    k = banc(prevue({ ms: T0 + 3 * H }));
    await P.passagePrevuesEbay(k.d);
    dit(k.journal.lectures === 0 && k.journal.ebay.length === 0 && /data->>prochaine=lte\.\d{13}/.test(k.journal.cheminsLus[0] || '') && !/select=data/.test(k.journal.cheminsLus[0] || ''), 'B9 pas encore l’heure : la sélection (échéance passée, projetée) ne la rend pas, la ligne n’est pas lue', k.journal.cheminsLus);

    // B10 — « déjà chez eBay » au PREMIER envoi : une autre annonce de ce N° — refus dit, jamais son ItemID.
    k = banc(prevue(), { programmer: () => ({ status: 409, body: { ok: false, reason: 'deja-en-ligne', itemId: '123456789', error: 'Le N° 12 est déjà en vente sur eBay.' } }) });
    await P.passagePrevuesEbay(k.d);
    dit(!k.base.data.items.b1.programme && /^refus · /.test(String(k.base.data.items.b1.prevu && k.base.data.items.b1.prevu.err)), 'B10 « déjà chez eBay » au premier envoi : refus dit, l’annonce d’un autre n’est pas prise pour la sienne', k.base.data.items.b1);
    // B11 — porte de l'offre fermée : refus rangé (pas une boucle).
    k = banc(prevue(), { ebay: async (o, c, action) => ({ status: 403, body: { ok: false, reason: 'bientot', error: 'Bientôt' } }) });
    await P.passagePrevuesEbay(k.d);
    dit(/^bientot/.test(String(k.base.data.items.b1.prevu.err)) && k.journal.push.length === 1, 'B11 eBay pas ouvert à ce compte : rien ne part, « Pas publiée » dit une fois', k.base.data.items.b1.prevu);
    // B12 — l'échec rangé par l'APP (onglet ouvert) est dit une fois par le serveur.
    k = banc(prevue({ err: 'manque · la catégorie', errAt: T0 - 10 * MIN }));
    await P.passagePrevuesEbay(k.d); await P.passagePrevuesEbay(k.d);
    dit(k.journal.push.length === 1 && k.journal.ebay.length === 0 && k.base.data.items.b1.prevu.errNotifie, 'B12 un échec rangé par l’app : dit une fois par le serveur, rien renvoyé', k.journal.push);
  });

  // ── C. LA ROUTE, EXÉCUTÉE ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── C. la route `?moment=ebayprevues` exécutée');
  await essaie('C', async () => {
    process.env.CRON_SECRET = 'secret-banc-prevues';
    process.env.SUPABASE_SERVICE_KEY = 'cle-service-banc';
    const lus = [], externes = [];
    let selectionKO = false;
    const rep = (b, s = 200) => ({ ok: s >= 200 && s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), headers: { get: (h) => (/content-range/i.test(h) ? '0-0/0' : null) } });
    global.fetch = async (url, opts = {}) => {
      const u = decodeURIComponent(String(url));
      if (!u.includes('/rest/v1/')) { externes.push(u); return rep({}, 404); }
      const q = u.split('/rest/v1/')[1]; lus.push(q);
      if (/^app_data\?select=owner&limit=1/.test(q)) return rep([{ owner: '11111111-2222-4333-8444-555555555555' }]);
      if (/id=eq\.ebay_brouillons/.test(q) && /prochaine=lte/.test(q)) return selectionKO ? rep({ message: 'panne' }, 500) : rep([]);
      if (String(opts.method || 'GET').toUpperCase() !== 'GET') return rep([], 201);
      return rep([]);
    };
    const route = (await import('file://' + path.join(R, 'api', 'ship-reminders.js'))).default;
    const appel = async (auth) => { const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; } };
      await route({ method: 'GET', headers: { authorization: auth }, query: { moment: 'ebayprevues' } }, res); return res; };
    let r = await appel('Bearer mauvaise');
    dit(r.code === 401, 'C1 sans la bonne clé : 401, rien lu', r.code);
    r = await appel('Bearer secret-banc-prevues');
    dit(r.code === 200 && r.corps && r.corps.moment === 'ebayprevues' && r.corps.dus === 0 && lus.some((q) => /id=eq\.ebay_brouillons&data->>prochaine=lte\.\d{13}&select=owner/.test(q)), 'C2 avec la clé : le passage des prévues (sélection des lignes dues, projetée), rien d’autre', { code: r.code, corps: r.corps });
    selectionKO = true;
    r = await appel('Bearer secret-banc-prevues');
    dit(r.code === 503 && r.corps && r.corps.ok === false, 'C3 sélection pas lue : 503 (jamais « rien à faire »)', { code: r.code, corps: r.corps });
    dit(externes.length === 0, 'C4 aucun appel hors de la fausse base (ni eBay, ni notification réelle)', externes.slice(0, 3));
  });

  // ── D. LA MIGRATION 075, EXÉCUTÉE ─────────────────────────────────────────────────────────────────────────────
  console.log('\n── D. la migration 075 sur un PostgreSQL jetable');
  await essaie('D', async () => {
    const sql = lire(MIG), sql61 = lire('supabase/migrations/061-crons-supabase.sql');
    if (!sql) { dit(false, 'D0 la migration 075 existe'); return; }
    const code = sql.replace(/--[^\n]*/g, '');
    dit(!/Bearer\s+[A-Za-z0-9]{16,}|decrypted_secret|vault\.create_secret|[A-Fa-f0-9]{40,}/.test(sql), 'D1 aucun secret écrit dans la migration (la clé reste dans le Vault, lue par vrm_cron.appeler)');
    const { demarrer } = require(path.join(__dirname, '_pg-jetable.cjs'));
    let pg; try { pg = demarrer('vrm-prevues-'); } catch (e) { dit(false, 'D0 PostgreSQL jetable démarré', e.message); return; }
    const { Q, run } = pg;
    Q(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema extensions; create schema cron;
create table cron.job (jobid serial primary key, jobname text unique, schedule text, command text);
create table cron.job_run_details (runid serial, jobid int, end_time timestamptz);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$
  insert into cron.job(jobname, schedule, command) values (n, s, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid::bigint $$;
create function cron.unschedule(n text) returns boolean language sql as $$ with d as (delete from cron.job where jobname = n returning 1) select count(*) > 0 from d $$;
create schema net; create table net.appels (id bigserial primary key, url text, headers jsonb, timeout_ms int);
create function net.http_get(url text, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds integer default 5000) returns bigint
  language sql as $$ insert into net.appels(url, headers, timeout_ms) values (url, headers, timeout_milliseconds) returning id $$;
create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text);`);
    const sans = run(sql);
    dit(!sans.ok && /061/.test(sans.err) && Q("select count(*) from cron.job where jobname = 'vrm-ebayprevues'") === '0', 'D2 sans la 061 : la migration s’arrête en le disant, rien n’est planifié', sans.err.slice(0, 200));
    const a61 = run(sql61);
    const autres = Q("select count(*) from cron.job where jobname like 'vrm-%' and jobname <> 'vrm-ebayprevues'");
    const a1 = run(sql), a2 = run(sql);
    dit(a61.ok && a1.ok && a2.ok, 'D3 après la 061 : la 075 passe, et se rejoue sans erreur', (a61.err || a1.err || a2.err || '').slice(0, 300));
    const job = Q("select count(*) || '|' || max(schedule) || '|' || max(command) from cron.job where jobname = 'vrm-ebayprevues'");
    dit(/^1\|2-59\/5 \* \* \* \*\|select vrm_cron\.appeler\('\/api\/ship-reminders\?moment=ebayprevues', 280000\)$/.test(job), 'D4 une seule tâche « vrm-ebayprevues », toutes les 5 min, le chemin du passage', job);
    dit(Q("select count(*) from cron.job where jobname like 'vrm-%' and jobname <> 'vrm-ebayprevues'") === autres, 'D5 la 075 (deux fois) ne touche aucune des tâches de la 061', autres);
    const SECRET = 'secret-de-banc-' + 'y'.repeat(24);
    Q(`insert into vault.decrypted_secrets values ('vrm_cron_secret', '${SECRET}')`);
    const ex = run(Q("select command from cron.job where jobname = 'vrm-ebayprevues'"));
    const appel = Q("select url || '|' || (headers->>'Authorization') || '|' || timeout_ms from net.appels order by id desc limit 1");
    dit(ex.ok && appel === `https://vrm.center/api/ship-reminders?moment=ebayprevues|Bearer ${SECRET}|280000` && !Q('select string_agg(command, \' \') from cron.job').includes(SECRET), 'D6 exécutée : https://vrm.center/api/ship-reminders?moment=ebayprevues, la clé du Vault lue à l’appel (jamais écrite dans la tâche)', appel);
    dit(/\bPAS APPLIQUÉE\b/.test(sql) && !/create (table|function|policy)|grant /i.test(code), 'D7 la migration le dit « PAS APPLIQUÉE », et ne crée ni table, ni fonction, ni droit');
  });

  // ── E. L'APP ET LA ROUTE eBAY ─────────────────────────────────────────────────────────────────────────────────
  console.log('\n── E. l’app (src/ecrans/Ebay.jsx) et la route eBay (api/ebay.js)');
  await essaie('E', async () => {
    const app = sansCommentaires(lire('src/ecrans/Ebay.jsx') || '');
    dit(/etatBrouillon: 'prevu', prevu: \{[^}]*item: b\.item, numerotation: versionNumerotation\(\)/.test(app), 'E1 une prévue range l’annonce VÉRIFIÉE (`item`) et la numérotation lue');
    const mod = app.slice(app.indexOf('async function modifierBrouillonsEbay'), app.indexOf('async function modifierBrouillonsEbay') + 1800);
    dit(/return \{ items, majAt: Date\.now\(\), prochaine: prochaineEcheanceEbay\(items, Date\.now\(\)\) \};/.test(mod), 'E2 chaque écriture de la ligne par l’app pose `prochaine` (la même règle que le serveur)');
    dit(/const wrap = \(kids\) => <div className="vrm-ebay-annonces"[^\n]*<PrevuesEchouees\/>/.test(app) && /function PrevuesEchouees\(\)/.test(app), 'E3 eBay → Annonces montre « Pas publiées » (Réessayer, Annuler) — la notification y mène');
    dit(/depuisPrevue: Number\(items\[brouillonId\]\.prevu\.ms\)/.test(app), 'E4 une prévue publiée par l’app est marquée (`depuisPrevue`) : sa mise en ligne est dite par le serveur');
    const eb = sansCommentaires(lire('api/ebay.js') || '');
    const m = /const ACTIONS_SERVEUR_PREVUES = Object\.freeze\(\{([^\n]*)\}\);/.exec(eb);
    const cles = m ? [...m[1].matchAll(/(\w+): \(b, ctx\)/g)].map((x) => x[1]).sort().join(',') : '';
    dit(cles === 'programmer,pubverify,quantiteslire', 'E5 la route ne prête à l’horloge que 3 gestes (vérifier, programmer, relire une annonce)', cles);
    process.env.VRM_OWNER_UID = '99999999-9999-4999-8999-999999999999';
    const route = await import('file://' + path.join(R, 'api', 'ebay.js'));
    global.fetch = async () => { throw new Error('aucun appel attendu'); };
    const r1 = await route.actionEbayServeur('11111111-2222-4333-8444-555555555555', 'principal', 'programmer', { item: {} });
    const r2 = await route.actionEbayServeur('11111111-2222-4333-8444-555555555555', 'principal', 'publish', {});
    // (24 déc., ebay-ouvert) eBay est ouvert à tous (PLATEFORMES_POUR_TOUS) : plus de « Bientôt » pour ce compte ; sans clé eBay au
    // banc, la route s'arrête AVANT tout appel (le faux fetch lève s'il est touché). Fermé (« Bientôt ») ⇒ 403 comme avant.
    const ouvertTous = /PLATEFORMES_POUR_TOUS = Object\.freeze\(\[[^\]]*'ebay'/.test(lire('api/_lib/plateformes-ouvertes.js') || '');
    dit(ouvertTous ? (r1.status === 503 && r1.body.reason === 'no-key') : (r1.status === 403 && r1.body.reason === 'bientot'), ouvertTous ? 'E6 eBay ouvert à tous : sans clé, refusé avant tout appel' : 'E6 un compte qui n’a pas eBay ouvert (« Bientôt ») : refusé avant tout appel', r1);
    dit(r2.status === 400, 'E7 un autre geste (publish) par ce chemin : refusé', r2);
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
