#!/usr/bin/env bash
# Stop hook: if code changed (uncommitted or unpushed) but README.md didn't, ask Claude to check the
# README before finishing. Runs once per stop: when Claude is already continuing because of this hook,
# it lets it stop.
input=$(cat)
case "$input" in
  *'"stop_hook_active":true'* | *'"stop_hook_active": true'*) exit 0 ;;
esac

cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

changed=$({
  git diff --name-only HEAD
  git ls-files --others --exclude-standard
  git diff --name-only '@{u}..HEAD' 2>/dev/null
} | sort -u)

code=$(grep -E '^(app/|components/|lib/|solutions/|public/runner/|scripts/|\.github/|package\.json$|next\.config\.ts$)' <<<"$changed")
docs=$(grep -E '^(README\.md|CLAUDE\.md|CONTRIBUTING\.md)$' <<<"$changed")

if [ -n "$code" ] && [ -z "$docs" ]; then
  files=$(tr '\n' ' ' <<<"$code" | sed 's/ $//')
  printf '{"decision":"block","reason":"Code changed (%s) but README.md did not. Check whether the README needs updating (what is in the app, Run it, hint settings, Checks, Layout) and update it in the same commit. If no doc change is needed, say why in one line and finish."}\n' "$files"
fi
exit 0
