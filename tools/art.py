"""Build original pixel scenery and articulate the supplied character cutouts."""
from PIL import Image,ImageDraw
import numpy as np,random,math,sys
from pathlib import Path
dest=Path(__file__).resolve().parents[1]/'public/assets'
rng=random.Random(314)
def canvas(w,h):return Image.new('RGBA',(w,h))
def prop(name,im):im.save(dest/(name+'.png'))
def bricks(wood=False):
 im=canvas(128,80);d=ImageDraw.Draw(im)
 if wood:
  d.rectangle((0,0,127,8),fill='#211c1b')
  for x in range(0,128,16):
   d.rectangle((x,0,x+14,5),fill=rng.choice(['#63574a','#766758','#87785e']))
   d.line((x,0,x+14,0),fill='#b7a68b');d.point((x+2,3),fill='#222328')
  for x in (13,72,117):
   d.polygon([(x,6),(x+9,6),(x+7,79),(x+1,79)],fill='#2e2927')
   d.line((x+2,8,x+2,74),fill='#635445',width=2)
   d.line((x+4,36,x+39,7),fill='#544537',width=5)
 else:
  d.rectangle((0,0,127,79),fill='#22262b')
  for row in range(10):
   for x in range(-32+(row%2)*15,130,32):
    col=rng.choice(['#414448','#4d4c4b','#393e43','#555353','#49494a']);y=4+row*8
    d.rectangle((x+1,y,x+29,y+6),fill=col);d.line((x+2,y,x+28,y),fill='#656360');d.line((x+1,y+6,x+29,y+6),fill='#303339')
  d.rectangle((0,0,127,2),fill='#8b8879')
  for x in range(190):
   a,b=rng.randrange(128),rng.randrange(76);d.line((a,b,a+rng.randrange(1,4),b),fill=rng.choice(['#69695d','#393c40','#484a49']))
  for x in range(0,128,17):d.line((x,0,x+1,4),fill='#383939')
  for x in range(28):
   a=rng.randrange(128);d.line((a,1,a+3,1),fill='#ada58d')
 prop('timber' if wood else 'stone',im)
bricks();bricks(True)
sources=dest.parents[1]/'artwork'
def keyed(im):
 arr=np.array(im.convert('RGBA')).astype(int);r,g,b=arr[:,:,0],arr[:,:,1],arr[:,:,2]
 mask=(r>g*1.32+22)&(b>g*1.32+22)&(r+b>170);arr[:,:,3]=np.where(mask,0,255)
 return Image.fromarray(arr.astype('uint8'))
Image.open(sources/'title.png').convert('RGB').save(dest/'barquero.webp',quality=91)
for name,tiles in [('exteriores',['shore','wood','village','grave']),('interiores',['library','crypt','nave','well'])]:
 im=Image.open(sources/(name+'.png'));w,h=im.size
 for i,tile in enumerate(tiles):
  x=i%2*w//2;y=i//2*h//2;im.crop((x+2,y+2,x+w//2-2,y+h//2-2)).convert('RGB').save(dest/(tile+'.webp'),quality=87)
im=Image.open(sources/'objetos.png');w,h=im.size
for i,(name,dim) in enumerate([('boat',(143,60)),('shrine',(69,83)),('door',(56,69)),('chest',(33,25)),('relic',(23,31)),('crystal',(18,32)),('book',(32,31)),('stele',(35,47)),('ledge',(118,42)),('pier',(133,58)),('lamp',(28,62)),('reeds',(54,47))]):
 x=i%4;y=i//4;tile=keyed(im.crop((x*w//4,y*h//3,(x+1)*w//4,(y+1)*h//3)));prop(name,tile.crop(tile.getbbox()).resize(dim,Image.Resampling.LANCZOS))
im=Image.open(sources/'bestiario.png');w,h=im.size;rows=[0,252,508,762,1024];original=[]
for i in range(24):
 x=i%6;y=i//6;tile=keyed(im.crop((x*w//6,rows[y],(x+1)*w//6,rows[y+1])))
 tile=tile.crop(tile.getbbox());original.append(tile.size);tile.thumbnail((112,112),Image.Resampling.LANCZOS);prop('actor-'+str(i),tile)
