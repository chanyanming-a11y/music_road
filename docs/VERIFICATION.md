# Music Road 验证说明

本文是仓库内的验证地图：像用户一样驱动真实应用，并留下可复查的证据。下一位执行者应能在没见过本仓库的情况下，按本文冷启动、诊断、驱动、取证、清理。

产品界面是移动优先的 Web H5。主路径是地球选街 → 街区拍一拍 → 听歌点评 → 我要推荐 → 「我」收藏。

## Launch

验证必须打在**新鲜生产构建**上，不要用 `npm run dev` 的未打包模块当交付证据。

```bash
npm install
npx playwright install chromium
npx tsc --noEmit
npm run build
npm run test:e2e
```

`npm run test:e2e` 会再次执行 `npm run build`，再用 `vite preview` 在 `http://127.0.0.1:43173/music_road/` 伺服 `dist/`。Vite `base` 必须保持 `/music_road/`。

就绪标准：preview 对 `/music_road/` 返回应用壳，页面出现 `MUSIC ROAD`。只看到端口在听不算就绪。

本地手工预览可用：

```bash
npm run preview   # http://127.0.0.1:43123/music_road/
```

手工预览和 E2E preview 端口不同，避免互相抢。

应用状态在浏览器 `localStorage` 键 `music-road-state-v1`。E2E 每次打开前会清空存储，从种子状态起步：1 张券，收藏里已有「我推荐的 / 我点夯的 / 我点拉的」种子曲。

结束：Playwright 自己关掉它拉起的 preview。不要按进程名杀无关服务。

## Doctor

在怀疑实例不对时，先做只读检查：

1. `npx tsc --noEmit` 必须真正检查到 `src/App.tsx`，不能是 0 files 的空跑。
2. `dist/index.html` 存在，且资源路径带 `/music_road/`。
3. `curl -sf http://127.0.0.1:43173/music_road/` 返回 HTML。
4. 打开页面后 `html[data-theme]` 为 `swiss | mono | afternoon | dusk | obsidian` 之一。
5. 页面上没有 `A` / `B` / `C` 主题按钮。
6. 当前驱动的必须是本轮 `vite preview`，不要复用别人的旧 `dist`。

## Drive

优先用角色和可见文案，其次用稳定 class。

| 用户动作 | 稳定把手 |
| --- | --- |
| 看地球首页 | 标题「先选一条街，再走进人群。」 |
| 看地球信标标签 | `.globe-canvas` 的 `data-globe-labels`，只含双语地名 |
| 进街区 | 「进入街区 / ENTER ROAD」；或双击地球信标 / 任意球面坐标 |
| 选全球街区 | 区域胶囊「全部 / 亚洲 / 欧洲 / 美洲 / 澳非」与底部街道芯片 |
| 回地球 | 「← 退出街区 / GLOBE」 |
| 看规则 | 顶栏「券」按钮，对话框「听歌规则」 |
| 拍一拍 | 双击 `.street-canvas` 上的路人，出现 `.greet-card` |
| 打开收藏 | 底栏「我」 |
| 打开推荐 | 收藏页「我要推荐」 |
| 提交推荐 | 「送出推荐」 |
| 打开收藏详情 | 再点当前列表行，或点封面 |

时间相关场景用 Playwright `page.clock`：

- 清晨 swiss：`2027-01-01T23:00:00.000Z`（东京 08:00）
- 夜晚 obsidian：`2027-01-02T13:00:00.000Z`（东京 22:00）

默认聚焦街道是东京下北泽，`Asia/Tokyo`。

外部网络：stub `https://itunes.apple.com/**`、`*.mzstatic.com` 封面、`audio-ssl.itunes.apple.com` 试听。本地曲库足够跑推荐流；试听失败会回落到店内节拍。

核心 spec：

- `e2e/home-globe.spec.ts` — 地球、清晨/夜晚主题、无手动切换、规则浮层
- `e2e/global-globe.spec.ts` — 全球街区筛选、跨洲进街、任意坐标进街、双击信标、地球标签仅双语地名
- `e2e/street-pat.spec.ts` — 拍一拍卡片不透明度与按钮不被裁切
- `e2e/collection.spec.ts` — skiper24 分类、封面换色、详情抽屉、禁用旧称
- `e2e/recommend.spec.ts` — 我要推荐、语音/手写、券 +1

两个 project 都要绿：

- `desktop`：`1280×800`，页面内是 390px iPhone 壳
- `mobile-h5`：`390×844`，触摸，全宽 H5

## Evidence

每条证明都要包含**用户动作**和**结果状态**，不能只交一张最终截图。

每个 PR 至少附：

