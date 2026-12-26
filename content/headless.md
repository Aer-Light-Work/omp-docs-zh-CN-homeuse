传入 `-p` 时，omp 会在不打开终端界面的情况下运行。它接收一条提示词，执行任务直至完成，打印答案，然后退出。可将这种方式用于 shell 脚本、cron 作业、git 钩子和 CI。

一次无头运行接收一条提示词，输出一条答案。如果你的程序需要保持会话开启并发送多条提示词、取消任务或回应审批请求，请使用 [RPC](/docs/rpc)。如果你的程序是 Bun 应用，[SDK](/docs/sdk) 会在同一进程中运行 omp。

```sh
omp -p "Summarize the last commit in two sentences"
```

答案写入 stdout。进度和诊断信息写入 stderr，从 `Working...` 开始。stdout 不会写入其他内容，因此可以直接将其通过管道传递或捕获：

```sh
summary=$(omp -p "Summarize the last commit in two sentences")
```

## 选择不使用界面运行 omp 的方式

| 你想要 | 使用 |
| --- | --- |
| 获取一条纯文本答案 | `omp -p "prompt"` |
| 记录进度、工具调用和令牌用量 | `omp --mode json "prompt"` |
| 保持一个会话开启，并通过你的程序控制它 | `omp --mode rpc`；参见 [RPC](/docs/rpc) |
| 从 Bun 应用调用 omp | [SDK](/docs/sdk) |
| 在编辑器中使用 omp | `omp acp`；参见[编辑器（ACP）](/docs/acp) |

满足以下任一条件时，omp 会以无头模式运行：传入了 `-p`（`--print`）、传入了 `--mode`，或 stdin 不是终端。在终端中仅运行 `omp "prompt"` 仍会打开交互式界面。

## 向 omp 提供输入

**提示词参数。** 用引号括起来，让 shell 将其作为一个参数传递。

```sh
omp -p "List every TODO under src with its file and line"
```

**通过管道传入的文本。** omp 会读完 stdin，再将你的提示词放在读入的文本之后。仅通过管道传入文本就足以启用无头模式，但仍建议传入 `-p`，以便一眼看出脚本的运行方式。

```sh
git diff main...HEAD | omp -p "Review this diff for bugs. Be specific."
```

**文件。** 在路径前加上 `@` 即可附加文件。文本文件会加入提示词，图像则以图像形式发送。

```sh
omp -p @error.log @screenshot.png "Why does the upload fail?"
```

**多条提示词。** 额外的参数会在同一会话中依次执行，因此后续提示词可以看到前面的答案。文本模式只打印最后一条答案。

```sh
omp -p "Find the slowest test in tests/api" "Now explain why it is slow"
```

如果提示词参数是 `/compact`、`/handoff`、`/retry` 或 `/mcp reauth <name>`，它会作为相应的命令执行，而不会发送给模型；如果提示词参数以 `/skill:<name>` 开头，则会运行相应的技能。来自 stdin 或通过 `@file` 传入的文本绝不会被视为命令，紧随其后的第一个提示词参数始终会发送给模型。

## 选择输出模式

| `--mode` | stdout 的内容 | 用途 |
| --- | --- | --- |
| `text` | 纯文本格式的最终答案。`-p` 提供的就是这种输出。 | 需要获取答案的脚本 |
| `json` | 每行一个 JSON 对象：先是会话头部，随后是所有事件 | 日志、仪表板、提取工具调用或用量 |
| `rpc`、`rpc-ui` | 双向协议，而非一次性运行 | 参见 [RPC](/docs/rpc) |
| `acp` | 智能体客户端协议 | 参见[编辑器（ACP）](/docs/acp) |

### 文本

文本模式只打印最终助手消息的文本，不包含工具调用、中间消息或思考内容。添加 `--print-thoughts` 可包含思考块。

stderr 会输出作业监看者需要了解的信息：

- `Working...`：第一个轮次开始时输出。
- `Retrying (1/3): <reason>`：向服务提供商发出的请求失败且 omp 重试时输出。
- `Warning: ...` 行：例如 MCP 服务器未能连接时输出。
- 错误消息：运行失败时输出。此时 stdout 保持为空。

### JSON 事件流

JSON 模式会在每个事件发生时立即打印该事件。将输出重定向到文件，再用 `jq` 读取：

```sh
omp --mode json "Find every TODO under src" > run.jsonl
```

事件流如下所示。此处的消息仅保留主要字段，`messages` 数组（位于 `agent_end` 中）留空。

