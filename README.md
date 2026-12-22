# 日本温泉手帐 · 选汤图鉴

React + Rsbuild 首页，NestJS API，SQLite 图鉴。首版收录 6 处温泉地，详情页附来源链接。

## 本地运行

使用 Node.js 22.13 或更新的 22.x 版本。

```sh
npm ci
npm run build
npm start
```

打开 http://localhost:8080 。修改服务端后运行 `npm run build:api` 并重启。前端开发可以在 API 运行时另开终端执行 `npm run dev`，Rsbuild 会将 `/api` 转发到 8080。

图鉴种子在 `server/onsen.json`，服务启动时加载到内存 SQLite，容器启动不依赖持久卷。想去和打卡信息保存在当前浏览器。

## 镜像

```sh
docker build -t onsen-atlas .
docker run --rm -p 8080:8080 onsen-atlas
```

`main` 分支收到 push 后，GitHub Actions 安装依赖、运行 API 测试、构建前端和容器，并启动容器检查首页、健康接口和详情接口。成功后在此次运行的 Artifacts 中可下载 `onsen-atlas-image`，解压下载包后使用 `docker load -i onsen-atlas-image.tar.gz` 导入。镜像标签为该次提交 SHA。

腾讯云部署时使用容器端口 `8080`。本仓库的流水线负责测试与构建，镜像产物保留 7 天。

首页风景为生成式插图，代表温泉旅行氛围。
