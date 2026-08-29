// dsh-skill-editor — host 半区（完全独立，不依赖任何第三方技能插件）。
//
// 一个 Typert 远程服务（"skillEditor"），对外暴露：
//   - list()            列出所有可编辑技能（区分 local / bundled / workspace）
//   - content()         读取某个技能的 SKILL.md（返回 frontmatter 与正文分离）
//   - saveContent()     写回某个技能的 frontmatter 和/或正文（本地技能；bundled 只读）
//
// 技能即明文文件：<root>/<name>/SKILL.md 或 <root>/<name>.md。
// 本插件完全用 node:fs 读写，不走第三方包的内部逻辑，重启后热刷新。
//
// 安全分级（与用户约定）：
//   - 本地技能（~/.dsh/skills、~/.agents/skills、工作区 .dsh/skills）：可改，无提示。
//   - 系统自带技能（bundled / 插件内嵌，无对应可写文件）：只读，前端会显示风险提示。

import { mkdir, readFile, writeFile, readdir, stat } from "node:fs/promises";
import { basename, dirname, join, resolve as resolvePath } from "node:path";
import { homedir } from "node:os";
import { z } from "zod";

export const name = "dsh-skill-editor";
export const inject = ["typert", "skills", "sessions"];

// ── root 解析 ───────────────────────────────────────────────────────────
function dshHome() {
    return process.env.DSH_HOME || join(homedir(), ".dsh");
}
function agentsHome() {
    return process.env.DSH_AGENTS_HOME || join(homedir(), ".agents");
}
/** 返回 [root, source] 列表；source ∈ {"user-dsh","user-agents"}。项目根动态扫描由 list() 补充。 */
function userRoots() {
    return [
        { path: join(dshHome(), "skills"), source: "user-dsh" },
        { path: join(agentsHome(), "skills"), source: "user-agents" },
    ];
}

// ── frontmatter 解析（轻量版，足够分离 name/description/正文）────────
// 只解析 "---" 之间的行，读取 name 与 description，正文是其后内容。
function parseFrontmatter(raw) {
    const lines = raw.split("\n");
    if (lines[0]?.trim() !== "---") return undefined;
    let end = -1;
    for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim() === "---") { end = i; break; }
    }
    if (end === -1) return undefined;
    const meta = {};
    for (let i = 1; i < end; i++) {
        const m = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
        if (m) meta[m[1]] = m[2].trim();
    }
    const body = lines.slice(end + 1).join("\n").trim();
    return { name: meta.name, description: meta.description ?? "", body, meta };
}

/** 把 frontmatter 重新拼回（保留其它字段）。body 语义内容应已 trim。 */
function rebuildFrontmatter(meta, body) {
    const lines = ["---"];
    for (const [k, v] of Object.entries(meta)) {
        lines.push(k + ": " + v);
    }
    lines.push("---", "");
    if (body) lines.push(body.trim());
    return lines.join("\n") + "\n";
}

// ── 目录扫描：找出所有 .md 技能文件 ──────────────────────────────────
async function scanDir(dir, projectRoot, source, depth, maxDepth, out) {
    let items;
    try {
        items = await readdir(dir, { withFileTypes: true });
    }
    catch {
        return; // 目录不存在
    }
    for (const item of items) {
        if (item.name.startsWith(".") || item.name === "node_modules") continue;
        const full = join(dir, item.name);
        if (item.isDirectory()) {
            if (item.name.endsWith(".disabled")) continue;
            // 目录束技能：内含 SKILL.md
            const skillFile = join(full, "SKILL.md");
            try {
                const info = await stat(skillFile);
                if (info.isFile()) {
                    const raw = await readFile(skillFile, "utf8");
                    const parsed = parseFrontmatter(raw);
                    out.push({
                        name: parsed?.name || item.name,
                        description: parsed?.description || "",
                        path: skillFile,
                        kind: "dir",
                        projectRoot,
                        source,
                        bundled: false,
                        raw,
                    });
                    // 目录束不下钻
                    continue;
                }
            }
            catch { /* 非技能目录 */ }
            if (depth < maxDepth) await scanDir(full, projectRoot, source, depth + 1, maxDepth, out);
        }
        else if (item.isFile() && item.name.endsWith(".md")) {
            const raw = await readFile(full, "utf8");
            const parsed = parseFrontmatter(raw);
            out.push({
                name: parsed?.name || item.name.slice(0, -3),
                description: parsed?.description || "",
                path: full,
                kind: "flat",
                projectRoot,
                source,
                bundled: false,
                raw,
            });
        }
        // 其它文件忽略
    }
}

