MCP 服务器是通过模型上下文协议发布工具的程序或托管服务。如果某项服务已经提供 MCP 服务器，而你想让 omp 使用它，就可以添加该服务器。服务器只需配置一次，之后就可以用自然语言提出任务。

MCP 用于使用别人已经构建好的工具。要打包自己的提示词或脚本，请使用[技能](/docs/skills)。要添加用 TypeScript 编写的工具，请参阅[编写扩展](/docs/extension-authoring)。

## 添加你的第一台服务器

在会话中运行引导式设置：

```text
/mcp add
```

向导会询问服务器名称、omp 如何连接服务器（**Local command**、**Remote server** 或 **Server-sent events**）、如何进行身份验证，以及将配置保存到哪里：**Every project** 或 **This project**。

如果你已经知道配置细节，可以用一行命令添加服务器：

```text
/mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem /Users/alice/Documents
/mcp add acme --url https://mcp.example.com/mcp
```

然后检查能否建立连接：

```text
/mcp test filesystem
```

现在就可以提出任务了。你不必指定服务器上的工具名称：

> 总结我的 Documents 文件夹中的 Markdown 文件。

单行命令支持以下选项：

| 选项 | 用途 |
|---|---|
| `--scope project` 或 `--scope user` | 保存到当前项目或所有项目。 |
| `--url <url>` | 添加远程服务器。 |
| `--transport http` 或 `--transport sse` | 选择远程传输方式。默认使用 `http`。 |
| `--token <token>` | 连接远程服务器时发送持有者令牌。需要 `--url`。 |
| `-- <command...>` | 添加由此命令启动的本地服务器。 |

## 编辑配置文件

`/mcp add` 会写入一个 JSON 文件，你也可以手动编辑该文件：

| 作用域 | 文件 |
|---|---|
| 当前项目 | `.omp/mcp.json` |
| 所有项目 | `~/.omp/agent/mcp.json` |
| 命名配置档 | `~/.omp/profiles/<name>/agent/mcp.json` |

下面的文件包含一台本地服务器和一台远程服务器：

```json
{
  "$schema": "https://raw.githubusercontent.com/can1357/oh-my-pi/main/packages/coding-agent/src/config/mcp-schema.json",
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/alice/Documents"]
    },
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/"
    }
  }
}
```

编辑文件后，运行 `/mcp reload`。

