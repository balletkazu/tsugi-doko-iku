#!/usr/bin/env python3
"""Draw the original regional craft miniatures and export catalog atlases."""
from pathlib import Path
from random import Random
import json
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assets/catalog"
INK = "#52382c"
DYES = {
    "amber": ("#f5cc81", "#ba7845", "#754b37"),
    "bamboo": ("#f8da9b", "#b7864d", "#795535"),
    "brass": ("#fff0ad", "#d9a457", "#8f6236"),
    "black": ("#76624e", "#413332", "#2e2529"),
    "blue": ("#96bdba", "#47758c", "#394e66"),
    "cinder": ("#8b9a90", "#4c5d5a", "#353b3c"),
    "clay": ("#dc9674", "#a95346", "#74423c"),
    "cream": ("#fff2d1", "#e2c698", "#b19073"),
    "green": ("#c1ca88", "#7b987b", "#48665f"),
    "pink": ("#ffe0b7", "#cd8990", "#946079"),
    "red": ("#edaf81", "#b35542", "#70332d"),
    "silver": ("#f6edd3", "#a7b5ac", "#627477"),
    "teal": ("#e2e9c7", "#a3bcb2", "#668987"),
    "wood": ("#ebc087", "#a66b47", "#744c3d"),
}
DEFS = "".join(
    f'<linearGradient id="{name}" x1="0" y1="0" x2=".64" y2="1">'
    + "".join(f'<stop offset="{offset}" stop-color="{color}"/>'
              for offset, color in zip((0, .60, 1), colors))
    + "</linearGradient>" for name, colors in DYES.items()
)


def dye(color):
    return f"url(#{color})" if color in DYES else color


def p(d, color, stroke=INK, width=1.45, opacity=1):
    return f'<path d="{d}" fill="{dye(color)}" stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>'


def l(d, color="#fae0a9", width=1.05, opacity=.9):
    return p(d, "none", color, width, opacity)


def e(x, y, rx, ry, color, stroke="none", width=1.25, opacity=1):
    return (f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{dye(color)}" '
            f'stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>')


def group(value, transform):
    return f'<g transform="{transform}">{value}</g>'


def clip(key, d, value):
    return f'<clipPath id="{key}">{p(d, "white", "none")}</clipPath><g clip-path="url(#{key})">{value}</g>'


def weave(count, box, color, vertical=False):
    x, y, x2, y2 = box
    if vertical:
        return "".join(l(f"M{i} {y}q-8 {(y2-y)/2} {x2/2-i/2:.2f} {y2-y}", color, 2.1)
                       for i in range(x, x2 + 1, count))
    return "".join(l(f"M{x} {i}q{(x2-x)/2} 12 {x2-x} 0", color, 2.0)
                   for i in range(y, y2 + 1, count))


def grain(seed, key, d, colors, count=115):
    random = Random(seed)
    points = ''.join(e(round(random.uniform(16, 194), 1), round(random.uniform(20, 170), 1),
                       round(random.uniform(.30, 1.4), 1), round(random.uniform(.21, .85), 1),
                       random.choice(colors), opacity=.42) for _ in range(count))
    return clip(f"wash-{key}", d, points)


def shadow(x=106, y=167, rx=78):
    return e(x, y, rx, 6, "#6b5041", opacity=.16) + e(x, y+1, rx*.71, 3, "#65493b", opacity=.18)


def gold_leaf(x, y, size=10):
    return (p(f"M{x} {y-size/2}l{size} {size/2}-{size} {size/2}-{size} -{size/2}Z",
              "brass", "#956447", .65)
            + l(f"M{x-size} {y}h{size*2}", "#fff4c2", width=.75))


def flowers(x, y, petals, color="pink"):
    return ("".join(group(e(x, y-5, 3.4, 6.8, color, "#8e695b", .48),
                          f"rotate({i*360/petals} {x} {y})") for i in range(petals))
            + e(x, y, 3.3, 2.9, "brass", "#966442", .65))


def hiraizumi():
    body = "M41 85Q44 145 90 151L124 151Q170 139 174 85Z"
    return (shadow() + p("M88 143h38l5 19q-20 12-48 0Z","red")
            + p(body, "black") + e(107,85,67,20,"red",INK)
            + e(107,86,62,15,"#713932","#c48060",.8) + l("M45 83q62-34 124 1")
            + l("M51 111q54 24 112-1","#a4825d",opacity=.5)
            + "".join(gold_leaf(x, 123+(x==106)*9, 10) for x in (73,106,139))
            + grain(502, "hira", body, ("#cfad77","#7f6e58","#bb8363")))


