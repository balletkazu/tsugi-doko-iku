#!/usr/bin/env python3
"""Paint and package original regional food keepsakes from the editorial ledger."""

from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import runpy
import shutil
import subprocess

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
base = runpy.run_path(str(ROOT / 'scripts/paint-table-folio.py'))
assemble = runpy.run_path(str(ROOT / 'scripts/assemble-regional-batch.py'))['assemble']
p, e, bowl, tray, leaf, fish, tile, shadow, turn, grains = (
    base[key] for key in ('path','ellipse','bowl','tray','leaf','fish','tile','shadow','rotated','grains'))
base['DYES'].update({'navy':('#a8bdca','#56778b','#37475c'), 'clay':('#e8b092','#bb765d','#8b5346')})

NEW_TOWNS = {
    'living-yokote': ['JP-05','横手市',39.313801,140.566711],
    'living-matsue': ['JP-32','松江市',35.467815,133.048523],
    'living-miyoshi': ['JP-36','三好市',34.026409,133.807053],
}


def stroke(d, color='#f8deb0', width=2):
    return p(d,'none',color,width)


def plank(color):
    return (shadow()+p('M22 138l131-58q13-5 22 1l37 25l4 14l-136 57q-17 7-31-1l-25-22Z',color)
            +p('M22 138l133-59q12-5 21 2l36 24q8 6-2 10l-130 57q-15 6-30-4l-26-19q-6-5-2-11Z',color)
            +stroke('M32 144l53 19l113-49M36 149l16 13M110 147l67-33','#eec995',1.5))


def vessel(kind, color):
    if kind=='board':
        return plank(color)
    if kind=='tray':
        return tray(color,'ivory')
    if kind=='round':
        return shadow()+e(120,152,93,34,color)+e(120,144,94,36,color)+e(120,144,83,29,'ivory')
    if kind=='oval':
        body=e(120,154,96,27,color)+e(120,147,99,29,color)+e(120,144,87,24,'ivory')
        return shadow()+turn(body,-8,120,150)
    if kind=='stack':
        cups=''.join(bowl(color,'navy',120,y,72,21,18) for y in (164,146,126))
        return cups+e(120,124,62,15,'#e3c9a0','#855d45',1.4)
    if kind=='triple':
        frame=plank(color)
        return frame+''.join(e(x,y,28,24,c)+e(x,y-2,24,20,'ivory') for x,y,c in ((62,143,'jade'),(119,126,'blue'),(175,110,'red')))
    if kind=='griddle':
        return (shadow()+p('M35 115l133-36l41 31v28L76 178l-41-29Z','iron')
                +p('M35 116l133-37l41 32l-133 46Z','iron')+stroke('M69 151l132-44M45 149l31 22','#adb4a5',1.7)
                +stroke('M27 150l-7 9l14 10l16-9m144-23l15 5l11-11l-13-7','#785841',4))
    if kind=='jar':
        return (bowl(color,'amber',119,109,72,29,58)+stroke('M51 121q65 39 136 0m-135 9q68 33 133 0','#f0ca98',2.2)
                +stroke('M63 143q6 13 18 21m77-1q10-7 20-19','#e7b98d',2.4))
    if kind=='handle':
        return (stroke('M49 126q2-70 72-79q63-4 73 76','#52433b',5)
                +p('M35 114q-14-4-16 5t21 14m161-16q18-9 20-2t-13 15',color)
                +bowl(color,'#bd8f54',120,117,79,31,48))
    if kind=='cup':
        return bowl(color,'egg',120,106,57,25,65)+stroke('M83 137q12 24 17 33m51-28q-4 17-12 24','#c4e0d9',2.7)
    if kind=='mortar':
        return (bowl(color,'ivory',120,119,78,31,43)+stroke('M73 140l10 20m15-16l5 23m16-21l1 24m18-26l-3 23m22-26l-8 23','#eec499',1.55))
    if kind=='tall':
        return bowl(color,'#b28b50',120,111,76,32,55)+stroke('M61 137q12 23 38 31m54-5q12-6 20-15','#f5e5be',2.1)
    if kind=='bowl':
        return bowl(color,'ivory',120,122,81,29,39)
    raise ValueError(kind)


