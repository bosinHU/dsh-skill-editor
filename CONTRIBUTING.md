# Contributing to dsh-skill-editor

感谢你愿意参与贡献！下面是简单的协作指南。

## 问题反馈

- 遇到 bug，请开 Issue 并尽量包含：
  - 复现步骤
  - 期望行为 vs 实际行为
  - 环境信息（dsh 版本、平台、node 版本）
  - 相关日志（`~/.dsh/logs/`）

## 提交代码

1. Fork 本仓库。
2. 创建分支：`git checkout -b feat/xxx` 或 `fix/xxx`。
3. 改动后自测：确认插件能正常 `apply`，`skillEditor` 服务能 `list` / `content` / `saveContent`。
4. 提交信息尽量清晰：`feat: 描述` / `fix: 描述`。
5. 开一个 Pull Request，说明改动目的与测试情况。

## 开发提示

- 本插件分 host（`lib/index.js`）与 client（`lib/client.js`）两个半区。
- host 端通过 typert 注册 `skillEditor` 服务。
- client 端在 `dsh.client.platform: web` 下自动注入。

## 行为准则

参与本项目即表示你同意遵守 [行为准则](./CODE_OF_CONDUCT.md)。