```json
{"type":"session","version":3,"id":"019c625b-b900-7000-8000-000000000001","timestamp":"2026-11-18T10:12:03.000Z","cwd":"/home/me/api"}
{"type":"agent_start"}
{"type":"turn_start"}
{"type":"message_end","message":{"role":"assistant","content":[{"type":"toolCall","id":"toolu_01","name":"grep","arguments":{"pattern":"TODO","path":"src"}}],"stopReason":"toolUse"}}
{"type":"tool_execution_start","toolCallId":"toolu_01","toolName":"grep","args":{"pattern":"TODO","path":"src"}}
{"type":"tool_execution_end","toolCallId":"toolu_01","toolName":"grep","result":{"content":[{"type":"text","text":"src/app.ts:14: // TODO retry"}]}}
{"type":"turn_start"}
{"type":"message_update","assistantMessageEvent":{"type":"text_delta","contentIndex":0,"delta":"There is one TODO"}}
{"type":"message_end","message":{"role":"assistant","content":[{"type":"text","text":"There is one TODO: src/app.ts:14."}],"stopReason":"stop"}}
{"type":"agent_end","messages":[],"isTerminal":true,"yielded":true}
```

| 行 `type` | 说明 |
| --- | --- |
| `session` | 第一行。包含会话的 `id`、`cwd` 和格式 `version`。将 `id` 与 `--resume` 配合使用。 |
| `agent_start`、`agent_end` | 一次运行开始或停止。带有 `isTerminal: false` 的 `agent_end` 表示运行仍会继续，例如重试后或后台作业返回结果时。最后一个 `agent_end` 带有 `isTerminal: true`。 |
| `turn_start`、`turn_end` | 一次模型响应及随后的工具结果。 |
| `message_start`、`message_end` | 一条完整的用户消息、助手消息或工具结果消息。助手消息中的 `message_end` 包含 `usage` 和 `stopReason`。 |
| `message_update` | 仅包含流式增量：`text_delta`、`thinking_delta`，或一个 `toolcall_start` / `toolcall_delta` / `toolcall_end` 步骤。完整消息会在 `message_end` 中送达。 |
| `tool_execution_start`、`tool_execution_update`、`tool_execution_end` | 工具调用开始、报告进度或结束。结束事件包含 `result` 和 `isError`。 |
| `auto_retry_start`、`auto_retry_end` | omp 正在重试发给服务提供商的失败请求。紧邻 `auto_retry_start` 之前、带有 `stopReason: "error"` 且没有工具调用的助手 `message_end` 已被丢弃：请丢弃从中接收的流式增量。 |
| `auto_compaction_start`、`auto_compaction_end` | omp 正在缩减上下文，以便继续运行。 |
| `notice` | 一条信息、警告或错误消息，包含 `level` 和 `message`。 |

随着时间推移，会出现新的事件类型。忽略你未处理的类型即可。

以下两种 `jq` 用法适用于大多数脚本：

```sh
# The final answer
jq -rs '[.[] | select(.type == "message_end" and .message.role == "assistant")]
        | last | .message.content[] | select(.type == "text") | .text' run.jsonl

# Every tool call, in order
jq -r 'select(.type == "tool_execution_start") | "\(.toolName) \(.args | tojson)"' run.jsonl
```

## 检查退出码

文本模式和 JSON 模式的退出码相同。

| 退出码 | 含义 |
| --- | --- |
| `0` | 运行结束，答案已打印。 |
| `1` | 运行失败：模型请求以错误结束、运行被中止、`--max-time` 已耗尽、没有可用的模型或凭据，或者无法保存会话。 |
| `2` | 用法错误：使用了未知选项、选项值无效，或既未提供提示词也没有终端。 |
| `3` | 运行因达到 `--max-cost` 上限而停止。 |
| `129`、`130`、`143` | 进程收到了 SIGHUP、SIGINT 或 SIGTERM。 |

## 决定 omp 在无人值守时可以做什么

在终端界面中，omp 可以在运行工具前暂停并请求审批。无头运行时无人可询问，因此需要审批的工具调用会被拒绝。模型会看到拒绝结果，并在不使用该工具的情况下继续。

默认审批模式是 `yolo`，会批准所有调用。这意味着仅使用 `omp -p` 就可以编辑文件和运行 shell 命令。对于不应执行这些操作的作业，请缩小权限范围：

| 作业应该 | 使用以下方式运行 |
| --- | --- |
| 仅读取仓库 | `--no-tools --tools read,grep,glob` |
| 读取和编辑文件，但不运行命令 | `--approval-mode write` |
| 执行任何操作，包括运行 shell 命令 | 使用默认设置，或用 `--auto-approve` 覆盖更严格的设置 |

`--no-tools` 将运行限制在你通过 `--tools` 指定的内置工具范围内。它也会跳过 MCP 服务器、扩展、语言服务器和记忆功能，因此作业无法访问未列出的任何内容。

