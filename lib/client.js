// dsh-skill-editor — client 半区（动态 bundle）。
// 在 dsh Web 设置页注册一个独立的「技能编辑器」栏目：列出技能，点击后在
// 文本域里编辑 SKILL.md 的正文与 name/description，保存后写回磁盘。
// 本地技能无提示；系统/内置技能（bundled）只读并显示风险提示。

window.__ModuleLoader__.load({
  id: "dsh-skill-editor",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    const react = require("react");
    const react_jsx_runtime = require("react/jsx-runtime");

    // ── 样式 ───────────────────────────────────────────────────────────
    const css = ".SKE_section{position:relative;width:100%;max-width:760px;color:var(--dsw-alias-label-primary);flex-direction:column;gap:14px;display:flex}.SKE_card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:10px;min-width:0;overflow:hidden}.SKE_cardHeader{width:100%;align-items:center;gap:8px;font:inherit;color:var(--dsw-alias-label-primary);cursor:pointer;background:0 0;border:none;padding:10px 12px;display:flex;text-align:left}.SKE_cardTitle{min-width:0;flex:1;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;font-size:13px;font-weight:500;line-height:20px}.SKE_tag{background:var(--dsw-alias-bg-layer-1);min-height:20px;color:var(--dsw-alias-label-secondary);border-radius:5px;padding:1px 6px;font-size:11px;line-height:16px;display:inline-flex;flex:none}.SKE_tag[data-bundled=true]{color:var(--dsw-alias-state-warning-primary)}.SKE_cardBody{border-top:1px solid var(--dsw-alias-border-l2);flex-direction:column;gap:10px;padding:10px 12px;display:flex}.SKE_field{display:flex;flex-direction:column;gap:5px}.SKE_label{font-size:12px;color:var(--dsw-alias-label-secondary);margin:0}.SKE_input{box-sizing:border-box;width:100%;height:32px;font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;outline:none;padding:0 10px}.SKE_textarea{box-sizing:border-box;width:100%;min-height:240px;font:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:10px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Consolas,Menlo,monospace;white-space:pre-wrap}.SKE_actions{display:flex;align-items:center;gap:8px}.SKE_btn{font:inherit;cursor:pointer;border-radius:6px;padding:5px 14px;font-size:13px;line-height:20px}.SKE_primary{background:var(--dsw-alias-state-business-primary);border:1px solid transparent;color:var(--dsw-alias-state-business-on-primary,#fff)}.SKE_primary:disabled{opacity:.6;cursor:default}.SKE_ghost{background:0 0;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}.SKE_msg{font-size:12px;line-height:18px;margin:0}.SKE_msg[data-kind=ok]{color:var(--dsw-alias-state-success-primary)}.SKE_msg[data-kind=err]{color:var(--dsw-alias-state-error-primary)}.SKE_warn{border:1px solid color-mix(in srgb,var(--dsw-alias-state-warning-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warning-primary) 10%,transparent);border-radius:8px;padding:8px 12px;color:var(--dsw-alias-state-warning-primary);font-size:12px;line-height:18px}.SKE_empty{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;margin:0}";
    const tagId = "dsh-skill-editor/Editor.module.css";
    if (typeof document !== "undefined") {
      let tag = document.querySelector('style[data-plugin-css=' + JSON.stringify(tagId) + ']');
      if (!tag) { tag = document.createElement("style"); tag.setAttribute("data-plugin-css", tagId); tag.textContent = css; document.head.appendChild(tag); }
    }
    const c = { section: "SKE_section", card: "SKE_card", cardHeader: "SKE_cardHeader", cardTitle: "SKE_cardTitle", tag: "SKE_tag", cardBody: "SKE_cardBody", field: "SKE_field", label: "SKE_label", input: "SKE_input", textarea: "SKE_textarea", actions: "SKE_actions", primary: "SKE_primary", ghost: "SKE_ghost", msg: "SKE_msg", warn: "SKE_warn", empty: "SKE_empty" };

    const NS = "settings.skill-editor";
    const zh = {
      nav: "技能编辑器",
      loading: "正在读取技能…",
      error: "暂时无法读取技能。",
      retry: "重试",
      empty: "暂无技能。",
      descLabel: "description",
      bodyLabel: "正文（SKILL.md 正文部分）",
      save: "保存",
      saving: "保存中…",
      cancel: "取消",
      saved: "已保存 ✓",
      bundledWarn: "这是一个系统/内置技能（不可编辑）。如需修改，请在本地 ~/.dsh/skills 下新建同名技能，或改用本地副本。",
      loadFailed: "技能内容加载失败。",
      opFailed: "操作失败：",
      reopen: "重新载入",
      nameLabel: "name",
    };
    const en = {
      nav: "Skill Editor",
      loading: "Reading skills…",
      error: "Skills are temporarily unavailable.",
      retry: "Retry",
      empty: "No skills.",
      descLabel: "description",
      bodyLabel: "Body (SKILL.md content)",
      save: "Save",
      saving: "Saving…",
      cancel: "Cancel",
      saved: "Saved ✓",
      bundledWarn: "This is a bundled / built-in skill (read-only). To edit it, create a same-named local skill under ~/.dsh/skills instead.",
      loadFailed: "Failed to load skill content.",
      opFailed: "Operation failed: ",
      reopen: "Reload",
      nameLabel: "name",
    };

    const identity = (value) => value;
    const codec = (symbol) => ({ mode: "strict", typeSymbol: symbol, schema: { parse: identity } });
    const CONTRIBUTION = {
      package: "dsh-skill-editor",
      descriptors: [
        { id: "dsh-skill-editor#skillEditor/list", service: "skillEditor", namespace: "skillEditor", method: "list", invocation: { kind: "direct" }, parameters: [{ name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: codec("dsh-skill-editor#sessionId") }], result: codec("dsh-skill-editor#ListResult") },
        { id: "dsh-skill-editor#skillEditor/content", service: "skillEditor", namespace: "skillEditor", method: "content", invocation: { kind: "direct" }, parameters: [{ name: "name", wire: "name", source: "json", codec: codec("dsh-skill-editor#SkillName") }, { name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: codec("dsh-skill-editor#sessionId") }], result: codec("dsh-skill-editor#SkillContent") },
        { id: "dsh-skill-editor#skillEditor/saveContent", service: "skillEditor", namespace: "skillEditor", method: "saveContent", invocation: { kind: "direct" }, parameters: [{ name: "name", wire: "name", source: "json", codec: codec("dsh-skill-editor#SkillName") }, { name: "payload", wire: "payload", source: "json", codec: codec("dsh-skill-editor#SavePayload") }, { name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: codec("dsh-skill-editor#sessionId") }], result: codec("dsh-skill-editor#SaveResult") },
      ],
    };

    function EditorCard({ skill, t, callRemote }) {
      const [open, setOpen] = react.useState(false);
      const [state, setState] = react.useState({ status: "idle" });
      const [desc, setDesc] = react.useState("");
      const [body, setBody] = react.useState("");
      const [busy, setBusy] = react.useState(false);
      const [msg, setMsg] = react.useState(null);

      const load = react.useCallback(() => {
        setState({ status: "loading" });
        Promise.resolve()
          .then(() => callRemote("content", skill.name))
          .then((res) => {
            if (res === null || res === undefined) { setState({ status: "missing" }); return; }
            setDesc(res.description || "");
            setBody(res.body || "");
            setState({ status: "ready", res });
          })
          .catch((e) => setState({ status: "err", error: String(e && e.message || e) }));
      }, [skill.name, callRemote]);

      const onToggle = () => {
        const next = !open;
        setOpen(next);
        if (next && state.status === "idle") load();
      };

      const onSave = () => {
        setBusy(true);
        setMsg(null);
        Promise.resolve()
          .then(() => callRemote("saveContent", skill.name, { name: skill.name, description: desc, body }))
          .then(() => setMsg({ kind: "ok", text: t("saved") }))
          .catch((e) => setMsg({ kind: "err", text: t("opFailed") + (e && e.message || e) }))
          .finally(() => setBusy(false));
      };

      const bundled = skill.bundled === true;
      return react_jsx_runtime.jsxs("li", { className: c.card, children: [
        react_jsx_runtime.jsx("button", { type: "button", className: c.cardHeader, onClick: onToggle, children: [
          react_jsx_runtime.jsx("span", { className: c.cardTitle, children: skill.name }),
          react_jsx_runtime.jsx("span", { className: c.tag, "data-bundled": bundled, children: bundled ? "内置" : (skill.scope && skill.scope.kind === "workspace" ? "工作区" : "全局") }),
        ]}),
        open ? react_jsx_runtime.jsxs("div", { className: c.cardBody, children: [
          bundled ? react_jsx_runtime.jsx("div", { className: c.warn, children: t("bundledWarn") }) : null,
          state.status === "loading" ? react_jsx_runtime.jsx("p", { className: c.msg, children: t("loading") })
          : state.status === "missing" ? react_jsx_runtime.jsx("p", { className: c.msg, children: t("loadFailed") })
          : state.status === "err" ? react_jsx_runtime.jsxs("div", { className: c.actions, children: [
              react_jsx_runtime.jsx("p", { className: c.msg, children: t("error") }), react_jsx_runtime.jsx("button", { type: "button", className: c.ghost, onClick: load, children: t("reopen") }),
            ]})
          : react_jsx_runtime.jsxs(react.Fragment, { children: [
              react_jsx_runtime.jsxs("div", { className: c.field, children: [
                react_jsx_runtime.jsx("label", { className: c.label, children: t("nameLabel") }),
                react_jsx_runtime.jsx("input", { className: c.input, value: skill.name, readOnly: true, disabled: true }),
              ]}),
              react_jsx_runtime.jsxs("div", { className: c.field, children: [
                react_jsx_runtime.jsx("label", { className: c.label, children: t("descLabel") }),
                react_jsx_runtime.jsx("textarea", { className: c.textarea, style: { minHeight: "60px" }, value: desc, onChange: (e) => setDesc(e.target.value), disabled: bundled }),
              ]}),
              react_jsx_runtime.jsxs("div", { className: c.field, children: [
                react_jsx_runtime.jsx("label", { className: c.label, children: t("bodyLabel") }),
                react_jsx_runtime.jsx("textarea", { className: c.textarea, value: body, onChange: (e) => setBody(e.target.value), disabled: bundled }),
              ]}),
              react_jsx_runtime.jsxs("div", { className: c.actions, children: [
                react_jsx_runtime.jsx("button", { type: "button", className: c.primary, disabled: bundled || busy, onClick: onSave, children: busy ? t("saving") : t("save") }),
                react_jsx_runtime.jsx("button", { type: "button", className: c.ghost, disabled: busy, onClick: () => setOpen(false), children: t("cancel") }),
              ]}),
              msg ? react_jsx_runtime.jsx("p", { className: c.msg, "data-kind": msg.kind, children: msg.text }) : null,
            ]}),
        ]}) : null,
      ]});
    }

    const inject = ["slots", "locale", "remote", "sessions"];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), "ui-skill-editor: dictionaries");
      const t = ctx.locale.bind(NS);
      const mount = ctx.remote.$mount(CONTRIBUTION);
      const currentSessionId = () => { try { return ctx.get("sessions").currentProvideInfo.getSnapshot().sessionId; } catch { return undefined; } };
      const callRemote = async (method, ...args) => {
        await mount;
        const remote = ctx.get("remote.skillEditor");
        const result = await remote[method](...args);
        if (!result.ok) throw new Error("skillEditor." + method + " failed: " + (result.error && (result.error.code || result.error.message)));
        return result.value;
      };

      const EditorSection = (props) => {
        const [query, setQuery] = react.useState("");
        const [listState, setListState] = react.useState({ status: "loading" });
        const [request, setRequest] = react.useState(0);
        react.useEffect(() => {
          // 不依赖注入的 listSkills；直接内部调用，最稳妥。
          setListState({ status: "loading" });
          Promise.resolve().then(() => callRemote("list", currentSessionId())).then((snapshot) => setListState({ status: "ready", skills: snapshot.skills || [] })).catch((e) => setListState({ status: "err", error: String(e && e.message || e) }));
        }, [request]);
        const q = (query || "").trim().toLowerCase();
        const skills = (listState.status === "ready" ? listState.skills : []).filter((s) => !q || s.name.toLowerCase().includes(q));
        return react_jsx_runtime.jsxs("div", { className: c.section, children: [
          react_jsx_runtime.jsxs("div", { className: c.actions, children: [
            react_jsx_runtime.jsx("input", { className: c.input, placeholder: t("nav"), value: query, onChange: (e) => setQuery(e.target.value), style: { maxWidth: "280px" } }),
            listState.status === "err" ? react_jsx_runtime.jsx("button", { type: "button", className: c.ghost, onClick: () => setRequest((n) => n + 1), children: t("retry") }) : null,
          ]}),
          listState.status === "loading" ? react_jsx_runtime.jsx("p", { className: c.msg, children: t("loading") })
          : listState.status === "err" ? react_jsx_runtime.jsx("p", { className: c.msg, children: t("error") })
          : skills.length === 0 ? react_jsx_runtime.jsx("p", { className: c.empty, children: t("empty") })
          : react_jsx_runtime.jsx("ul", { style: { listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "10px" }, children: skills.map((s) => react_jsx_runtime.jsx(EditorCard, { skill: s, t, callRemote }, s.name + (s.scope && s.scope.kind === "workspace" ? "@ws" : ""))) }),
        ]});
      };

      ctx.slots.inject("settings.section", () => ctx.slots.register({
        name: "settings.section",
        id: "skill-editor",
        order: 16.8,
        label: () => t("nav"),
        locale: NS,
        inject: () => ({}),
      }, (props) => react_jsx_runtime.jsx(EditorSection, { ...props, t })));
    }

    exports.NS = NS;
    exports.apply = apply;
    exports.inject = inject;
    return exports;
  },
});
