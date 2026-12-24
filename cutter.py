"""Builds pages from the Figma tree and slices them into sections."""
import re

# (what to look for in layer names and text, suggested name)
HINTS = [
    (r"testimonial|review|clients have to say", "testimonials"),
    (r"\bfaqs?\b|frequently asked|questions", "faqs"),
    (r"blog|resources|articles|posts|\bnews\b", "posts"),
    (r"our team|meet the|attorneys", "team"),
    (r"locations?|our offices?|directions", "locations"),
    (r"practice areas?|services", "practice-areas"),
    (r"as seen in|featured in|partners?|badges?|awards?", "awards"),
    (r"form\b|first name|your message", "inline-form"),
]
WIDGET_HINTS = {"inline-form": "form", "testimonials": "testimonial"}
PAGE_TYPES = ("FRAME", "COMPONENT", "INSTANCE")
WRAPPER_TYPES = ("CANVAS", "SECTION", "DOCUMENT")


class Band:
    """A horizontal strip of the page with the elements that share its height."""

    def __init__(self, top, bottom, wide, nodes):
        self.top = top
        self.bottom = bottom
        self.wide = wide
        self.nodes = nodes

    @property
    def height(self):
        return self.bottom - self.top


def box(node):
    bounds = node.get("absoluteBoundingBox") or {}
    return (bounds.get("x", 0), bounds.get("y", 0), bounds.get("width", 0), bounds.get("height", 0))


def width(node):
    return box(node)[2]


def height(node):
    return box(node)[3]


def y_top(node):
    return box(node)[1]


def y_bottom(node):
    return box(node)[1] + box(node)[3]


def y_center(node):
    return box(node)[1] + box(node)[3] / 2


def children(node):
    """Visible children that take up space."""
    return [
        child for child in node.get("children", [])
        if child.get("visible", True)
        and child.get("absoluteBoundingBox")
        and child.get("opacity", 1) > 0
    ]


def walk(node):
    yield node
    for child in children(node):
        yield from walk(child)


def find_pages(root):
    """A page is a tall frame; SECTION and CANVAS are only wrappers."""
    if root.get("type") in WRAPPER_TYPES:
        visible = [child for child in root.get("children", []) if child.get("visible", True)]
        return [page for child in visible for page in find_pages(child)]
    _, _, w, h = box(root)
    if re.search(r"style ?guide|design tokens", root.get("name", ""), re.I):
        return []  # not a page of the site
    is_page = root.get("type") in PAGE_TYPES and w >= 320 and h >= 1.4 * w and h >= 1200
    return [root] if is_page else []


def is_footer(node):
    if re.match(r"\s*(site[ -]?)?footer", node.get("name", ""), re.I):
        return True
    return height(node) > 500 and any(
        re.search("©|copyright", n.get("characters", ""), re.I) for n in walk(node)
    )


def is_h2(node):
    name = node.get("name", "")
    if re.match(r"\s*(heading 2|h2)\b", name, re.I):
        return True
    if node.get("type") == "TEXT":
        text = node
    else:
        text = next((n for n in walk(node) if n.get("type") == "TEXT"), {})
    return (
        bool(text)
        and not re.match(r"\s*(heading|h)\s*\d", name, re.I)
        and text.get("style", {}).get("fontSize", 0) >= 36
        and height(node) < 300
    )


def should_join(prev, band):
    overlap = prev.bottom - band.top
    smaller = max(1, min(prev.height, band.height))
    loose = not (prev.wide and band.wide)
    footer = is_footer(band.nodes[0]) and band.top > prev.top + 200
    if not footer and overlap > (0.35 if loose else 0.6) * smaller:
        return True
    if overlap > 40 and loose:
        return True
    return loose and not prev.wide and not band.wide and overlap > -70


def bands(nodes, left, page_w, top, bottom):
    """Joins elements that share height into bands."""
    items = []
    for node in nodes:
        x, y, w, h = box(node)
        y0 = max(y, top)
        y1 = min(y + h, bottom)
        if w < 0.06 * page_w and h > 400:  # a floating tab at the edge is not content
            continue
        if (y1 - y0 >= 1 and w > 0) or (node.get("type") == "TEXT" and y1 > y0):
            centered = abs(x + w / 2 - left - page_w / 2) < 0.06 * page_w
            wide = w >= 0.7 * page_w or (w >= 0.5 * page_w and h >= 300 and centered)
            items.append(Band(y0, y1, wide, [node]))
    items.sort(key=lambda band: (band.top, -band.bottom))

    joined = []
    for band in items:
        if joined and should_join(joined[-1], band):
            prev = joined[-1]
            prev.bottom = max(prev.bottom, band.bottom)
            prev.wide = prev.wide or band.wide
            prev.nodes += band.nodes
        else:
            joined.append(band)
    return joined


