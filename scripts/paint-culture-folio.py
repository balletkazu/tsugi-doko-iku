#!/usr/bin/env python3
"""Paint original culture-folio miniatures and pack sixteen per optional sheet."""
import json
import subprocess
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK = '#593f32'
DYES = {
    'wood': ('#ebba77','#ac6d3f','#704631'), 'leather': ('#cf9461','#9c654b','#644339'),
    'brass': ('#fae0a2','#bd9150','#68553a'), 'stone': ('#ede0c1','#ae9e83','#655b53'),
    'moss': ('#d3c883','#878c58','#4d6844'), 'water': ('#d4dcaf','#84ada3','#567b7d'),
    'paper': ('#fff1cf','#e8cba0','#b08866'), 'cream': ('#fff5dd','#ebd8a8','#b18b60'),
    'lacquer': ('#d37a59','#a24b41','#6d3935'), 'blue': ('#a7bfab','#627f82','#41525e'),
    'plum': ('#d5b0ae','#a4697e','#6c485f'), 'gold': ('#fff0b8','#edb768','#b4763f'),
    'leaf': ('#d6cb80','#819557','#435e43'), 'tea': ('#c9ab72','#9f7954','#695235'),
    'glaze': ('#fcf2d6','#c5c7b3','#819792'), 'fish': ('#e48465','#b75c50','#7a4740'),
}
DEFS = ''.join(
    f'<linearGradient id="{name}" x1="0" y1="0" x2=".74" y2="1">'
    + ''.join(f'<stop offset="{offset}" stop-color="{color}"/>' for offset,color in zip((0,.62,1),colors))
    + '</linearGradient>' for name,colors in DYES.items()
)


def fill(color):
    return f'url(#{color})' if color in DYES else color


def path(d, color, stroke=INK, weight=1.6, alpha=1):
    return f'<path d="{d}" fill="{fill(color)}" stroke="{stroke}" stroke-width="{weight}" opacity="{alpha}"/>'


def line(d, color='#ede0bb', weight=1.25, alpha=.9):
    return path(d,'none',color,weight,alpha)


def ell(x,y,rx,ry,color,stroke='none',weight=1.5,alpha=1):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill(color)}" stroke="{stroke}" stroke-width="{weight}" opacity="{alpha}"/>'


def grain(seed, count, box, colors, alpha=.37):
    random=Random(seed)
    l,t,r,b=box
    return ''.join(ell(round(random.uniform(l,r),1),round(random.uniform(t,b),1),
        round(random.uniform(.26,1.45),1),round(random.uniform(.2,.95),1),
        random.choice(colors),alpha=alpha) for _ in range(count))


def shadow(x=115,y=171,rx=86):
    return ell(x,y,rx,7,'#574439',alpha=.23)+ell(x,y+1,rx*.89,4,'#574439',alpha=.19)


def clip(key,d,body):
    return f'<clipPath id="{key}">{path(d,"white","none")}</clipPath><g clip-path="url(#{key})">{body}</g>'


def garden():
    land='M16 127Q28 103 65 94T140 89Q200 88 213 117Q225 142 196 154T98 177Q28 171 16 147Z'
    a=shadow()+path(land,'stone')+path('M20 127Q36 101 88 100Q142 76 197 103Q231 130 199 146Q158 171 94 167Q34 170 20 143Z','moss')
    a+=path('M31 127Q59 106 100 106Q145 87 188 109Q210 124 184 142Q149 159 103 154Q67 166 36 148Q25 138 31 127Z','water')
    a+=line('M43 136q50-5 77-9m19 15q23-4 36-10M56 148q17 4 31 0M103 115q20 1 34-4', '#e7e7b8',2)
    a+=clip('garden',land,grain(3,140,(16,88,217,173),('#758456','#eedda3','#4d7066')))
    a+=path('M168 118l-16-5 3-20 9-17 10 18 8 22z','stone')+path('M189 116l-12 1-2-9 8-22 11 13 8 13z','#b7b092')
    a+=path('M98 103l8-12 9 1 7 11-10 5z','#9f9475')
    a+=line('M98 104l14 4 12-5M151 129q12 2 27-2','#ebe4b4',1.1)
    return a


