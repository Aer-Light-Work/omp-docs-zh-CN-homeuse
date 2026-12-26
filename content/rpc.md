RPC 模式将 omp 作为一个长期运行的进程启动，不提供终端界面。你的程序向其 stdin 写入命令，并从其 stdout 读取响应和事件，每行一个 JSON 对象。只要能启动进程并解析 JSON，就能使用 RPC 模式。

如果你的程序需要保持会话开启，以便发送多个提示词、流式接收输出、引导、取消、切换模型或回应审批请求，请使用 RPC。最接近的其他方式适用范围更窄：

| 你想要 | 使用 |
| --- | --- |
| 运行一个提示词并读取回答 | [无头模式与 CI](/docs/headless)：`omp -p` 或 `omp --mode json` |
| 在同一个进程中从 Bun 应用调用 omp | [SDK](/docs/sdk) |
| 连接支持 Agent Client Protocol 的编辑器 | [编辑器（ACP）](/docs/acp) |
| 用任意语言驱动会话 | RPC，也就是本页介绍的方式 |

## 以 RPC 模式启动 omp

```sh
omp --mode rpc --no-session
```

`--no-session` 会让对话不写入会话存储。如果想像保存其他会话一样保存此会话，就不要加这个标志。常用的启动标志在这里也适用：`--model`、`--cwd`、`--config`、`--approval-mode`，以及 [CLI 参考](/docs/cli) 中的其他标志。

启动进程时，使用三条独立的管道：

- **stdin**：你向这里写入命令，每行一个 JSON 对象，每行都以换行符结尾。
- **stdout**：omp 向这里写入响应、事件和请求，不会写入其他内容。
- **stderr**：用于日志和诊断信息。不要将其传给 JSON 解析器。

omp 写出的第一行是一个 `ready` 帧。收到这个帧后再发送任何内容。

## 发送提示词并读取回答

一次完整的交互如下所示。`→` 行是你发送的内容，其余是 omp 写出的内容。

```text
  {"type":"ready","protocolVersion":1,"supportedProtocolVersions":[1,2],"maxFrameBytes":1048576,"maxReassembledFrameBytes":67108864,"supportsBashExcludeFromContext":true}
→ {"id":"p1","type":"prompt","message":"Reply with only the word ok"}
  {"id":"p1","type":"response","command":"prompt","success":true}
  {"type":"agent_start"}
  {"type":"message_update","messageId":"msg-2","assistantMessageEvent":{"type":"text_delta","contentIndex":0,"delta":"ok"},"message":{"role":"assistant","content":[]}}
  {"type":"agent_end","messages":[],"isTerminal":true,"yielded":true}
  {"type":"prompt_result","id":"p1","agentInvoked":true,"status":"completed","sessionSettled":true}
  {"type":"session_settled"}
```

每个提示词都会触发以下三件事：

1. **一个 `response`** 带有你的 `id`，表示提示词已被接受，但不代表工作已经完成。
2. **事件**会在智能体工作期间持续发送。
3. **一个 `prompt_result`** 带有你的 `id`，说明提示词是如何结束的。

下面是仅使用 Python 标准库实现同一交互的客户端：

```python
import json
import subprocess

proc = subprocess.Popen(
    ["omp", "--mode", "rpc", "--no-session"],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    text=True,
    bufsize=1,
)

def send(frame):
    proc.stdin.write(json.dumps(frame) + "\n")
    proc.stdin.flush()

frames = (json.loads(line) for line in proc.stdout)

ready = next(frames)
if ready.get("type") != "ready":
    raise RuntimeError(f"expected ready, got {ready!r}")

send({"id": "p1", "type": "prompt", "message": "Reply with only the word ok"})

text = []
for frame in frames:
    kind = frame.get("type")

    if kind == "response" and frame.get("id") == "p1":
        if not frame["success"]:
            raise RuntimeError(frame["error"])
        if frame.get("data", {}).get("agentInvoked") is False:
            break  # a slash command handled it; no agent turn follows

    elif kind == "message_update":
        event = frame["assistantMessageEvent"]
        if event["type"] == "text_delta":
            text.append(event["delta"])

    elif kind == "prompt_result" and frame.get("id") == "p1":
        if frame["status"] != "completed":
            detail = frame.get("error", {}).get("message", frame["status"])
            raise RuntimeError(f"prompt failed: {detail}")
        break

proc.stdin.close()      # tells omp to shut down
for _ in frames:        # keep reading until omp closes stdout
    pass
proc.wait()

print("".join(text))
```

