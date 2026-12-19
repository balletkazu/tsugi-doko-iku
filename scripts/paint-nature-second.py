#!/usr/bin/env python3
"""Paint nature-inspired keepsakes from original paths and export a regional volume."""

import argparse
import json
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image

BASE=Path(__file__).resolve().parent
ROOT=BASE.parent
old=runpy.run_path(str(BASE/'paint-nature-folio.py'))
path,oval,line,shadow,tuft,brush,wash=(old[name] for name in ('path','oval','line','shadow','tuft','brush','wash'))
defs=old['DEFS']+'''<linearGradient id="butter" x2=".78" y2="1"><stop stop-color="#fff5a4"/><stop offset="1" stop-color="#d6963b"/></linearGradient>
<linearGradient id="lilac" x2=".78" y2="1"><stop stop-color="#ddd1eb"/><stop offset="1" stop-color="#737195"/></linearGradient>'''


def pigment(name):
    return '#f7d469' if name=='butter' else '#9e8ab5' if name=='lilac' else name


ROCKS={
    'hanging':('M28 50L157 35L182 57L172 151L130 155L120 123L30 144Z','M119 51Q127 71 123 87L128 127L120 151L109 150L115 112L112 92Q119 74 114 52Z','M31 55L32 129M53 55L56 130M76 50L74 116M146 52L147 140M167 55L161 141','Shelf'),
    'geyser':('M22 143L56 123L84 129L95 117L125 121L140 130L172 128L193 151L145 169L72 168Z','M87 148Q104 125 100 110Q81 88 102 78Q117 65 104 50Q91 38 111 27Q117 45 128 55Q143 78 124 93Q120 110 118 125L135 146Z','M50 150l19-8m68 16 31-11M90 146l23-24m-7-42 9-17','Pools'),
    'ribbon':('M23 155L32 103L48 94L55 54L86 47L103 74L121 56L143 62L163 100L169 131L184 155Z','M102 70Q102 95 122 103L118 125Q101 137 114 146L134 157L83 157Q84 134 99 119L98 104Q86 96 91 74Z','M48 101l13-35m4 59 13-20m63-22 14 30m-26 14 26 7','Pool'),
    'dome':('M14 151L44 125L61 111L69 75L89 49L121 42L138 52L152 83L155 115L184 144L180 161L72 174Z','','M65 116l30-22 12-25m-6 51 24-25m6-33 15 49m-58 14 26-12 12 4','Fields'),
    'spires':('M31 151L49 110L75 49L86 90L103 134L123 71L139 38L147 85L154 129L179 150L167 164L70 175Z','','M49 139l19-42m10-23 10 42m27 23 17-43m6-38 4 48m10 20 9 13','Pines'),
    'spray':('M19 151L43 127L66 122L57 107L100 109L119 118L146 113L179 120L185 149L174 164L67 170Z','M97 136Q109 107 91 89Q77 73 54 74Q76 58 98 75Q113 66 109 39Q133 62 124 82Q147 63 174 81Q147 89 134 112L138 136Z','M43 128l24 18 20-1m56-18 18 11-25 16','Pool'),
    'slabs':('M20 143L47 126L46 108L89 91L111 93L133 76L177 88L191 117L167 152L139 165L66 168Z','','M47 126l27 15 27-15-5-19m-45 5 40-6 5 15 35-17-19-13m19 12 28 5 17-19m7 14-28 24-29-4-25 21m23 0 23 8 31-15','Pool'),
    'icicles':('M22 152Q52 129 87 132Q139 123 179 153L164 165L70 172Z','M39 115L53 97L63 103L73 51L89 52L85 111L106 76L117 86L108 117L144 101L145 66L160 56L157 115L173 127L146 145L53 142Z','M46 120l34 4 27-13m-19-8 21-25m9 46 22-15 12-40','Gleam'),
    'ravine':('M20 144L37 71L55 40L68 61L101 59L127 34L157 49L176 98L188 130L153 160L87 173Z','M120 45L101 56L92 75L84 101L102 114L95 126L70 145L32 146L52 157L115 153L123 135Q121 117 107 108L102 101L116 72L131 56Z','M48 70L49 131m13-70-3 60m72-68 4 43m11-46 17 61m-15 7 14 20','Rim'),
    'twin':('M23 153L37 65L67 57L96 80L131 50L168 57L187 139L163 157L59 170Z','M69 65L83 75L73 135L69 145L56 143L65 115ZM131 64L139 70L160 139L147 150L138 130Z','M44 73l-6 61m58-42-4 56m12-56 11 49m44-70 12 54','Pools'),
    'cavewater':('M22 150L30 81L56 55L109 50L166 57L182 80L185 126L167 158L145 156L154 100L141 84L112 77L76 86L57 115L61 152Z','M96 59L107 61L112 122L139 150L126 157L88 140L86 119Z','M37 118l15-35 26-14m36-3 41 12 13 35m-12-52 14 16','Pool'),
    'undersea':('M18 159L29 117L51 93L88 51L120 61L132 90L153 103L176 134L180 158L143 163L132 138L110 125L90 126L70 147L59 166Z','','M30 146l37-22 32-34 24 14m-65-8 39-29m53 60 14 18','Fish'),
    'steps':('M29 151L27 92L57 78L54 55L99 42L132 52L133 84L159 84L173 104L175 129L187 148L174 162L54 172Z','M80 53L121 55L114 81L98 86L103 102L130 104L134 133L159 151L138 161L103 144L102 127L76 121L66 104L69 87L77 79Z','M42 91l11 27-7 31m19-75-4 32m65-57 9 31m12 25 16 8 2 26m-98-9 7 23','Pool'),
    'elephant':('M30 135L56 126L67 89L98 68L133 72L155 89L161 111L173 136L188 151L157 162L142 151L138 125L130 122L107 123L83 151L55 160L29 153Z','','M61 126l19-16 8-26m22 7 17 15-11 12m31-33 5 20-10 11m-64 22 14 6','Pool'),
    'fan':('M17 148L29 65L53 54L89 67L125 55L160 64L182 103L188 144L166 163L51 168Z','M76 68L107 71L119 65L129 73L124 104L144 133L160 146Q116 165 56 150L69 137L62 114Z','M40 72l-5 54m43-36 6 25-15 22m37-58-5 35 14 18m43-26 11 30','Pool'),
    'granite':('M22 149L34 62L67 37L93 52L107 98L121 64L162 37L186 75L184 144L157 168L61 167Z','M107 87L112 93L109 113L119 137L133 154L92 158L96 141L98 122L101 109Z','M41 68l23 28 14 36m-9-88 20 35m35 22 21-30 13 6m-36 50 32-16','Pool'),
    'tropical':('M30 148L31 60L61 32L108 41L143 36L166 49L180 108L179 151L146 171L62 170Z','M118 46L128 50Q126 61 125 77L122 132Q122 149 154 156L136 168L102 157L104 136L108 117Z','M54 52l4 83m15-70-5 64m67-72 7 52m16-39 13 56','Rain')
}


