#!/usr/bin/env python3
"""Draw the materials folio and package each originally illustrated keepsake."""

import csv
import json
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
TOOLS = runpy.run_path(str(ROOT / 'scripts/paint-craft-folio.py'))
p, l, e, group, clip, grain, shadow, pack = (
    TOOLS[key] for key in ('p', 'l', 'e', 'group', 'clip', 'grain', 'shadow', 'pack')
)
IVORY = '#fff1c8'
GOLD = '#ebc079'
INK = '#534139'
THREAD = '#dbd8a9'


def body(silhouette, color, highlights, finish='', seed=1):
    """Silhouettes and all composition details are authored per object."""
    return (p(silhouette, color) + grain(seed, f'finish-{seed}', silhouette,
            (IVORY, '#997d67', '#e5bc8e'), 105) + l(highlights, IVORY, 1.8) + finish)


def diamond(x, y, w, h, color=GOLD):
    return p(f'M{x-w} {y}l{w}-{h}l{w} {h}l-{w} {h}Z', color, 'none')


def blossoms(x, y, color='pink', radius=3.8):
    return ''.join(e(x+dx*radius,y+dy*radius,radius,radius,color) for dx,dy in
                   ((1,0),(-1,0),(0,1),(0,-1)))+e(x,y,radius*.65,radius*.65,'#fff0ae')


def thread_rows(y, height, x1, x2, count, palette):
    return ''.join(l(f'M{x1} {y+i*height}q{(x2-x1)//2} 5 {x2-x1} -1',
                     palette[i % len(palette)], 1.15,.95) for i in range(count))


def box(top, front, side, shade='wood'):
    return p(front, shade)+p(side, '#845c4c')+p(top, 'amber')


def reel(x,y,shade):
    return (p(f'M{x-12} {y}q12-8 24 0l0 32q-13 8-24 0Z', shade)
            + e(x,y,14,5,'wood',INK) + e(x,y,3,1.5,INK)
            + ''.join(l(f'M{x-10} {y+5+i*3}q10 5 21-1',IVORY,.7,.7) for i in range(9)))


def ojiya():
    frame='M31 89l102-48l48 34v35l-102 49l-48-32Z'
    layers=box('M31 89l102-48l48 34l-102 50Z','M31 89l48 36v34l-48-32Z',
               'M79 125l102-50v35l-102 49Z')
    silk=''.join(l(f'M{44+i*6} {95-i*2.8}q24-8 43 13',palette,3.5)
                 for i,palette in enumerate(['#e6d2ab','#dadbc2','#96b2a7','#a1b8a7','#7098a2',
                                             '#d1c29f','#9f8790','#d7b393','#ebd6a0','#e5c28f',
                                             '#a28c77','#dbceb0']))
    return shadow()+layers+p('M42 90l89-42l40 28l-94 44Z','#6e6a52')+silk+l(
        'M31 92l46 34l100-49M34 103l42 30',IVORY,1.6)+grain(113,'thread-frame',frame,(GOLD,INK,IVORY))


def tokamachi():
    cloth='M58 65q46 6 93-5l-6 94l-20-5l-16 10l-17-9l-21 2Z'
    weave=clip('wave-weave',cloth,thread_rows(70,4.2,52,152,18,('#cfddcc','#91a8a2','#d1d7b0'))
               + ''.join(l(f'M{x} 62q-8 45 2 90','#d9e4ce',1.05,.65) for x in range(65,150,8)))
    return shadow(105,169,65)+p('M53 167l12-96h5l-10 97Z','wood')+p('M141 165l-4-96h6l7 96Z','wood')+p(
        'M42 62q2-7 9-7l112-4q7 0 6 7l-118 11Z','amber')+body(cloth,'blue','M61 68q40 7 86-5',weave,116)


def ushikubi():
    mat='M40 117l73-27l51 27l-75 42Z'
    shuttle='M42 98q16-6 99-60q15-8 39-5q-6 23-19 32l-97 63q-12-12-22-30Z'
    marks=l('M52 112l12 11m6-19l11 11m18-23l10 11m13-25l9 11m13-24l9 9M86 98l52-35',GOLD,1.35)
    return shadow()+body(mat,'cream','M47 117l40 34l65-34',marks,1181)+body(shuttle,'bamboo',
        'M50 99l101-61l19-2M62 121l94-62',p('M83 79l33-23q11-7 25 3l-33 24q-11 8-25-4Z',INK)
        +group(reel(0,0,'teal'),'translate(115 69) rotate(55) scale(.52)'),118)


