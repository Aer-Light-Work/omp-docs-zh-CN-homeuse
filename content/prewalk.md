许多任务需要先完成最费脑力的部分：找到正确的文件、理解设计、确定方案。之后，剩下的编辑就是常规操作。Prewalk 在这个节点拆分任务。当前模型读取代码、列出待办事项并完成第一次编辑。随后，omp 将会话切换到一个更快的模型，由它逐项完成待办事项。

每个任务只交接一次，而且交接在同一个会话中进行，因此更快的模型能看到规划模型做过的所有工作。

Prewalk 不同于[计划模式](/docs/plan)，后者要求你在进行任何编辑之前批准计划；也不同于回退机制，后者只在模型失败时才切换模型。Prewalk 默认关闭。

## 在单个任务中试用

发送任务之前，运行：

```text
/prewalk
```

omp 会确认目标模型：

```text
Prewalk on: switching to openai/gpt-5-mini at the next edit/write (todo-gated).
```

现在发送你的提示词。当前模型会拟定计划并列出待办事项。当它首次编辑文件时，omp 会切换模型并通知你：

```text
Prewalk: switched to openai/gpt-5-mini after first edit call.
```

目标默认是你的 `smol` 角色。要为本次交接选择其他目标，请指定模型名称，或用 `@` 指定角色：

```text
/prewalk openai/gpt-5-mini
/prewalk @task
```

## 何时发生交接

以下两件事必须按顺序发生：

1. 规划模型列出待办事项。omp 会提醒它先做规划。
2. 规划模型首次编辑或写入文件。

omp 会在第二步结束时切换模型。读取文件、搜索和运行命令都不会触发交接。

切换后，本次 Prewalk 即告结束。会话会继续使用目标模型，直到你更换模型或运行 `/prewalk restart`。

如果你在切换过程中自行选择模型或思考级别，则以你的选择为准，omp 会提示 **Prewalk: cancelled the switch …**。

## Prewalk 命令

| 命令 | 作用 |
|---|---|
| `/prewalk` | 准备从当前模型交接到 `prewalk.into`。 |
| `/prewalk <model-or-role>` | 改为准备交接到指定目标。 |
| `/prewalk restart` | 交接后，返回规划模型（`prewalk.from`）并重新准备交接。在下一个大型任务之前使用。 |
| `/prewalk restart <from> <into>` | 作用相同，但可以仅为本次命令指定规划模型和目标。 |
| `/prewalk off` | 取消待执行的交接。当前模型不变。 |

## 在每个会话中使用 Prewalk

在 `/settings`（**Model** 选项卡）中开启 **Enable Prewalk**，或在 shell 中设置：

```sh
omp config set prewalk.enabled true
```

此后，每个新会话启动时都会做好交接准备。要用一个模型规划、另一个模型执行，请在 `~/.omp/agent/config.yml` 中设置交接的两端：

```yaml
prewalk:
  enabled: true
  from: "@slow"
  into: "@default"
```

`/new` 会开启新一轮：omp 返回规划模型并重新准备交接。恢复旧会话不会重新准备交接。

如果只想对本次启动生效，请改用命令行选项：

| 选项 | 作用 |
|---|---|
| `--prewalk` | 为本次会话准备 Prewalk 交接。 |
| `--prewalk-into <model-or-role>` | 为本次会话准备 Prewalk 交接，并使用指定目标。 |
| `--no-prewalk` | 启动时不启用 Prewalk，即使 `prewalk.enabled` 已开启。 |

## 让 omp 逐个判断任务

并非所有任务都适合 Prewalk。只改一行的修复没有值得为之安排交接的规划阶段，而棘手的并发缺陷则需要全程使用能力较强的模型。使用 `prewalk.auto` 后，omp 会判断你发送的每个新任务，只在任务适合时准备交接。

| `prewalk.auto` | 作用 |
|---|---|
| `off`（默认） | 从不判断任务。 |
| `suggest` | 判断每个任务并显示结果，但不做任何更改。 |
| `on` | 如果任务适合，就准备从当前模型交接到 `prewalk.autoTarget`。 |
| `escalate` | 如果任务适合，就先将任务转给 `prewalk.from` 进行规划，再从该模型交接。 |

先用 `suggest` 看看 omp 如何判断你的提示词：

```text
Auto-prewalk: prewalk 0.84
Auto-prewalk: primary (prewalk 0.18)
Auto-prewalk: direct (prewalk 0.06)
Auto-prewalk: prewalk 0.55 (below threshold)
```

| 判断结果 | 含义 |
|---|---|
| `prewalk` | 最费脑力的部分在前，剩余工作的范围明确。适合交接。 |
| `primary` | 全程都需要较强的推理能力。继续使用当前模型。 |
| `direct` | 无需规划：只是一个问题，或一项要求明确的小改动。 |

只有当 `prewalk` 得分最高且至少达到 0.70 时，omp 才会准备交接。拿不准时，omp 不会采取行动，因为交接错了比错过一次交接代价更大。

