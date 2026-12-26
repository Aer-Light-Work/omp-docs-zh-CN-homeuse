omp 有三项语音功能。它们互相独立：按需开启。

| 你想要 | 使用 | 所需条件 |
| --- | --- | --- |
| 免提与 omp 对话 | 实时语音，`/live` | 登录 ChatGPT，或使用你自己的实时语音服务器 |
| 通过说话而不是打字来输入提示词 | 语音听写 | `stt.enabled`，以及 omp 下载一次的语音模型 |
| 听取 omp 的回复 | 语音输出 | `speech.enabled`，以及 omp 下载一次的小型语音模型 |

语音听写和语音输出默认在你的机器上运行。实时语音会将你的音频发送到语音服务。

## 与 omp 实时对话

输入 `/live` 或按下 `Ctrl+L`。输入框会替换为通话面板，omp 随即开始聆听。

```text
/live
```

像打字一样说出你的需求。实时语音模型会聆听并大声作答。如果你的请求需要在项目中执行实际工作，它会将请求交给常规 omp 会话，使用相同的模型、工具和审批，然后告知你结果。通话期间，omp 会用便于说出口的普通句子作答，而不是使用表格或代码。

| 按键 | 通话期间 |
| --- | --- |
| `Space` | 静音或取消麦克风静音 |
| `M` | 切换语音模型 |
| `Esc` 或 `Ctrl+C` | 结束通话 |
| `Ctrl+L` | 结束通话 |

实时语音使用你的 ChatGPT 账户。使用 `/login openai-codex` 登录。参见[服务提供商](/docs/providers)。

### 更改语音模型

通话期间按 `M`，或在 Tern 中点击模型名称，然后选择一个：

| 语音模型 | 账户 | 交互方式 |
| --- | --- | --- |
| GPT-Live 1.1 | ChatGPT 或 Stencil | 同时说话和聆听 |
| Grok Voice 3.0 | Stencil | 轮流交谈。仅使用这台机器的麦克风和扬声器。 |

通话会重新连接，并保留目前为止的对话。关闭 omp 前，你的选择都会保持不变。若要保留此设置，请在配置中设置：

```sh
omp config set live.provider stencil
omp config set live.model xai/grok-voice-3.0
```

这只会更改你对话的对象。实际工作仍会由会话的模型执行。

### 更改语音

不设置 `live.voice` 即可使用 ChatGPT 账户中选定的语音。若要选择其他语音，请设置其名称或 ID。即使账户的语音选择器中没有 Codex 也支持其他实时语音，例如 `haetsal` 和 `hanul`。

```sh
omp config set live.voice maple
```

### 使用你自己的语音服务器

实时语音可以连接到任何通过 WebRTC 使用 OpenAI Realtime 协议的服务器。无需 ChatGPT 账户即可使用；使用本地服务器时，还可离线使用。

```yaml
live:
  endpoint: http://127.0.0.1:8080/v1
  apiKey: MY_VOICE_KEY
  voice: alloy
```

`live.apiKey` 可接受密钥本身、环境变量名称，或会输出密钥的 `!command`。密钥只会发送到该端点。使用自定义端点时，`live.voice` 可接受服务器支持的任何语音名称。

## 语音输入提示词

语音听写会将语音转换为输入框中的文本。启用一次即可：

```sh
omp config set stt.enabled true
```

然后在输入框中按住 `Space`。omp 录音时，光标会替换为麦克风图标。松开按键后，omp 会将你说的话转录到草稿中。编辑后，照常按 `Enter`。

轻按一次 `Space` 仍会输入空格。omp 会根据按住按键时稳定重复发送的按键事件来识别长按，因此你的终端必须发送按键重复事件。

首次录音时会下载语音模型。若要选择模型并提前下载，请运行：

```sh
omp setup speech
```

在 [Tern](/docs/tern) 中，输入框也有麦克风按钮，因此你可以点击按钮进行语音输入。

### 不按 Enter 直接发送

`stt.submitTrigger` 决定语音听写是否替你发送提示词。

| 值 | 行为 |
| --- | --- |
| `never`（默认） | 插入文本并停留在输入框中。 |
| `release` | 松开按键时发送，前提是你说了两个或更多单词。 |
| `release-complete` | 松开按键时发送，前提是文本以句末标点结尾。 |
| `say-submit` | 以单词 "submit" 结尾时发送。该单词会被移除。 |

### 选择语音听写模型

语音听写模型是 `dictation` [角色](/docs/roles)。使用 `modelRoles.dictation` 设置：

```yaml
modelRoles:
  dictation: local/parakeet-tdt-0.6b-v2
```

| 模型 | 下载大小 | 适用场景 |
| --- | --- | --- |
| `local/fluid-speech-pro`（默认） | 约 800 MB | 25 种欧洲语言。在有噪音或音乐的环境中也能保持稳定。 |
| `local/parakeet-tdt-0.6b-v2` | 约 650 MB | 准确度最高的英语语音听写。 |
| `local/nemotron-streaming-en-0.6b` | 约 630 MB | 英语，说话时文本会逐步显示在草稿中。 |
| `local/whisper-large-v3-turbo` | 约 600 MB | 99 种语言。 |
| `local/whisper-small` | 约 190 MB | 支持多种语言，占用内存较少。 |
| `local/whisper-base` | 约 60 MB | 下载体积最小。 |

本地模型会将音频保留在你的机器上。语音听写也可使用 xAI 的语音转文本模型，例如 `xai-oauth/grok-voice-transcribe-2.0`；这些模型会将录音发送到 xAI。