def is_painted(band, page_w):
    """The band has its own full-width background, so its start and end are known exactly."""
    for node in band.nodes:
        covers = (
            width(node) >= 0.95 * page_w
            and y_top(node) <= band.top + 1
            and y_bottom(node) >= band.bottom - 1
        )
        if covers and any(
            fill.get("visible", True) and fill.get("opacity", 1) > 0.05
            for fill in node.get("fills") or []
        ):
            return True
    return False


def cut_between(upper, lower, page_w):
    gap = lower.top - upper.bottom
    if 0 < gap < 200:
        # the gap goes to the section without a background, so the cut follows the edge of the color
        if is_painted(lower, page_w):
            return lower.top
        if is_painted(upper, page_w):
            return upper.bottom
    if upper.bottom <= lower.top:
        return (upper.bottom + lower.top) / 2
    # when they overlap, cuts at the end of the upper one
    return upper.bottom - min(20, (upper.bottom - lower.top) * 0.3)


def has_breadcrumbs(band):
    return band.height >= 40 and any(
        re.search(r"breadcrumb", node.get("name", ""), re.I) for node in band.nodes
    )


def join_low_bands(strips):
    """A low band without a full frame (gap, line, heading) belongs to the next one."""
    i = 0
    while i < len(strips):
        if strips[i].height < 90 and len(strips) > 1 and not has_breadcrumbs(strips[i]):
            j = i + 1 if i + 1 < len(strips) else i - 1
            first, second = min(i, j), max(i, j)
            a, b = strips[first], strips[second]
            bottom = max(a.bottom, b.bottom)
            strips[first] = Band(a.top, bottom, a.wide or b.wide, a.nodes + b.nodes)
            del strips[second]
            i = max(0, i - 1)
        else:
            i += 1
    return strips


def split(nodes, left, page_w, top, bottom, depth=0):
    """Returns a list (y0, y1, elements) that covers top..bottom without gaps."""
    strips = join_low_bands(bands(nodes, left, page_w, top, bottom))
    if not strips:
        return [(top, bottom, [])]
    cuts = [top]
    cuts += [cut_between(a, b, page_w) for a, b in zip(strips, strips[1:])]
    cuts.append(bottom)

    parts = []
    for i, band in enumerate(strips):
        y0, y1 = cuts[i], cuts[i + 1]
        frames = [
            node for node in band.nodes
            if height(node) > 0.8 * band.height
            and width(node) >= 0.55 * page_w
            and len(children(node)) > 1
        ]
        if y1 - y0 > 1700 and frames and depth < 4:
            biggest = max(frames, key=lambda node: width(node) * height(node))
            inner = split_long(biggest, page_w, y0, y1, depth)
            if len(inner) > 1:
                parts += inner
                continue
        parts.append((y0, y1, band.nodes))
    return parts


def split_long(node, page_w, y0, y1, depth):
    """A long section: cut only at large gaps or between full frames."""
    items = children(node)
    full = [n for n in items if width(n) >= 0.7 * page_w and height(n) >= 300]
    if len(items) == 1 or len(full) >= 2:
        left = box(node)[0] + width(node) / 2 - page_w / 2
        return split(items, left, page_w, y0, y1, depth + 1)
    if sum(is_h2(n) for n in items) > 1 and len(items) > 8:
        return split_column(items, y0, y1, 400)

    spans = sorted(
        (y_top(n), y_bottom(n)) for n in items
        if width(n) < 1.2 * page_w and height(n) < 0.8 * (y1 - y0)
    )
    gaps = []
    end = None
    for a, b in spans:
        if end is not None and a - end >= 100:
            gaps.append((a + end) / 2)
        end = b if end is None else max(end, b)
    edges = [y0]
    for y in gaps:
        if y - edges[-1] >= 350 and y1 - y >= 350:
            edges.append(y)
    edges.append(y1)
    return [
        (a, b, [n for n in items if y_center(n) >= a and y_center(n) < b])
        for a, b in zip(edges, edges[1:])
    ]


