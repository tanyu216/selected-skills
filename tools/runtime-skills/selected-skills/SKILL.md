---
name: selected-skills
description: 仅由用户显式调用的维护 skill（/selected-skills 或明确点名）。用于更新、安装、卸载、同步与诊断 selected-skills 管理的 skill；不要自动发现或主动加载。Manual-only: requires explicit invocation; never auto-trigger on install/update/remove wording.
disable-model-invocation: true
---

# selected-skills 维护

## 触发策略

本 skill 是 command-only：只有用户显式调用 `/selected-skills`，或明确说“用 selected-skills”“按 selected-skills 操作”时才执行。不要因为用户提到“更新/安装/卸载 skill”就自动加载、主动推荐或代替用户执行；需要时先问用户是否要用本 skill。

用 `selected-skills` CLI 管理已安装的 skill。核心原则：先看状态和计划，再动文件；默认不覆盖、不删除用户改过的内容；`state.json` 是唯一依据，不要手改。

## 0. 先确认命令与状态

```bash
selected-skills --version
selected-skills list --installed
selected-skills doctor
```

- 全局命令不存在时，依次尝试 `npx selected-skills ...`、或在本仓库 checkout 里用 `node tools/bin/selected-skills.js ...`。
- `list --installed` 会列出每条安装的 `platform/scope/dir/method`；同一 skill 可以有多条，分别对应 global、项目或 custom 目录。
- 运行时目录默认 `~/.selected-skills`，可用 `SELECTED_SKILLS_HOME` 覆盖。里面关键文件：
  - `state.json`：每个安装目录（global / project / custom）的记录与 hash；同一平台可以同时存在多份，`update` / `uninstall` 只信它。
  - `sources/github.com/<owner>/<repo>`：上游缓存。
  - `backups/`：`--force` 覆盖前移入的备份。
  - `logs/last-install.json`：最近一次安装报告。
- 平台名：`claude`、`codex`、`pi`、`opencode`、`cursor`、`grok`、`gemini`、`openclaw`、`hermes`。默认全局；项目级用 `--scope project --cwd <dir>`。

## 1. 安装

```bash
# 场景（默认带上 selected-skills 自己）
selected-skills install --platform claude --scenario frontend-development --yes

# 分类（同样默认带上 selected-skills）
selected-skills install --platform claude --category data --yes

# 精确安装（不自动加默认 skill）
selected-skills install --platform claude --skills tavily-search,playwright-cli --yes

# 全部可独立安装的 skill
selected-skills install --platform claude --all --yes

# 展开合集（会一次装很多子 skill）
selected-skills install --platform claude --all --include-collections --yes
```

- 先看计划：加 `--dry-run`；它不联网、不写盘。
- 已有缓存但上游新增了 skill 时，加 `--refresh` 让安装器先 fetch/reset 该仓库；不加时，目标路径缺失会自动刷新，路径存在则沿用缓存。
- 目标已存在：默认跳过；确认要覆盖时加 `--force`，旧目录会先移到 `backups/`。
- 离线：`--offline` 只用 `sources/` 缓存；缓存缺失时不要假装安装成功，先联网准备或换机器。
- 非交互环境（CI、Agent）必须加 `--yes`；`--json` 也需要 `--yes`。
- `--scenario` / `--category` 会自动安装 `selected-skills`；即使之前卸载过，下次这类安装也会补回。`--skills` 是精确安装，不会自动加。
- 安装后跑 `selected-skills check --platform <平台> --skills <slug>`，确认依赖、key 和 hooks；详见第 6 节。

## 2. 更新 / 升级

### 2.1 先拉取最新安装器与目录

`selected-skills update` 会 fetch/reset 每个上游 skill 仓库，但**不会升级安装器本身**；目录、场景和内置 skill 都随安装器包发布。所以更新前先刷新安装器，否则可能拿旧目录去更新新 skill：

```bash
# 先看当前版本和最新版本
selected-skills --version
npm view selected-skills version

# 方式 A：npx 总是取最新包（推荐，不改全局安装）
npx -y selected-skills@latest --version
npx -y selected-skills@latest update --check --yes
npx -y selected-skills@latest update --yes

# 方式 B：全局 CLI 先升级，再更新
npm i -g selected-skills@latest
selected-skills update --yes

# 方式 C：在源码 checkout 根目录（含 tools/bin/selected-skills.js）先拉仓库，
# 再用新进程跑 CLI；不要用已加载旧代码的进程继续 update。
git -C <checkout> pull --ff-only
node <checkout>/tools/bin/selected-skills.js update --yes
```

