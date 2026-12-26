omp 不会自行创建提交。想要提交时，请选择合适的工具：

| 你想要 | 使用 |
|---|---|
| 只提交 omp 自己所做的更改，不动你的其他编辑 | 会话中的 `/commit` |
| 为所有已暂存内容创建 Conventional Commit，按主题拆分，并添加变更日志条目 | shell 中的 `omp commit` |
| 查看差异、暂存区块、丢弃更改并手动提交 | 会话中的 `/git`，或 shell 中的 `omp git` |
| 将某个会话的工作与主检出隔离 | `/wt` |

## 使用 `/commit` 提交 omp 所做的更改

```text
/commit
```

`/commit` 会根据 omp 及其子智能体在本次会话中编写的行创建提交。工作树中的其他内容保持原样：你自己的编辑、另一个智能体的编辑，以及你已暂存的内容。这样一来，即使你和 omp 同时在同一个检出中工作，也能安全提交。

工作原理：

1. omp 会记录它编写的每一行，包括它运行的命令和脚本所更改的文件。
2. `/commit` 会根据该记录生成草稿。omp 编写的行会被选中。其他所有内容都会排除在外。
3. 需要判断的行会标记出来供审查，例如 omp 编辑了你尚未提交的行，或格式化程序之后重写了 omp 编写的行。omp 会在提交前处理这些情况。
4. omp 会按照你近期提交的风格编写提交消息并创建提交。你的提交钩子会像运行 `git commit` 时一样执行。

在命令后添加指示来引导它：

```text
/commit split the parser fix from the docs update
/commit only the changes under packages/api
```

`/commit` 不会推送。想要推送时，请让 omp 推送。

| 行为 | 详情 |
|---|---|
| 无关工作 | omp 会将其拆分为单独的提交。 |
| 你已暂存的文件 | 不会触碰。提交会独立于你的暂存区构建。 |
| 正在进行合并、变基、拣选提交或还原操作 | `/commit` 会拒绝执行，直到你完成或中止操作。 |
| 未解决的冲突 | `/commit` 会拒绝执行。 |

`/commit` 需要启用 `commit.enabled` 设置（默认开启）以及 eval 工具。缺少其中任何一项时，你会看到 **/commit needs the eval tool and the `commit.enabled` setting.**

## 使用 `omp commit` 提交已暂存的工作

`omp commit` 是一个 shell 命令。它会检查已暂存的更改，编写 Conventional Commit 消息，按依赖顺序将无关更改拆分为单独的提交，并在附近的变更日志中添加条目。它不知道哪些行是 omp 编写的；它会处理所有已暂存内容。

先预览：

```sh
git add src/widget.ts test/widget.test.ts
omp commit --dry-run
```

然后提交，并可选择推送：

```sh
omp commit
omp commit --push
```

| 选项 | 默认值 | 功能 |
|---|---|---|
| `--dry-run` | 关闭 | 打印提交消息或拆分计划。不创建提交、不写入变更日志，也不推送任何内容。 |
| `--push` | 关闭 | 所有提交成功后推送。没有待提交内容时，会推送现有提交。 |
| `--no-changelog` | 关闭 | 跳过变更日志检测和更新。 |
| `--context <text>`、`-c` | 无 | 添加差异中无法体现的意图，例如问题编号。 |
| `--model <selector>`、`-m` | `commit` 角色，然后是 `smol` | 选择本次运行使用的模型。参见 [模型与角色](/docs/roles)。 |
| `--legacy` | 关闭 | 使用较旧的流程：创建一个提交，不拆分。 |

预期行为：

- **范围。** 如果有任何内容已暂存，则只处理已暂存的更改。如果没有已暂存内容，omp 会先暂存所有内容，就像 `git add -A` 会做的那样，并打印 **No staged changes detected, staging all changes...**。使用 `--dry-run` 时也会如此，因此预览前请先暂存你想要的内容。
- **拆分计划。** 创建单个提交时不会提示。拆分时会在终端中询问 **Split commit plan has N commits. Proceed? (y/N):**。除 `y` 或 `yes` 外的任何输入都会中止操作。在非交互式 shell 中，计划会继续执行。
- **变更日志。** 对于每个已更改的文件，omp 会向上查找最近的 `CHANGELOG.md`，并在其未发布部分添加条目。
- **钩子。** 每次提交都会运行你的提交钩子。如果钩子拒绝执行，`omp commit` 会打印其输出并以非零状态退出。
- **部分拆分。** 如果拆分中途失败，已创建的提交会保留，其余更改也会保留。omp 会报告已创建的提交数量，并提示 **No changes were lost.** 再次运行前，请检查 `git status` 和 `git log`。
- **回退。** 如果模型失败，omp 可能会创建一个普通的回退提交，并仍以非零状态退出。非零退出状态并不总是意味着没有任何内容被提交。

## 在 git 视图中审查并暂存

```text
/git
```

`/git` 会在会话中打开全屏 git 视图：一侧显示已更改文件列表，另一侧显示差异。`omp git` 会从 shell 中打开相同的视图。可用它查看 omp 所做的更改，精确暂存你想要的区块或行，丢弃其余内容，并自行编写提交。

```sh
omp git            # working tree of the current folder
omp git HEAD~2     # pin the view to one commit
omp git -C ~/projects/app
```

`/git <revision>` 会像固定会话内视图一样固定该视图。按 `?` 查看完整按键列表。