def disks(x,y,rx,ry,color):
    return e(x,y+4,rx,ry,color)+e(x,y,rx,ry,color)+e(x,y-1,rx*.77,ry*.78,color,'#e0c897',1.3)


def small_pieces(points, colors, size=5):
    return ''.join(e(x,y,size+(i%3),size*.46+(i%2),colors[i%len(colors)],'#7a5742',1)
                   for i,(x,y) in enumerate(points))


def tile_line(points, colors, w=20,h=12):
    return ''.join(tile(x,y,w,h,colors[i%len(colors)],5,(i%3-1)*9) for i,(x,y) in enumerate(points))


def circle_ring(x,y,r,color,fill='ivory',count=5):
    dots=[(-.45,-.3),(.12,-.52),(.46,-.24),(.4,.39),(-.38,.3),(.05,.14)]
    return (disks(x,y,r,r*.63,color)+''.join(e(x+r*dx,y+r*dy*.63,r*.13,r*.09,fill,'#815f48',.8) for dx,dy in dots[:count]))


def whole_fish(x,y,scale,color,angle=0):
    parts = (p('M32 89Q52 61 68 57L84 43l14 9q32 2 66 21l31-18-7 23l9 22l-33-12q-39 27-100 22Q39 104 32 89Z',color)
             +stroke('M75 80q37-12 73 0m-58 7q32-9 59-1M85 63l13-4m-25 20q13 13 4 24','#f6d9a1',1.5)
             +e(54,78,5,4,'ivory')+e(54,78,2,2,'#554237','none')+stroke('M37 91l14 2','#63473c',1.6))
    return f'<g transform="translate({x} {y}) rotate({angle} 120 85) scale({scale})">{parts}</g>'


def noodle_paths(x,y,color,wide,loops=4):
    return ''.join(stroke(f'M{x+i*3} {y+i*3}q17 -20 36 -15t31 0q26 -5 33 8q-2 13-35 17t-51 2',color,wide)
                   for i in range(loops))


def garnish(points, length=24):
    return ''.join(leaf(x,y,length,angle,c) for x,y,angle,c in points)


VEG = [(83,112),(102,101),(126,113),(148,102),(151,121),(109,130),(124,122),(90,126)]
LOW = [(57,144),(73,134),(96,146),(126,127),(151,124),(165,111),(153,139)]
SQUARE = [(63,114),(97,103),(135,91),(71,137),(106,126),(144,112)]


