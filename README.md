# Lidong Lu 学术主页

主页使用 Vue 3 和 Vite。Node.js 需要 22.12 或更高版本。

```bash
npm ci
npm run dev
```

## 修改内容

| 文件 | 内容 |
| --- | --- |
| [src/content/profile.js](src/content/profile.js) | 个人信息、联系方式、动态、教育经历、荣誉 |
| [photo-albums.json](photo-albums.json) | 相册的事件名称、日期和英文标识 |
| [src/content/photo-preview.json](src/content/photo-preview.json) | 首页固定展示的照片和顺序 |
| [src/content/research.js](src/content/research.js) | 论文、项目、作者、资源链接 |
| [public/assets](public/assets) | 头像、论文图、项目截图、照片 |
| [src/style.css](src/style.css) | 主题色、字体、响应式排版 |

论文接收消息放在 `news` 数组开头，首页首先展示前三条。论文在 `research.js` 中通过 `topics` 指定一个或多个 `researchTopics` 的主题标识。默认列表与筛选结果均按 `date`（首次公开日期，格式为 `YYYY-MM-DD`）从新到旧排列。填写 `abstract` 和唯一的 `id` 即可在构建时生成 `/publication/<id>/` 详情页。

### 相册更新

把照片放进 `photo-originals/<日期>-<英文标识>/`。新事件在 `photo-albums.json` 新增一项，填写日期 `date`（`YYYY-MM-DD`）、英文标题 `title` 和简短的英文标识 `slug`，例如 `2026-09-11-phd-opening-ceremony`。给现有事件加照片时，直接放进对应文件夹即可。

```bash
npm run photos:import
```

导入会在 `public/assets/photos/albums/` 按日期和事件生成等比例的 WebP 大图和缩略图，文件名带照片内容的短哈希，往相册里加照片也不会改变已有照片的地址。生成的 `src/content/photos.generated.json` 供网页读取。首页按 `src/content/photo-preview.json` 的顺序展示指定照片，`/photos/` 展示全部分组。事件按日期倒序，组内按文件名排序。提交生成文件和网页用图片即可，`photo-originals/` 是本地原片目录。

## 构建与预览

```bash
npm run build
npm run preview
```

构建产物在 `dist/`。现有 GitHub Actions 工作流使用该目录发布到 GitHub Pages 和自定义域名服务器。

## 图片来源

- PhysCount 使用 [项目主页的概览图](https://physcount.github.io/)。
- MM-Lifelong 使用 [论文中的跨日推理示例图](https://arxiv.org/html/2603.05484v2#S4.F3)。
- Learning Visual Affordance from Audio 使用 [论文中的任务对比图](https://arxiv.org/html/2512.02005v2#S1.F1)。

- GameRecreationBench 使用 [论文图 1](https://arxiv.org/html/2611.41733v1#S0.F1)，Think in 360° 使用 [项目主页的概览图](https://think-in-360.github.io/)。
- Nemotron-Labs-VisualCreation 的配图为用户提供的 [论文图 5 工作流程图](https://arxiv.org/html/2611.31358v1#S2.F5)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。
- 综述配图为 He 等人《Bridging Perspectives》的 [arXiv v1 图 2](https://arxiv.org/html/2506.06253v1#S1.F2)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。网页版本缩放并转换为 WebP。
- 南京大学校标取自 [南京大学办公室视觉形象规范](https://ndbgs.nju.edu.cn/zlxz/bsbz/20231012/i251602.html) 附件中的 `01校标.jpg`，网页版本清除了盾形外部的背景。
