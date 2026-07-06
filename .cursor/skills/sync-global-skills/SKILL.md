---
name: sync-global-skills
description: 将本机全局 skills 同步到仓库供 Cloud Agent 使用。用户提到同步 skills、云端没有 skills、全局 skills 时使用。
disable-model-invocation: true
---

# 同步本机全局 Skills 到云端

Cloud Agent **无法**读取 `~/.cursor/skills/`，只能使用仓库 `.cursor/skills/` 与已安装插件。

## 在本机项目根目录执行

```bash
bash scripts/sync-global-skills-to-cloud.sh
git add .cursor/skills/
git commit -m "chore: sync global skills for cloud agent"
git push
```

## 若找不到本机 skills

1. Cursor → Customize → Skills 查看列表
2. 本地 Agent 输入 `/migrate-to-skills` 将 rules/commands 转为 skills
3. 或 `/create-skill` 新建 skill 后再运行同步脚本

## 验证

推送后在 GitHub 确认 `.cursor/skills/<name>/SKILL.md` 存在，新开 Cloud Agent 任务后输入 `/` 应能看到 skill 名称。
