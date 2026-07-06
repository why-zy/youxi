#!/usr/bin/env bash
# 将 ui-ux-pro-max 与 frontend-design 安装到当前仓库 .cursor/skills/，供 Cloud Agent 使用。
# 用法：bash scripts/install-design-skills-for-cloud.sh

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$REPO_ROOT/.cursor/skills"
TMP="${TMPDIR:-/tmp}/cursor-design-skills-$$"

UI_UX_REPO="https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git"
FRONTEND_REPO="https://github.com/anthropics/skills.git"

cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

mkdir -p "$DEST"
rm -rf "$TMP"
mkdir -p "$TMP"

echo "→ 拉取 ui-ux-pro-max …"
git clone --depth 1 "$UI_UX_REPO" "$TMP/ui-ux-pro-max-skill"
rm -rf "$DEST/ui-ux-pro-max"
cp -R "$TMP/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max" "$DEST/"

echo "→ 拉取 frontend-design …"
git clone --depth 1 "$FRONTEND_REPO" "$TMP/anthropics-skills"
rm -rf "$DEST/frontend-design"
cp -R "$TMP/anthropics-skills/skills/frontend-design" "$DEST/"

echo ""
echo "完成，已安装到 $DEST："
echo "  - ui-ux-pro-max   (来源: nextlevelbuilder/ui-ux-pro-max-skill)"
echo "  - frontend-design (来源: anthropics/skills)"
echo ""
echo "下一步："
echo "  git add .cursor/skills/ui-ux-pro-max .cursor/skills/frontend-design"
echo "  git commit -m \"chore: add design skills for cloud agent\""
echo "  git push"
