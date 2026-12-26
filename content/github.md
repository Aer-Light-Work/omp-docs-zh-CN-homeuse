omp 通过 GitHub CLI (`gh`) 使用 GitHub，通过 GitLab CLI (`glab`) 使用 GitLab。它所看到的内容与你已登录的帐户完全一致，并且不会存储单独的令牌。

有两个层级：

- **引用**（例如 `pr://482` 和 `issue://731`）允许 omp 读取拉取请求或议题。只要 `gh` 已登录，这些引用就能使用。
- **`github` 和 `gitlab` 工具**提供搜索、创建和更新拉取请求、隔离的 PR 检出、推送以及 CI 监视功能。两者默认都处于关闭状态。

## 设置 GitHub

```sh
gh auth login
gh auth status
omp config set github.enabled true
```

你也可以在 `/settings` 中通过 **Tools → Available Tools → GitHub CLI** 将其启用。如果正在运行的会话没有加载该工具，请启动一个新会话。

然后提出你想要的结果：

```text
Review PR #482. Summarize the behavior change, point out risky code paths, and list missing tests.
Do not check it out or change anything.
```

在远程地址指向 GitHub 的检出目录中启动 omp，像 `#482` 这样的短编号就会指向该仓库。在其他位置，请使用 `owner/repo` 指定仓库。

## omp 在 GitHub 上能做什么

| 要求 omp 执行的操作 | 需要 `github` 工具 | 审批 |
|---|---|---|
| 读取议题或拉取请求及其讨论 | 否 | 读取 |
| 读取 PR 更改的文件、单个文件的差异或完整差异 | 否 | 读取 |
| 按状态、作者或标签列出议题或 PR | 否 | 读取 |
| 查看仓库概览 | 是 | 读取 |
| 读取任意仓库和分支中的文件或列出文件夹 | 是 | 读取 |
| 搜索议题、拉取请求、代码、提交和仓库 | 是 | 读取 |
| 监视 GitHub Actions 运行 | 是 | 读取 |
| 创建拉取请求 | 是 | 执行 |
| 更新拉取请求 | 是 | 执行 |
| 将 PR 检出到独立的工作树 | 是 | 执行 |
| 推送到已检出的 PR 分支 | 是 | 执行 |

“审批”是你的[审批模式](/docs/approvals)进行比较的级别：读取操作通常可以自由执行，而在更严格的模式下，执行级操作会先征求许可。

`github` 工具没有创建、编辑、评论或关闭议题，也没有合并拉取请求的操作。omp 仍然可以通过在 shell 中运行 `gh` 来执行这些操作，这遵循你的 shell 审批规则。

### 读取议题和拉取请求

```text
Read issue #731, trace the affected code in this checkout, and explain the most likely root cause.
```

在提示词中输入 `#482`，omp 会提供将其补全为拉取请求或议题的选项，因为 GitHub 将它们编在同一组编号中。输入 `pr #482` 或 `issue #482` 以选择其中一个。你也可以自己编写引用：

| 引用 | 含义 |
|---|---|
| `pr://482` | 当前仓库中的 PR 482，包含评论和评审 |
| `pr://acme/widgets/482` | 指定仓库中的同一内容 |
| `pr://482/diff` | 已更改文件列表 |
| `pr://482/diff/3` | 该列表中第三个文件的差异 |
| `pr://482/diff/all` | 完整差异 |
| `issue://731` | 议题 731 及其评论 |
| `issue://731?comments=0` | 不含讨论的议题 |
| `issue://?state=open&label=bug&limit=20` | 匹配议题列表 |
| `pr://acme/widgets?state=merged&author=octocat` | 指定仓库中的匹配 PR 列表 |

列表接受 `state`、`author`、`label` 和 `limit`。对于检出目录之外的 GitHub Enterprise 仓库，请将主机名放在最前面：`pr://ghe.example.com/acme/widgets/482`。

要对拉取请求进行完整的 Bug 评审，请使用 `/review #482`。参见[代码评审](/docs/review)。

