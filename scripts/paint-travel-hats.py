"""Paint three original hats as five turn views for the traveler rig."""
from pathlib import Path
from random import Random
from math import hypot
import json

import numpy as np
from PIL import Image, ImageColor, ImageDraw


CELL = 256
SIZE = CELL * 2
ROOT = Path(__file__).resolve().parent.parent
INK = '#44362c'
VIEW = [(0, 1), (10, .98), (17, .82), (7, .89), (0, .96)]


def curves(start, *segments):
    points = [start]
    for ax, ay, bx, by, x, y in segments:
        px, py = points[-1]
        for n in range(1, 25):
            t = n / 24
            q = 1 - t
            points.append((q**3*px+3*q*q*t*ax+3*q*t*t*bx+t**3*x,
                           q**3*py+3*q*q*t*ay+3*q*t*t*by+t**3*y))
    return points


class Panel:
    def __init__(self, row, view):
        self.art = Image.new('RGBA', (SIZE, SIZE))
        self.mode = view
        self.offset, self.turn = VIEW[view]
        self.random = Random(671 + 41*row + view)

    def x(self, x):
        return (x-128)*self.turn + 128 + self.offset

    def xy(self, points):
        return [(round(self.x(x)*2), round(y*2)) for x, y in points]

    def shape(self, points, colors, outline=INK, grain=2., grid=False):
        mask = Image.new('L', self.art.size)
        coordinates = self.xy(points)
        ImageDraw.Draw(mask).polygon(coordinates, fill=255)
        y, x = np.indices((SIZE, SIZE))
        rng = np.random.default_rng(self.random.randrange(1 << 32))
        light = np.clip(.73-y/(SIZE*.81)+(SIZE*.64-x)/(SIZE*3), 0, 1)
        flecks = rng.normal(0, grain, (SIZE, SIZE)) + np.sin(x*1.23+y*1.18)*1.3
        mottling = Image.fromarray(rng.integers(80,173,(56,56),dtype=np.uint8)).resize((SIZE,SIZE),Image.Resampling.BICUBIC)
        flecks += (np.asarray(mottling).astype(float)-126) * (.19+grain*.03)
        if grid:
            cloth_x = (x+y*.12) % 28
            cloth_y = (y-x*.07) % 27
            flecks += (np.maximum(0, 7-abs(cloth_x-14))+np.maximum(0, 5-abs(cloth_y-13)))*2.1-5.
        top, bottom = [np.array(ImageColor.getrgb(color)) for color in colors]
        pigment = bottom + (top-bottom) * light[:, :, None] + flecks[:, :, None]
        rgba = Image.fromarray(np.uint8(np.clip(pigment, 0, 255)), 'RGB').convert('RGBA')
        rgba.putalpha(mask)
        self.art.alpha_composite(rgba)
        if outline:
            ImageDraw.Draw(self.art).line(coordinates+[coordinates[0]], fill=outline, width=4, joint='curve')

    def stroke(self, points, color, width=1.6):
        ImageDraw.Draw(self.art).line(self.xy(points), fill=color, width=round(width*2), joint='curve')

    def stitches(self, points, color, step=8):
        distance = step
        for start, end in zip(points, points[1:]):
            distance += hypot(end[0]-start[0], end[1]-start[1])
            if distance >= step:
                self.stroke([start,end], color, 1.3)
                distance = 0

    def small(self, x, y, r, color):
        ImageDraw.Draw(self.art).ellipse(self.xy([(x-r,y-r),(x+r,y+r)]), fill=color)


def bucket(p):
    reach = (0, 11, 18, 2, 0)[p.mode]
    brim = curves((41, 112), (30,126,22,142,18,149), (37,166,92,176,129,173),
                  (170,173,218,165,232+reach,148), (226+reach,137,213,118,210,109),
                  (149,95,76,99,41,112))
    p.shape(brim, ('#bfc5a1','#566749'))
    binding = curves((21, 149),(55,168,96,169,127,169),(163,169,213,159,230+reach,148))
    p.stroke(binding,'#6d7b54',2.8)
    p.stitches(binding,'#d2c494',6)
    top = (0, 9, 19, 4, 0)[p.mode]
    crown = curves((49,123),(54,96,58,69,61+top,57),(87+top,39,159+top,40,185+top,52),
                    (197+top,76,199,103,206,122),(186,145,74,146,49,123))
    p.shape(crown, ('#aeb990','#537051'))
    band = curves((50,112),(81,127,170,128,203,112),(204,117,205,120,205,123),
                  (179,145,79,145,49,123),(48,119,50,117,50,112))
    p.shape(band, ('#a47e56','#674730'), outline='#53473a')
    seam = curves((64+top,60),(89+top,75,165+top,72,184+top,55))
    p.stitches(seam,'#9d9e76',6)
    p.stroke(curves((66+top,57),(108+top,44,151+top,45,178+top,52)),'#b3bb91',1.45)
    p.stroke(curves((59+top,72),(62+top,87,57,97,57,106)),'#a1aa80',1.6)
    if p.mode!=4:
        p.small(77+top,92,4,'#ac986b')
        p.small(77+top,92,2,'#605c42')


