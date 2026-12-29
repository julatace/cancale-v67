// L'APPEL DE L'EXTENSION (collé dans le paquet par scripts/recopier-moteur-bordereaux.cjs) : les lignes que l'app écrit AVANT
// `composerBordereaux` (« Imprimer N bordereaux », `composerLot` d'App.jsx) — SON numéro par l'identité de l'annonce
// (`numeroVendeurDe`), la description seulement si SA règle la lit (`skuVeutDescription`), la lecture de SON numéro écrit par
// l'identifiant (`noterLectureNumero`, comme `mapWardrobeItem`) — puis `composerBordereaux(items, () => null, { apercu: false })`,
// la place gardée de chaque forme (`posForFormat` de l'app rend null). Sans abonnement (lecture seule) : rien.
const __octets = (b64) => { const bin = atob(String(b64 || '')); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
export async function imprimerPourExtension(moteur, pdfs) {
  const M = moteur || {};
  __ctx({ donnees: M.donnees || {} }); __abo(M.abonnement || undefined); __lg(M.langue || 'fr');
  if (__ls()) return { ok: false, code: 'abonnement', illisibles: [] };
  __oublier();
  const parTx = new Map((M.items || []).map((it) => [String(it.tx), it]));
  let sku = false; try { sku = !!__sku(reglageTamponsChoisi()); } catch (_) { sku = false; }
  const items = [], illisibles = [];
  for (const p of pdfs || []) {
    const it = parTx.get(String(p && p.tx)) || {};
    let pdfBuf = null; try { pdfBuf = __octets(p.b64); } catch (_) { pdfBuf = null; }
    if (!pdfBuf) { illisibles.push(String(p && p.tx)); continue; }
    if (it.lecture && it.itemId) __noter(it.itemId, it.lecture);
    let nv = ''; try { nv = !it.retour && it.itemId ? __nv('vinted', it.itemId) : ''; } catch (_) { nv = ''; }
    items.push({ numero: it.numero || '', title: it.title || '', ...(nv ? { numeroVendeur: nv } : {}), ...(sku && typeof it.description === 'string' ? { description: it.description } : {}),
      pdfBuf, cle: String(p.tx), site: it.site || 'vinted', ...(it.itemId ? { itemId: String(it.itemId) } : {}), retour: !!it.retour });
  }
  if (!items.length) return { ok: false, code: 'illisibles', illisibles };
  let r;
  try { r = await composerBordereaux(items, () => null, { apercu: false }); } catch (e) { return { ok: false, code: 'illisibles', illisibles: [...illisibles, ...items.map((x) => x.cle)], erreur: String((e && e.message) || e).slice(0, 200) }; }
  const pages = r.planche ? r.planche.feuilles : (r.plages || []).reduce((n, x) => n + (Number(x.n) || 0), 0);
  return { ok: true, octets: r.bytes, nom: r.filename, pages, mode: r.mode, inclus: (r.reussis || []).map((i) => ({ tx: items[i].cle, pages: (r.plages || []).find((x) => x.index === i)?.n || 0 })),
    illisibles: [...illisibles, ...(r.rates || []).map((i) => items[i].cle)], offrePasLue: r.offrePasLue || 0, fiches: r.fiches || 0, dits: __dits() };
}