def hakata():
    cover='M49 68l85-30l29 94l-81 38Z'
    stripe=''.join(l(f'M{59+i*6} {64-i*2.2}l33 100',('#dfcfa0','#8ba5a2','#615a68')[i%3],1,.93)
                   for i in range(14))
    crowns=''.join(diamond(88+i*14,97-i*6,5,7,IVORY) for i in range(4))
    return shadow()+p('M53 72l83-27l29 91l-83 38Z','cream')+body(cover,'red','M55 69l30 91',
        clip('cover-check',cover,stripe+crowns+l('M53 79l84-30M78 155l81-37',GOLD,1.75)),123)


def shuri():
    left='M33 122l79-79l65 90l-91 28Z'
    sash='M70 142l42-99l65 90l-72 21Z'
    shapes=''.join(blossoms(x,y,'pink',3.3)+diamond(x-8,y+2,3,2,'#d5cc8f')
                   for x,y in ((108,79),(126,94),(144,113),(95,105),(115,120),(132,134)))
    return shadow()+body(left,'amber','M41 122l44 31',p('M34 121l78-78l-42 99Z','green'),1311)+body(
        sash,'green','M72 136l39-89M110 149l54-14',clip('shuri-pattern',sash,shapes+thread_rows(73,4,68,175,20,('#819780','#788473'))),1312)


def yaeyama():
    base=box('M40 93l87-9l47 34l-90 15Z','M40 93l44 40v20l-44-33Z','M84 133l90-15v24l-90 15Z')
    band='M49 88q28-25 57-23q19 3 20 20q-2 15-49 26l-9 16l-16-8l13-18Z'
    braid=''.join(diamond(56+i*10,101-i*2,3,3,IVORY) for i in range(7))
    return shadow()+p('M41 93l-1-63l88 3l-1 51Z','wood')+p('M48 39l71 2v40l-71 9Z','cream')+base+body(
        band,'blue','M54 85q21-18 53-17M73 110q40-14 49-25',clip('belt-check',band,braid),134)+l('M86 137l79-14',IVORY)


def haebaru():
    pillow='M45 82q16-19 38-13l55-11q17-3 22 17l11 44q3 20-24 21l-66 15q-24 6-33-13l-10-45Z'
    flora=''.join(blossoms(x,y,'cream',4.2)+diamond(x+8,y-4,3,2,'#aec597')
                  for x,y in ((67,101),(95,91),(119,87),(145,81),(76,123),(102,116),(128,108),(154,115)))
    tassels=p('M47 81l-21-15q-3 11 5 20l-5 4l8 6l15-5ZM161 129l20 1l-2 10l10 5l-12 6l-19-13Z','bamboo')
    return shadow()+tassels+body(pillow,'pink','M49 84q14-15 32-9l61-10M57 142q10 8 30 4l66-17',clip('pillow-flowers',pillow,flora),137)


def kaga():
    pouch='M74 65q28 8 66-4q-10 17-6 26q40 23 37 54q-12 27-70 24q-52 0-65-24q0-33 40-52Z'
    stems=l('M61 146q29-42 45-12m-12 18q1-43 50-58m-51 39q13-19 29-18m-50 8q5-11 9-17',
            '#9eb08c',2.1)
    flower=''.join(blossoms(x,y,c,5) for x,y,c in ((77,113,'pink'),(135,99,'cream'),(124,124,'blue'),(104,114,'red')))
    return shadow()+p('M76 75l-7-21l25 6l19-11l25 12l11-6l-8 21Z','bamboo')+body(
        pouch,'blue','M53 127q-4 15 18 24M106 159q44 0 52-19',clip('botanical',pouch,stems+flower),203)+p(
        'M71 80q33 7 68-5l0 9q-43 10-67 4Z','brass')+l('M135 80q12 31 32 26m-29-21q17 3 23 18','#d9b47c',2)


def nagoya_dye():
    facets=(
        ('M103 149l-74-15l-5-32l80 25Z','red'),('M104 147l-55-71l13-22l53 74Z','blue'),
        ('M103 148l-12-97l28 0l6 87Z','cinder'),('M107 145l29-95l26 12l-28 87Z','black'),
        ('M114 150l53-68l24 20l-43 58Z','#4b3c4b'))
    return (shadow()+''.join(body(shape,color,highlight,seed=206+i) for i,((shape,color),highlight) in enumerate(zip(facets,
            ('M33 108l65 24','M54 73l45 65','M96 58l17 79','M140 57l20 9','M173 90l12 14'))))
            +diamond(148,81,7,6,IVORY)+diamond(148,81,3,2,INK)+e(122,144,7,7,'brass',INK)
            +p('M120 154q38-11 50 4q-9 17-42 10Z','wood'))


