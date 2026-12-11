# Al Wathba Lake 家庭烧烤 · 认领网站 — 规格（Claude 统筹，所有 agent 以此为准）

活动：2026-12-12（周六）15:00–20:30，Al Wathba Lake Camp。4 家、8–9 大人、4–5 小孩。
目标：一个免登录、可分享的网站，各家认领采购/装备任务，避免重复采购与遗漏。

## 架构
- 纯静态前端，GitHub Pages 托管（公开仓库）。无构建步骤。
- 后端 Supabase（Postgres + Realtime）。前端用 supabase-js v2 UMD（jsdelivr，固定版本号）直连，anon key 写在 `config.js`（公开即设计如此）。
- 安全模型 = 拿到链接的人都能编辑（家庭活动）。RLS 开启，anon 角色对本项目表拥有 select/insert/update/delete。
- 头像：前端把上传图片压缩为 ≤160px 的 JPEG/WebP data URL（约 ≤30KB）存进 `families.avatar`；预置头像存为 `preset:<key>`。

## 文件
| 文件 | 负责人 |
|---|---|
| `supabase/schema.sql`（表、RLS、realtime publication，可重复执行） | Codex |
| `supabase/seed.sql`（原清单预置数据，可重复执行、不重复插入） | Codex |
| `js/store.js`（数据层，见下方契约） | Codex |
| `scripts/apply-sql.mjs`（用 Supabase Management API 执行 SQL：`node scripts/apply-sql.mjs <projectRef> <tokenFile> <sqlFile>`） | Codex |
| `.github/workflows/pages.yml`（push main 自动部署 Pages） | Codex |
| `content/copy.js`（`window.BBQ_COPY`：全部中文文案）、`content/avatars.js`（`window.BBQ_AVATARS`：12 个可爱 SVG 头像）、`DESIGN.md`（交互与视觉方案） | Gemini |
| `index.html`、`css/app.css`、`js/app.js`、`config.js` | Claude |

## 数据模型
- `families`：id uuid pk, name text, adults int default 2, kids int default 0, avatar text, color text, sort int, created_at
- `categories`：id uuid pk, section text check in ('purchase','gear','self'), name text, sort int
- `items`：id uuid pk, section text (同上), category_id uuid fk→categories on delete cascade, name text, qty text, note text, family_id uuid null fk→families on delete set null（认领家庭；section='self' 时为空）, done bool default false, done_by uuid[] default '{}'（仅 self：哪些家已备好）, sort int, updated_at timestamptz
- `expenses`：id uuid pk, family_id uuid fk→families on delete cascade, amount numeric(10,2), note text, created_at
- `settings`：key text pk, value jsonb（如 `event` 信息）

## 预置数据
- 4 个家庭：第一家/第二家/第三家/第四家（各 2 大 1 小，可改名），avatar 用 preset:1..4。
- purchase 4 个分类 = 原文四家的分组，53 项，每项 family_id 预分配给对应家庭。
- gear 1 个分类「公共装备」，27 项，全部未认领。
- self 1 个分类「各家庭自行携带」，12 项。

## `js/store.js` 契约（普通 script，挂到 `window.BBQStore`）
```js
const store = BBQStore.create({ url, anonKey });
await store.load();            // -> { families, categories, items, expenses, settings } 均为数组，已按 sort 排序
store.subscribe(fn);           // fn({ table, type: 'INSERT'|'UPDATE'|'DELETE', row, old }) ; 返回 unsubscribe
store.onStatus(fn);            // fn('connecting'|'live'|'offline')
await store.families.add(obj) / .update(id, patch) / .remove(id)   // 都返回写入后的行
await store.categories.add / update / remove
await store.items.add / update / remove
await store.items.claim(id, familyId|null)
await store.items.toggleSelf(id, familyId)   // done_by 中加入/移除
await store.expenses.add / update / remove
await store.settings.set(key, value)
```
所有方法失败时 throw Error(中文可读信息)。

## 验收指标（Claude 负责最终验证）
1. 无需登录，打开链接即可查看和编辑。
2. 手机 390px 宽布局正常，无横向滚动。
3. 两个浏览器同时打开，一边认领，另一边 2 秒内更新。
4. 预置 53 采购 + 27 装备 + 12 自带。
5. 认领/取消认领/完成打勾/新增条目/新增分类/删除/新增家庭/上传头像/选预置头像 全部可用。
6. AA 结算：按实际大人数平摊总垫付，给出"谁付给谁多少"，与手算一致。
7. 一键复制「我家清单」文本。
