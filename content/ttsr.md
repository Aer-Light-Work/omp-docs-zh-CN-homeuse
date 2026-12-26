流规则会监视模型写出的内容，包括回复和工具调用的参数，并查找你定义的模式。当模式出现时，omp 会停止输出，将你的纠正内容提供给模型，然后让它从那里继续。错误的编辑会在到达你的文件之前被拦截。

对于可以通过文本识别的错误，请使用流规则：被禁止的函数、危险的 shell 标志，或模型一直在使用的短语。规则只有在触发时才会占用上下文。对于适用于每项任务的指导，请改用[上下文文件](/docs/context-files)。

设置和命令行将此功能称为 TTSR，是 time-traveling stream rules（时间旅行流规则）的缩写。

## 编写你的第一条规则

在项目中创建 `.omp/rules/no-force-push.md`：

```md
---
description: Block force pushes
condition: 'git push.*--force(?!-with-lease)'
scope: tool:bash
---

Do not force-push. If the remote has diverged, stop and tell the user what
differs. Use `--force-with-lease` only when the user asks for it.
```

文件名就是规则的名称。frontmatter 指定规则何时触发：`condition` 是正则表达式，`scope` 会将其限制为 `bash` 工具。正文是模型收到的纠正内容。保持简短，并说明应该改为怎么做。

运行 `/new` 以加载规则。下次模型开始 `git push --force` 命令时，omp 会在调用运行前将其拦截，模型会根据你的指示重试。

### 让 omp 编写规则

当模型刚刚做了某件你希望以后都能阻止的事时，描述这件事：

```text
/omfg stop adding "as any" casts to make type errors go away
```

omp 会根据你的描述起草一条规则，依据最近的对话检查该规则，然后询问保存位置：**此项目 (.omp/rules)** 或 **全局 — 所有项目 (~/.omp/agent/rules)**。当你看到 **Saved TTSR rule to** 和路径时，规则即已生效。

## 规则存放位置

| 范围 | 位置 |
|---|---|
| 项目 | 你启动 omp 所在目录中的 `.omp/rules/<name>.md` |
| 用户 | `~/.omp/agent/rules/<name>.md` |

文件可以以 `.md` 或 `.mdc` 结尾。omp 还会读取项目目录和主目录中的 `.agents/rules/` 与 `.agent/rules/`，插件也可以捆绑规则。

如果两条规则同名，项目规则优先于用户规则。规则会在会话开始时读取，并在 `/new` 和 `/clear` 时再次读取。

## 测试规则

在依赖某条规则之前，先从 shell 检查它：

```sh
omp ttsr test --rule .omp/rules/no-force-push.md \
  --source tool --tool bash 'git push origin main --force'
```

规则应显示为已触发。`--source`、`--tool` 和 `--path` 描述了文本会出现的位置，因为 `scope` 取决于这些位置。

| 命令 | 作用 |
|---|---|
| `omp ttsr list` | 列出每条已启用规则及其触发条件、范围和源文件。 |
| `omp ttsr test '<text>'` | 报告文本会触发哪些规则。添加 `--verbose` 可查看其他规则未触发的原因。 |
| `omp ttsr test <file>` | 将文件内容视为模型正在编写的内容来进行测试。 |
| `omp ttsr scan [dir]` | 查找已经匹配规则的现有文件。添加 `--rule <file>` 可扫描单条规则。 |

## 规则触发时会发生什么

默认情况下，匹配会立即中断模型。

1. omp 停止回复。匹配的工具调用不会运行。
2. 记录中会显示 **Injecting rule:** 和规则名称。
3. 丢弃部分输出，并将规则正文提供给模型。
4. 模型在参考纠正内容后编写新回复。

规则本身不会替换任何内容。它会告知模型哪里有错，然后由模型重写。请将正文写成指令，而不是差异内容。

## 何时检查规则

规则的触发方式决定了 omp 何时检查它，以及它能否中断输出。

| 触发器 | 检查时机 | 能否中断 |
|---|---|---|
| `condition`，正则表达式 | 文本流式传输期间，检查回复和工具调用参数 | 可以 |
| `astCondition`，代码结构模式 | 编辑或写入调用完成后、运行前 | 可以，通过阻止调用 |
| `question`，是非问题 | 回复、推理块或工具调用完成后 | 不可以 |

由于触发器或其 `interruptMode` 而无法中断的规则，会在输出结束时检查一次，而不是在输出过程中检查。omp 仍会提供纠正内容：

- 对于工具调用，调用会运行，纠正内容会在工具结果旁边到达。
- 对于回复文本，回复会完成，随后会以隐藏消息的形式发送纠正内容，由模型作答。