1. 清晨 `swiss` 地球/首页，时钟徽章可见
2. 夜晚 `obsidian` 地球/首页，时钟徽章可见
3. 街区拍一拍卡片：磨砂可读，底部按钮完整
4. 「我」从第 1 首切到第 2 首后，整页背景色已变
5. 「我要推荐」理由编辑态：文字、语音按钮、手写画布都在

命令证据：

```bash
npx tsc --noEmit
npm run build
npm run test:e2e
```

失败时保留 `trace: 'retain-on-failure'` 的 Playwright trace，以及 `playwright-report/`。这些目录不入库。

通过标准：上述命令退出码 0，Desktop 与 Mobile H5 全部 spec 通过。内部 setter、直接改 `localStorage` 业务字段、或只打开某个测试专用页，都不算用户路径证明。

Mock 只允许挡在生产边界外：iTunes Search、封面 CDN、试听音频。主题、券、列表、抽屉必须走真实 UI。

## PR 验证 CI

指向 `main` 的 PR 会自动触发 GitHub Actions 工作流 [`.github/workflows/pr-verify.yml`](../.github/workflows/pr-verify.yml)。也可在仓库 Actions 页面对该工作流做 `workflow_dispatch`。

自动检查顺序：

1. `npm ci`
2. `npx tsc --noEmit`
3. `npm run build`
4. `npx playwright install --with-deps chromium`
5. `npm run test:e2e`（Desktop 与 Mobile H5，当前 10 条用例 × 2 视口）

通过标准与本地相同：上述步骤退出码 0，Desktop 与 Mobile H5 全部 E2E 通过。CI 使用 Node 22 与 npm 依赖缓存；Playwright Chromium 每次按 `--with-deps` 安装，保证 runner 上依赖完整。

失败时工作流会上传 artifact `playwright-report`（保留 7 天），内容包括：

- `playwright-report/`：HTML report
- `test-results/`：失败截图，以及 `trace: 'retain-on-failure'` 留下的 Playwright trace

打开该 PR 对应的 GitHub Actions run，在页面底部 **Artifacts** 下载 `playwright-report`。本地复现仍按本文 Launch / Evidence 的命令跑新鲜构建。

不要改现有 `main` 的 GitHub Pages 部署工作流 `.github/workflows/deploy.yml`。

## Cleanup

- 只关闭本轮启动的 preview / 浏览器。
- 清掉一次性 `localStorage` 可以，但不要删截图、trace、HTML report。
- 不要把 `playwright-report/`、`test-results/`、`blob-report/` 提交进 git。

## 功能 × 视口矩阵

| 功能 | Desktop 1280×800 | Mobile H5 390×844 | 证明 |
| --- | --- | --- | --- |
| 地球首页与当地时钟 | 390px 壳内可见 | 全宽可见 | `data-theme`、时钟徽章、无 A/B/C |
| 地球信标标签 | 仅双语地名 | 仅双语地名 | `data-globe-labels` 含 `东京 TOKYO`，无 `HH:MM` 与时段 |
| 全球街区与任意坐标 | 巴黎/纽约/悉尼等可进街 | 巴黎/纽约/悉尼等可进街 | 区域筛选、芯片、球面点击后出现可进入街区 |
| 清晨 swiss / 夜晚 obsidian | 两套主题可区分 | 两套主题可区分 | 冻结时钟后的徽章与主题 |
| 听歌规则浮层 | 三行规则完整 | 三行规则完整 | 点击「券」 |
| 进街与拍一拍卡片 | 按钮不被视口裁切 | 按钮不被视口裁切 | 背景 alpha ≥ 0.85，计算后的 `backdrop-filter` 含 `blur(`，卡片 opacity 为 1，`button.bottom <= viewport - 4` |
| 「我」分类与封面换色 | 三枚分类同一行 | 三枚分类同一行 | 切歌后 `.collection` 背景色变化 |
| 收藏详情抽屉 | 沿途评价 + 永久删除 | 沿途评价 + 永久删除 | 页面无「漂流瓶」「瓶子」 |
| 我要推荐 | 理由编辑 + 券 +1 | 理由编辑 + 券 +1 | 语音按钮与手写画布可交互 |

## 功能或护栏变化时怎么加断言

1. 先改用户能看见的行为，再补对应 `e2e/*.spec.ts`。
2. 新断言必须在 Desktop 与 Mobile H5 两个 project 都成立。
3. 时间相关用 `page.clock`，网络相关 stub 外链，避免靠真实 iTunes 或真实此刻。
4. 视觉护栏写成可计算的事实：主题属性、计算色、alpha、bounding box，不要只 `toBeVisible`。
5. 同步改本文件的矩阵和把手表。
6. 不要为了让测试变绿而放松护栏。前置种子不够时，让旅程失败并写明原因。
7. 再跑一遍新鲜构建三连：`npx tsc --noEmit && npm run build && npm run test:e2e`。