def ninohe():
    tray = "M34 118q9-26 60-32 60-5 85 18l-1 14q-21 29-83 26-56-4-61-26Z"
    brush = p("M34 56q2-5 6-5l53 46-5 6Z","amber")+p("M91 97q13 4 16 19-13 0-20-13Z","black")
    return (shadow(104,151,77)+p(tray,"red")+e(106,112,72,25,"red",INK)
            + e(106,109,63,17,"#a94c3d","#dc9272") + l("M43 107q25-18 83-18","#f5c48d")
            + p("M129 117l27-6 13 10-27 6Z","black")+brush + l("M40 54l50 43")
            + grain(503,"ninohe",tray,("#fac58b","#542c25","#de8b65")))


def naruko():
    body = "M24 126q-1-36 81-44 77 4 83 36l-7 21q-21 25-84 25-62-2-73-25Z"
    return (shadow()+p(body,"wood")+e(106,118,81,35,"amber",INK)
            + e(116,118,44,23,"wood","#82543d")+e(116,117,39,18,"#b77d51","#cd9f68")
            + "".join(l(f"M{32+i*3} {118-i*5}q{24-i} {-23+i*2} {83+i} {-19+i*3}","#875538",.75+.1*i,.65) for i in range(6))
            + l("M27 124q33 39 113 20","#f8cb8e",1.4)
            + grain(504,"naruko",body,("#e6bd86","#875439","#c2834c")))


def hongo():
    body = "M74 45h33l-2 28q0 10 16 22 17 13 16 35l-3 23q-22 16-60 5-15-4-16-15l1-22q1-17 11-32 7-10 6-21Z"
    return (shadow(104,165,64)+p(body,"blue")+e(90,44,18,5,"teal",INK)+e(90,44,10,2,"#40565e")
            + l("M78 55q11 5 22 0M80 75l-3 18q-13 16-12 37","#dbded0",1.5)
            + p("M139 151q-2-8 7-13l5-11q9-3 16 3l3 7q13 6 10 15-25 8-41-1Z","clay")
            + l("M145 150q15 5 30-1") + grain(402,"hongo",body,("#dbeddd","#345668","#86b9b8"))
            + "".join(l(f"M{77+i*8} {144+i%3}l{4+i%3} -{3+i%2}","#a8cbca",1.6) for i in range(6)))


def aizu():
    top = "M32 105l70-27 74 29-71 29Z"
    return (shadow(110,159,77)+p("M32 105l73 29 71-27-3 28-69 29-72-29Z","black")
            + p(top,"blue") + l("M37 109l68 27 66-26","#eed493")
            + l("M36 124l68 28 67-26","#987861",1.2,.7)
            + p("M103 135l2 27","#393c4c") + l("M110 135l12-6","#f2d598",1.1)
            + ''.join(p(f"M{x} {y}l{3+i%4} -{2+i%5} {4+i%3} 2-4 3Z",
                       ("#e9c366","#d5a34f","#f0dc91")[i%3],"none")
                      for i,(x,y) in enumerate(zip((53,68,83,88,96,103,115,128,144,103,75),(106,111,100,118,105,94,111,102,110,123,105))))
            + grain(506,"aizu",top,("#e2dcc1","#38565f","#91b0af")))


def mishima():
    body = "M46 96q57-15 116 0l-10 50q-4 19-45 21-43-1-51-21Z"
    handle = "M71 101q-8-48 28-63 38-10 45 62"
    return (shadow(107,169,59)+l(handle,INK,10)+l(handle,"#ad7954",7.2)
            + l(handle,"#e4ab6e",2.0)+p(body,"wood")
            + clip("vine-weave",body,weave(9,(39,96,169,155),"#dcb487")+weave(11,(46,96,162,167),"#8c5d49",True))
            + l("M49 101q60 17 111-2","#81533a",3.6)+l("M49 98q60 15 111 0","#edba87",1.4)
            + p("M142 103q9-17 24-17-3 10-19 18 14-4 21 5-13 8-26-6Z","green")
            + grain(606,"mishima",body,("#e5bd93","#8b6049","#a48572")))


def rod():
    roll = "M42 126l113-40q10 3 11 12l-110 49q-5 1-14-5Z"
    a = shadow(108,158,72)+p(roll,"blue")+l("M47 135l106-43")
    for y,x in [(93,57),(103,43),(117,29)]:
        a += p(f"M{x} {y}l119-37 4 2-117 39Z","bamboo")
        for i in (23,52,91):
            a += l(f"M{x+i} {y-i*.315:.2f}l2 4","#6b4b37",.95)
    return a + l("M100 104q-4 17 5 26m-7-20q-5-9-12 0 4 5 16 3 16 5 16-4-3-7-16 4","#f2bf76",1.9)