### 搜索

```text
Search code across the acme organization for calls to legacyAuthenticate( and list the repositories and paths.
```

```text
Find open PRs in this repository that mention token rotation, created in the last two weeks.
```

搜索默认针对当前仓库。要搜索其他位置，请指定组织、用户或仓库。结果较短且数量有限，因此请缩小查询范围，而不要要求搜索所有内容。

### 在本地处理拉取请求

```text
Check out PR 482 in its own worktree, run the targeted tests, fix the failing redirect test, and show me the diff.
```

omp 绝不会将你当前的工作树切换到 PR。它会在名为 `pr-482` 的本地分支上创建一个独立的 git 工作树，并报告路径。再次检出同一个 PR 时会复用该工作树。一次请求中可以检出多个 PR。

批准修复后：

```text
Commit the change and push it back to PR 482's branch, then watch CI.
```

omp 只能推送通过这种方式检出的分支，因为检出信息会记录 PR 分支的位置，包括分叉仓库。若 PR 作者禁用了维护者编辑，或你的帐户没有权限，推送仍会失败。

### 创建和更新拉取请求

```text
Create a draft PR from the current branch into main. Fill the title and body from the commits,
add the bug label, and request review from octocat.
```

创建 PR 后，omp 可以更新它：

| 更改 | 请求示例 |
|---|---|
| 标题、描述或基分支 | “将 PR 482 的标题改为‘修复 SSO 后的登录重定向’，并将其目标分支改为 `release`。” |
| 评审者、受理人、标签 | “将 octocat 添加为 PR 482 的评审者，并添加 `security` 标签。” |
| 草稿状态 | “将 PR 482 标记为可供评审。” |
| 开启或关闭 | “关闭 PR 482。”或“重新打开 PR 482。” |

更新操作会添加评审者、受理人和标签；不会移除已有内容。空描述不会清除现有描述。

### 监视 CI

```text
Watch GitHub Actions for the current commit. If a job fails, summarize the failure.
```

omp 会跟踪该提交的每次工作流运行，在作业运行期间更新卡片，并在作业失败时提前停止。结果会显示每个失败作业日志的末尾；完整日志会与会话一起保存，以便 omp 进一步读取。你也可以粘贴运行 URL 来监视单次运行。

要让 omp 修复失败并持续推送，直到 CI 通过，请使用 `/green`。参见[代码评审](/docs/review)。

## 设置 GitLab

GitLab 支持是一个独立的选择启用工具，功能结构相同。

```sh
glab auth login
omp config set gitlab.enabled true
```

或者在 `/settings` 中启用 **Tools → Available Tools → GitLab CLI**。

| 区域 | omp 能做什么 |
|---|---|
| 项目和文件 | 查看项目、读取文件、列出文件夹、读取议题 |
| 合并请求 | 创建、更新、检出到独立的工作树、推送回去 |
| 讨论 | 列出讨论、回复、评论差异行、添加一般备注、解决讨论 |
| 搜索 | 在项目、群组或所有位置搜索合并请求、议题、代码、提交和项目 |
| CI | 列出并查看流水线、监视流水线、读取作业日志、重试作业、检查 CI 配置 |

读取操作属于读取级别。创建、更新、检出、推送、评论、解决、重试作业和检查操作属于执行级别。

合并请求也有引用：

| 引用 | 含义 |
|---|---|
| `mr://` | 当前项目中开启的合并请求 |
| `mr://7` | 合并请求 7：概览、审批、头部流水线、讨论 |
| `mr://7?unresolved=1` | 仅未解决的讨论 |
| `mr://7/diff` | 已更改文件；`mr://7/diff/2` 表示单个文件，`mr://7/diff/all` 表示全部文件 |
| `mr://gitlab.example.com/group/project/7` | 其他项目或主机中的合并请求 |

支持嵌套群组：将项目写作 `group/subgroup/project`。

