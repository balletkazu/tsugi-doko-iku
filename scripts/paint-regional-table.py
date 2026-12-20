#!/usr/bin/env python3
"""Draw pocket-size regional dishes and a folklore scene, then pack the approved crops."""
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
from xml.sax.saxutils import escape
import json
import subprocess

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK = '#573e2c'

DEFS = """
  <linearGradient id="green" x2="0.7" y2="1"><stop stop-color="#c3c375"/><stop offset=".55" stop-color="#788844"/><stop offset="1" stop-color="#435d3c"/></linearGradient>
  <linearGradient id="tofu" x2=".7" y2="1"><stop stop-color="#efc26b"/><stop offset=".6" stop-color="#bb753d"/><stop offset="1" stop-color="#914b2a"/></linearGradient>
  <linearGradient id="cream" x2=".55" y2="1"><stop stop-color="#ffedba"/><stop offset=".65" stop-color="#d3ad67"/><stop offset="1" stop-color="#be8b48"/></linearGradient>
  <linearGradient id="plate" x2=".35" y2="1"><stop stop-color="#fff0d3"/><stop offset="1" stop-color="#aab0a9"/></linearGradient>
  <linearGradient id="water" x2=".1" y2="1"><stop stop-color="#4e7462"/><stop offset=".55" stop-color="#7ca696"/><stop offset="1" stop-color="#4a797d"/></linearGradient>
  <linearGradient id="wood" x2=".52" y2="1"><stop stop-color="#d7a471"/><stop offset="1" stop-color="#805c42"/></linearGradient>
  <linearGradient id="earth" x2=".52" y2="1"><stop stop-color="#aa8554"/><stop offset="1" stop-color="#664d32"/></linearGradient>
  <clipPath id="land"><path d="M17 122 C38 93 62 81 84 89 C98 83 115 82 132 83 C161 70 200 80 218 98 C236 115 234 141 202 155 C144 183 59 182 30 160 Q11 146 17 122Z"/></clipPath>
"""

def path(d, fill, stroke=INK, width=2, opacity=1):
    return f'<path d="{escape(d)}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>'


def ell(x, y, rx, ry, fill, opacity=1, stroke='none'):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" opacity="{opacity}" stroke="{stroke}" stroke-width="1.7"/>'


def marks(seed, count, bounds, color, length=3, opacity=.24):
    x0, y0, x1, y1 = bounds
    rng = Random(seed)
    lines = []
    for _ in range(count):
        x, y = rng.randrange(x0, x1), rng.randrange(y0, y1)
        lines.append(path(f'M{x} {y}l{rng.randint(1,length)} {-rng.randint(0,3)}','none',color,.8,opacity))
    return ''.join(lines)


def leaf_plate():
    return ell(111,157,89,12,'#4a3028',.19)+path('M14 139Q24 111 70 96Q153 66 219 113Q207 151 142 165Q72 181 14 139Z','url(#green)')+path(
        'M22 139Q90 139 197 113 M54 137l12-17m-6 20l31 16m3-24 9-21m8 19 29 13m1-21 16-13m9 9 16 7','none','#d0c780',1.8,.75)


def sack(d, seed, b):
    return path(d,'url(#tofu)')+f'<clipPath id="skin{seed}">{path(d,"white","none")}</clipPath><g clip-path="url(#skin{seed})">'+marks(seed,120,b,'#744625')+marks(seed+400,75,b,'#ffe2a3',4,.72)+'</g>'


def itadaki():
    a = 'M76 113Q90 67 121 46Q144 44 192 104Q207 125 182 131L103 139Q76 138 76 113Z'
    b = 'M30 134Q41 105 57 84Q74 62 100 95L141 134Q145 151 130 154Q83 164 49 154Q31 151 30 134Z'
    return leaf_plate()+sack(a,3,(77,44,198,139))+sack(b,27,(29,77,144,160))+path(
        'M38 134Q58 149 89 145Q104 144 123 141M99 87Q109 53 123 53Q147 57 161 81','none','#efd19b',2.7,.85
    )+path('M43 148Q64 158 105 152M143 124Q165 125 188 116','none','#7b4b2b',1.8,.75)


def noodles():
    a=ell(125,158,88,13,'#4a3028',.2)
    a+=path('M22 107C20 131 50 163 108 171C171 175 217 153 225 116Z','url(#plate)')
    a+=ell(124,114,101,43,'url(#plate)',1,INK)
    a+=ell(124,114,87,35,'#cbd3c6',1,'#466667')+ell(125,110,74,30,'#d9cba4')
    cords=[
        'M60 117C70 85 162 86 167 102Q174 113 144 112Q120 111 100 123Q117 134 182 113L195 122C176 141 118 144 92 130Q68 117 139 102Q92 96 73 123Z',
        'M53 104Q70 76 116 74C161 73 168 91 145 99Q126 104 113 107Q104 115 152 120Q168 120 186 107L198 115C182 131 147 135 110 126Q84 120 95 104Q101 93 127 90Q92 88 72 113Z',
        'M72 127Q79 115 110 114Q159 112 161 101Q160 94 137 92Q120 92 110 99L88 94Q112 74 157 82Q182 86 180 103Q178 126 116 128L84 136Z',
    ]
    for i,d in enumerate(cords):
        a+=path(d,'url(#cream)','#8a6141',1.5)
        a+=f'<clipPath id="d{ i }">{path(d,"white","none")}</clipPath><g clip-path="url(#d{i})">'+marks(84+i,115,(50,75,204,141),'#987047',1,.4)+'</g>'
    a+=path('M50 132Q99 163 168 148M190 144l9-5M41 125l6 5','none','#71878a',2,.8)
    return a