def chest():
    top = "M39 79l27-18 107 9-24 20Z"
    side = "M148 90l25-20v72l-24 19Z"
    face = "M39 79l109 10 1 72-111-11Z"
    a = shadow(110,159,74)+p(face,"wood")+p(side,"amber")+p(top,"amber")
    a += p("M47 91l93 8v21l-93-9Z","amber")+p("M47 120l93 9v20l-93-8Z","amber")
    a += e(94,106,4,3,"black")+e(94,135,4,3,"black")
    a += "".join(l(f"M{44+i*13} {81+i*1.04:.1f}l5 -5 -4-3","#805746",1.15) for i in range(8))
    a += l("M52 96l83 7M48 126l89 8M156 95l12-16m-12 31 12-15","#ffd391")
    return a + grain(609,"chest",face,("#9e6345","#f7ca8b","#dca06c"))


def silver():
    body = "M62 90l-22-25 29 10q37-25 79-6 16 8 12 32l-9 41q-37 35-78 8-11-14-11-60Z"
    handle = "M154 87Q188 57 188 106q1 30-34 32"
    a = shadow(111,163,69)+l(handle,INK,9)+l(handle,"#acb8b0",6)+l(handle,"#f5edcb",2)
    a += p(body,"silver")+e(113,79,43,14,"silver",INK)+e(113,79,36,8,"#708b87")
    a += l("M53 74l13 14M73 105l4 28q5 11 19 14","#fff5d4",1.8)
    for row in range(6):
        for col in range(9):
            x=74+col*9+row%2*3
            y=97+row*8
            a += clip(f"hammer-{row}-{col}",body,l(f"M{x} {y}q4 4 7 0","#f6ebcf",.7,.55))
    return a + grain(703,"silver",body,("#f6ebcf","#57686b","#8f9182"))


def screens():
    shapes = ("M24 73l43-13v84l-43 15Z","M67 60l66 12v85l-66-13Z","M133 72l51-14v86l-51 13Z")
    a = shadow(106,160,84)
    for i,shape in enumerate(shapes):
        a += p(shape,("bamboo","cream","brass")[i])+l(f"M{28+i*54} 75v70","#745541")
        for j in range(5):
            x=16+i*55+j*6
            y=86+j*10-i*3
            a += clip(f"cloud-{i}-{j}",shape,l(f"M{x} {y}q0-10 10-8 3-7 10-1 12-3 13 6h13","#fdf0cb",2.3,.88))
    return a + l("M24 158l43-14 66 13 51-13","#684936",2.3)


def woodprint():
    printshape = "M30 104l49-53 68 31-51 60Z"
    a = shadow(108,156,81)+p("M70 124l48-49 60 27-44 52-64-24Z","wood")
    a += p("M118 78l56 24-41 46-58-24Z","blue")
    a += clip("woodart","M118 78l56 24-41 46-58-24Z",l("M91 127q17-21 30-20 5-8 7-18 7 21 12 24l31-2m-60 20 37 4","#8cb2ad",2.6))
    a += p(printshape,"cream")
    a += clip("paperart",printshape, p("M38 103l42-47 59 26-43 49Z","pink","none")
              + e(86,80,10,7,"brass")+p("M40 103l19-15 13 1 11-10 8 24 15-5 10 7-21 25Z","blue","none")
              + l("M60 112l26 12m-16-21 32 15","#e3c1ae",.85))
    return a+l("M77 130l56 22 42-49","#e4bf84",1.3)


def seal():
    a = shadow(105,156,69)+p("M44 126l65-32 63 26-55 36-73-24Z","wood")
    a += p("M48 125l61-29 58 23-51 31Z","amber")+e(128,122,27,11,"black",INK)+e(128,122,22,8,"red")
    a += p("M67 66l26-10 17 13-3 50-25 12-18-13Z","amber")
    a += p("M67 66l15 12 28-9-17-13Z","brass")+p("M82 79v52l24-11 4-51Z","wood")
    a += p("M67 111l15 9 26-12-1 11-25 12-18-13Z","red")+l("M71 74l-2 33")
    a += l("M81 67l12-6 10 8-11 5-5-4 7-2","#80573f",1.1)
    return a+grain(1506,"seal","M67 66l26-10 17 13-3 50-25 12-18-13Z",("#fff0c5","#7c5951","#bd8e5e"))


