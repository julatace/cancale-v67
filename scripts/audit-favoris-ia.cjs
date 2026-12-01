#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ÉCRIRE AVEC L'IA » : les messages aux favoris avec la clé DU VENDEUR (1er déc., ia-messages-favoris)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « un endroit où on peut connecter une clé API (Gemini, Claude, ChatGPT), comme ça les messages aux favoris se
// créent automatiquement ». CLAUDE.md §2.9 : la clé du vendeur, rangée côté serveur, jamais relue par le navigateur, jamais
// celle de Julien pour les autres.
// EXÉCUTE api/_lib/favoris-ia.js (`routeFavorisIa`) contre une base simulée (PostgREST : select, upsert, insert 409,
// PATCH filtré, DELETE) et des fournisseurs simulés (Claude, ChatGPT, Gemini) ; aucun appel réseau réel.
//   K  la clé : rangée chiffrée, JAMAIS rendue (réponses, statut) ni écrite en clair ; une clé refusée n'est pas rangée ;
//      une clé d'un autre fournisseur est refusée sans appel ; « Retirer » l'efface ;
//   J  jamais la clé de Julien : clés d'environnement posées, vendeur = propriétaire de l'installation, aucune clé rangée
//      ⇒ `pas-de-cle`, AUCUN appel sortant ; aucune requête ne porte une clé d'environnement ;
//   M  le message : ≤ 220 caractères, 2 variantes, rien d'autre que l'article envoyé (pas de pseudo), prix ou taille
//      inventés ⇒ refusés, lien ⇒ refusé, variante fautive écartée seule ;
//   P  le plafond du jour : le 3ᵉ appel d'un plafond de 2 ne part pas ; compteur illisible ⇒ rien ne part ; le compteur
//      ne garde que des nombres ;
//   E  les erreurs du fournisseur DITES (refusée, crédit, limite, modèle, indisponible, injoignable), repli sur les modèles ;
//   F  la forme de chaque fournisseur (URL, en-tête de clé, modèle par défaut) ;
//   R  les réglages : éteint ⇒ aucun appel ; abonnement coupé ⇒ 402 (retirer reste possible) ; journaux sans texte.
// `--mutation` : réaffaiblit chaque règle dans une copie et vérifie que l'audit rougit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const VENDEUR = '22222222-2222-4222-8222-222222222222';
const JULIEN = '11111111-1111-4111-8111-111111111111';
const CLE_JULIEN = 'sk-ant-CLE-DE-JULIEN-0000000000000000';
const CLE_CLAUDE = 'sk-ant-api03-du-vendeur-ABCDEFGHIJ1234wxyz';
const CLE_GPT = 'sk-proj-du-vendeur-ABCDEFGHIJKLMNOP9876';
const CLE_GEMINI = 'AIzaSyDuVendeur_ABCDEFGHIJKLMNOPQRSTUV';

function installer() {
  process.env.SUPABASE_URL = 'https://base.test';
  process.env.SUPABASE_SERVICE_KEY = 'eyJ.service.test';
  process.env.VRM_COFFRE_CLE = 'coffre-de-test';
  process.env.VRM_OWNER_UID = JULIEN;
  process.env.AI_API_KEY = CLE_JULIEN; process.env.ANTHROPIC_API_KEY = CLE_JULIEN; process.env.OPENAI_API_KEY = 'sk-CLE-DE-JULIEN-openai-000000'; process.env.GEMINI_API_KEY = 'AIzaCLE-DE-JULIEN-gemini-0000';
  delete process.env.FAVORIS_IA_PLAFOND_JOUR;
}

