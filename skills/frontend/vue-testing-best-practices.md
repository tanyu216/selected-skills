---
name: Vue Testing Best Practices
category: frontend
source: https://github.com/vuejs-ai/skills
license: MIT
tags: [vue, testing, vitest]
summary: Vue 组件测试、Vitest / Vue Test Utils 与 Playwright E2E 的实践与常见坑。
---

# Vue Testing Best Practices

## 用途

给 Vue 3 项目设计和排查测试：用 Vitest + Vue Test Utils 做黑盒组件测试，处理异步与 `flushPromises`、composable 与 Pinia 的测试注入、async setup / Suspense、Teleport，以及 E2E 是否用 Playwright 的取舍。

## 适用 / 不适用

- **适用**：为 Vue 组件、composable 或 Pinia store 补测试；测试偶发失败、快照一直过但功能坏了；选择单元测试还是 E2E。
- **不适用**：非 Vue 项目；只调测试运行器配置（用 `vitest`）；只做浏览器自动化（用 `playwright-cli`）。

## 典型场景

- **触发语句**：「组件测试怎么 mock Pinia」「这个测试老是偶发失败」「快照测试为什么没发现 bug」。
- **要点**：优先黑盒测试公开行为；异步更新先 `await flushPromises()`；Pinia 用 `@pinia/testing` 的 `createTestingPinia`。

## 注意点

- 与 `vitest`、`playwright-cli` 分工：本卡片给 Vue 特有的测试模式与坑，运行器配置和浏览器驱动仍看那两张卡片。
- 上游是社区实验 `vuejs-ai/skills`，具体 API 以 Vue Test Utils、Vitest、Playwright 官方文档为准。

## 来源

- 地址：https://github.com/vuejs-ai/skills/blob/HEAD/skills/vue-testing-best-practices/SKILL.md
- 许可证：MIT