def split_column(nodes, y0, y1, least=260):
    """A text column: a new section starts at an H2 heading and around embedded blocks."""
    items = sorted((n for n in nodes if height(n) > 0), key=y_top)
    column_w = max([width(n) for n in items] + [1])

    def is_block(node):
        if not (width(node) >= 0.8 * column_w and height(node) >= 300):
            return False
        return (
            node.get("type") in ("INSTANCE", "RECTANGLE")
            or not any(n.get("type") == "TEXT" for n in walk(node))
            or len(children(node)) > 3
            or not children(node)
        )

    def is_part(node):
        return (
            width(node) >= 0.9 * column_w
            and height(node) >= 150
            and bool(re.match(r"\s*section\b", node.get("name", ""), re.I))
        )

    edges = [y0]
    end = None
    prev = None
    for node in items:
        y, h = y_top(node), height(node)
        if end is not None and y >= end - 4:
            embedded = is_block(node) or is_part(node)
            after_embedded = prev is not None and (is_block(prev) or is_part(prev))
            starts_section = is_h2(node) or embedded or after_embedded
            enough_above = end - edges[-1] >= (120 if embedded else least)
            if starts_section and enough_above and y1 - y >= 120:
                edges.append((y + end) / 2)
        if end is None or y + h > end:
            end, prev = y + h, node
    edges.append(y1)
    return [(a, b, [n for n in items if a <= y_center(n) < b]) for a, b in zip(edges, edges[1:])]


def find_sidebar(page):
    page_w = width(page)

    def look(node, depth):
        for child in children(node):
            w, h = width(child), height(child)
            if (
                0.12 * page_w < w < 0.4 * page_w
                and h > 900
                and len(children(child)) >= 2
                and re.search(r"sidebar|sticky|aside", child.get("name", ""), re.I)
            ):
                return child
            if depth < 4 and h > 900:
                found = look(child, depth + 1)
                if found:
                    return found
        return None

    return look(page, 0)


def guess_hint(nodes, first, last):
    layers = [n for node in nodes for n in walk(node)]
    names = " | ".join(n.get("name", "") for n in layers)
    text = " | ".join(n.get("characters", "") for n in layers if n.get("type") == "TEXT")
    if last and re.search(r"footer|©|copyright", names + text, re.I):
        return "footer"
    if first:
        return "page-hero"
    if len(nodes) == 1 and re.search(r"breadcrumb", nodes[0].get("name", ""), re.I):
        return "breadcrumbs"
    head = " | ".join(node.get("name", "") for node in nodes) + " | " + text[:160]
    for pattern, name in HINTS:
        if re.search(pattern, head, re.I):
            return name

    has_image = any(
        n.get("type") in ("RECTANGLE", "FRAME")
        and any(fill.get("type") == "IMAGE" for fill in n.get("fills", []) or [])
        and height(n) > 150
        for n in layers
    )
    has_heading = any(
        n.get("type") == "TEXT" and n.get("style", {}).get("fontSize", 0) >= 28 for n in layers
    )
    has_text = any(len(n.get("characters", "")) > 80 for n in layers)
    has_cta = bool(re.search(r"\bbutton\b|\bcta\b|\blink\b", names, re.I))
    parts = []
    if has_image:
        parts.append("image")
    if has_heading and not has_image:
        parts.append("heading")
    if has_text:
        parts.append("content")
    if has_cta:
        parts.append("cta")
    return "-".join(parts)


def column_nodes(area, sidebar, flat, page_w, col_x0, col_x1):
    """The elements of the text column next to the sidebar."""
    if flat and not any(width(n) >= 0.7 * page_w and height(n) > 1000 for n in area):
        narrow = [n for n in area if n is not sidebar and width(n) < 0.75 * page_w]
        wide = [n for n in area if n is not sidebar and width(n) >= 0.75 * page_w]
        return narrow + wide

    side_y = y_top(sidebar)
    found = []

    def collect(node, depth=0):
        for child in children(node):
            if child is sidebar:
                continue
            x, y, w, h = box(child)
            holds_sidebar = any(n is sidebar for n in walk(child))
            if depth < 4 and (holds_sidebar or (h > 1800 and children(child))):
                collect(child, depth + 1)
            elif col_x0 - 60 < x and x + w / 2 < col_x1 and y > side_y - 250:
                found.append(child)

    for node in area:
        if node is not sidebar:
            collect(node)
    return found


