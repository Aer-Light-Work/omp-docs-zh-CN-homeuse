omp 直接处理你的实际项目，而不是粘贴进来的代码片段。它有四个文件工具（`read`、`grep`、`glob`、`find`）和一个 shell 工具（`bash`）。你无需亲自调用这些工具：只要描述你想做什么，omp 就会选择工具。本页介绍每个工具的用途，帮助你了解该怎么提问，以及如何解读结果。

如需修改文件，请参阅[编辑代码](/docs/editing)。

## 从一个问题开始

```sh
cd my-project
omp
```

```text
Find where refresh tokens are created. Explain the flow and cite the files. Do not edit anything.
```

omp 会搜索项目，打开找到的文件中的相关部分，并在回答中附上路径和行号。每次工具调用都会在会话记录中显示为一张可展开的卡片。

| 你想获取 | omp 使用 |
|---|---|
| 文件、文件夹、文档、数据库或 URL 的内容 | `read` |
| 字符串或正则表达式匹配的所有位置 | `grep` |
| 按名称或模式查找的文件 | `glob` |
| 实现某种你只能用语言描述的行为的代码 | `find` |
| 测试、构建、git、包管理器或其他任何操作 | `bash` |

## 读取文件的一部分

omp 会分段读取大文件。对于 100 行及以上的源文件，首先返回的是大纲：保留声明，折叠较长的主体部分。随后，omp 会重新读取所需的行范围。如果回答看起来是基于大纲给出的，可以要求它读取具体的函数或行范围。

如果想在提示词中指明确切位置，也可以使用同样的行选择器：

| 选择器 | 读取范围 |
|---|---|
| `src/app.ts:50-200` | 第 50 行到第 200 行 |
| `src/app.ts:50+150` | 从第 50 行开始的 150 行 |
| `src/app.ts:50-` | 从第 50 行到文件末尾 |
| `src/app.ts:-60` | 最后 60 行 |
| `src/app.ts:5-16,960-973` | 同时读取多个行范围 |
| `src/app.ts:raw` | 逐字读取整个文件，不生成大纲 |

要查看 omp 从某个路径实际获取的内容，请在 shell 中运行 `omp read <path>`。

## 读取文档、数据及其他格式

`read` 不仅能处理文本。只需指定文件，并说明你想从中获取什么。

| 来源 | omp 获取的内容 | 示例 |
|---|---|---|
| 文件夹 | 两层深的目录树，按从新到旧的顺序排列，并显示大小 | `src/` |
| PDF、`.docx`、`.pptx`、`.xlsx`、`.epub` | 转换为 Markdown 的文本 | `report.pdf:50-100` |
| 以图像形式读取的 PDF 页面 | 渲染后的页面，适用于扫描件和版式查看 | `report.pdf:page2.png` |
| Jupyter 笔记本 | 可编辑的单元格，而不是原始 JSON | `analysis.ipynb` |
| 图像 | 图像本身，或有关图像的问题的答案 | `shot.png?q=what error is shown` |
| 以图像形式读取的 SVG | 栅格化后的图像 | `logo.svg:img` |
| 视频 | 元数据和预览图；也可按索引或时间获取单帧 | `demo.mp4:90s` |
| SQLite 数据库 | 表、模式、行或查询结果 | `cache.db:sessions?limit=5` |
| JSON 或 JSONL | `jq` 筛选器的结果 | `data.json?q=.items[0]` |
| 归档文件 | 内容列表，或其中的某个文件 | `release.tar.zst:config/prod.yml` |
| 可执行文件 | 文件元数据（格式、架构） | `build/server` |
| 网页 | 提取为干净文本的页面内容 | `https://example.com/docs` |
| 通过 SSH 访问的远程文件 | 已配置主机上的 UTF-8 文件或文件夹 | `ssh://staging/etc/nginx/nginx.conf` |

### SQLite

以 `.sqlite`、`.sqlite3`、`.db` 或 `.db3` 结尾的文件会作为数据库打开。读取操作绝不会修改这些文件。

| 路径 | 返回内容 |
|---|---|
| `app.db` | 各表及其行数 |
| `app.db:users` | 表的模式和五行示例数据 |
| `app.db:users:42` | 主键为 42 的行 |
| `app.db:users?where=active=1&order=created:desc&limit=20` | 筛选后的行，默认 20 行，最多 500 行 |
| `app.db?q=SELECT count(*) FROM users` | 查询结果 |

