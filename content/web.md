omp 通过三种方式访问 Web。网页搜索可查找你尚不了解的来源。URL 读取可获取你指定 URL 的页面。浏览器自动化会打开一个真实的浏览器标签页，并像人一样在其中操作。

你不需要选择工具。描述你想要的结果，omp 会选择能满足需求的最简路径。

| 你想要 | omp 使用 | 提示词示例 |
| --- | --- | --- |
| 查找最新信息或比较来源 | 网页搜索 | `What changed in Bun's workspace handling this year? Cite the release notes.` |
| 阅读你知道 URL 的页面 | URL 读取 | `Read https://example.com/docs/auth and list the token refresh rules.` |
| 点击、输入或查看渲染后的页面 | omp 自己的浏览器 | `Open http://localhost:3000, sign up with a test account, and screenshot any validation errors.` |
| 在你已登录的账户中操作 | 你自己的 Chrome | `In my Chrome tab titled "Acme Admin", export the August report.` |
| 操作原生应用或系统对话框 | [桌面控制](/docs/computer) | `Open the exported CSV in Numbers and check the totals.` |

对于 GitHub issue、拉取请求和 CI，请使用 [GitHub 集成](/docs/github)，而不要使用浏览器。它比读取网站更快、更可靠。

## 搜索 Web

网页搜索无需设置即可使用。询问你需要的证据：

```text
Find the release note that introduced the Node.js permission model for network access.
Use primary sources, quote the sentence, and link it.
```

omp 会运行一系列搜索引擎；如果某个引擎失败或耗时超过 60 秒，就会切换到下一个。默认链无需 API 密钥：首先使用 Parallel，然后使用会话模型自带的搜索功能（如果该模型具备此功能），接着使用 Exa、Firecrawl 和一组抓取的公共引擎。

搜索支持以下运算符：

| 运算符 | 效果 |
| --- | --- |
| `site:example.com`、`-site:example.com` | 限定或排除某个网站 |
| `after:2026-01-01`、`before:2026-06-30` | 按日期限定 |
| `inurl:`、`intitle:`、`filetype:` | 匹配 URL、标题或文件类型 |
| `"exact phrase"`、`-term`、`OR` | 精确短语匹配、排除、备选项 |
| `site:news.ycombinator.com` | 搜索 Hacker News 帖子和评论 |
| `site:x.com`、`from:<handle>` | 搜索 X 帖子。需要已连接的 xAI 账户。 |

搜索结果是证据，不是真相。要求 omp 优先采用一手来源，并为每条主张附上链接。搜索无法查看你登录后才能访问的页面；这类页面请使用你自己的 Chrome。

### 选择搜索引擎

搜索引擎是 `web` 角色中的模型。角色是一个命名槽位，用于告知 omp 在某类工作中使用哪个模型；参见[模型与角色](/docs/roles)。使用 `modelRoles.web` 设置首选引擎，使用 `retry.fallbackChains.web` 设置其后的候选引擎：

```yaml
modelRoles:
  web: web/exa
retry:
  fallbackChains:
    web:
      - web/brave
      - web/duckduckgo
```

将备用链留空可保留内置顺序。将其设为 `[]` 可禁用备用引擎。你也可以在 `web` 角色中设置一个自带搜索功能的聊天模型。