from scipy import ndimage
im=keyed(Image.open(sources/'ataques.png'));arr=np.array(im);mask=arr[:,:,3]>0
components,_=ndimage.label(mask);slices=ndimage.find_objects(components);counts=np.bincount(components.ravel())
large=[(i,sl) for i,sl in enumerate(slices,1) if counts[i]>9000]
large.sort(key=lambda item:((item[1][0].start+item[1][0].stop)//2//256,item[1][1].start))
assert len(large)==24
sheet=canvas(168*6,144*4)
for n,(i,(ys,xs)) in enumerate(large):
 part=arr[ys,xs].copy();shape=components[ys,xs]==i;part[:,:,3]=np.where(ndimage.binary_dilation(shape,iterations=3),part[:,:,3],0)
 tile=Image.fromarray(part);k=112/max(original[n]);tile=tile.resize((round(tile.width*k),round(tile.height*k)),Image.Resampling.LANCZOS);tile.thumbnail((162,138),Image.Resampling.LANCZOS)
 sheet.paste(tile,((n%6)*168+(168-tile.width)//2,(n//6)*144+138-tile.height))
prop('strikes',sheet)
# Silhouette-relative gait deformation: wings lift, spider legs ripple, bipeds
# alternate their feet. Each result is a six-frame, fixed-pivot animation.
for n in range(1,24):
 img=Image.open(dest/f'actor-{n}.png').convert('RGBA');w,h=img.size
 sheet=canvas(128*6,128);src=np.asarray(img);yy,xx=np.indices((128,128));u=(xx-(128-w)/2)/w;v=(yy-(122-h))/h
 for i in range(6):
  ph=2*math.pi*i/6;leg=np.clip((v-.48)*2,0,1);shape=np.sin((u*2-.9)*2.7)
  shift=leg*np.sin(ph+shape*2)*(4 if n in (3,5,15) else 2.8)
  lift=leg*np.maximum(0,np.cos(ph+shape*2))*3
  if n in (2,6):shift=(1-v)*np.sin(v*5+ph)*3;lift=np.sin(ph)*1.7
  if n in (16,21):lift=6*np.cos(ph)*np.clip((.45-u)*3,0,1)*(1-v)+lift*.5
  sx=np.round(xx-(128-w)/2-shift).astype(int);sy=np.round(yy-(122-h)+lift).astype(int)
  arr=np.zeros((128,128,4),dtype=np.uint8);mask=(sx>=0)&(sx<w)&(sy>=0)&(sy<h);arr[mask]=src[sy[mask],sx[mask]];sheet.paste(Image.fromarray(arr),(i*128,0))
 prop(f'gait-{n}',sheet)
if (sources/'protagonista.png').exists():
 im=Image.open(sources/'protagonista.png');w,h=im.size;sheet=canvas(96*4,80*4)
 for i in range(16):
  x=i%4;y=i//4;b=im.crop((x*w//4,y*h//4,(x+1)*w//4,(y+1)*h//4)).convert('RGBA')
  a=np.asarray(b).astype(int);r,g,bl=a[:,:,0],a[:,:,1],a[:,:,2];a[:,:,3]=np.where((r>g*1.3+22)&(bl>g*1.3+22)&(r+bl>170),0,255)
  b=Image.fromarray(a.astype('uint8'));b=b.crop(b.getbbox());b=b.resize((max(1,round(b.width*.25)),max(1,round(b.height*.25))),Image.Resampling.LANCZOS)
  sheet.paste(b,(x*96+(96-b.width)//2,y*80+75-b.height))
 prop('human',sheet)

import json
heights=[0]+[Image.open(dest/f'actor-{n}.png').height for n in range(1,24)]
(dest.parents[1]/'src/data/spriteHeights.ts').write_text('export const spriteHeights='+json.dumps(heights)+';\n')
