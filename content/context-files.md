上下文文件是一个包含常驻指令的 Markdown 文件。omp 会在会话开始时找到它，并在每次请求时将其发送给模型，因此你不必在每个提示词中重复构建命令或约定。

将几乎适用于每项任务的内容写进上下文文件。对于只在某些时候才有用的流程，请改写成[技能](/docs/skills)：只有任务需要时，模型才会加载技能。

## 编写你的第一个上下文文件

将 `AGENTS.md` 放在仓库根目录中：

```md
# Project instructions

## Build and test
- Install dependencies with `bun install`.
- Run tests with `bun test`. Run one file with `bun test path/to/file.test.ts`.

## Conventions
- Never edit files under `src/generated/`.
- Public API changes need a changelog entry.
```

在仓库内任意位置启动 omp。该文件已经在上下文中；你不需要让 omp 读取它。

要生成初稿，请运行 `/init`。omp 会探索代码库，并为你编写一个 `AGENTS.md`，供你编辑。

保持文件简短且具体。每条内容都会随每次请求发送，含糊的建议会挤占重要规则的空间。

## omp 会在哪里查找

omp 会读取以下名称的纯 Markdown 文件。不需要 frontmatter 或配置。

| 文件 | 范围 | omp 如何查找 |
|---|---|---|
| `AGENTS.md` | 项目 | 在你启动 omp 的目录及其每一层父目录中查找，直到仓库根目录。 |
| `CLAUDE.md` | 项目 | 与 `AGENTS.md` 相同。 |
| `.omp/AGENTS.md` | 项目 | 在最近的、其中包含文件的 `.omp` 目录中查找，并逐级向上直到仓库根目录。 |
| `.claude/CLAUDE.md` | 项目 | 仅在你启动 omp 的目录中查找。 |
| `.agents/AGENTS.md` 或 `.agent/AGENTS.md` | 项目 | 在直到仓库根目录的每个目录中查找。 |
| `~/.omp/agent/AGENTS.md` | 用户 | 适用于每个项目。 |
| `~/.agents/AGENTS.md` 或 `~/.agent/AGENTS.md` | 用户 | 如果上面的文件不存在，则适用于每个项目。 |

当仓库位于你的主目录中时，针对 `AGENTS.md` 和 `CLAUDE.md` 的查找会继续越过仓库根目录，逐级遍历每个上层文件夹，并在到达你的主目录前停止。因此，像 `~/work/AGENTS.md` 这样的文件会适用于 `~/work` 下的每个仓库。

omp 不会读取其他智能体主目录中的上下文文件，例如 `~/.claude/CLAUDE.md` 或 `~/.codex/AGENTS.md`。它也不会读取 Cursor、Windsurf、Cline、Gemini CLI、GitHub Copilot 或 VS Code 的指令文件。请将这些指引移到 `AGENTS.md` 或 `~/.omp/agent/AGENTS.md` 中。

使用命名配置文件时，用户文件位于 `~/.omp/profiles/<name>/agent/`，而不是 `~/.omp/agent/`。

## 哪个文件优先

omp 在每个目录中保留一个用户文件和一个项目文件。

当一个目录中有多个候选文件时，会加载此列表中第一个匹配的文件，并跳过其他文件：

1. `.omp/AGENTS.md`
2. `.claude/CLAUDE.md`
3. `.agents/AGENTS.md` 或 `.agent/AGENTS.md`
4. `AGENTS.md`
5. `CLAUDE.md`

不同目录中的文件不会相互竞争。它们都会加载，顺序从最通用到最局部：先是用户文件，然后是最外层项目文件，再到每个更近的项目文件。离你启动 omp 的位置最近的文件最后加载，因此它的权重最高。

```text
~/.omp/agent/AGENTS.md              user
~/work/repo/AGENTS.md               repository root
~/work/repo/packages/api/AGENTS.md  package
```

在 `packages/api` 中启动 omp 时，会按此顺序加载全部三个文件。将共享规则放在根目录文件中，将特定于软件包的命令放在软件包文件中。不要将根目录文件复制到每个软件包中。

## 导入另一个文件

写入 `@`，后面跟上路径，即可在当前位置插入该文件的内容：

```md
# Project instructions

Follow the testing guide: @docs/agent/testing.md
Release steps are in @../RELEASE.md
```

- 相对路径以包含导入语句的文件所在位置为基准解析。
- `~/` 路径和绝对路径均可使用。
- `@` 必须位于行首或前面有空格，因此电子邮件地址和 `git@github.com` 不会被处理。
- 行内代码或围栏代码块中的导入不会展开。
- 导入的文件可以继续导入其他文件，最多五层。
- 如果无法读取目标文件，`@path` 文本会保持原样。

## 加载其他名称的文件

omp 只会查找 `AGENTS.md` 和 `CLAUDE.md`。若还要加载其他名称的文件，例如你不纳入 git 管理的个人 `AGENTS.local.md`，请将其添加到 `contextFiles.extra` 中：

```yaml
# ~/.omp/agent/config.yml
contextFiles:
  extra:
    - AGENTS.local.md
```

omp 会在与 `AGENTS.md` 相同的位置以及 `~/.omp/agent/` 中查找每个名称。额外文件会与 `AGENTS.md` 一同加载，而不是取而代之。条目必须是文件名，而非路径。

