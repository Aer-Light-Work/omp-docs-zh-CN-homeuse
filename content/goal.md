大多数任务在一个轮次或几轮简短的交互中就能完成。当工作需要多次迭代时，例如迁移整个仓库、反复检查直到命令成功，或优化某项指标，请使用 omp 的一种自主循环，而不是手动重复发送提示词。

## 选择合适的自主循环

| 你想要… | 使用 | 如何决定何时停止 |
| --- | --- | --- |
| 完成一个终点明确的多步骤工程目标 | `/goal` 或 `/guided-goal` | omp 验证所有交付项后完成、达到你的 token 预算，或由你暂停或删除目标 |
| 按指定次数、时长，或根据 shell 命令是否成功重复发送同一条提示词 | `/loop` | 次数用尽或时长到期、触发 `--until`/`--while` 条件，或你再次运行 `/loop` |
| 为 LLM 流程构建评估，并利用留出的测试用例改进该流程 | `/ratchet` | 门控机制报告改进进入平台期或已完成，或由你停止 |
| 根据可重复测量的 `./autoresearch.sh` 基准指标优化代码 | `/autoresearch` | 达到分段迭代上限（`max_iterations`）、出现 `/autoresearch off`，或某个轮次未记录新的运行 |

如果你只想稍后发送一条提示词（例如，在速率限制重置后），请在[会话](/docs/sessions)中使用 `/schedule`。如果你想指挥一组并行工作的持久工作单元，请参阅 [Vibe 模式](/docs/vibe)。

## 目标模式（`/goal` 和 `/guided-goal`）

目标模式让 omp 在多个轮次中持续推进保存在会话中的目标。先明确交付项、验证检查和边界，再设置 token 预算作为保护措施：

```text
/goal Migrate the importer to streaming. Update every caller and user-facing doc, keep error behavior unchanged, and finish only after importer tests and typecheck pass.
/goal budget 200000
```

你也可以在 shell 中用 `omp --goal "<objective>"` 启动目标模式，或在会话中单独运行 `/goal` 来打开多行编辑器。

如果完成标准仍不明确，请从 `/guided-goal` 开始：

```text
/guided-goal Make authentication safer before launch
```

`/guided-goal [rough objective]` 会在聊天中向你提问，将你的回答整理成一个具体目标，并为你启动目标模式。

### 引导、查看和停止目标

目标处于活动状态时，omp 会在每个取得进展的轮次结束后短暂停顿，然后自动继续。在输入框中输入内容、附加图片或按下 `Escape`，都可以在下一轮次开始前接管。你随时可以通过普通消息进行引导。

| 命令 | 作用 |
| --- | --- |
| `/goal` | 有目标时打开目标菜单，没有活动目标时打开目标编辑器。 |
| `/goal show` | 输出目标、状态、已用和剩余 token 数以及活动时长。 |
| `/goal pause` | 停止自动继续，但保留目标和用量计数。 |
| `/goal resume` | 恢复已暂停的目标，并安排下一次自动继续。 |
| `/goal budget <N>` | 将 token 总量上限设为正整数（保留已用额度的记录）。 |
| `/goal budget off` | 移除 token 上限（保留已用额度的记录）。 |
| `/goal set <objective>` | 启动一个目标，或替换活动目标；用量重新计数，不设预算。 |
| `/goal drop` | 确认后永久删除目标。没有 `/goal stop`。 |

在目标的活动轮次中按下 `Escape` 会中断该轮次，并将目标保存为**已暂停**状态。运行 `/goal resume` 之前，请检查尚未完成的编辑。要更改已暂停目标的预算，必须先恢复该目标；要启动其他目标，则必须先删除该目标。

### Token 预算与完成状态

> **警告：** Token 预算是一项保护措施，不是成功标准。用量达到上限时，状态会变为 `budget-limited`，omp 会发送一个收尾轮次，总结进展和剩余工作。切勿将 `budget-limited`、收尾回复或错误视为完成。

目标模式默认不设 token 上限。在 `/goal budget <N>` 中，`N` 是目标的**总**预算，而不是追加到剩余额度的 token 数。用量统计包含输入、输出和缓存写入 token（不计入缓存读取 token），正在进行的轮次可能在停止前超过设定值。要继续处于 `budget-limited` 状态的目标，请用 `/goal budget <N>` 调高总预算，或用 `/goal budget off` 移除上限。

