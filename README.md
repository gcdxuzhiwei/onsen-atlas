# 日本温泉手帐 · 选汤图鉴

React + Rsbuild 首页，NestJS API，SQLite 图鉴。收录 じゃらん 2027 报告第 3–4 页的 335 个调查条目，另保留奥入濑溪流温泉的独立详情，共 336 条。报告合并调查的温泉地保留原范围；全国再访榜前 50 名可在对应详情中查阅。

## 本地运行

使用 Node.js 22.13 或更新的 22.x 版本。

```sh
npm ci
npm run build
npm start
```

打开 http://localhost:8080 。修改服务端后运行 `npm run build:api` 并重启。前端开发可以在 API 运行时另开终端执行 `npm run dev`，Rsbuild 会将 `/api` 转发到 8080。

调查名录位于 `server/jalan-2027.json`，有额外可靠资料的详情位于 `server/onsen.json`。服务启动时合并两份数据并加载到内存 SQLite，容器启动不依赖持久卷。想去和打卡信息保存在当前浏览器。

## 旅行指南数据

定向核实的交通、费用、浴场和纹身规则在 `server/trip-notes.json`，每条附有查询来源。报价注明具体设施、日期或计费条件。纹身条目记录公开政策与核实状态。

- GT-2 源泉资料来自金原启司、长谷川功（2005）《日本温泉・矿泉分布图及一览》第 2 版；按日文名称匹配，并使用地球地図日本的都道府县边界做地理校验。温度与 pH 是原表上限。
- GT-4 样本来自地质调查综合中心（2009）《全国地热潜力地图》，以都道府县、日文温泉地名和样本编号匹配。历史记录可辅助查找具体源泉，运营数据按浴场现行公告。

[产总研下载目录](https://www.gsj.jp/Map/JP/geothermal_resources.html) · [地球地図日本边界转换来源](https://github.com/dataofjapan/land)

## 镜像

```sh
docker build -t onsen-atlas .
docker run --rm -p 8080:8080 onsen-atlas
```

`main` 分支收到 push 后，GitHub Actions 安装依赖、运行 API 测试、构建前端和容器，并启动容器检查首页、健康接口和详情接口。成功后在此次运行的 Artifacts 中可下载 `onsen-atlas-image`，解压下载包后使用 `docker load -i onsen-atlas-image.tar.gz` 导入。镜像标签为该次提交 SHA。

腾讯云部署时使用容器端口 `8080`。本仓库的流水线负责测试与构建，镜像产物保留 7 天。

首页风景为生成式插图，代表温泉旅行氛围。
