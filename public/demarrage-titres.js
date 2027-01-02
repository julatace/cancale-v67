// public/demarrage-titres.js — FABRIQUÉ par scripts/audit-demarrage-titres.cjs --ecrire : NE PAS MODIFIER À LA MAIN.
// (17 déc., Julien : « Pourquoi tu mets pas les choses qui sont là d'office ? ») La forme d'attente (index.html `.vrm-boot-sq`)
// reçoit, avant le premier dessin, le VRAI titre de l'écran du lien, ses ronds et la barre d'onglets du téléphone (quand elle
// est sûre). Les textes viennent des dictionnaires de l'app (mêmes clés que la tête et la barre). Rien n'est lu de la session.
(function () {
  var TEXTES = {"fr":{"a3.o.confirmer":"À valider","a3.o.finalisee":"Vente finalisée","a3.o.retirer":"À retirer","a3.o.route":"En livraison","ea.nouveau":"Créer une nouvelle annonce","egalite.etat.enligne":"En ligne","esp.o.commandes":"Commandes","fsc.toutesCourt":"Tous","menu.favorisCourt":"Favoris","nav.achats":"Achats","nav.annonces":"Annonces","nav.compta":"Argent","nav.emails":"E-mails","nav.garage":"Stock","nav.journee.court":"Aujourd’hui","nav.messages":"Messages","nav.ventes":"Ventes","onglets.site.ebay":"eBay","onglets.site.vinted":"Vinted","v2.creerAnnonce":"Créer une nouvelle annonce","v2.dv.titre":"Dernières ventes","v4.imprimer":"Imprimer les bordereaux","v4.vendu.semaine":"Vendu cette semaine","v4a.brouillons":"Brouillons","v4a.chercher":"N°, modèle, taille","v4a.toutes":"Toutes","v4a.tri.recent":"Plus récentes","va.regrouperCourt":"Regrouper","verre2.msg.aRepondre":"À répondre","verre2.msg.nonLues":"Non lues","verre2.msg.toutes":"Toutes","vq.annulees":"Annulées","vq.expedier":"À expédier","vq.retours":"Retours et litiges","vq.terminees":"Terminées","vq.toutes":"Toutes","vv.seg.label":"Ventes : à envoyer, en route ou toutes","vv.seg.route":"En route"},"en":{"a3.o.confirmer":"To validate","a3.o.finalisee":"Sale completed","a3.o.retirer":"To collect","a3.o.route":"On the way","ea.nouveau":"Create a new listing","egalite.etat.enligne":"Live","esp.o.commandes":"Orders","fsc.toutesCourt":"All","menu.favorisCourt":"Favorites","nav.achats":"Purchases","nav.annonces":"Listings","nav.compta":"Money","nav.emails":"Emails","nav.garage":"Stock","nav.journee.court":"Today","nav.messages":"Messages","nav.ventes":"Sales","onglets.site.ebay":"eBay","onglets.site.vinted":"Vinted","v2.creerAnnonce":"Create a new listing","v2.dv.titre":"Latest sales","v4.imprimer":"Print labels","v4.vendu.semaine":"Sold this week","v4a.brouillons":"Drafts","v4a.chercher":"No., model, size","v4a.toutes":"All","v4a.tri.recent":"Most recent","va.regrouperCourt":"Group","verre2.msg.aRepondre":"To answer","verre2.msg.nonLues":"Unread","verre2.msg.toutes":"All","vq.annulees":"Cancelled","vq.expedier":"To ship","vq.retours":"Returns and disputes","vq.terminees":"Completed","vq.toutes":"All","vv.seg.label":"Sales: to send, on the way or all","vv.seg.route":"On the way"},"es":{"a3.o.confirmer":"Por validar","a3.o.finalisee":"Venta finalizada","a3.o.retirer":"Por recoger","a3.o.route":"En camino","ea.nouveau":"Crear un nuevo anuncio","egalite.etat.enligne":"En línea","esp.o.commandes":"Pedidos","fsc.toutesCourt":"Todos","menu.favorisCourt":"Favoritos","nav.achats":"Compras","nav.annonces":"Anuncios","nav.compta":"Dinero","nav.emails":"E-mails","nav.garage":"Stock","nav.journee.court":"Hoy","nav.messages":"Mensajes","nav.ventes":"Ventas","onglets.site.ebay":"eBay","onglets.site.vinted":"Vinted","v2.creerAnnonce":"Crear un nuevo anuncio","v2.dv.titre":"Últimas ventas","v4.imprimer":"Imprimir etiquetas","v4.vendu.semaine":"Vendido esta semana","v4a.brouillons":"Borradores","v4a.chercher":"N.º, modelo, talla","v4a.toutes":"Todas","v4a.tri.recent":"Más recientes","va.regrouperCourt":"Agrupar","verre2.msg.aRepondre":"Por responder","verre2.msg.nonLues":"Sin leer","verre2.msg.toutes":"Todas","vq.annulees":"Canceladas","vq.expedier":"Por enviar","vq.retours":"Devoluciones y disputas","vq.terminees":"Terminadas","vq.toutes":"Todas","vv.seg.label":"Ventas: por enviar, en camino o todas","vv.seg.route":"En camino"},"it":{"a3.o.confirmer":"Da convalidare","a3.o.finalisee":"Vendita conclusa","a3.o.retirer":"Da ritirare","a3.o.route":"In arrivo","ea.nouveau":"Crea un nuovo annuncio","egalite.etat.enligne":"Online","esp.o.commandes":"Ordini","fsc.toutesCourt":"Tutti","menu.favorisCourt":"Preferiti","nav.achats":"Acquisti","nav.annonces":"Annunci","nav.compta":"Soldi","nav.emails":"E-mail","nav.garage":"Magazzino","nav.journee.court":"Oggi","nav.messages":"Messaggi","nav.ventes":"Vendite","onglets.site.ebay":"eBay","onglets.site.vinted":"Vinted","v2.creerAnnonce":"Crea un nuovo annuncio","v2.dv.titre":"Ultime vendite","v4.imprimer":"Stampa le etichette","v4.vendu.semaine":"Venduto questa settimana","v4a.brouillons":"Bozze","v4a.chercher":"N°, modello, taglia","v4a.toutes":"Tutti","v4a.tri.recent":"Più recenti","va.regrouperCourt":"Raggruppa","verre2.msg.aRepondre":"Da rispondere","verre2.msg.nonLues":"Non lette","verre2.msg.toutes":"Tutte","vq.annulees":"Annullate","vq.expedier":"Da spedire","vq.retours":"Resi e controversie","vq.terminees":"Concluse","vq.toutes":"Tutte","vv.seg.label":"Vendite: da spedire, in viaggio o tutte","vv.seg.route":"In viaggio"},"de":{"a3.o.confirmer":"Zu bestätigen","a3.o.finalisee":"Verkauf abgeschlossen","a3.o.retirer":"Abholen","a3.o.route":"Unterwegs","ea.nouveau":"Neue Anzeige erstellen","egalite.etat.enligne":"Online","esp.o.commandes":"Bestellungen","fsc.toutesCourt":"Alle","menu.favorisCourt":"Favoriten","nav.achats":"Einkäufe","nav.annonces":"Anzeigen","nav.compta":"Finanzen","nav.emails":"E-Mails","nav.garage":"Lager","nav.journee.court":"Heute","nav.messages":"Nachrichten","nav.ventes":"Verkäufe","onglets.site.ebay":"eBay","onglets.site.vinted":"Vinted","v2.creerAnnonce":"Neue Anzeige erstellen","v2.dv.titre":"Letzte Verkäufe","v4.imprimer":"Etiketten drucken","v4.vendu.semaine":"Diese Woche verkauft","v4a.brouillons":"Entwürfe","v4a.chercher":"Nr., Modell, Größe","v4a.toutes":"Alle","v4a.tri.recent":"Neueste","va.regrouperCourt":"Gruppieren","verre2.msg.aRepondre":"Zu beantworten","verre2.msg.nonLues":"Ungelesen","verre2.msg.toutes":"Alle","vq.annulees":"Storniert","vq.expedier":"Zu versenden","vq.retours":"Rücksendungen und Streitfälle","vq.terminees":"Abgeschlossen","vq.toutes":"Alle","vv.seg.label":"Verkäufe: zu versenden, unterwegs oder alle","vv.seg.route":"Unterwegs"}};
  var ECRANS = {"journee":{"k":"nav.journee.court","a":1,"s":1,"b":["scan","grille"],"o":1},"ventes":{"k":"nav.ventes","a":1,"b":["loupe","plus","grille"],"e":["loupe","plus"],"o":1},"achats":{"k":"nav.achats","a":1,"b":["scan","plus","grille"],"e":["scan","plus"],"o":1},"annonces":{"k":"nav.annonces","a":1,"b":["ordi","plus","grille"],"e":["ordi","plus"],"o":1},"compta":{"k":"nav.compta","a":1,"b":["plus","grille"],"u":1,"o":1},"messages":{"k":"nav.messages","d":70,"b":["loupe","points"],"e":["loupe","points"],"o":1},"favoris":{"k":"menu.favorisCourt","d":70,"b":["points"],"e":["points"],"o":1},"emails":{"k":"nav.emails","d":70,"b":["points"],"u":1,"o":null},"garage":{"k":"nav.garage","b":["loupe","plus"],"u":1,"o":1}};
  var TRACES = {"retour":"<path d=\"M15 5l-7 7 7 7\"/>","loupe":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-4-4\"/>","points":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>","scan":"<path d=\"M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M12 9v6M16 9v6\"/>","message":"<path d=\"M4 5h16v11H9l-5 4z\"/>","entonnoir":"<path d=\"M4 5h16l-6 8v6l-4-2v-4z\"/>","filtre":"<path d=\"M4 7h16M7 12h10M10 17h4\"/>","ordi":"<path d=\"M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16\"/>","croix":"<path d=\"M12 5v14M5 12h14\"/>","vueLignes":"<path d=\"M4 6h16M4 12h16M4 18h16\"/>","vueGrille":"<path d=\"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z\"/>","tri":"<path d=\"M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5\"/>","chevron":"<path d=\"M6 9l6 6 6-6\"/>","imprimante":"<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/>","photo":"<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>","imprimer":"<path d=\"M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z\"/>","alerte":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>","suite":"<path d=\"m9 18 6-6-6-6\"/>","vinted":"M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.99 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.63 0 19.317 0z","grille":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"/>"};
  var ORDI = "(min-width: 1024px), (min-width: 768px) and (hover: hover) and (pointer: fine), (min-width: 744px) and (min-height: 600px) and (hover: none), (min-width: 744px) and (min-height: 600px) and (pointer: coarse), (min-width: 744px) and (min-height: 600px) and (pointer: none)";
  var ls = null; try { ls = window.localStorage; } catch (e) { ls = null; }
  var lire = function (k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  var ok = { fr: 1, en: 1, es: 1, it: 1, de: 1 };
  var L = (function () {
    var v = lire('vrm_langue'); if (v != null) { try { v = JSON.parse(v); } catch (e) {} if (ok[v] === 1) return v; }
    try { var d = JSON.parse(lire('vrm_langue_detectee') || 'null'); if (d && ok[d.l] === 1) return d.l; } catch (e) {}
    try { var n = [].concat(navigator.languages || [], navigator.language || []); for (var i = 0; i < n.length; i++) { var x = String(n[i] || '').toLowerCase().split(/[-_]/)[0]; if (ok[x] === 1) return x; } } catch (e) {}
    return 'fr';
  })();
  var D = TEXTES[L] || TEXTES.fr;
  // La forme des écrans d'un site : posée ci-dessous avant l'app, puis lue par le squelette de l'app (src/Squelette.jsx).
  var forme = (function () {
  var ech = function (x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var T = function (k) { return ech(D[k] || TEXTES.fr[k] || ''); };
  var js = function (k) { try { var o = JSON.parse(lire(k) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var px = function (o) { var s = ''; for (var k in o) s += k + ':' + o[k] + (typeof o[k] === 'number' ? 'px' : '') + ';'; return s; };
  var bloc = function (cl, repere, o, dedans) { return '<div class="' + cl + '"' + (repere ? ' data-sq-repere="' + repere + '"' : '') + ' style="' + px(o) + '">' + (dedans || '') + '</div>'; };
  var os = function (repere, x, y, w, h, r) { return '<i' + (repere ? ' data-sq-repere="' + repere + '"' : '') + ' style="' + px({ left: x, top: y, width: w, height: h, 'border-radius': r }) + '"></i>'; };
  var pilule = function (repere, nom, ch, on, avant, apres) { return '<span class="fe-p' + (on ? ' fe-on' : '') + '" data-sq-repere="' + repere + '">' + (avant || '') + '<em>' + nom + '</em>' + (ch ? '<b style="width:' + (typeof ch === 'string' ? ch : ch + 'ch') + '"></b>' : '') + (apres || '') + '</span>'; };
  var nb = function (v, d, min) { v = Number(v); return v > 0 && v < 8 ? Math.max(min || 1, v) : d; };
  var plusieurs = function () { var c = js('vrm_comptes_lies'); return !(c.uids && c.uids.length !== undefined) || c.uids.length > 1; };
  var puceSites = plusieurs(); plusieurs = function () { return puceSites; }; try { window.__vrmPuceSites = puceSites; } catch (e) {}
  var vue = function (tab) { var v = js('vrm_formes_vues')[tab]; return v && typeof v === 'object' ? v : {}; };
  /* une rangée ajoutée commence au-dessus de la barre du bas (64 de titre, 88 de barre) : dessous elle ne se voit pas, et un en-tête de groupe la déplace */ var bas = Math.max(480, (window.innerHeight || 844) - 152);
  var liste = function (V, def, rangee) {
    var l = [], q = V.r && V.r.length ? V.r : def, i;
    for (i = 0; i < q.length && i < 9; i++) { var y = Number(q[i][0]), h = Number(q[i][1]); if (!(y >= 0 && y < 1200 && h > 20 && h < 600)) return ''; l.push([y, h]); }
    var d = l[l.length - 1], pas = l.length > 1 ? d[0] - l[l.length - 2][0] : d[1] + 8;
    while (pas > 20 && l.length < 9 && l[l.length - 1][0] + pas < bas) l.push([l[l.length - 1][0] + pas, d[1]]);
    var s = ''; for (i = 0; i < l.length; i++) s += rangee(l[i][0], l[i][1], i); return s;
  };
  var labs = function (V, def) { var l = V.l && V.l.length !== undefined ? V.l : def, s = ''; for (var i = 0; i < l.length && i < 4; i++) { var y = Number(l[i]); if (y >= 0 && y < 900) s += os('lab', 16, y + 3, i % 2 ? 110 : 120, 12, 6); } return s; };
  var F = {};
  F.annonces = function (site) {
    var C = js('vrm_annonces_pilules_ch'), V = vue('annonces'), s = '';
    s += bloc('fe-ch', 'recherche', { top: 8, left: 16, right: 68, height: 44 }, svg('loupe', 17, 1.6) + '<em>' + T('v4a.chercher') + '</em>');
    s += bloc('fe-rd', 'rfiltre', { top: 8, right: 16 }, svg('filtre', 18, 1.8));
    s += bloc('fe-plein fe-15', 'creer', { top: 60, left: 16, right: 16, height: 44 }, svg('croix', 18, 1.7) + '<em>' + T('ea.nouveau') + '</em>');
    var quatre = function (n) { n = Math.max(4, n); return 'calc(' + n + 'ch + .2em)'; };
    var puce = plusieurs() && !site ? pilule('spuce', T('fsc.toutesCourt'), 0, 0, '', svg('chevron', 12, 2.4)) : '';
    s += '<div class="fe-l fe-seg' + (puce ? '' : ' fe-toute') + '" data-sq-onglets="" style="top:112px">' + puce + pilule('segment', T('egalite.etat.enligne'), quatre(nb(C.enligne, 3, 2)), 1) + pilule('segment', T('v4a.brouillons'), nb(C.apublier, 2, 2)) + pilule('segment', T('v4a.toutes'), quatre(nb(C.toutes, 3, 2))) + '</div>';
    s += bloc('fe-c', 'ens', { top: 164, height: 88 });
    for (var q = 0; q < 6; q++) { var ex = 27 + 101 * (q % 3), ey = 174 + 44 * (q > 2 ? 1 : 0); s += os('ensos', ex, ey, 48, 11, 4) + os('ensos', ex, ey + 18, 38, 8, 4); }
    s += bloc('fe-rg', 'ranger', { top: 256, left: 16, height: 44 }, '<span><em>' + T('va.regrouperCourt') + '</em>' + svg('chevron', 12, 2.4) + '</span>');
    s += bloc('fe-tri', 'tri', { top: 256, right: 50, padding: '0 4px' }, svg('tri', 16, 1.8) + '<em>' + T('v4a.tri.recent') + '</em>');
    s += bloc('fe-tri', 'bascule', { top: 256, right: 6, width: 44, 'justify-content': 'center', color: 'var(--n-encre, currentColor)' }, svg(lire('vrm_annonces_vue_tel') === 'grille' ? 'vueLignes' : 'vueGrille', 20, 1.7));
    if (lire('vrm_annonces_vue_tel') === 'grille') { for (var g = 0; g < 9; g++) s += bloc('fe-c', '', { top: 304 + 166 * Math.floor(g / 3), left: 16 + 122 * (g % 3), right: 'auto', width: 114, height: 114 }); return s; }
    var def = []; for (var k = 0; k < 7; k++) def.push([302 + 76 * k, 68]);
    return s + liste(V.r && V.r.length && V.r[0][0] === 302 ? V : {}, def, function (y0, h) { return bloc('fe-c', 'rangee', { top: y0, height: h }) + os('vignette', 17, y0 + 1, 68, h - 2, '9px 0 0 9px') + os('rtitre', 97, y0 + 15, 140, 12, 4) + os('rsous', 97, y0 + 36, 40, 22, 5) + os('', 145, y0 + 42, 52, 10, 4) + '<i style="' + px({ right: 31, top: y0 + 28, width: 56, height: 12, 'border-radius': 4 }) + '"></i>'; });
  };
  F.ventes = function () {
    var C = js('vrm_stc_chiffres')[D['vv.seg.label'] || TEXTES.fr['vv.seg.label']] || {}, s = '', c = document.documentElement.getAttribute('data-vrm-boot-colis') || lire('vrm_ventes_case');
    if (c === 'litiges') c = 'retours';
    if (!/^(envoyes|toutes|terminees|annulees|retours)$/.test(c || '')) c = '';
    var on = c;
    var V = vue(c ? 'ventes:' + c : 'ventes');
    var P = [['', 'vq.expedier', C.envoyer], ['envoyes', 'vv.seg.route', C.envoyes], ['terminees', 'vq.terminees', C.terminees], ['retours', 'vq.retours', C.retours], ['annulees', 'vq.annulees', C.annulees]];
    s += '<div class="fe-l fe-stc' + (/^(retours|annulees)$/.test(c) || (c === 'terminees' && plusieurs()) ? ' fe-fin' : '') + '" data-sq-onglets="" data-sq-repere="statuts" style="top:8px">' + (plusieurs() ? pilule('spuce', T('fsc.toutesCourt'), 0, 0, '', svg('chevron', 10, 2.4)) : '');
    for (var i = 0; i < P.length; i++) s += pilule('spuce', T(P[i][1]), nb(P[i][2], 3), P[i][0] === on ? 1 : 0) + (P[i][0] === on ? '<span class="fe-apres">' : '');
    s += (c === 'toutes' ? '' : '</span>') + '</div>' + bloc('fe-t', 'filtre', { top: 65, left: 16 }, '<em>' + T('vq.toutes') + '</em>');
    var haut0 = c === 'toutes' ? 154 : c === 'terminees' ? 174 : c === 'envoyes' ? 150 : 96;
    if (c === 'terminees') { s += bloc('fe-c fe-tete', '', { top: 96, height: 68 }); for (var t0 = 0; t0 < 4; t0++) s += '<i class="fe-tete" style="' + px({ left: 27 + 88 * t0, top: 108, width: 44, height: 10, 'border-radius': 4 }) + '"></i><i class="fe-tete" style="' + px({ left: 27 + 88 * t0, top: 125, width: 56, height: 14, 'border-radius': 4 }) + '"></i>'; }
    if (c === 'envoyes') s += bloc('fe-c', '', { top: 96, right: 'auto', width: 104, height: 44 }) + '<i style="' + px({ right: 16, top: 103, width: 56, height: 14, 'border-radius': 4 }) + '"></i><i style="' + px({ right: 16, top: 123, width: 60, height: 10, 'border-radius': 4 }) + '"></i>';
    var def = [[233, 115], [356, 115], [479, 115]];
    if (c) { def = []; for (var k = 0; k < 7; k++) def.push([haut0 + 92 * k, 84]); }
    else s += bloc('fe-plein', 'plein', { top: 96, left: 16, right: 16 }, svg('imprimer', 19, 1.7) + '<em>' + T('v4.imprimer') + '</em>');
    if (V.r && V.r.length && !(Number(V.r[0][0]) >= (c ? haut0 - 8 : 150))) V = {};
    return s + labs(V, c ? [] : [164, 204]) + liste(V, def, function (y0, h) { return bloc('fe-c', 'rangee', { top: y0, height: h }) + os('vignette', 17, y0 + 1, 84, h - 2, '9px 0 0 9px') + os('rtitre', 113, y0 + 17, 150, 12, 4) + (h > 100 ? os('', 113, y0 + 38, 120, 18, 5) + os('', 113, y0 + h - 34, 100, 14, 4) : os('', 113, y0 + h - 40, 150, 18, 5)); });
  };
  F.achats = function () {
    var route = lire('vrm_achats_onglet_vu') === 'route', V = vue(route ? 'achats:route' : 'achats:retirer'), s = '', N = [['a3.o.route', route], ['a3.o.retirer', !route], ['a3.o.confirmer'], ['a3.o.finalisee']];   // (1er janv.) l'ordre de src/achats/ongletsAchats.js : plus de « Tous » depuis le 30 déc.
    if (!(Number(V.o) >= 0) && !route) V = vue('achats');
    var h0 = 80, carte = V.c === undefined ? Number(V.o) > 132 && Number(V.o) < 500 : V.c === 1;
    s += bloc('fe-c', 'abande', { top: 8, height: 62 });
    if (carte) s += bloc('fe-c', 'acarte', { top: 142, height: 180 });
    s += '<div class="fe-l fe-ac" data-sq-onglets="" style="top:' + h0 + 'px">'; for (var i = 0; i < N.length; i++) s += '<span class="fe-p' + (N[i][1] ? ' fe-on' : '') + '" data-sq-repere="acase"><em>' + T(N[i][0]) + '</em><b></b></span>'; s += '</div>';
    s += bloc('fe-rd fe-haut', 'afiltre', { top: h0, right: 16 }, svg('entonnoir', 18, 1.5));
    for (var y = carte ? 338 : 148; y < 700; y += 350) s += os('', 16, y, 36, 36, 8) + os('', 64, y + 4, 165, 16, 5) + os('', 64, y + 24, 60, 14, 5) + bloc('fe-c', 'rangee', { top: y + 78, height: 240 }) + '<div class="fe-ap" style="top:' + (y + 79) + 'px"><i></i><i></i><i></i></div>' + os('', 27, y + 266, 110, 16, 5);
    return s;
  };
  var alertes = bloc('fe-c fe-al', 'alertes', { top: 4, left: 16, right: 16, height: 44 }, svg('alerte', 22, 1.5) + '<i></i>' + svg('suite', 16, 1.5));
  F.messages = function () {
    var V = vue('messages'), C = js('vrm_msg_pilules_ch'), s = alertes;
    s += '<div class="fe-l fe-vues" style="top:74px">' + pilule('vues', T('verre2.msg.toutes'), 0, 1) + pilule('vues', T('verre2.msg.aRepondre'), Math.max(3, nb(C.arepondre, 0))) + pilule('vues', T('verre2.msg.nonLues'), Math.max(3, nb(C.nonlues, 0))) + '</div>';
    s += os('', 16, 131, 22, 22, 5) + os('', 45, 136, 96, 11, 4);
    s += '<div class="fe-c fe-fond" style="top:161px;height:640px"></div>';
    return s + liste(V, [[161, 82], [243, 83], [326, 83], [409, 83], [492, 83], [575, 83]], function (y0, h) { var m = y0 + h / 2; return bloc('fe-nu', 'mrangee', { top: y0, height: h }) + os('', 29, m - 22, 44, 44, 8) + os('', 85, m - 19, 130, 12, 4) + os('', 85, m + 6, 190, 11, 4) + '<i style="' + px({ right: 29, top: m - 23, width: 46, height: 46, 'border-radius': 6 }) + '"></i>'; });
  };
  F.journee = function (retraits) {
    var d = retraits ? 84 : 0, g = T('v2.creerAnnonce'), s = retraits ? os('retraits', 22, 24, 346, 72, 22) : '', i;
    var mot = function (repere, y, k, o) { o.top = y + d; o.left = 22; return bloc('fe-m', repere, o, '<em>' + T(k) + '</em>'); };
    s += mot('lab', 23.5, 'v4.vendu.semaine', { font: 'var(--fe-m)', color: 'var(--fe-doux)', 'letter-spacing': '.065px' });
    s += os('gros', 22, 59 + d, 150, 52, 12) + os('sous', 22, 129 + d, 130, 14, 7) + os('graphe', 0, 149 + d, 390, 131, 0);
    s += bloc('fe-plein', 'plein', { top: 336 + d, left: 22, right: 22, height: 54, 'border-radius': 12, background: 'var(--bs-os)', color: 'var(--fe-gris)' }, svg('imprimante', 19, 1.5) + '<em>' + T('v4.imprimer') + '</em>');
    s += bloc('fe-jc', 'jcreer', { top: 424 + d, left: 38, right: 38, height: 50 }, svg('photo', 15, 1.5) + '<em>' + g + '</em>' + svg('suite', 16, 1.5));
    for (i = 0; i < 2; i++) s += os('case', 22 + 179 * i, 502 + d, 167, 97, 12);
    s += mot('lab', 632.5, 'v2.dv.titre', { font: 'var(--fe-d)', 'letter-spacing': '-.15px' });
    for (i = 0; i < 4; i++) s += os('photo', [22, 111, 199, 288][i], 659 + d, 81, 81, 14);
    return s + os('indseg', 22, 795 + d, 346, 38, 19);
  };
  F.compta = function () {
    var s = '', P = [[16, 56], [76, 66], [146, 125], [275, 79]], i;
    for (i = 0; i < P.length; i++) s += os(i ? '' : 'segment', P[i][0], 16, P[i][1], 36, 8);
    s += os('', 20, 86, 130, 20, 6);
    var y = 128;
    if (lire('vrm_argent_cote_vu') === '1') { s += '<div class="fe-l" style="top:' + (y - 2) + 'px"><span class="fe-p" style="flex:1 1 0"></span><span class="fe-p" style="flex:1 1 0"></span><span class="fe-p" style="flex:1 1 0"></span></div>'; y += 56; }
    var carre = function (g, t, h) { return bloc('fe-c', 'carre', g ? { top: t, left: 'auto', right: 16, width: 'calc(50% - 21px)', height: h } : { top: t, right: 'auto', width: 'calc(50% - 21px)', height: h }) + '<i style="' + px({ top: t + 15, height: 12, width: 56, 'border-radius': 4 }) + (g ? 'left:calc(50% + 19px)' : 'left:31px') + '"></i>'; };
    s += carre(0, y, 125) + carre(1, y, 125) + carre(0, y + 135, 104) + carre(1, y + 135, 104);
    y += 255;
    s += bloc('fe-c', 'graphe', { top: y, height: 324 }) + os('', 33, y + 17, 150, 14, 5);
    return s;
  };
  F.emails = function () {
    var s = os('', 16, 4, 107, 44, 8) + os('', 131, 4, 99, 44, 8) + os('', 238, 4, 91, 44, 8) + os('', 16, 68, 130, 14, 5) + bloc('fe-c', '', { top: 96, height: 620 });
    for (var y = 96; y < 660; y += 133) s += (y > 96 ? '<div class="fe-nu" style="top:' + y + 'px;height:132px"></div>' : '') + os('', 31, y + 24, 30, 30, 8) + os('', 75, y + 22, 230, 13, 5) + os('', 75, y + 46, 130, 11, 5) + os('', 89, y + 77, 78, 44, 8);
    return s;
  };
  F.favoris = function () {
    var haut = lire('vrm_alertes_vue') === '1', y = haut ? 58 : 4, cx = lire('vrm_favoris_choix'), deux = cx ? cx === '1' : plusieurs(), s = haut ? alertes : '';
    s += bloc('fe-c', 'fetat', { top: y, height: 48 }) + os('', 31, y + 20, 8, 8, 4) + os('', 49, y + 18, 190, 12, 4) + os('', 40, y + 64, 210, 11, 4);
    y += 96; if (Number(lire('vrm_favoris_offres_n')) > 0) { s += os('', 16, y - 2, 70, 12, 4) + bloc('fe-c', '', { top: y + 24, height: 152 }); y += 200; }
    s += bloc('fe-ch', 'fcherche', { top: y, left: 16, right: deux ? 207 : 16, height: 44 }, svg('loupe', 17, 1.6)) + (deux ? bloc('fe-c', '', { top: y, left: 191, right: 16, height: 44 }) : '');
    for (var f = 0; f < 5; f++) s += '<i style="' + px({ left: 'calc(16px + ' + f + ' * (100% - 26px) / 5)', top: y + 52, width: 'calc((100% - 56px) / 5)', height: 48, 'border-radius': 8 }) + '"></i>';
    s += os('', 16, y + 120, 80, 12, 4) + bloc('fe-c', '', { top: y + 148, height: 360 });
    for (var g = 0; g < 5; g++) { var gy = y + 148 + 72 * g; s += os('', 31, gy + 8, 56, 56, 8) + os('', 99, gy + 20, 120, 12, 4) + os('', 99, gy + 42, 190, 10, 4); }
    return s;
  };
  return function (tab, site) { try { return Object.prototype.hasOwnProperty.call(F, tab) ? '<div class="fe"' + (tab === 'journee' ? ' style="height:850px"' : '') + '>' + F[tab](site || '') + '</div>' : ''; } catch (e) { return ''; } };
  })();
  try { window.__vrmFormeEcran = forme; } catch (e) {}
  var poser = function () {
  var h = document.documentElement;
  if (!h.hasAttribute('data-vrm-boot-forme')) return;
  var sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
  if (!sq) return;
  var q; try { q = new URLSearchParams(location.search || ''); } catch (e) { return; }
  var tab = h.getAttribute('data-vrm-boot-ecran') || q.get('tab') || 'journee';
  var E = ECRANS[tab]; if (!E) return;
  var mm = function (m) { try { return !!(window.matchMedia && window.matchMedia(m).matches); } catch (e) { return false; } };
  var svg = function (nom, t, trait) { return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + trait + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRACES[nom] + '</svg>'; };
  var tete = document.createElement('div');
  tete.className = 'bs-entete';
  var titre = document.createElement('span');
  titre.className = 'bs-t';
  var surEbay = tab === 'ventes' && /^ebay($|\.(ventes|tableau|clients|argent|chiffres|agent)$)/.test(h.getAttribute('data-vrm-boot-sub') || '');
  var cleTitre = surEbay ? 'esp.o.commandes' : E.k;
  titre.textContent = D[cleTitre] || TEXTES.fr[cleTitre];
  if (mm('(max-width: 759px)')) {
    var esp = null;
    if (E.e) {
      esp = '?';
      try {
        var sub = h.getAttribute('data-vrm-boot-sub') || '', s0 = sub.split('.')[0];
        var site0 = /^(vinted|ebay|leboncoin|vestiaire)$/.test(s0) ? s0 : (s0 === 'toutes' && (tab === 'ventes' || tab === 'messages')) || tab === 'ventes' || tab === 'messages' ? 'toutes' : 'vinted';
        var tv = JSON.parse(lire('vrm_tetes_vues') || 'null'), v0 = tv ? tv[tab === 'favoris' ? 'favoris' : tab + ':' + site0] : null;
        if (typeof v0 === 'string' && /^(|vinted|ebay|leboncoin|vestiaire)$/.test(v0)) esp = v0;
      } catch (e) {}
    }
    var une = !!(E.u || (E.e && (esp || tab !== 'achats')));   // (27 déc.) `u` : Argent, Stock, E-mails portent leur titre sur une ligne aussi
    var html = '';
    if (esp) html += '<span class="bs-egauche" data-sq-repere="espretour"><svg width="12" height="20" viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="bs-edroite" data-sq-repere="espplus">' + '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' + '</span><span class="bs-efilet" data-bs-site="' + (esp === '?' ? '' : esp) + '"></span>';
    var rond = function (pos, nom) { return '<span class="bs-rond" data-sq-repere="rond" style="' + pos + '">' + (une ? svg(nom === 'plus' ? 'points' : nom, nom === 'retour' ? 15 : 20, 1.5) : nom === 'plus' ? svg('points', 34, 1.5) : svg(nom, nom === 'retour' ? 15 : 18, 1.5)) + '</span>'; };
    if (E.d && !esp) html += rond(une ? 'left:8px' : 'left:19px', 'retour');
    if (surEbay && !esp) titre.textContent = D[E.k] || TEXTES.fr[E.k];   // pas d'espace eBay la dernière fois : « Ventes »
    var ronds = esp ? (surEbay ? ['loupe'] : E.e) : E.b;
    for (var j = 0; j < ronds.length; j++) html += rond('right:' + (une ? (esp ? 52 : 6) + 44 * (ronds.length - 1 - j) : 19 + 48 * (ronds.length - 1 - j)) + 'px', ronds[j]);
    tete.innerHTML = html;
    if (une) { titre.style.top = '16px'; titre.style.left = (esp || E.d ? 54 : 16) + 'px'; h.setAttribute('data-vrm-boot-une', ''); } else titre.style.top = (E.d ? E.d : 21) + 'px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    if (!E.d) {
      var place = (window.innerWidth || 390) - 19 - 48 * ronds.length + 4 - 22 - (E.a ? 44 : 0);
      if (E.s || titre.offsetWidth > place) { titre.style.fontSize = '28px'; titre.style.letterSpacing = '-.6px'; if (titre.offsetWidth > place) { titre.style.fontSize = '21px'; titre.style.letterSpacing = '-.4px'; } }
    }
    titre.innerHTML = '<span data-sq-repere="titre">' + titre.innerHTML + '</span>';
    if (E.a) { titre.innerHTML += '<svg class="bs-aide" data-sq-repere="aide" width="20" height="20" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.4 8.6a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="11" cy="15.7" r="1.05" fill="currentColor"/></svg>'; }
    h.setAttribute('data-vrm-boot-entete', E.d ? 'd' : 'o');
    if (esp) h.setAttribute('data-vrm-boot-espace', esp === '?' ? 'attente' : esp);
    var fe = tab === 'journee' ? forme(tab, h.hasAttribute('data-vrm-boot-retraits') ? '1' : '') : E.e || E.u ? forme(tab, esp === '?' ? 'vinted' : esp) : '', boite = fe && sq.querySelector('.bs-corps');
    if (boite) { var fb = document.createElement('div'); fb.className = 'bs-fe'; fb.innerHTML = fe; boite.appendChild(fb); h.setAttribute('data-vrm-boot-fe', ''); }
    var sigBarres = 'null';
    try { var bx = JSON.parse(lire('vrm_barres') || 'null'); sigBarres = JSON.stringify(bx && typeof bx === 'object' && bx.v === 1 && bx.tel && typeof bx.tel === 'object' ? bx.tel : null); } catch (e) { sigBarres = ''; }
    var cases = sq.querySelectorAll('.bs-onglets > span');
    var vue = null;
    try { var dv = JSON.parse(lire('vrm_barre_dessin' + (esp && esp !== '?' ? ':' + esp : '')) || 'null'); if (esp !== '?' && dv && dv.v === 2 && dv.L === L && sigBarres && dv.b === sigBarres && Array.isArray(dv.cases) && dv.cases.length >= 2 && dv.cases.length <= 6) { vue = dv.cases; for (var q0 = 0; q0 < vue.length; q0++) { var c0 = vue[q0]; if (!c0 || typeof c0.l !== 'string' || !c0.l || c0.l.length > 40) { vue = null; break; } } } } catch (e) { vue = null; }
    var sur = function (v) { return typeof v === 'string' && v.length <= 2000 && /^[-#0-9a-zA-Z .,%]*$/.test(v); };
    var traceIcone = function (c) {
      var ATT = { viewBox: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1 };
      var BAL = { path: 1, circle: 1, rect: 1, line: 1, polyline: 1, polygon: 1, ellipse: 1, g: 1 };
      var ATB = { d: 1, cx: 1, cy: 1, r: 1, rx: 1, ry: 1, x: 1, y: 1, x1: 1, y1: 1, x2: 1, y2: 1, width: 1, height: 1, points: 1, fill: 1, stroke: 1, 'stroke-width': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, 'fill-rule': 1, 'clip-rule': 1, opacity: 1, 'fill-opacity': 1 };
      var src = typeof c.s === 'string' && c.s.length <= 6000 ? c.s : null; if (src == null) return null;
      var tete = '<svg width="23" height="23" aria-hidden="true"';
      var a = c.a && typeof c.a === 'object' ? c.a : {};
      for (var ka in a) { if (Object.prototype.hasOwnProperty.call(a, ka)) { if (ATT[ka] !== 1 || !sur(a[ka])) return null; tete += ' ' + ka + '="' + a[ka] + '"'; } }
      var re = /<(\/?)([a-z]+)((?:\s+[a-zA-Z-]+="[^"]*")*)\s*(\/?)>/g, m, fin = 0, out = '';
      while ((m = re.exec(src))) {
        if (/\S/.test(src.slice(fin, m.index))) return null;
        fin = re.lastIndex;
        if (BAL[m[2]] !== 1) return null;
        if (m[1]) { out += '</' + m[2] + '>'; continue; }
        var ar = /\s+([a-zA-Z-]+)="([^"]*)"/g, n2, attrs = '';
        while ((n2 = ar.exec(m[3]))) { if (ATB[n2[1]] !== 1 || !sur(n2[2])) return null; attrs += ' ' + n2[1] + '="' + n2[2] + '"'; }
        out += '<' + m[2] + attrs + (m[4] ? '/>' : '>');
      }
      if (/\S/.test(src.slice(fin))) return null;
      return tete + '>' + out + '</svg>';
    };
    if (vue) {
      var barre = sq.querySelector('.bs-onglets');
      if (barre && cases.length !== vue.length) {
        for (var r0 = cases.length - 1; r0 >= vue.length; r0--) barre.removeChild(cases[r0]);
        for (var r1 = cases.length; r1 < vue.length; r1++) barre.appendChild(document.createElement('span'));
        barre.style.gridTemplateColumns = 'repeat(' + vue.length + ',1fr)';
        cases = sq.querySelectorAll('.bs-onglets > span');
      }
      if (cases.length === vue.length) {
        for (var v1 = 0; v1 < vue.length; v1++) {
          var dessin = traceIcone(vue[v1]);
          cases[v1].innerHTML = (dessin || '<i></i>') + '<em></em>';
          cases[v1].lastChild.textContent = vue[v1].l;
          if (vue[v1].t && (vue[v1].t === tab || (tab === 'ventes' && vue[v1].t === 'commandes'))) cases[v1].setAttribute('data-bs-actif', '');
        }
        h.setAttribute('data-vrm-boot-barre', 'vue');
      }
    }
  } else if (E.o && mm(ORDI)) {
    titre.style.left = '272px';
    titre.style.top = '18px';
    tete.appendChild(titre);
    sq.appendChild(tete);
    h.setAttribute('data-vrm-boot-entete', 'ordi');
  }
  };
  // Chargé dans <head> : la forme d'attente n'existe pas encore. Une page dont l'analyse s'arrête (script à télécharger, réseau
  // lent) peut être PEINTE à moitié : la forme est posée dès que l'analyseur l'a écrite (sa dernière pièce, la barre du bas),
  // par un observateur dont l'appel passe avant toute peinture — jamais une forme grise sans son titre à l'écran.
  // Une forme encore à moitié écrite par l'analyseur reste invisible (index.html : « data-vrm-boot-attend » sans « -pose ») : elle
  // apparaît d'un coup, entière, son titre posé. Script absent ou en erreur ⇒ l'attribut n'est jamais posé, ou « -pose » l'est.
  var h0 = document.documentElement, fait = false;
  var essai = function (fin) {
    if (fait) return true;
    if (!fin && !document.querySelector('#vrm-demarrage .bs-onglets')) return false;
    fait = true;
    try { poser(); } catch (e) { /* la forme grise reste : jamais une erreur au démarrage */ }
    try { h0.setAttribute('data-vrm-boot-pose', ''); } catch (e) {}
    return true;
  };
  if (!essai(false)) {
    if (window.MutationObserver && h0.hasAttribute('data-vrm-boot-forme')) {
      try { h0.setAttribute('data-vrm-boot-attend', ''); } catch (e) {}
      var mo = new window.MutationObserver(function () { if (essai(false)) mo.disconnect(); });
      mo.observe(h0, { childList: true, subtree: true });
    }
    document.addEventListener('DOMContentLoaded', function () { essai(true); if (mo) mo.disconnect(); });
  }
})();
