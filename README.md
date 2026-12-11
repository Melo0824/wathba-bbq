# Al Wathba Lake 家庭烧烤 · 认领清单

免登录、实时同步的家庭活动认领网站：采购/装备认领、各家自带打勾、家庭头像、AA 结算、日程。

- 前端：纯静态（index.html / css / js / content），GitHub Pages 托管
- 后端：Supabase（`supabase/schema.sql`、`supabase/seed.sql`），anon key 公开、RLS 允许持链接者编辑
- 验证：`node scripts/verify.mjs <url> <anonKey>`