def rock(style,tone,water,seed):
    structure,flow,cracks,detail=ROCKS[style]
    a=shadow(104,172,81,8)
    if detail in ('Pool','Pools','Pines','Shelf','Fish','Rain','Rim'):
        a+=oval(104,153,86,22,water,'#63584b',1.6)
    a+=wash(structure,tone,seed,(19,29,194,168),('#cfb797','#554d43','#dfd0ad'),145)
    a+=line(cracks,'#e7d5b0',2.05,.82)
    if flow:
        a+=path(flow,water,'#658887',1.25,.98)
        a+=f'<clipPath id="fall-{seed}">{path(flow,"white","none")}</clipPath><g clip-path="url(#fall-{seed})">'+''.join(
            line(f'M{x} 39q-10 30 -7 59t6 75','#f3f5e1',width,.75) for x,width in [(62,1.4),(82,2.8),(96,1.7),(108,2.25),(117,1.25),(122,2.9),(139,1.8),(153,1.4)])+'</g>'
    if detail in ('Shelf','Rim','Pines','Rain'):
        for j,(x,y,h) in enumerate({'Shelf':[(44,56,12),(70,53,13),(152,50,14)],'Pines':[(76,65,21),(137,56,25),(147,85,14)],'Rim':[(46,61,16),(153,53,14)],'Rain':[(47,53,13),(151,52,16),(164,72,12)]}[detail]):
            a+=path(f'M{x} {y-h}l-11 {h}h23Z','fern','#626757',1.3)+line(f'M{x} {y-h+8}v{h-5}', '#82745b',1.45)
    if detail=='Fields':
        for y in (144,151,159):a+=line(f'M25 {y}q28-7 52 3t83-3','#d6bd74',2.3)
    if detail in ('Pines','Pool','Pools','Fish','Rain','Gleam','Rim','Shelf'):
        a+=line('M26 158q16 5 27 2m101 0q15 2 28-4m-99 12 31-1','#edf0d3',2.1)
    if detail=='Fish':
        for x,y in [(41,118),(113,107),(144,121),(156,108)]:
            a+=oval(x,y,6,2.6,'#ecbb73')+path(f'M{x-4} {y}l-6-3v6Z','#dc8d66','none')
    return a


