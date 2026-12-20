#!/usr/bin/env python3
"""Pack a reviewed 4×4 collection contact sheet into 128 px transparent cells."""

from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
from PIL import Image


def transparent(path, key):
    source = Image.open(path).convert("RGBA")
    pixels = np.asarray(source).astype(float)
    if key == "alpha":
        if not (pixels[:, :, 3] == 0).any():
            raise ValueError("The original has no transparency")
        return source
    red, green, blue, alpha = np.moveaxis(pixels, -1, 0)
    if key == "magenta":
        excess = np.minimum(red, blue) - green
        alpha *= np.clip((100 - excess) / 65, 0, 1)
    else:
        excess = green - np.maximum(red, blue)
        alpha *= np.clip((108 - excess) / 65, 0, 1)
    return Image.fromarray(pixels.round().astype("uint8"), "RGBA")


def bounds_for(size, cuts, parts):
    edges = cuts or [round(size * step / parts) for step in range(parts + 1)]
    if len(edges) != parts + 1 or edges[0] != 0 or edges[-1] != size or any(
        a >= b for a, b in zip(edges, edges[1:])
    ):
        raise ValueError(f"Invalid {parts}-cell edges for source size {size}: {edges}")
    return edges


def pack(source, slots, layout, grid):
    sheet = Image.new("RGBA", (512, 512))
    guides = [None] * 16
    y_edges = bounds_for(source.height, layout.get("y"), grid)
    for index in slots:
        row, column = divmod(index, grid)
        x_edges = bounds_for(source.width, layout.get("xByRow", {}).get(str(row), layout.get("x")), grid)
        tile = source.crop((x_edges[column], y_edges[row], x_edges[column + 1], y_edges[row + 1]))
        alpha = tile.getchannel("A")
        box = alpha.point(lambda value: 255 if value >= 100 else 0).getbbox()
        if not box:
            raise ValueError(f"Cell {index + 1} has no painted object")
        left, top, right, bottom = box
        if min(left, top, tile.width - right, tile.height - bottom) < 3:
            raise ValueError(f"Cell {index + 1} touches a cut. Check the contact sheet and layout.")
        tile = tile.crop((left - 2, top - 2, right + 2, bottom + 2))
        tile.thumbnail((113, 110), Image.Resampling.LANCZOS)
        x, y = (128 - tile.width) // 2, 119 - tile.height
        row, column = divmod(index, 4)
        sheet.paste(tile, (column * 128 + x, row * 128 + y))
        guides[index] = [x, y, x + tile.width, y + tile.height]
    return sheet, guides


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("guides", type=Path)
    parser.add_argument("--key", choices=("magenta", "green", "alpha"), required=True)
    parser.add_argument("--source-grid", type=int, choices=(2, 4), default=4)
    parser.add_argument("--layout", type=Path)
    parser.add_argument("--slots", help="Comma-separated zero-based cells to publish (default: all 16)")
    args = parser.parse_args()
    supported = set(range(args.source_grid ** 2))
    selected = set(map(int, args.slots.split(","))) if args.slots is not None else supported
    if not selected or not selected <= supported:
        raise ValueError("The selected cell numbers must be within the source grid")
    layout = json.loads(args.layout.read_text()) if args.layout else {}
    sheet, guides = pack(transparent(args.source, args.key), sorted(selected), layout, args.source_grid)
    sheet.save(args.output, quality=92, method=6)
    args.guides.write_text(json.dumps(guides, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
