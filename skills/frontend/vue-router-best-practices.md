---
name: Vue Router Best Practices
category: frontend
source: https://github.com/vuejs-ai/skills
license: MIT
tags: [vue, vue-router, routing]
summary: Vue Router 4 的导航守卫、路由参数与路由组件生命周期规则。
---

# Vue Router Best Practices

## 用途

处理 Vue Router 4 的路由实现：导航守卫的异步写法与废弃 API、同路由不同参数的组件生命周期、事件监听清理，以及生产环境 SPA 的路由配置。

## 适用 / 不适用

- **适用**：Vue SPA 使用 Vue Router 4；调试同参数路由不刷新、无限重定向、守卫里拿不到组件实例；审查路由守卫与清理逻辑。
- **不适用**：Nuxt 的基于文件路由（用 `nuxt`，只在自定义路由或守卫时参考本卡片）；React Router 等其他路由库。

## 典型场景

- **触发语句**：「同路由不同参数页面不更新」「beforeRouteEnter 里怎么拿 this」「导航守卫无限重定向」。
- **要点**：先分清是参数变化、守卫时序还是组件复用问题；守卫默认用 async/await，不要再写已废弃的 `next()`。

## 注意点

- 这是社区实验项目 `vuejs-ai/skills` 的一部分，具体 API 以 Vue Router 官方文档为准。
- Nuxt 项目优先用文件路由与 `useRoute`；只有自定义 router 配置或全局守卫才需要它。

## 来源

- 地址：https://github.com/vuejs-ai/skills/blob/HEAD/skills/vue-router-best-practices/SKILL.md
- 许可证：MIT
