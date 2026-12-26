记忆让 omp 能够跨会话记住信息：如何构建这个仓库、你上周做了什么决定，以及你希望如何进行审查。没有记忆时，每个新会话都只从你的[上下文文件](/docs/context-files)获取信息。

记忆默认关闭。它与相关功能的区别在于由谁写入，以及保留多久：

| 功能 | 写入者 | 保留时间 |
| --- | --- | --- |
| [上下文文件](/docs/context-files) | 你 | 直到你修改它们 |
| [压缩](/docs/context) | omp，用于缩短单个长会话 | 仅限该会话 |
| 记忆 | omp，从你的过往会话中提取 | 跨会话保留 |

## 开启记忆

选择一个后端。后端决定 omp 将记忆存在哪里以及如何记忆。

```sh
omp config set memory.backend sharpshooter
```

你也可以在 `/settings` 的 **Memory** 选项卡中选择后端。若只想在某个仓库中使用某个后端，请在该仓库的 `.omp/config.yml` 中设置同一个键。参见[设置](/docs/settings)。

然后照常工作。在之后的会话中运行 `/memory`，即可查看 omp 现在会向每个新会话引入哪些内容。

## 选择后端

| 你想要 | 使用 | 存储位置 |
| --- | --- | --- |
| 简短易读地记录你在项目中做出的决定 | `sharpshooter` | 你机器上的文件，按项目存储 |
| 可搜索、可逐条添加、更正和遗忘的记忆 | `mnemopi` | 你机器上的数据库 |
| 无需你动手即可生成的过往会话摘要 | `local` | 你机器上的文件，按项目存储 |
| 存放在服务器上、可跨机器或与团队共享的记忆 | `hindsight` | 你的 Hindsight 服务器 |
| 不使用记忆 | `off`（默认） | 不存储任何内容 |

一次只能启用一个后端。切换后端不会在后端之间迁移记忆，关闭后端也不会删除它已存储的内容。

### Sharpshooter

Sharpshooter 为每个项目维护三个简短的文件，分别记录架构决策、产品决策和风格决策。它读取你输入的提示词，记录其中具有长期价值的内容：一项决定、一条约束、一种你否决的方案，或一项更正。每隔几分钟，它就会将新笔记合并到这三个文件中。该项目的新会话启动时，这些文件会被纳入上下文。

它适合那些关键知识在于你做了什么决定，而不在于每次会话中发生了什么的项目。它不需要服务器。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `sharpshooter.model` | 未设置 | 用于提取和合并决策的模型。未设置时使用 `smol` [角色](/docs/roles)。 |
| `sharpshooter.minPromptLength` | `16` | 字符数少于此值的提示词不会被检查。调低此值可捕获“选项 2”之类的简短回答。 |
| `sharpshooter.intervalMinutes` | `5` | 将笔记合并到文件中的最短时间间隔。 |

`/memory queue` 列出待合并的笔记。`/memory sync` 立即合并这些笔记。

### Mnemopi

Mnemopi 将可搜索的记忆存储在本地数据库中。会话开始时，omp 会检索与你第一条提示词相关的记忆。工作期间，它会在后台保存已完成的轮次。你也可以用自然语言告诉 omp 要记住什么、忘记什么。

默认情况下，每个项目都有自己的记忆。`mnemopi.scoping` 可更改这一行为：

| 值 | 行为 |
| --- | --- |
| `per-project`（默认） | 每个项目文件夹都有自己的记忆。不共享任何内容。 |
| `per-project-tagged` | omp 将记忆写入项目记忆，并从项目记忆和共享的全局记忆中检索。 |
| `global` | 所有项目共用同一份记忆。 |

Mnemopi 运行本地嵌入模型，按语义进行搜索。它还使用你的 `memory` 角色所用的模型提取事实，因此会话文本会发送给该模型的服务提供商。将 `mnemopi.llmMode` 设为 `none` 可跳过此步骤。

### Local

Local 后端在 omp 启动时在后台读取你的过往会话，提取值得保留的内容，并为项目编写摘要。该项目的下一次会话启动时，摘要会被纳入上下文。

它按批次生成摘要，不是可搜索的存储。你无法要求它记住或忘记某一条事实。它使用你常用的模型读取过往会话，因此这些会话的文本会再次发送给你的模型服务提供商。

会话需要经过一段时间才会被 Local 后端读取，因此今天工作的记忆会在之后的会话中出现，而不会立即出现。

### Hindsight

