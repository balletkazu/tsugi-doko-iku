#!/usr/bin/env python3
"""Paint the regional nature folio from original paths, then pack each sheet."""
import argparse
import json
from pathlib import Path
from random import Random
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INK = "#594735"
PALETTES = {
    'sand': ('#eac67c','#b48552','#815b38'),
    'cliff': ('#c89b73','#8e6853','#624c44'),
    'basalt': ('#a6a396','#656960','#454c4b'),
    'redrock': ('#efa277','#bd5c42','#784136'),
    'moss': ('#c3cc7c','#81954e','#475a42'),
    'fern': ('#a9ba77','#577c53','#3e5749'),
    'water': ('#c0dfd1','#73aeac','#3d7178'),
    'lake': ('#a8d5e1','#568ab5','#34547b'),
    'ice': ('#fff5d9','#bddbdf','#748eaa'),
    'paper': ('#fff2c9','#d9b481','#a57955'),
    'peat': ('#b9875e','#785743','#513f33'),
    'flower': ('#fffbdc','#f0d5ac','#bc907f'),
    'pink': ('#fce3d1','#d492a2','#8f4c67'),
    'smoke': ('#fffbeb','#ddd6bf','#a7b5ad'),
    'brass': ('#fcdf8e','#bd904c','#745035'),
    'sulfur': ('#fbec95','#e0af4c','#9e7441'),
    'bird': ('#83968c','#485c59','#35434b'),
    'brindle': ('#ce9d67','#957453','#535649'),
    'feather': ('#faf0c8','#aeb4a1','#657a79'),
    'lichen': ('#ced699','#89a076','#5d7f6c'),
}
DEFS = ''.join(
    f'<linearGradient id="{key}" x2=".78" y2="1">'
    f'<stop stop-color="{light}"/><stop offset=".58" stop-color="{mid}"/>'
    f'<stop offset="1" stop-color="{dark}"/></linearGradient>'
    for key,(light,mid,dark) in PALETTES.items()
)


def color(name):
    return f'url(#{name})' if name in PALETTES else name


def path(d, fill='none', stroke=INK, width=2.35, opacity=1):
    return f'<path d="{d}" fill="{color(fill)}" stroke="{color(stroke)}" stroke-width="{width}" opacity="{opacity}"/>'


def oval(x,y,rx,ry,fill,stroke='none',width=1.5,opacity=1):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{color(fill)}" stroke="{color(stroke)}" stroke-width="{width}" opacity="{opacity}"/>'


def line(d, stroke, width=2.25, opacity=.85):
    return path(d,'none',stroke,width,opacity)


def shadow(x=104,y=171,w=76,h=8):
    return oval(x,y,w,h,'#675239',opacity=.29)


def brush(seed, bounds, n, tones, reach=8):
    rng=Random(seed)
    x0,y0,x1,y1=bounds
    return ''.join(line(
        f'M{x} {y}q{run//2} {-rng.randint(0,3)} {run} {rng.randint(-2,3)}',
        rng.choice(tones),rng.choice((.65,1,1.55,2)),rng.choice((.29,.45,.62))
    ) for x,y,run in ((rng.randrange(x0,x1),rng.randrange(y0,y1),rng.randint(2,reach)) for _ in range(n)))


def wash(d,fill,seed,bounds,tones,n=65,reach=9):
    key=f'mask-{seed}'
    return (path(d,fill)+f'<clipPath id="{key}">{path(d,"white","none")}</clipPath>'
            f'<g clip-path="url(#{key})">{brush(seed,bounds,n,tones,reach)}</g>')


