omp 会在消息和工具调用完成时自动保存对话，无需使用保存命令。每个已保存的会话都归属于启动该会话时所在的工作目录。

你可以随时退出，并在同一文件夹中从上次中断的地方继续：

```sh
cd ~/work/api
omp -c
```

`-c` 会继续当前目录中此终端的上一个会话（若没有，则继续该目录中最近修改的会话；若仍没有，则启动新会话）。如果不想将运行记录写入磁盘，请使用 `omp --no-session` 启动。

## 启动、继续和恢复会话

| 你想要… | 命令 |
| --- | --- |
| 启动一个新的已保存会话 | `omp`，或在 omp 内使用 `/new` |
| 清除模型上下文，同时保留当前会话 | `/clear` |
| 重置服务提供商的流状态，不更改对话记录 | `/fresh` |
| 继续此目录中最新的会话 | `omp -c` |
| 交互式选择已保存的会话 | `omp -r`，或在 omp 内使用 `/resume` |
| 按 ID 前缀或文件路径恢复指定会话 | `omp -r <id-or-path>`，或 `/resume <id>` |
| 启动时始终恢复最新会话 | `omp config set autoResume true` |
| 导入本地 Claude Code 或 Codex 会话 | `omp --from-claude`、`omp --from-codex`，或 `/resume @claude`、`/resume @codex` |

使用 `/session info` 显示当前会话的 ID、标题、文件路径、工作目录和已启用的模式。`-r`、`/resume`、`/pin`、`/unpin` 和 `--fork` 均支持使用简短且唯一的 ID 前缀。

## 在会话恢复选择器中搜索和导航

在 shell 中运行 `omp -r`，或在 omp 内运行 `/resume`。默认情况下，选择器会显示当前仓库的会话（`session.worktreeScope: repo`，包括同级工作树；若只想显示当前文件夹中的会话，请将其设为 `directory`）。

输入内容即可按标题、会话 ID、文件夹路径或匹配的文本片段搜索，甚至可以找到长会话中较早的提示词。置顶会话始终显示在顶部，**interrupted**、**aborted** 或 **error** 等状态徽标会标记未完成的运行。

| 按键 | 功能 |
| --- | --- |
| `Enter` | 恢复高亮显示的会话。 |
| `Tab` | 在 **current folder** 和 **all projects** 之间切换（在所有项目视图中，每条结果前都会显示其所属文件夹）。 |
| `Up` / `Down`，`PageUp` / `PageDown` | 在结果之间移动。 |
| `Home` / `End` | 跳到第一条或最后一条结果。 |
| `F2` | 重命名高亮显示的会话。 |
| `Alt+K` / `Alt+Shift+K` | 置顶或取消置顶高亮显示的会话。 |
| `Delete`，或在搜索框为空时按 `Backspace` | 确认后删除高亮显示的会话。 |
| `Escape` | 先清除搜索内容，再关闭选择器。 |

恢复另一个现有目录中的会话时，omp 会将工作目录切换到该目录。如果记录的目录已不存在，交互式启动时会询问是否将会话的根目录改为当前目录。

## 命名、置顶和删除

### 命名和置顶

为重要会话设置清晰的标题，而不是仅靠首条消息的预览来辨认：

```text
/rename Streaming importer investigation
/pin
```

- `/rename [title]` 设置标题；省略 `<title>` 时，会根据对话生成标题。
- `/pin [session-id]` 切换会话在恢复列表顶部的置顶状态。
- `/unpin [session-id]` 直接取消会话置顶。

将会话移到其他文件夹时，其置顶状态会随会话保留。

> **注意：** `/session pin [account]` 与 `/pin` 不同：前者为本次会话的当前服务提供商固定一个已保存的 OAuth 账户，而不是在会话恢复选择器中置顶会话。

### 删除

| 操作 | 结果 |
| --- | --- |
| 在 `/resume` 中使用 `Delete` / `Backspace` | 确认后删除高亮显示的会话及其产物。 |
| `/session delete` | 删除当前会话并返回会话选择器。 |
| `/delete` | 删除当前会话并立即启动新会话。 |
| `/new` | 将当前会话保留在磁盘上，并启动新会话。 |

删除无法撤销。如果之后可能需要对话记录，请先运行 `/export`，或复制 `/session info` 所显示的 JSONL 文件。

## 移动会话、文件夹和跨机器迁移