def kanoko():
    cloth='M36 97l98-23l45 42l-104 45Z'
    dots=''.join(diamond(x,y,4.2,3.9,IVORY)+e(x,y,1,1,INK)
                 for x,y in ((51,100),(60,109),(70,118),(80,127),(90,135),(98,121),(110,117),(119,108),
                             (130,101),(140,119),(130,127),(119,137),(106,145),(87,112),(101,107),
                             (111,95),(121,89),(75,100)))
    return (shadow()+body(cloth,'pink','M41 98l88-18M80 155l94-41',clip('fawn-dots',cloth,dots),207)
        +group(reel(0,0,'amber'),'translate(136 44) rotate(16) scale(.86)')+l(
            'M152 70q-25 23-13 45q10 4 13 9m-9-31q-31-12-39-3', '#9b704c',2.1))


def kyo_dye():
    panel='M76 42q42 7 68 1l4 104q-34 18-79 5Z'
    stems=l('M85 147q35-57 31-72m-13 52q18-15 31-23m-30 22q-3-21-18-27', '#8ea390',2.3)
    petals=''.join(blossoms(x,y,c,6) for x,y,c in ((115,72,'red'),(130,103,'pink'),(120,116,'cream'),(88,99,'teal')))
    return shadow(107,167,48)+p('M92 44l15-19l23 18', 'none','#a17a5d',2)+p(
        'M65 45l88-6l1 9l-89 8Z','wood')+body(panel,'cream','M78 49l64-3M74 147q34 10 69-7',
        clip('dye-drape',panel,stems+petals),208)+p('M64 149q47 12 87-7l1 8q-40 20-88 9Z','bamboo')


def naniwa():
    cloth_left='M59 60h52q-4 36 5 74l-46 7q-13-41-11-81Z'
    cloth_right='M114 61l40-6q-12 34 11 59l-47 12Z'
    stand=l('M52 159l-1-99l-11 3m115-6l12-3l16 102M35 144l154-5', '#91654c',4.3)
    design=l('M61 81q31-9 47 1m-45 11q29-11 48-2m-45 14q23-11 46-4m-42 15q21-13 43-6',
             '#fff4d1',3.2)
    sun=e(136,79,11,11,'#d6ad73')+l('M115 108q29-19 45-8m-42 17q29-16 43-11',THREAD,3)
    return shadow()+stand+body(cloth_left,'blue','M62 64h42',clip('naniwa-left',cloth_left,design),2100)+body(
        cloth_right,'red','M117 64l31-6',clip('naniwa-right',cloth_right,sun),2101)+l('M39 62l130-13',GOLD,3.3)


def embroidery():
    rings=e(95,97,62,53,'wood',INK,2)+e(96,96,53,45,'cream','#7e6153',1.7)
    branch=l('M70 125q27-20 55-57m-34 36q-11-9-18-11m28 2q15-2 27-8','#718668',2)
    leaves=''.join(p(f'M{x} {y}q5-13 18-13q-4 11-18 13Z',tone, '#788d6a', .8) for x,y,tone in
                  ((103,85,'green'),(82,107,'green'),(101,103,'teal'),(59,118,'pink')))
    needle=l('M147 103l23-42m-17 13q5-8 8-4t-3 6Z','#667978',1.7)
    return shadow()+rings+branch+leaves+l('M70 73q19-16 50-8M54 98q3 22 32 35',IVORY,1.7)+p(
        'M90 48l5-19l18 4l-6 15Z','brass')+needle+group(reel(0,0,'pink'),'translate(156 131) scale(.69)')


def kumihimo():
    legs=p('M63 72l9-1l-13 76l-13 0ZM139 70l10 2l11 70l-9 8Z','wood')
    wheel=e(104,67,60,23,'amber',INK,1.45)+e(103,68,16,8,'wood',INK)
    bobbins=''.join(l(f'M{x} 63q{105-x} 7 {end-x} 69', tone,2.1)+group(reel(0,0,tone),f'translate({end} 124) scale(.45)')
                   for x,end,tone in ((62,67,'blue'),(80,88,'red'),(102,106,'bamboo'),(129,120,'pink'),(143,139,'green')))
    return shadow()+legs+wheel+bobbins+l('M48 66q25-16 55-17M107 77q7 16-3 45',IVORY,1.5)+p(
        'M97 88q13 34 8 63l-8 2q6-34-6-64Z','bamboo')