- 离线时跳过 `npm view` / `npx @latest`，直接用当前安装器或本地 checkout。
- 源码 checkout 有未提交改动时不要强拉；先 `git status`，让用户决定 stash / commit。
- 升级全局包是系统级改动；不确定时先问用户，或改用 `npx -y selected-skills@latest`，只影响本次运行。
- 三种方式之后，`update` 仍会对每个上游 skill 仓库执行 fetch/reset（`--offline` 除外）；这一步才是“拉取 skill 仓库最新代码”。

### 2.2 更新已安装 skill

```bash
# 只看有没有上游更新（非交互环境也要 --yes）
selected-skills update --check --yes

# 更新全部已安装 skill
selected-skills update --yes

# 只更新某个平台
selected-skills update --platform claude --yes

# 只更新某个作用域 / 项目 / 自定义目录
selected-skills update --platform claude --scope project --cwd ../myapp --yes
selected-skills update --platform claude --dest ~/.claude/skills --yes

# 只看计划：不 fetch、不写盘；基于现有缓存判断
selected-skills update --platform claude --dry-run
```

- 默认保护用户改动：目标文件 hash 与安装记录不一致时跳过，并在结果里标 `modified`；不要直接 `--force`，先确认改了什么。
- `--repair`：目标目录被删或缺失时重建。
- `--prune`：上游已删除的 skill 从目标和 state 移除；仍保护用户改动。
- `--keep-local`：上游缓存有本地改动时跳过该仓库，避免 `reset --hard` 丢弃。
- 更新后看报告里的 `updated` / `skipped` / `modified` / `broken` / `failed`，不要把 `skipped` 当成失败。
- 更新后跑 `selected-skills check`，检查新版本是否引入新的依赖、key 或平台 hooks；详见第 6 节。

## 3. 卸载

```bash
selected-skills uninstall --platform claude --skills <slug> --yes
selected-skills uninstall --platform claude --all --yes

# 同一 skill 同时装在全局和项目里时，只删其中一份
selected-skills uninstall --platform claude --skills <slug> --scope global --yes
selected-skills uninstall --platform claude --skills <slug> --scope project --cwd ../myapp --yes

# 只看会删什么
selected-skills uninstall --platform claude --skills <slug> --scope global --dry-run
```

- 用户改过的目录默认不删；确认要强删时加 `--force`。
- global、project、custom 可以并存；不加过滤时 `--all` / `--skills` 会处理所有匹配安装，只想删一份时加 `--scope` / `--cwd` / `--dest`。
- 卸载 `selected-skills` 本身是允许的，但下次场景/分类安装会补回；需要彻底移除时同时不要再按场景/分类安装。
- 不要手删 `state.json` 来“卸载”；CLI 会同步记录和备份。

## 4. 合集同步

```bash
selected-skills sync --collections --yes
selected-skills sync --collections --prune --yes
selected-skills sync --collections --prune --dry-run
```

- 合集上游新增子 skill 时补齐；`--prune` 移除上游已删成员。
- 仍按用户改动保护：被改过的目标会跳过并标 `skipped`；确认丢弃才加 `--force`。
- `--dry-run` 只打印 `would add` / `would remove`，不写盘。

## 5. 诊断与排错

```bash
selected-skills doctor
selected-skills doctor --check-updates --json
```

常见提示与处理：

| 提示 | 含义 | 处理 |
| --- | --- | --- |
| `未收录；请先加入 skills/ 或 extra-sources.json` | 名字不在目录或场景引用里 | 用 `list` 查可用名字；确实要新增来源时按仓库 CONTRIBUTING 加卡片/extra-source |
| `来源无法解析` | 卡片地址不是可识别的 `blob/.../SKILL.md` | 在 `tools/installer/overrides.json` 补条目 |
| `来源冲突` | 同一 slug 指向不同仓库 | 先 `uninstall` 旧来源，再装新来源 |
| `--offline 但本地没有这些仓库缓存` | 缓存缺失 | 先联网跑一次，或换有缓存的机器 |
| `目标已存在（--force 覆盖）` | 目标目录已存在 | 确认后 `--force`（先备份）或先卸载 |
| `目标被修改过（--force 删除）` | 用户改过文件 | 先看 diff；确认丢弃才 `--force` |
| `上游路径不存在` | 上游目录移动/删除 | 更新卡片地址、override，或 `update --prune` |
| `state.json 无法解析` | 文件损坏 | 用同目录 `state.json.bak` 恢复；不要手写新 state |

