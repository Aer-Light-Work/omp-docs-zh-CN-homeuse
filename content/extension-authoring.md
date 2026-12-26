扩展是在 omp 内部运行的 TypeScript 或 JavaScript 模块。一个模块可以响应会话事件（钩子）、添加模型可调用的工具、添加斜杠命令，以及绘制自定义界面。

当配置无法满足需求时，就编写扩展。如果要提供可复用的指令，请编写[技能](/docs/skills)。如果要接入现有服务，请连接 [MCP 服务器](/docs/mcp)。扩展用于改变行为，例如阻止某条命令、添加需要运行你的代码的工具，或改变会话在特定时刻的行为。

## 编写你的第一个扩展

将以下内容保存为 `~/.omp/agent/extensions/hello.ts`：

```ts
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	const z = pi.zod;

	// Hook: block a dangerous shell command before it runs.
	pi.on("tool_call", async event => {
		const command = event.input.command;
		if (event.toolName === "bash" && typeof command === "string" && command.includes("rm -rf")) {
			return { block: true, reason: "Blocked by extension policy" };
		}
	});

	// Tool: the model can call this.
	pi.registerTool({
		name: "word_count",
		label: "Word Count",
		description: "Count the words in a string",
		parameters: z.object({ text: z.string().describe("Text to count") }),
		async execute(_toolCallId, params) {
			const count = params.text.split(/\s+/).filter(Boolean).length;
			return { content: [{ type: "text", text: String(count) }], details: { count } };
		},
	});

	// Command: you can type /hello.
	pi.registerCommand("hello", {
		description: "Show a greeting",
		handler: async (args, ctx) => {
			ctx.ui.notify(`Hello, ${args.trim() || "world"}!`, "info");
		},
	});
}
```

重启 omp。输入 `/hello`，然后让 omp 统计一个句子中的单词数。

模块的默认导出是一个工厂函数。omp 调用它一次，并传入扩展 API，这里将该参数命名为 `pi`。工厂函数可以是 `async`。在工厂函数中完成所有注册，实际工作则留到处理函数中执行。

`@oh-my-pi/pi-coding-agent` 解析到当前正在运行的 omp 实例。无需另外安装。

## omp 从哪里加载扩展

| 来源 | 位置 |
|---|---|
| 用户目录 | `~/.omp/agent/extensions/` |
| 项目 | 启动 omp 的目录中的 `.omp/extensions/` |
| 配置项 | `extensions` 列表（位于 `config.yml` 中）：文件或包目录 |
| 命令行 | `omp --extension ./my-ext.ts` 或 `-e ./my-ext.ts`，可重复指定 |
| 已安装的插件 | 插件在其 `package.json` 中声明的条目 |

在扩展目录中，omp 会加载每个 `.ts` 或 `.js` 文件，以及每个包含 `index.ts`、`index.js` 或 `package.json` 清单的子目录。

开发时，可以只加载一个文件，不加载其他扩展：

```sh
omp --no-extensions -e ./my-ext.ts
```

`--no-extensions` 会跳过所有自动发现的扩展，但仍会加载你指定的路径。要禁用某个扩展而不删除它，请将其添加到 `disabledExtensions`，或在 `/extensions` 中关闭它：

```yaml
disabledExtensions:
  - extension-module:hello
```

冒号后面是去掉扩展名的文件名；如果是 `index.ts`，则使用目录名。

修改扩展代码后，重启 omp 使更改生效。

## 响应事件

`pi.on(event, handler)` 用于注册钩子。处理函数接收事件和一个上下文对象 `ctx`。对于部分事件，处理函数可以通过返回值改变后续行为。

