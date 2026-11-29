// HostelSaathi – Post-Deployment Smoke Test for https://hostelsaathi.binakamke.com/
// Run AFTER manual upload to Hostinger: node post_deploy_smoke_test.mjs
import https from 'node:https';

const BASE = 'https://hostelsaathi.binakamke.com';

function check(path, expectedStatuses = [200]) {
  return new Promise((resolve) => {
    const start = Date.now();
    https.get(`${BASE}${path}`, { timeout: 10000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        const pass = expectedStatuses.includes(res.statusCode);
        console.log(`[${pass ? 'PASS' : 'FAIL'}] GET ${path} -> HTTP ${res.statusCode} (${Date.now() - start}ms)`);
        resolve({ path, status: res.statusCode, pass });
      });
    }).on('error', (err) => {
      console.log(`[FAIL] GET ${path} -> ${err.message}`);
      resolve({ path, status: 0, pass: false, error: err.message });
    });
  });
}

(async () => {
  console.log(`Testing ${BASE} ...`);
  const checks = await Promise.all([
    check('/', [200]),
    check('/explore', [200]),
    check('/api/hostels/list.php', [200]),
    check('/api/search/hostels.php?city=Lucknow', [200]),
    check('/.env', [403, 404]),
    check('/config/database.php', [403, 404]),
    check('/uploads/test.php', [403, 404]),
  ]);
  const passed = checks.filter((c) => c.pass).length;
  console.log(`\nSummary: ${passed}/${checks.length} passed`);
  process.exit(passed === checks.length ? 0 : 1);
})();