def izushi():
    opening='M105 53c-8 23-28 14-38 27c-13 17 15 30 33 23c14 20 53-1 38-20q-18-4-21-24Z'
    leaf='M105 36c-14 37-40 12-54 33c-22 29 10 44 33 44q-25 26 6 30q18-3 26-28q26 10 40-9t-4-35q-34 1-35-28Z'
    return shadow(106,160,66)+p('M69 139q46-14 74 6l10 14l-84 6l-14-9Z','teal')+body(
        leaf,'cream','M112 42q11 33 32 33m-91 1q-11 18 9 29',p(opening,'#b7c4b5','#9ca89a',1.15)+blossoms(101,116,'cream',5)+l('M72 107q9 1 17 0M123 115q16-3 25-10','#8b9d98',1.28),416)


def iwami():
    urn='M79 60q-38 19-34 61q2 43 60 44q60 1 63-37q5-44-34-68Z'
    ornament=l('M50 119q17-17 28 0t26 0t26 0t29 0m-106 12q16-14 25 0t26 0t26 0t29 0','#e3b78b',2.2)
    return shadow()+body(urn,'clay','M58 142q14 15 50 17',ornament,417)+e(107,62,43,14,'amber',INK,1.5)+e(
        107,62,37,8,'#663d36')+e(106,63,31,4,'#9c6353')+p('M64 67q45 14 83-1l-3 10q-47 18-76-2Z','wood')


def koishiwara():
    bowl='M33 93q11 45 55 59q52 14 86-49l6-11Z'
    flecks=''.join(l(f'M{x} {y}l3 2m1 7l2 2m1 7l2 2','#ecd9a7',1.6) for x,y in
                   ((52,107),(66,114),(83,120),(99,123),(116,118),(134,111),(149,107)))
    ridges=''.join(l(f'M{43+i*10} {97+abs(5-i)*.2}l{27-i*5} 14','#d5cba1',1.1) for i in range(13))
    return (shadow()+p('M81 145h46l-3 14q-21 9-40-1Z','green')+body(bowl,'green','M51 121q47 29 103-13',flecks,422)
        +e(106,92,74,22,'cream',INK)+e(107,92,64,14,'#9d8864')+ridges+p('M119 93l43-50q11-11 22 2l-48 56Z','bamboo'))


def karatsu():
    front='M29 103l95-32l58 39l-90 45Z'
    sail=p('M108 88l5 27l-31 3Z','#9c7257','#80604c')+p('M115 96l22 12l-19 7Z','cream','#927259')
    water=l('M48 118q38-7 75-30m-58 39q41-10 73-32m-59 42q46-13 73-29','#c49d70',1.2)
    return shadow()+p('M29 103l63 52l90-45l-9 13l-79 39l-64-48Z','clay')+body(
        front,'cream','M37 103l87-28l51 35M94 151l80-39',clip('karatsu-paint',front,water+sail+
        p('M79 121l57-14l-18 18l-30 4Z','#9c7257','#896348')),425)


def tsuboya():
    ears=p('M68 67l-13-24q-3-10 11-14l30 19m41 10l15-21q14 11 12 27l-10 14Z','clay')
    lion='M68 60q25-26 53-6q25-8 42 14q13 19-4 37q4 45-32 47l-69-4q-21-12-11-29l13-11q-26-13-14-29Z'
    tail=l('M142 125q40 2 35-23q-6-18-15-6q0 7 3 10','#92604f',6)
    return shadow()+tail+ears+body(lion,'clay','M56 81q7-6 17-7m-25 61q14 11 33 9M114 150l19-1',p(
        'M62 109q4-22 27-24l34 8q11 16-13 25H82Z','amber')+p('M75 119q21 9 45-5l-5 15l-32 5Z','red')
        +e(78,73,6,7,INK)+e(118,78,6,7,INK)+e(99,96,9,4,INK)+l('M78 123l6 6l4-6m13 3l4-7',IVORY,2),431)


def sanshu():
    roof='M31 141q20-21 31-57q8-22 29-36q14-9 26 9q22 11 35 40q3 22 30 42l-15 11q-56-14-129 1Z'
    clouds=''.join(l(d,'#cad2c6',2.0) for d in ('M63 118q-13-10 6-25q16-9 25 2q4 11-11 13m-2 18q35-23 52-5',
        'M119 77q18-3 20 15q16-2 21 16q-8 17-25 5','M79 87q2-15 24-18q17 2 26 19'))
    return shadow()+p('M37 149q57-17 130-1l14 10q-74 18-141 3Z','cinder')+body(roof,'silver',
        'M43 135q20-19 28-45q12-28 26-32m29 15q20 16 23 41',clouds,432)