运行 `omp models --kind stt` 可列出你可以使用的语音听写模型。

### 更改语音听写按键

按住说话和切换功能使用不同的[按键绑定](/docs/keybindings)。若要让 `Space` 停止录音，并改用切换键，请将以下内容放入 `~/.omp/agent/keybindings.yml`：

```yaml
app.stt.pushToTalk: []
app.stt.toggle: Ctrl+Shift+S
```

## 听取回复

启用 `speech.enabled` 后，omp 会在回复流式输出时将其朗读出来。

```yaml
speech:
  enabled: true
  mode: yield
  voice: edwin
```

| 设置 | 默认值 | 功能 |
| --- | --- | --- |
| `speech.enabled` | `false` | 朗读回复。 |
| `speech.mode` | `assistant` | 要朗读的内容：`assistant`（回复）、`all`（回复和思考内容），或 `yield`（仅朗读每轮的最终回复）。 |
| `speech.voice` | `harper` | 语音。 |
| `speech.speed` | `1` | 语速，范围从 `0.8` 到 `1.3`。 |
| `speech.enhanced` | `false` | 先用一个小型模型将每条回复改写为自然的口语表达。它会描述代码，并去掉链接和格式。 |
| `speech.cloud` | `false` | 使用 `speech` 角色中的云端语音模型进行朗读，而不是使用本地语音。每段朗读内容都会发送给该服务提供商。 |

本地语音包括 `harper`、`hadley`、`delia` 和 `everly`（美式英语，女性）；`easton`、`preston`、`miles` 和 `trevor`（美式英语，男性）；`maeve` 和 `bryony`（英式英语，女性）；以及 `edwin` 和 `hugh`（英式英语，男性）。本地语音模型可朗读英语，下载大小约为 68 MB。

实时通话期间，语音输出会暂停。

## 在 shell 中朗读文本

`omp say` 使用本地语音朗读文本，或将其写入 WAV 文件。

```sh
omp say "hello world"
omp say --file notes.md --voice edwin --speed 1.2
omp say "hello world" --out /tmp/hello.wav
```

## 让 omp 创建音频文件

启用 `speechgen.enabled` 后，omp 就能使用可将语音写入音频文件的工具。用普通语言提出请求即可：

```text
Read the release notes in CHANGELOG.md and save a one-minute spoken summary to summary.wav.
```

该工具使用 `speech` 角色。默认情况下，这是会写入 WAV 文件的本地语音。云端语音模型也可以写入 MP3。`tts.localVoice` 和 `tts.localSpeed` 可为此工具以及 `omp say` 设置本地语音和语速。

## 设置

| 设置项 | 默认值 | 功能 |
| --- | --- | --- |
| `live.voice` | 未设置 | 实时通话语音。默认使用 Codex 中你的 ChatGPT 帐户语音。 |
| `live.endpoint` | 未设置 | 你自己的实时语音服务器。未设置时使用 ChatGPT。 |
| `live.apiKey` | 未设置 | 发送给 `live.endpoint` 的密钥。 |
| `stt.enabled` | `false` | 开启听写。 |
| `stt.submitTrigger` | `never` | 听写何时发送提示词。 |
| `stt.language` | `en` | 要转录的语言。 |
| `speechgen.enabled` | `false` | 允许 omp 将语音写入音频文件。 |
| `tts.localVoice` | `harper` | 音频文件和 `omp say` 使用的本地语音。 |
| `tts.localSpeed` | `1` | 音频文件和 `omp say` 的语速，范围为 `0.8` 至 `1.3`。 |

`speech.*` 设置列在[收听回复](#hear-replies)下。

## 按键绑定

| 操作 | 默认按键 | 功能 |
| --- | --- | --- |
| `app.live.toggle` | `Ctrl+L` | 开始或停止实时语音 |
| `app.stt.pushToTalk` | `Space`（按住） | 按住时录音，松开时转录 |
| `app.stt.toggle` | 未绑定 | 开始或停止录音 |

`Ctrl+L` 不会清除 omp 中的屏幕。

## 故障排除

| 现象 | 解决方法 |
| --- | --- |
| **没有可用于实时通话的 Codex OAuth 凭据。** | 使用 `/login openai-codex` 登录，或设置 `live.endpoint`。 |
| **实时音频需要 openai-codex 会话服务提供商，或离线模式下的 live.endpoint。** | 在离线模式下，实时语音需要 ChatGPT 会话模型或你自己的端点。设置 `live.endpoint`。 |
| **语音转文本已禁用。请在设置中启用：stt.enabled** | 开启 `stt.enabled`。 |
| **使用按住说话语音输入前，请先结束实时模式。** | 请先结束通话。听写和实时语音不能同时运行。 |
| 按住 `Space` 会输入空格 | 你的终端不会发送按键重复。请绑定 `app.stt.toggle` 并改用该按键。 |
| **未检测到语音。** | 靠近麦克风说话，或检查系统使用的输入设备。 |
| 第一次录音启动较晚 | 语音模型正在加载。之后的录音会立即启动。 |

## 相关内容

- [Tern](/docs/tern)：麦克风按钮和通话面板
- [模型和角色](/docs/roles)：`speech` 和 `dictation` 角色
- [按键绑定](/docs/keybindings)：如何更改按键
- [哪些内容会离开你的设备](/docs/privacy)：云端语音功能会发送哪些内容