LANDS={
    'pond':('M21 127L48 95L87 86L106 73L142 81L177 108L189 138L165 157L126 170L66 164Z','M35 130Q60 115 85 118L128 98L163 109L177 128L160 148L124 160L69 155Z','sun'),
    'glass':('M28 140L51 101L84 65L122 61L156 82L174 122L165 154L118 172L59 167Z','M43 139L69 120L97 117L122 106L153 102L168 128L152 150L114 163L66 157Z','panes'),
    'box':('M29 121L68 86L136 82L174 109L186 141L159 165L82 173L31 153Z','M45 123L73 98L133 93L161 112L170 133L151 145L86 154L49 142Z','branch'),
    'spit':('M22 126L37 98L76 96L103 88L148 97L178 115L187 139L157 165L94 171L41 153Z','M31 129L46 106L79 106L136 109L168 121L173 138L156 155L96 160L57 145Z','cape'),
    'bend':('M19 122L47 81L89 67L133 72L180 102L190 145L144 164L77 174L23 150Z','M176 111Q132 85 84 103Q53 112 71 128Q78 134 113 124Q130 121 129 137Q119 148 49 152L57 164Q128 159 149 140Q161 122 133 113Q116 109 92 117L80 117Q100 103 130 105L174 120Z','rushes'),
    'ice':('M19 127L53 104L84 104L107 88L147 95L176 118L192 135L161 165L104 172L42 155Z','M31 126L70 112L111 101L146 102L177 121L183 135L151 152L103 160L50 146Z','icepath'),
    'trees':('M20 145L30 113L73 92L104 72L133 82L165 113L177 145L161 168L66 173Z','M43 132Q80 94 104 109T162 130L139 154L86 158Z','forest'),
    'basin':('M25 122Q20 90 51 75Q82 51 117 58Q162 65 184 98Q195 129 171 154Q148 175 84 172Q45 169 25 144Z', 'M44 116Q50 86 84 81Q120 63 154 86Q176 99 168 129Q153 152 111 157Q64 153 44 133Z','rings'),
    'mirror':('M17 143L37 127L77 121L93 113L129 112L164 128L193 148L169 168L91 173L46 161Z','M29 145Q56 133 105 128Q168 129 180 149Q162 162 104 165Q60 160 29 145Z','mountains'),
    'boardwalk':('M21 144L36 106L57 81L96 64L135 71L161 98L183 123L189 151L154 165L81 172Z','M67 104Q84 90 98 98Q114 104 102 115L61 117ZM117 126Q135 118 158 127L173 139L161 153L118 153L109 143Z','planks'),
    'cirque':('M21 155L25 96L45 78L61 44L75 53L95 68L127 45L141 37L154 67L178 87L187 129L192 157L152 169L65 175Z','M46 90L68 65L105 99L128 73L147 63L165 86L141 114L100 139L69 123Z','snow'),
    'tombolo':('M17 137L34 116L74 102L123 92L160 99L193 127L171 155L144 169L66 173L36 161Z','M26 138L42 120L84 111L123 99L160 108L179 125L166 146L144 158L74 163L43 152Z','isthmus'),
    'spring':('M19 138L35 104L56 94L78 61L112 70L141 89L162 100L190 130L177 157L134 171L68 168Z','M33 134L54 116L75 108L99 80L125 97L138 109L157 110L179 133L157 151L121 157L63 152Z','bubbles'),
    'lagoon':('M17 143L40 120L59 80L84 56L111 59L135 77L172 94L191 131L169 155L144 167L67 174Z','M32 145L53 128L76 116L91 92L108 88L138 100L162 113L182 132L162 148L137 154L69 166Z','atoll')
}