| 事件 | 触发时机 | 处理函数可返回 |
|---|---|---|
| `session_start` | 会话打开时。 | 无。 |
| `input` | 提交提示词后、展开命令和模板前。 | 返回 `{ text }` 或 `{ images }` 可改写提示词，返回 `{ handled: true }` 可截留提示词。 |
| `before_agent_start` | 模型看到提示词前。 | 返回 `{ systemPrompt }` 可替换系统提示词，返回 `{ message }` 可添加消息。 |
| `context` | 每次请求前。 | 返回 `{ messages }` 可更改模型看到的内容，不影响已保存的历史记录。 |
| `tool_call` | 工具运行前。 | `{ block: true, reason }`、修改后的 `{ input }`，或 `{ additionalContext }`。 |
| `tool_result` | 工具运行后。 | 用于替换的 `content`、`details` 或 `isError`，或 `{ additionalContext }`。 |
| `assistant_message` | 助手消息定稿时。 | 包含已编辑文本块的 `{ content }`。 |
| `turn_start`、`turn_end` | 每个模型轮次开始和结束时。 | 无。 |
| `agent_start`、`agent_end` | 一次完整运行开始和结束时。 | 无。 |
| `session_stop` | 主会话即将结束本次运行时。 | 返回 `{ continue: true, additionalContext }` 或 `{ decision: "block", reason }` 可让主会话继续运行。 |
| `session_before_compact` | 压缩前。 | `{ cancel: true }` 或自定义的 `compaction` 结果。 |
| `session_before_switch`、`session_before_branch`、`session_before_tree` | 会话发生变更前。 | `{ cancel: true }`。 |
| `session_before_shutdown` | 尝试退出时。 | 返回 `{ cancel: true }` 可阻止退出。 |
| `before_subagent_spawn` | 子智能体启动前。 | 返回 `{ model }` 可重新路由，返回 `{ block: true, reason }` 可拒绝启动。 |
| `session_shutdown` | 会话关闭时。 | 无。请在此处执行清理。 |

此外，还有重试、压缩、计划审查、模式变更、MCP 通知以及用户 `!` 命令相关的事件。`ExtensionEvent` 类型列出了所有事件。

### 改写工具结果

`tool_result` 处理函数按加载顺序运行，每个处理函数都能看到前一个处理函数所做的更改：

```ts
pi.on("tool_result", async event => {
	if (event.toolName !== "bash" || event.isError) return;
	const content = event.content.map(part =>
		part.type === "text" ? { ...part, text: part.text.replaceAll(process.env.HOME ?? "", "~") } : part,
	);
	return { content };
});
```

### 添加常驻指令

```ts
pi.on("before_agent_start", async event => {
	if (event.reason !== "prompt") return;
	return { systemPrompt: [...event.systemPrompt, "Always run the linter before you finish."] };
});
```

### 处理函数规则

- 如果 `tool_call` 处理函数抛出异常或超时，工具将被阻止运行。超时上限由 `extensionHandlers.toolCallTimeoutMs` 指定，默认为 30 秒。
- 其他处理函数的时限为 30 秒。`session_shutdown` 处理函数的时限为 2 秒。
- 用户在你打开的对话框中花费的时间不计入时限。
- 对于同一个提示词，处理函数可能运行多次。不要假定副作用只会发生一次。
- 扩展也会在子智能体中加载。检查 `ctx.agent.kind === "sub"` 可仅在子智能体中执行操作，检查 `"main"` 则可跳过子智能体。

## 添加工具

`pi.registerTool` 用于添加模型可调用的工具。

```ts
pi.registerTool({
	name: "repo_stats",
	label: "Repo Stats",
	description: "Count tracked files that match a glob",
	approval: "read",
	parameters: pi.zod.object({
		glob: pi.zod.string().optional().describe("Glob, default **/*.ts"),
	}),
	async execute(_toolCallId, params, signal, onUpdate, ctx) {
		onUpdate?.({ content: [{ type: "text", text: "Scanning..." }], details: { count: 0 } });
		const result = await pi.exec("git", ["ls-files", params.glob ?? "**/*.ts"], { signal, cwd: ctx.cwd });
		if (result.code !== 0) throw new Error(result.stderr || "git ls-files failed");
		const count = result.stdout.split("\n").filter(Boolean).length;
		return { content: [{ type: "text", text: `Found ${count} files` }], details: { count } };
	},
});
```

