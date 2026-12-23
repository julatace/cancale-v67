// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE PRO — LEBONCOIN, EBAY, VESTIAIRE (10 nov., lot S)
// ════════════════════════════════════════════════════════════════════════════
// Dans le détail d'une vente Leboncoin, eBay ou Vestiaire d'un vendeur PRO (sa
// fiche « Ma facture » porte un SIRET valide) ET d'un compte qu'il a dit
// professionnel (11 nov., src/facturePro/comptes.js ; jamais répondu ⇒ on demande) :
//   · facture déjà émise ⇒ « Facture FA-… » (PDF, partager) ;
//   · la vente ne peut pas être facturée ⇒ la raison, en mots (src/facturePro/sources.js) ;
//   · sinon « Faire la facture » : l'acheteur (que la plateforme ne donne pas) se
//     RECOPIE, le prix et la date sont ceux de la vente lue, l'aperçu exact, puis
//     « Émettre la facture » (confirmé) — numéro de la MÊME suite que Vinted.
// VRM n'envoie pas ces factures par e-mail (aucune adresse prouvée) : PDF.
// Le serveur (api/_lib/facture-autres.js) relit la vente lui-même et refait la règle.
import { fetchBorne, DELAI_ROUTE_MS, NOM_DELAI } from './reseauBorne.js';
import React from 'react';
import { SheetShell } from './composants/SheetShell.jsx';
import { ApercuFacture, MiniatureFacture, apercuEnGrand, useFicheFacturation, FicheFacturation, relireFactures, ecrireChampsFiche } from './FacturePro.jsx';
import { compteFacturable, avecCompte, compteDeVente } from './facturePro/comptes.js';
import { verifierSiret, manquantsVendeur, manquantsVente, contenuFacture, euros, jourParis, nomFichier } from './facturePro/regle.js';
import { PLATEFORMES, venteAutre, idFactureAutre, manquantsAcheteurSaisi, venteFacture, ID_FACTURE_AUTRE_RE, idAcheteurPlateforme, separerNomAdresse, joindreNomAdresse, memoAcheteur, avecMemoAcheteur, ID_MEMO_ACHETEURS } from './facturePro/sources.js';
import { tr } from './i18n/index.js';
import { EnvoiConversation, useVuesLiens, phraseEtat } from './facturePro/EnvoiConversation.jsx';   // (29 nov., lot factures-acheteur)
import { etatEnvoiFacture, bloqueFacture, AMBRE } from './facturePro/envoiAcheteur.js';
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais

