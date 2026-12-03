// tiers-relais.js — 5.486 (1er déc.) — monde isolé d'un autre outil Vinted : le RELAIS. 5.515 : + les achats sûrs.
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
  // 5.515 — les ACHATS sûrs tirés par tiers-forme.js : seulement des champs de la liste blanche, de la bonne sorte ; le fond
  // revérifie tout (`tiersAchatNet`). Un hôte d'API d'un autre domaine : son NOM seul.
  const ETIQ_A = '__vrmTiersAchats1';
  const CHAMPS = { cle: 's', tx: 's', items: 'a', compte: 's', compteId: 's', role: 's', titre: 's', tailles: 'a', photo: 's', nb: 'n', prixC: 'n', totalC: 'n', protectionC: 'n', portC: 'n', devise: 's',
    formulation: 's', statut: 's', groupe: 's', commandee: 's', expediee: 's', disponible: 's', livree: 's', limite: 's', transporteur: 's', suivi: 's', point: 's', adressePoint: 's', codeRetrait: 's', conv: 's' };
  const recPropre = (r) => {
    if (!r || typeof r !== 'object' || !/^\d{5,20}$/.test(String(r.tx || '')) || r.devise !== 'EUR') return null;
    const o = {};
    for (const [k, t] of Object.entries(CHAMPS)) {
      const v = r[k]; if (v == null) continue;
      if (t === 's' && typeof v === 'string' && v.length <= 600) o[k] = v;
      else if (t === 'n' && Number.isSafeInteger(v) && v >= 0) o[k] = v;
      else if (t === 'a' && Array.isArray(v)) o[k] = v.slice(0, 20).filter((x) => typeof x === 'string' && x.length <= 40);
    }
    return o;
  };
  let na = 0;
  window.addEventListener('message', (ev) => {
    try {
      if (ev.source !== window || !ev.data || ev.data[ETIQ_A] !== 1 || na >= 200 || !vivant()) return;
      const d = ev.data;
      const achats = (Array.isArray(d.achats) ? d.achats : []).slice(0, 100).map(recPropre).filter(Boolean);
      const complements = (Array.isArray(d.complements) ? d.complements : []).slice(0, 200)
        .filter((c) => c && /^tx:\d{5,20}$/.test(String(c.cle || '')))
        .map((c) => ({ cle: String(c.cle), depasse: c.depasse === true || undefined, codeRetrait: /^[A-Za-z0-9]{4,12}$/.test(String(c.codeRetrait || '')) ? String(c.codeRetrait) : undefined }));
      const ecartes = {}; for (const k of ['vente', 'pas-un-achat', 'sans-montant', 'autre-devise', 'devise-inconnue']) { const v = d.ecartes && d.ecartes[k]; if (Number.isSafeInteger(v) && v > 0) ecartes[k] = Math.min(v, 9999); }
      if (!achats.length && !complements.length && !Object.keys(ecartes).length) return;
      na++;
      chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'achats', achats, complements, ecartes }, () => { try { void chrome.runtime.lastError; } catch (_) {} });
    } catch (_) {}
  });
  window.addEventListener('message', (ev) => {
    try {
      if (ev.source !== window || !ev.data || ev.data[ETIQ] !== 1 || n >= 60 || !vivant()) return;
      const d = ev.data;
      if (typeof d.ailleurs === 'string') {
        const h = d.ailleurs.toLowerCase();
        if (/^[a-z0-9.-]{3,80}$/.test(h)) { n++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'ailleurs', hote: h }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); }
        return;
      }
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
