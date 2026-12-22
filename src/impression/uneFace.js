// ════════════════════════════════════════════════════════════════════════════
//  UNE SEULE FACE — la règle unique de tout PDF que VRM fait imprimer (22 déc.)
//
//  Julien, 22 déc. : « quand j'imprime, ça met recto verso d'office, et des fois ça imprime recto verso. Je veux pas
//  de recto verso. » (déjà demandé le 15 sept. : docs/passation/historique-colis-retraits.md, « RECTO VERSO »).
//
//  Ce qu'un PDF peut DIRE : `/ViewerPreferences << /Duplex /Simplex >>` dans son catalogue. MESURÉ dans le code de
//  Chromium (22 déc., branche main) : quand le PDF s'imprime depuis la visionneuse PDF de Chrome — y compris par
//  `iframe.contentWindow.print()` (ChromePrintRenderFrameHelperDelegate::OverridePrint renvoie l'impression au plugin)
//  et par un onglet qui l'affiche —, `PDFiumEngine::GetDuplexMode` lit `/Duplex` (FPDF_VIEWERREF_GetDuplex),
//  PrintRenderFrameHelper::SetOptionsFromPdfDocument l'envoie à l'aperçu, et `onPrintPresetOptions_`
//  (print_preview/ui/app.ts) DÉCOCHE « Recto verso » (setSetting('duplex', false, noSticky)) : par-dessus le dernier
//  réglage retenu pour l'imprimante, sans l'écraser. Ce que Chrome NE fait PAS : une politique d'entreprise qui fixe le
//  recto-verso, un changement d'imprimante DANS la fenêtre (elle reprend le défaut de la nouvelle), la fenêtre du
//  système (Ctrl+Maj+P), l'iPhone (AirPrint ne lit pas le PDF), et un pilote réglé pour forcer le recto-verso.
//  ⇒ le PDF le DEMANDE partout ; l'aide « une fois » (`AideRecto.jsx`) dit le geste pour le reste. Jamais une page
//  blanche intercalée (elle sortirait en feuille vide sur une imprimante recto seul).
//
//  `/PickTrayByPDFSize false` (15 sept., inchangé) : le bac ne suit PAS la taille de la page — une étiquette 10×15
//  imprimée sur une imprimante A4 ne doit pas faire chercher un bac 10×15 au pilote (Acrobat). Chrome ne le lit pas.
//
//  Utilisée par l'app (App.jsx la réexporte), par le serveur (api/_lib/stamp.js, le bordereau servi au lien d'aide)
//  et recopiée À L'IDENTIQUE dans l'extension (vinted-sync-extension/vrm-pdf.js, `uneFace`) — audit-impression-une-face.
// ════════════════════════════════════════════════════════════════════════════

// Pose `/Duplex /Simplex` (et le bac par défaut) sur `doc` (un PDFDocument de pdf-lib `PL`). Ne lève jamais.
export const posePrefsImpression = (PL, doc) => {
  try {
    const p = doc.catalog.getOrCreateViewerPreferences();
    p.setDuplex(PL.Duplex.Simplex);      // une feuille par bordereau
    p.setPickTrayByPDFSize(false);
  } catch (_) { /* vieux lecteur : rien de perdu, la page part quand même */ }
};

// Ce que le PDF demande vraiment : 'Simplex' · 'DuplexFlipLongEdge' · 'DuplexFlipShortEdge' · null (rien demandé).
// Lu sur le CATALOGUE (le dictionnaire), jamais sur un texte cherché dans les octets.
export const duplexDemande = (PL, doc) => {
  try {
    const vp = doc.catalog.lookupMaybe(PL.PDFName.of('ViewerPreferences'), PL.PDFDict);
    const d = vp && vp.lookupMaybe(PL.PDFName.of('Duplex'), PL.PDFName);
    return d ? d.decodeText() : null;
  } catch (_) { return null; }
};

// Un PDF qui part TEL QUEL (l'original Vestiaire, un bordereau servi au lien d'aide) : mêmes pages, même contenu,
// seulement la préférence ajoutée. Illisible ou chiffré ⇒ les octets d'origine, inchangés (jamais un PDF abîmé).
export const octetsUneFace = async (PL, octets) => {
  try {
    const doc = await PL.PDFDocument.load(octets, { updateMetadata: false });
    if (doc.isEncrypted) return octets;
    if (duplexDemande(PL, doc) === 'Simplex') return octets;
    posePrefsImpression(PL, doc);
    return await doc.save();
  } catch (_) { return octets; }
};
