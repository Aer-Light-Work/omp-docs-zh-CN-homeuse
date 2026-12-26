MCP 服务器通过模型上下文协议提供工具。如果集成需要在 omp 进程之外运行、需要使用任意语言编写，或者需要作为托管服务供团队共享，就构建一个 MCP 服务器。如果工具只供 omp 使用，而且一个 TypeScript 文件就能实现，那么用[扩展](/docs/extension-authoring)更轻量。

本页介绍 omp 对服务器的要求。有关用户如何连接服务器，请参阅 [MCP 服务器](/docs/mcp)。

## 构建最简服务器

官方 SDK 负责处理协议。在项目中安装它：

```sh
npm install @modelcontextprotocol/server zod
```

将以下内容保存为 `mcp/hello.mjs`：

```js
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

function createServer() {
  const server = new McpServer({ name: "hello", version: "1.0.0" });

  server.registerTool(
    "greet",
    {
      description: "Greet one person by name.",
      inputSchema: z.object({ name: z.string().min(1).describe("The person's name") }),
    },
    async ({ name }) => ({ content: [{ type: "text", text: `Hello, ${name}!` }] }),
  );

  return server;
}

void serveStdio(createServer);
console.error("hello server running");
```

从同一项目中的会话连接服务器，然后进行测试：

```text
/mcp add hello --scope project -- node ./mcp/hello.mjs
/mcp test hello
```

`/mcp test` 会连接服务器并列出其工具，但不会调用任何工具。要运行处理程序，请提出具体请求：

> 用 hello 服务器向 Ada 打招呼。

修改服务器代码后，运行 `/mcp reconnect hello`。

## omp 如何呈现你的工具

| 你定义的内容 | omp 的处理方式 |
|---|---|
| 工具名称 | 转换为 `mcp__<server>_<tool>`，并转为小写；不属于 `a-z`、`0-9` 和 `_` 的每个字符都会替换为 `_`。如果工具名称以 `<server>_` 开头，则只移除一次该前缀。超过 64 个字符的名称会被截断，并加上哈希后缀。 |
| 工具描述 | 展示给模型。模型在查阅工具详情之前通常只能看到第一行，因此应在第一行说明工具的用途。 |
| 输入架构 | 用于在调用到达服务器之前验证参数。 |
| 服务器指令 | 添加到系统提示词中，每台服务器最多 4,000 个字符。用户可以针对单台服务器关闭这些指令。 |
| 注解，例如 `readOnlyHint` | 随工具一起记录。注解不会改变审批规则：每个 MCP 工具都被视为写入操作。参阅[工具审批](/docs/approvals)。 |

如果两个工具的名称规范化后得到相同的字符串，就会发生冲突，omp 只保留其中一个。请使用简短、互不相同的小写名称，例如 `search_issues` 和 `create_invoice`。

## 编写能适应传输过程的输入架构

omp 会在发送参数前对其进行清理：

- 值为空字符串或空对象的可选字段会被省略。必填字段、`0`、`false`、`null` 和数组会原样发送。
- 可选字段中的 `null` 会被移除，除非输入架构允许该字段使用 `null`。
- omp 自身的文件地址（例如 `local://` 路径）会替换为实际的文件系统路径。

因此，请验证实际收到的参数，不要指望模型留空的字段会带有占位值。

良好的输入架构也能帮助模型正确调用工具：

- 描述每个属性，并在适用时使用枚举和范围限制。
- 只有在缺少某字段就无法执行调用时，才将其标记为 `required`。
- 在处理程序中检查权限。输入架构不能代替授权。
- 一旦有人依赖这些名称，就保持名称不变。

## 返回结果和错误

每次调用都要返回 `content`。文本的兼容性最好：

```js
return { content: [{ type: "text", text: "Created invoice INV-1042." }] };
```

| 你返回的内容 | omp 的处理方式 |
|---|---|
| 文本内容 | 传给模型，并在会话记录中渲染为 Markdown。 |
| 图像内容 | 将图像传给模型。 |
| 嵌入式资源内容 | 与文本合并。 |
| `structuredContent` | 保留该内容，并将其以 JSON 块的形式加入结果，除非你的文本已经包含相同的 JSON。 |
| `isError: true` | 将调用标记为失败，并向模型展示你的文本。 |

对于模型能够采取措施应对的失败，请使用 `isError: true`：

```js
return { content: [{ type: "text", text: "Customer C-17 does not exist." }], isError: true };
```

仅在确实出现故障时才使用协议错误，例如依赖项不可用或存在程序缺陷。两种错误都不要包含机密信息或堆栈跟踪。

## 处理耗时较长的调用

| 情况 | omp 的处理方式 |
|---|---|
| 工具调用耗时较长 | 默认最多等待 10 分钟。用户可以使用 `timeout` 为每台服务器单独调整这一时限。 |
| 你发送进度通知 | 在工具调用中实时显示进度。每条通知都会重置超时计时，但总时长最多为一小时。 |
| 用户按下 `Esc` | 发送 `notifications/cancelled`。请停止当前工作。 |
| 其他请求，例如列出工具 | 在 30 秒后超时。 |

凡是需要几秒钟以上的操作，都应发送进度通知。

## 支持无状态请求

omp 支持 MCP 修订版 `2026-07-28`，也可回退到 `2025-11-25` 及更早版本的 `initialize` 握手方式。它会检测并记住你的服务器使用哪种方式。

这一区别会影响用户：

| 你的服务器 | omp 的运行方式 |
|---|---|
| 无状态，`2026-07-28` | 由一个进程或一个远程端点为所有配置匹配的 omp 会话提供服务。首次使用时启动，空闲时停止。 |
| 需要 `initialize` 握手 | 每个 omp 会话使用一个独立进程，在整个会话期间持续运行。 |

