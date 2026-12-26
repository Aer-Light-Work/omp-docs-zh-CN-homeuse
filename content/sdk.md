SDK 是作为库使用的 omp 编程智能体。你的应用会创建一个会话、发送提示词并接收事件，所有操作都在同一进程中完成。它就是 CLI 运行的同一个智能体，使用相同的工具、设置和凭据。

当宿主是运行在 Bun 上的 TypeScript 或 JavaScript 时，使用 SDK。对于其他任何语言，或者当你希望 omp 在单独的进程中运行时，使用 [RPC](/docs/rpc)。如果要从 shell 脚本发送单个提示词，请使用[无头模式](/docs/headless)。

## 安装

```sh
bun add @oh-my-pi/pi-coding-agent
```

此包需要 Bun 1.4.4 或更高版本。它无法在 Node.js 上运行。

会话使用 omp 已有的凭据。在发送第一个提示词之前，使用 `omp` 和 `/login` 登录一次，或设置一个服务提供商 API 密钥，例如 `ANTHROPIC_API_KEY`。请参阅[服务提供商](/docs/providers)。

## 运行一个提示词

创建 `embed.ts`：

```ts
import { createAgentSession } from "@oh-my-pi/pi-coding-agent";

const { session, modelFallbackMessage } = await createAgentSession({
  cwd: process.cwd(),
});

if (modelFallbackMessage) {
  console.error(modelFallbackMessage);
}

const unsubscribe = session.subscribe((event) => {
  if (
    event.type === "message_update" &&
    event.assistantMessageEvent.type === "text_delta"
  ) {
    process.stdout.write(event.assistantMessageEvent.delta);
  }
});

try {
  await session.prompt("Summarize this repository in three bullets.");
  process.stdout.write("\n");
} finally {
  unsubscribe();
  await session.dispose();
}
```

在 omp 应该处理的项目目录中运行它：

```sh
bun run embed.ts
```

答案会在生成时流式输出到终端。智能体完成本轮次后，`prompt()` 会解析，其中包括它在此过程中进行的每次工具调用。

## 会话会自动获取的内容

`createAgentSession()` 无需任何选项即可运行。凡是你未指定的内容，它都会像 CLI 那样自动发现：

- 你的凭据及其可使用的模型；
- 你的[设置](/docs/settings)，包括全局设置和项目设置；
- 项目的[上下文文件](/docs/context-files)、[技能](/docs/skills)、规则、提示词模板和斜杠命令；
- 扩展、[MCP 服务器](/docs/mcp)和语言服务器；
- 设置中启用的内置工具；
- omp 常规会话存储中的已保存会话文件。

因此，在你已经用 omp 处理的项目中创建的会话，会像 omp 在该项目中的表现一样运行。仅为应用需要负责的部分传入选项。

| 选项 | 默认值 | 传入它的用途 |
| --- | --- | --- |
| `cwd` | 进程的工作目录 | 处理不同的项目。 |
| `additionalDirectories` | 无 | 添加更多工作区目录。 |
| `sessionManager` | `cwd` 的已保存会话 | 将会话保留在内存中，或恢复已保存的会话。 |
| `model` | 先从会话中选择，再从设置中选择 | 使用一个特定的模型对象。 |
| `modelPattern` | 无 | 像 `--model` 那样按名称选择模型，例如 `"opus"` 或 `"openai/gpt-5.2"`。 |
| `thinkingLevel` | 来自设置 | 设置思考级别，例如 `"low"` 或 `"high"`。 |
| `settings` | 你的设置文件 | 使用你在代码中构建的设置。 |
| `systemPrompt` | omp 的系统提示词 | 替换提示词，或传入一个用于编辑默认提示词的函数。 |
| `appendSystemPrompt` | 无 | 向默认提示词添加常驻指令。 |
| `toolNames` | 设置中启用的工具 | 按名称指定内置工具。 |
| `restrictToolNames` | `false` | 让 `toolNames` 成为完整的工具列表。 |
| `customTools` | 无 | 为智能体提供由你的应用实现的工具。 |
| `extensions` | 无 | 加载在代码中定义的扩展。 |
| `additionalExtensionPaths` | 无 | 加载额外的扩展文件。 |
| `disableExtensionDiscovery` | `false` | 跳过用户和项目的扩展。 |
| `enableMCP` | `true` | 关闭 MCP 服务器发现。 |
| `enableLsp` | `true` | 关闭语言服务器。 |
| `autoApprove` | `false` | 批准每次工具调用，类似 `--auto-approve`。 |
| `deadline` | 无 | 在指定的 Unix 毫秒时间停止会话。 |