- **将当前会话移到另一个目录**：运行 `/move <path>`。omp 会移动已保存的会话及其产物，更新其工作目录，并在目标文件夹下列出该会话。
- **将当前会话移到新的工作树**：运行 `/wt [branch]`（别名为 `/worktree`），创建一个包含当前改动的工作树，并将会话移入其中。
- **移动磁盘上的项目文件夹**：在另一个终端中运行 `omp mv <source> <destination>`。守护进程会暂停受影响的写入进程，移动目录及其历史记录，然后在新路径下恢复这些会话。如果有写入进程无法暂停，移动操作就不会开始。如果旧版守护进程不支持会话租约，omp 会先请求交接。如果没有兼容的守护进程，移动操作将不会进行协调，并发写入的数据可能会丢失。
- **添加额外的工作区目录**：使用 `/add-dir <path>`、`/remove-dir <path>` 和 `/dirs`，在同一个会话中跨多个根目录工作。
- **将会话迁移到另一台机器**：

```sh
omp session pack <session-id-or-jsonl> /tmp/session.tar
omp session unpack /tmp/session.tar --cwd ~/src/project
omp session moved <session-id-or-jsonl> --to cloud
```

`pack` 会将会话连同其产物和图像二进制数据打包。`unpack` 会将其安装到 `--cwd` 下（并输出新的会话文件路径）。`moved` 会将原处留下的副本标记为过时，以便日后恢复它时明确创建分支，而不是在没有提示的情况下产生分歧。使用 `omp session lease [--json] -- <session-id>...` 检查会话当前是否由某个正在运行的 omp 进程持有。

## 安排稍后发送提示词

使用 `/schedule`，在经过一段延迟后、到达指定的本地时间时，或在服务提供商的速率限制重置时自动发送提示词：

```text
/schedule 45m Check whether the staging deploy finished and summarize any errors
/schedule 14:05 Run the integration suite and open a PR if green
/schedule reset Continue migrating the remaining callers
```

支持的时间格式：

- **时长**：`d`、`h`、`m`、`s` 的组合（例如 `30m`、`2h30m`、`1d`）。
- **钟表时间**：使用 24 小时制或 12 小时制的本地时间（例如 `14:05`、`9pm`、`7:30am`），以该时刻下一次出现为准。
- **速率限制重置**：`reset` 或 `limit` 会将提示词安排在当前服务提供商的速率限制窗口重置 30 秒后发送。

已安排的提示词会随会话保留，重启或恢复会话后仍然有效。如果到达预定时间时有轮次正在进行，提示词会排队等待该轮次结束；如果到达预定时间时 omp 已关闭，提示词会在交互式恢复会话时发送。使用 `/schedule`（或 `/schedule list`）和 `/schedule cancel <id>|all` 查看或取消待发送的提示词。

## 导出、分享和查看产物

- **导出本地 HTML**：`/export [path]`（或 `omp --export <session.jsonl> <out.html>`）写入一个独立的只读 HTML 文件。无法从导出的 HTML 恢复会话。
- **分享加密链接**：`/share`（或 `omp share <session-id-or-path>`）在客户端加密快照，并上传加密后的数据块。解密密钥保留在 URL 片段中，不会发送到服务器。默认会对敏感信息进行脱敏，但任何拥有完整 URL 的人都能读取快照，因此请在分享前检查。
- **复制或导出对话记录**：
  - `/dump` 将纯文本对话记录复制到剪贴板，并将原始 LLM 请求 JSON 写入临时文件。
  - `/dump all` 写入一个 ZIP 压缩包，其中包含主对话记录、LLM 请求 JSON 和子智能体文件。
  - `/dump anon`（或 `omp anonymize`）写入一个脱敏后的 ZIP 压缩包，使用一致的模拟标记替换内容，同时保留元数据。
- **移交可编辑副本**：发送 `/session info` 报告的 JSONL 文件。接收者可使用 `omp --fork ./received-session.jsonl` 将其作为独立会话分叉到自己的检出目录中。
- **查看会话文件和追踪记录**：运行 `/local [name]`（或按 `Alt+G`），在 `$EDITOR` 中打开会话的 `local://` 草稿或溢出文件；或运行 `/trace`，在本地统计仪表板中打开此会话的追踪记录。

## 重启与崩溃恢复

