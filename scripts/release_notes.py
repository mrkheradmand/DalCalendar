"""Print combined changelog notes for a release using paginated GitHub releases on stdin."""

import json
import re
import sys
from pathlib import Path


VERSION = r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)"
HEADING = re.compile(rf"^## ({VERSION}) \(build [1-9][0-9]*\) — .+$", re.MULTILINE)
SUBSECTION = re.compile(r"^### (Added|Modified|Removed)\s*$", re.MULTILINE)
SECTIONS = ("Added", "Modified", "Removed")
PLACEHOLDERS = {
    "no additions.",
    "no modifications.",
    "no changes.",
    "no removals.",
    "none.",
}


def version_number(match):
    return tuple(map(int, match[1].split(".")))


def parse_bullets(body):
    items = []
    for raw_line in body.splitlines():
        line = raw_line.rstrip()
        if not line.strip():
            continue
        if line.lstrip().startswith("- ") and not raw_line.startswith(" "):
            text = line[2:].strip()
            if text.lower() in PLACEHOLDERS:
                continue
            items.append(line)
        elif items:
            items[-1] += "\n" + line
    return items


def collect_sections(entry):
    buckets = {name: [] for name in SECTIONS}
    headers = list(SUBSECTION.finditer(entry))
    for index, header in enumerate(headers):
        name = header[1]
        end = headers[index + 1].start() if index + 1 < len(headers) else len(entry)
        buckets[name].extend(parse_bullets(entry[header.end():end]))
    return buckets


def release_notes(tag, changelog, release_pages, tag_prefix="v"):
    tag_pattern = re.compile(rf"{re.escape(tag_prefix)}({VERSION})")
    current_tag = tag_pattern.fullmatch(tag)
    if not current_tag:
        raise ValueError(f"Expected a {tag_prefix}X.Y.Z release tag, got {tag!r}.")
    current = version_number(current_tag)

    earlier_releases = []
    for page in release_pages:
        for release in page:
            if release["draft"] or release["prerelease"] or not release["published_at"]:
                continue
            match = tag_pattern.fullmatch(release["tag_name"])
            if match and (version := version_number(match)) < current:
                earlier_releases.append(version)
    previous = max(earlier_releases, default=None)

    headings = list(HEADING.finditer(changelog))
    if not headings or version_number(headings[0]) != current:
        raise ValueError(f"The latest changelog entry must match {tag}.")

    combined = {name: [] for name in SECTIONS}
    seen = {name: set() for name in SECTIONS}
    for index, heading in enumerate(headings):
        version = version_number(heading)
        if version <= current and (previous is None or version > previous):
            end = headings[index + 1].start() if index + 1 < len(headings) else len(changelog)
            sections = collect_sections(changelog[heading.end():end])
            for name in SECTIONS:
                for item in sections[name]:
                    if item not in seen[name]:
                        seen[name].add(item)
                        combined[name].append(item)

    heading_line = (
        f"## Changes since {tag_prefix}{'.'.join(map(str, previous))}:"
        if previous is not None
        else "## Changes since last release:"
    )
    parts = [heading_line]
    for name in SECTIONS:
        if combined[name]:
            parts.append(f"### {name}\n\n" + "\n".join(combined[name]))
    return "\n\n".join(parts)


if __name__ == "__main__":
    try:
        tag_prefix = sys.argv[3] if len(sys.argv) > 3 else "v"
        print(release_notes(sys.argv[1], Path(sys.argv[2]).read_text(encoding="utf-8"), json.load(sys.stdin), tag_prefix))
    except ValueError as error:
        sys.exit(str(error))
