#!/bin/sh
# Read-only repository summary; can be invoked from any working directory.
set -eu

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo_root=$(git -C "$script_dir" rev-parse --show-toplevel)

printf '\nBranch\n'
git -C "$repo_root" status --short --branch
printf '\nUnstaged changes\n'
git -C "$repo_root" diff --stat
printf '\nStaged changes\n'
git -C "$repo_root" diff --cached --stat
printf '\nRecent commits\n'
git -C "$repo_root" log -5 --format='%h %s'