def puzzle():
    top = "M39 99l64-36 67 28-60 32Z"
    a = shadow(111,159,74)+p("M43 114l67 26 60-27-4 20-57 28-66-27Z","wood")
    a += p("M45 108l60-28 73 17-62 27Z","black")+p(top,"amber")
    a += clip("puzzlecop",top,"".join(group(gold_leaf(62+i*18,98+(i%3)*8,12),f"rotate(-9 {62+i*18} 102)") for i in range(6))
              + "".join(l(f"M{38+i*8} 101l64-37","#80563e",.85) for i in range(9)))
    a += p("M39 99l71 24 60-32-2 14-57 28-72-22Z","wood")
    return a + l("M46 124l63 25 55-26m-57-1 1 38","#f6cb93",1.2)


def sado():
    body = "M56 86q47-4 84 0l21-9-5 16-15 10q-5 42-35 57-34 2-44-22-11-23-6-52Z"
    a = shadow(106,161,60)+p(body,"clay")+e(99,86,44,16,"clay",INK)
    a += e(97,87,37,11,"#663a34","#d98b65")+p("M78 154l45-1-5 9q-23 7-37 0Z","red")
    a += l("M59 91q40 19 78 0M68 119q4 21 17 25","#f3a988",1.45)
    a += l("M74 135q20 17 50-1m-44 12q24 12 37-4","#713a32",1.15,.68)
    return a+grain(1504,"sado",body,("#ffc7a1","#723733","#a15741"),190)


def plane():
    a = shadow(103,158,82)+p("M31 121l87-49 65 27-88 49Z","amber")
    a += p("M31 121l65 25 87-47-6 20-82 40-63-23Z","wood")
    a += p("M79 110l43-19 26 9-40 22Z","black")
    a += p("M90 103l17-25 35 15-15 24Z","silver")+l("M92 103l35 14","#ededd0",2)
    a += l("M38 128l57 23 81-42M67 102l24-14","#edbb84",1.25)
    a += p("M124 67q23-20 47-3 8 8-4 15-12 2-11-5 2-4 7-4-8-8-27 7Z","bamboo")
    a += p("M24 103q22-27 42-16 10 6 4 17-3 5-9 4-8-7 2-8-4-6-21 3Z","bamboo")
    return a + grain(705,"plane","M31 121l87-49 65 27-88 49Z",("#f2cd98","#8c5941","#c98d5d"))


def shears():
    a = shadow(107,159,72)
    a += p("M104 106q10-36 57-51-18 31-44 57Z","silver")
    a += p("M106 107q36-6 67-36-10 31-56 46Z","cinder")
    a += l("M110 107q30-23 50-51","#f2efd2",1.5)
    a += l("M110 107q-31 11-62 15-21 1-25 15-2 13 14 15 16 1 34-14l43-21",INK,10)
    a += l("M110 107q-31 11-62 15-21 1-25 15-2 13 14 15 16 1 34-14l43-21","#ae644c",7)
    a += l("M106 115q-14 9-26 37-12 18-26 12-7-3-1-14 5-7 33-13",INK,10)
    a += l("M106 115q-14 9-26 37-12 18-26 12-7-3-1-14 5-7 33-13","#a75747",7)
    a += e(111,109,6,5,"brass",INK)
    a += p("M135 139q13-23 40-15-9 19-40 15Z","green")+l("M132 143q12-11 37-17","#72825c",1.4)
    return a


def agate():
    s="M53 111q-13-32 6-51 32-31 73-8 26 12 29 35 0 38-38 54-47 19-70-30Z"
    a=shadow(107,159,62)+p("M62 142l39-12 55 12-20 15-72-6Z","wood")
    a+=p(s,"clay")+p("M58 108q-10-24 7-44 32-23 67-7 30 15 20 46-14 35-51 37-27 2-43-32Z","pink")
    a+=p("M66 103q-7-19 10-39 27-17 53 2 25 17 16 39-11 25-40 28-27 2-39-30Z","cream")
    a+=p("M77 107q-11-21 2-36 21-11 42 0 21 12 15 31-7 21-25 24-21 6-34-19Z","amber")
    a+=p("M88 102q-12-18 4-28 21-6 33 11 11 23-15 29-15 4-22-12Z","red")
    a+=e(106,97,15,13,"pink","#784c51")+e(105,97,7,6,"#645257")
    return a+grain(1202,"agate",s,("#fee4af","#714858","#deada1"),205)


