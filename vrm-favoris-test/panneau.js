// VRM Favoris Test 0.2.0 (5 déc. 2026, Julien : « ça marche pas, donne-moi une extension qui marche »). On abandonne l'envoi par
// requête et la chasse au jeton : l'envoi passe PAR LA PAGE, comme une personne.
//   1. « Lire mes favoris » : la cloche de Vinted (une LECTURE), chaque favori reconnu par le lien de sa notification ;
//   2. « Envoyer » (SON clic, UN favori) : l'onglet vinted.fr va sur la page du favori (le lien de la notification), le champ du
//      message est trouvé (vrm-trouver.js, la couche de repérage de l'extension VRM), le message y est TAPÉ, « Envoyer » est
//      CLIQUÉ ; c'est la page de Vinted qui envoie sa requête, avec son jeton. L'extension n'envoie AUCUNE requête d'écriture ;
//   3. « ✅ ENVOYÉ » seulement si le message est VU dans la conversation (le texte apparu hors du champ, le champ vidé).
// Garde-fous : un favori par clic, jamais deux fois le même depuis ce navigateur, arrêt à la vérification (captcha).
// Le mode « Enregistrer mes gestes » (rec-page.js, rec-pont.js) : la FORME seulement, jamais une valeur.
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
const formeJson = (j, n = 0) => {
  if (j === null || typeof j !== 'object') return typeof j;
  if (Array.isArray(j)) return `[${j.length}]${j.length ? formeJson(j[0], n + 1) : ''}`;
  if (n > 2) return '{…}';
  return '{' + Object.keys(j).slice(0, 14).map((k) => `${k}:${formeJson(j[k], n + 1)}`).join(',') + '}';
};

async function trouverOnglet() {
  const tabs = await chrome.tabs.query({ url: ['https://www.vinted.fr/*', 'https://www.vinted.com/*', 'https://www.vinted.it/*', 'https://www.vinted.de/*'] });
  if (!tabs.length) return null;
  const t = tabs.find((x) => x.active) || tabs[0];
  return { id: t.id, domaine: new URL(t.url).hostname.replace(/^www\./, '') };
}
// Une LECTURE depuis la page (la cloche) : cookies de la page ; aucun corps, aucune écriture.
async function lirePage(url) {
  const res = await chrome.scripting.executeScript({ target: { tabId: onglet.id }, world: 'MAIN', args: [url], func: async (u) => {
    try { const r = await fetch(u, { credentials: 'include', headers: { accept: 'application/json, text/plain, */*' } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (_) {} return { status: r.status, ok: r.ok, json: j }; }
    catch (e) { return { status: 0, ok: false, erreur: String(e && e.message || e).slice(0, 120) }; }
  } });
  return (res && res[0] && res[0].result) || { status: 0, ok: false };
}

// L'identité et le CHEMIN de la page d'un favori, lus dans le lien de sa notification ; jamais deviné.
function favoriDuLien(link) {
  try {
    const s = String(link || '');
    const app = /^vinted[a-z]{0,4}:\/\/messaging\?(.+)$/i.exec(s);
    if (app) { const q = new URLSearchParams(app[1]); const it = q.get('item_id'), us = q.get('user_id'); return /^\d+$/.test(it || '') && /^\d+$/.test(us || '') ? { item: it, user: us, chemin: `/items/${it}/want_it/new?offering_id=${us}` } : null; }
    const u = new URL(s, 'https://www.vinted.fr');
    const m = /^\/items\/(\d+)(?:-[^/]*)?\/want_it(?:\/new)?\/?$/.exec(u.pathname); if (!m) return null;
    const us = u.searchParams.get('offering_id') || u.searchParams.get('receiver_id') || u.searchParams.get('user_id');
    return /^\d+$/.test(us || '') ? { item: m[1], user: us, chemin: u.pathname + u.search } : null;
  } catch (_) { return null; }
}
const DEJA = 'vrmTestFavorisEnvoyes';
async function dejaEnvoye(cle) { const m = (await chrome.storage.local.get(DEJA))[DEJA] || {}; return m[cle] || null; }
async function noterEnvoye(cle, quoi) { const m = (await chrome.storage.local.get(DEJA))[DEJA] || {}; m[cle] = Object.assign({ at: new Date().toISOString() }, m[cle], quoi); await chrome.storage.local.set({ [DEJA]: m }); }

function afficherListe() {
  const ul = $('liste'); ul.textContent = '';
  for (const f of favoris) {
    const li = document.createElement('li'); li.setAttribute('role', 'option'); li.tabIndex = 0; li.setAttribute('aria-selected', choisi === f ? 'true' : 'false');
    const t = document.createElement('span'); t.className = 't'; t.textContent = f.texte || `article ${f.item}`;
    const q = document.createElement('span'); q.className = 'q'; q.textContent = f.deja ? 'déjà envoyé' : '';
    li.append(t, q);
    const prendre = () => { choisi = f; afficherListe(); $('envoyer').disabled = !!f.deja; };
    li.addEventListener('click', prendre); li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prendre(); } });
    ul.appendChild(li);
  }
}

