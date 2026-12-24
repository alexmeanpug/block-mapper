#!/usr/bin/env python3
"""Block Mapper - local server. To start: double-click Start.command"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

import figma
import store
from store import UserError

# "localhost": through Apache, http://localhost/block-mapper/
HOSTS = {f"localhost:{store.PORT}", f"127.0.0.1:{store.PORT}", "localhost"}
MAX_BODY = 60_000_000
PICK_PROMPTS = {
    "sr": "Izaberi folder sa eksportovanim blokovima",
    "en": "Choose the folder with exported blocks",
    "ru": "Выберите папку с экспортированными блоками",
    "uk": "Виберіть папку з експортованими блоками",
}


def app_info():
    settings = store.load_settings()
    project = store.find_project(settings)
    projects = [
        {field: p[field] for field in ("id", "name", "figma", "folder")}
        for p in settings["projects"]
    ]
    return {
        "active": project["id"],
        "projects": projects,
        "saveTo": store.shot_dirs(project).get("Blocks", ""),
        "folderOk": not project["folder"] or os.path.isdir(project["folder"]),
        "request": settings.get("request", ""),
        "hasToken": store.has_token(),
        "job": figma.job,
    }


def project_data():
    project = store.find_project()
    folder = store.project_dir(project)
    return {
        "pages": store.read_json(os.path.join(folder, "pages.json")) or [],
        "shots": store.list_shots(project),
        "state": store.read_json(store.state_file(project)),
        "key": store.state_key(project),
        "known": store.is_known(project),
        "id": project["id"],
        "name": project["name"],
        "folder": project["folder"],
        "note": project.get("note", ""),
    }


def pick_folder(lang=""):
    fake = os.environ.get("BM_PICK")
    if fake:
        return fake
    prompt = PICK_PROMPTS.get(lang, PICK_PROMPTS["en"])
    script = f'POSIX path of (choose folder with prompt "{prompt}")'
    result = subprocess.run(
        ["osascript", "-e", "activate", "-e", script], capture_output=True, text=True
    )
    return result.stdout.strip()


def save_token(token):
    if store.has_token():
        os.remove(store.TOKEN_FILE)
    if token:
        os.makedirs(os.path.dirname(store.TOKEN_FILE), mode=0o700, exist_ok=True)
        fd = os.open(store.TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(token)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=store.APP_DIR, **kwargs)

    def log_message(self, *args):
        pass

    def end_headers(self):
        is_image = re.search(r"/(tiles|low)/", urlsplit(self.path).path)
        self.send_header("Cache-Control", "max-age=86400" if is_image else "no-store")
        super().end_headers()

    def reply(self, data, code=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        url_path = unquote(urlsplit(path).path)
        shot = re.fullmatch(r"/shot/(Blocks|Widgets)/([^/\\]+\.png)", url_path, re.I)
        if shot:
            folder = store.shot_dirs(store.find_project()).get(shot[1])
            if not folder:
                return os.path.join(store.APP_DIR, "missing")
            return os.path.join(folder, shot[2])
        image = re.fullmatch(
            r"/img/([a-z0-9-]+)/((?:pages|low|tiles)/[A-Za-z0-9/-]+\.(?:png|jpg))", url_path
        )
        if image:
            if image[1] == "main":
                return os.path.join(store.APP_DIR, image[2])
            return os.path.join(store.DATA, "projects", image[1], image[2])
        return super().translate_path(path)

    def do_GET(self):
        if self.headers.get("Host") not in HOSTS:
            return self.reply({"error": "host"}, 403)
        path = urlsplit(self.path).path
        if path == "/api/settings":
            return self.reply(app_info())
        if path == "/api/data":
            with store.lock:
                return self.reply(project_data())
        super().do_GET()

    def do_POST(self):
        origin = self.headers.get("Origin")
        foreign = origin and urlsplit(origin).netloc not in HOSTS
        if self.headers.get("Host") not in HOSTS or foreign:
            return self.reply({"error": "origin"}, 403)
        length = int(self.headers.get("Content-Length", 0))
        if length > MAX_BODY:
            return self.reply({"error": "The request is too large"}, 413)
        try:
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError
        except ValueError:
            return self.reply({"error": "json"}, 400)

        url = urlsplit(self.path)
        key = parse_qs(url.query).get("k", ["main/state.json"])[0]
        try:
            if url.path == "/api/pick":  # waits for the user, so no lock
                return self.reply({"folder": pick_folder(str(body.get("lang", "")))})
            with store.lock:
                settings = store.load_settings()
                route = self.POST_ROUTES.get(url.path)
                if not route:
                    raise UserError("404")
                return self.reply(route(self, settings, body, key))
        except UserError as e:
            self.reply({"error": str(e)}, 400)
        except FileExistsError as e:
            self.reply({"error": str(e.args[0])}, 409)
        except OSError as e:
            self.reply({"error": f"The file was not saved: {e.strerror}"}, 500)

    def save_state(self, settings, body, key):
        match = re.fullmatch(r"([a-z0-9-]+)/(state(?:-[a-z0-9-]+)?\.json)", key)
        if not match or match[1] not in [p["id"] for p in settings["projects"]]:
            raise UserError("Unknown project, refresh the page.")
        path = os.path.join(store.project_dir(store.find_project(settings, match[1])), match[2])
        rev = (store.read_json(path) or {}).get("rev", 0)
        if body.get("rev", 0) != rev:  # an old window must not overwrite newer work
            raise FileExistsError("The project was changed in another window. Refresh the page.")
        store.write_json(path, {**body, "rev": rev + 1})
        return {"ok": True, "rev": rev + 1}

    def save_shot(self, settings, body, key):
        project = store.find_project(settings)
        if key != store.state_key(project):
            raise UserError("The settings were changed in another window, refresh the page.")
        name = str(body.get("name", ""))
        folder = store.shot_dirs(project).get(body.get("folder"))
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name):
            raise UserError("The name can contain only lowercase letters, numbers and hyphens.")
        if not folder:
            raise UserError("Choose a folder in Settings.")
        png = base64.b64decode(str(body.get("png", "")).split(",")[-1])
        if not png.startswith(b"\x89PNG"):
            raise UserError("Not a PNG")
        try:  # "x" never overwrites an existing file
            with open(os.path.join(folder, name + ".png"), "xb") as f:
                f.write(png)
        except FileExistsError:
            raise FileExistsError(f"{name}.png already exists in the folder.")
        return {"ok": True, "shots": store.list_shots(project)}

    def open_project(self, settings, body, key):
        if body.get("id") not in [p["id"] for p in settings["projects"]]:
            raise UserError("Unknown project.")
        settings["active"] = body["id"]
        store.save_settings(settings)
        return app_info()

    def set_folder(self, settings, body, key):
        project = store.find_project(settings)
        if not project["id"]:
            raise UserError("Load a Figma link first.")
        folder = os.path.expanduser(str(body.get("folder", "")).strip())
        folder = os.path.normpath(folder) if folder else ""
        if folder and not (os.path.isabs(folder) and os.path.isdir(folder)):
            raise UserError("That folder does not exist.")
        old_state = store.state_file(project)
        had_folder = project["folder"]
        project["folder"] = folder
        new_state = store.state_file(project)
        first_folder = folder and not had_folder
        # an added folder continues the work already started
        if first_folder and os.path.exists(old_state) and not os.path.exists(new_state):
            shutil.copyfile(old_state, new_state)
        store.save_settings(settings)
        return app_info()

    def set_token(self, settings, body, key):
        token = str(body.get("token", "")).strip()
        if token and not re.fullmatch(r"[A-Za-z0-9_-]{20,300}", token):
            raise UserError("That does not look like a Figma token.")
        figma.job["error"] = ""
        save_token(token)
        return app_info()

    def load_figma(self, settings, body, key):
        link = str(body.get("url", "")).strip()
        link = link if "://" in link else "https://" + link
        file_key, node, _ = figma.parse_link(link)
        if figma.job["on"]:
            raise UserError("An import is already running.")

        again = bool(body.get("again")) and store.has_token()
        if not again:
            for project in settings["projects"]:
                if figma.same_design(project["figma"], file_key, node):
                    settings["active"] = project["id"]
                    store.save_settings(settings)
                    return {**app_info(), "opened": True}

        if not store.has_token():
            settings["request"] = link.strip()  # waits for a token or importer.py
            store.save_settings(settings)
            return app_info()

        project_id = figma.project_id(file_key, node) + ("-copy" if again else "")
        if any(project["id"] == project_id for project in settings["projects"]):
            raise UserError("This link was already loaded again, choose it in the project list.")
        figma.job.update(on=True, text="Connecting to Figma", error="", done=0, total=0)
        threading.Thread(
            target=figma.run_job, args=(link.strip(), project_id), daemon=True
        ).start()
        return app_info()

    POST_ROUTES = {
        "/api/state": save_state,
        "/api/shot": save_shot,
        "/api/project": open_project,
        "/api/folder": set_folder,
        "/api/token": set_token,
        "/api/figma": load_figma,
    }


def main():
    url = f"http://localhost:{store.PORT}"
    open_browser = "--no-open" not in sys.argv
    try:
        server = ThreadingHTTPServer(("127.0.0.1", store.PORT), Handler)
    except OSError:
        print(f"Port {store.PORT} is in use, Block Mapper is probably already running: {url}")
        if open_browser:
            webbrowser.open(url)
        sys.exit()
    print(f"Block Mapper is running at {url}  (Ctrl+C to stop)")
    if open_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