def land(style,ground,water,seed):
    border,wet,detail=LANDS[style]
    a=shadow(104,173,83,8)+wash(border,ground,seed,(17,35,195,174),('#d4ba9a','#725c4e','#ddd2ad'),117)
    a+=wash(wet,water,seed+100,(23,57,190,167),('#c2e1d6','#86a3a4','#c8dcc2'),65,14)
    details={
        'sun':lambda:oval(112,90,17,17,'#f5c477','#b9864a',1.45)+line('M97 126q23 6 53 0m-57 13 35 1','#eab88d',3),
        'panes':lambda:path('M43 139L74 118L104 118L97 155L67 157Z','fern','#8aa9a0',1.4)+path('M105 117L154 103L169 129L153 150L100 162Z','water','#96bbbb',1.4)+line('M62 146l46-24 34 1','#e3eeda',2),
        'branch':lambda:line('M58 128Q91 106 136 112m-47 4-15-16m26 14 17 16m4-17 14-11','#607876',5)+line('M44 136l8 11 35 10 70-12 14-13','#dbb985',2.2),
        'cape':lambda:path('M29 119L55 102L83 103Q117 88 135 110Q143 126 116 139L73 143L61 135L28 140Z','moss','#637952',1.5)+path('M114 123q-9-8 3-18q9-9 2-19q16 5 12 15q-7 10-2 18Z','smoke','none'),
        'rushes':lambda:''.join(tuft(x,y,8,13,seed+n) for n,(x,y) in enumerate([(45,119),(73,99),(129,98),(162,136),(151,149),(77,149)])),
        'icepath':lambda:path('M45 141L57 138L72 142L90 130L119 132L132 117L155 111L170 118L144 123L130 139L96 140L80 151L60 143Z','ice','#718da2',1.35)+line('M67 120l13 2 14-9m50 33 14-13','#d0e4d8',2.1),
        'forest':lambda:''.join(path(f'M{x} {y-height}l{-height*.27:.1f} {height*.68:.1f}h{height*.18:.1f}l-8 {height*.28:.1f}h{height*.63:.1f}l-8 {-height*.28:.1f}h6Z','fern' if n%2 else 'moss','#5e6b47',1.3)+line(f'M{x} {y-10}v15','#7e6147',1.6) for n,(x,y,height) in enumerate([(45,132,38),(79,100,47),(74,146,38),(107,104,58),(130,116,48),(154,137,35),(110,147,34)])),
        'rings':lambda:line('M50 119Q72 91 110 90Q144 90 160 105M52 143Q81 156 112 152Q138 150 153 137 M70 131q15 7 28 3t36-3','#bee4de',2.2),
        'mountains':lambda:path('M47 133L74 109L93 85L105 105L126 76L154 110L175 141Z','ice','#576e7c',1.65)+path('M47 139l39 14 16-9 24 18 24-16 25-6Z','ice','#5b8590',1.35,.72)+line('M65 133l17-17m49-20 10 13m-31-7 10-9','#f5f4d6',2.25),
        'planks':lambda:path('M41 151L87 135L111 112L146 101L159 105L121 123L97 147L58 160Z','sand','#5b5144',1.25)+line('M61 145l9 8m9-15 9 10m2-17 7 8m5-18 10 9m9-18 8 7m5-13 8 7','#765239',1.15),
        'snow':lambda:line('M47 96l22-20m12 20 16 18m23-14 19-22 16 16m-95 52 27 4m48-20 25-12','#f1efd4',3)+path('M31 143Q63 127 90 147L129 134L179 147L180 154L154 166L71 170Z','redrock','none'),
        'isthmus':lambda:path('M27 141L46 125L74 127L99 133L121 122L140 103L157 107L170 123L159 138L131 139L106 149L71 143L50 150Z','sand','#a28c66',1.6)+path('M118 123L132 101L154 105L159 122Z','moss','none'),
        'bubbles':lambda:''.join(oval(x,y,r,r*.85,'none','#f8f1dc',1.55,.88) for x,y,r in [(68,120,4),(78,105,5),(92,122,4),(110,112,5),(119,137,4),(136,121,2),(153,140,4),(55,132,3)]),
        'atoll':lambda:path('M30 141L58 120L78 111L94 96L112 94L140 105L156 113L127 111L108 104L93 120L72 133L62 148Z','paper','#d0a86d',1.3)+line('M64 87l17-17 21 2m34 18 23 12','#eabf82',2.5)
    }
    return a+details[detail]()+line('M34 151q24 10 49 10m49-1q18 0 28-6','#e8d7ac',1.65,.78)


