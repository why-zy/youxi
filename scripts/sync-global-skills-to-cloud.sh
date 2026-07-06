#!/usr/bin/env bash
# 将本机全局 skills 同步到仓库 .cursor/skills/，供 Cloud Agent 使用。
# 在本地项目根目录运行：bash scripts/sync-global-skills-to-cloud.sh

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$REPO_ROOT/.cursor/skills"

mkdir -p "$DEST"

copy_skills_from() {
  local src="$1"
  if [[ ! -d "$src" ]]; then
    return 0
  fi
  echo "→ 从 $src 复制 skills …"
  # 复制每个 skill 目录（含 SKILL.md 及 scripts/references/assets）
  find "$src" -mindepth 1 -maxdepth 1 -type d | while read -r skill_dir; do
    name="$(basename "$skill_dir")"
    if [[ ! -f "$skill_dir/SKILL.md" ]]; then
      echo "  跳过 $name（无 SKILL.md）"
      continue
    fi
    rm -rf "$DEST/$name"
    cp -R "$skill_dir" "$DEST/$name"
    echo "  ✓ $name"
  done
}

copy_skills_from "$HOME/.cursor/skills"
copy_skills_from "$HOME/.agents/skills"

count="$(find "$DEST" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | wc -l | tr -d ' ')"
echo ""
echo "完成：$count 个 skill 已写入 $DEST"
echo ""
echo "下一步："
echo "  git add .cursor/skills/"
echo "  git commit -m \"chore: sync global skills for cloud agent\""
echo "  git push"
