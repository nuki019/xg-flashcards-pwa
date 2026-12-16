# 哈工大 2026 秋《习近平新时代中国特色社会主义思想概论》冲刺闪卡 PWA

面向 **哈工大本部 2026 秋闭卷期末考试（12 月 31 日）** 全面重构的零构建移动优先 PWA，在 `mayuan-flashcards-pwa` 架构基础上针对《习概》学科特点深度升级，可直接覆盖推送至 `nuki019/xg-flashcards-pwa` 保留原访问地址。

在线访问：<https://nuki019.github.io/xg-flashcards-pwa/>

## 核心升级特性

1. **严格对齐本部 1–14 章考纲 + 15–17 章一键扩展开关**：
   - 默认主库 **292 题（0 重复 / 0 错章）**：技巧模板 `6` + 核心主观 `36` + 材料分析 `8` + 辨析防坑 `24` + 互动单/多选 `218`（`118 单选 + 100 多选`，含 25春/26春真题与**新质生产力**热点）。
   - 内置第 15–17 章保底扩展（`+30 题` + 速通板块），默认按不考隐藏；若结课官宣纳入，在首页「⚙️ 章节筛选、15–17章开关与进度备份」中一键勾选即可启用。
2. **刷题前必背 · 基础知识与跨章易混速通（支持 `🕳️ 挖空`）**：
   - 首个板块即 **🔥 跨章易混“之最”与成组数字表**，集中消灭单多选“最本质/最大/首要/基石/晴雨表/2030&2060”失分坑；其余按 4 大板块聚合导论 + 第 1–14 章本部课堂划书精华。
3. **本部全真六大题型模考（3 套正宗原卷 + 随机仿真）**：
   - 还原 **2026 春（南岗校区）**、**2025 秋（哈尔滨丁香人才周）**、**2025 春**三套本部真题原卷，并支持随机仿真组卷（`10单 + 8多 + 2辨 + 2简 + 3论 + 1材料2问`）。
4. **辨析两步闯关 & 材料分析折叠工作台**：
   - 辨析题支持「判对错 → 选核心依据 → 展完整三段解析」两步闯关；
   - 材料分析题支持背景材料折叠查看 + 习概专属三段式答案（`核心定位 / 要点清单 / 实践路径与材料回扣`）。
5. **全局搜题、进度备份 & 100% 兼容马原服务器 AI 判题网关**：
   - 顶部「🔍 搜题」支持按关键词/卡组直达任意题目；支持学习进度 JSON 导入导出；
   - 默认离线「本地采分点秒判」，并完整兼容你马原服务器的 `POST /api/grade`（同源部署自动请求 `/api/grade`，GitHub Pages 访问时在右上角填入服务器地址即可复用同一后端）。

## 单一数据源重建（SSOT）

修改 `scripts/core_*.mjs` 后，只需运行一次构建脚本即可同步更新 `data/cards.js`、`data/cards.json` 和 `data/parse-report.json`：

```powershell
& D:\SnowLuma\node.exe .\scripts\build_data.mjs
```

## 本地预览

```powershell
& D:\SnowLuma\node.exe -e "
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const mime = { '.html':'text/html;charset=utf-8', '.js':'application/javascript;charset=utf-8', '.css':'text/css;charset=utf-8', '.json':'application/json;charset=utf-8', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
http.createServer((req,res)=>{
  const p = path.join('.', req.url==='/'?'index.html':req.url.split('?')[0]);
  if(fs.existsSync(p)&&fs.statSync(p).isFile()){ res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(res); }
  else { res.writeHead(404); res.end('Not Found'); }
}).listen(4174, ()=>console.log('http://127.0.0.1:4174'));
"
```

## 复用马原服务器托管（推荐）

直接将本目录作为静态子路径（例如 `/xigai/`）挂在马原服务器的 Nginx/Caddy 下，并将 `/api/grade` 反代到同一个 `server/ai-proxy.mjs`，前端即可零配置同源调用 AI 判题。
