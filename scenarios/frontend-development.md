---
title: 前端开发
skills: [modern-web-guidance, vue-best-practices, vue, nuxt, pinia, vue-router-best-practices, vite, daisyui, finesse-ui, vitest, vue-testing-best-practices, playwright-cli, web-design-guidelines]
---

# 前端开发

## 目标

一个可构建、可测试、可交付的前端实现：按产品原型设计的设计交付物落地框架、组件与样式，并完成单元与 E2E 验证。

## 设计输入

本场景不重新做视觉或交互决策。开始前先拿到产品原型设计的交付物：视觉方向、三层 design token、组件规范、关键状态清单与截图。实现中遇到视觉、交互或 token 变更，回到产品原型设计更新规格后再继续。

## 推荐组合与顺序

1. 读取设计交付物 —— token、组件规范、页面方向、状态清单与截图；缺规格时先回产品原型设计。
2. `modern-web-guidance` —— 写任何 HTML、CSS 或客户端 JS 前先 `search` / `retrieve`，拿到平台写法、Baseline 状态与回退策略；组件库已有约定时以项目约定为准。
3. `vue-best-practices` —— 任何 Vue 任务先按它的工作流确认架构、组件边界与数据流，再进入具体框架实现。
4. `vue` 或 `nuxt` —— 按框架约定实现；Nuxt 额外处理 SSR、服务端路由与 `useFetch`。
5. `pinia` —— 需要跨组件共享状态时定义 store；组件局部状态不要提前上 Pinia。
6. `vue-router-best-practices` —— Vue SPA 的路由、守卫与参数变化问题；Nuxt 用文件路由时通常不需要。
7. `vite` —— 只在改构建配置、插件、SSR 或做 Vite 8 迁移时介入。
8. `daisyui` —— 组件与样式落地，优先语义色与既有 token；不要自行引入第二套组件库。
9. `finesse-ui` —— 在既有设计方向与 token 下做成品打磨：排版、间距、状态与动效细节，并按需跑视觉、无障碍与动效审计；不重定视觉方向。
10. `vitest` + `vue-testing-best-practices` —— 用 Vitest 跑组件/单元测试；Vue 特有的黑盒测试、异步、Pinia mock 与快照问题看后者。
11. `playwright-cli` —— 真浏览器 E2E、关键路径回归与响应式验证。
12. `web-design-guidelines` —— 交付前按 104 条 Web Interface Guidelines 逐条审计 UI 代码，输出 `file:line` 清单；修完再交付。

## 分支与替代

- 只做组件与样式落地：直接用 `daisyui`，但仍以设计 token 为准。
- 只做平台 API、兼容性、CWV 或无障碍实现问题：直接用 `modern-web-guidance`，不必走完整前端流程。
- 只需要查 Vue API 或惯用法：用 `vue`，不必加载完整 best-practices 工作流。
- Vue SPA 的路由、守卫或参数变化问题：用 `vue-router-best-practices`；Nuxt 文件路由优先 `nuxt`。
- 项目明确使用 Options API 或 JSX：`vue-best-practices` 会指向对应的兄弟 skill，本仓库未安装，按需补 `extra-sources.json`。
- 测试问题：运行器与覆盖率看 `vitest`，浏览器 E2E 看 `playwright-cli`，Vue 特有模式看 `vue-testing-best-practices`。
- 交付前的逐条 UI 合规审计：用 `web-design-guidelines`；视觉方向与 craft 打磨仍归 `finesse-ui` / `design-taste-frontend`。
- 从页面原型进入实现：先按产品原型设计定方向与 token，再用本场景落地。
- 交付前的成品打磨、视觉 / 无障碍 / 动效审查：用 `finesse-ui`，但方向与 token 变更仍回产品原型设计更新规格。
- 需求、范围或验收标准不清：用 `grilling`（见开发）。
- 需要完整的 spec、tickets、PR 与代码审查流程：接开发。
- 组件拆分或模块边界拿不准：用 `codebase-design`（见开发）；Vue 组件内部边界先看 `vue-best-practices`。
- 需要子 Agent 并行实现：必须使用独立 worktree，否则会互相覆盖。

## 注意事项

- 本场景不包含视觉方向与 token 设计；这两项统一见产品原型设计。交付前的成品打磨与审查由 `finesse-ui` 承担，方向或 token 需要变更时仍回产品原型设计。
- `vue-best-practices` 管工作流、组件边界与常见坑，`vue` 管 API 与惯用法速查；先走工作流，再按需查 API，不要重复套两套规则。
- `vue-best-practices`、`vue-router-best-practices`、`vue-testing-best-practices` 来自社区实验项目 `vuejs-ai/skills`，关键 API 以 Vue 官方文档为准。
- `pinia` 来自 `antfu/skills` 的 extra-source，按官方 Pinia 文档生成；只有跨组件共享状态时才引入，组件局部状态留在组件内。
- `web-design-guidelines` 是规则审计，不做视觉方向；先由 `finesse-ui` 打磨，再用它逐条审计。规则内容来自 MIT 的 `vercel-labs/web-interface-guidelines`，包装仓库无 LICENSE，卡片按 `unknown` 记录。
- `web-design-guidelines` 的规则框架无关，示例可能出现 Tailwind / React 写法；Vue / Nuxt 按等价实现判断，规则快照不联网。
- daisyUI 5 依赖 Tailwind CSS 4；版本不匹配时类名会静默失效。
- 组件选择服从项目约定（如 daisyUI）；`modern-web-guidance` 只补平台行为、无障碍与回退细节，不替换组件库。
- `modern-web-guidance` 的触发面很宽；与设计类 skill 同时启用时，由设计侧定方向，它只管平台写法与兼容性。
- 设计 token 是契约；不要在前端开发里新增语义色或改 token 命名。
- 无障碍：设计侧定义要求，本场景负责语义 HTML、键盘、焦点与 ARIA 实现。
- 响应式：设计侧定义断点与布局行为，本场景负责实现。
- Playwright 首次使用先跑安装并装好浏览器。
