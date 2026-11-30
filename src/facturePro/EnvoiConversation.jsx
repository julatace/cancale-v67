// ── src/facturePro/EnvoiConversation.jsx — la facture DANS LA CONVERSATION de la vente (29 nov., lot factures-acheteur) ──
// Quand VRM ne connaît pas l'e-mail de l'acheteur (Vinted sans e-mail Pro, Leboncoin, Vestiaire) — ou quand il préfère —
// la facture part par un LIEN signé (api/_lib/facture-lien.js : non devinable, expirant, révocable) collé dans la
// conversation de la vente. L'app ne fait AUCUN geste sur la plateforme (CLAUDE.md §3, « toute action dans l'extension ») :
// SON toucher copie le message prêt et ouvre la conversation dans le panneau de l'extension (`ouvrirPanneau`, la porte
// `agirMaintenant` comprise) ; il colle et envoie. « Envoyée » n'est jamais écrit sans preuve : l'ouverture du lien,
// notée par le serveur, dit « Lien ouvert le … ».
// ⚠️ Contrat attendu de l'extension (pas encore là, rapporté) : `page=messages&ids=<conversation>&action=facture&lien=<id>`
//    ⇒ le panneau pré-remplit le message de `texteConversation` et, après l'envoi, appelle
//    `/api/compte?mode=facture-pro` {action:'conversation-envoyee', id, conversation, message} (preuve : l'id du
//    message rendu par la plateforme). Tant qu'elle ne le sait pas : copier + ouvrir, comme ici.
import React from 'react';
import { tr } from '../i18n/index.js';
import { fetchBorne, DELAI_ROUTE_MS } from '../reseauBorne.js';
import { BoutonBase } from '../composants/Bouton.jsx';
import { texteConversation, etatEnvoiFacture } from './envoiAcheteur.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { jourParis } from './regle.js';
// (29 nov., lot factures-acheteur-2) Le texte de SA fiche (« Ma facture » → Le message dans la conversation), la preuve
// « posté dans la conversation » (`conv`, écrite par le serveur sur l'identifiant du message), et eBay par sa messagerie.
import { convPostee } from './messageConversation.js';
import { useFicheFacturation } from '../FacturePro.jsx';

async function routeLien(deps, corps) {
  try {
    const r = await fetchBorne(fetch, '/api/compte?mode=facture-pro', { method: 'POST', headers: { 'Content-Type': 'application/json', ...deps.enTeteSession() }, body: JSON.stringify(corps) }, DELAI_ROUTE_MS);
    const j = await r.json().catch(() => null);
    return { code: r.status, j: j || {} };
  } catch (_) { return { code: 0, j: { message: tr('fa.reseau') } }; }
}

// Les ouvertures de liens (une lecture partagée, trois états : undefined en cours · null pas su · objet).
let _vues; let _vuesEnCours = null; const _ecoutesVues = new Set();
export function relireVues(deps) {
  if (_vuesEnCours) return _vuesEnCours;
  _vuesEnCours = routeLien(deps, { action: 'liens-vues' }).then((r) => {
    const v = r.code === 200 && r.j && r.j.vues && typeof r.j.vues === 'object' ? r.j.vues : null;
    if (v || _vues === undefined) _vues = v;
    _vuesEnCours = null; _ecoutesVues.forEach((f) => { try { f(_vues); } catch (_) {} }); return _vues;
  });
  return _vuesEnCours;
}
export function useVuesLiens(deps) {
  const [v, setV] = React.useState(_vues);
  React.useEffect(() => { _ecoutesVues.add(setV); if (_vues === undefined || _vues === null) relireVues(deps); return () => { _ecoutesVues.delete(setV); }; }, [deps]);
  return v;
}

const dateCourte = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return jourParis(iso); } };

