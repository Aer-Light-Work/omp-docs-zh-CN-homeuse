顾问是一个在会话运行期间观察会话的第二个模型。每个步骤之后，它都会读取主智能体刚才做了什么，可以打开文件核查相关说法，并发送简短的备注：遗漏的要求、不存在的 API、无法证明任何事情的测试。主智能体会权衡每条备注并决定如何处理。

对于耗时较长或风险较高的工作、不熟悉的代码，或任何值得额外花费来获取独立意见的情况，都可以使用顾问。它与[代码审查](/docs/review)不同，代码审查是在更改完成后运行一次；顾问则会在工作进行过程中持续审查。

顾问默认关闭。

## 开启顾问

1. 运行 `/model` 并为 **Advisor** 角色分配一个模型。
2. 运行 `/advisor on`。
3. 运行 `/advisor status` 确认它正在运行：

```text
Advisor is enabled (anthropic/claude-sonnet-4-5). Context: 12,400 / 200,000 tokens (6%). Spend: 11,900 input, 480 output, $0.0412.
```

`/advisor on` 仅在当前会话中生效。若要在每个会话中启用顾问，请在 `/settings` 的 **Model** 选项卡中开启 **Enable Advisor**，或将以下内容添加到 `~/.omp/agent/config.yml`：

```yaml
modelRoles:
  advisor: anthropic/claude-sonnet-4-5:medium

advisor:
  enabled: true
```

如果未为 `advisor` 角色分配模型，omp 会使用你的 `slow` 角色，然后使用其内置的强大模型列表。除非模型选择器指定了其他级别，否则顾问会以 `medium` 进行思考。

## 阅读顾问的备注

备注会显示在记录中，每条备注都带有严重程度：

| 严重程度 | 含义 | 后续处理 |
|---|---|---|
| `nit` | 清理工作或低风险边缘情况。 | 在下一步悄然添加。绝不会中断。 |
| `concern` | 确实存在的风险、遗漏的约束或可能错误的方向。 | 引导主智能体。如果智能体已经给出最终答案，它会继续处理这条备注。 |
| `blocker` | 继续下去会浪费工作或产出有问题的结果。 | 立即中断主智能体，即使它正在执行某个步骤也一样。 |

备注是建议，不是来自你的指令。主智能体会被告知要结合你的请求权衡这些建议。

有三种情况会让备注以卡片形式留在记录中，而不是立即处理。备注会在你发送下一条消息时传递给智能体。

- **你按下了 `Esc`。** 顾问绝不会重新启动你已停止的智能体。
- **计划模式。** 只有你能推进计划。
- **智能体已完成，且备注低于继续处理的阈值。** 见下文 `advisor.continueSeverity`。

## 控制顾问

| 命令 | 功能 |
|---|---|
| `/advisor` | 切换此会话中的顾问状态。 |
| `/advisor on` | 在此会话中启用顾问并重新加载其配置。 |
| `/advisor off` | 在此会话中停止顾问。 |
| `/advisor status` | 显示每个顾问的状态、模型、上下文用量和费用。 |
| `/advisor dump` | 将顾问的记录复制到剪贴板。 |
| `/advisor configure` | 打开多个顾问的编辑器。 |

单独使用 `/advisor` 是切换命令，不是状态命令。这些命令都不会更改已保存的设置。

对于单次无头运行，请传入 `--advisor`：

```sh
omp -p --advisor "Audit this migration plan and report the safest rollout."
```

运行会等待顾问完成最终审查后才退出，因此可能比普通的 `-p` 运行结束得更晚。见[无头运行与 CI](/docs/headless)。

## 调整顾问发言频率

这些设置位于 `/settings` 的 **Model** 选项卡中的 **Advisor** 下。

| 设置 | 默认值 | 功能 |
|---|---|---|
| `advisor.enabled` | `false` | 在每个会话中启动顾问。 |
| `advisor.reviewMode` | `turn` | `turn` 会审查每个步骤。`agent-end` 会在智能体给出最终答案时审查一次。 |
| `advisor.reviewInterval` | `1` | 每隔 N 个步骤审查一次。跳过的步骤会在下一次审查时一并纳入。 |
| `advisor.continueSeverity` | `concern` | 使已完成的智能体继续处理的最低严重程度。`nit` 会因每条备注而继续处理。`blocker` 只会因阻断级问题而继续处理。 |
| `advisor.immuneTurns` | `3` | 被中断后，接下来这么多个步骤中收到的其他问题会悄然处理。阻断级问题仍会中断。 |
| `advisor.maxNotesPerUpdate` | `4` | 一次审查中接受的非阻断级备注的数量上限。 |
| `advisor.syncBacklog` | `off` | 主智能体是否等待顾问追上进度。若顾问落后这么多次审查，`1`、`3` 或 `5` 会最多等待 30 秒。`strict` 会等待每一次计划的审查。 |
| `tier.advisor` | `none` | 顾问请求使用的服务层级。`inherit` 会沿用主模型的设置，包括 `/fast`。 |

两种常见配置：

- **更省钱、更安静：** 将 `advisor.reviewMode` 设为 `agent-end`，并将 `advisor.continueSeverity` 设为 `blocker`。顾问会对每个已完成的答案审查一次，只有发现严重问题时才会重新处理。
- **在你看到答案前先审查：** 将 `advisor.reviewMode` 设为 `agent-end`，并将 `advisor.syncBacklog` 设为 `strict`。智能体的最终答案会等待审查完成。

