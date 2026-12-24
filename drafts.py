"""Drafts: imported pages that are checked and then published as a project."""
import os
import shutil
import struct
import subprocess
from concurrent.futures import ThreadPoolExecutor

import cutter
import store
from store import UserError

DRAFTS = os.path.join(store.DATA, "drafts")
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
TILE_HEIGHT = 1500
FFMPEG_PATHS = ("/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg")


def draft_dir(project_id):
    return os.path.join(DRAFTS, project_id)


def page_png(folder, page):
    return os.path.join(folder, "pages", page["id"] + ".png")


def create(project_id, link, name, root):
    """Cuts the Figma tree into pages and saves them as a draft."""
    pages = cutter.build(root)
    if not pages:
        raise UserError(
            "No pages found. The link should lead to the Figma page with all the designs."
        )
    folder = draft_dir(project_id)
    os.makedirs(os.path.join(folder, "pages"), exist_ok=True)
    store.write_json(os.path.join(folder, "pages.json"), pages)
    info = {"id": project_id, "name": name, "figma": link}
    store.write_json(os.path.join(folder, "info.json"), info)
    return pages


def load(project_id):
    folder = draft_dir(project_id)
    info = store.read_json(os.path.join(folder, "info.json"))
    if not info:
        raise UserError("there is no such draft, run prepare first.")
    return folder, info, store.read_json(os.path.join(folder, "pages.json"))


def png_size(path):
    with open(path, "rb") as f:
        header = f.read(24)
    if header[:8] != PNG_SIGNATURE:
        return 0, 1
    return struct.unpack(">II", header[16:24])


def check_png(path, page):
    """Returns what is wrong with the image of the page, or None when it is fine."""
    if not os.path.exists(path):
        return "no image"
    w, h = png_size(path)
    if not w:
        return "the downloaded file is not a PNG"
    if abs(w / h - page["w"] / page["h"]) > 0.01 * page["w"] / page["h"]:
        return f"image {w}x{h} does not match page {page['w']}x{page['h']}"
    if w < 0.95 * page["w"]:
        return f"the image is scaled down ({w} instead of {page['w']} px)"
    return None


def section_problems(page):
    name = page["name"]
    sections = page["sections"]
    found = []
    for s in sections:
        too_small = s["h"] < 40 or s["w"] < 40
        outside = (
            s["x"] < 0
            or s["y"] < 0
            or s["x"] + s["w"] > page["w"] + 1
            or s["y"] + s["h"] > page["h"] + 1
        )
        if too_small or outside:
            found.append(f"{name}: section {s['id']} is outside the page or too small")

    full = sorted((s for s in sections if s["w"] >= 0.99 * page["w"]), key=lambda s: s["y"])
    for a, b in zip(full, full[1:]):
        if a["y"] + a["h"] > b["y"] + 2:
            found.append(f"{name}: {a['id']} and {b['id']} overlap")

    end = 0
    for y, h in sorted((s["y"], s["h"]) for s in sections) + [(page["h"], 0)]:
        if y - end > 30:
            found.append(f"{name}: {end} to {y} px is not in any section")
        end = max(end, y + h)
    return found


def problems(folder, pages):
    """Everything that stops the draft from being published."""
    found = []
    ids = [section["id"] for page in pages for section in page["sections"]]
    if len(ids) != len(set(ids)):
        found.append("a section ID is repeated")
    for page in pages:
        error = check_png(page_png(folder, page), page)
        if error:
            found.append(f"{page['name']}: {error}")
        found += section_problems(page)
    return found


def ffmpeg():
    return shutil.which("ffmpeg") or next((p for p in FFMPEG_PATHS if os.path.exists(p)), None)


def make_images(page, folder):
    """A small image and sharp tiles. Without ffmpeg the app uses the whole PNG."""
    src = page_png(folder, page)
    low = os.path.join(folder, "low", page["id"] + ".jpg")
    tiles = os.path.join(folder, "tiles", page["id"])
    subprocess.run(
        ["sips", "-s", "format", "jpeg", "-s", "formatOptions", "80",
         "--resampleWidth", "480", src, "--out", low],
        check=True,
        capture_output=True,
    )
    ffmpeg_bin = ffmpeg()
    if not ffmpeg_bin:
        return
    os.makedirs(tiles, exist_ok=True)
    for i, y in enumerate(range(0, page["h"], TILE_HEIGHT)):
        h = min(TILE_HEIGHT, page["h"] - y)
        crop = f"format=rgb24,scale={page['w']}:{page['h']},crop=iw:{h}:0:{y},format=yuvj444p"
        subprocess.run(
            [ffmpeg_bin, "-nostdin", "-v", "error", "-y", "-i", src,
             "-vf", crop, "-q:v", "2", os.path.join(tiles, f"{i}.jpg")],
            capture_output=True,
        )


def publish(project_id, reviewed=False):
    """Checks the draft, moves it into the projects and makes it the active one."""
    folder, info, pages = load(project_id)
    found = problems(folder, pages)
    if found:
        raise UserError("Not published:\n" + "\n".join(found))
    dst = os.path.join(store.DATA, "projects", project_id)
    if os.path.exists(dst):
        raise UserError("The project already exists.")

    for name in ("low", "tiles"):
        os.makedirs(os.path.join(folder, name), exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda page: make_images(page, folder), pages))
    if reviewed:
        for page in pages:
            page["checked"] = True
    store.write_json(os.path.join(folder, "pages.json"), pages)

    shutil.rmtree(os.path.join(folder, "preview"), ignore_errors=True)
    for name in ("info.json", "tree.json"):
        if os.path.exists(os.path.join(folder, name)):
            os.remove(os.path.join(folder, name))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    os.rename(folder, dst)

    settings = store.load_settings()
    settings["projects"].append({
        "id": project_id,
        "name": info["name"],
        "figma": info["figma"],
        "folder": "",
        "note": info.get("note", ""),
    })
    settings["active"] = project_id
    settings.pop("request", None)
    store.save_settings(settings)
    sections = sum(len(page["sections"]) for page in pages)
    print(f"Published: {info['name']}, pages {len(pages)}, sections {sections}")
