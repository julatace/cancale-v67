// pdf-lib 1.17.1 : la MÊME bibliothèque que l'app (node_modules/pdf-lib 1.17.1), déjà dans le paquet (pdf-lib.min.js,
// injectée avant le moteur) — pas une seconde copie de 1 Mo.
module.exports = globalThis.PDFLib;
