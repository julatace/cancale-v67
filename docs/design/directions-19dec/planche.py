from PIL import Image, ImageDraw, ImageFont
import sys
import os; D=os.path.dirname(os.path.abspath(__file__)); P=D+'/png/'; S=os.environ.get('SORTIE', D+'/')
import os; os.makedirs(S,exist_ok=True)
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
except: F=f=ImageFont.load_default()
NOMS={'A':('A · Ardoise','Gris étagés, héros ardoise→noir à halo, tuiles en dégradé, rangée 68 en 2 lignes'),'B':('B · Vitrine','La photo d’abord : vignette 72, pile de photos et halo derrière le chiffre, grille de photos'),'C':('C · Registre','Dense et calme : rangée 58, colonnes alignées (♡ vues | prix N°), filets, bande de 3 chiffres')}
def planche(cols, nom, sous):
    phones=[]
    for d in 'ABC':
        phones.append([Image.open(P+f'{d}-{c}.png').convert('RGB') for c in cols(d)])
    sc=0.5
    rows=[]
    for d,ims in zip('ABC',phones):
        ims=[i.resize((int(i.width*.47),int(i.height*.47))) if i.width>1000 else i.resize((int(i.width*sc),int(i.height*sc))) for i in ims]
        rows.append((d,ims))
    W=max(sum(i.width for i in ims)+20*(len(ims)+1) for _,ims in rows); H=sum(max(i.height for i in ims)+90 for _,ims in rows)+80
    c=Image.new('RGB',(W,H),(232,233,236)); dr=ImageDraw.Draw(c); dr.text((20,20),sous,font=f,fill=(40,40,46)); y=70
    for d,ims in rows:
        dr.text((20,y),NOMS[d][0],font=F,fill=(15,15,18)); dr.text((340,y+8),NOMS[d][1],font=f,fill=(70,70,78)); y+=56; x=20
        for i in ims: c.paste(i,(x,y)); x+=i.width+20
        y+=max(i.height for i in ims)+34
    c.save(S+nom, optimize=True); print(S+nom, c.size)
planche(lambda d: ['jour','annonces','ventes']+(['grille'] if d!='C' else [])+['ordi'], 'planche-directions.png','390 sombre ×2 puis 1512 — données inventées, maquettes (pas encore dans l’app)')
planche(lambda d: ['vide','lbc','vc','en','clair-jour','clair'], 'planche-directions-pour-tous.png','Pour tout le monde : vendeur neuf · Leboncoin seul · Vestiaire seul · anglais · clair (titre et pseudo longs en 1re rangée)')
