# 安装 selected-skills

把本目录里的 skill **上游真实内容**（不是目录卡片）安装到各个 Agent 平台。安装器会按需 clone 上游仓库、复制 skill 目录、安装可自动化的依赖，并在需要时提示配置 API key。

## 前置条件

- Node.js >= 18
- `git`（推荐；没有 git 时回退到 tarball 下载，需要 `tar`）
- 可选：`npm`（Node 自带）、`uv` 或 `pipx`（安装 Tavily CLI 等 Python 工具）

Windows 用户建议使用 `npx`；`install.sh` 只支持 Unix。

## 快速开始

```bash
# 交互式向导（推荐）
npx selected-skills@latest install

# 全局安装命令
npm i -g selected-skills
selected-skills install

# 源码安装（在仓库根目录）
bash install.sh install

# 源码远程安装
curl -fsSL https://raw.githubusercontent.com/tanyu216/selected-skills/HEAD/install.sh | bash -s -- install
```

发布到 npm 前，也可以在本仓库运行 `npx . install`。

## 向导流程

1. 选择目标平台（自动勾选本机检测到的平台）
2. 选择全局 / 当前项目，以及复制 / 软链接
3. 选择安装内容：场景整包、分类整包、全部、手动输入 slug
4. 确认依赖与 key
5. 确认摘要并执行
6. 输出成功 / 跳过 / 失败、license 汇总、依赖与 key 提示

## 平台

| 平台 | 全局目录 | 项目目录 |
| --- | --- | --- |
| claude | `~/.claude/skills` | `.claude/skills` |
| codex | `~/.codex/skills` | `.codex/skills` |
| pi | `~/.pi/agent/skills`（或 `PI_CODING_AGENT_DIR`） | `.pi/skills` |
| opencode | `$XDG_CONFIG_HOME/opencode/skills` | `.opencode/skills` |
| cursor | `~/.cursor/skills` | `.cursor/skills` |
| grok | `$GROK_HOME/skills`（默认 `~/.grok/skills`） | `.grok/skills` |
| gemini | `~/.gemini/skills` | `.gemini/skills` |
| openclaw | `~/.openclaw/skills` | `<项目>/skills` |
| hermes | `$HERMES_HOME/skills`（默认 `~/.hermes/skills`） | 不支持 |

默认安装方式为 **copy**：每个平台一份实体目录，行为最可预测。`--method link` 仅建议用于明确支持软链接的平台（Claude、Gemini、OpenClaw 全局、pi）。

## 选择安装内容

```bash
# 按场景
selected-skills install --platform claude --scenario video-production
selected-skills install --platform claude --scenario data-analysis,quant

# 按分类
selected-skills install --platform claude --category data,quant

# 全部可独立安装的 skill（当前 134 个）
selected-skills install --platform claude --all --yes

# 精确指定
selected-skills install --platform claude --skills tavily-search,playwright-cli

# 已有缓存但上游新增了 skill：先刷新缓存
selected-skills install --platform claude --skills <slug> --refresh

# 展开合集（会一次安装大量子 skill）
selected-skills install --platform claude --all --include-collections --yes

# 项目级安装
selected-skills install --platform cursor --scope project --cwd ../myapp

# 预演，不联网、不写盘
selected-skills install --platform claude --all --dry-run
```

合集包（`mattpocock-skills`、`awesome-gamedev-agent-skills`、`meerkat-taskpanel`、`knowledge-work-plugins-data`、`claude-trading-skills`）默认不展开，需要显式加 `--include-collections`。

按 `--scenario` 或 `--category` 安装时会默认附带 `selected-skills` 维护 skill；显式 `--skills` 保持精确安装，不会自动添加。它随安装包本地复制，不需要额外 clone，离线也能用。它是 command-only（`disable-model-invocation: true`），安装后需要显式调用 `/selected-skills` 或明确点名，不会自动发现或加载。

`list --installed` 会为每个 skill 列出所有安装位置（`platform/scope/dir/method`），同一 skill 的 global、project、custom 记录会分别显示。

## 依赖与 key

安装器只自动执行 `tools/installer/dependencies.json` 里声明、且可检测的命令：

- `tvly`（PyPI 包 `tavily-cli`）：`uv tool install tavily-cli`，无 uv 时回退 `pipx`
- `playwright-cli`：`npm i -g @playwright/cli@latest`
- `ocr`：`npm i -g @alibaba-group/open-code-review`
- `hyperframes`：`npm i -g hyperframes`
- Remotion、Qlib、Alphalens、Optuna 等 Python/项目级依赖：按提示在项目/venv 内安装，不全局装

其余依赖（ffmpeg、LaTeX、Manim、MCP 连接器、交易数据接口）只打印提示，不执行上游安装脚本。

### key

- `TAVILY_API_KEY`：输入后执行 `tvly login --api-key`；跳过时写入 `~/.selected-skills/pending-keys.sh`
- `FMP_API_KEY` / `FINVIZ_API_KEY` / `ALPACA_API_KEY` / `ALPACA_SECRET_KEY` / `ALPACA_PAPER`：打印 `export` 示例
- `ELEVENLABS_API_KEY` / `GEMINI_API_KEY` / `ATLAS_CLOUD_API_KEY` / `MUAPI_API_KEY` / `FIGMA_TOKEN` / `OCR_LLM_ENDPOINT`：打印 `export` 示例
- Snowflake / Databricks / BigQuery：通过 data 插件的 `.mcp.json` 配置，没有统一 env 名

跳过 key 时不会把任何真实 key 写入 state 或日志；`pending-keys.sh` 只包含占位符，权限为 0600。

