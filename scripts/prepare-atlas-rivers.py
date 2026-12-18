"""Extract the Japanese river lines from Natural Earth 5.1.2 (public domain)."""

import argparse
import json
from pathlib import Path


RIVER_NAMES = {"Ishikari": "石狩川", "Mogami": "最上川", "Tone": "利根川"}


def extract(source):
    features = json.loads(source.read_text())["features"]
    by_name = {feature["properties"].get("name"): feature for feature in features}
    rivers = []
    for english, japanese in RIVER_NAMES.items():
        geometry = by_name[english]["geometry"]
        if geometry["type"] != "MultiLineString":
            raise ValueError(f"Unexpected geometry for {english}: {geometry['type']}")
        segments = [[[round(lon, 4), round(lat, 4)] for lon, lat in line]
                    for line in geometry["coordinates"]]
        rivers.append([japanese, segments])
    return rivers


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="ne_10m_rivers_lake_centerlines.geojson")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    header = "// Natural Earth 5.1.2 · ne_10m_rivers_lake_centerlines · public domain.\n"
    args.output.write_text(header + "export default " + json.dumps(extract(args.source),
                           ensure_ascii=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
