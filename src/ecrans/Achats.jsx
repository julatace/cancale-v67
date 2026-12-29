// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { ChoixCompte } from '../natif/ChoixCompte.jsx';   // (4 déc., lot selecteur-comptes) LE choix de compte ; dans « Relier un achat », ce sont des achats Vinted (« Vinted · compte »)
import { ModaleAccessible } from '../natif/modaleAccessible.js';   // (28 nov., boutons-donnees-2 — audit a11y O1) les fenêtres faites main : role=dialog, focus piégé, Échap
import { DEMANDE_OUVRIR_ACHAT } from '../pasEnLigne.js';   // (11 nov., lot pas-en-ligne)
import { prixAchatSaisi } from '../prixAuNumerotage.js';
import { tousAchatsLibres, tousAchatsLibresDetail, filtresAchats, lotDe } from '../suggestionsAchat.js';
import { nombreLot } from '../achatsSourcing.js';   // (17 nov., lot relier-tout-achat) la même règle de lot qu'Achats
import { propositionsArticle, pistesArticle } from '../liaisonAchat.js';
import { FaitsAchat, NoteTailleAchats } from '../FaitsAchat.jsx';   // (17 nov., lot relier-taille)
import { sansTailleLue } from '../faitsAchat.js';
import { texteDejaRelieTr } from '../relierAutreAchat.js';
import { metaDistincte } from '../achatDistinct.js';   // (23 nov., revue UX #10) n° court + date et heure : deux achats ne se ressemblent jamais   // (17 nov., lot relier-tout-achat)
import { useState, useMemo, useEffect, useRef, useDeferredValue } from 'react';
import { tr, localeCourante, monnaie } from '../i18n/index.js';
import { createPortal } from 'react-dom';
import { pairesDuModele } from '../dejaEnStock.js';
import { cleFacture, verifierFichier } from '../factureAchat.js';
import { lireTicketAchat, lireTexteTicket, texteMontantSaisie } from '../depensesTicket.js';
import { ticketVersBrouillon, prixEncoreLu, champEncoreLu, resumeTicket, lotFormulaireDuTicket } from '../achatTicket.js';
import { PastilleFacture, messageFichier } from '../FactureAchat.jsx';
import { BlocGrosLot, LOT0, repartitionDuLot, casesDuLot } from '../GrosLot.jsx';
import { nombreArticles, centimesTapes, listeRangs } from '../grosLot.js';
import { SegmenteBase } from '../composants/Bouton.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';   // (29 déc., revue vinted-achats n° 26) le petit logo du reçu
import { Pourquoi } from '../natif/Actions.jsx';   // (29 déc., revue vinted-achats n° 8) une phrase visible, le détail sous « Pourquoi ? »
import { siteDeAchat } from '../achatsAutresRelier.js';   // (29 déc., revue vinted-achats n° 23) le site d'un achat
import { DejaEnStock } from '../DejaEnStock.jsx';
import { prendreDemandeAchat, EVT_ACHAT_LIEN } from '../raccourcisSiri.js';
import { ReventeModele } from '../ReventeModele.jsx';
import { ImportAchatsFeuille } from '../composants/ImportAchats.jsx';
import { prendrePhotoPartagee } from '../partagePhoto.js';
import ChoixPaiement from '../composants/ChoixPaiement.jsx';   // (11 nov., lot livre-registre) « Payé en », facultatif
import { modePaiementLu } from '../modePaiement.js';
import { paletteV4 } from '../natif/paletteV4.js';   // (20 déc.) feuilles d'Achats sur les jetons v4
import { exemplesActuels, Bouton, C, C as CApp, FermeAuRetour, SheetShell, Icon, NOM_RECU_ACHAT, nomRecuAchat, PhotoVinted, SB_CONFLICT, SUPABASE_URL, askConfirm, b64ToBytes, centimesRecu, clavierNum, compressImage, dateLocaleISO, dateMiseEnLigneMs, ecouterFenetreCsp, estIOS, estOctetsPdf, extractBrand, extractColors, extractModel, libelleSourceAchat, lignesRecu, lireExtrasRepartition, lirePdfLigne, lireReleveVentes, orderPhoto, ouvrirPdfOnglet, prixAchatHorsNombre, prixCourt, sbAuth, texteCentimesRecu, toast, txRecuAchat, ventilationRecuAchat, withOwner } from '../App.jsx';
import { trj } from '../i18n/react.js';