def food(motif):
    match motif:
        case 'radish':
            return (turn(p('M43 111q37-22 92-20q17 2 21 17q-34 28-98 32q-18-3-15-29Z','amber')
                         +stroke('M48 121q47-8 97-28m-72 36q45-7 75-24','#926541',2),-14,103,116)
                    +''.join(disks(x,y,15,8,'egg') for x,y in ((123,140),(143,133),(165,126),(183,117))))
        case 'logs':
            return (garnish([(151,118,36,'leaf'),(164,115,68,'jade'),(108,124,-15,'leaf')],30)
                    +''.join(turn(p(f'M{x-16} {y-23}q15-12 21-5l19 32q1 11-13 13q-8 1-10-4Z','rice')
                     +stroke(f'M{x-6} {y-17}l12 16m-7-19l5 9m-2 11l6 5','#9a654b',2),angle,x,y)
                     for x,y,angle in ((83,113,-13),(115,105,38),(138,120,74))))
        case 'cake':
            return tile_line([(58,115),(91,100)],['egg','amber'],39,21)+tile_line([(109,129),(145,116)],['egg','rice'],26,12)
        case 'flowers':
            return ''.join(disks(x,y,21,13,'purple')+disks(x,y-2,14,8,'rice')+
                           small_pieces([(x-6,y-4),(x+1,y-5),(x+6,y-2),(x,y+2)],['egg','ivory','red','egg'],3)
                           for x,y in ((71,141),(110,126),(148,137),(174,118)))
        case 'goby':
            return (small_pieces(VEG,['amber','rice','clay','leaf'],6)+whole_fish(35,45,.94,'amber',-15)
                    +garnish([(138,123,42,'jade'),(145,125,80,'leaf'),(169,121,54,'leaf')],33)
                    +small_pieces([(103,124),(109,132),(116,126)],['salmon'],3))
        case 'cabbage':
            return ''.join(turn(p('M79 139q-25-22-21-39q22-11 48-1q18 12 32 36q-18 13-59 4Z',color)
                    +stroke('M71 108q16-6 44 29m-34-31q13 9 14 19m-8-24q15 4 24 18','#f3e2b3',2),a,103,120)
                    for color,a in (('leaf',-34),('rice',3),('jade',39),('ivory',70)))
        case 'zunda':
            art=''.join(disks(x,y,r,r*.57,'leaf')+grains(x,y-2,r*.75,r*.4,'#e5d4a1',23,i+99)
                        for i,(x,y,r) in enumerate(((75,142,24),(112,128,24),(148,142,23))))
            return art+turn(p('M162 138q20-15 39-18q9 9-4 15q-6 10-16 7q-9 10-19-4Z','jade')+
                            stroke('M169 137q13-8 26-13','#c6b375',1.25),-12,185,135)
        case 'soup':
            return small_pieces([(81,141),(95,132),(111,147),(128,133),(145,145),(155,134),(123,147),(106,137)],
                                ['rice','salmon','ivory','darkbean','egg','leaf'],7)+garnish([(126,140,40,'leaf')])
        case 'marinated':
            return (garnish([(146,112,43,'jade'),(151,109,69,'leaf'),(150,116,112,'leaf'),(93,107,-50,'jade')],34)
                    +fish(85,99,-15,'navy')+fish(122,101,10,'amber')+fish(146,110,-7,'navy'))
        case 'dried':
            return (fish(72,142,-20,'darkbean')+fish(101,132,-12,'darkbean')+fish(132,124,10,'amber')
                    +turn(p('M111 104l48-18l10 4l16-10l-1 17l-12-1l-34 21Z','rice')+
                          stroke('M128 105l34-13m-31 15l26-10','#9e8061',2),-18,152,103))
        case 'ricecake':
            return (tile_line([(59,139),(98,130),(136,112)],['rice','ivory','rice'],29,20)
                    +grains(111,133,18,5,'#a9916b',29,99)
                    +stroke('M64 162l26-12m64-11l38-13','#b88d5b',2.6))
        case 'shreds':
            return (noodle_paths(78,113,'#a5714c',3.5,5)+noodle_paths(82,113,'#e6c681',1.85,4)
                    +grains(131,119,42,13,'#fff1ba',29,201)+garnish([(77,124,-35,'leaf')],21))
        case 'strands':
            return ''.join(stroke(f'M{x+i*4} {y+i}q-12 -12 9 -14q9 5-10 16t17-4',c,3) for x,y,c in
                           ((49,149,'#925050'),(108,132,'#756056'),(163,116,'#c39758')) for i in range(4))
        case 'tea':
            return tile_line([(64,135),(100,127)],['amber','egg'],25,18)+bowl('ivory','jade',153,100,27,13,30)
        case 'purple':
            return (disks(90,136,34,20,'purple')+disks(135,118,37,22,'purple')+
                    e(133,113,29,12,'darkbean')+e(88,133,25,12,'amber')+
                    grains(135,113,23,8,'#d8b179',27,89)+garnish([(151,122,49,'leaf'),(98,141,-90,'jade')]))
        case 'skewers':
            art=''.join(stroke(f'M{x-8} {y-23}l19 43','#d9ad72',3.2) for x,y in ((72,119),(96,113),(125,109),(152,108),(174,110)))
            return art+p('M68 129l-9-18l25-8l16 15l-22 15Z','iron')+disks(109,119,15,11,'egg')+disks(139,117,16,10,'rice')+disks(168,119,13,10,'darkbean')
        case 'noodles':
            return noodle_paths(66,106,'#7c5a46',6.8)+noodle_paths(65,104,'#f0d7a2',5.1)+small_pieces([(131,108),(138,105),(145,107),(131,116),(142,113),(147,107)],['jade','leaf'],3)
        case 'eggplant':
            return (turn(p('M83 117q-7-20 16-30q18-8 36 13q12 23-16 33q-22 6-36-16Z','purple')
                       +p('M86 93q15-13 5-22q12-5 15 15q16-6 29 0l-11 4l-13 9l-17-3Z','jade'),-16,105,107)
                    +''.join(turn(p(f'M{x-17} {y}Q{x+4} {y-24} {x+19} {y-8}Q{x+20} {y+9} {x-17} {y}Z','rice','#60475d',2.4),14,x,y)
                             for x,y in ((75,137),(103,133),(129,129),(156,122))))
        case 'press':
            return tile_line(SQUARE,['salmon','egg','amber','ivory','jade','salmon'],24,13)+stroke('M154 83l19 15m-121 26l20 22','#f9e0a4',2.5)
        case 'roundies':
            return (''.join(e(x,y,17,12,'#3d4341')+e(x,y-4,14,11,'amber')+
                           stroke(f'M{x-8} {y-6}q6 8 15-2m-13 6l14-5','#6c4136',1.8)+
                           grains(x,y-5,8,5,'#bfcd8d',7,i+31) for i,(x,y) in enumerate(SQUARE))
                    +stroke('M169 92l38-37','#c38953',3))
        case 'custard':
            return (noodle_paths(92,111,'#f3df91',2.6,2)+fish(138,100,-37,'salmon')+
                    garnish([(106,106,28,'leaf')],26)+e(156,87,16,8,'navy')+stroke('M151 84l41-19','#a27455',3.6))
        case 'ginger':
            return (p('M44 138l97-45l48 17l-104 48Z','rice','#a18365',1.1)
                    +''.join(turn(p(f'M{x-14} {y-21}q9-6 35-1l-2 34l-28 8Z','amber')+
                                   p(f'M{x-9} {y-15}q12-5 25-1l-3 24l-21 5Z','red','#bb6355',1.3),a,x,y)
                             for x,y,a in ((76,134,-19),(116,125,28),(155,116,40))))
        case 'beans':
            return (e(120,111,64,23,'rice')+grains(120,110,60,21,'#fee9c0',74,234)+
                    small_pieces(VEG,['#60504d','#5e524a','#786155'],5)+stroke('M69 122q54 17 102-5','#f4dfaf',1.3))
        case 'soba':
            return noodle_paths(71,122,'#7c695b',2.4,3)+small_pieces([(127,117),(139,115),(150,120),(134,122),(149,112)],['jade','leaf','ivory'],3)
        case 'eel':
            return (tile_line([(79,125),(97,126),(147,113)],['rice','ivory','rice'],16,13)+
                    fish(81,109,11,'darkbean')+fish(121,109,-10,'darkbean')+
                    garnish([(135,135,26,'jade'),(152,126,55,'leaf')],31))
        case 'octopus':
            return (grains(120,123,65,21,'#dfc594',76,884)+
                    p('M61 134q11-42 44-42q37-14 59 11q9 11-5 12q-26-18-38-7q-13 29-41 39q-8 2-19-13Z','clay')+
                    small_pieces([(83,137),(94,131),(107,124),(113,115),(122,106),(132,104),(144,108)],['ivory'],4.4)
                    +garnish([(169,127,41,'leaf')],24))
        case 'potato':
            return (small_pieces(LOW,['egg','darkbean','ivory','amber','rice'],11)+
                    noodle_paths(75,131,'#a68e70',1.8,3)+small_pieces([(159,136),(163,132),(173,128)],['leaf'],4))
        case 'bream':
            return (grains(119,140,73,18,'#f0dcb5',145,851)+whole_fish(23,65,1.01,'salmon',-9)
                    +garnish([(115,148,63,'jade'),(115,144,95,'leaf')],22))
        case 'bonito':
            return (''.join(turn(p(f'M{x-12} {y+5}q-4-12 5-23q20-14 29 0l3 17q-11 9-37 6Z','red','#634234',3)
                         +stroke(f'M{x-5} {y-8}l15-5m-15 9l16-5','#e6b08b',1.25),-19,x,y) for x,y in ((63,142),(90,136),(117,129),(143,122),(169,115)))
                    +garnish([(163,144,41,'leaf')],25))
        case 'rings':
            return (''.join(circle_ring(x,y,r,'leaf','ivory',6) for x,y,r in ((82,121,16),(103,132,17),(129,114,18),(148,126,16),(159,110,15)))
                    +fish(118,123,-34,'ivory')+grains(130,123,49,15,'#fff0b8',38,153))
        case 'feast':
            return (fish(84,128,45,'salmon')+fish(132,117,2,'navy')+fish(69,148,-17,'red')+
                    tile_line([(116,139),(141,133),(150,150)],['rice','egg','clay'],17,10)
                    +small_pieces([(93,155),(104,151),(113,147),(177,139),(184,136),(184,145)],['clay','leaf','amber'],6)
                    +garnish([(151,136,43,'jade'),(158,132,77,'leaf')],26))
        case 'leaf':
            return (turn(p('M64 146Q44 119 87 95q43-25 92-12q-2 32-40 55q-25 19-75 8Z','leaf')+
                     stroke('M61 146L170 87m-81 43l3-25m13 17l28 5m5-20l5-14','#d4c18b',2),-9,120,116)
                    +p('M85 129q-3-18 27-32q32-9 49 0q9 13-10 24q-35 21-66 8Z','darkbean')
                    +grains(122,114,36,16,'#e3b774',46,48)+small_pieces([(111,113),(124,108),(134,113),(142,105)],['leaf','egg'],4))
        case 'turnip':
            return (''.join(p(f'M{x-17} {y-10}q12-9 25 1q14 11-4 23q-21 9-29-7Z','red')+
                          garnish([(x+3,y-9,a,'jade'),(x+7,y-7,a+26,'leaf')],24) for x,y,a in ((88,99,-30),(138,90,30)))
                    +''.join(turn(disks(x,y,18,8,'rice'),a,x,y)+stroke(f'M{x-10} {y+5}l20-1','#c16868',2) for x,y,a in ((94,125,19),(127,117,-6),(157,121,-16))))
        case 'lotus':
            return ''.join(turn(circle_ring(x,y,r,'amber','egg',6),a,x,y) for x,y,r,a in ((77,123,23,-26),(119,105,23,-18),(150,130,24,12),(176,110,21,24)))
        case 'bitter':
            return (tile_line([(66,133),(101,119),(143,128)],['rice','ivory','rice'],21,12)+
                    ''.join(turn(p(f'M{x-13} {y}q-5-19 14-21q11 3 14 14l-7 4q-2-11-10-10q-8-3-8 12Z','jade'),a,x,y)
                            for x,y,a in ((86,139,-35),(112,138,21),(123,116,53),(152,137,-48),(171,120,20)))+small_pieces(LOW,['egg','leaf','salmon'],3))
        case 'peanut':
            return (tile_line([(73,128),(114,119)],['rice','ivory'],23,16)+small_pieces([(94,126),(131,116)],['darkbean'],9)+
                    ''.join(turn(p(f'M{x-12} {y-8}q11-6 14 0q11-7 17 3q5 11-10 12q-8-2-15 1q-13-1-6-16Z','amber')+
                                 stroke(f'M{x-8} {y}l21-4','#ecc88b',1.6),a,x,y) for x,y,a in ((153,142,17),(170,130,40))))
        case 'mince':
            return (e(119,105,61,23,'amber')+grains(118,105,56,21,'#ead197',114,79)+
                    grains(118,106,55,17,'#9a6345',45,80)+small_pieces(VEG,['darkbean','amber','leaf'],4)+
                    stroke('M153 141l44-53','#ae8057',6)+e(156,139,12,5,'wood'))
        case 'kernels':
            return (grains(111,112,52,17,'#ffe5ac',80,331)+small_pieces(VEG,['rice','leaf','salmon','amber'],4)
                    +p('M158 130q16-19 39-14l-10 22q19 12 11 31q-21 13-49-3q-2-9 9-36Z','rice')
                    +stroke('M152 144q19 12 43 9m-25-18l20 8','#a58761',1.6)+small_pieces([(167,130),(175,130),(182,133),(168,135)],['darkbean','amber'],3))
        case _:
            raise ValueError(motif)


