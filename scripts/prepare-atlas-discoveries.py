#!/usr/bin/env python3
"""Compile Wikidata CC0 snapshots into a compact, balanced atlas catalogue."""
import argparse
from collections import defaultdict, deque
import json
from pathlib import Path
import re
import unicodedata


SOURCES = {
    "waterfalls": "water", "ravines": "water", "lakes": "water",
    "garden": "parks", "villages-nature": "parks", "island": "parks",
    "arts": "museums", "museums": "museums", "springs": "springs",
    "heritage": "culture", "temples": "temples", "shrines": "temples",
    "temple-hierarchy": "temples",
}
# The broad supplementary nature query overlaps pre-classified waterfalls.
# Unclassified rows are skipped below, so the category is always sourced.
POINT = re.compile(r"Point\(([-\d.]+) ([-\d.]+)\)")
QID = re.compile(r"Q[1-9]\d*")


def value(row, field):
    return row.get(field, {}).get("value", "")


def qid(row, field):
    key = value(row, field).rsplit("/", 1)[-1]
    return key if QID.fullmatch(key) else ""


def normalized(name):
    return unicodedata.normalize("NFKC", name).strip()


def compile_catalog(snapshots, existing, target):
    prefectures = {qid(row, "pref"): value(row, "code") for row in snapshots["prefectures"]}
    parents, names = defaultdict(set), {}
    for row in snapshots["hierarchy"] + snapshots["localities"]:
        key, parent = qid(row, "admin"), qid(row, "higher")
        if key and parent:
            names[key] = value(row, "name")
            parents[key].add(parent)

    def path(start, seen=frozenset(), locality=""):
        if start in prefectures:
            return {(prefectures[start], locality)} if locality else set()
        if start in seen or len(seen) > 8:
            return set()
        name = names.get(start, "")
        # Designated-city wards resolve to the city, while Tokyo's special
        # wards are maintained as municipalities.
        tokyo_ward = name.endswith("区") and any(prefectures.get(key) == "JP-13" for key in parents[start])
        if not locality and (name.endswith(("市", "町", "村")) or tokyo_ward):
            locality = start
        result = set()
        for higher in parents[start]:
            result.update(path(higher, seen | {start}, locality))
        return result

    paths = {key: path(key) for key in list(names)}
    candidates = defaultdict(list)
    held = {normalized(name) for name in existing}
    # Prefer meaningful non-religious categories when the subject is in several lists.
    for source, kind in SOURCES.items():
        if source == "villages-nature":
            continue
        for row in snapshots[source]:
            key, admin, name = qid(row, "spot"), qid(row, "admin"), normalized(value(row, "name"))
            locality = paths.get(admin, set())
            point = POINT.fullmatch(value(row, "geo"))
            if not key or not point or len(locality) != 1 or not name or name in held:
                continue
            lon, lat = map(float, point.groups())
            if not (20 < lat < 46 and 122 < lon < 154):
                continue
            pref, town = next(iter(locality))
            candidates[key].append((key, name, kind, round(lat, 5), round(lon, 5), town, pref))

    queues, municipalities, seen = defaultdict(deque), {}, set()
    for options in candidates.values():
        row = options[0]
        key, name, kind, lat, lon, town, pref = row
        if len({(item[5], item[6]) for item in options}) != 1:
            continue
        # When identical names occur in different towns, keep both locations.
        name_in_town = (town, name)
        if name_in_town in seen:
            continue
        seen.add(name_in_town)
        municipalities[town] = (pref, names[town])
        queues[town].append(row)
    selected = []
    keys = sorted(queues, key=lambda key: (municipalities[key][0], names[key], key))
    while len(selected) < target:
        before = len(selected)
        for town in keys:
            if queues[town]:
                selected.append(queues[town].popleft())
            if len(selected) == target:
                break
        if before == len(selected):
            break
    town_ids = {row[5] for row in selected}
    return ({key: municipalities[key] for key in sorted(town_ids)}, [row[:6] for row in selected])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot_dir", type=Path)
    parser.add_argument("existing_names", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--target", type=int, default=2757)
    args = parser.parse_args()
    keys = {"prefectures", "hierarchy", "localities", *SOURCES}
    snapshots = {key: json.loads((args.snapshot_dir / f"tsugi-atlas-wikidata-{key}.json").read_text())
                 for key in keys}
    places, rows = compile_catalog(snapshots, json.loads(args.existing_names.read_text()), args.target)
    dumps = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    args.output.write_text("// Wikidata CC0 snapshots, 2026-12-11. See docs/atlas-wikidata.md.\n"
                           + "export const localities=" + dumps(places) + ";\n"
                           + "export const atlasRows=[\n" + ",\n".join(map(dumps, rows)) + "\n];\n")
    print(f"{len(rows)} discoveries across {len(places)} municipalities, {len(set(v[0] for v in places.values()))} prefectures")


if __name__ == "__main__":
    main()
