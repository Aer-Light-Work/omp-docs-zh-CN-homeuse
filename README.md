# Oh My Pi 简体中文文档

这是供个人使用的 Oh My Pi（omp）简体中文文档，基于上游 [`v19.8.14`](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.14) 的 [59 页官网文档源码](https://github.com/can1357/oh-my-pi/tree/v19.8.14/site/src/routes/docs/pages)，不是官方译本。

## 查阅

克隆或下载本仓库后，用浏览器打开 [`site/index.html`](site/index.html)。仓库已包含构建好的静态页面，不需安装依赖或启动服务器。页首可切换「居中」与「宽屏」模式。也可以直接在 [`content/`](content/) 中阅读 Markdown 译文。

如需通过本地 HTTP 服务查阅，在仓库根目录运行（需要 Python 3）：

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

然后访问 <http://127.0.0.1:8000/>。

## 构建

需要 Node.js 20 或更新版本和 npm。在仓库根目录运行：

```sh
npm ci
npm run build
node check.mjs
```

构建会从 `content/` 生成 `site/` 内的静态页面，并校验正文内部链接。

## 许可证

原文及译文按 [MIT 许可证](LICENSE) 提供。
