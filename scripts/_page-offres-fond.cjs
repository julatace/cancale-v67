// DONNÉES DE LA PAGE « OFFRES » (26 déc.) — TOUT EST INVENTÉ. Le VRAI background.js (`_fond-vm.cjs`), une base à la forme réelle, un faux Vinted qui
// compte ce qui part, et un faux VRM dont les réponses `mode=permis` sont DÉCIDÉES par le vrai `decisionGeste` (api/_lib/plan-regle.js) : la porte
// du serveur est celle de la production. Sert l'audit `audit-regle-offres.cjs` et le banc `bancs/ext-page-offres.cjs`.
'use strict';
const { faireFond } = require('./_fond-vm.cjs'), path = require('path'), { pathToFileURL } = require('url');
const UID = '111', MEMBRE = 700111, SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 };
const iso = (t) => new Date(t).toISOString();
const messageOffre = (o, courant = true) => ({ entity_type: 'offer_request_message', created_at_ts: Math.round((o.at || Date.now() - 60000) / 1000), entity: { user_id: o.user || 500, current: courant, status: courant ? 10 : 30, status_title: '', price: { amount: String(o.prix), currency_code: 'EUR' }, transaction_id: Number(o.tx), offer_request_id: Number(o.oid) } });
const conversation = (o) => ({ capturedAt: iso(Date.now()), payload: { conversation: { id: String(o.conv), description: o.titre || 'Article', opposite_user: { id: o.user || 500, login: o.pseudo || 'lea_b', feedback_reputation: 0.96, review_count: 40 }, transaction: { item_id: String(o.item), item_title: o.titre || '' }, messages: [...(o.avant || []), messageOffre(o)] } } });
const ecrit = (deMoi, texte, at) => ({ entity_type: 'message', created_at_ts: Math.round((at || Date.now() - 30000) / 1000), entity: { id: Math.floor((at || Date.now()) % 1e9), user_id: deMoi ? MEMBRE : 500, body: texte } });
async function fondOffres({ plan = 'pro', articles = [], offres = [], main = {}, ligne = {}, fiches = {}, ia = null, src, store = {} } = {}) {
  const R = await import(pathToFileURL(path.join(__dirname, '..', 'api', '_lib', 'plan-regle.js')).href);
  const lignes = {
    main: { capturedAt: iso(Date.now()), vinted_offres_auto: false, vinted_annonce_numeros: fiches, vinted_offres_garde: { v: 1, at: Date.now(), items: [], complet: true, manques: [], ambigus: 0 }, vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } }, ...main },
    vrm_reglages_auto: { v: 1, cles: ligne },
    [`harvest_${UID}_listings`]: { capturedAt: iso(Date.now()), payload: { items: articles.map((a) => ({ id: Number(a.id), title: a.titre, description: a.description || '', brand_title: a.marque || '', size_title: a.taille || '', status: a.etat || '', price: { amount: String(a.prix), currency_code: 'EUR' }, photo: a.photo ? { url: a.photo } : null, favourite_count: 3, view_count: 90 })) } },
    [`harvest_${UID}_profile`]: { capturedAt: iso(Date.now()), payload: { user: { id: MEMBRE, login: 'shop_sophie' } } },
  };
  for (const o of offres) lignes[`harvest_${UID}_conv_${o.conv}`] = conversation(o);
  const demandesIA = [];
  const f = faireFond({ src, lignes, connecte: UID, store, comptes: [{ vinted_user_id: UID, login: 'shop_sophie' }], permis: true,
    vrm: (req) => { if (req.mode === 'permis') { const c = req.corps || {}, d = R.decisionGeste({ plan, plateformes: ['vinted'] }, c.site || 'vinted', c.sorte, { cle: c.cle || null, verifier: c.verifier === true }); return { status: d.ok ? 200 : 403, body: { ok: d.ok, plan, raison: d.raison, quota: null } }; }
      return null; },
    vinted: (e) => { const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(e.chemin), l = m && e.methode === 'GET' ? lignes[`harvest_${UID}_conv_${m[1]}`] : null; return l ? { status: 200, body: { conversation: l.payload.conversation } } : { status: 200, body: { code: 0 } }; } });
  if (ia) f.ctx.LanguageModel = { availability: async () => 'available', create: async (o) => ({ prompt: async (t) => { demandesIA.push({ systeme: JSON.stringify(o && o.initialPrompts), texte: String(t) }); return JSON.stringify({ texte: ia(String(t)) }); }, destroy() {} }) };
  f.ctx.loginVu = async () => 'shop_sophie';
  const dire = (nom) => async (m) => JSON.parse(JSON.stringify(await f.ctx[nom](Object.assign({ from: 'vrm-badge' }, m), SENDER)));
  const partis = { accept: () => f.j.vinted.filter((v) => v.methode === 'PUT' && /\/accept$/.test(v.chemin)).length, reject: () => f.j.vinted.filter((v) => v.methode === 'PUT' && /\/reject$/.test(v.chemin)).length,
    contre: () => f.j.vinted.filter((v) => v.methode === 'POST' && /\/transactions\/\d+\/offers$/.test(v.chemin)).map((v) => { try { return Number(JSON.parse(v.corps).offer.price); } catch (_) { return null; } }),
    messages: () => f.j.vinted.filter((v) => v.methode === 'POST' && /\/replies$/.test(v.chemin)).map((v) => { try { return JSON.parse(v.corps).reply.body; } catch (_) { return null; } }) };
  // Un passage prévoit (délai au hasard), l'heure est avancée, le second agit.
  const tour = async (entre) => { await f.ctx.autoAccepterOffres(UID); if (entre) await entre(); const pv = f.store.vrmOffresPrevues || {}; for (const k in pv) if (pv[k]) pv[k].at = Date.now() - 1000; for (const k of Object.keys(f.store)) if (/ProgAt|Calme|Rafale|Geste|Sortes|Rythme|^vrmFile$|ActionsJour|^vrmActions$|SecuDits|^vrmSecu$|VerrouCompte/i.test(k)) delete f.store[k]; await f.ctx.autoAccepterOffres(UID); };
  return { f, lignes, partis, tour, demandesIA, page: dire('offresPage'), regler: dire('reglageAutoCarte'), mini: dire('prixMiniCarte'), lignes };
}
module.exports = { fondOffres, conversation, messageOffre, ecrit, UID, SENDER };
