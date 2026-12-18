#!/usr/bin/env python3
"""Paint a folio of regional Japanese foods as transparent, 128 px keepsakes."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from random import Random
import runpy
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PACK = runpy.run_path(str(ROOT / 'scripts/pack-collection-sheet.py'))['pack']
INK = '#61473a'
DYES = {
    'blue': ('#e3ebe1', '#87a7a7', '#4f747c'),
    'ivory': ('#fff3ce', '#e5cc98', '#b99d71'),
    'iron': ('#85918a', '#54635d', '#3a4541'),
    'copper': ('#dfad72', '#a06344', '#724236'),
    'wood': ('#edcb92', '#bb8e53', '#825d3c'),
    'red': ('#df9986', '#a25449', '#713c39'),
    'leaf': ('#bac77a', '#748f57', '#45634a'),
    'soup': ('#f6dc96', '#d2a45f', '#ad7949'),
    'salmon': ('#fbbb7c', '#d78456', '#a65540'),
    'rice': ('#fff2d7', '#eaceb3', '#b69277'),
    'jade': ('#b0bd79', '#547e64', '#365b4c'),
    'amber': ('#e6c180', '#ca9559', '#a56840'),
    'purple': ('#be8e9e', '#946775', '#624654'),
    'darkbean': ('#ddae7a', '#a87456', '#6e493a'),
    'egg': ('#ffed9a', '#dec570', '#b89954'),
}


def build_defs():
    return ''.join(
        f'<linearGradient id="{key}" x1=".18" x2=".6" y2="1">'
        f'<stop stop-color="{shine}"/><stop offset=".58" stop-color="{body}"/>'
        f'<stop offset="1" stop-color="{base}"/></linearGradient>'
        for key, (shine, body, base) in DYES.items()
    )


def tone(color):
    return f'url(#{color})' if color in DYES else color


def path(d, color, stroke=INK, width=2.1):
    return f'<path d="{d}" fill="{tone(color)}" stroke="{stroke}" stroke-width="{width}"/>'


def ellipse(x, y, rx, ry, color, stroke=INK, width=1.8, opacity=1):
    return (
        f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{tone(color)}" '
        f'stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>'
    )


def rotated(content, degrees, x, y):
    return f'<g transform="rotate({degrees} {x} {y})">{content}</g>'


def shadow(x=120, y=183, rx=90, ry=8):
    return ellipse(x, y, rx, ry, '#594335', 'none', opacity=.21)


def bowl(color, inside, x=120, y=112, w=87, h=33, depth=46):
    base = (f'M{x-w} {y}Q{x-w+6} {y+depth} {x-40} {y+depth+8}'
            f'Q{x} {y+depth+19} {x+40} {y+depth+8}'
            f'Q{x+w-9} {y+depth} {x+w} {y}Z')
    shine = (f'M{x-w+11} {y+19}Q{x-w+24} {y+depth-1} {x-33} {y+depth+4}'
             f' M{x+w-28} {y+depth-5}l8 -8')
    return (shadow(x, y+depth+11, w*.9)+path(base, color)+
            path(shine, 'none', '#fae9bc', 2.6)+
            ellipse(x, y, w, h, color)+
            ellipse(x, y+1, w-9, h-6, inside, '#7b6251', 1.45))


def tray(color='wood', inside='ivory', rim=INK):
    return (shadow()+path('M22 94L158 70Q174 69 187 80L218 121L211 150Q210 158 199 162'
                          'L75 185Q61 187 49 175L20 137Z', color)+
            path('M22 94L158 70Q174 69 187 80L218 121Q222 129 207 132L72 157Q61 160 52 149Z', color)+
            path('M35 101L161 79Q171 77 179 85L205 120L72 146Q64 148 58 142Z', inside, rim, 1.5)+
            path('M55 154L61 167M91 156L203 135', 'none', '#f0c797', 1.75))


def tile(x, y, w, h, color, depth=9, angle=0):
    top = f'M{x} {y}l{w} -9l15 {h}l{-w} 10Z'
    front = f'M{x+15} {y+h}l{w} -10v{depth}l{-w} 10Z'
    side = f'M{x} {y}l15 {h}v{depth}l-15 {-h}Z'
    design = path(top,color)+path(front,color,'#74513e',1.3)+path(side,color,'#856046',1.3)
    design += path(f'M{x+9} {y+4}l{w-10} -8','none','#f3dfac',1.3)
    return rotated(design,angle,x+w/2,y+h/2)


def topping(points, color, radius=4, seed=39):
    random = Random(seed)
    return ''.join(
        ellipse(x, y, radius*random.uniform(.75,1.25), radius*random.uniform(.56,.9),color,'#8c5f45',.65)+
        ellipse(x-radius*.28,y-radius*.27,radius*.17,radius*.14,'#ffe7b0','none',opacity=.75)
        for x,y in points
    )


def leaf(x, y, size, angle=0, color='leaf'):
    form = f'M{x} {y}q{-size*.52} {-size*.52} 0 {-size}q{size*.5} {size*.58} 0 {size}Z'
    vein = f'M{x} {y-2}v{-size*.87}m0 {size*.44}l{-size*.14} {-size*.16}m{size*.14} {size*.34}l{size*.16} {-size*.2}'
    return rotated(path(form,color,'#566549',1.35)+path(vein,'none','#d5d19b',1.35),angle,x,y)


def fish(x, y, angle, color='salmon'):
    shape=(path(f'M{x-23} {y+5}Q{x-6} {y-20} {x+24} {y-8}l13 16Q{x+9} {y+19} {x-23} {y+5}Z',color)+
           path(f'M{x-15} {y+4}q20 -13 34 -11M{x-6} {y+8}q17 -12 33 -12M{x+8} {y+10}l25 -12',
                'none','#fae4b2',1.8))
    return rotated(shape,angle,x,y)


def grains(x,y,rx,ry,color,n,seed):
    random=Random(seed)
    dots=[]
    while len(dots)<n:
        dx=random.uniform(-rx,rx)
        dy=random.uniform(-ry,ry)
        if (dx/rx)**2+(dy/ry)**2<=1:
            dots.append(ellipse(round(x+dx,1),round(y+dy,1),random.uniform(1.1,2.8),random.uniform(.8,1.55),
                                color,'none',opacity=random.uniform(.55,.95)))
    return ''.join(dots)


def ichigoni():
    art=bowl('blue','ivory',120,120,87,34,40)
    art+=ellipse(119,118,70,24,'#e3c888','#d2ae72',1)
    art+=fish(149,120,-8,'ivory')+fish(106,104,17,'ivory')
    art+=topping([(76,113),(83,120),(95,125),(89,132),(71,124),(76,130)],'salmon',5)
    return art+leaf(132,127,24,38)+leaf(135,125,20,77)


def sushiko():
    art=bowl('wood','purple',120,109,84,32,54)
    art+=path('M45 138Q119 164 192 137m-145 9q68 28 144 0M60 160Q123 180 178 157','none','#69574c',2.0)
    art+=grains(118,111,70,24,'#f5bfaa',150,1)+grains(120,111,66,21,'#583e55',39,18)
    return art+path('M79 110l13-7m59 16l17-5m-58 9l14-6','none','#dba5ad',2)


def harako():
    art=tray('blue','rice','#4f7773')
    art+=fish(83,115,17)+fish(112,102,17)+fish(144,92,12)+fish(160,113,20)
    art+=topping([(90,131),(105,127),(119,125),(135,118),(125,132),(143,127),(99,137),(152,122)],'#d78443',4.5,41)
    return art+grains(81,123,17,8,'#f4dfbd',47,5)+grains(156,97,18,6,'#f0dab8',32,6)


def sasamaki():
    art=shadow(120,186,82,8)+path('M20 142Q43 123 106 122Q149 121 193 145L186 164Q122 189 30 167Z','wood')
    art+=path('M21 146Q115 182 184 146m-156 10q81 26 156 0','none','#edca89',2)
    for x,y,a in [(69,135,-27),(125,130,17),(162,141,47)]:
        shape = path(f'M{x-34} {y+5}L{x+5} {y-62}Q{x+18} {y-53} {x+26} {y+6}Q{x-8} {y+33} {x-34} {y+5}Z','leaf')
        shape += path(f'M{x-24} {y+11}Q{x+4} {y-12} {x+5} {y-57}M{x-23} {y-5}Q{x} {y+15} {x+25} {y-1}',
                      'none','#e1cea3',2.15)
        art+=rotated(shape,a,x,y)
    return art


def dongarajiru():
    art=shadow(120,185,91)+path('M44 127Q20 104 15 123Q14 145 51 145M194 125Q223 99 231 119Q236 141 193 146','iron')
    art+=bowl('iron','soup',123,122,80,34,43)
    art+=fish(142,123,-24,'blue')
    art+=tile(66,111,22,12,'ivory',6)+tile(93,122,20,10,'ivory',5)
    return art+leaf(173,133,24,30)+topping([(171,121),(84,108),(111,112),(106,108)],'leaf',2)


def igoneri():
    art=shadow()+path('M29 137L70 103L204 99L223 138L208 160L65 174Z','blue')
    art+=path('M29 137L70 103L204 99L223 138L76 157Z','ivory')
    for x,y,a in [(57,124,-18),(88,116,-14),(117,110,-10),(148,103,-4)]:
        art+=tile(x,y,42,18,'jade',7,a)
    return art+path('M56 131l26-10m18 6l24-7m8 0l27-8m9 0l26-3','none','#acc7a0',2.2)+leaf(203,129,26,55)


def noppe():
    art=bowl('red','soup',120,121,81,32,41)
    art+=rotated(ellipse(171,76,53,23,'red')+path('M121 76Q172 49 220 77M145 81L199 81','none','#e6b089',1.5)+
                 ellipse(171,61,13,7,'wood'),-13,171,78)
    for x,y,w in [(67,113,19),(89,122,16),(116,111,22),(144,123,24),(158,109,18)]:
        art+=tile(x,y,w,11,'ivory' if x<140 else 'salmon',5)
    return art+topping([(83,133),(103,120),(121,132),(165,133),(172,123)],'leaf',3.5)


def kone():
    art=shadow(110,182,92)+path('M162 122l50-57q8-7 13 1l-48 77Z','wood')
    art+=bowl('iron','iron',103,127,77,33,21)
    for x,y,a in [(62,122,-23),(116,109,5),(138,134,19),(92,141,-5)]:
        art+=rotated(ellipse(x,y,28,13,'amber')+ellipse(x-4,y-3,18,6,'soup','#a96e53',1)+
                     grains(x,y,20,8,'#92624c',14,x),a,x,y)
    return art


def koikoku():
    art=shadow()+path('M45 119Q-6 103 25 140Q36 147 53 141M200 116Q237 98 232 129Q225 150 194 146','copper')
    art+=bowl('copper','soup',121,124,82,33,49)
    art+=fish(98,119,14,'blue')+fish(146,129,-13,'blue')
    art+=path('M58 103Q107 86 179 107M72 134Q117 145 170 135','none','#f0c68f',1.3)
    return art+leaf(165,132,27,60)+leaf(73,125,25,-63)


def barazushi():
    art=tray('wood','rice')
    art+=path('M58 98l95-16q14-1 20 10l25 26-118 23Z','rice','#896248',1.8)
    for y in (98,110,122):
        for x in (75,100,126,151):
            k=(x-100)/9
            art+=ellipse(round(x+(y-108)*.45,1),round(y-k,1),7,3.4,'darkbean' if (x+y)%3 else 'egg','#aa7756',.75)
    art+=path('M152 74L185 64L212 71L184 80Z','wood')+path('M184 80L212 71L211 100L184 106Z','amber')
    return art+leaf(102,123,15,63)+leaf(133,112,15,58)


def goma():
    art=shadow(120,175,85,7)+path('M27 136L67 112L143 102L212 121L200 149L101 167Z','blue')
    art+=path('M36 134L73 121L149 112L204 124L101 155Z','ivory')
    art+=tile(75,93,64,29,'ivory',21,-6)+tile(131,109,39,19,'ivory',16,-8)
    art+=grains(111,111,19,7,'#79644e',40,91)
    return art+leaf(170,127,28,77)+leaf(174,129,24,94)


def shouyu():
    art=shadow()+path('M24 116Q46 100 85 99Q155 92 173 135L156 167Q89 180 41 158Z','wood')
    for y in range(119,164,7):
        art+=path(f'M36 {y}Q98 {y+21} 153 {y+3}','none','#9b734e',1.6)
    points=[(x,y) for y,xs in [(115,[59,76,94,113,131]),(127,[50,68,86,106,124,143]),(140,[60,80,98,118,139]),(150,[76,97,118])] for x in xs]
    art+=topping(points,'darkbean',8.8,82)
    art+=path('M150 156l60-77q8-8 16 1l-56 83Q152 178 150 156Z','ivory')
    return art+topping([(170,145),(174,153),(183,148)],'darkbean',7,53)


def fukumen():
    art=tray('red','ivory')
    shapes = [
        ('M43 102L95 92L127 112L66 126Z','egg',(80,109,20,7)),
        ('M95 92L154 82L174 102L127 112Z','salmon',(134,97,21,6)),
        ('M66 126L127 112L153 133L82 146Z','rice',(104,131,20,7)),
        ('M127 112L174 102L199 121L153 133Z','leaf',(163,118,19,6))
    ]
    for index,(d,color,(x,y,rx,ry)) in enumerate(shapes):
        art+=path(d,color,'#9c775a',1.15)+grains(x,y,rx,ry,'#faefca',75,51+index)
    return art


def imotaki():
    art=shadow()+path('M32 111Q44 57 115 59Q190 54 210 118','none','#485c51',7)
    art+=bowl('iron','soup',122,125,95,35,41)
    points=[(x,y) for x,y in [(66,124),(80,110),(99,130),(124,115),(146,132),(161,116),(183,129)]]
    for x,y in points:
        art+=ellipse(x,y,11,8,'ivory','#9c7b5d',1.4)+ellipse(x-3,y-2,4,2,'#fff2c8','none')
    return art+leaf(126,139,22,-38)+leaf(169,136,23,45)+topping([(99,113),(150,110),(116,133)],'amber',3.4)


def okyuto():
    art=shadow(119,176,89)+path('M27 117Q106 78 198 111Q237 137 187 159Q116 184 43 151Q18 140 27 117Z','ivory')
    art+=path('M25 118Q72 84 163 99Q213 107 216 131Q201 151 132 156Q57 155 28 138Q19 130 25 118Z','ivory')
    art+=path('M30 121Q78 93 143 105Q186 107 208 127M33 138Q91 164 181 145','none','#a47c59',2.7)
    for x,y,a in [(49,125,9),(64,116,-12),(79,129,7),(96,120,21),(109,122,-4),(126,130,8),(146,119,-17)]:
        ribbon=path(f'M{x} {y}q16 -11 28 -4q12 7 31 -1l3 6q-20 7-32 1q-10-6-26 2Z','jade','#516246',1.05)
        ribbon+=path(f'M{x+4} {y+1}q13 -9 25 -3q13 5 24 0','none','#bdc08a',1.35)
        art+=rotated(ribbon,a,x,y)
    art+=topping([(158,109),(166,107),(171,109),(174,112),(169,113)],'soup',3.1,43)
    return art+grains(117,126,55,11,'#d7bc8e',31,42)


def keihan():
    art=shadow()+bowl('ivory','rice',96,126,70,31,40)
    art+=path('M175 72Q196 67 209 85L215 138Q202 160 177 147L169 103L153 92Z','copper')
    art+=path('M203 91Q228 78 232 102Q236 123 209 131M157 90l12 13','none','#945a43',6)
    art+=ellipse(192,76,21,8,'iron','#704737',2)
    for angle,col in [(-24,'egg'),(15,'salmon'),(55,'jade'),(97,'rice')]:
        art+=rotated(path('M97 123q-3 -27 -23 -24q-17 2-16 12q10 14 39 12Z',col,'#a28362',1.2)+
                     path('M64 104l22 13m-15-16l18 12','none','#f7e5b5',1.4),angle,96,126)
    return art+topping([(89,127),(97,125),(104,127),(96,133)],'amber',2.8,7)


def akumaki():
    art=shadow()+path('M23 138Q58 104 109 97Q188 93 217 130Q181 165 121 171Q54 174 23 138Z','leaf')
    for x,y,angle in [(90,112,-28),(121,100,-18)]:
        case=path(f'M{x-17} {y+19}l-4-83q14-12 35-2l14 77q-17 19-45 8Z','wood')
        case+=path(f'M{x-21} {y-55}Q{x+3} {y-62} {x+16} {y-59}M{x-18} {y-22}l40 -2M{x-16} {y+11}l41 -3',
                   'none','#ead5a0',2.65)
        art+=rotated(case,angle,x,y)
    art+=tile(120,131,53,17,'amber',9,-7)+tile(134,114,53,17,'amber',9,-7)
    return art+grains(162,131,22,7,'#fde1a8',44,4)


def gomadashi():
    art=shadow()+path('M45 82Q36 92 38 137Q38 166 81 176Q123 185 150 161Q159 133 140 89Z','blue')
    art+=path('M52 102Q58 119 52 147M136 103Q147 130 139 156','none','#e6efe1',2.5)
    art+=ellipse(95,91,55,22,'blue')+ellipse(95,91,46,16,'darkbean')
    art+=grains(95,89,39,10,'#ebd29c',90,777)
    art+=rotated(path('M120 141L216 125Q226 131 217 141L144 159Q129 190 105 178Q85 165 120 141Z','wood')+
                 ellipse(112,163,18,10,'darkbean')+grains(115,160,13,7,'#f0d9a4',28,67),-12,153,148)
    return art


def tsubon():
    art=bowl('copper','soup',109,126,76,31,54)
    art+=path('M58 161Q104 194 159 163','none','#c59569',2.5)
    for x,y,col in [(61,120,'ivory'),(83,126,'leaf'),(110,115,'salmon'),(132,128,'ivory'),(155,114,'jade')]:
        art+=tile(x,y,16,9,col,5)
    art+=path('M172 96L205 73Q219 76 217 88L185 115Q174 128 155 119Z','wood')
    return art+topping([(94,139),(152,137),(121,137),(81,139)],'purple',3.5)


def hiyajiru():
    art=bowl('blue','ivory',91,132,65,28,38)
    for x,y in [(47,128),(65,119),(85,132),(108,121),(121,137)]:
        art+=ellipse(x,y,10,7,'leaf')+ellipse(x,y,7,4.5,'ivory','#80a36d',.9)
    art+=tile(71,134,17,9,'rice',4)+tile(104,134,19,9,'rice',4)+leaf(81,120,20,42)
    art+=path('M155 102Q144 95 149 82L165 67Q181 55 205 67Q209 90 214 115Q205 141 181 134Z','blue')
    art+=ellipse(187,75,19,9,'ivory')
    art+=path('M146 85Q162 87 156 104Q142 115 144 129','none','#c9a578',4)
    return art


DRAWINGS = [ichigoni,sushiko,harako,sasamaki,dongarajiru,igoneri,noppe,kone,koikoku,barazushi,goma,shouyu,
            fukumen,imotaki,okyuto,keihan,akumaki,gomadashi,tsubon,hiyajiru]


def render(draw, number, temp):
    svg = temp / f'{number}.svg'
    target = temp / f'{number}.png'
    svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 240 240">'
                   f'<defs>{build_defs()}</defs><g stroke-linecap="round" stroke-linejoin="round">{draw()}</g></svg>')
    subprocess.run(['inkscape',str(svg),'--export-filename='+str(target)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    raw = np.array(Image.open(target).convert('RGBA')).astype(float)
    rng = np.random.default_rng(59 + number)
    coarse = Image.fromarray(rng.integers(20,220,(82,82),dtype=np.uint8)).resize(raw.shape[:2],Image.Resampling.BICUBIC)
    tint = rng.normal(0,2.25,raw.shape[:2])+(np.asarray(coarse).astype(float)-120)*.11
    raw[:,:,:3] += tint[:,:,None]
    return Image.fromarray(np.uint8(np.clip(raw,0,255)),'RGBA')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ROOT/'public/assets/catalog')
    parser.add_argument('--review',type=Path)
    args=parser.parse_args()
    output=args.output
    output.mkdir(parents=True,exist_ok=True)
    results={}
    with TemporaryDirectory() as directory:
        temp=Path(directory)
        with ThreadPoolExecutor(max_workers=5) as pool:
            frames=list(pool.map(lambda item:render(item[1],item[0],temp),enumerate(DRAWINGS)))
        for start in range(0,len(frames),16):
            group=frames[start:start+16]
            grid=Image.new('RGBA',(1536,1536))
            for i,frame in enumerate(group):
                grid.paste(frame,(i%4*384,i//4*384))
            sheet,guides=PACK(grid,range(len(group)),{},4)
            sheet=sheet.crop((0,0,512,128*((len(group)+3)//4)))
            name=f'regional-table-folio-{start//16+1:02}'
            sheet.save(output/(name+'.webp'),quality=93,method=5)
            results[name]=guides[:len(group)]
        if args.review:
            canvas=Image.new('RGB',(768,128*4),'#f5e9d3')
            for i,frame in enumerate(frames):
                frame.thumbnail((120,120),Image.Resampling.LANCZOS)
                canvas.paste(frame,((i%6)*128,(i//6)*128),frame)
            canvas.save(args.review,quality=93)
    print(json.dumps(results,separators=(',',':')))


if __name__=='__main__':
    main()
