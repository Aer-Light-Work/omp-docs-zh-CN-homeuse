omp 在你的机器上本地运行。当你发送提示词时，omp 会**直接**与所选的模型服务提供商通信——除非你自行配置中继，否则模型请求不会经过 omp 中继。

有两件事值得事先了解：

- **omp 不会在后台收集使用分析数据或崩溃报告遥测数据。** 与 omp/Stencil 服务器通信的功能（Auto-QA 错误报告、会话共享、协作、直播、Spotlight）都会提示你授权或要求你主动启用，启动时的更新检查和模型目录获取除外，但这两项也都可以关闭。
- **关闭 omp 服务不会改变发送给模型服务提供商的内容。** 提示词、上下文文件或工具结果中包含的任何内容都会发送到当前使用的模型端点（如果内容不得离开你的机器，请使用本地模型或启用秘密信息脱敏）。同样，`--offline` 会将辅助模型调用限制在当前使用的服务提供商内——它**不是**网络防火墙。

## 普通会话期间

普通交互式会话期间可能发生以下网络数据传输：

| 数据和目的地 | 为什么要发送 | 如何控制 |
|---|---|---|
| 提示词、附加的文件/图片、上下文文件（`AGENTS.md`、`CLAUDE.md`）和工具结果 → 当前使用的模型服务提供商（`api.anthropic.com`、`api.openai.com`、`generativelanguage.googleapis.com` 或自定义 `baseUrl`） | 生成回复所必需。 | 使用本地引擎（`ollama`、`llama.cpp`、`lm-studio`、`apple`）、启用秘密信息脱敏（`secrets.enabled: true`），或传入 `--no-context-files`。 |
| 服务提供商的 API 密钥或 OAuth 访问令牌（以及 OAuth 续期时的刷新令牌） → 你的模型服务提供商（或自定义 `baseUrl`/代理） | 对你的请求进行身份验证。 | 使用 `omp auth-broker` 或 `omp auth-gateway`，避免在开发人员的机器上存放刷新令牌或访问令牌。 |
| 匿名安装 ID（`~/.omp/install-id`，随机 UUID v4） → 需要设备/会话请求头的服务提供商（Codex、Anthropic 使用派生的设备 ID、OpenCode）、你的身份验证代理/网关，以及主动启用的 Auto-QA 报告 | 用于协议兼容和去重。不包含主机名、用户名或硬件 ID。 | 删除 `~/.omp/install-id` 以生成新的随机 UUID。 |
| 模型元数据请求 → 已通过身份验证的服务提供商的 `/models` 端点和 `https://catalog.stencil.so/models.json.zstd` | 使模型列表、上下文限制和定价保持最新。 | 在本地缓存；使用 `disabledProviders` 隐藏不需要的服务提供商。 |
| 版本检查（仅版本字符串和更新渠道） → `https://build.stencil.so`（独立二进制文件）或发行版注册表（软件包安装） | 有较新的 omp 版本可用时通知你。 | 设置 `startup.checkUpdate: false`（默认值为 `true`）。后台自动安装（`update.auto`）默认为 `false`。 |
| 插件更新检查（仅在安装了来自插件市场的插件时） → 已配置的插件注册表 | 有插件更新时通知你。 | 设置 `marketplace.autoUpdate: off`（默认值为 `notify`）。 |

## 主动启用和由工具触发的服务

只有在你启用功能、明确授权或调用需要联网的工具时，才会发生以下数据传输：

| 功能 | 目的地 | 默认行为 | 发送哪些内容以及如何控制 |
|---|---|---|---|
| **网页搜索与 URL 获取**（`web_search`、`read <url>`） | 已配置的搜索/获取服务提供商，或无需密钥的第三方服务（Parallel、Exa、Firecrawl、Keenable、Perplexity、Jina reader、搜索引擎） | `providers.webKeyless: true`、`providers.fetch: auto` | 搜索查询或请求的 URL。设置 `providers.webKeyless: false` 以仅使用你配置的服务，设置 `providers.fetch: local` 以直接获取网页而不使用第三方阅读器 API。 |
| **Auto-QA 工具错误报告**（`report_issue`） | `https://qa.omp.sh/v1/grievances` | 记录或推送前询问一次 | 仅在你在授权弹窗中选择 Yes **之后**，才会发送简短的工具错误描述（主目录路径替换为 `~`，用户名替换为 `<user>`）和安装 ID。选择 No 会关闭此功能（`dev.autoqaConsent: denied`）。使用 `dev.autoqa: false` 或 `PI_AUTO_QA=0` 可直接禁用。 |
| **会话共享**（`/share`、`omp share`） | `https://my.omp.sh/s`（`share.store: blob`）或私密 GitHub Gist（`share.store: gist`） | 主动启用（仅通过手动命令） | 上传端到端加密的会话快照；解密密钥保留在 URL 的 `#fragment` 中。在 `secrets.enabled: true` 时遵循 `share.redactSecrets: true`。设置 `share.serverUrl` 以自行托管。 |
| **实时协作**（`/collab`） | `wss://my.omp.sh`（`collab.relayUrl`） | 主动启用（`collab.autoStart: off`） | 会话流量采用端到端 AES-256-GCM 加密；中继只能看到房间控制消息的信封，绝不会看到明文提示词或代码。设置 `collab.relayUrl` 以自行托管。 |
| **直播与片段**（`omp stream`、`omp clip`） | `https://live.omp.sh`（需要登录 Stencil） | 主动启用（仅通过手动命令） | 发送渲染后的终端屏幕行（不含已脱敏的秘密信息和 `stream.redactPatterns`）以及直播聊天内容，而不是原始会话 JSONL。 |
| **Stencil Spotlight**（`spotlight.experiment.enabled`） | `https://cloud.stencil.so/v1/spotlight` | 关闭（`false`） | 对工具输出进行整形和排序的实验性功能。除非你主动启用，否则保持关闭；`--no-spotlight` 或 `--offline` 也会限制此功能。 |
| **MCP 服务器、GitHub/GitLab、Browser、LSP/语法、`agy`** | 已配置的服务器、GitHub/GitLab API、访问的 URL、语法/二进制文件下载源 | 仅在配置或调用时 | 使用 `--no-tools`、`--no-lsp` 或 `tools.approval.<tool>: deny` 禁用外部工具和扩展。 |