| 字段 | 默认值 | 用途 |
|---|---|---|
| `name` | 必填 | 模型调用工具时使用的名称。请使用 `snake_case`。名称必须唯一。 |
| `label` | 必填 | 界面中显示的名称。 |
| `description` | 必填 | 告诉模型何时使用该工具。 |
| `parameters` | 必填 | 输入架构。使用 `pi.zod` 构建。 |
| `execute` | 必填 | 运行工具。参数：`toolCallId`、`params`、`signal`、`onUpdate`、`ctx`。 |
| `approval` | `exec` | [审批](/docs/approvals)级别：`read`、`write` 或 `exec`。 |
| `loadMode` | `discoverable` | `essential` 让工具保留在模型的顶层工具列表中。 |
| `hidden` | `false` | 不列出该工具，除非在 `--tools` 或子智能体的 `tools` 中指定了它。 |
| `defaultInactive` | `false` | 注册工具，但在调用 `pi.setActiveTools()` 前不启用。 |
| `renderCall`、`renderResult` | 无 | 绘制工具调用和结果。参见[绘制自定义界面](#draw-custom-ui)。 |

`execute` 的规则：

- 返回 `{ content, details }`。`content` 会传给模型。`details` 是供渲染器使用和重建状态的结构化数据。
- 抛出异常来报告失败。omp 会将该异常转换为失败的工具结果。
- 调用 `onUpdate` 以流式传送部分结果。
- 将 `signal` 传给任何耗时较长的操作，以便 `Esc` 可以取消该操作。
- 调用 `ctx.addAdditionalContext?.("...")` 可在返回结果的同时向模型提供一条指令。

要封装内置工具，请注册一个同名工具，并通过 `ctx.invokeTool` 调用原工具。

## 添加命令

```ts
pi.registerCommand("checkpoint", {
	description: "Start a fresh session after the current run",
	handler: async (args, ctx) => {
		await ctx.waitForIdle();
		if (await ctx.ui.confirm("New session?", "The current one stays in history.")) {
			await ctx.newSession();
		}
	},
});
```

`args` 是在命令名之后输入的所有内容。命令处理函数可通过 `ctx` 使用额外的会话控制功能：`waitForIdle()`、`newSession()`、`switchSession()`、`branch()`、`navigateTree()` 和 `reload()`。

与内置命令同名的命令会被跳过。

你还可以注册键盘快捷键和命令行标志：

```ts
pi.registerShortcut("ctrl+alt+h", {
	description: "Say hello",
	handler: ctx => ctx.ui.notify("Hello", "info"),
});

pi.registerFlag("strict", { description: "Enable strict policy", type: "boolean", default: false });
// later, in a handler: pi.getFlag("strict")
```

omp 保留了某些组合键供自身使用，例如 `ctrl+c`、`escape` 和 `enter`。使用保留组合键的快捷键不会被绑定。可在处理函数中调用 `pi.getShortcutConflict(chord)` 进行检查。

## 与用户交互

`ctx.ui` 可在所有处理函数中使用：

| 方法 | 用途 |
|---|---|
| `notify(message, type)` | 显示通知。`type` 为 `info`、`warning` 或 `error`。 |
| `confirm(title, message)` | 询问是或否。解析为布尔值。 |
| `select(title, options)` | 让用户选择一个选项。解析为该选项的标签或 `undefined`。 |
| `input(title, placeholder)` | 请求输入一行文本。 |
| `editor(...)` | 请求输入较长的文本。 |
| `setStatus(key, text)` | 在状态行中显示简短的状态信息。传入 `undefined` 可清除该信息。 |
| `setWidget(key, content, options)` | 在提示词输入区的上方或下方显示若干行内容。 |
| `setEditorText(text)` | 将文本填入提示词输入区。 |
| `custom(factory, options)` | 显示自定义视图并让其保持键盘焦点，直到该视图调用 `done`。 |

并非所有模式都有屏幕。`ctx.mode` 的值可以是 `tui`、`rpc`、`json` 或 `print`。当 `ctx.hasUI` 为 `false` 时，对话框会返回默认值，其余操作不会执行任何动作。在 RPC 模式下，对话框会转发给客户端，且 `custom` 不可用。执行任何需要终端的操作前，请先检查终端是否可用：

```ts
if (ctx.mode !== "tui") return;
```

## 发送消息并保存状态

在处理程序中调用这些方法，不要在工厂函数中调用。扩展仍在加载时，调用这些方法会抛出异常。

| 调用 | 用途 |
|---|---|
| `pi.sendUserMessage(text, { deliverAs })` | 提交提示词，效果与用户手动输入相同。 |
| `pi.sendMessage(message, options)` | 添加自定义消息。omp 空闲时，`{ triggerTurn: true }` 会启动一个轮次。 |
| `pi.appendEntry(customType, data)` | 在会话中保存模型不可见的数据。 |
| `pi.exec(command, args, options)` | 运行程序。返回的 Promise 解析为包含 `stdout`、`stderr`、`code` 和 `killed` 的结果。 |
| `pi.setActiveTools(names)` | 更改启用的工具。 |
| `pi.setModel(...)`、`pi.setThinkingLevel(...)` | 更改模型或思考级别。 |

`deliverAs` 控制轮次运行期间的投递时机：`steer` 将消息投递到当前运行中，`followUp` 等待当前运行结束，`nextTurn` 等待下一个轮次。

要在重启后保留状态，请使用 `appendEntry` 保存，并在会话启动或切换分支时重建状态：

```ts
const KEY = "com.example.hello.state";

pi.on("session_start", async (_event, ctx) => {
	let latest: unknown;
	for (const entry of ctx.sessionManager.getBranch()) {
		if (entry.type === "custom" && entry.customType === KEY) latest = entry.data;
	}
	// restore from `latest`
});
```

为 `customType` 使用带有包名限定的名称。模块级变量会与子智能体会话共享，因此请将各会话独有的状态保存在工厂函数内部。

对于后台任务，请使用 `ctx.setInterval` 和 `ctx.setTimeout`。它们会捕获错误，并在会话关闭时停止。普通的 `setInterval` 回调抛出错误会导致会话崩溃。

## 绘制自定义界面

渲染器决定工具调用、工具结果和自定义消息的显示方式。渲染器返回以下三种值之一：

| 返回值 | omp 绘制的内容 |
|---|---|
| 节点 | 来自 `@oh-my-pi/pi-tui`、以 JSX 编写的界面元素。它们可以在任何终端中绘制，也可以在 [Tern](/docs/tern) 中原生绘制。 |
| 行对象 `{ render(width): string[] }` | 返回的字符串，每个字符串占一行。宽度超过 `width` 的行会被截断。 |
| `undefined` | 不绘制任何内容；如果 omp 有默认显示方式，则使用默认方式。 |

如果渲染器抛出异常，omp 会报告错误并回退到通用卡片。

使用行对象不需要导入任何内容：

```ts
pi.registerTool({
	// name, label, description, parameters, execute as above
	renderResult: (result, { expanded }, theme) => ({
		render: width => {
			const lines = result.content.map(part => (part.type === "text" ? part.text : ""));
			return expanded ? lines : [theme.fg("muted", `${lines.length} lines`)];
		},
	}),
});
```

如果使用节点，请将渲染器放在以 JSX pragma 开头的 `.tsx` 文件中，并在扩展中导入它：

```tsx
/** @jsxImportSource @oh-my-pi/pi-tui */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

export function registerSearch(pi: ExtensionAPI) {
	pi.registerTool({
		name: "search_notes",
		label: "Search Notes",
		description: "Search project notes",
		parameters: pi.zod.object({ query: pi.zod.string() }),
		async execute(_id, params) {
			return { content: [{ type: "text", text: `No notes match ${params.query}` }], details: {} };
		},
		renderCall: args => <text spans={[{ t: "search ", s: "toolTitle strong" }, { t: args.query }]} />,
		renderResult: (result, { expanded }) => (
			<md text={expanded ? result.content.map(part => ("text" in part ? part.text : "")).join("\n") : "done"} />
		),
	});
}
```

小写标签表示节点类型，例如 `col`、`row`、`text`、`md`、`code`、`card` 和 `spinner`。`text` 节点接受 `spans`，也就是带有主题样式标记的文本片段。当节点读取的某个 `signal` 发生变化时，节点会重绘。

每个渲染器都会收到当前主题：`theme.fg(color, text)`、`theme.bg(color, text)`、`theme.style(tokens, text)`、`theme.symbols`，以及 `bold`、`italic`、`underline`、`strikethrough` 和 `inverse`。请使用主题颜色而非固定颜色，让界面与用户的[主题](/docs/themes)保持一致。

还可以在以下位置绘制：

| API | 绘制的内容 |
|---|---|
| `pi.registerMessageRenderer(customType, renderer)` | 使用 `pi.sendMessage` 发送的消息。 |
| `ctx.ui.setWidget(key, factory)` | 提示词上方或下方的小组件。 |
| `ctx.ui.custom(factory, options)` | 获得焦点的视图。`{ overlay: true }` 覆盖在会话记录上方绘制，`{ fullscreen: true }` 占据整个屏幕。 |
| `ctx.ui.composer` | 提示词上的钩子：`addKeyHandler`、`addDecorator`、`setSubmitTransform`、`setShape`。 |
| `pi.registerComposerShape(shape)` | `/settings` 中 **Composer Shape** 下的新布局。 |
| `pi.registerAssistantThinkingRenderer(renderer)` | 每个思考块下方的额外界面元素。 |
| `pi.registerAssistantTextRenderer(renderer)` | 仅用于显示的助手文本改写。用户必须启用 `extensionRenderers.assistantText`。 |
| `pi.registerTranscriptPresenter(presenter)` | 将会话记录中的一个块显示为 `full`、`compact` 或 `hidden`。用户必须启用 `extensionRenderers.transcriptPresenters`。 |

### 迁移旧版扩展

omp 已将基于组件的界面库替换为基于节点的 `@oh-my-pi/pi-tui`。导入 `@mariozechner/pi-tui`、`@earendil-works/pi-tui` 或旧 API 中已移除部分的扩展无法加载。错误消息会指出有问题的导入项。

| 以前 | 现在 |
|---|---|
| `Text`、`Container`、`Box`、`Spacer`、`Markdown` 组件 | `<text>`、`<col>`、`<row>`、`<md>` 等 JSX 节点，或行对象。 |
| 带有 `render(width)` 和 `handleInput(data)` 的 `Component` 类 | 保留为行对象。移除 `implements Component` 和对应的导入。 |
| `tui.requestRender()` | 行对象使用 `ui.requestRender()`。节点会根据响应式信号重绘。 |
| `tui.terminal.columns` 和 `rows` | `ui.size()` |
| 在外部程序运行前后使用的 `tui.stop()` 和 `tui.start()` | `await ui.suspend(() => run())` |
| `ctx.ui.custom(..., { overlayOptions })` | `{ overlay: true }` 和 `{ fullscreen: true }`。定位选项已移除。 |
| `ctx.ui.setEditorComponent(factory)` | `ctx.ui.composer` 钩子。 |
| 工具上的 `describeCall`、`describeResult` | 从 `renderCall` 和 `renderResult` 返回节点。 |
| `matchesKey(data, "ctrl+c")` | 比较按键 ID：`key.id === "ctrl+c"`。 |
| `truncateToWidth`、`wrapTextWithAnsi` | 来自 `@oh-my-pi/pi-tui/text/width` 的 `truncate` 和 `wrap`。 |
| 全局导入的 `theme` | `theme` 参数，或 `ctx.ui.theme`。 |

## 独立的钩子文件和工具文件

两种旧版文件布局仍可加载。如果只有一个小文件，可以使用这两种布局；规模更大时，请使用扩展。

**钩子文件。** 如果仅对当前项目生效，请将模块放在项目中的 `.omp/hooks/pre/` 或 `.omp/hooks/post/`；如果要对所有项目生效，请将其放在 `~/.omp/agent/hooks/pre/` 或 `post/`。模块会作为扩展加载，并获得相同的 API。直接放在 `hooks/` 中的文件不会被发现。文件夹名称不会注册任何内容，因此模块仍需调用 `pi.on(...)`。

**工具文件。** 将模块放在 `.omp/tools/` 或 `~/.omp/agent/tools/` 中。模块导出一个工厂函数，该函数返回一个工具或一个工具数组：

```ts
import type { CustomToolFactory } from "@oh-my-pi/pi-coding-agent";

const factory: CustomToolFactory = pi => ({
	name: "today",
	label: "Today",
	description: "Return today's date",
	parameters: pi.zod.object({}),
	async execute(_toolCallId, _params, _onUpdate, _ctx, _signal) {
		return { content: [{ type: "text", text: new Date().toDateString() }], details: {} };
	},
});

export default factory;
```

> **警告：** 参数顺序不同。工具文件的 `execute` 接收 `(toolCallId, params, onUpdate, ctx, signal)`。通过 `pi.registerTool` 注册的工具接收 `(toolCallId, params, signal, onUpdate, ctx)`。

## 将扩展打包为插件

插件是带有 `package.json` 的文件夹，其中指定了扩展入口点：

```json
{
  "name": "my-omp-plugin",
  "version": "1.0.0",
  "omp": {
    "extensions": ["./src/main.ts"]
  }
}
```

同一文件夹也可以随代码一起分发其他内容。omp 会识别 `skills/`、`commands/`、`agents/`、`rules/`、`prompts/`、`tools/`、`hooks/pre/` 和 `hooks/post/`，以及包含 MCP 服务器配置的 `.mcp.json`。

按用户实际安装的方式测试软件包：

```sh
omp plugin link ./my-omp-plugin
omp plugin list
```

`link` 会将文件夹安装为符号链接，因此你的修改会在下次重启时生效。

## 发布插件

| 渠道 | 用户运行的命令 |
|---|---|
| npm | `omp plugin install my-omp-plugin` |
| Git 仓库 | `omp plugin install github:you/my-omp-plugin` |
| 插件市场 | `/marketplace add you/my-marketplace`，然后运行 `/marketplace install my-omp-plugin@my-marketplace` |

插件市场是一个 Git 仓库，包含一个目录文件，通常也包含插件本身：

```text
my-marketplace/
  .omp-plugin/
    marketplace.json
  plugins/
    my-omp-plugin/
      package.json
      src/main.ts
```

```json
{
  "name": "my-marketplace",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "my-omp-plugin",
      "description": "What this plugin adds",
      "version": "1.0.0",
      "source": "./plugins/my-omp-plugin"
    }
  ]
}
```

- `name`、`owner.name` 和 `plugins` 为必填项。每个插件都需要 `name` 和 `source`。
- 名称由字母、数字、`-` 和 `.` 组成，必须以字母或数字开头和结尾，且最多包含 64 个字符。
- `source` 字符串以 `./` 开头，且指向的位置不能超出仓库范围。
- 要指向另一个仓库，请使用对象：`{ "source": "github", "repo": "org/repo", "ref": "v1.0.0", "sha": "..." }`。`url` 和 `git-subdir` 来源的用法相同。请固定 `sha`，以确保安装可复现。
- 设置 `version`。`/marketplace upgrade` 会比较该值，以确定插件是否已过时。
- 若要通过同一个仓库向 Claude Code 用户提供插件，请将目录文件放在 `.claude-plugin/marketplace.json`。当 `.omp-plugin/marketplace.json` 不存在时，omp 会读取该文件。

推送之前，请在本地测试目录文件：

```text
/marketplace add ./my-marketplace
/marketplace discover my-marketplace
/marketplace install --scope project my-omp-plugin@my-marketplace
```

然后推送仓库并分享其 `owner/repo` 名称。

## 限制

- 扩展以你的权限在 omp 进程中运行，没有沙盒隔离。
- `omp --no-tools` 完全不加载扩展，且不能与 `-e` 一起使用。
- `ctx.ui.setHeader` 和 `ctx.ui.setFooter` 在终端界面中不起作用。

## 故障排查

| 症状 | 修复方法 |
|---|---|
| 扩展无法加载 | 查看 `~/.omp/logs/` 中的日志。加载失败时会记录路径和错误。 |
| 错误提示不再提供 `pi-tui` 的导入项 | 移植 UI 代码。请参阅[迁移旧版扩展](#migrate-an-older-extension)。 |
| **ExtensionRuntimeNotInitializedError** | 你在工厂函数中调用了 `pi.sendMessage()` 之类的操作。将其移到处理程序中。 |
| 命令未显示 | 其名称与内置命令匹配。请重命名。 |
| 快捷键没有任何反应 | 该组合键已被保留或占用。使用 `pi.getShortcutConflict(chord)` 检查。 |
| 所有工具调用都被阻止 | `tool_call` 处理程序抛出异常或超时。请检查日志。 |
| 在终端中可用，但在 `omp -p` 或 RPC 中不可用 | 使用对话框或自定义视图之前，请检查 `ctx.hasUI` 和 `ctx.mode`。 |
| 放在 `hooks/` 中的钩子文件从未运行 | 将文件移到 `hooks/pre/` 或 `hooks/post/`。 |

## 相关内容

- [扩展 omp 的方式](/docs/extend)：确认扩展是否是合适的工具。
- [插件与市场](/docs/plugins)：了解用户如何安装你发布的内容。
- [SDK](/docs/sdk)：将 omp 嵌入自己的程序，而不是扩展它。
- [工具审批](/docs/approvals)：了解如何强制执行工具的 `approval` 层级。
