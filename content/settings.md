omp 无需配置文件即可运行。每项设置都有内置默认值，只需在文件中写下你改动的设置。

有两种方式可以更改设置：在会话中使用 `/settings` 面板，或在 shell 中使用 `omp config` 命令。两种方式都会将设置保存到同一个 YAML 文件 `~/.omp/agent/config.yml`。项目可以通过自己的 `.omp/config.yml` 覆盖其中的设置。

```sh
omp config set theme.dark catppuccin-macchiato   # change a value
omp config get theme.dark                        # read the value in effect
omp config reset theme.dark                      # go back to the default
```

## 在会话中更改设置

运行 `/settings`。面板将设置分到十个选项卡中：**Appearance**、**Model**、**Interaction**、**Context**、**Memory**、**Files**、**Shell**、**Tools**、**Tasks** 和 **Providers**。直接输入文字即可按名称搜索所有选项卡中的设置。

更改会立即在当前会话中生效，并保存到全局配置。每个选项卡都会显示已更改的设置数量，已更改的设置行会显示该项的默认值。

面板不会列出所有设置。没有预设选项的列表和数值可使用 `omp config` 编辑，也可直接在 YAML 文件中编辑。

## 在 shell 中更改设置

进入要纳入其项目设置的目录，然后运行 `omp config`。

| 命令 | 功能 |
|---|---|
| `omp config list` | 输出所有设置，以及各自的生效值和类型或允许值。 |
| `omp config list --scope global` | 仅输出全局文件中设置的值。要查看项目文件中的设置，请使用 `--scope project`。 |
| `omp config get <key>` | 输出单项设置的生效值。 |
| `omp config set <key> <value>` | 将一个值保存到全局配置。 |
| `omp config reset <key>` | 从全局配置中移除该键，以便使用默认值或其他层提供的值。 |
| `omp config path` | 输出 `config.yml` 所在的目录。 |

将 `--json` 添加到 `list`、`get`、`set` 或 `reset`，即可获得机器可读的输出。不指定操作的 `omp config` 等同于 `omp config list`。

键使用以点分隔的完整路径：应写成 `theme.dark`，而不是 `theme`。值会根据设置的类型解析：

| 类型 | 传入的值 |
|---|---|
| 开/关 | `true`、`false`、`yes`、`no`、`on`、`off`、`1` 或 `0` |
| 数值 | 直接填写数字 |
| 选项 | `omp config list` 为该键显示的选项之一 |
| 列表 | JSON 数组，例如 `omp config set disabledProviders '["ollama"]'` |
| 映射 | JSON 对象，例如 `omp config set tools.approval '{"bash":"prompt"}'` |
| 文本 | 该行的剩余内容 |

`set` 和 `reset` 始终写入全局文件。如果生效值仍由项目文件、叠加配置或环境变量提供，`set` 会指出具体来源。

> **注意：** `omp config list` 会遮盖已保存的凭据。`omp config get` 会原样输出你查询的单个值，不做遮盖。

## 设置的存放位置

| 作用域 | 位置 | 写入方式 |
|---|---|---|
| 全局 | `~/.omp/agent/config.yml` | `/settings`、`omp config set`、`omp config reset` 或你的编辑器 |
| 配置档案 | `~/.omp/profiles/<name>/agent/config.yml` | 在 `omp --profile <name>` 下运行相同的命令 |
| 项目 | 启动 omp 的目录中的 `.omp/config.yml` | 你的编辑器 |
| 单次运行 | 通过 `--config <file>` 传入的任意 YAML 文件 | 不保存 |
| 单次运行 | 命令行标志，例如 `--approval-mode` 和 `--motion` | 不保存 |

这些文件使用纯 YAML 格式。以点分隔的键会写成嵌套映射：

```yaml
# ~/.omp/agent/config.yml
theme:
  dark: titanium
tools:
  approvalMode: write
defaultThinkingLevel: medium
```

配置档案是一套独立的配置，拥有自己的设置、登录状态和会话。它会替代全局作用域，而不会继承全局设置。要查看某个配置档案，请将标志放在命令前：`omp --profile work config list`。

## 哪个值会生效

按优先级从低到高排列：

1. 内置默认值
2. 全局配置（或当前使用的配置档案中的配置）
3. 项目配置
4. 通过 `--config` 指定的叠加配置文件，按指定顺序应用
5. 设置所声明的环境变量
6. 本次运行的命令行标志

各层按键合并。列表是例外：较高层的列表会替换较低层的列表，而不是在其基础上追加。