def build(check_date, root, review):
    registered = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {regionalTowns} from './public/regional-editions.js'; console.log(JSON.stringify(regionalTowns));"],cwd=ROOT))
    towns = {key:dict(id=key,pref=pref,name=name,lat=lat,lon=lon) for key,(pref,name,lat,lon) in NEW_TOWNS.items()}
    rows = [text.split('|') for text in (ROOT/'scripts/living-folio.txt').read_text().splitlines() if text and not text.startswith('#')]
    names, entries = {}, []
    with TemporaryDirectory() as working:
        work=Path(working)
        with ThreadPoolExecutor(max_workers=6) as pool:
            def render(pair):
                index, row=pair
                dish,color,motif=row[-1].split()
                result=base['render'](lambda:vessel(dish,color)+food(motif),index,work)
                result.save(work/f'{index}.png')
            list(pool.map(render,enumerate(rows)))
        for index,(slug,town_id,source_key,subject,alt,name,fact,story,_) in enumerate(rows):
            town=towns[town_id] if town_id in towns else registered[town_id]
            names[town['pref']]=town['name']+'の食の手帖'
            item=dict(cityId=town_id,name=name,pref=town['pref'],place=town['name'],topic='food',subject=subject,
                      aliases=[subject,alt],themes=['meal'],sourceName='農林水産省 うちの郷土料理',
                      source='https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/'+source_key+'.html',
                      fact=fact,story=story,booklet=True,verified=check_date)
            entries.append(dict(id='living-'+slug,item=item,stage='reviewed',artwork=dict(file=f'{index}.png')))
        manifest=work/'manifest.json'
        manifest.write_text(json.dumps(dict(slug='regional-living-folio',towns=towns,names=names,entries=entries),ensure_ascii=False))
        out=work/'release'
        print(assemble(manifest,out))
        folder=root/'public/assets/catalog'
        for asset in (out/'catalog').glob('*.webp'):
            shutil.copyfile(asset,folder/asset.name)
        source=out/'regional-living-folio.js'
        data=json.loads(source.read_text().removeprefix('export const volume = ').rstrip().removesuffix(';'))
        (root/'public/regional-living-folio.js').write_text('// Created by scripts/paint-living-folio.py from the checked editorial ledger.\n'+
            'export const livingFolioVolume='+json.dumps(data,ensure_ascii=False,indent=2)+';\n')
        if review:
            panels=sorted((out/'review').glob('*.jpg'))
            result=Image.new('RGB',(576*len(panels),576),'#fbf0d6')
            for index,file in enumerate(panels):
                result.paste(Image.open(file),(index*576,0))
            result.save(review, quality=92, optimize=True)


if __name__=='__main__':
    args=ArgumentParser(description=__doc__)
    args.add_argument('--date',default='2026-12-19')
    args.add_argument('--root',type=Path,default=ROOT)
    args.add_argument('--review',type=Path)
    values=args.parse_args()
    build(values.date,values.root,values.review)