`createAgentSession()` 返回的不只是会话。大多数宿主会用到的字段是 `session`、`modelFallbackMessage`（当 omp 无法使用请求的模型时设置，并附带原因）和 `mcpManager`。

## 将会话保留在内存中或磁盘上

默认情况下，对话会被保存，你之后可以使用 `omp --resume` 在终端 UI 中打开它。对于不应留下任何痕迹、仅限于单次请求的工作，请将会话保留在内存中：

```ts
import { createAgentSession, SessionManager } from "@oh-my-pi/pi-coding-agent";

const { session } = await createAgentSession({
  sessionManager: SessionManager.inMemory(),
});
```

要继续之前的工作，请将一个指向该会话的管理器交给会话：

```ts
// The most recent session for this project
const recent = await SessionManager.continueRecent(process.cwd());

// Or pick one from the list
const sessions = await SessionManager.list(process.cwd());
const chosen = await SessionManager.open(sessions[0].path);

const { session } = await createAgentSession({ sessionManager: chosen });
```

`session.sessionFile` 是已保存文件的路径；如果是内存中的会话，则为 `undefined`。关于已保存会话包含的内容，请参阅[会话](/docs/sessions)；关于文件布局，请参阅[会话格式](/docs/session-format)。

## 在代码中选择模型和设置

让 omp 发现凭据，然后自行选择模型和设置：

```ts
import {
  createAgentSession,
  discoverAuthStorage,
  ModelRegistry,
  SessionManager,
  Settings,
} from "@oh-my-pi/pi-coding-agent";

const authStorage = await discoverAuthStorage();
const modelRegistry = new ModelRegistry(authStorage);
await modelRegistry.refresh();

const model = modelRegistry.getAvailable()[0];
if (!model) {
  throw new Error("No model is available. Sign in with omp first.");
}

const settings = Settings.isolated({
  "compaction.enabled": true,
  "retry.enabled": true,
});

const { session } = await createAgentSession({
  authStorage,
  modelRegistry,
  model,
  thinkingLevel: "medium",
  settings,
  sessionManager: SessionManager.inMemory(),
  enableMCP: false,
});
```

`Settings.isolated()` 只会根据你传入的键构建设置，不包含其他内容，因此用户的设置文件不会泄露到你的应用中。`getAvailable()` 只会返回具有可用凭据的模型。

如果同时传入 `authStorage` 和 `modelRegistry`，请使用同一个 `authStorage` 对象构建注册表。会话创建时会拒绝不匹配的组合。

## 响应事件

`session.subscribe(listener)` 会返回一个用于移除监听器的函数。大多数宿主会处理以下事件：

| 事件 | 用途 |
| --- | --- |
| `message_update` | 流式输出。`assistantMessageEvent.type` 是 `text_delta`、`thinking_delta`、一个 `toolcall_start` / `toolcall_delta` / `toolcall_end` 步骤、`done` 或 `error`。 |
| `message_start`、`message_end` | 获取每条完整的用户消息、助手消息和工具结果消息。 |
| `tool_execution_start`、`tool_execution_update`、`tool_execution_end` | 显示工具进度。结束事件包含 `result` 和 `isError`。 |
| `turn_start`、`turn_end` | 标记一次模型响应及其工具结果。 |
| `agent_start`、`agent_end` | 标记一次运行。当没有任何内容可以继续运行时，`agent_end` 会触发一次。 |
| `agent_pause` | 确认模型已停止，但运行仍处于打开状态，例如后台任务或子智能体仍在工作时。 |
| `auto_compaction_start`、`auto_compaction_end` | 显示 omp 正在缩减上下文。 |
| `auto_retry_start`、`auto_retry_end` | 显示 omp 正在重试失败的服务提供商请求。 |
| `queue_update` | 显示等待发送的消息。 |
| `notice` | 显示会话发出的信息、警告或错误消息。 |

