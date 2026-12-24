// ═══════════════════════════════════════════════════════════════════════════════════════════════
//  eBAY › PARAMÈTRES DU COMPTE, TOUS AU MÊME ENDROIT (22 déc. 2026, lot ebay-poli)
//  Julien : « que ce soit des paramètres du compte à absolument tout… eBay ne doit plus servir ».
//  `PARAMETRES_COMPTE_EBAY` : CHAQUE réglage du compte, ce que VRM en fait (`vrm` : lu ET changé depuis VRM par l'API
//  officielle · `lu` : lu dans VRM, changé chez eBay · `page` : eBay n'ouvre pas d'API, un toucher ouvre la page), l'action
//  de la route qui le porte et la page eBay du SITE du compte (jamais « ebay.fr » en dur : `marche.domaine`).
//  ⚠️ NON MESURÉ : developer.ebay.com est injoignable depuis la session ; les chemins d'API viennent de la doc connue
//  (Account API v1 `program/opt_in`, `program/get_opted_in_programs`) et les pages eBay ne sont pas vérifiées.
//  Le seul geste neuf : REJOINDRE un programme (`opt_in`), sur SON toucher (`confirme`), puis RELU — « fait » seulement si
//  eBay rend le programme parmi ceux rejoints. Aucun autre réglage n'est écrit ici.
// ═══════════════════════════════════════════════════════════════════════════════════════════════
export const PROGRAMMES_EBAY = Object.freeze(['SELLING_POLICY_MANAGEMENT', 'OUT_OF_STOCK_CONTROL']);

export const PARAMETRES_COMPTE_EBAY = Object.freeze([
  { cle: 'politique-envoi', etat: 'vrm', action: 'expeditionlire', page: '/bp/manage' },
  { cle: 'politique-retour', etat: 'vrm', action: 'ventelire', page: '/bp/manage' },
  { cle: 'politique-paiement', etat: 'lu', action: 'parametres', page: '/bp/manage' },
  { cle: 'adresse-expedition', etat: 'lu', action: 'parametres', page: '/sh/settings' },
  { cle: 'delai-preparation', etat: 'vrm', action: 'expeditionlire', page: '/bp/manage' },
  { cle: 'pays-exclus', etat: 'vrm', action: 'expeditionlire', page: '/bp/manage' },
  { cle: 'tableaux-frais-port', etat: 'lu', action: 'expeditionlire', page: '/sh/settings' },
  { cle: 'programmes', etat: 'vrm', action: 'programmeslire', page: '/bp/manage' },
  { cle: 'offres-auto', etat: 'vrm', action: 'regleoffrelire', page: null },
  { cle: 'acheteurs-a-risque', etat: 'vrm', action: 'ventelire', page: null },
  { cle: 'notifications', etat: 'vrm', action: 'directlire', page: null },
  { cle: 'vacances', etat: 'vrm', action: 'vacanceslire', page: '/sh/settings/time-away' },
  { cle: 'tva', etat: 'lu', action: 'parametres', page: '/sh/settings' },
  { cle: 'boutique', etat: 'page', action: 'absencelire', page: '/sh/settings' },
  { cle: 'versements', etat: 'page', action: 'argent', page: '/sh/fin' },
  { cle: 'identite', etat: 'page', action: null, page: '/sh/settings' },
]);

export function lienParametre(p, marche) {
  const dom = (marche && marche.domaine) || null;
  return p && p.page && dom ? `https://${dom}${p.page}` : null;
}

// La réponse de `get_opted_in_programs` : la liste des programmes rejoints, ou `null` (forme inconnue = pas su).
export function programmesLus(j) {
  if (!j || typeof j !== 'object' || !Array.isArray(j.programs)) return null;
  return j.programs.map((p) => String((p && p.programType) || '')).filter((x) => /^[A-Z_]{3,60}$/.test(x));
}

export function creerReglagesCompte({ accessToken, fetcher, marche }) {
  const base = 'https://api.ebay.com/sell/account/v1/program';
  const entetes = (tok) => ({ Authorization: 'Bearer ' + tok, Accept: 'application/json', 'Content-Type': 'application/json',
    'X-EBAY-C-MARKETPLACE-ID': (marche() && marche().marketplace) || '' });
  async function lireProgrammes(tok) {
    try {
      const r = await fetcher(`${base}/get_opted_in_programs`, { headers: entetes(tok) });
      if (!r || !r.ok) return null;
      return programmesLus(await r.json().catch(() => null));
    } catch (_) { return null; }
  }
  return {
    async lire(b, ctx) {
      const m = marche();
      const at = await accessToken(ctx);
      const progs = at && at.ok ? await lireProgrammes(at.token) : null;
      return { status: 200, body: { ok: true, site: m && m.marketplace,
        parametres: PARAMETRES_COMPTE_EBAY.map((p) => ({ cle: p.cle, etat: p.etat, action: p.action, lien: lienParametre(p, m) })),
        programmes: progs, programmesPossibles: PROGRAMMES_EBAY } };
    },
    async rejoindre(b, ctx) {
      const prog = String((b && b.programme) || '');
      if (!PROGRAMMES_EBAY.includes(prog)) return { status: 400, body: { ok: false, reason: 'programme', error: 'Ce programme n’existe pas chez eBay : rien n’a été envoyé.' } };
      if (b.confirme !== true) return { status: 409, body: { ok: false, reason: 'confirmer', error: 'Confirme d’abord : rien n’a été envoyé.' } };
      const at = await accessToken(ctx);
      if (!at || !at.ok) return { status: 401, body: { ok: false, reason: (at && at.reason) || 'jeton', error: (at && at.error) || 'Connexion eBay pas lue : rien n’a été envoyé.' } };
      const avant = await lireProgrammes(at.token);
      if (avant === null) return { status: 503, body: { ok: false, reason: 'pas-su', error: 'eBay n’a pas dit quels programmes tu as rejoints : rien n’a été envoyé.' } };
      if (avant.includes(prog)) return { status: 200, body: { ok: true, deja: true, programmes: avant } };
      let r = null;
      try { r = await fetcher(`${base}/opt_in`, { method: 'POST', headers: entetes(at.token), body: JSON.stringify({ programType: prog }) }); } catch (_) { r = null; }
      const apres = await lireProgrammes(at.token);
      if (apres && apres.includes(prog)) return { status: 200, body: { ok: true, programmes: apres } };
      return { status: r && r.status >= 400 && r.status < 500 ? 422 : 502, body: { ok: false, reason: 'pas-fait', programmes: apres,
        error: 'eBay n’a pas confirmé l’inscription : rien n’a changé de ton côté. Réessaie plus tard.' } };
    },
  };
}