### 归档文件

omp 可以列出和读取以下文件中的内容：基于 ZIP 的文件（`.zip`、`.jar`、`.apk`、`.whl` 等）、tar 归档文件（未压缩、gzip、bzip2、xz、zstd）、`.7z`、`.rar`、`.iso`、`.deb`、`.rpm`、`.asar`，以及 `.gz` 和 `.zst` 等单一压缩流。不会将任何内容解包到你的项目中。行选择器和 `jq` 筛选器也适用于归档文件内的文件。

### 图像和视频

支持最大 20 MiB 的图像。如果当前模型无法查看图像，omp 可以将图像相关问题转交给具备视觉能力的模型。处理视频需要你的 `PATH` 中有 `ffmpeg` 和 `ffprobe`。

## 搜索项目

| 工具 | 查找内容 | 提示词示例 |
|---|---|---|
| `grep` | 匹配正则表达式的行。遵循 `.gitignore`。 | “找出对 `legacyAuth(` 的所有调用。” |
| `glob` | 按模式匹配的文件和文件夹，按从新到旧的顺序排列。 | “列出 `packages/api` 下的所有 `*.test.ts` 文件。” |
| `find` | 与自然语言描述相符的文件和行范围，每项都附有相关性评分。 | “重试延迟在哪里计算？” |

`find` 是语义搜索。它使用 `judge` 模型角色对候选项排序，因此仅当该角色对应专门用于评判的模型时才会启用；将 `find.enabled` 设为 `on`，即可搭配任意评判模型使用。低于约 0.4 的评分只能作为较弱的依据。也可以在 shell 中执行同样的搜索：

```sh
omp find "where the retry delay is computed" src/
```

搜索默认会跳过被忽略的文件和隐藏文件。如果答案位于构建输出、测试夹具或点文件中，请明确指定路径，并说明搜索范围包含被忽略的文件。

## 运行命令

omp 使用 `bash` 工具运行 shell 命令，包括测试、构建、代码检查工具、git、包管理器和一次性脚本。命令在内置的 bash 引擎中运行，其中包含常用实用工具，因此同样的命令可以在 macOS、Linux 和 Windows 上运行。每条命令都从会话的工作目录启动。

```text
Run the unit tests for the parser package and fix the first failure.
```

如果想自己运行命令而不让 omp 执行，请在提示词中输入 `!`，后接要运行的命令。

### 长时间运行的命令

| 情况 | 处理方式 |
|---|---|
| 命令很快结束 | omp 会等待命令完成并读取输出。 |
| 命令运行 60 秒后仍未结束 | 大多数情况下，调用会返回一个作业 ID，命令则继续运行。 |
| 想在后台启动作业 | 使用 `cmd &`。命令返回时，每个仍在运行的作业都会获得自己的 `proc://` ID，即使使用了 `nohup cmd &` 或 `disown` 也是如此。使用 `wait` 获取其结果。 |
| 开发服务器或文件监听器 | 使用 `name` 启动受监控的服务，并使用 `ready` 等待服务启动。启用 `launch.enabled` 后，命名服务可在所有模式下运行。 |
| 命令需要你输入 | omp 会在交互式 **Console** 浮层中打开该命令。你可以直接在其中输入。按 `Esc` 结束。 |

会自行结束的命令可直接运行。默认的 300 秒超时适用于命令本身，不适用于该命令留下的仍在运行的 shell 作业。如果后台作业需要设置时限，请显式指定超时。调用转入后台后，可以使用 `notify` 接收匹配的输出行；它不会将调用转入后台。

运行 `/jobs` 可列出后台作业，运行 `/jobs kill <id>` 可取消某个作业。交互式会话结束时会停止未注册的后台进程，即使使用了 `nohup` 也是如此。Print、JSON、RPC 和 ACP 不会执行此清理，也不提供 `o2ctl services`。仍在后台运行的 shell 内置命令会在 omp 退出时结束。有关等待后台任务的更多信息，请参阅[子智能体](/docs/subagents)。

### bash 卡片显示的内容

