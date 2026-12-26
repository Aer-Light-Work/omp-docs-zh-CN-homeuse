`omp` 有一个默认命令，用于启动编程会话；还有一组用于处理会话相关事务的子命令：登录、列出模型、管理插件、移动会话以及收集诊断信息。

```sh
omp [flags] [messages...]      # start a session (the default command)
omp <command> [args] [flags]   # run a subcommand
```

如果第一个词不是子命令，omp 会将其视为提示词。`omp "fix the build"` 会以该消息启动会话；`omp models` 会列出模型。`omp --help` 会列出命令和常用标志，`omp <command> --help` 会显示某个命令的标志。

## 启动会话

```sh
# Interactive session
omp

# Interactive session with a first prompt
omp "List all .ts files in src/"

# Attach files or images to the first message
omp @prompt.md @image.png "What does this screenshot show?"

# Answer once and exit (print mode)
omp -p "Summarize the last commit"

# Continue the most recent session
omp --continue "What did we decide?"
```

默认命令的规则：

- `@path` 会将文件或图像附加到第一条消息。
- 管道输入会变成提示词文本，并选择打印模式：`git diff | omp "review this"`。
- `--` 会结束标志解析。其后的所有内容都是消息文本，即使看起来像标志也一样。
- 写在子命令之前的标志只适用于 `launch` 和 `acp`。`--profile` 是例外：它适用于所有命令。
- 某些插件相关词语（`list`、`remove`、`uninstall`、`marketplace`、`discover`、`upgrade`、`enable`、`disable`、`extensions`）看起来像管理命令时，会提示使用 `omp plugin`。若要将其中一个作为提示词发送，请写成 `omp launch list`。

## 启动标志

### 会话和工作区

| 标志 | 功能 |
|---|---|
| `--cwd <dir>` | 在另一个目录中启动。 |
| `--add-dir <dir>` | 添加第二个工作区目录。可重复使用。 |
| `--allow-home` | 允许在 `~` 中启动，而不是切换到临时目录。 |
| `--profile <name>` | 使用单独的配置文件，拥有各自的登录信息、会话、设置和缓存。 |
| `--alias <command>` | 为所选配置文件创建 shell 快捷方式并退出。与 `--profile` 一起使用。 |
| `--config <file>` | 在本次运行中，在你的设置之上加载额外的设置文件。可重复使用。 |
| `--session-dir <dir>` | 在此目录中存储和查找会话。 |
| `--no-session` | 不保存会话。 |

### 恢复和历史记录

| 标志 | 功能 |
|---|---|
| `-c`、`--continue` | 继续上一个会话。 |
| `-r`、`--resume [id]` | 按 ID 前缀或文件路径恢复会话。不带值时，打开选择器。`--session` 是别名。 |
| `--restore [id]` | 像使用 `--resume` 一样恢复，然后继续完成上一个进程未完成的工作：被中断的轮次以及它正在运行的子智能体。 |
| `--fork <session>` | 将已保存的会话复制到新会话中，并在新会话中继续。 |
| `--from-claude` | 导入 Claude Code 会话。 |
| `--from-codex` | 导入 Codex 会话。 |
| `--export <file>` | 将会话文件导出为 HTML 并退出。 |
| `--no-title` | 不生成会话标题。 |

有关这些选项对历史记录的影响，请参阅[会话](/docs/sessions)。

### 模型和思考

| 标志 | 功能 |
|---|---|
| `--model <name>` | 此会话使用的模型。仅指定名称时会进行宽松匹配（`opus`）；指定服务提供商时，ID 必须完全匹配（`openai/gpt-5.2`）。 |
| `--smol <name>` | `smol` 角色（快速、低成本的工作）使用的模型。 |
| `--slow <name>` | `slow` 角色（深入推理）使用的模型。 |
| `--plan <name>` | `plan` 角色使用的模型。 |
| `--preset <name>` | 从已保存的模型预设启动：包括其角色模型和默认思考级别。 |
| `--models <a,b,c>` | 将 `Ctrl+P` 模型轮换限制为这些模式。 |
| `--thinking <level>` | 思考级别：`off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`、`persistent` 或 `auto`。 |
| `--service-tier <tier>` | OpenAI 服务层级：`none`、`auto`、`default`、`flex`、`scale`、`priority` 或 `ultrafast`。 |
| `--hide-thinking` | 在文本记录中隐藏思考块。模型仍会进行思考。 |
| `--api-key <key>` | 本次运行使用的 API 密钥。默认情况下，omp 会使用已保存的登录信息和环境变量。 |
| `--provider <name>` | 旧版服务提供商选择器。建议使用 `--model provider/id`。 |
| `--no-judge` | 仅在当前模型的服务提供商上运行评判调用。 |
| `--no-spotlight` | 仅在当前模型的服务提供商上运行 Spotlight 调用。 |
| `--offline` | 将所有辅助模型调用限制在当前模型的服务提供商上。这不是网络防火墙。 |
| `--external-thinking` | 在受支持的模型上用私有草稿区替代内置推理。服务提供商已将此请求形式标记为滥用；使用风险自负。 |

