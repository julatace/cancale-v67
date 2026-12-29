// Fusion du fil par identités : partagée avec le service worker.
export function fusionnerConversation(avant, neuf) {
  const a = avant && (avant.conversation || avant), n = neuf && (neuf.conversation || neuf);
  if (!n || !Array.isArray(n.messages)) return null;
  // (27 déc.) Vinted peut donner son n° à une conversation d'abord nommée par son uuid : l'un OU l'autre en commun = la même.
  const noms = c => [c?.id, c?.uuid].filter(v => v != null && v !== '').map(v => String(v).toLowerCase());
  if (a?.id != null && n.id != null && !noms(a).some(v => noms(n).includes(v))) return null;
  const empreinteStable = (v) => { const tri = (x) => Array.isArray(x) ? x.map(tri) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { o[k] = tri(x[k]); return o; }, {}) : x; try { return JSON.stringify(tri(v)); } catch (_) { return ''; } };
  const messages = [], index = new Map();
  for (const m of [...(Array.isArray(a?.messages) ? a.messages : []), ...n.messages]) {
    if (!m || typeof m !== 'object') continue;
    const id = m.id ?? m.entity?.id;
    // (29 déc., revue messages n° 26) Sans identifiant (status_message, action_message de Vinted) : une identité de repli — son type,
    // sa date et son contenu exact (clés triées) ; la même copie relue n'est plus ajoutée une 2de fois à chaque fusion.
    const cle = id == null || String(id).trim() === '' ? 'sansid:' + String(m.entity_type || '') + ':' + String(m.created_at_ts ?? m.entity?.created_at_ts ?? m.created_at ?? m.entity?.created_at ?? '') + ':' + empreinteStable(m.entity ?? m) : String(m.entity_type || '') + ':' + String(id);
    if (cle != null && index.has(cle)) {
      const i = index.get(cle), ancien = messages[i], entity = { ...(ancien.entity || {}), ...(m.entity || {}) };
      if (m.entity_type === 'offer_request_message') {
        // Identité immuable de l'offre : une contradiction ne se résout pas au hasard.
        for (const k of ['transaction_id', 'offer_request_id'])
          if (ancien.entity?.[k] != null && m.entity?.[k] != null && String(ancien.entity[k]) !== String(m.entity[k])) return null;
        // Une copie en attente ne réouvre jamais la même offre déjà traitée/précédente.
        if (entity.status === 10 && ([20,30].includes(ancien.entity?.status) || ancien.entity?.current === false || /expir|annul|cancel|retir/i.test(ancien.entity?.status_title || ''))) {
          for (const k of ['status','status_title','current']) entity[k] = ancien.entity?.[k];
        }
      }
      messages[i] = { ...ancien, ...m, ...(ancien.entity || m.entity ? {entity} : {}) };
    }
    else { if (cle != null) index.set(cle, messages.length); messages.push(m); }
  }
  const ts = m => { const v = m.created_at_ts ?? m.entity?.created_at_ts ?? m.created_at ?? m.entity?.created_at; const num = Number(v); return v == null ? 0 : Number.isFinite(num) ? (num < 1e12 ? num * 1000 : num) : (Date.parse(v) || 0); };
  messages.sort((x,y) => ts(x) - ts(y));
  const conversation = { ...(a || {}), ...n, messages };
  return neuf.conversation ? { ...neuf, conversation } : conversation;
}
