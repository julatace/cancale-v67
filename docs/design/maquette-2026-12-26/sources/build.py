import base64,io
from PIL import Image
S='/tmp/claude-0/s/642017485708/scratchpad/'
def im(p):
    m=Image.open(p).convert('RGB'); m=m.resize((1512,int(m.height*1512/m.width))); o=io.BytesIO(); m.save(o,'WEBP',quality=86); return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
f=base64.b64encode(open('/home/user/cancale-v67/src/design/polices/inter-latin-wght-normal.woff2','rb').read()).decode()
FOND="const FOND={Articles:'annonces',Annonces:'annonces',Ventes:'ventes',Achats:'achats',Offres:'messages',Favoris:'favoris',Messages:'messages',Argent:'argent',Colis:'achats-retirer',Stock:'stock',eBay:'ebay-annonces',Comptes:'comptes','Général':'journee',Partout:'annonces',etiquette:'ebay-commandes',nsuivi:'ebay-commandes',rembourser:'ebay-retours',acheteur:'ebay-commandes',observateurs:'ebay-offres',reglesebay:'ebay-perf',litige:'ventes-retours',declare:'declarer',calcul:'declarer',statut:'declarer',dac7:'declarer',dater:'declarer',facture:'factures',reglfacture:'factures',prixmarche:'stats',cartes:'stats',publiee:'creer',modeles:'creer',brouillons:'creer',valider:'achats-valider',meuble:'stock-meubles',aide:'achats'};\n"
js=''.join(open(x+'.js').read()+'\n' for x in ['core','p1','p2','p3'])
val=f"const VAL={{a:'{im(S+'cap/annonces-vintex/'+A)}',r:'{im(S+'cap/repub-fenetre/1512-sombre-1.png')}'}};\n" if (A:=__import__('os').environ.get('ANN','')) else f"const VAL={{a:'{im(S+'cap/repub-fenetre/ecran-1512-grille.png')}',r:'{im(S+'cap/repub-fenetre/1512-sombre-1.png')}'}};\n"
html=f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Maquette VRM ordinateur</title><style>@font-face{{font-family:Inter;src:url(data:font/woff2;base64,{f}) format("woff2");font-weight:100 900}}
{open('base.css').read()}</style></head><body><div id="mq"><b>Maquette</b><button id="av" type="button" aria-label="Écran d’avant">‹</button><select id="choix" aria-label="Choisir un écran"></select><button id="ap" type="button" aria-label="Écran d’après">›</button><span class="n" id="pos"></span></div><div id="cadre"></div><script>{FOND}{val}{js}{open('app.js').read()}</script></body></html>'''
open('maquette.html','w').write(html); print(len(html)//1024,'Ko')