有关角色、预设和思考级别，请参阅[模型和角色](/docs/roles)。

### 计划、目标和预先探索

| 标志 | 功能 |
|---|---|
| `--goal <objective>` | 以目标模式启动全新的交互式会话，并开始处理目标。不能与提示词或恢复标志一起使用。 |
| `--plan-yolo` | 以只读计划模式启动，自动批准计划，然后切换模型以执行计划。 |
| `--plan-yolo-into <name>` | 用于执行 `--plan-yolo` 计划的模型。默认为 `smol` 角色。 |
| `--prewalk` | 使用当前模型制定计划，然后在首次编辑时切换到更快的模型。 |
| `--prewalk-into <name>` | 预先探索完成后切换到的模型。默认为 `smol` 角色。 |
| `--no-prewalk` | 即使设置中已启用预先探索，也在本次运行中将其关闭。 |
| `--advisor` | 启用顾问，由第二个模型审查每个轮次。 |

请参阅[计划模式](/docs/plan)、[目标和循环](/docs/goal)、[预先探索](/docs/prewalk)和[顾问](/docs/advisor)。

### 工具和审批

| 标志 | 功能 |
|---|---|
| `--tools <a,b,c>` | 仅启用这些工具。在设置中已关闭的工具仍保持关闭。 |
| `--no-tools` | 仅允许使用 `--tools` 中指定的内置工具。不加载 MCP 服务器、语言服务器、扩展、自定义工具或记忆。 |
| `--no-lsp` | 关闭语言服务器工具、格式化和诊断。 |
| `--no-pty` | 在没有伪终端的情况下运行 shell 命令。 |
| `--approval-mode <mode>` | 此会话的审批模式：`always-ask`、`always-ask-cached`、`write` 或 `yolo`。 |
| `--auto-approve`、`--yolo` | 无需询问，批准每次工具调用。 |

有关工具名称，请参阅[内置工具](/docs/tools)；有关各模式，请参阅[工具审批](/docs/approvals)。

### 扩展、技能和上下文

| 标志 | 功能 |
|---|---|
| `-e`、`--extension <path>` | 加载扩展文件。可重复使用。 |
| `--hook <path>` | 加载钩子或扩展文件。可重复使用。 |
| `--trusted-extension <path>` | 仅加载这些以绝对路径指定的扩展文件，并跳过扩展发现。可重复使用。 |
| `--plugin-dir <dir>` | 从目录加载插件。可重复使用。 |
| `--no-extensions` | 跳过扩展发现。显式指定的 `-e` 路径仍会加载。 |
| `--skills <globs>` | 仅加载与这些模式匹配的技能，例如 `git-*,docker`。 |
| `--no-skills` | 不加载技能。 |
| `--no-rules` | 不加载规则。 |
| `--no-context-files` | 不加载上下文文件，例如 `AGENTS.md` 和 `CLAUDE.md`。 |
| `--system-prompt <text>` | 替换系统提示词。 |
| `--system-prompt-template <file>` | 使用文件作为系统提示词模板。不能与 `--system-prompt` 一起使用。 |
| `--append-system-prompt <text>` | 将文本或文件内容追加到系统提示词中。 |

### 打印模式和自动化

| 标志 | 作用 |
|---|---|
| `-p`, `--print` | 在不启动交互式 UI 的情况下处理提示词、打印答案并退出。 |
| `--mode <mode>` | 输出模式：`text`（默认）、`json`、`rpc`、`rpc-ui` 或 `acp`。 |
| `--print-thoughts` | 在打印模式的文本输出中包含思考块。 |
| `--wait-async` | 在打印模式下，等待后台作业完成，并在退出前将每个结果反馈到会话中。 |
| `--max-time <duration>` | 在此时长后停止会话，例如 `600`、`10m` 或 `1h`。 |
| `--warn-cost <usd>` | 当会话开销（包括子智能体）达到此金额时发出一次警告。 |
| `--max-cost <usd>` | 达到此金额后停止发送模型请求。打印模式会以状态 `3` 退出。 |
| `--no-ui` | 与 `--mode rpc` 或 `--mode rpc-ui` 搭配使用时，无头运行扩展。 |