Hindsight 将记忆存储在由你运行或你有权访问的 [Hindsight](https://hindsight.vectorize.io/) 服务器上。服务器将记忆分组存放在不同的记忆库中。

```yaml
memory:
  backend: hindsight
hindsight:
  apiUrl: http://localhost:8888
```

如果服务器需要令牌，请设置 `hindsight.apiToken` 或 `HINDSIGHT_API_TOKEN` 环境变量。

omp 会在会话的第一轮检索记忆，并每隔几轮将已完成的对话轮次发送给服务器。你的提示词和 omp 的回复会离开你的机器并发送到该服务器。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `hindsight.apiUrl` | `http://localhost:8888` | 服务器地址。 |
| `hindsight.apiToken` | 未设置 | 服务器需要令牌时使用的令牌。`HINDSIGHT_API_TOKEN` 也可用于设置此令牌。 |
| `hindsight.scoping` | `per-project-tagged` | `per-project-tagged` 共享一个记忆库，并为各项目的记忆加上标签。`per-project` 为每个项目分配独立的记忆库。`global` 使用同一个记忆库，不区分项目。 |
| `hindsight.autoRecall` | `true` | 在第一轮检索记忆。 |
| `hindsight.autoRetain` | `true` | 将已完成的轮次发送给服务器。 |

Hindsight 还保存心智模型，即由服务器持续维护的摘要，例如关于你的偏好的摘要。使用 `/memory mm` 管理这些模型：

| 命令 | 效果 |
| --- | --- |
| `/memory mm list` | 列出心智模型 |
| `/memory mm show <id>` | 显示一个心智模型 |
| `/memory mm refresh [id]` | 刷新一个心智模型，或刷新所有会自动刷新的心智模型 |
| `/memory mm history <id>` | 显示一个心智模型的变更情况 |
| `/memory mm seed` | 创建缺失的内置心智模型 |
| `/memory mm delete <id>` | 从服务器删除一个心智模型 |
| `/memory mm reload` | 将心智模型重新加载到当前会话 |

## 告诉 omp 要记住什么

使用 `mnemopi` 或 `hindsight` 时，直接用普通提示词即可：

```text
Remember that this repository uses pnpm and Node 22.
```

```text
Before changing authentication, recall why we rejected session cookies.
```

```text
What have you learned about how I review pull requests?
```

使用 `sharpshooter` 时，在提示词中陈述决定即可。无需明确要求，omp 就会将其记录下来：

```text
We will not add an ORM. Keep all queries in plain SQL under db/queries.
```

`local` 后端无法按要求保存某一条事实。它从已结束的会话中学习。

记忆是背景知识，不是指令。当记忆与当前提示词或正在处理的代码不一致时，omp 以提示词和代码为准。

## 查看 omp 记住了什么

| 命令 | 显示内容 |
| --- | --- |
| `/memory` 或 `/memory view` | omp 添加到当前会话的记忆 |
| `/memory stats` | 当前启用的后端的统计信息（如有） |
| `/memory diagnose` | 当前启用的后端的诊断信息（如有） |
| `/memory queue` | 待合并的笔记（仅限 `sharpshooter`） |

如果 `/memory` 返回 **记忆载荷为空（记忆后端已关闭、已禁用，或无可用记忆）。**，则表示后端已关闭，或它还没有此项目的记忆。

## 立即更新记忆

`/memory sync` 立即执行当前启用的后端的维护任务。`/memory enqueue` 执行相同的任务；`/memory rebuild` 是它的另一个名称。

| 后端 | 功能 |
| --- | --- |
| `sharpshooter` | 立即将等待中的记录合并到决策文件中。 |
| `mnemopi` | 保存当前会话并整理已存储的记忆。 |
| `hindsight` | 发送所有仍在等待的内容，包括当前会话。 |
| `local` | 将项目标记为需要生成新摘要。omp 下次启动时会生成摘要。 |

## 忘记记忆

要忘记一件事，提出请求即可。此功能适用于 `mnemopi`：

```text
Forget the memory that says releases happen on Fridays. That policy was retired.
```

如果描述可能匹配多条记忆，请先让 omp 显示候选项。

要忘记当前项目中活动后端持有的所有内容，请运行：

```text
/memory clear
```

> **警告：** `/memory clear` 会立即删除，不会请求确认。`/memory reset` 是相同的命令。

| 后端 | `/memory clear` 删除的内容 |
| --- | --- |
| `sharpshooter` | 项目的决策文件和等待中的记录 |
| `mnemopi` | 当前作用域内存储的记忆 |
| `local` | 项目的摘要和已保存的经验 |
| `hindsight` | 仅此会话的本地副本。服务器上的记忆仍会保留。请在 Hindsight 服务器上删除它们。 |

清除记忆永远不会删除会话历史记录。会话已回忆的记忆也会保留在该会话的记录中。

## 限制

- 记忆不能替代上下文文件。请将 omp 必须始终遵守的规则写入[上下文文件](/docs/context-files)。
- 记忆可能过时。已记住的决策在保存后可能已经发生变化。
- 子智能体使用主会话的记忆，不会建立自己的记忆。
- omp 在存储记忆前会过滤常见的机密信息模式，但不要让它记住机密信息。
- 其他程序通过 RPC 或 ACP 运行 omp 时，记忆默认处于关闭状态，除非该程序将其开启。

## 故障排除

| 问题 | 解决方法 |
| --- | --- |
| **记忆后端已关闭——没有内容可显示。** | 设置 `memory.backend`。 |
| **本地后端的记忆队列不可用。** | 只有 `sharpshooter` 有队列。消息中会指出你当前使用的后端。 |
| **此会话未启用 Hindsight 后端。** | `/memory mm` 需要 `memory.backend: hindsight`。 |
| Sharpshooter 不会记录简短回答 | 调低 `sharpshooter.minPromptLength`。 |
| 本地后端在工作了一天后仍未显示任何内容 | 只有会话闲置数小时后它才会读取会话，并在启动时生成摘要。稍后开始一个新会话。 |
| omp 一直使用过时信息 | 让它忘记或更正该记忆（`mnemopi`），或运行 `/memory clear`。 |

## 相关内容

- [上下文文件](/docs/context-files)：你自己编写的指令
- [上下文与压缩](/docs/context)：让一个长会话保持在其上下文窗口内
- [技能](/docs/skills)：可重复使用的操作手册，包括 omp 学会的内容
- [哪些内容会离开你的设备](/docs/privacy)：会话文本会发送到哪里
