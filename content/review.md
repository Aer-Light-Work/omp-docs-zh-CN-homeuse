omp 有四个审查命令，各有不同用途：

| 你的需求 | 使用 |
|---|---|
| 让 omp 在差异、拉取请求或合并请求中查找缺陷 | `/review` |
| 为差异、文件或回复写下自己的批注，并交给 omp | `/annotate` |
| 在批准 omp 的计划前对其发表评论 | `/plan-review` |
| 让 omp 持续修复并推送，直到 CI 通过 | `/green` |

`/review` 比直接说“审查一下这个”更严格。它锁定一份确切的差异，滤除生成内容带来的噪声，只报告能够证实是由该差异引入的缺陷，并将每个缺陷关联到发生变更的行。代码风格、文档小问题和原有缺陷不在审查范围内。如果你想要设计建议，请使用普通提示词。

## 审查你的变更

```text
/review
```

omp 会打开 **Review Mode** 菜单：

| 选项 | 审查内容 |
|---|---|
| **Review PR owner/repo#N from conversation** | 此对话中最近提到的拉取请求或合并请求。最多列出三个。 |
| **1. Review against a base branch (PR Style)** | 当前分支相对于你所选基准分支引入的所有变更。请在创建 PR 前使用此选项。 |
| **2. Review uncommitted changes** | 一并审查已暂存和未暂存的变更。在 Jujutsu 仓库中，审查工作副本的差异。 |
| **3. Review a specific commit** | 从最近的 20 个提交中选取一个提交。 |
| **4. Review a specific PR/MR** | 从可搜索的列表中选取一个尚未关闭的拉取请求或合并请求。 |
| **5. Custom review instructions** | 使用你自己的审查指示；如果有未提交的差异，就将这些指示应用于该差异。 |

审查不会编辑文件。完成后会给出发现的问题列表和审查结论。

## 跳过菜单

为 `/review` 指定目标，它就会立即开始审查。目标后面的文字均作为审查重点。

| 命令 | 审查内容 |
|---|---|
| `/review https://github.com/acme/widgets/pull/418` | 该 GitHub 拉取请求 |
| `/review acme/widgets#418` | 同一个拉取请求，使用简写形式 |
| `/review #418` | 当前检出内容所属 GitHub 仓库中的第 418 号拉取请求 |
| `/review !7` | 当前检出内容所属 GitLab 项目中的第 7 号合并请求 |
| `/review ../api #12` | `../api` 中的仓库的第 12 号拉取请求 |
| `/review pr://acme/widgets/418` | 通过 `pr://` 引用指定的拉取请求 |
| `/review #418 focus on authorization checks` | 第 418 号拉取请求，并指定审查重点 |
| `/review focus on cancellation and cleanup` | 打开菜单，然后将审查重点应用于你选择的目标 |

GitLab 合并请求 URL 和 `mr://` 引用的用法相同。拉取请求需要 GitHub CLI（`gh`），合并请求需要 GitLab CLI（`glab`），两者都必须登录有权读取仓库的账户。参见 [GitHub 和 GitLab](/docs/github)。

拉取请求或合并请求的审查以 omp 获取的差异为准。审查不会混入本地检出的文件，因为本地检出的内容可能处于另一个修订版本。omp 在复用缓存的差异之前会检查是否有更新的修订版本。

清晰的审查重点会指出可能发生故障的边界：

```text
/review focus on backward compatibility of the saved session format
/review #418 focus on partial writes, retries, and idempotency
```

## 审查范围

审查开始前，omp 会滤除只会增加噪声的文件，并告诉你跳过了哪些文件：

- 锁文件，例如 `package-lock.json`、`Cargo.lock` 和 `poetry.lock`
- 经压缩的文件、生成的文件、快照和源映射
- 顶层的 `dist/`、`build/` 和 `out/` 目录，以及 `node_modules`

如果没有剩余文件，审查会停止并显示 **No reviewable files (all changes filtered out)**，而不是报告未发现问题。

omp 会将差异交给一个或多个 `reviewer` 子智能体。小型变更由一个审查者处理；大型变更则拆分给多个审查者并行处理，相关文件及其测试会分在同一组。审查者可以读取代码并运行只读的版本控制命令，但不能编辑文件或启动构建。

## 查看审查结果

每个发现的问题都包含：

- **优先级**，从 `P0` 到 `P3`
- **置信度**，从 `0.0` 到 `1.0`：缺陷确实存在的可能性
- 标题、说明触发条件和影响的解释，以及文件和其中一小段行号范围

| 优先级 | 含义 |
|---|---|
| `P0` | 阻止发布，例如数据损坏或身份验证被绕过 |
| `P1` | 影响较大。请在下一个周期修复。 |
| `P2` | 影响中等，例如某个边界情况处理不当。后续应予修复。 |
| `P3` | 仅供参考。可酌情处理。 |

置信度不等于严重程度。置信度为 `0.55` 的 `P0` 指出的是一个严重问题，但证据薄弱。置信度为 `0.98` 的 `P2` 指出的是一个影响范围有限、但几乎确定存在的问题。

审查结论是 **correct** 或 **incorrect**，并附有简短说明和单独的置信度。**Correct** 表示按这些规则没有发现缺陷或阻塞问题，并不代表代码风格、文档或性能达标。

## 处理发现的问题

`/review` 从不应用修复。请逐项决定如何处理，然后明确提出你的要求：