在 git 工作树中，omp 还会在主检出目录的根目录中检查每个额外名称。这样，主检出目录中被 git 忽略的 `AGENTS.local.md` 就能应用于其工作树。

## 让规则在整个会话中持续生效

上下文文件提供背景信息。在较长的会话中，模型可能会偏离这些内容。对于绝不能忽略的少数规则，请使用 `RULES.md`：

```md
Never commit or push unless the user asks.
Do not edit generated files.
```

| 文件 | 范围 |
|---|---|
| `~/.omp/agent/RULES.md` | 每个项目 |
| `.omp/RULES.md` | 项目，从最近的、其中包含文件的 `.omp` 目录中读取 |

两个文件同时存在时都会加载。将 `RULES.md` 控制在几行以内，并将其他所有内容放入 `AGENTS.md`。

> **注意：** 子智能体不会收到 `AGENTS.md`。但它们会收到 `RULES.md` 和 `CLAUDE.md`。任何子智能体必须遵守的内容都应放入 `RULES.md`。

若要在模型犯下某个具体错误的当下进行捕获，请改用[流规则](/docs/ttsr)。

## 更改系统提示词

上下文文件会添加项目指令。这些文件会更改 omp 自身的指令。每个文件都可以放在项目中的 `.omp/` 或 `~/.omp/agent/` 中。

| 文件 | 作用 |
|---|---|
| `APPEND_SYSTEM.md` | 将你的文本添加在 omp 内置指令之后。大多数情况下请使用此文件。 |
| `SYSTEM.md` | 用你的文本替换 omp 的内置指令。omp 仍会添加上下文文件、技能和规则，但其自身关于工具和工作流的指导会被移除。 |
| `SYSTEM_TEMPLATE.md` | 用一个可插入工具列表等实时数据的模板替换内置指令。适用于高级用法。 |

项目文件优先于用户文件。单次运行时，`--append-system-prompt` 和 `--system-prompt` 可接收文本或文件路径，并覆盖这些文件。编辑其中任何文件后，运行 `/reload` 以应用更改。

## 关闭上下文文件

| 你的需求 | 操作 |
|---|---|
| 单次运行时跳过所有上下文文件 | `omp --no-context-files` |
| 单次运行时跳过 `RULES.md` 和所有其他规则 | `omp --no-rules` |
| 忽略一个文件名，但保留其余文件 | 将 `context-file:project:CLAUDE.md` 或 `context-file:user:AGENTS.md` 添加到 `disabledExtensions` 设置中 |
| 交互式切换文件 | 运行 `/extensions` 并关闭该文件 |

已禁用的文件不会占据其优先位置。如果 `.claude/CLAUDE.md` 已禁用，而 `AGENTS.md` 位于同一目录中，则会改为加载 `AGENTS.md`。

## 检查已加载的内容

运行 `/extensions`。仪表板会列出 omp 找到的每个上下文文件、文件来源，以及它当前处于启用、禁用还是被更高优先级文件遮蔽的状态。

运行 `/context`，查看每个文件占用的上下文窗口空间。

omp 会在会话开始时读取上下文文件。编辑文件后，运行 `/reload`，将更改加载到当前对话中。你无需重新启动。

## 故障排除

| 症状 | 修复方法 |
|---|---|
| 文件未加载。 | 检查名称及大小写。除非你在 `contextFiles.extra` 中列出更多名称，否则只会读取上表中的名称。 |
| `.claude/CLAUDE.md` 在仓库根目录中会加载，但在子目录中不会加载。 | 该文件只会从你启动 omp 的目录读取。使用根目录中的 `CLAUDE.md` 或 `AGENTS.md`，它们可从任何子目录中找到。 |
| `AGENTS.md` 被忽略，`/extensions` 将其显示为被遮蔽。 | 同一目录中的另一个文件优先级更高。移除其中一个，或将它们合并。 |
| 仓库根目录中的 `.omp/AGENTS.md` 在某个软件包中被忽略。 | 该软件包有自己的 `.omp` 目录，而 omp 只使用最近的一个。在那里添加 `.omp/AGENTS.md`，或使用普通的 `AGENTS.md` 文件，它们会在每一层加载。 |
| 来自 `~/.claude/CLAUDE.md` 的指令不再生效。 | omp 不会读取其他智能体的主目录。将文本复制到 `~/.omp/agent/AGENTS.md` 中。 |
| 导入内容仍显示为 `@path`。 | 从导入文件所在位置解析路径，并确保该标记不在代码行内或代码块中。 |
| 子智能体忽略了项目规则。 | 子智能体不会获得 `AGENTS.md`。将规则移至 `RULES.md`。 |
| 编辑没有生效。 | 运行 `/reload`。 |

## 相关内容

- [技能](/docs/skills)：仅在任务需要时加载的指令
- [流规则](/docs/ttsr)：在特定错误发生时进行纠正
- [从其他智能体迁移](/docs/coming-from)：从 Claude Code、Codex 或 OpenCode 迁移指令
- [设置](/docs/settings)：设置 `contextFiles.extra` 和 `disabledExtensions` 的位置
