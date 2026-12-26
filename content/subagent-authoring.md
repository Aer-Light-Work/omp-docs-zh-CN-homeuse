子智能体定义是一个 Markdown 文件：包含智能体名称及其工具和模型设置的 frontmatter，以及作为系统提示词的正文。如果你总是委派同一类工作，例如审查 API 更改或检查迁移，就编写一个定义。

定义会为工作指定名称、固定指令和固定工具集。若要让主会话自行遵循指令，请改为编写一个 [技能](/docs/skills)。有关委派机制以及如何监控正在运行的智能体，请参阅[子智能体](/docs/subagents)。

## 创建你的第一个智能体

将以下内容保存为项目中的 `.omp/agents/api-reviewer.md`：

```md
---
name: api-reviewer
description: Review API changes for compatibility, missing tests, and contract drift.
tools: read, grep, glob
---

Review the assigned API change.

Check exported types, HTTP behavior, tests, and documented contracts.
Report only concrete findings with file and line references. Do not edit files.
```

然后按名称调用它：

> 使用 api-reviewer 子智能体审查当前分支。

omp 会在每次委派前重新读取智能体文件。添加或编辑智能体后无需重启。

若要确认 omp 找到了该文件，请运行 `/agents`。在其中按 `Ctrl+R` 重新加载列表，按 `Space` 启用或停用所选智能体。

## 选择存放位置