// La phrase d'état d'une pièce (la règle : `etatEnvoiFacture`), par tr().
export function phraseEtat(e) {
  if (!e) return '';
  const d = e.le ? dateCourte(e.le) : '';
  if (e.cle === 'envoyee' && e.via === 'conversation') return tr(e.auto ? 'fa.conv.posteeAuto' : 'fa.conv.postee', { date: d });
  if (e.cle === 'envoyee' && e.via === 'ebay') return tr('fa.ebay.partiLe', { date: d });
  if (e.cle === 'envoyee') return tr(e.auto ? 'fa.etat.envoyeeAuto' : 'fa.etat.envoyee', { date: d });
  if (e.cle === 'lien-ouvert') return tr('fa.etat.lienOuvert', { date: d });
  if (e.cle === 'echec') return tr('fa.etat.echec', { raison: e.raison });
  if (e.cle === 'incertaine') return tr('fa.etat.incertaine');
  if (e.cle === 'annulee') return tr('fa.etat.annulee', { numero: e.numero });
  if (e.cle === 'en-cours') return tr('fa.etat.enCours');
  if (e.cle === 'lien-pret') return tr('fa.etat.lienPret');
  if (e.cle === 'emise') return tr('fa.etat.emise');
  return tr('fa.etat.aFaire');
}

