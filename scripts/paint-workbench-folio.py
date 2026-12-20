#!/usr/bin/env python3
"""Draw the workshop keepsakes and package their original illustrations."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import runpy

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
tools = runpy.run_path(str(ROOT / 'scripts/paint-craft-folio.py'))
p, l, e, group, clip, grain, shadow, flowers, pack = (
    tools[key] for key in ('p', 'l', 'e', 'group', 'clip', 'grain', 'shadow', 'flowers', 'pack')
)


def wooden_fish():
    body = 'M38 124Q30 107 55 94Q54 66 78 58C120 37 152 64 160 87Q174 97 174 121Q170 142 142 151Q84 170 44 140Z'
    face = 'M120 76q17 -5 27 5q8 9 0 18q-14 8 -26 -1q-9 -10 -1 -22Z'
    return (shadow(103, 163, 75) + p(body, 'wood') + p(face, 'amber') + e(138, 86, 3.7, 3.9, '#442b22')
            + l('M119 100q11 5 24 2M67 74q23 -24 53 -17', '#f1c484', 2)
            + p('M44 123q52 25 127 -1l-6 9q-65 28-115 1Z', '#613d31')
            + l('M67 101q49 18 94 6M70 113q37 12 64 6M55 142q29 15 58 9', '#eeb375', 1.4)
            + grain(817, 'woodfish', body, ('#c99161', '#f5cb91', '#8e5d42')))


def enamel_sail():
    border = 'M37 59l111 -17l22 91l-114 21Z'
    panel = 'M48 67l93 -14l17 73l-95 18Z'
    sky = p('M43 71l104-20l17 80l-108 18Z', 'blue')
    sea = p('M45 110q28 -11 53-5q28 8 60-10l9 43l-106 22Z', 'teal', '#547688')
    ship = (p('M95 68l6 42l-32 3Z', '#fff0cd', '#b68464')
            + p('M104 77l18 25l-17 7Z', 'cream', '#b68464')
            + p('M65 115l67-11l-14 15l-39 7Z', 'amber', '#7b513e'))
    waves = l('M66 131l19-5m13 2l22-6m17-4l14-5M59 103l18-6M118 95l22-6', '#f4ead6')
    return (shadow(106, 163, 65) + p('M95 53l2-27l35 18', 'none', '#716455', 2.1)
            + p('M55 154l115-21l-4 7l-108 21Z', 'wood') + p(border, 'brass')
            + clip('enamel-picture', panel, sky+sea+ship+waves) + p(panel, 'none', '#e5ab63')
            + l('M41 63l103-16M58 149l104-21', '#fff5c4', 1.6))


def pewter():
    can = 'M45 82q37 -17 70 0v63q-34 25-70 0Z'
    return (shadow(104, 161, 75) + p(can, 'silver') + e(80, 81, 35, 13, 'cream', '#686b62')
            + e(80, 80, 28, 9, '#526561', '#e6dfc1') + e(78, 81, 21, 6, '#776c4e')
            + l('M51 97q32 11 58-1M50 108q31 12 59-1M50 134q35 14 58-1', '#e8e2cc', 1.45)
            + p('M111 142q11-26 48-36l7 7q6 16-18 32q-27 14-37-3Z', 'silver', '#637070')
            + e(137, 124, 26, 12, 'teal', '#5e6a62') + l('M113 125q16-13 38-9M115 142q19 1 39-14', '#e7e4d0', 1.65)
            + grain(711, 'pewter', can, ('#f3edd0', '#8c9b8c', '#6e8986')))


def mounted_lures():
    board = 'M45 59l116 4l3 79l-119 11Z'
    upper = (l('M66 94q23-14 37 1q7 5 1 12q-4 4-9-1l5-1', '#414136', 1.8)
             + p('M69 91q4-12 25-14q-15 16-23 18Z', 'green') + p('M75 94l18-1l5 6l-18 4Z', 'amber'))
    lower = (l('M102 125q18-14 38-3q8 6 1 14q-7 3-10-3l5-1', '#414136', 1.8)
             + p('M102 121q-2-14 16-27q-2 21-12 29Z', 'pink') + p('M108 124l18-5l8 7l-19 5Z', 'red'))
    return (shadow(108, 157, 70) + p('M73 61l34-36l33 37', 'none', '#80665a', 1.7)
            + p(board, 'amber') + p('M51 66l104 5l1 67l-105 9Z', 'cream') + upper + lower
            + l('M58 110l30-2M117 140l27-3M52 68l101 4', '#bb8f64') + e(74, 61, 3.3, 3.4, 'wood')
            + e(138, 64, 3.3, 3.4, 'wood') + grain(1414, 'lures', board, ('#ebd4a8', '#946b51', '#bd9a74')))


def brush_and_tuft():
    holder = 'M62 135l82-27l22 18l-86 33Z'
    brush = (p('M39 124l76-69q8-5 13 6l-76 70Z', 'red') + p('M106 62l16-16l11 10l-13 17Z', 'brass')
             + p('M123 48q6-22 37-22q5 24-27 32Z', 'black') + l('M129 48q12-13 22-17', '#b99878', 1.4))
    tuft = (p('M113 135q8-23 26-26q18 3 20 19l-26 15Z', 'cream')
            + l('M119 132q7-13 18-18M124 137q9-15 19-19M130 140q9-14 17-17', '#a99476', 1.15))
    return (shadow(104, 164, 70) + p(holder, 'green') + p('M80 159l86-33v7l-85 30Z', '#4c6955')
            + brush + tuft + l('M43 125l62-59M82 154l72-26', '#f2c488')
            + grain(1007, 'tuftholder', holder, ('#c2b77b', '#d6c89c', '#8b8b69')))


def brush_roll():
    wrap = 'M39 101l75-35l53 39l-48 47l-58-16Z'
    brush = (p('M42 124l80-68l8 8l-81 67Z', 'black')
             + p('M122 56q14-20 36-22q0 18-26 34Z', 'amber') + l('M130 57q12-16 23-19', '#f7e1b7'))
    return (shadow(104, 163, 75) + p(wrap, 'blue') + brush
            + p('M40 100l63 14l52-24l14 16l-50 46l-58-16Z', 'blue')
            + l('M47 105q34 16 56 14l48-24M74 136l50 11l39-39M111 120q4 12 9 17', '#adccc5', 1.7)
            + p('M87 109l24-9l14 9l-24 13Z', 'cream') + l('M102 112q18 17 3 35q11-8 26-5', '#deb478', 2.35)
            + grain(1008, 'brushroll', wrap, ('#a9c2b1', '#63819b', '#48647e')))


def white_openwork():
    body = 'M34 101q19 46 43 53q31 14 58 0q27-12 42-55Z'
    windows = ''.join(p(f'M{x-7} {y}q7-13 14 0l-1 12l-11 0Z', '#adbbb1', '#80938a', .95)
                      for x, y in [(58, 122), (79, 129), (105, 133), (131, 128), (152, 119)])
    return (shadow(105, 163, 75) + p(body, 'cream', '#9f876b')
            + e(105, 101, 72, 23, '#eee4ce', '#a38b71', 1.45) + e(105, 102, 60, 15, '#c7cfc1', '#9b9c88')
            + windows + l('M40 104q59 40 132 1M72 150q40 14 73-8', '#fff1d6', 1.9)
            + grain(429, 'whiteopenwork', body, ('#faefd4', '#bdc7b6', '#dedcc3')))


def inlay_star():
    plate = 'M99 43q20 11 53 13l10 28l-13 53l-47 25l-47-25l-12-52l13-30q21-3 43-12Z'
    stars = ((67,94),(86,72),(103,106),(125,80),(143,99),(115,130),(79,123))
    return (shadow(103, 166, 68) + p(plate, 'black') + p(plate, 'none', '#b08b5c', 3.4)
            + l('M67 94l19-22l17 34l22-26l18 19M103 106l12 24l-36-7', '#bfa771', 1.5)
            + ''.join(p(f'M{x} {y-5}l3 4l4 1l-4 2l-3 5l-2-5l-4-2l4-1Z', 'brass', '#d3b377', .55)
                      for x,y in stars) + l('M54 85l12-24l32-12', '#edcd92', 1.1)
            + grain(714, 'starplate', plate, ('#99815f', '#6c5949', '#c9a66b')))


def wheel_streak_crock():
    jar = 'M76 58l56 0q-6 15 20 35q19 17 17 40q-3 29-59 30q-60-3-66-27q0-24 21-47q15-15 11-31Z'
    ridges = ''.join(l(f'M{51+i*1.5} {110+i*7}q50 24 {108-i*3} -2', '#cd9871', 1.2, .62) for i in range(6))
    return (shadow(104, 171, 71) + p('M51 151l117-3l-2 13l-108 6Z', 'wood')
            + p(jar, 'clay') + e(105, 58, 32, 9, 'clay', '#754d3a') + e(106, 59, 24, 4, '#6c483b')
            + clip('crock-ridges', jar, ridges)
            + l('M77 71q29 7 57-2M66 92q-22 28-11 48', '#e6ad83', 1.3)
            + grain(420, 'crock', jar, ('#b4805a', '#eeb386', '#79574c')))


def indigo_paper():
    frame = 'M50 44l110 8l0 98l-110 7Z'
    window = 'M59 53l93 7l0 82l-93 6Z'
    stalks = (l('M93 144q9-29-8-57M110 145q1-19 24-43M76 146q-2-18-12-26', '#d9d9b7', 1.8)
              + p('M90 109q-7-14-19-16q2 14 19 16ZM93 124q10-11 16-9q-1 11-16 9Z', 'teal', '#96a68e')
              + p('M117 125q-1-12-11-15q-2 11 11 15ZM124 118q11-11 16-7q0 7-16 7Z', 'cream', '#9ca68c'))
    return (shadow(105, 161, 64) + p('M74 48l30-24l32 27', 'none', '#72695b', 2.0)
            + p(frame, 'wood') + p(window, 'blue') + stalks
            + l('M60 113l89-5M103 58v85', '#928b70', 1.45) + l('M54 50l101 7M54 150l102-5', '#f0cd98', 1.6)
            + grain(907, 'indigo', window, ('#daeee4', '#748b95', '#a0c1ba'), 140))


def blue_flower_dish():
    return (shadow(108, 161, 67) + p('M35 103q7 33 35 51q34 20 70 0q31-17 36-50Z', 'teal', '#74877e')
            + e(105, 104, 71, 45, 'cream', '#8a8a73') + e(105, 104, 63, 37, '#eee7cb', '#4c7794', 2.9)
            + e(105, 104, 45, 25, '#e0dec1', '#7199a3', 1.5) + flowers(105, 101, 4, 'blue')
            + l('M63 99q23-36 72-23M126 135q22-6 33-20', '#fff1d4', 2)
            + l('M73 127l8 5M128 83l8 5M74 84l8-3M128 127l8-4', '#4d7892', 2.3)
            + e(105,104,2.4,2.5,'cream'))


def papermaking_screen():
    frame = 'M37 104l90-41l53 48l-95 50Z'
    screen = 'M47 104l78-32l45 35l-85 44Z'
    paper = 'M62 99q22-10 54-25q11 14 39 26q-15 16-36 23q-11 10-39 14q-10-18-18-38Z'
    lines = ''.join(l(f'M{48+i*4.6} {104-i*1.7}l39 39', '#9f8065', .85, .65) for i in range(15))
    return (shadow(108, 164, 77) + p('M85 161l95-50l-1 8l-94 48l-48-57v-6Z', '#7d553e')
            + p(frame, 'wood') + p(screen, 'bamboo') + clip('paper-reeds', screen, lines)
            + p(paper, 'cream', '#b1a28d', .9) + l('M69 101q30-10 46-21M82 132q26-7 40-17', '#fff6dc', 1.4)
            + grain(908, 'wetpaper', paper, ('#aebba7', '#fce8c2','#cfbea0')))


def chisel_rest():
    stand = 'M105 114l45-24l25 18l-43 29Z'
    tool = (p('M44 141l63-62l12 7l-58 67Z','cinder')
            + p('M44 141l18 7l-9 9l-16-8Z', 'silver')
            + p('M99 85l27-41q5-6 15-1l15 11q5 9 0 15l-37 24Z','amber')
            + p('M106 82l14-15l14 12l-15 14Z','silver') + l('M129 48l17 14l-15 11', '#f8ca86', 1.8))
    return (shadow(104, 162, 76) + p('M131 132l44-25v21l-41 26l-29-20v-19Z', 'wood')
            + p(stand, 'amber') + tool + l('M63 142l40-46M141 143l27-16', '#e4c897', 1.6)
            + grain(712,'chiselstand',stand,('#d6ab75','#ad845b','#f7d88b')))


def muted_sash():
    cloth = 'M34 104q58-43 118-36q29 6 23 30l-5 33q-25 18-64 14l-28 17l-44-30Z'
    design = (l('M79 116q22-26 33-25m-18 19q7 18 14 19M102 113q24-5 50-23M114 114q19 5 28 0', '#b2af7e',1.45)
              + flowers(113,90,5,'pink') + flowers(152,90,5,'pink') + flowers(109,126,5,'teal'))
    return (shadow(103, 169, 72) + p(cloth, 'black') + p('M34 104l24 27l20 31l-44-30Z', 'wood')
            + p('M58 131q76 -33 117 -34l-5 34q-23 20-62 11l-30 20Z', '#553f51')
            + p('M61 130q72 -35 112 -33l-3 20q-49 5-97 31Z', '#645065') + design
            + l('M38 105q72-49 128-30M101 138q45-12 66-10', '#ad8a88',1.6)
            + grain(205,'sash',cloth,('#a98686','#6b5a6a','#b39892')))


def flower_lantern():
    paper = 'M86 56q-28 10-32 51q-1 38 24 49l52 0q23-10 24-51q-2-35-31-49Z'
    ribs = ''.join(l(f'M61 {69+i*11}q45 12 87 0', '#b1885b', .95, .55) for i in range(8))
    return (shadow(105, 165, 60) + p('M70 158l61 0l4 9l-68 0Z', 'wood')
            + p(paper, 'cream') + clip('lantern-ribs',paper,ribs) + p('M80 55l49 0v9l-49 0Z', 'wood')
            + p('M100 55v-13q4-7 7 0v13Z','wood') + l('M88 138q32-24 33-43M100 127q4-13-4-19M109 122q10 3 19-6','#829268',1.45)
            + flowers(122,96,5,'pink') + flowers(95,107,5,'pink')
            + l('M68 84q-7 23-4 44M85 69q-15 10-18 39','#fff3d1',1.7)
            + grain(1417,'paperlantern',paper,('#eac58b','#fbebba','#98794b')))


def woodgrain_paddle():
    paddle = 'M44 89q-15-19-5-34q13-17 33-16q21 1 24 21q1 17 14 28l56 57q8 9 1 14q-6 8-14 0l-58-56q-9-9-26-8q-15 2-25-6Z'
    grain_lines = l('M48 56q17-15 32-7M40 65q26 17 48-11M44 75q22 15 46-10M51 85q19 11 40-9M65 88q16 4 28-6', '#b67b50', 1.4)
    return (shadow(102,163,76) + p('M30 128l62-17l67 28l-64 27Z','wood')
            + p('M30 128l65 27l64-16v9l-64 23l-65-31Z','amber')
            + l('M38 130l57 24l56-15M44 137l43 19','#d6a26c',1.7)
            + p(paddle, 'cream', '#754e36') + grain_lines
            + l('M42 85q19 10 33 5M97 86q9 7 20 19l43 43','#f9edcf',2)
            + l('M91 90l19 18l44 44','#b77c53',1.4)
            + grain(629,'woodgrain-paddle',paddle,('#ffeece','#754e36','#b47b4f')))


DRAWINGS = (
    wooden_fish,enamel_sail,pewter,mounted_lures,brush_and_tuft,brush_roll,white_openwork,inlay_star,
    wheel_streak_crock,indigo_paper,blue_flower_dish,papermaking_screen,chisel_rest,muted_sash,flower_lantern,woodgrain_paddle
)


def main():
    content_path = ROOT / 'scripts/workbench-folio-content.json'
    content = json.loads(content_path.read_text(encoding='utf-8'))
    rows = content['items']
    if len(rows) != len(DRAWINGS):
        raise ValueError('Each workbench keepsake needs its own illustration.')
    sheet = 'regional-workbench-folio-01'
    with TemporaryDirectory() as tmp:
        frames, path = pack(sheet, DRAWINGS, Path(tmp))
    items = {}
    for index, row in enumerate(rows):
        card = {key: value for key, value in row.items() if key not in {'id', 'code'}}
        card.update(art=index,sheet=sheet,topic='craft',sourceName='伝統的工芸品産業振興協会',
                    source=f'https://kougeihin.jp/craft/{row["code"]}/',verified=content['verified'],
                    aliases=[row['subject'],f'{row["place"]}の{row["subject"]}'],
                    themes=['art','tour'],booklet=True)
        items[row['id']] = card
    volume = dict(names=content['names'],towns=content['towns'],items=items,art={sheet:frames})
    module = ROOT / 'public/regional-workbench-folio.js'
    module.write_text(
        '// Generated with scripts/paint-workbench-folio.py. Points represent municipalities.\n'
        + 'export const workbenchFolioVolume='
        + json.dumps(volume,ensure_ascii=False,separators=(',',':'),indent=2)+';\n',
        encoding='utf-8',
    )
    with Image.open(path) as original:
        review = Image.new('RGB', (544,552), '#f5e7cc')
        ImageDraw.Draw(review).text((16,10),'WORKBENCH FOLIO / 16 ORIGINAL OBJECTS',fill='#534238')
        review.paste(original, (16,28), original)
        review.save(ROOT / 'docs/screenshots/workbench-folio-art.jpg',quality=93,subsampling=0,optimize=True)
    print(f'Packed {len(items)} workbench keepsakes from {len(content["names"])} prefectures.')


if __name__ == '__main__':
    main()