## 哪些数据保留在你的机器上

除非你明确共享这些数据、通过直播或协作传输它们，或将它们放入提示词发送给远程模型，否则以下数据会保留在本地磁盘上：

- **会话记录：** `~/.omp/agent/sessions/`（JSONL 格式的对话历史）。
- **凭据与本地状态：** `~/.omp/agent/agent.db`（Ask-and-remember 授权还使用 `approval-cache.db`）。
- **临时文件与溢写输出：** `local://` 会话临时目录。
- **记忆数据库与统计信息：** 本地记忆后端和 `/stats`（`omp stats`）仪表板（通过本地环回接口提供）。
- **项目文件：** 只有在你或工具查看磁盘上的文件时，这些文件才会被读取；只有实际放入某个轮次的内容才会发送给模型服务提供商。

## 在秘密信息离开你的机器之前进行脱敏

启用内置的秘密信息混淆功能（`secrets.enabled: true`，默认关闭），可在向任何模型服务提供商发送内容或执行 `/share` 上传之前，对提示词、工具结果和回放文本中的凭据进行脱敏：

```yaml
# ~/.omp/agent/config.yml
secrets:
  enabled: true
```

启用后，omp 会自动检测：

- 名称匹配常见秘密信息模式（`KEY`、`SECRET`、`TOKEN`、`PASSWORD`、`PASS`、`AUTH`、`CREDENTIAL`、`PRIVATE`、`OAUTH`）且值至少有 8 个字符的环境变量，以及嵌入连接 URL 中的密码（例如 `DATABASE_URL`）；
- 内置支持的凭据格式（GitHub、GitLab、OpenAI、Anthropic、AWS、Google、Slack、npm、Stripe、Hugging Face、SendGrid、JWT、Bearer 令牌和 PEM 私钥）；以及
- 来自 `~/.omp/agent/secrets.yml`（全局）和 `.omp/secrets.yml`（项目）的自定义条目。

自定义条目支持两种模式：

- `obfuscate`（默认）：在发往服务提供商的文本中，用 `$$GITHUBTOKEN_3P8W5JH1TK2Q:L$$` 之类的确定性占位符替换秘密信息，并在本地执行工具前将工具参数恢复为真实值，在本地显示时也恢复真实值。
- `replace`：使用固定字符串进行单向替换（永不恢复）。

```yaml
# .omp/secrets.yml
- type: plain
  content: github_pat_abc123def456
  friendlyName: GitHub Token
- type: regex
  content: "postgres://[^\\s]+"
  mode: replace
  replacement: "postgres://***"
```

> **注意：**密钥混淆**不会**扫描静态系统提示词、静态工具定义或图像和 PDF 等二进制载荷。有关凭据存储和认证代理，请参阅[凭据与密钥](/docs/secrets)。

## 限制出站流量（`--offline` 和气隙环境）

三个启动标志（及对应设置）可阻止辅助功能（例如 `find` 判断、Spotlight、技能压缩、作业小组件和记忆辅助工具）在后台调用**第二个**服务提供商：

| 标志 | 设置 | 默认值 | 效果 |
|---|---|---|---|
| `--no-judge` | `models.noJudge` | `false` | 将评审调用限制为当前模型的服务提供商。 |
| `--no-spotlight` | `models.noSpotlight` | `false` | 将 Spotlight 调用限制为当前模型的服务提供商。 |
| `--offline` | `models.offline` | `false` | 同时应用上述两项限制。 |

> **警告：**`--offline` 仅限制辅助模型路由。它**不会**阻止 `bash`、`eval`、`web_search`、`read <url>` 或 MCP 服务器建立网络连接。

对于使用本地模型引擎（例如 `ollama` 或 `llama.cpp`）的锁定本地环境或气隙环境，请在 `~/.omp/agent/config.yml` 中组合这些设置：

```yaml
startup:
  checkUpdate: false
update:
  auto: false
marketplace:
  autoUpdate: off
models:
  offline: true
providers:
  webKeyless: false
  fetch: local
dev:
  autoqa: false
tools:
  approval:
    web_search: deny
    browser: deny
```

## 验证哪些内容会离开你的机器

你可以直接在自己的机器上验证 omp 的网络行为：

1. 使用 `omp config get startup.checkUpdate`、`omp config get providers.webKeyless` 和 `omp config get secrets.enabled` 检查生效的设置。
2. 通过本地检查代理（`HTTPS_PROXY=http://127.0.0.1:8080 omp -p "hello"`）运行测试启动，或使用操作系统防火墙监控连接（`lsof -i`、Little Snitch 或 `tcpdump`）。
3. 检查 `~/.omp/agent/`，查看 omp 在本地保存了哪些内容。

## 相关内容

- [凭据与密钥](/docs/secrets)：了解 API 密钥和 OAuth 令牌的存储、加密方式，以及如何通过认证代理或网关进行隔离。
- [工具审批](/docs/approvals)：管控 shell 命令、受限文件夹和可联网工具。
- [自定义和本地模型](/docs/custom-models)：使用 Ollama、llama.cpp 或 LM Studio 完全在本地运行模型。
- [协作与流式传输](/docs/collab)：自行托管协作中继，或查看实时会话如何加密流量。
