// ══════════════════════════════════════════════════════════════════════════════
//  VRM Kops · fond.js — le service de fond (8 déc., le « copieur » de découverte)
//  Julien (8 déc.) : « elle doit juste capter tout le site pour qu'on voie ce qu'il faut prendre en compte ».
//  Range dans CE navigateur (chrome.storage.local) ce que les pages Kops ont reçu et montré : une fois chaque élément
//  (adresse + corps identiques ⇒ le même), le PLUS RÉCENT gardé quand la taille dépasse la borne. Tient les compteurs
//  de la fenêtre. Rien n'est interprété ici. Aucune connexion, aucune requête, aucun onglet ouvert, aucun clic.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';

const ETAT = 'k_etat';
const INDEX = 'k_index';            // [[empreinte, octets, sorte, page], …] du plus ancien au plus récent
const PREFIXE = 'e_';
const MAX_PAGES = 200;
const MAX_TOTAL = 60 * 1024 * 1024; // la borne de la copie (le fichier qu'il envoie) : au-delà, les plus anciens partent

const etatVide = () => ({ dernierA: '', vues: 0, parSorte: {}, parHote: {}, nonCopiees: {}, pages: [], derniereUrl: '', depuisCopie: 0, copieLe: '', retires: 0 });

// Une seule écriture à la fois (plusieurs cadres écrivent en même temps).
let file = Promise.resolve();
const enFile = (f) => { const p = file.then(f, f); file = p.catch(() => {}); return p; };

async function lireEtat() {
  const o = await chrome.storage.local.get([ETAT, INDEX]);
  const index = Array.isArray(o[INDEX]) ? o[INDEX].filter((x) => Array.isArray(x) && typeof x[0] === 'string') : [];
  return { etat: Object.assign(etatVide(), o[ETAT] || {}), index };
}
async function empreinte(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const hoteDe = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch (_) { return '?'; } };
const plus = (o, k) => { o[k] = (o[k] || 0) + 1; };
const octets = (s) => new TextEncoder().encode(s).length;

// Les compteurs de la fenêtre, tirés de l'index (jamais un total qui dérive).
function compter(index) {
  let total = 0, reponses = 0, ws = 0, instantanes = 0;
  for (const [, t, sorte] of index) { total += Number(t) || 0; if (sorte === 'ws') ws++; else if (sorte === 'instantane') instantanes++; else reponses++; }
  return { n: index.length, total, reponses, ws, instantanes };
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
  const { etat, index } = await lireEtat();
  const aEcrire = {};
  const aRetirer = [];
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
    if (!index.some((x) => x[0] === h)) {
      const t = octets(JSON.stringify(el));
      index.push([h, t, String(el.kind || '?')]);
      aEcrire[PREFIXE + h] = el;
      etat.dernierA = el.at;
      etat.depuisCopie++;
      // La borne : les plus ANCIENS partent, le plus récent reste toujours.
      let total = compter(index).total;
      while (total > MAX_TOTAL && index.length > 1) { const [h0, t0] = index.shift(); total -= Number(t0) || 0; aRetirer.push(PREFIXE + h0); etat.retires++; }
      aEcrire[INDEX] = index;
    }
  }
  aEcrire[ETAT] = etat;
  await chrome.storage.local.set(aEcrire);
  if (aRetirer.length) await chrome.storage.local.remove(aRetirer);
}

async function vider() {
  const tout = await chrome.storage.local.get(null);
  const cles = Object.keys(tout).filter((k) => k === ETAT || k === INDEX || k.startsWith(PREFIXE));
  if (cles.length) await chrome.storage.local.remove(cles);
  return { ok: true };
}

// La copie entière, dans l'ordre d'arrivée : ce que « Tout copier » télécharge. Le compteur « depuis la copie » repart.
async function copie() {
  const tout = await chrome.storage.local.get(null);
  const etat = Object.assign(etatVide(), tout[ETAT] || {});
  const index = Array.isArray(tout[INDEX]) ? tout[INDEX].filter((x) => Array.isArray(x)) : [];
  const elements = index.map(([h]) => tout[PREFIXE + h]).filter(Boolean);
  const c = compter(index);
  const sortie = {
    format: 'vrm-kops-copie', version: 2,
    extension: chrome.runtime.getManifest().version,
    copieLe: new Date().toISOString(),
    compteurs: { pages: etat.pages.length, reponses: c.reponses, messagesWebSocket: c.ws, instantanes: c.instantanes, elements: c.n, octets: c.total, retiresParLaBorne: etat.retires },
    // Ce qui a été VU, même ce qui n'a pas été copié : de quoi dire pourquoi rien n'arrive.
    pagesVues: etat.pages,
    reponsesVues: { total: etat.vues, parSorte: etat.parSorte, parHote: etat.parHote, nonCopiees: etat.nonCopiees },
    elements,
  };
  etat.depuisCopie = 0; etat.copieLe = sortie.copieLe;
  await chrome.storage.local.set({ [ETAT]: etat });
  return sortie;
}

// La fenêtre : les compteurs, lus ici (une seule règle).
async function resume() {
  const { etat, index } = await lireEtat();
  return Object.assign({ pages: etat.pages.length, derniereUrl: etat.derniereUrl, dernierA: etat.dernierA, vues: etat.vues, depuisCopie: etat.depuisCopie, copieLe: etat.copieLe, retires: etat.retires, max: MAX_TOTAL }, compter(index));
}

chrome.runtime.onMessage.addListener((m, sender, rendre) => {
  if (m && m.kopsCopie === 1) { enFile(() => recevoir(m, sender)).then(() => rendre({ ok: true }), () => rendre({ ok: false })); return true; }
  const deLExtension = !!(sender && sender.id === chrome.runtime.id && String(sender.url || '').startsWith(chrome.runtime.getURL('')));
  if (!deLExtension) return false;
  if (m && m.kopsFenetre === 'resume') { enFile(resume).then(rendre, () => rendre(null)); return true; }
  if (m && m.kopsFenetre === 'copie') { enFile(copie).then(rendre, () => rendre(null)); return true; }
  if (m && m.kopsFenetre === 'vider') { enFile(vider).then(rendre, () => rendre({ ok: false })); return true; }
  return false;
});
