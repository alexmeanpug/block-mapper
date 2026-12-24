"""Figma links, the Figma API and the import job that the server runs in the background."""
import json
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from urllib.parse import parse_qs, quote, unquote, urlsplit

import drafts
import store
from store import UserError

TREE_MAX_AGE = 86400
IMAGES_PER_REQUEST = 8
MAX_PAUSE = 90
TOO_MANY_IMAGES = (400, 500, 502, 503, 504)
API_ERRORS = {
    401: "The token is invalid or expired. Delete it and paste a new one.",
    403: "Figma rejected the token. Check that it has not expired and has the"
         " file_content:read permission.",
    404: "Figma cannot find the file. Check the link and whether the token’s account has access.",
}

job = {"on": False, "text": "", "error": "", "done": 0, "total": 0}


class ApiError(UserError):
    def __init__(self, message, code):
        super().__init__(message)
        self.code = code


def parse_link(link):
    """Returns (file key, node id, file name) of a Figma link."""
    link = link.strip()
    url = urlsplit(link if "://" in link else "https://" + link)  # a link pasted without https://
    match = re.match(
        r"/(?:design|file|proto)/([A-Za-z0-9]+)(?:/branch/([A-Za-z0-9]+))?(?:/([^/]*))?", url.path
    )
    if url.scheme != "https" or url.netloc not in ("www.figma.com", "figma.com") or not match:
        raise UserError("This is not a link to a Figma design file.")
    node = parse_qs(url.query).get("node-id", [""])[0].replace("-", ":")
    if node and not re.fullmatch(r"I?\d+:\d+(;\d+:\d+)*", node):
        node = ""
    name = re.sub(r"[-\s]+", " ", unquote(match[3] or "")).strip()
    return match[2] or match[1], node, name or "Figma"


def same_design(link, file_key, node):
    return parse_link(link)[:2] == (file_key, node)


def project_id(file_key, node):
    return re.sub(r"[^a-z0-9]+", "-", f"{file_key}-{node}".lower()).strip("-")


def api_error(code, wait):
    if code == 429:
        hours = max(1, round(wait / 3600))
        message = (
            f"The Figma request limit is used up. Try again in about {hours} h."
            " What was downloaded so far is saved."
        )
    else:
        message = API_ERRORS.get(code, f"Figma error {code}.")
    return ApiError(message, code)


def api(path):
    with open(store.TOKEN_FILE, encoding="utf-8") as f:
        token = f.read().strip()
    for attempt in range(3):
        try:
            request = urllib.request.Request(
                store.FIGMA_API + path, headers={"X-Figma-Token": token}
            )
            with urllib.request.urlopen(request, timeout=240) as response:
                return json.load(response)
        except urllib.error.HTTPError as e:
            try:
                wait = int(e.headers.get("Retry-After") or 20)
            except ValueError:
                wait = 20
            if e.code == 429 and wait <= MAX_PAUSE and attempt < 2:
                job["text"] = f"Figma asked for a pause, continuing in {wait} s"
                time.sleep(wait)
                continue
            raise api_error(e.code, wait)
        except (OSError, ValueError):
            raise UserError(
                "The connection to Figma was lost. Click Load again,"
                " what was downloaded so far is saved."
            )


def image_urls(file_key, pages):
    """Several images in one request; if it is too much for Figma, splits it in half."""
    ids = quote(",".join(page["node"] for page in pages))
    try:
        result = api(f"/v1/images/{file_key}?ids={ids}&format=png&scale=1&use_absolute_bounds=true")
        return result.get("images") or {}
    except ApiError as e:
        if e.code in TOO_MANY_IMAGES and len(pages) > 1:
            half = len(pages) // 2
            return {**image_urls(file_key, pages[:half]), **image_urls(file_key, pages[half:])}
        raise


def contains(tree, node_id):
    return tree.get("id") == node_id or any(
        contains(child, node_id) for child in tree.get("children", [])
    )


def fetch_node(file_key, node_id):
    result = api(f"/v1/files/{file_key}/nodes?ids={quote(node_id)}")
    return result, ((result.get("nodes") or {}).get(node_id) or {}).get("document")


def fetch_tree(file_key, node, fallback_name):
    """Downloads the Figma page the link points to."""
    if node:
        result, root = fetch_node(file_key, node)
        # a link to one frame: take the whole Figma page it is on
        if root and root.get("type") not in ("CANVAS", "SECTION"):
            document = api(f"/v1/files/{file_key}?ids={quote(node)}").get("document") or {}
            canvases = document.get("children", [])
            canvas = next((c["id"] for c in canvases if contains(c, node)), None)
            if canvas:
                result, page = fetch_node(file_key, canvas)
                root = page or root
    else:
        result = api(f"/v1/files/{file_key}")
        root = ((result.get("document") or {}).get("children") or [None])[0]
    if not root:
        raise UserError("That part of the Figma file does not exist. Copy the link again.")
    return {"name": result.get("name") or fallback_name, "root": root}


def cached_tree(folder, file_key, node, fallback_name):
    """The tree is kept for a day, so an interrupted import continues without asking Figma again."""
    path = os.path.join(folder, "tree.json")
    fresh = os.path.exists(path) and time.time() - os.path.getmtime(path) < TREE_MAX_AGE
    tree = store.read_json(path) if fresh else None
    if not tree:
        job["text"] = "Reading the Figma file"
        tree = fetch_tree(file_key, node, fallback_name)
        shutil.rmtree(folder, ignore_errors=True)
        store.write_json(path, tree)
    return tree


def download_images(file_key, folder, pages):
    for start in range(0, len(pages), IMAGES_PER_REQUEST):
        job["text"] = "Figma is preparing the images"
        batch = pages[start:start + IMAGES_PER_REQUEST]
        urls = image_urls(file_key, batch)
        for page in batch:
            job["text"] = f"Downloading: {page['name']}"
            url = urls.get(page["node"]) or ""
            if url.startswith("https://") or url.startswith(store.FIGMA_API):
                subprocess.run(
                    ["curl", "-fsSL", "--retry", "2", "--max-time", "240",
                     "-o", drafts.page_png(folder, page), "--", url],
                    capture_output=True,
                )
            job["done"] += 1


def load_figma(link, project_id):
    file_key, node, name = parse_link(link)
    folder = drafts.draft_dir(project_id)
    tree = cached_tree(folder, file_key, node, name)
    if project_id.endswith("-copy"):
        name = tree["name"] + " (copy)"
    else:
        name = tree["name"]
    pages = drafts.create(project_id, link, name, tree["root"])

    def image_error(page):
        return drafts.check_png(drafts.page_png(folder, page), page)

    missing = [page for page in pages if image_error(page)]
    job.update(total=len(pages), done=len(pages) - len(missing))
    download_images(file_key, folder, missing)

    skipped = [(page["name"], image_error(page)) for page in pages if image_error(page)]
    pages = [page for page in pages if not image_error(page)]
    if not pages:
        raise UserError("Figma did not return any valid page image.")
    store.write_json(os.path.join(folder, "pages.json"), pages)
    note = ""
    if skipped:
        note = "Skipped: " + "; ".join(f"{page_name} ({error})" for page_name, error in skipped)
    info_file = os.path.join(folder, "info.json")
    store.write_json(info_file, {**store.read_json(info_file), "note": note})

    job["text"] = "Preparing the view"
    with store.lock:
        drafts.publish(project_id)


def run_job(link, project_id):
    try:
        load_figma(link, project_id)
    except UserError as e:
        job["error"] = str(e)
    except Exception as e:
        job["error"] = f"The import failed ({type(e).__name__})."
    job["on"] = False
