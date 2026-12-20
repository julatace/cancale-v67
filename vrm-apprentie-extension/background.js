// ════════════════════════════════════════════════════════════════════════════
//  VRM APPRENTIE — LE FOND. Il tient l'enregistrement (dans chrome.storage.local : un service worker MV3 ne garde
//  rien en mémoire plus de 30 s, CLAUDE.md §4.9), la pastille du bouton, et la liste des gestes appris.
//  ⚠️ Il ne parle à AUCUN site, n'ouvre aucune requête : il ouvre seulement, sur SON toucher, l'onglet de dépôt
//     (« Apprendre Leboncoin ») et, quand un geste est appris, il le confie à l'onglet vrm.center (pont-vrm.js), où
//     l'app VRM — avec SA session — l'écrit dans la ligne dédiée `vrm_gestes_appris` (jamais `main`).
// ════════════════════════════════════════════════════════════════════════════
importScripts('regle.js');
const R = self.VrmApprentieRegle;
const OUTIL = chrome.runtime.getManifest().version;
const ENREG = 'apprentieEnreg', DRAPEAU = 'apprentieDrapeau', GESTES = 'apprentieGestes';
const MAX_ETAPES = 400, MAX_REQ = 300, MAX_GESTES = 20, MAX_MS = 45 * 60000;

// Une écriture à la fois (deux messages de la page arrivent ensemble : aucun ne doit écraser l'autre).
let file = Promise.resolve();
const enFile = (f) => { const p = file.then(f, f); file = p.catch(() => {}); return p; };
const lire = async (k) => { try { return (await chrome.storage.local.get(k))[k] || null; } catch (_) { return null; } };
const poser = (o) => chrome.storage.local.set(o);
// Un objet relu du stockage n'a plus le même ordre de clés : on compare une forme triée.
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, c) => { o[c] = x[c]; return o; }, {}) : x));

async function badge(d) {
  try {
    if (d && d.actif) { await chrome.action.setBadgeBackgroundColor({ color: '#0F6B4C' }); await chrome.action.setBadgeText({ text: String(Math.min(999, d.n || 0)) || '•' }); await chrome.action.setTitle({ title: 'VRM Apprentie — Enregistrement en cours' }); }
    else { await chrome.action.setBadgeText({ text: '' }); await chrome.action.setTitle({ title: 'VRM Apprentie' }); }
  } catch (_) {}
}

async function commencer(site) {
  if (!R.SITES[site]) return { ok: false, raison: 'site' };
  const deja = await lire(DRAPEAU);
  if (deja && deja.actif) return { ok: false, raison: 'deja' };
  const tab = await chrome.tabs.create({ url: R.SITES[site].depart, active: true });
  const debut = Date.now();
  const d = { actif: true, site, tabId: tab.id, debut, n: 0, envoye: false, dernier: '' };
  await poser({ [ENREG]: { site, debut, depart: R.formePage(R.SITES[site].depart), etapes: [], requetes: [], dernierT: debut, fin: { confirmation: {} } }, [DRAPEAU]: d });
  await badge(d);
  try { chrome.alarms.create('apprentie-fin', { when: debut + MAX_MS }); } catch (_) {}
  return { ok: true };
}

const NOM_ACTION = { page: 'Page', cliquer: 'Toucher', saisir: 'Écrire', choisir: 'Choisir', cocher: 'Cocher', televerser: 'Ajouter des photos', deposer: 'Glisser des photos', envoyer: 'Publier' };
const NOM_GENRE = { prix: 'le prix', titre: 'le titre', description: 'la description', photos: 'les photos', taille: 'la taille', marque: 'la marque', etat: 'l’état', categorie: 'la catégorie', couleur: 'la couleur', matiere: 'la matière', modele: 'le modèle', livraison: 'la livraison', sensible: 'un champ privé (rien gardé)' };
function phrase(e) {
  const a = NOM_ACTION[e.action] || 'Geste';
  if (e.action === 'page') return 'Nouvelle page';
  if (e.genre && NOM_GENRE[e.genre]) return a + ' ' + NOM_GENRE[e.genre];
  const t = e.cible && e.cible.sig && e.cible.sig.texte;
  return t ? a + ' « ' + t + ' »' : a;
}