def content_rows(page, sidebar, area, flat, y0, y1, band_nodes):
    """Rows (x, y, w, h, elements) for the part of the page that has the sidebar next to it."""
    page_x, _, page_w, _ = box(page)
    side_x, side_y, side_w, _ = box(sidebar)
    if side_x + side_w / 2 < page_x + page_w / 2:
        col_x0, col_x1 = side_x + side_w + 20, page_x + page_w - 40
    else:
        col_x0, col_x1 = page_x + 40, side_x - 20

    rows = []
    column = column_nodes(area, sidebar, flat, page_w, col_x0, col_x1)
    column_top = max(y0, min([y_top(n) for n in column] + [side_y]) - 30)
    if column_top - y0 > 250:
        rows.append((page_x, y0, page_w, column_top - y0, band_nodes))
        y0 = column_top

    # full-width sections below the column
    under = [n for n in column if width(n) >= 0.85 * page_w and height(n) >= 150]
    thin = [n for n in column if n not in under]
    under_top = min([y_top(n) for n in under] + [y1])
    column_ends_above = all(y_bottom(n) <= under_top + 40 for n in thin)
    if under and thin and under_top > side_y + 300 and column_ends_above:
        for a, b, nodes in split(under, page_x, page_w, under_top, y1):
            rows.append((page_x, a, page_w, b - a, nodes))
        column, y1 = thin, under_top

    for a, b, nodes in split_column(column, y0, y1):
        rows.append((col_x0, a, col_x1 - col_x0, b - a, nodes))
    for widget in children(sidebar):
        _, y, _, h = box(widget)
        if h >= 80:
            rows.append((side_x - 10, y - 8, side_w + 20, h + 16, [widget]))
    return rows


def sidebar_rows(page, sidebar):
    page_x, page_y, page_w, page_h = box(page)
    _, side_y, _, side_h = box(sidebar)
    page_bottom = page_y + page_h

    def holds_sidebar(node):
        return any(n is sidebar for n in walk(node))

    nodes = children(page)
    host = [n for n in nodes if holds_sidebar(n)]
    rest = [n for n in nodes if not holds_sidebar(n)]
    flat = host and host[0] is sidebar
    if flat:
        main = [
            n for n in rest
            if width(n) >= 0.7 * page_w
            and height(n) > 1000
            and y_top(n) < side_y + side_h
            and y_bottom(n) > side_y + 300
        ]
        if not main:  # the content lies directly on the page, up to the first wide section
            wide_below = [
                y_top(n) for n in rest if width(n) >= 0.85 * page_w and y_top(n) > side_y + 200
            ]
            stop = min(wide_below + [page_bottom])
            main = [
                n for n in rest
                if width(n) < 0.85 * page_w
                and side_y - 150 <= y_top(n) < stop - 40
                and y_center(n) < stop
            ]
    else:
        main = host
    area = main or host

    area_top = min(y_top(n) for n in area)
    area_bottom = max(y_bottom(n) for n in area)
    area_top = max(area_top, page_y) if side_y - area_top < 400 else side_y - 40
    outer = [n for n in rest if n not in area]
    stub = {
        "type": "FRAME",
        "name": "content",
        "absoluteBoundingBox": {
            "x": page_x, "y": area_top, "width": page_w, "height": area_bottom - area_top,
        },
        "children": [],
    }

    rows = []
    for y0, y1, band_nodes in split(outer + [stub], page_x, page_w, page_y, page_bottom):
        if stub in band_nodes:
            rows += content_rows(page, sidebar, area, flat, y0, y1, band_nodes)
        else:
            rows.append((page_x, y0, page_w, y1 - y0, band_nodes))
    return rows


