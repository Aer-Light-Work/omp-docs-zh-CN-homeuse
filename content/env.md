当某个值来自 omp 外部时，适合使用环境变量，例如来自密钥管理器的 API 密钥、企业网络上的代理，或不得写入主目录的 CI 作业所需的配置。对于只需设置一次并长期保留的偏好，请使用[设置](/docs/settings)。如果只对单次运行生效，使用[启动选项](/docs/cli)通常更简洁。

```sh
# One run with a key and a proxy
ANTHROPIC_API_KEY=sk-ant-... PI_PROXY=http://proxy.internal:8080 omp -p "Summarize the last commit"
```

本页列出了大多数人需要的变量，不包含各服务提供商专用的调优参数和内部开关。

## omp 从哪里读取变量

omp 首先读取 shell 环境。对于 shell 中未设置的变量，omp 会按以下顺序查找文件：

1. 启动 omp 时所在目录中的 `.env`
2. `~/.omp/agent/.env`
3. `~/.omp/.env`
4. `~/.env`

以最先找到的值为准。shell 中导出的变量始终优先于文件中的值。

当变量、设置项和启动选项控制同一项配置时，启动选项优先，其次是变量，最后是设置文件。

## 服务提供商密钥

设置密钥后，该服务提供商的模型就会出现在 `/model` 中。对于使用 `/login` 登录的服务提供商，无需设置变量。有关已保存的登录信息和密钥，请参阅[服务提供商](/docs/providers)。

| 变量 | 服务提供商 |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic（Claude）。 |
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic，使用 OAuth 令牌。优先于 `ANTHROPIC_API_KEY`。 |
| `OPENAI_API_KEY` | OpenAI。 |
| `GEMINI_API_KEY` | Google Gemini。 |
| `XAI_API_KEY` | xAI（Grok）。 |
| `OPENROUTER_API_KEY` | OpenRouter。 |
| `GROQ_API_KEY` | Groq。 |
| `MISTRAL_API_KEY` | Mistral。 |
| `DEEPSEEK_API_KEY` | DeepSeek，用于模型和 DeepSeek 网页搜索。 |
| `COPILOT_GITHUB_TOKEN` | GitHub Copilot。 |
| `MOONSHOT_API_KEY` | Moonshot。 |
| `KIMI_API_KEY` | Kimi Code，中国大陆账号。 |
| `KIMI_CODE_GLOBAL_API_KEY` | Kimi Code，全球账号。 |

大多数其他服务提供商也采用相同方式，使用各自的变量。`omp --help` 列出了更多此类变量。

### 云平台

| 变量 | 用途 |
|---|---|
| `AZURE_OPENAI_API_KEY` | Azure OpenAI 的密钥。 |
| `AZURE_OPENAI_RESOURCE_NAME` | 你的 Azure 资源名称。omp 会据此构建端点地址。 |
| `AZURE_OPENAI_BASE_URL` | 完整的 Azure 端点地址，用于替代资源名称。 |
| `AWS_PROFILE` | 用于 Amazon Bedrock 的 AWS 配置档案。也可以搭配使用 `AWS_ACCESS_KEY_ID` 和 `AWS_SECRET_ACCESS_KEY`。 |
| `AWS_REGION` | 用于 Bedrock 的 AWS 区域。 |
| `AWS_BEARER_TOKEN_BEDROCK` | Bedrock 持有者令牌。设置后将取代配置档案。 |
| `GOOGLE_CLOUD_PROJECT` | 用于 Vertex AI 的 Google Cloud 项目。 |
| `GOOGLE_CLOUD_LOCATION` | 用于 Vertex AI 的 Google Cloud 区域。 |
| `GOOGLE_APPLICATION_CREDENTIALS` | 用于 Vertex AI 的服务账号文件路径。 |

### 网页搜索与 GitHub