omp 还会在每条回复、每个推理块和每次工具调用结束时进行最终检查，因此跨越多行的模式也不会被遗漏。

## 选择规则监视的内容

如果没有 `scope`，规则会监视回复文本和所有工具调用，但不会监视模型的推理。将 `scope` 设为以下值可缩小范围：

| 范围 | 监视内容 |
|---|---|
| `text` | 回复文本。 |
| `thinking` | 模型的推理（如果服务提供商会显示）。 |
| `tool` | 每次工具调用。 |
| `tool:bash` | 一个指定名称的工具。 |
| `tool:edit(*.ts)` | 一个工具，仅限匹配 glob 的文件。 |

可以将多个值列为 YAML 列表或逗号分隔的字符串：

```yaml
scope: "tool:edit(*.rs), tool:write(*.rs)"
```

对于编辑和写入工具，omp 匹配的是要添加的代码，而不是工具的原始参数。文件中已有但调用中未重复出现的代码对规则不可见。

缩小范围很重要。监视所有内容的规则会在讨论、日志和不相关代码中触发。

## 中断或仅提醒

`interruptMode` 用于设置匹配是否会停止模型。将它写入规则的 frontmatter，或者设置 `ttsr.interruptMode` 以应用于所有规则。

| 值 | 行为 |
|---|---|
| `always` | 遇到任何匹配都停止。这是默认值。 |
| `prose-only` | 停止回复文本和推理。允许工具调用完成，然后发出提醒。 |
| `tool-only` | 停止工具调用。允许回复文本完成，然后发出提醒。 |
| `never` | 永不停止。输出结束后再提供纠正内容。 |

对于完成编辑也无妨的风格规则，请使用 `never`。不要将其用于不得执行的操作。

## 让规则多次触发

默认情况下，一条规则在每个会话中触发一次，恢复会话不会重新启用它。可以在单条规则的 frontmatter 中使用 `repeatMode` 更改此行为，也可以使用 `ttsr.repeatMode` 设置更改所有规则的行为。

| 值 | 行为 |
|---|---|
| `once` | 每个会话触发一次。这是默认值。 |
| `after-gap` | 每经过 `ttsr.repeatGap` 个已完成轮次后再次触发。 |
| `always` | 每轮最多触发一次。仅适用于规则的 frontmatter。 |

## 用提问代替文本匹配

有些错误没有固定的表述方式。带有 `question` 的规则由模型判断：

```md
---
description: Catch unverified claims that tests pass
question: "Does the reply claim tests pass without showing that they were run?"
scope: text
---

Do not say tests pass unless you ran them in this session. Run them, or say
that they have not been run.
```

每次作用范围内的回复或工具调用完成后，omp 都会以 `judge` 角色将问题发送给模型。回答“是”时，会将规则作为警告提供。经过判断的规则永远不会中断输出。

判断会为每次输出耗费一次模型调用，因此由 `ttsr.judge` 设置控制。使用默认值 `auto` 时，omp 仅在 `judge` 角色指向专用裁判模型时才进行判断。将其设为 `on` 可使用该角色解析到的任意模型进行判断，或设为 `off` 以禁用经过判断的规则。有关角色，请参阅[模型与角色](/docs/roles)。

在经过裁定的规则中添加 `condition`，以便仅在模式首次匹配时提问。

## 更多示例

匹配代码结构，而不是文本。`astCondition` 使用 ast-grep 模式，并在 edit 和 write 调用时运行：

```md
---
description: Do not cast to any
astCondition:
  - "$VALUE as any"
scope: "tool:edit(*.ts), tool:write(*.ts)"
---

Keep the real type. Narrow it or model it instead of casting to `any`.
```

每次发生时都提醒，但不中断：

```md
---
description: No filler openers
condition: "(?im)^(great question|you're absolutely right)"
scope: text
interruptMode: never
repeatMode: always
---

Start with the answer. Do not open with praise or agreement.
```

仅将规则应用于主会话，这样就不会打断子智能体。在 `agents` 中，`main` 是顶层会话；其他任何名称都是子智能体，例如 `scout`：

```md
---
description: Do not leave TODO comments in code
condition: "TODO"
scope: "tool:edit, tool:write"
agents: main
---

Finish the work instead of leaving a TODO. If something is out of scope, say so
in your reply.
```

## 内置规则

omp 附带一组用于 Go、Rust 和 TypeScript 代码中常见错误的规则。它们的名称以 `go-`、`rs-` 和 `ts-` 开头。它们都会提醒，但绝不会中断。运行 `omp ttsr list` 查看这些规则。

按名称关闭某条规则，或关闭整组规则：

```sh
omp config set ttsr.disabledRules '["ts-no-any"]'
omp config set ttsr.builtinRules false
```