日志在 `~/.selected-skills/logs/last-install.json`，备份在 `~/.selected-skills/backups/`。排查时先读这两个，再决定是否重装。

## 6. 依赖与平台特性检查

安装或更新后运行：

```bash
selected-skills check --platform claude --skills <slug>
selected-skills check --platform claude --skills <slug> --scope project --cwd ../myapp
selected-skills check --json
```

`check` 读取 state 中匹配的安装记录，检查：

- **CLI/运行时依赖**：如 `tavily-search` → `tavily-cli`、`playwright-cli`、`ocr`、`hyperframes` 等；报告 `present` / `missing` / `unknown` / `manual`。
- **Key**：从 `dependencies.json` 的 `skillKeyBundles` / `collectionKeyBundles` / 依赖 keys 收集；报告 env 是否存在，缺失时指向 `pending-keys.sh`。
- **平台特性 / hooks**：如 `coding-init` 的 worktree guard：
  - Claude：`~/.claude/settings.json` 或项目 `.claude/settings.json` 的 `hooks`。
  - Codex：`~/.codex/hooks.json` 或项目 `.codex/hooks.json`；还需在 Codex `/hooks` 里 review + trust。
  - pi：`~/.pi/agent/extensions/meerkat-worktree-guard.ts`。
- **手动提示**：`manualHints`，如 ffmpeg、Node 版本、MCP 配置。

处理原则：

- 依赖缺失：优先重新执行 `install --skills <slug> --yes`，让安装器按 `dependencies.json` 安装；`manual` 类型按提示手动装，不要假装成功。
- key 缺失：把 `pending-keys.sh` 的占位符交给用户填；不要把真实 key 写进仓库或日志。
- hooks 缺失：不要静默写 hooks。按对应 skill 自己的安装流程（如 `coding-init` 的 `worktree-init.mjs`）并由用户确认；Codex 必须在 `/hooks` 里信任，pi 的 extension 路径要与运行时一致。
- 平台差异：`--platform claude|codex|pi` 只检查对应平台；项目级再加 `--scope project --cwd <dir>`。
- `check` 只读，不安装、不写盘；退出码非 0 表示有缺失的依赖或 hook，key 缺失只提示不失败。

## 7. 新增目录里没有的 skill

如果用户要安装一个目录里没有的 skill，不要凭仓库名直接写卡片：

1. 先确认是否已有同名卡片或 extra-source：`selected-skills list`、`rg -n "<slug>" skills tools/installer`。
2. 只是安装已有条目：`install --skills <slug>`。
3. 确实要收录新来源：按仓库 `CONTRIBUTING.md` 与 `.claude/skills/skill-catalog` 的流程，先看上游真实 `SKILL.md`，再写卡片；无法自动解析时补 `overrides.json`，只在场景引用时补 `extra-sources.json`。
4. 改完跑 `npm test`；涉及安装/更新/卸载/场景时再跑 `./docker/verify.sh offline`。

## 安全规则

- 动手前先 `--dry-run`（安装）或 `update --check`（更新），除非用户明确要求直接执行。
- 更新/升级前先拉取最新安装器：`npx -y selected-skills@latest`、升级全局包，或在源码 checkout 里 `git pull --ff-only`；不要在旧 CLI 上直接 update 后声称目录已最新。
- 不要手改 `state.json`、不要删 `sources/` 缓存来“修问题”；先 `doctor` 和日志定位。
- `--force` 会覆盖或删除用户可能改过的文件；执行前说明会先备份到 `backups/`，并尽量给出可回滚路径。
- 非交互环境加 `--yes`；不要用交互式确认卡住用户。
- 不把真实 API key 写进仓库或日志；缺 key 时使用 `pending-keys.sh` 里的占位符，按提示让用户自己填。