参见 [无头模式与 CI](/docs/headless)、[RPC](/docs/rpc) 和 [编辑器（ACP）](/docs/acp)。

### 显示

| 标志 | 默认值 | 作用 |
|---|---|---|
| `--motion <preset>` | `full` | 动画预设：`full`、`reduced` 或 `none`。 |
| `--spinner-interval <ms>` | `80` | 微调器动画帧之间的毫秒数。`0` 会让微调器静止。 |
| `--max-fps <n>` | `30` | 每秒重绘帧数上限，范围为 `1` 到 `120`。 |
| `--prepaint <mode>` | `on` | 在启动完成前绘制提示词框：`on`、`off` 或 `force`。 |

### 帮助和版本

| 标志 | 作用 |
|---|---|
| `-h`, `--help` | 显示 `omp` 或某个子命令的帮助信息。 |
| `-v`, `--version` | 打印已安装的版本。 |

## 子命令

别名只在其所属命令旁出现一次。

### 会话和存储

| 命令 | 作用 |
|---|---|
| `omp share [session] [--gist]` | 通过加密链接分享已保存的会话。`--gist` 会改为上传到私密 GitHub gist。 |
| `omp anonymize [session] [-o <dir>]` | 写出会话及其子智能体的可分享副本，并隐去内容。默认使用当前目录最近的会话。 |
| `omp session pack <session> <out.tar>` | 将会话及其附件打包，以便移至另一台机器。 |
| `omp session unpack <archive.tar> --cwd <dir>` | 将打包的会话解包到此机器上的项目目录中。 |
| `omp session moved <session> --to <label>` | 将本地副本标记为已移动，以便之后恢复时创建分支。 |
| `omp session lease [--json] -- <id>...` | 报告正在运行的 omp 当前拥有的会话。 |
| `omp mv <source> <destination>` | 移动文件夹及其已保存的会话、提示词历史记录和摘要。支持会话租约的守护进程会暂停正在运行的写入程序，并在新路径下恢复它们。否则，移动过程不会进行协调。 |
| `omp gc [flags]` | 清理存储。除非添加 `--apply`，否则会显示将要执行的操作。使用 `--blobs`、`--archive`、`--wal`、`--stale`、`--compress` 或 `--strip` 指定范围。 |
| `omp play [file] [-s <speed>] [-i <seconds>]` | 在终端中回放 `/record` 录制内容。按空格键暂停，按 `q` 退出。 |
| `omp clip [file] [-t <title>] [-d <description>]` | 将 `/record` 录制内容上传到 live.omp.sh，作为公开片段，并打印其 URL。 |

参见 [会话](/docs/sessions)。

### 登录和凭据

| 命令 | 作用 |
|---|---|
| `omp login [provider]` | 在终端中登录服务提供商。如果未指定服务提供商，则从列表中选择。与 `/login` 相同。 |
| `omp auth export` | 以 JSON 格式打印所有已存储的凭据。请将输出视为机密。 |
| `omp auth import <file>` | 将导出的凭据合并到此机器中。使用 `-` 从标准输入读取。 |
| `omp auth key` | 打印用于加密已存储凭据的密钥，或使用 `omp auth key -` 设置该密钥。 |
| `omp token <provider>` | 打印某个服务提供商的 API 密钥或访问令牌。`-l` 列出账户，`-a <n>` 选择一个账户，`--force-refresh` 则先刷新账户。 |
| `omp auth-broker <action>` | 为多台机器运行或管理共享凭据保险库。 |
| `omp auth-gateway <action>` | 运行本地代理，以使用你已存储的凭据提供请求服务。 |

参见 [服务提供商](/docs/providers) 和 [凭据与机密](/docs/secrets)。

### 模型、用量和成本

| 命令 | 作用 |
|---|---|
| `omp models` | 按服务提供商列出可用的聊天模型。`--kind all` 列出所有类型；`--json` 打印 JSON。 |
| `omp models <provider>` | 列出某个服务提供商的模型。 |
| `omp models find <text>` | 按名称搜索模型。 |
| `omp models refresh` | 获取最新模型目录。 |
| `omp usage` | 显示所有已登录账户的用量限额。`-p <provider>` 用于筛选，`-r` 隐去账户名称，`--history --days <n>` 显示趋势。 |
| `omp usage clients [--days <n>]` | 按客户端细分令牌用量。 |
| `omp usage accounts` | 列出每个已登录账户的服务提供商和身份密钥。 |
| `omp usage reset [target]` | 列出已保存的速率限制重置信息，或消耗一次重置：`omp usage reset codex/3`。 |
| `omp usage invalidate` | 清除缓存的用量报告。 |
| `omp stats` | 打开本地用量仪表板。`-s` 打印摘要，`-j` 打印 JSON，`-p <port>` 选择端口（默认 `3847`）。 |
| `omp tiny-models list` | 列出用于标题、记忆和词语补全的小型本地模型。 |
| `omp tiny-models download <model>` | 下载其中一个模型，或 `all`。 |

