#!/usr/bin/env python3
"""Paint the original furnishings used when preparing for a trip and returning home."""

from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter


SIZE = 128
SCALE = 3
INK = '#6c4935'
WOOD = '#a67347'
LIT_WOOD = '#c2935d'
EARTH = '#78654b'
CREAM = '#efd6a8'
MOSS = '#66794d'


class Drawing:
    def __init__(self, seed):
        self.image = Image.new('RGBA', (SIZE * SCALE, SIZE * SCALE))
        self.pen = ImageDraw.Draw(self.image)
        self.rng = Random(seed)

    @staticmethod
    def scaled(coords):
        return tuple(round(c * SCALE) for c in coords)

    def polygon(self, points, fill, border=INK):
        path = [self.scaled(point) for point in points]
        self.pen.polygon(path, fill=fill)
        if border:
            self.pen.line([*path, path[0]], fill=border, width=round(1.2 * SCALE), joint='curve')

    def line(self, points, color, width=0.7):
        self.pen.line([self.scaled(point) for point in points], fill=color, width=max(1, round(width * SCALE)), joint='curve')

    def oval(self, coords, fill, border=INK):
        self.pen.ellipse(self.scaled(coords), fill=fill, outline=border, width=max(1, round(.9 * SCALE)))

    def shadow(self, left, top, right, bottom):
        layer = Image.new('RGBA', self.image.size)
        ImageDraw.Draw(layer).ellipse(self.scaled((left, top, right, bottom)), fill=(86, 64, 42, 100))
        self.image.alpha_composite(layer.filter(ImageFilter.GaussianBlur(2.8 * SCALE)))

    def grain(self, area, count, color, diagonal=0):
        left, top, right, bottom = area
        for _ in range(count):
            x, y = self.rng.uniform(left, right - 4), self.rng.uniform(top, bottom)
            length = min(right - x, self.rng.uniform(2, 10))
            self.line([(x, y), (x + length * .47, y + .2 + diagonal * length * .47),
                       (x + length, y + diagonal * length)], color, .28)

    def finish(self):
        rgba = self.image.load()
        for y in range(8 * SCALE, 119 * SCALE):
            for x in range(6 * SCALE, 122 * SCALE):
                r, g, b, alpha = rgba[x, y]
                if alpha < 220:
                    continue
                light = round(9 - x / (SIZE * SCALE) * 7 - y / (SIZE * SCALE) * 6)
                value = self.rng.choice((-8, -5, -3, 0, 0, 1, 3, 5, 7)) + light
                rgba[x, y] = tuple(max(0, min(255, color + value)) for color in (r, g, b)) + (alpha,)
        return self.image.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def map_stand(d):
    d.shadow(13, 103, 115, 112)
    for left, top, right, bottom in [(78, 71, 85, 96), (98, 63, 105, 91), (23, 72, 31, 109), (90, 77, 98, 111)]:
        d.polygon([(left, top), (right, top - 4), (right - 1, bottom - 2), (left - 1, bottom)], WOOD)
        d.line([(left + 2, top + 4), (left + 1, bottom - 3)], '#cea477')
    d.polygon([(26, 82), (91, 87), (98, 80), (97, 86), (93, 94), (26, 90)], '#815837')
    d.polygon([(15, 65), (86, 69), (113, 55), (113, 65), (86, 81), (15, 76)], WOOD)
    d.polygon([(15, 65), (43, 48), (113, 55), (86, 69)], LIT_WOOD)
    d.line([(17, 67), (85, 72), (111, 58)], '#e3b377', .9)
    d.grain((21, 70, 82, 75), 20, '#80563b', .07)
    d.polygon([(45, 34), (72, 35), (95, 49), (82, 62), (42, 61), (28, 50)], CREAM)
    d.line([(30, 50), (42, 46), (59, 48), (72, 44), (88, 51)], '#77917d', 2.2)
    d.line([(41, 58), (46, 52), (62, 53), (66, 47), (76, 46)], '#b78367', .8)
    d.line([(54, 39), (62, 57)], '#b89c79')
    for x, y in [(47, 49),(68, 54),(73, 43),(84, 53)]:
        d.oval((x, y, x+2.4, y+2), '#996e50', None)
    d.polygon([(79, 32), (97, 34), (104, 46), (96, 51), (77, 38)], '#6c8768')
    d.oval((93, 35, 104, 47), '#91a17b')
    d.oval((96, 39, 102, 45), '#cbbb8c', '#647452')
    d.line([(81, 35), (96, 44)], '#c1c48e', 1.1)


def postcard_rail(d):
    d.polygon([(14, 33), (19, 29), (109, 32), (113, 79), (106, 88), (12, 86)], '#8f6440')
    d.polygon([(12, 36), (17, 34), (106, 36), (108, 80), (12, 81)], '#b98b5a')
    d.grain((18, 38, 100, 77), 57, '#9e704b')
    for x, y, lean in [(22, 43, -3), (50, 36, 1), (76, 46, 4)]:
        d.polygon([(x, y), (x + 26, y - lean), (x + 28, y + 29), (x + 1, y + 31)], '#ede0bb')
        d.polygon([(x + 4, y + 9), (x + 22, y + 7), (x + 24, y + 22), (x + 4, y + 23)], '#9fb7a0', None)
        d.oval((x + 14, y + 10, x + 18, y + 14), '#e9bb72', None)
        d.polygon([(x + 4, y + 21), (x + 10, y + 14), (x + 15, y + 19), (x + 19, y + 15),
                   (x + 24, y + 22), (x + 5, y + 23)], '#757c64', None)
    d.polygon([(10, 77), (110, 76), (116, 80), (111, 86), (10, 87)], WOOD)
    d.line([(12, 79), (112, 79)], '#d7ad73', 1.5)
    d.grain((16, 82, 105, 85), 24, '#724e37')
    for x in (21, 97):
        d.oval((x, 80, x+4, 84), '#d3ab68', '#866245')
    d.line([(38, 34), (65, 18), (90, 34)], '#9f7952', 1.1)
    d.oval((63, 16, 67, 20), '#926643')