def reel():
    a=shadow()+path('M37 164l4-18 149-4 10 14-12 15-149 2z','wood')
    a+=path('M55 151V77l13-3v78M162 149V66l13-5v88','wood')+path('M53 77l11-11 113-10 5 10L65 81Z','brass')
    a+=ell(147,102,47,45,'wood',INK,2)+ell(147,102,39,37,'#d4b383',INK,2)
    for x,y in [(146,68),(169,77),(183,104),(172,130),(146,138),(122,129),(110,102),(121,78)]:
        a+=line(f'M148 104L{x} {y}','#795039',3)
    a+=ell(147,102,8,8,'brass',INK)
    a+=path('M46 95l-13-5 9-15 26 2 8 12-10 10z','cream')+path('M80 127l-11 4-4-16 12-8 14 10-4 11z','cream')
    a+=line('M55 85q26-7 40-18L154 59M77 121q28-30 62-9','#fff4c6',1.4)
    return a


def gold_pan():
    a=shadow()+path('M38 111Q48 146 74 159Q125 177 175 150L196 113Z','leather')
    a+=ell(116,108,79,42,'wood',INK,2)+ell(116,107,64,32,'tea',INK,1.5)
    a+=path('M55 108Q86 98 112 107T171 107Q166 132 125 137Q78 142 57 118Z','water','#685f48',1.2)
    a+=line('M80 117q25-6 47 2m-30 7q26 1 41-4m-5 9 18-5','#d1d5a5',1.6)
    for x,y,size in [(83,116,5),(97,127,5),(110,122,8),(130,124,7),(148,112,4),(103,134,4),(128,132,3)]:
        a+=path(f'M{x-size} {y}l{size} -{size} {size+2} 3 -2 6 -{size+4} 2z','gold','#946b42',.8)
    a+=line('M46 121Q94 159 169 136M56 90Q100 62 150 77','#f4cf90',1.7,.7)
    return a


def mine_lamp():
    a=shadow(115,171,53)+path('M89 58Q80 22 111 20Q146 22 144 54L134 64 131 52Q132 31 111 31Q92 33 99 56Z','brass')
    a+=path('M82 74l10-26h36l14 26-9 15H93Z','wood')+path('M76 86l17-13h41l17 13-8 67-18 16H99l-15-16Z','brass')
    a+=path('M92 94l7-7h28l10 8-6 44-11 9h-17l-8-7Z','#75543e',INK)
    a+=ell(115,119,14,24,'gold',alpha=.85)+path('M116 101q-19 24-3 35q15-7 3-35z','#fff2be','#eab56d',.7)
    a+=line('M102 88l7 57m14-57-6 57M85 93l7 61M137 146l7-53','#e5c086',2)
    a+=path('M82 158q34 13 63 0l2 11-14 8h-33l-21-9z','wood')
    return a


def fortress():
    d='M27 142L32 91l14-30 52-23 53 8 44 39 14 58-25 20-53-9-26 7-51 1z'
    a=shadow()+path(d,'stone',INK,2)
    a+=clip('fortress',d,grain(834,165,(25,42,213,158),('#827566','#e5d3ab','#6d7057'),.56))
    a+=path('M85 155l-4-37q3-44 40-48q38 6 35 47l-8 37-14 1q8-39 2-52q-6-11-17-13q-17 9-18 27l4 40z','#a89475')
    a+=path('M104 152q-9-39 7-56q10-11 20 4q8 19-1 53Z','#44493f')
    a+=line('M35 102q15-5 45-19m-48 35h30l15-9M48 77l48-19 58 3 33 29M151 79l36 14 13 29M159 111l37 9M150 132l52 7M78 111l-22 32m113-49 20 32 M49 60l19 22m6-35 10 25m65-33 5 24','#726653',1.6)
    a+=line('M36 94l13-29 46-22 50 5m25 14 31 26','#f3e5bd',2,.83)
    return a


