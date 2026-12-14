// ── eBAY : LA VIDÉO D'UNE ANNONCE (9 déc., lot ebay-retour-video) ───────────────────────────────
// Sa courte vidéo (un fichier à LUI) ajoutée à une annonce eBay par l'API Media, sur SON toucher. Actions de
// api/ebay.js (aucune fonction nouvelle, toujours 12) :
//   · `videocreer`     — `POST /commerce/media/v1_beta/video` {title, size, classification:['ITEM']} ⇒ 201 +
//                        en-tête Location (l'id de la vidéo). Le fichier est jugé AVANT (format, poids, durée :
//                        src/ebay/videoEbay.js) ; `confirme` exigé avant le jeton ;
//   · `videomorceau`   — `POST /video/{id}/upload`, `Content-Type: application/octet-stream`, un morceau de
//                        ≤ 2,5 Mio avec `Content-Range: bytes a-b/total` (la spécification le prévoit pour la
//                        reprise ; une requête Vercel ne dépasse pas 4,5 Mo) ;
//   · `videostatut`    — `GET /video/{id}` ⇒ PENDING_UPLOAD · PROCESSING · LIVE · BLOCKED · PROCESSING_FAILED ;
//   · `videorattacher` — seulement une vidéo LIVE (relue juste avant), annonce EN LIGNE sans variantes (GetItem),
//                        `ReviseItem` <VideoDetails><VideoID>, puis RELU : « fait » seulement si GetItem montre
//                        ce VideoID. Gratuit chez eBay ; aucune livraison touchée (§2.8).
// Hôte de l'API Media : apim.ebay.com (spécification OpenAPI `commerce_media_v1_beta`) ; droit `sell.inventory`
// (déjà accordé, api/_lib/ebay.js SCOPES). ⚠️ NON MESURÉ (aucune vidéo envoyée) : l'envoi en morceaux et les
// réponses intermédiaires (200 ou 308) ; une réponse inattendue ⇒ « incertain » ou « illisible », jamais « fait ».
import { fetchAvecDelai } from './fetch-delai.js';
import { lireXmlEbay } from './ebay-gestion.js';
import { jugerVideo, plageOctets, statutVideo, ID_VIDEO, VIDEO_MORCEAU_OCTETS, VIDEO_MAX_OCTETS, marcheVideoDocumente } from '../../src/ebay/videoEbay.js';

export const MEDIA_ORIGIN = 'https://apim.ebay.com';
const texte = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v));
const idItem = (v) => /^\d{1,19}$/.test(String(v || ''));
const echec = (error, status = 400, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });
const succes = (body) => ({ status: 200, body: { ok: true, ...body } });
const incertain = (quoi) => echec(`eBay n’a pas répondu clairement — je ne sais pas si ${quoi}. Regarde l’annonce sur eBay avant de recommencer.`, 504, 'incertain');
const RAISON_VIDEO = {
  format: 'eBay ne prend que des vidéos .mp4 (MPEG-4 AVC).',
  'taille-pas-lue': 'Le poids de la vidéo n’a pas pu être lu.',
  'trop-lourde': 'eBay prend 150 Mo au plus.',
  'duree-pas-lue': 'La durée de la vidéo n’a pas pu être lue.',
  'trop-longue': 'eBay prend une minute au plus.',
};
// L'id d'une vidéo dans l'en-tête Location (« …/video/{id} »).
export function idDeLocation(loc) {
  const m = /\/video\/([A-Za-z0-9_-]{6,64})\/?$/.exec(String(loc || '').trim());
  return m ? m[1] : null;
}
// Le VideoID que GetItem montre sur l'annonce, ou '' (aucun).
export function videoDeGetItem(root) {
  const it = root && root.Item;
  if (!it) return null;
  const vd = it.VideoDetails;
  const ids = vd == null ? [] : Array.isArray(vd.VideoID) ? vd.VideoID : [vd.VideoID];
  return { itemId: texte(it.ItemID), statut: texte(it.SellingStatus && it.SellingStatus.ListingStatus), variantes: !!it.Variations, videos: ids.map(texte).map((s) => s.trim()).filter(Boolean) };
}

