// VRM Favoris Test (5 déc. 2026, Julien : « fais une autre extension à côté qui fait des tests, pour ne pas trop impacter
// celle-là »). UN favori, SUR SON CLIC, étape par étape, depuis SON onglet vinted.fr (cookies et jeton de la page, jamais un
// Authorization) — le chemin mesuré sur Vintex et utilisé par VRM jusqu'à la 5.475 :
//   1. POST api.<d>/messaging/main/inquiries {item_ids:[item], receiver_id}            → la conversation (uuid)
//   2. GET  api.<d>/messaging/main/conversations/{uuid}                                → la transaction
//   3. POST www.<d>/api/v2/transactions/{tx}/offers {offer:{currency, price}}          → l'offre (si un prix est donné)
//   4. POST api.<d>/messaging/main/conversations/{uuid}/replies {content, …}           → le message
//   5. GET  api.<d>/messaging/main/conversations/{uuid}                                → le message VU (preuve)
// Garde-fous : une requête à la fois ; arrêt net sur 403 / 429 / vérification (captcha) ; jamais deux envois au même favori
// depuis ce navigateur ; aucun envoi automatique.
'use strict';
const $ = (id) => document.getElementById(id);
const journal = [];
let favoris = [], choisi = null, onglet = null, enCours = false;

