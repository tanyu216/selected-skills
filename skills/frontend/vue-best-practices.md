---
name: Vue Best Practices
category: frontend
source: https://github.com/vuejs-ai/skills
license: MIT
tags: [vue, best-practices, composition-api]
summary: Vue 3 Composition API 项目的实现工作流、组件边界与常见坑规则。
---

# Vue Best Practices

## 用途

在 Vue 3 项目里按一套固定工作流写代码：默认 Composition API + `<script setup lang="ts">`，先确认架构与组件边界，再处理响应式、SFC、组件数据流与 composable，最后才做性能优化。

## 适用 / 不适用

- **适用**：任何 Vue / `.vue` 文件的实现与重构；拆分组件或 composable 拿不准时；需要 SSR、Volar、vue-tsc 相关规则；审查 Vue 代码是否符合数据流与状态归属。
- **不适用**：项目明确使用 Options API（改用 `vue-options-api-best-practices`，本仓库未收录）；只写 JSX（改用 `vue-jsx-best-practices`，未收录）；查具体 API 签名（用 `vue`）；React / Svelte。

## 典型场景

- **触发语句**：「这个组件该不该拆」「Vue 任务先按最佳实践走」「这个 composable 的返回值怎么设计」。
- **要点**：它是工作流而不是 API 手册；先读 `references/reactivity.md`、`sfc.md`、`component-data-flow.md`、`composables.md` 四份核心参考，再动代码。

## 注意点

- 上游 `vuejs-ai/skills` 是社区早期实验，README 明确提示内容可能不完整，不是 Vue 官方仓库；关键 API 仍以 Vue 官方文档为准。
- SKILL.md 会在 Options API / JSX 项目里要求加载 `vue-options-api-best-practices`、`vue-jsx-best-practices`；本仓库没有安装这两个兄弟 skill，需要时补 `extra-sources.json`。
- 与 `vue` 分工：本卡片管工作流、边界与常见坑，`vue` 管 API 与惯用法速查；同一轮不要重复套两套规则。

## 来源

- 地址：https://github.com/vuejs-ai/skills/blob/HEAD/skills/vue-best-practices/SKILL.md
- 许可证：MIT