async function ajouter(sender, quoi, x, t) {
  return enFile(async () => {
    const d = await lire(DRAPEAU);
    if (!d || !d.actif || !sender.tab || sender.tab.id !== d.tabId) return { ok: false };
    const s = await lire(ENREG);
    if (!s) return { ok: false };
    const tt = Number.isFinite(Number(t)) ? Number(t) : Date.now();
    if (quoi === 'etape' || quoi === 'page') {
      const e = quoi === 'page' ? { action: 'page', page: x, genre: 'texte' } : x;
      const der = s.etapes[s.etapes.length - 1];
      if (quoi === 'page' && der && der.action === 'page' && der.page === x) return { ok: true, n: d.n };   // même page : rien de neuf
      // La fiche ne garde que ce qui passe la règle (rebâtie champ par champ).
      const sure = R.etapeSure(Object.assign({}, e, { attente: Object.assign({}, e.attente || {}, { ms: tt - (s.dernierT || s.debut), navigation: quoi === 'page' }) }), s.etapes.length + 1);
      if (!sure) return { ok: true, n: d.n };
      if (s.etapes.length >= MAX_ETAPES) return { ok: false, n: d.n };
      // Le même champ repris aussitôt (une liste parcourue au clavier, une case recochée) : seul le DERNIER état compte.
      const memeChamp = der && der.action === sure.action && ['choisir', 'saisir', 'cocher', 'televerser'].includes(sure.action) && canon(der.cible) === canon(sure.cible);
      if (memeChamp) { sure.n = der.n; sure.attente = der.attente; s.etapes[s.etapes.length - 1] = sure; }
      else s.etapes.push(sure);
      s.dernierT = tt;
      if (sure.action === 'envoyer') d.envoye = true;
      d.n = s.etapes.filter((z) => z.action !== 'page').length;
      if (sure.action !== 'page') d.dernier = phrase(sure);
    } else if (quoi === 'requete') {
      const q = R.requeteSure(Object.assign({}, x, { apres: s.etapes.length ? s.etapes[s.etapes.length - 1].n : 0 }));
      if (!q || s.requetes.length >= MAX_REQ) return { ok: true, n: d.n };
      s.requetes.push(q);
      d.reqs = s.requetes.length;
    } else if (quoi === 'confirmation') {
      if (d.envoye) s.fin.confirmation = { page: String(x.page || ''), titre: String(x.titre || ''), vue: true };
    }
    await poser({ [ENREG]: s, [DRAPEAU]: d });
    await badge(d);
    return { ok: true, n: d.n };
  });
}

async function finir(raison) {
  return enFile(async () => {
    const d = await lire(DRAPEAU);
    const s = await lire(ENREG);
    if (!d || !d.actif || !s) return { ok: false };
    const fiche = R.ficheSure({ format: R.FORMAT, site: s.site, id: 'g-' + s.debut.toString(36), appris: new Date().toISOString(), duree: Date.now() - s.debut, outil: OUTIL, depart: s.depart, etapes: s.etapes, requetes: s.requetes, fin: s.fin });
    const gestes = (await lire(GESTES)) || [];
    let garde = null;
    if (fiche && fiche.etapes.some((e) => e.action !== 'page')) {
      garde = { fiche, envoye: false, raison: raison || 'stop' };
      gestes.unshift(garde);
    }
    await poser({ [GESTES]: gestes.slice(0, MAX_GESTES), [DRAPEAU]: { actif: false, site: s.site, n: d.n, fini: garde ? garde.fiche.id : null, complet: !!(garde && garde.fiche.resume.complet), raison: raison || 'stop' } });
    await chrome.storage.local.remove(ENREG);
    await badge(null);
    try { chrome.alarms.clear('apprentie-fin'); } catch (_) {}
    if (garde) synchroniser();
    return { ok: true, id: garde ? garde.fiche.id : null };
  });
}