// ── La base simulée (app_data) et les fournisseurs simulés ──
function monde() {
  const base = new Map();   // `${owner}|${id}` → data
  const sorties = [];       // les appels aux fournisseurs
  const w = { base, sorties, panneLecture: null, fournisseur: null };
  const k = (o, i) => `${o}|${i}`;
  const rep = (status, corps) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  w.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    const m = (init.method || 'GET').toUpperCase();
    if (u.hostname === 'base.test') {
      const q = u.searchParams;
      const id = (q.get('id') || '').replace(/^eq\./, ''), owner = decodeURIComponent((q.get('owner') || '').replace(/^eq\./, ''));
      if (m === 'GET') {
        if (w.panneLecture && w.panneLecture === id) return rep(500, { e: 'panne' });
        const d = base.get(k(owner, id));
        return rep(200, d ? [{ data: JSON.parse(JSON.stringify(d)) }] : []);
      }
      if (m === 'POST') {
        const rows = JSON.parse(init.body);
        for (const r of rows) {
          if (!q.get('on_conflict') && base.has(k(r.owner, r.id))) return rep(409, { e: 'existe' });
          base.set(k(r.owner, r.id), JSON.parse(JSON.stringify(r.data)));
        }
        return rep(201, '');
      }
      if (m === 'PATCH' || m === 'DELETE') {
        const d = base.get(k(owner, id));
        let ok = !!d;
        for (const [cle, val] of q.entries()) {
          const mm = /^data->>(\w+)$/.exec(cle); if (!mm || !d) continue;
          const v = d[mm[1]];
          if (val === 'is.null') ok = ok && v == null;
          else if (val.startsWith('eq.')) ok = ok && v != null && String(v) === decodeURIComponent(val.slice(3));
        }
        if (!ok) return rep(200, []);
        if (m === 'DELETE') { base.delete(k(owner, id)); return rep(200, [{ id }]); }
        base.set(k(owner, id), JSON.parse(init.body).data);
        return rep(200, [{ id }]);
      }
    }
    // Un fournisseur.
    const enTetes = Object.fromEntries(Object.entries(init.headers || {}).map(([a, b]) => [a.toLowerCase(), String(b)]));
    sorties.push({ url: String(url), hote: u.hostname, enTetes, corps: init.body ? JSON.parse(init.body) : null });
    const f = w.fournisseur || { status: 200, texte: '{"principal":"Bonjour","variante1":"Salut","variante2":"Hello"}' };
    if (f.jette) throw new TypeError('fetch failed');
    if (f.status !== 200) return rep(f.status, f.corps || { error: { message: 'erreur' } });
    if (/anthropic/.test(u.hostname)) return rep(200, { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: f.refus ? 'refusal' : 'end_turn', content: [{ type: 'text', text: f.texte }] });
    if (/openai/.test(u.hostname)) return rep(200, { choices: [{ message: { role: 'assistant', content: f.texte } }] });
    return rep(200, { candidates: [{ content: { parts: [{ text: f.texte }] }, finishReason: 'STOP' }] });
  };
  return w;
}
const res = () => { const r = { code: 0, corps: null, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; } }; return r; };

