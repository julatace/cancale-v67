// tiers-relais.js — 5.486 (1er déc.) — monde isolé d'un autre outil Vinted : le RELAIS.
// Il ne lit rien lui-même : il revérifie ce que tiers-forme.js a relevé (des chemins, des noms de clés et des
// SORTES — jamais une valeur) et le passe au fond. Enregistré par le fond seulement quand l'interrupteur est
// allumé (voir tiers-forme.js). Un message ne vient que de CETTE page (`event.source === window`) et porte
// notre étiquette ; l'adresse de la page est lue par le FOND sur l'onglet, jamais dictée par la page.
(() => {
  'use strict';
  if (window.__vrmTiersRelais) return; window.__vrmTiersRelais = true;
  const ETIQ = '__vrmTiersForme1';
  const RE_LIGNE = /^[A-Za-z0-9_$#.\[\]()-]{1,200}:(?:objet|liste\[\d{1,4}\]|table\[\d{1,4}\]|null|texte|texte-vide|texte-chiffres|texte-uuid|texte-date|texte-adresse|texte-nombre|texte-code3|entier|nombre|booleen|autre)$/;
  const RE_CHEMIN = /^\/(?:(?:[a-z][a-z_-]{0,29}|v\d{1,2}|:x)(?:\/(?:[a-z][a-z_-]{0,29}|v\d{1,2}|:x)){0,11})?(?:\?[A-Za-z_][\w.-]{0,29}(?:&[A-Za-z_][\w.-]{0,29}){0,11})?$/;
  // Après users/profile… le segment est TOUJOURS « :x » (un pseudo en minuscules passerait la forme seule).
  const APRES_NOM = /^(?:users?|members?|profiles?|profile|sellers?|buyers?|accounts?|comptes?|u|by|username|pseudo|login)$/;
  const apresNomMasque = (c) => { const sg = c.split('?')[0].split('/').filter(Boolean); return sg.every((x, i) => i === 0 || !APRES_NOM.test(sg[i - 1]) || x === ':x'); };
  let n = 0;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  window.addEventListener('message', (ev) => {
    try {
      if (ev.source !== window || !ev.data || ev.data[ETIQ] !== 1 || n >= 60 || !vivant()) return;
      const d = ev.data;
      const hote = String(d.hote || '').toLowerCase();
      const chemin = String(d.chemin || '');
      if (!/^[a-z0-9.-]{3,80}$/.test(hote) || !RE_CHEMIN.test(chemin) || !apresNomMasque(chemin)) return;
      const forme = (Array.isArray(d.forme) ? d.forme : []).slice(0, 120).map(String).filter((l) => RE_LIGNE.test(l));
      if (!forme.length) return;
      const methode = /^(?:GET|POST|PUT|PATCH|DELETE)$/.test(String(d.methode)) ? String(d.methode) : 'GET';
      const op = /^[A-Za-z_]\w{0,59}$/.test(String(d.op || '')) ? String(d.op) : '';
      const statut = Number.isInteger(d.statut) && d.statut >= 100 && d.statut < 600 ? d.statut : 0;
      n++;
      chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'forme', hote, chemin, methode, op, statut, forme }, () => { try { void chrome.runtime.lastError; } catch (_) {} });
    } catch (_) {}
  });
})();
