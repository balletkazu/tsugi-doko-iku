#!/usr/bin/env python3
"""Draw the second food folio from its verified editorial ledger."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import runpy
import shutil
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image


root = Path(__file__).resolve().parents[1]
living = runpy.run_path(str(root / 'scripts/paint-living-folio.py'))
base = living['base']
assemble = living['assemble']
vessel, stroke, disks, whole_fish, garnish = (living[key] for key in ('vessel','stroke','disks','whole_fish','garnish'))
p,e,bowl,shadow,turn,leaf,tile,grains = (base[key] for key in ('path','ellipse','bowl','shadow','rotated','leaf','tile','grains'))


def wrapper(x,y,angle):
    design=p(f'M{x-27} {y}q7-27 31-22q23 6 20 22q-18 26-51 0Z','rice')
    design+=p(f'M{x-31} {y+7}q14-18 32-11t32-8q-6 20-36 24q-22 5-28-5Z','jade')
    design+=stroke(f'M{x-26} {y+8}q25-1 52-13m-34 13l-3-7m18 2l8 3','#d5d4a5',1.5)
    return turn(design,angle,x,y)


def spiral(x,y,angle):
    hoop=disks(x,y,21,14,'jade')+e(x,y-2,17,11,'rice')
    for dx,dy in [(0,-6),(6,-1),(3,4),(-4,4),(-6,-2)]:
        hoop+=e(x+dx,y+dy,3.6,2.6,'clay','#ad6e69',.7)
    hoop+=e(x,y-1,2.8,2.3,'egg')+leaf(x+11,y-1,7,47)
    return turn(hoop,angle,x,y)


def caption(x,y,length,color='wood'):
    return stroke(f'M{x} {y}l{length} -11m-{length-1} 16l{length} -11', '#a77b58' if color=='wood' else '#566650',2)


def draw(shape):
    match shape:
        case 'crackers':
            dish=vessel('handle','iron')
            for x,y,a in [(78,114,14),(112,103,-5),(139,130,19),(161,106,-19)]:
                dish+=turn(p(f'M{x-14} {y}a16 14 0 0 1 32-2l-8 9l-7-2l-8 7Z','amber')+
                    grains(x+2,y-4,11,7,'#f5dba5',23,x),a,x,y)
            return dish+garnish([(61,116,30,'leaf'),(116,136,72,'jade'),(168,129,60,'leaf')],18)+e(102,126,8,4,'salmon')
        case 'shell':
            dish=shadow()+p('M37 137Q25 118 39 97q2-11 16-17q13-27 38-31q35-11 68 4q18 7 23 23q25 7 24 27q11 18-5 39q-17 13-65 27l-14 8l-15-3Q61 162 37 137Z','clay')
            for x,y in [(34,116),(47,88),(63,67),(92,51),(121,48),(149,51),(178,65),(196,89),(205,116)]:
                dish+=stroke(f'M122 163Q{x+6} {y+20} {x} {y}','#f3c4a0',2)
            return dish+p('M53 121q14-63 74-60q64 2 66 59q-15 24-70 27q-56-4-70-26Z','egg')+grains(122,105,55,26,'#fff0bb',85,28)+garnish([(77,118,42,'leaf'),(152,114,58,'jade')],21)
        case 'sesame':
            dish=vessel('board','wood')
            for x,y,a in [(68,125,-32),(112,113,-32),(153,102,-22)]:
                dish+=turn(p(f'M{x-22} {y}q1-10 14-12l33 2q17 8-2 18l-35 2q-10-2-10-10Z','egg')+grains(x+2,y-3,22,5,'#60483c',54,x),a,x,y)
            return dish+e(151,131,9,5,'amber')+e(170,125,10,5,'amber')
        case 'kombu':
            sheet=turn(p('M42 102q15-24 65-29l24 18l-41 45l-45-9Z','jade')+stroke('M48 113l60-31m-59 41l68-35m-57 42l62-34m-45 34l52-36','#b2a16c',2),-19,80,100)
            dish=bowl('navy','wood',150,121,56,25,35)
            for i in range(12):
                dish+=stroke(f'M{105+i*4} {111+i%4*6}q12-15 24 -2t32 4','#5e6947' if i%2 else '#9d9a5c',2.7)
            return shadow()+sheet+dish+stroke('M124 110l19 6m6 11l19 2m-36 8l19 -7','#db8c61',3)
        case 'hoya':
            dish=vessel('bowl','blue')+p('M52 106l8-9l3-16l10 3l8-11l11 8l13-1l2 14l12 10l-10 12l1 12l-16 1l-13 10l-13-10l-12 2l-1-13Z','salmon')
            dish+=stroke('M66 93l13 6m9-10l8 8m-27 16l7-6m14 13l9-6','#f2ae76',2.4)
            for x,y,a in [(118,132,30),(146,117,-20),(174,128,16)]:
                dish+=turn(disks(x,y,13,7,'jade')+e(x,y-2,9,5,'ivory'),a,x,y)
            return dish+p('M133 133q-1-22 19-21l22-10q-1 25-13 33q-22 12-28-2Z','salmon')+stroke('M146 129l17-16','#f6d6a0',1.3)
        case 'sasa':
            dish=vessel('tray','wood')+stroke('M49 113l56 34m-42-39l56 34m-41-39l56 34m-43-40l61 35M54 135l128-36m-86 45l95-38','#bd9e72',1.15)
            for x,y,a in [(87,108,-40),(122,101,-28),(138,128,-22)]:
                dish+=turn(p(f'M{x-28} {y+3}q10-24 29-18q15 1 25 11q-12 21-36 18Z','amber')+grains(x,y-1,22,7,'#62714a',72,x),a,x,y)
            return dish
        case 'agarcube':
            dish=vessel('round','navy')
            for x,y,a in [(62,123,-5),(105,106,4),(136,128,-9)]:
                dish+=tile(x,y,36,17,'egg',13,a)+turn(stroke(f'M{x+18} {y+22}l29-9m-22 14l18-6','#fff3d0',2.8),a,x+18,y+8)
            return dish+leaf(177,122,19,52,'jade')
        case 'persimmon':
            dish=vessel('jar','clay')+e(171,83,30,13,'clay')+e(168,78,11,6,'wood')+stroke('M148 87q24 13 46 0','#f8d4aa',1.9)
            dish+=e(84,104,19,15,'salmon')+p('M68 93l12-10l9 6l13-3l-6 9l-11 4l-4-4Z','leaf')
            for x,y,a in [(105,119,-9),(128,110,30),(147,123,-16),(159,110,5)]:
                dish+=turn(p(f'M{x-12} {y-2}q8-11 23-4l5 13q-12 9-27 2Z','rice')+stroke(f'M{x-7} {y+7}q17 1 21-6','#dfa16a',2.5),a,x,y)
            return dish
        case 'cocoons':
            dish=shadow()+p('M69 159q12-22 53-13l26 11v19l-60 9l-24-12Z','wood')+stroke('M110 147l23-94m-13 56L74 77m54 13l34-24m-43 53l44 1m-49 15l-26-10','#85664b',3.4)
            for x,y,a in [(74,75,-28),(95,98,-30),(132,52,10),(151,77,41),(164,67,23),(147,119,16),(166,117,-9),(90,123,-31)]:
                dish+=turn(e(x,y,8,12,'rice')+stroke(f'M{x-3} {y+4}q-3-5 0-8','#fff3d4',1.7),a,x,y)
            return dish
        case 'flowerroll':
            return vessel('oval','clay')+spiral(72,127,-25)+spiral(105,106,-12)+spiral(137,132,13)+spiral(164,107,19)+caption(157,144,38)
        case 'tenyose':
            dish=vessel('tray','jade')
            for x,y,a in [(67,119,-21),(113,108,4),(139,131,-9)]:
                dish+=tile(x,y,32,12,'#afc9c8',9,a)+turn(stroke(f'M{x+5} {y+4}q11-9 20-3t16 0m-30 8q11-8 21-4','#f8ebc9',1.5),a,x+16,y+6)
            return dish+e(161,104,5,2,'salmon')+e(178,111,5,2,'salmon')
        case 'chive':
            dish=vessel('griddle','iron')+turn(disks(104,120,47,24,'amber')+grains(103,119,37,17,'#6e6447',74,121),-12,104,120)
            dish+=p('M133 113L170 88Q192 91 197 109L160 125Z','amber')
            for x,y,a in [(68,121,42),(91,114,-25),(124,126,49),(89,133,55),(157,105,-45),(174,102,43),(117,109,30)]:
                dish+=turn(stroke(f'M{x-7} {y}l15 -4','#666c42',2.6),a,x,y)
            return dish
        case 'aramaki':
            dish=vessel('board','wood')
            for x,y,a in [(75,123,-33),(116,111,-30),(163,104,-27)]:
                shape=(p(f'M{x-23} {y+1}q9-14 32-7l15-7l-6 13l8 10l-16 -6q-22 13-33-3Z','navy')+
                       p(f'M{x-9} {y-11}l15 4l1 17l-17 3q-8-11 1-24Z','jade')+
                       stroke(f'M{x-10} {y-7}l14 4m-15 0l14 5m-14 0l12 4','#a9a06c',1.8)+e(x-19,y-1,2,2,'ivory'))
                dish+=turn(shape,a,x,y)
            return dish
        case 'ibara':
            return vessel('round','wood')+wrapper(76,120,-26)+wrapper(144,116,9)+wrapper(118,132,20)
        case 'tofutube':
            dish=vessel('oval','wood')
            long=p('M59 116l81-24q17-3 20 11q3 12-7 17l-80 25Z','rice')+e(67,131,13,16,'rice')+e(66,130,5,7,'clay')+stroke('M76 116l70-21','#fff1ca',2.4)
            for x,y,a in [(142,133,-20),(170,119,14)]:
                long+=turn(disks(x,y,15,10,'rice')+e(x,y-1,7,5,'clay'),a,x,y)
            return dish+long+garnish([(181,130,30,'leaf')],19)
        case 'okiarame':
            dish=vessel('round','blue')
            for i in range(17):
                x,y=62+(i%8)*9,122+i//7*6
                dish+=stroke(f'M{x} {y}q17-25 32-13q19 12 28 -7q14-5 18 5','#646043' if i%2 else '#8b804d',2.4)
            return dish+stroke('M69 134l13 3m26-14l15 4m9 7l19-7m14-3l11 3','#ec9365',3.2)+tile(98,127,16,5,'egg',4,-20)
        case 'uzumi':
            dish=vessel('tall','red')+e(107,102,53,23,'rice')+grains(103,100,47,20,'#ead7a4',155,51)
            dish+=p('M131 103q24-10 42 5q19 11-5 23q-11 6-18-4q17 0 19-12q-13 5-27-3Z','salmon')
            dish+=stroke('M174 112l15-9l-6 11l7 8l-15-4','#c27055',2)+e(146,130,9,5,'amber')
            return dish+garnish([(175,128,51,'leaf'),(153,113,77,'jade')],16)
        case 'oyster':
            dish=shadow()+p('M50 117L35 111Q24 110 25 121q4 9 32 9m131-16l17-6q11 0 10 10q-4 11-31 12','clay')
            dish+=p('M46 116Q49 153 77 160q45 15 90 0q25-9 27-44Z','clay')
            dish+=stroke('M61 146q47 24 108 4','#ecb88d',2.2)+e(120,117,74,30,'ivory')+e(120,117,67,24,'wood')+e(120,117,54,18,'amber')
            for x,y,a in [(88,116,-12),(122,105,30),(151,126,12)]:
                dish+=turn(p(f'M{x-13} {y}q7-14 18-10l11 10q3 10-14 15q-13-1-15-15Z','ivory')+
                           stroke(f'M{x-7} {y+4}q11 10 19-2','#977f69',1.55),a,x,y)
            return dish+tile(101,123,13,5,'rice',4)+garnish([(159,121,40,'jade'),(148,113,30,'leaf'),(63,122,54,'leaf')],19)
        case 'miki':
            dish=bowl('clay','ivory',105,103,57,22,54)+stroke('M63 129q4 19 23 25m46-1l16-15m-76-1q14 14 33 15','#efcd9f',2)
            dish+=p('M150 142q9-18 34-24q17 0 18 14q-3 16-27 26q-23 6-25-16Z','clay')
            return dish+turn(disks(191,151,19,11,'clay')+e(191,149,15,7,'egg'),-20,191,151)
        case 'rakkyou':
            tray=shadow()+p('M41 149Q51 133 98 131l101 10q22 4 11 17q-12 15-54 18L58 169q-25-5-17-20Z','wood')
            jar=p('M65 80q2-10 17-14v-9h66v11q15 5 15 16l7 51q1 17-21 22q-37 7-75-1q-15-4-15-18Z','blue')
            jar+=p('M69 104q44 11 93-2l5 34q0 14-21 17q-37 7-67-1q-16-4-16-17Z','amber')
            for x,y,angle in [(88,118,-29),(108,134,22),(131,119,56),(149,140,-32),(122,111,72)]:
                bulb=p(f'M{x} {y-13}q-3 5-8 11q-8 9 0 13q8 5 15-3q6-9-4-15l-2-6Z','ivory')
                bulb+=stroke(f'M{x-3} {y+4}q3 5 8 1','#dabd91',1.3)
                jar+=turn(bulb,angle,x,y)
            jar+=stroke('M73 86q-7 29-5 47m88-44l7 41','#f9edcc',3)
            jar+=p('M77 49q34-13 73 0l8 14q-30 15-82 3Z','jade')+stroke('M83 55q28-8 65-3m-47 6l-4 9m15-11l-2 11m14-11l1 11m13-10l3 9','#c7cf9a',1.75)
            leaves=stroke('M173 153q10-19 19-21q1-12 13-24m-19 35q2-21 12-29','#74855b',3)
            plate=p('M172 151q13-15 22-4q9 10-2 17q-10 6-21-2q-4-5 1-11Z','ivory')+stroke('M171 157q7 6 12 4','#cdb28c',1.4)
            return tray+jar+leaves+plate
        case _:
            raise ValueError(shape)


def build():
    source = root / 'scripts/table-second-content.tsv'
    rows = [line.split('|') for line in source.read_text().splitlines() if line and not line.startswith('#')]
    registered = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {regionalTowns} from './public/regional-editions.js';console.log(JSON.stringify(regionalTowns));"],cwd=root))
    names, entries = {}, []
    with TemporaryDirectory() as scratch:
        work = Path(scratch)
        def render(pair):
            index,row = pair
            base['render'](lambda:draw(row[-1]),index,work).save(work/f'{index}.png')
        with ThreadPoolExecutor(max_workers=6) as threads:
            list(threads.map(render,enumerate(rows)))
        for index, (slug,city,article,subject,alias,name,fact,story,_) in enumerate(rows):
            town = registered[city]
            names.setdefault(town['pref'],'旅の食卓の手帖')
            item=dict(name=name,cityId=city,pref=town['pref'],place=town['name'],topic='food',subject=subject,aliases=[subject,alias],
                themes=['meal'],sourceName='農林水産省 うちの郷土料理',verified='2026-12-19',fact=fact,story=story,booklet=True,
                source='https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/'+article+'.html')
            entries.append(dict(id='table-second-'+slug,item=item,stage='reviewed',artwork=dict(file=f'{index}.png')))
        manifest = work/'manifest.json'
        manifest.write_text(json.dumps(dict(slug='regional-table-second',names=names,towns={},entries=entries),ensure_ascii=False))
        output = work/'release'
        print(assemble(manifest,output))
        for asset in (output/'catalog').glob('*.webp'):
            shutil.copyfile(asset,root/'public/assets/catalog'/asset.name)
        data=json.loads((output/'regional-table-second.js').read_text().removeprefix('export const volume = ').rstrip().removesuffix(';'))
        (root/'public/regional-table-second.js').write_text('// Generated from the source and illustration ledger.\n'+
            'export const tableSecondVolume='+json.dumps(data,ensure_ascii=False,indent=2)+';\n')
        panels=[Image.open(panel) for panel in sorted((output/'review').glob('*.jpg'))]
        cell, columns = 144, 5
        review=Image.new('RGB',(cell*columns,cell*((len(rows)+columns-1)//columns)),'#fbf0d6')
        for index in range(len(rows)):
            position=index%16
            x,y=cell*(position%4),cell*(position//4)
            crop=panels[index//16].crop((x,y,x+cell,y+cell))
            review.paste(crop,(cell*(index%columns),cell*(index//columns)))
        review.save(root/'docs/screenshots/table-second-art.jpg',quality=91,optimize=True)


if __name__=='__main__':
    build()