def odawara():
    shape='M31 101q0 46 74 52q74-5 75-52Z'
    rings=''.join(e(106,101,r,r*.41,'none',tone,.95,.8) for r,tone in
                  ((70,'#633e33'),(62,'#b18260'),(53,'#936348'),(46,'#e6bc87'),(40,'#a67655'),(31,'#deae7c'),(20,'#885539')))
    crescent=l('M59 91q20-11 53-10m19 0q16 5 25 13M79 106q24 12 53 2',
                '#fbd7a9',2)
    return shadow()+body(shape,'wood','M44 127q27 22 80 20',seed=508)+e(106,101,74,34,'amber',INK,1.5)+rings+crescent


def niigata():
    tube='M57 64q34-20 70 1l-8 87q-36 21-58-2Z'
    nodes=l('M60 88q30 12 64 1m-63 27q33 12 61 1m-59 26q30 11 56 1','#e9c17c',2.7)
    brush=p('M94 86l45-37l9 8l-44 42Z','wood')+p('M136 49q3-18 28-22q-1 20-18 30Z','cream')
    return shadow()+brush+body(tube,'green','M66 76l3 59M112 139l6-59',nodes,510)+e(92,63,35,12,'wood',INK)+e(
        92,64,29,7,'#657050')+p('M79 67l43-39l7 8l-37 37Z','bamboo')+p('M122 28q6-16 22-20q4 20-16 28Z','black')


def kanazawa_box():
    painted='M37 88l82-43l61 40l-84 51Z'
    crescent=p('M111 57c-17 5-15 24-2 27q17 3 26-13q-11 7-21 2q-7-7-3-16Z','brass','none')
    twigs=l('M82 126q26-31 64-30m-35 10q7 1 18 12m-36-5q-2-11-13-18m42-1q4-11 15-18','#d8ad63',1.8)
    return shadow()+p('M37 88l59 48l84-51v23l-85 54l-57-46Z','black')+body(
        painted,'black','M42 87l77-36l56 35M99 132l75-46',crescent+twigs,515)+l('M98 141l80-47',GOLD,1.8)


def kyoto_stand():
    plate='M38 76q65-25 138-3l-14 24q-52 22-111 0Z'
    legs=p('M71 100q26 25 22 48l-25 9l11 6l55 1l8-7l-25-11q1-31 23-46Z','black')
    bird=p('M85 80q19-17 28-10l10-6l-3 10q21 3 22 12q-15 4-28-2l-17 8l-21-1Z','brass','none')
    return shadow()+legs+body(plate,'red','M48 76q59-20 122-3M53 95q53 15 99-1',bird+
        l('M89 150q18 8 38 3',GOLD,1.2),519)+l('M98 108l-2 30',GOLD,1.7)


def nagoya_chest():
    face='M45 48l103 4v89l-103 3Z'
    tray=p('M56 119l81-8l23 27l-90 13Z','cream')+p('M69 151l91-13l-3 13l-90 14Z','amber')
    joints=''.join(l(f'M46 {58+i*9}l10-1v3l-10 1m99-4l-9-1v3l9 1','#93634b',1.1)
                   for i in range(9))
    return shadow()+box('M45 48l31-19l96 7l-24 16Z',face,'M148 52l24-16v94l-24 11Z')+body(
        face,'cream','M47 52l98 4M48 139l97-3',joints+p('M59 66l74 2l-1 42l-74 4Z','amber')
        +p('M83 89q12-6 24-1l1 5l-26 1Z','brass'),617)+tray+l('M74 155l74-11',IVORY,1.85)


def kyoto_shelf():
    post='M46 50l11 1l8 110l-12 0ZM143 48l11 0l5 111l-12 1Z'
    shelf=p('M48 74l105-4l13 12l-109 6Z','amber')+p('M53 118l103-4l9 11l-108 6Z','amber')
    tea=e(117,114,22,6,'cream',INK)+p('M99 98h32q-1 19-16 20q-14-2-16-20Z','green')+e(115,98,16,5,'cream',INK)
    return shadow()+p(post,'wood')+p('M35 50l104-11l25 8l-112 13Z','wood')+shelf+tea+p(
        'M66 70q7-16 10-29q12-3 16 0l7 31Z','blue')+l('M59 61l5 91m85-95l3 91M58 86l105-5M58 130l103-6',IVORY,1.8)


def osaka_transom():
    outer='M35 73l137-2l5 62l-140 8Z'
    inner='M45 82l118-1l2 42l-118 9Z'
    waves=''.join(p(f'M{x} {125-(x%5)}q15-32 42-31q-1 14-10 15q-5-7-11-1t5 7l9 1l-3 4Z','amber',INK,.8)
                  for x in (38,72,106,141))
    return shadow(103,146,75)+p('M34 78l15-12l122-1l6 9Z','bamboo')+body(outer,'wood',
        'M38 75l129-2M40 136l131-7',p(inner,'#7d9b98')+clip('open-wave',inner,waves)
        +l('M49 84l117-2m-118 45l114-7',GOLD,1.75),620)


