"""Paint the five fitted views of three original pieces of travel gear."""
import json
from math import sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw


ROOT = Path(__file__).resolve().parent.parent
CELL = 224
SCALE = 2
SIZE = CELL * SCALE
INK = '#503a31'
VIEWS = [(.98, .08), (.86, .24), (.56, .48), (.88, .27), (1., .03)]


class Painter:
    def __init__(self, row, view):
        self.layer = Image.new('RGBA', (SIZE, SIZE))
        self.view = view
        self.width, self.depth = VIEWS[view]
        y, x = np.indices((SIZE, SIZE))
        rand = np.random.default_rng(740 + row * 18 + view)
        self.grain = rand.normal(0, 1.8, (SIZE, SIZE)) + 1.5*np.sin(x*1.7+y*1.3)
        self.light = np.clip(1.1-y/SIZE*.82-x/SIZE*.35, 0, 1)

    def xy(self, points):
        return [(round((112+(x-112)*self.width)*SCALE), round(y*SCALE)) for x,y in points]

    def shape(self, points, high, low, edge=INK):
        projected = self.xy(points)
        mask = Image.new('L', self.layer.size)
        ImageDraw.Draw(mask).polygon(projected, fill=255)
        top = np.asarray(ImageColor.getrgb(high))
        base = np.asarray(ImageColor.getrgb(low))
        rgb = base+(top-base)*self.light[:,:,None]+self.grain[:,:,None]
        pigment = Image.fromarray(np.uint8(np.clip(rgb,0,255))).convert('RGBA')
        pigment.putalpha(mask)
        self.layer.alpha_composite(pigment)
        if edge:
            ImageDraw.Draw(self.layer).line(projected+[projected[0]], fill=edge, width=4, joint='curve')

    def line(self, points, fill, width=1.5):
        ImageDraw.Draw(self.layer).line(self.xy(points), fill=fill, width=round(width*SCALE), joint='curve')

    def done(self):
        return self.layer.resize((CELL, CELL), Image.Resampling.LANCZOS)


def path(start, *moves):
    result = [start]
    for move in moves:
        if len(move)==2:
            result.append(move)
            continue
        x0,y0 = result[-1]
        x1,y1,x2,y2,x3,y3 = move
        for step in range(1,13):
            t=step/12
            u=1-t
            result.append((u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3,
                           u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3))
    return result


def buckle(p,x,y,size=10):
    p.shape([(x,y),(x+size,y),(x+size,y+10),(x,y+10)], '#dfb474','#94704a')
    p.shape([(x+2,y+3),(x+size-2,y+3),(x+size-2,y+7),(x+2,y+7)], '#8b6848','#76533b', None)
    p.line([(x+size/2,y+3),(x+size/2,y+8)],'#d8b078',1.2)


def stitches(p, x0, x1, y, ink):
    for x in range(round(x0),round(x1),9):
        p.line([(x,y),(x+4,y+.3)],ink)


def rolltop(p):
    seam = 44 + 88 * p.depth
    p.shape(path((48,62),(177,63),(190,75,197,127,192,173),(190,191,170,201,149,201),
                 (78,200),(47,194,34,161,42,127),(44,98),(48,62)), '#a3a771','#3e543c')
    p.shape(path((seam,72),(seam+6,100),(seam+3,157),(seam+13,195),
                 (80,200),(46,191,36,168,42,136),(47,98),(48,67)), '#788955','#485a40')
    p.shape(path((44,48),(44,38,57,30,68,30),(164,30),(187,31,194,39,189,53),
                 (185,66,183,68,178,70),(57,72),(41,68,37,58,44,48)), '#adad79','#657450')
    p.line(path((49,42),(81,33,163,36,183,42)), '#d6cda0', 2)
    p.line(path((53,57),(79,65,151,61,179,56)), '#65714a', 2)
    if p.view==2:
        p.shape(path((97,128),(137,117),(150,133),(144,174),(111,179),(97,164),(97,128)), '#aab37a','#586b46')
        stitches(p,104,139,132,'#bdbe92')
    elif p.view>=3:
        p.shape(path((82,112),(173,110),(175,156),(161,181,102,184,87,175),(82,112)), '#909970','#526746')
        p.line(path((89,121),(114,127,149,119,166,121)), '#c0bd8c',2)
        stitches(p,93,163,126,'#aeb482')
    strapx = (128,142,132,125,118)[p.view]
    p.shape(path((strapx,32),(strapx+9,34),(strapx+6,83),(strapx+10,111),(strapx,114),
                 (strapx-1,81),(strapx,32)), '#ad8054','#795339')
    buckle(p,strapx-1,95)
    p.line(path((58,91),(55,113,53,149,60,170)), '#a2a675',2)