| 字段 | 适用范围 | 用途 |
|---|---|---|
| `command`、`args`、`env`、`cwd` | 本地服务器 | 指定 omp 启动的程序及其参数、环境和工作目录。 |
| `type` | 所有服务器 | `stdio`（本地，默认）、`http`（可流式传输的 HTTP）或 `sse`（旧版远程服务器）。 |
| `url`、`headers` | 远程服务器 | 指定端点和请求标头（如有）。 |
| `oauth` | 远程服务器 | OAuth 客户端和回调设置。请参阅[使用 OAuth 登录](#sign-in-with-oauth)。 |
| `enabled` | 所有服务器 | 设为 `false` 可保留条目但不连接。 |
| `timeout` | 所有服务器 | 请求超时时间，以毫秒为单位。设为 `0` 可关闭超时。工具调用默认超时为 10 分钟，其他请求默认超时为 30 秒。 |
| `instructions` | 所有服务器 | 设为 `false` 可避免将服务器自身的指令加入系统提示词。其工具仍然可用。 |

每台服务器只能使用 `command` 或 `url`，不能同时使用两者。

## omp 在哪里查找服务器

omp 按优先级从高到低从以下位置读取服务器定义：

1. 先读取项目中的 `.omp/mcp.json`，再读取用户级的 `mcp.json`。
2. 已安装的 omp 扩展包。
3. 项目中的 `.claude/mcp.json` 或 `.claude/.mcp.json`。
4. 声明了 MCP 服务器的已安装[插件](/docs/plugins)，以及项目中的 `.codex/config.toml`。
5. 项目中的 `opencode.json` 或 `opencode.jsonc`。
6. 项目根目录下的 `mcp.json` 或 `.mcp.json`。

如果两个来源定义了同一台服务器，则以先读取的定义为准。定义不会合并。`/mcp list` 会显示每台服务器及其来源文件。

omp 只从项目目录读取其他工具的配置，不会读取这些工具在主目录中的配置，也不会写入它们的文件。要停止加载所有项目级来源，请将 `mcp.enableProjectConfig` 设为 `false`。

## 传递令牌和 API 密钥

将本地服务器的凭据放在 `env` 中，将远程服务器的凭据放在 `headers` 中。请引用变量，不要提交机密值：

```json
{
  "mcpServers": {
    "acme": {
      "type": "http",
      "url": "https://mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer ${ACME_TOKEN}" }
    }
  }
}
```

omp 通过以下三种方式解析值：

| 你填写的内容 | omp 使用的值 |
|---|---|
| 服务器条目中任意位置的 `${VAR}` 或 `${VAR:-default}` | 变量的值或默认值。 |
| 值恰好为变量名（例如 `"GITHUB_TOKEN"`）的 `env` 或 `headers` | 如果该变量已设置，则使用其值。 |
| 以 `!` 开头的 `env` 或 `headers` 值 | 紧随其后的 shell 命令的输出，去掉首尾空白。服务器重新连接或返回 401 或 403 时，omp 会再次运行该命令，让短期令牌可以继续使用。 |

## 使用 OAuth 登录

对于使用 OAuth 的远程服务器，请不要填写令牌，并运行：

```text
/mcp reauth acme
```

omp 会打开登录页面，并将凭据与其他登录凭据一起保存，而不是保存在 `mcp.json` 中。运行 `/mcp unauth acme` 可移除该凭据。

凭据与你的配置档和服务器 URL 绑定。团队可以将服务器定义提交到 `.omp/mcp.json`，每个人再用自己的身份登录。

如果服务提供商要求使用已注册的客户端或特定的授权范围，请添加一个 `oauth` 块：

```json
{
  "mcpServers": {
    "acme": {
      "type": "http",
      "url": "https://mcp.example.com/mcp",
      "oauth": {
        "clientId": "${ACME_CLIENT_ID}",
        "scope": "read:issues write:issues"
      }
    }
  }
}
```

| `oauth` 字段 | 用途 |
|---|---|
| `clientId`、`clientSecret` | 指定在服务提供商处注册的 OAuth 应用。 |
| `scope` | 指定 omp 请求的确切授权范围，以空格分隔。此设置会替换服务器公布的授权范围。如果服务器要求的授权范围超出了客户端获准请求的范围，导致登录失败，请设置此字段。 |
| `redirectUri`、`callbackPort`、`callbackPath` | 指定登录后服务提供商将你重定向到的位置。本地监听器默认使用端口 `3000` 和路径 `/callback`。 |
| `prompt` | OAuth 的 `prompt` 参数，例如 `consent` 或 `select_account`。 |

你自行设置的 `Authorization` 标头优先于已保存的 OAuth 凭据。运行 `/mcp reauth` 前，请移除过期的标头。

## 管理服务器

| 命令 | 用途 |
|---|---|
| `/mcp list` | 显示所有服务器、各自的来源文件及状态。 |
| `/mcp test <name>` | 尝试连接并报告结果。按 `Esc` 取消。 |
| `/mcp reload` | 重新读取所有配置文件并重新连接。 |
| `/mcp reconnect <name>` | 重启一台服务器。 |
| `/mcp enable <name>` | 启用一台服务器。 |
| `/mcp disable <name>` | 禁用一台服务器，包括从其他工具的配置中加载的服务器。 |
| `/mcp remove <name> [--scope project\|user]` | 从 omp 配置文件中删除一台服务器。默认作用域为 `project`。 |
| `/mcp reauth <name>` | 使用 OAuth 重新登录。 |
| `/mcp unauth <name>` | 移除已保存的 OAuth 凭据。 |
| `/mcp resources` | 列出已连接的服务器发布的资源。 |
| `/mcp prompts` | 列出已连接的服务器发布的提示词。每个提示词都是一个名为 `/<server>:<prompt>` 的斜杠命令。 |
| `/mcp notifications` | 显示哪些服务器会发送资源更新。 |
| `/mcp help` | 显示命令列表。 |

`/mcp list` 会将每台服务器标记为 **connected**、**connecting**、**not connected**、**inactive** 或 **disabled**。

服务器工具在模型中显示为 `mcp__<server>_<tool>`。你可以在 `/tools` 中查看它们。

如果一台服务器发布了超过 12 个工具，它会改为显示为一个命名空间：在 `bash` 中是一个 `mcp-<server>` 命令，在 `eval` 中是一个 `<server>` 全局变量。当工具名称具有 `auth_` 和 `cloud_` 之类的共同前缀时，omp 会将它们分组，这样模型就可以运行 `mcp-<server> auth get_user …` 或 `await <server>.auth.get_user({ … })`，只在需要时读取某一组的命令。设置 `mcp.namespaceThreshold` 可更改此上限，或将其设为 `0`，让每个工具保留各自的命令。

## 跨会话共享服务器

omp 不会为每个会话单独启动一份每个服务器的副本。后台服务 omp 守护进程托管你的 MCP 服务器，每个会话都连接到该守护进程。服务器在某个会话首次调用它时启动，而不是在 omp 启动时启动。

服务器的共享方式取决于服务器的类型：

- 无状态服务器只运行一个实例，为配置匹配的所有会话提供服务。闲置五分钟后，它会停止，并在下次被调用时重新启动。
- 为每条连接保留状态的服务器通过 `stdio` 运行时，由同时连接的会话共享；如果是远程服务器，则每个 omp 会话都有一个独立的服务器会话。最后一个会话结束时，服务器会停止。

omp 会检测服务器的类型。`/mcp list` 显示每个服务器的状态，例如 **运行中，PID 4821，由 3 个会话共享**。

仅当命令、参数、工作目录和 `env` 的值都匹配时，两个会话才会共享同一个本地服务器。未设置 `cwd` 的服务器按项目共享。对于不依赖项目的服务器，请设置 `cwd`，让所有项目共享同一个进程。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `mcp.shared` | `true` | 由守护进程托管服务器，并在多个会话间共享。当设为 `false` 时，每个 omp 进程各自运行服务器。 |
| `mcp.idleStopMinutes` | `5` | 共享服务器闲置达到此分钟数后停止。 |
| `mcp.startupTimeoutMs` | `250` | 启动时等待服务器报告其工具的时长。`0` 会等到所有连接都处理完毕。 |

## omp 用内置工具替代的服务器

如果某些服务器的功能已由内置工具提供，omp 会跳过这些服务器：

- 当 omp 自带的 `eval` 工具可以运行 JavaScript 时，跳过 Codex 的 `node_repl` 服务器。
- 当内置[浏览器](/docs/web)启用时，跳过 Playwright 和 Puppeteer 等浏览器自动化服务器。

`/mcp list` 会在 **Replaced by built-ins** 下显示被跳过的 `node_repl`。如果仍要连接它：

```text
/mcp enable node_repl
```

将 `mcp.builtinTransforms` 设为 `false`，即可停止替换 `node_repl`。要使用浏览器 MCP 服务器而不是内置浏览器，请将 `browser.enabled` 设为 `false`。

## 当服务器向你提问时

服务器可以在工具调用过程中要求你提供输入，例如选择工作区或确认操作。omp 会以表单的形式显示请求。你可以提交、拒绝或取消表单。如果在表单打开时发送新消息，omp 会将表单视为已取消，工具调用会继续。

表单需要交互式会话。在打印模式和其他无头运行方式下，omp 会告知服务器无法提问。

## 让 omp 在会话中连接服务器

无需编辑任何文件，你就可以让 omp 连接服务器：“将位于 `https://mcp.example.com/mcp` 的 MCP 服务器挂载为 `acme`。”omp 会为当前会话连接该服务器，连接成功后即可使用其工具。如果服务器需要 OAuth，omp 会打开登录页面并等待你完成登录。挂载的服务器会显示在 `/mcp list` 中，并在会话结束后消失。使用 `/mcp add` 可保留它。

## 其他设置

| 设置 | 默认值 | 作用 |
|---|---|---|
| `mcp.enableProjectConfig` | `true` | 从项目级文件加载服务器。 |
| `mcp.evalNamespaces` | `false` | 将每个服务器作为 `eval` 工具中的一个命名空间提供给模型，而不是将其工具逐个提供给模型。适用于服务器发布大量工具的情况。 |
| `mcp.namespaceThreshold` | `12` | 如果服务器的工具数量超过此值，则将该服务器呈现为一个命名空间：一个 `mcp-<server>` bash 命令和一个 `eval` 全局变量，并按相同的名称前缀对工具分组。`0` 可关闭此功能。 |
| `mcp.renderMarkdownResults` | `true` | 在会话记录中将文本结果渲染为 Markdown。 |
| `mcp.notifications` | `false` | 将服务器发来的资源更新添加到对话中。 |
| `mcp.notificationDebounceMs` | `500` | omp 在添加资源更新之前对其进行批量收集的时长。 |

`OMP_MCP_TIMEOUT_MS` 会覆盖单个 omp 进程中各服务器的 `timeout` 设置。

## 安全注意事项

- 本地服务器以你的用户权限运行。打开仓库之前，请先检查其中的 MCP 文件。
- 远程服务器会收到每次调用的参数。请使用你信任的端点。
- 仅授予完成任务所需的最小范围的根目录访问权限、授权范围和 API 权限。
- 保存的 OAuth 凭据与服务器 URL 绑定。任何在该 URL 上定义服务器的检出副本都会使用这份凭据。对于不信任的项目，请使用单独的配置档案。

## 故障排查

| 症状 | 解决方法 |
|---|---|
| `/mcp list` 中没有显示服务器 | 检查 JSON 能否解析，以及是否包含顶层 `mcpServers` 对象，然后运行 `/mcp reload`。用户级 `mcp.json` 中的 `disabledServers` 条目也会按名称隐藏服务器。 |
| **Server "name": stdio server requires "command" field** | 该条目是未指定类型的远程服务器。添加 `"type": "http"`。 |
| **Server "name": both "command" and "url" are set …** | 只保留其中一个。`command` 用于本地服务器，`url` 用于远程服务器。 |
| **Server "name" is disabled. Run /mcp enable name first.** | 运行 `/mcp enable <name>`。 |
| 无法连接本地服务器 | 运行 `/mcp test <name>`。检查程序是否已安装，以及启动 omp 的 shell 中是否设置了该程序所需的变量。 |
| 服务器返回 401 或 403 | 运行 `/mcp reauth <name>`。如果使用请求头认证，请检查是否已设置相应变量。 |
| OAuth 登录因授权范围问题失败 | 将 `oauth.scope` 设为客户端可以请求的授权范围。 |
| 调用超时 | 调高服务器条目中的 `timeout`，然后运行 `/mcp reload`。 |
| `node_repl` 或浏览器服务器始终无法加载 | 请参阅 [omp 用内置工具替代的服务器](#servers-omp-replaces-with-its-own-tools)。 |

## 相关内容

- [插件与市场](/docs/plugins)：安装将 MCP 服务器与技能和命令打包在一起的软件包。
- [编写 MCP 服务器](/docs/mcp-authoring)：构建与 omp 良好配合的服务器。
- [凭据与机密](/docs/secrets)：了解 OAuth 登录凭据的存储位置。
- [设置](/docs/settings)：更改 `mcp.*` 设置。