一次自动交接只适用于一个任务。当你发送下一个任务时，omp 会返回上一个任务开始时使用的模型，再次进行判断。如果你在交接后自行选择了模型，会话会继续使用你选定的模型。

`prewalk.autoTarget` 用于设置自动交接的目标。默认使用你的 `smol` 角色。

> **注意：** 自动模式需要一个判定模型：这种模型专门用于返回带评分的判断结果，并且必须分配给 `judge` 角色。将聊天模型分配给该角色并不满足要求。没有判定模型时，omp 不会进行判断，也不会显示结果。参见[模型与角色](/docs/roles)。

## 将复杂任务升级到能力更强的模型

使用 `escalate`，你可以用快速模型处理日常工作，只在任务确有需要时借助能力更强的模型进行规划：

```yaml
prewalk:
  auto: escalate
  from: "anthropic/claude-opus-4-5"
  autoTarget: "@initial"
```

当任务适合时：

1. omp 会在任务开始前切换到 `prewalk.from` 中指定的模型。
2. 该模型拟定计划并完成第一次编辑。
3. omp 将任务交接给 `prewalk.autoTarget`。特殊值 `@initial` 表示“此任务开始时使用的模型和思考级别”，因此会话最终会回到你的日常模型。

不适合交接的任务会全程使用你的日常模型。

`@initial` 仅在 `escalate` 下有效。在 `on` 下，omp 会发出一次警告，并改为交接到你的 `smol` 角色。

## 在子智能体中使用 Prewalk

子智能体有自己的 Prewalk 开关，独立于会话的开关。打开 `/agents`，选中一个智能体后按 `Enter`，即可开启或关闭该智能体的 Prewalk，或为其指定目标模型。要只为通用型 `task` 智能体开启 Prewalk，请在 `/settings` 中启用 **Generic Task Prewalk**（`task.prewalk`）。参见[子智能体](/docs/subagents)。

## 设置

以下设置都位于 `/settings` 的 **Model** 选项卡下的 **Prewalk** 部分。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `prewalk.enabled` | `false` | 在每个新会话中准备 Prewalk 交接。 |
| `prewalk.into` | `@smol` | `/prewalk`、`--prewalk` 和 `prewalk.enabled` 交接到的模型或角色。 |
| `prewalk.from` | `@default` | 用于规划的模型或角色。`/prewalk restart` 会返回到它，`escalate` 会用它进行规划。 |
| `prewalk.auto` | `off` | 逐个判断任务：`off`、`suggest`、`on` 或 `escalate`。 |
| `prewalk.autoTarget` | `@smol` | 自动交接的目标模型或角色。`@initial` 会交接回起始模型（仅限 `escalate`）。 |

以 `@` 开头的值表示角色。其他值都表示模型，例如 `openai/gpt-5-mini`。

## 限制

- **每个任务只交接一次。** Prewalk 不会在同一个任务中来回切换。
- **以你的选择为准。** 通过 `/prewalk`、`--prewalk` 或 `prewalk.enabled` 准备的交接绝不会被自动交接取代。`/prewalk off` 和 `--no-prewalk` 也会阻止自动模式在会话中生效，直到 `/new`。
- **只判断你自己发送的任务。** 自动模式会跳过引导消息、“ok”之类的简短回复、计划模式和子智能体。
- **目标必须可用。** 如果目标模型没有有效的登录凭据，omp 会发出警告并继续使用当前模型。

## 故障排查

| 症状 | 修复方法 |
|---|---|
| **未启用预先切换：…** | 目标未解析为可用模型。检查 `smol` 中的 `/model` 角色，或使用 `/prewalk <model-or-role>` 指定目标。 |
| **未启用自动预先切换：目标 …** | `prewalk.autoTarget` 未解析为可用模型。修正此设置或它指向的角色。 |
| **预先切换：目标 … 已与当前模型和思考级别相同；无需切换。** | 规划模型与目标相同。请先切换到更强的模型，或选择其他目标。 |
| **预先切换：已为 … 启用，等待首次编辑/写入。** | 已有待处理的交接。发送任务，或运行 `/prewalk off` 取消交接。 |
| `prewalk.auto` 已启用，但始终没有任何报告。 | 未为 `judge` 角色分配裁判模型。 |
| 模型始终没有切换。 | 交接会等待待办列表，然后等待首次编辑。只读取内容或回答问题的任务不会触发交接。 |
| 恢复的会话未启用预先切换。 | `prewalk.enabled` 只会为新会话启用预先切换。在恢复的会话中运行 `/prewalk`。 |
| 下一项任务仍使用快速模型。 | 你手动启用的交接不会自动撤销。运行 `/prewalk restart`，返回规划模型并启用下一次交接。 |

## 相关内容

- [模型与角色](/docs/roles)：设置预先切换使用的 `default`、`smol`、`slow` 和 `judge` 角色
- [计划模式](/docs/plan)：在进行任何编辑之前审查并批准计划
- [速度、用量与成本](/docs/usage)：其他在速度与成本之间权衡的方法
- [子智能体](/docs/subagents)：在 `/agents` 中为每个智能体启用预先切换