当 omp 验证所有交付项并完成目标后，你会看到 **Goal mode completed**，自动继续也会停止。压缩会保留活动目标。冷启动后重新打开已保存的会话时，先前处于活动状态的目标会恢复为**已暂停**状态，确保它不会在无人值守时自动恢复。

### 目标设置

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `goal.enabled` | `true` | 允许使用 `/goal` 和 `/guided-goal`。 |
| `goal.statusInFooter` | `true` | 在状态行的目标指示器旁显示目标的 token 用量。 |
| `goal.continuationModes` | `["interactive"]` | 允许在轮次之间自动继续的运行模式（`interactive`、`rpc`）。 |

目标模式不能与[计划模式](/docs/plan)或 [Vibe 模式](/docs/vibe)同时运行。

## 使用 `/loop` 重复发送提示词

循环模式会记住一条提示词，并在每个轮次结束后重新提交。适用于反复处理队列，或持续修复失败项直到检查通过。

```text
/loop 5 Fix the next failing migration test
/loop 30m Process the next item in TODO.md
/loop --until 'bun test src/auth' Fix the remaining auth test failures
/loop --while 'grep -q TODO src/api.ts' Resolve the next TODO in src/api.ts
```

支持的形式：

- `/loop`：启用无限循环；你接下来发送的第一条普通提示词将作为重复发送的提示词。
- `/loop <prompt>`：立即使用 `<prompt>` 启动无限循环。
- `/loop <count> [prompt]`：在第一个轮次**之后**自动重新提交 `<count>` 次。
- `/loop <duration> [prompt]`：到达按实际经过时间计算的截止时间后停止重新提交（`s`、`m`、`h`、复数形式、`1h30m`、`10 minutes`）。
- `/loop --until '<cmd>' [prompt]` / `/loop --while '<cmd>' [prompt]`：每次重新提交前，根据 shell 命令的退出状态决定是否继续。

### `--until` 和 `--while` 如何判断

只看退出码（忽略标准输出）：

- 退出码为 `0`：条件为真——`--until` 因条件已满足而停止循环；`--while` 执行下一次迭代。
- 退出码为 `1`：条件为假——`--until` 执行下一次迭代；`--while` 正常停止循环。
- 其他任何退出码（例如 `2` 或 `127`）或超时：omp 会判定条件命令本身出了问题，禁用循环并报告错误，而不是假装任务已经成功。

条件命令在隔离的 shell 会话中运行，因此检查中的 `cd` 不会改变当前会话的工作目录。

### 引导和停止循环

- 在轮次**进行期间**按下 `Escape` 可中止该轮次；循环保持启用。
- 在轮次**之间**按下 `Escape` 可暂停循环并丢弃已记录的提示词；你接下来发送的第一条普通提示词将成为新的循环提示词。
- 再次运行 `/loop` 可彻底禁用循环。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `loop.mode` | `prompt` | 在两次迭代之间：`prompt` 在同一对话中继续，`compact` 先进行压缩，`reset` 启动新会话。 |
| `loop.conditionTimeoutMs` | `30000` | 等待 `--until`/`--while` 的最长时间（毫秒），超时则判定条件检查失败（`0` 表示无限期等待）。 |

如果 `/loop` 和目标模式的自动继续均处于活动状态，则前者优先。`loop.mode: reset` 不能在 Vibe 模式中使用。

## 使用 `/ratchet` 对 LLM 流程进行爬山优化

`/ratchet` 会为代码库中的 LLM 流程构建（或复用）一套评估套件，然后在无人值守的情况下不断改进，同时只保留能提高留出测试得分的更改：

```text
/ratchet Improve JSON extraction accuracy in src/extract.ts
```

棘轮运行的工作方式：

1. omp 会读取你的代码，并发送一份澄清表单，涵盖流程、输入来源、目标、可编辑路径和停止规则。
2. 你需要明确批准三个检查点：输入、评分器和计划。
3. omp 会在已批准的路径内每轮进行一项更改，让分析器仅检查训练用例，而门控程序评估留出测试用例。在留出用例上未胜出的更改会被拒绝。
4. 当门控程序报告已停滞或已完成，或者你使用 `Escape` 中断时，循环就会停止。

`/ratchet` 要求 `eval` 和 `task` 工具处于启用状态。构建并批准新的棘轮流程需要交互式会话；无头会话只能继续审批仍然有效的流程。

