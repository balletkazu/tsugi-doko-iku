#!/usr/bin/env python3
"""Pack a 4×4 green-screen keepsake sheet into 128px transparent WebP cells."""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


CELL_SIZE = 128
GRID_SIZE = 4


def key_green(source):
    picture = np.asarray(source.convert("RGB")).astype(float)
    strongest_other = np.maximum(picture[..., 0], picture[..., 2])
    excess = picture[..., 1] - strongest_other
    opacity = 1 - np.clip((excess - 26) / 100, 0, 1)
    picture[..., 1] -= np.maximum(excess - 26, 0) * (1 - opacity)
    return Image.fromarray(np.dstack((picture, opacity * 255)).round().astype("uint8"))

def edges(coverage):
    """Find the cleanest seam near each nominal grid boundary."""
    span = len(coverage)
    search_radius = round(span / GRID_SIZE * 0.12)
    cuts = [0]
    for index in range(1, GRID_SIZE):
        center = round(index * span / GRID_SIZE)
        candidates = range(center - search_radius, center + search_radius + 1)
        cuts.append(min(candidates, key=lambda point: (sum(coverage[point - 2:point + 2]), abs(point - center))))
    return [*cuts, span]


def pack(source, target):
    after = Image.new("RGBA", (CELL_SIZE * GRID_SIZE,) * 2)
    guides = []
    before = key_green(Image.open(source))
    silhouettes = np.asarray(before.getchannel("A")) > 174
    heights = edges(silhouettes.sum(axis=1))
    widths = [edges(silhouettes[top:bottom].sum(axis=0)) for top, bottom in zip(heights, heights[1:])]
    for index in range(GRID_SIZE ** 2):
        row, col = divmod(index, GRID_SIZE)
        bounds = (widths[row][col], heights[row], widths[row][col + 1], heights[row + 1])
        cell = before.crop(bounds)
        body = cell.getchannel("A").point(lambda alpha: 255 if alpha > 174 else 0).getbbox()
        if not body:
            raise ValueError(f"No recognizable silhouette in cell {index}.")
        left, top, right, bottom = body
        if min(left, top, cell.width - right, cell.height - bottom) < 2:
            raise ValueError(f"Silhouette touches the boundary of cell {index}: {body}.")
        cell = cell.crop((left - 2, top - 2, right + 2, bottom + 2))
        cell.thumbnail((110, 107), Image.Resampling.LANCZOS)
        x, y = (CELL_SIZE - cell.width) // 2, 119 - cell.height
        after.paste(cell, (col * CELL_SIZE + x, row * CELL_SIZE + y))
        guides.append((x, y, x + cell.width, y + cell.height))
    after.save(target, "WEBP", quality=92, method=6)
    return guides


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    arguments = parser.parse_args()
    print(json.dumps(pack(arguments.source, arguments.target), separators=(",", ":")))
