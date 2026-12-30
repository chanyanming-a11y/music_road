# Music Road

移动优先的开放音乐推荐与分享社区。先在可旋转的地球上点亮一条音乐街，再走进该街的人群；路人各自带着一首歌，拍一拍就能打招呼。听完必须点评「夯」或「拉」，再用搜歌分享换一张点评券。界面提供 Swiss / Obsidian / Mono 三套可切换视觉模式。

线上地址：https://chanyanming-a11y.github.io/music_road/

## 本地运行

```bash
npm install
npm run dev
```

开发服务器默认在 `http://127.0.0.1:43123/music_road/`。

## 部署

推送到 `main` 后，GitHub Actions 会构建静态站点并发布到 GitHub Pages。Vite 的 `base` 为 `/music_road/`。

## 说明

- 公开试听从 iTunes Search API 获取，封面与 30 秒预览均来自公开接口。
- 街区人物插画来自 Open Peeps（Pablo Stanley，CC0）。
- 街区人群与唱片列表的交互分别参考了 skiper39 与 skiper24 的公开演示。