function noter(texte, classe) {
  const l = `${new Date().toLocaleTimeString('fr-FR')}  ${texte}`;
  journal.push(l);
  const d = document.createElement('div'); d.textContent = l; if (classe) d.className = classe;
  $('journal').appendChild(d); $('journal').scrollTop = 1e9;
}
const pause = (min, max) => new Promise((ok) => setTimeout(ok, min + Math.round(Math.random() * (max - min))));
const formeJson = (j, n = 0) => {   // la FORME d'une réponse (clés et types), jamais les valeurs personnelles
  if (j === null || typeof j !== 'object') return typeof j;
  if (Array.isArray(j)) return `[${j.length}]${j.length ? formeJson(j[0], n + 1) : ''}`;
  if (n > 2) return '{…}';
  return '{' + Object.keys(j).slice(0, 14).map((k) => `${k}:${formeJson(j[k], n + 1)}`).join(',') + '}';
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function chercher(j, test, prof = 0) {   // la première valeur (en profondeur) qui passe le test, avec sa clé
  if (!j || typeof j !== 'object' || prof > 6) return null;
  for (const [k, v] of Object.entries(j)) { if (test(k, v)) return v; }
  for (const v of Object.values(j)) { const r = chercher(v, test, prof + 1); if (r != null) return r; }
  return null;
}

async function trouverOnglet() {
  const tabs = await chrome.tabs.query({ url: ['https://www.vinted.fr/*', 'https://www.vinted.com/*', 'https://www.vinted.it/*', 'https://www.vinted.de/*'] });
  if (!tabs.length) return null;
  const actif = tabs.find((t) => t.active) || tabs[0];
  const d = new URL(actif.url).hostname.replace(/^www\./, '');
  return { id: actif.id, domaine: d };
}

// UNE requête, depuis la page vinted.fr (monde MAIN : ses cookies, son jeton csrf, son anon_id).
async function requete(methode, url, corps, opts) {
  const res = await chrome.scripting.executeScript({
    target: { tabId: onglet.id }, world: 'MAIN',
    args: [methode, url, corps === undefined ? null : corps, !!(opts && opts.sansJeton)],
    func: async (m, u, c, sansJetonVoulu) => {
      // 0.1.2 : le jeton, d'où il vient — relevé dans une requête de la page (capte-csrf.js), une balise meta, ou écrit dans un
      // script de la page (l'état de Vinted) ; jamais inventé. Et ce que le script de la page a vu (diagnostic).
      let csrf = '', source = '';
      if (typeof window.__vrmTestCsrf === 'string' && window.__vrmTestCsrf) { csrf = window.__vrmTestCsrf; source = 'requête de la page'; }
      if (!csrf) try { const mt = document.querySelector('meta[name="csrf-token"]'); const v = (mt && mt.getAttribute('content')) || ''; if (v) { csrf = v; source = 'balise meta'; } } catch (_) {}
      if (!csrf) try { for (const s of document.querySelectorAll('script:not([src])')) { const mm = /["']?(?:csrf[_-]?token|CSRF_TOKEN|csrfToken)["']?\s*[:=]\s*\\?["']([A-Za-z0-9+/=_.:-]{16,200})\\?["']/.exec(s.textContent || ''); if (mm) { csrf = mm[1]; source = 'script de la page'; break; } } } catch (_) {}
      let anon = typeof window.__vrmTestAnon === 'string' ? window.__vrmTestAnon : '';
      if (!anon) try { const mm = /(?:^|;\s*)anon_id=([^;]+)/.exec(document.cookie || ''); anon = mm ? decodeURIComponent(mm[1]) : ''; } catch (_) {}
      const diag = { injecte: !!window.__vrmTestCsrfPose, vues: Number(window.__vrmTestRequetes) || 0, avecJeton: Number(window.__vrmTestAvecJeton) || 0, source };
      // Une ÉCRITURE sans jeton ne part que s'il l'a confirmé (« essayer sans jeton », pour lire la réponse de Vinted).
      if (m !== 'GET' && !csrf && !sansJetonVoulu) return { status: 0, ok: false, json: null, pasDeJeton: true, csrf: false, anon: !!anon, diag, page: location.hostname };
      const h = { accept: 'application/json, text/plain, */*' };
      if (c != null) h['content-type'] = 'application/json';
      if (csrf) h['x-csrf-token'] = csrf;
      if (anon) h['x-anon-id'] = anon;
      try {
        const r = await fetch(u, { method: m, credentials: 'include', headers: h, body: c != null ? JSON.stringify(c) : undefined });
        const ent = {}; for (const k of ['content-type', 'x-datadome', 'retry-after']) { const v = r.headers.get(k); if (v) ent[k] = v.slice(0, 80); }
        const brut = await r.text(); let json = null; try { json = brut ? JSON.parse(brut) : null; } catch (_) {}
        return { status: r.status, ok: r.ok, json, ent, texte: json == null ? brut.slice(0, 300) : '', csrf: !!csrf, anon: !!anon, diag, page: location.hostname };
      } catch (e) { return { status: 0, ok: false, json: null, erreur: String(e && e.message || e).slice(0, 200), csrf: !!csrf, anon: !!anon, diag, page: location.hostname }; }
    },
  });
  return (res && res[0] && res[0].result) || { status: 0, ok: false, erreur: 'pas de réponse de la page' };
}
// 0.1.1 : ce que Vinted DIT d'un refus (son code et son message : des messages d'erreur, pas des données personnelles).
function erreurVinted(r) {
  const j = r && r.json; if (!j || typeof j !== 'object' || (r.ok)) return '';
  const morceaux = [];
  if (j.code != null) morceaux.push(`code ${String(j.code).slice(0, 40)}`);
  if (j.message) morceaux.push(`« ${String(j.message).slice(0, 160)} »`);
  if (j.message_code) morceaux.push(String(j.message_code).slice(0, 60));
  if (Array.isArray(j.errors)) morceaux.push(j.errors.slice(0, 3).map((e) => typeof e === 'string' ? e : [e && e.field, e && e.value, e && e.message].filter(Boolean).join(' ')).join(' ; ').slice(0, 200));
  return morceaux.length ? ' · Vinted : ' + morceaux.join(' · ') : '';
}
// 0.1.2 : la ligne de diagnostic (lue dans la page) : le script posé, les requêtes de la page vues, celles qui portaient le jeton.
const diagTexte = (d) => d ? `diagnostic : script de la page injecté : ${d.injecte ? 'oui' : 'NON'} · requêtes de la page vues : ${d.vues} · avec jeton : ${d.avecJeton} · source du jeton : ${d.source || 'aucune'}` : 'diagnostic : pas lu';
const SANS_JETON = 'Le jeton de la page vinted.fr n’est pas encore relevé : RECHARGE l’onglet vinted.fr (F5), ouvre ta messagerie ou un article, puis réessaie. Rien n’est parti.';
// Vinted freine ou vérifie : on s'arrête net, rien d'autre ne part.
function frein(r) {
  if (r.status === 429) return 'Vinted demande de ralentir (429). Attends 15 min avant de réessayer.';
  if (r.status === 403 || (r.ent && r.ent['x-datadome']) || /captcha|datadome|geo\.captcha/i.test(r.texte || '')) return 'Vinted demande une vérification (403 / captcha). Ouvre vinted.fr, fais la vérification, puis réessaie.';
  return '';
}
const DEJA = 'vrmTestFavorisEnvoyes';
async function dejaEnvoye(cle) { const m = (await chrome.storage.local.get(DEJA))[DEJA] || {}; return m[cle] || null; }
async function noterEnvoye(cle, quoi) { const m = (await chrome.storage.local.get(DEJA))[DEJA] || {}; m[cle] = Object.assign({ at: new Date().toISOString() }, m[cle], quoi); await chrome.storage.local.set({ [DEJA]: m }); }

// L'identité d'une notification de favori : son lien web (/items/N/want_it/new?offering_id=U) ou d'application
// (vintedfr://messaging?item_id=N&user_id=U). Rien d'autre : jamais deviné.
function identite(link) {
  try {
    const s = String(link || '');
    const app = /^vinted[a-z]{0,4}:\/\/messaging\?(.+)$/i.exec(s);
    if (app) { const q = new URLSearchParams(app[1]); const it = q.get('item_id'), us = q.get('user_id'); return /^\d+$/.test(it || '') && /^\d+$/.test(us || '') ? { item: it, user: us } : null; }
    const u = new URL(s, 'https://www.vinted.fr');
    const m = /^\/items\/(\d+)(?:-[^/]*)?\/want_it(?:\/new)?\/?$/.exec(u.pathname); if (!m) return null;
    const us = u.searchParams.get('offering_id') || u.searchParams.get('receiver_id') || u.searchParams.get('user_id');
    return /^\d+$/.test(us || '') ? { item: m[1], user: us } : null;
  } catch (_) { return null; }
}

function afficherListe() {
  const ul = $('liste'); ul.textContent = '';
  for (const f of favoris) {
    const li = document.createElement('li'); li.setAttribute('role', 'option'); li.tabIndex = 0;
    li.setAttribute('aria-selected', choisi === f ? 'true' : 'false');
    const t = document.createElement('span'); t.className = 't'; t.textContent = f.texte || `article ${f.item}`;
    const q = document.createElement('span'); q.className = 'q'; q.textContent = f.deja ? 'déjà envoyé' : '';
    li.append(t, q);
    const prendre = () => { choisi = f; afficherListe(); $('tester').disabled = false; $('envoyer').disabled = !!f.deja; };
    li.addEventListener('click', prendre); li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prendre(); } });
    ul.appendChild(li);
  }
}

async function lireFavoris() {
  onglet = await trouverOnglet();
  if (!onglet) { noter('❌ Aucun onglet vinted.fr ouvert. Ouvre vinted.fr (connecté), puis réessaie.', 'ko'); return; }
  $('compte').textContent = onglet.domaine;
  noter(`Onglet ${onglet.domaine} trouvé. Lecture de la cloche…`);
  // 0.1.2 : le relevé du jeton posé aussi dans un onglet ouvert AVANT l'installation (le manifeste ne l'y met qu'au chargement).
  try { await chrome.scripting.executeScript({ target: { tabId: onglet.id }, world: 'MAIN', files: ['capte-csrf.js'] }); } catch (e) { noter('script de la page : pose impossible (' + String(e && e.message || e).slice(0, 80) + ')', 'ko'); }
  const url = `https://api.${onglet.domaine}/inbox-notifications/v1/notifications?page=1&per_page=40`;
  const r = await requete('GET', url);
  noter(`cloche : HTTP ${r.status} · jeton csrf ${r.csrf ? 'oui' : 'NON'} · anon_id ${r.anon ? 'oui' : 'NON'} · forme ${formeJson(r.json).slice(0, 220)}`, r.ok ? 'ok' : 'ko');
  noter(diagTexte(r.diag));
  if (!r.csrf) noter('⚠️ ' + SANS_JETON.replace(' Rien n’est parti.', ''), 'ko');
  const f = frein(r); if (f) { noter('⛔ ' + f, 'ko'); return; }
  if (!r.ok) { noter('❌ La cloche n’a pas pu être lue. Copie le rapport et envoie-le.', 'ko'); return; }
  const l = (r.json && (r.json.notifications || r.json.items || r.json.data)) || [];
  favoris = [];
  for (const n of l) {
    const id = identite(n && n.link);
    if (!id) continue;
    const texte = String((n && (n.body || n.title || n.message || n.text)) || '').replace(/<[^>]+>/g, '').slice(0, 120);
    const cle = `${onglet.domaine}:${id.item}:${id.user}`;
    favoris.push({ ...id, texte, cle, deja: !!(await dejaEnvoye(cle)) });
  }
  noter(`${l.length} notifications lues, ${favoris.length} favoris reconnus (lien article + personne).`, favoris.length ? 'ok' : 'ko');
  if (!favoris.length && l.length) noter('Formes des liens vus : ' + [...new Set(l.slice(0, 8).map((n) => String(n && n.link || '').replace(/\d+/g, 'N').slice(0, 70)))].join(' | '));
  choisi = null; $('tester').disabled = true; $('envoyer').disabled = true; afficherListe();
}

function plan() {
  const d = onglet.domaine, prix = String($('prix').value || '').replace(',', '.').trim();
  return { d, prix: /^\d+(\.\d{1,2})?$/.test(prix) ? Number(prix).toFixed(2) : '', texte: String($('message').value || '').trim() };
}
async function tester() {
  if (!choisi || !onglet) return;
  const p = plan();
  noter(`── TEST (rien n’est envoyé) · article ${choisi.item} · personne ${choisi.user}`);
  noter(`1. POST https://api.${p.d}/messaging/main/inquiries {item_ids:[${choisi.item}], receiver_id:${choisi.user}}`);
  noter(`2. GET  https://api.${p.d}/messaging/main/conversations/{uuid}  (la transaction)`);
  noter(p.prix ? `3. POST https://www.${p.d}/api/v2/transactions/{tx}/offers {offer:{currency:"EUR", price:"${p.prix}"}}` : '3. (pas d’offre : prix vide)');
  noter(`4. POST https://api.${p.d}/messaging/main/conversations/{uuid}/replies {content: « ${p.texte.slice(0, 40)}… »}`);
  noter('5. GET  la conversation relue : le message doit y être (preuve).');
  if (!p.texte) noter('❌ Le message est vide.', 'ko');
  const r = await requete('GET', `https://www.${p.d}/api/v2/items/${choisi.item}`);
  noter(`article : HTTP ${r.status} · ${r.json && r.json.item ? (r.json.item.is_closed ? 'FERMÉ (vendu ?)' : 'en ligne') : formeJson(r.json).slice(0, 120)}`, r.ok ? 'ok' : 'ko');
  const f = frein(r); if (f) noter('⛔ ' + f, 'ko');
}

async function envoyer() {
  if (!choisi || !onglet || enCours) return;
  const p = plan();
  if (!p.texte) { noter('❌ Le message est vide.', 'ko'); return; }
  if (await dejaEnvoye(choisi.cle)) { noter('⛔ Déjà envoyé à ce favori depuis ce navigateur : rien ne repart.', 'ko'); return; }
  if (!confirm(`Envoyer pour de vrai à ce favori ?\n\n${p.prix ? 'Offre ' + p.prix + ' € puis message.' : 'Message seul.'}`)) return;
  enCours = true; $('envoyer').disabled = true; $('tester').disabled = true;
  try {
    noter(`── ENVOI · article ${choisi.item} · personne ${choisi.user}`);
    // 1. La conversation.
    let sansJeton = false;
    let r1 = await requete('POST', `https://api.${p.d}/messaging/main/inquiries`, { item_ids: [Number(choisi.item)], receiver_id: Number(choisi.user) });
    if (r1.pasDeJeton) {
      noter(diagTexte(r1.diag), 'ko');
      if (!confirm('Aucun jeton de la page trouvé.\n\nEssayer quand même sans jeton ? Vinted dira pourquoi s’il refuse (le rapport le montrera).')) { noter('⛔ ' + SANS_JETON, 'ko'); return; }
      sansJeton = true; noter('Essai SANS jeton, sur ta confirmation.');
      r1 = await requete('POST', `https://api.${p.d}/messaging/main/inquiries`, { item_ids: [Number(choisi.item)], receiver_id: Number(choisi.user) }, { sansJeton });
    }
    noter(`1. conversation : HTTP ${r1.status} · forme ${formeJson(r1.json).slice(0, 240)}${erreurVinted(r1)}${r1.texte ? ' · ' + r1.texte.slice(0, 120) : ''}`, r1.ok ? 'ok' : 'ko');
    let f = frein(r1); if (f) { noter('⛔ ' + f, 'ko'); return; }
    const conv = chercher(r1.json, (k, v) => typeof v === 'string' && UUID.test(v) && /^(id|uuid|conversation_id|conversation_uuid)$/.test(k));
    if (!r1.ok || !conv) { noter('❌ Pas de conversation créée : rien d’autre n’est parti. Copie le rapport.', 'ko'); return; }
    await noterEnvoye(choisi.cle, { conv });
    await pause(1500, 3500);
    // 2. La transaction de la conversation.
    const r2 = await requete('GET', `https://api.${p.d}/messaging/main/conversations/${conv}`);
    noter(`2. conversation lue : HTTP ${r2.status} · forme ${formeJson(r2.json).slice(0, 240)}`, r2.ok ? 'ok' : 'ko');
    f = frein(r2); if (f) { noter('⛔ ' + f, 'ko'); return; }
    const tx = chercher(r2.json, (k, v) => (k === 'transaction_id' && /^\d+$/.test(String(v))) || (k === 'transaction' && v && typeof v === 'object' && /^\d+$/.test(String(v.id))));
    const txId = tx && typeof tx === 'object' ? String(tx.id) : (tx != null ? String(tx) : '');
    // 3. L'offre (si un prix est donné) : jamais le message d'abord si l'offre était voulue et n'a pas de transaction.
    if (p.prix) {
      if (!txId) { noter('❌ Offre voulue mais aucune transaction dans la conversation : rien d’autre ne part.', 'ko'); return; }
      await pause(1500, 3500);
      const r3 = await requete('POST', `https://www.${p.d}/api/v2/transactions/${txId}/offers`, { offer: { currency: 'EUR', price: p.prix } }, { sansJeton });
      if (r3.pasDeJeton) { noter('⛔ ' + SANS_JETON, 'ko'); return; }
      noter(`3. offre ${p.prix} € : HTTP ${r3.status} · forme ${formeJson(r3.json).slice(0, 200)}${erreurVinted(r3)}${r3.texte ? ' · ' + r3.texte.slice(0, 120) : ''}`, r3.ok ? 'ok' : 'ko');
      f = frein(r3); if (f) { noter('⛔ ' + f, 'ko'); return; }
      if (r3.ok) await noterEnvoye(choisi.cle, { offre: p.prix });
      await pause(2000, 4000);
    } else noter(`3. pas d’offre (transaction ${txId ? 'trouvée' : 'absente'})`);
    // 4. Le message.
    const r4 = await requete('POST', `https://api.${p.d}/messaging/main/conversations/${conv}/replies`, { content: p.texte, is_personal_data_sharing_check_skipped: false, photo_temp_uuids: null }, { sansJeton });
    if (r4.pasDeJeton) { noter('⛔ ' + SANS_JETON, 'ko'); return; }
    noter(`4. message : HTTP ${r4.status} · forme ${formeJson(r4.json).slice(0, 200)}${erreurVinted(r4)}${r4.texte ? ' · ' + r4.texte.slice(0, 120) : ''}`, r4.ok ? 'ok' : 'ko');
    f = frein(r4); if (f) { noter('⛔ ' + f, 'ko'); return; }
    if (r4.ok) await noterEnvoye(choisi.cle, { message: true });
    await pause(1500, 3000);
    // 5. La preuve : le message relu dans la conversation.
    const r5 = await requete('GET', `https://api.${p.d}/messaging/main/conversations/${conv}`);
    const debut = p.texte.slice(0, 30);
    const vu = JSON.stringify(r5.json || '').includes(debut.replace(/"/g, '\\"'));
    noter(vu ? '✅ ENVOYÉ : le message est VU dans la conversation.' : `❌ Le message n’est PAS vu dans la conversation relue (HTTP ${r5.status}). Copie le rapport.`, vu ? 'ok' : 'ko');
    if (vu) { choisi.deja = true; afficherListe(); }
  } finally { enCours = false; $('tester').disabled = !choisi; $('envoyer').disabled = !choisi || !!(choisi && choisi.deja); }
}

$('lire').addEventListener('click', () => lireFavoris().catch((e) => noter('❌ ' + (e && e.message || e), 'ko')));
$('tester').addEventListener('click', () => tester().catch((e) => noter('❌ ' + (e && e.message || e), 'ko')));
$('envoyer').addEventListener('click', () => envoyer().catch((e) => noter('❌ ' + (e && e.message || e), 'ko')));
$('copier').addEventListener('click', async () => { try { await navigator.clipboard.writeText(['VRM Favoris Test ' + chrome.runtime.getManifest().version, ...journal].join('\n')); noter('Rapport copié : colle-le dans ta conversation avec Claude.', 'ok'); } catch (_) { noter('Copie impossible : sélectionne le texte à la main.', 'ko'); } });