def petals(x,y,size,fill,count=5):
    center=oval(x,y,5,4,'#dba66d','#98735d',1.2)
    return ''.join(oval(x+dx*size,y+dy*size,size*.66,size*.62,fill,'#906d61',1.3)
                   for dx,dy in [(0,-1),(.92,-.4),(.67,.73),(-.67,.73),(-.92,-.4)][:count])+center


def flower(style,bloom,bed,seed):
    a=shadow(104,174,62,7)
    base,leaf_outline,stems={
        'butter':('M39 146L63 131L113 135L159 149L172 162L131 174L59 170Z','M102 132Q63 109 44 116Q64 134 101 144ZM105 100Q137 85 155 90Q143 113 102 117Z','M101 150Q112 107 95 72'),
        'violet':('M30 142L51 120L129 116L175 146L149 168L67 171Z','M88 127Q57 86 45 99Q59 132 88 136ZM107 115Q134 83 160 98Q136 128 105 127Z','M93 143Q100 109 84 75m21 64q6-29 25-53'),
        'ladder':('M48 157L72 34L92 25L167 45L145 164L136 177L112 160L79 173Z','M112 115q-31-42-42-30q7 18 40 42m5-26q24-27 38-25q-9 15-38 33m-6 20q-28-22-38-13q14 14 34 23m1-22q28-18 35-10q-8 15-34 20','M95 146Q114 104 122 60'),
        'berries':('M34 130Q100 111 177 130L164 161Q96 181 43 161Z','M54 130Q36 88 57 100L78 113Q59 77 88 87L106 109Q102 70 129 86L132 106Q165 79 163 103L149 116Q177 97 174 122L141 131L83 135Z','M48 122Q76 104 108 112T174 112'),
        'lily':('M23 140Q65 108 130 108L183 131L179 156L124 172L70 169Z','M55 148Q52 122 37 103Q67 112 72 145M91 147Q89 101 77 84Q110 103 108 145M132 147Q132 115 166 86Q158 112 146 147','M69 146Q65 111 65 75M106 145Q118 101 102 67M148 139Q145 110 146 86'),
        'trumpet':('M26 148L43 126L82 114L146 117L171 139L152 166L68 172Z','M66 136L38 126Q32 103 65 117L77 123Q81 100 104 104Q112 122 92 131L81 139L112 134Q152 96 163 115Q158 137 132 145Z','M44 146Q76 127 112 132Q140 134 134 102L116 79'),
        'spheres':('M45 146L69 132L129 134L159 156L129 173L76 170Z','M86 140L48 125L58 121L49 111L62 114L59 102L86 123ZM108 124L146 102L139 112L157 114L145 119L150 123L114 134Z','M94 152Q88 106 105 71M98 130Q117 118 129 95M90 134Q82 114 71 98')
    }[style]
    a+=wash(base,bed,seed,(27,80,181,171),('#d5c18a','#685d4e','#e1d6a9'),76)
    a+=path(leaf_outline,'fern','#5b6946',1.5)+line(stems,'#766949',3.1)
    if style=='butter':a+=petals(93,68,18,pigment(bloom),4)+oval(94,70,7,6,'#6e5744')
    if style=='violet':a+=petals(84,76,13,bloom)+petals(131,87,9,bloom)
    if style=='ladder':a+=petals(124,57,10,'#9f8eb6')+petals(111,69,7,'#bba4c0')+petals(134,73,7,'#bba4c0')
    if style=='berries':
        for k,(x,y,r) in enumerate([(53,117,8),(71,103,8),(91,117,9),(110,108,8),(136,115,8),(150,105,6)]):
            a+=oval(x,y,r,r*.87,'redrock','#86514a',1.3)+oval(x-2,y-2,2,1.5,'#f0b894')
    if style=='lily':
        for x,y in [(63,75),(103,64),(146,83)]:
            a+=path(f'M{x-12} {y+10}q-11-17-1-27q4 5 9 10q6-12 11-14q6 10-1 17q12-6 17 1q-10 15-29 13Z','#e1ac55','#aa7444',1.4)
            a+=line(f'M{x} {y+7}l9-14m-8 10 13-1','#f9e7ac',1.7)
    if style=='trumpet':a+=path('M134 105L109 87Q90 91 82 76Q82 55 109 57Q137 49 151 70Q151 87 131 92Z','pink','#936675',1.5)+oval(115,75,23,14,'pink','#d596aa',1.25)+oval(115,78,8,4,'#edbcab')
    if style=='spheres':
        for x,y,r in [(105,67,18),(72,96,11),(131,91,13)]:
            a+=oval(x,y,r,r,'#8a82a7','#66618b',1.4)
            for i in range(16):
                from math import cos,sin
                angle=i*.91;distance=r*(.25+(i%5)*.16)
                a+=oval(x+cos(angle)*distance,y+sin(angle)*distance,2.3,2.25,'#bfaace','#6e6596',.65)
    return a+line('M48 155q24 10 45 9m25-2 20-4','#e1c194',1.85,.71)


