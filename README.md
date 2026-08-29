# dsh-skill-editor

一个独立的 dsh 插件，在 dsh Web 设置页新增「技能编辑器」栏目，让你直接在线修改 skill 的 `SKILL.md` 内容（简介 + 正文），保存即写回磁盘，无需重启。

## 功能亮点

- **设置页即编即改**：进入 dsh 设置 → 「技能编辑器」，列出所有技能，点开即可编辑。
- **安全分级（防手滑）**：
  - **本地技能**（`~/.dsh/skills`、`~/.agents/skills`、工作区 `.dsh/skills`）：可直接编辑保存。
  - **系统/内置技能**（bundled / 插件内嵌）：只读，显示风险提示，防止误改。
- **保存即写盘**：保存后立刻写回磁盘上的 `SKILL.md`；技能是热加载的，刷新/重载后即可被 dsh 技能加载器识别。
- **只改正文 + name/description**：与用户约定一致，避免手滑改坏整个 frontmatter；其它 frontmatter 字段保存时原样保留。
- **纯 `node:fs` 读写**：直接操作明文文件，不依赖任何第三方 skill 插件的内部逻辑，稳定不因插件升级而失效。
- **可独立回滚**：删除本插件即可完全移除，不影响其它功能。

## 安装

```bash
# 从 GitHub 仓库安装
dsh plugin --profile web add https://github.com/bosinHU/dsh-skill-editor
```

> 本插件在 `dsh.client.platform: web` 下自动注入，无需手动改 `cordis.patch.yml`。

安装后重启 web 服务（`dsh --profile web`），刷新页面，设置里即出现「技能编辑器」。

## 使用

1. 进入 dsh Web 设置 → 「技能编辑器」。
2. 展开某个技能，编辑 `description` 或正文（`SKILL.md` 中 `---` 分隔线之后的部分）。
3. 点击「保存」，内容立即写回磁盘。

## 文件结构

```
dsh-skill-editor/
├── package.json        # 包声明（dsh.client / dsh.bundle.patch）
├── cordis.patch.yml    # bundle patch（注册 host 插件）
├── lib/
│   ├── index.js        # host：skillEditor 远程服务（list/content/saveContent）
│   └── client.js       # client：设置页「技能编辑器」UI
├── README.md
└── LICENSE
```

## 技术细节（typert 协议）

- host 端 `lib/index.js` 的 `MANIFEST` 中，每个参数都带 `codec` 字段（新版 typert 强制要求）：
  - 标量参数（`name` / `sessionId`）用 `codec: { mode: "src-json" }`；
  - 对象参数（`payload`）用 `codec: { mode: "strict", typeSymbol: "...", schema }`。
- `apply(ctx)` 里显式调用 `ctx.typert.register(MANIFEST)`，否则前端 `remote.skillEditor` 连不上后端。

## License

[MIT](./LICENSE) © 2025 [bosinHU](https://github.com/bosinHU)
