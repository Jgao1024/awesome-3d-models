#!/usr/bin/env node
// 为 assets/ 下所有模型自动渲染模型目录内的 preview.png（图库缩略图），并刷新 assets-index.json 。
// 用法：node tools/render_previews.mjs        （自动启动临时本地服务器 + 无头 Chrome，跑完自动关闭）
//       node tools/render_previews.mjs --missing  只渲染还没有 preview.png 的模型
//       node tools/render_previews.mjs <slug>...  只渲染指定模型

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { buildIndex } from './index.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (fs.existsSync(CHROME)) return CHROME;
  const alt = '/Applications/Chromium.app/Contents/MacOS/Chromium';
  if (fs.existsSync(alt)) return alt;
  throw new Error('未找到 Chrome 浏览器，无法自动生成缩略图');
}

async function main() {
  await buildIndex();
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets-index.json'), 'utf8'));
  const args = process.argv.slice(2);
  const missingOnly = args.includes('--missing');
  const slugs = new Set(args.filter((arg) => !arg.startsWith('--')));
  const targets = index.filter((a) => (a.glbUrl || a.srcUrl) &&
    (!missingOnly && !slugs.size || missingOnly && !a.previewUrl || slugs.has(a.slug)));
  if (!targets.length) { console.log('没有可渲染的资产'); return; }

  // 启动本地静态服务（随机可用端口）
  const server = spawn('python3', [path.join(ROOT, 'tools', 'serve.py'), '--port', '0'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'],
  });
  const port = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('服务启动超时')), 8000);
    server.stdout.on('data', (d) => {
      buf += d.toString();
      const m = buf.match(/:(\d+)\//);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
  });

  const dbgPort = 9321 + Math.floor(Math.random() * 500);
  const profile = fs.mkdtempSync(path.join(tmpdir(),'asset-render-'));
  const chrome = spawn(findChrome(), [
    '--headless=new', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`,
    '--no-sandbox', '--disable-dev-shm-usage', '--disable-crash-reporter', '--disable-breakpad',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--disable-features=Vulkan', '--window-size=960,640', 'about:blank',
  ], { stdio: 'ignore' });

  try {
    let page = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${dbgPort}/json`)).json();
        page = list.find((t) => t.type === 'page');
        if (page) break;
      } catch {}
      await sleep(300);
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let idSeq = 0;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    });
    const send = (method, params = {}) => new Promise((res) => {
      const id = ++idSeq;
      const timer = setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); res({ timeout: true, method }); }
      }, 30000);
      pending.set(id, (msg) => { clearTimeout(timer); res(msg); });
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');

    for (const a of targets) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/tools/shot.html?slug=${a.slug}` });
      let ok = false;
      for (let i = 0; i < 60; i++) {
        const r = await send('Runtime.evaluate', { expression: `location.search === '?slug=${a.slug}' && document.title === 'SHOT_READY'`, returnByValue: true });
        if (r.result?.result?.value) { ok = true; break; }
        await sleep(300);
      }
      if (!ok) throw new Error('渲染超时 '+a.slug);
      const r = await send('Runtime.evaluate', { expression: `window.__shotDataUrl`, returnByValue: true });
      const dataUrl = r.result?.result?.value || '';
      const base64 = dataUrl.split(',')[1];
      const outPath = path.join(ROOT, 'assets', a.slug, 'preview.png');
      fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
      console.log('✅ 已生成图库图片:', path.relative(ROOT, outPath));
    }
    ws.close();
  } finally {
    chrome.kill('SIGKILL');
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
    server.kill('SIGKILL');
  }

  await buildIndex();
  console.log('🎉 图库缩略图与索引已全部更新');
}

main().catch((e) => { console.error(e); process.exit(1); });