def mehari():
    a=leaf_plate()
    parcels=[
        'M107 49Q141 44 176 69Q205 88 193 119Q185 143 144 143Q111 143 88 118Q72 90 81 72Q90 55 107 49Z',
        'M53 77Q82 70 107 84Q133 102 130 126Q127 157 97 161Q61 165 39 144Q23 130 26 107Q30 85 53 77Z',
    ]
    veins=[
        'M105 52Q133 73 147 94Q169 117 187 122M116 63q17-1 28 2m-17 15q23 0 37 6m-25 5q-4 17 2 31m19-16q12 1 21 0',
        'M49 81Q64 106 104 113L124 123M61 99q-17 1-27 12m40-6q-9 24 7 44m9-39q4-14 14-19m2 24q-2 14 15 19',
    ]
    for i,(d,vein) in enumerate(zip(parcels,veins)):
        a+=path(d,'url(#green)')+path(vein,'none','#ddcf8a',2.2,.79)
        a+=f'<clipPath id="veg{i}">{path(d,"white","none")}</clipPath><g clip-path="url(#veg{i})">'+marks(13+i,115,(24,49,200,163),'#344c32',4,.36)+marks(43+i,65,(24,49,200,163),'#e4d68e',4,.56)+'</g>'
    a+=path('M65 86Q89 86 101 94M42 110Q34 127 47 140M119 53Q150 55 166 68','none','#ded1a1',1.9,.85)
    return a


def kappa_pool():
    rng=Random(7150)
    a=ell(123,163,105,16,'#4b372a',.2)
    a+=path('M17 123 C40 87 181 70 218 98 C238 115 241 146 215 160 C179 182 71 191 30 169 Q8 153 17 123Z','url(#earth)')
    a+=path('M17 122 C38 93 62 81 84 89 C98 83 115 82 132 83 C161 70 200 80 218 98 C236 115 234 141 202 155 C144 183 59 182 30 160 Q11 146 17 122Z','url(#water)')
    a+='<g clip-path="url(#land)">'+marks(413,140,(22,85,226,165),'#e6ebbc',13,.5)
    a+=path('M13 119Q51 131 84 105T151 92Q185 99 218 93L229 67L39 60Z','url(#green)','#425137',1.45)
    a+=path('M13 143Q54 135 91 148Q135 165 177 140Q210 118 236 119L245 171L13 186Z','url(#green)','#59664a',1.5)
    for x,y in [(27,140),(45,138),(64,143),(84,149),(115,157),(144,155),(165,146),(188,133),(207,123),(218,120)]:
        a+=ell(x,y,rng.randrange(5,10),rng.randrange(2,5),'#baa687',1,'#5f5d4b')
    a+='</g>'
    for x,y in [(31,118),(54,111),(176,87),(187,83),(199,91),(210,94),(93,158),(209,136),(224,124)]:
        for _ in range(14):
            dx,dy=rng.randrange(-10,12),rng.randrange(-9,5)
            a+=ell(x+dx,y+dy,rng.randrange(2,5),rng.randrange(2,5),rng.choice(['#6e873f','#9c9d55','#9ca952','#506b3e','#cfc077']),.94)
    a+=path('M61 119Q93 89 152 106L180 118Q119 103 69 128Z','url(#wood)')+path(
        'M62 112Q113 78 175 108M63 119l-4-20m23 11-3-23m24 15V79m23 23 1-20m23 24 3-18m20 26 2-17',
        'none','#6c4f39',3.2
    )+path('M62 110Q113 76 175 106','none','#d2aa79',1.6)
    a+=path('M55 142q16 4 29 1m68-11q12-4 26-6m-51 14q9-2 18-2M184 148q15-7 26-9','none','#c1d1aa',1.2,.85)
    return a


def render(fragment, target, seed):
    source = target.with_suffix('.svg')
    source.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="464" height="464" viewBox="-10 0 252 232"><defs>{DEFS}</defs><g stroke-linecap="round" stroke-linejoin="round">{fragment}</g></svg>')
    subprocess.run(['inkscape',str(source),'--export-filename='+str(target)],check=True,stdout=subprocess.DEVNULL)
    raw=np.asarray(Image.open(target).convert('RGBA')).astype(float)
    noise=np.random.default_rng(seed).normal(0,2.4,raw.shape[:2])
    grains=Image.fromarray(np.random.default_rng(seed+50).integers(20,220,(90,90),dtype=np.uint8)).resize(raw.shape[:2],Image.Resampling.BICUBIC)
    raw[:,:,:3]+= (noise+(np.asarray(grains).astype(float)-120)*.085)[:,:,None]
    return Image.fromarray(np.uint8(np.clip(raw,0,255)),'RGBA')


def main():
    with TemporaryDirectory() as temp:
        pathdir=Path(temp)
        grid=Image.new('RGBA',(1856,1856))
        for slot,draw in enumerate([itadaki,noodles,mehari,kappa_pool]):
            grid.paste(render(draw(),pathdir/f'{slot}.png',361+slot),(slot*464,0))
        source=pathdir/'art.png'
        grid.save(source)
        output=ROOT/'public/assets/catalog/regional-heritage-table.webp'
        script=ROOT/'scripts/pack-collection-sheet.py'
        guides=pathdir/'crops.json'
        subprocess.run(['python',str(script),str(source),str(output),str(guides),'--key','alpha','--slots','0,1,2,3'],check=True)
        print(json.dumps(json.loads(guides.read_text()),separators=(',',':')))


if __name__=='__main__':
    main()