def tuft(x,y,spread=12,height=27,seed=1):
    rng=Random(seed)
    return ''.join(line(f'M{x+tip//4} {y}q{tip//4} {-rise*.6:.1f} {tip} {-rise}',rng.choice(('#5d663d','#9a9f59','#d2c37a')),rng.choice((1.15,1.65,2.05)),.92)
                   for tip,rise in ((rng.randint(-spread,spread),rng.randint(max(7,height//3),height)) for _ in range(15)))


def star(x,y,r,fill='#fff2be',rotation=0):
    import math
    pts=[(x+math.cos(i*math.pi/5+rotation)*r*(.42 if i%2 else 1),
          y+math.sin(i*math.pi/5+rotation)*r*(.42 if i%2 else 1)) for i in range(10)]
    d='M'+' '.join(f'{a:.1f} {b:.1f}' for a,b in pts)+'Z'
    return path(d,fill,'#9a774d',.9)


def grass_plate(d,edge,seed):
    return shadow()+path(edge,'peat')+wash(d,'moss',seed,(12,70,197,171),('#4e613c','#e0d194','#a8ba77'),95)


def plaque(body,shape):
    return shadow()+path(shape,'paper')+body


def orchid():
    a=shadow(107,165,52,7)+path('M56 150Q70 169 124 164L164 151L150 142L74 141Z','paper')
    a+=path('M97 152Q103 106 105 59L111 55Q111 120 105 153Z','fern')
    for d in ['M103 127Q82 83 37 84Q49 123 103 134Z','M107 120Q135 83 177 93Q163 136 107 133Z','M100 147Q72 117 51 129Q59 153 100 155Z']:
        a+=wash(d,'moss',len(a),(33,80,178,160),('#d1d79a','#426345'),35)
    a+=line('M53 91Q82 109 99 127 M168 98Q133 109 113 129','#d6d99b')
    a+=path('M105 58Q75 60 62 43Q81 41 97 43Q88 23 107 22Q122 31 118 44Q130 35 150 39Q141 60 115 62Z','flower')
    a+=path('M98 50Q113 39 123 48Q130 55 127 72Q119 91 105 85Q94 82 92 64Z','flower','#85634c')
    return a+line('M99 57Q107 49 116 54 M100 75q6 7 14 3','#aa784e',1.75)+oval(109,63,4,3,'#f7eabe')


def peat():
    a=shadow()+path('M30 92L90 66L174 84L187 115L145 157L64 154L26 132Z','peat')
    a+=wash('M26 132L64 154L145 157L150 119L42 105Z','peat',2,(22,102,152,156),('#b29368','#402f28','#dfb484'),125)
    a+=path('M146 117L186 99L187 115L145 157Z','cliff')
    a+=path('M26 95L92 65L173 83L187 100L150 120L67 119Z','moss')
    a+=path('M34 115L68 128L148 131L146 139L67 137L30 124Z','sand','#6a4e37',1.4)
    a+=line('M38 105L69 119L147 120L180 104 M66 124L67 149 M95 125L104 150m26-19 10 19','#d3ab77')
    for i,(x,y) in enumerate([(42,99),(76,86),(107,84),(144,94),(159,105),(91,107)]):
        a+=tuft(x,y,11,16,21+i)
    return a


def floe():
    a=shadow()+wash('M16 130Q21 110 41 107L56 94L113 78L157 88L197 108L190 137L155 158L98 164L44 153Z',
              'lake',3,(15,88,195,164),('#c0ded6','#eff5cc','#557c9a'),105,15)
    for d in ['M33 118L49 98L69 96L82 110L75 120L46 126Z','M86 102L108 90L124 98L127 111L101 120Z',
              'M92 134L120 115L145 119L155 131L136 146L104 148Z','M151 102L172 100L184 110L179 118L157 114Z','M48 137L73 127L83 142L72 150Z']:
        a+=wash(d,'ice',len(a),(30,85,190,153),('#fef8df','#6187a2','#b0d2d1'),28)
    return a+line('M41 115l16-10 13 3 M97 126l20-6m40 13 15-6 M64 155q19 9 33 5','#f1f1cf',2)


def auk():
    a=shadow(109,167,59,8)+path('M48 150L90 130L155 135L173 156Q137 178 65 165Z','basalt')
    a+=path('M73 139Q65 119 82 96Q114 67 144 85Q169 110 147 134L120 145Z','bird')
    a+=path('M76 98Q64 79 70 62Q77 43 97 45Q117 48 119 69Q119 85 104 96Z','bird')
    a+=path('M73 65L52 72L72 78Z','basalt')
    a+=path('M97 104Q115 85 146 95Q142 109 128 123Q110 125 97 104Z','feather')
    a+=path('M95 108Q116 104 147 94L147 106L122 121Z','bird')
    a+=path('M116 140l2 11-14 5 3 4 26-5l-7-15m-22-1-2 10-14 2 3 5 17-2 4-13','redrock','#6f4d3b',1.7)
    return a+oval(83,64,5,4,'#eddbbc')+oval(84,64,2.4,2.4,'#292d2d')+line('M76 52Q91 43 106 56 M114 108l23-8m-17 17 16-6','#afb39d',1.8)


def sulfur():
    a=shadow()+wash('M25 143L43 124L45 102L64 104L77 73L97 81L109 67L129 94L147 89L159 118L181 127L184 152L151 164L74 161Z',
                    'basalt',5,(21,65,186,166),('#f0c563','#b7a183','#5f654a','#e7d4a5'),160)
    a+=path('M42 118L54 111L66 115L80 106L92 114L104 110L120 123L145 114L154 130L128 143L110 137L94 145L70 134L50 135Z','sulfur')
    a+=path('M134 112C109 98 132 86 119 76C107 66 116 53 129 46C145 39 128 25 147 20C163 23 157 36 162 47C179 59 151 67 148 79C144 93 144 108 134 112Z',
            'smoke','#abad9d',2,.87)
    return a+line('M90 88l-8 25m-21 6 11 12 M133 128l7-7 M133 100q10-17 9-29 M146 58q15-7 6-24','#f6edb6',2.4)


def cluster():
    a=shadow(101,166,49,7)+path('M63 135L72 163Q103 174 133 160L142 134Z','cliff')+oval(103,136,39,14,'peat',INK)
    for i,(x,y) in enumerate([(70,94),(95,73),(118,82),(141,93),(106,112)]):
        a+=line(f'M103 136Q{x} {y+28} {x} {y}', '#616644',2.7)
        for sx,sy in [(-19,12),(12,18)]:
            a+=path(f'M{x} {y+14}q{sx//2} -11 {sx} {sy}q{-sx//3} 7 {-sx} {-sy}Z','moss','#55654b',1.2)
        colors=('#fdf0d3','#efcfb3','#ffefd5')
        for j in range(6):
            import math
            ang=j*math.pi/3
            a+=oval(x+math.cos(ang)*10,y+math.sin(ang)*7,8,7,colors[i%3],'#9e896b',.8)
        a+=oval(x,y,5.6,4.6,'sulfur','#877358',.85)
    return a


def lake():
    a=shadow()+oval(103,106,88,58,'brass',INK,2.6)
    a+=oval(103,103,77,48,'fern',INK)+oval(102,106,58,36,'lake','#354a58')
    a+=path('M29 114Q56 149 79 146Q105 137 136 145L164 128L159 123Q111 130 100 138Q67 116 49 113Z','moss','#4d6147')
    a+=line('M51 99Q69 80 99 79m-33 39q31 14 64-1m-17-21 25 1','#b5d5cf',2.9)
    a+=line('M47 92q10-7 33-6m-26 43q16 7 36 5m16-13q23 0 42-12','#fdf1d0',2.2,.72)
    return a+oval(103,46,9,4.5,'brass',INK)+oval(103,45,4,2.2,'#655048')


def mounds():
    a=grass_plate('M17 136Q20 110 57 107Q92 91 126 99Q161 89 194 120L192 140Q173 163 107 163Q43 165 17 136Z',
                  'M17 133L32 150Q89 174 161 155L192 137L189 152Q167 175 93 176Q34 170 17 150Z',8)
    a+=path('M26 135Q73 119 100 136Q134 144 176 131L183 138Q132 155 96 145Q51 134 33 145Z','water')
    for i,(x,y,w) in enumerate([(49,127,22),(92,113,19),(145,125,25),(120,145,22)]):
        d=f'M{x-w} {y}q5 -13 {w} -26q17 1 {w} 25q-17 10 {-2*w} 1Z'
        a+=wash(d,'peat',80+i,(x-w,y-26,x+w,y+5),('#ddad64','#4d4430','#7a6641'),25)+tuft(x,y-20,w+2,34,i+92)
    return a


def salamander():
    a=shadow()+path('M21 132Q21 113 52 106L143 100Q176 105 192 123L188 146Q172 164 108 168Q51 166 26 151Z','lake')
    a+=oval(105,125,82,27,'water','#416d6e')
    a+=path('M53 127Q47 113 62 101Q75 94 95 106Q107 111 119 107Q144 97 150 77Q153 68 149 61Q160 69 156 90Q155 108 130 122Q114 132 96 128Q82 138 63 133Z','brindle')
    a+=line('M76 109l-10-17-14 3m37 26-2 13-14 10m37-24 11 12 18-2m-12-23 17-13 10 0',
            '#625142',5.4)
    a+=brush(9,(66,100,140,124),28,('#e2bc72','#494d4c'),3)
    return a+oval(62,112,2.7,2.8,'#262f2c')+line('M39 142q13 7 31 7m70-15q16-5 32-5','#cde2ca',2.3)


def tufts():
    a=shadow(104,171,46,7)+path('M74 120Q76 154 87 169Q111 179 133 165L143 122Z','water')
    a+=oval(109,120,34,8,'ice','#658d8b')
    for i,(x,y) in enumerate([(52,65),(87,45),(141,56),(155,89),(116,81)]):
        a+=line(f'M105 164Q{(x+105)//2} {y+56} {x} {y+6}','#677d4c',3.5)
        rng=Random(i+810)
        for _ in range(18):
            tip=rng.randint(-14,14);rise=rng.randint(10,31)
            a+=line(f'M{x} {y+6}q{tip} {-rise*.47:.1f} {tip} {-rise}',rng.choice(('#b48771','#e5c7a3','#7f6e5b','#e6d9bc')),1.4,.93)
        a+=oval(x,y+4,5,3.5,'#6a7954')
    return a+line('M84 133l6 22 M126 134l-3 18','#f6edd2',3,.65)


def winter():
    a=shadow()+wash('M17 143L28 125L76 134L119 115L173 119L192 135L179 155L138 169L65 168L27 160Z',
                    'ice',11,(16,114,194,169),('#f6fbdf','#789cb6','#c4d2bd'),115,12)
    for i,(x,y,rx) in enumerate([(57,120,22),(105,132,31),(153,114,26)]):
        a+=path(f'M{x-7} {y-7}l-4 18l4 11l15 -2l2 -12l-5 -17Z','peat')
        a+=path(f'M{x-rx} {y-9}q12-14 {rx} -14q{rx-8} -1 {rx} 13l-1 9q-19 13 {-2*rx+1} -1Z','ice','#628392')
        a+=line(f'M{x-rx+5} {y-7}q{rx-3} -12 {2*rx-9} 1','#fcf9dc',2.5)
    return a


def woodpecker():
    a=shadow(100,166,71,7)+wash('M47 162Q63 147 60 117L52 44L73 27L86 35L91 103L91 145L115 164Z',
                                'peat',12,(46,28,117,165),('#9f8b61','#423c2a','#dad39b'),100,6)
    a+=line('M67 39L70 102 67 130m9-85 4 99 M62 153l25-9','#ba9e74',2.1)
    a+=path('M79 120Q94 69 114 67Q123 47 142 47Q158 49 163 65Q172 77 155 89Q144 110 110 129L100 153L84 155Z','bird')
    a+=path('M126 57Q143 44 153 54L148 62L132 63Z','redrock')
    a+=path('M161 62L185 64L164 71Z','sand')
    a+=path('M116 82Q101 93 97 118L113 113Q135 98 143 78Z','bird','#839587',1.5)
    a+=line('M80 118l14-9-9 18 M88 131l9-7m9-5 14-18m6-9 14-16','#9a9878',2)
    return a+oval(151,63,2.3,2.3,'#fbf0bc')


def rapids():
    a=grass_plate('M18 136Q14 112 33 105L49 76L83 67L107 89L136 79L158 60L190 91L189 124L195 137L177 155L128 166L55 164Z',
                  'M18 136L55 163L128 166L194 137L190 150L177 164L126 176L51 174L23 153Z',13)
    a+=wash('M41 145Q67 131 71 113Q73 101 109 99Q156 95 165 76L179 82Q169 111 120 117Q106 121 101 140Q96 155 77 167L51 162Z',
            'water',43,(38,73,181,169),('#ededd1','#c4ded2','#386975'),85,12)
    for d in ['M42 123l12-11 18 1-12 13z','M121 119l9-13 17 2-5 15z','M96 149l15-12 18 2-4 11z','M150 92l14-9 9 6-7 8z']:
        a+=path(d,'basalt')
    for i,(x,y) in enumerate([(33,111),(61,96),(85,88),(136,97),(158,84),(174,123)]):
        a+=tuft(x,y,10,21,55+i)
    return a+line('M54 146q15-5 26-20m39-18 30-9m12-10 10-5','#f3f2d1',2.5)


def bog():
    a=shadow()+path('M24 113Q45 84 86 77Q132 58 179 83L196 104L183 145L133 159L83 160L28 148Z','peat')
    a+=wash('M24 112Q45 80 89 75Q144 65 177 82L196 104L182 132L149 144L83 148L32 137Z','lichen',14,(22,72,198,148),('#6c844e','#efe0a7','#af8c55'),180)
    a+=path('M86 101Q111 85 142 92Q172 99 164 109Q156 125 119 124Q77 125 80 111Z','lake')
    a+=path('M36 119L63 119L72 109L88 117L76 130L43 133Z','water')
    a+=line('M27 128l39-6 23-11 24-2 19 5 31-7 19-16','#cdad70',5)
    for i,(x,y) in enumerate([(52,111),(69,102),(114,89),(146,91),(176,119),(150,138)]):
        a+=tuft(x,y,10,14,192+i)
    return a+line('M98 103q23-7 44-3m-40 14q19 2 42-5','#cbdfd1',2.2)


def bleeding():
    a=shadow(99,169,70,8)+wash('M25 151L45 130L82 125L117 111L152 125L177 147L163 162L102 171L52 162Z',
                               'basalt',15,(24,113,178,171),('#d8c7a9','#c7a181','#878f71'),120)
    for i,(x,y) in enumerate([(66,76),(95,61),(120,68),(150,85),(168,113)]):
        a+=line(f'M102 149Q{x+3} {y+32} {x} {y}', '#5e806c',2.6)
        a+=path(f'M{x-8} {y-4}q8-12 18-3q3 9-7 13q-5 11-8 10q-2-7-3-20Z','pink','#98636c',1.55)
        a+=line(f'M{x-7} {y-3}q8-11 14-2','#f0c8c8',1.75)
    for i in range(9):
        x=65+i*8
        a+=path(f'M102 145Q{x} {120-i%3*4} {x+2} {111+i%4*5}Q{x+12} {125+i%2*3} 107 151Z','fern','#486152',1.3)
    return a


def arch():
    shape='M26 141L33 91L47 78L49 52L76 45L91 52L131 44L145 64L158 68L171 89L177 123L189 141L165 155L137 153L128 129Q114 119 111 140L108 155L84 156L80 138Q65 113 57 136L55 153L38 155Z'
    a=shadow()+wash('M17 145Q29 131 58 126Q102 122 134 132Q174 129 195 144L188 158L135 170L63 170L20 157Z',
                    'water',36,(15,124,197,171),('#f7ead1','#aedbc9','#e2e8c7'),120,16)
    a+=wash(shape,'cliff',16,(25,44,187,155),('#d9ab74','#a58163','#605b50'),150)
    a+=path('M51 69L69 54L96 58L106 53L131 50L143 73L123 66L103 76L84 70Z','moss','#66714a')
    return a+line('M52 104l-4 33m25-60-5 30 M111 80l-19 24-4 44 M127 75l22 21 10 48 M44 160q16 6 31 4m53 0 48-9','#e1c69d',3,.84)


def bluff():
    a=shadow()+wash('M17 138L39 112L72 103L96 88L123 104L174 105L194 132Q181 158 134 168L67 168L27 156Z',
                    'water',17,(15,86,196,170),('#d8e4c6','#f6f2c7','#4f8e95'),110,15)
    a+=path('M18 132Q26 114 60 104L77 84Q111 65 144 74L169 83L178 103L151 119L112 117L95 142Q62 156 32 145Z','cliff')
    a+=wash('M19 128Q31 106 63 99L81 80Q114 63 146 73L168 80L177 98L148 112L112 110L90 132L52 142Z',
            'moss',49,(17,67,180,145),('#cad393','#285745','#e4cf8e'),128,10)
    return a+line('M38 124Q80 108 96 107Q125 104 163 92m-82 33 19-16m-59 37 21 4m66-4q30-5 47-16','#f0dbac',2.5,.82)


def goose():
    a=shadow(102,166,71,8)+path('M27 150Q46 139 92 137Q151 134 178 148L168 161L101 170L49 164Z','water')
    a+=path('M49 127Q68 111 102 115L125 117Q135 110 133 94L128 71Q134 57 147 59Q167 61 163 76L159 89Q167 115 153 133Q136 150 99 150L68 143Z','feather')
    a+=path('M127 70Q131 58 144 58Q164 58 166 73Q160 80 155 88L161 112L145 129L125 114Q139 106 132 91Z','bird')
    a+=path('M163 67l20 7-20 3Z','basalt')
    a+=path('M133 93l8 6l18-8l3 8l-17 8l-14-6Z','flower','#8b9381',1.3)
    a+=path('M51 129Q82 113 123 126Q104 149 71 139Z','brindle')
    return a+oval(150,68,2.3,2.2,'#e4d8b4')+line('M74 133q22-1 39-5m-23 12 22-6m30 21 25-5','#d2d9c4',2)


def beech():
    a=shadow(105,170,72,8)+path('M33 154Q58 125 112 124Q162 122 170 148Q153 170 78 172Z','sand')
    a+=wash('M97 159Q111 134 101 111Q88 87 99 60L101 35L112 37L115 64Q122 94 119 112Q113 138 129 156L116 161Z',
        'basalt',19,(95,34,132,164),('#b1b6a1','#777861','#e6dac1'),92)
    a+=line('M105 68L73 48m37 32 29-34m-34 56L61 78m55 28 43-23','#787866',5.2)
    for i,(x,y) in enumerate([(65,50),(86,38),(111,33),(136,46),(150,62),(65,77),(143,89)]):
        rng=Random(750+i)
        for j in range(24):
            a+=oval(x+rng.randint(-17,17),y+rng.randint(-10,11),rng.randint(4,11),rng.randint(3,7),rng.choice(('fern','moss','lichen','#a9ba67')), '#627c4e',.8)
    return a+line('M107 69q-4 21 4 47m-6 18-4 20 M54 152q16-4 28-1m46 1 24-4','#eee1b8',2.4)


def witch():
    a=shadow()+path('M26 131L40 105L69 93L88 64L101 74L113 67L139 83L162 106L180 117L189 141L161 163L87 166L49 157Z','cliff')
    a+=wash('M35 132L49 110L67 100L89 85L109 75L137 89L148 108L172 118L181 136L144 154L103 156L61 152Z',
            'basalt',20,(31,74,183,157),('#caad8d','#737d70','#d2b685'),110)
    a+=path('M66 122Q76 107 110 101Q135 105 150 121Q143 137 120 143Q90 145 72 135Z','lake','#355778')
    a+=path('M56 128Q58 142 70 147L114 153L146 144L160 131L153 123Q143 137 121 144Q81 144 68 132Z','redrock','#6f5445')
    return a+line('M78 125q20-16 47-13m-37 20 34-6m-54-21 29-15 M145 141l24-11','#d7caa8',2.2)


def gorge():
    a=shadow()+path('M22 154L49 128L142 134L189 150L184 166L130 180L68 177L28 169Z','brass')
    a+=path('M34 152L63 131L141 142L170 152Q148 171 92 171Z','water')
    for i,d in enumerate(['M29 149L33 79L44 58L80 69L87 134L75 152Z','M47 150L52 88L62 64L98 76L96 119L91 145Z',
           'M113 147L119 79L146 52L168 68L159 133L144 150Z','M143 151L152 90L172 67L187 84L183 137L168 151Z']):
        a+=wash(d,'basalt',210+i,(27,51,189,153),('#d9c7a1','#858a72','#4b584c'),100)
    a+=line('M43 79l-9 58m18-64-8 68 M67 80l-5 61m13-59-6 57 M135 73l-8 71m17-75-9 70 M158 94l-9 54m22-63-7 59','#9aa592',2.7)
    return a+path('M35 80L44 57L63 64L73 60L91 73L85 86Z M119 80L148 51L163 67L173 65L187 82L166 82L146 73Z','moss')+line('M83 155q21 9 48-6','#eff0cf',2.6)


def plateau():
    a=shadow()+path('M24 145L50 123L70 84L107 66L177 76L188 94L186 127L168 159L94 170L45 165Z','cliff')
    a+=wash('M44 122L69 84L106 65L175 75L188 93L168 126L136 139L94 139L54 132Z','moss',
            22,(42,65,190,140),('#9da759','#edcb8a','#465c40'),140)
    a+=path('M66 118Q70 106 85 104Q103 109 98 118Q81 132 66 118Z M111 104Q118 90 130 94Q148 94 146 104Q138 116 118 112Z M132 123Q144 114 159 119Q156 130 140 135Z M101 85q14-11 26-7q2 5-12 12Z','lake')
    a+=line('M48 143L81 154L131 152L166 141 M64 156l44 9m71-42-13 17 M77 116l13-4m34-7 14-6','#debd8e',2.4)
    return a


def boulder():
    a=shadow()+path('M22 154L43 139L84 136L143 138L184 150L174 165L114 175L56 171Z','water')
    a+=wash('M45 145L42 122L56 97L70 66L102 57L126 64L152 76L168 101L163 125L147 154L107 161L73 153Z',
            'cliff',23,(41,55,171,163),('#dcb888','#bcb098','#74654f','#8f9867'),190)
    a+=path('M58 111L83 96L99 73L122 84L144 88L140 103L154 110L126 144L98 150L89 144L74 149Z','basalt','#6c5949',1.8)
    a+=path('M63 78l24-15 37 2q2 9-11 12l-33 9-16 14Z','moss')
    return a+line('M47 135l45 13m-3-52 25-10 29 12 m-11 50 28-16 M58 167q18 6 36 3m52-3 20-6','#e4dbb3',2.2)


def beetle():
    a=shadow()+wash('M22 136Q52 119 103 117Q159 113 188 134L183 156Q159 171 106 172Q46 173 24 155Z',
                    'sand',24,(20,113,190,174),('#8b6d4b','#f1d699','#8f9c73'),185,6)
    a+=line('M93 89L74 80 60 65m38 43-28 4-23-7m54 28-26 10-15 13m59-71 23-15 9-18m-25 53 28-2 19 11m-39 13 25 14 6 11',
            '#64563f',4.4)
    a+=path('M92 80Q94 58 108 51Q124 51 130 64L135 79L127 98L99 99Z','brindle')
    a+=path('M91 96Q109 82 136 92Q147 108 142 125Q134 149 115 153Q94 149 84 127Q80 110 91 96Z','brindle')
    a+=line('M91 119l12 2 7 11m25-20-12 3 1 9m-35 12 10-2 7 7m28-4-9 1 M113 94l2 53',
            '#efd6a0',2.6)
    a+=line('M102 54l-7-14-12-8m34 21 8-14 13-7','#62503c',2.6)
    return a+oval(100,64,3.4,3.4,'#34362d')+oval(124,65,3.4,3.4,'#34362d')


def redwall():
    a=shadow()+wash('M15 145L42 126L94 126L144 120L190 137L192 152L158 173L42 174L17 160Z','water',
              25,(13,117,194,175),('#e8efcf','#bbdfcf','#447987'),105,15)
    a+=wash('M39 144L44 82L59 75L70 50L96 67L111 61L124 78L144 78L148 107L166 123L157 151L128 158L83 160Z',
            'redrock',125,(36,49,167,162),('#f8bf8b','#935742','#653e34','#c5815e'),180,8)
    for d in ['M51 86L72 93L87 83L109 91L137 93L146 104L118 110L92 99L66 111L49 104Z',
              'M46 117L73 124L98 119L123 127L158 124L161 135L127 140L99 132L73 139L47 132Z']:
        a+=path(d,'cliff','#6e503e',1.4)
    return a+path('M45 81L59 72L70 51L96 65L110 59L127 78L143 77L147 84L101 77L85 80L69 71Z','moss')+line('M32 158q14 5 44 8m75 2 21-10','#e4efcf',2.5)


def lizard():
    a=shadow()+wash('M48 156L56 132L55 98L67 61L69 39L95 35L114 54L132 54L139 76L158 96L155 135L177 151L148 168L93 172Z',
                   'basalt',26,(47,35,179,172),('#d8d0a8','#a9a07d','#626754'),165)
    a+=path('M71 141Q90 128 99 111L113 92L122 69L134 65L142 69L138 77L128 83L123 97L129 102L138 98L142 104L130 114L123 109L115 119L115 129L106 137L108 125L101 127Q91 141 71 146Z',
            'cliff','#513f37',1.9)
    a+=line('M80 75l10-19m-20 55 12-28m62 25-9 35 M75 155l32 5 42-6','#c0c3a7',2.4)
    return a+path('M54 154l17-20 9 15 19 9 38-2 19-15 19 10-26 16-53 7Z','moss')


def horseshoe():
    a=shadow(108,169,60,7)+path('M25 148Q49 119 105 117Q152 115 178 147L165 166L110 174L48 166Z','sand')
    a+=path('M114 130L132 142L158 174l-4 1-31-27-12-3Z','peat')
    a+=path('M63 107L65 122L91 146L115 148L139 125L141 106L118 81L91 81Z','cliff')
    a+=wash('M43 108Q40 71 65 56Q105 32 146 56Q174 76 159 109Q130 124 105 120Q64 124 43 108Z',
             'brindle',27,(41,45,170,123),('#d0ad75','#cdb789','#5c624e'),100)
    a+=path('M58 100Q61 71 86 59Q105 49 121 63Q138 72 144 104Q121 115 101 110Z','peat','#845d44',1.6)
    return a+line('M55 91Q58 67 75 63m45 4q14 12 20 28m-63 35 13 6m25 2 13-12','#dbc58d',2.8)+oval(77,79,2.8,2.8,'#f0dab0')+oval(127,80,2.8,2.8,'#f0dab0')


def porpoise():
    a=shadow()+path('M24 147Q41 132 79 128Q130 121 172 134L188 151L172 168L114 174L48 169Z','water')
    a+=path('M43 110Q52 80 89 64Q125 49 155 65Q168 72 161 85Q154 99 127 104Q104 110 94 128Q80 142 43 138L53 127Q43 122 29 118Z','feather')
    a+=wash('M43 107Q52 79 89 63Q127 47 155 65Q169 73 160 86Q141 87 116 83Q87 87 71 107L52 125Q44 122 29 118Z',
            'bird',28,(28,46,166,129),('#bac9b9','#527b7c','#ced0b5'),95)
    a+=path('M113 99Q113 108 102 119L84 122L93 110L96 101Z','bird')
    a+=line('M127 65q16 0 27 8m-18 21 16-5 M42 153q18 8 37 5m20 1q37 3 61-6m12-16 10 4','#eeefcc',2.2)
    return a+oval(146,78,3,2.8,'#263c3e')


def crabapple():
    a=shadow(96,167,59,7)+path('M36 153L60 140L120 139L154 156L140 169L75 170Z','paper')
    a+=line('M72 157Q89 119 89 101Q99 73 129 47 M87 105L55 79 M94 91L143 86 M103 71l-6-29',
            '#765a40',5)
    for i,(x,y) in enumerate([(51,77),(95,41),(127,47),(144,85),(112,62)]):
        a+=path(f'M{x} {y+11}q-18-1-25 14q11 11 25-14 M{x+1} {y+10}q17 2 21 15q-17 9-21-15Z','fern','#527052',1.35)
        rng=Random(220+i)
        for k in range(5):
            import math
            angle=k*math.pi*2/5
            a+=oval(x+math.cos(angle)*9,y+math.sin(angle)*9,7.8,7.4,'flower','#b58572',.88)
            a+=oval(x+rng.uniform(-4,4),y+rng.uniform(-4,4),1.65,1.65,'#bb8c49')
    return a


def stump():
    a=shadow()+path('M22 154L51 139L57 122L62 95L68 78L63 56L78 49L98 65L109 60L123 41L143 45L141 69L151 95L151 124L175 150L162 163L125 169L98 164L74 174L33 169Z',
        'peat')
    a+=wash('M62 147L62 108L74 84L87 77L111 70L135 76L143 94L137 116L142 146L124 161L98 154L78 163Z',
         'peat',30,(59,70,147,164),('#bf8a59','#483b31','#b28760'),165)
    a+=path('M82 134Q74 117 87 98Q95 88 103 100Q114 84 123 98Q139 112 117 132L101 144Z','#455742','#8c7660',2.7)
    a+=path('M85 113Q91 96 103 105Q113 94 124 107Q124 119 101 135Z','water','#a1b38f',1.6)
    a+=line('M74 68l7 29m-16 15-2 26m67-67 6 15m4 46 17 15m-32-6 3 12','#cca06d',3)
    return a+path('M24 153L53 139L60 133L65 147L83 157L102 156L125 167L160 149L175 150L163 164L125 170L97 165L73 175L36 170Z','moss')


def coral():
    a=shadow(110,165,70,8)+wash('M25 149L54 134L97 131L156 129L188 148L178 163L121 172L54 170Z','lake',
             31,(21,126,191,174),('#dbf0da','#6a9baa','#eee4c0'),90)
    branches=[
        'M93 151Q90 118 70 98L52 89Q45 81 49 74Q69 81 82 95L88 73L86 49Q91 38 100 46Q106 70 102 87L103 103L112 87L113 67Q120 55 126 63L125 88L116 110L117 147Z',
        'M107 151Q115 126 122 107L136 93Q140 78 136 65Q140 58 147 65L149 79L159 68Q165 67 168 73L149 96L152 112L160 106L177 99Q184 102 180 109L161 121L139 135L136 149Z',
        'M90 146Q81 128 68 119L56 122L37 111Q35 100 43 100L59 113L66 111L57 103L58 93L66 93L74 111L95 129L108 149Z'
    ]
    a+=''.join(wash(d,'paper',310+i,(35,37,184,152),('#fbeac7','#ad9469','#818e9b'),85,5) for i,d in enumerate(branches))
    return a+path('M97 155Q115 135 145 145L154 151L138 163L108 164Z','lake','#6b8fa4')+line('M112 152l25-4m-15 12 18-5','#daeee0',2)


def hanging():
    a=shadow(110,171,59,7)+path('M54 158L81 148L144 150L164 163L152 172L72 175Z','lake')
    a+=line('M82 158Q86 108 67 49Q96 30 131 46Q149 64 155 111','#6c5b41',6)
    a+=path('M70 52Q43 45 32 65Q67 82 76 59Z M83 46Q105 15 134 32Q114 58 83 47Z M116 39Q153 22 173 46Q140 63 119 44Z','fern')
    for i,(x,y) in enumerate([(107,69),(110,79),(117,90),(123,104),(137,118),(145,131)]):
        a+=line(f'M{84+i*11} {46+i*5}q17 9 {x-(84+i*11)} {y-(46+i*5)}','#7b654b',2.1)
        rng=Random(320+i)
        for _ in range(29):
            dx=rng.randint(-17,17);dy=rng.randint(12,34)
            a+=line(f'M{x} {y}q{dx//2} {dy//4} {dx} {dy}',rng.choice(('#fce4bc','#f7d7da','#d39bac','#ad789a')),1.65)
        a+=oval(x,y,5.5,4.3,'pink','#996b72',1)
    return a


def manta():
    a=shadow(112,168,80,8)+path('M26 148L49 140L141 140L179 150L185 158L167 172L59 172L26 164Z','water')
    a+=line('M117 123Q143 155 183 137','#38525d',4.5)
    a+=wash('M17 64Q37 80 76 77L85 62L95 70L103 66L112 73L128 73Q161 71 194 49Q191 94 151 116Q129 135 106 132Q80 130 65 115Q36 101 17 64Z',
            'bird',33,(15,48,195,134),('#abc0b6','#6e9291','#384f61','#dacfa6'),140)
    a+=path('M19 64Q32 79 45 85Q56 98 76 111Q58 111 42 98Q24 87 19 64Z M161 92Q181 81 193 52Q188 91 159 110Z','feather','#728b88',1.3)
    return a+line('M85 80q5 8 19 10q13 2 25-6m-39 16 19 2m-17 6 21 1m-18 7 19 0 M42 155q22 9 42 6m40-5q16 3 34-3','#dde3c6',2.05)+oval(83,76,2.8,2.8,'#274048')+oval(123,76,2.8,2.8,'#274048')


def frog():
    a=shadow()+path('M24 147Q43 129 76 128Q116 119 168 132L192 151L178 169L124 176L59 172L22 163Z','peat')
    a+=path('M30 147Q65 117 110 124Q154 119 177 137L189 149L162 161L120 169L58 166L22 154Z','moss')
    a+=path('M82 116Q58 99 45 119Q37 131 59 146L92 145L114 132Z M124 114Q143 91 161 110Q177 117 173 136L158 149L127 145L112 131Z','fern')
    a+=path('M154 133L176 137L187 142L177 147L162 143L149 145 M55 140L37 142L30 150L46 149L58 148','moss')
    a+=wash('M62 131Q57 109 70 89L84 70L103 70Q122 65 140 85Q153 101 147 125Q137 149 109 151Q78 150 62 131Z',
        'fern',34,(60,67,150,152),('#c7b56b','#91aa67','#4e6e48'),100,6)
    for x,y,r in [(78,95,5),(96,93,6),(126,89,4),(111,105,6),(133,114,6),(78,117,6),(95,124,6),(117,131,6),(55,127,4),(157,120,4),(141,134,5),(95,140,4)]:
        a+=oval(x,y,r,r*.7,'#634d50','#b9a76b',1.5)
    a+=path('M84 116Q77 104 81 93Q85 84 94 87L107 93L128 89Q140 95 140 109Q135 125 111 127Q94 128 84 116Z','moss')
    return a+oval(90,100,6.4,6.6,'brass','#4a5940',1.6)+oval(129,101,5.4,5.6,'brass','#4a5940',1.6)+oval(90,100,2.1,4,'#293d38')+oval(130,102,2.1,4,'#293d38')+line('M93 117q14 6 32-1','#65523c',1.5)


FIGURES = [
    orchid, peat, floe, auk, lake, sulfur, cluster, mounds, salamander, tufts, winter, woodpecker,
    rapids, bog, bleeding, arch, bluff, goose, beech, witch, gorge, plateau, boulder, beetle, redwall, lizard,
    horseshoe, porpoise, crabapple, stump, coral, hanging, manta, frog
]


def render(page, fragments, folder):
    content = ''.join(f'<svg x="{number%4*208}" y="{number//4*208}" width="208" height="208" '
                      f'viewBox="0 0 208 208"><g stroke-linecap="round" stroke-linejoin="round">{fragment()}</g></svg>'
                      for number,fragment in enumerate(fragments))
    svg = folder / f'sheet{page}.svg'
    raw = folder / f'sheet{page}.png'
    svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1664" height="1664" viewBox="0 0 832 832">'
                   f'<defs>{DEFS}</defs>{content}</svg>')
    subprocess.run(['inkscape', str(svg), '--export-filename='+str(raw)],check=True,stdout=subprocess.DEVNULL)
    image = np.asarray(Image.open(raw).convert('RGBA')).astype(float)
    rng = np.random.default_rng(2018+page)
    grain = Image.fromarray(rng.integers(0,250,(210,210),dtype=np.uint8))
    mottling = np.asarray(grain.resize((1664,1664),Image.Resampling.BICUBIC)).astype(float)
    image[:,:,:3] += (rng.normal(0,1.9,image.shape[:2])+(mottling-125)*.078)[:,:,None]
    tinted = folder / f'textured{page}.png'
    Image.fromarray(np.uint8(np.clip(image,0,255)),'RGBA').save(tinted)
    target = ROOT / 'public/assets/catalog' / f'regional-nature-folio-{page:02d}.webp'
    guide = folder / f'crops{page}.json'
    subprocess.run(['python',str(ROOT/'scripts/pack-collection-sheet.py'),str(tinted),str(target),str(guide),
                    '--key','alpha','--slots',','.join(map(str, range(len(fragments))))],check=True)
    return json.loads(guide.read_text())


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--guides',type=Path,required=True)
    options=parser.parse_args()
    with TemporaryDirectory() as temporary:
        folder=Path(temporary)
        guides={f'regional-nature-folio-{page:02d}':render(page,FIGURES[start:start+16],folder)
                for page,start in enumerate(range(0,len(FIGURES),16),1)}
    options.guides.write_text(json.dumps(guides,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__ == '__main__':
    main()