> **注意：**当环境中设置了 GitLab 令牌（`GITLAB_TOKEN`、`GITLAB_ACCESS_TOKEN` 或 `OAUTH_TOKEN`）时，omp 只会联系 gitlab.com、`GITLAB_HOST` 指定的主机、`glab` 配置中的主机，以及当前检出目录对应的 GitLab 主机。这可以防止令牌被发送到意外的服务器。

## 权限和缓存数据

- **你的账户决定了权限上限。** omp 无法绕过组织 SSO、仓库权限、分支保护或 fork 限制。
- **检出彼此隔离。** PR 和 MR 会检出到独立的工作树，绝不会切换你当前所在的分支。
- **视图会缓存。** Issue、PR 和 MR 视图及差异会缓存在 `~/.omp/cache/github-cache.db` 中。缓存可能包含私密的 issue 正文、评论、评审和差异，因此请将其视为敏感信息。缓存视图会重复使用 5 分钟，任何内容的保留时间都不会超过 7 天。每次读取时都会根据最新修订版检查差异。

## 设置

| 设置 | 默认值 | 功能 |
|---|---|---|
| `github.enabled` | `false` | 启用 `github` 工具。 |
| `gitlab.enabled` | `false` | 启用 `gitlab` 工具。 |
| `github.cache.enabled` | `true` | 在磁盘上缓存 issue、PR 和 MR 视图及差异。 |
| `github.cache.softTtlSec` | `300` | 缓存视图在重新检查前重复使用的秒数。 |
| `github.cache.hardTtlSec` | `604800` | 缓存数据的最长保留时间，以秒为单位。 |
| `worktree.base` | `~/.omp/wt` | 创建 PR 和 MR 工作树的位置。`OMP_WORKTREE_DIR` 会覆盖此设置。 |
| `worktree.clone` | `true` | 将 PR 工作树启动为当前检出内容的写时复制克隆，以便保留 `node_modules` 和 `.env` 等被忽略的文件。 |

有关更改这些设置的位置，请参阅[设置](/docs/settings)。

## 故障排除

| 症状 | 解决方法 |
|---|---|
| omp 提示没有 GitHub 工具 | 检查 `gh --version` 是否可用，并确认 `omp config get github.enabled` 输出 `true`。启用后启动新会话。`gh` 未在 `PATH` 上启用时，该工具会被隐藏。 |
| **GitHub CLI 未通过身份验证。运行 `gh auth login`。** | 运行 `gh auth login`。对于组织仓库，请确保已为你的令牌授权 SSO。 |
| **GitLab CLI 未通过身份验证。运行 `glab auth login`。** | 针对正确的主机运行 `glab auth login`。 |
| **无法获取 GitHub 仓库上下文。** | 在 GitHub 检出目录中启动 omp，或将仓库指定为 `owner/repo`。 |
| PR 或 issue 看起来不是最新的 | 视图最多会缓存 5 分钟。稍后再试，降低 `github.cache.softTtlSec`，或关闭 `github.cache.enabled`。 |
| 因为 `pr-482` 已存在，检出失败 | 同名本地分支指向不同的提交。在允许 omp 重置该分支之前，先询问它两者有何不同。 |
| **分支 … 没有 PR 推送元数据；请先通过 op: pr_checkout 检出它** | omp 只能推送由它自己检出的 PR 分支。请先让它检出该 PR。 |
| 推送被拒绝 | PR 作者禁用了维护者编辑，或存在分支保护。请在 GitHub 上解决。 |
| 没有显示 CI 运行 | 请先推送提交。如果知道运行记录，请粘贴其 URL。 |

## 相关内容

- [代码评审](/docs/review)：拉取请求和合并请求的 `/review`，以及 CI 的 `/green`
- [提交与 git](/docs/commit)：提交、git 视图和工作树
- [工具审批](/docs/approvals)：各模式下读取级和执行级的含义
- [哪些内容会离开你的计算机](/docs/privacy)：仓库数据会被发送到哪里
