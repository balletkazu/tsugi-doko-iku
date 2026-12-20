#!/usr/bin/env python3
"""Paint original history keepsakes and build two runtime sheets from the cited ledger."""
import json
import math
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory
from PIL import Image

BASE=Path(__file__).resolve().parent
ROOT=BASE.parent
art=runpy.run_path(str(BASE/'paint-craft-folio.py'))
p,e,l,grain,group,defs=(art[key] for key in ['p','e','l','grain','group','DEFS'])


def obj(name):
    shapes={
      'hook':[('M43 47Q66 33 84 40L143 88Q171 105 164 137Q161 164 134 168Q109 171 91 153L78 131L92 126Q106 156 124 151Q139 151 142 137Q145 128 131 118L60 65Z','cream'),('M101 80L116 69L145 93L135 108Z','dark'),('M106 76l28 23m-21-26 28 20m-20-24 19 15','line')],
      'comb':[('M33 70Q91 45 156 55L178 86L162 102L145 98L144 147L138 156L131 151L131 98L121 100L119 154L111 159L106 152L106 102L96 103L92 155L85 156L80 147L82 104L71 102L68 147L60 150L56 141L57 99L44 94Z','cream'),('M42 75l113-15 16 20L45 90Z','bamboo'),('M52 78l15-11 14 12 13-14 14 8 14-13 16 8 10-10','line')],
      'house':[('M20 146L51 118L150 114L182 151L155 167L45 167Z','green'),('M50 94L98 42L154 74L167 130L149 153L64 153L43 136Z','earth'),('M43 117L54 74L94 40L127 50L159 73L177 120L146 135L95 112L64 135Z','green'),('M87 119l11-21 23 4 16 36-4 15H87Z','dark'),('M72 126l16-29m51-22 6 17 10 6m-99-3 12-26 33-24m38 80 8 12v9','line')],
      'teeth':[('M28 75Q48 38 88 47Q145 33 176 56Q185 73 173 98L151 124q-23 15-43 15L60 129Q38 115 28 75Z','wood'),('M62 130Q60 111 63 98Q68 84 80 87Q93 87 94 100L87 135Q81 149 71 153Q62 153 62 130Z','cream'),('M93 135Q91 106 101 98Q112 91 121 102L119 132Q115 152 102 160Q94 157 93 135Z','cream'),('M125 128Q126 105 134 100Q146 91 153 104L147 129Q142 147 132 151Q126 148 125 128Z','cream'),('M33 60Q77 83 117 74Q149 73 171 60M56 88l5 8m37-6 3 10m35-8 4 9','line')],
      'tripod':[('M56 110L77 116L70 152L61 158L50 151ZM96 120L112 121L112 157L102 163L94 156ZM146 109L158 111L170 152L159 156L147 148Z','cinder'),('M45 76Q104 55 165 78L153 109Q121 141 70 121Z','cinder'),('M45 76Q67 53 107 54Q154 56 165 78Q124 98 70 89Z','silver'),('M57 77q46-25 99 1q-36 17-84 7Z','dark'),('M64 111q37 22 83-10m-76 27-5 13m90-13 6 15','line')],
      'foot':[('M47 41L139 37L163 55L169 140L154 157L68 165L36 147L33 67Z','clay'),('M85 138Q74 123 85 105L98 89Q100 79 115 80Q130 85 125 97L114 113L116 131Q110 145 99 148Z','earth'),('M61 73Q60 61 78 59L137 50L152 59','line')],
      'pattern':[('M30 66Q66 26 148 43L169 73L160 110L136 128L130 155L97 153L69 129L37 124L23 91Z','clay'),('M30 66Q64 31 147 43L164 61Q97 52 31 82Z','black'),('M42 87Q88 48 157 71M42 99Q88 62 150 82M61 116l23-32 19 24 25-25 15 14M77 126l16-19 14 14 20-12m-29 30 23 4','line')],
      'mill':[('M23 113Q32 82 104 79Q175 81 186 110L174 144Q120 172 39 145Z','cinder'),('M23 110Q34 86 103 87Q163 89 186 110Q172 133 100 137Q41 137 23 110Z','silver'),('M45 109Q57 94 104 96Q154 97 169 111Q137 122 99 125Q60 123 45 109Z','cinder'),('M59 86L68 69L98 55L134 61L152 77L148 93L120 102L80 99Z','teal'),('M66 85q20 10 59 2m-89 47 26 11m67-3 24-7m-77-67 24-10 28 4','line')],
      'earth':[('M21 119Q24 80 74 64Q133 51 175 76Q203 92 178 129L175 149Q110 175 47 156L28 140Z','earth'),('M24 116Q44 77 86 65Q146 58 180 84Q194 110 151 134L130 126L132 105Q143 95 130 87Q96 76 69 96Q54 106 76 117l-2 25Q49 143 24 116Z','green'),('M74 140L77 115Q98 127 130 109l-3 19 15 14Q106 157 74 140Z','bamboo'),('M36 120Q50 90 73 87m64-9 29 13m-73 43 19-1m13-7 15-6','line')],
      'triangle':[('M39 133L95 46L112 35L129 43L179 129L174 143L121 156L55 155Z','cinder'),('M51 131L106 43L160 130L118 144L68 145Z','silver'),('M69 120l29-48 36 54zM88 119l25-25m-7 35l19-17m-54 15 20-20','line')],
      'lacquer':[('M30 82Q106 48 179 84L166 119Q148 150 114 151L111 160L79 160L75 151Q40 142 30 82Z','red'),('M30 82Q56 51 107 52Q161 51 179 84Q151 103 107 102Q57 105 30 82Z','wood'),('M40 82Q75 64 113 65Q154 65 170 84Q110 108 40 82Z','dark'),('M42 98q32 18 89 8m-37 32q37 0 62-22m-17-49 20 10','line')],
      'plain':[('M37 50L84 38L119 58L150 50L168 91L148 109L162 144L128 154L107 140L75 162L50 140L26 95Z','clay'),('M37 50L84 38L119 58L150 50L153 68L113 75L80 63L42 77Z','black'),('M48 93l19 41 15 7m17-55 27 9m3 29 8 12M74 52l13 0m50 71 10 17','line')],
      'pit':[('M18 119L63 78L147 72L189 109L180 144L129 167L56 157L23 144Z','earth'),('M18 119L63 78L147 72L189 109L137 143L64 140Z','green'),('M46 115L80 93L141 89L166 110L138 132L73 132Z','black'),('M64 121L81 105L139 101L151 114L130 130L77 130Z','wood'),('M128 91v-53m-58 67V52m-28 64V78m100 31V61m16 55V78','beams'),('M43 132l32 17 56 5 36-21m-84-13 17-7 19 6-13 7z','line')],
      'sunset':[('M38 40L168 42L175 128L162 153L53 154L31 141Z','wood'),('M47 51L159 51L164 128L148 141L42 138Z','blue'),('M47 105l31-12 20-25 13 6 20 25 34 9-2 24-16 9-105-3Z','cinder'),('M88 89l10-21 13 6 12 17-11-4-8 3-7-9Z','cream'),('M37 44l130 1 1 95-116 9m0-93 98-2','line')],
      'plan':[('M29 57L165 41L180 124L156 155L35 163L22 143Z','bamboo'),('M35 66l124-17 11 72-21 26-109 7z','cream'),('M54 92q25-29 59-14t-11 36q-40 18-48-3zm57 12q25-21 40 1t-12 24q-31 9-28-22z','fieldline'),('M78 98l74-19m-87 52 10-9m29-27 9-8m28-13 0 10','fieldline'),('M153 48L170 46L179 65L162 67Z','wood')],
      'bracelet':[('M28 124Q36 93 67 74Q80 74 93 108Q99 129 76 144Q53 157 28 143Z','pink'),('M39 139l11-47m-1 47 10-54m0 58 9-55m1 53 9-43','line'),('M76 87Q86 52 135 45Q170 48 177 83L164 110Q147 133 119 138Q84 135 76 108ZM97 89Q99 74 134 67Q150 66 156 82Q156 105 127 116Q104 115 97 99Z','ring')],
      'sand':[('M24 87L78 55L181 82L174 136L114 162L35 144Z','wood'),('M24 87L78 55L181 82L125 110Z','bamboo'),('M33 118L111 140L175 115L173 130L115 154L35 137Z','cream'),('M37 102L113 124L176 99m-121 35 17 5m57 2 13-5m-30-27 50-21','line')],
      'ash':[('M27 88L70 63L182 75L180 140L137 164L31 144Z','earth'),('M27 88L70 63L182 75L129 101Z','cinder'),('M30 94L127 109L181 88L181 112L132 134L29 114Z','silver'),('M50 134l2-18 9-1 7 21zm32 7 1-16 10-3 7 22zm30 6 1-13 9-6 6 20z','cinder'),('M34 104l95 18 43-19m-119 43 27 5m55-18 35-14','line')],
      'kiln':[('M30 135L88 112L169 115L189 143L149 164L66 163Z','earth'),('M48 106L64 96L158 96L172 116L166 149L65 149L49 136Z','clay'),('M72 42L88 38L93 115L68 122ZM110 55L127 52L133 119L108 122Z','red'),('M69 122h26v17H66zm43 1 25-1v17h-25z','dark'),('M70 82l21-4m-20 12 19-4m20 12 18-4m-56-38 17-5m20 15 17-3m-76 63h17m77-3h26m-108 21h95','line')],
    }
    colors={'earth':'#876655','dark':'#524139','line':'#e9cba0','fieldline':'#855b46','beams':'#806046'}
    result=e(105,169,82,7,'#654c38',opacity=.19)
    for i,(shape,color) in enumerate(shapes[name]):
        if color in ['line','fieldline','beams']:
            result+=l(shape,colors[color],4 if color=='beams' else 1.75,.83)
        elif color=='ring':
            result+=p(shape,'cream') .replace('opacity=', 'fill-rule="evenodd" opacity=')
        else:
            result+=p(shape,colors.get(color,color),width=1.75)
            if i<3:
                result+=grain(31+i,name+str(i),shape,('#f0d7a5','#635344','#cfb388'),92)
    if name=='foot':
        result+=''.join(e(x,y,rx,ry,'#9d684f','#835643') for x,y,rx,ry in [(122,70,7,7),(110,64,6,6),(100,64,4.8,5),(91,67,4,4.5),(84,72,3,3.6)])
    if name=='sunset':
        result+=e(101,67,8,8,'#efbb76','#f7d9a5')+l('M65 125q34-20 73 0', '#caa887',4)
    if name=='sand':
        result+=''.join(e(x,y,6,2,'#fbdfb0','#a47753') for x,y in [(56,125),(79,131),(97,133),(137,133),(161,122)])
    if name=='ash':
        result+=''.join(l(f'M{x} {y}l16 2','#d3cfc3',1) for x,y in [(54,90),(81,100),(117,107),(146,100)])
    if name=='kiln':
        result+=''.join(l(f'M{48+(y%3)*8} {y}h119','#d99a78',.95) for y in [112,119,132,143])
    return result


