// ═══════════════════════════════════════════════════════════════════════════
// « gmial.com → gmail.com ? » — L'ADRESSE MAL TAPÉE À L'INSCRIPTION (24 déc. 2026, proposition 271)
// ═══════════════════════════════════════════════════════════════════════════
// Une adresse fausse, c'est un client qui ne reçoit jamais son lien de confirmation, croit que VRM ne marche pas et ne
// revient pas. Sous le champ « Adresse e-mail » (inscription, mot de passe oublié), une PROPOSITION : « Tu voulais dire
// julie@gmail.com ? » — SON toucher la pose ; rien n'est jamais corrigé seul, rien n'est bloqué (une adresse rare mais
// juste passe telle quelle).
// LA RÈGLE (« pas su » ne vaut pas « oui », CLAUDE.md §5 — mieux vaut aucune proposition qu'une fausse) :
//   · seul le DOMAINE (après @) est regardé ; la partie avant @ n'est jamais touchée ;
//   · un domaine CONNU (la liste ci-dessous) ⇒ rien ;
//   · une faute connue (`FAUTES`, ex. « gmail.fr », qui n'existe pas chez Google) ⇒ sa correction ;
//   · sinon, le domaine connu le plus proche à 1 ou 2 lettres près (insertion, suppression, remplacement, deux lettres
//     inversées) — et seulement s'il est SEUL à cette distance : deux candidats ⇒ rien (on ne devine pas) ;
//   · domaine trop court (moins de 5 caractères) ou sans point ⇒ rien (il est encore en train de taper).
// JS pur : scripts/audit-propositions-251.cjs l'exécute (et le mute).
// ═══════════════════════════════════════════════════════════════════════════

export const DOMAINES_CONNUS = Object.freeze([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.fr', 'hotmail.it', 'hotmail.es', 'hotmail.de', 'hotmail.co.uk',
  'outlook.com', 'outlook.fr', 'outlook.es', 'outlook.it', 'outlook.de', 'live.com', 'live.fr', 'live.it', 'live.de', 'live.es', 'live.co.uk', 'msn.com',
  'yahoo.com', 'yahoo.fr', 'yahoo.it', 'yahoo.es', 'yahoo.de', 'yahoo.co.uk', 'ymail.com',
  'icloud.com', 'me.com', 'mac.com', 'orange.fr', 'wanadoo.fr', 'free.fr', 'sfr.fr', 'neuf.fr', 'laposte.net',
  'bbox.fr', 'numericable.fr', 'aliceadsl.fr', 'club-internet.fr', 'gmx.fr', 'gmx.de', 'gmx.net', 'gmx.com', 'web.de',
  'orange.be', 'hotmail.be', 'live.be', 'yahoo.be', 'telenet.be', 'proximus.be', 't-online.de', 'libero.it', 'virgilio.it', 'tiscali.it', 'alice.it', 'tin.it', 'telefonica.net', 'protonmail.com',
  'proton.me', 'aol.com', 'aol.fr', 'mail.com', 'zoho.com', 'skynet.be', 'bluewin.ch',
]);

// Des fautes fréquentes qui ne sont PAS des domaines de messagerie (ou qui l'étaient) : la correction est sûre.
export const FAUTES = Object.freeze({
  'gmail.fr': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.cmo': 'gmail.com', 'gmail.comm': 'gmail.com', 'gamil.com': 'gmail.com',
  'hotmail.con': 'hotmail.com', 'hotmal.fr': 'hotmail.fr', 'hotmial.fr': 'hotmail.fr', 'icloud.fr': 'icloud.com',
  'iclou.com': 'icloud.com', 'outlok.fr': 'outlook.fr', 'yahou.fr': 'yahoo.fr', 'orange.com': 'orange.fr',
});

// Distance de Damerau (restreinte) : insertion, suppression, remplacement, deux lettres voisines inversées.
export function distance(a, b) {
  const x = String(a), y = String(b);
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...new Array(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      const c = x[i - 1] === y[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[x.length][y.length];
}

export const DISTANCE_MAX = 2;

// Rend l'adresse proposée (même partie avant @, domaine corrigé) ou `null` (rien à proposer).
export function suggestionEmail(saisie) {
  const s = String(saisie == null ? '' : saisie).trim();
  const at = s.lastIndexOf('@');
  if (at < 1 || at !== s.indexOf('@')) return null;
  const local = s.slice(0, at), domaine = s.slice(at + 1).toLowerCase();
  if (domaine.length < 5 || !/^[a-z0-9.-]+$/.test(domaine) || !domaine.includes('.') || /\.$/.test(domaine)) return null;
  if (DOMAINES_CONNUS.includes(domaine)) return null;
  if (Object.prototype.hasOwnProperty.call(FAUTES, domaine)) return `${local}@${FAUTES[domaine]}`;
  let meilleur = null, dMin = Infinity, ex = false;
  for (const c of DOMAINES_CONNUS) {
    if (Math.abs(c.length - domaine.length) > DISTANCE_MAX) continue;
    const dd = distance(domaine, c);
    if (dd < dMin) { dMin = dd; meilleur = c; ex = false; } else if (dd === dMin) ex = true;
  }
  if (!meilleur || dMin < 1 || dMin > DISTANCE_MAX || ex) return null;
  return `${local}@${meilleur}`;
}
