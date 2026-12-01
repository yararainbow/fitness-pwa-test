const el = id => document.getElementById(id);
const storageKey = 'training-github-probe-1';
function showLocal() {
  el('local').textContent = localStorage.getItem(storageKey) ? '本机已保存模拟提踵 1 组' : '今天还没有模拟打卡';
}
showLocal();
el('save').onclick = () => {
  if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, crypto.randomUUID());
  showLocal();
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
  el('offline').textContent = '已准备好离线打开';
}).catch(() => { el('offline').textContent = '离线资源准备失败，请联网重试'; });
async function sync(upload) {
  const repo = el('repo').value.trim();
  const token = el('key').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) throw Error('请填写测试仓库和授权信息');
  const id = localStorage.getItem(storageKey);
  if (upload && !id) throw Error('请先完成一次本机模拟打卡');
  const base = 'https://api.github.com/repos/' + repo;
  const headers = {Authorization:'Bearer ' + token, Accept:'application/vnd.github+json'};
  const request = (url, options = {}) => fetch(url, {headers, cache:'no-store', redirect:'error', ...options});
  const meta = await request(base);
  if (!meta.ok || (await meta.json()).private !== true) throw Error('请确认测试仓库为私有，且令牌有权访问');
  const folder = base + '/contents/pwa-test-v1';
  if (upload) {
    const url = folder + '/' + id + '.json';
    const payload = JSON.stringify({id, exercise:'mock-calf-raise', sets:1});
    const existing = await request(url);
    if (existing.status === 404) {
      const result = await request(url, {method:'PUT', body:JSON.stringify({message:'Save synthetic check-in',content:btoa(payload)})});
      if (!result.ok) throw Error('写入失败，请确认测试仓库已初始化且有写入权限');
    } else if (!existing.ok) throw Error('读取测试记录失败');
    const check = await request(url);
    if (!check.ok || atob((await check.json()).content) !== payload) throw Error('云端回读不一致');
    return '云端已验证 · 模拟提踵 1 组 · 编号 ' + id.slice(0,8);
  }
  const list = await request(folder);
  if (!list.ok) throw Error('尚未读到云端测试记录');
  const entries = (await list.json()).filter(e => /^[a-f0-9-]{36}\.json$/.test(e.name));
  const results = [];
  for (const entry of entries.slice(-10)) {
    const response = await request(folder + '/' + entry.name);
    if (!response.ok) throw Error('回读失败');
    const record = JSON.parse(atob((await response.json()).content));
    if (record.exercise === 'mock-calf-raise' && record.sets === 1 && record.id + '.json' === entry.name) results.push(record.id.slice(0,8));
  }
  return results.length ? '云端模拟提踵 1 组 · 编号 ' + results.join('、') : '没有有效模拟记录';
}
for (const action of ['push','pull']) el(action).onclick = async () => {
  el('push').disabled = el('pull').disabled = true;
  try { el('status').textContent = await sync(action === 'push'); }
  catch (error) { el('status').textContent = error.message; }
  finally { el('push').disabled = el('pull').disabled = false; }
};
