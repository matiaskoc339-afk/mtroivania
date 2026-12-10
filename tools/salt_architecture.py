"""Draw the original coastal masonry at the game's native pixel resolution."""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

assets = Path(__file__).resolve().parents[1] / 'public' / 'assets'
rng = random.Random(2984)


def shade(color, amount):
    return tuple(max(0, min(255, k + amount)) for k in color)


def brick(draw, box, pigment):
    x, y, right, bottom = box
    ink = shade(pigment, rng.randrange(-9, 10))
    draw.rectangle(box, fill=ink)
    draw.line((x, bottom, right, bottom), fill=shade(ink, -19))
    draw.line((right, y, right, bottom), fill=shade(ink, -15))
    draw.line((x + 1, y, right - 2, y), fill=shade(ink, 17))
    for _ in range(max(1, (right-x)*(bottom-y)//12)):
        px, py = rng.randint(x, right), rng.randint(y, bottom)
        draw.line((px, py, min(right, px + rng.randrange(3)), py), fill=shade(ink, rng.randint(-13, 14)))


def timber(draw, a, b, width):
    for w, tone in [(width+2, (23,24,25)), (width, (64,54,46)), (max(1,width-3), (87,73,59))]:
        draw.line((a,b), fill=tone, width=w)
    length = math.dist(a,b)
    for _ in range(round(length * width / 14)):
        t = rng.random()
        u = rng.uniform(-0.38,0.38) * width
        dx, dy = (b[0]-a[0])/length, (b[1]-a[1])/length
        x, y = a[0] + t*length*dx - u*dy, a[1] + t*length*dy + u*dx
        n = rng.randint(1,8)
        draw.line((x,y,x+n*dx,y+n*dy), fill=shade((80,68,58),rng.randint(-27,28)))
    for x,y in (a,b):
        draw.ellipse((x-1,y-1,x+1,y+1),fill=(40,37,35))
        draw.point((x,y-1),fill=(139,127,107))


def ring(draw, cx, cy, inner, outer, pieces):
    for i in range(pieces):
        a = math.pi + math.pi*i/pieces
        b = a + math.pi/pieces
        pts = [(cx+math.cos(t)*r,cy+math.sin(t)*r) for t,r in
               [(a,inner),(a,outer),((a+b)/2,outer),(b,outer),(b,inner),((a+b)/2,inner)]]
        color = shade((91,91,83),rng.randint(-13,15))
        draw.polygon(pts, fill=color, outline=shade(color,-27))
        draw.line(pts[1:4], fill=shade(color,20))


def arcade():
    im = Image.new('RGBA',(216,114))
    d = ImageDraw.Draw(im)
    for row in range(16):
        for x in range(-12 if row%2 else 0,216,24):
            brick(d,(x,row*8,x+23,row*8+7),(68,73,74))
    for cx in (36,108,180):
        d.ellipse((cx-29,22,cx+29,80),fill=(0,0,0,0))
        d.rectangle((cx-29,51,cx+29,114),fill=(0,0,0,0))
        ring(d,cx,51,29,36,13)
        for x in (cx-36,cx+30):
            for y in range(51,114,11):
                brick(d,(x,y,x+5,y+10),(79,82,79))
            brick(d,(x-2,49,x+7,53),(101,99,89))
    im.save(assets/'salt-arcade.png')


def salt_house():
    im = Image.new('RGBA',(411,265))
    d = ImageDraw.Draw(im)
    # Dark plaster and exposed stone, with inset windows looking through onto the village.
    for row in range(25):
        for x in range(44 if row%2 else 31,381,26):
            brick(d,(x,71+row*8,min(382,x+25),78+row*8),(50,54,53))
    for base in [145,239]:
        for cx in (96,173,252,328):
            d.rectangle((cx-15,base-25,cx+15,base),fill=(0,0,0,0))
            d.ellipse((cx-15,base-40,cx+15,base-10),fill=(0,0,0,0))
            ring(d,cx,base-25,15,19,9)
            for x in (cx-19,cx+15):
                for y in range(base-25,base,6):
                    brick(d,(x,y,x+4,y+5),(83,84,76))
            for x in (cx-5,cx+5):
                d.line((x,base-37,x,base),fill=(53,49,41),width=2)
            d.line((cx-14,base-18,cx+14,base-18),fill=(83,74,60),width=2)
            brick(d,(cx-20,base+1,cx+20,base+4),(98,94,81))
    for x in [46,124,203,283,374]:
        timber(d,(x,73),(x,264),9)
        for y in [80,176]:
            direction = -1 if x==374 else 1
            timber(d,(x,y+31),(x+direction*29,y+3),6)
    for y in [76,163,258]:
        timber(d,(36,y),(380,y),7)
    # Slate courses clipped to the roof, with a salt-stained cornice and chimney.
    roof = Image.new('RGBA',im.size)
    rd = ImageDraw.Draw(roof)
    for row in range(11):
        for x in range(-13 if row%2 else 0,414,22):
            brick(rd,(x,row*7,x+21,row*7+7),(66,72,76))
    mask=Image.new('L',im.size)
    ImageDraw.Draw(mask).polygon([(4,73),(221,2),(405,73)],fill=255)
    for y in range(20,54,6):
        brick(d,(95,y,113,y+5),(87,78,71))
    brick(d,(91,18,117,23),(102,91,78))
    im.paste(roof,(0,0),mask)
    timber(d,(5,74),(221,4),5)
    timber(d,(221,4),(404,74),5)
    timber(d,(7,75),(401,75),7)
    # Bundles of coarse salt stacked below the gallery.
    for x,y in [(61,261),(82,262),(71,252),(311,261),(330,262)]:
        d.ellipse((x-13,y-10,x+13,y+2),fill=(106,101,81),outline=(47,46,40))
        d.line((x-9,y-7,x-4,y-9,x+6,y-8),fill=(146,137,107))
        d.line((x+6,y-8,x+9,y),fill=(74,70,58))
    im.save(assets/'salt-house.png')


arcade()
salt_house()
