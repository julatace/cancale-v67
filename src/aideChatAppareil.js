// (18 déc., lot chat-aide) Le contexte « appareil » du chat d'aide, en mots FERMÉS (src/aideChat.js les vérifie).
// Module pur, sans import : la coque (App.jsx) le charge sans emporter la règle du chat.
// L'appareil depuis l'agent utilisateur (l'app ; jamais l'agent lui-même n'est envoyé).
export function appareilDe(ua, { tactile = false, largeur = 0 } = {}) {
  const u = String(ua || '');
  const ipad = /iPad/.test(u) || (/Macintosh/.test(u) && tactile);
  const systeme = /iPhone|iPod/.test(u) ? 'iOS' : ipad ? 'iPadOS' : /Android/.test(u) ? 'Android' : /CrOS/.test(u) ? 'ChromeOS' : /Mac OS X|Macintosh/.test(u) ? 'macOS' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'autre';
  const appareil = ipad || (/Android/.test(u) && !/Mobile/.test(u)) ? 'tablette' : /iPhone|iPod|Mobile/.test(u) ? 'telephone' : (systeme === 'autre' ? (largeur && largeur < 600 ? 'telephone' : 'inconnu') : 'ordinateur');
  const navigateur = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /DuckDuckGo|Ddg\//.test(u) ? 'DuckDuckGo' : /EdgA?\/|EdgiOS/.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera'
    : /Vivaldi/.test(u) ? 'Vivaldi' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Orion\//.test(u) ? 'Orion' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'inconnu';
  return { appareil, systeme, navigateur };
}