def plant(style,body,leaves,seed):
    a=shadow(106,175,72,7)+path('M25 155L58 143L94 145L115 138L157 146L183 157L165 170L74 175Z','peat')
    if style=='cedar':
        a+=wash('M82 159L91 143L93 120L90 115L91 76L96 47L114 53L115 83L118 98L115 112L122 143L143 157L121 165L107 160L89 168L64 164Z',body,seed,(75,48,144,164),('#cba77c','#8a6b59','#d8c291'),115)
        a+=line('M95 152l8-14-4-25m9-30-3 40m12-21-6 17m7 12 9 21m-24-2-8 15','#d1b589',2.1)
        for x,y,w in [(71,64,38),(121,50,51),(142,76,43),(100,95,57)]:
            a+=path(f'M{x-w} {y+4}q21-22 {w} -25q10 6 16 7q18 0 {w-17} 12q-16 10-40 9q-19 8-{w} 5Z',leaves,'#68744e',1.5)
    elif style=='root':
        for i,(x,y,h) in enumerate([(45,116,38),(67,77,70),(93,67,92),(107,65,88),(137,80,66),(155,107,47)]):
            a+=path(f'M{x} {y}q7 11 4 {h*.62:.1f}q6 20 3 38q-10-2-13-17q7-10 1-25L{x-11} {y-5}Z',body,'#675749',1.5)
            a+=oval(x,y-8,22+(i%2)*7,11+i%3,leaves,'#627753',1.25)
        a+=line('M83 154l19-19 10 9m8-29 12 38m20-19 12 23','#d8bb89',2.45)
    elif style=='frost':
        tree='M102 160Q99 127 106 99L98 63L102 42M102 116L80 93L52 80M105 125L126 98L150 87M107 98L125 80L137 55M104 84L87 67L77 45M103 142L77 123L52 120'
        a+=line(tree,'#7d7465',5,.9)+line(tree,'#dce7d8',9,.82)
        for x,y in [(99,56),(88,69),(79,93),(50,78),(57,122),(74,124),(144,90),(124,102),(133,67),(111,70),(104,112),(108,141),(75,47),(135,53)]:
            a+=path(f'M{x-8} {y+5}l4-11 3 3 4-8 3 3-2 5 7-3 1 5-9 5-2 7Z',body,'#9eafb1',.65)
    elif style=='palm':
        for offset,(x,y,w) in enumerate([(59,96,38),(97,65,48),(143,102,37)]):
            a+=path(f'M{x-2} 163Q{x+8} 125 {x-1} {y}L{x+6} {y}Q{x+16} 129 {x+5} 164Z',body,'#6a604a',1.25)
            for j in range(4):a+=line(f'M{x+4} {y+12+j*9}l7-2','#c39971',1.5)
            a+=path(f'M{x+2} {y}q{-w*.6} -35 {-w} -11q12 1 20 18q-13-11-26 5q19-3 26 10q10-21 20-14q-8 10-6 30q10-27 29-30q15 10 27 7q-7-13-33-17q12-11 30-3q-5-20-34-11Z',leaves,'#516c50',1.3)
    return a