| 范围 | 位置 | 用途 |
|---|---|---|
| 项目 | `.omp/agents/<name>.md` | 属于该代码库并随代码库一起流转的智能体。 |
| 用户 | `~/.omp/agent/agents/<name>.md` | 你自己的智能体，可用于每个项目。 |
| 插件 | 插件内的 `agents/<name>.md` | 你分发的智能体。请参阅[编写扩展](/docs/extension-authoring#package-an-extension-as-a-plugin)。 |

使用命名配置文件时，用户文件夹为 `~/.omp/profiles/<name>/agent/agents/`。对于项目文件夹，omp 会使用当前目录及其上级目录中最近的 `.omp/agents` 目录。

当两个定义同名时，按以下顺序优先使用第一个：

1. 项目
2. 用户
3. 扩展包，然后是市场插件
4. omp 随附的智能体

名称区分大小写。项目或用户智能体若与捆绑智能体同名，就会替换该智能体。

omp 不读取 `.claude/agents` 或 `.codex/agents`。它们的文件格式不同。

## Frontmatter 字段

只有 `name` 和 `description` 是必填项。键名可以使用 kebab-case 或 camelCase。

| 字段 | 默认值 | 作用 |
|---|---|---|
| `name` | 必填 | 你和模型用来选择智能体的名称。`main` 和 `sub` 为保留名称。 |
| `description` | 必填 | 何时使用该智能体。主模型会读取此项，以决定是否委派。 |
| `tools` | omp 的默认工具 | 该智能体可使用的内置工具，可写成逗号分隔的字符串或列表。 |
| `model` | 父会话的模型 | 一个模型，或按顺序尝试的多个模型。像 `"@smol"` 这样的值指向一个[模型角色](/docs/roles)。 |
| `thinking-level` | 模型自身的设置 | `off`、`auto`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max` 或 `persistent`，但受模型和任务工作量上限约束。 |
| `spawns` | 无 | 该智能体可以委派给的智能体：名称，或表示任意智能体的 `*`。 |
| `autoload-skills` | 无 | 在第一个提示词之前加载的[技能](/docs/skills)名称。未知名称会被忽略。 |
| `blocking` | `false` | `true` 会让父级等待该智能体，即使委派在后台运行也是如此。 |
| `output` | 无 | 结构化结果的架构。需要 `structured: true` 或 `task.structured` 设置。 |
| `structured` | `false` | `true` 会让智能体返回根据 `output` 检查过的结果。 |
| `read-summarize` | 继承 | `false` 会让 `read` 工具逐字返回文件，而不是返回结构化摘要。 |
| `prewalk` | 关闭 | `true` 会先使用智能体的模型，并在首次编辑时切换到更便宜的模型。字符串值用于指定目标模型。请参阅 [Prewalk](/docs/prewalk)。 |
| `advisor` | 关闭 | `true` 会将智能体与 `advisor` 角色中的模型配对。字符串值用于指定模型。请参阅 [Advisor](/docs/advisor)。 |

## 编写指令

Markdown 正文就是智能体的系统提示词。内容应聚焦于角色，把会变化的工作放进你的请求中。“审查 API 兼容性”适合写在文件中；“审查此分支上的分页更改”则适合写在提示词中。

请说明以下内容：

- 智能体负责什么，以及不得做什么。
- 要遵循的检查或步骤。
- 答复必须包含的内容，例如文件和行号引用。
- 是否允许编辑文件。

为决定何时委派的模型编写 `description`。“审查数据库迁移是否存在不安全的锁和缺失的回滚”很合适。“乐于助人的数据库专家”则不合适。

## 为其配置合适的工具

`tools` 是内置工具的允许列表。先从完成任务所需的最小集合开始：

| 智能体需要 | 为其提供 |
|---|---|
| 读取和搜索代码 | `read`、`grep`、`glob`、`find` |
| 按符号导航 | 添加 `lsp` 或 `ast_grep` |
| 修改文件 | 添加 `edit` 和 `write` |
| 运行命令 | 添加 `bash`。shell 也可以修改文件。 |
| 在线查找信息 | 添加 `web_search` |
| 继续委派 | 设置 `spawns` |

请注意：

- 不设置 `tools` 时，智能体会获得 omp 的默认工具。这适合通用工作智能体，不适合审查智能体。
- `tools: []` 不会为智能体提供任何内置工具。
- MCP 服务器和扩展中的工具会额外添加到此列表中。
- 无需列出智能体用于交回结构化结果的工具。omp 会自动添加该工具。

确切的工具名称请参阅[内置工具](/docs/tools)。

## 选择模型

将 `model` 指向一个角色，并在设置中映射该角色。更改模型时，无需修改智能体文件：

```md
---
name: api-reviewer
description: Review API changes for compatibility, missing tests, and contract drift.
tools: read, grep, glob
model: "@review"
thinking-level: high
---
```

```yaml
modelRoles:
  review: openai/gpt-5.4:high
```

`model` 也接受像 `openai/gpt-5-mini` 这样的具体模型，或模型列表。omp 会按顺序尝试各项，并使用第一个可用的模型。

无需编辑智能体文件即可覆盖其模型。在 `/agents` 中选择智能体并设置其模型、prewalk 或 advisor。这些选择会分别存储在 `task.agentModelOverrides`、`task.agentPrewalk` 和 `task.agentAdvisor` 中，并优先于 frontmatter。

## 允许智能体委派

只有当 `spawns` 列出其他智能体时，该智能体才能启动它们：

```md
---
name: release-lead
description: Coordinate a release check across reviewers.
spawns: api-reviewer, scout
---
```

`spawns: "*"` 表示允许任意智能体。委派的最大深度由一项设置控制：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `task.maxRecursionDepth` | `1` | 允许的子智能体代数。`1` 允许主会话委派，但不允许其子智能体继续委派。`0` 会关闭子智能体。`-1` 表示不设上限。 |
| `task.disabledAgents` | 无 | omp 拒绝启动的智能体名称。 |

在默认深度下，智能体的 `spawns` 不起作用。将 `task.maxRecursionDepth` 提高到 `2`，即可允许你的智能体委派。

## 返回结构化结果

如果脚本或其他智能体会处理其答复，请为智能体提供 `output` 架构：

```md
---
name: api-reviewer
description: Review API changes for compatibility, missing tests, and contract drift.
tools: read, grep, glob
structured: true
output:
  properties:
    verdict:
      enum: [compatible, breaking]
    summary:
      type: string
  optionalProperties:
    findings:
      elements:
        properties:
          file_path:
            type: string
          body:
            type: string
---
```

随后，智能体会返回一个由 omp 根据架构检查的对象，而不是自然语言消息。如果没有 `structured: true`，则只有在启用 `task.structured` 设置时，架构才会生效。

## 从捆绑智能体开始

omp 随附 `task`、`sonic`、`scout`、`reviewer` 和 `security-reviewer`。若要将它们的定义复制到磁盘，作为起点：

```sh
omp agents unpack            # into ~/.omp/agent/agents
omp agents unpack --project  # into .omp/agents
```

添加 `--force` 以覆盖已存在的文件。删除你不打算修改的副本。保留的每个副本都会替换同名的捆绑智能体，并且不再接收更新。

## 故障排除

| 症状 | 修复方法 |
|---|---|
| 在 `/agents` 中找不到智能体 | 按 `Ctrl+R`。检查文件是否以 `.md` 结尾、是否直接位于 `agents` 文件夹中，以及是否同时包含 `name` 和 `description`。包含损坏 frontmatter 的文件会被跳过。 |
| **未知智能体“name”。可用项：...** | 名称不完全匹配。名称区分大小写。 |
| 运行了错误的定义 | `/agents` 会显示胜出的文件。查看项目文件夹或用户文件夹中是否有相同的 `name`。 |
| omp 不会自行选择该智能体 | 按名称请求它，并让 `description` 说明它的独特之处。检查它是否已在 `/agents` 中启用。 |
| 模型无法解析 | 检查 `model` 中的模型或角色是否已设置并登录。列出多个模型以便回退。 |
| 智能体无法使用某个工具 | 将工具的确切名称添加到 `tools`。 |
| 智能体无法委派任务 | 设置 `spawns`，并将 `task.maxRecursionDepth` 调高到高于 `1`。 |
| 插件的智能体未显示 | 运行 `/reload keep`。 |

## 相关内容

- [子智能体](/docs/subagents)：委派工作并查看智能体运行情况。
- [模型与角色](/docs/roles)：定义 `model` 指向的角色。
- [技能](/docs/skills)：智能体可通过 `autoload-skills` 加载的指令。
- [内置工具](/docs/tools)：可填入 `tools` 的名称。