- **正常重启**：在 omp 中运行 `/restart`，以相同的启动选项重新启动，并恢复当前会话及其正在运行的子智能体。
- **崩溃或终端重启后恢复**：使用 `omp --restore` 启动（[Tern](/docs/tern) 中会自动执行），或返回项目目录并运行 `omp -c`。
- **意外停止后核查**：omp 会保留崩溃前已完成的每条记录，并忽略末尾不完整的记录。在 `omp -r` 中检查标记为 **interrupted** 的会话，阅读有关待处理工具调用的警告，并在重新运行命令前确认是否已产生外部副作用。

## 清理旧会话（`omp gc`）

运行 `omp gc` 查看将清理的内容（默认仅试运行），然后加上 `--apply` 执行清理：

```sh
omp gc
omp gc --apply
omp gc --stale --compress --apply
```

默认情况下，`omp gc --apply` 会清除未被引用的数据块（`--blobs`）、归档长期不活跃的会话（`--archive`），并对数据库 WAL 文件执行检查点操作（`--wal`）。此外，还有三个可选择启用的阶段：

- `--stale`：清除失去关联的会话标记，以及过时的调试报告或协作副本。
- `--compress`：对闲置的会话文件应用透明文件系统压缩（APFS、NTFS）。
- `--strip`：从长期闲置的会话中移除服务提供商的重放数据（签名、加密的推理内容和缓存的响应）。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `autoResume` | `false` | 不带参数运行 `omp` 时，自动继续项目中最近的会话。 |
| `session.worktreeScope` | `repo` | `repo` 会将同级 Git 工作树纳入会话恢复选择器的当前文件夹范围；`directory` 则仅限当前目录。 |
| `gc.coldArchiveAfterDays` | `30` | 会话至少创建多少天后，`omp gc --archive` 才会将其归档。 |
| `gc.retainNewestGlobal` | `20` | 全局至少保留多少个最新会话不归档。 |
| `gc.retainNewestPerCwd` | `10` | 每个工作目录至少保留多少个最新会话不归档。 |
| `gc.autoCompress` | `false` | 在交互式启动时独立运行 `omp gc --compress --apply`，每天最多一次。 |

## 配置档案、存储位置和隐私

会话按**配置档案**（`omp --profile <name>`）和**工作目录**划分。默认配置档案将会话存储在 `~/.omp/agent/sessions/` 下；具名配置档案将会话存储在 `~/.omp/profiles/<name>/agent/sessions/` 下。传入 `--session-dir <path>`，即可在自定义目录中存储和恢复会话。

保存的会话可能包含源代码片段、工具输出、文件路径，以及命令输出的敏感信息。请像保护源代码和凭据一样保护会话目录。

## 故障排查

| 症状 | 解决方法 |
| --- | --- |
| 会话恢复选择器显示没有会话 | 按 `Tab` 查看所有项目，确认启动时使用了相同的 `--profile` 或 `--session-dir`，或在原会话中检查 `/session info`。 |
| `omp -c` 打开了错误的会话 | `-c` 优先选择此终端中的上一个会话，其次选择该文件夹中最近的会话。请使用 `omp -r`，或使用 `/rename` 和 `/pin` 操作你的主会话。 |
| 找不到会话 ID | 在 `/resume` 中按 `Tab` 搜索所有项目，使用更长的 ID 前缀，或切换回原来的 `--profile`。 |
| `/fork` 或 `/delete` 不可用 | 等待正在流式输出的轮次结束，或中止该轮次。使用 `--no-session` 启动的会话没有可供分叉或删除的文件，刚创建的空会话也尚未保存文件。 |
| `/schedule reset` 显示重置时间未知 | 当前服务提供商未报告重置时间。请改为指定时长（`2h30m`）或具体时刻（`14:05`）。 |
| 项目文件夹在 omp 外被重命名 | 在交互式终端中按 ID 恢复会话，将会话的根目录改为当前目录；下次也可以使用 `omp mv`，将文件夹和会话一起移动。 |

## 相关内容

- [会话树](/docs/session-tree)：回退到较早的轮次、就地创建分支，或分叉为新会话。
- [上下文与压缩](/docs/context)：随着上下文逐渐占满，对长会话进行压缩、移交或精简。
- [记忆](/docs/memory)：让 omp 在不同会话之间保留事实信息。
- [会话格式](/docs/session-format)：供脚本和工具使用的磁盘 JSONL 结构。
