---
name: Selected Skills
category: meta
source: https://github.com/tanyu216/selected-skills
license: MIT
tags: [skill-management, installer, maintenance]
summary: 仅由用户显式调用的维护入口，负责更新、安装、卸载与诊断 selected-skills 管理的 skill。
---

# Selected Skills

## 用途

维护由 `selected-skills` 安装器管理的 skill：查看已安装列表、按场景/分类/精确名称安装、检查并更新上游、卸载、同步合集、修复断链，以及排查 `~/.selected-skills/state.json` 与日志。安装或更新后用 `check` 检查 CLI 依赖、key 与 claude/codex/pi 的 hooks/extension 配置。它是安装器内置的本地 skill，场景或分类安装时默认带上，但只在用户显式调用 `/selected-skills` 或明确点名时触发。

## 适用 / 不适用

- **适用**：用户说「更新我装的 skill」「检查有没有新版本」「卸载某个 skill」「再装一个数据处理场景」「为什么这个 skill 没更新」「doctor 报错了」。
- **不适用**：从零创建新 skill（用 `skill-creator`）；修改 skill 的说明文字（用 `writing-for-agents`）；维护任务看板（用 `meerkat`）。

## 典型场景

- **触发语句**：「把我装的 skill 都更新一下」「卸载 polars」「只给 claude 装前端开发场景」「offline 安装为什么失败」。
- **要点**：先 `list --installed` 和 `doctor` 看状态；安装先 `--dry-run`，更新先 `update --check`；默认不覆盖用户改动，`--force` 前先说明备份位置。

## 注意点

- 场景/分类安装默认注入本 skill；显式 `--skills` 不会自动加；`--all` 会包含它。
- 它是 command-only：SKILL.md 带 `disable-model-invocation: true`，只由用户显式调用，不自动发现或加载。
- 允许卸载；卸载后下次场景/分类安装会补回，要彻底移除需避免再用这两类安装。
- 来源是安装器包内的 `tools/runtime-skills/selected-skills`，不走 GitHub 克隆，离线可用。
- 更新/升级前先拉取最新安装器：`npx -y selected-skills@latest`、升级全局包，或在源码 checkout 里 `git pull --ff-only`；`update` 本身只刷新上游 skill 仓库。
- 安装/更新后跑 `selected-skills check`：依赖缺失按 `dependencies.json` 补装，key 缺失用 `pending-keys.sh` 占位，hooks 缺失按对应 skill 的安装流程处理，不要静默写。
- `update` / `sync` / `uninstall` 都支持 `--dry-run`；`sync --prune` 默认跳过用户改过的目标；`install --refresh` 会刷新已有缓存；`list --installed` 显示每条安装的 scope/dir/method。
- `state.json` 是 update/uninstall 的唯一依据；同一平台的 global、project、custom 安装按目录并存；不要手改，损坏时用同目录的 `state.json.bak` 恢复。

## 来源

- 地址：https://github.com/tanyu216/selected-skills/blob/HEAD/tools/runtime-skills/selected-skills/SKILL.md
- 许可证：MIT
