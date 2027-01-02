# Music Road — Agent Onboarding

移动优先的开放音乐推荐社区。用户先在地球上选街，再走进 28 人街区，拍一拍听歌，必须点评「夯」或「拉」，再用「我要推荐」换券。界面按街道真实 IANA 时区自动切换五段当地时间氛围。

线上：https://chanyanming-a11y.github.io/music_road/  
仓库：https://github.com/chanyanming-a11y/music_road

改代码前先读本文和 [`docs/VERIFICATION.md`](docs/VERIFICATION.md)。验证必须跑在**新鲜生产构建**上。

## 仓库与架构

| 路径 | 职责 |
| --- | --- |
| `src/main.tsx` | 启动：清掉旧主题缓存，按当前街道当地时间套主题，挂载 React |
| `src/App.tsx` | 390px 设备壳、顶栏、`街区` / `我`、地球 / 街道 / 详情 / 推荐 / 收藏切换 |
| `src/components/GlobeView.tsx` | 地球画布：拖拽旋转、`1.0×`–`5.0×` 缩放、单击锁定信标或任意坐标、双击进街区、区域筛选；信标标签只显示双语地名 |
| `src/components/StreetScene.tsx` | skiper39 密度街区人群画布，每街 `STREET_CROWD_SIZE = 28`，双击拍一拍 |
| `src/components/SongDetail.tsx` | 人物歌曲详情：进入即播，听完必须选夯/拉并写原因 |
| `src/components/RateComposer.tsx` | 评价原因：文字 / 语音 / 手写，提交按钮文案为「封存评价」 |
| `src/components/BottleChain.tsx` | 沿途评价链，UI 标题固定为「沿途评价」 |
| `src/components/SongSearch.tsx` | 「我要推荐」：本地曲库 + iTunes Search，选歌后写多模态理由 |
| `src/components/CollectionPage.tsx` | 「我」skiper24 纯列表、封面驱动整页换色、详情抽屉、永久删除 |
| `src/components/SketchPad.tsx` | 手写画布 |
| `src/components/LocalClock.tsx` | 顶栏当地时钟徽章 `HH:MM · 时段` |
| `src/state/AppState.tsx` | 券、待点评、评分锁定、收藏、推荐理由、沿途评价 |
| `src/state/ThemeState.tsx` | 按当前/聚焦街道时区每秒读钟，自动套五段主题 |
| `src/lib/storage.ts` | `localStorage` 键 `music-road-state-v1`，读写都走 `sanitizeState` |
| `src/lib/localTime.ts` | 五段时段与主题映射 |
| `src/lib/theme.ts` | `swiss` / `mono` / `afternoon` / `dusk` / `obsidian` 调色与 `data-theme` |
| `src/lib/player.ts` / `src/lib/sound.ts` | 30 秒试听；外链失败时回落到店内节拍 |
| `src/lib/itunes.ts` | iTunes Search；无网时回落本地 `src/data/catalog.ts` |
| `src/lib/safeUrl.ts` | 仅允许 `https:` 且主机在 allowlist：`itunes.apple.com`、`audio-ssl.itunes.apple.com`、`audio.itunes.apple.com`、`*.mzstatic.com` |
| `src/lib/wash.ts` / `src/lib/useCoverWash.ts` | 收藏/推荐页按封面 `bgColor` 给 `.app-frame` 上色并适配文字/玻璃对比 |
| `src/data/roads.ts` | 32 条全球街及真实 IANA 时区；`cityZh` 供地球双语标签；任意坐标可生成 live 街区 |
| `src/data/crowd.ts` | 核心路人 + 补齐到每街 28 人 |
| `src/data/catalog.ts` | 本地曲库与收藏种子 |
| `src/data/bottles.ts` | 沿途评价种子（文件名是历史命名，UI 不得出现旧称） |
| `src/index.css` | 设备壳、Liquid Glass、高不透明浮层、五段主题、桌面 481px 断点 |
| `vite.config.ts` | GitHub Pages `base: '/music_road/'`，dev/preview `127.0.0.1:43123` |
| `e2e/` | Playwright 核心用户旅程 |
| `playwright.config.ts` | 先 `npm run build`，再用 `vite preview` 伺服新鲜产物 |
| `.github/workflows/pr-verify.yml` | PR 验证 CI：typecheck、生产构建、Desktop + Mobile H5 E2E |
| `.github/workflows/deploy.yml` | `main` 推送后构建并发布 GitHub Pages（不要改这份部署工作流） |

默认聚焦街道是 `ROADS[0]`：东京下北泽，`Asia/Tokyo`。未进街时 `activeRoadId` 为 `null`，氛围跟当前聚焦信标走。

## 本地命令

```bash
npm install
npx playwright install chromium   # 首次跑 E2E 前
npm run dev                       # http://127.0.0.1:43123/music_road/
npx tsc --noEmit                  # 或 npm run typecheck
npm run build                     # tsc -b && vite build
npm run preview                   # 生产预览，同样带 /music_road/ 前缀
npm run test:e2e                  # 自行 build + vite preview 后跑桌面与 Mobile H5
```

交付前固定顺序：

```bash
npx tsc --noEmit && npm run build && npm run test:e2e
```

根目录 `tsconfig.json` 必须让 `tsc --noEmit` 真正检查 `src/`、`vite.config.ts`、`playwright.config.ts`。`npm run build` 仍走 `tsc -b && vite build`。

