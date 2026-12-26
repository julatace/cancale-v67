// ════════════════════════════════════════════════════════════════════════════
//  LE REGISTRE DES LIENS FIGÉS — sa copie sur l'appareil et SA ligne en base (26 déc. 2026, lot ro-relier)
// ════════════════════════════════════════════════════════════════════════════
// La règle : ./lienFige.js (pure). Ici : lire, écrire, synchroniser.
//   · sur l'appareil : `localStorage.vrm_liens_figes` = { owner, reste, reg } — jamais lu pour un autre vendeur ;
//   · en base : SA ligne `app_data` id `vrm_liens_figes` (owner = le vendeur, `withOwner`), à part de `main` : une panne, une
//     restauration ou une écriture ratée de `main` ne touche pas les liens, et une relecture de `main` ne pèse pas plus.
//   · l'envoi : LIRE puis UNIR puis écrire si la ligne n'a pas bougé (`data.rev`). Une lecture ratée n'écrit RIEN (§5) ; une écriture
//     ratée garde `reste` et repart (retour du réseau, retour au premier plan, prochain lien). L'union ne retire jamais rien : deux
//     appareils en même temps gardent les liens des deux.
// Branché une fois par la coque (`brancherLiens`), le motif de src/fiabilite/rapport.js. Exécuté par scripts/audit-lien-fige.cjs.
import { CLE_LIENS_FIGES, PORTEURS, lireRegistre, registreVide, fusionLiens, memeRegistre, noterCarte } from './lienFige.js';

const B = { url: '', auth: () => ({}), withOwner: (r) => r, owner: () => '', fetcher: null, stock: null, attente: 1200, maintenant: () => Date.now() };
export function brancherLiens(o = {}) { Object.assign(B, o); }
const f = (...a) => (B.fetcher || fetch)(...a);
const stock = () => B.stock || (typeof localStorage !== 'undefined' ? localStorage : null);
let memo = { txt: null, val: null }, minuteur = 0, enVol = null, essais = 0;
const lecteurs = new Set();
const etat = { luA: 0, premierLuA: 0 };
const signaler = () => { for (const fn of [...lecteurs]) { try { fn(); } catch (_) {} } };
export const abonnerLiens = (fn) => { lecteurs.add(fn); return () => { lecteurs.delete(fn); }; };
// L'heure de la dernière lecture réussie de la base (0 : jamais) : « perdu » ne se dit qu'après deux lectures.
export const lectureLiens = () => ({ ...etat });

const boite = () => {
  let txt = null; try { txt = stock().getItem(CLE_LIENS_FIGES); } catch (_) { txt = null; }
  if (memo.val && memo.txt === txt) return memo.val;
  let v = null; try { v = txt ? JSON.parse(txt) : null; } catch (_) { v = null; }
  const val = v && typeof v === 'object' ? { owner: String(v.owner || ''), reste: v.reste === true, reg: lireRegistre(v.reg) } : { owner: '', reste: false, reg: registreVide() };
  memo = { txt, val }; return val;
};
const ranger = (reg, reste) => {
  const val = { owner: B.owner(), reste, reg }; const txt = JSON.stringify(val);
  memo = { txt, val };   // l'écran suit même si le stockage de l'appareil est plein : l'envoi part de la mémoire
  try { stock().setItem(CLE_LIENS_FIGES, txt); } catch (_) { try { memo.txt = stock().getItem(CLE_LIENS_FIGES); } catch (_) {} }
};
export const liensFiges = () => { const b = boite(); return b.owner && b.owner === B.owner() ? b.reg : VIDE; };
const VIDE = registreVide();
export const resteAEnvoyer = () => { const b = boite(); return b.owner === B.owner() && b.reste; };

// Changer le registre par une fonction pure. Rend vrai s'il a changé.
export function modifierLiens(fn) {
  if (!B.owner()) return false;
  const avant = liensFiges(); let apres; try { apres = fn(avant); } catch (_) { return false; }
  if (!apres || apres === avant) return false;
  ranger(apres, true); signaler(); programmer(B.attente); return true;
}
// Appelé par `save` (src/App.jsx) à chaque écriture d'un ancien registre : aucun geste ne peut l'oublier.
export const noterEcriture = (k, avant, apres) => (PORTEURS[k] ? modifierLiens((r) => noterCarte(r, k, avant, apres, { at: B.maintenant() })) : false);
// Les liens d'avant ce registre : ajoutés, jamais ranimés, les anciens registres restent tels quels.
export const amorcerLiens = (cartes) => modifierLiens((r) => { let x = r; for (const k of Object.keys(PORTEURS)) if (cartes && cartes[k]) x = noterCarte(x, k, {}, cartes[k], { at: B.maintenant(), amorce: true }); return x; });