`ttsr.disabledRules` 也适用于你自己的规则。

## 规则 frontmatter

| 字段 | 作用 |
|---|---|
| `description` | 单行摘要，在列出规则时显示。 |
| `condition` | 一个正则表达式或一个列表。任意一个都可以触发。使用 JavaScript 语法；开头的 `(?i)`、`(?m)` 或 `(?s)` 用于设置标志。 |
| `astCondition` | 一个 ast-grep 模式或一个列表。对扩展名已知的文件，在 edit 和 write 调用时运行。 |
| `question` | 供裁定模型回答的是或否的问题。 |
| `scope` | 规则监视的位置。参见上表。 |
| `globs` | 文件模式。仅当工具调用涉及匹配的文件时，规则才会应用。 |
| `interruptMode` | 此规则的 `always`、`prose-only`、`tool-only` 或 `never`。 |
| `repeatMode` | 此规则的 `once`、`after-gap` 或 `always`。 |
| `agents` | 规则适用的智能体名称或模式。省略则表示全局应用。 |

流规则必须至少包含 `condition`、`astCondition` 或 `question` 之一。没有这些字段的规则文件行为不同：如果有 `alwaysApply: true`，其正文会在每次请求时发送；如果只有 `description`，模型会看到名称和描述，并在认为相关时读取正文。

## 设置

在 `/settings` 中，依次进入 **Context**，然后进入 **Rules (TTSR)**，即可找到这些设置。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `ttsr.enabled` | `true` | 开启或关闭流规则。 |
| `ttsr.interruptMode` | `always` | 匹配时使模型停止的行为。规则自身的 `interruptMode` 优先。 |
| `ttsr.contextMode` | `discard` | `discard` 会在重试前丢弃被中断的输出。`keep` 会将其保留在对话中。 |
| `ttsr.repeatMode` | `once` | `once` 或 `after-gap`。 |
| `ttsr.repeatGap` | `10` | 在 `after-gap` 模式下，规则再次触发前需完成的轮次数。 |
| `ttsr.judge` | `auto` | 裁定 `question` 规则的时机：`auto`、`on` 或 `off`。 |
| `ttsr.builtinRules` | `true` | 加载 omp 附带的规则。 |
| `ttsr.disabledRules` | `[]` | 要忽略的规则名称。 |

## 限制

- 规则会作出响应；它不会阻止操作。模式出现之前，规则无法发挥作用。
- 匹配无法撤销已经完成的工具调用。必须阻止某项操作的规则需要使用中断模式，并限定在该工具的作用范围内。
- `astCondition` 只能看到调用添加的代码，且仅在文件扩展名能标识语言时才会检查。
- 规则触发时，规则正文会发送给模型。不要在其中放入机密信息。

如果检查必须运行代码，或者无论模型写什么都必须执行，请使用 [扩展](/docs/extension-authoring) 中的钩子。

## 故障排除

| 症状 | 修复方法 |
|---|---|
| `omp ttsr list` 未显示该规则。 | 检查文件是否位于你运行命令的目录中的 `.omp/rules/`，首行是否以 `---` 开头，以及是否包含 `condition`、`astCondition` 或 `question`。检查名称是否不在 `ttsr.disabledRules` 中。 |
| `omp ttsr test` 未触发。 | 添加 `--verbose`。传入与实际调用相同的 `--source`、`--tool` 和 `--path`。`astCondition` 需要 `--source tool`，并且需要一个带文件扩展名的 `--path`。 |
| 测试会触发，但实际会话不会。 | 该规则已在此会话中触发过，或者会话是在保存文件之前启动的。运行 `/new`。 |
| `question` 规则从不触发。 | `ttsr.judge` 为 `auto`，且未设置裁定模型。将 `ttsr.judge` 设为 `on`。`omp ttsr test` 从不调用裁定模型，因此会将这些规则报告为未触发。 |
| 规则触发过于频繁。 | 收紧 `condition`，添加工具和文件 `scope`，或添加 `globs`。修改规则期间，将其名称添加到 `ttsr.disabledRules`。 |
| 被中断的文本仍留在对话中。 | 将 `ttsr.contextMode` 设回 `discard`。 |
| 正则表达式被忽略。 | 正则表达式未能编译。使用 JavaScript 语法，并在 YAML 中用单引号括起值，以保留反斜杠。 |

## 相关内容

- [上下文文件](/docs/context-files)：在出现任何错误之前就生效的指导
- [技能](/docs/skills)：针对某类任务加载的操作指南
- [编写扩展](/docs/extension-authoring)：在工具调用前后运行代码的钩子
- [工具审批](/docs/approvals)：决定哪些工具调用需要征得你的同意
