// (13 déc., Julien : « les messages … tout capter bien sur Le Bon Coin ») — LA BOÎTE Leboncoin dans Messages.
//
// Avant, Messages ne montrait que les conversations OUVERTES sur leboncoin.fr (`lbc_fil_*`, rangées à l'ouverture) :
// une conversation jamais ouverte n'existait pas pour VRM. L'extension (5.643) range maintenant la LISTE que la page
// « Messages » de Leboncoin charge elle-même (`lbc_boite.conversations[conv]` = { compte, date, apercu, nonLu, titre,
// annonce }), et ce module la fond dans les fils :
//   · une conversation de la boîte sans fil rangé s'ajoute (n = 0 : le fil dira « pas encore lue · Relire ») ;
//   · un fil rangé dont la boîte connaît un message PLUS RÉCENT prend l'aperçu et la date de la boîte ; « de toi » n'est
//     alors plus su (null), jamais deviné ;
//   · boîte illisible ⇒ les fils seuls, tels quels (« rien lu » ne vaut pas « rien », §5) ; fils illisibles ⇒ null.
// Aucun nom, aucune photo : Leboncoin ne dit pas QUI a mis en favori, VRM n'écrit à personne.
export const REQ_BOITE_LBC = '/rest/v1/app_data?id=eq.lbc_boite&select=c:data->conversations';

const RE_CONV = /^[\w-]{3,64}$/;

export function conversationsBoiteLbc(j) {
  if (!Array.isArray(j)) return null;
  const c = j[0] && j[0].c && typeof j[0].c === 'object' && !Array.isArray(j[0].c) ? j[0].c : {};
  const out = [];
  for (const [conv, v] of Object.entries(c)) {
    if (!RE_CONV.test(conv) || !v || typeof v !== 'object') continue;
    const t = Date.parse(String(v.date || ''));
    if (!Number.isFinite(t)) continue;
    out.push({ conv, compte: String(v.compte || ''), date: new Date(t).toISOString(), apercu: typeof v.apercu === 'string' ? v.apercu : '',
      nonLu: v.nonLu === true ? true : v.nonLu === false ? false : null, titre: typeof v.titre === 'string' ? v.titre : '',
      annonce: /^\d{5,15}$/.test(String(v.annonce || '')) ? String(v.annonce) : '' });
  }
  return out;
}

// `fils` : les fils rangés (forme de la lecture `lbc_fil_*` : id, conv, n, da, ap, dm, compte), déjà filtrés (n > 0).
export function filsAvecBoiteLbc(fils, j) {
  if (!Array.isArray(fils)) return fils;
  const boite = conversationsBoiteLbc(j);
  if (!boite) return fils;
  const parConv = new Map(fils.map((f) => [f.conv, f]));
  const out = fils.map((f) => ({ ...f }));
  const idx = new Map(out.map((f, i) => [f.conv, i]));
  for (const b of boite) {
    const f = parConv.get(b.conv);
    if (!f) {
      out.push({ id: 'lbc_fil_' + b.conv, conv: b.conv, n: '0', da: b.date, ap: b.apercu, dm: null, compte: b.compte, nonLu: b.nonLu, titre: b.titre, annonce: b.annonce, boite: true });
      continue;
    }
    if (f.compte && b.compte && String(f.compte).replace(/^lbc-account:/, '') !== b.compte.replace(/^lbc-account:/, '')) continue;
    const i = idx.get(b.conv);
    const plusRecente = (Date.parse(b.date) || 0) > (Date.parse(f.da || '') || 0);
    // « non lu » ne vient de la boîte que si elle a vu un message plus récent que le fil rangé (sinon elle peut dater d'avant
    // qu'il l'ouvre) ; « de toi » n'est plus su quand l'aperçu change.
    out[i] = { ...out[i], titre: out[i].titre || b.titre, annonce: out[i].annonce || b.annonce,
      ...(plusRecente && b.apercu ? { da: b.date, ap: b.apercu, dm: null, nonLu: b.nonLu } : {}) };
  }
  return out;
}