## 告诉顾问需要关注什么

将审查重点写入 `WATCHDOG.md` 文件。只有顾问会读取该文件，因此不会占用主智能体的上下文。

```markdown
# Review priorities

Especially watch for:

- Writes that bypass the durable queue in `src/jobs/`.
- User-controlled text rendered without escaping.
- Schema changes without a backwards-compatible rollout.
- Claims of success that no test or command output supports.
```

omp 会加载在以下位置找到的每个 `WATCHDOG.md`：

| 位置 | 作用范围 |
|---|---|
| `~/.omp/agent/WATCHDOG.md` | 你的所有项目。 |
| 当前目录及每个父目录中的 `WATCHDOG.md` 或 `.omp/WATCHDOG.md`，一直到仓库根目录 | 此项目。 |

多个文件的内容会累加；最近的文件不会替换其他文件。像 `@docs/security-review.md` 这样的行可以导入另一个文件。

请让清单保持具体。“编写优秀代码”会消耗 token，却不会带来任何改变。

## 运行多个顾问

大多数工作只需要一个顾问。如果你想让不同顾问专攻不同领域，例如一个负责架构，一个负责安全，请运行 `/advisor configure`。编辑器会将名单保存到 `WATCHDOG.yml`，此文件可以位于此项目的仓库根目录，也可以位于 `~/.omp/agent/`，供你的所有项目使用。

名单中的每个顾问都有自己的名称和指令，还可以选择配置自己的模型、工具和审查频率：

```yaml
advisors:
  - name: Architecture
    model: anthropic/claude-sonnet-4-5:medium
    instructions: |
      Watch module boundaries and public API growth.

  - name: Final check
    reviewMode: agent-end
    instructions: |
      Review the complete answer. Stay silent unless you have concrete evidence of a problem.
```

未配置 `model` 的顾问会使用 `advisor` 角色。在编辑器中保存的更改会立即生效。手动编辑文件后，请运行 `/advisor off`，然后运行 `/advisor on`。

默认情况下，顾问的工具为只读：它可以读取和搜索文件。名单中的条目可以授予更多工具，包括能编辑文件或运行命令的工具。

> **警告：** 配备 `edit`、`write` 或 `bash` 的顾问可以更改你的项目。你的审批设置仍然适用于它，但只应向你信任的模型授予这些工具，并且只在顾问确实需要时授予。

## 为子智能体配置顾问

子智能体在运行时不会配备顾问，除非你选择为其启用。打开 `/agents`，在一个智能体上按下 `Enter`，并将其顾问设置为开启、关闭或指定模型。此后，该类型的每个子智能体都会配备自己的顾问。见[子智能体](/docs/subagents)。

## 费用与隐私

- **费用。** 顾问会自行发起模型请求，并单独计费。`/advisor status` 显示其花费。使用多个顾问会使费用倍增。
- **它能看到什么。** 你的提示词、主智能体的输出和推理、工具调用及其结果、项目的上下文文件，以及它打开的任何文件。所有这些都会发送给顾问模型的服务提供商，而 omp 会先屏蔽它所知的机密信息。如果顾问使用的供应商与主模型不同，你的代码现在就会发送给两家供应商。
- **会保留什么。** 顾问记录会与会话一同保存。它们会以只读行的形式显示在 Agent Hub 中。

请参阅[哪些内容会离开你的设备](/docs/privacy)。

## 故障排除

| 症状 | 解决方法 |
|---|---|
| **顾问设置已启用，但没有模型分配给“advisor”角色。** | 在 `/model` 中分配 **Advisor** 角色，并确认已登录服务提供商。然后运行 `/advisor on`。 |
| `/advisor status` 将顾问显示为 `quota exhausted`。 | 其服务提供商触及了使用限额。为该角色选择其他模型，或为 `advisor` 角色添加备用项（参见[模型和角色](/docs/roles)），然后运行 `/advisor off` 和 `/advisor on`。 |
| `/advisor status` 将顾问显示为 `error`。 | 重复的请求失败导致顾问停止，以便主智能体继续运行。检查模型，然后运行 `/advisor off` 和 `/advisor on`。 |
| 较晚提出的担忧没有让智能体重新开始。 | 按下 `Esc` 后、处于计划模式时，以及对于低于 `advisor.continueSeverity` 的备注，出现这种情况是预期行为。该备注会随你的下一条消息发送。 |
| 顾问打断得太频繁。 | 提高 `advisor.immuneTurns`，将 `advisor.reviewMode` 切换为 `agent-end`，或缩小 `WATCHDOG.md` 的范围。 |
| 手动编辑 `WATCHDOG.yml` 没有效果。 | 运行 `/advisor off`，然后运行 `/advisor on`。包含无效 YAML 的文件会被跳过，并显示警告。 |

## 相关内容

- [代码审查](/docs/review)：对已完成的更改进行一次性审查
- [模型和角色](/docs/roles)：分配 `advisor` 角色及其备用项
- [子智能体](/docs/subagents)：为各个智能体分配自己的顾问
- [速度、用量和费用](/docs/usage)：查看顾问为会话费用增加了多少