```text
The P1 finding in src/auth/refresh.ts is valid. Fix the race without changing the public
token API, run the auth tests, and show me the result.
```

```text
The P2 finding assumes retries can overlap, but this worker is single-flight.
Confirm that from the code and leave it unchanged.
```

完成大规模修复后，再运行一次 `/review`。

## 使用 `/annotate` 添加你自己的批注

`/annotate` 会以全屏视图打开内容，让你逐行添加批注。完成后，批注会整理成一条供 omp 使用的结构化消息。当你已经有了明确的看法，并希望准确表达时，可以使用它。

| 命令 | 批注对象 |
|---|---|
| `/annotate` | 打开 **Select content to annotate** 菜单 |
| `/annotate code-review` | 差异：支持与 `/review` 相同的目标和参数 |
| `/annotate last` | omp 的最新回复 |
| `/annotate session` | 你从当前会话中选取的一条消息或一个代码块 |
| `/annotate src/auth.ts` | 文件 |
| `/annotate "some text"` | 引号内的原样文本 |

在视图中：

| 按键 | 操作 |
|---|---|
| `Up` / `Down` | 在行或文件之间移动 |
| `a` | 为当前行添加批注 |
| `Shift+A` | 为整个文件或整段文本添加批注 |
| `e` | 编辑批注 |
| `u` | 撤销 |
| `Tab` | 在各窗格与操作区之间切换 |

完成后，选择一项操作：

- **Continue with LLM review**（仅适用于差异）会对同一份差异启动 `/review`，并以你的批注作为审查指引。
- **Paste annotations into prompt** 会将批注粘贴到提示词中，以便你在发送前编辑。
- **Discard notes and close** 会在再次确认后丢弃所有批注。

对文本来源的批注始终会粘贴到提示词中，不会代你发送。未完成的批注会随会话保存：运行 `/annotate` 并选择 **Saved draft** 即可继续。

## 使用 `/plan-review` 对计划发表评论

在[计划模式](/docs/plan)下，omp 会先在审查视图中展示计划，再进行代码变更。`/plan-review` 会重新打开最新计划的审查视图，例如在你关闭视图去核对某些内容之后。按 `a` 为某一节或某一行添加批注。计划中有批注时，**Refine plan** 会将批注发回给 omp，让它再修订一轮。**Save** 会将计划写入文件，并保持审查视图打开。

`/plan-review` 仅在计划模式处于启用状态时有效。

## 使用 `/green` 让 CI 通过

```text
/green
```

`/green` 会指示 omp 持续执行，直到当前分支的 CI 通过。omp 会监视当前提交的工作流运行，读取任何失败作业的日志，做出最小且正确的修复，推送并监视新提交。它会重复此过程，直到最新提交通过。

启用 GitHub 工具时，它会使用该工具的 Actions 监视功能；否则使用 `gh` CLI。

> **警告：** `/green` 会在循环过程中将提交推送到你的远程仓库；每次推送是否会先询问，取决于你的[审批模式](/docs/approvals)。如果当前提交带有标签，omp 会将该标签移到每个新提交上，并一并推送分支和标签。请在允许这样操作的分支上运行它。

## 不使用交互式 UI 进行审查

在[无头运行](/docs/headless)中没有菜单。指定目标，或者让 omp 以你的文字为重点来审查近期更改：

```sh
omp -p "/review https://github.com/acme/widgets/pull/418 focus on API compatibility"
omp -p "/review focus on authentication regressions"
```

在此处，`/annotate code-review` 的行为与 `/review` 相同。其他 `/annotate` 来源需要使用交互式 UI。

## 故障排除

| 消息 | 修复方法 |
|---|---|
| **未找到未提交的更改** | 工作树是干净的。对于已提交的工作，请选择基分支模式或提交模式。 |
| **未找到差异内容** | 更改存在，但不会产生差异，通常是因为它们仅包含未跟踪文件。暂存这些文件，然后再次运行 `/review`。 |
| **`base` 与 `branch` 之间没有更改** | 你选择了当前分支，或选择了一个已包含你所做更改的基分支。请选择另一个基分支。 |
| **`base` 与 `branch` 之间没有共同历史** | 这两个分支互不相关。请选择你实际从其分叉的分支。 |
| **未找到 Git 分支**、**未找到提交** | 在你要审查的仓库中运行 omp。 |
| **没有可审查的文件（所有更改都已过滤掉）** | 每个已更改文件都是无关内容。这不代表审查结果干净；如果这些文件是否重要，请在普通提示词中询问。 |
| **… 中没有仓库；使用 /review `<dir>` 或 /review owner/repo#N** | omp 不在检出目录中。请指定文件夹或完整引用。 |
| **无法解析 … 中的 #N** | `gh` 或 `glab` 无法确定仓库。请使用完整的 `owner/repo#N` 格式或 URL。 |
| **获取 … 的 PR 差异失败**、**获取 … 的 MR 差异失败** | 检查 `gh auth status` 或 `glab auth status`，并确认你的账户可以读取该仓库。 |
| 你提到的拉取请求未出现在菜单中 | 这里只列出最近的三个。请将其作为参数传入。 |

## 相关内容

- [GitHub 和 GitLab](/docs/github)：设置 `gh` 和 `glab`，检出 PR，监视 CI
- [提交与 git](/docs/commit)：提交已审查的工作，并使用 `/git` 浏览差异
- [计划模式](/docs/plan)：了解计划审查适用的场景
- [安全扫描](/docs/security)：针对漏洞的专项审查