def snow(p):
    far,left,right = [(-10,47,205),(-2,49,193),(1,66,184),(-4,51,194),(-10,49,203)][p.mode]
    dome=curves((36,115),(41,70,70,42,128+far,39),(176+far,36,214,62,222,104),
                 (228,130,204,145,176,144),(128,149,73,152,40,139),(36,129,35,122,36,115))
    p.shape(dome,('#8a9c99','#3b535b'))
    arch=curves((54,106),(71,62,144,47,190,65))
    p.stroke(arch,'#6a8081')
    p.stitches(arch,'#a0a9a1',10)
    trim=curves((39,119),(61,112,90,110,116,111),(159,110,190,106,221,111),
                (225,124,222,141,right+5,154),(right-1,173,right-21,173,right-24,153),
                (right-26,149,right-24,140,right-28,135),(141,137,108,142,left+22,136),
                (left+24,151,left+23,164,left+13,171),(left-17,175,41,158,38,148),(37,137,35,129,39,119))
    if p.mode==2:
        trim=curves((40,122),(59,112,94,112,104,115),(139,118,187,110,210,113),
                    (219,127,209,141,195,142),(175,146,155,141,144,143),(148,169,130,181,116,174),
                    (96,174,95,157,94,142),(72,147,52,157,43,143),(40,139,38,130,40,122))
    p.shape(trim,('#dfcfaa','#9b805e'),outline='#625445',grain=3.7)
    edge=curves((46,123),(81,116,120,118,147,118),(173,117,202,109,212,116))
    p.stitches(edge,'#ebd8b0',4)
    p.stroke(curves((53,91),(66,64,119,43,153,47)),'#839794',1.75)
    for x in (left+9,right-11) if p.mode!=2 else (121,):
        p.small(x,151,3.4,'#7b6953')
        p.small(x-.8,150,1.2,'#ccbb94')


def herringbone(p):
    peak=(0,20,28,4,0)[p.mode]
    if p.mode<3:
        visor=curves((54,122),(95,114,172+peak,116,216+peak,126),(215+peak,143,146,151,109,146),
                     (84,145,76,140,54,136),(46,132,46,126,54,122))
        p.shape(visor,('#a1815f','#503b32'))
        p.stroke(curves((69,131),(113,145,189+peak,139,207+peak,130)),'#8d6f50',1.8)
    dome=curves((32,123),(29,84,57,63,104,62),(143,55,188+peak,69,208+peak,94),
                 (219+peak,109,214+peak,126,195+peak,131),(147,149,69,145,40,135),(34,132,32,128,32,123))
    p.shape(dome,('#b79a7b','#644d3f'),grid=True)
    panel=curves((47,126),(63,105,94,78,123+peak,64),(155+peak,69,178+peak,88,195+peak,113))
    p.stroke(panel,'#7a5f4c',1.8)
    p.stitches(panel,'#baa48a',8)
    edge=curves((37,125),(61,136,104,137,138,135),(171,133,194+peak,127,204+peak,122))
    p.stroke(edge,'#ad9278',1.7)
    p.stroke(curves((57,91),(83,71,110,67,140+peak,70)),'#bfa98f',1.6)


atlas = Image.new('RGBA', (CELL*5, CELL*3))
bounds = []
for row, paint in enumerate((bucket, snow, herringbone)):
    for view in range(5):
        panel = Panel(row, view)
        paint(panel)
        sprite = panel.art.resize((CELL,CELL), Image.Resampling.LANCZOS)
        atlas.alpha_composite(sprite,(view*CELL,row*CELL))
        bounds.append(list(sprite.getchannel('A').getbbox()))
atlas.save(ROOT/'public/assets/catalog/travel-hats.webp','WEBP',quality=89,method=6,exact=True)
(ROOT/'public/travel-hat-guides.js').write_text('// Alpha bounds from paint-travel-hats.py.\nexport const hatBounds='+json.dumps(bounds,separators=(',',':'))+';\n')
