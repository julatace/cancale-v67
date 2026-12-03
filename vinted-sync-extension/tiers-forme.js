// ══════════════════════════════════════════════════════════════════════════════
//  tiers-forme.js — 5.486 (1er déc.) — LA FORME DES PAGES D'UN AUTRE OUTIL VINTED (monde de la page)
//
//  Julien : « imagine qu'on a des comptes d'achat qu'on ne peut pas connecter à VRM ; s'ils sont connectés à un
//  autre outil Vinted (application web multi-comptes), l'extension pourrait aller sur cet outil et récupérer tous
//  les achats faits avec ces comptes, les numéros de suivi… ». La forme de ses réponses n'a JAMAIS été vue : on
//  n'invente rien. PHASE 1 = apprendre la forme, en passant, quand IL navigue sur l'outil.
//
//  Ce script n'est PAS dans le manifeste : le fond l'enregistre (`chrome.scripting.registerContentScripts`)
//  seulement quand il a allumé « Achats d'un autre outil » dans les Paramètres du panneau ET que Chrome a accordé
//  l'hôte (droit FACULTATIF, `optional_host_permissions`). Éteint ⇒ désenregistré, droit rendu.
//
//  Ce qu'il fait — et rien d'autre :
//    · il regarde les réponses JSON que la PAGE de l'outil demande elle-même (fetch, XMLHttpRequest), à SON
//      domaine ou à un sous-domaine du même domaine (son API) — jamais une requête de notre part ;
//    · il en tire la FORME : chemins des clés, types (« texte-chiffres », « texte-date »… — une SORTE, jamais la
//      valeur), longueur des listes ; une clé faite de chiffres, d'un « @ », ou une table de plus de 40 clés
//      devient « # » (un pseudo ou un identifiant ne passe pas par un nom de clé) ;
//    · l'adresse est réduite : segments en minuscules seulement (« :x » sinon, et toujours après users/profile…),
//      noms des paramètres sans leur valeur ;
//    · il poste ce relevé à tiers-relais.js (monde isolé), qui le revérifie et le passe au fond.
//  Jamais : un cookie, un jeton, un en-tête, un corps de requête (seul `operationName` d'un GraphQL, s'il est un
//  nom), une valeur de réponse, un clic, une écriture sur l'outil. La réponse rendue à la page est l'originale.
//  Preuve : scripts/audit-achats-outil-tiers.cjs.
// ══════════════════════════════════════════════════════════════════════════════
(() => {
  'use strict';
  if (window.__vrmTiersForme) return;
  try { Object.defineProperty(window, '__vrmTiersForme', { value: true }); } catch (_) { return; }
  const ETIQ = '__vrmTiersForme1';
  const MAX_ENVOIS = 60;          // par page chargée
  const MAX_FORME = 120;          // lignes de forme par réponse
  const MAX_OCTETS = 3e6;         // une réponse plus grosse n'est pas lue
  let envois = 0;
  const vus = new Set();
  const HOTE = String(location.hostname || '').toLowerCase();
  // Le domaine de l'outil (les deux derniers morceaux) : son API peut être un sous-domaine (api.<domaine>).
  const DOMAINE = HOTE.split('.').slice(-2).join('.');
  const memeOutil = (h) => { h = String(h || '').toLowerCase(); return !!DOMAINE && (h === DOMAINE || h.endsWith('.' + DOMAINE)); };

  // Un nom de clé n'est gardé que s'il ressemble à un NOM DE CHAMP : lettres, « _ », « $ », « - », sans chiffre (un
  // pseudo porte souvent des chiffres ; un identifiant en est fait).
  const nomCle = (k) => { const t = String(k); return /^[A-Za-z_$][A-Za-z_$-]{0,39}$/.test(t) ? t : '#'; };
  // Les rôles qu'un objet peut porter côte à côte (vendeur, acheteur…) : des noms de champ, pas une table de pseudos.
  const ROLES = /^(?:seller|buyer|sender|receiver|recipient|from|to|origin|destination|user|owner|item|order|shipment|price|total|fees?|vendeur|acheteur|expediteur|destinataire|current|previous|next|data|meta|links|pagination)$/i;
  const signature = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().join(',') : null);
  // La SORTE d'une feuille — jamais sa valeur.
  function sorte(x) {
    if (x === null) return 'null';
    const t = typeof x;
    if (t === 'string') {
      if (x === '') return 'texte-vide';
      if (/^\d{1,30}$/.test(x)) return 'texte-chiffres';
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)) return 'texte-uuid';
      if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(x)) return 'texte-date';
      if (/^https?:\/\//i.test(x)) return 'texte-adresse';
      if (/^-?\d+(?:[.,]\d+)?$/.test(x)) return 'texte-nombre';
      if (/^[A-Z]{3}$/.test(x)) return 'texte-code3';
      return 'texte';
    }
    if (t === 'number') return Number.isInteger(x) ? 'entier' : 'nombre';
    if (t === 'boolean') return 'booleen';
    return 'autre';
  }
  function forme(v) {
    const out = [];
    const walk = (x, pre, prof) => {
      if (out.length >= MAX_FORME) return;
      const ici = pre || '(racine)';
      if (Array.isArray(x)) {
        out.push(`${ici}:liste[${Math.min(x.length, 9999)}]`);
        const o = x.find((e) => e != null);
        if (o !== undefined && prof < 7) walk(o, `${pre}[]`, prof + 1);
        return;
      }
      if (x && typeof x === 'object') {
        const ks = Object.keys(x);
        const noms = ks.map(nomCle);
        // Une TABLE (clés = identifiants ou pseudos) : on n'en garde que la forme d'une entrée, sous « # ».
        // … ou des valeurs toutes des objets de MÊME forme, sous des clés qui ne sont pas des rôles connus.
        const sigs = ks.length >= 2 ? ks.map((k) => signature(x[k])) : [];
        const homogene = sigs.length >= 2 && sigs[0] !== null && sigs.every((g) => g === sigs[0]) && !ks.every((k) => ROLES.test(k));
        if (ks.length > 40 || homogene || (ks.length && noms.every((n) => n === '#'))) {
          out.push(`${ici}:table[${Math.min(ks.length, 9999)}]`);
          if (prof < 7) walk(x[ks[0]], pre ? `${pre}.#` : '#', prof + 1);
          return;
        }
        out.push(`${ici}:objet`);
        if (prof < 7) ks.forEach((k, i) => walk(x[k], pre ? `${pre}.${noms[i]}` : noms[i], prof + 1));
        return;
      }
      out.push(`${ici}:${sorte(x)}`);
    };
    try { walk(v, '', 0); } catch (_) {}
    return [...new Set(out)].slice(0, MAX_FORME);
  }
  const APRES_NOM = /^(?:users?|members?|profiles?|profile|sellers?|buyers?|accounts?|comptes?|u|by|username|pseudo|login)$/;
  function chemin(url) {
    try {
      const u = new URL(String(url), location.href);
      if (!memeOutil(u.hostname)) return null;
      const segs = u.pathname.split('/').filter(Boolean).slice(0, 12);
      let apres = false;
      const p = segs.map((s) => {
        const garde = !apres && (/^[a-z][a-z_-]{0,29}$/.test(s) || /^v\d{1,2}$/.test(s)) ? s : ':x';
        apres = APRES_NOM.test(s);
        return garde;
      });
      const q = [...new Set([...u.searchParams.keys()].filter((k) => /^[A-Za-z_][\w.-]{0,29}$/.test(k)))].slice(0, 12).sort();
      return { hote: u.hostname.toLowerCase().slice(0, 80), chemin: '/' + p.join('/') + (q.length ? '?' + q.join('&') : '') };
    } catch (_) { return null; }
  }
  function operation(corps) {
    try {
      if (typeof corps !== 'string' || corps.length > 2e5 || corps[0] !== '{') return '';
      const op = JSON.parse(corps).operationName;
      return typeof op === 'string' && /^[A-Za-z_]\w{0,59}$/.test(op) ? op : '';
    } catch (_) { return ''; }
  }
  function relever(url, methode, statut, texteOuObjet, op) {
    try {
      if (envois >= MAX_ENVOIS) return;
      const c = chemin(url);
      if (!c) return;
      let d = texteOuObjet;
      if (typeof d === 'string') {
        if (d.length > MAX_OCTETS) return;
        const t = d.trim();
        if (!(t[0] === '{' || t[0] === '[')) return;
        d = JSON.parse(t);
      }
      if (!d || typeof d !== 'object') return;
      const f = forme(d);
      const m = String(methode || 'GET').toUpperCase().slice(0, 8);
      const sig = `${m} ${c.hote}${c.chemin} ${op} ${f.join('|')}`;
      if (vus.has(sig)) return;
      vus.add(sig); envois++;
      window.postMessage({ [ETIQ]: 1, hote: c.hote, chemin: c.chemin, methode: m, statut: Number(statut) || 0, op, forme: f }, location.origin);
    } catch (_) { /* une forme ratée ne touche jamais la page */ }
  }

  // fetch : la réponse rendue à la page est l'ORIGINALE ; on lit un clone, après coup.
  try {
    const f0 = window.fetch;
    if (typeof f0 === 'function') {
      window.fetch = function (entree, init) {
        const p = f0.apply(this, arguments);
        try {
          const url = entree && typeof entree === 'object' && 'url' in entree ? entree.url : entree;
          const methode = (init && init.method) || (entree && typeof entree === 'object' && entree.method) || 'GET';
          const op = operation(init && init.body);
          p.then((r) => {
            try {
              if (!r || !r.ok) return;
              const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
              if (ct && !/json/i.test(ct)) return;
              r.clone().text().then((t) => relever(url, methode, r.status, t, op), () => {});
            } catch (_) {}
          }, () => {});
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}
  // XMLHttpRequest : un écouteur « load » en plus, rien d'autre.
  try {
    const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
    if (X) {
      const open0 = X.open, send0 = X.send;
      X.open = function (methode, url) { try { this.__vrmTiers = { methode, url }; } catch (_) {} return open0.apply(this, arguments); };
      X.send = function (corps) {
        try {
          const i = this.__vrmTiers;
          if (i) {
            const op = operation(corps);
            this.addEventListener('load', () => {
              try {
                if (this.status < 200 || this.status >= 300) return;
                const rt = this.responseType;
                if (rt === 'json') relever(i.url, i.methode, this.status, this.response, op);
                else if (rt === '' || rt === 'text') relever(i.url, i.methode, this.status, this.responseText, op);
              } catch (_) {}
            });
          }
        } catch (_) {}
        return send0.apply(this, arguments);
      };
    }
  } catch (_) {}
})();
