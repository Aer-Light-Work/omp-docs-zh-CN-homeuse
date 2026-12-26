**服务提供商**是提供请求服务的账户或后端，例如 `anthropic`、`openai-codex` 或 `ollama`。**模型**选择为 `provider/model-id`，例如 `anthropic/claude-opus-5-5`。

对大多数人来说，在会话中连接服务提供商是最快的方法：

1. 启动 `omp`。
2. 运行 `/model`。
3. 选择标记为**未配置**的服务提供商，并在可用时按 `Enter` 开始其登录流程。
4. 登录完成后选择模型。

也可以在启动会话前从 shell 登录：

```sh
omp login
omp models
```

## 选择适合的途径

| 途径 | 最适合 | 第一步操作 |
|---|---|---|
| OAuth 或编程订阅 | ChatGPT Plus/Pro、Claude Pro/Max、Google AI Ultra、GitHub Copilot、Kiro、Kimi Code 及类似套餐 | 使用套餐的服务提供商 ID（而非 API 服务提供商 ID）运行 `/login`（或 `/login <provider>`） |
| API 密钥 | 按用量计费的 API、CI 和非交互式 shell | 导出服务提供商的环境变量，或在提供引导式密钥输入时运行 `/login <provider>` |
| 本地引擎 | 使用 Ollama、llama.cpp、LM Studio 或 Apple Foundation Models 进行私密或离线推理 | 启动引擎；omp 会自动发现它，无需登录 |
| 自定义端点 | 团队网关、自托管 API 和未内置的服务提供商 | 将端点添加到 `~/.omp/agent/models.yml` |

账户订阅和开发者 API 通常是不同的产品，使用不同的服务提供商 ID。Google、OpenAI 和 Anthropic 各自在下方有专门章节。

## Google

Google 有四种途径。每种途径都有自己的服务提供商 ID，因此模型前缀决定由哪种途径提供服务。

| 途径 | 服务提供商 ID | 设置 | 默认模型 |
|---|---|---|---|
| Google AI Ultra | `google-ai-ultra` | `/login google-ai-ultra` | `gemini-4-neon` |
| Gemini API 密钥 | `google` | `GEMINI_API_KEY`，或 `/login google` | `gemini-4-neon` |
| Antigravity CLI | `antigravity-cli` | `/login antigravity-cli` | `gemini-4-carbon` |
| Vertex AI | `google-vertex` | Google Cloud 凭据、项目和位置 | `gemini-4-neon` |

在 `/login` 中，套餐和 API 密钥共用一个条目：**Google（Google AI Ultra 套餐或 Gemini API 密钥）**。

### Google AI Ultra 套餐

