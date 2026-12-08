// ═══════════════════════════════════════════════════════════════════════════
// LE FOND DE LA PETITE (« VRM Kops ») — 7 déc. (Julien : « fait une intermediaire » ; « juste comme ca si la petite marche
// pas grande on perd pas de temps »)
// ═══════════════════════════════════════════════════════════════════════════
// Ce fichier n'est PAS chargé par l'extension VRM complète (la grande). scripts/zip-extension.cjs (`scripts/_paquet-kops.cjs`)
// fabrique le `background.js` de la petite ainsi :
//   1. `globalThis.VRM_KOPS_SEUL = true;` ;
//   2. de background.js (la MÊME source que la grande), les déclarations dont la lecture de l'outil et la connexion ont
//      besoin — et SEULEMENT elles (un tri par dépendances : rien de Vinted, Leboncoin, Vestiaire, eBay n'y entre) ;
//   3. ce fichier : les remplaçants des fonctions qu'on ne prend pas (déclarés ici, ils ne sont pas tirés de la source),
//      l'aiguillage des messages et les réveils.
// La petite ne fait AUCUNE écriture chez Vinted ni ailleurs : elle lit l'outil de ses comptes d'achat (son droit est
// obligatoire dans SON manifeste : aucun clic « Autoriser ») et range dans la même ligne que la grande. Une seule des deux
// lit à la fois (`tiersBattement`, le tour `kops_lecteur`) ; la petite a la priorité ; l'une s'arrête ⇒ l'autre reprend.

// ── Les remplaçants : ce que la grande fait de plus, la petite ne le fait pas. ─
async function noterDiag(cle) { try { const k = 'vrmKopsDiag'; const o = (await chrome.storage.local.get(k))[k] || {}; const c = String(cle || '').slice(0, 60); o[c] = (Number(o[c]) || 0) + 1; await chrome.storage.local.set({ [k]: o }); } catch (_) {} }
async function mettreCaptureEnFile() { return false; }
async function apresEcritureReussie() {}
async function viderFileCaptures() { return false; }
async function garde() { return { ok: false, code: 'petite' }; }
function majIcone() {}
async function marquerSessionCapte() {}
async function relancerLbcApresSession() {}
function notifierApp() {}
function logActivity() {}
async function visiteApresSession() { return false; }
async function compteVintedIci() { return null; }
async function noterEtatOAuth() {}
function ouvrirVRMDepuis(url) { try { chrome.tabs.create({ url: 'https://vrm.center/', active: true }); } catch (_) {} return Promise.resolve(); }

// ── L'aiguillage : la connexion (la MÊME fenêtre que la grande : popup.html), la lecture de l'outil, sa carte. ─
try {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    const de = msg && msg.from, a = msg && msg.action;
    const rendre = (p, repli) => { Promise.resolve(p).then(sendResponse, () => sendResponse(repli || { ok: false })); return true; };
    // La fenêtre de l'icône (popup.html) : seulement une page de CETTE extension, jamais un onglet.
    const fenetre = de === 'cancale-popup' && !(sender && sender.tab);
    if (fenetre && a === 'etatConnexion') return rendre(etatConnexion());
    if (fenetre && a === 'authEtat') return rendre(authEtat());
    if (fenetre && a === 'authLogin') return rendre(authLogin(msg.email, msg.password, msg.captcha), { ok: false, error: 'Réseau indisponible — réessaie.' });
    if (fenetre && (a === 'authMfaVerif' || a === 'authMfaEtat' || a === 'authMfaAnnuler')) return rendre(a === 'authMfaVerif' ? authMfaVerif(msg.code) : a === 'authMfaEtat' ? authMfaEtat() : authMfaAnnuler(), { ok: false, mfa: a === 'authMfaVerif', error: 'Réseau indisponible — réessaie.' });
    if (fenetre && a === 'authLogout') return rendre(authLogout().then(async (r) => { try { await tiersBattement(); } catch (_) {} return r; }));
    if (fenetre && a === 'renouvelerMaintenant') return rendre(renouvelerMaintenant());
    if (fenetre && a === 'codeVersion') { sendResponse({ ok: true, code: CODE_VERSION }); return true; }
    // Ce que la petite ne sait pas faire (liaison par vrm.center, panneau Vinted, Google / Discord) : un « non » net.
    if (fenetre && ['lierAvecVRM', 'annulerLiaison', 'ouvrirPanneauConnexion', 'ouvrirPanneauAccueil', 'fournisseursConnexion', 'oauthDepart'].includes(a)) { sendResponse({ ok: false, code: 'petite' }); return true; }
    // La carte « comptes d'achat » de la fenêtre : état, mode, « Tout lire ».
    if (fenetre && a === 'tiers') return rendre(tiersCarte({ quoi: msg.quoi, mode: msg.mode }));
    if (fenetre && a === 'tiersParcours') return rendre(tiersParcours(msg, sender));
    // Les pages de l'outil (tiers-relais.js, tiers-parcours.js) : comme dans la grande.
    if (de === 'vrm-tiers' && a === 'forme') return rendre(tiersRecevoirForme(msg, sender));
    if (de === 'vrm-tiers' && (a === 'achats' || a === 'ailleurs')) return rendre(a === 'achats' ? tiersRecevoirAchats(msg, sender) : tiersRecevoirAchats({ ailleurs: msg.hote }, sender));
    if (de === 'vrm-tiers-parcours' && a === 'tiersParcours') return rendre(tiersParcours(msg, sender));
    return false;
  });
} catch (_) {}

// ── Les réveils : la relecture de fond (20–40 min) et le battement du tour (1 min). ─
try {
  chrome.alarms.onAlarm.addListener((al) => {
    if (!al) return;
    if (al.name === TIERS_ALARME) tiersRelectureTick().catch(() => {});
    else if (al.name === TIERS_BATTEMENT) tiersBattement().catch(() => {});
  });
} catch (_) {}
// La petite est en service dès l'installation (droit obligatoire) : scripts posés, réveils armés, premier battement.
try { chrome.runtime.onInstalled.addListener(() => { tiersAccorder().then(() => tiersBattement()).catch(() => {}); }); } catch (_) {}
try { chrome.runtime.onStartup.addListener(() => { tiersBattement().catch(() => {}); }); } catch (_) {}
