---
name: Web Design Guidelines
category: frontend
source: https://github.com/vercel-labs/agent-skills
license: unknown
tags: [ui-audit, accessibility, web-interface]
summary: 用 104 条 Web Interface Guidelines 逐条审查 UI 代码并输出 file:line 清单。
---

# Web Design Guidelines

## 用途

在交付前审查 UI 代码：按打包在 skill 内的 104 条 Web Interface Guidelines，逐条检查无障碍、焦点、表单、动画、排版、内容处理、图片、性能、导航与状态、触控、安全区、暗色主题、i18n、hydration、hover、文案与反模式，并输出简洁的 `file:line` 问题清单。

## 适用 / 不适用

- **适用**：页面或组件写完后做合规审计；「review my UI」「check accessibility」「audit design」「review UX」；修复前先拿到可逐条勾选的问题列表。
- **不适用**：定视觉方向或美术风格（用 `design-taste-frontend` / `interface-design`）；视觉 craft 打磨（用 `finesse-ui`）；平台写法与 Baseline 查询（用 `modern-web-guidance`）；只做浏览器操作与截图（用 `playwright-cli`）。

## 典型场景

- **触发语句**：「帮我审一下这个页面的无障碍」「这个表单有什么 UI 问题」「交付前按 Web Interface Guidelines 过一遍」。
- **要点**：先读 skill 内的 `references/command.md`，再读目标文件；按规则逐条检查，输出 `file:line`；没指定文件时先问用户审哪些文件。

## 注意点

- 规则内容来自 MIT 的 `vercel-labs/web-interface-guidelines`；但包装仓库 `vercel-labs/agent-skills` 根目录没有 LICENSE，因此卡片按 `unknown` 记录，不要写成 MIT。
- 规则快照打包在 `references/command.md`，明确不联网；上游更新后需要重新生成快照，卡片指向 HEAD 但不承诺规则实时。
- 规则框架无关，示例里可能出现 Tailwind / React 写法（如 `focus-visible:ring-*`）；Vue / Nuxt 项目按等价实现判断。
- 与 `finesse-ui` 的分工：`finesse-ui` 管视觉方向内的 craft 与打磨，本卡片管交付前的逐条合规审计；同一轮先打磨再审计。
- 上游共 9 个 skill，其余 8 个偏 React / Next.js / Vercel 部署，与本仓库现有条目重叠或超出前端范围，未单独收录。

## 来源

- 地址：https://github.com/vercel-labs/agent-skills/blob/HEAD/skills/web-design-guidelines/SKILL.md
- 许可证：unknown（规则内容来自 MIT 的 vercel-labs/web-interface-guidelines）
