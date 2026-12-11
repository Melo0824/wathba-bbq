import { readFile } from 'node:fs/promises';

async function main() {
  const [projectRef, tokenFile, ...sqlFiles] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/i.test(projectRef || '') || !tokenFile || !sqlFiles.length) {
    throw new Error('用法：node scripts/apply-sql.mjs <projectRef> <tokenFile> <sqlFile...>');
  }
  const token = (await readFile(tokenFile, 'utf8')).trim();
  if (!token) throw new Error('令牌文件为空');
  const endpoint = 'https://api.supabase.com/v1/projects/' + projectRef + '/database/query';
  for (const file of sqlFiles) {
    const query = await readFile(file, 'utf8');
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    console.log(file + ' — HTTP ' + response.status);
    if (!response.ok) {
      const detail = (await response.text()).replaceAll(token, '[已隐藏]');
      throw new Error('执行 SQL 失败：' + detail);
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