这是一个最简客户端。它跳过了 omp 可能向你发送的请求，而实际的宿主程序必须回应这些请求；参见[回应来自 omp 的请求](#answer-requests-from-omp)。

## 判断提示词何时结束

给每条命令都指定一个 `id`。omp 会在 `response` 和 `prompt_result` 中原样返回它，这是将回答与问题对应起来的唯一可靠方式。不要依赖帧的到达顺序。

提示词会以下列两种方式之一结束：

- `response` 携带 `"data": {"agentInvoked": false}`。斜杠命令当场处理了该提示词，之后不会再有 `prompt_result`。
- 收到一个带有相同 `id` 的 `prompt_result` 帧。

| `prompt_result` 字段 | 含义 |
| --- | --- |
| `status` | `completed`、`aborted` 或 `error`。 |
| `error` | 随 `status: "error"` 一同出现：`message`、`retryable`，以及在已知时提供的 `provider`、`model`、`httpStatus`。`code: "cost_cap"` 表示会话已达到支出上限。 |
| `agentInvoked` | 提示词结束且未触发智能体轮次时为 `false`。 |
| `sessionSettled` | 没有任何内容仍在运行时为 `true`。后台任务或子智能体仍可唤醒智能体时为 `false`。 |

服务提供商请求失败不等于命令失败。`response` 仍会显示 `success: true`；失败会以 `prompt_result.status: "error"` 的形式呈现。

**已回答与已结束的区别。** `prompt_result` 表示智能体已经给出回答。如果智能体启动了后台任务或子智能体，它们的结果之后仍可能触发新的轮次。当没有任何内容能再次唤醒会话时，omp 会写出一个 `session_settled` 帧。收到 `prompt_result` 时显示回答；等到收到 `session_settled` 后再关闭或回收进程。

## 实时跟踪工作进度

| 事件 | 用途 |
| --- | --- |
| `message_update` | 流式接收输出。`assistantMessageEvent.type` 是 `text_delta`、`thinking_delta` 或工具调用步骤。 |
| `message_start`、`message_end` | 获取每条完整消息。以 `message_end` 为准。 |
| `tool_execution_start`、`tool_execution_update`、`tool_execution_end` | 显示正在运行的工具及其进度和结果。 |
| `agent_start`、`agent_end` | 标记一次运行。带有 `isTerminal: false` 的 `agent_end` 表示运行仍在继续。 |
| `auto_retry_start`、`auto_compaction_start` | 说明暂停原因：omp 正在重试请求或压缩上下文。 |
| `queue_update` | 显示等待投递的消息。 |
| `notice` | 显示提示、警告或错误消息。 |

每个 `message_start`、`message_update` 和 `message_end` 都带有一个 `messageId`，对同一条消息而言，其值保持不变。

保留你在 `message_end` 中收到的消息。不要把 `agent_end.messages` 当作完整的对话记录：一次运行的规模较大时，omp 会省略已经发给你的消息。

忽略无法识别的事件类型。新的事件类型会陆续加入。要只接收你能处理的事件，请发送 `set_event_filter`，并附上事件名称列表。

## 在智能体工作时发送更多输入

| 命令 | 作用 |
| --- | --- |
| `steer` | 在当前轮次到达下一个安全时机时，将消息投递给它。 |
| `follow_up` | 将消息加入队列，等到智能体原本要停止时再投递。 |
| 带有 `streamingBehavior` 的 `prompt` | 与上述方式相同，但可以为每个提示词单独选择：`"steer"` 或 `"followUp"`。 |

```json
{"id":"s1","type":"steer","message":"Skip the migration files."}
```

如果先前的提示词仍在运行，此时发送普通的 `prompt` 会失败，除非它带有 `streamingBehavior`。

`queue_update` 事件会列出等待投递的消息。要撤回一条排队中的消息，请发送 `remove_queued_message`，并附上该消息的文本和所在队列（`"steering"` 或 `"followUp"`）。

## 取消工作

| 命令 | 停止的内容 |
| --- | --- |
| `abort` | 正在运行的轮次。尚未结束的提示词会以 `status: "aborted"` 结束。 |
| `abort_and_prompt` | 正在运行的轮次，并在同一步操作中启动一个新提示词。 |
| `abort_and_restore_queue` | 正在运行的轮次，并返回你排队中的消息，以便你将它们放回输入框。 |
| `abort_retry` | 等待执行的自动重试。 |
| `abort_bash` | 你用 `bash` 命令启动的 shell 命令。 |

## 回应来自 omp 的请求

stdout 上的一些帧是发给宿主程序的问题。每个问题都有一个 `id`，omp 会等待你在回复中带上该 `id`。等待自己的命令完成时，也要继续读取 stdout，否则轮次可能会因一个你没看到的问题而停滞。

### 审批和对话框

当工具调用需要审批，或扩展打开对话框时，omp 会发送一个 `extension_ui_request`：

```json
{"type":"extension_ui_request","id":"ui_7","method":"confirm","title":"Confirm","message":"Continue?","timeout":30000}
```

通过 stdin 回复：

```json
{"type":"extension_ui_response","id":"ui_7","confirmed":true}
```

| `method` | 回复内容 |
| --- | --- |
| `select` | `value`：所选选项的标签。工具审批以 `select` 的形式发出，其中的选项就是可选的审批决定。 |
| `confirm` | `confirmed`：`true` 或 `false`。 |
| `input`、`editor` | `value`：文本内容。 |
| `form` | `data`：按字段名称提供提交的值。请求在 `html` 中携带完整的 HTML 表单。 |
| `notify`、`setStatus`、`setWidget`、`set_editor_text`、`open_url` | 无需回复。这些仅用于通知。 |
| `cancel` | 无需回复。关闭由 `targetId` 指定的对话框。 |

要关闭任何问题，请回复 `"cancelled": true`。

默认情况下，omp 会批准所有工具调用，因此只有用户设置或你传入的 `--approval-mode` 标志要求审批时，才会出现审批请求。参见[工具审批](/docs/approvals)。

omp 会发出多少请求，取决于你如何启动它：

| 从此项开始 | 你会收到的对话框 |
| --- | --- |
| `--mode rpc` | 工具审批和扩展对话框。 |
| `--mode rpc-ui` | 除上述内容外，还会收到智能体使用其 `ask` 工具向用户提出的问题，这些问题以 `form` 请求发送。 |
| `--mode rpc --no-ui` | 不会收到任何对话框，但由你启动的 `login` 的登录步骤除外。扩展对话框采用默认答案，需要审批的工具调用会被拒绝。 |

仅当你的宿主能呈现表单时，才选择 `rpc-ui`。未应答的 `form` 会阻塞当前轮次。

### 你自己的工具

注册由你的宿主实现的工具后，智能体就能像调用其他工具一样调用它们：

```json
{"id":"t1","type":"set_host_tools","tools":[{"name":"lookup_ticket","description":"Fetch a support ticket by ID.","parameters":{"type":"object","properties":{"ticketId":{"type":"string"}},"required":["ticketId"],"additionalProperties":false}}]}
```

当智能体调用其中一个工具时，omp 会发送：

```json
{"type":"host_tool_call","id":"host_1","toolCallId":"toolu_123","toolName":"lookup_ticket","arguments":{"ticketId":"T-42"}}
```

运行该工具，并使用相同的 `id` 回复：

```json
{"type":"host_tool_result","id":"host_1","result":{"content":[{"type":"text","text":"T-42 is open."}]}}
```

要报告失败，请在顶层添加 `"isError": true`。要先以流式方式报告进度，请发送带有 `partialResult` 的 `host_tool_update` 帧。如果 omp 发送 `host_tool_cancel`，请停止 `targetId` 指定的调用。

再次发送 `set_host_tools` 会替换整组工具。

### 你自己的 URL 方案

`set_host_uri_schemes` 让你的宿主能够提供虚拟文件。注册 `db` 之类的方案后，对 `db://users/42` 的读取会以 `host_uri_request` 的形式到达，你需要用携带 `content` 的 `host_uri_result` 回复。将方案标记为 `writable`，也可接收写入请求。帧的结构见[参考文档](#requests-from-omp-and-their-replies)。

## 读取和更改会话状态

| 你想要 | 发送 |
| --- | --- |
| 查看模型、思考级别、会话文件、队列和上下文用量 | `get_state` |
| 列出模型并切换 | `get_available_models`，然后发送带有 `provider` 和 `modelId` 的 `set_model` |
| 更改思考级别 | 带有 `level` 的 `set_thinking_level` |
| 在同一进程中开始新对话 | `new_session` |
| 打开已保存的会话 | 带有 `sessionPath` 的 `switch_session` |
| 将进程绑定到会话目录并继续最新的会话 | 带有 `sessionDir` 的 `open_session` |
| 读取对话记录 | `get_messages_page`，依照 `nextCursor` 继续读取，直到该字段不再出现 |
| 立即压缩上下文 | `compact` |
| 列出用户可输入的斜杠命令 | `get_available_commands` |
| 在不调用模型的情况下运行 shell 命令 | 带有 `command` 的 `bash` |
| 登录服务提供商 | `get_login_providers`，然后发送带有 `providerId` 的 `login` |

`bash` 与其他命令并行运行，因此它的响应可能晚于你随后发送的命令的响应到达。

通过 `set_model`、`set_thinking_level` 以及队列和重试命令所做的更改仅适用于当前会话。这些更改不会修改用户的设置文件。

## 处理错误

命令失败时会返回普通响应，进程会继续运行：

```json
{"id":"m1","type":"response","command":"set_model","success":false,"error":"Model not found: provider/model"}
```

| 情况 | 你会看到 |
| --- | --- |
| 某一行不是有效的 JSON | 一条带有 `"command":"parse"` 但不含 `id` 的失败响应。下一行会正常读取。 |
| 向服务提供商发出的请求失败 | 带有 `status: "error"` 的 `prompt_result`。 |
| 扩展抛出异常 | 一个 `extension_error` 帧，而不是响应。 |
| 启动时恢复的会话所用的模型已不可用 | 先收到带有 `source: "session-model-restore"` 的 `notice` 帧，随后 omp 会在 `ready` 之前以退出码 `1` 退出。传入 `--model`，或者启动时不传入 `--resume`，再使用 `open_session`。 |
| 无法将会话写入磁盘 | 一个带有 `source: "session-persistence"` 的 `notice` 帧。 |
| omp 意外退出 | stdout 关闭。将所有尚未完成的请求视为结果未知。 |

某些失败会在 `error` 旁附带机器可读的 `code`，例如来自 `get_messages_page` 的 `session_busy` 和 `stale_cursor`。如果存在 `code`，请根据它选择处理分支，而非匹配消息文本。

## 关闭

关闭 omp 的 stdin。omp 会完成已接受的命令，拒绝所有仍在等待回答的问题，保存会话，并以退出码 `0` 退出。请持续读取 stdout，直到它关闭；omp 会等你读完最后的帧。

## 使用客户端库

你不必自行编写传输层。这些客户端会启动进程、将响应与请求一一对应、处理大帧，并将每个命令公开为一个方法。

| 语言 | 包 | 位置 |
| --- | --- | --- |
| 在 Bun 上运行的 TypeScript | `@oh-my-pi/pi-coding-agent` 中的 `RpcClient` | `bun add @oh-my-pi/pi-coding-agent` |
| Python | `omp-rpc`，以 `omp_rpc` 导入 | [omp 仓库](https://github.com/can1357/oh-my-pi)中的 `sdk/python/omp-rpc` |
| Rust | `omp-rpc` crate | 仓库中的 `sdk/rust/omp-rpc` |
| Go | `github.com/can1357/oh-my-pi/sdk/go/omp-rpc` | 仓库中的 `sdk/go/omp-rpc` |

在 TypeScript 中，告诉客户端要运行哪个命令来启动进程：

```ts
import { RpcClient } from "@oh-my-pi/pi-coding-agent";

const client = new RpcClient({ command: ["omp"], args: ["--no-session"] });
await client.start();
try {
  await client.promptAndWait("Reply with just the word hello");
  console.log(await client.getLastAssistantText());
} finally {
  await client.stop();
}
```

在 Python 中：

```python
from omp_rpc import RpcClient

with RpcClient(provider="anthropic", model="claude-sonnet-4-5") as client:
    turn = client.prompt_and_wait("Reply with just the word hello")
    print(turn.require_assistant_text())
```

仓库还提供了描述整个协议的 JSON Schema 文件 `rpc-wire.schema.json`，用于生成其他语言的客户端。该文件列出了所有命令和帧，包括本页未介绍的语音、听写和词语预测命令。

## 限制

- 一个进程一次只服务一个会话。要并发运行多个会话，请启动多个进程。
- `@file` 启动参数会被拒绝。请将文件引用放在提示词文本中，或用 `images` 字段附加图片。
- omp 在 RPC 模式下不会生成会话标题。请使用 `set_session_name` 设置标题。
- 除非 `goal.continuationModes` 设置包含 `rpc`，否则目标不会通过 RPC 自动继续执行。
- 在终端中绘制界面的扩展功能（例如自定义组件和编辑器）在 RPC 中没有对应功能。

## 协议参考

以下内容面向编写或调试客户端的读者。如果你使用其中一个客户端库，读到这里即可。

### 帧格式和大帧

每个帧都是单独占一行的 JSON 对象。启动时使用协议版本 1：omp 写出的任何一行都不会超过 `maxFrameBytes`（1 MiB）。如果响应将超过此限制，就会以 `RPC response exceeded the transport limit` 失败；如果事件超出此限制，则会省略部分字段。

要完整接收大帧，请在 `ready` 之后立即切换到版本 2：

```json
{"id":"protocol-1","type":"negotiate_protocol","protocolVersion":2}
```

返回成功响应后，omp 会将任何超出大小限制的帧拆成一连串 `rpc_chunk` 帧：

```json
{"type":"rpc_chunk","chunkId":"rpc-1","index":0,"count":7,"byteLength":1600042,"data":"eyJ0eXBlIjoicmVzcG9uc2UiLC4uLn0="}
```

要重新组装一个帧：

1. 收集具有相同 `chunkId` 的分块，直到收齐 `count` 个。`index` 从 `0` 开始连续编号。此序列中不会插入其他帧。
2. 对每个 `data` 进行 Base64 解码，然后按顺序拼接。总字节数必须等于 `byteLength`，且不得超过 `maxReassembledFrameBytes`（64 MiB）。
3. 将这些字节按 UTF-8 解码，并解析为一个 JSON 对象。将该对象视为在单独一行中收到的对象来处理。

你发送的帧不会分块。请将每个帧的大小控制在 `maxFrameBytes` 以下。

对于较长的历史记录，请使用 `get_messages_page` 分页读取，而不是使用 `get_messages`。它默认最多返回 100 条消息（`limit` 可取 1 到 256）。如果读取某一页时因 `code: "stale_cursor"` 而失败，请从头开始，不带游标。如果因 `code: "session_busy"` 而失败，请等到会话停止流式输出。

### 消息封装

每条命令都接受一个可选的字符串 `id`。每条命令都恰好收到一条响应：

```text
Success: { "id"?, "type": "response", "command": "<type>", "success": true, "data"? }
Failure: { "id"?, "type": "response", "command": "<type>", "success": false, "error": "<text>", "code"? }
```

命令按接收顺序逐条运行，但有三类操作可与其他命令并行处理：`bash`、对 omp 所发请求的回复，以及接收 `prompt` 和 `steer_subagent`。

### 命令

`?` 表示可选字段。

**提示词与队列**

| `type` | 字段 | 响应 `data` |
| --- | --- | --- |
| `prompt` | `message`, `images?`, `streamingBehavior?` | 在本地处理时为 `agentInvoked: false` |
| `steer` | `message`, `images?` | 无 |
| `follow_up` | `message`, `images?` | 无 |
| `abort` | 无 | 无 |
| `abort_and_prompt` | `message`, `images?` | 无 |
| `abort_and_restore_queue` | 无 | `steering`, `followUp`：已撤回的消息 |
| `abort_and_deliver_queue` | 无 | `aborted` |
| `resume` | 无 | 无 |
| `remove_queued_message` | `message`, `queue` | `removed` |
| `promote_queued_message` | `message` | `promoted` |
| `set_steering_mode`, `set_follow_up_mode` | `mode`：`"all"` 或 `"one-at-a-time"` | 无 |
| `set_interrupt_mode` | `mode`：`"immediate"` 或 `"wait"` | 无 |

**会话**

| `type` | 字段 | 响应 `data` |
| --- | --- | --- |
| `get_state` | 无 | 会话状态对象 |
| `get_session_stats` | 无 | 消息数量、令牌总数和费用 |
| `new_session` | `parentSession?` | `cancelled` |
| `clear_context` | 无 | `droppedCount` |
| `open_session` | `sessionDir`, `provider?`, `modelId?` | `cancelled`, `resumed`, `sessionId`, `sessionFile` |
| `switch_session` | `sessionPath`, `provider?`, `modelId?` | `cancelled` |
| `fork` | `entryId?` | `cancelled` |
| `branch` | `entryId` | `text`, `cancelled` |
| `navigate_tree` | `entryId`, `summarize?`, `customInstructions?` | `cancelled`, `editorText?` |
| `set_label` | `entryId`, `label?` | 无 |
| `set_session_name` | `name` | 无 |
| `get_messages` | 无 | `messages` |
| `get_messages_page` | `cursor?`, `limit?` | `messages`, `nextCursor?`, `totalMessages` |
| `get_entries` | `since?` | `entries`, `leafId` |
| `get_tree` | 无 | `tree`, `leafId` |
| `get_branch_messages` | 无 | `messages` |
| `get_last_assistant_text` | 无 | `text` |
| `export_html` | `outputPath?` | `path` |
| `compact` | `customInstructions?` | 压缩结果 |
| `handoff` | `customInstructions?`, `local?` | `savedPath?` 或 `null` |
| `set_auto_compaction`, `set_auto_retry` | `enabled` | 无 |
| `abort_retry` | 无 | 无 |
| `set_todos` | `phases` | `todoPhases` |
| `goal` | `op`：`get`、`create`、`resume`、`pause` 或 `drop`；`objective?`；`token_budget?` | `goal`, `state` |

**模型**

| `type` | 字段 | 响应 `data` |
| --- | --- | --- |
| `get_available_models` | 无 | `models` |
| `set_model` | `provider`, `modelId`, `thinkingLevel?`, `role?` | 所选模型 |
| `cycle_model` | 无 | `model`、`thinkingLevel`、`isScoped` 或 `null` |
| `get_available_thinking_levels` | 无 | `levels` |
| `set_thinking_level` | `level` | 无 |
| `cycle_thinking_level` | 无 | `level` 或 `null` |
| `set_fast_mode`, `set_slow_mode` | `enabled` | `enabled`（快速模式下还有 `active`） |
| `set_cache_warming` | `mode`：`"off"`、`"streaming"` 或 `"idle"` | `mode` |

**宿主集成**

| `type` | 字段 | 响应 `data` |
| --- | --- | --- |
| `negotiate_protocol` | `protocolVersion: 2` | `protocolVersion` |
| `set_event_filter` | `events`（事件名称列表，或用 `null` 表示全部事件）, `messageUpdates?` | `events`, `messageUpdates` |
| `set_host_tools` | `tools` | `toolNames` |
| `set_host_uri_schemes` | `schemes` | `schemes` |
| `set_ask_dialog` | `enabled` | `enabled` |
| `get_available_commands` | 无 | `commands` |
| `bash` | `command`, `excludeFromContext?` | 输出、退出码和截断详情 |
| `abort_bash` | 无 | 无 |
| `get_login_providers` | 无 | `providers` |
| `login` | `providerId` | `providerId` |
| `get_logout_accounts` | `providerId` | `accounts` |
| `logout` | `providerId`, `credentialId` | `remainingSource?` |

**子智能体和附带问题**

| `type` | 字段 | 响应 `data` |
| --- | --- | --- |
| `set_subagent_subscription` | `level`：`"off"`、`"progress"` 或 `"events"` | `level` |
| `get_subagents` | 无 | `subagents` |
| `get_subagent_messages` | `subagentId?`, `sessionFile?`, `fromByte?` | `entries`, `messages`, `nextByte`, `reset` |
| `steer_subagent` | `subagentId`, `message` | 无 |
| `cancel_subagent` | `subagentId` | `cancelled` |
| `btw` | `question`, `recordId?` | `record` |
| `btw_cancel` | `recordId?` | `cancelled` |
| `get_btw_history` | 无 | `records` |

`images` 是一个对象列表，每个对象都包含 `type: "image"`、以 base64 编码的 `data`，以及一个 `mimeType`（例如 `image/png`）。

子智能体帧默认关闭。使用 `"progress"` 时，omp 会发送 `subagent_lifecycle` 和 `subagent_progress` 帧；使用 `"events"` 时，它还会将各子智能体自身的事件作为 `subagent_event` 转发。

### omp 写入的帧

| `type` | 发送时机 | 主要字段 |
| --- | --- | --- |
| `ready` | 最先发送，仅一次 | `protocolVersion`, `supportedProtocolVersions`, `maxFrameBytes`, `maxReassembledFrameBytes` |
| `response` | 每条命令一次 | 参见[信封](#envelope) |
| `prompt_result` | 每条提示词一次，除非其响应已注明 `agentInvoked: false` | `id`, `status`, `agentInvoked`, `sessionSettled`, `error?` |
| `session_settled` | 会话无法再被唤醒时 | 无 |
| `agent_start`, `agent_end` | 一次运行开始或模型循环停止时 | `agent_end`：`messages`, `isTerminal`, `yielded`, `awaitingAsyncWork?` |
| `turn_start`, `turn_end` | 一次模型响应前后 | `turn_end`：`message`, `toolResults` |
| `message_start`, `message_update`, `message_end` | 单条消息的处理过程中及前后 | `messageId`, `message`；更新时另有 `assistantMessageEvent` |
| `tool_execution_start`, `tool_execution_update`, `tool_execution_end` | 一次工具调用期间及前后 | `toolCallId`, `toolName`，随后是 `args`、`partialResult`，或 `result` 和 `isError` |
| `auto_compaction_start`, `auto_compaction_end`, `manual_compaction_start`, `manual_compaction_end` | 一次压缩期间及前后 | `reason`, `action`, `result?`, `aborted` |
| `auto_retry_start`, `auto_retry_end` | 一次重试前后 | `attempt`, `maxAttempts`, `delayMs`, `errorMessage` |
| `retry_fallback_applied`, `retry_fallback_succeeded` | 重试时切换了模型 | `from`, `to`, `role` |
| `model_changed`, `thinking_level_changed` | 模型或思考级别发生变化时 | 使用 `get_state` 读取新值 |
| `queue_update` | 等待处理的消息发生变化时 | `steering`, `followUp` |
| `goal_updated` | 目标状态发生变化时 | `goal`, `state?` |
| `notice` | 会话有内容要传达时 | `level`, `message`, `source?` |
| `available_commands_update` | 启动时以及斜杠命令发生变化时 | `commands` |
| `command_output` | 在本地处理的斜杠命令输出了文本 | `text` |
| `session_info_update`, `config_update` | 斜杠命令更改了标题、模型或思考级别 | `title?`, `sessionId`；`model?`, `thinkingLevel?` |
| `extension_error` | 扩展抛出异常时 | `extensionPath`, `event`, `error` |
| `rpc_chunk` | 第 2 版中，用于超出大小限制的帧 | 参见[分帧与大型帧](#framing-and-large-frames) |
| `rpc_frame_error` | 帧即使分块也无法满足大小限制时 | `error`, `originalType?` |

`assistantMessageEvent.type` 是以下值之一：`start`、`text_start`、`text_delta`、`text_end`、`thinking_start`、`thinking_delta`、`thinking_end`、`image_end`、`toolcall_start`、`toolcall_delta`、`toolcall_end`、`done` 或 `error`。注意 `toolcall` 的拼写不含下划线。

消息包含一个 `role`，其值为 `user`、`developer`、`assistant`、`toolResult`、`bashExecution`、`pythonExecution`、`custom`、`fileMention`、`branchSummary` 或 `compactionSummary`。助手消息包含一个由块组成的 `content` 列表，每个块都带有一个 `type`，例如 `text`、`thinking`、`toolCall` 或 `image`；消息还包含 `usage` 和 `stopReason`。如果要存储消息，请保留无法识别的字段和块类型。[会话格式](/docs/session-format#message-entries)描述了相同的消息结构。

### omp 发出的请求及其回复

| omp 写入 | 你的回复 |
| --- | --- |
| `extension_ui_request`，带有 `id`、`method` 和该方法所需的字段 | `extension_ui_response`，带有相同的 `id`，以及 `value`、`confirmed`、`data`、`answers` 或 `cancelled: true` 中的一项 |
| `host_tool_call`，带有 `id`、`toolCallId`、`toolName`、`arguments` | 可选的 `host_tool_update` 帧，带有 `id` 和 `partialResult`；随后发送带有 `id` 和 `result` 的 `host_tool_result` 帧 |
| `host_tool_cancel`，带有 `targetId` | 无需回复。停止该调用。 |
| `host_uri_request`，带有 `id`、`operation`（`read` 或 `write`）、`url`，写入时还带有 `content` | `host_uri_result`，带有 `id`，读取时还带有 `content`；或 `isError: true`，带有 `error` |
| `host_uri_cancel`，带有 `targetId` | 无需回复。停止处理该请求。 |

按 `method` 划分的对话框字段：

| `method` | 字段 |
| --- | --- |
| `select` | `title`, `options`（标签）, `optionDetails?`, `timeout?` |
| `confirm` | `title`, `message`, `timeout?` |
| `input` | `title`, `placeholder?`, `timeout?`, `secret?` |
| `editor` | `title`, `prefill?` |
| `form` | `html`, `timeout?` |
| `ask` | `questions`, `timeout?`。仅在 `set_ask_dialog` 启用后发送；用 `answers` 回复。 |
| `notify` | `message`, `notifyType?` |
| `setStatus` | `statusKey`, `statusText?` |
| `setWidget` | `widgetKey`, `widgetLines?`, `widgetPlacement?` |
| `set_editor_text` | `text` |
| `open_url` | `url`, `launchUrl?`, `instructions?`。在 `login` 期间发送；如果存在 `launchUrl`，则将其打开。 |
| `cancel` | `targetId` |

如果请求带有 `timeout`，omp 会在经过该值指定的毫秒数后以默认值回复，并发送 `cancel`，以便你关闭对话框。之后收到的任何回复都会被忽略。

A `form` 回复必须满足表单自身的约束，例如 `required` 和 `pattern`。无效回复会导致发起该工具调用失败。

`set_host_tools` 的工具定义包含 `name`、`description`、`parameters`（一个 JSON Schema 对象），以及可选的 `label` 和 `hidden`。`set_host_uri_schemes` 的方案定义包含 `scheme`（没有 `://`），以及可选的 `description`、`writable` 和 `immutable`。不能注册内置方案，例如 `local` 和 `skill`。

### 客户端检查清单

1. 每个会话启动一个进程，并等待 `ready`。
2. 每行写入一个 JSON 对象，并在每次写入后刷新缓冲区。
3. 持续读取 stdout，包括命令处于等待状态时。
4. 为每条命令指定唯一的 `id`，并根据它进行匹配。
5. 将 `prompt_result` 视为“已应答”，将 `session_settled` 视为“已完成”。
6. 协商版本 2；如果可能出现较大的消息，则重新组装分块。
7. 回复每个需要回复的 `extension_ui_request`、每个 `host_tool_call` 和每个 `host_uri_request`。
8. 忽略你不认识的帧类型和字段。
9. 要停止时，关闭 stdin，读取 stdout 直至结束，并等待进程退出。

## 相关内容

- [SDK](/docs/sdk)：同一个智能体，在 Bun 进程内运行，无需协议
- [无头模式与 CI](/docs/headless)：提供一个提示词和一个退出代码，供脚本使用
- [工具审批](/docs/approvals)：omp 在运行工具前询问时
- [会话格式](/docs/session-format)：RPC 会话写入的已保存会话文件
