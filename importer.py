#!/usr/bin/env python3
"""Imports Figma pages into Block Mapper without a token, from a saved structure (metadata) and images.

  importer.py prepare LINK METADATA --name "Name"   draft of the cuts and a list of pages to download
  importer.py image ID NODE URL                     downloads and checks the image of one page
  importer.py preview ID                            images with the cuts drawn on them
  importer.py publish ID [--reviewed]               checks everything and adds the project to the app
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

import drafts
import figma
import store
from store import UserError

NODE_TYPES = {"rounded-rectangle": "RECTANGLE", "canvas": "CANVAS"}
COLORS = ("blue", "red")


def metadata_xml(text):
    """The metadata is saved as XML or as a JSON wrapper around it."""
    try:
        data = json.loads(text)
    except ValueError:
        return text
    if isinstance(data, str):
        return data
    parts = data if isinstance(data, list) else data.get("content", [])
    return "".join(part.get("text", "") for part in parts)


def to_node(element, parent_x, parent_y):
    """Metadata positions are relative to the parent, the cutter needs absolute ones."""
    kind = NODE_TYPES.get(element.tag, element.tag.upper())
    x = parent_x + float(element.get("x", 0))
    y = parent_y + float(element.get("y", 0))
    node = {
        "id": element.get("id"),
        "name": element.get("name", ""),
        "type": kind,
        "visible": element.get("hidden") != "true",
        "children": [to_node(child, x, y) for child in element],
    }
    if kind != "CANVAS":
        node["absoluteBoundingBox"] = {
            "x": x,
            "y": y,
            "width": float(element.get("width", 0)),
            "height": float(element.get("height", 0)),
        }
    if kind == "TEXT":
        node["characters"] = element.get("name", "")
    return node


def tree(path):
    """Figma metadata into a tree with absolute sizes."""
    with open(path, encoding="utf-8") as f:
        text = metadata_xml(f.read())
    start = re.search(r"<(canvas|section|frame|component|instance)\b", text)
    if not start:
        raise UserError("the metadata file has no Figma structure.")
    closing = f"</{start[1]}>"
    end = text.rfind(closing)
    try:
        root = ET.fromstring(text[start.start():end + len(closing)])
    except ET.ParseError as e:
        raise UserError(f"the metadata is incomplete ({e}). Get it again, or page by page.")
    return to_node(root, 0, 0)


def prepare(args):
    file_key, node, name = figma.parse_link(args.link)
    project_id = figma.project_id(file_key, node)
    projects = store.load_settings()["projects"]
    if any(figma.same_design(project["figma"], file_key, node) for project in projects):
        raise UserError(f"{project_id} is already in the app.")
    pages = drafts.create(project_id, args.link, args.name or name, tree(args.metadata))
    sections = sum(len(page["sections"]) for page in pages)
    print(f"ID {project_id}, fileKey {file_key}, pages {len(pages)}, sections {sections}")
    for page in pages:
        size = f"{page['w']}x{page['h']}"
        print(f"{page['node']}\t{size}\t{len(page['sections'])} sections\t{page['name']}")


def image(args):
    folder, _, pages = drafts.load(args.id)
    node = args.node.replace("-", ":")
    page = next((page for page in pages if page["node"] == node), None)
    if not page:
        raise UserError("that page is not in the draft.")
    if not args.url.startswith("https://www.figma.com/"):
        raise UserError("the address must be on www.figma.com.")
    dst = drafts.page_png(folder, page)
    tmp = dst + ".tmp"
    curl = subprocess.run(
        ["curl", "-fsSL", "--retry", "2", "--max-time", "180", "-o", tmp, "--", args.url],
        capture_output=True,
        text=True,
    )
    if curl.returncode:
        error = curl.stderr.strip() or "the download failed"
    else:
        error = drafts.check_png(tmp, page)
    if error:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise UserError(f"{page['name']}: {error}")
    os.replace(tmp, dst)
    print(f"{page['name']}: ok")


def preview(args):
    folder, _, pages = drafts.load(args.id)
    out = os.path.join(folder, "preview")
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    for page in pages:
        src = drafts.page_png(folder, page)
        if not os.path.exists(src):
            continue
        ffmpeg = drafts.ffmpeg()
        if not ffmpeg:
            raise UserError("the preview needs ffmpeg.")
        dst = os.path.join(out, page["id"] + ".png")
        boxes = ",".join(
            f"drawbox={s['x']}:{s['y']}:{s['w']}:{s['h']}:color={COLORS[i % 2]}@0.9:t=8"
            for i, s in enumerate(page["sections"])
        )
        filters = f"scale={page['w']}:{page['h']},{boxes},scale=-2:'min(1900,ih)'"
        subprocess.run(
            [ffmpeg, "-nostdin", "-v", "error", "-y", "-i", src, "-vf", filters, dst],
            check=True,
        )
        print(f"\n{page['name']}  {dst}")
        for s in page["sections"]:
            position = f"x{s['x']} y{s['y']} {s['w']}x{s['h']}"
            print(f"  {s['id']}  {position}  group {s.get('grp')}  {s.get('hint', '')}")
    print("\n" + ("\n".join(drafts.problems(folder, pages)) or "Check: no errors"))


def publish(args):
    drafts.publish(args.id, args.reviewed)


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    commands = parser.add_subparsers(required=True)

    command = commands.add_parser("prepare")
    command.add_argument("link")
    command.add_argument("metadata")
    command.add_argument("--name")
    command.set_defaults(run=prepare)

    command = commands.add_parser("image")
    command.add_argument("id")
    command.add_argument("node")
    command.add_argument("url")
    command.set_defaults(run=image)

    command = commands.add_parser("preview")
    command.add_argument("id")
    command.set_defaults(run=preview)

    command = commands.add_parser("publish")
    command.add_argument("id")
    command.add_argument("--reviewed", action="store_true")
    command.set_defaults(run=publish)

    args = parser.parse_args()
    try:
        args.run(args)
    except UserError as e:
        sys.exit("ERROR: " + str(e))


if __name__ == "__main__":
    main()