```yaml
# ~/.omp/agent/config.yml
tools:
  approvalMode: write
disabledProviders: [anthropic, openai]

# <repo>/.omp/config.yml
tools:
  approval:
    bash: prompt
disabledProviders: [groq]
```

在该仓库中，`tools.approvalMode` 仍为 `write`，bash 会先请求批准，只有 `groq` 被禁用。有三个规则列表的处理方式不同：`bash.patterns`、`bashInterceptor.patterns` 和 `toolInterceptor.rules` 中的项目条目会排在全局条目前面，而不是替换它们。

## 大多数人会更改的设置

下表中的默认值均为内置值。`omp config get <key>` 会显示当前对你生效的值。

### 模型与思考

| 设置 | 默认值 | 功能 |
|---|---|---|
| `modelRoles` | 未设置 | 将 `default`、`smol` 或 `slow` 等角色映射到模型。参见[模型与角色](/docs/roles)。 |
| `defaultThinkingLevel` | `high` | 控制支持思考的模型的推理程度。 |
| `hideThinkingBlock` | `false` | 隐藏回复中的思考块。 |
| `disabledProviders` | `[]` | 即使已登录，也将这些服务提供商排除在模型选择范围之外。 |
| `advisor.enabled` | `false` | 配对第二个模型来审查每个轮次。参见[顾问](/docs/advisor)。 |

### 审批与安全

| 设置 | 默认值 | 功能 |
|---|---|---|
| `tools.approvalMode` | `yolo` | 控制哪些工具调用无需批准即可运行：`always-ask`、`always-ask-cached`、`write` 或 `yolo`。参见[工具审批](/docs/approvals)。 |
| `tools.approval` | 空 | 针对单个工具的覆盖设置，例如 `bash: prompt`。 |
| `secrets.enabled` | `false` | 在将内容发送给服务提供商之前，遮盖已配置的机密信息和形似凭据的文本。参见[凭据与机密信息](/docs/secrets)。 |

### 输入与会话行为

| 设置 | 默认值 | 功能 |
|---|---|---|
| `steeringMode` | `one-at-a-time` | 控制你在轮次进行期间发送的消息如何投递：`one-at-a-time` 或 `all`。 |
| `followUpMode` | `one-at-a-time` | 控制轮次结束后如何投递排队的后续消息。 |
| `interruptMode` | `immediate` | 控制引导消息是中断正在运行的工具（`immediate`），还是等待（`wait`）。 |
| `doubleEscapeAction` | `rewind` | 控制按两次 Escape 键时执行的操作：`rewind`、`tree` 或 `none`。 |
| `tui.vimMode` | `false` | 在提示词输入区启用 Vim 风格的编辑。 |
| `composer.predictions` | `true` | 以淡色文字的形式为你的下一条消息提供建议。 |
| `completion.notify` | `on` | 在轮次结束或计划就绪时通知你。 |
| `autoResume` | `false` | 启动时重新打开当前目录中最近的会话。 |
| `plan.defaultOnStartup` | `false` | 以计划模式启动每个会话。 |
| `startup.quiet` | `false` | 跳过欢迎界面和启动消息。 |
| `update.auto` | `false` | 启动时在后台安装更新。 |

### 外观

| 设置 | 默认值 | 功能 |
|---|---|---|
| `theme.dark` | `titanium` | 在深色终端背景下使用的主题。 |
| `theme.light` | `light` | 在浅色终端背景下使用的主题。 |
| `symbolPreset` | `unicode` | 图标集：`unicode`、`nerd` 或 `ascii`。 |
| `statusLine.preset` | `default` | 状态行布局。参见[主题与状态行](/docs/themes)。 |
| `tui.screen` | `inline` | `inline` 在 shell 提示符下方绘制界面；`fullscreen` 接管整个终端。 |
| `display.toolActivity` | `detailed` | 工具调用在会话记录中的显示方式：`detailed`、`concise` 或 `hidden`。 |
| `tui.motion` | `full` | 动画级别：`full`、`reduced` 或 `none`。 |
| `terminal.showImages` | `true` | 在终端中内嵌显示图像。 |

### 上下文与记忆

| 设置项 | 默认值 | 作用 |
|---|---|---|
| `compaction.enabled` | `true` | 对话变得很大时自动压缩。参见[上下文与压缩](/docs/context)。 |
| `compaction.thresholdPercent` | `-1` | 触发压缩的上下文窗口百分比。`-1` 会让 omp 自行决定。 |
| `memory.backend` | `off` | omp 在会话之间保存记忆的位置。参见[记忆](/docs/memory)。 |
| `contextFiles.extra` | `[]` | 要加载的额外指令文件名，例如 `AGENTS.local.md`。参见[上下文文件](/docs/context-files)。 |

