// ════════════════════════════════════════════════════════════════════════════
//  LE CANAL PRIVÉ DANS LES BANCS (17 déc., audit extension constats 2 et 3)
//
//  Depuis la 5.677, les capteurs Leboncoin (`lbc-inject.js`) et Vestiaire (`vc-inject.js`) ne parlent plus sur
//  `window` : tout passe par le port privé remis au chargement (`CANCALE_LBC_CANAL` / `CANCALE_VC_CANAL`), comme
//  inject.js ↔ content.js sur Vinted depuis la 5.356. Les bancs qui jugent CE QUE LE CAPTEUR ENVOIE (et non le
//  canal lui-même : c'est `audit-extension-canaux-file.cjs`) écoutaient `window` ; ils gardent leur forme grâce à :
//
//   · `pontPage(tag)` : un petit script de BANC posé dans la page AVANT le capteur (même `evaluate` / même balise),
//     qui prend le port remis au chargement, recopie sur `window` ce que le capteur y envoie, et fait passer par le
//     port les ordres et accusés que le banc poste sur `window`. Il joue le rôle du relais isolé, rien de plus ;
//   · `MessageChannelBanc` : un `MessageChannel` de Node dont les ports ne retiennent pas le processus (bancs vm) ;
//   · `busAvecPorts` : pour les bancs vm à « bus » maison, la forme d'un événement de fenêtre qui porte ses ports
//     et l'origine (le relais n'accepte le port que de la même fenêtre, même origine).
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const { MessageChannel } = require('worker_threads');

function pontPage(tag) {
  const T = String(tag).toUpperCase();
  return `(function(){if(window.__pontBanc${T})return;window.__pontBanc${T}=1;var port=null;` +
    `window.addEventListener('message',function(e){var d=e.data;` +
    `if(!port&&d&&d.__tag==='CANCALE_${T}_CANAL'&&e.ports&&e.ports[0]){port=e.ports[0];window.__portBanc${T}=port;port.onmessage=function(m){window.postMessage(m.data,'*');};return;}` +
    `if(port&&d&&e.source===window&&/^CANCALE_${T}_(ORDRE|ACCUSE)$/.test(String(d.__tag)))port.postMessage(d);});})();\n`;
}

class MessageChannelBanc {
  constructor() {
    const m = new MessageChannel();
    try { m.port1.unref(); m.port2.unref(); } catch (_) {}
    this.port1 = m.port1; this.port2 = m.port2;
  }
}

module.exports = { pontPage, MessageChannelBanc };
