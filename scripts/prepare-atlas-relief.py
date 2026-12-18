"""Make a transparent Japanese atlas texture from Natural Earth SR_50M.zip."""

import argparse
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from PIL import Image


# Geographic WGS 84 edges, matching nationalBounds in world-map.js.
WEST, EAST, SOUTH, NORTH = 121.8, 147.2, 23.4, 46.8
SOURCE_NAME = "SR_50M.tif"
SOURCE_SIZE = (10800, 5400)
BASE_GREY = 204


def crop_relief(archive: Path) -> Image.Image:
    with ZipFile(archive) as source:
        original = Image.open(BytesIO(source.read(SOURCE_NAME)))
        if original.mode != "L" or original.size != SOURCE_SIZE:
            raise ValueError("Expected Natural Earth SR_50M in grayscale, 10800 by 5400")
        columns, rows = original.size
        x = lambda longitude: round((longitude + 180) * columns / 360)
        y = lambda latitude: round((90 - latitude) * rows / 180)
        return original.crop((x(WEST), y(NORTH), x(EAST), y(SOUTH)))


def tint_shading(source: Image.Image) -> Image.Image:
    output = Image.new("RGBA", source.size)
    colors = []
    for tone in source.getdata():
        adjustment = tone - BASE_GREY
        if adjustment >= 0:
            colors.append((255, 249, 220, min(114, round(adjustment * 2.2))))
        else:
            colors.append((76, 93, 70, min(135, round(-adjustment * 1.38))))
    output.putdata(colors)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    tint_shading(crop_relief(args.archive)).save(args.output, "WEBP", lossless=True, method=6)