async function lireFavoris() {
  onglet = await trouverOnglet();
  if (!onglet) { noter('❌ Aucun onglet vinted.fr ouvert. Ouvre vinted.fr (connecté), puis réessaie.', 'ko'); return; }
  $('compte').textContent = onglet.domaine;
  const r = await lirePage(`https://api.${onglet.domaine}/inbox-notifications/v1/notifications?page=1&per_page=40`);
  noter(`cloche : HTTP ${r.status} · forme ${formeJson(r.json).slice(0, 160)}`, r.ok ? 'ok' : 'ko');
  if (!r.ok) { noter('❌ La cloche n’a pas pu être lue. Copie le rapport et envoie-le.', 'ko'); return; }
  const l = (r.json && r.json.notifications) || [];
  favoris = [];
  for (const n of l) {
    const f = favoriDuLien(n && n.link); if (!f) continue;
    const texte = String((n && (n.body || n.title)) || '').replace(/<[^>]+>/g, '').slice(0, 120);
    const cle = `${onglet.domaine}:${f.item}:${f.user}`;
    favoris.push({ ...f, texte, cle, deja: !!(await dejaEnvoye(cle)) });
  }
  noter(`${l.length} notifications, ${favoris.length} favoris reconnus.`, favoris.length ? 'ok' : 'ko');
  choisi = null; $('envoyer').disabled = true; afficherListe();
}

// L'onglet va sur une adresse et on attend que la page soit CHARGÉE (jamais un délai fixe seul).
function allerEtAttendre(tabId, url) {
  return new Promise((ok) => {
    let fini = false; const fin = (v) => { if (fini) return; fini = true; chrome.tabs.onUpdated.removeListener(ecoute); clearTimeout(t); ok(v); };
    const ecoute = (id, info) => { if (id === tabId && info.status === 'complete') fin(true); };
    const t = setTimeout(() => fin(false), 30000);
    chrome.tabs.onUpdated.addListener(ecoute);
    chrome.tabs.update(tabId, { url }).catch(() => fin(false));
  });
}