参见 [模型与角色](/docs/roles) 和 [速度、用量与成本](/docs/usage)。

### 插件、技能和设置

`omp plugins` 是 `omp plugin` 的别名，`omp skills` 是 `omp skill` 的别名。

| 命令 | 作用 |
|---|---|
| `omp plugin list` | 列出已安装的插件。 |
| `omp plugin install <target>...` | 安装 npm 包、市场插件（`name@marketplace`）或本地路径。使用 `--scope user`（默认）或 `--scope project`。 |
| `omp plugin uninstall <name>...` | 移除插件。 |
| `omp plugin link <path>` | 链接本地插件目录以进行开发。 |
| `omp plugin enable <name>`, `omp plugin disable <name>` | 启用或禁用已安装的插件。 |
| `omp plugin upgrade [name]` | 升级一个插件或所有过期插件。 |
| `omp plugin discover [marketplace]` | 浏览可用插件。 |
| `omp plugin marketplace <add\|remove\|update\|list>` | 管理市场来源。 |
| `omp plugin features <name>` | 使用 `--enable`、`--disable` 或 `--set` 查看或更改插件的可选功能。 |
| `omp plugin config <list\|get\|set\|delete>` | 读取或更改插件设置。 |
| `omp plugin doctor [--fix]` | 检查插件状态，并可选择修复插件。 |
| `omp install <target>...` | `omp plugin install` 和 `omp plugin link` 的快捷方式。 |
| `omp skill install [spec]...` | 从 skills.omp.sh 注册表安装技能。`-g` 为你的用户安装。 |
| `omp skill update`, `omp skill uninstall <name>...` | 更新或移除已安装的技能。 |
| `omp skill search <query>`, `omp skill info <spec>` | 在注册表中查找技能。 |
| `omp skill list [dir]` | 列出该目录中的会话将加载的技能。 |
| `omp skill publish [dir]` | 发布技能。运行 `omp skill` 查看完整的发布命令列表。 |
| `omp config list` | 列出所有设置及其值。`--scope global` 或 `--scope project` 仅显示该文件设置的内容。 |
| `omp config get <key>` | 打印一项设置。 |
| `omp config set <key> <value>` | 更改一项设置。 |
| `omp config reset <key>` | 将一项设置恢复为默认值。 |
| `omp config path` | 打印设置目录。 |
| `omp config init-xdg` | 设置 XDG 目录布局。 |
| `omp agents unpack` | 将随附的子智能体定义复制到 `~/.omp/agent/agents`，以便你编辑。`--project` 会写入 `./.omp/agents`。 |
| `omp ttsr <list\|test\|scan>` | 列出流规则、使用片段测试某条规则，或扫描文件。 |

参见 [插件与市场](/docs/plugins)、[技能](/docs/skills)、[设置](/docs/settings) 和 [流规则](/docs/ttsr)。

### Git 和项目工作

`omp wt` 是 `omp worktree` 的别名。

| 命令 | 功能 |
|---|---|
| `omp git [revision] [-C <dir>]` | 打开全屏 git 视图：差异、暂存和提交框。 |
| `omp commit` | 生成提交消息、更新变更日志并提交。`--dry-run` 预览，`--push` 推送，`--no-changelog` 跳过变更日志，`-c <text>` 添加上下文。 |
| `omp worktree [list]` | 列出受管理的工作树。 |
| `omp worktree add <path> [commit]` | 添加关联的 git 工作树。`-b <branch>` 创建分支，`-d` 分离。 |
| `omp worktree clear` | 移除受管理的工作树。`-n` 预览，`--all` 包含正在运行的工作树。 |
| `omp cleanse [request]` | 查找项目诊断信息（例如类型错误），并用并行子智能体修复。`-a` 运行所有检查器，`-t` 还会运行测试，`-n <count>` 限制子智能体数量。 |
| `omp find <query> [path]` | 通过描述代码的功能来搜索代码。输出匹配的文件和行范围。 |

参见[提交与 git](/docs/commit)。

### 协作与流式传输