`--approval-mode` 接受 `always-ask`、`always-ask-cached`、`write` 或 `yolo`。在无头运行中，“询问”意味着“拒绝”。如果要为单个工具或单条 shell 命令设置规则，请将规则放入配置文件，再用 `--config` 加载该文件：

```yaml
# ci.yml
tools:
  approvalMode: write
  approval:
    bash: deny
```

```sh
omp -p --config ci.yml "Update the changelog for the commits since the last tag"
```

有关审批模式及各工具的策略，请参见[工具审批](/docs/approvals)。

> **警告：** 审批模式决定哪些工具调用可以执行，但它不是沙箱。允许执行 shell 命令的作业可以执行其用户账户有权执行的任何操作，因此请在容器或一次性运行器中运行不受信任的提示词。

## 限制运行时间和成本

| 标志 | 功能 |
| --- | --- |
| `--max-time <duration>` | 运行达到此时长后停止，例如 `600`、`10m` 或 `1h`。运行以 `1` 退出。 |
| `--max-cost <usd>` | 会话花费达到此美元金额后停止发送模型请求。运行以 `3` 退出。 |
| `--warn-cost <usd>` | 花费达到此金额时向 stderr 打印一条警告。 |

如果运行启动了后台作业或子智能体，omp 会在退出前等待它们完成，并将每个结果返回给模型。将 `async.printWake` 设为 `false`，即可改为在最后一个提示词后退出；`--wait-async` 会强制等待一次运行。使用 `--max-time` 时，等待会在截止时间结束，正在运行的作业会被取消。

## 继续或丢弃会话

无头运行会保存为普通会话。你可以稍后在脚本中或终端 UI 中继续使用它。

```sh
omp -p "Find the flaky test in tests/api and explain the cause"
omp -p -c "Now fix it and run that test"
```

| 标志 | 功能 |
| --- | --- |
| `-c`、`--continue` | 继续此目录最近的会话。 |
| `--resume <id>` | 按 ID 前缀或文件路径恢复指定会话。 |
| `--no-session` | 不保存此次运行。 |
| `--session-dir <dir>` | 在此目录中存储和查找会话，而不是使用默认位置。 |

在 CI 中，除非后续步骤需要此对话，否则请使用 `--no-session`。有关已保存会话的其他操作，请参阅 [Sessions](/docs/sessions)。

## 固定模型和设置

脚本不应依赖你上次在 UI 中选择的模型。请明确指定：

```sh
omp -p --model anthropic/claude-sonnet-4-5 --thinking low "Write a commit message for the staged changes"
```

| 标志 | 功能 |
| --- | --- |
| `--model <name>` | 要使用的模型。裸名称会进行宽松匹配；`provider/id` 会进行精确匹配。 |
| `--thinking <level>` | 此次运行的思考级别。 |
| `--config <file>` | 在常规设置基础上加载额外设置文件。可重复使用。 |
| `--append-system-prompt <text>` | 为此次运行添加长期指令。 |
| `--cwd <dir>` | 在此目录中工作，而不是当前目录。 |
| `--no-context-files`、`--no-skills`、`--no-rules`、`--no-extensions` | 跳过相应类型的项目或用户自定义项。 |

[CLI reference](/docs/cli) 列出了所有标志。

## 在 CI 中提供凭据

无头运行时，omp 绝不会打开登录提示。如果没有可用凭据，它会打印 `No models available.` 并以 `1` 退出。

**API 密钥。** 从机密中设置服务提供商的环境变量：`ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`GEMINI_API_KEY` 等。[Providers](/docs/providers) 列出了每个服务提供商对应的变量。请在运行 omp 的步骤中设置该变量，而不是在整个作业中设置，这样其他步骤就无法读取它。

**订阅登录。** 你通过 `/login` 登录后，凭据会保存在本机 omp 的凭据存储中。要在运行器上使用它，请先导出一次，然后在作业中导入：

```sh
# On your machine. The output contains live credentials.
omp auth export > credentials.json

# In the job, with the file's contents stored as a secret
printf '%s' "$OMP_CREDENTIALS" | omp auth import -
```

> **警告：** 导出内容包含 omp 存储的所有凭据。请将其保存在机密管理器中，绝不要放入仓库；如果可以改用 API 密钥，请只向作业提供它所需的服务提供商凭据。

有关 omp 如何存储和解析凭据，请参阅 [Credentials & secrets](/docs/secrets)。

**MCP 服务器。** 如果已配置的 MCP 服务器在第一个提示词运行时尚未就绪，omp 会打印警告，并在不使用其工具的情况下继续。设置 `OMP_MCP_REQUIRE_READY=1`，即可让运行失败并返回退出代码 `1`。

## 示例：在 GitHub Actions 中审查拉取请求

此工作流会审查每个拉取请求，并将结果作为评论发布。omp 步骤只能读取仓库，设有时间和费用限制，而且只有该步骤能看到 API 密钥。

```yaml
name: omp review

