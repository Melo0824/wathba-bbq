import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

async function verify() {
  const [url, anonKey] = process.argv.slice(2);
  if (!url || !anonKey) throw new Error('用法：node scripts/verify.mjs <url> <anonKey>');
  const base = new URL('/rest/v1/', url);
  const headers = { apikey: anonKey, 'Content-Type': 'application/json' };
  if (!anonKey.startsWith('sb_publishable_')) headers.Authorization = 'Bearer ' + anonKey;
  async function rest(path, options = {}) {
    const response = await fetch(new URL(path, base), {
      ...options, headers: { ...headers, ...options.headers }
    });
    if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + await response.text());
    return response;
  }

  for (const section of ['purchase', 'gear', 'self']) {
    const response = await rest('items?select=id&section=eq.' + section, {
      method: 'HEAD', headers: { Prefer: 'count=exact' }
    });
    const count = response.headers.get('content-range')?.match(/\/(\d+)$/);
    assert.ok(count, '缺少精确计数：' + section);
    console.log(section + ' = ' + count[1]);
  }

  const [category] = await (await rest('categories?select=id,section&limit=1')).json();
  assert.ok(category, '请先执行 seed.sql 以创建分类');
  const id = randomUUID();
  const target = 'items?id=eq.' + id;
  const representation = { Prefer: 'return=representation' };
  let inserted = false;
  try {
    const response = await rest('items', {
      method: 'POST', headers: representation,
      body: JSON.stringify({ id, category_id: category.id, section: category.section, name: '临时验证物品' })
    });
    inserted = true;
    const [created] = await response.json();
    assert.equal(created?.id, id);
    const [updated] = await (await rest(target, {
      method: 'PATCH', headers: representation, body: JSON.stringify({ note: '更新验证' })
    })).json();
    assert.equal(updated?.id, id);
    assert.equal(updated.note, '更新验证');
    const [deleted] = await (await rest(target, { method: 'DELETE', headers: representation })).json();
    assert.equal(deleted?.id, id);
    assert.deepEqual(await (await rest(target)).json(), []);
    inserted = false;
  } finally {
    if (inserted) await rest(target, { method: 'DELETE' });
  }
  console.log('PASS：临时物品新增、更新、删除验证通过');
}

verify().catch(error => {
  console.error('FAIL：' + error.message);
  process.exitCode = 1;
});