def school_desk():
    a=shadow()+path('M38 115l145-9 18 22-10 16-155 2-17-14z','wood')
    a+=path('M40 138l15 3-1 27-13 3ZM172 140l15-2 1 26-14 7Z','wood')
    a+=path('M53 108l23-18 87-2 17 28-104 13z','paper')
    a+=path('M96 89l17-9 24 6 6 17-29 13-24-5z','paper')
    a+=line('M62 113q17 5 43 0m12-8 38-7m-56-7 12 3m6-6 14 3m-13 5 15 1','#806a59',1.35)
    a+=path('M55 101l80-64 7 2-81 67-13 4z','wood')+path('M49 106l-10 10 18-6z','#51413e')
    a+=path('M149 125l12-15 27 3 4 13-21 7z','blue')+ell(173,122,12,3,'#4a4b46')
    return a


def float_fish():
    a=shadow()+path('M31 148l146-7 15 21-8 10H42l-13-11Z','wood')
    for x in (63,160):
        a+=ell(x,168,12,10,'wood',INK)+ell(x,167,5,4,'brass',INK)
    d='M24 112Q58 68 118 68Q160 58 195 26L194 69 216 57 202 111 172 118Q129 151 77 147Q40 144 24 121Z'
    a+=path(d,'lacquer',INK,2)+clip('fish',d,grain(235,188,(22,29,212,151),('#f4bb84','#7a4443','#ecac72'),.43))
    a+=path('M110 71Q103 44 142 30L153 43l-5 25Z','fish')
    a+=path('M170 112q-2 35-46 39l15-29z','fish')
    a+=ell(58,110,13,12,'cream',INK)+ell(55,108,6,6,'#4b3837')
    a+=line('M28 125l17 4m32-31q26 13 8 34M99 88q16 12 7 34m7-41q17 10 10 27m8-28q16 9 10 25m7-28q18 8 10 22m7-26q16 4 12 15','#f6ce90',1.6)
    return a


def tanabata():
    a=shadow()+path('M79 165L143 36l6 2-63 130Z','leaf')
    for x,y,c,shift in [(54,56,'blue',-11),(104,41,'lacquer',7),(147,57,'gold',14)]:
        a+=line(f'M{x} {y+1}Q{x+13} {y-31} 145 34','#52634a',2)
        a+=ell(x,y,23,15,c,INK)
        for i in range(6):
            px=x-20+i*7
            q=shift+i*1.7
            a+=path(f'M{px} {y+4}q8 34 {q} 91l-4 7q{-q-7} -22 -1 -97z',c,INK,.65)
        a+=line(f'M{x-15} {y}q16 -13 29 -4m-28 8q9-7 24-6','#fff0c4',1.4)
    a+=line('M106 92q-20-7-24-15m45-16q22 8 31 0','#a8ae72',1.5)
    return a


def neputa():
    d='M26 117Q30 46 115 28Q200 45 207 117L168 147 115 157 64 142Z'
    a=shadow()+path('M68 143l111-2 11 23-11 8H67l-16-13z','wood')
    a+=path(d,'gold',INK,2)
    a+=clip('neputa',d,path('M19 108Q69 76 96 93T149 66Q180 46 204 63L226 135 116 167 24 133Z','lacquer')
        +path('M25 121Q73 97 96 112T143 99Q171 82 209 90L207 122 139 152 65 153Z','plum')
        +line('M24 118Q76 77 108 103T202 83M34 129q49-28 75-16m13 16q55-14 82-32','#fedf9b',2)
        +grain(9,180,(18,29,207,158),('#fff0b1','#874b46','#e4b17d'),.5))
    a+=path('M28 116l88 28 88-29-4 9-84 35-85-34z','wood')
    a+=line('M116 31v18m-44-2 9 20m72-21-8 17M42 74l13 13M189 74l-10 12','#fbe5b4',2)
    return a


