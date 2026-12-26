// La 1re photo de chaque N° préparé (la ligne studio `studio_photos_{N°}`) — PROJECTION : une image par ligne, jamais la
// ligne entière de toutes (§4.4). Partagée par le dossier « En attente » et l'étagère du Stock (1er déc., etagere-a-poster).
// Rend { [cleN]: dataURL } · {} (rien à lire) · null (lecture ratée : « pas su », rien n'est écrit).
// (24 déc., studio-storage) Une 1re photo rangée dans Storage n'a qu'une référence (`stockage:studio/…`) : on montre sa
// vignette (240 px, dans la ligne). Rien d'autre n'est une image.
const imageCouverture = (x) => (x && typeof x.p === 'string' && /^data:image\//.test(x.p) ? x.p : (x && typeof x.v === 'string' && /^data:image\//.test(x.v) ? x.v : ''));
export async function lireVignettesStudio(base, cleNum, numeros) {
  try {
    const ids = [...new Set((numeros || []).map((n) => 'studio_photos_' + cleNum(n)))].slice(0, 60);
    if (!ids.length) return {};
    const r = await fetch(`${base.url}/rest/v1/app_data?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,p:data->photos->0->>img,v:data->photos->0->>vignette`, { headers: base.auth() });
    if (!r.ok) return null;
    const rows = await r.json();
    const out = {};
    for (const x of Array.isArray(rows) ? rows : []) { const im = imageCouverture(x); if (im) out[String(x.id).replace(/^studio_photos_/, '')] = im; }
    return out;
  } catch (_) { return null; }
}