def inshu():
    letter='M45 110l92-24l37 32l-112 49Z'
    marks=l('M66 119l53-20m-48 28l69-23m-53 25l48-18m-42 24l29-13','#77655b',1.4)
    brush=p('M54 123l76-75l13 5l-77 79Z','red')+p('M49 120q-18 3-18 29q17 5 36-22Z','black')
    return shadow()+body(letter,'cream','M51 111l83-21M65 159l99-41',marks,905)+brush+l('M78 104l54-52',GOLD,1.4)


def sekishu():
    board='M37 142l-1-82l103-22l30 94l-117 31Z'
    wet='M51 71l82-18l22 63q-21 20-58 24q-13 1-40-8Z'
    peel=p('M119 133q20-9 35-17q-6 20-32 28l-20-2Z','cream')
    return (shadow()+body(board,'wood','M42 63l94-20M55 155l108-28',thread_rows(79,5,42,151,14,('#af7854','#d1a06d')),906)
        +body(wet,'cream','M58 72l69-14M58 125q30 13 49 9',peel,9062)+l('M75 85q29-5 49-13m-49 23q27-4 53-15','#cfb99c',.85))


def suzuka():
    mold='M37 128l61-58l38 19l-56 67Z'
    stick='M86 122l45-74l27 13l-41 78Z'
    bough=l('M41 125q23-23 58-44m-25 13q-15 0-22 5m19-3q6-15 18-21m-28 36q13 0 20-6',
            '#e7c894',1.55)
    return shadow()+p('M37 128l43 28l56-67l-2 10l-53 63l-44-25Z','wood')+body(
        mold,'bamboo','M43 128l57-54l30 15',bough,1003)+body(stick,'black','M91 122l42-68M112 134l39-69',l(
            'M102 119l36-63',GOLD,1.55),10031)


def nara_ball():
    ball='M64 120q4-32 44-39q46-7 64 20q7 18-9 39q-21 24-61 12q-32-8-38-32Z'
    folds=l('M87 107q7-16 19-16m-13 40q10-8 11-18q2-9 13-14m7-8q1 9-3 17m13-10q10 4 10 13',
            '#8a776d',2.2)
    return shadow()+p('M33 132l94-28l53 24l-76 29Z','cream')+p('M33 132l71 25l76-29l-10 15l-59 19Z','wood')+body(
        ball,'black','M82 100q10-12 23-13m35 2q22 6 27 17',folds,10051)+e(53,130,8,4,'#544940')


def izumo():
    base=p('M55 154l54-20l44 16l-5 17l-87 4Z','silver')+p('M88 142l10-58l17 0l13 58l-18 10Z','teal')
    top='M64 77l11-8l14-8l13-24l18 23l14 9l13 6l-15 11l-53 5Z'
    housing=p('M78 76l53-7l-2 40l-51 6Z','cream')+p('M91 85q11-12 21-3l-1 18l-21 6Z','black')
    return shadow(104,172,52)+base+housing+body(top,'silver','M73 76l20-12l10-20l10 20l20 11',seed=1104)+l(
        'M95 130l7-15m17 26l8-3m-49 21l19-6m26 1l15 4','#f7ead4',1.2)


def crystal():
    stone='M70 117l-3-55l40-27l39 25l-6 64l-30 26Z'
    facets=p('M67 62l43 26l-1 62l-39-33Z','blue')+p('M107 35l3 53l36-28Z','teal')+p(
        'M110 88l36-28l-6 64l-30 26Z','silver')+p('M70 62l14 39l25 14l1-27Z','#9ed7d0')
    return shadow()+p('M69 145l38-12l45 14l1 13l-84 4Z','wood')+body(stone,'teal',
        'M67 62l40-27l39 25m-75 5l1 50l33 29',facets+l('M113 88v53l24-19m-36-78l-4 27',IVORY,2.1),1201)+p(
        'M98 42l4-18l13 1l4 16l-6 0l-4-12l-4 1l-2 11Z','brass')