def render(fragments,temp,start):
    sheet='regional-culture-second-'+str(start).zfill(2)
    cells=''.join(group(fragment,f'translate({i%4*208},{i//4*208+3})') for i,fragment in enumerate(fragments))
    source=temp/(sheet+'.svg');raw=temp/(sheet+'.png');crops=temp/(sheet+'.json')
    source.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1664" height="1664" viewBox="0 0 832 832"><defs>{defs}</defs>{cells}</svg>')
    subprocess.run(['inkscape',str(source),'--export-filename='+str(raw)],check=True,stdout=subprocess.DEVNULL)
    target=ROOT/'public/assets/catalog'/f'{sheet}.webp'
    subprocess.run(['python',str(BASE/'pack-collection-sheet.py'),str(raw),str(target),str(crops),'--key','alpha','--slots',','.join(map(str,range(len(fragments))))],check=True)
    return sheet,json.loads(crops.read_text())


def main():
    places=json.loads((BASE/'culture-second-towns.json').read_text())
    towns,names,items,packed,fragments={}, {}, {}, {}, []
    for index,row in enumerate((BASE/'culture-second-content.tsv').read_text().splitlines()):
        reference,town,name,subject,aliases,fact,story,shape=row.split('|')
        t=places[town];city,pref,area=t['id'],t['pref'],t['name']
        if 'lat' in t:towns[city]=t
        names.setdefault(pref,'暮らしの跡をたどる手帖')
        fragments.append(obj(shape))
        src=t.get('source','https://jomon-japan.jp/learn/jomon-sites/'+('goshono' if reference=='ichinohe' else reference))
        sourceName=t.get('sourceName','縄文遺跡群世界遺産保存活用協議会')
        items['culture-second-'+reference]={'name':name,'cityId':city,'pref':pref,'place':area,'topic':'tradition','subject':subject,
            'aliases':[subject,*aliases.split('、')],'themes':['tour','art','photo'],'sourceName':sourceName,'source':src,
            'verified':'2026-12-19','fact':fact,'story':story,'sheet':f'regional-culture-second-{index//16+1:02d}','art':index%16,'booklet':True}
        if shape in ['sunset','plan']:items['culture-second-'+reference]['wall']=True
    with TemporaryDirectory() as name:
        for start in range(0,len(fragments),16):
            key,guides=render(fragments[start:start+16],Path(name),start//16+1)
            packed[key]=guides
    volume={'names':names,'towns':towns,'items':items,'art':packed}
    lines='export const cultureSecondVolume = '+json.dumps(volume,ensure_ascii=False,indent=2)+';\n'
    (ROOT/'public/regional-culture-second.js').write_text(lines)
    panels=[Image.open(ROOT/'public/assets/catalog'/f'{key}.webp').convert('RGBA') for key in packed]
    panel=Image.new('RGB',(5*128,((len(items)+4)//5)*128),'#f5e9cb')
    for index in range(len(items)):
        slot=index%16
        x,y=slot%4*128,slot//4*128
        tile=panels[index//16].crop((x,y,x+128,y+128))
        panel.paste(tile,(index%5*128,index//5*128),tile)
    panel.save(ROOT/'docs/screenshots/culture-second-art.jpg',quality=88,optimize=True)
    print(f'{len(items)} keepsakes; {len(towns)} new GSI representative towns')


if __name__=='__main__':
    main()
