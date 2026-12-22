// ── src/kopsMessages.js — les conversations lues sur Kops / V-Tools, rangées par compte d'achat (18 déc., ext. 5.700) ─────
// Julien (18 déc.) : « dans les messages, je veux retrouver la partie Kops avec les différents comptes ». L'extension range
// ce que la page de l'outil reçoit (`/api/buying/inbox/scroll`, forme MESURÉE le 18 déc.) dans
// `harvest_{compte VRM}_messages_tiers_{t3|t2}` : { conversations: { id: { compte, autre, texte, nonLu, maj, photo, etape } } }.
// Pur (aucune lecture ici) : `null` = pas su (jamais « aucune conversation »), `[]` lu et vide.
export const MOTIF_MESSAGES_TIERS = 'harvest_*_messages_tiers_*';
// Projeté : la seule colonne utile (jamais `select=data`, §4.4).
export const SELECT_MESSAGES_TIERS = 'id,conversations:data->conversations,capturedAt:data->>capturedAt';
const viaDe = (id) => (/_messages_tiers_t2$/.test(String(id || '')) ? 'vtools' : /_messages_tiers_t4$/.test(String(id || '')) ? 'souk' : /_messages_tiers_t[13]$/.test(String(id || '')) ? 'kops' : '');   // (21 déc., 5.753) + Souk (t4)
const txt = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const RE_PSEUDO = /^[\w.\-]{1,40}$/;

// Une conversation revérifiée (le fond ne fait pas foi ici non plus) ; sans identifiant ni compte ⇒ rien.
export function conversationNette(id, c, via) {
  if (!/^\d{3,20}$/.test(String(id || '')) || !c || typeof c !== 'object') return null;
  const compte = txt(c.compte, 40);
  if (!RE_PSEUDO.test(compte)) return null;
  const o = { id: String(id), compte, via };
  const autre = txt(c.autre, 40); if (RE_PSEUDO.test(autre)) o.autre = autre;
  const t = txt(c.texte, 300); if (t && !/@/.test(t)) o.texte = t;
  if (c.nonLu === true) o.nonLu = true;
  const ms = Date.parse(String(c.maj || '')); if (Number.isFinite(ms)) o.maj = new Date(ms).toISOString();
  if (typeof c.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(c.photo)) o.photo = c.photo;
  const e = txt(c.etape, 30); if (/^[a-z_]{2,30}$/.test(e)) o.etape = e;
  if (c.masquee === true) o.masquee = true;   // (21 déc., `kopsretours`) masquée dans l'outil : à part, jamais perdue
  if (/^\d{5,20}$/.test(String(c.tx || ''))) o.tx = String(c.tx);
  return o;
}

// Les lignes ⇒ { comptes: [{ compte, via, n, nonLus, conversations: [...] }] (le plus récent d'abord dans chaque compte,
// les comptes par leur conversation la plus fraîche), total, nonLus, maj } ; `null` = pas su.
export function conversationsParCompte(lignes) {
  if (!Array.isArray(lignes)) return null;
  const parCompte = new Map(); const vus = new Set(); let maj = '';
  for (const l of lignes) {
    const via = viaDe(l && l.id); if (!via) continue;
    if (l.capturedAt && String(l.capturedAt) > maj) maj = String(l.capturedAt);
    const cs = l.conversations && typeof l.conversations === 'object' && !Array.isArray(l.conversations) ? l.conversations : {};
    for (const [id, c] of Object.entries(cs)) {
      const o = conversationNette(id, c, via); if (!o) continue;
      const k = via + ':' + o.id; if (vus.has(k)) continue; vus.add(k);
      const g = via + ':' + o.compte;
      if (!parCompte.has(g)) parCompte.set(g, { compte: o.compte, via, conversations: [] });
      parCompte.get(g).conversations.push(o);
    }
  }
  const comptes = [...parCompte.values()].map((g) => {
    g.conversations.sort((a, b) => String(b.maj || '').localeCompare(String(a.maj || '')));
    return { ...g, n: g.conversations.length, nonLus: g.conversations.filter((c) => c.nonLu).length };
  }).sort((a, b) => String((b.conversations[0] || {}).maj || '').localeCompare(String((a.conversations[0] || {}).maj || '')) || a.compte.localeCompare(b.compte));
  return { comptes, total: comptes.reduce((s, g) => s + g.n, 0), nonLus: comptes.reduce((s, g) => s + g.nonLus, 0), maj: maj || null };
}