def oshie():
    frame='M44 58l119-8l9 98l-119 11Z'
    backing='M52 65l104-6l8 82l-105 10Z'
    bird='M77 112q13-26 45-27l17-16q14 0 15 11l-13 10q0 29-36 29l-20 15l-11-7q-12 0-14-6Z'
    fur=p('M75 126q15-11 22-21q17-14 42-9q-4 9-23 17l-18 14l-14 12Z','pink')
    clouds=''.join(e(x,y,rx,ry,'#d7c4a2', '#ac967a',.6) for x,y,rx,ry in ((70,82,13,8),(92,80,16,10),(68,89,19,7),(146,127,12,8)))
    return shadow()+p('M78 60l28-32l32 22','none','#9b795b',1.5)+body(frame,'bamboo','M51 63l106-8m-98 99l107-10',
        p(backing,'blue')+clouds+body(bird,'cream','M79 113q11-17 40-23M142 75l6 4',fur+e(139,80,2,2,INK),13042),13041)


def suruga():
    rear=e(144,80,33,11,'red',INK)+p('M126 83l35-2l8 45l-51 2Z','black')+p('M116 125l52-3l3 7l-57 3Z','brass')
    tabletop='M43 106l67-16l38 22l-73 28Z'
    front=p('M43 106l32 34l73-28l-2 12l-72 29l-33-32Z','red')+p('M58 132l13 12l-2 17l-9-4Zm69-2l-3 22l8-3l3-24Z','wood')
    return shadow()+rear+front+body(tabletop,'black','M48 105l62-11l33 18M75 135l67-23',e(
        92,113,14,7,'brass',INK)+e(92,112,9,3,'red')+l('M61 115l13-4m42-7l10 2',GOLD,1.8),1305)


def inden():
    bag='M48 92q23-18 55-26q43-4 60 6q22 21 11 55q-6 26-62 33q-66 3-72-30q-6-21 8-38Z'
    spots=''.join(e(x,y,2.8,2.2,'#e0c292')+e(x+1,y+1,1.3,1,'#f2d9aa') for x,y in
                  ((51,105),(63,115),(74,126),(85,134),(103,138),(119,141),(137,136),(151,130),(163,116),
                   (69,106),(81,115),(93,126),(112,129),(128,123),(141,121),(153,107),(101,111),(118,116),(135,106),
                   (93,101),(107,101),(127,97),(140,96),(153,94)))
    clasps=e(109,64,8,7,'brass',INK)+e(123,60,7,6,'brass',INK)
    return shadow()+body(bag,'black','M45 121q5 23 26 29M113 156q47-7 55-26',
        clip('pressed-dots',bag,spots),1407)+p('M47 93q58-35 112-21l8 7q-56-12-118 25Z','brass')+clasps


def seal():
    shaft='M102 45l34 3l-4 75l-14 10l-24-16Z'
    sheet='M37 119l50-26l50 32l-49 35Z'
    imprint=p('M61 123l22-13l25 14l-24 17Z','none','#b76851',1.85)+p(
        'M77 125q7-14 16-7q-1 10-13 13l-5 4Z','red','none')
    return shadow()+body(sheet,'cream','M43 119l44-21M88 156l45-32',imprint,14081)+body(shaft,'wood',
        'M104 49l-6 65m32-62l-1 69',p('M102 45l20-12l28 5l-14 10Z','amber')+p(
            'M136 48l14-10l-5 78l-13 7Z','black')+l('M104 73q10-9 20 3m-23 29q14-7 21-6',GOLD,1.25),1408)


def kyoto_fan():
    fan='M61 42q31-20 78-5q41 16 34 49q-6 38-61 47q-42 7-63-26q-23-40 12-65Z'
    spread=''.join(l(f'M107 130q{x-110} -44 {x-107} {y-130}', '#aa8c6d',1.05,.68) for x,y in
                   ((50,70),(55,55),(68,46),(82,40),(98,37),(114,37),(130,39),(146,43),(158,51),(166,65),(169,80),(160,101),(150,113)))
    stems=l('M68 105q31-36 66-33m-26 20q19 3 30 15m-28-22q-15-17-24-21','#93a581',1.75)
    flowers=''.join(blossoms(x,y,'blue',5) for x,y in ((91,64),(127,74),(133,104),(74,94)))
    return shadow(107,170,46)+p('M103 123l12-1l4 48l-9 8l-6-7Z','bamboo')+body(
        fan,'cream','M57 56q35-28 79-13m33 33q-5 29-42 44',clip('fan-frame',fan,spread+stems+flowers),1412)


def sanshin():
    sound='M47 119q18-26 49-29q28 3 35 27q5 29-30 40q-25 11-50-5q-14-14-4-33Z'
    neck=p('M73 130l73-98l10 8l-69 100Z','wood')+p('M144 35l11-12l16 7l-16 22Z','black')
    pattern=''.join(diamond(x,y,4,3,'#b09b72') for x,y in
          ((55,122),(65,117),(76,110),(88,105),(98,115),(110,119),(118,132),(105,142),(90,145),(75,141),(62,134)))
    string=l('M71 135l81-101M76 137l82-101M80 139l83-99',IVORY,.65)
    return shadow()+body(sound,'cream','M50 124q11-19 38-26M57 149q22 15 41 2',clip('sanshin-skin',sound,pattern),1420)+neck+string+e(
        149,33,5,4,'wood',INK)+e(161,39,6,4,'wood',INK)+e(154,48,5,4,'wood',INK)