const RE_AVOIR_AUTRE = /^email_invoice_av(lbc|ebay|vc)[0-9A-Za-z-]+$/;
const idAvoirAutre = (plateforme, ref) => idFactureAutre(plateforme, ref).replace(/^email_invoice_/, 'email_invoice_av');
// ── Les factures de ces plateformes, lues une fois pour tout l'écran ─────────
// Trois états : undefined en cours · null pas su · Map id → ligne projetée (§4.4).
let _f; let _enCours = null; const _ecoutes = new Set();
export function relireFacturesAutres(deps) {
  if (_enCours) return _enCours;
  // (29 nov., lot factures-acheteur) + les AVOIRS de ces pièces (`email_invoice_av{lbc,ebay,vc}…`), « annulée par », le lien.
  _enCours = deps.lireTout('or=(id.like.email_invoice_lbc*,id.like.email_invoice_ebay*,id.like.email_invoice_vc*,id.like.email_invoice_avlbc*,id.like.email_invoice_avebay*,id.like.email_invoice_avvc*)&select=id,numero:data->>number,emiseLe:data->>emiseLe,plateforme:data->>plateforme,reference:data->>reference,acheteur:data->contenu->acheteur->>nom,ttc:data->contenu->totaux->>ttc,annuleePar:data->>annuleePar,lienExp:data->lien->>exp,envoi:data->envoi,conv:data->conv,ebayMsg:data->ebayMsg', { strict: true })
    .catch(() => null)
    .then((r) => {
      _f = Array.isArray(r) ? new Map(r.filter((x) => x && (ID_FACTURE_AUTRE_RE.test(String(x.id)) || RE_AVOIR_AUTRE.test(String(x.id))) && x.emiseLe).map((x) => [String(x.id), x])) : null;
      _enCours = null; _ecoutes.forEach((s) => { try { s(_f); } catch (_) {} });
      return _f;
    });
  return _enCours;
}
function useFacturesAutres(deps) {
  const [f, setF] = React.useState(_f);
  React.useEffect(() => { _ecoutes.add(setF); if (_f === undefined || _f === null) relireFacturesAutres(deps); return () => { _ecoutes.delete(setF); }; }, [deps]);
  return f;
}
async function lireContenu(deps, id) {
  const r = await deps.lireTout(`id=eq.${encodeURIComponent(id)}&select=contenu:data->contenu`, { strict: true }).catch(() => null);
  return Array.isArray(r) && r[0] && r[0].contenu ? r[0].contenu : null;
}
async function ouvrirPdf(contenu, deps, partager = false) {
  const { pdfFacture } = await import('./facturePro/pdf.js');
  const nom = nomFichier(contenu);
  const blob = new Blob([await pdfFacture(contenu)], { type: 'application/pdf' });
  if (partager) {
    try { const f = new File([blob], nom, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nom }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  if (deps.ouvrirPdfOnglet && deps.ouvrirPdfOnglet(url, nom, `Facture ${contenu.numero}`)) return;
  const a = document.createElement('a'); a.href = url; a.download = nom; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function route(deps, corps) {
  try {
    // (11 nov., réseau instable) Bornée, comme src/FacturePro.jsx (rejeu = même facture).
    const r = await fetchBorne(fetch, '/api/compte?mode=facture-autre', { method: 'POST', headers: { 'Content-Type': 'application/json', ...deps.enTeteSession() }, body: JSON.stringify(corps) }, DELAI_ROUTE_MS);
    const j = await r.json().catch(() => null);
    return { code: r.status, j: j || {} };
  } catch (e) { return { code: 0, j: { message: typeof navigator !== 'undefined' && navigator.onLine === false && !(e && e.name === NOM_DELAI) ? "Pas de réseau : rien n'a été fait." : "La réponse n'est pas arrivée (réseau trop faible). Réessaie : si elle était partie, tu retrouveras la même facture, jamais une deuxième." } }; }
}
// Pro = sa fiche « Ma facture » porte un SIRET valide. `undefined` = pas su encore.
const estPro = (cfg) => (cfg === undefined ? undefined : !!(cfg && verifierSiret(cfg.siret).etat === 'ok'));

// `plateforme` : leboncoin · ebay · vestiaire ; `vente` : la vente BRUTE de la plateforme
// (ligne de `lbc_ventes`, commande eBay, vente Vestiaire avec son `id`).
export function FactureAutreVente({ plateforme, vente, deps }) {
  const cfg = useFicheFacturation(deps);
  const f = useFacturesAutres(deps);
  const [ouverte, setOuverte] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  if (!PLATEFORMES[plateforme] || !vente) return null;
  const v = venteAutre(plateforme, vente);
  const ref = plateforme === 'leboncoin' ? String(vente.txId || '') : plateforme === 'ebay' ? String(vente.orderId || '') : String(vente.id || vente.productId || '');
  const id = ref ? idFactureAutre(plateforme, ref) : '';
  const emise = f instanceof Map && id ? f.get(id) : null;
  const voir = async (partager) => { setOccupe(true); const c = await lireContenu(deps, id); setOccupe(false); if (!c) { deps.toast("Le PDF n'a pas pu être lu — réessaie dans un instant."); return; } await ouvrirPdf(c, deps, partager); };
  if (emise) {
    return <div className="vrm-fp-vente vrm-fa" data-fa-plateforme={plateforme} data-fa-ref={ref} data-fa-etat="emise">
      <button type="button" className="vrm-fp-vente-ligne" disabled={occupe} onClick={() => voir(false)} data-fa-pdf="">
        <b>Facture {emise.numero}</b><span>émise le {jourParis(emise.emiseLe)} · à joindre au colis ou à partager</span>
      </button>
      <BoutonBase variante="secondaire"  disabled={occupe} onClick={() => voir(true)}>Partager</BoutonBase>
      {/* (29 nov., lot factures-acheteur) « Envoyer à l'acheteur », l'avoir : la feuille de la pièce émise. */}
      <BoutonBase variante="secondaire" disabled={occupe} onClick={() => setOuverte(true)} data-fa-ouvrir-emise="">{v.code === 'annulee' && !(f.get(idAvoirAutre(plateforme, ref))) ? tr('fa.avoirOk') : tr('fa.envoyerCourt')}</BoutonBase>
      {ouverte ? <FeuilleFactureAutre brut={vente} compteEbay={plateforme === 'ebay' ? String(vente._compte || 'principal') : ''} v={{ ...v, plateforme, ref }} cfg={cfg} deps={deps} deja={emise} avoirLu={f.get(idAvoirAutre(plateforme, ref)) || null} annulee={v.code === 'annulee'}
        conversation={String(vente.conversationId || vente.conversation_id || '')} fermer={() => setOuverte(false)}/> : null}
    </div>;
  }
  if (estPro(cfg) !== true || f === undefined) return null;
  // (11 nov., lot DJ1) Seulement un compte PROFESSIONNEL : jamais répondu ⇒ on DEMANDE ; « non » ⇒ rien.
  const compte = compteDeVente(plateforme, vente);
  const cf = compteFacturable(cfg, plateforme, compte);
  if (cf === 'demander') return <QuestionCompte plateforme={plateforme} compte={compte} nom={plateforme === 'ebay' ? String(vente._pseudo || compte) : compte} deps={deps}/>;
  if (cf !== true) return null;
  if (f === null) return <p className="vrm-fp-muet" data-fa-etat="pas-su">Facture : tes factures n'ont pas pu être lues — réessaie dans un instant.</p>;
  if (!v.ok) return <p className="vrm-fp-muet vrm-fp-raison" data-fa-plateforme={plateforme} data-fa-ref={ref} data-fa-etat="refus" data-fa-code={v.code}>Facture : {v.raison}.</p>;
  return <div className="vrm-fp-vente vrm-fa" data-fa-plateforme={plateforme} data-fa-ref={ref} data-fa-etat="a-faire">
    <BoutonBase variante="secondaire" plein  data-fa-faire="" onClick={() => setOuverte(true)}>Faire la facture</BoutonBase>
    {ouverte ? <FeuilleFactureAutre brut={vente} compteEbay={plateforme === 'ebay' ? String(vente._compte || 'principal') : ''} v={v} cfg={cfg} deps={deps} fermer={() => setOuverte(false)}/> : null}
  </div>;
}

// ── (29 nov., lot factures-acheteur) LA CELLULE « FACTURE » À CÔTÉ D'UNE VENTE LEBONCOIN / EBAY / VESTIAIRE ─────────────
// La même règle que le détail (`FactureAutreVente`) : vendeur Pro (SIRET), compte dit professionnel, vente lue ; émise ⇒ SON
// état (`etatEnvoiFacture`) ; vente annulée facturée ⇒ « Émettre l'avoir » (ambre). Le toucher ouvre LA feuille.
export function FactureAutreCellule({ plateforme, vente, deps }) {
  const cfg = useFicheFacturation(deps);
  const f = useFacturesAutres(deps);
  const vues = useVuesLiens(deps);
  const [ouverte, setOuverte] = React.useState(false);
  if (!PLATEFORMES[plateforme] || !vente || !(f instanceof Map) || cfg === undefined) return null;
  const v = venteAutre(plateforme, vente);
  const ref = plateforme === 'leboncoin' ? String(vente.txId || '') : plateforme === 'ebay' ? String(vente.orderId || '') : String(vente.id || vente.productId || '');
  const id = ref ? idFactureAutre(plateforme, ref) : '';
  const emise = id ? f.get(id) : null;
  const av = id ? f.get(idAvoirAutre(plateforme, ref)) || null : null;
  const stop = (ev) => { try { ev.stopPropagation(); } catch (_) {} };
  const attrs = { 'data-fa-cellule': 'cellule', 'data-fa-site': plateforme, 'data-fa-ref': ref, 'data-fiche-ligne-ignore': '', 'data-sans-glisse': '',
    // Les clics et touches DANS la feuille (un portail) remontent l'arbre React : ils ne doivent pas ouvrir la rangée.
    onClick: (ev) => { try { ev.stopPropagation(); } catch (_) {} }, onKeyDown: (ev) => { try { ev.stopPropagation(); } catch (_) {} } };
  if (emise) {
    const annulee = v.code === 'annulee';
    const e = annulee && !av ? { cle: 'avoir-a-faire' } : etatEnvoiFacture(emise, { avoir: av, vue: vues ? vues[id] : null, lien: emise.lienExp ? { exp: Number(emise.lienExp) } : null });
    return <span {...attrs}>
      <button type="button" className={`vrm-fa-cel is-${e.cle}${AMBRE.has(e.cle) || e.cle === 'avoir-a-faire' ? ' is-ambre' : ''}`} data-fa-etat={e.cle} onClick={(ev) => { stop(ev); setOuverte(true); }}>
        {e.cle === 'lien-ouvert' ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg> : null}
        <span>{e.cle === 'avoir-a-faire' ? tr('fa.avoirOk') : phraseEtat(e)}</span>
      </button>
      {ouverte ? <FeuilleFactureAutre brut={vente} compteEbay={plateforme === 'ebay' ? String(vente._compte || 'principal') : ''} v={{ ...v, plateforme, ref }} cfg={cfg} deps={deps} deja={emise} avoirLu={av} annulee={annulee} conversation={String(vente.conversationId || vente.conversation_id || '')} fermer={() => setOuverte(false)}/> : null}
    </span>;
  }
  if (estPro(cfg) !== true) return null;
  const cf = compteFacturable(cfg, plateforme, compteDeVente(plateforme, vente));
  if (cf !== true) return null;
  if (!v.ok) return v.code === 'annulee' ? null : <span {...attrs}><span className="vrm-fa-cel is-muet" data-fa-etat="refus" data-fa-code={v.code} title={v.raison}>{tr('fa.pasPossible')}</span></span>;
  const b = bloqueFacture(cfg);
  return <span {...attrs}>
    {b && b.code !== 'lecture' ? <button type="button" className="vrm-fa-cel is-ambre" data-fa-etat="bloque" data-fa-bloque={b.code} title={b.texte} onClick={(ev) => { stop(ev); setOuverte(true); }}>{b.code === 'regime' ? tr('fa.choisirRegime') : tr('fa.completerFiche')}</button>
      : <button type="button" className="vrm-fa-envoyer" data-n-famille="second" data-fa-etat="a-faire" onClick={(ev) => { stop(ev); setOuverte(true); }}>{tr('fa.envoyer')}</button>}
    {ouverte ? <FeuilleFactureAutre brut={vente} compteEbay={plateforme === 'ebay' ? String(vente._compte || 'principal') : ''} v={v} cfg={cfg} deps={deps} fermer={() => setOuverte(false)}/> : null}
  </span>;
}

// « Ce compte est-il professionnel ? » — sur la vente, une fois par compte. SON clic écrit
// `comptesFacture` dans sa fiche (relue juste avant ; lecture ratée ⇒ rien écrit).
function QuestionCompte({ plateforme, compte, nom, deps }) {
  const [occupe, setOccupe] = React.useState(false);
  const L = PLATEFORMES[plateforme].l;
  const repondre = async (oui) => {
    setOccupe(true);
    const ok = await ecrireChampsFiche(deps, (frais) => ({ comptesFacture: avecCompte(frais, plateforme, compte, oui) }));
    setOccupe(false);
    if (!ok) deps.toast("Pas enregistré : la base n'a pas répondu. Réessaie.");
  };
  return <div className="vrm-fp-vente vrm-fa vrm-fa-question" data-fa-plateforme={plateforme} data-fa-etat="demander" data-fa-compte={compte}>
    <p className="vrm-fp-muet" style={{ margin: 0 }}>Facture Pro : <span className="vrm-sensible" data-stream-type="compte">{nom || compte}</span> est-il ton compte {L} professionnel ?</p>
    <div className="vrm-fp-gestes">
      <BoutonBase variante="secondaire"  disabled={occupe} data-fa-compte-oui="" onClick={() => repondre(true)}>Oui, facturer</BoutonBase>
      <BoutonBase variante="discret"  disabled={occupe} data-fa-compte-non="" onClick={() => repondre(false)}>Non</BoutonBase>
    </div>
  </div>;
}

function FeuilleFactureAutre({ v, cfg, deps, fermer, deja = null, avoirLu = null, annulee = false, conversation = '', compte = '', brut = null, compteEbay = '' }) {
  const p = v.acheteurPropose || {};
  // (29 nov., lot factures-acheteur-2) UN champ « Nom et adresse » (1re ligne = le nom, la suite = l'adresse), à recopier
  // du bordereau d'un geste ; mémorisé PAR ACHETEUR identifié par SON identifiant sur la plateforme (jamais par
  // ressemblance) ; sans identifiant (Leboncoin, Vestiaire aujourd'hui) : rien n'est mémorisé, et c'est dit. Jamais
  // « Client Leboncoin » : sans nom ni adresse, pas de facture (src/facturePro/sources.js `manquantsAcheteurSaisi`).
  const cleAch = idAcheteurPlateforme(v.plateforme, brut);
  const [bloc, setBloc] = React.useState(joindreNomAdresse(p));
  const [memo, setMemo] = React.useState(undefined);
  const touche = React.useRef(false);
  React.useEffect(() => {
    let mort = false;
    if (!cleAch || deja) { setMemo(null); return undefined; }
    Promise.resolve(deps.lireReglage(ID_MEMO_ACHETEURS)).then((d) => { if (mort) return; const m = memoAcheteur(d, cleAch); setMemo(m); if (m && !touche.current && !(p.nom || p.adresse)) setBloc(joindreNomAdresse(m)); }).catch(() => { if (!mort) setMemo(null); });
    return () => { mort = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleAch]);
  const { nom, adresse } = separerNomAdresse(bloc);
  const [designation, setDesignation] = React.useState(v.designation || '');
  const [fiche, setFiche] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  const [retour, setRetour] = React.useState(null);
  const [emise, setEmise] = React.useState(deja);
  // Le PDF : l'instantané rendu à l'émission, sinon relu (la liste ne porte que les scalaires).
  const pdf = async (partager) => { const c = (emise && emise.contenu) || await lireContenu(deps, idFactureAutre(v.plateforme, v.ref)); if (!c) { deps.toast("Le PDF n'a pas pu être lu — réessaie dans un instant."); return; } await ouvrirPdf(c, deps, partager); };
  const L = PLATEFORMES[v.plateforme].l;
  const acheteur = { nom, adresse };
  const ma = manquantsAcheteurSaisi(acheteur);
  const mv = cfg ? manquantsVendeur(cfg) : [];
  const vente = venteFacture(v, acheteur, designation);
  const mvt = manquantsVente(vente);
  let apercu = null;
  if (cfg && !mv.length && !mvt.length) { try { apercu = contenuFacture(cfg, vente, { numero: '…', emiseLe: Date.now() }); } catch (_) {} }
  const emettre = async () => {
    if (!(await deps.askConfirm({ title: 'Émettre la facture ?', desc: 'Elle reçoit son numéro définitif et ne se modifie plus.', ok: 'Émettre' }))) return;
    setOccupe(true); setRetour(null);
    const r = await route(deps, { action: 'emettre', confirme: true, plateforme: v.plateforme, ref: v.ref, acheteur, designation });
    setOccupe(false);
    if (r.code !== 200) { setRetour(r.j.manquants ? `Il manque ${r.j.manquants.map((m) => m.l).join(', ')}.` : (r.j.message || "La facture n'a pas pu être émise. Réessaie : elle gardera le même numéro.")); return; }
    // Le registre d'Argent → Factures (lot Q) lit toutes les pièces `email_invoice_*` : il la montre aussi.
    setEmise(r.j.facture); relireFacturesAutres(deps); try { relireFactures(deps); } catch (_) {}
    // Mémoriser cet acheteur (son identifiant de plateforme) : relu juste avant, une lecture ratée n'écrit rien.
    if (cleAch) { try { const frais = await deps.lireReglage(ID_MEMO_ACHETEURS); if (frais !== null && frais !== undefined) await deps.ecrireReglage(ID_MEMO_ACHETEURS, avecMemoAcheteur(frais, cleAch, { nom, adresse }), frais || {}); } catch (_) {} }
  };
  // (29 nov., lot factures-acheteur) L'AVOIR : une vente annulée ou retournée ne supprime jamais sa facture ; SON clic confirmé
  // émet un avoir numéroté (api/_lib/facture-autres.js `avoir`, la même série que Vinted).
  const [avoirIci, setAvoirIci] = React.useState(null);
  const av = avoirIci || avoirLu;
  const faireAvoir = async () => {
    if (!(await deps.askConfirm({ title: tr('fa.avoirTitre', { numero: emise.numero }), desc: tr('fa.avoirDesc'), ok: tr('fa.avoirOk'), danger: true }))) return;
    setOccupe(true); setRetour(null);
    const r = await route(deps, { action: 'avoir', confirme: true, plateforme: v.plateforme, ref: v.ref });
    setOccupe(false);
    if (r.code === 200 && r.j.avoir) { setAvoirIci(r.j.avoir); relireFacturesAutres(deps); try { relireFactures(deps); } catch (_) {} }
    else setRetour(r.j.message || tr('fa.avoirRate'));
  };
  const pdfAvoir = async () => { const c = (av && av.contenu) || await lireContenu(deps, idAvoirAutre(v.plateforme, v.ref)); if (!c) { deps.toast(tr('fa.pdfPasLu')); return; } await ouvrirPdf(c, deps, false); };
  const titre = emise ? `Facture ${emise.numero}` : 'Faire la facture';
  return <SheetShell onClose={fermer} titre={fiche ? 'Ma facture' : titre} maxWidth={760} FermeAuRetour={deps.FermeAuRetour} className="vrm-fp-fs" data-fa-feuille={v.ref}>
    <div className="vrm-fp-feuille-corps">
      {fiche ? <FicheFacturation deps={deps} focus={typeof fiche === 'string' ? fiche : null} surPrete={() => setFiche(false)}/>
        : emise ? <>
          <div className="vrm-fp-etat" data-fa-emise={emise.numero} data-fa-avoir={av && av.numero ? av.numero : undefined}><b>{av && av.numero ? tr('fa.etat.annulee', { numero: av.numero }) : tr('fa.emiseLe', { date: jourParis(emise.emiseLe) })}</b><span>{av && av.numero ? tr('fa.avoirReste') : tr('fa.joindre')}</span></div>
          <div className="vrm-fp-gestes">
            <BoutonBase variante="secondaire"  onClick={() => pdf(false)} data-fa-pdf="">{tr('fa.voirPdf')}</BoutonBase>
            <BoutonBase variante="secondaire"  onClick={() => pdf(true)}>{tr('fa.partager')}</BoutonBase>
            {av && av.numero ? <BoutonBase variante="discret" onClick={pdfAvoir} data-fa-voir-avoir={av.numero}>{tr('fa.voirAvoir', { numero: av.numero })}</BoutonBase> : null}
          </div>
          {annulee && !(av && av.numero) ? <div className="vrm-fp-etat is-manque" data-fa-avoir-propose=""><b>{tr('fa.venteAnnulee')}</b><span>{tr('fa.avoirPropose')}</span>
            <BoutonBase variante="primaire" disabled={occupe} onClick={faireAvoir} data-fa-emettre-avoir="">{tr('fa.avoirOk')}</BoutonBase></div> : null}
          {!(av && av.numero) ? <EnvoiConversation deps={deps} site={v.plateforme} conversation={conversation} compte={compte} prenom={emise.acheteur || ''}
            ebay={v.plateforme === 'ebay' ? { orderId: v.ref, compte: compteEbay || 'principal' } : null}
            piece={{ id: idFactureAutre(v.plateforme, v.ref), numero: emise.numero, emiseLe: emise.emiseLe, envoi: emise.envoi || null, annuleePar: emise.annuleePar || '', centimes: emise.ttc != null ? emise.ttc : (emise.contenu && emise.contenu.totaux ? emise.contenu.totaux.ttc : null), conv: emise.conv || null, ebayMsg: emise.ebayMsg || null }}/> : null}
          {!annulee && !(av && av.numero) ? <details className="vrm-fp-plus"><summary>{tr('fa.annuleeQ')}</summary><p className="vrm-fp-muet">{tr('fa.jamaisSupprimee')}</p><BoutonBase variante="discret" disabled={occupe} onClick={faireAvoir} data-fa-annuler="">{tr('fa.avoirOk')}</BoutonBase></details> : null}
        </> : <>
          {mv.length ? <div className="vrm-fp-etat is-manque" data-fa-fiche={mv.length}><b>Ta fiche « Ma facture » n'est pas complète</b><span>Il manque {mv.map((m) => m.l).join(', ')}.</span>
            <BoutonBase variante="primaire"  onClick={() => setFiche(mv[0].champ)}>Compléter ma fiche</BoutonBase></div> : null}
          <section className="vrm-fp-section" data-fa-acheteur="">
            <h3>L'acheteur</h3>
            <p className="vrm-fp-muet" data-fa-source={v.acheteurPropose ? 'propose' : 'saisi'}>{v.acheteurPropose ? `Lu dans la commande ${L} : vérifie-le.` : `${L} ne le donne pas : recopie-le du bordereau.`}</p>
            <label className="vrm-fp-champ is-large" data-fa-nom-adresse="" data-fp-manque={ma.length ? '1' : '0'}><span>{tr('fa.ach.champ')}</span>
              <textarea className="vrm-sensible" data-stream-type="acheteur" rows={4} value={bloc} autoComplete="off" placeholder={tr('fa.ach.exemple')} onChange={(e) => { touche.current = true; setBloc(e.target.value); }}/>
              <small>{tr('fa.ach.aide')}</small></label>
            <p className="vrm-fp-muet" data-fa-memo={cleAch ? (memo ? 'repris' : 'memorise') : 'sans-identifiant'}>{cleAch ? (memo ? tr('fa.ach.repris') : tr('fa.ach.memorise')) : tr('fa.ach.sansId', { site: L })}</p>
          </section>
          <section className="vrm-fp-section">
            <h3>L'article</h3>
            <label className="vrm-fp-champ is-large"><span>Désignation</span><input value={designation} onChange={(e) => setDesignation(e.target.value)}/></label>
            <p className="vrm-fp-muet" data-fa-prix={v.centimes}>Prix : <b className="vrm-fp-chiffre">{euros(v.centimes)}</b> — celui de la vente {L} n° {v.ref}, du {jourParis(v.venteLe)}.</p>
          </section>
          {apercu ? <section className="vrm-fp-section"><h3>Aperçu de la facture</h3><MiniatureFacture ouvrir={() => ouvrirPdf(apercuEnGrand(apercu), deps)}><ApercuFacture contenu={apercu} provisoire sensible numeroLibelle="N° donné à l'émission"/></MiniatureFacture></section> : null}
          {!mv.length && (ma.length || mvt.length) ? <p className="vrm-fp-muet" data-fa-manque="">Il manque {[...ma, ...mvt].map((m) => m.l).filter((x, i, t) => t.indexOf(x) === i).join(', ')}.</p> : null}
          <div className="vrm-fp-gestes is-bas">
            <BoutonBase variante="primaire" plein  data-fa-emettre="" disabled={occupe || !cfg || !!mv.length || !!ma.length || !!mvt.length} onClick={emettre}>{occupe ? 'Un instant…' : 'Émettre la facture'}</BoutonBase>
          </div>
        </>}
      {retour ? <p className="vrm-fp-retour-msg is-ko" role="status" data-fa-retour="ko">{retour}</p> : null}
    </div>
  </SheetShell>;
}

// (La liste des factures émises est le registre d'Argent → Factures, src/FacturePro.jsx :
// il lit toutes les pièces `facture_pro`, Leboncoin et eBay comprises — pas de seconde liste.)

// Vestiaire : la même raison pour CHAQUE vente dont le prix de vente n'est pas lu
// ⇒ dite UNE fois, sous la liste (§7), au vendeur Pro seulement. (11 nov., 5.340)
// Une vente dont l'extension a lu le prix (`prixVente`) a sa facture dans son détail :
// elle n'est pas comptée ici. `ventes` : les ventes Vestiaire affichées (brutes, avec `id`).
export function FactureVcTete({ ventes, deps }) {
  const cfg = useFicheFacturation(deps);
  const liste = (Array.isArray(ventes) ? ventes.filter(Boolean) : []).filter((x) => !x.prixVente);
  if (estPro(cfg) !== true || !liste.length) return null;
  const v = venteAutre('vestiaire', liste[0]);
  if (v.ok) return null;
  return <p className="vrm-fp-muet vrm-fp-raison" data-fa-plateforme="vestiaire" data-fa-etat="refus" data-fa-code={v.code} data-fa-n={liste.length} style={{ marginTop: 8 }}>Facture Pro : {v.raison}.</p>;
}