## 使用 `/autoresearch` 优化基准指标

`/autoresearch` 会将会话转换为由基准驱动的优化循环。omp 会编写一个 `./autoresearch.sh` 脚本，该脚本以 `0` 退出并输出 `METRIC <name>=<value>`，运行该脚本，记录指标，编辑代码，然后重复以上步骤。

```text
/autoresearch Reduce p95 query latency in src/search.ts
```

| 命令或按键 | 作用 |
| --- | --- |
| `/autoresearch <goal>` | 使用 `<goal>` 进入自动研究模式并开始配置测试框架。 |
| `/autoresearch` | 如果自动研究模式已启用，则将其关闭；否则重新进入该模式并恢复当前分支的实验。 |
| `/autoresearch off` | 停止自动研究模式，同时保留已存储的运行记录和历史记录。 |
| `/autoresearch clear [--keep-tree\|--reset-tree]` | 关闭实验，移除测试框架文件（`autoresearch.sh` 等），并将工作树重置为基线，除非传入了 `--keep-tree`。 |
| `Ctrl+X` / `Ctrl+Shift+X` | 切换自动研究仪表盘小组件，并打开其浮层。 |

在 Git 仓库中，`/autoresearch` 会创建并检出一个 `autoresearch/<goal>-<date>` 分支（除非你已经位于 `autoresearch/*` 分支）。如果工作树不干净，或是纯 Jujutsu 工作区且没有 `.git/`，它会拒绝运行。在 `autoresearch/*` 分支上，保留的运行会自动提交；丢弃或崩溃的运行会将工作树重置为 `HEAD`。

发送任何提示词都会暂停本轮循环，但不会关闭自动研究模式；下一次记录的实验会恢复循环。若要永久停止，请运行 `/autoresearch off`。

> **警告：** `/autoresearch` 没有内置的令牌、费用或运行时长预算，其每段迭代上限默认为无限。在 `autoresearch/*` 分支上，已丢弃的运行会还原已跟踪的更改以及未跟踪、未被忽略的文件（`git reset --hard` 和 `git clean`）。

## 自主循环不会改变的内容

- **审批和安全规则仍然适用。** 这些模式都不会绕过[工具审批](/docs/approvals)或受限文件夹。
- **不会自动提交（`/autoresearch` 除外）。** `/goal`、`/loop` 和 `/ratchet` 会将更改留在工作树中，除非你的提示词要求提交。
- **不能替代人工审核。** 发布前请检查差异，并自行运行发布或生产检查。
- **`/loop` 不会自行判断质量。** 没有 `--until` 或 `--while` 时，它只会重新提交你的提示词，直到次数或计时器结束。

## 故障排除

| 症状 | 解决方法 |
| --- | --- |
| 在 `Escape` 后或重新打开 omp 时，目标显示为**已暂停** | 检查未完成的更改，然后运行 `/goal resume`。 |
| 目标显示为**受预算限制** | 运行 `/goal show`，然后使用 `/goal budget <N>` 提高总上限，或运行 `/goal budget off`。 |
| 活跃目标停止了自动继续 | 清除编辑框中任何尚未发送的草稿或图片，或发送一条普通消息以恢复运行。 |
| 循环仍在重复，但状态徽标消失了 | Plan、Prewalk、Goal 和 Vibe 在模式区段中具有更高的显示优先级。在自动补全中输入 `/loop` 以查看其状态，或运行 `/loop` 将其停止。 |
| `/loop --until` 因错误而立即停止 | 除 `0` 和 `1` 以外的退出码（或超时）都会被视为检查失败并停止循环。先在 shell 中测试该命令，或提高 `loop.conditionTimeoutMs`。 |
| `/ratchet` 提示缺少必需工具 | 为会话启用 `eval` 和 `task` 工具，然后再次运行 `/ratchet`。 |
| `/autoresearch` 拒绝启动 | 先提交或暂存未提交的更改；自动研究需要干净的 Git 工作树来创建其 `autoresearch/*` 分支。 |

## 相关内容

- [计划模式](/docs/plan)：在自主实施前审查并批准方案。
- [使用 omp](/docs/using)：引导、排队和中断正在进行的轮次。
- [Vibe 模式](/docs/vibe)：指挥一组并行的持久工作会话。
- [工具审批](/docs/approvals)：控制 omp 在循环期间可以自行运行哪些内容。