on:
  pull_request:
    types: [opened, synchronize]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Install omp
        run: |
          curl -fsSL https://omp.sh/install | sh
          echo "$HOME/.local/bin" >> "$GITHUB_PATH"

      - name: Review the diff
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          BASE_REF: ${{ github.base_ref }}
        run: |
          git diff "origin/$BASE_REF...HEAD" | omp -p \
            --model anthropic/claude-sonnet-4-5 \
            --no-tools --tools read,grep,glob \
            --no-session \
            --max-time 10m \
            --max-cost 2 \
            "Review this pull request diff. Read surrounding code when you need context. Report only real bugs and risky changes, each with file and line. If you find none, say so in one line." \
            > review.md

      - name: Post the review
        env:
          GH_TOKEN: ${{ github.token }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
        run: gh pr comment "$PR_NUMBER" --body-file review.md
```

此工作流中的几个做法值得借鉴：

- 差异内容通过管道作为数据传入。拉取请求内容不可信，通过管道传入的文本绝不会作为 omp 命令运行。
- `--no-tools --tools read,grep,glob` 表示通过差异内容注入的提示词无法让 omp 编辑文件或运行命令。
- omp 以非零状态退出时，此步骤会失败，因此服务提供商中断或达到费用限制会显示为检查失败，而不是空评论。
- 由 fork 的 `pull_request` 触发的工作流不会收到机密。只有维护者批准后，才运行对 fork 的审查。
- 为确保运行可重复，请固定 omp 版本：`curl -fsSL https://omp.sh/install | sh -s -- --binary --ref v<version>`。

若要让 omp 在 CI 中更改代码，请移除 `--no-tools --tools ...`，向作业授予 `contents: write`，并在之后由你控制的步骤中提交更改。有关在会话中处理拉取请求，请参阅 [GitHub & GitLab](/docs/github)。

## 无头运行不会执行的操作

- 它们不会提问。工具审批、计划审查和登录提示都没有显示位置。
- 它们不会以计划模式启动。`plan.defaultOnStartup` 会被忽略；使用 `--plan-yolo` 先规划，再在一次运行中实施。请参阅 [Plan mode](/docs/plan)。
- 它们不会运行目标。`--goal` 需要终端 UI。
- 运行开始后，它们不会接收新输入。若要从程序中引导或取消运行，请使用 [RPC](/docs/rpc)。

## 故障排除

| 现象 | 解决方法 |
| --- | --- |
| `Error: interactive mode requires a terminal, but stdin is not a TTY.` | omp 启动时既没有终端，也没有提示词。请通过 `-p "..."` 传入提示词，或通过 stdin 管道传入。 |
| 运行没有任何输出，也始终未启动 | omp 仍在读取 stdin。请确保向管道提供输入的命令已经退出；如果通过参数传入提示词，请将 stdin 重定向自 `/dev/null`。 |
| `No models available.` | 进程没有收到凭据。请在运行 omp 的步骤中设置服务提供商的 API 密钥变量，或导入凭据导出文件。 |
| `Tool "bash" requires approval but no interactive UI available.` | 审批模式或单个工具策略要求确认。可使用 `--approval-mode`、`tools.approval.<tool>: allow` 条目或 `--auto-approve`，允许此作业使用该工具；也可以保持拒绝。 |
| `Could not restore model <provider/id>`，且带有 `-c` 或 `--resume` | 已保存会话所用的模型在此机器上不可用。请传入 `--model` 以选择模型。 |
| `Error: --max-time reached before the run ended; any running jobs were cancelled.` | 后台作业仍在运行时已超过截止时间。请延长 `--max-time`，或减少作业要完成的工作。 |
| `Note: plan.defaultOnStartup is ignored in print mode ...` | 仅供参考。如果需要规划步骤，请使用 `--plan-yolo`。 |
| `--goal requires an interactive terminal (not --print or --mode).` | 目标需要终端 UI。请改为将目标写入提示词。 |
| stdout 为空且退出代码为 `1` | 运行失败。原因位于 stderr；请使用 `2> omp.log` 捕获。 |

## 相关内容

- [CLI reference](/docs/cli)：所有启动标志和子命令
- [Tool approvals](/docs/approvals)：审批模式和单个工具策略
- [RPC](/docs/rpc)：通过 JSON 行驱动的长时间运行会话
- [Session format](/docs/session-format)：会话标头和已保存消息中的字段
