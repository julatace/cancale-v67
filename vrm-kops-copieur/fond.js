// ══════════════════════════════════════════════════════════════════════════════
//  VRM Kops · fond.js — le service de fond (8 déc., le « copieur »)
//  Range dans CE navigateur (chrome.storage.local) ce que les pages Kops ont reçu : une fois chaque réponse (adresse +
//  corps identiques ⇒ la même), et tient les « yeux » de la fenêtre : réponses vues, achats reconnus (la lecture de VRM,
//  lecture.js, identité Vinted exigée), dernière adresse, pages et cadres vus. Aucune connexion, aucune requête, aucun
//  onglet ouvert, aucun clic : rien ne part d'ici.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
importScripts('lecture.js');

const ETAT = 'k_etat';
const INDEX = 'k_index';
const PREFIXE = 'e_';
const MAX_PAGES = 100;
const MAX_ACHATS = 20000;
// (8 déc., « tu me fais pour kops ») Les achats reconnus, PAR IDENTITÉ (n° de transaction, sinon id d'article : la clé de
// la lecture de VRM, jamais un titre) ; « nouveau » = pas encore dans `k_vus`, que la fenêtre écrit quand il ouvre la liste.
const ACHATS = 'k_achats';
const VUS = 'k_vus';

const etatVide = () => ({ n: 0, dernierA: '', vues: 0, parSorte: {}, parHote: {}, nonCopiees: {}, pages: [], derniereUrl: '', achats: [], comptes: [], formesSansAchat: [] });

// Une seule écriture à la fois (plusieurs cadres écrivent en même temps).
let file = Promise.resolve();
const enFile = (f) => { const p = file.then(f, f); file = p.catch(() => {}); return p; };

async function lireEtat() {
  const o = await chrome.storage.local.get([ETAT, INDEX, ACHATS, VUS]);
  return { etat: Object.assign(etatVide(), o[ETAT] || {}), index: Array.isArray(o[INDEX]) ? o[INDEX] : [], achats: o[ACHATS] && typeof o[ACHATS] === 'object' ? o[ACHATS] : {}, vus: Array.isArray(o[VUS]) ? o[VUS] : [] };
}
async function empreinte(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const hoteDe = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch (_) { return '?'; } };
const plus = (o, k) => { o[k] = (o[k] || 0) + 1; };

