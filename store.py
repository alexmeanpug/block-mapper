"""Paths, settings and project files shared by the server and the importer."""
import hashlib
import json
import os
import threading

APP_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("BM_ROOT") or os.path.dirname(APP_DIR)
DATA = os.environ.get("BM_DATA") or os.path.join(APP_DIR, "data")
SETTINGS_FILE = os.path.join(DATA, "settings.json")
# outside the project, so it is not shared with the folder
TOKEN_FILE = os.environ.get("BM_TOKEN_FILE") or os.path.expanduser(
    "~/.config/block-mapper/figma-token"
)
FIGMA_API = os.environ.get("BM_FIGMA") or "https://api.figma.com"
PORT = int(os.environ.get("PORT", 4848))

# before the first design is loaded
EMPTY_PROJECT = {"id": "", "name": "Block Mapper", "figma": "", "folder": ""}

lock = threading.RLock()


class UserError(Exception):
    """A problem the user can fix; the message is shown to them as it is."""


def write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def read_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_settings():
    return read_json(SETTINGS_FILE) or {"active": "", "projects": []}


def save_settings(settings):
    write_json(SETTINGS_FILE, settings)


def has_token():
    return os.path.exists(TOKEN_FILE)


def find_project(settings=None, project_id=None):
    """The project with the given id, the active one by default."""
    settings = settings or load_settings()
    wanted = project_id or settings["active"]
    for project in settings["projects"]:
        if project["id"] == wanted:
            return project
    if settings["projects"]:
        return settings["projects"][0]
    return dict(EMPTY_PROJECT)


def project_dir(project):
    if project["id"] == "main":
        return DATA
    return os.path.join(DATA, "projects", project["id"])


def is_known(project):
    """The main project with its own folder: section names are already linked."""
    return project["id"] == "main" and project["folder"] == ROOT


def state_name(project):
    """Each folder has its own progress, so changing the folder deletes nothing."""
    if is_known(project):
        return "state.json"
    if not project["folder"]:
        return "state-no-folder.json"
    return "state-" + hashlib.sha1(project["folder"].encode()).hexdigest()[:10] + ".json"


def state_file(project):
    return os.path.join(project_dir(project), state_name(project))


def state_key(project):
    return project["id"] + "/" + state_name(project)


def shot_dirs(project):
    """The Blocks and Widgets subfolders if they exist, otherwise the chosen folder itself."""
    folder = project["folder"]
    if not folder:
        return {}
    blocks = os.path.join(folder, "Blocks")
    widgets = os.path.join(folder, "Widgets")
    found = {"Blocks": blocks if os.path.isdir(blocks) else folder}
    if os.path.isdir(widgets):
        found["Widgets"] = widgets
    return found


def list_shots(project):
    shots = []
    for name, folder in shot_dirs(project).items():
        if not os.path.isdir(folder):
            continue
        for file in sorted(os.listdir(folder)):
            if file.lower().endswith(".png") and not file.startswith("."):
                modified = int(os.path.getmtime(os.path.join(folder, file)))
                shots.append({"key": file[:-4], "folder": name, "v": modified})
    return shots