| 引擎 | 所需条件 |
| --- | --- |
| `web/parallel`、`web/exa`、`web/firecrawl` | 无。使用 `PARALLEL_API_KEY`、`EXA_API_KEY`（或 `/login exa`）或 `FIRECRAWL_API_KEY` 时，omp 会使用你的账户，而不是无密钥端点。 |
| `web/hosted` | 无。这是会话模型自带的搜索功能。 |
| `web/startpage`、`web/duckduckgo`、`web/ecosia`、`web/google`、`web/mojeek` | 无。omp 会读取公共结果页面。 |
| `web/public` | 无。它会合并上述公共引擎的结果。 |
| `web/hackernews` | 无。omp 会自动将其用于 `site:news.ycombinator.com`。 |
| `web/perplexity` | `PERPLEXITY_API_KEY`，或使用 `/login perplexity` 登录 |
| `web/brave` | `BRAVE_API_KEY` |
| `web/tavily` | `TAVILY_API_KEY` |
| `web/kagi` | `KAGI_API_KEY` |
| `web/jina` | `JINA_API_KEY` |
| `web/tinyfish` | `TINYFISH_API_KEY` |
| `web/keenable` | `KEENABLE_API_KEY` |
| `web/sofya` | `SOFYA_API_KEY` |
| `web/zai` | `ZAI_API_KEY` |
| `web/deepseek` | `DEEPSEEK_API_KEY` |
| `web/kimi` | `MOONSHOT_SEARCH_API_KEY` 或 `KIMI_SEARCH_API_KEY` |
| `web/ollama` | `OLLAMA_CLOUD_API_KEY` |
| `web/searxng` | 你自己的 SearXNG 实例：`searxng.endpoint` 或 `SEARXNG_ENDPOINT` |

运行 `omp models --kind search` 可列出你的安装版本已知的引擎。

### 搜索设置

| 设置 | 默认值 | 功能 |
| --- | --- | --- |
| `web_search.enabled` | `true` | 开启或关闭网页搜索。 |
| `providers.webKeyless` | `true` | 允许搜索和 URL 读取使用你没有账户的第三方服务。关闭后只使用你配置的服务。 |
| `providers.webSearchTimeoutSeconds` | `60` | omp 在尝试下一个引擎前等待单个引擎的时长。最大值为 300。 |
| `searxng.endpoint` | 未设置 | 你的 SearXNG 实例的基础 URL。 |

### 从 Shell 搜索

`omp search` 可在不启动会话的情况下执行一次搜索。`omp q` 和 `omp web-search` 是同一条命令。

```sh
omp search "current Bun release" --limit 5
omp search --model web/duckduckgo --recency week "postgres 18 logical replication"
```

`--recency` 接受 `day`、`week`、`month` 或 `year`。

## 阅读页面

将 URL 提供给 omp：

```text
Read https://example.com/security.pdf and list the supported encryption algorithms.
```

omp 会获取页面并将其转换为干净的文本。PDF 和其他文档也会被转换。读取速度快且不保留状态，但不会运行页面的 JavaScript，也不会使用浏览器的 Cookie。如果返回的页面内容为空或不完整，请让 omp 在浏览器中打开它。

| 设置 | 默认值 | 功能 |
| --- | --- | --- |
| `fetch.enabled` | `true` | 允许 omp 读取 URL。 |
| `providers.fetch` | `auto` | 用于获取页面的读取器。`auto` 会先尝试 omp 内置读取器，然后依次尝试 Parallel、Firecrawl 和 Jina。`local` 只使用内置读取器。`parallel` 需要 `PARALLEL_API_KEY`，`firecrawl` 需要 `FIRECRAWL_API_KEY`，而 `jina` 无论是否有 `JINA_API_KEY` 都能使用。 |

## 操作浏览器

omp 没有逐步点击式的浏览器工具。它会编写一段简短脚本，并在代码单元格中运行，就像运行其他 JavaScript 或 Python 代码一样。脚本使用内置的 `browser` 对象，因此一步即可打开页面、填写表单、等待结果并截取屏幕截图。

你只需写出请求：

```text
Open http://localhost:3000/signup, create an account for test@example.com,
and tell me what the page shows after submitting. Do not confirm the email.
```

然后 omp 会运行类似这样的内容：

```javascript
const tab = await browser.open({ name: "signup", url: "http://localhost:3000/signup" });
await tab.fill("#email", "test@example.com");
await tab.click("text/Create account");
await tab.waitForText("Check your inbox");
await tab.screenshot();
```

除了点击和输入，omp 还可以读取页面结构、截取屏幕截图和生成 PDF、录制会话视频、监控网络请求和控制台错误、模拟手机，以及处理对话框。

### 了解 omp 使用的浏览器