| 变量 | 用途 |
|---|---|
| `EXA_API_KEY` | Exa 网页搜索。 |
| `BRAVE_API_KEY` | Brave 网页搜索。 |
| `TAVILY_API_KEY` | Tavily 网页搜索。 |
| `PERPLEXITY_API_KEY` | Perplexity 网页搜索。 |
| `FIRECRAWL_API_KEY` | Firecrawl 网页搜索和页面读取。 |
| `GITHUB_TOKEN`、`GH_TOKEN` | omp 读取 GitHub 页面和仓库时使用的令牌。优先检查 `GITHUB_TOKEN`。 |

有关 omp 如何选择搜索服务提供商，请参阅[网页与浏览器](/docs/web)。

## 端点与本地模型

| 变量 | 默认值 | 用途 |
|---|---|---|
| `OPENAI_BASE_URL` | 无 | OpenAI 请求的端点，例如网关地址。模型或服务提供商中设置的基础 URL 优先。 |
| `ANTHROPIC_BASE_URL` | `https://api.anthropic.com` | Anthropic 请求的端点，例如网关地址。 |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | omp 查找 Ollama 的地址。未设置此变量时使用 `OLLAMA_HOST`。 |
| `LM_STUDIO_BASE_URL` | `http://127.0.0.1:1234/v1` | omp 查找 LM Studio 的地址。 |
| `LLAMA_CPP_BASE_URL` | `http://127.0.0.1:8080` | omp 查找 llama.cpp 服务器的地址。 |
| `LITELLM_BASE_URL` | `http://localhost:4000/v1` | LiteLLM 代理的地址。 |

如果要改用文件定义端点和模型，请参阅[自定义模型与本地模型](/docs/custom-models)。

## 模型角色

| 变量 | 用途 |
|---|---|
| `PI_SMOL_MODEL` | 本次运行中用于 `smol` 角色的模型。等同于 `--smol`。 |
| `PI_SLOW_MODEL` | 本次运行中用于 `slow` 角色的模型。等同于 `--slow`。 |
| `PI_PLAN_MODEL` | 本次运行中用于 `plan` 角色的模型。等同于 `--plan`。 |

## 配置档案与目录

| 变量 | 默认值 | 用途 |
|---|---|---|
| `OMP_PROFILE` | 无 | 具名配置档案，拥有独立的登录信息、会话、设置和缓存。等同于 `--profile`。 |
| `PI_CONFIG_DIR` | `.omp` | omp 在主目录下使用的文件夹名称。 |
| `PI_CODING_AGENT_DIR` | `~/.omp/agent` | 存放设置、登录信息和会话的文件夹的完整路径。仅适用于默认配置档案。 |
| `PI_CODING_AGENT_SESSION_DIR` | 无 | 存放会话文件的文件夹。等同于 `--session-dir`。 |
| `PI_CONFIG_FILES` | 无 | 要加载的额外设置文件，以 `:` 分隔（Windows 上用 `;`）。在所有 `--config` 文件之前加载。 |
| `OMP_WORKTREE_DIR` | `~/.omp/wt` | 存放 omp 创建的 git 工作树的文件夹。必须是绝对路径，或以 `~` 开头。 |

## 网络、代理与证书

| 变量 | 用途 |
|---|---|
| `PI_PROXY` | 用于 omp 向服务提供商发送的所有请求的代理，包括登录和用量检查。 |
| `PI_PROXY_<PROVIDER>` | 单个服务提供商的代理。将服务提供商 ID 转为大写，并用 `_` 替换其他字符：`PI_PROXY_GITHUB_COPILOT`。对于该服务提供商的模型请求，此变量优先于 `PI_PROXY`。 |
| `HTTPS_PROXY`、`HTTP_PROXY`、`ALL_PROXY` | 标准代理变量，没有适用的 `PI_PROXY` 变量时使用。 |
| `NO_PROXY` | 不经代理访问的主机。本地地址和私有地址始终绕过代理。 |
| `NODE_EXTRA_CA_CERTS` | 额外 CA 证书包的路径，用于会检查 TLS 流量的网络。 |

## 界面与行为