def animal(style,body,ground,seed):
    a=shadow(104,170,78,8)
    if style=='pika':
        a+=path('M21 152L48 132L64 139L138 131L184 151L170 163L117 174L53 169Z','basalt')
        for d in ['M38 146L48 119L65 111L92 124L82 150Z','M118 146L141 119L165 128L178 153Z']:
            a+=wash(d,'cliff',seed+len(a),(31,107,179,155),('#bba38a','#7a756a','#cdba99'),75)
        a+=oval(120,113,37,26,body,'#735244',1.5)+oval(97,90,25,24,'brindle','#735244',1.5)+oval(82,73,10,11,body,'#785345',1.25)+oval(108,73,10,11,body,'#785345',1.25)+oval(84,76,6,6,'#bf9b79')+oval(106,76,6,6,'#bf9b79')+oval(91,95,3.2,3.3,'#312d2b')+oval(107,91,3.1,3.1,'#312d2b')+oval(88,105,4.2,2.8,'#4f4540')
    elif style=='stoat':
        a+=path('M30 150L55 138L123 141L170 131L187 149L163 164L73 170Z',ground)
        a+=wash('M43 133Q62 117 96 119Q106 99 122 92L125 73Q141 60 155 62Q171 69 162 82L145 87L141 111L137 134Q122 154 92 151L60 143L39 151L28 146Z',body,seed,(27,59,172,158),('#999c91','#f7ecd3','#b7c0ac'),85)
        a+=path('M37 145L19 148L14 143L30 134L42 134Z','#373b37','#6b6456',1.4)+oval(129,64,7,8,'ice','#677473',1.25)+oval(150,74,2.8,2.6,'#393b39')+oval(163,78,2.8,2.35,'#3f4039')
    elif style=='dragonfly':
        a+=path('M31 152L54 131L90 137L132 134L174 146L166 166L112 174L48 166Z',ground)
        a+=tuft(77,154,22,59,seed)+tuft(144,155,24,41,seed+1)
        for d in ['M96 87Q54 74 30 57Q28 50 39 51Q69 50 107 79Z','M105 82Q55 77 53 98Q64 111 109 90Z','M106 82Q133 48 168 34Q186 33 178 43Q157 71 115 86Z','M115 88Q169 66 177 83Q174 98 109 95Z']:
            a+=path(d,'#dbe9d8','#8ca099',1.4,.93)
        a+=path('M110 82L113 84L110 97L79 130L73 125L94 96L100 85Z',body,'#834742',1.45)+oval(112,82,7,6,'#92473c','#714b3a')+line('M119 87l38-28m-52 25-42-19','#a5b6a7',1.45)
    elif style=='gull':
        a+=oval(104,156,74,20,ground,'#6c7463',1.6)+path('M54 153L68 128L91 123L106 131L125 145L113 159Z','basalt')
        a+=wash('M30 83Q52 63 71 69L94 78L109 75Q150 60 175 40Q184 70 156 92Q136 111 113 119L97 114L79 120L60 113L49 99Q43 95 26 98Z',body,seed,(27,40,180,125),('#dfe5d3','#a2a49a','#52595c'),88)
        a+=path('M151 64Q170 52 175 40L178 62L167 82L145 89L154 79Z M79 109L99 109L112 114L83 119L65 114Z','bird','#5f695f',1.4)+path('M31 86l-18 8 17 3Z','brass','#766342',1.35)+oval(45,85,3.4,3.4,'#3b453c')
    elif style=='coral':
        a+=path('M22 147L53 132L111 125L151 133L186 149L169 167L97 175L47 166Z',ground)
        for n,(x,y,r) in enumerate([(62,118,22),(87,106,29),(115,91,33),(145,108,28),(156,133,25),(89,137,31),(129,141,25)]):
            a+=oval(x,y,r,r*.71,body,'#698371',1.15)
            from random import Random
            rng=Random(seed+n)
            for _ in range(21):
                dx,dy=rng.uniform(-.77,.77),rng.uniform(-.58,.58)
                a+=oval(x+dx*r,y+dy*r,2,1.8,'#d8e3ad','#719076',.65)
    else:
        a+=path('M41 150L78 137L147 139L168 155L149 169L65 169Z','cliff')+line('M41 58Q93 57 135 45L159 40','#695447',7)+path('M132 45Q142 27 163 22L175 25Q163 46 145 51Z','fern')+oval(145,56,7,7,'brass','#7d5e45',1.15)
        a+=path('M102 63Q75 64 37 55Q38 84 61 98Q68 109 65 126Q81 116 93 129L103 119L115 129Q123 117 148 116Q151 101 163 91Q178 76 176 56Q144 64 115 68Z','peat','#5c4e43',2.15)
        a+=line('M104 68Q66 86 66 112M112 68Q140 87 146 110m-43-29-9 33m20-33 8 35','#a38361',2.1,.85)+oval(105,117,13,14,'brindle','#675244',1.45)+oval(98,126,6,7,'brindle','#675244',1.55)+oval(112,127,6,7,'brindle','#675244',1.55)+oval(104,112,2,1.75,'#2d3330')
    return a+line('M48 161q25 7 48 4m35-3 19-5','#dfd4ab',1.7)