export function creerVideoEbay({ accessToken, tradingCall, fetcher = (...a) => fetchAvecDelai(...a), mediaOrigin = MEDIA_ORIGIN, marketplace: marche = 'EBAY_FR', decoder = (b64) => Buffer.from(b64, 'base64') }) {
  const mk = () => (typeof marche === 'function' ? marche() : marche);
  const jeton = async (ctx) => { const r = await accessToken(ctx); return r && r.ok && r.token ? r : { ko: echec((r && r.error) || 'Compte eBay indisponible.', (r && r.status) || 502, r && r.reason) }; };
  const M = `${mediaOrigin}/commerce/media/v1_beta`;
  async function appel(url, token, { method = 'GET', json, octets, plage } = {}) {
    try {
      const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
      let body;
      if (json !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
      if (octets) { headers['Content-Type'] = 'application/octet-stream'; headers['Content-Length'] = String(octets.length); if (plage) headers['Content-Range'] = plage; body = octets; }
      const r = await fetcher(url, { method, headers, ...(body !== undefined ? { body } : {}) });
      const txt = await r.text().catch(() => ''); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (_) {}
      return { status: r.status, ok: r.status >= 200 && r.status < 300, data, headers: r.headers };
    } catch (_) { return { status: 0, ok: false, data: null, coupure: true }; }
  }
  const getItem = async (token, itemId) => {
    const r = await tradingCall(token, 'GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
    return r && r.ok ? videoDeGetItem(lireXmlEbay(r.xml, 'GetItem')) : null;
  };

  async function creer(b, ctx) {
    if (b.confirme !== true) return echec('Confirme l’envoi de la vidéo : rien n’a été envoyé.', 400, 'confirmation');
    if (!idItem(b.itemId)) return echec('Annonce invalide.');
    const j = jugerVideo({ taille: b.taille, duree: b.duree, type: b.type, nom: b.nom });
    if (!j.ok) return echec(RAISON_VIDEO[j.raison] + ' Rien n’a été envoyé.', 400, j.raison);
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const titre = String(b.titre || '').replace(/<[^>]*>/g, '').trim().slice(0, 80) || `Annonce ${b.itemId}`;
    const r = await appel(`${M}/video`, a.token, { method: 'POST', json: { title: titre, size: j.taille, classification: ['ITEM'] } });
    if (r.coupure || r.status >= 500) return incertain('la vidéo a été créée');
    if (r.status === 401 || r.status === 403) return echec('eBay n’a pas autorisé VRM à envoyer une vidéo. Reconnecte ton compte eBay.', 200, 'scope');
    if (!r.ok) return echec('eBay a refusé la vidéo (format, poids ou durée). Rien n’a été envoyé.', r.status >= 400 ? r.status : 502, 'refus');
    const id = idDeLocation(r.headers && r.headers.get ? r.headers.get('location') : '');
    if (!id) return incertain('la vidéo a été créée');
    return succes({ videoId: id, taille: j.taille, documente: marcheVideoDocumente(mk()) });
  }
  async function morceau(b, ctx) {
    if (b.confirme !== true) return echec('Confirme l’envoi de la vidéo : rien n’a été envoyé.', 400, 'confirmation');
    if (!ID_VIDEO.test(String(b.videoId || ''))) return echec('Vidéo invalide.');
    const plage = plageOctets(b.debut, b.fin, b.total);
    if (!plage || typeof b.donnees !== 'string' || b.donnees.length > Math.ceil(VIDEO_MORCEAU_OCTETS / 3) * 4 + 8) return echec('Morceau de vidéo invalide.', 400, 'morceau');
    let octets; try { octets = decoder(b.donnees); } catch (_) { octets = null; }
    if (!octets || octets.length !== b.fin - b.debut + 1 || b.total > VIDEO_MAX_OCTETS) return echec('Morceau de vidéo incomplet — rien n’a été envoyé.', 400, 'morceau');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await appel(`${M}/video/${encodeURIComponent(b.videoId)}/upload`, a.token, { method: 'POST', octets, plage });
    if (r.coupure || r.status >= 500) return incertain('ce morceau de la vidéo est parti');
    if (!(r.ok || r.status === 308)) return echec('eBay a refusé ce morceau de la vidéo.', r.status >= 400 ? r.status : 502, 'refus');
    return succes({ recu: b.fin + 1, total: b.total, fini: b.fin + 1 === b.total });
  }
  async function statut(b, ctx) {
    if (!ID_VIDEO.test(String(b.videoId || ''))) return echec('Vidéo invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const r = await appel(`${M}/video/${encodeURIComponent(b.videoId)}`, a.token);
    if (!r.ok || !r.data || typeof r.data !== 'object') return echec('eBay n’a pas rendu l’état de la vidéo.', r.status >= 400 ? r.status : 502, 'pas-su');
    const s = statutVideo(r.data.status);
    if (s === 'inconnu') return echec('eBay a rendu l’état de la vidéo sous une forme que VRM ne sait pas lire.', 502, 'illisible');
    return succes({ statut: s, message: String(r.data.statusMessage || '').slice(0, 300) });
  }
  async function rattacher(b, ctx) {
    if (b.confirme !== true) return echec('Confirme l’ajout de la vidéo à l’annonce : rien n’a été envoyé.', 400, 'confirmation');
    if (!idItem(b.itemId) || !ID_VIDEO.test(String(b.videoId || ''))) return echec('Annonce ou vidéo invalide.');
    const a = await jeton(ctx); if (a.ko) return a.ko;
    const s = await appel(`${M}/video/${encodeURIComponent(b.videoId)}`, a.token);
    const st = s.ok && s.data ? statutVideo(s.data.status) : null;
    if (st !== 'LIVE') return echec(st ? `La vidéo n’est pas prête chez eBay (${st}) — rien n’a été envoyé.` : 'eBay n’a pas rendu l’état de la vidéo — rien n’a été envoyé.', 409, 'pas-prete');
    const avant = await getItem(a.token, b.itemId);
    if (!avant) return echec('eBay n’a pas rendu l’annonce — rien n’a été envoyé.', 503, 'pas-su');
    if (avant.statut && avant.statut !== 'Active') return echec('Cette annonce n’est plus en ligne — rien n’a été envoyé.', 409, 'pas-en-ligne');
    if (avant.variantes) return echec('eBay ne prend pas de vidéo sur une annonce à variantes — rien n’a été envoyé.', 409, 'variantes');
    if (avant.videos.includes(String(b.videoId))) return succes({ deja: true, itemId: b.itemId, videoId: b.videoId });
    const w = await tradingCall(a.token, 'ReviseItem', `<Item><ItemID>${b.itemId}</ItemID><VideoDetails><VideoID>${b.videoId}</VideoID></VideoDetails></Item>`);
    if (!w || w.status === 0 || !w.ack) return incertain('la vidéo a été ajoutée');
    if (!w.ok) return echec(`eBay a refusé la vidéo sur cette annonce${w.err ? ' : ' + String(w.err).slice(0, 200) : ''}.`, 422, 'refus');
    const apres = await getItem(a.token, b.itemId);
    if (!apres || !apres.videos.includes(String(b.videoId))) return { status: 200, body: { ok: false, reason: 'pas-relu', error: 'eBay a accepté, mais l’annonce relue ne montre pas la vidéo — regarde-la sur eBay.' } };
    return succes({ itemId: b.itemId, videoId: b.videoId, relu: true });
  }
  return { creer, morceau, statut, rattacher };
}