会话不会等待你的监听器。如果监听器执行缓慢或异步的工作，且顺序很重要，请自行将这些工作排队。

## 在智能体工作时发送更多输入

| 调用 | 作用 |
| --- | --- |
| `session.prompt(text, options?)` | 发送提示词。传入 `{ images }` 以附加图像。 |
| `session.steer(text)` | 在正在运行的轮次到达下一个安全点时向其发送消息。 |
| `session.followUp(text)` | 当智能体原本会停止时，为其排队一条消息。 |
| `session.abort()` | 取消正在运行的轮次，并等待智能体空闲。 |

在轮次运行期间调用 `prompt()`，需要在其选项中传入 `streamingBehavior: "steer"` 或 `"followUp"`。直接调用 `steer()` 或 `followUp()` 表达的意思相同，但更直白。

如果扩展中的斜杠命令处理了文本且未调用模型，`prompt()` 会返回 `false`；否则返回 `true`。

## 等待后台工作

智能体可以启动生命周期超出其轮次的后台任务和子智能体。它们的结果会唤醒会话并启动另一个轮次。在读取最终答案或释放会话之前，请等待整个运行完成：

```ts
await session.prompt("Run the test suite in the background and fix what fails.");
await session.waitForRunEnd();

console.log(session.getLastAssistantText());
```

`session.isRunActive` 会告知你运行是否仍处于打开状态，但不会等待。

## 为智能体提供来自应用的工具

自定义工具是一个包含名称、描述、参数架构和 `execute` 函数的对象。使用包导出的 `z` 构建架构。

```ts
import {
  createAgentSession,
  type CustomTool,
  z,
} from "@oh-my-pi/pi-coding-agent";

const lookupTicket: CustomTool = {
  name: "lookup_ticket",
  label: "Lookup ticket",
  description: "Fetch a support ticket by its public ticket ID.",
  parameters: z.object({ ticketId: z.string() }),

  async execute(_toolCallId, { ticketId }, _onUpdate, _context, signal) {
    const response = await fetch(
      `https://support.example.test/tickets/${encodeURIComponent(ticketId)}`,
      { signal },
    );

    if (!response.ok) {
      return {
        content: [{ type: "text", text: `Ticket lookup failed (${response.status}).` }],
        isError: true,
      };
    }

    return {
      content: [{ type: "text", text: JSON.stringify(await response.json()) }],
    };
  },
};

const { session } = await createAgentSession({
  customTools: [lookupTicket],
});
```

要让工具运行良好，需要注意三点：

- 向任何可取消的操作传入 `signal`。`session.abort()` 会通过它传递给你的代码。
- 对于模型能够处理的失败（例如“未找到”），返回 `isError: true`。仅在操作取消或出现程序缺陷时抛出异常。
- 在 `execute` 内检查权限。模式只验证参数的结构，不验证当前用户是否有权读取该工单。

要打包工具、钩子和命令，以便在你的应用程序之外复用，请改为编写扩展。参见[编写扩展](/docs/extension-authoring)。

## 限制智能体可以执行的操作

`toolNames` 用于请求工具；仅使用它并不会移除其他工具。要让它成为完整的工具列表，请添加 `restrictToolNames: true`。受限会话也不包含 MCP 服务器、扩展、自定义命令和语言服务器，除非你明确请求使用它们。

```ts
const { session } = await createAgentSession({
  toolNames: ["read", "grep", "glob"],
  restrictToolNames: true,
});
```

受限会话默认排除你自己的 `customTools`，除非你在 `toolNames` 中列出它们的名称并设置 `allowRestrictedCustomTools: true`。

工具审批遵循用户的 `tools.approvalMode` 设置，默认批准所有调用。如果该设置或单个工具的策略要求确认，而宿主无法显示确认提示，则会拒绝调用并告知模型原因。传入 `autoApprove: true` 可批准每次调用，也可以使用 `Settings.isolated({ "tools.approvalMode": "write" })` 在代码中设置模式。参见[工具审批](/docs/approvals)。

## 压缩上下文或交接

长会话会自动压缩。要在你选定的时机执行此操作：

```ts
// Summarize older history in place
await session.compact("Keep the decisions about the importer.");