async function juger(racine, bavard = true) {
  let ok = 0, ko = 0;
  const dit = (c, nom, detail) => { if (c) { ok++; if (bavard) console.log('  ✓ ' + nom); } else { ko++; if (bavard) console.log('  ✗ ' + nom + (detail !== undefined ? '\n     ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : '')); } };
  installer();
  const w = monde();
  const fetchAvant = globalThis.fetch;
  globalThis.fetch = w.fetch;
  const journaux = [];
  const logAvant = console.log, warnAvant = console.warn;
  console.log = (...a) => { journaux.push(a.join(' ')); if (bavard && !String(a[0]).startsWith('[favoris-ia]')) logAvant(...a); };
  console.warn = (...a) => journaux.push(a.join(' '));
  let L;
  try { L = await import(pathToFileURL(path.join(racine, 'api/_lib/favoris-ia.js')).href + '?t=' + Math.random()); }
  catch (e) { console.log = logAvant; console.warn = warnAvant; globalThis.fetch = fetchAvant; dit(false, 'api/_lib/favoris-ia.js se charge', e.message); return { ok, ko }; }
  const appel = async (owner, methode, corps, opts = {}) => { const r = res(); await L.routeFavorisIa({ method: methode }, r, { vendeur: { id: owner }, corps, acces: opts.acces === undefined ? true : opts.acces, cloisonnee: true }); return r; };
  const ARTICLE = { article: { titre: 'Nike Air Max 90', taille: '42', prix: 60 }, offrePct: 10, langue: 'fr', acheteur: 'jeanne_du_75', pseudo: 'jeanne_du_75' };
  const sansCle = (o, cle) => !JSON.stringify(o || {}).includes(cle) && !JSON.stringify(o || {}).includes(cle.slice(0, -4));
  try {
    // ── J : jamais la clé de Julien ──
    w.sorties.length = 0;
    for (const qui of [VENDEUR, JULIEN]) {
      const r = await appel(qui, 'POST', { action: 'generer', ...ARTICLE });
      dit(r.code === 200 && r.corps.ok === false && r.corps.raison === 'pas-de-cle' && r.corps.repli === 'modeles', `J sans clé rangée (${qui === JULIEN ? 'propriétaire de l\'installation' : 'vendeur'}) ⇒ « pas de clé », les modèles`, r.corps);
    }
    dit(w.sorties.length === 0, 'J sans clé : AUCUN appel à un fournisseur (clés d\'environnement posées)', w.sorties.map((s) => s.hote));
    const g0 = await appel(VENDEUR, 'GET');
    dit(g0.code === 200 && g0.corps.etat === 'aucune' && g0.corps.actif === false, 'K statut sans clé : « aucune », écriture éteinte par défaut', g0.corps);

    // ── K : poser, ne jamais rendre ──
    w.sorties.length = 0; w.fournisseur = { status: 200, texte: 'OK' };
    const p = await appel(VENDEUR, 'POST', { action: 'poser', fournisseur: 'claude', cle: CLE_CLAUDE });
    dit(p.code === 200 && p.corps.etat === 'posee' && p.corps.fin === CLE_CLAUDE.slice(-4) && p.corps.fournisseur === 'claude' && p.corps.verif === 'ok', 'K clé posée : « posée », ses 4 derniers caractères, essai ok', p.corps);
    dit(sansCle(p.corps, CLE_CLAUDE) && !('chiffre' in p.corps) && !('rev' in p.corps), 'K la réponse ne contient ni la clé, ni le chiffré, ni le rev', Object.keys(p.corps));
    const ligne = w.base.get(`${VENDEUR}|favoris_ia_cle`);
    dit(ligne && sansCle(ligne, CLE_CLAUDE) && /^v1\./.test(ligne.chiffre || ''), 'K la base ne garde qu\'un chiffré (aucune clé en clair)', ligne);
    dit(w.sorties.length === 1 && w.sorties[0].enTetes['x-api-key'] === CLE_CLAUDE, 'K l\'essai part avec SA clé', w.sorties.map((s) => s.enTetes));
    dit(p.corps.actif === true, 'R une clé qui marche allume l\'écriture', p.corps.actif);
    const g1 = await appel(VENDEUR, 'GET');
    dit(g1.code === 200 && g1.corps.etat === 'posee' && sansCle(g1.corps, CLE_CLAUDE) && !JSON.stringify(g1.corps).includes(ligne.chiffre), 'K le statut ne rend jamais la clé ni le chiffré', g1.corps);

    w.sorties.length = 0; w.fournisseur = { status: 401, corps: { error: { type: 'authentication_error' } } };
    const autreV = '33333333-3333-4333-8333-333333333333';
    const pr = await appel(autreV, 'POST', { action: 'poser', fournisseur: 'claude', cle: 'sk-ant-api03-fausse-cle-0000000000000' });
    dit(pr.code === 400 && pr.corps.erreur === 'refusee' && !w.base.has(`${autreV}|favoris_ia_cle`), 'K une clé refusée par le fournisseur n\'est PAS rangée', pr.corps);
    w.sorties.length = 0;
    const pa = await appel(autreV, 'POST', { action: 'poser', fournisseur: 'chatgpt', cle: CLE_CLAUDE });
    dit(pa.code === 400 && pa.corps.erreur === 'autre-fournisseur' && w.sorties.length === 0, 'K une clé Claude choisie en ChatGPT : refusée, sans appel', pa.corps);

    // ── M : le message ──
    w.sorties.length = 0;
    w.fournisseur = { status: 200, texte: JSON.stringify({ principal: 'Bonjour ! Tes Nike Air Max 90 en 42 te plaisent ? Je te les laisse à -10 % aujourd’hui.', variante1: 'Coucou, les Air Max 90 taille 42 sont encore là : -10 % pour toi.', variante2: 'Salut ! Je te fais 10 % sur les Nike Air Max 90 (42), elles sont à 60 €.' }) };
    const m1 = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    dit(m1.code === 200 && m1.corps.ok === true && m1.corps.source === 'ia' && typeof m1.corps.message === 'string' && m1.corps.variantes.length === 2, 'M un message et 2 variantes', m1.corps);
    dit([m1.corps.message, ...(m1.corps.variantes || [])].every((t) => t.length <= 220), 'M chaque message ≤ 220 caractères', '');
    const envoye = JSON.stringify(w.sorties[0] && w.sorties[0].corps);
    dit(!/jeanne/.test(envoye) && /Nike Air Max 90/.test(envoye) && /42/.test(envoye) && /60 EUR/.test(envoye) && /10 %/.test(envoye), 'M le fournisseur ne reçoit que l\'article (titre, taille, prix, offre), jamais le pseudo', envoye.slice(0, 300));
    dit(sansCle(m1.corps, CLE_CLAUDE), 'K la réponse du message ne contient pas la clé', '');
    const mauvais = [
      ['prix inventé', { principal: 'Je te la fais à 55 € si tu veux.', variante1: 'a', variante2: 'b' }],
      ['taille inventée', { principal: 'Elle existe aussi en 43, dis-moi !', variante1: 'a', variante2: 'b' }],
      ['remise inventée', { principal: 'Je te fais -20 % aujourd’hui.', variante1: 'a', variante2: 'b' }],
      ['trop long', { principal: 'Bonjour '.repeat(40), variante1: 'a', variante2: 'b' }],
      ['lien', { principal: 'Regarde https://exemple.test/x', variante1: 'a', variante2: 'b' }],
      ['e-mail', { principal: 'Écris-moi à moi@exemple.fr', variante1: 'a', variante2: 'b' }],
      ['trou', { principal: 'Salut {pseudo} !', variante1: 'a', variante2: 'b' }],
      ['pas du JSON', 'Bonjour, ça te dit ?'],
    ];
    for (const [nom, o] of mauvais) {
      w.fournisseur = { status: 200, texte: typeof o === 'string' ? o : JSON.stringify(o) };
      const r = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
      dit(r.code === 200 && r.corps.ok === false && r.corps.raison === 'sortie-refusee' && r.corps.repli === 'modeles', `M refusé, les modèles partent : ${nom}`, r.corps);
    }
    w.fournisseur = { status: 200, texte: JSON.stringify({ principal: 'Bonjour, les Air Max 90 en 42 sont toujours dispo !', variante1: 'Je te la laisse à 45 €.', variante2: 'Salut, elles t’attendent.' }) };
    const mv = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    dit(mv.corps.ok === true && mv.corps.variantes.length === 1 && !mv.corps.variantes.some((t) => /45/.test(t)), 'M une variante au prix inventé est écartée seule', mv.corps);
    const sansPrix = await appel(VENDEUR, 'POST', { action: 'generer', article: { titre: 'Veste en jean' } });
    dit(sansPrix.code === 200 && sansPrix.corps.ok === false && sansPrix.corps.raison === 'sortie-refusee', 'M article sans prix ni taille : « 42 » et « 90 » ne sont plus permis', sansPrix.corps);
    const vide = await appel(VENDEUR, 'POST', { action: 'generer', article: { titre: '  ' } });
    dit(vide.code === 400, 'M sans titre : 400, rien ne part', vide.corps);

    // ── E : erreurs du fournisseur ──
    const erreurs = [
      ['clé refusée', { status: 401 }, 'refusee'], ['plus de crédit', { status: 400, corps: { error: { message: 'Your credit balance is too low' } } }, 'credit'],
      ['limite', { status: 429 }, 'limite'], ['modèle', { status: 404 }, 'modele'], ['panne', { status: 529 }, 'indisponible'],
      ['injoignable', { jette: true }, 'injoignable'], ['refus de sécurité', { status: 200, refus: true, texte: '' }, 'refus'],
    ];
    for (const [nom, f, attendu] of erreurs) {
      w.fournisseur = f;
      const r = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
      dit(r.code === 200 && r.corps.ok === false && r.corps.raison === 'fournisseur' && r.corps.detail === attendu && r.corps.repli === 'modeles' && /Claude/.test(r.corps.message), `E ${nom} ⇒ « ${attendu} », dit, les modèles`, r.corps);
    }
    w.fournisseur = { status: 401 };
    const t1 = await appel(VENDEUR, 'POST', { action: 'tester' });
    dit(t1.code === 200 && t1.corps.essai === 'refusee' && t1.corps.verif === 'refusee', 'E « Tester » dit « refusée » et le note', t1.corps);

    // ── P : le plafond du jour ──
    await appel(VENDEUR, 'POST', { action: 'reglages', plafond: 2 });
    w.base.delete(`${VENDEUR}|favoris_ia_usage`);
    w.sorties.length = 0; w.fournisseur = { status: 200, texte: JSON.stringify({ principal: 'Bonjour, toujours partante ?', variante1: 'Salut !', variante2: 'Coucou.' }) };
    const pl = [];
    for (let i = 0; i < 3; i++) pl.push(await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE }));
    dit(pl[0].corps.ok && pl[1].corps.ok && pl[2].corps.raison === 'plafond' && w.sorties.length === 2, 'P plafond de 2 : le 3ᵉ ne part pas (2 appels sortis)', pl.map((r) => r.corps.raison || 'ok').join(',') + ' sorties=' + w.sorties.length);
    const u = w.base.get(`${VENDEUR}|favoris_ia_usage`);
    dit(u && Object.keys(u).every((x) => ['v', 'jour', 'n'].includes(x)) && u.n === 2, 'P le compteur ne garde que des nombres (jour, n)', u);
    const borne = await appel(VENDEUR, 'POST', { action: 'reglages', plafond: 99999 });
    dit(borne.corps.plafond === borne.corps.plafondMax && borne.corps.plafondMax === 200, 'P le plafond du vendeur est borné par celui de l\'installation', borne.corps);
    w.panneLecture = 'favoris_ia_usage'; w.sorties.length = 0;
    const pk = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    dit(pk.code === 503 && w.sorties.length === 0, 'P compteur illisible ⇒ 503, rien ne part', pk.corps);
    w.panneLecture = null;

    // ── R : réglages ──
    w.base.delete(`${VENDEUR}|favoris_ia_usage`);
    await appel(VENDEUR, 'POST', { action: 'reglages', actif: false });
    w.sorties.length = 0;
    const et = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    dit(et.corps.raison === 'eteint' && et.corps.repli === 'modeles' && w.sorties.length === 0, 'R éteint ⇒ aucun appel, les modèles', et.corps);
    await appel(VENDEUR, 'POST', { action: 'reglages', actif: true, ton: 'decontracte' });
    const ab = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE }, { acces: false });
    dit(ab.code === 402 && w.sorties.length === 0, 'R abonnement coupé ⇒ 402, aucun appel', ab.corps);
    const mauvaisTon = await appel(VENDEUR, 'POST', { action: 'reglages', ton: 'agressif' });
    dit(mauvaisTon.code === 400, 'R un ton inconnu est refusé', mauvaisTon.corps);

    // ── F : la forme de chaque fournisseur ──
    const v2 = '44444444-4444-4444-8444-444444444444', v3 = '55555555-5555-4555-8555-555555555555';
    w.fournisseur = { status: 200, texte: 'OK' };
    await appel(v2, 'POST', { action: 'poser', fournisseur: 'chatgpt', cle: CLE_GPT });
    await appel(v3, 'POST', { action: 'poser', fournisseur: 'gemini', cle: CLE_GEMINI });
    w.sorties.length = 0; w.fournisseur = { status: 200, texte: JSON.stringify({ principal: 'Hello, still interested?', variante1: 'Hi!', variante2: 'Hey.' }) };
    const gp = await appel(v2, 'POST', { action: 'generer', ...ARTICLE, langue: 'en' });
    const gm = await appel(v3, 'POST', { action: 'generer', ...ARTICLE, langue: 'de' });
    await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    const [sg, sm, sc] = w.sorties;
    dit(gp.corps.ok && sg && sg.url === 'https://api.openai.com/v1/chat/completions' && sg.enTetes.authorization === `Bearer ${CLE_GPT}` && sg.corps.model === 'gpt-5-mini', 'F ChatGPT : chat/completions, Bearer SA clé, modèle par défaut', sg && { url: sg.url, model: sg.corps.model });
    dit(gm.corps.ok && sm && /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-flash:generateContent$/.test(sm.url) && sm.enTetes['x-goog-api-key'] === CLE_GEMINI && !/key=/.test(sm.url), 'F Gemini : generateContent, clé en en-tête (jamais dans l\'URL)', sm && sm.url);
    dit(sc && sc.url === 'https://api.anthropic.com/v1/messages' && sc.corps.model === 'claude-sonnet-5-5' && sc.enTetes['anthropic-version'] && !('temperature' in sc.corps), 'F Claude : /v1/messages, claude-sonnet-5-5, sans température', sc && sc.corps.model);
    dit(/German/.test(JSON.stringify(sm.corps)) && /English/.test(JSON.stringify(sg.corps)) && /relaxed/.test(JSON.stringify(sc.corps)), 'F la langue de la conversation et le ton passent dans la consigne', '');

    // ── J (suite) : aucune requête ne porte une clé d'environnement ──
    const tout = JSON.stringify(w.sorties);
    dit(![CLE_JULIEN, process.env.OPENAI_API_KEY, process.env.GEMINI_API_KEY].some((x) => tout.includes(x)), 'J aucune requête sortie ne porte une clé de Julien', '');

    // ── K : retirer ──
    const rt0 = await appel(VENDEUR, 'POST', { action: 'retirer' });
    dit(rt0.code === 400 && w.base.has(`${VENDEUR}|favoris_ia_cle`), 'K retirer sans confirmation : rien n\'est effacé', rt0.corps);
    const rt = await appel(VENDEUR, 'POST', { action: 'retirer', confirme: true }, { acces: false });
    dit(rt.code === 200 && rt.corps.etat === 'aucune' && !w.base.has(`${VENDEUR}|favoris_ia_cle`), 'K « Retirer » efface la clé (même abonnement coupé)', rt.corps);
    w.sorties.length = 0;
    const apres = await appel(VENDEUR, 'POST', { action: 'generer', ...ARTICLE });
    dit(apres.corps.raison === 'pas-de-cle' && w.sorties.length === 0, 'K après « Retirer » : pas de clé, aucun appel', apres.corps);

    // ── R : les journaux ne gardent aucun texte ──
    const j = journaux.filter((l) => /favoris-ia/.test(l)).join('\n');
    dit(j.length > 0 && !/Nike|Air Max|jeanne|Bonjour|Hello|sk-|AIza/.test(j), 'R les journaux ne gardent que des issues et des nombres', j.slice(0, 300));
  } finally {
    console.log = logAvant; console.warn = warnAvant; globalThis.fetch = fetchAvant;
  }
  return { ok, ko };
}

