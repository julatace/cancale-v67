// VRM Relevé — LA RÈGLE DE FORME (une seule, recopiée telle quelle dans page.js ; le banc exige le même texte).
// <forme-regle> — ne garde d'une réponse que sa FORME : le chemin de l'adresse (un nombre, un uuid, un segment qui porte
// 3 chiffres ou plus ⇒ :id ; ce qui suit /member/, /user/… ou ne ressemble pas à un mot ⇒ :x), les NOMS des paramètres,
// et pour le corps les chemins des clés, le TYPE de chaque feuille (string, number, boolean, null) et la longueur des
// listes. JAMAIS une valeur : ni nom, adresse, e-mail, IBAN, message, ni montant. Une clé qui ressemble à une donnée
// (deux chiffres de suite, @, espace, plus de 40 signes) devient {k} ; un objet-dictionnaire n'a qu'une entrée {k}.
const MES_FORME_MAX = 120, MES_PROF_MAX = 6, MES_TYPES = /^(?:string|number|boolean|null|objet|liste)$/;
function mesCle(k) { const t = String(k == null ? '' : k); return t === '{k}' || (/^[A-Za-z_$][A-Za-z0-9_$-]{0,39}$/.test(t) && !/\d{2,}/.test(t)) ? t : '{k}'; }
function mesSegment(s, avant) {
  const x = String(s == null ? '' : s);
  if (!x || x === ':id' || x === ':x') return x;
  if (/^\d+$/.test(x) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x) || /^[0-9a-f]{16,}$/i.test(x) || /\d{3,}/.test(x)) return ':id';
  if (/^(?:member|members|user|users|profile|profiles|u|seller|sellers|buyer|buyers|people)$/i.test(String(avant || '')) && !/^(?:me|current|current_user|self|settings|notifications|items|favourites|favorites|feedback|feedbacks)$/i.test(x)) return ':x';
  if (x.length > 40 || !/^[A-Za-z0-9_.~-]+$/.test(x)) return ':x';
  return x;
}
function mesChemin(p) {
  let s = String(p == null ? '' : p).split(/[?#]/)[0];
  try { s = decodeURIComponent(s); } catch (_) {}
  const a = s.split('/').slice(0, 14);
  return a.map((x, i) => (i === 0 ? '' : mesSegment(x, a[i - 1]))).join('/').slice(0, 200);
}
function mesParams(url) {
  const out = [];
  try { for (const k of new URL(String(url || ''), 'https://x.invalid/').searchParams.keys()) { const c = mesCle(k); if (!out.includes(c)) out.push(c); if (out.length >= 20) break; } } catch (_) {}
  return out;
}
// { forme: ['chemin:type', …], listes: { chemin: longueur } } — chemin racine « $ », élément de liste « [] ».
function mesForme(v) {
  const forme = new Set(), listes = {};
  const marche = (x, pre, prof) => {
    if (forme.size >= MES_FORME_MAX) return;
    if (Array.isArray(x)) {
      forme.add(pre + ':liste'); listes[pre] = Math.max(Number(listes[pre]) || 0, Math.min(x.length, 100000));
      if (prof < MES_PROF_MAX) { let n = 0; for (const e of x) { if (e == null) continue; marche(e, pre + '[]', prof + 1); if (++n >= 3) break; } }
      return;
    }
    if (x && typeof x === 'object') {
      forme.add(pre + ':objet');
      if (prof >= MES_PROF_MAX) return;
      const ks = Object.keys(x), sures = ks.map(mesCle), nk = sures.filter((c) => c === '{k}').length;
      if (ks.length > 40 || nk * 2 > ks.length) { let n = 0; for (const k of ks) { marche(x[k], pre + '.{k}', prof + 1); if (++n >= 3) break; } return; }
      for (let i = 0; i < ks.length && i < 60; i++) marche(x[ks[i]], pre + '.' + sures[i], prof + 1);
      return;
    }
    forme.add(pre + ':' + (x === null ? 'null' : typeof x === 'string' ? 'string' : typeof x === 'number' ? 'number' : typeof x === 'boolean' ? 'boolean' : 'null'));
  };
  try { marche(v, '$', 0); } catch (_) {}
  return { forme: [...forme].slice(0, MES_FORME_MAX), listes };
}
// Une forme déjà faite, repassée à la règle (le fond) : ce qui n'a pas la forme « chemin:type » tombe.
function mesFormeSure(l) {
  const out = [];
  for (const s of (Array.isArray(l) ? l : []).slice(0, MES_FORME_MAX)) {
    const m = /^(\$[^:]{0,240}):([a-z]{1,8})$/.exec(String(s == null ? '' : s));
    if (!m || !MES_TYPES.test(m[2])) continue;
    // Un segment qui n'est pas déjà propre (une donnée découpée par ses points) fait tomber TOUTE l'entrée.
    const ch = m[1].split('.').map((p, i) => { if (i === 0) return /^\$(?:\[\])*$/.test(p) ? p : null; const a = /^(.*?)((?:\[\])*)$/.exec(p); return mesCle(a[1]) === a[1] ? a[1] + a[2] : null; });
    if (ch.includes(null)) continue;
    const t = ch.join('.') + ':' + m[2];
    if (!out.includes(t)) out.push(t);
  }
  return out;
}
// </forme-regle>