### 工具和智能体

| 设置项 | 默认值 | 作用 |
|---|---|---|
| `edit.mode` | `hashline` | 模型使用的编辑工具变体。 |
| `lsp.enabled` | `true` | 语言服务器：写入后运行诊断，并提供 `lsp` 工具。 |
| `lsp.formatOnWrite` | `false` | omp 写入文件后对其进行格式化。 |
| `web_search.enabled` | `true` | 网络搜索工具。 |
| `github.enabled` | `false` | GitHub 工具。 |
| `computer.enabled` | `false` | 桌面控制。参见[桌面控制](/docs/computer)。 |
| `task.maxRecursionDepth` | `1` | 子智能体可运行的代数。`0` 会关闭子智能体。 |

## 查找其他设置

上面的表格只列出了部分设置。要查找其余设置：

- 在 `/settings` 中搜索。每行都有说明。
- 运行 `omp config list` 并筛选结果：`omp config list | grep -i compaction`。
- 如果要查看每个键及其类型和说明，请运行 `omp config list --json`。

功能页面会在所控制行为的旁边说明其自身设置。键盘快捷键不是设置；参见[按键绑定](/docs/keybindings)。

## 在一个项目中使用不同的设置

在启动 omp 的目录中创建 `.omp/config.yml`：

```yaml
# <repo>/.omp/config.yml
modelRoles:
  default: anthropic/claude-sonnet-4-5

tools:
  approvalMode: write

compaction:
  thresholdPercent: 80
```

omp 只会读取你启动它所在目录中的项目设置。它不会搜索父目录。

不要将凭据放入已提交的项目文件中。请使用登录、环境变量或未跟踪的覆盖文件。

如果不使用项目文件，想按目录调整列表，可为 `disabledProviders` 或 `enabledModels` 添加带有 `path` 的条目：

```yaml
# ~/.omp/agent/config.yml
disabledProviders:
  - ollama                     # everywhere
  - path: ~/clients/acme
    providers: [openai]        # only under this directory
```

## 为单次运行试用设置

使用 `--config` 传入 YAML 文件。它只会应用于本次运行，且不会保存。

```sh
omp --config ./ci.yml "diagnose this failure"
omp --config ./base.yml --config ./experiment.yml
```

后面的文件优先级高于前面的文件。覆盖文件必须存在，且必须是 YAML 映射，否则 omp 会在启动时停止。脚本也可以将 `PI_CONFIG_FILES` 设置为路径列表；这些文件会在任何 `--config` 文件之前加载。

## 编辑何时生效

正在运行的交互式会话会监视全局文件、项目文件和所有覆盖文件。在编辑器中或通过另一个终端中的 `omp config set` 所做的更改，会在短暂延迟后应用到会话。如果编辑后的文件无效，omp 会保留该文件上一次有效的值，并记录警告。

有些操作只会在启动时执行，例如加载扩展。如果某项设置的更改看似没有效果，请重启 omp。

## 故障排除

| 现象 | 解决方法 |
|---|---|
| 项目值没有生效。 | 在包含 `.omp/config.yml` 的目录中启动 omp。然后在该目录运行 `omp config get <key>`，查看当前生效的值。 |
| `omp config set` 打印出 **项目设置会覆盖此处的值；请在该处编辑或删除它，才能应用已保存的值。** | 项目文件设置了相同的键。请编辑 `.omp/config.yml`。 |
| `omp config set` 提示某个环境变量覆盖了该值。 | 取消设置它所指出的变量，或接受该变量在此 shell 中优先生效。 |
| 项目中的列表使全局配置中的列表消失了。 | 项目列表替换了全局列表。请在项目文件中重复添加仍要保留的条目。 |
| `Unknown setting: <key>` | 运行 `omp config list` 并复制完整的点分隔键。 |
| 值被拒绝。 | 使用该键支持的值之一。命令行中的列表和映射必须是有效的 JSON。 |
| omp 启动时停止，并报告一个以 `.broken-` 结尾的文件和一个数字。 | 你的 `config.yml` 不是有效的 YAML。omp 已将其移到别处。修复副本并将其移回 `config.yml`。 |
| `omp config set` 更改了错误的配置。 | 它会写入当前活动配置文件。运行 `omp config path` 查看该文件所在的目录。 |

## 相关内容

- [扩展 omp 的方式](/docs/extend)：当设置不够用且你需要指令、技能或插件时
- [模型与角色](/docs/roles)：为每个角色选择模型
- [工具审批](/docs/approvals)：决定哪些操作可以不经询问直接运行
- [环境变量](/docs/env)：覆盖或重新定位设置的变量