// ⟦← App.jsx #1⟧
// </recu-achat-regle>
// Le mode de paiement tel qu'on le lit : « Visa •••• 4242 » (l'email écrit
// « Visa, **********4242 (24,93 €) » ; sans les étoiles il devenait « Visa,
// 4242 », un nombre qui n'en est pas un). Le montant entre parenthèses n'est
// gardé que s'il en dit plus que le Montant payé (deux moyens de paiement).
const modePaiementRecu = (texte, paye) => {
  const brut = String(texte == null ? '' : texte).replace(/\r/g, '').split('\n').find((l) => /^[\s*]*mode\s+de\s+paiement\b/i.test(l));
  if (!brut) return '';
  let m = brut.replace(/\*{3,}\s*(\d{2,4})\b/g, '•••• $1').replace(/\*+/g, ' ').replace(/[\t  ]/g, ' ').replace(/ {2,}/g, ' ').trim()
    .replace(/^mode\s+de\s+paiement\s*:?\s*/i, '').replace(/,\s*(?=••••)/g, ' ');
  const montants = [...m.matchAll(/\(\s*([^()]*?)\s*(?:€|eur)\s*\)/gi)];
  if (montants.length === 1 && paye != null && centimesRecu(montants[0][1]) === paye) m = m.replace(montants[0][0], '').trim();
  else m = m.replace(/\)\s+(?=\S)/g, ') · ');
  // (23 oct., revue) Une espace INSÉCABLE entre les points et les chiffres : à
  // 320 px, « MasterCard •••• » restait sur une ligne et « 9999 » passait à la
  // suivante — un numéro de carte coupé en deux.
  m = m.replace(/•••• (?=\d)/g, '••••\u00a0');
  return m ? m.charAt(0).toUpperCase() + m.slice(1) : '';
};
// La phrase qui accompagne le détail — venue de la même source que les lignes.
const phraseSommeRecu = (v) => {
  if (!v || v.somme === 'juste') return '';
  if (v.somme === 'ecart') return tr('ra29.recu.ecart', { total: texteCentimesRecu(v.total), paye: texteCentimesRecu(v.paye) });
  if (v.raison === 'sans-detail') return tr('ra29.recu.sansDetail');
  if (v.raison === 'montant-illisible') return tr('ra29.recu.montantIllisible');
  return tr('ra29.recu.partiel');
};
// Les champs d'un reçu pour la feuille de l'app ET la fenêtre imprimable.
const champsRecuAchat = (a) => {
  const L = lignesRecu(a && a.texte);
  const val = (re) => { for (const l of L) { const m = l.match(re); if (m && m[1].trim()) return m[1].trim(); } return ''; };
  const v = ventilationRecuAchat(a && a.texte);
  const article = String((a && a.article) || '').trim() || (String((a && a.subject) || '').match(/commande\s*[«"“]\s*([^»"”]+?)\s*[»"”]/i) || [])[1] || tr('ra29.recu.article');
  const vendeur = val(/^vendeur\s*:?\s*(.+)$/i);
  const mode = modePaiementRecu(a && a.texte, v.paye);
  const recuLe = a && a.receivedAt && Number.isFinite(Date.parse(a.receivedAt)) ? new Date(a.receivedAt).toLocaleString(localeCourante()) : '';
  // L'heure « 10 h 47 » ne se coupe pas (« 10 h » / « 47 » à 320 px).
  const datePaie = (val(/^date\s+du\s+paiement\s*:?\s*(.+)$/i) || recuLe).replace(/(\d) h (\d)/g, '$1\u00a0h\u00a0$2');
  const trans = txRecuAchat(a);
  const compte = String((a && a.account) || '');
  const cleaned = String((a && a.texte) || '').replace(/\*/g, ' ')
    .replace(/<https?:\/\/[^>]+>/g, '').replace(/https?:\/\/links\.vinted\.com\/\S+/gi, '')
    .split('\n').map(l => l.trim())
    .filter(l => l && !/nous sommes tenus|d[ée]sabonner|politique de confidentialit|termes et conditions|pour conna[îi]tre vos droits|l['’]équipe vinted/i.test(l))
    .join('\n');
  // (23 oct., revue) Sans bloc « Montant payé », la feuille et la fenêtre
  // montrent le TEXTE de l'email : un en-tête « Reçu » avec seulement un n° de
  // transaction, et la phrase « ces lignes ne sont peut-être pas toutes là »
  // au-dessus d'aucune ligne, cachait le montant que l'email écrit autrement
  // (« Total payé : 24,93 € »).
  return { article, vendeur, ...v, phrase: phraseSommeRecu(v), mode, datePaie, trans, compte, cleaned,
    hasStructured: v.trouve };
};
// ⟦← App.jsx #2⟧
// Ouvre le reçu pour IMPRESSION / PDF (nouvel onglet). L'affichage à l'écran
// passe par la modale in-app (openReceipt n'est utilisé que pour imprimer).
const openReceipt = (a) => {
  if (a.pdfB64) {
    const bytes = b64ToBytes(a.pdfB64);
    if (bytes) { const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); window.open(url, '_blank'); return; }
  }
  const w = window.open('', '_blank'); if (!w) return;
  try { w.document.open(); } catch (_) {}
  try { ecouterFenetreCsp(w, 'recu'); } catch (_) {}
  const esc = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  // (23 oct.) Les MÊMES lignes que la feuille de l'app : `champsRecuAchat` (§11).
  const r = champsRecuAchat(a);
  const { article, vendeur, mode, datePaie, trans, compte, cleaned, hasStructured } = r;
  const paid = texteCentimesRecu(r.paye);
  const line = (label, val, strong) => val ? `<tr><td style="padding:9px 0;color:#667;font-size:15px">${esc(label)}</td><td style="padding:9px 0;text-align:right;font-size:15px;${strong ? 'font-weight:800;color:#111' : 'color:#111'}">${esc(val)}</td></tr>` : '';
  const breakdown = r.lignes.map((l) => `<tr data-recu-ligne="${esc(l.libelle)}" data-recu-centimes="${l.centimes == null ? '' : l.centimes}"><td style="padding:9px 0;color:#667;font-size:15px">${esc(l.libelle)}</td><td style="padding:9px 0;text-align:right;font-size:15px;color:#111;white-space:nowrap">${l.centimes == null ? '—' : esc(texteCentimesRecu(l.centimes))}</td></tr>`).join('');
  const meta = [line(tr('achats.vendeur2'), vendeur), line(tr('achats.modePaiement'), mode), line(tr('achats.datePaiement'), datePaie), line(tr('achats.transaction'), trans), line(tr('ventes.compte4'), compte)].join('');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tr('ra29.recu.titre', { article }))}</title></head>
  <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;margin:0;background:#F2F2F7;color:#111;-webkit-print-color-adjust:exact">
    <div class="topbar" style="position:sticky;top:0;z-index:10;background:#F2F2F7;padding:12px 16px 8px;display:flex;align-items:center;gap:10px">
      <button id="vrm-recu-fermer" type="button" style="border:none;border-radius:12px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.12);padding:11px 18px;font-size:15px;font-weight:800;cursor:pointer;color:#111">${esc(tr('ra29.recu.fermer'))}</button>
      <span style="font-size:12px;color:#99a">${esc(tr('ra29.recu.retour'))}</span>
    </div>
    <div style="max-width:520px;margin:0 auto;padding:4px 16px 40px">
      <div style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 2px 14px rgba(0,0,0,.07)">
        <div style="padding:18px 20px;border-bottom:1px solid #F2F2F7">
          <div style="font-size:12px;color:#667;font-weight:700;text-transform:none">${esc(tr('achats.recuAchatVinted'))}</div>
          <div style="font-size:20px;font-weight:800;margin-top:3px">${esc(article)}</div>
        </div>
        ${hasStructured ? `
        <div style="padding:18px 20px">
          ${paid ? `<div data-recu-total="${r.paye}" style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:1px solid #F2F2F7;margin-bottom:6px">
            <span style="font-size:15px;color:#667;font-weight:700">${esc(tr('achats.montantPaye'))}</span>
            <span style="font-size:28px;font-weight:800;color:#111">${esc(paid)}</span></div>` : ''}
          ${breakdown ? `<table data-recu-lignes="" style="width:100%;border-collapse:collapse">${breakdown}</table>` : ''}
          <div data-recu-somme="${r.somme}"${r.phrase ? ' style="font-size:13px;color:#556;line-height:1.5;padding:8px 0 2px"' : ' hidden'}>${esc(r.phrase)}</div>
          ${meta ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;border-top:1px solid #F2F2F7">${meta}</table>` : ''}
        </div>` : `
        <div style="padding:18px 20px;white-space:pre-wrap;line-height:1.6;font-size:15px;color:#333">${esc(cleaned)}</div>`}
      </div>
      <button id="vrm-recu-imprimer" type="button" style="display:block;width:100%;margin-top:16px;padding:13px;border:none;border-radius:12px;background:#111;color:#fff;font-size:15px;font-weight:800;cursor:pointer">${esc(tr('ra29.recu.imprimer'))}</button>
      <div style="text-align:center;color:#99a;font-size:11px;margin-top:12px">${esc(tr('achats.recuReconstruitDepuis'))}</div>
    </div>
    <script src="/recu-boutons.js"></script>
  </body></html>`);
  w.document.close();
  // ⚠️ AUCUN `onclick` EN LIGNE (21 octobre) : la fenêtre hérite de la politique
  // de sécurité du contenu de l'app (vercel.json), qui refuse tout script en
  // ligne. ⚠️⚠️ (22 oct., revue) Et les gestes ne sont plus branchés D'ICI : un
  // écouteur posé par l'onglet de VRM meurt quand cet onglet se recharge — ce
  // que l'app fait toute seule (version vérifiée chaque minute, nouveau service
  // worker après un déploiement). « Imprimer » et « Fermer » ne faisaient alors
  // plus rien. La fenêtre charge `/recu-boutons.js` (même origine, permis par
  // script-src 'self') : ses gestes ne dépendent de personne. Ceux d'ici ne sont
  // qu'un SECOURS si ce fichier n'a pas pu se charger (`__vrmRecuBoutons` absent
  // au moment du clic) — jamais les deux à la fois (une impression, pas deux).
  try {
    const fermer = w.document.getElementById('vrm-recu-fermer');
    if (fermer) fermer.addEventListener('click', () => {
      if (w.__vrmRecuBoutons) return;
      try { w.close(); } catch (_) {}
      setTimeout(() => { try { if (w.closed) return; if (w.history.length > 1) w.history.back(); else w.location.href = '/?tab=achats'; } catch (_) {} }, 120);
    });
    const imprimer = w.document.getElementById('vrm-recu-imprimer');
    if (imprimer) imprimer.addEventListener('click', () => { if (w.__vrmRecuBoutons) return; try { w.focus(); w.print(); } catch (_) {} });
  } catch (_) {}
};
// ── LA FEUILLE « REÇU D'ACHAT » (23 octobre) ───────────────────────────────
// Capture iPhone de Julien : la barre du bas passait PAR-DESSUS la feuille —
// « N° de transaction » coupé, et la fin du reçu inatteignable. Rendue dans
// <main>, la feuille restait dans son contexte d'empilement (le z-index n'y
// change rien : sur iPhone, `<main>` qui défile forme un contexte d'empilement).
// Elle est PORTÉE sur <body>, comme l'aperçu des widgets ou le récap de
// l'année. Hors de <main> elle ne profite plus des règles de taille de
// `.vrm-main` : ses cibles sont donc posées à 44 px ICI, et le bas du
// défilement garde la zone de sécurité de l'iPhone (recus-email.css). Les
// lignes, le total et la phrase viennent de `champsRecuAchat` — la même règle
// que la fenêtre PDF.
// ⚠️ (23 oct., revue) AU CLAVIER : le focus va sur la ZONE QUI DÉFILE (↓ et
// Page bas font défiler le reçu — posé sur le dialogue, qui ne défile pas, ils
// ne faisaient rien), Tab et Maj+Tab tournent DANS la feuille (au 3ᵉ Tab il
// partait sur <body>, derrière le voile), Échap est écouté sur le DOCUMENT (une
// fois le focus sorti, l'écoute du dialogue ne recevait plus rien), et le focus
// revient à la fermeture sur ce qui l'avait ouverte (« Voir › »). Même motif que
// le panneau des écrans (`MenuEcrans`).
function FeuilleRecuAchat({ recu, fermer, z = 1400 }) {   // (16 nov.) `z` : ouverte au-dessus de la fiche d'une paire
  // (20 déc.) La palette d'avant (ardoise #22262B la nuit) cède aux jetons v4 : le reçu ne fait plus une tache grise sur l'app noire.
  const C = paletteV4(CApp);
  const r = champsRecuAchat(recu);
  const boite = useRef(null);
  // (29 oct.) LE PDF JOINT À L'EMAIL (s'il y en a un) se lit AU CLIC seulement
  // (§4.4 : la liste ne rapatrie jamais `pdfB64`). Trois états : lecture · pas
  // su (la base n'a pas répondu) · absent (la ligne n'a plus de PDF) · prêt.
  const aPdf = !!(recu && (recu._pdf || recu.pdfB64));
  const [pj, setPj] = useState(null);
  useEffect(() => () => { if (pj && pj.url) { try { URL.revokeObjectURL(pj.url); } catch (_) {} } }, [pj]);
  const ouvrirPj = async () => {
    if (pj && pj.url) { if (!ouvrirPdfOnglet(pj.url, recu.filename || 'recu-achat.pdf', nomRecuAchat())) window.open(pj.url, '_blank'); return; }
    setPj({ etat: 'lecture' });
    const lu = recu.pdfB64 ? { octets: b64ToBytes(recu.pdfB64) } : await lirePdfLigne(recu._emailId);
    if (lu === null) { setPj({ etat: 'passu' }); return; }
    if (!lu || !lu.octets || !estOctetsPdf(lu.octets)) { setPj({ etat: 'absent' }); return; }
    const url = URL.createObjectURL(new Blob([lu.octets], { type: 'application/pdf' }));
    setPj({ etat: 'pret', url });
    ouvrirPdfOnglet(url, recu.filename || 'recu-achat.pdf', nomRecuAchat());
  };
  const defile = useRef(null);
  const fermerRef = useRef(fermer); fermerRef.current = fermer;
  useEffect(() => {
    const ouvreur = document.activeElement;
    try { (defile.current || boite.current).focus({ preventScroll: true }); } catch (_) {}
    const clavier = (e) => {
      const d = boite.current; if (!d) return;
      // La visionneuse du PDF ouverte par-dessus garde ses touches (31 oct.) :
      // sinon Tab ramenait le focus dans le reçu, derrière elle.
      if (document.querySelector('[data-visionneuse-pdf]')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermerRef.current(); return; }
      if (e.key !== 'Tab') return;
      const cibles = [...d.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => el.getClientRects().length > 0);
      if (!cibles.length) { e.preventDefault(); return; }
      const premier = cibles[0], dernier = cibles[cibles.length - 1], a = document.activeElement;
      const dedans = !!a && a !== d && d.contains(a);
      if (e.shiftKey && (!dedans || a === premier)) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && (!dedans || a === dernier)) { e.preventDefault(); premier.focus(); }
    };
    document.addEventListener('keydown', clavier);
    return () => {
      document.removeEventListener('keydown', clavier);
      try { if (ouvreur && ouvreur !== document.body && ouvreur.isConnected && typeof ouvreur.focus === 'function') ouvreur.focus({ preventScroll: true }); } catch (_) {}
    };
  }, []);
  // (23 oct., revue) Un MONTANT ne se coupe jamais (`montant` : sans retour à la
  // ligne, comme dans la fenêtre PDF) : à 320 px, « 11,20 » / « € » — la valeur
  // en `overflowWrap:'anywhere'` pouvait se casser sur l'espace insécable. Le
  // libellé, lui, passe à la ligne. Les autres valeurs (un pseudo très long)
  // gardent `anywhere` : jamais de débordement.
  const Row = ({ label, val, attrs, montant }) => val ? (
    <div {...(attrs || {})} style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:12,padding:'10px 0',borderBottom:`1px solid ${C.border}`}}>
      <span style={{fontSize:15,color:C.muted,fontWeight:600,minWidth:0}}>{label}</span>
      <span style={{fontSize:15,color:C.text,fontWeight:600,textAlign:'right',...(montant ? { whiteSpace:'nowrap', flexShrink:0 } : { overflowWrap:'anywhere' })}}>{val}</span>
    </div>) : null;
  const cible = { minWidth:44, minHeight:44, boxSizing:'border-box', display:'inline-flex', alignItems:'center', justifyContent:'center', borderRadius:12, border:`1px solid ${C.border}`, background:C.card, color:C.text, cursor:'pointer', fontFamily:'inherit', flexShrink:0 };
  return createPortal(
    <ModaleAccessible onFermer={fermer} data-noswipe="1" data-recu-voile="" onClick={fermer} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:z,display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
      <FermeAuRetour fermer={fermer}/>
      <div ref={boite} className="vrm-recu-feuille" data-recu-feuille="" role="dialog" aria-modal="true" aria-label={nomRecuAchat()} tabIndex={-1} onClick={e=>e.stopPropagation()} style={{background:C.bg,color:C.text,width:'100%',maxWidth:520,borderRadius:'18px 18px 0 0',display:'flex',flexDirection:'column',overflow:'hidden',outline:'none'}}>
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
          {/* (29 déc., revue vinted-achats n° 10, 24, 25) La feuille monte du bas : « × » comme les autres feuilles (« Fermer », jamais la
              « politique de retour » d'eBay) ; « Imprimer » dit ce qu'il fait (la version VRM) ; « Reçu Vinted » ouvre la pièce jointe. */}
          <button type="button" data-recu-retour="" onClick={fermer} aria-label={tr('commun.fermer')} style={{...cible,width:44,height:44,padding:0,fontSize:20,fontWeight:600,lineHeight:1}}>×</button>
          <div style={{flex:1,minWidth:0,fontSize:17,fontWeight:700,color:C.text}}>{nomRecuAchat()}</div>
          <button type="button" data-recu-pdf="" onClick={()=>openReceipt(recu)} title={tr('achats.imprimerPdf')} style={{...cible,gap:6,padding:'0 14px',fontSize:15,fontWeight:600}}><Icon name="printer" size={15}/>{tr('rv2a.recu.imprimer')}</button>
        </div>
        {aPdf && (
          <div data-recu-pj={pj ? pj.etat : 'repos'} style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,padding:'8px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
            <button type="button" data-recu-pj-ouvrir="" disabled={!!(pj && pj.etat === 'lecture')} onClick={ouvrirPj} style={{...cible,gap:6,padding:'0 14px',fontSize:15,fontWeight:600}}><Icon name="receipt" size={15}/>{pj && pj.etat === 'lecture' ? tr('achats.lecturePdf') : tr('rv2a.recu.recuVinted')}</button>
            {pj && pj.etat === 'pret' && estIOS() && <a data-recu-pj-lien="" href={pj.url} target="_blank" rel="noopener" style={{...cible,padding:'0 14px',fontSize:15,fontWeight:600,textDecoration:'none'}}>{tr('achats.ouvrirPdf')}</a>}
            {pj && pj.etat === 'passu' && <span style={{fontSize:13,color:C.muted}}>{tr('achats.baseReponduReessaie')}</span>}
            {pj && pj.etat === 'absent' && <span style={{fontSize:13,color:C.muted}}>{r.hasStructured ? tr('rv2a.recu.plusPdfLu') : tr('achats.recuPlusPdf')}</span>}
          </div>
        )}
        <div ref={defile} className="vrm-recu-defile" data-recu-defile="" tabIndex={0} role="region" aria-label={tr('achats.detailRecu')} style={{flex:1,minHeight:0,overflowY:'auto',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch'}}>
          <div style={{background:C.card,borderRadius:12,overflow:'hidden',border:`1px solid ${C.border}`}}>
            {/* (29 déc., revue vinted-achats n° 26) la carte neutre : la couleur de Vinted reste dans SON petit logo (§7, une couleur rare) */}
            <div data-recu-entete="neutre" style={{padding:'16px 18px',borderBottom:`1px solid ${C.border}`}}>
              <div style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:C.muted,fontWeight:600}}><LogoSite site="vinted" taille={16}/>{tr('achats.recuAchatVinted')}</div>
              <div style={{fontSize:20,fontWeight:600,marginTop:3,lineHeight:1.3,overflowWrap:'anywhere'}}>{r.article}</div>
            </div>
            {r.hasStructured ? (
              <div style={{padding:'14px 18px 16px'}}>
                {r.paye != null && (
                  <div data-recu-total={r.paye} style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:12,paddingBottom:12,borderBottom:`1px solid ${C.border}`,marginBottom:2}}>
                    <span style={{fontSize:15,color:C.muted,fontWeight:600}}>{tr('achats.montantPaye')}</span>
                    <span style={{fontSize:28,fontWeight:700,color:C.text,whiteSpace:'nowrap'}}>{texteCentimesRecu(r.paye)}</span>
                  </div>
                )}
                {r.lignes.map((l, i) => <Row key={i} montant label={l.libelle} val={l.centimes == null ? '—' : texteCentimesRecu(l.centimes)} attrs={{ 'data-recu-ligne': l.libelle, 'data-recu-centimes': l.centimes == null ? '' : String(l.centimes) }}/>)}
                <div data-recu-somme={r.somme} hidden={!r.phrase} style={{fontSize:13,lineHeight:1.5,color:C.muted,padding:'10px 0 2px'}}>{r.phrase}</div>
                <div style={{height:10}}/>
                <Row label={tr('achats.vendeur2')} val={r.vendeur}/>
                <Row label={tr('achats.modePaiement')} val={r.mode}/>
                <Row label={tr('achats.datePaiement')} val={r.datePaie}/>
                <Row label={tr('achats.transaction')} val={r.trans} attrs={{ 'data-recu-transaction': r.trans }}/>
                <Row label={tr('ventes.compte4')} val={r.compte}/>
              </div>
            ) : (
              <div style={{padding:'16px 18px',whiteSpace:'pre-wrap',lineHeight:1.6,fontSize:15,color:C.text}}>{r.cleaned}</div>
            )}
          </div>
          <div data-recu-fin="" style={{textAlign:'center',color:C.muted,fontSize:12,marginTop:12,lineHeight:1.5}}>{tr('rv2a.recu.reconstruit')}<Pourquoi>{tr('achats.recuReconstruitDepuis')}</Pourquoi></div>
        </div>
      </div>
    </ModaleAccessible>, document.body);
}
// ⟦← App.jsx #3⟧
// ── ACHATS HORS PLATEFORME (brocante, fournisseur, main propre…) ────────────
// Julien : « des achats hors plateforme faciles ». C'est de la SAISIE au doigt,
// souvent debout à la brocante : un titre, le prix payé, la date (aujourd'hui
// par défaut), où, et une photo si on veut. RIEN n'oblige à relier une paire —
// le N° reste possible, replié (« Relier à une paire »), parce qu'un N° faux ne
// se voit pas (§5) et qu'il saisit lui-même ses prix (§2.5).
// ⚠️ UNE SEULE RÈGLE, UN SEUL PROPRIÉTAIRE (§11) : les achats vivent dans
//    `vinted_offvinted_buys` (synchronisé), la même clé que le « dépensé »
//    (`treasury`) lit déjà. On ne crée pas de seconde liste.
// ⚠️ L'ancien formulaire déclarait son `Field` DANS le rendu : un composant neuf
//    à chaque frappe, donc le champ perdait le focus après chaque lettre — sur
//    téléphone on ne pouvait taper qu'un caractère. Ici les champs sont des
//    éléments, jamais un composant redéclaré.
// ⚠️ LA PHOTO NE VA PAS DANS `main` (§4.4 : la ligne la plus lue pèse déjà
//    ~200 Ko). Elle a SA ligne (`achat_hors_photo_{id}`, ~20 Ko), lue seulement
//    quand la liste est ouverte. L'achat ne porte `photo:true` que si
//    l'écriture a RÉUSSI ; sinon on le dit et l'achat est gardé sans photo.
// (10 nov., lot BG) + « Magasin » : la source se SAISIT ici (liste courte + libre), lue par Statistiques (src/sourceAchats.js).
const SOURCES_ACHAT_HORS = ['Brocante', 'Vide-grenier', 'Magasin', 'Fournisseur', 'Leboncoin (main propre)', 'Particulier'];
// (29 déc., revue achats) La source RANGÉE reste ce mot (Statistiques la lit, src/sourceAchats.js) ; l'écran la montre dans SA langue.
const SOURCES_TRADUITES = new Set([...SOURCES_ACHAT_HORS, 'Autre']);
const texteSourceAchat = (s) => (SOURCES_TRADUITES.has(String(s || '').trim()) ? tr('ra29.src.' + String(s).trim()) : s);
// ⟦← App.jsx #4⟧
const idPhotoAchatHors = (id) => 'achat_hors_photo_' + String(id).replace(/[^\w-]/g, '');
// Écrit la photo dans sa ligne. Rend true seulement si la base l'a acceptée.
// (Un DELETE sur app_data ne supprime rien : on VIDE la ligne à la place.)
const ecrirePhotoAchatHors = async (id, b64) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${SB_CONFLICT}`, {
      method: 'POST',
      headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([withOwner({ id: idPhotoAchatHors(id), data: b64 ? { b64, at: new Date().toISOString() } : { b64: null, supprime: true, at: new Date().toISOString() } })]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
};
// ⟦→ ecrans/Compta.jsx #16⟧
// Trois états : `null` = la base n'a pas répondu (pas su), sinon { id → dataURL }.
const lirePhotosAchatsHors = async () => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.achat_hors_photo_*&select=id,b:data->>b64`, { headers: sbAuth() });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const m = {};
    for (const x of rows) if (x && x.id && typeof x.b === 'string' && x.b.startsWith('data:image/')) m[x.id] = x.b;
    return m;
  } catch (_) { return null; }
};
// ⟦← App.jsx #5⟧

