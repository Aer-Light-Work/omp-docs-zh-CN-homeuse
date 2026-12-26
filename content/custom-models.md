omp 随附一组托管服务提供商目录。本页介绍目录之外的所有情况：在你自己的机器上运行的模型、网络上的 OpenAI 兼容服务器、位于托管服务提供商前面的公司网关，或 omp 未列出的模型。

对于本地引擎，通常无需配置。对于其他情况，只需在名为 `models.yml` 的文件中描述一次端点即可。要登录内置服务提供商，请改看 [服务提供商](/docs/providers)。

## 使用本地引擎

启动服务器，然后在 omp 中打开 `/model`。omp 会在默认端口查找以下引擎，并列出它们提供的模型：

| 引擎 | omp 查找位置 | 使用以下设置更改地址 |
|---|---|---|
| Ollama | `http://127.0.0.1:11434` | `OLLAMA_BASE_URL` 或 `OLLAMA_HOST` |
| llama.cpp | `http://127.0.0.1:8080`，然后是 `http://127.0.0.1:9931` | `LLAMA_CPP_BASE_URL` |
| LM Studio | `http://127.0.0.1:1234/v1` | `LM_STUDIO_BASE_URL` |
| Apple Foundation Models | 在启用 Apple Intelligence 的 Apple 芯片 Mac 上本机运行 | 不适用 |

无需密钥。在 `/model` 中选择模型，或直接用某个模型启动 omp：

```sh
omp --model ollama/qwen3-coder:30b
```

在 shell 中检查 omp 找到了什么：

```sh
omp models ollama
```

各引擎说明：

- **Ollama。** omp 会从 Ollama 读取每个模型的上下文大小。设置 `OLLAMA_CONTEXT_LENGTH` 可告知 omp 使用不同的大小。这不会更改 Ollama 实际加载模型时使用的上下文；请在 Ollama 中配置该项。
- **LM Studio 和 llama.cpp。** omp 会读取模型加载时使用的上下文大小，并在首次响应加载模型后刷新该值。
- **Apple Foundation Models。** 该模型显示为 `apple/on-device`。omp 不会替你选择它，因为它的上下文窗口可能小于 omp 自身指令所需的窗口。请谨慎选择。
- **其他 OpenAI 兼容的本地服务器。** 如果服务器不是 LM Studio，但提供 `/v1/models`，则可以使用 LM Studio 插槽：将 `LM_STUDIO_BASE_URL` 设置为其地址。

如果你的服务器需要密钥，请运行 `/login` 并选择引擎，例如 **Ollama (Local OpenAI-compatible)**，然后粘贴密钥。

### vLLM

omp 不会自动探测 vLLM。可使用以下任一方式：

- 运行 `/login`，选择 **vLLM (Local OpenAI-compatible)**；对于无需身份验证的服务器，将密钥留空。omp 会使用 `http://127.0.0.1:8000/v1`。
- 对于位于其他地址的服务器，将其添加到 `models.yml`：

```yaml
providers:
  vllm:
    baseUrl: http://192.168.5.3:8085/v1
    auth: none
```

omp 会列出服务器报告的模型，并使用 vLLM 声明的上下文大小。

> **注意：** 小型本地模型通常难以应对 omp 的工具和长指令。如果模型能在聊天中回答，但无法完成编程任务，请先尝试更大的模型，再更改配置。

## 添加自定义服务提供商

创建 `~/.omp/agent/models.yml`。对于实现 OpenAI Chat Completions API 且无需密钥的服务器，这是最精简的配置：

```yaml
providers:
  lab:
    baseUrl: http://127.0.0.1:8000/v1
    api: openai-completions
    auth: none
    models:
      - id: Qwen/Qwen2.5-Coder-32B-Instruct
```

