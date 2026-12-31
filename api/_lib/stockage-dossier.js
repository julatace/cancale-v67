// api/_lib/stockage-dossier.js
// VIDER UN DOSSIER D'UN SEAU PRIVÉ (Supabase Storage), pour « Supprimer mon compte » : les photos du studio
// (effacer-compte.js) et les images d'un groupe (annuaire-groupes.js).
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

// (31 déc.) TOUT ce qui est rangé sous son dossier part, quel que soit le nom, le type ou la profondeur (un dossier est une
// entrée sans `id`) : un nom inattendu était sauté et l'étape se disait faite. « Fini » = le dossier relu VIDE.
// Rend le nombre effacé · 0 si le seau n'existe pas · null (refus, panne, reste) : jamais « fini » à tort.
export async function viderDossier(url, service, seau, dossier) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(String(dossier || '')) || !service) return null;   // jamais tout un seau
  const lister = async (prefix) => {
    const l = await fetchAvecDelai(`${url}/storage/v1/object/list/${seau}`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix, limit: 100, offset: 0 }) });
    if (l.status === 404) return 'absent';
    if (!l.ok) return l.status === 400 && /not.?found/i.test(await l.text()) ? 'absent' : null;   // seau absent : 400 « Bucket not found » ; tout autre refus : pas su
    const j = await l.json();
    return Array.isArray(j) && j.every((x) => x && typeof x.name === 'string' && x.name && !x.name.includes('/')) ? j : null;
  };
  // Un passage : les fichiers du dossier et de ses sous-dossiers (100 par dossier au plus, la suite au passage d'après).
  const relever = async (prefix, prof) => {
    const l = await lister(prefix);
    if (!Array.isArray(l)) return l;
    const f = l.filter((x) => x.id).map((x) => prefix + x.name);
    for (const x of l) {
      if (x.id) continue;
      const r = prof < 8 ? await relever(`${prefix}${x.name}/`, prof + 1) : null;
      if (!Array.isArray(r)) return r;
      f.push(...r);
    }
    return l.length >= 100 && !f.length ? null : f;     // cent sous-dossiers relus vides en cachent peut-être d'autres : pas fini
  };
  let n = 0;
  try {
    for (let tour = 0; tour < 200; tour++) {
      const f = await relever(`${dossier}/`, 0);
      if (f === 'absent') return n;
      if (!f) return null;
      if (!f.length) return n;
      for (let i = 0; i < f.length; i += 1000) {
        const del = await fetchAvecDelai(`${url}/storage/v1/object/${seau}`, { method: 'DELETE', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: f.slice(i, i + 1000) }) });
        if (!del.ok) return null;
      }
      n += f.length;
    }
    return null;                                        // trop long : on ne dit pas « fini »
  } catch (_) { return null; }
}