// `piece` : { id, numero, emiseLe, envoi, annuleePar, langue } ; `site` ; `conversation` ; `compte` (uid Vinted, pour la porte) ;
// `prenom` : le prénom PROUVÉ de l'acheteur s'il est connu (sinon rien) ; `avoir` : vrai pour un avoir.
// `ebay` : { orderId, compte } pour la messagerie eBay (la commande de CETTE pièce).
async function routeEbay(deps, corps) {
  try {
    const r = await fetchBorne(fetch, '/api/ebay', { method: 'POST', headers: { 'Content-Type': 'application/json', ...deps.enTeteSession() }, body: JSON.stringify(corps) }, DELAI_ROUTE_MS);
    const j = await r.json().catch(() => null);
    return { code: r.status, j: j || {} };
  } catch (_) { return { code: 0, j: { error: tr('fa.reseau') } }; }
}
export function EnvoiConversation({ deps, piece, site = 'vinted', conversation = '', compte = '', prenom = '', avoir = false, ebay = null }) {
  const vues = useVuesLiens(deps);
  const cfg = useFicheFacturation(deps);
  const [ebayIci, setEbayIci] = React.useState(null);
  const [lien, setLien] = React.useState(null);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState(null);
  if (!piece || !piece.id || !piece.emiseLe) return null;
  const e = etatEnvoiFacture(piece, { vue: vues ? vues[piece.id] : null, lien });
  const texteDe = (url) => texteConversation({ numero: piece.numero, lien: url, prenom, avoir, langue: piece.langue === 'en' ? 'en' : 'fr', cfg: cfg || null, centimes: piece.centimes != null ? Number(piece.centimes) : null });
  const texte = lien ? texteDe(lien.url) : '';
  const postee = convPostee(piece) ? piece.conv : null;
  const msgEbay = ebayIci || (piece.ebayMsg && typeof piece.ebayMsg === 'object' ? piece.ebayMsg : null);
  const preparer = async () => {
    setOccupe(true); setMsg(null);
    const r = await routeLien(deps, { action: 'lien', confirme: true, id: piece.id });
    setOccupe(false);
    if (r.code === 200 && r.j.lien) { setLien(r.j.lien); return r.j.lien; }
    setMsg({ ko: true, t: r.j.message || tr('fa.lienPasCree') });
    return null;
  };
  const copierOuvrir = async () => {
    const l = lien || await preparer(); if (!l) return;
    const t = texteDe(l.url);
    if (!t) { setMsg({ ko: true, t: tr('fa.msg.pasRempli') }); return; }
    let copie = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); copie = true; } } catch (_) { copie = false; }
    setMsg({ t: copie ? tr('fa.copie') : tr('fa.copieRatee') });
    if (site === 'vinted' || site === 'leboncoin' || site === 'vestiaire') ouvrirPanneau({ site, page: 'messages', ids: conversation ? [conversation] : [], compte: compte || '*' });
  };
  // eBay : la messagerie d'eBay (api/_lib/facture-ebay-message.js), SON toucher confirmé, une fois par pièce.
  const envoyerEbay = async () => {
    if (!ebay || !ebay.orderId) return;
    if (!(await deps.askConfirm({ title: tr('fa.ebay.titre'), desc: tr('fa.ebay.desc'), ok: tr('fa.ebay.ok') }))) return;
    setOccupe(true); setMsg(null);
    const r = await routeEbay(deps, { action: 'facturemessage', id: piece.id, orderId: String(ebay.orderId), compte: ebay.compte || 'principal', confirme: true });
    setOccupe(false);
    if (r.code === 200 && r.j.ok && r.j.ebayMsg) { setEbayIci(r.j.ebayMsg); setMsg({ t: tr('fa.ebay.parti') }); return; }
    if (r.j.reason === 'incertain') setEbayIci({ etat: 'incertaine', at: new Date().toISOString() });
    setMsg({ ko: true, t: r.j.error || tr('fa.ebay.pasParti') });
  };
  const couper = async () => {
    if (!(await deps.askConfirm({ title: tr('fa.couperTitre'), desc: tr('fa.couperDesc'), ok: tr('fa.couper'), danger: true }))) return;
    setOccupe(true); const r = await routeLien(deps, { action: 'lien-couper', confirme: true, id: piece.id }); setOccupe(false);
    if (r.code === 200) { setLien(null); setMsg({ t: tr('fa.coupe') }); } else setMsg({ ko: true, t: r.j.message || tr('fa.pasCoupe') });
  };
  return (
    <section className="vrm-fp-section vrm-fa-conv" data-fa-conv={site} data-fa-conv-etat={e.cle}>
      <h3>{tr('fa.conv.titre')}</h3>
      <p className="vrm-fp-muet" data-fa-conv-phrase="">{site === 'ebay' ? tr(ebay && ebay.orderId ? 'fa.ebay.phrase' : 'fa.conv.ebay') : tr('fa.conv.phrase')}</p>
      {e.cle === 'lien-ouvert' ? <p className="vrm-fp-muet" data-fa-lien-ouvert={String(e.n)}>{phraseEtat(e)}</p> : null}
      {postee ? <p className="vrm-fp-muet" data-fa-conv-postee={postee.message}>{tr(postee.auto ? 'fa.conv.posteeAuto' : 'fa.conv.postee', { date: dateCourte(postee.at) })}</p> : null}
      {site === 'ebay' && msgEbay && msgEbay.etat === 'envoyee' ? <p className="vrm-fp-muet" data-fa-ebay-parti={msgEbay.at}>{tr('fa.ebay.partiLe', { date: dateCourte(msgEbay.at) })}</p> : null}
      {site === 'ebay' && msgEbay && msgEbay.etat === 'incertaine' ? <p className="vrm-fp-muet is-ambre" data-fa-ebay-incertain="">{tr('fa.ebay.incertain')}</p> : null}
      {texte ? <textarea className="vrm-fa-texte" readOnly value={texte} rows={5} aria-label={tr('fa.conv.message')} data-fa-texte="" onFocus={(ev) => ev.target.select()}/> : null}
      <div className="vrm-fp-gestes">
        {site !== 'ebay' ? <BoutonBase variante="secondaire" disabled={occupe} onClick={copierOuvrir} data-fa-copier-ouvrir="">{occupe ? tr('fa.unInstant') : tr('fa.copierOuvrir')}</BoutonBase>
          : <>
            {ebay && ebay.orderId && !(msgEbay && (msgEbay.etat === 'envoyee' || msgEbay.etat === 'incertaine')) ? <BoutonBase variante="secondaire" disabled={occupe} onClick={envoyerEbay} data-fa-ebay-envoyer="">{occupe ? tr('fa.unInstant') : tr('fa.ebay.bouton')}</BoutonBase> : null}
            <BoutonBase variante="discret" disabled={occupe} onClick={preparer} data-fa-lien="">{occupe ? tr('fa.unInstant') : tr('fa.creerLien')}</BoutonBase>
          </>}
        {lien ? <BoutonBase variante="discret" disabled={occupe} onClick={couper} data-fa-couper="">{tr('fa.couper')}</BoutonBase> : null}
      </div>
      {lien ? <p className="vrm-fp-muet" data-fa-lien-exp={lien.exp}>{tr('fa.lienValable', { date: dateCourte(lien.exp) })}</p> : null}
      {msg ? <p className={`vrm-fp-retour-msg${msg.ko ? ' is-ko' : ''}`} role="status" data-fa-conv-msg={msg.ko ? 'ko' : 'ok'}>{msg.t}</p> : null}
    </section>
  );
}