- 命令，包括在另一个文件夹中运行时的前导 `cd`。
- 运行期间的实时输出，以及最终输出和非零退出代码（如有）`[exit code N]`。
- 此调用是否读取了文件、写入了文件或运行了外部程序。
- 命令修改的每个文件，显示在输出下方：对于已存在的文件显示差异；对于新建的文件显示其内容。

在模型看到之前，git、npm 和 cargo 等工具的冗长输出会被精简。非常大的输出会截取开头和结尾；完整文本会与会话一同保存，omp 需要时可以翻阅。

### 控制 shell 可以执行的操作

Shell 命令遵循你的审批模式。你也可以编写规则，指定允许、询问或拒绝特定命令 `bash.patterns`，并启用 `bash.gitGuard`，以拒绝会丢弃或移动主检出目录中工作的 git 命令。参见[工具审批](/docs/approvals)。

## 设置

在 `/settings` 或配置文件中更改这些设置。参见[设置](/docs/settings)。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `read.summarize.enabled` | `true` | 读取大型源文件时，如果未指定选择器，则返回概要。 |
| `read.summarize.minTotalLines` | `100` | 短于此长度的文件会被完整读取。 |
| `read.defaultLimit` | `300` | 开放式读取时返回的行数。 |
| `grep.contextBefore`、`grep.contextAfter` | `0` | 每个匹配项周围的上下文行数。 |
| `find.enabled` | `auto` | 用于语义搜索的 `auto`、`on` 或 `off`。 |
| `find.timeoutMs` | `20000` | 一次 `find` 调用的时间预算。 |
| `bash.enabled` | `true` | 为 omp 提供 shell 工具。 |
| `launch.enabled` | `true` | 允许命名服务。 |
| `bash.direnv` | `auto` | 为命令加载允许的 `.envrc`。`off` 会禁用它。 |
| `shellMinimizer.enabled` | `true` | 精简冗长的命令输出。 |
| `tools.maxTimeout` | `0` | 任何工具超时的秒数上限。`0` 表示无限制。 |
| `pty.notify` | `on` | 交互式控制台等待输入时通知你。 |

## 限制

- 大于 20 MiB 的图像会被拒绝。
- 通过 `ssh://` 进行的远程读取限制为 1 MiB，且需要 POSIX 主机。
- 旧版 Office 格式（`.doc`、`.ppt`、`.xls`）和 `.rtf` 不会被转换。请先将它们另存为现代格式或 PDF。
- 文件夹列表最多显示两层，每个子文件夹最多显示 12 个条目。要查看更多内容，请指定子文件夹。
- 搜索结果有数量上限。请按文件夹或文件类型缩小范围，而不是要求显示所有结果。

## 故障排除

| 症状 | 解决方法 |
|---|---|
| omp 找不到文件 | 路径相对于 omp 启动所在的文件夹解析。请在项目根目录启动 omp，或提供完整路径。 |
| 忽略文件夹中的文件未出现在搜索结果中 | 指定文件夹名称，并说明忽略的文件也在范围内。 |
| 答案漏掉了函数内部的代码 | omp 读取的是概要。请指定函数名称或行范围，或使用 `:raw`。 |
| `find` 不可用 | `judge` 角色没有合适的模型。将 `find.enabled` 设为 `on`，或使用 `grep`。参见[模型与角色](/docs/roles)。 |
| `find` 超时 | 指定更小的文件夹，或提高 `find.timeoutMs`。 |
| PDF 几乎没有返回文本 | 这是扫描件。请让 omp 将某一页作为图像读取，例如 `report.pdf:page3.png`。 |
| 命令被中断 | 命令已达到时间限制。请让 omp 使用更长的超时时间运行它。 |
| 任务结束后后台进程仍在运行 | 运行 `/jobs`，然后运行 `/jobs kill <id>` 或 `/jobs kill all`。 |
| 网页返回空白 | 网页需要 JavaScript 或登录。请让 omp 在浏览器中打开它。参见[网页与浏览器](/docs/web)。 |

## 相关内容

- [编辑代码](/docs/editing)：omp 如何修改它读取的文件
- [工具审批](/docs/approvals)：决定哪些读取、写入和命令需要你的确认
- [内置工具](/docs/tools)：所有工具，以及如何启用或禁用它们
- [子智能体](/docs/subagents)：后台任务与并行工作