function programmer(ms) { if (typeof setTimeout === 'undefined' || B.sansMinuteur) return; clearTimeout(minuteur); minuteur = setTimeout(() => { minuteur = 0; synchroniserLiens(); }, ms); }

const filtre = () => `&owner=eq.${encodeURIComponent(B.owner())}`;
// `undefined` = lecture ratée · `null` = pas de ligne · l'objet `data`.
async function lireLigne() {
  try {
    const r = await f(`${B.url}/rest/v1/app_data?id=eq.${CLE_LIENS_FIGES}${filtre()}&select=data`, { headers: B.auth(), cache: 'no-store' });
    if (!r.ok) return undefined;
    const j = await r.json(); if (!Array.isArray(j) || j.length > 1) return undefined;
    if (!j[0]) return null;
    const d = j[0].data; return d && typeof d === 'object' && !Array.isArray(d) ? d : undefined;
  } catch (_) { return undefined; }
}
// → 'ok' (écrit) · 'lu' (rien à écrire) · 'ko' (raté : gardé ici, réessayé).
export function synchroniserLiens() {
  if (enVol) return enVol;
  enVol = (async () => {
    const owner = B.owner(); if (!owner || !B.url) return 'ko';
    for (let i = 0; i < 4; i++) {
      const d = await lireLigne();
      if (d === undefined || B.owner() !== owner) return 'ko';
      const ici = liensFiges(), la = lireRegistre(d), uni = fusionLiens(la, ici);
      if (!memeRegistre(uni, ici)) { ranger(uni, boite().reste); signaler(); }
      if (memeRegistre(uni, la)) { ranger(liensFiges(), !memeRegistre(liensFiges(), la)); noterLu(); return 'lu'; }
      const rev0 = d && Number.isSafeInteger(d.rev) && d.rev >= 0 ? d.rev : null;
      const at = new Date(B.maintenant()).toISOString(), data = { ...uni, at, rev: (rev0 || 0) + 1 };
      try {
        let ecrit = false;
        if (d === null) {
          const r = await f(`${B.url}/rest/v1/app_data`, { method: 'POST', headers: { ...B.auth(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([B.withOwner({ id: CLE_LIENS_FIGES, data })]) });
          if (r.ok) ecrit = true; else if (r.status !== 409) return 'ko';
        } else {
          const r = await f(`${B.url}/rest/v1/app_data?id=eq.${CLE_LIENS_FIGES}${filtre()}&${rev0 == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev0}`}&select=id`, { method: 'PATCH', headers: { ...B.auth(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: at }) });
          if (!r.ok) return 'ko';
          const j = await r.json().catch(() => null); if (!Array.isArray(j)) return 'ko';
          ecrit = j.length === 1;
        }
        // Un lien posé pendant l'envoi reste « à envoyer ».
        if (ecrit) { if (B.owner() === owner) ranger(liensFiges(), !memeRegistre(liensFiges(), uni)); noterLu(); return 'ok'; }
      } catch (_) { return 'ko'; }
    }
    return 'ko';
  })().then((r) => {
    enVol = null;
    if (r === 'ko') { if (essais < 6 && B.owner()) programmer(Math.min(60000, 2000 * 2 ** essais++)); } else { essais = 0; if (resteAEnvoyer()) programmer(B.attente); }
    return r;
  }, () => { enVol = null; return 'ko'; });
  return enVol;
}
// La première lecture réussie : les liens d'avant ce registre y entrent (jamais avant — un lien délié ailleurs reviendrait).
const noterLu = () => { etat.luA = B.maintenant(); if (!etat.premierLuA) { etat.premierLuA = etat.luA; if (typeof B.cartes === 'function') { try { amorcerLiens(B.cartes()); } catch (_) {} } } setTimeout(signaler, 0); };
export const oublierLiens = () => { memo = { txt: null, val: null }; clearTimeout(minuteur); minuteur = 0; enVol = null; essais = 0; etat.luA = 0; etat.premierLuA = 0; };
