#!/usr/bin/env node
/**
 * 第三方 vendored 组件一致性检查
 *
 * 默认（零网络、< 100ms）：比对本地文件哈希与 scripts/vendored.json 里固化的哈希，
 *   发现「组件被改过但没有记录」的情况（手工同步时最容易出错的地方）。
 *
 *   node scripts/check-vendored.js                  只做本地比对，仅警告
 *   node scripts/check-vendored.js --remote         联网查上游是否有新提交
 *   node scripts/check-vendored.js --strict         有漂移时以退出码 1 结束（可用于 CI）
 *   node scripts/check-vendored.js --update         按当前本地文件重算哈希并写回配置
 *                                                   （刻意的本地定制后执行）
 *
 * 哈希按 LF 归一化后计算，不受 git core.autocrlf 影响。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'vendored.json');

const argv = process.argv.slice(2);
const OPT = {
  remote: argv.includes('--remote'),
  strict: argv.includes('--strict'),
  update: argv.includes('--update')
};

function hashFile(absPath) {
  const text = fs.readFileSync(absPath, 'utf8').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function readConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function writeConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', 'utf8');
}

function getJson(url, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': 'check-vendored', Accept: 'application/vnd.github+json' } },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode} ${url}`));
            return;
          }
          try {
            resolve(JSON.parse(body));
          } catch (error) {
            reject(error);
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(timeout, () => req.destroy(new Error('请求超时')));
  });
}

async function checkRemote(name, meta) {
  if (!meta.repo) {
    console.log('  ⏭  未配置上游仓库，跳过联网检查');
    return { ok: true, problems: 0 };
  }
  const base = (meta.commit || '').slice(0, 7);
  try {
    const data = await getJson(
      `https://api.github.com/repos/${meta.repo}/compare/${meta.commit}...HEAD`
    );
    const ahead = data.ahead_by || 0;
    if (ahead === 0) {
      console.log(`  🔎 上游无新提交（仍停在 ${base}）`);
      return { ok: true, problems: 0 };
    }
    console.log(`  🔼 上游有新提交：${ahead} 条（本地固化 ${base} → 上游 HEAD ${String(data.commits && data.commits.length ? data.commits[data.commits.length - 1].sha : '').slice(0, 7)}）`);
    const latest = (data.commits || []).slice(-3);
    latest.forEach((c) => {
      console.log(`     · ${c.sha.slice(0, 7)} ${String(c.commit && c.commit.message ? c.commit.message.split('\n')[0] : '').slice(0, 60)}`);
    });
    console.log('     → 查看 diff：git clone 后对比 4 个文件，或直接看 GitHub compare 页');
    return { ok: false, problems: 1 };
  } catch (error) {
    console.log(`  ⚠️  联网检查失败（不影响本地校验）：${error.message}`);
    return { ok: true, problems: 0 };
  }
}

async function main() {
  const config = readConfig();
  const names = Object.keys(config.components || {});
  if (!names.length) {
    console.log('[check-vendored] 没有配置任何 vendored 组件，跳过');
    return 0;
  }

  let problems = 0;
  let updated = false;

  for (const name of names) {
    const meta = config.components[name];
    const dir = path.join(ROOT, meta.dir);
    const upstream = `上游 ${meta.repo || '未记录'} @ ${(meta.commit || '').slice(0, 7)}`;
    console.log(`\n[check-vendored] ${name}（${upstream}）`);

    if (!fs.existsSync(dir)) {
      console.log(`  ❌ 目录不存在：${meta.dir}`);
      problems += 1;
      continue;
    }

    const files = Object.keys(meta.files || {});
    for (const file of files) {
      const abs = path.join(dir, file);
      if (!fs.existsSync(abs)) {
        console.log(`  ❌ ${file} 缺失`);
        problems += 1;
        continue;
      }
      const actual = hashFile(abs);
      const expected = meta.files[file];
      if (OPT.update) {
        if (actual !== expected) {
          meta.files[file] = actual;
          updated = true;
          console.log(`  ✏️  ${file} 哈希已更新`);
        } else {
          console.log(`  ✅ ${file} 未变化`);
        }
        continue;
      }
      if (actual === expected) {
        console.log(`  ✅ ${file}`);
      } else {
        console.log(`  ⚠️  ${file} 与固化哈希不一致（期望 ${expected.slice(0, 8)}…，实际 ${actual.slice(0, 8)}…）`);
        console.log('      → 若是刻意定制：node scripts/check-vendored.js --update');
        console.log('      → 若是误改：从上游重新拷贝该文件');
        problems += 1;
      }
    }

    // 目录里多出来的文件也提示一下，避免漏拷/漏记录
    const ignored = meta.ignore || [];
    const present = fs.readdirSync(dir).filter((f) => !files.includes(f) && !ignored.includes(f));
    if (present.length) {
      console.log(`  ℹ️  目录内未登记的额外文件：${present.join(', ')}`);
    }

    if (OPT.remote) {
      const result = await checkRemote(name, meta);
      problems += result.problems;
    }
  }

  if (updated) {
    writeConfig(config);
    console.log('\n[check-vendored] vendored.json 已写回');
  }

  console.log('');
  if (problems === 0) {
    console.log('[check-vendored] 全部一致 ✅');
    return 0;
  }
  console.log(`[check-vendored] 发现 ${problems} 处差异 ⚠️${OPT.strict ? '（--strict：退出码 1）' : '（仅提示，未阻断）'}`);
  return OPT.strict ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error('[check-vendored] 执行失败：', error.message || error);
    process.exit(1);
  });