// Write a handoff document and continue from it
await session.compact("Focus on what is left to do.", { mode: "handoff" });
```

调用 `session.abortCompaction()` 可取消其中任一操作。有关各方法会保留哪些内容，请参见[上下文与压缩](/docs/context)。

## 在同一进程中运行多个会话

每个顶层会话都以 `Main` 为名称注册，同一个注册表只允许有一个 `Main`。要并行运行相互独立的会话，请为每个会话分配单独的注册表：

```ts
import { AgentRegistry, createAgentSession } from "@oh-my-pi/pi-coding-agent";

const { session } = await createAgentSession({
  agentRegistry: new AgentRegistry(),
});
```

## 清理资源

务必释放会话，即使发生错误也不例外。`dispose()` 会停止正在执行的工作，关闭会话的后台任务、浏览器标签页和 MCP 连接，并关闭会话文件。调用两次也是安全的。

如果宿主有自己的异步关闭步骤，请先调用 `session.beginDispose()`。它会立即让会话停止接收新任务，因此在关闭期间不会启动任何新任务：

```ts
session.beginDispose();
await closeMyOwnResources();
await session.dispose();
```

导入 SDK 不会安装任何信号处理程序。你的应用程序自行决定如何处理 `SIGINT` 和 `SIGTERM`。

## 处理失败

| 失败情形 | 如何获知 |
| --- | --- |
| 创建会话：选项无效，或 `authStorage` 与 `modelRegistry` 不匹配 | `createAgentSession()` 返回的 Promise 会被拒绝。 |
| 恢复会话时，保存的模型已不可用 | `createAgentSession()` 返回的 Promise 会以 `Could not restore model <provider/id>` 为由被拒绝。传入 `model` 以选择模型。 |
| 缺少模型或凭据 | `session.prompt()` 返回的 Promise 会被拒绝。使用 `omp` 登录、设置 API 密钥变量，或传入你自己的 `authStorage`。 |
| 上一个提示词仍在处理时提交第二个提示词 | 除非传入 `streamingBehavior`，否则 `session.prompt()` 返回的 Promise 会被拒绝。 |
| 向服务提供商发送的请求失败 | 会收到一个 `message_update` 事件，其 `assistantMessageEvent.type` 为 `"error"`，以及一条带有 `stopReason: "error"` 的最终助手消息。 |
| 工具调用失败 | 收到带有 `isError: true` 的 `tool_execution_end`。模型会看到错误，通常会尝试其他办法。 |
| 找不到请求的模型 | `modelFallbackMessage` 会被设置，并说明 omp 改为采取了什么操作。请将它展示给用户。 |

## 在 SDK 和 RPC 之间选择

| | SDK | RPC |
| --- | --- | --- |
| 宿主语言 | 在 Bun 上运行的 TypeScript 或 JavaScript | 任何能够启动进程并解析 JSON 的语言 |
| omp 的运行位置 | 在你的进程内 | 在子进程中 |
| 你的工具 | 直接调用的函数 | 由宿主通过 stdio 响应的请求 |
| 如果 omp 崩溃 | 你的进程会受到影响 | 只有子进程会退出 |

该软件包还导出了 `RpcClient`，这是 RPC 协议的 TypeScript 客户端，适用于希望在子进程中运行 omp、但仍使用 Bun 作为宿主的情况。参见 [RPC](/docs/rpc#use-a-client-library)。

## 相关内容

- [RPC](/docs/rpc)：通过逐行 JSON 从任何语言驱动 omp
- [编写扩展](/docs/extension-authoring)：打包工具、钩子和命令以供复用
- [无头模式与 CI](/docs/headless)：从脚本提交一条提示词，无需编写代码
- [设置](/docs/settings)：可传给 `Settings.isolated()` 的键