def pillar():
    a=shadow(103,176,82)+path('M32 154l99-67 20 38-99 52z','wood')
    a+=path('M121 101l35-71Q161 14 176 25l21 10q11 7 5 27l-26 75q-6 14-21 15l-27-13q-14-7-7-38z','wood')
    a+=ell(179,46,25,16,'brass',INK)+ell(178,45,15,10,'#c49358','#87603e')
    a+=line('M157 33q15 3 24 15m-44 38 19-39m-6 97q16-20 23-49M37 156q45-4 79-31','#ebbd7d',2)
    a+=path('M124 103q14-1 53 24l-6 10q-21-15-52-26z','cream')
    for i in range(6):
        a+=line(f'M{124+i*8} {102+i*4}l-3 8','#966f4e',1.2)
    return a


def kagura_flute():
    d='M31 141l161-80q11-7 16 3t-9 17L43 166q-12 3-16-7t4-18z'
    a=shadow()+path('M30 154l75-18 55 18-59 18-62-8z','plum')+path(d,'wood',INK,2)
    a+=clip('flute',d,grain(23,92,(24,55,216,167),('#f0c995','#8a5638','#7c623f'),.5))
    for x,y in [(73,131),(88,123),(106,114),(123,105),(140,96),(156,86),(185,74)]:
        a+=ell(x,y,5,2.6,'#594434',INK,.7)+line(f'M{x-4} {y-4}l4-2','#ebc180',1.2)
    a+=line('M36 143l160-80m-153 94 40-20m85-44 21-9','#edd5a2',1.2)
    return a


def island_vow():
    a=shadow()+path('M53 157l127-4 18 17H37z','wood')
    a+=path('M113 159V64l15 1v94z','wood')+ell(119,96,57,56,'brass',INK,2)+ell(119,96,49,48,'#bd9965',INK)+ell(119,96,40,39,'water','#665b48')
    a+=path('M84 112q6-8 14-10t14 1q18-20 33-14l11 14-7 13-29 6z','moss','#516149')
    a+=ell(101,74,8,8,'cream',alpha=.86)+line('M95 114q15 3 26 0m7-1 16-4m-49 15 39-3M82 72q28-34 63-22','#f7e1ad',1.75)
    for i in range(12):
        import math
        angle=math.tau*i/12
        a+=ell(round(119+45*math.cos(angle),2),round(96+44*math.sin(angle),2),2.1,2.1,'cream',alpha=.74)
    return a


def iserock():
    a=shadow()+ell(113,146,100,25,'water',INK)+ell(115,140,96,21,'water','#678271')
    a+=path('M43 146l6-25 13-30 10-34 13-17 14 24 16 69-10 15-36 10z','stone')
    a+=path('M148 151l-4-17 7-24 12-24 13-6 8 20 9 40-8 12-22 4z','stone')
    a+=line('M66 132l12-70 6-10m-25 86 13-8m83 12 10-44 10-13 m-128 72 20 1m60-8 18-3','#e1d7b7',1.75)
    a+=path('M73 91q41 27 95 19l-1 8Q115 123 71 99Z','cream',INK,1)
    for i in range(10):
        x=78+8*i
        y=91+27*(i/9)*(1.7-.8*i/9)
        a+=line(f'M{x} {y:.1f}l-4 6','#997b59',1.5)
    return a


def tide_map():
    d='M36 33Q72 28 109 44Q137 52 192 32l9 125q-62 20-89 5T35 166Z'
    a=shadow()+path(d,'paper',INK,2)
    a+=clip('tidal',d,path('M48 51q33 2 59 16t68-15l9 90q-58 17-78 4t-57 4z','water', '#698a86')
         +path('M53 68q19 16 27 20l22-9 11 10 15-11 10 10-6 14-20 16-14-2-22 19-19-9-5-25Z','moss')
         +path('M162 64l-10 17 5 10-10 19 8 22 23 1 11-38-11-28z','leaf')
         +line('M147 65q-37 19-20 33T101 132m27-63q32 9 14 30t19 32','#efd7a1',2)
         +line('M133 76l-6 7 10-2m-26 51-8-1 4-6','#f4ddae',2)+grain(17,160,(35,33,195,167),('#fff5d2','#658273','#9f8f61'),.45))
    a+=line('M111 45q-10 47 5 117M40 42l4 112m147-110 5 105','#b28d66',1.3)
    return a