def chopsticks():
    a=shadow(107,154,74)+p("M57 128l36-21 23 11-27 18Z","teal")
    for i in range(2):
        x=29+i*15
        y=131+i*10
        a+=p(f"M{x} {y}l135-62 8 7-139 60Z","black")+l(f"M{x+20} {y-7}l119-54","#a27759",.65)
        for j in range(11):
            xx=x+76+4*j
            yy=y-33-1.8*j
            a+=p(f"M{xx} {yy}l3-3 2 1-2 2Z",("#ffdfac","#aeccb9","#e0a8b1")[j%3],"none")
    return a+l("M65 129l22 6 22-13","#eddbb0")


def echizen():
    body="M74 68q-9 19-18 31-14 18-13 33 0 31 55 34 64 3 66-38 0-13-24-46-6-7-8-14Z"
    a=shadow(104,166,65)+p(body,"clay")
    a+=p("M74 68l58 0q2 7 8 14l14 21q-14 11-22 0l-8-12q-6 1-6 10l-2 17q-5 4-8-5l-5-20q-9 6-13 17-4 6-10-3l-1-10q-10 5-23 1 9-12 18-30Z","green")
    a+=e(103,67,34,10,"green",INK)+e(103,65,25,5,"#615b40")
    a+=l("M55 122q52 23 98 0m-94 17q49 22 87 2","#edaa7f",1.15,.7)
    return a + grain(412,"echizen",body,("#eaca9e","#4b6251","#814d3f"),200)


def shunkei():
    outline="M43 102l69-40 62 24 11 33-58 39-72-23Z"
    a=shadow(112,160,76)+p(outline,"wood")+p("M43 102l69-40 62 24 11 23-59 39-72-23Z","amber")
    a+=p("M54 105l58-32 54 21 8 14-47 29-64-17Z","amber","#895a3a")
    a += l("M47 100l65-36 59 24m-111 28 65 19 48-28","#ffe0a0",1.7)
    a += l("M44 109l11 23 71 22 56-39M170 94l10 17","#8b593b",1.1)
    for i in range(7):
        a+=l(f"M{63+i*5} {108+i*3}q39-10 50-19l{9+i*5} -{5-i*.34:.2f}","#925d37",.86,.7)
    return a+grain(516,"shunkei",outline,("#ffe4a5","#745443","#b9774b"))


def akazu():
    body="M69 91q-13 8-13 38 1 26 49 26 44 1 46-24 0-29-16-42Z"
    a=shadow(105,157,62)+p("M64 106Q36 95 47 126l20 5Zm80-4q27-14 25 9-6 16-24 19Z","clay")
    a+=p(body,"clay")+p("M69 91l67-3q13 10 15 23l-7 10-11-2-4 15q-6 5-11-8l-5-12-9 17q-6 6-12-8l-6-4-7 9q-8 6-11-7l-11-10q2-12 12-20Z","green")
    a+=e(102,92,34,10,"green",INK)+p("M68 89q0-9 24-14l3-7 13-1 6 8q17 3 23 14-26 15-69 0Z","wood")
    a+=l("M72 89q24 11 59 1","#f0ce99",1.7)+l("M67 137q27 16 64 4","#f8a980",1.1)
    return a+grain(408,"akazu",body,("#f3d0a4","#5b654e","#a06350"))


def sometsuke():
    body="M87 43l31 0q-4 26 2 41 3 8 18 23 9 10 10 23 4 22-24 32-37 9-58-12-16-18 3-47 13-19 17-27 4-14 1-33Z"
    a=shadow(104,167,59)+p(body,"teal")+e(102,43,16,5,"teal",INK)+e(102,43,11,2.6,"#587b7a")
    a+=l("M92 52q10 3 22 0M84 93q28 9 47 0M68 147q38 15 72 0","#538197",1.4)
    a+=p("M86 121q9-20 20-13l-4 8 15-5-7 11 12 3-13 6-19-2-7 5Z","blue","#5e7e8c",.8)
    a+=p("M108 141q7-11 12-6l-1 4 8-3-2 4 7 2-6 4-12-1Z","blue","#73959b",.6)
    a+=l("M75 142q24-7 28-22m-26 17 1-8m-2 10 9 1","#5f8797",1.15)
    return a+grain(409,"sometsuke",body,("#f4e9c7","#879e9a","#7ca3a9"))


