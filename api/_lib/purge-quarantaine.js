// api/_lib/purge-quarantaine.js
// ════════════════════════════════════════════════════════════════════════════
// (29 déc., revue sécurité — RGPD art. 5(1)(e) et 17) LES E-MAILS SANS VENDEUR ONT UNE FIN.
// Depuis le 20 déc. (« plus aucune réclamation »), un e-mail mis en quarantaine sous le
// propriétaire NEUTRE (`email_quarantaine_*`, ses pièces `email_qpj_*`) ne se rend plus à
// personne. Il était gardé sans fin : un e-mail entier (nom, adresse de l'acheteur, bordereau).
//   · le cron du matin efface ceux de plus de QUARANTAINE_JOURS (la ligne, puis ses pièces) ;
//   · « Supprimer mon compte » efface ceux adressés à SES adresses (registre + preuves),
//     lus AVANT que ces lignes partent (api/_lib/effacer-compte.js, étape `quarantaines`).
// Une lecture ratée n'efface rien (« pas su » ⇒ null). Chaque requête porte `owner=eq.<neutre>`.
// La mise en quarantaine elle-même ne change pas : à l'arrivée, aucun e-mail n'est jeté.
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const QUARANTAINE_JOURS = 90;
export const limiteQuarantaine = (maintenant = Date.now()) => new Date(maintenant - QUARANTAINE_JOURS * 864e5).toISOString();
const PRE_Q = 'email\\_quarantaine\\_', PRE_PJ = 'email\\_qpj\\_';
// La date de la ligne : `at` (posé à la mise en quarantaine, copié dans `meta`), sinon sa date d'écriture.
export function requetesPurgeQuarantaine(avant, neutre = PROPRIETAIRE_NEUTRE) {
  const a = encodeURIComponent(new Date(avant).toISOString());
  const age = `or=(meta->>at.lt.${a},and(meta->>at.is.null,updated_at.lt.${a}))`;
  return [`app_data?owner=eq.${neutre}&id=like.${PRE_Q}*&${age}`, `app_data?owner=eq.${neutre}&id=like.${PRE_PJ}*&${age}`];
}
const compte = (r) => { const m = /\/(\d+)\s*$/.exec((r.headers && r.headers.get && r.headers.get('content-range')) || ''); return m ? Number(m[1]) : 0; };
export async function purgerQuarantaine({ url, headers, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const avant = limiteQuarantaine(maintenant);
  const out = { fait: false, avant, lignes: null, pieces: null };
  try {
    const [q, pj] = requetesPurgeQuarantaine(avant);
    const r1 = await fetcher(`${url}/rest/v1/${q}`, { method: 'DELETE', headers: { ...headers, Prefer: 'count=exact,return=minimal' } });
    if (!r1 || !r1.ok) return { ...out, statut: r1 ? r1.status : null };
    out.lignes = compte(r1);
    const r2 = await fetcher(`${url}/rest/v1/${pj}`, { method: 'DELETE', headers: { ...headers, Prefer: 'count=exact,return=minimal' } });
    if (!r2 || !r2.ok) return { ...out, statut: r2 ? r2.status : null };
    out.pieces = compte(r2);
    return { ...out, fait: true };
  } catch (e) { return { ...out, erreur: String((e && e.message) || e).slice(0, 200) }; }
}

// LIKE de Postgres : `\`, `%`, `_` à la lettre.
const likeLitteral = (s) => String(s).replace(/[\\%_]/g, (c) => '\\' + c);
const ADRESSE = /^[^\s@"]{1,64}@[^\s@"]{1,190}$/;
// Les adresses d'un vendeur : son registre de réception (`vrm_email_owners`) et ses preuves.
// Rend un tableau (peut-être vide), ou null si une lecture a raté.
export async function adressesDuVendeur({ url, entetes, owner, fetcher = fetchAvecDelai, neutre = PROPRIETAIRE_NEUTRE }) {
  const o = encodeURIComponent(owner);
  try {
    const r1 = await fetcher(`${url}/rest/v1/app_data?owner=eq.${o}&id=eq.vrm_email_owners&select=data`, { headers: entetes });
    const r2 = await fetcher(`${url}/rest/v1/app_data?owner=eq.${neutre}&id=like.vrm\\_email\\_preuve\\_*&data->>owner=eq.${o}&select=data`, { headers: entetes });
    if (!r1 || !r1.ok || !r2 || !r2.ok) return null;
    const [l1, l2] = [await r1.json(), await r2.json()];
    if (!Array.isArray(l1) || !Array.isArray(l2)) return null;
    const vu = new Set();
    for (const l of l1) {
      const d = (l && l.data) || {};
      const a = d.adresses && typeof d.adresses === 'object' ? d.adresses : d;
      for (const k of Object.keys(a || {})) vu.add(String(k).trim().toLowerCase());
    }
    for (const l of l2) vu.add(String((l && l.data && l.data.adresse) || '').trim().toLowerCase());
    return [...vu].filter((x) => ADRESSE.test(x)).slice(0, 100);
  } catch (_) { return null; }
}
// Efface les quarantaines (et leurs pièces) dont un destinataire est une de ces adresses. Rend le
// nombre de lignes effacées, ou null si une requête a raté.
export async function effacerQuarantainesDe({ url, entetes, adresses, fetcher = fetchAvecDelai, neutre = PROPRIETAIRE_NEUTRE }) {
  let n = 0;
  try {
    for (const ad of adresses || []) {
      const motif = encodeURIComponent(`*"${likeLitteral(ad)}"*`);
      const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${neutre}&id=like.${PRE_Q}*&meta->>destinataires=ilike.${motif}&select=id`, { headers: entetes });
      if (!r || !r.ok) return null;
      const ids = (await r.json()).map((x) => String((x && x.id) || '')).filter((x) => /^email_quarantaine_[A-Za-z0-9]+$/.test(x));
      for (const id of ids) {
        const suffixe = likeLitteral(id.replace(/^email_quarantaine_/, ''));
        const rp = await fetcher(`${url}/rest/v1/app_data?owner=eq.${neutre}&id=like.${PRE_PJ}${suffixe}\\_*`, { method: 'DELETE', headers: { ...entetes, Prefer: 'return=minimal' } });
        if (!rp || !rp.ok) return null;
        const rq = await fetcher(`${url}/rest/v1/app_data?owner=eq.${neutre}&id=eq.${id}`, { method: 'DELETE', headers: { ...entetes, Prefer: 'return=minimal' } });
        if (!rq || !rq.ok) return null;
        n++;
      }
    }
    return n;
  } catch (_) { return null; }
}
