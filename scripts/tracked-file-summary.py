#!/usr/bin/env python3
"""Print extension counts for the Git index without reading file contents."""

from collections import Counter
from pathlib import Path
import os
import subprocess
import sys


def main():
    try:
        result = subprocess.run(
            ["git", "ls-files", "--cached", "-z"],
            cwd=Path(__file__).resolve().parent.parent,
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
    except FileNotFoundError:
        print("Git is required to inspect tracked files.", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(os.fsdecode(error.stderr).strip(), file=sys.stderr)
        return 1

    # NUL separators preserve filenames containing spaces or newlines.
    # Conflicted index entries may list the same path more than once.
    paths = {os.fsdecode(path) for path in result.stdout.split(b"\0") if path}
    counts = Counter(Path(path).suffix.lower() or "[no extension]" for path in paths)
    print(f"Tracked files: {len(paths)}")
    for extension, count in sorted(counts.items(), key=lambda item: (-item[1], item[0])):
        print(f"{count:6d}  {extension}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