// Les achats d'une réponse, lus par la MÊME règle que VRM (identité Vinted exigée, jamais une ressemblance).
function achatsDe(el) {
  try {
    let t = String(el.body || '').trim();
    if (/^\d{1,3}[[{]/.test(t)) t = t.replace(/^\d{1,3}/, '');
    if (!(t[0] === '{' || t[0] === '[')) return null;
    const d = JSON.parse(t);
    const L = globalThis.VRM_LECTURE_KOPS(el.page || 'https://kops.gg/');
    return L.capterDe(d, L.cheminCtx(el.url));
  } catch (_) { return null; }
}

function noterPage(etat, m) {
  const p = m.pageVue;
  const e = { url: String(p.url || m.page || '').slice(0, 2000), frame: m.frame, titre: String(p.titre || '').slice(0, 120), iframes: (Array.isArray(p.iframes) ? p.iframes : []).slice(0, 20).map((x) => String(x).slice(0, 2000)), at: m.at };
  etat.pages = etat.pages.filter((x) => !(x.url === e.url && x.frame === e.frame));
  etat.pages.push(e);
  if (etat.pages.length > MAX_PAGES) etat.pages = etat.pages.slice(-MAX_PAGES);
  if (m.frame === 'haut') etat.derniereUrl = e.url;
}

async function recevoir(m, sender) {
  const { etat, index, achats, vus } = await lireEtat();
  const aEcrire = {};
  if (m.pageVue) noterPage(etat, m);
  const v = m.element || m.vue;
  if (v) {
    etat.vues++;
    plus(etat.parSorte, String(v.kind || '?'));
    plus(etat.parHote, hoteDe(v.url));
    if (m.frame === 'haut' || !etat.derniereUrl) etat.derniereUrl = String(m.page || etat.derniereUrl).slice(0, 2000);
  }
  if (m.vue) plus(etat.nonCopiees, String(m.vue.raison || '?'));
  if (m.element) {
    const el = Object.assign({}, m.element, { at: m.at || new Date().toISOString(), page: m.page, frame: m.frame });
    if (sender && sender.tab && sender.tab.url) el.onglet = String(sender.tab.url).slice(0, 2000);
    const h = await empreinte(el.url + '\n' + el.body);
    if (!index.includes(h)) {
      index.push(h);
      aEcrire[PREFIXE + h] = el;
      aEcrire[INDEX] = index;
      etat.n = index.length;
      etat.dernierA = el.at;
      const r = achatsDe(el);
      if (r) {
        const cles = new Set(etat.achats);
        for (const a of r.recs || []) {
          if (!a || !a.cle || cles.size >= MAX_ACHATS) continue;
          cles.add(a.cle);
          // La fiche de la fenêtre : l'état le plus frais gagne ; « vu le » = la PREMIÈRE capture (une recapture n'est pas neuve).
          const avant = achats[a.cle];
          achats[a.cle] = { cle: a.cle, tx: a.tx || '', titre: String(a.titre || '').slice(0, 120), prixC: Number.isFinite(a.prixC) ? a.prixC : null, devise: a.devise || '', statut: String(a.statut || '').slice(0, 60), compte: String(a.compte || '').slice(0, 60), premier: (avant && avant.premier) || el.at, dernier: el.at };
          aEcrire[ACHATS] = achats;
        }
        etat.achats = [...cles];
        const cpt = new Set(etat.comptes);
        for (const c of r.comptes || []) { const k = c && (c.id ? 'id:' + c.id : c.pseudo ? 'p:' + c.pseudo : ''); if (k && cpt.size < 5000) cpt.add(k); }
        etat.comptes = [...cpt];
      }
    }
  }
  aEcrire[ETAT] = etat;
  await chrome.storage.local.set(aEcrire);
  badge(Object.keys(achats).filter((k) => !vus.includes(k)).length);
}

// Le nombre de NOUVEAUX achats sur l'icône (rien d'autre : aucune page touchée).
function badge(n) {
  try { chrome.action.setBadgeBackgroundColor({ color: '#3D4B5B' }); chrome.action.setBadgeText({ text: n > 0 ? String(Math.min(n, 999)) : '' }); } catch (_) {}
}
// La fenêtre a ouvert la liste : ces achats sont VUS (par leur clé d'identité).
async function marquerVus(cles) {
  const { achats, vus } = await lireEtat();
  const v = new Set(vus); for (const k of Array.isArray(cles) ? cles : []) if (typeof k === 'string' && achats[k]) v.add(k);
  await chrome.storage.local.set({ [VUS]: [...v] });
  badge(Object.keys(achats).filter((k) => !v.has(k)).length);
  return { ok: true, vus: v.size };
}

async function vider() {
  const tout = await chrome.storage.local.get(null);
  const cles = Object.keys(tout).filter((k) => k === ETAT || k === INDEX || k === ACHATS || k === VUS || k.startsWith(PREFIXE));
  badge(0);
  if (cles.length) await chrome.storage.local.remove(cles);
  return { ok: true };
}

// La copie entière, dans l'ordre d'arrivée : ce que « Tout copier » télécharge.
async function copie() {
  const tout = await chrome.storage.local.get(null);
  const etat = Object.assign(etatVide(), tout[ETAT] || {});
  const index = Array.isArray(tout[INDEX]) ? tout[INDEX] : [];
  const elements = index.map((h) => tout[PREFIXE + h]).filter(Boolean);
  return {
    format: 'vrm-kops-copie', version: 1,
    extension: chrome.runtime.getManifest().version,
    copieLe: new Date().toISOString(),
    // « Pourquoi rien n'est capté ? » : ce qui a été VU, même ce qui n'a pas été copié.
    pagesVues: etat.pages,
    reponsesVues: { total: etat.vues, parSorte: etat.parSorte, parHote: etat.parHote, nonCopiees: etat.nonCopiees },
    achatsReconnus: etat.achats.length,
    comptesReconnus: etat.comptes.length,
    elements,
  };
}

chrome.runtime.onMessage.addListener((m, sender, rendre) => {
  if (m && m.kopsCopie === 1) { enFile(() => recevoir(m, sender)).then(() => rendre({ ok: true }), () => rendre({ ok: false })); return true; }
  const deLExtension = !!(sender && sender.id === chrome.runtime.id && String(sender.url || '').startsWith(chrome.runtime.getURL('')));
  if (!deLExtension) return false;
  if (m && m.kopsFenetre === 'copie') { enFile(copie).then(rendre, () => rendre(null)); return true; }
  if (m && m.kopsFenetre === 'vus') { enFile(() => marquerVus(m.cles)).then(rendre, () => rendre({ ok: false })); return true; }
  if (m && m.kopsFenetre === 'vider') { enFile(vider).then(rendre, () => rendre({ ok: false })); return true; }
  return false;
});
