使用 omp 获得良好结果，关键不在于巧妙措辞，而在于给出明确约束、实际验证步骤和干净的上下文。这些习惯能为小修复和涉及多个文件的重构都节省轮次。

## 将提示词分成四个部分

包含**目标**、**上下文**、**约束**和**完成标准**的提示词，通常一次就能完成，而不必来回四轮。

较弱的提示词：

```text
Fix the retry bug in the HTTP client.
```

较强的提示词：

```text
Fix the retry bug where 429 responses ignore the Retry-After header.
Context: client code is in src/http/client.ts and tests are in test/http/client.test.ts.
Constraints: keep the public fetchWithRetry signature unchanged and do not add dependencies.
Done when: a new test covers both delta-seconds and HTTP-date Retry-After headers and `bun test test/http/client.test.ts` passes.
```

你不必粘贴文件内容——只要指出 omp 应该查看的区域，并说明哪些内容不能改动，就足够了。

## 大型改动前先规划

只要任务涉及多个文件、修改架构或 API，或存在多种可行设计，就使用[计划模式](/docs/plan)（`/plan` 或 `Alt+Shift+P`）。

在计划模式下，omp 会检查代码仓库而不编辑文件，并编写一份具体计划供你审阅。在一份 20 行的计划中发现错误假设只需几秒；而撤销跨十个文件的编辑则要花上几分钟。你批准计划后，omp 会逐步实施。

对于适合使用更强规划器和更快实现器的任务，启用[预先规划](/docs/prewalk)，自动将你的 `plan` 模型与日常使用的编程模型配对。

## 在上下文文件中保留常驻指令

不要在每个提示词中重复相同的构建命令、风格规则或架构特性。运行 `/init` 来起草入门版 `AGENTS.md`，或创建 `.omp/AGENTS.md` 记录项目背景，并创建 `.omp/RULES.md` 存放每一轮都必须遵守的简短规则（包括子智能体）。

让上下文文件保持简洁。`AGENTS.md` 中的每一行都会在每一轮发送：

| 将内容放在…… | 适用情况…… |
|---|---|
| [上下文文件](/docs/context-files)（`AGENTS.md`、`RULES.md`） | 规则适用于代码仓库中几乎所有任务 |
| [技能](/docs/skills) | 工作流程较为详细，且只偶尔需要（迁移、发布检查清单） |
| [流规则](/docs/ttsr) | 模型反复犯某个具体错误，应仅在出现该错误时纠正 |
| [提示词模板](/docs/prompt-templates) | 你会反复运行相同的参数化提示词 |

## 验证每项改动

不要只停留在“看起来没问题”。让 omp 运行快速的本地检查——针对性的单元测试、类型检查或特定 lint 目标——而不是每次编辑都运行整个测试套件。

结束一项改动前：

- 打开 `/git` 来阅读拆分后的差异并暂存各个块，或运行 `/review` 来自动审查本地差异或拉取请求。
- 如果你在自己的改动或其他工具的改动旁操作，请运行 `/commit`：它只会暂存并提交 omp 及其子智能体所做的改动。
- 如果检查失败，让 omp 阅读失败输出并修复根本原因，而不是绕过表面症状。

参见[代码审查](/docs/review)和[提交与 git](/docs/commit)。

## 仅在工作确实可拆分时委派

让主会话专注于一条工作线，并把旁支任务交出去：

- **快速提问且不扰乱上下文：**使用 `/btw`（或以 `?` 开头发送消息），获取不会进入主记录的答复；也可以使用 `/tan` 进行简短的探索性旁支讨论。
- **并行处理相互独立的工作：**让 omp 将独立的调查或编辑任务分派给多个[子智能体](/docs/subagents)（例如并行审查三个软件包）。按 `Alt+A` 打开智能体中心，查看进度或引导工作者。
- **客观、无人值守的迭代：**当你有自动化的通过/失败命令（例如测试套件或基准测试）时，使用[目标与循环](/docs/goal)（`/goal` 或 `/loop --until <command>`）。
- **持续的第二意见审查：**在敏感的重构中启用[顾问](/docs/advisor)，让第二个模型在你工作时指出遗漏。

## 根据任务选择模型

不必每一轮都使用最慢、最昂贵的模型：

- 使用 `/switch`（`Alt+P`）为当前会话切换模型，而不更改全局默认设置（`/model` 或 `Alt+M`）。
- 按 `Shift+Tab` 或运行 `/effort`，在困难的调试任务中提高推理强度，在机械性编辑中降低推理强度。
- 切换 `/fast` 或 `/ultrafast` 进行快速迭代；想要更深入的推理角色时，使用 `/slow`。
- 使用 `/modelpreset` 保存角色和思考级别的组合，以便通过一条命令切换配置。
- 想要针对单轮提升效果时，可直接在提示词中使用单词形式的**魔法关键词**——例如 `ultrathink` 表示最高推理强度，`chillax` 表示最低投入，或 `orchestrate` 表示多智能体派发。完整列表及切换方法参见[提示词模板与关键词](/docs/prompt-templates)。

参见[模型与角色](/docs/roles)和[速度、用量与成本](/docs/usage)。

## 保持会话精简

冗长、漫无目的的记录会削弱模型的专注力，并增加每轮成本。

- **每个会话处理一项任务：**切换到无关任务时，使用 `/new` 重新开始（或使用 `/clear` 在保留会话的同时清除上下文）。
- **尽早压缩或交接：**上下文窗口填满之前会自动压缩（在百万令牌模型上上限为 690,000 个令牌），但在完成一个里程碑后立即运行 `/compact` 或 `/handoff`，能比等到达到上限时获得更清晰的摘要。
- **回退走不通的分支，不要争辩：**如果某条分支走错了，打开 `/tree`，跳回最后一个正确轮次，再用更清晰的约束重试。失败的尝试会从当前上下文中移除，但仍保存在历史记录中。

## 相关内容

- [计划模式](/docs/plan)：在修改任何代码之前审阅并完善实施计划。
- [提示词模板与关键词](/docs/prompt-templates)：可复用的斜杠命令和魔法关键词（`ultrathink`、`chillax`、`orchestrate`、`workflowz`、`jevify`）。
- [上下文与压缩](/docs/context)：管理上下文大小、压缩方式和干净的交接。
- [会话树](/docs/session-tree)：回退错误并分叉尝试其他方案，同时保留历史记录。