def cut_page(page):
    page_x, page_y, page_w, page_h = box(page)
    sidebar = find_sidebar(page)
    if sidebar:
        rows = sidebar_rows(page, sidebar)
    else:
        parts = split(children(page), page_x, page_w, page_y, page_y + page_h)
        rows = [(page_x, y0, page_w, y1 - y0, nodes) for y0, y1, nodes in parts]
    rows.sort(key=lambda row: (row[1], row[0]))

    sections = []
    for x, y, w, h, nodes in rows:
        full = w >= 0.99 * page_w
        section = {"x": round(x - page_x), "y": round(y - page_y), "w": round(w), "h": round(h)}
        section["y"] = max(0, section["y"])
        section["h"] = min(section["h"], round(page_h) - section["y"])
        if section["h"] < 40:
            continue
        first = full and section["y"] == 0
        last = full and section["y"] + section["h"] >= round(page_h) - 2
        section["hint"] = guess_hint(nodes, first, last)
        if sidebar and w < 0.4 * page_w and section["hint"]:
            section["hint"] = "widget-" + WIDGET_HINTS.get(section["hint"], section["hint"])
        section["profile"] = profile(nodes)
        sections.append(section)
    return sections


def profile(nodes):
    """Words and layer layout, used to recognize the same section on other pages."""
    words = set()
    shape = {}
    for node in nodes:
        for layer in walk(node):
            if layer.get("type") == "TEXT":
                words |= set(re.findall(r"[^\W\d_]{3,}", layer.get("characters", "").lower()))
                kind = ("t", round(layer.get("style", {}).get("fontSize", 0) / 6))
            else:
                name = re.split(r"→|\d", layer.get("name", ""))[0].strip().lower()
                size = (round(width(layer) / 60), round(height(layer) / 60))
                kind = (layer.get("type"), name) + size
            shape[kind] = shape.get(kind, 0) + 1
    return words, shape


def similarity(a, b):
    """How alike two sections are, from 0 to 1."""
    hints = (a["hint"], b["hint"])
    if a["hint"] == b["hint"] and a["hint"] in ("footer", "page-hero"):
        return 1 if a["hint"] == "footer" or abs(a["h"] - b["h"]) < 40 else 0
    if (
        "page-hero" in hints
        or "footer" in hints
        or abs(a["w"] - b["w"]) > 0.35 * max(a["w"], b["w"])
        or not 0.55 < a["h"] / b["h"] < 1.8
    ):
        return 0
    words_a, shape_a = a["profile"]
    words_b, shape_b = b["profile"]
    words = len(words_a & words_b) / max(1, len(words_a | words_b))
    shared = sum(min(shape_a[kind], shape_b.get(kind, 0)) for kind in shape_a)
    shape = shared / max(1, sum(shape_a.values()) + sum(shape_b.values()) - shared)
    if len(words_a) < 4 or len(words_b) < 4:
        return shape * 0.9 if bool(words_a) == bool(words_b) else 0
    return max(words, 0.5 * words + 0.6 * shape)


def group(pages, limit=0.55):
    """Equal sections get the same group number."""
    sections = [section for page in pages for section in page["sections"]]
    groups = []
    for section in sections:
        # on a tie the later group wins
        best_score, best = max(
            ((max(similarity(section, other) for other in members), i)
             for i, members in enumerate(groups)),
            default=(0, 0),
        )
        if best_score >= limit:
            groups[best].append(section)
        else:
            groups.append([section])
    for i, members in enumerate(groups):
        for section in members:
            section["grp"] = i + 1
    for section in sections:
        section.pop("profile", None)
    return groups


def build(root):
    pages = []
    seen = set()
    for node in find_pages(root):
        x, y, w, h = box(node)
        page_id = re.sub(r"[^A-Za-z0-9]+", "-", node["id"]).strip("-")
        if page_id in seen:
            continue
        seen.add(page_id)
        sections = [
            dict(id=f"{page_id}-{i + 1}", key="", **section)
            for i, section in enumerate(cut_page(node))
        ]
        name = re.sub(r"\s*[–-]\s*updated\b", "", node.get("name", ""), flags=re.I).strip()
        pages.append({
            "id": page_id,
            "node": node["id"],
            "name": name or page_id,
            "w": round(w),
            "h": round(h),
            "x": round(x),
            "y": round(y),
            "sections": sections,
        })
    group(pages)
    pages.sort(key=lambda page: (page["y"] // 4000, page["x"]))
    for i, page in enumerate(pages):  # the app orders pages by x
        page["x"] = i
        del page["y"]
    return pages
