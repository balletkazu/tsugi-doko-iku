#!/usr/bin/env python3
"""Pack reviewed regional illustrations and export a preview-ready edition module."""

from argparse import ArgumentParser
from collections import Counter
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re
import runpy
from urllib.parse import urlparse

from PIL import Image, ImageDraw


transparent = runpy.run_path(str(Path(__file__).with_name('pack-collection-sheet.py')))['transparent']
cell_size = 128
sheet_capacity = 16
stages = ('planned', 'illustrated', 'reviewed')
stable_id = re.compile(r'[a-z][a-z0-9]*(?:-[a-z0-9]+)*')
required_text = ('name', 'subject', 'place', 'cityId', 'pref', 'topic', 'fact', 'story', 'sourceName', 'source', 'verified')
topics = {'craft', 'tradition', 'nature', 'community', 'food'}


def artwork(row, images, directory):
    source = row['artwork']
    key = (directory / source['file'], source.get('key', 'alpha'))
    if key not in images:
        images[key] = transparent(*key)
    raster = images[key]
    if 'box' in source:
        left, top, right, bottom = source['box']
        if not (0 <= left < right <= raster.width and 0 <= top < bottom <= raster.height):
            raise ValueError(f"{row['id']}: crop outside the original")
        raster = raster.crop((left, top, right, bottom))
    alpha = raster.getchannel('A').point(lambda value: 255 if value >= 100 else 0)
    limits = alpha.getbbox()
    if not limits or min(raster.width - limits[2], raster.height - limits[3], limits[0], limits[1]) < 3:
        raise ValueError(f"{row['id']}: the silhouette is empty or touches its cut")
    left, top, right, bottom = limits
    frame = raster.crop((left - 2, top - 2, right + 2, bottom + 2))
    frame.thumbnail((113, 110), Image.Resampling.LANCZOS)
    return frame


def validate_reviewed(row):
    item = row['item']
    if any(not isinstance(item.get(key), str) or not item[key].strip() for key in required_text):
        raise ValueError(f"{row['id']}: a reviewed item needs complete editorial fields")
    source = urlparse(item['source'])
    if source.scheme != 'https' or not source.hostname or source.username or source.password:
        raise ValueError(f"{row['id']}: add the HTTPS page checked by the editor")
    date.fromisoformat(item['verified'])
    if item['topic'] not in topics or any(not isinstance(item.get(key), list) or not any(item[key])
                                         for key in ('aliases', 'themes')):
        raise ValueError(f"{row['id']}: add a topic, matching phrases, and activities")


def render_sheet(frames):
    sheet = Image.new('RGBA', (cell_size * 4, cell_size * ((len(frames) + 3) // 4)))
    guides = []
    for index, frame in enumerate(frames):
        x, y = (cell_size - frame.width) // 2, 119 - frame.height
        sheet.paste(frame, (index % 4 * cell_size + x, index // 4 * cell_size + y))
        guides.append([x, y, x + frame.width, y + frame.height])
    return sheet, guides


def write_review(directory, entries, frames):
    font_color = '#4a4434'
    for start in range(0, len(entries), sheet_capacity):
        excerpt = entries[start:start + sheet_capacity]
        panel = Image.new('RGB', (576, 4 * 144), '#fbf0d6')
        labels = ImageDraw.Draw(panel)
        for index, row in enumerate(excerpt):
            frame = frames[row['id']]
            x, y = index % 4 * 144, index // 4 * 144
            panel.paste(frame, (x + (144 - frame.width) // 2, y + 116 - frame.height), frame)
            labels.text((x + 7, y + 120), str(start + index + 1), fill=font_color)
        panel.save(directory / f'review-{start // sheet_capacity + 1:02}.jpg', quality=89, optimize=True)


def assemble(manifest, output):
    volume = json.loads(manifest.read_text(encoding='utf-8'))
    slug, entries = volume['slug'], volume['entries']
    if not stable_id.fullmatch(slug) or not entries:
        raise ValueError('Provide a stable volume slug and a non-empty production list')
    seen, signatures, images, frames = set(), {}, {}, {}
    for row in entries:
        identifier, stage = row['id'], row['stage']
        if not stable_id.fullmatch(identifier) or identifier in seen or stage not in stages:
            raise ValueError(f'Invalid ID or stage: {identifier}/{stage}')
        seen.add(identifier)
        if stage == 'planned':
            continue
        frame = artwork(row, images, manifest.parent)
        signature = sha256(frame.tobytes()).hexdigest()
        if signature in signatures:
            raise ValueError(f"{identifier}: duplicated illustration from {signatures[signature]}")
        signatures[signature] = identifier
        frames[identifier] = frame
        if stage == 'reviewed':
            validate_reviewed(row)

    output.mkdir(parents=True, exist_ok=False)
    catalog = output / 'catalog'
    catalog.mkdir()
    records, art, review_rows = {}, {}, []
    reviewed = [row for row in entries if row['stage'] == 'reviewed']
    for start in range(0, len(reviewed), sheet_capacity):
        rows = reviewed[start:start + sheet_capacity]
        name = f'{slug}-{start // sheet_capacity + 1:02}'
        sheet, art[name] = render_sheet([frames[row['id']] for row in rows])
        sheet.save(catalog / f'{name}.webp', quality=92, method=4)
        for index, row in enumerate(rows):
            records[row['id']] = {**row['item'], 'sheet': name, 'art': index}
    for row in entries:
        item = row.get('item', {})
        review_rows.append({key: value for key, value in {'id': row['id'], 'stage': row['stage'],
            'name': item.get('name'), 'source': item.get('source')}.items() if value is not None})
    contents = {'names': volume.get('names', {}), 'towns': volume.get('towns', {}), 'items': records, 'art': art}
    (output / f'{slug}.js').write_text('export const volume = '+json.dumps(contents, ensure_ascii=False, separators=(',', ':'))+';\n', encoding='utf-8')
    (output / 'ledger.json').write_text(json.dumps(review_rows, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    review = output / 'review'
    review.mkdir()
    write_review(review, [row for row in entries if row['id'] in frames], frames)
    state = Counter(row['stage'] for row in entries)
    return {**{stage: state[stage] for stage in stages}, 'sheets': len(art)}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path, help='A new staging directory outside the active registry')
    args = parser.parse_args()
    print(json.dumps(assemble(args.manifest, args.output), ensure_ascii=False))


if __name__ == '__main__':
    main()