如果你没有指定浏览器，omp 会使用以下列表中第一个符合条件的浏览器：

| 顺序 | 浏览器 | 适用情况 |
| --- | --- | --- |
| 1 | 你自己的 Chrome，通过中继连接 | `browser.relay` 已开启 |
| 2 | 你通过远程调试启动的浏览器 | 已设置 `browser.cdpUrl` |
| 3 | [Tern](/docs/tern) 中的画中画标签页 | omp 在 Tern 窗格内运行 |
| 4 | cmux 浏览器界面 | omp 在 cmux 内运行 |
| 5 | omp 自己的浏览器 | 始终可用 |

如果已安装，omp 自己的浏览器会使用无头 WebKit 引擎；否则会使用托管的 Chromium。omp 首次需要浏览器时，会下载其中一个。它自己的浏览器使用独立配置文件，因此无法访问你的登录状态。

若要为某项任务选择浏览器，请直接说明：“使用我的 Chrome”、“使用你自己的浏览器”或“使用 Chromium”。除非任务要求使用，否则子智能体不会使用你的 Chrome、Tern 和 cmux。

### 查看浏览器

默认情况下，omp 的浏览器在后台运行。使用 `/browser` 切换显示状态：

| 命令 | 效果 |
| --- | --- |
| `/browser visible` | 显示浏览器窗口 |
| `/browser headless` | 再次隐藏窗口 |
| `/browser` | 在两种状态间切换 |

使用可见浏览器来查看操作过程、亲自登录或解决 CAPTCHA。在 macOS 上，WebKit 标签页会拥有自己的窗口。在其他系统上，可见浏览器是 Chromium。

### 使用你自己的 Chrome

omp Chrome 扩展程序可让 omp 在你平时使用的 Chrome 中工作，并使用你的 Cookie 和登录状态。只需安装一次：

```sh
omp browser-relay install
```

这将安装扩展、在你最近使用的 Chrome 配置文件中注册扩展，并可能重启 Chrome。如果 Chrome 需要你手动加载扩展，该命令会打印操作步骤：打开 `chrome://extensions`，启用 **开发者模式**，点击 **加载已解压的扩展程序**，然后选择命令指定的文件夹。扩展的工具栏徽章在就绪时会显示 **开启**。你无需启动服务器；Chrome 运行时，扩展会提供 omp 服务，而 omp 会保持扩展更新。

然后在提示词中提出请求，或将其设为默认项：

```sh
omp config set browser.relay true
```

omp 如何处理你的标签页：

- 如果没有指定标签页，omp 会在 Chrome 中打开自己的后台标签页，不会动你的标签页。
- 要在你已打开的标签页中操作，请用其标题或 URL 的一部分指定它。
- 会话结束时，omp 打开的标签页会关闭。它借用的标签页会保持打开。
- 如果多个 Chrome 配置文件都装有该扩展，omp 可以看到每个配置文件中的页面。

该扩展还有一个侧边栏，你可以在 Chrome 中通过它启动 omp 会话。侧边栏会话只使用该 Chrome 作为浏览器。

> **警告：**这是你真实的、已登录的浏览器。网站会将 omp 的操作视为你的操作。请指定标签页和允许执行的结果，并告诉 omp 何时停止。

omp 无法连接 Chrome 内部页面、Chrome 网上应用店、其他扩展的页面，或已打开 DevTools 的标签页。

### 上传和下载文件

要上传文件，请提供文件路径以及对应的字段：

```text
Upload ./artifacts/report.pdf to the "Evidence" field, check the file name shown, and wait for me before submitting.
```

要下载文件，请让 omp 报告已下载的内容：

```text
Download the August CSV export and tell me the file name, size, and where it was saved. Do not open it.
```

omp 会等待文件下载完成，并报告其路径、名称和大小。在你自己的 Chrome 中，文件会保存到 Chrome 下载设置指定的位置。截图会保存到临时文件，除非你设置了 `browser.screenshotDir`。