def brushes():
    a=shadow(110,161,78)+p("M42 138l21-10 47 15-21 12Z","wood")
    for i,(x,y,angle) in enumerate(((74,139,-39),(106,152,-44),(132,140,-44))):
        brush=p("M-5-16h10l-1-87q-5-5-8 0Z",("amber","wood","amber")[i])
        brush+=l("M-2-101v83","#f7d89d",1.1) + p("M-5-18h10l-1 11h-8Z","brass")
        brush+=p("M-4-7q11 5 4 18l-7 12q1-15 3-30Z",("black","cream","black")[i])
        brush+=l("M0-3q3 11-5 20","#a99982",.8)
        a+=group(brush,f"translate({x} {y}) rotate({angle})")
    return a


def basin():
    body="M41 99q13-26 63-47l44 8q40 24 34 60-9 35-70 40-58 9-71-21Z"
    a=shadow(112,165,78)+p(body,"silver")+p("M50 99q29-37 60-37 46-2 62 31 4 29-64 35-60 9-58-29Z","cream")
    a+=p("M67 100q15-25 64-23 33 2 26 23-7 17-49 19-37 3-41-19Z","cinder")+p("M76 101q36-22 74-7-4 17-44 20-25 2-30-13Z","teal")
    a+=l("M84 104q23 3 57-8m-41 13q13 0 23-4","#f1eac6",1.4)
    a+=l("M49 129l12 6 2 8 13 6m79-15 17-15 1-10M102 145l19-5 15 1","#786f62",1.25)
    a+=p("M59 151q15-19 40-9-16 16-40 9Z","green", "#5e6d57",.8)
    return a+grain(1102,"basin",body,("#4f5657","#fff3cc","#8d8980"),280)


def enamel():
    border="M68 65q35-34 70-1 34 31 3 67-26 29-64 4-42-29-9-70Z"
    a=shadow(108,155,48)+p(border,"brass")
    a+=p("M74 68q31-28 61-1 31 29 2 59-21 25-55 5-38-24-8-63Z","blue")
    a+=l("M82 118q29-15 52-5m-47-25q11 11 1 27m23 19q-2-13 14-22","#abcd9b",1.5)
    a+=flowers(107,97,5)+flowers(83,109,4,"brass")+flowers(130,111,5,"teal")
    a+=l("M77 68q27-24 56-1m-55 63q28 18 53 2","#fff3b9",1.4)
    for x,y in ((90,77),(112,82),(100,117),(130,90),(70,104),(115,127)):
        a+=e(x,y,1.6,1.6,"#f9e9a4")
    return a+grain(1410,"enamel",border,("#ffaa7b","#f3dac1","#c9cf9a"),160)


def scroll():
    body="M70 39q37 4 70 0v120q-33 6-70-1Z"
    a=shadow(104,164,49)+l("M73 42l32-24 35 25","#966941",1.75)+e(106,18,3,3,"brass",INK)
    a+=p(body,"blue")+p("M80 56q25 2 50 0v82q-25 4-50-1Z","cream")
    a+=e(112,76,8,8,"brass")+p("M80 126q9-13 18-7 8-20 32-28l-1 46-49 1Z","silver","none")
    for i in range(7):
        x=87+i*3
        y=101+(i*7)%17
        a+=l(f"M{x} 136q{i%5-3} -12 {i%7+2} -{136-y}","#667454",1)
        a+=l(f"M{x+i%7} {y+4}l5-10 4-1m-9 8 6-4","#ab8b51",.8)
    a+=p("M65 152q42 8 80-1l1 8q-37 11-82 1Z","wood")+e(66,156,4,5,"amber",INK)
    return a+grain(1413,"scroll",body,("#dddca6","#527985","#d7bda3"))


def posy():
    body="M69 114l70-3 4 27q-3 23-34 26-32-2-37-22Z"
    a=shadow(104,167,57)+l("M75 125q-1-87 31-83 34 3 27 76",INK,5)
    a+=l("M75 125q-1-87 31-83 34 3 27 76","#e7b773",3.6)
    a+=l("M108 126q-1-28-15-55m16 56q7-30 14-45","#5b7658",2.4)
    a+=p("M112 104q-14-20-23-13 6 12 23 13Zm0 3q4-17 18-17-1 15-18 17Z","green")
    a+=flowers(91,72,5)+flowers(124,82,4,"cream")+p(body,"bamboo")
    a+=clip("posyweave",body,weave(5,(65,112,141,166),"#f9d294")+weave(8,(69,114,140,165),"#906147",True))
    a+=e(103,114,35,6,"amber",INK)+l("M73 114q32 7 61-1","#ffe2ad")
    return a