def yamadera_steps():
    a=shadow()+path('M34 139l24-44 50-21 10-59 22-2 14 39 26 18 23 88-24 13H52Z','stone')
    a+=path('M113 72l49 1 12 30-42 9-30-20Z','moss')+path('M36 137l25-42 36-10 7 16-47 52z','moss')
    a+=path('M112 53l6-25 45-4 4 25-25 17-26-5Z','wood')+path('M107 33q30-7 39-21 19 17 35 19L170 42l-60 1z','blue')
    a+=line('M110 35q43-1 67-6m-41 30V38m22 17V38','#d5c49e',1.6)
    for i in range(12):
        x=59+i*(4 if i<6 else 5)
        y=161-8*i
        a+=path(f'M{x} {y}l17 -5 10 3-18 6z','stone','#7c6a55',.8)
    a+=path('M160 136l4-40 12 36z','moss')+path('M154 136l-4-49-9 44z','moss')
    return a


def jomon_posts():
    a=shadow()+path('M24 118l112-30 77 42-105 47-83-38Z','leather')
    a+=path('M24 117l112-26 75 42-103 42z','tea')
    holes=[(60,118),(100,107),(137,98),(90,140),(131,128),(169,117)]
    for i,(x,y) in enumerate(holes):
        a+=ell(x,y,15,8,'#d6b080','#9f744e',1.2)+ell(x,y,10,5,'#705341')
        if i not in (1,4):
            h=50+(i%3)*7
            a+=path(f'M{x-7} {y}l1 -{h}q9-6 13 0l0 {h-2}q-8 6-14 2z','wood')
            a+=ell(x,y-h,6,3,'brass',INK,.8)
            a+=line(f'M{x-4} {y-6}l2 -{h-13}', '#e2b78a',1.15)
    a+=line('M26 121l82 50 102-37m-103 39v6','#e5b77e',1.55)
    return a


HISTORY = [garden,reel,gold_pan,mine_lamp,fortress,school_desk,float_fish,tanabata,
           neputa,pillar,kagura_flute,island_vow,iserock,tide_map,yamadera_steps,jomon_posts]

def render(fragment, folder, slot):
    svg=folder/f'{slot}.svg'
    png=folder/f'{slot}.png'
    svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="448" height="448" viewBox="0 -14 232 232"><defs>{DEFS}</defs><g stroke-linecap="round" stroke-linejoin="round">{fragment}</g></svg>')
    subprocess.run(['inkscape',str(svg),f'--export-filename={png}'],check=True,stdout=subprocess.DEVNULL)
    raw=np.asarray(Image.open(png).convert('RGBA')).astype(float)
    rng=np.random.default_rng(1234+slot)
    clouds=Image.fromarray(rng.integers(28,224,(93,93),dtype=np.uint8)).resize(raw.shape[:2],Image.Resampling.BICUBIC)
    variation=rng.normal(0,2.7,raw.shape[:2])+(np.asarray(clouds).astype(float)-127)*.095
    raw[:,:,:3]+=variation[:,:,None]
    return Image.fromarray(np.uint8(np.clip(raw,0,255)),'RGBA')


def pack(name,drawings):
    with TemporaryDirectory() as tmp:
        folder=Path(tmp)
        sheet=Image.new('RGBA',(1792,1792))
        for i,draw in enumerate(drawings):
            sheet.paste(render(draw(),folder,i),(i%4*448,i//4*448))
        source=folder/'sheet.png'
        guide=folder/'guide.json'
        sheet.save(source)
        args=['python',str(ROOT/'scripts/pack-collection-sheet.py'),str(source),
              str(ROOT/f'public/assets/catalog/{name}.webp'),str(guide),'--key','alpha']
        if len(drawings)<16:
            args+=['--slots',','.join(map(str,range(len(drawings))))]
        subprocess.run(args,check=True,stdout=subprocess.DEVNULL)
        print(name,json.dumps(json.loads(guide.read_text()),separators=(',',':')),flush=True)


if __name__=='__main__':
    pack('regional-culture-folio-history',HISTORY)