/** 列出所有本地可写技能。 */
async function collectFiles() {
    const out = [];
    for (const root of userRoots()) {
        await scanDir(root.path, undefined, root.source, 0, 8, out);
    }
    return out;
}

// ── schema ──────────────────────────────────────────────────────────────
const scopeSchema = z.object({
    kind: z.enum(["global", "workspace"]),
    path: z.string().optional(),
    label: z.string().optional(),
});
const skillSummarySchema = z.object({
    name: z.string(),
    description: z.string(),
    provider: z.string(),
    source: z.string(),
    bundled: z.boolean(),
    scope: scopeSchema.optional(),
    path: z.string().optional(),
});
const listResultSchema = z.object({ skills: z.array(skillSummarySchema) });
const skillContentSchema = z
    .object({
        name: z.string(),
        description: z.string(),
        body: z.string(),
        content: z.string(),
        provider: z.string(),
        bundled: z.boolean(),
        path: z.string().optional(),
    })
    .nullable();
const savePayloadSchema = z.object({
    name: z.string(),
    description: z.string().optional(),
    body: z.string().optional(),
    content: z.string().optional(),
});
const saveResultSchema = z.object({ name: z.string(), ok: z.boolean() });

/** 注册到 API 网关的类型化 wire 描述符。 */
const MANIFEST = {
    package: "dsh-skill-editor",
    face: "host",
    schemas: [],
    invocations: [
        {
            id: "dsh-skill-editor#skillEditor/list",
            service: "skillEditor",
            namespace: "skillEditor",
            method: "list",
            invocation: { kind: "direct" },
            parameters: [{ name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: { mode: "src-json" } }],
            result: { mode: "strict", typeSymbol: "dsh-skill-editor#ListResult", schema: listResultSchema },
        },
        {
            id: "dsh-skill-editor#skillEditor/content",
            service: "skillEditor",
            namespace: "skillEditor",
            method: "content",
            invocation: { kind: "direct" },
            parameters: [
                { name: "name", wire: "name", source: "json", codec: { mode: "src-json" } },
                { name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: { mode: "src-json" } },
            ],
            result: { mode: "strict", typeSymbol: "dsh-skill-editor#SkillContent", schema: skillContentSchema },
        },
        {
            id: "dsh-skill-editor#skillEditor/saveContent",
            service: "skillEditor",
            namespace: "skillEditor",
            method: "saveContent",
            invocation: { kind: "direct" },
            parameters: [
                { name: "name", wire: "name", source: "json", codec: { mode: "src-json" } },
                { name: "payload", wire: "payload", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skill-editor#SavePayload", schema: savePayloadSchema } },
                { name: "sessionId", wire: "sessionId", source: "json", acceptsUndefined: true, codec: { mode: "src-json" } },
            ],
            result: { mode: "strict", typeSymbol: "dsh-skill-editor#SaveResult", schema: saveResultSchema },
        },
    ],
};

// ── 远程服务实例 ────────────────────────────────────────────────────────
import { TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";

class SkillEditorService extends TypertRemoteService {
    constructor(ctx) {
        super(ctx, "skillEditor");
        // 列表缓存（简单起见每次实时扫）
    }
    /** 对动态 harness 上下文（sessions/agents/typert）的无类型访问桥。 */
    get C() {
        return this.ctx;
    }

    async list(_sessionId) {
        try {
            const files = await collectFiles.call(this);
            const skills = files.map((f) => ({
                name: f.name,
                description: f.description,
                provider: "filesystem",
                source: f.source,
                bundled: f.bundled,
                path: f.path,
                ...(f.projectRoot === undefined
                    ? {}
                    : { scope: { kind: "workspace", path: f.projectRoot } }),
            }));
            // 把注册表里可见的 bundled/plugin 技能也列出来（只读标识）。
            const registry = this.C.get("skills");
            if (registry !== undefined && typeof registry.list === "function") {
                try {
                    const live = await registry.list({ cwd: undefined });
                    for (const s of live) {
                        if (skills.some((e) => e.name === s.name)) continue;
                        skills.push({
                            name: s.name,
                            description: s.description ?? "",
                            provider: s.provider ?? "bundled",
                            source: s.source ?? "bundled",
                            bundled: !(s.path || s.resourceBase),
                            path: s.path,
                        });
                    }
                }
                catch { /* 忽略注册表故障 */ }
            }
            console.error("[dsh-skill-editor] list() 返回", skills.length, "个技能:", skills.map((s) => s.name).join(", "));
            return { skills };
        }
        catch (e) {
            console.error("[dsh-skill-editor] list() 抛出异常:", e && e.message ? e.message : String(e));
            throw e;
        }
    }

    async content(name, _sessionId) {
        const files = await collectFiles.call(this);
        const entry = files.find((f) => f.name === name);
        if (entry !== undefined) {
            const parsed = parseFrontmatter(entry.raw);
            return {
                name: entry.name,
                description: parsed?.description ?? "",
                body: parsed?.body ?? "",
                content: entry.raw,
                provider: "filesystem",
                bundled: false,
                path: entry.path,
            };
        }
        // 注册表里的（bundled / 插件内嵌）技能：展示全文，但 bundled 不可保存。
        const registry = this.C.get("skills");
        if (registry !== undefined && typeof registry.get === "function") {
            try {
                const skill = await registry.get(name, { cwd: undefined });
                if (skill !== undefined) {
                    return {
                        name: skill.name,
                        description: skill.description ?? "",
                        body: skill.content ?? "",
                        content: skill.content ?? "",
                        provider: skill.provider ?? "bundled",
                        bundled: !skill.path,
                        ...(skill.path === undefined ? {} : { path: skill.path }),
                    };
                }
            }
            catch { /* 忽略 */ }
        }
        return null;
    }

    async saveContent(name, payload, _sessionId) {
        const files = await collectFiles.call(this);
        const entry = files.find((f) => f.name === name);
        if (entry === undefined || entry.bundled) {
            throw new Error('技能 "' + name + '" 不可编辑（不存在或为系统/内置技能）');
        }
        const parsed = parseFrontmatter(entry.raw) ?? { meta: { name, description: "" }, body: "" };
        const meta = { ...parsed.meta };
        // 正文：显式传入的 body/content 优先；否则保留当前正文，绝不因只改简介而清空。
        const nextBody =
            payload.body !== undefined && typeof payload.body === "string"
                ? payload.body
                : payload.content !== undefined && typeof payload.content === "string"
                  ? payload.content
                  : parsed.body;
        if (typeof payload.description === "string") meta.description = payload.description;
        await mkdir(dirname(entry.path), { recursive: true });
        await writeFile(entry.path, rebuildFrontmatter(meta, nextBody), "utf8");
        return { name, ok: true };
    }
}

export function apply(ctx) {
    try {
        new SkillEditorService(ctx);
        console.error("[dsh-skill-editor] SkillEditorService 已实例化, service=skillEditor");
        // 必须把调用描述符注册进 typert，否则前端 remote.skillEditor 无法建连。
        ctx.effect(() => {
            const r = ctx.typert.register(MANIFEST);
            console.error("[dsh-skill-editor] ctx.typert.register 已调用, 返回:", r === undefined ? "undefined" : typeof r);
            return r;
        }, "dsh-skill-editor: typert manifest");
        console.error("[dsh-skill-editor] apply() 完成, 无异常");
    }
    catch (e) {
        console.error("[dsh-skill-editor] apply() 抛出异常:", e && e.message ? e.message : String(e));
        throw e;
    }
}