## 核心页面、用户回路与状态

1. **地球**：首页是可旋转地球。缩放 `1.0×`–`5.0×`。单击信标或任意球面坐标锁定街道，双击进入街区。也可点区域筛选 / 街道芯片后按「进入街区 / ENTER ROAD」。
2. **街区**：进入后看到该街 28 名路人。点「← 退出街区 / GLOBE」回到地球。
3. **拍一拍**：双击路人打开打招呼卡片。点「花 1 张点评券听听」消耗 1 张券并进入详情。已听过或正在点评的同一首可「继续听这首」。
4. **详情**：进入即自动试听。听完这一小段后必须选「夯」或「拉」，并写下原因后「封存评价」。封存后评分永久锁定，再点会 toast「咱不回头」。未完成点评时不能拆下一首。
5. **沿途评价**：详情和收藏抽屉展示该歌的「沿途评价」链。
6. **我要推荐**：从收藏页或点评完成后的「我要推荐」进入。选歌 →「我要推荐」→ 文字 / 语音 / 手写理由 →「送出推荐」。成功则券 `+1`，歌曲进入「我推荐的」。同一首歌只奖一次券。
7. **我**：skiper24 纯列表，分类为「我推荐的 / 我点夯的 / 我点拉的」。滚动或点选切换当前曲，整页背景跟封面色走。点当前曲或封面打开详情抽屉，可看沿途评价并「永久删除」。

初始状态：1 张券；收藏种子见 `SEED_SHARED_IDS` / `SEED_HANG_IDS` / `SEED_LA_IDS`。状态只存在浏览器 `localStorage`。

## 不可妥协的视觉与交互护栏

- 桌面（`min-width: 481px`）统一 **390px iPhone 壳**；Mobile H5 全宽铺满。
- 五段氛围只跟街道当地时间走，**禁止**手动 `A/B/C` 或任何主题开关：
  - `swiss` 清晨 05:00–11:29
  - `mono` 中午 11:30–14:29
  - `afternoon` 下午 14:30–17:29
  - `dusk` 傍晚 17:30–20:29
  - `obsidian` 夜晚 20:30–04:59
- 光学 Liquid Glass；拍一拍卡片、听歌规则浮层、收藏详情抽屉使用高不透明磨砂（`--overlay-bg` 约 `0.92`，`--overlay-blur: blur(24px)`），人群剪影不得透过文字。浮层底部安全间距 `>= 16px`，按钮不得被裁切。源码只写标准 `backdrop-filter`，不要再手写 `-webkit-backdrop-filter`：生产构建的 lightningcss 会在两者并存时丢掉标准属性，而当前 Chromium 不认 webkit 前缀，磨砂会失效。
- 「我」保持干净的 skiper24 列表；切换歌曲时整页背景色必须跟着封面变，文字/玻璃对比度随之适配。
- UI 文案零出现「漂流瓶」「瓶子」。对外只说「沿途评价」「封存评价」。
- 地球画布信标标签只显示地区中英文名称（如 `东京 TOKYO`、`西欧 W. EUROPE`），不展示当地时间或清晨/中午/下午/傍晚/夜晚。顶栏时钟徽章与五段当地时间氛围保持不变。
- 保持 Vite `base: '/music_road/'`。外链只接受 allowlist 内的 `https:` URL。`localStorage` 必须经 `sanitizeState` 安全解析，损坏数据回落到初始状态。

## 工程与证据流程

- 只在独立分支工作，开 PR，**禁止**直推 `main`，**禁止**自动合并。
- 不要改业务功能或视觉，除非验证发现真正的阻断缺陷；若修了，必须在 PR 和总结里写明。
- 功能或护栏变化时，同步补 `e2e/*.spec.ts` 断言，并更新 `docs/VERIFICATION.md`。
- 交付前跑新鲜构建与 E2E，并附上截图 / trace：

```bash
npx tsc --noEmit && npm run build && npm run test:e2e
```

E2E 必须覆盖 Desktop `1280×800` 与 Mobile H5 `390×844`。时间相关断言用 Playwright `page.clock`；iTunes / 试听外链要 stub，保证离线可重复。

## PR 验证 CI

每个指向 `main` 的 PR，以及手动 `workflow_dispatch`，都会跑 [`.github/workflows/pr-verify.yml`](.github/workflows/pr-verify.yml)。这是自动化证据门禁，不替代本地新鲜构建三连。

工作流在 `ubuntu-latest` 上用 Node 22（与 Pages 部署一致）和 `npm ci` 缓存，依次执行：

1. `npx tsc --noEmit`
2. `npm run build`
3. `npx playwright install --with-deps chromium`
4. `npm run test:e2e`（Desktop `1280×800` 与 Mobile H5 `390×844`，当前 10 条用例 × 2 视口）

权限仅为 `contents: read`。同一 PR 的新提交会取消进行中的旧 run。失败时（`if: ${{ !cancelled() && failure() }}`）会上传 `playwright-report/` 与 `test-results/`，artifact 名为 `playwright-report`，保留 7 天。到该次 GitHub Actions run 的 **Artifacts** 下载 HTML report、失败截图和 `trace: 'retain-on-failure'` 留下的 Playwright trace。

不要改现有 `main` 的 GitHub Pages 部署工作流 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)。