DRAW={'rock':rock,'land':land,'flower':flower,'plant':plant,'animal':animal}


def render_sheet(index,fragments,temp):
    basename=f'regional-nature-second-{index:02d}'
    sheet=temp/f'{basename}.svg'
    raw=temp/f'{basename}.png'
    content=''.join(f'<svg x="{n%4*208}" y="{n//4*208}" width="208" height="208" viewBox="0 0 208 208">'
                    f'<g stroke-linecap="round" stroke-linejoin="round">{fragment}</g></svg>' for n,fragment in enumerate(fragments))
    sheet.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1664" height="1664" viewBox="0 0 832 832"><defs>{defs}</defs>{content}</svg>')
    subprocess.run(['inkscape',str(sheet),'--export-filename='+str(raw)],check=True,stdout=subprocess.DEVNULL)
    target=ROOT/'public/assets/catalog'/f'{basename}.webp'
    guide=temp/'crops.json'
    subprocess.run(['python',str(BASE/'pack-collection-sheet.py'),str(raw),str(target),str(guide),
                    '--key','alpha','--slots',','.join(map(str,range(len(fragments))))],check=True)
    return basename,json.loads(guide.read_text())


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--limit',type=int)
    options=parser.parse_args()
    slots=(BASE/'nature-second-content.tsv').read_text().splitlines()
    original=json.loads((BASE/'nature-second-towns.json').read_text())
    names, towns, items, art, fragments = {}, {}, {}, {}, []
    for index,row in enumerate(slots[:options.limit]):
        item,key,name,subject,aliases,park,pin,fact,story,shape=row.split('|')
        info=original[key]
        if 'lat' in info:
            towns[info['id']]=info
        pref=info['pref']
        names.setdefault(pref,'川と森をたどる自然の手帖')
        family,style,tone,accent,seed=shape.split(':')
        fragments.append(DRAW[family](style,tone,accent,int(seed)))
        items[f'nature-second-{item}']={'name':name,'cityId':info['id'],'pref':pref,'place':info['name'],'topic':'nature','subject':subject,
          'aliases':[subject,*aliases.split(',')],'themes':['nature','photo','hike','tour','walk'],
          'sourceName':'環境省 国立公園','source':f'https://www.env.go.jp/nature/nationalparks/list/{park}/spot/#PIN{pin}',
          'verified':'2026-12-19','fact':fact,'story':story,'sheet':f'regional-nature-second-{index//16+1:02d}','art':index%16,'booklet':True}
    with TemporaryDirectory() as name:
        for offset in range(0,len(fragments),16):
            key,guides=render_sheet(offset//16+1,fragments[offset:offset+16],Path(name))
            art[key]=guides
    volume={'names':names,'towns':towns,'items':items,'art':art}
    content='// Original regional nature keepsakes. Generated from the source ledger and artwork.\n'
    content+='export const natureSecondVolume = {\n'
    for section,entries in volume.items():
        lines=',\n'.join('    '+json.dumps(key,ensure_ascii=False)+':'+json.dumps(value,ensure_ascii=False,separators=(',',':')) for key,value in entries.items())
        content+=f'  {section}:{{\n{lines}\n  }},\n'
    (ROOT/'public/regional-nature-second.js').write_text(content+'};\n')
    print(f'Prepared {len(items)} original keepsakes, {len(towns)} representative points, and {len(art)} sheets.')


if __name__=='__main__':
    main()