- `lab` 是服务提供商名称，由你选择。
- `id` 是服务器要求的确切模型 ID。
- `api` 指定服务器使用的协议。参见 [API 类型](#api-types)。

确认 omp 已加载该配置，然后发送一个提示词：

```sh
omp models lab
omp -p --model lab/Qwen/Qwen2.5-Coder-32B-Instruct "Reply with only OK"
```

要日常使用该模型，请打开 `/model` 并将其分配给一个角色。参见 [模型与角色](/docs/roles)。

### 让 omp 发现模型列表

如果服务器会列出其模型，请跳过 `models` 部分，让 omp 获取模型列表：

```yaml
providers:
  lab:
    baseUrl: http://127.0.0.1:8000/v1
    api: openai-completions
    auth: none
    discovery:
      type: openai-models-list
```

运行 `omp models refresh lab` 立即获取列表。

| `discovery.type` | 用途 |
|---|---|
| `openai-models-list` | 任何带有 `/v1/models` 端点的 OpenAI 兼容服务器。 |
| `ollama` | 位于非默认地址的 Ollama 服务器。 |
| `llama.cpp` | 位于非默认地址的 llama.cpp 服务器。 |
| `lm-studio` | 位于非默认地址的 LM Studio 服务器。 |
| `litellm` | LiteLLM 网关。 |
| `openrouter` | 在自己的 URL 下提供 OpenRouter API 的网关。 |
| `proxy` | 同时提供 OpenAI 风格和 Anthropic 风格模型的代理。 |

不要将 `ollama` 用于通用 OpenAI 兼容服务器。Ollama 发现功能会调用 Ollama 自己的端点。

响应较慢或位于远程的服务器可能需要更多时间。将 `discovery.timeoutMs` 设置为更大的毫秒数。

### 添加密钥

将 `apiKey` 指向一个环境变量：

```yaml
providers:
  myco:
    baseUrl: https://llm.internal.example/v1
    api: openai-completions
    apiKey: MYCO_LLM_API_KEY
    models:
      - id: myco-large
        name: MyCo Large
        reasoning: true
        input: [text, image]
        contextWindow: 200000
        maxTokens: 32000
```

omp 按以下顺序读取 `apiKey`：

1. 以 `!` 开头的值会被视为 shell 命令。其输出就是密钥，例如 `apiKey: "!op read op://team/llm/key"`。
2. 否则，omp 会查找具有该名称的环境变量。
3. 如果未设置此类变量，omp 会将该文本本身用作密钥。

> **警告：** 由于规则 3，拼写错误或未设置的变量名会作为密钥发送给服务器。如果收到 401 错误，请检查启动 omp 的 shell 是否已导出该变量。

| `auth` | 含义 |
|---|---|
| `apiKey`（默认） | 服务提供商需要 `apiKey`。 |
| `none` | 无需密钥。用于无需身份验证的本地服务器。 |

有些网关无论使用哪种 API，都要求将密钥放在 `Authorization: Bearer` 标头中。对此类网关请添加 `authHeader: true`。其他固定标头可添加到 `headers` 下。

### 描述模型

只有 `id` 是必填项。omp 会为其他字段填入默认值，但默认值只是估算值。请设置实际值，以确保上下文计量器、压缩和费用显示准确。

| 字段 | 作用 |
|---|---|
| `id` | 服务器要求的模型 ID。必填。 |
| `name` | 在 `/model` 中显示的标签。默认为 ID。 |
| `contextWindow` | 模型可接受的令牌总数。 |
| `maxTokens` | 模型单次回复最多可输出的令牌数。 |
| `input` | `[text]` 或 `[text, image]`。 |
| `reasoning` | 如果模型支持思考级别，则为 `true`。 |
| `cost` | 每百万令牌的价格：`input`、`output`、`cacheRead`、`cacheWrite`。 |
| `maxContextWindow` | 端点也接受的更大窗口。`/extended-context on` 可切换到该窗口。 |
| `api`、`baseUrl`、`headers` | 覆盖服务提供商针对该模型设置的值。 |

如果你没有说明模型是否支持思考，而 omp 也无法从模型名称判断，omp 会在你首次使用思考级别时查明情况。它会发送几个小型测试请求，其中只包含固定的算术问题，不包含对话中的任何内容，并记住测试结果。

## 更改内置服务提供商

不含 `models` 的服务提供商条目会调整 omp 已知的服务提供商。可用它将内置服务提供商的流量路由到公司网关，或修正某个模型的详细信息：

```yaml
providers:
  openai:
    baseUrl: https://gateway.internal.example/v1
    apiKey: COMPANY_OPENAI_KEY
    headers:
      X-Team: coding
    modelOverrides:
      gpt-5.4:
        contextWindow: 400000
```

`modelOverrides` 接受与模型条目相同的字段，但不包括 `id`，并且只更改你列出的字段。

## API 类型

| `api` | 端点使用的协议 |
|---|---|
| `openai-completions` | OpenAI Chat Completions（`/v1/chat/completions`）。本地和第三方服务器最常用的选择。 |
| `openai-responses` | OpenAI Responses（`/v1/responses`）。 |
| `azure-openai-responses` | Azure OpenAI Responses。 |
| `anthropic-messages` | Anthropic Messages（`/v1/messages`）。 |
| `google-generative-ai` | Google Gemini API。 |
| `google-vertex` | Vertex AI 上的 Gemini。 |
| `bedrock-converse-stream` | Amazon Bedrock Converse。 |

在服务提供商上设置 `api`；如果一个服务提供商混用多种协议，则在每个模型上分别设置。不使用上述任何协议的端点需要扩展；参见 [编写扩展](/docs/extension-authoring)。

## 修复兼容性问题

“OpenAI 兼容”服务器之间存在一些细微差异。omp 会自动检测大多数差异。如果请求因 400 错误而失败，请找到对应的行，并在服务提供商或单个模型的 `compat` 下添加相应选项：

```yaml
providers:
  lab:
    baseUrl: http://127.0.0.1:8000/v1
    api: openai-completions
    auth: none
    compat:
      maxTokensField: max_tokens
      supportsDeveloperRole: false
    models:
      - id: my-model
```

| 服务器的行为 | 设置 |
|---|---|
| 拒绝 `max_completion_tokens` | `compat.maxTokensField: max_tokens` |
| 拒绝 `developer` 角色 | `compat.supportsDeveloperRole: false` |
| 拒绝 `tool_choice` | `compat.supportsToolChoice: false` |
| 拒绝 `store` | `compat.supportsStore: false` |
| 拒绝 `stream_options`，或不报告词元用量 | `compat.supportsUsageInStreaming: false` |
| 拒绝 `reasoning_effort` | `compat.supportsReasoningEffort: false` |
| 要求使用另一种结构传入思考内容 | `compat.thinkingFormat`：`openai`、`openrouter`、`zai`、`qwen` 或 `qwen-chat-template` |
| 在另一个字段中返回思考内容 | `compat.reasoningContentField`：`reasoning_content`、`reasoning` 或 `reasoning_text` |
| 要求每个请求都包含额外字段 | `compat.extraBody`，一个会合并到请求体中的映射 |
| 使用 Anthropic API，但拒绝工具上的 `strict` | 在服务提供商上设置 `disableStrictTools: true`（不在 `compat` 下） |
| 在本地运行且无法解码 WebP 图像 | 在模型上设置 `imageInputDecoder: stb`（不在 `compat` 下） |

每次只更改一个选项，并且只针对实际遇到的错误进行更改。从别处复制的 `compat` 配置块可能会关闭服务器本来支持的功能。

模型的 `compat` 会与其服务提供商的相应配置合并，且模型中的值优先。如果存在 omp 无法识别的键，omp 会发出警告并指出该键，文件的其余部分仍会加载。

## 限制

- `models.yml` 是用户级文件。没有项目级的 `models.yml`。
- 它用于配置端点，而非登录流程。需要通过浏览器登录的服务提供商必须是内置的，或由扩展提供。
- 角色分配和其他设置不应放在这里。它们应放在 `config.yml` 中；请参阅[设置](/docs/settings)。
- 自动发现的信息是否准确取决于服务器报告的内容。如果上下文用量指示器显示不正确，请在模型条目或 `modelOverrides` 中自行设置 `contextWindow` 和 `maxTokens`。

## 故障排查

| 症状 | 解决方法 |
|---|---|
| **警告：models.yml 验证失败 — 自定义服务提供商已禁用** | 文件中有错误。内置服务提供商仍可正常使用。运行 `omp models` 查看哪个字段未通过验证。带有 `models` 的服务提供商需要 `baseUrl`、一个 `api`，以及 `apiKey` 或 `auth: none` 之一。 |
| `/model` 中缺少某个本地引擎的模型。 | 检查服务器是否在默认端口上运行，或设置上表中的地址变量。然后运行 `omp models refresh`。 |
| 你的服务提供商未显示。 | 运行 `omp models <provider>`。检查顶层键是否为 `providers`，文件是否为 `~/.omp/agent/models.yml`。 |
| 请求返回 401 或 403。 | 未能解析密钥。检查是否已导出 `apiKey` 中指定的变量。如果网关要求 Bearer 请求头，请添加 `authHeader: true`。 |
| 请求返回 404。 | `api` 和 `baseUrl` 与服务器不匹配。`openai-completions` 需要 Chat Completions 端点，且基础 URL 通常以 `/v1` 结尾。 |
| 自动发现未返回任何模型。 | 确认服务器正在运行且 `discovery.type` 与其匹配，然后运行 `omp models refresh <provider>`。如果服务器响应较慢，请调大 `discovery.timeoutMs`。 |
| 工具调用或思考功能因 400 错误而失败。 | 请参阅[解决兼容性问题](#fix-compatibility-problems)。 |
| 模型过早耗尽上下文，或上下文用量指示器显示不正确。 | 将 `contextWindow` 和 `maxTokens` 设为实际值。如果使用 Ollama，还要在 Ollama 中调大上下文大小。 |

## 相关内容

- [服务提供商](/docs/providers)：登录内置服务提供商和网关
- [模型和角色](/docs/roles)：将自定义模型分配给 `default`、`smol` 和其他角色
- [环境变量](/docs/env)：omp 读取的所有变量，包括本地引擎地址
- [哪些数据会离开你的设备](/docs/privacy)：使用本地模型时，哪些数据会留在设备上，哪些仍会发送出去