def stencil():
    screen='M52 58l91-20l33 74l-99 41Z'
    leaves=''.join(p(f'M{x} {y}q-2-12 12-17q3 11-12 17Z','#e6d7a1','#84674b',.85) for x,y in
                   ((63,82),(80,78),(103,73),(124,67),(71,101),(90,96),(112,90),(132,84),(79,125),
                    (100,115),(121,108),(141,99),(109,131),(133,122),(148,113)))
    cloth='M29 129l83-40l51 37l-87 41Z'
    return shadow()+body(cloth,'blue','M35 130l41 31l81-36',thread_rows(122,3,31,162,14,('#6997a7','#85a4a2')),15031)+body(
        screen,'amber','M58 60l84-18M78 146l91-34',clip('paper-cutting',screen,leaves),1503)


DRAWINGS = {
    '0113': ojiya, '0116': tokamachi, '0118': ushikubi, '0123': hakata, '0131': shuri,
    '0134': yaeyama, '0137': haebaru, '0203': kaga, '0206': nagoya_dye, '0207': kanoko,
    '0208': kyo_dye, '02100': naniwa, '0303': embroidery, '0304': kumihimo, '0416': izushi,
    '0417': iwami, '0422': koishiwara, '0425': karatsu, '0431': tsuboya, '0432': sanshu,
    '0508': odawara, '0510': niigata, '0515': kanazawa_box, '0519': kyoto_stand, '0617': nagoya_chest,
    '0619': kyoto_shelf, '0620': osaka_transom, '0905': inshu, '0906': sekishu, '1003': suzuka,
    '10051': nara_ball, '1104': izumo, '1201': crystal, '13041': oshie, '1305': suruga,
    '1407': inden, '1408': seal, '1412': kyoto_fan, '1420': sanshin, '1503': stencil,
}


def main():
    with (ROOT / 'scripts/materials-folio-content.tsv').open(encoding='utf8') as contents:
        rows = list(csv.DictReader(contents, delimiter='|'))
    towns = json.loads((ROOT / 'scripts/materials-folio-towns.json').read_text(encoding='utf8'))
    names, items, art, images = {}, {}, {}, []
    assert {row['code'] for row in rows} == set(DRAWINGS)
    with TemporaryDirectory() as temporary:
        for start in range(0, len(rows), 16):
            sheet = f'regional-materials-folio-{start//16+1:02}'
            batch = rows[start:start+16]
            art[sheet], path = pack(sheet, [DRAWINGS[row['code']] for row in batch], Path(temporary))
            images.append(path)
            for slot, row in enumerate(batch):
                code, key, ident, subject = (row[k] for k in ('code','town','id','subject'))
                town = towns[key]
                names[town['pref']] = '素材と手仕事の手帖'
                items[ident] = dict(cityId=key, pref=town['pref'], place=town['name'], name=row['name'],
                    subject=subject, topic='craft', aliases=[subject, f'{town["name"]}の{subject}'],
                    themes=['art','tour'], fact=row['fact'], story=row['story'], booklet=True,
                    sourceName='伝統的工芸品産業振興協会', source=f'https://kougeihin.jp/craft/{code}/',
                    verified='2026-12-19', sheet=sheet, art=slot)
    output = ROOT / 'public/regional-materials-folio.js'
    output.write_text('// Generated by scripts/paint-materials-folio.py. City ids are shared with earlier folios.\n'
        + 'export const materialsFolioVolume='
        + json.dumps(dict(names=names,towns={},items=items,art=art),ensure_ascii=False,separators=(',',':'),indent=2)
        + ';\n', encoding='utf8')
    display = Image.new('RGB', (len(images)*524+12, 556), '#f5e7cc')
    ImageDraw.Draw(display).text((16,10),'MATERIALS & WORKMANSHIP / ORIGINAL ART QA',fill='#534238')
    for index, path in enumerate(images):
        with Image.open(path) as source:
            display.paste(source, (12+index*524,28), source)
    display.save(ROOT/'docs/screenshots/materials-folio-art.jpg',quality=90,subsampling=0,optimize=True)
    print(f'Packed {len(items)} objects in {len(names)} prefectures using {len(towns)} existing town references.')


if __name__ == '__main__':
    main()