| 变量 | 用途 |
|---|---|
| `VISUAL`、`EDITOR` | `Ctrl+G` 和 `/todo edit` 等命令打开的编辑器。优先使用 `VISUAL`。 |
| `PI_NO_TITLE` | 设为任意值即可关闭自动生成会话标题。等同于 `--no-title`。 |
| `PI_NO_PTY` | 设为 `1` 时，运行 shell 命令不使用伪终端。等同于 `--no-pty`。 |
| `PI_MOTION` | 动画预设：`full`、`reduced` 或 `none`。等同于 `--motion`。 |
| `PI_NOTIFICATIONS` | 设为 `off`、`0` 或 `false` 时关闭桌面通知。 |
| `PI_FORCE_IMAGE_PROTOCOL` | 强制指定图像绘制方式：`kitty`、`iterm2`、`sixel` 或 `none`。 |
| `OMP_SKIP_SETUP` | 设为除 `0`、`false` 或 `no` 之外的任意值，即可跳过首次运行的设置界面。 |
| `OMP_AUTH_ENCRYPT` | `1` 对保存的凭据进行加密；`0` 不加密保存。请参阅[凭据与机密信息](/docs/secrets)。 |

## MCP 服务器

| 变量 | 默认值 | 用途 |
|---|---|---|
| `OMP_MCP_TIMEOUT_MS` | `30000` | 向 MCP 服务器发送单次请求的超时时间，单位为毫秒。`0` 表示不设时限。 |
| `OMP_MCP_STARTUP_TIMEOUT_MS` | `250` | 交互模式启动时等待 MCP 服务器连接的时长，单位为毫秒。`0` 表示等待所有服务器连接成功或失败。 |
| `OMP_MCP_REQUIRE_READY` | 关闭 | 设为 `1` 时，如果已配置的 MCP 服务器仍在等待连接或连接失败，打印模式会在第一个轮次开始前以状态码 1 退出。否则，打印模式会发出警告并继续运行。 |

请参阅 [MCP 服务器](/docs/mcp)。

## 安装与更新

| 变量 | 默认值 | 用途 |
|---|---|---|
| `PI_INSTALL_DIR` | `~/.local/bin` | 安装脚本存放 `omp` 二进制文件的位置。 |
| `PI_BUILD_URL` | `https://build.stencil.so` | 安装程序和 `omp update` 下载二进制文件所用的服务器，可指定镜像。 |

请参阅[安装与更新](/docs/install)。

## 调试

| 变量 | 作用 |
|---|---|
| `OMP_LOG_LEVEL` | 写入日志文件的最详细级别：`error`、`warn`、`info` 或 `debug`。默认值：`debug`。 |
| `PI_DEBUG_STARTUP` | 设置任意值后，每当启动阶段开始和结束时，都会向标准错误输出一行信息。当 omp 在提示词出现前挂起时，可使用此变量。 |
| `PI_TIMING` | 设置任意值后，会将 omp 自身工作的耗时输出到标准错误。 |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | 将 OpenTelemetry 跟踪、日志和指标发送到此收集器。 |

日志文件位于 `~/.omp/logs`。有关如何收集完整报告，请参阅[故障排除](/docs/troubleshooting)。

## omp 为其运行的命令设置的变量

omp 运行的 Shell 命令可以读取这些变量。在钩子和脚本中使用它们。

| 变量 | 值 |
|---|---|
| `PI_SESSION_ID` | 当前会话的 ID。 |
| `PI_SESSION_FILE` | 会话文件的路径。会话未保存时为空。 |
| `PI_TOOL_CALL_ID` | 启动该命令的工具调用的 ID。 |

## 妥善保管密钥

- Shell 配置文件中的密钥对你启动的每个程序都可见。`~/.omp/agent/.env` 中的密钥由 omp 读取，不会在 Shell 中导出。
- 对于 omp 运行的 Shell 命令，omp 会移除来自项目 `.env` 文件的凭据。
- 如果服务提供商支持，优先使用 `/login`。登录信息由 omp 保存并自动刷新。

## 相关内容

- [服务提供商](/docs/providers)：所有服务提供商及其连接方法
- [设置](/docs/settings)：设置文件及其优先级
- [CLI 参考](/docs/cli)：可在单次运行中覆盖这些变量的标志
- [凭据和密钥](/docs/secrets)：密钥和登录信息的存储方式
