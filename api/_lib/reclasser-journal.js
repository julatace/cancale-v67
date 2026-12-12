// ════════════════════════════════════════════════════════════════════════════
//  RECLASSER LE JOURNAL « À VÉRIFIER » D'APRÈS LES RÈGLES D'AUJOURD'HUI (12 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Mesuré (lecture seule, 12 déc., COMPTES seulement) : des lignes `email_reception_*`
// restaient « à vérifier » alors qu'une règle arrivée APRÈS elles sait les ranger :
//   · « Commande mise à jour pour … » (achat arrivé au point relais) rangées « sans n° de
//     suivi » AVANT le 19 nov. — la règle lit depuis la CONVERSATION de la commande dans le
//     lien de l'e-mail (`conversationVinted`, une identité) ; ici, relue dans le HTML d'origine
//     gardé de CET e-mail (`email_html_{clé}`, 30 jours), jamais ailleurs ;
//   · des e-mails « pas reconnus » d'une famille connue depuis (`familleConnue` : e-mails de
//     VRM, baisse de prix d'un favori, publicité eBay…).
// Ce que fait le reclassement — et RIEN d'autre :
//   · il réécrit l'état, le type et le résumé de LA ligne du journal (conditionnel : seulement
//     si elle est encore « à vérifier », `data->>etat=eq.a-verifier`) ; le PROPRIÉTAIRE ne
//     change jamais (§5 : l'adresse de réception l'a décidé à l'arrivée), aucune autre ligne
//     n'est écrite, aucune notification ;
//   · rien n'est supprimé : l'état d'avant est gardé (`etatAvant`, `typeAvant`, `reclasseLe`) ;
//   · « pas su » n'est pas « rien » : une lecture ratée ⇒ `{ ok: false, passu: true }` (503) ;
//   · un e-mail qu'aucune règle d'aujourd'hui ne range reste tel quel.
// Appelé par `/api/email-rattacher?mode=reclasser-journal` (POST, SA session) — JAMAIS par
// l'app d'elle-même : c'est un geste décidé (passation 2026-12-12-donnees-propres.md).
// Exécuté par scripts/audit-donnees-propres.cjs (la vraie route, une fausse base).

export const PREFIXE_RECEPTION = 'email_reception_';
export const MAX_RECLASSER_JOURNAL = 300;
const SUJET_ARRIVEE = /Commande mise [àa] jour/i;

// Fonction PURE : la nouvelle forme de la ligne, ou null (rien à changer).
//   d : la ligne `email_reception_*` (data) ; famille(sujet, de) : `familleConnue` ;
//   conv : la conversation lue dans le HTML gardé de CET e-mail ('' / null = pas lue).
export function reclassementJournal(d, { famille, conv, maintenant = new Date().toISOString() } = {}) {
  if (!d || typeof d !== 'object' || d.etat !== 'a-verifier') return null;
  const r = d.resume && typeof d.resume === 'object' ? d.resume : {};
  const trace = { etatAvant: d.etat, typeAvant: d.type || '', reclasseLe: maintenant };
  if (d.type === 'ignoré' || r.t === 'incompris') {
    const f = typeof famille === 'function' ? String(famille(d.subject || '', d.from || '') || '') : '';
    if (!f) return null;
    return { ...d, ...trace, etat: 'integre', type: 'connu-sans-action', raison: '', resume: { v: r.v || 1, t: 'connu-sans-action', f: f.slice(0, 60) } };
  }
  if (d.type === 'suivi' && r.av === 'sans-suivi' && !r.s && !r.cv && SUJET_ARRIVEE.test(String(d.subject || ''))) {
    const c = String(conv || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{1,40}$/.test(c)) return null;
    const resume = { ...r, cv: c };
    delete resume.av;
    return { ...d, ...trace, etat: 'integre', raison: '', resume };
  }
  return null;
}

// Le passage : SES lignes « à vérifier » (projetées sur les scalaires utiles), puis une ligne
// à la fois. `lire(q)` → tableau | null ; `lireHtml(cle)` → html | '' | null (pas su) ;
// `ecrireSi(id, data)` → true (écrite) | false (plus « à vérifier ») | null (pas su).
export async function reclasserJournal({ owner, lire, lireHtml, ecrireSi, famille, conversation, maintenant }) {
  const enc = encodeURIComponent;
  const q = `id=like.${PREFIXE_RECEPTION}*&owner=eq.${enc(owner)}&data->>etat=eq.a-verifier`
    + '&select=id,etat:data->>etat,type:data->>type,subject:data->>subject,from:data->>from,resume:data->resume'
    + `&order=id.asc&limit=${MAX_RECLASSER_JOURNAL}`;
  const lignes = await lire(q);
  if (!Array.isArray(lignes)) return { ok: false, passu: true, faits: [] };
  const faits = [], restes = {};
  for (const l of lignes) {
    const id = String((l && l.id) || '');
    if (!id.startsWith(PREFIXE_RECEPTION)) continue;
    const cle = id.slice(PREFIXE_RECEPTION.length);
    const r = l.resume && typeof l.resume === 'object' ? l.resume : {};
    let conv = '';
    if (l.type === 'suivi' && r.av === 'sans-suivi' && SUJET_ARRIVEE.test(String(l.subject || ''))) {
      const html = await lireHtml(cle);
      if (html === null) return { ok: false, passu: true, faits };
      conv = html ? conversation({ html, text: '' }) : '';
    }
    const essai = reclassementJournal({ etat: l.etat, type: l.type, subject: l.subject, from: l.from, resume: r }, { famille, conv, maintenant });
    if (!essai) { const k = l.type === 'suivi' ? 'suivi-sans-identite' : l.type === 'ignoré' ? 'pas-reconnu' : String(l.type || 'autre'); restes[k] = (restes[k] || 0) + 1; continue; }
    // La ligne ENTIÈRE est relue juste avant d'écrire (elle est légère : un index, sans corps) :
    // seuls etat/type/raison/resume et la trace changent, tout le reste est recopié tel quel.
    const pleine = await lire(`id=eq.${enc(id)}&owner=eq.${enc(owner)}&select=data`);
    if (!Array.isArray(pleine)) return { ok: false, passu: true, faits };
    if (!pleine.length || !pleine[0] || !pleine[0].data) continue;
    const neuf = reclassementJournal(pleine[0].data, { famille, conv, maintenant });
    if (!neuf) continue;
    const ok = await ecrireSi(id, neuf);
    if (ok === null) return { ok: false, passu: true, faits };
    if (ok) faits.push({ id, vers: neuf.type === 'connu-sans-action' ? 'connu-sans-action' : 'suivi-relie' });
  }
  return { ok: true, faits, restes, lues: lignes.length };
}