def satchel(p):
    gusset = 54+88*p.depth
    p.shape(path((90,75),(87,54,103,46,127,47),(154,46,165,59,165,74),
                 (157,77),(155,65,144,58,127,58),(107,58,103,67,103,78),(90,75)), '#b98b65','#73503a')
    p.shape(path((29,92),(38,75,55,70,70,72),(172,76),(190,76,202,95,204,113),
                 (204,164),(196,181,178,185,157,184),(55,181),(30,178,24,163,27,146),(29,92)), '#bc8962','#754d38')
    p.shape(path((gusset,84),(gusset+2,107),(gusset-3,161),(gusset+2,179),
                 (55,181),(32,178,24,163,27,146),(29,96),(38,81,49,73,gusset,77)), '#986b4c','#624439')
    p.shape(path((40,82),(58,75,68,77,85,77),(182,79),(190,86,194,100,194,112),
                 (185,128,168,133,161,131),(74,131),(38,129,33,115,40,101),(40,82)), '#cf9d73','#8e5a40')
    p.line(path((49,84),(89,84,141,89,180,88)), '#e4bd90', 2)
    stitches(p,65,181,120,'#e4bc89')
    if p.view in (2, 3):
        p.line(path((gusset+2,136),(gusset+15,150,gusset+7,163,gusset+4,175)), '#c9996c',2.5)
    straps = [(126,), (140,), (143,), (127,173), (76,152)][p.view]
    for x in straps:
        p.shape([(x,97),(x+13,98),(x+11,155),(x,163)],'#b68457','#704f3a')
        buckle(p,x,134,12)
    p.line(path((61,170),(85,175,142,174,178,174)), '#b1855e',2)


def drawstring(p):
    seam = 52+73*p.depth
    p.shape(path((70,57),(100,68,140,69,159,55),(159,77,165,88,174,101),
                 (184,118,195,146,184,172),(178,196,156,205,125,204),
                 (89,203),(61,200,37,181,43,155),(43,118,64,94,69,76),(70,57)), '#aaa5ae','#665985')
    p.shape(path((seam,99),(seam-5,139),(seam+11,187),(104,199),(82,199),
                 (57,196,38,173,44,154),(46,132,53,105,69,88),(seam,99)), '#9290a2','#554b72')
    p.shape(path((71,49),(98,60,141,56,155,48),(162,49,162,57,161,68),
                 (149,85,88,88,70,76),(66,71,68,62,71,49)), '#aeb3b6','#706e8a')
    stripes = (70,96,126,153) if p.view>=3 else (82,114,146)
    for index,x in enumerate(stripes):
        shift=6*sin(index-1.4)
        p.line(path((x,87),(x+shift*2,114,x+shift*3,152,x+shift,182)), '#776c90',7)
        p.line(path((x+2,89),(x+shift*2+2,121,x+shift*3+2,152,x+shift+2,181)), '#d5beaa',1.8)
    p.line(path((69,75),(99,90,131,82,158,74)), '#5e425b',4.2)
    p.line(path((138,81),(165,79,176,91,172,96),(161,109,148,92,138,81),(149,101,143,115,140,124)), '#aa7757',3)
    if p.view>=3:
        p.shape(path((88,127),(107,124,142,126,156,125),(155,155),(149,177,103,176,93,163),(88,127)), '#afa6b0','#6c5d82')
        stitches(p,96,148,135,'#d5bca7')
    p.line(path((60,172),(78,192,150,194,168,176)), '#a79aad',2.15)


atlas=Image.new('RGBA',(CELL*5,CELL*3))
bounds=[]
for row, paint in enumerate((rolltop,satchel,drawstring)):
    for view in range(5):
        panel=Painter(row,view)
        paint(panel)
        art=panel.done()
        bounds.append(art.getchannel('A').getbbox())
        atlas.alpha_composite(art,(view*CELL,row*CELL))

atlas.save(ROOT/'public/assets/catalog/journey-packs.webp','WEBP',quality=90,method=6,exact=True)
(ROOT/'public/journey-pack-guides.js').write_text('export const packCell='+str(CELL)+';\nexport const packBounds='+json.dumps(bounds,separators=(',',':'))+';\n')