使用 Google 账户登录，即可通过 Google AI Ultra 套餐运行 Google 的 Gemini 模型。该套餐为 omp 等第三方应用提供单独的每月额度，套餐中的四种模型共用此额度。此额度与 Google AI Ultra 在 AI Studio 和 Antigravity 中的限额分开。你需要使用已订阅 Google AI Ultra 的账户登录；[在 ai.dev/ultra 升级](https://ai.dev/ultra)。Google 关于在其他应用中使用此套餐的指南见 [ai.dev/connect](https://ai.dev/connect)。

**登录**

1. 运行 `/login`，选择 **Google（Google AI Ultra 套餐或 Gemini API 密钥）**，然后选择 **使用 Google 登录（AI Ultra）**。`/login google-ai-ultra` 会直接进入该流程；在 shell 中运行 `omp login google-ai-ultra`。
2. 在浏览器中选择已订阅此套餐的 Google 账户并批准访问。如果该账户没有 Google AI Ultra，页面也会允许你升级。
3. omp 最多等待 10 分钟，以便你有时间在 Google 升级套餐。登录后，它会提示请求遵循 Gemini API 免费服务条款。
4. 使用 `/model google-ai-ultra/gemini-4-neon` 选择套餐模型，或从 `omp --model google-ai-ultra/gemini-4-neon` 开始。

登录后，omp 会将账户列为 **Google AI Ultra**，并在套餐模型为会话提供服务时显示 **正在使用 Google AI Ultra 套餐**。

**模型**

| 模型 | 选择器 | 思考级别 | 默认级别 |
|---|---|---|---|
| Gemini 4 Neon | `google-ai-ultra/gemini-4-neon` | `low`、`medium`、`high`、`xhigh` | `high` |
| Gemini 4 Hydrogen | `google-ai-ultra/gemini-4-hydrogen` | `low`、`medium`、`high`、`xhigh` | `high` |
| Gemini 4 Carbon | `google-ai-ultra/gemini-4-carbon` | `low`、`medium`、`high` | `medium` |
| Gemini 3.5 Flash-Lite | `google-ai-ultra/gemini-3.5-flash-lite` | `minimal`、`low`、`medium`、`high` | `low` |

每种模型都支持文本和图像，具有 1,048,576 个 token 的上下文窗口，最多可输出 65,536 个 token。Flash-Lite 无法关闭思考。此套餐仅提供这四种模型；如需使用其他模型，请使用 Gemini API 密钥。

如果没有更早设置的 `smol` 默认值，后台工作会使用套餐中的 Flash-Lite，其消耗共享额度的速度比 Gemini 4 模型慢。

omp 显示的套餐请求费用，是相同 token 数量使用 Gemini API 密钥时的费用；这些费用由套餐额度承担。

**每月额度**

额度按滚动月度周期续订。输入、输出和思考 token 都会计入额度，缓存输入按较低费率计费，因此较大型的推理模型会比 Flash-Lite 更快消耗额度。另有较短时长的每分钟限额；omp 会等待限额解除并自行重试。

额度用尽后，omp 会停止向该账户的所有套餐模型发送请求，并显示：

> 你已用完 Google AI Ultra 在第三方应用中的每月额度；额度将在 `<time>` 重置。套餐中的所有 Gemini 模型共用此额度：请使用 Gemini API 密钥 (GEMINI_API_KEY)，或在 Antigravity (https://antigravity.google/) 中继续使用每周 Google AI Ultra 限额。

切换到其他套餐模型无济于事，因为它们共用额度。请使用 Gemini API 密钥、在 [Antigravity](https://antigravity.google/) 中继续，或等待额度重置。Google 报告重置时间后，该时间就会显示出来。

**同时使用套餐和 API 密钥**

`google-ai-ultra/*` 模型通过套餐运行，`google/*` 模型通过 API 密钥运行。omp 不会自行将套餐请求转到你的密钥。若要允许这样做，请添加[重试回退链](/docs/roles#configure-retry-fallback-chains)：

```yaml
retry:
  fallbackChains:
    "google-ai-ultra/*":
      - google/*
```

**在另一台计算机上登录**

Google 会让浏览器跳转回运行浏览器的计算机上的 `127.0.0.1`。如果 omp 在其他位置运行，例如通过 SSH 运行，该页面将无法加载；这是正常现象。复制页面的完整地址，并将其粘贴到提示词 **粘贴浏览器中的地址（或显示的代码）**。此提示词也接受仅输入代码。

Google 会将每次登录绑定到登录计算机上创建的密钥。因此，即使使用身份验证代理，登录信息也会保留在该计算机的 `agent.db` 中，复制登录信息也无法使用。请在每台计算机上分别登录。

**保持登录状态**

Google 结束登录状态时，omp 会将该账户登出，并要求你重新登录：

> 使用 Google 登录（AI Ultra）的账户 `<email>` 已自动登出。运行 /login 重新登录。

**登出或断开连接**

运行 `/logout google-ai-ultra` 并选择账户：

- **在此设备上登出**（`Enter`）仅从这台计算机移除登录信息。
- **断开 Google 账户连接**（`F5`）还会在 Google 端撤销 omp 的访问权限，适用于所有设备。
- **Google 账户连接**（`F6`）会打开 Google 页面，你也可以在此移除 omp。

如果 Google 当时无法撤销访问权限，omp 仍会移除登录信息，并引导你前往 Google 账户连接页面。

**错误**

| omp 提示 | 处理方法 |
|---|---|
| 在 omp 中使用 Google AI Ultra 套餐需要有效的 Google AI Ultra 订阅。 | 确认你登录的是正确的账号、[在 ai.dev/ultra 升级](https://ai.dev/ultra)，或使用 Gemini API 密钥。如果套餐在登录过程中到期，也会显示此提示。 |
| 此 Google 账号的 Google AI Ultra 套餐未启用 | 你在登录时拒绝了 Gemini 权限，或在 Google 账号的关联设置中移除了该权限。运行 `/login google-ai-ultra` 并授予权限。 |
| 模型 `<model>` 不支持按用户配额发起的请求 | 套餐不涵盖该模型或请求所用的某项功能。请选择套餐中的其他模型，或使用 Gemini API 密钥。 |
| Google 目前已关闭通过 omp 登录访问 Gemini 的权限 | 重新登录也无济于事。请稍后重试，或使用 Gemini API 密钥。 |

**隐私**

登录凭据保留在你的电脑上，密封存储在 `agent.db` 中；如果操作系统提供钥匙串密钥，就用该密钥进行保护。omp 会将套餐请求直接发送给 Google。套餐请求遵循 Google 的 [Gemini API 免费服务条款](https://ai.google.dev/gemini-api/terms#unpaid-services)；若要适用付费服务的数据条款，请使用 Gemini API 密钥。[隐私政策](https://stencil.so/legal/privacy)说明了 omp 如何处理 Google 用户数据。

### Gemini API 密钥

1. 在 [Google AI Studio](https://aistudio.google.com/apikey) 中创建密钥。
2. 导出 `GEMINI_API_KEY`，或运行 `/login`，选择 **Google (Google AI Ultra plan or Gemini API key)**，再选择 **Gemini API key**，然后粘贴密钥。`/login google` 可直接进入该选项。
3. 使用 `omp models google` 验证接入方式。

omp 保存粘贴的密钥时不会发送测试请求，因此密钥输错要到第一次请求时才会显现。使用密钥时，omp 会获取 Google 的最新模型列表，因此无需更新 omp 即可看到新的 Gemini 模型。

### Antigravity CLI

`antigravity-cli` 使用你的 Antigravity 登录凭据，通过智能体客户端协议运行 Google 的 Antigravity CLI（`agy`），从而提供你的 Antigravity 账号可用的 Gemini、Claude 和 GPT-OSS 模型。使用 `omp models antigravity-cli` 列出这些模型。

- `/login antigravity-cli` 会先显示一则有关 Google 第三方智能体指南的提示。接受提示后，使用 Google 账号登录，再粘贴授权码或回调 URL。
- omp 会从 Google 下载 `agy` 并保持其为最新版本；若要使用自己的二进制文件，请设置 `PI_AGY_PATH`。`nc`（netcat）必须位于 `PATH` 中。
- omp 单独保存自己的 `agy` 登录凭据，与本机安装的 Antigravity 使用的凭据分开。
- omp 会将每个会话的 `agy` 对话保存到磁盘，因此重启或切换到另一个已登录的账号后，可以从中断处继续。omp 每天清理一次闲置满 14 天的对话；恢复较早的会话时，则会重放其对话记录。若要保留这些对话，请在配置文件中设置 `providers.antigravity-cli.conversationSweep: false`。更新 `agy` 后，omp 还会删除比上一版本更早的已下载版本。

### Vertex AI

`google-vertex` 的费用计入你的 Google Cloud 项目。它需要凭据、项目和位置：

- 凭据：`GOOGLE_APPLICATION_CREDENTIALS`、`gcloud auth application-default login`，或 GCE 或 Cloud Run 服务账号。`GOOGLE_CLOUD_API_KEY` 可替代这三种方式。
- 项目：`GOOGLE_CLOUD_PROJECT`。位置：`GOOGLE_CLOUD_LOCATION`。

即使你的凭据尚不可用，目录也可能列出 Vertex 模型，因此请使用 `omp models google-vertex` 进行验证。Vertex 也提供 Claude 模型。[环境变量](/docs/env)列出了所有受支持的变量名。

## OpenAI

| 接入方式 | 服务提供商 ID | 配置 | 默认模型 |
|---|---|---|---|
| ChatGPT 订阅 | `openai-codex` | `/login openai-codex` | `gpt-6.1-sol` |
| ChatGPT，无头登录 | `openai-codex-device`，存储为 `openai-codex` | `/login openai-codex-device` | `gpt-6.1-sol` |
| API 密钥 | `openai` | `OPENAI_API_KEY` | `gpt-6.1-sol` |
| Azure OpenAI | `azure` | `AZURE_OPENAI_API_KEY` 和一个端点 | `gpt-5.5` |

### ChatGPT 订阅

1. 运行 `/login` 并选择 **ChatGPT Plus/Pro (Codex Subscription)**，或运行 `/login openai-codex`。
2. 在浏览器中登录并选择工作区。
3. 浏览器会重定向到 `localhost:1455`。OpenAI 只接受这个地址，因此该端口必须空闲；如果端口已被占用，omp 会在打开浏览器前停止。

在远程机器上，或浏览器回调失败时，请使用设备登录：选择 **ChatGPT Plus/Pro (Codex, headless/device)** 或运行 `/login openai-codex-device`，然后打开 `https://auth.openai.com/codex/device`，输入 omp 显示的验证码。这种方式保存的仍是同一个 `openai-codex` 账号。

有些模型需要付费套餐（不包括 Free 或 Go），而 `-spark` 模型需要 Pro。如果有多个账号，omp 会将模型请求发给套餐支持该模型的账号。

**多个工作区。** 每个 ChatGPT 工作区都视为独立账号。再次运行 `/login openai-codex` 并选择另一个工作区；当一个账号达到用量上限时，omp 会轮换到下一个账号。Spark 模型单独计量，因此用完其额度不会影响其他模型。

**用量和限制**

- 达到套餐用量上限时，omp 会提示：**你已达到 ChatGPT 用量上限（Plus 套餐）。请在约 N 分钟后重试。**
- `/usage` 和 `omp usage` 会显示 5 小时和每周用量窗口、Spark 用量，以及工作区的支出上限（如有）。
- `omp usage reset` 会列出为每个账号保存的速率限制重置次数；`omp usage reset codex/<id>` 会消耗一次。
- 如果模型支持 OpenAI 的更快服务层级，`/fast` 和 `/ultrafast` 会请求使用这些层级；这会更快地消耗套餐额度。如果处理某个轮次的账号拒绝使用该层级，omp 会以标准速度重试该轮次。

`/logout openai-codex` 会从此机器上移除登录凭据。

### API 密钥

导出 `OPENAI_API_KEY`；`openai` 中没有 `/login` 条目。`OPENAI_BASE_URL` 可覆盖基础 URL。

### Azure OpenAI

设置 `AZURE_OPENAI_API_KEY` 和一个端点：

- `AZURE_OPENAI_BASE_URL`，或者使用 `AZURE_OPENAI_RESOURCE_NAME` 来构建 `https://<resource>.openai.azure.com/openai/v1`。
- 当部署名称与模型 ID 不同时，设置 `AZURE_OPENAI_DEPLOYMENT_NAME_MAP`，例如 `gpt-5.5=my-deployment`。
- 当需要使用 `v1` 以外的版本时，设置 `AZURE_OPENAI_API_VERSION`。

如果没有端点，omp 会停止并提示：**必须提供 Azure OpenAI 基础 URL。** 使用 `omp models azure` 验证接入方式。

## Anthropic

| 接入方式 | 服务提供商 ID | 配置 |
|---|---|---|
| Claude 订阅 | `anthropic` | `/login anthropic` |
| Claude 订阅，有效期为 1 年的令牌 | `anthropic-long-lived`，存储为 `anthropic` | `/login anthropic-long-lived` |
| API 密钥 | `anthropic` | `ANTHROPIC_API_KEY` |
| Microsoft Foundry | `anthropic` | `CLAUDE_CODE_USE_FOUNDRY=1`、`ANTHROPIC_FOUNDRY_API_KEY` 和 `FOUNDRY_BASE_URL` |
| Amazon Bedrock | `amazon-bedrock` | AWS 凭据和区域 |
| Vertex AI | `google-vertex` | Google Cloud 凭据，参见 Google 一节 |

`anthropic` 的默认模型是 `claude-opus-5-6`。

### Claude 订阅

使用 Claude Pro、Max、Team 或 Enterprise 套餐。

1. 运行 `/login` 并选择 **Anthropic (Claude Pro/Max)**，或运行 `/login anthropic`。
2. 在浏览器中授权访问。如果你加入了多个组织，请在授权页面上选择一个。
3. 如果浏览器无法访问此机器，请在 omp 提示时粘贴最终重定向 URL 或授权码。

浏览器会重定向到此机器的 54545 端口；`PI_ANTHROPIC_OAUTH_CALLBACK_PORT` 可更改该端口。

**保持登录。** Anthropic 的订阅登录会在登录 30 天后失效，刷新不会延长有效期。`omp usage` 会在最后 7 天内发出提醒；届时请再次运行 `/login anthropic`。如果希望登录有效期为一年，请改选 **Anthropic (Claude Pro/Max, 1-year token)**。该令牌不会刷新，也无法通过 Anthropic 的 Files API 上传文件。两种登录方式会相互替换。

**多个账号。** 每个组织都视为一个独立账号，因此同一邮箱下的 Team 席位和个人 Max 套餐算作两个账号。再次运行 `/login anthropic`，然后选择另一个组织。omp 会根据剩余额度在各账号之间分配任务，`/logout` 会列出每个账号及其组织名称。

**用量和限额**

- `/usage` 和 `omp usage` 会显示你的套餐（例如 Max 20x），以及 5 小时、每周、各模型每周和额外用量的计量指标。
- `omp usage reset` 会列出每个账号已保存的速率限制重置次数；`omp usage reset <provider>/<id>` 会消耗一次。
- 当你的订阅达到会话限额且 Anthropic 提供低优先级服务时，`/slow on` 可让你以低优先级继续工作。每周限额仍然适用，响应可能会在等待空闲容量时暂停。
- `/fast` 会为支持的 Claude 模型启用 Anthropic 的快速模式。此模式不适用于 Bedrock 或 Vertex。

`/logout anthropic` 会从本机移除登录信息。

### API 密钥

导出 `ANTHROPIC_API_KEY`。`/login anthropic` 仅用于订阅登录，不会提示输入密钥。`ANTHROPIC_OAUTH_TOKEN` 则接受订阅令牌，且优先于 API 密钥。已保存的订阅登录优先于这两个变量，而在 `models.yml` 中固定指定的密钥又优先于该登录；请参阅[凭据与机密信息](/docs/secrets#which-credential-wins)。

### Microsoft Foundry

设置 `CLAUDE_CODE_USE_FOUNDRY=1`，将你的 Foundry 密钥填入 `ANTHROPIC_FOUNDRY_API_KEY`，并让 `FOUNDRY_BASE_URL` 指向你的 Foundry 端点。要使用双向 TLS，请同时设置 `CLAUDE_CODE_CLIENT_CERT` 和 `CLAUDE_CODE_CLIENT_KEY`；`NODE_EXTRA_CA_CERTS` 用于添加 CA。请参阅[环境变量](/docs/env)。

## 连接其他服务提供商

### 使用 OAuth 或编程套餐登录

在会话中运行 `/login`，浏览所有支持登录的服务提供商。同一家厂商的多个套餐或区域共用一个菜单项（例如，**Kimi** 下包含 Kimi Code Global、Kimi Code China 和 Moonshot API）。也可以直接跳转到某个服务提供商：

```text
/login kiro
```

在 shell 中运行 `omp login`（或 `omp login <provider>`）。如果浏览器回调无法访问远程主机，omp 会提示你以 `/login <value>` 的形式粘贴最终的重定向 URL 或代码。再次运行 `/login <provider>` 可添加其他账号或工作区；omp 会在它们之间自动轮换。

登录后，验证并选择一个模型：

```sh
omp models kiro
omp --model kiro/auto
```

使用 `/logout` 或 `/logout <provider>` 移除已保存的凭据。

### 使用 API 密钥

启动 omp 前，先导出服务提供商的密钥：

```sh
OPENROUTER_API_KEY=sk-or-... omp --model openrouter/openai/gpt-5.5
```

许多使用密钥的服务提供商也会出现在 `/login` 中，可按引导输入并验证密钥。若不想编辑 shell 启动文件，可将密钥放在 `.env` 文件中（`<project>/.env`、`~/.omp/agent/.env`、`~/.omp/.env` 或 `~/.env`）。切勿提交含有机密信息的 `.env` 文件。

如果同一服务提供商有多个凭据（例如同时有 `/login` 会话和环境变量），omp 会遵循固定的优先级顺序。有关完整的优先级规则、`.env` 的加载顺序以及凭据的存储方式，请参阅[凭据与机密信息](/docs/secrets#which-credential-wins)。

### 使用本地引擎

omp 会自动探测以下本地运行时，无需登录或配置文件：

| 服务提供商 ID | 默认端点 | 覆盖设置 | 备注 |
|---|---|---|---|
| `ollama` | `http://127.0.0.1:11434` | 先尝试 `OLLAMA_BASE_URL`，再尝试 `OLLAMA_HOST` | 默认无需密钥 |
| `llama.cpp` | `http://127.0.0.1:8080` | `LLAMA_CPP_BASE_URL` | 除非服务器要求身份验证，否则无需密钥 |
| `lm-studio` | `http://127.0.0.1:1234/v1` | `LM_STUDIO_BASE_URL` | 默认无需密钥 |
| `apple` | 在 macOS arm64 上于进程内运行 | — | 启用 Apple Intelligence 后会提供 `apple/on-device`；使用 `--model apple/on-device` 或 `/model` 主动启用 |

先启动本地引擎并加载模型，然后检查 omp 发现了哪些模型：

```sh
omp models ollama
omp --model ollama/<model-id>
```

`vllm` 也是内置的；如果你的服务器未以无需身份验证的本地端点形式开放，请对其进行配置或身份验证。在 `models.yml` 中添加相同 ID 的服务提供商会取代自动发现。

### 添加自定义端点

将兼容 OpenAI、兼容 Anthropic 或自托管的端点添加到 `~/.omp/agent/models.yml`：

```yaml
providers:
  my-gateway:
    baseUrl: https://gateway.example.com/v1
    api: openai-completions
    apiKey: MY_GATEWAY_API_KEY
    models:
      - id: fast-chat
        name: Fast Chat
        contextWindow: 128000
        maxTokens: 8192
```

`apiKey` 会先读取同名环境变量，若不存在则使用字面文本；加上 `!` 前缀即可运行 shell 命令。无需密钥的端点请使用 `auth: none`。有关通信协议 API、动态发现、请求标头和模型覆盖设置，请参阅[自定义模型与本地模型](/docs/custom-models)。

## 隐藏或限制服务提供商

在 `~/.omp/agent/config.yml` 或 `<project>/.omp/config.yml` 中的 `disabledProviders` 列出服务提供商 ID，即可隐藏这些服务提供商的所有模型，而不删除其凭据：

```yaml
disabledProviders:
  - ollama
  - path: ~/work/client-a
    providers:
      - openrouter
```

项目中的 `disabledProviders` 数组会整体替换全局数组，而不是追加到其中；如果两者都要保留，请在项目文件中重复列出全局条目。

> **注意：** `disabledProviders` 与配置发现来源（`native`、`claude`、`codex`、`agents`、`opencode`）共用同一个 ID 列表。禁用 `claude` 会停止发现 `.claude/` 文件，而不是禁用 Anthropic 模型（`anthropic`）。

检查可用模型时可使用以下命令：

```sh
omp models                 # all currently selectable models
omp models find sonnet     # search by provider, model ID, or name
omp models refresh         # force fresh online discovery
```

## 支持的服务提供商

登录后运行 `omp models`，可查看本机当前的列表。以下按类别列出了所有内置模型服务提供商的 ID：

| 类别 | 服务提供商 ID | 常用配置方式 |
|---|---|---|
| 主流 API | `anthropic`, `openai`, `google`, `deepseek`, `groq`, `mistral`, `openrouter`, `xai` | API 密钥；`anthropic`、`google`、`mistral`、`openrouter`、`deepseek` 和 `xai` 也支持 `/login` 流程 |
| 订阅与 OAuth | `openai-codex`, `google-ai-ultra`, `antigravity-cli`, `github-copilot`, `cursor`, `kiro`, `devin`, `cline-pass`, `commandcode`, `firepass`, `kimi-code-global`, `kimi-code`, `muse-code`, `ollama-cloud`, `qwen-portal`, `xai-oauth` | `/login <provider>`（其中几个也接受 API 密钥；请参阅下文的注意事项） |
| 编程与令牌套餐 | `aiand`, `alibaba-coding-plan`, `alibaba-token-plan`, `minimax-code`, `minimax-code-cn`, `umans`, `xiaomi`, `xiaomi-token-plan-ams`, `xiaomi-token-plan-cn`, `xiaomi-token-plan-sgp`, `zai`, `zhipu-coding-plan` | `/login <provider>` 或套餐对应的环境变量 |
| Git 托管平台助手 | `gitlab-duo`, `gitlab-duo-agent` | `/login <provider>` 或 `GITLAB_TOKEN` |
| 托管推理 API | `abliteration`, `aimlapi`, `arkanecloud`, `baseten`, `cerebras`, `charm-hyper`, `chutes`, `coralbricks`, `coreweave`, `deepinfra`, `fireworks`, `gmi-cloud`, `helmcode`, `huggingface`, `inception`, `meta`, `minimax`, `modal`, `modular`, `moonshot`, `nanogpt`, `novita`, `nvidia`, `otari`, `qianfan`, `refuseless`, `sakana`, `sambanova`, `scaleway`, `siliconflow`, `siliconflow-cn`, `singularityapi-dev`, `singularityapi-tech`, `snowflake`, `stepfun`, `synthetic`, `together`, `venice`, `verda`, `wafer-serverless`, `yolo-auto` | 服务提供商的 API 密钥；大多数也支持引导式 `/login <provider>` |
| 决策（评判）服务提供商 | `cloudflare-workers-ai`, `liquid`, `nace`, `typesafe` | `/login <provider>` 或 API 密钥；为 `judge` 角色分配模型 |
| 网关与聚合服务 | `bifrost`, `cloudflare-ai-gateway`, `kilo`, `litellm`, `opencode-go`, `opencode-zen`, `vercel-ai-gateway`, `zenmux` | 网关密钥，以及所需的基础 URL 或账号/网关 ID |
| 云身份验证方式 | `amazon-bedrock`, `bedrock-mantle`, `azure`, `google-vertex` | 云凭据，以及区域、项目或端点变量 |
| 本地与设备端 | `apple`, `llama.cpp`, `lm-studio`, `ollama`, `vllm` | 启动本地运行时（或在 macOS arm64 上主动启用 `apple/on-device`） |

每个服务提供商的确切环境变量名称均列在[环境变量](/docs/env)中。

## 服务提供商注意事项

| 服务提供商或系列 | 注意事项 |
|---|---|
| Kimi / Moonshot | 三条独立的接入路径，各用各的密钥：`kimi-code-global`（Kimi Code 全球版，使用 `KIMI_CODE_GLOBAL_API_KEY` 或设备登录）、`kimi-code`（中国大陆版，使用 `KIMI_API_KEY` 或设备登录）和 `moonshot`（Moonshot API，使用 `MOONSHOT_API_KEY`）。这三条路径在 `/login` 中均归在 **Kimi** 下。 |
| Kiro | `/login kiro` 支持 AWS IAM Identity Center（包括 GovCloud）、AWS Builder ID、Google/GitHub 设备登录（可通过 SSH 使用）以及 `ksk_…` API 密钥（`KIRO_API_KEY`）。如果无法根据 API 密钥自动确定唯一的区域，请设置 `KIRO_API_REGION`。模型按账户发现；默认选择器为 `kiro/auto`。 |
| Devin | `/login` 将浏览器登录（`devin`）、CLI 凭据（`devin-cli`）和 Windsurf Enterprise（`devin-windsurf`）归为一组。每个组织都视为一个独立账户。 |
| Mistral | `MISTRAL_API_KEY` 使用控制台的按量付费额度。`/login mistral` 通过浏览器登录，并签发一个与 Mistral Vibe Code 套餐配额绑定的密钥。 |
| xAI | `xai` 是付费 API 密钥接入路径（`XAI_API_KEY`）。`xai-oauth` 是 SuperGrok / X Premium+ 账户接入路径（`XAI_OAUTH_TOKEN` 或 `/login xai-oauth`）。 |
| GitHub Copilot | 使用 GitHub 的设备授权流程。企业用户必须在其 Enterprise 主机上进行身份验证；omp 会将该主机与凭据一同存储。 |
| GitLab Duo | `gitlab-duo` 是非智能体接入路径；`gitlab-duo-agent` 是 Duo Agent 接入路径。两者均接受 `GITLAB_TOKEN`，但模型目录和请求路径各不相同。 |
| Z.AI / Zhipu | `/login zai` 验证全球版编程套餐的密钥；`zai-coding-plan` 将其签发的凭据存储在 `zai`（`zai/<model>`）下。`zhipu-coding-plan` 是国内版编程套餐。对于使用 BigModel 标准账户余额的密钥（`https://open.bigmodel.cn/api/paas/v4`），请在 `models.yml` 中定义自定义服务提供商。 |
| SingularityAPI | `singularityapi-dev` 是按量付费网关（`SINGULARITYAPI_DEV_API_KEY`）。`singularityapi-tech` 是 DeepSeek 预留通道网关（`SINGULARITYAPI_TECH_API_KEY`），如果没有有效的预留名额，就会返回 `403`。密钥不可混用。 |
| Amazon Bedrock | `amazon-bedrock` 使用 AWS 凭据链和区域（或 `AWS_BEARER_TOKEN_BEDROCK`）。`bedrock-mantle` 是独立的接入路径，接受 `AWS_BEARER_TOKEN_BEDROCK` 或 SigV4 凭据。 |
| Snowflake | `/login snowflake` 使用账户标识符在浏览器中进行 OAuth 认证。若要通过环境变量进行认证，请同时设置 `SNOWFLAKE_PAT` 和 `SNOWFLAKE_ACCOUNT`。 |
| Cloudflare | `cloudflare-ai-gateway` 需要网关令牌、`CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_GATEWAY_ID`（`/login cloudflare-ai-gateway` 会存储这三项）。`cloudflare-workers-ai` 提供 Clef `judge` 模型，需要同时提供 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`。 |
| ClinePass & Command Code | `/login cline-pass`（`CLINE_API_KEY`）会发现免费模型和订阅模型，并在 `/usage` 中报告配额时间窗口。`/login commandcode`（`COMMAND_CODE_API_KEY`）会自动将 Claude、GPT 等模型的请求路由到与各自协议匹配的端点。 |
| 本地引擎 | 如果同一服务提供商 ID 已在 `models.yml` 中配置，或已列在 `disabledProviders` 中，则会跳过自动发现。`apple/on-device` 不会被自动选中，因为其上下文窗口容纳不下完整的默认提示词。 |

## 故障排查

| 症状 | 解决方法 |
|---|---|
| 服务提供商已锁定，或未出现在 `omp models` 中 | 在 `/login` 中核验凭据，并检查 `omp config get disabledProviders`。即使凭据有效，已禁用的服务提供商也不会显示。 |
| 登录成功，但模型缺失或未更新 | 先运行 `omp models refresh`，再运行 `omp models <provider>`。动态模型目录因套餐、工作区和区域而异。 |
| 使用了错误的密钥或账户 | 查看[凭据优先级](/docs/secrets#which-credential-wins)：`models.yml` 密钥或已存储的 `/login` 账户优先于环境变量。使用 `/logout <provider>` 移除已存储的账户。 |
| `Kiro API key did not resolve to one region` | 导出 `KIRO_API_REGION`（例如 `us-east-1`），然后运行 `/login kiro` 并选择 **API key**。 |
| 本地引擎未返回任何模型 | 确认服务器正在预期的 URL（`OLLAMA_BASE_URL`、`LLAMA_CPP_BASE_URL` 或 `LM_STUDIO_BASE_URL`）上监听，加载至少一个模型，然后运行 `omp models refresh`。 |
| `models.yml` 中的自定义服务提供商无法加载 | 运行 `omp models` 查看验证错误。带有 `models` 的自定义服务提供商需要 `baseUrl`、一个 `api` 值，以及 `apiKey`（或 `auth: none`）。 |

## 相关内容

- [模型与角色](/docs/roles)：为角色分配模型、设置推理强度、保存预设以及配置回退链。
- [凭据与机密信息](/docs/secrets)：凭据优先级、`.env` 加载、加密存储和认证代理。
- [自定义与本地模型](/docs/custom-models)：配置 `models.yml` 服务提供商、通信协议 API 和本地引擎。
- [环境变量](/docs/env)：服务提供商 API 密钥和端点环境变量的完整列表。