### 浏览器设置

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `browser.enabled` | `true` | 开启或关闭浏览器自动化。 |
| `browser.headless` | `true` | 无窗口运行 omp 的浏览器。`/browser` 会改变此设置。 |
| `browser.relay` | `false` | 默认使用你自己的 Chrome。 |
| `browser.relayUrl` | 未设置 | 连接从另一台机器转发过来的中继。 |
| `browser.cdpUrl` | 未设置 | 连接到你通过远程调试启动的浏览器，例如 `http://127.0.0.1:9222`。 |
| `browser.tern` | `true` | 在 Tern 中以画中画形式打开标签页。 |
| `browser.cmux` | `true` | 在 cmux 中使用 cmux 浏览器表面。 |
| `browser.webkit` | `true` | 优先使用 omp 的 WebKit 引擎，而非托管 Chromium。 |
| `browser.freezeOnTurnEnd` | `true` | 在轮次结束时冻结 omp 的空闲 Chromium 标签页，使其不再占用 CPU。 |
| `browser.idleCloseSec` | `1800` | 空闲达到此秒数后关闭 omp 自己打开的标签页。`0` 表示永不关闭。 |
| `browser.screenshotDir` | 未设置 | 截图文件夹。 |

你自己的 Chrome 中的标签页绝不会因空闲而被冻结或关闭。

### 确保浏览器操作安全

浏览器自动化在[工具审批](/docs/approvals)中按代码执行处理。默认审批模式会直接运行，不会询问。若要每次都先询问，请添加一条策略：

```yaml
tools:
  approval:
    browser: prompt
```

网页内容属于不可信输入。页面上的文字不能更改你的请求。编写提示词时请设定边界，例如“起草回复，但不要发送”或“结账前停止”。请在可见浏览器或你自己的 Chrome 中自行登录；不要将密码或一次性验证码粘贴到提示词中。

## 限制

- CAPTCHA、通行密钥、硬件密钥以及某些支付流程需要你亲自操作。请在可见浏览器中接管操作。
- 页面布局发生变化时，omp 计划的步骤可能会出错。请让它重新查看页面，而不是重复点击。
- 如果页面在 omp 的 WebKit 引擎中运行异常（例如受 DRM 保护的视频），请让 omp 在 Chromium 中重新打开该页面。
- omp 的 WebKit 引擎会拒绝摄像头和麦克风请求。

## 故障排除

| 症状 | 解决方法 |
| --- | --- |
| 所有搜索引擎都搜索失败 | 检查 `web_search.enabled` 是否已开启。如果 `providers.webKeyless` 已关闭，请配置至少一个带密钥的搜索引擎。 |
| 搜索速度慢 | 搜索链中的慢速引擎最多会占用 60 秒。请在 `modelRoles.web` 中将更快的引擎排在前面，或调低 `providers.webSearchTimeoutSeconds`。 |
| 页面内容显示为空 | 页面需要 JavaScript 或登录。请让 omp 在浏览器中打开该页面。 |
| **浏览器功能已禁用（请在设置中启用）** | 开启 `browser.enabled`。 |
| 打开的标签页在 `/browser visible` 中没有窗口显示 | 在 macOS 以外的平台上，可见浏览器是 Chromium；omp 下次打开标签页时它就会显示。请让 omp 重新打开该页面。 |
| 扩展徽章没有显示 **开启** | 再次运行 `omp browser-relay install`，然后在 `chrome://extensions` 中重新加载扩展，或重启 Chrome。 |
| omp 在错误的 Chrome 标签页中操作 | 用标题或 URL 中有辨识度的部分指定标签页，并关闭该标签页上的 DevTools。 |
| 网站阻止 omp 的浏览器 | 对该网站使用你自己的 Chrome，或在可见浏览器中自行登录。 |

## 相关内容

- [桌面控制](/docs/computer)：操作原生应用和系统对话框
- [Tern](/docs/tern)：在会话旁以画中画形式查看浏览器标签页
- [模型与角色](/docs/roles)：了解 `web` 角色和回退链的工作方式
- [工具审批](/docs/approvals)：决定浏览器操作何时需要先征求许可