// Confier les gestes pas encore rangés à l'onglet vrm.center ouvert (pont-vrm.js) ; aucun onglet ⇒ ils attendent.
async function synchroniser(ouvrir) {
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: 'https://vrm.center/*' }); } catch (_) { tabs = []; }
  if (!tabs.length && ouvrir) { try { await chrome.tabs.create({ url: 'https://vrm.center/', active: true }); } catch (_) {} return { ok: true, ouvert: true }; }
  for (const t of tabs) { try { chrome.tabs.sendMessage(t.id, { type: 'synchroniser' }, () => void chrome.runtime.lastError); } catch (_) {} }
  return { ok: true, onglets: tabs.length };
}

chrome.runtime.onMessage.addListener((m, sender, rep) => {
  (async () => {
    if (!m || typeof m !== 'object') return null;
    const deLExtension = sender.id === chrome.runtime.id && String(sender.url || '').startsWith(chrome.runtime.getURL('popup.html'));   // le panneau, seul
    switch (m.type) {
      case 'etat': { const d = await lire(DRAPEAU); return d ? Object.assign({}, d, { moi: !!(sender.tab && sender.tab.id === d.tabId) }) : { actif: false }; }
      case 'etape': return ajouter(sender, 'etape', m.etape, m.t);
      case 'page': return ajouter(sender, 'page', String(m.page || ''), m.t);
      case 'requete': return ajouter(sender, 'requete', m.q, m.t);
      case 'confirmation': return ajouter(sender, 'confirmation', m, Date.now());
      case 'commencer': return deLExtension ? commencer(m.site) : { ok: false };
      case 'arreter': return deLExtension ? finir('stop') : { ok: false };
      case 'oublierFin': { if (!deLExtension) return { ok: false }; const d = await lire(DRAPEAU); if (d && !d.actif) await chrome.storage.local.remove(DRAPEAU); return { ok: true }; }
      case 'envoyerVrm': return deLExtension ? synchroniser(true) : { ok: false };
      case 'supprimer': { if (!deLExtension) return { ok: false }; return enFile(async () => { const g = ((await lire(GESTES)) || []).filter((x) => x.fiche.id !== m.id); await poser({ [GESTES]: g }); return { ok: true }; }); }
      // Le pont de vrm.center : seulement depuis un onglet https://vrm.center.
      case 'aRanger': {
        if (!sender.tab || !/^https:\/\/vrm\.center\//.test(String(sender.url || ''))) return { gestes: [] };
        const g = (await lire(GESTES)) || [];
        return { gestes: g.filter((x) => !x.envoye).map((x) => x.fiche) };
      }
      case 'ranges': {
        if (!sender.tab || !/^https:\/\/vrm\.center\//.test(String(sender.url || ''))) return { ok: false };
        const ids = Array.isArray(m.ids) ? m.ids.map(String) : [];
        return enFile(async () => { const g = (await lire(GESTES)) || []; for (const x of g) if (ids.includes(x.fiche.id)) { x.envoye = true; x.envoyeAt = Date.now(); } await poser({ [GESTES]: g }); return { ok: true }; });
      }
      default: return null;
    }
  })().then((r) => { try { rep(r); } catch (_) {} }, () => { try { rep(null); } catch (_) {} });
  return true;
});
// L'onglet d'apprentissage fermé : l'enregistrement s'arrête (ce qui est appris est gardé).
chrome.tabs.onRemoved.addListener(async (id) => { const d = await lire(DRAPEAU); if (d && d.actif && d.tabId === id) finir('onglet-ferme'); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'apprentie-fin') finir('delai'); });
chrome.runtime.onStartup.addListener(async () => { badge(await lire(DRAPEAU)); });