| 命令 | 功能 |
|---|---|
| `omp join <link>` | 加入共享会话。与 `/join` 相同。 |
| `omp collab list` | 列出此计算机上正在共享的会话。 |
| `omp collab link <id>` | 输出其中一个会话的链接。`--view` 输出仅供查看的链接。 |
| `omp stream [--title <text>]` | 将你的本地会话广播到你的公开实时频道。 |

参见[协作与流式传输](/docs/collab)。

### 后台进程、Shell 和远程主机

| 命令 | 功能 |
|---|---|
| `omp ps` | 列出 omp 正在监控的后台进程。`-a` 包含其他项目和会话。 |
| `omp ps logs <name> [-f]` | 显示进程的输出。`-f` 持续跟踪输出。 |
| `omp ps stop <name>`、`omp ps kill <name>`、`omp ps restart <name>` | 控制进程。 |
| `omp ps send <name> <text>` | 向进程发送输入，或使用 `--signal SIGINT` 发送信号。 |
| `omp shell` | 打开交互式 Shell 控制台。`-C <dir>` 设置工作目录。 |
| `omp zsh`、`omp bash`、`omp sh` | 在 omp 内置的 Shell 引擎上运行 Shell。所有参数都会传递给 Shell。 |
| `omp ssh add <name> --host <host>` | 保存 SSH 主机。也接受 `--user`、`--port`、`--key` 和 `--scope project\|user`。 |
| `omp ssh list`、`omp ssh remove <name>` | 列出或移除已保存的主机。 |

### 编辑器与集成

| 命令 | 功能 |
|---|---|
| `omp acp` | 将 omp 作为 ACP 服务器运行，供 Zed 等编辑器使用。接受启动标志。 |
| `omp browser-relay install` | 安装 omp Chrome 扩展程序，让 omp 可以控制你自己的浏览器标签页。`omp browser-relay sync` 更新该扩展程序。 |

参见[编辑器 (ACP)](/docs/acp)和[Web 与浏览器](/docs/web)。

### 设置、更新与诊断

| 命令 | 功能 |
|---|---|
| `omp setup` | 运行新手引导向导。 |
| `omp setup python`、`omp setup speech` | 安装可选功能所需的内容。`--check` 仅报告。 |
| `omp update` | 安装最新版本。`-c` 仅检查，`-f` 强制执行，`-l` 更新插件，`--canary` 和 `--stable` 切换频道。 |
| `omp completions <bash\|zsh\|fish>` | 输出 Shell 补全脚本。 |
| `omp debug <profile\|report\|memory> <pid>` | 从正在运行的 omp 收集性能分析、报告包或内存统计信息。结果保存在 `~/.omp/reports` 中。 |
| `omp read <path-or-url>` | 输出 omp 的 `read` 工具针对文件、URL 或归档成员返回的内容。 |
| `omp search <query>` | 使用你配置的搜索服务提供商执行网络搜索。别名：`omp q`、`omp web-search`。 |
| `omp say <text>` | 使用本地语音引擎朗读文本。`--out <file>` 则改为写入 WAV 文件。 |
| `omp images [status\|doctor\|probe\|purge]` | 检查将图像发布为 URL 的后端。别名：`omp img`。 |
| `omp compress <file>...` | 将文本文件改写为更精简的形式以供提示词使用，并报告删去了哪些内容。 |

参见[安装与更新](/docs/install)和[故障排除](/docs/troubleshooting)。

## 启用 Shell 补全

补全脚本涵盖所有命令、操作和标志。

```sh
# zsh: add to ~/.zshrc
eval "$(omp completions zsh)"

# bash: add to ~/.bashrc
eval "$(omp completions bash)"

# fish: install once
omp completions fish > ~/.config/fish/completions/omp.fish
```

重启 Shell，输入 `omp ` 并按 Tab。

## 示例

```sh
# Start in another directory with a second workspace root
omp --cwd apps/web --add-dir packages/ui "Fix the broken component test"

# Start on a saved model preset
omp --preset deep "Refactor the importer"

# Work toward a goal from the first second
omp --goal "Get the test suite green"

# Pick a crashed session back up, subagents included
omp --restore <session-id>

# One bounded run for CI, with machine-readable output
omp -p --mode json --no-session --max-time 10m --max-cost 2 \
  "Check whether generated files are current" > events.jsonl

# Read-only audit with approval prompts for anything that writes
omp --tools read,grep,glob --approval-mode write "Audit the migration"
```

## 相关内容

- [斜杠命令](/docs/slash)：在会话内运行的命令
- [环境变量](/docs/env)：与某些标志设置相同内容的变量
- [无头与 CI](/docs/headless)：深入了解打印模式、JSON 输出和退出代码
- [设置](/docs/settings)：让标志的行为永久生效
