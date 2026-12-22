// ═══════════════════════════════════════════════════════════════════════════
// LE SUIVI DE CONNEXION D'UN OUTIL D'ACHAT (Kops, VTools) — module PUR (7 déc., ext. 5.578 `outilsuivi`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « je veux une animation quand on connecte Kops à VRM, un vrai suivi comme avec les extensions
// Vinted ». Les étapes sont tirées des VRAIS événements que l'extension a rangés dans `harvest_{compte VRM}_tiers_suivi`
// (dates et nombres seulement — background.js `tiersSuiviNoter`), des lignes d'achats lues (`resumeTiers`) et des e-mails
// reliés (src/achatsTiersEmails.js) — jamais un minuteur, jamais une étape cochée « pour faire joli ».
//   autorise → page → comptes (N) → achats (N, « sur T » si le parcours a compté les commandes) → emails (N) → fini
// Trois états partout : `undefined` on lit · `null` pas su (« — ») · valeur lue.
// ═══════════════════════════════════════════════════════════════════════════

export const SELECT_SUIVI_TIERS = 'id,autorise:data->>autorise,eteint:data->>eteint,outils:data->outils,maj:data->>maj';
export const MOTIF_SUIVI_TIERS = 'harvest_*_tiers_suivi_*';   // une ligne par appareil (navigateur)
export const OUTILS = [{ code: 't3', via: 'kops', nom: 'Kops', url: 'https://kops.gg/purchases' }, { code: 't2', via: 'vtools', nom: 'VTools', url: 'https://v-tools.com/' },
  // (21 déc., ext. 5.753 `soukcapte`) Souk (souk.to, ex-Vintalert) : son tableau « Transactions » est sous /app.
  { code: 't4', via: 'souk', nom: 'Souk', url: 'https://souk.to/app' }];
export const ETAPES = ['autorise', 'page', 'comptes', 'achats', 'emails', 'fini'];
export const ERREURS = ['session', 'lecture', 'onglet', 'chemins', 'refuse', 'forme'];   // (21 déc., ext. 5.753 `soukforme`) réponses pas reconnues

const n0 = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };
const objet = (v) => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return null; } } return v && typeof v === 'object' && !Array.isArray(v) ? v : null; };

const fraicheur = (v) => Math.max(n0(v.pageLue), n0(v.range), n0(v.parcours && v.parcours.fin), n0(v.parcours && v.parcours.debut));
// Les lignes lues (`[{ autorise, eteint, outils, maj }]`, une par appareil) ⇒ une.
export function suiviDeLignes(lignes) {
  if (lignes === undefined) return undefined;
  if (!Array.isArray(lignes)) return null;
  const out = { autorise: 0, eteint: 0, outils: {} };
  for (const l of lignes) {
    out.autorise = Math.max(out.autorise, n0(l && l.autorise)); out.eteint = Math.max(out.eteint, n0(l && l.eteint));
    const o = objet(l && l.outils) || {};
    // Plusieurs appareils : pour chaque outil, celui qui l'a lu le plus récemment fait foi (jamais un mélange de deux parcours).
    for (const [k, v] of Object.entries(o)) if (/^t[1234]$/.test(k) && v && typeof v === 'object') { const a = out.outils[k]; if (!a || fraicheur(v) >= fraicheur(a)) out.outils[k] = { ...v }; }
  }
  return out;
}

// UN outil ⇒ { etat, etapes: [{ cle, vue, n, total }], erreur, lu, comptes, achats, emails, aVerifier, relie }
//   etat : 'aucun' (jamais relié) · 'autorise' (autorisé, rien lu) · 'marche' (le parcours lit) · 'pause' · 'relie' (lu, rien en cours) · 'fini' · 'passu'
export function etatSuiviOutil({ suivi, code, resume, liens, maintenant = Date.now() } = {}) {
  if (suivi === undefined) return { etat: 'lecture', etapes: ETAPES.map((cle) => ({ cle, vue: 'attente' })) };
  if (suivi === null) return { etat: 'passu', etapes: ETAPES.map((cle) => ({ cle, vue: 'passu' })) };
  const o = (suivi.outils && suivi.outils[code]) || {};
  const p = o.parcours && typeof o.parcours === 'object' ? o.parcours : null;
  const autorise = n0(suivi.autorise) > 0 && !(n0(suivi.eteint) > n0(suivi.autorise));
  const comptes = Math.max(n0(o.comptes), n0(resume && resume.comptes));
  const achats = Math.max(n0(o.achats), n0(resume && resume.achats));
  const lu = Math.max(n0(o.pageLue), n0(o.range), resume && resume.maj ? n0(resume.maj) : 0) || 0;
  const vus = p ? n0(p.vus) : 0;
  const lisant = !!(p && p.etat === 'marche');
  const emailsN = liens && !liens.passu ? n0(liens.relies) : 0;
  const fait = {
    autorise,
    page: !!lu,
    comptes: comptes > 0,
    // Les achats : faits quand des achats sont rangés ET que le parcours n'est plus aux commandes (ou ne tourne pas).
    achats: achats > 0 && !(lisant && p.id === 'achats'),
    emails: emailsN > 0,
    fini: !!(p && p.etat === 'fini'),
  };
  const relie = autorise && !!lu;
  const ici = lisant || (autorise && !relie) ? ETAPES.find((k) => !fait[k]) : null;
  const etapes = ETAPES.map((cle) => {
    let vue = fait[cle] ? 'fait' : cle === ici ? 'ici' : 'attente';
    if (cle === 'emails' && liens === null) vue = 'passu';
    if (cle === 'emails' && liens === undefined && !fait.emails) vue = 'attente';
    const e = { cle, vue };
    if (cle === 'comptes') e.n = comptes;
    if (cle === 'achats') { e.n = achats; if (vus >= achats && vus > 0) e.total = vus; if (lisant && p.id === 'achats') e.ouvertes = n0(p.lus); }
    if (cle === 'emails') { e.n = emailsN; e.aVerifier = liens && Array.isArray(liens.ambigus) ? liens.ambigus.length : 0; }
    return e;
  });
  const erreur = ERREURS.includes(o.erreur) ? o.erreur : !autorise && (n0(o.pageLue) || achats) ? 'refuse' : '';
  // 'autorise' : l'autorisation est accordée (pour tous les outils à la fois), cet outil n'a encore rien montré — sa carte dit
  // « ouvre ta page » (l'étape « Page lue » bat) au lieu de se taire.
  const etat = !autorise && !lu && !achats ? 'aucun' : lisant ? 'marche' : p && p.etat === 'pause' ? 'pause' : fait.fini ? 'fini' : relie ? 'relie' : autorise ? 'autorise' : 'aucun';
  return { etat, etapes, erreur, lu: lu || null, comptes, achats, emails: emailsN, aVerifier: etapes[4].aVerifier || 0, relie, etape: p ? { n: n0(p.etape) + 1, sur: n0(p.nEtapes) || 1 } : null, auto: !!(p && p.auto), maintenant };
}
