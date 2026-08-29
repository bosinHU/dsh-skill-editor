# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.1.0] - 2025-08-30

### Added
- 在 dsh Web 设置页新增「技能编辑器」栏目。
- 列出所有技能，展开即可编辑 `description` 与正文（`SKILL.md` 中 `---` 之后的 `body`）。
- 安全分级：本地技能可编辑保存；系统/内置技能只读并显示风险提示。
- `saveContent` 直接写回磁盘上的 `SKILL.md`，技能热加载，无需重启 dsh。
- 纯 `node:fs` 实现，不依赖任何第三方 skill 插件的内部逻辑。
- typert `codec` 兼容（新版 typert 强制要求），启动不再崩溃。