CI 可用 `--key TAVILY_API_KEY=...` 显式传入，但注意命令行参数可能在进程列表中短暂可见。

### 依赖与平台检查

安装或更新后运行只读检查：

```bash
selected-skills check --platform claude --skills tavily-search
selected-skills check --platform claude,codex,pi --skills coding-init
selected-skills check --skills <slug> --scope project --cwd ../myapp
selected-skills check --json
```

`check` 会报告：

- `dependencies.json` 里声明的 CLI/运行时依赖是否可用（如 `tavily-search` → `tavily-cli`）；
- 相关 key 的环境变量是否存在，缺失时指向 `~/.selected-skills/pending-keys.sh`；
- `platformChecks` 里声明的平台特性：Claude 的 `settings.json` hooks、Codex 的 `hooks.json`（还需在 `/hooks` 信任）、pi 的 extension 文件；
- `manualHints` 里的手动步骤。

它不会安装依赖、写 hooks 或修改 state。缺失依赖时重新执行 `install --skills <slug> --yes` 让安装器按清单补装；hooks 走对应 skill 自己的初始化流程。

## 升级、同步与卸载

更新已安装 skill 前，先刷新安装器本身；目录、场景和内置 skill 随安装器包发布，`update` 只拉取上游 skill 仓库：

```bash
# 先看当前版本和最新版本
selected-skills --version
npm view selected-skills version

# npx 用户：直接取最新包（推荐）
npx -y selected-skills@latest update --yes

# 全局 CLI 用户：先升级
npm i -g selected-skills@latest
selected-skills update --yes

# 源码 checkout：在仓库根目录先拉，再用新进程跑 CLI
git pull --ff-only
node tools/bin/selected-skills.js update --yes
```

```bash
# 只检查上游是否有更新
selected-skills update --check

# 刷新已安装的 skill（copy 平台重新复制；link 平台自动跟随源）
selected-skills update --yes

# 只更新某个作用域 / 项目 / 自定义目录
selected-skills update --platform claude --scope project --cwd ../myapp --yes
selected-skills update --platform claude --dest ~/.claude/skills --yes

# 只看计划：不 fetch、不写盘
selected-skills update --platform claude --dry-run

# 更新后检查新版本引入的依赖、key 与平台 hooks
selected-skills check --platform claude

# 目标被删掉时重建
selected-skills update --repair --yes

# 补齐合集新增的子 skill；--prune 移除上游已删除的
selected-skills sync --collections --yes
selected-skills sync --collections --prune --yes

# 只看会加/删什么
selected-skills sync --collections --prune --dry-run

# 卸载
selected-skills uninstall --platform claude --skills tavily-search --yes
selected-skills uninstall --all --yes

# 只看会删什么
selected-skills uninstall --platform claude --skills tavily-search --dry-run

# 同一 skill 同时装在全局和项目里时，只删其中一份
selected-skills uninstall --platform claude --skills vue --scope global --yes
selected-skills uninstall --platform claude --skills vue --scope project --cwd ../myapp --yes

# 体检
selected-skills doctor
selected-skills doctor --check-updates --json
```

`update` 不会覆盖被用户改过的目标：默认跳过，`--force` 会先备份到 `~/.selected-skills/backups/` 再覆盖。`sync --prune` 同样会跳过用户修改过的目标；确认丢弃时加 `--force`。`--dry-run` 不写盘，只打印计划。

## 运行时目录

```text
~/.selected-skills/                    # 可用 SELECTED_SKILLS_HOME 覆盖
├── sources/github.com/<owner>/<repo>/ # 每个上游仓库只 clone 一次
├── state.json                         # 已安装 skill、平台、作用域、目录、内容 hash
├── backups/<platform>/<slug>-<ts>/    # --force 覆盖前的备份
├── pending-keys.sh                    # 跳过的 key 配置示例，0600
└── logs/last-install.json             # 最近一次安装日志
```

`state.json` 是卸载与更新判断的依据；不要手动编辑。`platforms.<platform>` 是安装记录数组，同一平台可同时存在 global、多个 project 和 custom 目录；`update` / `uninstall` 默认处理全部匹配记录，也可加 `--scope`、`--cwd`、`--dest` 只处理其中一份。内置的 `selected-skills` 在 state 里记为 `repo: "local"`，`update` 会随安装包版本重新复制，`uninstall` 与其他 skill 一样处理。它的 SKILL.md 带 `disable-model-invocation: true`，只由用户显式调用。

## 故障排查

- **没有 git**：自动回退 tarball；`--offline` 只使用已有缓存。
- **clone / fetch 失败**：安装器会删除半成品后重试一次；仍失败时在报告里列出该仓库。
- **目标已存在**：默认跳过；`--force` 会备份后覆盖。
- **Codex 看不到 skill**：确认版本支持 skills；旧版可能需要开启 `[features] skills = true`，或把目标设为 `--dest ~/.agents/skills`。
- **Gemini / OpenClaw / Hermes 看不到新 skill**：按报告里的提示执行 `/skills reload`、`openclaw skills list` 或 `hermes skills list`。
- **上游有嵌套 SKILL.md**：安装器会警告；Codex/Hermes 的递归扫描可能把它识别成额外 skill。
- **license**：报告会汇总每个 skill 的 license；Remotion 是自定义非 OSI 许可，`remotion-video-toolkit` 上游无 LICENSE，商用前请确认。

## 测试

```bash
npm test

# 真实上游 smoke（联网）
SKILLS_NETWORK_TESTS=1 node --test
```