// LE GESTE, dans la page (monde MAIN) : trouver le champ, taper, trouver « Envoyer », cliquer, puis VOIR le message dans le fil.
// Aucune requête : c'est la page de Vinted qui envoie la sienne.
async function gesteDansLaPage(texte) {
  const res = await chrome.scripting.executeScript({ target: { tabId: onglet.id }, world: 'MAIN', args: [texte], func: async (txt) => {
    const T = globalThis.__vrmTrouver; if (!T) return { etape: 'repérage', ok: false, raison: 'vrm-trouver absent' };
    const captcha = () => !!document.querySelector('iframe[src*="captcha" i], iframe[src*="datadome" i], #ddv1-captcha-container');
    const debut = txt.slice(0, 30);
    // 1. Le champ du message.
    const c = await T.attendre('champMessage', {}, 15000, captcha);
    if (c.captcha) return { etape: 'champ', ok: false, raison: 'captcha' };
    if (!c.el) return { etape: 'champ', ok: false, raison: c.ambigu ? 'plusieurs champs possibles' : 'champ du message introuvable', essais: (c.essais || []).map((e) => `${e.s}:${e.n}`).join(' ') };
    const champ = c.el;
    // 2. Taper (comme le clavier : insertText déclenche les écouteurs de la page).
    champ.focus();
    try { if (champ.isContentEditable) { document.getSelection().selectAllChildren(champ); } else { champ.select && champ.select(); } } catch (_) {}
    let tape = false;
    try { tape = document.execCommand('insertText', false, txt); } catch (_) {}
    const valeur = () => (champ.isContentEditable ? champ.innerText : champ.value) || '';
    if (!tape || !valeur().includes(debut)) {
      try { const proto = champ.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; const set = Object.getOwnPropertyDescriptor(proto, 'value').set; set.call(champ, txt); champ.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    }
    if (!valeur().includes(debut)) return { etape: 'frappe', ok: false, raison: 'le texte n’est pas entré dans le champ' };
    await new Promise((ok) => setTimeout(ok, 600 + Math.round(Math.random() * 900)));
    // 3. « Envoyer », celui du formulaire de CE champ.
    const b = await T.attendre('envoyer', { champ }, 8000, captcha);
    if (b.captcha) return { etape: 'bouton', ok: false, raison: 'captcha' };
    if (!b.el) return { etape: 'bouton', ok: false, raison: b.ambigu ? 'plusieurs boutons possibles' : 'bouton Envoyer introuvable', essais: (b.essais || []).map((e) => `${e.s}:${e.n}`).join(' ') };
    b.el.click();
    // 4. La preuve : le message VU dans le fil (hors du champ), le champ vidé.
    const finVu = Date.now() + 15000;
    while (Date.now() < finVu) {
      if (captcha()) return { etape: 'preuve', ok: false, raison: 'captcha' };
      const champVide = !valeur().includes(debut);
      const vuDansFil = [...document.querySelectorAll('body *')].some((el) => el !== champ && !champ.contains(el) && !el.contains(champ) && el.children.length === 0 && String(el.textContent || '').includes(debut));
      if (vuDansFil && champVide) return { etape: 'preuve', ok: true, vu: true };
      await new Promise((ok) => setTimeout(ok, 400));
    }
    return { etape: 'preuve', ok: false, raison: 'message pas vu dans la conversation' };
  } });
  return (res && res[0] && res[0].result) || { etape: '?', ok: false, raison: 'pas de réponse de la page' };
}

async function envoyer() {
  if (!choisi || !onglet || enCours) return;
  const texte = String($('message').value || '').trim();
  if (!texte) { noter('❌ Le message est vide.', 'ko'); return; }
  if (await dejaEnvoye(choisi.cle)) { noter('⛔ Déjà envoyé à ce favori depuis ce navigateur : rien ne repart.', 'ko'); return; }
  if (!confirm('Envoyer ce message à ce favori, par la page vinted.fr ?')) return;
  enCours = true; $('envoyer').disabled = true;
  try {
    noter(`── ENVOI PAR LA PAGE · article ${choisi.item} · personne ${choisi.user}`);
    const ok = await allerEtAttendre(onglet.id, `https://www.${onglet.domaine}${choisi.chemin}`);
    noter(`1. page du favori : ${ok ? 'chargée' : 'pas chargée en 30 s'}`, ok ? 'ok' : 'ko');
    if (!ok) return;
    await new Promise((r) => setTimeout(r, 1200 + Math.round(Math.random() * 1200)));   // la page de Vinted finit de se construire
    await chrome.scripting.executeScript({ target: { tabId: onglet.id }, world: 'MAIN', files: ['vrm-trouver.js'] });
    const r = await gesteDansLaPage(texte);
    if (r.ok && r.vu) { await noterEnvoye(choisi.cle, { message: true }); choisi.deja = true; afficherListe(); noter('2. champ trouvé, message tapé · 3. « Envoyer » cliqué', 'ok'); noter('✅ ENVOYÉ : le message est VU dans la conversation.', 'ok'); return; }
    if (r.raison === 'captcha') { noter('⛔ Vinted demande une vérification : fais-la sur vinted.fr, puis réessaie. ' + `(étape ${r.etape})`, 'ko'); return; }
    noter(`❌ Pas envoyé — étape « ${r.etape} » : ${r.raison}${r.essais ? ' · essais ' + r.essais : ''}. Fais l’envoi à la main avec « Enregistrer mes gestes » allumé, puis copie les deux rapports.`, 'ko');
    if (r.etape === 'preuve') await noterEnvoye(choisi.cle, { aVerifier: true });   // « Envoyer » a été cliqué : jamais renvoyé sans vérifier
  } catch (e) { noter('❌ ' + (e && e.message || e), 'ko'); }
  finally { enCours = false; $('envoyer').disabled = !choisi || !!(choisi && choisi.deja); }
}

$('lire').addEventListener('click', () => lireFavoris().catch((e) => noter('❌ ' + (e && e.message || e), 'ko')));
$('envoyer').addEventListener('click', () => envoyer());
$('copier').addEventListener('click', async () => { try { await navigator.clipboard.writeText(['VRM Favoris Test ' + chrome.runtime.getManifest().version, ...journal].join('\n')); noter('Rapport copié.', 'ok'); } catch (_) { noter('Copie impossible : sélectionne le texte à la main.', 'ko'); } });

// ── ENREGISTRER MES GESTES (la forme seulement) ──
function ligneRec(e) {
  const t = `${String(e.n).padStart(3, ' ')}  +${e.t}s  `;
  switch (e.type) {
    case 'requête': return `${t}REQUÊTE ${e.via} ${e.m} ${e.chemin}\n        en-têtes : ${(e.entetes || []).join(', ') || '—'}${e.corps ? `\n        corps : ${e.corps}` : ''}\n        réponse : ${e.statut} ${e.reponse || ''}`;
    case 'clic': return `${t}CLIC ${e.role}${e.libelle ? ` « ${e.libelle} »` : ''} ${e.selecteur}${e.lien ? ` → ${e.lien}` : ''}  (page ${e.page})`;
    case 'saisie': return `${t}SAISIE ${e.champ}${e.libelle ? ` « ${e.libelle} »` : ''} : ${e.longueur} caractères  (page ${e.page})`;
    case 'navigation': return `${t}NAVIGATION → ${e.page}`;
    case 'page': return `${t}PAGE ${e.page}${e.chargee ? ' (chargée)' : ''}`;
    case 'jeton': return `${t}JETON — où il est lisible :\n        ` + (e.sources || []).join('\n        ');
    default: return `${t}${e.type}`;
  }
}
async function rapportRec() { const { vrmRecJournal } = await chrome.storage.local.get('vrmRecJournal'); const j = Array.isArray(vrmRecJournal) ? vrmRecJournal : []; return [`Enregistrement VRM Favoris Test ${chrome.runtime.getManifest().version} · ${j.length} événements`, ...j.map(ligneRec)].join('\n'); }
async function rafraichirRec() {
  const { vrmRecActif } = await chrome.storage.local.get('vrmRecActif');
  $('recEtat').textContent = vrmRecActif ? '● Enregistrement en cours' : 'Arrêté'; $('recEtat').dataset.actif = vrmRecActif ? '1' : '0';
  $('recDemarrer').disabled = !!vrmRecActif; $('recArreter').disabled = !vrmRecActif;
  $('recApercu').textContent = await rapportRec();
}
$('recDemarrer').addEventListener('click', async () => { await chrome.storage.local.set({ vrmRecJournal: [], vrmRecActif: true }); rafraichirRec(); });
$('recArreter').addEventListener('click', async () => { await chrome.storage.local.set({ vrmRecActif: false }); rafraichirRec(); });
$('recCopier').addEventListener('click', async () => { try { await navigator.clipboard.writeText(await rapportRec()); $('recEtat').textContent += ' · copié'; } catch (_) {} });
chrome.storage.onChanged.addListener((c) => { if (c.vrmRecJournal || c.vrmRecActif) rafraichirRec(); });
rafraichirRec();