def rain_barrel(d):
    d.shadow(15, 101, 112, 113)
    d.polygon([(23, 30), (27, 28), (32, 29), (32, 105), (25, 108)], '#9d7650')
    d.line([(27, 31), (27, 101)], '#d0a363', 1)
    d.polygon([(25, 35), (54, 17), (62, 20), (64, 27), (33, 44)], LIT_WOOD)
    d.line([(32, 36), (58, 21)], '#e2b681', 1.1)
    for y in range(27, 76, 5):
        d.oval((55, y, 61, y+8), None, '#956a4b')
        d.line([(55.9, y+2), (56, y+4)], '#d1a270', .8)
    d.polygon([(43, 73), (100, 70), (94, 103), (81, 112), (59, 112), (48, 103)], WOOD)
    for i in range(6):
        x=49+i*8
        d.line([(x, 78), (x*.76 + 17, 108)], '#765137', .8)
        d.line([(x+2, 84), ((x+2)*.76 + 18, 108)], '#bd895e', .65)
    for y in (89, 101):
        d.line([(47+(y-89)*.19, y), (58, y+3), (80, y+3), (96-(y-89)*.1, y-2)], '#847d65', 2.4)
        d.line([(48+(y-89)*.19, y-.8), (58, y+2.2), (80, y+2.2), (95, y-2.8)], '#bbb68d', .65)
    d.oval((42, 65, 100, 85), '#b9905c')
    d.oval((49, 68, 94, 82), '#748e85', '#72553e')
    d.oval((55, 73, 68, 77), None, '#a7c3b3')
    d.oval((69, 75, 81, 78), None, '#99b3a3')
    d.oval((36, 107, 55, 111), '#7b875c', None)


def waypoint(d):
    d.shadow(13, 100, 112, 113)
    d.polygon([(56, 36), (62, 34), (65, 97), (58, 101)], WOOD)
    d.polygon([(22, 27), (69, 25), (84, 34), (70, 47), (22, 49), (26, 38)], LIT_WOOD)
    d.line([(26, 29), (68, 27), (79, 34)], '#e3c08a', 1.3)
    d.line([(32, 41), (41, 37), (49, 38), (58, 33), (67, 33)], '#77674c', 1.2)
    for x, y in [(33, 41),(50, 38),(65, 34)]:
        d.oval((x-1.5, y-1.5, x+1.5, y+1.5), '#ddd0a2')
    d.grain((30, 42, 65, 45), 9, '#986f49', -.04)
    d.polygon([(26, 87), (98, 83), (108, 96), (99, 109), (36, 112), (20, 103)], '#b19765')
    d.polygon([(24, 85), (97, 82), (105, 94), (94, 101), (34, 104), (23, 98)], EARTH)
    for x, y, light in [(25,99,'#a49e7e'),(38,104,'#d3b787'),(53,103,'#9f936c'),(70,101,'#ceba86'),
                        (89,100,'#aeaa7d'),(99,93,'#c0ac7d'),(30,89,'#9a9a70')]:
        d.oval((x-5,y-3,x+6,y+3), light, '#827451')
    for x, y, shift in [(42,72,-3),(48,83,2),(55,62,-1),(71,79,4),(80,61,1),(94,72,-3)]:
        d.line([(x+shift,95),(x+shift+2,83),(x,y)], MOSS, 1.4)
        d.polygon([(x+shift,91),(x-8,82),(x-5,80),(x+shift+2,86)], '#8c9a66', '#687651')
        d.polygon([(x+shift+1,86),(x+8,78),(x+9,81),(x+1,89)], '#9ba375', '#687651')
        petal = '#f1d491' if x in (42,55,80) else '#deb4ab'
        for dx, dy in [(-2,-1),(2,-1),(0,-3),(0,1)]:
            d.oval((x+dx-2,y+dy-2,x+dx+2,y+dy+2), petal, '#a78065')
        d.oval((x-1.3,y-1.4,x+1.3,y+1.4), '#b78755', None)


if __name__ == '__main__':
    atlas = Image.new('RGBA', (SIZE * 4, SIZE))
    for cell, painter in enumerate((map_stand, postcard_rail, rain_barrel, waypoint)):
        drawing = Drawing(seed=289 + cell)
        painter(drawing)
        tile = drawing.finish()
        atlas.paste(tile, (cell * SIZE, 0))
        print(tile.getchannel('A').getbbox())
    target = Path(__file__).resolve().parents[1] / 'public/assets/catalog/travel-fixtures.webp'
    atlas.save(target, 'WEBP', quality=94, method=6, exact=True)