def blind():
    shape="M45 47l115 7-3 91-111-11Z"
    a=shadow(104,166,70)+p(shape,"bamboo")
    a+=clip("blindreeds",shape,"".join(l(f"M39 {y}l124 9",
             ("#9c6844","#f1cf8d","#d6ab70")[y%3],1.4,.8) for y in range(48,145,2)))
    for x in (56,82,121,150):
        a+=l(f"M{x} {49+(x-45)/15:.2f}l-1 86","#74604b",1.2)
    a+=p("M41 43l121 8 0 6-121-7Z","wood")
    a+=l("M51 137l108 11M54 48l49-23 47 28","#8a6c4c",1.4)
    for x,y in ((56,138),(149,144)):
        a+=l(f"M{x} {y}v13","#54463c",1.6)+p(f"M{x} {y+10}l-6 13 12 0Z","pink")
        a+=l(f"M{x} {y+13}v9m-3-1 1-7m4 7-1-7","#8f6064",.85)
    return a+grain(623,"blind",shape,("#fee0a7","#825a41","#ba975f"))


def necklace():
    a=shadow(103,154,84)+l("M33 105Q64 39 134 69t27 59q-35 32-94 9-28-10-34-32Z","#674e44",1.8)
    points = ((40,96),(52,81),(67,71),(84,66),(102,65),(122,68),(142,75),(159,85),(168,97),
              (170,111),(159,124),(143,135),(123,141),(102,144),(82,143),(64,138),(50,128),(38,115))
    for i,(x,y) in enumerate(points):
        a+=e(x,y,6+i%3,6+i%2,("teal","pink","blue","brass")[i%4],"#665952",.75)
        a+=e(x-2,y-3,2.2,1.1,"#fff1c9",opacity=.87)
        a+=l(f"M{x-3} {y+3}q5 4 9-1","#667e7d",.6)
    a+=p("M90 144q4 13 12 17 18-8 15-16-11-10-27-1Z","teal")
    return a+l("M95 144q8-6 16 3","#f2ecd3",1.2)


def koto():
    body="M32 132q2-12 26-20l85-57q18-12 37 4 10 14-5 25l-113 64q-21 11-30-2Z"
    a=shadow(110,158,77)+p(body,"wood")
    a+=p("M33 132q1-7 23-16l88-62q16-8 35 7 3 8-6 15l-117 66q-16 10-23-4Z","amber")
    a+=l("M46 123q15-3 56-30l58-36m-107 76 101-63q12-3 16-3m-114 70 120-66","#926439",.75)
    for i in range(8):
        x=70+i*10
        y=126-i*6.2
        a+=p(f"M{x-4} {y:.2f}l4-10 7 3-4 9Z","cream", "#7e5e48",.65)
        a+=l(f"M{37+i*2} {129+i*1.4:.2f}l{124+i*1.3:.2f} {-76+i*1.1:.2f}","#fff3c9",.58,.7)
    return a+grain(1415,"koto",body,("#eaca91","#925d3f","#bc8759"),130)


def bird_jug():
    body="M45 112q2-22 25-23l5-29q8-18 30-13 17 4 19 18l-10 18q48 0 63 24l-6 25q-22 30-67 29-51-3-59-49Z"
    a=shadow(110,165,73)+p(body,"green")
    a+=p("M81 56q15-11 32 0l38 0q-33 4-34 15-17 2-36-15Z","bamboo")
    a+=p("M70 91q12-11 36-10 63 1 71 26-20 13-32 10l-6 7-13-4-11 15-7-10-8 2-8-15-12 1-2 14-9-9-8-2-2-12Z","teal")
    a+=e(97,57,4.8,4.2,"cream")+e(98,57,2,2,"black")
    a+=l("M68 132q24 26 74 5M134 94q19 1 33 11","#ccdb9e",1.8)
    a+=l("M96 112q-6 20 23 27","#698474",1.35)
    return a+grain(423,"bird",body,("#d5d4a7","#52795a","#9bbe9d"),220)


def lantern():
    body="M52 85l50-11 55 13-3 59-48 18-49-16Z"
    a=shadow(105,167,62)+p(body,"cream")+p("M105 89l52-2-3 59-48 18Z","brass")
    a+=p("M49 78l27-14 5-16 24-24 23 22 6 19 27 15-55 16Z","amber")
    a+=p("M49 78l55-21 57 23-55 16Z","brass")+p("M78 58l27-34 25 33-26 11Z","cream")
    a+=p("M67 98l30 7 3 44-30-9Z","cream")+p("M112 105l33-10-3 45-31 9Z","cream")
    a+=p("M82 111q3-9 8 4v19l-10-3Zm43 5q4-18 10-14v23l-10 3Z","brass", "#c98e54", .9)
    a+=l("M58 80l44-15 49 16M60 92l45 12 47-11M65 141l41 15 43-14","#fff1bb",1.5)
    a+=l("M83 51l22-24 18 24m-21 49 2 51","#fff1bb",1.3)
    return a+grain(1418,"lantern",body,("#fff6c0","#b98356","#d2a766"),175)