| 按键 | 操作 |
|---|---|
| `Up` / `Down`、`Enter` | 移动选择项；在差异视图中打开文件 |
| `Tab` | 在差异视图与更改列表之间切换 |
| `]` / `[` | 下一个或上一个文件 |
| `Alt+Down` / `Alt+Up` | 下一个或上一个更改 |
| `Space` | 暂存或取消暂存该行 |
| `s` / `u` | 暂存或取消暂存该区块或所选行 |
| `Shift+Up` / `Shift+Down` | 在差异视图中选择行 |
| `x`（两次） | 丢弃该区块或所选行 |
| `Delete`（两次） | 丢弃该文件或文件夹 |
| `v`，或 `1` 至 `4` | 更改差异视图：文件、并排、内联或区块 |
| `b` | 忽略空白，然后忽略格式差异 |
| `w` | 自动换行显示长行 |
| `t` | 在路径视图和文件夹树之间切换 |
| `c` | 编写提交消息。留空则自动生成。 |
| `r` | 刷新 |
| `q` | 退出 |

未暂存列表的标题栏中还有一个魔杖：描述哪些内容应包含在提交中，omp 就会为你暂存匹配的区块和文件。

`omp git` 需要交互式终端。在脚本中，它会以 **omp git is interactive and requires a TTY** 退出。

## 使用 `/wt` 将会话移入工作树

工作树是同一代码库在独立分支上的第二个检出。`/wt` 会创建一个工作树，并将正在运行的会话移入其中，包括未提交的更改，让后续工作不再触及你的主检出。

```text
/wt
/wt fix/token-refresh
```

如果未指定名称，分支名会以 `wt/` 开头，后接日期和时间。omp 会停止当前轮次，创建工作树，切换会话的文件夹，并用类似 **Moved to worktree … on branch … (… uncommitted changes carried over)** 的提示确认。代码库的 `post-checkout` 钩子会在新工作树中运行。`/worktree` 是相同的命令。

除非启用了 `worktree.cleanSource`，否则原始检出中的更改也会保留。

在可使用 omp 的写时复制检出工具 ovnfs 的系统上，`/wt` 会改为创建 ovnfs 检出。确认信息会说明这一点，并指出可将其提交带回来的命令：`ovnfs land <name>`。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `worktree.onStart` | `off` | `ask` 会在每个新的交互式会话开始时提供一个工作树。`create` 则始终在工作树中启动。 |
| `worktree.onExit` | `keep` | 退出时如何处理 omp 启动后创建的工作树：`keep`、`ask`、`remove`（仅处理没有待保留内容的工作树；否则会询问），或 `force`（全部移除）。 |
| `worktree.cleanSource` | `false` | 在 `/wt` 后重置原始检出并移除其中未跟踪的文件，因为它们现在位于工作树中。 |
| `worktree.clone` | `true` | 来自拉取请求检出和 `git worktree add` 的工作树会以当前检出的写时复制克隆形式启动，因此会继承被忽略的文件：例如 `node_modules` 这样的构建输出，以及 `.env` 这样的机密信息。 |
| `worktree.base` | `~/.omp/wt` | omp 存放其管理的工作树的位置。`OMP_WORKTREE_DIR` 可覆盖此设置。 |
| `bash.gitGuard` | `false` | 拒绝执行会丢弃或移动主检出中工作的 git 命令，例如 `git reset --hard`、`git stash` 和 `git rebase`。在工作树中仍可运行这些命令。 |

使用 `omp worktree`（或 `omp wt`）在 shell 中管理工作树：

```sh
omp worktree                          # list worktrees omp manages
omp worktree clear --dry-run          # show orphaned worktrees that would be removed
omp worktree clear                    # remove them
omp worktree add -b feature ../feature origin/main
```

`clear --all` 还会移除仍在使用中的工作树。`add` 接受与 `git worktree add` 相同的参数。

子智能体也可以在隔离副本中工作。参见[子智能体](/docs/subagents)。

## 故障排除

| 症状 | 解决方法 |
|---|---|
| `/commit` 漏掉了 omp 更改过的文件 | 该文件是由 omp 未记录的操作更改的，或者相关行与你的内容重叠。告诉 omp：“在提交中包含 `path/to/file`”。 |
| `/commit` 在合并或变基期间拒绝执行 | 先完成或中止该操作。 |
| `omp commit` 显示 **No changes to commit.** | 没有已暂存或已修改的内容。使用 `--push` 时，omp 会改为推送现有提交。 |
| `omp commit` 暂存了你不想提交的文件 | 索引为空，因此所有内容都被暂存了。运行 `git reset` 取消暂存（你的编辑会保留），暂存正确的文件，然后再次预览。 |
| 钩子拒绝了提交 | 修复钩子报告的问题。重试拆分之前，检查 `git status` 和 `git log`。 |
| **Worktree creation failed: Not inside a git repository** | 在 git 检出目录中启动 omp。 |
| **Branch '…' already exists; pick another name.** | 为 `/wt` 指定一个新的分支名称。 |
| **Cannot create a worktree: … has no commits.** | 先创建一次初始提交，然后再次运行 `/wt`。 |
| 状态行中缺少 git 分支和状态 | 检查 `git.enabled` 是否已启用。 |

## 相关内容

- [代码审查](/docs/review)：提交之前审查差异
- [GitHub 和 GitLab](/docs/github)：创建拉取请求并监控 CI
- [编辑代码](/docs/editing)：了解更改如何进入工作树
- [子智能体](/docs/subagents)：用于并行工作的隔离副本