// (11 nov., lot DJ5 — Julien : « Achat hors brocante doit être amélioré ») LA SAISIE REFAITE, DEBOUT À LA
// BROCANTE : la PHOTO d'abord (une grande tuile, un toucher), le nom, le PRIX en grand, OÙ (ses derniers
// lieux d'abord, puis la liste courte), la date, le N° de rangement — le prochain N° libre PROPOSÉ en
// pastille, posé seulement par SON toucher, et réservé dans le pool à l'enregistrement (`onReserverNumero`,
// append-only : jamais redonné à une annonce). Une colonne, gros boutons. Rien n'est deviné (§2.5).
function AchatsHorsPlateforme({ achats, ouvert, onBasculer, onAjouter, onModifier, onSupprimer, paires, prochainNumero, onPrixParNumero, stock = null, chargerStock = null, facture = null, importer = null, onReserverNumero = null, horsLigne = false, garderPhotoHorsLigne = null, lot = null }) {
  // (11 nov., lot gros-lot) `lot` = { creer, moiMeme, apercu, cleNum } (App.jsx, `creerGrosLot`) : « Un lot » de N articles,
  // UNE saisie (src/GrosLot.jsx, règle src/grosLot.js). Absent ⇒ pas de choix « Un lot ».
  // (10 nov., lot J) « Importer un tableur » (src/importAchats.js) : `importer` = { existants, numeroDe, etatNumero, onImporter }.
  const [importOuvert, setImportOuvert] = useState(false);
  // (10 nov., lot AN) `facture` (src/FactureAchat.jsx) : joindre une facture d'achat (PDF ou photo) à l'achat saisi.
  const BROUILLON0 = () => ({ title: '', price: '', date: dateLocaleISO(), source: '', numero: '', ref: '', paiement: '', photo: null, photoAvant: false, facture: null, ticket: null, mode: 'article', lot: LOT0() });
  const factureRef = useRef(null);
  // (11 nov., lot achat-photo) La photo du TICKET : lue DANS la page (src/depensesTicket.js, aucun service
  // payant, §2.9), elle PROPOSE prix, date et lieu dans les champs vides (src/achatTicket.js). Le prix lu
  // n'est enregistré que par SON clic « Valider … et ajouter » (§2.5) ; rien lu ⇒ champ vide.
  const ticketRef = useRef(null);
  const ticketJeton = useRef(0);
  const [form, setForm] = useState(null);       // null = fermé ; sinon le brouillon
  const [editId, setEditId] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [photos, setPhotos] = useState(undefined); // undefined en cours · null pas su · objet lu
  const fichierRef = useRef(null);
  const liste = Array.isArray(achats) ? achats : [];
  // (9 nov., lot F) « Tu as déjà N paires de ce modèle en stock » pendant la saisie : une
  // RESSEMBLANCE dite (src/dejaEnStock.js), jamais une liaison — rien n'est écrit.
  const titreForm = form ? form.title : '';
  // Les annonces ne sont pas lues sur l'écran Achats : le formulaire ouvert les demande (lecture seule).
  const formOuvert = !!form;
  const stockAbsent = stock == null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (formOuvert && stockAbsent && chargerStock) chargerStock(); }, [formOuvert, stockAbsent]);
  const dejaStock = useMemo(() => (titreForm.trim().length >= 3 && Array.isArray(stock) ? pairesDuModele({ cible: { titre: titreForm }, stock, marqueDe: extractBrand, modeleDe: extractModel, couleursDe: extractColors }) : null), [titreForm, stock]);
  const total = liste.reduce((s, b) => s + (prixAchatHorsNombre(b) || 0), 0);
  const avecPhoto = liste.some(b => b && b.photo);
  useEffect(() => {
    if (!ouvert || !avecPhoto) return;
    let vivant = true;
    lirePhotosAchatsHors().then(m => { if (vivant) setPhotos(p => (m == null ? (p || null) : { ...(p || {}), ...m })); });
    return () => { vivant = false; };
  }, [ouvert, avecPhoto]);
  const ajoutRef = useRef(null);
  // (23 nov., robot chaque-bouton) « + Ajouter » (et l'en-tête sans achat) ouvre la saisie ET y descend : formulaire déjà ouvert,
  // le toucher ne changeait rien de visible ; et `ajoutRef` n'était posé sur aucun élément (la descente ne marchait jamais).
  const ouvrirAjout = () => { const deja = !!form && !editId; setEditId(null); setErreur(''); setForm(BROUILLON0()); setTimeout(() => { try { const r = ajoutRef.current; if (!r) return; r.scrollIntoView({ block: 'start', behavior: 'smooth' }); if (deja) { const c = r.querySelector('input[data-champ=titre]'); if (c) c.focus({ preventScroll: true }); } } catch (_) {} }, 120); };   // déjà ouverte (et en vue) : le doigt va dans le champ du nom
  // (17 nov., nouveau design) Le plein d'Achats « Ajouter un achat » (quand rien n'attend au relais) ouvre CETTE saisie :
  // la section se déplie, le formulaire s'ouvre, on y descend. Le même geste que son bouton ; rien n'est écrit sans « Ajouter ».
  useEffect(() => {
    try { if (window.__vrmAhpOuvrir && Date.now() - window.__vrmAhpOuvrir < 5000) { window.__vrmAhpOuvrir = 0; setTimeout(() => ouvrirAjout(), 0); } } catch (_) {}
    const f = () => { try { window.__vrmAhpOuvrir = 0; } catch (_) {} if (!ouvert && onBasculer) onBasculer(true); ouvrirAjout(); setTimeout(() => { try { ajoutRef.current && ajoutRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }, 120); };
    window.addEventListener('vrm:v2-ajouter-achat', f);
    return () => window.removeEventListener('vrm:v2-ajouter-achat', f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);
  // (10 nov., lot AH) Le raccourci Siri « Ajouter un achat » (src/raccourcisSiri.js) : le formulaire s'ouvre,
  // pré-rempli de ce qu'il a dit — rien n'est écrit sans « Ajouter l'achat ». Consommé une fois.
  useEffect(() => {
    const servir = () => {
      const d = prendreDemandeAchat(); if (!d) return;
      setEditId(null); setErreur('');
      setForm({ ...BROUILLON0(), title: d.titre || '', price: d.prix || '', source: d.lieu || '' });
      // (10 nov., lot J) Une photo partagée depuis l'app Photos (src/partagePhoto.js) : elle rejoint le brouillon.
      if (d.photoPartagee) prendrePhotoPartagee().then(async (blob) => {
        const b64 = blob ? await compressImage(blob, 480, 0.62) : null;
        if (b64) setForm((f) => f && !f.photo ? { ...f, photo: b64 } : f);
        else setErreur(tr('achats.photoPartageePu'));
      });
      // L'écran finit de se poser après (listes, défilement remis en haut) : le formulaire est ramené en vue tant qu'il n'y est pas.
      [400, 1200, 2500].forEach((ms) => setTimeout(() => { try { const f = document.querySelector('[data-achat-hors-form]'); if (!f) return; const r = f.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) f.scrollIntoView({ block: 'center' }); } catch (_) {} }, ms));
      setTimeout(() => { try { const f = document.querySelector('[data-achat-hors-form]'); if (f) f.scrollIntoView({ block: 'center' }); const vide = !d.titre ? 'titre' : !d.prix ? 'prix' : ''; const c = vide && document.querySelector(`[data-champ="${vide}"]`); if (c) c.focus({ preventScroll: true }); } catch (_) {} }, 80);
    };
    servir(); window.addEventListener(EVT_ACHAT_LIEN, servir);
    return () => window.removeEventListener(EVT_ACHAT_LIEN, servir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ouvrirEdition = (b) => {
    setEditId(b.id); setErreur('');
    setForm({ title: b.title || '', price: b.price || '', date: b.date || dateLocaleISO(), source: libelleSourceAchat(b.source), numero: b.numero || '', ref: b.ref || '', paiement: modePaiementLu(b.paiement), photo: null, photoAvant: !!b.photo, facture: null });
  };
  const fermer = () => { ticketJeton.current++; setForm(null); setEditId(null); setErreur(''); };
  // (11 nov., lot pas-en-ligne) « Ouvrir l'achat » depuis « Achetés, pas en ligne » : CET achat
  // (par son identifiant) s'ouvre en modification, où il peut le relier à son annonce par SON N°.
  useEffect(() => {
    const d = DEMANDE_OUVRIR_ACHAT;
    if (!d.id || Date.now() - d.at > 120000) return;
    const b = liste.find((x) => x && String(x.id) === String(d.id)); d.id = null;
    if (!b) return;
    if (!ouvert) onBasculer(true);
    ouvrirEdition(b);
    setTimeout(() => { try { const f = document.querySelector('[data-achat-hors-form]'); if (f) f.scrollIntoView({ block: 'center' }); } catch (_) {} }, 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // (20 déc.) Toucher un achat hors plateforme dans la liste d'Achats : CET achat (par SON id) s'ouvre en modification.
  useEffect(() => {
    const f = (e) => { const id = String((e && e.detail) || ''); const b = liste.find((x) => x && String(x.id) === id); if (!b) return; DEMANDE_OUVRIR_ACHAT.id = null; if (!ouvert && onBasculer) onBasculer(true); ouvrirEdition(b); };
    window.addEventListener('vrm:ahp-ouvrir', f); return () => window.removeEventListener('vrm:ahp-ouvrir', f);
  });
  const choisirTicket = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    const jeton = ++ticketJeton.current;
    setErreur('');
    setForm(d => d && ({ ...d, ticket: { etat: 'lecture' } }));
    const b64 = await compressImage(f, 1600, 0.82);
    if (jeton !== ticketJeton.current) return;
    if (!b64) { setForm(d => d && ({ ...d, ticket: { etat: 'impossible', raison: 'image' } })); return; }
    const r = await lireTexteTicket(b64);
    if (jeton !== ticketJeton.current) return;
    const lu = lireTicketAchat(r.texte, new Date());
    // Le ticket devient la facture de l'achat (une photo), si aucune n'est choisie — écrite à « Ajouter » seulement.
    let fichier = null;
    try { const bl = await (await fetch(b64)).blob(); fichier = new File([bl], `ticket-${lu.date || dateLocaleISO()}.jpg`, { type: 'image/jpeg' }); } catch (_) { fichier = null; }
    if (jeton !== ticketJeton.current) return;
    setForm(d => d && ticketVersBrouillon(d, { lu, raison: r.raison, texte: r.texte, fichier: facture ? fichier : null, aujourdhui: dateLocaleISO(), enMontant: texteMontantSaisie }));
  };
  const choisirPhoto = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    const b64 = await compressImage(f, 480, 0.62);
    if (!b64) { setErreur(tr('achats.photoPuEtre')); return; }
    setForm(d => d && ({ ...d, photo: b64 }));
  };
  const [erreursNum, setErreursNum] = useState(null);
  const enLot = !!(form && form.mode === 'lot' && lot && !editId);
  const repLot = enLot ? repartitionDuLot(form.lot, form.price) : null;
  const enregistrerLot = async () => {
    if (!form || envoi || !repLot || !repLot.ok) return;
    setEnvoi(true); setErreur(''); setErreursNum(null);
    const n = nombreArticles(form.lot.n);
    let r;
    try {
      r = await lot.creer({ titre: form.title.trim(), date: form.date || dateLocaleISO(), source: form.source.trim(), ref: String(form.ref || '').trim(),
        total: centimesTapes(form.price), frais: centimesTapes(form.lot.frais), mode: form.lot.mode,
        articles: form.lot.articles.slice(0, n), apercu: lot.moiMeme ? null : (lot.apercu ? lot.apercu(n) : null),
        cases: form.lot.ranger !== false ? casesDuLot(form.lot, lot.cases) : null });
    } catch (e) { r = { ok: false, raison: 'lecture' }; }
    setEnvoi(false);
    if (!r || !r.ok) {
      if (r && Array.isArray(r.erreurs)) setErreursNum(r.erreurs);
      setErreur(r && r.raison === 'numeros' ? tr('groslot.refus.numeros', { rangs: listeRangs((r.erreurs || []).map((e) => e.i)) }) : tr(r && r.raison === 'decale' ? 'groslot.refus.decale' : 'groslot.refus.lecture'));
      return;
    }
    if (form.facture && facture) await facture.joindre(cleFacture('hors', r.id), form.facture);
    if (!ouvert) onBasculer(true);
    fermer();
  };
  const enregistrer = async () => {
    if (!form || envoi) return;
    if (enLot) return enregistrerLot();
    const titre = form.title.trim();
    if (!titre) { setErreur(tr('achats.donneNomAchat', { achat: String(exemplesActuels().achat) })); return; }
    // (11 nov., lot gros-lot) Un LOT modifié garde son prix et ses N° : son coût est réparti sur ses fiches.
    const lotEdite = editId ? (liste.find(x => x.id === editId) || {}).lot : null;
    const prix = lotEdite ? (liste.find(x => x.id === editId) || {}).price : prixAchatSaisi(form.price);
    if (prix === null) { setErreur(tr('achats.prixPayeDoit')); return; }
    setEnvoi(true);
    const id = editId || ('ob_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    let photoOk = form.photoAvant;
    let photoRatee = false;
    // (11 nov.) Hors ligne : la photo (déjà compressée) attend dans la file des gestes, envoyée au retour du réseau ;
    // aucun N° neuf proposé (réservé au serveur seul) : l'achat le reçoit au retour.
    let photoHL = false;
    if (form.photo && horsLigne && garderPhotoHorsLigne) photoHL = await garderPhotoHorsLigne(id, form.photo);
    if (form.photo && !photoHL) {
      const ok = await ecrirePhotoAchatHors(id, form.photo);
      if (ok) { photoOk = true; const b64 = form.photo; setPhotos(p => ({ ...(p || {}), [idPhotoAchatHors(id)]: b64 })); }
      else photoRatee = true;
    }
    const rec = { title: titre, price: prix || '', date: form.date || dateLocaleISO(), source: form.source.trim(), numero: lotEdite ? '' : String(form.numero || '').trim(), ref: String(form.ref || '').trim().slice(0, 40) || undefined, paiement: modePaiementLu(form.paiement) || undefined, photo: photoOk || undefined };
    if (!editId && horsLigne && !rec.numero) rec.numeroAuRetour = true;
    if (editId) onModifier(editId, rec); else onAjouter({ id, ...rec });
    // La facture jointe part dans SA ligne, par l'identité de l'achat (jamais son titre).
    if (form.facture && facture) await facture.joindre(cleFacture('hors', id), form.facture);
    if (rec.numero && rec.price && onPrixParNumero) onPrixParNumero(rec.numero, rec.price);
    // (11 nov., revue robustesse) TOUT N° posé sur cet achat — le proposé OU un N° tapé
    // à la main — est réservé dans le pool (append-only) : la numérotation automatique
    // ne le redonnera jamais à une autre annonce (deux cartons sous un N°, §5).
    if (rec.numero && onReserverNumero) onReserverNumero(rec.numero);
    setEnvoi(false);
    if (!ouvert) onBasculer(true);
    if (horsLigne && !editId) toast(tr('horsligne.achat.note'));
    else if (photoRatee) toast(tr('achats.achatEnregistreMais'));
    else toast(editId ? tr('achats.achatModifie') : tr('achats.achatAjoute'));
    fermer();
  };
  // (10 nov., lot Y) Plus de « Ça ne se rattrape pas » : il part à la corbeille 30 jours (pilule
  // « Annuler » 5 s, puis Paramètres → Corbeille) ; sa photo n'est vidée qu'à la purge (src/corbeille.js).
  const supprimer = () => {
    const b = liste.find(x => x.id === editId); if (!b) return;
    onSupprimer(b.id);
    fermer();
  };
  const lab = { fontSize: 12, color: C.muted, fontWeight: 600 };
  const inp = { border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 12px', height: 46, fontSize: 17, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box', minWidth: 0, WebkitAppearance: 'none', appearance: 'none' };
  const champ = (label, enfant) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}><span style={lab}>{label}</span>{enfant}</label>
  );
  const sousTitre = liste.length
    ? tr('ra29.hors.resume', { n: liste.length, montant: monnaie(total) })
    : '';   // (8 déc., moins-de-phrases) vide ⇒ le titre seul (avant : « Brocante, fournisseur, main propre… »)
  const photoForm = form ? (form.photo || (form.photoAvant && photos ? photos[idPhotoAchatHors(editId)] : null)) : null;
  // Ses derniers lieux d'abord (les achats saisis, du plus récent), puis la liste courte.
  const lieux = useMemo(() => {
    const vus = new Set(), recents = [];
    const tri = [...liste].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    for (const b of tri) { const l = String(libelleSourceAchat(b && b.source) || '').trim(); const k = l.toLowerCase(); if (!l || vus.has(k)) continue; vus.add(k); recents.push(l); if (recents.length >= 4) break; }
    return [...recents.map((l) => ({ l, recent: true })), ...SOURCES_ACHAT_HORS.filter((x) => !vus.has(x.toLowerCase())).map((l) => ({ l, recent: false }))];
  }, [liste]);
  const numPropose = !editId && prochainNumero != null && String(prochainNumero).trim() ? String(prochainNumero) : '';
  // (11 nov.) Au retour du réseau : un achat saisi hors ligne sans N° reçoit le prochain N° libre,
  // un à la fois (le pool est réservé à chaque fois, `onReserverNumero`), jamais tant que hors ligne.
  const numDonnes = useRef(new Set());
  useEffect(() => {
    if (horsLigne || prochainNumero == null || !onReserverNumero) return;
    const n = String(prochainNumero);
    if (numDonnes.current.has(n)) return;
    const b = liste.find((x) => x && x.numeroAuRetour && !x.numero);
    if (!b) return;
    numDonnes.current.add(n);
    onModifier(b.id, { numero: n, numeroAuRetour: undefined });
    onReserverNumero(n);
  }, [horsLigne, prochainNumero, liste]);
  return (
    <div data-achats-hors style={{ border: `1px solid ${C.border}`, background: C.card, borderRadius: 12, marginBottom: 12, boxShadow: C.shadow || 'none', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 6px 6px 14px', minHeight: 58 }}>
        <button type="button" data-achats-hors-entete onClick={() => (liste.length ? onBasculer(!ouvert) : ouvrirAjout())} aria-expanded={liste.length ? ouvert : undefined}
          style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'transparent', padding: '6px 0', minHeight: 44, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: C.text }}>
          <span aria-hidden="true" style={{ flexShrink: 0, color: C.muted, display: 'flex' }}><Icon name="tag" size={18} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            {/* (11 déc., vestiaire-finitions — coordinateur : « Achats hors platefor… » tronqué au téléphone) Le nom va À LA LIGNE plutôt que
                d'être coupé : « Ajouter » garde sa place, le nom se lit en entier dans toutes les langues. */}
            <span data-achats-hors-nom="" style={{ display: 'block', fontSize: 15, fontWeight: 600, whiteSpace: 'normal', overflowWrap: 'anywhere', lineHeight: 1.25 }}>{tr('achats.achatsHorsPlateforme')}</span>
            {sousTitre ? <span data-achats-hors-resume style={{ display: 'block', fontSize: 12, color: C.muted, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sousTitre}</span> : null}
          </span>
          {liste.length > 0 && <span aria-hidden="true" style={{ fontSize: 17, color: C.muted, transform: ouvert ? 'rotate(90deg)' : 'none', transition: 'transform .2s ease', flexShrink: 0, padding: '0 4px' }}>›</span>}
        </button>
        <Bouton variante="secondaire" data-achat-hors-ajouter onClick={ouvrirAjout} aria-label={tr('achats.ajouterAchatHors')} style={{ flexShrink: 0, minHeight: 44 }}>{tr('journee.ajouter')}</Bouton>
      </div>
      {form && (
        // (20 déc., Julien : « Achat hors plateforme… pas clair, pas exceptionnel, on peut passer à côté ») UNE FEUILLE, des ÉTAPES :
        // photo · ce que c'est · prix payé (tapé par lui, §2.5) · date · où · reçu (facultatif). Une phrase dit pourquoi (le bénéfice
        // se calcule sur ce prix). Ouverte par « Ajouter un achat hors plateforme » de la tête d'Achats (`vrm:v2-ajouter-achat`). Un lot
        // reste UN achat (jamais divisé : src/GrosLot.jsx répartit son coût sur ses fiches, rien de plus).
        <SheetShell onClose={fermer} titre={editId ? tr('achats.modifierAchat') : tr('ahp.feuille.titre')} maxWidth={560} data-achat-hors-feuille={editId ? 'modifier' : 'ajouter'}>
        <div data-achat-hors-form ref={ajoutRef} style={{ padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: 13 }}>
          <p data-achat-hors-pourquoi="" style={{ margin: 0, fontSize: 14, lineHeight: 1.4, color: C.muted }}>{tr('ahp.pourquoi')}</p>
          {!editId && importer ? <Bouton variante="discret" data-achat-hors-importer="" onClick={() => setImportOuvert(true)} style={{ alignSelf: 'flex-start', padding: '0 4px', minHeight: 44 }}>{tr('achats.importerTableur')}</Bouton> : null}
          {/* (11 nov., lot gros-lot) Un article · Un lot de N articles (même formulaire, une saisie). */}
          {!editId && lot ? <SegmenteBase label={tr('groslot.type')} plein value={form.mode} onChange={(v) => { setErreur(''); setErreursNum(null); setForm(d => ({ ...d, mode: v })); }}
            options={[{ v: 'article', l: tr('groslot.unArticle'), data: { 'data-achat-mode': 'article' } }, { v: 'lot', l: tr('groslot.unLot'), data: { 'data-achat-mode': 'lot' } }]} /> : null}
          {/* 0. (11 nov., lot achat-photo) Le TICKET en photo : il propose prix, date et lieu. (29 déc., revue vinted-achats n° 7) EN TÊTE :
              un raccourci qui remplit les champs VIDES — placé avant eux, jamais après un prix déjà tapé. */}
          {!editId && (() => {
            const t = form.ticket;
            const lecture = !!(t && t.etat === 'lecture');
            const dateCourte = (iso) => { const x = new Date(iso + 'T12:00:00'); return isNaN(x) ? iso : x.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); };
            const resume = resumeTicket(t, { dateCourte, euros: (c) => `${texteMontantSaisie(c)}\u00a0€` });
            return (
              <div className="vrm-ahp-ticket-bloc" data-achat-ticket={t ? t.etat : ''} data-achat-ticket-raison={t && t.raison ? t.raison : undefined}>
                <button type="button" className="vrm-ahp-ticket" data-achat-ticket-bouton="" disabled={lecture} aria-busy={lecture || undefined}
                  onClick={() => ticketRef.current && ticketRef.current.click()} style={{ borderColor: C.border, background: C.card, color: C.text }}>
                  <span className="vrm-ahp-ticket-icone" aria-hidden="true" style={{ background: C.card2 || C.bg, color: C.text }}>{lecture ? <span className="vrm-ahp-ticket-roue" /> : <Icon name="receipt" size={20} />}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 17, fontWeight: 600 }}>{lecture ? tr('achats.lectureTicket') : t ? tr('achats.lireAutreTicket') : tr('achats.photoTicket')}</span>
                    <span style={{ display: 'block', fontSize: 13, color: C.muted, marginTop: 1 }}>{lecture ? tr('achats.appareilRienEnvoye') : tr('achats.remplitPrixDate')}</span>
                  </span>
                  {!lecture ? <Icon name="camera" size={18} style={{ color: C.muted, flexShrink: 0 }} /> : null}
                </button>
                <input data-achat-ticket-fichier ref={ticketRef} type="file" accept="image/*" onChange={choisirTicket} style={{ display: 'none' }} />
                {t && t.etat !== 'lecture' ? (
                  <div role="status" aria-live="polite" data-achat-ticket-resume="" style={{ fontSize: 13, lineHeight: 1.4, color: t.etat === 'lu' ? C.text : C.muted, padding: '8px 4px 0' }}>
                    {resume}
                    {t.articles > 1 && !t.lot ? <span data-achat-ticket-articles={t.articles} style={{ display: 'block', color: C.muted }}>{tr('achats.articlesTicketTotal', { articles: String(t.articles) })}</span> : null}
                  </div>
                ) : null}
                {/* (23 nov., lot achats-hors-vinted) Un ticket à PLUSIEURS articles, dont la somme des lignes est EXACTEMENT le total lu :
                    « Diviser en N articles » remplit le lot (src/achatTicket.js `lotDuTicket`) — rien n'est écrit, c'est SON « Ajouter le lot ». */}
                {t && t.lot && lot && form.mode !== 'lot' ? (
                  <Bouton variante="secondaire" data-achat-ticket-lot={t.lot.n} style={{ marginTop: 8, minHeight: 44 }}
                    onClick={() => { setErreur(''); setErreursNum(null); setForm(d => d && ({ ...d, mode: 'lot', lot: lotFormulaireDuTicket(d.lot, t.lot, texteMontantSaisie), price: String(d.price || '').trim() ? d.price : texteMontantSaisie(t.lot.total) })); }}>
                    <Icon name="receipt" size={18} style={{ marginRight: 6, verticalAlign: '-3px' }} />{tr('ahv.diviser', { n: t.lot.n })}
                  </Bouton>
                ) : null}
                {t && t.lot && form.mode === 'lot' && form.lot && form.lot.duTicket ? (
                  <p data-achat-ticket-lot-lu={t.lot.n} style={{ margin: '8px 4px 0', fontSize: 13, color: C.muted }}>{tr('ahv.verifie', { n: t.lot.n })}</p>
                ) : null}
              </div>
            );
          })()}
          {!enLot && <h3 className="vrm-ahp-etape" data-achat-hors-etape="1" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>1</span>{tr('ahp.e.photo')}</h3>}
          {/* 1. La photo d'abord : une grande tuile, un toucher (appareil photo ou galerie). */}
          {!enLot && <button type="button" className="vrm-ahp-photo" data-achat-hors-photo data-achat-hors-photo-pleine={photoForm ? '1' : '0'} onClick={() => fichierRef.current && fichierRef.current.click()} aria-label={photoForm ? tr('achats.changerPhotoArticle') : tr('achats.photoArticleAjouter')} style={{ borderColor: C.border, background: C.card, color: C.text }}>
            {photoForm ? <img data-achat-hors-apercu src={photoForm} alt="" /> : <span className="vrm-ahp-photo-vide"><Icon name="camera" size={28} /><span>{tr('achats.photoArticle')}</span></span>}
            {photoForm ? <span className="vrm-ahp-photo-changer">{tr('achats.changer')}</span> : null}
          </button>}
          {!enLot && form.photo && <Bouton variante="discret" onClick={() => setForm(d => ({ ...d, photo: null }))} style={{ alignSelf: 'flex-start', minHeight: 44 }}>{tr('achats.retirerPhoto')}</Bouton>}
          <input data-achat-hors-fichier ref={fichierRef} type="file" accept="image/*" onChange={choisirPhoto} style={{ display: 'none' }} />
          <h3 className="vrm-ahp-etape" data-achat-hors-etape="2" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>{enLot ? 1 : 2}</span>{tr('ahp.e.quoi')}</h3>
          {/* 2. Ce que c'est. */}
          {champ(enLot ? tr('groslot.nomLot') : tr('ahp.c.titre'), <input data-champ="titre" value={form.title} onChange={e => { setErreur(""); setForm(d => ({ ...d, title: e.target.value })); }} placeholder={exemplesActuels().achat} enterKeyHint="next" autoComplete="off" style={inp} />)}
          {!editId && !enLot && <DejaEnStock r={dejaStock} C={C} Photo={PhotoVinted} />}
          {/* (10 nov., lot AV) Ce que tu as revendu ce modèle : le passé, jamais un conseil (src/reventeModele.js). */}
          {!enLot && titreForm.trim().length >= 3 && <ReventeModele C={C} cible={{ titre: titreForm }} lireReleve={lireReleveVentes} lireExtras={lireExtrasRepartition} dateEnLigne={dateMiseEnLigneMs} />}
          <h3 className="vrm-ahp-etape" data-achat-hors-etape="3" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>{enLot ? 2 : 3}</span>{tr('ahp.e.prix')}</h3>
          {/* 3. Le prix payé, en grand : c'est LUI qui le tape (§2.5). */}
          {champ(prixEncoreLu(form) ? <span data-prix-lu-note="" style={{ color: C.warn }}>{tr('achats.luTicketVerifie')}</span> : (enLot ? tr('groslot.prixTotal') : tr('ahp.c.prix')), <div className="vrm-ahp-prix" style={{ position: 'relative' }}><input data-champ="prix" data-prix-lu={prixEncoreLu(form) ? '1' : undefined} aria-label={tr('achats.prixPaye')} readOnly={!!(editId && (liste.find(x => x.id === editId) || {}).lot)} value={form.price} onChange={e => { setErreur(""); setForm(d => ({ ...d, price: e.target.value })); }} inputMode="decimal" enterKeyHint="next" placeholder="0,00" autoComplete="off" style={{ ...inp, height: 58, fontSize: 28, fontWeight: 700, paddingRight: 40, fontVariantNumeric: 'tabular-nums', ...(prixEncoreLu(form) ? { borderColor: C.warn, boxShadow: `0 0 0 3px ${C.warnSoft || 'transparent'}`, background: C.warnSoft || C.card } : null) }} /><span aria-hidden="true" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: C.muted, fontSize: 20, fontWeight: 600, pointerEvents: 'none' }}>€</span></div>)}
          {enLot ? <BlocGrosLot lot={form.lot} setLot={(f) => { setErreursNum(null); setForm(d => d && ({ ...d, lot: typeof f === 'function' ? f(d.lot) : f })); }} totalTexte={form.price} C={C} Icon={Icon} Bouton={Bouton}
            moiMeme={!!lot.moiMeme} apercuNumeros={lot.apercu} apercuCases={lot.cases} compresser={compressImage} clavier={clavierNum()} cleNum={lot.cleNum} erreursNum={erreursNum} /> : null}
          <h3 className="vrm-ahp-etape" data-achat-hors-etape="4" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>{enLot ? 3 : 4}</span>{tr('ahp.e.date')}</h3>
          {/* 5. La date (aujourd'hui par défaut). */}
          {champ(champEncoreLu(form, 'date') ? tr('ahp.c.dateLue') : tr('ahp.c.date'), <input data-champ="date" data-champ-lu={champEncoreLu(form, 'date') ? '1' : undefined} type="date" value={form.date} onChange={e => setForm(d => ({ ...d, date: e.target.value }))} style={inp} />)}
          <h3 className="vrm-ahp-etape" data-achat-hors-etape="5" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>{enLot ? 4 : 5}</span>{tr('ahp.e.ou')}</h3>
          {/* 4. Où : ses derniers lieux d'abord, puis la liste courte ; un champ libre. */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {champ(champEncoreLu(form, 'source') ? tr('ahp.c.ouLu') : tr('ahp.c.ou'), <input data-champ="lieu" data-champ-lu={champEncoreLu(form, 'source') ? '1' : undefined} value={form.source} onChange={e => setForm(d => ({ ...d, source: e.target.value }))} placeholder={tr('achats.brocanteVideGrenier')} autoComplete="off" style={inp} />)}
            <div className="vrm-rangee vrm-ahp-lieux" data-achat-hors-lieux={lieux.filter((x) => x.recent).length} style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
              {lieux.map(({ l: s, recent }) => {
                const actif = form.source.trim().toLowerCase() === s.toLowerCase();
                return <button key={s} type="button" className="vrm-ahp-puce" data-source={s} data-source-recent={recent ? '1' : undefined} onClick={() => setForm(d => ({ ...d, source: s }))} aria-pressed={actif}
                  style={{ flexShrink: 0, minHeight: 44, padding: '0 15px', borderRadius: 999, border: `1px solid ${actif ? C.text : C.border}`, background: actif ? (C.card2 || C.bg) : C.card, boxShadow: actif ? 'inset 0 1px 3px rgba(0,0,0,.18)' : 'none', color: C.text, fontSize: 15, fontWeight: actif ? 700 : 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>{/* (29 déc., revue vinted-achats n° 9) actif = enfoncé + diode, jamais un aplat d'encre */}{actif ? <span data-diode="" aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 3, background: 'currentColor', flexShrink: 0 }} /> : null}{recent ? <Icon name="clock" size={14} /> : null}{texteSourceAchat(s)}</button>;
              })}
            </div>
          </div>
          <h3 className="vrm-ahp-etape" data-achat-hors-etape="6" style={{ margin: '6px 0 -4px', fontSize: 13, fontWeight: 700, color: C.text, display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: 22, height: 22, borderRadius: 11, background: C.card2 || C.border, fontSize: 12 }}>{enLot ? 5 : 6}</span>{tr('ahp.e.recu')}</h3>
          {facture ? (() => {
            const cf = editId ? cleFacture('hors', editId) : '';
            const deja = cf && facture.factures ? facture.factures[cf] : null;
            return (
              <div data-achat-hors-facture="" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {deja && !form.facture ? <PastilleFacture cle={cf} f={deja} onOuvrir={facture.ouvrir} enCours={facture.enCours === cf} Icon={Icon} /> : null}
                {form.facture ? <span data-achat-hors-facture-choisie="" data-facture-du-ticket={form.factureDuTicket ? '1' : undefined} style={{ fontSize: 13, color: C.text, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>{form.factureDuTicket ? tr('achats.ticketJointComme') : form.facture.name}</span> : null}
                <Bouton variante="secondaire" icone="doc" data-achat-hors-facture-bouton onClick={() => factureRef.current && factureRef.current.click()} style={{ minHeight: 44 }}>
                  {form.facture || deja ? tr('achats.changerFacture') : tr('achats.factureFacultatif')}
                </Bouton>
                {form.facture && <Bouton variante="discret" data-achat-hors-facture-retirer="" onClick={() => setForm(d => ({ ...d, facture: null, factureDuTicket: false }))}>{tr('achats.retirer')}</Bouton>}
                <input data-achat-hors-facture-input ref={factureRef} type="file" accept="application/pdf,image/*" style={{ display: 'none' }}
                  onChange={(e) => { const fi = e.target.files && e.target.files[0]; e.target.value = ''; if (!fi) return; const v = verifierFichier({ type: fi.type, taille: fi.size, nom: fi.name }); if (!v.ok) { setErreur(messageFichier(v)); return; } setErreur(''); setForm(d => d && ({ ...d, facture: fi, factureDuTicket: false })); }} />
              </div>
            );
          })() : null}
          <details data-achat-hors-plus="" style={{ fontSize: 13, color: C.text }}>
            <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', color: C.muted, fontSize: 13 }}>{tr('ahp.plus')}</summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13, marginTop: 4 }}>
          {/* (11 nov., lot livre-registre) « Payé en » : facultatif, jamais deviné ; le registre des achats l'écrit. */}
          <ChoixPaiement C={C} value={form.paiement} onChange={(m) => setForm(d => ({ ...d, paiement: m }))} />
          {/* 6. Le N° de rangement : le prochain libre PROPOSÉ, posé par SON toucher seulement. */}
          {!enLot && <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {champ(tr('achats.rangementFacultatif'), <input data-champ="numero" value={form.numero} onChange={e => setForm(d => ({ ...d, numero: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 9) }))} inputMode={clavierNum()} placeholder="—" style={inp} />)}
            {numPropose && form.numero !== numPropose ? <Bouton variante="secondaire" data-achat-hors-num-propose={numPropose} onClick={() => setForm(d => ({ ...d, numero: numPropose }))} style={{ alignSelf: 'flex-start', minHeight: 44 }}>{tr('achats.prendre', { numPropose: String(numPropose) })}</Bouton> : null}
          </div>}
          {/* (10 nov., lot BH) La référence de l'achat : c'est ELLE (jamais le nom ni le prix) qui dit qu'un achat est saisi deux fois. */}
          {champ(tr('achats.commandeFactureFacultatif'), <input data-champ="ref" value={form.ref || ''} onChange={e => setForm(d => ({ ...d, ref: e.target.value }))} placeholder={tr('achats.exTransactionVinted')} autoComplete="off" spellCheck={false} maxLength={40} style={inp} />)}
          {/* (29 déc., revue vinted-achats n° 29) À PLAT dans « Plus de détails » : jamais un tiroir dans un tiroir */}
          {!enLot && <div data-achat-hors-relier="" style={{ fontSize: 13, color: C.text }} >
            <div style={{ minHeight: 28, display: 'flex', alignItems: 'center', color: C.muted, fontSize: 13 }}>{tr('achats.relierAnnonceFacultatif')}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 4 }}>
              {Array.isArray(paires) && paires.length > 0 && champ(tr('achats.annoncesLigne'),
                <select value="" onChange={e => { const p = paires.find(x => String(x.id) === e.target.value); if (!p) return; setForm(d => ({ ...d, numero: p.num, title: d.title.trim() ? d.title : (p.title || '') })); }} style={inp}>
                  <option value="">{tr('achats.choisir')}</option>
                  {paires.map(p => <option key={p.id} value={String(p.id)}>N°{p.num} · {(p.title || '').slice(0, 40)}</option>)}
                </select>)}
              <div className="vrm-aide" style={{ fontSize: 12, color: C.muted, lineHeight: 1.45 }}>{tr('rv2a.hors.prixCout')}<Pourquoi>{tr('achats.avecPrixDevient')}</Pourquoi></div>
            </div>
          </div>}
            </div>
          </details>
          {erreur && <div role="alert" data-achat-hors-erreur style={{ fontSize: 13, color: C.warn, lineHeight: 1.4 }}>{erreur}</div>}
          <div className="vrm-ahp-gestes" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Bouton variante="primaire" data-achat-hors-enregistrer data-prix-a-valider={prixEncoreLu(form) ? '1' : '0'} data-lot-pret={enLot ? (repLot && repLot.ok ? '1' : '0') : undefined} disabled={envoi || (enLot && !(repLot && repLot.ok))} onClick={enregistrer}
              style={{ width: '100%', minHeight: 54, fontSize: 17, opacity: envoi ? 0.7 : 1 }}>{envoi ? tr('auth.bouton.enregistrement') : enLot ? tr('groslot.ajouter', { n: nombreArticles(form.lot.n) || 0 }) : (editId ? tr('lbcplus.remise.enregistrer') : (prixEncoreLu(form) ? tr('achats.validerAjouter', { price: String(form.price) }) : tr('achats.ajouterAchat')))}</Bouton>
            <Bouton variante="discret" data-achat-hors-annuler onClick={fermer} style={{ width: '100%', minHeight: 44 }}>{tr('achats.annuler')}</Bouton>
          </div>
          {editId && <Bouton variante="discret" icone="trash" data-achat-hors-supprimer onClick={supprimer} style={{ alignSelf: 'flex-start' }}>{tr('achats.supprimerAchat')}</Bouton>}
        </div>
        </SheetShell>
      )}
      {importOuvert && importer && <ImportAchatsFeuille Feuille={SheetShell} Bouton={Bouton} existants={importer.existants} numeroDe={importer.numeroDe} etatNumero={importer.etatNumero}
        onClose={() => setImportOuvert(false)} onImporter={(w) => { importer.onImporter(w); setImportOuvert(false); fermer(); if (!ouvert) onBasculer(true); }} />}
      {ouvert && liste.length > 0 && (
        <div data-achats-hors-liste style={{ borderTop: `1px solid ${C.border}` }}>
          {photos === null && avecPhoto && <div style={{ fontSize: 12, color: C.muted, padding: '8px 14px 0' }}>{tr('achats.photosLuesBase')}</div>}
          {liste.map((b, i) => {
            const src = b.photo && photos ? photos[idPhotoAchatHors(b.id)] : null;
            const p = prixAchatHorsNombre(b);
            const d = b.date ? new Date(String(b.date).length === 10 ? b.date + 'T12:00:00' : b.date) : null;
            const meta = [texteSourceAchat(libelleSourceAchat(b.source)), d && !isNaN(d) ? d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', year: 'numeric' }) : ''].filter(Boolean).join(' · ');
            return (
              <button key={b.id} type="button" data-achat-hors-id={b.id} onClick={() => ouvrirEdition(b)} title={tr('achats.modifierSupprimer')}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', minHeight: 64, border: 'none', borderTop: i > 0 ? `1px solid ${C.border}` : 'none', borderRadius: 0, background: editId === b.id ? (C.card2 || C.bg) : 'transparent', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: C.text }}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: C.card2 || C.border, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {src ? <img src={src} alt="" data-vrm-vignette="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="tag" size={17} style={{ color: C.muted, opacity: .6 }} />}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.title || tr('ventes.achat')}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.muted, marginTop: 2, minWidth: 0 }}>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{meta || '—'}</span>
                    {b.lot && Array.isArray(b.lot.articles) && b.lot.articles.length ? <span data-achat-hors-lot={b.lot.n} style={{ flexShrink: 0, fontSize: 11, fontWeight: 600, color: C.text, background: C.card2 || C.border, borderRadius: 6, padding: '1px 6px' }}>{`${tr('groslot.listeLot', { n: b.lot.n })} · N°${b.lot.articles[0].numero}–${b.lot.articles[b.lot.articles.length - 1].numero}`}</span> : null}
                    {b.numero && <span style={{ flexShrink: 0, fontSize: 11, fontWeight: 600, color: C.text, background: C.card2 || C.border, borderRadius: 6, padding: '1px 6px' }}>N°{b.numero}</span>}
                    {!b.numero && b.numeroAuRetour ? <span data-achat-num-au-retour="" style={{ flexShrink: 0, fontSize: 11, fontWeight: 600, color: C.muted, borderRadius: 6, padding: '1px 6px', border: `1px solid ${C.border}` }}>{tr('horsligne.achat.numeroAuRetour')}</span> : null}
                    {facture && facture.factures && facture.factures[cleFacture('hors', b.id)] ? <span data-achat-hors-a-facture="" style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, color: C.text }}><Icon name="doc" size={12} />{tr('achats.facture')}</span> : null}
                  </span>
                </span>
                <span data-achat-hors-prix style={{ flexShrink: 0, fontSize: 15, fontWeight: 700, letterSpacing: -0.2 }}>{p != null ? monnaie(p) : '—'}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
// ⟦← App.jsx #6⟧
// Sous-navigation d'un hub de plateforme : des pastilles qui changent la SECTION
// affichée DANS l'onglet (Aperçu · Annonces · Ventes · Achats), sans quitter la
// plateforme. Une seule teinte d'accent (§7), la pastille active distingue.
// (17 oct.) Julien : « pourquoi il y a deux logos eBay quand on est dessus » —
// le logo d'eBay EST son nom écrit (« ebay »), et le titre le répétait à côté.
// Et « la mise en page est éteinte » : chaque plateforme a maintenant sa tuile,
// la marque dans SA couleur sur un fond très pâle de la même teinte — la seule
// couleur de l'en-tête, petite (§7). eBay : le logo seul (le nom reste pour les
// lecteurs d'écran).
const COULEUR_PLATEFORME = { vinted: '#007782', leboncoin: '#EC5A13', ebay: '#16181D' };   // logo-marque : la couleur de chaque site
// ⟦← App.jsx #7⟧
// ── RELIER UN ACHAT : SUGGESTIONS PUIS TOUS LES ACHATS (3 nov., Julien) ─────
// 1 à 3 suggestions (marque + taille + couleur, `src/suggestionsAchat.js`), puis
// « Voir tous les achats » : ceux pas encore reliés (un LOT reste jusqu'à son
// nombre d'articles), recherche par mot, filtres compte et mois. Rien n'est
// relié sans SON tap (`onRelier`). Aucun texte explicatif.
// (11 nov., lot DJ5 — Julien : « quand l'app me fait une proposition pour relier un achat, je ne peux
// pas en sélectionner un autre ») `autre` : ouverte depuis « Choisir un autre achat », la feuille part
// directement sur la recherche (aucune suggestion). `pris` : les achats déjà reliés ailleurs passent les
// mêmes filtres et viennent APRÈS les libres, « Déjà relié à N°… » (`dejaRelie`), « Déplacer ici » ; `actuel`
// + `onDelier` : l'achat relié à CET article, « Délier ». Toujours SON clic, sur UNE ligne (son n°).
// (17 nov., lot relier-tout-achat — Julien : « je veux que quand je relie les paires on me laisse choisir autre chose que
// les articles achetés choisis par VRM ») La feuille a DEUX parties, toujours :
//   · « Suggestions » : ce que VRM propose (la très probable, puis « Autres pistes » repliées) — ou, s'il n'y en a pas,
//     une phrase qui le dit ;
//   · « Tous mes achats » : TOUS les achats qu'on peut relier, une recherche (titre, marque, taille, vendeur, prix, date,
//     n°, compte) et trois filtres rapides (compte, mois, taille). Avant, la liste était cachée derrière « Choisir un autre
//     achat » dès qu'une suggestion existait, coupée aux 200 plus récents (mesuré : 2 751 achats sur 2 951 inatteignables
//     sans chercher) et la recherche ne lisait que le titre, la marque et le n°. Elle s'affiche maintenant par tranches de
//     60 (la suite arrive en défilant, ou « Afficher plus ») : 3 000 achats restent rapides.
// Un achat déjà relié ailleurs est dans la même liste, APRÈS les libres, grisé, « Déjà relié à N°… », et son bouton est
// « Relier quand même » : l'app DEMANDE (il sera délié de là-bas) avant d'écrire. Les achats retournés, en litige,
// remboursés ou annulés n'y sont jamais, mais la feuille dit combien sont masqués et pourquoi. Rien n'est relié sans SON
// toucher (`onRelier`, l'achat de la LIGNE, par son n°).
const PAS_LISTE = 60;
function RelierAchatCorps({ cible, achats: achatsBruts, liens, refus = undefined, enCours = false, curTx, compteDe, prixDe, receptionDe = null, receptionEtat = 'lu', onFiltres = null, onRelier, C, autre = false, actuel = null, onDelier = null, dejaRelie = null,
  details = undefined, marqueDe = null, couleursDe = null, declares = null, nArticlesTx = null, chezMoiDe = null, chezMoiCle = null, onRetire = null }) {
  // (21 nov., lot relier-retires) Seuls les achats CHEZ LUI se relient (src/achatChezMoi.js) ; au point relais pas retiré ⇒
  // « Pas encore retirés · N », replié, « Je l'ai retiré » (SON toucher) le rend reliable.
  const [pointOuvert, setPointOuvert] = useState(false);
  const [rechercheD, setRechercheD] = useState(!!autre);   // ouverte par « Choisir un autre achat » : la recherche prend le focus
  const [q, setQ] = useState('');
  const [compte, setCompte] = useState('');
  const [mois, setMois] = useState('');
  // (5 nov.) Filtrer la liste par prix payé, date de RÉCEPTION lue, marque — c'est toujours SON tap « Relier » qui relie.
  const [plus, setPlus] = useState(false);
  const [prixMin, setPrixMin] = useState('');
  const [prixMax, setPrixMax] = useState('');
  const [recuDu, setRecuDu] = useState('');
  const [recuAu, setRecuAu] = useState('');
  const [marque, setMarque] = useState('');
  const [taille, setTaille] = useState('');
  const [nVus, setNVus] = useState(PAS_LISTE);
  // (17 nov., Julien : « quand un achat est relié je veux qu'il ne soit plus proposé, et qu'on ait un moyen de sélectionner
  // les achats déjà reliés ») « Tous mes achats » = ceux qu'on peut relier ; « Déjà reliés » = les autres, choisis exprès.
  const [vue, setVue] = useState('tous');
  const finRef = useRef(null);
  // (15 nov., liaison) La MÊME règle que Annonces → « Sans achat relié » : `propositionsArticle` (src/liaisonAchat.js).
  // (16 nov., relier-fiable) EN TÊTE, seulement la « très probable » ; les autres candidats sont REPLIÉS sous
  // « Autres pistes · N », jamais ouverts d'office.
  // (17 nov., Julien : « s'il y a un achat qui comporte 2 articles on le prend en compte ») Un LOT : le nombre d'articles
  // lu (détail de la transaction `nb`, ou la transaction lue par l'écran Achats), déclaré par lui, ou écrit dans le titre
  // (`nombreLot`, src/achatsSourcing.js — la même règle qu'Achats) est posé sur l'achat (`_nbArticles`) : `lotDe` le lit,
  // donc le lot reste proposé (suggestions comprises) jusqu'à ce que CHACUN de ses articles soit relié.
  const achats = useMemo(() => {
    if (!Array.isArray(achatsBruts)) return achatsBruts;
    const nbTx = { ...(nArticlesTx || {}) };
    for (const [tx, d] of Object.entries(details || {})) if (d && d.nb != null) nbTx[tx] = d.nb;
    return achatsBruts.map((a) => { const n = nombreLot(a, { nArticlesTx: nbTx, declares }); return n && n > 1 && Number(a && a._nbArticles) !== n ? { ...a, _nbArticles: n } : a; });
  }, [achatsBruts, details, declares, nArticlesTx]);
  // (29 déc., revue vinted-achats n° 20) les « Ce n'est pas lui » (`refus`) passent aussi : un couple refusé ne revient jamais en tête.
  const regles = { marqueDe: extractBrand, couleursDe: extractColors, modeleDe: extractModel, receptionDe, ...(refus !== undefined ? { refus } : {}) };
  const sugg = useMemo(() => (Array.isArray(achats) ? propositionsArticle({ cible, achats, liens, ...regles }) : []), [cible, achats, liens, refus, receptionDe, chezMoiCle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pistes = useMemo(() => (Array.isArray(achats) ? pistesArticle({ cible, achats, liens, ...regles }) : []), [cible, achats, liens, refus, receptionDe, chezMoiCle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [pistesOuvertes, setPistesOuvertes] = useState(false);
  // La taille LUE chez Vinted et le vendeur (détail de la transaction, par SON n°) servent aussi à la recherche.
  const tailleDe = (a) => { const d = details && a ? details[String(a.transaction_id || '')] : null; return d && d.tailles && d.tailles[0] ? d.tailles[0] : ''; };
  const vendeurDe = (a) => { const d = details && a ? details[String(a.transaction_id || '')] : null; return (d && d.vendeur) || ''; };
  // (relecture du 5 nov.) Les dates de réception se lisent à la demande (son tap sur « Filtres ») : tant qu'elles
  // arrivent, le filtre de date attend — il n'écarte rien sur une lecture pas faite (« pas su » ≠ « pas reçu »).
  const dateEnAttente = receptionEtat === 'lecture' && !!(recuDu || recuAu);
  // (29 déc., revue vinted-achats n° 36) la recherche passe par une valeur DIFFÉRÉE : la frappe reste fluide, la liste suit
  const qDiffere = useDeferredValue(q);
  const detail = useMemo(() => (Array.isArray(achats) ? tousAchatsLibresDetail({ achats, liens, curTx, q: qDiffere, compte, mois, compteDe, marqueDe: extractBrand,
    prixMin, prixMax, prixAchat: prixDe, recuDu: dateEnAttente ? '' : recuDu, recuAu: dateEnAttente ? '' : recuAu, receptionDe, marque, taille, tailleDe, vendeurDe, ...(typeof chezMoiDe === 'function' ? { chezMoiDe } : {}) })
    : { liste: [], pris: [], sansReception: 0, exclus: { total: 0, parRaison: {} }, auPoint: [], pasChez: 0 }), [achats, liens, curTx, qDiffere, compte, mois, prixMin, prixMax, recuDu, recuAu, marque, taille, receptionDe, dateEnAttente, details, chezMoiCle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const liste = detail.liste;
  const prisL = detail.pris || [];
  const filtres = useMemo(() => (Array.isArray(achats) ? filtresAchats(tousAchatsLibres({ achats, liens, curTx }), compteDe, extractBrand, tailleDe) : { mois: [], comptes: [], marques: [], tailles: [] }), [achats, liens, curTx, details]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (29 déc., revue vinted-achats n° 23) le VRAI site de chaque compte du filtre (un compte Leboncoin porte le logo de Leboncoin)
  const siteDuCompte = useMemo(() => { const m = new Map(); for (const a of (Array.isArray(achats) ? achats : [])) { const c = compteDe(a); if (c && !m.has(c)) m.set(c, siteDeAchat(a)); } return m; }, [achats]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nFiltres = [prixMin, prixMax, recuDu, recuAu, marque].filter((x) => String(x || '').trim()).length;
  // (17 nov., lot relier-taille) Combien des achats LIBRES (ceux qu'on peut relier) n'ont pas de taille lue chez Vinted.
  const nSansTaille = useMemo(() => (details && Array.isArray(achats) ? sansTailleLue(tousAchatsLibres({ achats, liens, curTx }), details) : 0), [details, achats, liens, curTx]);
  // Les libres d'abord, puis les déjà reliés (grisés) : UNE liste, rendue par tranches.
  const rangs = useMemo(() => (vue === 'relies' ? prisL.map((a) => ({ a, pris: true })) : liste.map((a) => ({ a, pris: false }))), [liste, prisL, vue]);
  useEffect(() => { setNVus(PAS_LISTE); }, [q, compte, mois, taille, prixMin, prixMax, recuDu, recuAu, marque, vue]);
  // La tranche suivante arrive quand la fin de la liste approche (le défilement de la feuille), sans attendre un toucher.
  useEffect(() => {
    const el = finRef.current;
    if (!el || typeof IntersectionObserver !== 'function' || nVus >= rangs.length) return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setNVus((n) => n + PAS_LISTE); }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [nVus, rangs.length]);
  if (!Array.isArray(achats)) return <div data-relier-chargement style={{ fontSize: 13, color: C.muted, textAlign: 'center', padding: '20px 0' }}>…</div>;
  const quiDeja = (a) => texteDejaRelieTr(typeof dejaRelie === 'function' ? dejaRelie(a) : null, tr);
  const detailDe = (a) => (details && a ? details[String(a.transaction_id || '')] : null);
  // (17 nov., lot relier-taille) Sous le titre, `FaitsAchat` : la taille d'abord (lue chez Vinted, sinon écrite dans le
  // titre), « ✓ » si c'est celle de l'article visé, « ≠ 42 » sinon ; puis l'état, la date, le vendeur, les couleurs, la
  // marque, le compte. Le titre et la ligne passent à la ligne : rien n'est coupé.
  const ligne = (a, attrs, pris = '') => {
    const ph = orderPhoto(a), px = prixDe(a);
    const l = lotDe(a), nLie = (liens && liens.get(String(a.transaction_id))) || 0;
    const arts = l.lot ? ((detailDe(a) || {}).articles || []) : [];
    return (
      <div key={a.transaction_id} {...attrs} data-relier-distinct={metaDistincte(a)} data-relier-photo={ph ? '1' : '0'} data-relier-lot={l.lot ? `${nLie}/${l.n || ''}` : undefined} className="vrm-relier-ligne" style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.border}`, minHeight: 60 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1, minWidth: 0 }}>
          <div style={{ width: 56, height: 56, borderRadius: 12, background: C.border, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ph ? <PhotoVinted src={ph} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <Icon name="image" size={18} style={{ color: C.muted, opacity: .55 }}/>}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div data-relier-titre style={{ fontSize: 15, fontWeight: 600, color: C.text, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{a.title || '—'}</div>
            {l.lot ? <div data-relier-lot-etat style={{ fontSize: 12, fontWeight: 600, color: C.text, marginTop: 2 }}>{l.n ? tr('relierTout.lotRelies', { n: String(nLie), total: String(l.n) }) : tr('relierTout.lotReliesSansN', { n: String(nLie) })}</div> : null}
            {arts.length ? <ul data-relier-lot-articles={arts.length} style={{ listStyle: 'none', margin: '4px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {arts.map((x, i) => <li key={`${x.titre}·${x.photo}·${x.taille}·${i}`} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: C.text, minWidth: 0 }}>
                <span style={{ width: 28, height: 28, borderRadius: 8, background: C.border, flexShrink: 0, overflow: 'hidden', display: 'inline-flex' }}>{x.photo ? <PhotoVinted src={x.photo} alt="" loading="lazy" onError={(e) => { const t = e.currentTarget; if (t) t.style.visibility = 'hidden'; }} style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : null}</span>
                <span style={{ overflowWrap: 'anywhere', minWidth: 0 }}>{[x.titre, x.taille ? tr('faits.taille', { taille: x.taille }) : ''].filter(Boolean).join(' · ')}</span>
              </li>)}
            </ul> : null}
            <FaitsAchat achat={a} details={details || null} cible={cible} marqueDe={marqueDe} couleursDe={couleursDe} avant={null}
              date={metaDistincte(a, { avecTx: true })} compte={(() => { if (siteDeAchat(a) !== 'vinted') return compteDe(a) || ''; const v = a && a._via === 'kops' ? 'Kops' : a && a._via === 'vtools' ? 'V-Tools' : 'Vinted'; return compteDe(a) ? `${v} · ${compteDe(a)}` : v; })()}/>
            {l.lot ? <div data-relier-lot-prix style={{ fontSize: 12, color: C.muted, marginTop: 2, overflowWrap: 'anywhere' }}>{tr('relierTout.lotPrix', { total: String(l.n || '?'), prix: px != null ? prixCourt(px) : '—' })}</div> : null}
            {pris ? <div data-relier-deja={pris} style={{ fontSize: 12, fontWeight: 600, color: C.text, marginTop: 2, overflowWrap: 'anywhere' }}>{pris}</div> : null}
          </div>
          {!l.lot ? <div data-relier-prix style={{ fontSize: 15, fontWeight: 700, color: C.text, flexShrink: 0 }}>{px != null ? prixCourt(px) : '—'}</div> : null}
        </div>
        {pris ? <Bouton variante="secondaire" data-relier-deplacer={String(a.transaction_id)} disabled={!!enCours} onClick={() => onRelier(a, { deplacer: true })} style={{ flexShrink: 0, minHeight: 44 }}>{tr('rv2a.relier.deplacer')}</Bouton>
          : <Bouton variante="secondaire" data-relier-achat={String(a.transaction_id)} disabled={!!enCours} onClick={() => onRelier(a)} style={{ flexShrink: 0, minHeight: 44 }}>{tr('journee.relier')}</Bouton>}
      </div>
    );
  };
  const sel = { minHeight: 44, border: `1px solid ${C.border}`, borderRadius: 12, background: C.card, color: C.text, fontSize: 13, fontFamily: 'inherit', padding: '0 8px', flex: '1 1 0', minWidth: 0 };
  const selR = { ...sel, flex: '1 1 150px' };
  const titreSection = { fontSize: 13, fontWeight: 700, color: C.text, margin: '12px 0 4px' };
  const montrerSugg = !autre && sugg.length > 0;
  const vus = rangs.slice(0, nVus);
  const restants = Math.max(0, rangs.length - vus.length);
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {actuel ? (
        <div data-relier-actuel={String(actuel.transaction_id || '')} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: C.border, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{orderPhoto(actuel) ? <PhotoVinted src={orderPhoto(actuel)} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : <Icon name="link" size={18} style={{ color: C.muted }}/>}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, color: C.muted }}>{tr('achats.relie')}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{actuel.title || '—'}</div>
          </div>
          {onDelier ? <Bouton variante="discret" data-relier-delier={String(actuel.transaction_id || '')} onClick={onDelier} style={{ flexShrink: 0, minHeight: 44 }}>{tr('achats.delier')}</Bouton> : null}
        </div>
      ) : null}
      {details ? <NoteTailleAchats n={nSansTaille}/> : null}
      {!autre ? (
        <section data-relier-section="suggestions">
          <h3 style={titreSection}>{tr('relierTout.suggestions')}</h3>
          {montrerSugg ? <div data-suggestions-achat={sugg.length}>{sugg.map((x) => ligne(x.achat, { 'data-suggestion-achat': String(x.achat.transaction_id), 'data-rang': x.rang, 'data-niveau': x.niveau }))}</div>
            : <div data-suggestions-aucune style={{ fontSize: 13, color: C.muted, padding: '4px 0 6px', lineHeight: 1.4 }}>{tr('rv2a.relier.aucuneSugg')}<Pourquoi>{tr('relierTout.aucuneSuggestion')}</Pourquoi></div>}
          {pistes.length > 0 && (
            <div data-pistes-achat={pistes.length} data-pistes-ouvertes={pistesOuvertes ? '1' : '0'} style={{ marginTop: 6 }}>
              <Bouton variante="discret" data-pistes-bouton aria-expanded={pistesOuvertes} onClick={() => setPistesOuvertes((v) => !v)} style={{ alignSelf: 'flex-start', minHeight: 44 }}>{tr('liaison.pistes', { n: pistes.length })}</Bouton>
              {pistesOuvertes ? <>
                <div style={{ fontSize: 12, color: C.muted, padding: '2px 0 4px' }}>{tr('rv2a.relier.pistesCourt')}<Pourquoi>{tr('liaison.pistesAide')}</Pourquoi></div>
                {pistes.map((x) => ligne(x.achat, { 'data-piste-achat': String(x.achat.transaction_id), 'data-niveau': 'piste' }))}
              </> : null}
            </div>
          )}
        </section>
      ) : null}
      <section data-tous-achats={liste.length} data-tous-achats-pris={prisL.length} data-relier-section="tous" data-relier-vue-active={vue}>
        {/* (29 déc., revue vinted-achats n° 9) LE contrôle segmenté de l'app (`SegmenteBase`), jamais une 5ᵉ forme de bouton (aplat d'encre) */}
        <div data-relier-vues style={{ margin: '12px 0 8px' }}>
          <SegmenteBase label={tr('rv2a.relier.vues')} plein value={vue} onChange={setVue}
            options={[['tous', tr('relierTout.vueTous', { n: String(liste.length) })], ['relies', tr('relierTout.vueRelies', { n: String(prisL.length) })]].map(([k, lib]) => ({ v: k, l: lib, data: { 'data-relier-vue': k, 'data-actif': vue === k ? '1' : '0' } }))}/>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setRechercheD(true)} placeholder={tr('relierTout.chercherCourt')} data-tous-achats-recherche autoFocus={!!autre && rechercheD} type="search" enterKeyHint="search" aria-label={tr('relierTout.chercher')}
          style={{ width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '0 11px', border: `1px solid ${C.border}`, borderRadius: 12, background: C.card, color: C.text, fontSize: 17, fontFamily: 'inherit' }}/>
        <div data-relier-recherche-aide style={{ fontSize: 12, color: C.muted, marginTop: 4, lineHeight: 1.4 }}>{tr('relierTout.recherche')}</div>
        <div data-filtres-rapides style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {filtres.comptes.length > 1 && <ChoixCompte data-filtre-compte={compte || ''} comptes={filtres.comptes.map((c) => ({ id: c, nom: c, site: siteDuCompte.get(c) || 'vinted' }))} valeur={compte} onChange={(v) => setCompte(v || '')}/>}
          {filtres.mois.length > 1 && <select aria-label={tr('achats.mois')} data-filtre-mois value={mois} onChange={(e) => setMois(e.target.value)} style={selR}><option value="">{tr('achats.tousMois')}</option>{filtres.mois.map((m) => <option key={m} value={m}>{new Date(m + '-15').toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' })}</option>)}</select>}
          {filtres.tailles.length > 1 && <select aria-label={tr('achats.taille')} data-filtre-taille value={taille} onChange={(e) => setTaille(e.target.value)} style={selR}><option value="">{tr('achats.toutesTailles')}</option>{filtres.tailles.map((t) => <option key={t} value={t}>{String(t).replace('.', ',')}</option>)}</select>}
          <Bouton variante="discret" data-filtres-plus={nFiltres} aria-expanded={plus} onClick={() => { setPlus((v) => !v); if (onFiltres) onFiltres(); }} style={{ minHeight: 44, flex: '0 0 auto' }}>{nFiltres ? tr('achats.filtres', { nFiltres: String(nFiltres) }) : tr('achats.filtres2')}</Bouton>
        </div>
        {plus && (
          <div data-filtres-achat="" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: C.muted, minWidth: 0 }}>{tr('achats.prixPaye2')}
              <input inputMode="decimal" value={prixMin} onChange={(e) => setPrixMin(e.target.value)} placeholder="€" data-filtre-prix-min style={{ ...sel, flex: 'none', fontSize: 17 }}/></label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: C.muted, minWidth: 0 }}>{tr('rv2a.filtre.prixA')}
              <input inputMode="decimal" value={prixMax} onChange={(e) => setPrixMax(e.target.value)} placeholder="€" data-filtre-prix-max style={{ ...sel, flex: 'none', fontSize: 17 }}/></label>
            {receptionDe ? <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: C.muted, minWidth: 0 }}>{tr('achats.recu')}
                <input type="date" value={recuDu} onChange={(e) => setRecuDu(e.target.value)} data-filtre-recu-du style={{ ...sel, flex: 'none', fontSize: 17 }}/></label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: C.muted, minWidth: 0 }}>{tr('achats.texte3')}
                <input type="date" value={recuAu} onChange={(e) => setRecuAu(e.target.value)} data-filtre-recu-au style={{ ...sel, flex: 'none', fontSize: 17 }}/></label>
            </> : null}
            {filtres.marques.length > 1 && <select aria-label={tr('achats.marque')} data-filtre-marque value={marque} onChange={(e) => setMarque(e.target.value)} style={{ ...sel, flex: 'none' }}><option value="">{tr('achats.toutesMarques')}</option>{filtres.marques.map((m) => <option key={m} value={m}>{m}</option>)}</select>}
            {nFiltres ? <Bouton variante="discret" data-filtres-effacer onClick={() => { setPrixMin(''); setPrixMax(''); setRecuDu(''); setRecuAu(''); setMarque(''); }} style={{ minHeight: 44, gridColumn: '1 / -1', justifySelf: 'start' }}>{tr('achats.effacerFiltres')}</Bouton> : null}
          </div>
        )}
        {plus && receptionDe && receptionEtat !== 'lu' ? <div data-receptions-etat={receptionEtat} style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>{receptionEtat === 'lecture' ? tr('achats.jeLisDates') : tr('achats.datesReceptionLues')}</div> : null}
        {detail.sansReception > 0 && <div data-achats-sans-reception={detail.sansReception} style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>{trj('achats.achatsSansDate', { n: detail.sansReception })}</div>}
        {/* (29 déc., revue vinted-achats n° 8) UNE ligne de compte pour ce qui n'est pas montré (en route · masqués), le détail sous « Pourquoi ? » */}
        {detail.pasChez > 0 || (detail.exclus && detail.exclus.total > 0) ? (
          <div data-relier-caches={String((detail.pasChez || 0) + ((detail.exclus && detail.exclus.total) || 0))} style={{ fontSize: 12, color: C.muted, marginTop: 8, lineHeight: 1.4 }}>
            {[detail.pasChez > 0 ? <span key="r" data-relier-pas-chez={detail.pasChez}>{tr('rv2a.relier.enRoute', { n: detail.pasChez })}</span> : null,
              detail.exclus && detail.exclus.total > 0 ? <span key="m" data-relier-masques={detail.exclus.total}>{tr('rv2a.relier.masques', { n: detail.exclus.total })}</span> : null].filter(Boolean).reduce((acc, x, i) => (i ? [...acc, ' · ', x] : [x]), [])}
            <Pourquoi>{[detail.pasChez > 0 ? tr('la.pasChez', { n: String(detail.pasChez) }) : '', detail.exclus && detail.exclus.total > 0 ? tr('relierTout.masques', { n: String(detail.exclus.total) }) : ''].filter(Boolean).join(' ')}</Pourquoi>
          </div>) : null}
        {vus.length ? vus.map((x) => (x.pris ? ligne(x.a, { 'data-achat-pris': String(x.a.transaction_id) }, quiDeja(x.a)) : ligne(x.a, { 'data-achat-libre': String(x.a.transaction_id) })))
          : <div data-tous-achats-vide style={{ fontSize: 13, color: C.muted, textAlign: 'center', padding: '20px 0' }}>{vue === 'relies' && !q.trim() ? tr('relierTout.aucunRelie') : tr('relierTout.aucun')}</div>}
        {restants > 0 ? <div ref={finRef} style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
          <Bouton variante="discret" data-tous-achats-plus={restants} onClick={() => setNVus((n) => n + PAS_LISTE)} style={{ minHeight: 44 }}>{tr('relierTout.plus', { n: String(restants) })}</Bouton>
        </div> : null}
      </section>
      {vue !== 'relies' && (detail.auPoint || []).length ? (
        <section data-relier-section="au-point" data-la-point={String(detail.auPoint.length)} data-la-point-ouvert={pointOuvert ? '1' : '0'} style={{ marginTop: 8 }}>
          <Bouton variante="discret" data-la-point-bascule="" aria-expanded={pointOuvert} onClick={() => setPointOuvert((v) => !v)} style={{ minHeight: 44, alignSelf: 'flex-start' }}>{tr('la.point.titre', { n: String(detail.auPoint.length) })}</Bouton>
          {pointOuvert ? <>
            <div style={{ fontSize: 12, color: C.muted, padding: '2px 0 4px', lineHeight: 1.4 }}>{tr('rv2a.relier.pointCourt')}<Pourquoi>{tr('la.point.phrase')}</Pourquoi></div>
            {detail.auPoint.map((a) => (
              <div key={a.transaction_id} data-la-point-achat={String(a.transaction_id)} className="vrm-relier-ligne" style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.border}`, minHeight: 56, opacity: 0.85 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: C.border, flexShrink: 0, overflow: 'hidden' }}>{orderPhoto(a) ? <PhotoVinted src={orderPhoto(a)} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/> : null}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{a.title || '—'}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{prixDe(a) != null ? prixCourt(prixDe(a)) : '—'}</div>
                </div>
                {onRetire ? <Bouton variante="discret" data-la-retire={String(a.transaction_id)} onClick={() => onRetire(a)} style={{ flexShrink: 0, minHeight: 44 }}>{tr('la.point.retire')}</Bouton> : null}
              </div>
            ))}
          </> : null}
        </section>
      ) : null}
    </div>
  );
}
export { AchatsHorsPlateforme, FeuilleRecuAchat, RelierAchatCorps };