def render(draw, directory, slot):
    source = directory / f"tile-{slot}.svg"
    rendered = source.with_suffix(".png")
    source.write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" width="448" height="448" viewBox="0 0 210 210">'
        f'<defs>{DEFS}</defs><g transform="translate(6 11) scale(.94)" stroke-linecap="round" stroke-linejoin="round">'
        f'{draw()}</g></svg>',
        encoding="utf-8",
    )
    subprocess.run(["inkscape", str(source), f"--export-filename={rendered}"],
                   check=True, capture_output=True)
    with Image.open(rendered) as tile:
        return tile.copy().convert("RGBA")


def pack(name, drawings, directory):
    if not 0 < len(drawings) <= 16:
        raise ValueError(f"Invalid craft atlas: {name}")
    source = directory / f"{name}.png"
    guide = source.with_suffix(".json")
    sheet = Image.new("RGBA", (1792, 1792))
    for slot, draw in enumerate(drawings):
        sheet.paste(render(draw, directory, slot), (slot % 4 * 448, slot // 4 * 448))
    sheet.save(source)
    output = OUT / f"{name}.webp"
    subprocess.run([
        "python", str(ROOT / "scripts/pack-collection-sheet.py"), str(source),
        str(output), str(guide), "--key", "alpha",
        "--slots", ",".join(map(str, range(len(drawings)))),
    ], check=True)
    return json.loads(guide.read_text(encoding="utf-8")), output


def contact_sheet(images, path):
    with Image.open(images[0]) as first, Image.open(images[1]) as second:
        contact = Image.new("RGB", (1056, 552), "#f5e7cc")
        pen = ImageDraw.Draw(contact)
        pen.text((18, 12), "HANDCRAFTED KEEPSAKES   /   ART AND DISPLAY QA   /   2026-12-18",
                 fill="#534238")
        pen.line((18, 27, 1038, 27), fill="#cbb893")
        for index, image in enumerate((first, second)):
            contact.paste(image, (8 + index*528, 32), image)
        contact.save(path, quality=93, subsampling=0, optimize=True)


def main():
    content = json.loads((ROOT / "scripts/craft-folio-content.json").read_text(encoding="utf-8"))
    names, towns, rows = (content[field] for field in ("names", "towns", "items"))
    items, frames, images = {}, {}, []
    with TemporaryDirectory() as tmp:
        directory = Path(tmp)
        for start in range(0, len(rows), 16):
            name = f"regional-craft-folio-{start//16+1:02}"
            batch = rows[start:start+16]
            frames[name], output = pack(name, [globals()[row["drawing"]] for row in batch], directory)
            images.append(output)
            for slot, row in enumerate(batch):
                item = {key: value for key, value in row.items() if key not in {"id", "drawing", "code"}}
                item.update({
                    "art": slot, "sheet": name, "topic": "craft",
                    "aliases": [f'{row["place"]}の{row["subject"]}', row["subject"]],
                    "themes": ["art", "tour"], "booklet": True,
                    "sourceName": "伝統的工芸品産業振興協会",
                    "source": f'https://kougeihin.jp/craft/{row["code"]}/',
                    "verified": content["verified"],
                })
                items[row["id"]] = item

    output = ROOT / "public/regional-craft-folio.js"
    exports = [("Names", names), ("Towns", towns), ("Items", items), ("Art", frames)]
    output.write_text(
        "// Generated by scripts/paint-craft-folio.py from the reviewed craft folio data.\n"
        "// Town points are municipality representatives from the GSI address search.\n"
        + "\n\n".join(f"export const craftFolio{key}={json.dumps(value, ensure_ascii=False, separators=(',', ':'), indent=2)};"
                        for key, value in exports)
        + "\n\nexport const craftFolioVolume={names:craftFolioNames,towns:craftFolioTowns,items:craftFolioItems,art:craftFolioArt};\n",
        encoding="utf-8",
    )
    contact_sheet(images, ROOT / "docs/screenshots/craft-folio-art.jpg")
    print(f"Packed {len(items)} items across {len(frames)} sheets in {len(names)} prefectures")


if __name__ == "__main__":
    main()