新版 SDK 支持无状态修订版。应尽量避免在内存中保存每个连接的状态。共享服务器可以在空闲时停止，并在下次调用时重新启动。

omp 会缓存你的工具、提示词和资源列表，因此无需启动服务器即可显示这些列表。如果列表发生变化，请声明 `listChanged` 并发送对应的 `notifications/tools/list_changed`、`notifications/prompts/list_changed` 或 `notifications/resources/list_changed`。这样，omp 无需重启即可刷新列表。

## 请求用户输入

使用 `2026-07-28` 修订版的服务器可以在工具调用、提示词请求或资源读取过程中向用户提问。omp 会将你请求的输入架构显示为表单。用户可以提交、拒绝或取消。

- omp 仅支持表单请求，不支持 URL 请求。
- omp 仅在有人可以回答时才会声明此能力。在打印模式和其他无头运行中，它不会声明此能力。发出请求前，请检查请求中的能力声明，并准备后备方案。
- 使用简单的字段：字符串、数值、布尔值和选项。为每个必填字段提供定义。

omp 还会用会话的项目目录响应 `roots/list`。

## 提供提示词和资源

- **提示词**会成为名为 `/<server>:<prompt>` 的斜杠命令。已声明的参数根据用户在命令后输入的内容填充。
- **资源**列在 `/mcp resources` 中。用户开启 `mcp.notifications` 后，omp 会订阅资源更新并将其加入对话。

## 通过 HTTP 运行

本地 stdio 服务器适合在单台机器上使用。对于托管或共享服务，请使用 Streamable HTTP 提供服务，并让用户通过 `"type": "http"` 和你的 URL 添加服务器。

- 对每个请求进行身份验证。如果使用 OAuth，请用标准的 `WWW-Authenticate` 质询响应 `401`，以便 omp 找到你的授权服务器。用户使用 `/mcp reauth <name>` 登录。
- 如果工具所需的权限超出当前会话的权限，请返回带有 `_meta["mcp/www_authenticate"]` 的错误结果。omp 会重新授权，并重试一次调用。
- omp 会自行设置 `MCP-Protocol-Version` 请求头。在 `2026-07-28` 修订版中，它还会发送 `Mcp-Method` 和 `Mcp-Name`。
- 新服务器不应使用较旧的 HTTP+SSE 传输方式。omp 仅为现有服务器提供这项支持。

## 本地服务器细节

- 除非用户设置了 `cwd`，否则 omp 会在项目目录中启动 stdio 服务器。参数中的相对路径以该目录为基准解析。
- 每行向 stdout 写入一条 JSON-RPC 消息。将日志发送到 stderr。
- 当进程退出或启动失败时，omp 会在错误消息中显示 stderr 输出的最后一部分。退出前，请向 stderr 输出清晰的说明。
- 关闭时，omp 会先关闭 stdin，再发送 `SIGTERM`，然后发送 `SIGKILL`。stdin 关闭时应退出。
- 同时接受数字和字符串类型的请求 ID。omp 默认发送数字。

## 发布

提供一条供用户运行的命令：

```text
/mcp add hello -- npx -y @you/hello-mcp
```

或者将定义以 `.omp/mcp.json` 提交到仓库，这样项目中的每个人都能使用该服务器：

```json
{
  "mcpServers": {
    "hello": {
      "command": "npx",
      "args": ["-y", "@you/hello-mcp"]
    }
  }
}
```

要将服务器与技能和命令一起打包，请在[插件](/docs/extension-authoring#package-an-extension-as-a-plugin)中放入一个 `.mcp.json`。

## 调试服务器

1. 不通过 omp 运行服务器。MCP Inspector 可以列出并调用你的工具：`npx @modelcontextprotocol/inspector node ./mcp/hello.mjs`。
2. 运行 `/mcp test hello`，检查 omp 能否连接并列出工具。
3. 让 omp 执行任务，然后在会话记录中查看工具返回的结果。
4. 每次修改代码后运行 `/mcp reconnect hello`，修改配置后运行 `/mcp reload`。

| 现象 | 检查项 |
|---|---|
| `ENOENT`，或找不到命令 | 检查 `command`、`args` 中的路径以及 `cwd`。 |
| 测试卡住或超时 | 服务器必须响应第一个请求。查看它向 stderr 输出了什么。 |
| 服务器立即断开连接 | 它在启动时崩溃了。错误消息包含它最后的 stderr 输出。 |
| 测试通过，但实际调用失败 | `/mcp test` 不会调用工具。请在 Inspector 中复现该调用。 |
| 找不到某个工具 | 两个名称经过规范化后变成了同一个字符串，或者另一个同名服务器定义优先生效。运行 `/mcp list`。 |
| 新工具没有显示 | 运行 `/mcp reconnect <name>`，或发送 `notifications/tools/list_changed`。 |
| 服务器返回 401 或 403 | 检查令牌，或运行 `/mcp reauth <name>`。 |
| 你的问题始终没有传达给用户 | 会话没有表单界面，或者服务器使用的是较旧的版本。 |

## 相关内容

- [MCP 服务器](/docs/mcp)：用户如何添加服务器、进行身份验证和管理服务器。
- [编写扩展](/docs/extension-authoring)：改为编写进程内工具，或将服务器打包到插件中。
- [工具审批](/docs/approvals)：用户如何控制工具何时运行。
- [MCP 规范](https://modelcontextprotocol.io/specification/2026-07-28)：服务器实现的协议。
