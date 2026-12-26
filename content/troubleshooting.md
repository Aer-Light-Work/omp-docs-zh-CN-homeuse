在下表中查找你遇到的症状。每行都给出了最简便的有效解决办法。如果没有匹配的症状，请[收集诊断信息](#collect-diagnostics)并[报告缺陷](#report-a-bug)。

以下三个命令可以解答大多数问题：

```sh
omp --version     # which omp is running
omp models        # which models omp can use
omp usage         # which accounts are signed in, and their limits
```

## 安装与 PATH

| 症状 | 解决办法 |
|---|---|
| 安装后出现 `omp: command not found` | 安装程序会将 `omp` 放在 `~/.local/bin` 中。将该文件夹添加到你的 `PATH`，然后打开一个新终端。安装程序会在 **is not in your PATH. To add it, run:** 下方输出需要执行的完整命令。 |
| 安装程序提示 **'omp' still resolves to**，后面跟着另一个路径 | 旧版本的安装路径在你的 `PATH` 中排在前面。移除旧安装，或将 `~/.local/bin` 移到它前面。 |
| 安装程序提示 **omp was downloaded to ... but cannot start** | 该二进制文件无法在此系统上运行。后续几行会显示错误；报告缺陷时请附上这些行。 |
| 更新后，`omp --version` 仍显示旧版本 | 运行 `omp update --check` 查看有哪些可用版本，然后运行 `omp update`。添加 `--force` 可重新安装。检查 `which omp` 是否指向你更新过的安装。 |
| 想把 omp 安装到其他文件夹 | 运行安装程序前，先设置 `PI_INSTALL_DIR`。 |
| omp 启动时切换到临时目录 | 你是在主目录中启动它的。请在项目文件夹中启动，或传入 `--allow-home`。 |

参见[安装与更新](/docs/install)。

## 登录

| 症状 | 解决办法 |
|---|---|
| **No model selected.** | 尚未连接任何服务提供商。运行 `/login`，或设置 `ANTHROPIC_API_KEY` 等 API 密钥环境变量，然后使用 `/model` 选择模型。 |
| 浏览器登录无法连接到 omp（远程机器、SSH、容器） | 在自己机器上的浏览器中完成登录，复制登录结束时浏览器所在的地址，再将其粘贴到 omp 中：`/login <redirect URL>`。 |
| 想登录但不启动会话 | 运行 `omp login` 或 `omp login <provider>`。 |
| `omp usage` 提示 **No credentials found.** | 尚未保存任何凭据。使用 `/login` 或 `omp login` 登录。 |
| 原本可用的登录失效了 | 使用 `/login <provider>` 重新登录。如果仍然失败，先运行 `/logout <provider>`。 |
| 环境中的 API 密钥被忽略 | 检查该变量是否已在启动 omp 的 shell 中设置，以及变量名是否与[环境变量](/docs/env)中的名称一致。对于 Anthropic，`ANTHROPIC_OAUTH_TOKEN` 的优先级高于 `ANTHROPIC_API_KEY`。 |
| 需要在另一台机器上使用相同的登录凭据 | 在第一台机器上运行 `omp auth export`，在第二台机器上运行 `omp auth import <file>`。请将该文件作为机密保管。 |

参见[服务提供商](/docs/providers)和[凭据与机密](/docs/secrets)。

## 找不到模型

| 症状 | 解决办法 |
|---|---|
| 想用的模型未在 `/model` 中列出 | 运行 `omp models <provider>`，查看该服务提供商向你的账户开放了哪些模型。如果该服务提供商未列出，请登录该服务提供商。 |
| 新模型还未出现 | 运行 `omp models refresh` 获取最新的模型列表。 |
| **Unknown model:** 后面跟着你输入的文本 | 该名称未匹配到任何模型。运行 `omp models find <text>` 获取确切的 ID。使用服务提供商前缀时，ID 必须完全匹配：`openai/gpt-5.2`。 |
| `omp models` 输出 **No models available. Set API keys in environment variables.** | 尚未连接任何服务提供商。使用 `omp login` 登录，或设置密钥。 |
| 未检测到本地模型服务器 | 检查服务器是否正在运行，以及 omp 使用的地址是否正确。参见[环境变量](/docs/env)中的 `OLLAMA_BASE_URL`、`LM_STUDIO_BASE_URL` 和 `LLAMA_CPP_BASE_URL`。 |

参见[模型与角色](/docs/roles)和[自定义模型与本地模型](/docs/custom-models)。

## 速率限制与用量限制

| 症状 | 解决办法 |
|---|---|
| 某个轮次因速率限制或用量限制而失败 | 运行 `/usage` 查看各账户的用量和限制。 |
| 想立即继续工作 | 使用 `/switch <model>` 为当前会话切换到另一个模型。 |
| 想在限制重置后继续工作 | 运行 `/schedule reset <prompt>`。限制重置时，omp 会发送提示词。 |
| 有一次已保存的重置机会 | 使用 `/usage reset` 消耗这次机会。 |
| 经常达到限制 | 在 `retry.fallbackChains` 中设置备用模型，让 omp 自动切换到下一个模型。参见[模型与角色](/docs/roles)。 |
| 用量数据似乎不是最新的 | 先运行 `omp usage invalidate`，再运行 `omp usage`。 |

omp 会自动重试失败的请求（`retry.enabled`，默认开启，最多尝试 `retry.maxRetries` 次，默认值为 `10`）。参见[速度、用量与费用](/docs/usage)。

## 轮次缓慢或卡住

| 症状 | 解决办法 |
|---|---|
| omp 仍在运行，但你想让它停止 | 按 `Esc`。会话及其历史记录会完整保留。 |
| 某个轮次中途失败 | 按 `F5` 或运行 `/retry`。 |
| 发往服务提供商的请求反复以同样的方式失败 | 运行 `/fresh` 重置与服务提供商的连接状态，然后重试。对话记录不会改变。 |
| 在长会话的后期，所有操作都变慢了 | 上下文已满。先运行 `/context` 查看哪些内容占用了上下文，再运行 `/compact`。参见[上下文与压缩](/docs/context)。 |
| omp 正在等待，但你不知道它在等什么 | 工作状态行下方会列出仍在运行的后台任务。运行 `/jobs` 查看所有这些任务，运行 `/hub` 查看子智能体。待批准的请求或待回答的问题也会阻塞当前轮次。 |
| shell 命令一直不返回 | 它可能在等待输入。按 `Esc`，然后让 omp 以不提示输入的方式运行该命令，或在后台运行它。 |
| 慢的是模型，而不是 omp | 在支持的模型上试用 `/fast`，或使用 `/switch` 切换模型。 |
| 界面本身响应迟缓或卡死 | 运行 `/debug` 并选择 **Report: performance issue**。如果无法输入，请在另一个终端中运行 `omp debug profile <pid>`。 |
| omp 在提示符出现前就卡住了 | 使用 `PI_DEBUG_STARTUP=1 omp` 启动 omp，使其输出各个启动阶段，并记下最后显示的阶段。 |

## 终端显示

| 症状 | 解决办法 |
|---|---|
| 屏幕显示乱码或错位 | 按 `Alt+L` 重绘屏幕。 |
| 按 `Shift+Enter` 会发送消息 | 你的终端不会上报该按键。使用 `Ctrl+J` 或 `Alt+Enter` 换行。 |
| 按 `Ctrl+Enter` 没有反应 | Windows Terminal 不会发送该按键。请使用 `Ctrl+Q`。 |
| 图像显示为乱码，或完全不显示 | 根据你的终端，将 `PI_FORCE_IMAGE_PROTOCOL` 设置为 `kitty`、`iterm2`、`sixel` 或 `none`。 |
| 动画闪烁或让人分心 | 使用 `--motion reduced` 或 `--motion none` 启动，或设置 `tui.motion`。 |
| 在 Windows 上粘贴图像没有反应 | 使用 `Alt+V`。 |
| 颜色、链接或通知不起作用 | 运行 `/debug` 并选择 **Test: terminal protocols**，查看你的终端支持哪些功能。 |
| 需要在缺陷报告中描述你的终端 | 运行 `/debug` 并选择 **View: terminal state**。 |

按键问题参见[按键绑定](/docs/keybindings)，颜色和符号问题参见[主题与状态行](/docs/themes)。

## MCP 服务器

| 症状 | 解决方法 |
|---|---|
| 服务器的工具缺失 | 运行 `/mcp list` 查看每个服务器的状态，然后运行 `/mcp test <name>` 尝试连接并读取错误。 |
| 服务器连接较晚或断开 | 运行 `/mcp reconnect <name>`。要重新加载所有服务器及其工具，请运行 `/mcp reload`。 |
| 服务器要求你重新登录 | 运行 `/mcp reauth <name>`。 |
| 服务器已列出但处于关闭状态 | 运行 `/mcp enable <name>`。 |
| 服务器较慢，导致请求超时 | 使用 `OMP_MCP_TIMEOUT_MS` 提高请求时限，单位为毫秒。默认值为 `30000`。 |
| 会话启动时，较慢的服务器尚未就绪 | 交互式启动默认等待 `250` 毫秒，然后服务器会在你工作时继续完成连接。提高 `mcp.startupTimeoutMs` 以延长等待时间。 |
| 所有 MCP 服务器都未加载 | 检查你是否使用了 `--no-tools` 启动。 |
| 服务器关闭时，CI 运行应失败 | 设置 `OMP_MCP_REQUIRE_READY=1`。 |

参见 [MCP 服务器](/docs/mcp)。

## 插件、扩展和技能

| 症状 | 解决方法 |
|---|---|
| 插件未加载 | 运行 `omp plugin doctor`。添加 `--fix`，让它修复可修复的问题。 |
| 你不知道加载了哪些内容 | 在会话中运行 `/extensions`，或从 shell 运行 `omp plugin list`。 |
| 插件新增的技能或命令没有显示 | 运行 `/reload keep`。扩展钩子和工具需要重启后才能生效。 |
| 插件已安装但未激活 | 运行 `omp plugin enable <name>`。 |
| 你怀疑扩展导致了问题 | 使用 `omp --no-extensions` 启动。如果问题消失，请在 `/extensions` 中逐个重新启用扩展。 |
| 技能未显示 | 运行 `omp skill list`，查看此文件夹中的会话会加载哪些技能，以及相关警告。 |
| 设置没有生效 | 运行 `omp config get <key>` 查看 omp 使用的值。项目设置文件、环境变量或启动标志可能会覆盖你的设置。 |

参见 [插件和市场](/docs/plugins)、[技能](/docs/skills)和[设置](/docs/settings)。

## 收集诊断信息

### 在会话内

运行 `/debug` 打开调试菜单。

| 菜单项 | 获取内容 |
|---|---|
| **报告：转储会话** | 立即写入的报告包。 |
| **报告：性能问题** | 复现问题期间的 CPU 性能分析文件，随后生成报告包。 |
| **报告：内存问题** | 内存统计信息和报告包。 |
| **查看：最近的日志** | 最近 50 条日志记录。 |
| **查看：系统信息** | 有关你的环境的详细信息。 |
| **查看：终端状态** | omp 检测到的终端信息。 |
| **测试：终端协议** | 对样式、链接、图形和通知进行视觉测试。 |
| **导出：TUI 记录** | 以文本文件形式保存可见的对话。 |

### 在另一个终端中

当会话无法响应输入时，使用 `omp debug`。它需要正在运行的 omp 的进程 ID，你可以通过 `ps` 查找。

```sh
omp debug profile 12345              # 10-second CPU profile
omp debug profile 12345 --seconds 30
omp debug report 12345               # the same bundle as "Report: dump session"
omp debug memory 12345               # memory statistics and a bundle
```

结果会保存到 `~/.omp/reports`，命令会打印路径。`omp debug` 仅适用于正在运行的 omp 会话。完全冻结的会话无法响应；这种情况下，请改为发送日志文件。

### 日志和会话副本

| 你需要的内容 | 获取位置 |
|---|---|
| 日志文件 | `~/.omp/logs`，每天、每个进程各有一个文件。 |
| 更少或更多的日志详情 | 将 `OMP_LOG_LEVEL` 设置为 `error`、`warn`、`info` 或 `debug`。 |
| 可以安全分享的会话 | 在会话中运行 `/dump anon`，或从 shell 运行 `omp anonymize`。两者都会写入一份副本，其中内容已脱敏，但结构得以保留。 |
| 完整记录 | 运行 `/dump`；若要生成包含子智能体的 zip 文件，则运行 `/dump all`。其中可能包含代码和机密信息。 |

> **警告：** 报告包、日志和纯文本记录可能包含你的代码、提示词和文件路径。将它们附加到公开问题或发送匿名副本之前，请先阅读内容。

## 报告错误

在 [omp 仓库](https://github.com/can1357/oh-my-pi/issues)中创建问题。请包含：

1. `omp --version` 的输出。
2. 你的操作系统和终端。
3. 你做了什么、预期发生什么以及实际发生了什么，并附上准确的错误文本。
4. 通过 `/debug` 或 `omp debug report` 生成的报告包，或通过 `omp anonymize` 生成的匿名会话。

## 相关内容

- [CLI 参考](/docs/cli)：本页面中使用的所有命令
- [环境变量](/docs/env)：本页面中使用的变量
- [按键绑定](/docs/keybindings)：修复无法使用的快捷键
- [安装和更新](/docs/install)：重新安装、更新或移除 omp