const MUTATIONS = [
  ["for (const m of t.match(/\\d+(?:[.,]\\d+)?/g) || []) { const n = String(Number(m.replace(',', '.'))); if (!permis.has(n)) return null; }", '', 'un nombre inventé passe'],
  ['if (!t || t.length > LONGUEUR_MAX) return null;', 'if (!t) return null;', 'un message trop long passe'],
  ['if (n >= plafond) return { etat: \'plafond\', n };', '', 'le plafond du jour est ignoré'],
  ['fin: k ? (k.fin || null) : null, at:', 'fin: k ? (k.fin || null) : null, brut: k, at:', 'la ligne du coffre part au navigateur'],
  ["const data = { v: 1, chiffre, fournisseur,", "const data = { v: 1, cle, chiffre, fournisseur,", 'la clé est rangée en clair'],
  ["if (!c || !c.chiffre) return null;", "if (!c || !c.chiffre) return { cle: process.env.ANTHROPIC_API_KEY, fournisseur: 'claude', ligne: {} };", 'repli sur la clé de Julien'],
  ["if (status === 401 || status === 403) return 'refusee';", '', 'une clé refusée n\'est plus dite'],
  ["if (!essai.ok && essai.raison === 'refusee') return", "if (false) return", 'une clé refusée est rangée'],
  ["if (u === undefined) return { etat: 'ko' };", "if (u === undefined) return { etat: 'ok', n: 0 };", 'compteur illisible : l\'appel part'],
  ["if (!reglages.actif) return repli(", "if (false) return repli(", 'l\'interrupteur éteint est ignoré'],
  ["const faits = { article: art.titre,", "const faits = { acheteur: corps_acheteur(), article: art.titre,".replace('corps_acheteur()', "'jeanne_du_75'"), 'le pseudo part chez le fournisseur'],
  ["'x-goog-api-key': cle }", "}", 'la clé Gemini ne part pas en en-tête'],
];

(async () => {
  console.log('audit-favoris-ia');
  const r = await juger(R);
  if (process.argv.includes('--mutation')) {
    let rouges = 0;
    for (const [de, vers, nom] of MUTATIONS) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-favia-'));
      fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
      for (const f of ['favoris-ia.js', 'cle.js', 'coffre.js', 'fetch-delai.js']) fs.copyFileSync(path.join(R, 'api', '_lib', f), path.join(dir, 'api', '_lib', f));
      const p = path.join(dir, 'api', '_lib', 'favoris-ia.js'); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log('  ? mutation introuvable : ' + nom); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, s.replace(de, vers));
      let m; try { m = await juger(dir, false); } catch (e) { m = { ko: 1 }; }
      if (m.ko > 0) { rouges++; console.log(`  ✓ mutation rouge (${m.ko}) : ${nom}`); } else console.log('  ✗ mutation VERTE : ' + nom);
      fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(`mutations : ${rouges}/${MUTATIONS.length} rouges`);
    if (rouges !== MUTATIONS.length) r.ko++;
  }
  console.log(`\naudit-favoris-ia : ${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
