主题决定 omp 绘制的所有内容的颜色：文本、边框、Markdown、语法高亮、差异和状态栏。它还可以更改 omp 用于图标和按键提示的符号。状态栏是提示词旁边的一排区段，显示模型、路径、Git 状态、上下文用量和费用。

## 选择主题

运行 `/settings`，打开 **Appearance**，然后选择 **Dark Theme** 或 **Light Theme**。在列表中移动时会预览各个主题。按 `Enter` 保留当前预览的主题，或按 `Esc` 返回之前的主题。

omp 保留两个主题槽位，并使用与终端背景匹配的那个。终端在深色和浅色之间切换时，omp 也会随之切换。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `theme.dark` | `titanium` | 用于深色终端背景的主题。 |
| `theme.light` | `light` | 用于浅色终端背景的主题。 |
| `symbolPreset` | `unicode` | 符号集：`unicode`、`nerd`（需要 Nerd Font）或 `ascii`。 |
| `colorBlindMode` | `false` | 用蓝色而非绿色显示差异中的新增内容。 |
| `tui.colorfulMarkdown` | `true` | 使用终端调色板中的颜色为标题、粗体、斜体和行内代码着色。 |

也可以在 `~/.omp/agent/config.yml` 中设置这些选项：

```yaml
theme:
  dark: dark-catppuccin
  light: light-solarized
```

omp 随附约一百个主题，包括 `dark-dracula`、`dark-nord`、`dark-gruvbox`、`dark-tokyo-night`、`light-github` 和 `dark-terminal`，其中最后一个使用终端自身的配色。`/settings` 中的列表是完整目录。

如果 omp 无法判断终端背景是深色还是浅色，就会使用深色主题槽位。

## 编写自己的主题

自定义主题是 `~/.omp/agent/themes/` 中的一个 JSON 文件。去掉 `.json` 后的文件名就是主题名称。如果使用命名配置档案，文件夹为 `~/.omp/profiles/<name>/agent/themes/`。

将以下内容保存为 `~/.omp/agent/themes/ink.json`：

```json
{
  "name": "ink",
  "vars": {
    "fg": "#e6edf3",
    "muted": "#8b949e",
    "dim": "#6e7681",
    "accent": "#79c0ff",
    "green": "#56d364",
    "red": "#ff7b72",
    "yellow": "#e3b341",
    "purple": "#d2a8ff",
    "panel": "#161b22",
    "selected": "#26364a",
    "border": "#30363d"
  },
  "colors": {
    "accent": "accent",
    "border": "border",
    "borderAccent": "accent",
    "borderMuted": "border",
    "success": "green",
    "error": "red",
    "warning": "yellow",
    "muted": "muted",
    "dim": "dim",
    "text": "fg",
    "thinkingText": "muted",

    "selectedBg": "selected",
    "userMessageBg": "panel",
    "customMessageBg": "panel",
    "toolPendingBg": "panel",
    "toolSuccessBg": "#14251a",
    "toolErrorBg": "#2d1719",
    "statusLineBg": "panel",

    "userMessageText": "fg",
    "customMessageText": "fg",
    "customMessageLabel": "accent",
    "toolTitle": "fg",
    "toolOutput": "muted",

    "mdHeading": "accent",
    "mdLink": "accent",
    "mdLinkUrl": "muted",
    "mdCode": "yellow",
    "mdCodeBlock": "fg",
    "mdCodeBlockBorder": "border",
    "mdQuote": "muted",
    "mdQuoteBorder": "border",
    "mdHr": "border",
    "mdListBullet": "accent",

    "toolDiffAdded": "green",
    "toolDiffRemoved": "red",
    "toolDiffContext": "muted",

    "syntaxComment": "muted",
    "syntaxKeyword": "purple",
    "syntaxFunction": "accent",
    "syntaxVariable": "fg",
    "syntaxString": "green",
    "syntaxNumber": "yellow",
    "syntaxType": "accent",
    "syntaxOperator": "red",
    "syntaxPunctuation": "muted",

    "thinkingOff": "dim",
    "thinkingMinimal": "muted",
    "thinkingLow": "accent",
    "thinkingMedium": "green",
    "thinkingHigh": "yellow",
    "thinkingXhigh": "purple",
    "bashMode": "green",
    "pythonMode": "yellow",

    "statusLineSep": "dim",
    "statusLineModel": "purple",
    "statusLinePath": "accent",
    "statusLineGitClean": "green",
    "statusLineGitDirty": "yellow",
    "statusLineContext": "accent",
    "statusLineSpend": "muted",
    "statusLineStaged": "green",
    "statusLineDirty": "yellow",
    "statusLineUntracked": "red",
    "statusLineOutput": "fg",
    "statusLineCost": "yellow",
    "statusLineSubagents": "purple"
  }
}
```

然后打开 `/settings`，在 **Dark Theme** 下选择 `ink`。

自定义主题处于启用状态时，omp 会监视其文件。保存有效的更改后，屏幕会重绘。如果保存的文件无效，omp 会保留上一次成功加载的版本。

### 颜色值

上面 `colors` 中的每个键都是必需的。每个值都可以是以下之一：

| 值 | 含义 |
|---|---|
| `"#RRGGBB"` | RGB 颜色。 |
| `0` 到 `255` 之间的数字 | 终端 256 色调色板中的颜色。 |
| `vars` 中的名称 | 该变量的值。变量可以引用其他变量。 |
| `""` | 终端的默认前景色或背景色。 |

以下键是可选的：

| 键 | 省略时的行为 |
|---|---|
| `assistantMessageText` | 助手的正文使用终端的默认文本颜色。 |
| `mdExtensionLink` | omp 会根据 `mdLink` 生成一个较柔和的颜色。 |
| `thinkingMax` | 使用 `thinkingXhigh`。 |
| `btwMode` | 使用 `accent`。 |
| `subagent1` 到 `subagent6` | omp 会为子智能体名称选用与主题有对比度的颜色。 |

自定义主题不能与随附主题同名。如果同名，以随附主题为准。

## 覆盖符号

主题可以选择一套符号预设，也可以替换单个符号。在 `colors` 旁添加一个 `symbols` 块：

```json
{
  "symbols": {
    "preset": "unicode",
    "overrides": {
      "key.esc": "esc",
      "key.enter": "↵",
      "mention.file": "▪",
      "status.success": "ok"
    },
    "spinnerFrames": [".", "o", "O", "o"]
  }
}
```

| 键组 | 更改的内容 |
|---|---|
| `key.*` | 按键提示中的字形：`key.esc`、`key.enter`、`key.tab`、`key.space`、`key.backspace`、`key.delete`、`key.up`、`key.down`、`key.left`、`key.right`、`key.ctrl`、`key.alt`、`key.shift`、`key.super`，以及按键之间的 `key.joiner`。 |
| `mention.*` | `@` 提及菜单和提及标签中的图标：`mention.file`、`mention.folder`、`mention.model`、`mention.agent`、`mention.session`、`mention.git`、`mention.diff`、`mention.branch`、`mention.commit`、`mention.tag`、`mention.issue`、`mention.pr`、`mention.integration`、`mention.ssh`、`mention.peer`。 |
| `status.*`、`nav.*`、`tree.*`、`icon.*`、`tool.*` | 状态标记、光标、树形连线和图标。 |
| `boxRound.*`、`boxSharp.*` | 边框的角、边和交接点。 |

omp 会忽略无法识别的键。如果设置了 `symbolPreset`，它会覆盖主题的 `preset`。

## 配置状态栏

运行 `/settings`，打开 **Appearance**，然后选择一个 **Status Line Preset**：

| 预设 | 显示内容 |
|---|---|
| `default` | 模型、路径、Git 状态、上下文和费用。 |
| `minimal` | 路径和 Git 状态。 |
| `compact` | 模型、Git 状态、费用和上下文。 |
| `full` | 所有常用区段，包括令牌计数、用量限制和时间。 |
| `nerd` | 最详尽的信息，带有 Nerd Font 图标。 |
| `ascii` | 不使用特殊字符。 |
| `custom` | 你列出的区段。 |

要自定义状态栏，请将预设设为 `custom`，并列出两侧各自的区段：

```yaml
statusLine:
  preset: custom
  leftSegments: [model, path, git, pr]
  rightSegments: [session_name, usage, cost, context_pct]
  segmentOptions:
    model:
      showProvider: true
    path:
      abbreviate: false
```

可用区段：`pi`、`status`、`model`、`mode`、`path`、`git`、`pr`、`subagents`、`token_in`、`token_out`、`token_total`、`token_rate`、`cost`、`context_pct`、`context_total`、`time_spent`、`time`、`session`、`session_name`、`hostname`、`cache_read`、`cache_write`、`cache_hit`、`cache`、`usage`、`collab`、`stream`、`vim`、`tree`。

部分区段可在 `statusLine.segmentOptions` 下配置选项：

| 选项 | 默认值 | 作用 |
|---|---|---|
| `model.showProvider` | `false` | 在模型名称前加上其服务提供商，例如 `anthropic/Opus 4.8`。 |
| `model.display` | `name` | `name` 显示显示名称，`id` 显示确切的模型 ID，`full` 同时显示两者。 |
| `model.maxLength` | 无 | 将较长的模型标签截断到指定列数。 |
| `path.abbreviate` | `true` | 将你的主目录简写为 `~`。 |
| `usage.showResetCredits` | `true` | 在用量限制旁显示已保存的重置次数徽标。 |
| `pi.showProfile` | `true` | 在 omp 标记上注明当前使用的配置档案名称。 |

其他状态栏设置：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `statusLine.separator` | `powerline-thin` | 区段之间的分隔符：`powerline`、`powerline-thin`、`slash`、`pipe`、`block`、`none` 或 `ascii`。Powerline 样式需要 Nerd Font。 |
| `statusLine.sessionAccent` | `true` | 用会话颜色为提示词边框和状态栏着色。 |
| `statusLine.transparent` | `false` | 使用终端背景，而不是主题的 `statusLineBg`。 |
| `statusLine.compactThinkingLevel` | `true` | 在模型名称上用图标而非文本显示思考级别。 |
| `statusLine.showHookStatus` | `true` | 在状态栏下方显示扩展发出的状态消息。 |
| `composer.shape` | `band` | 提示词和状态栏的布局。在 `/settings` 的 **Composer Shape** 下选择一种布局。 |

## 主题加载失败时

如果所选主题不存在或无效，omp 会使用内置的 `dark` 主题，并显示一条说明原因的警告：

**无法加载主题“ink”；改用“dark”。** 后面会附上错误信息。

修复文件，或在 `/settings` 中选择其他主题。

## 故障排查

| 现象 | 解决方法 |
|---|---|
| 列表中没有你的主题 | 将文件直接放在 `~/.omp/agent/themes/` 中，使用 `.json` 扩展名，然后关闭并重新打开 `/settings`。omp 不会从项目文件夹读取主题。 |
| 显示的主题与你选择的不同 | 你设置了终端当前未使用的主题槽位。请同时设置 **Dark Theme** 和 **Light Theme**。 |
| 警告列出了缺失的颜色 | 添加上面示例中的所有必需键。 |
| 警告提示颜色或变量无效 | 使用 `#RRGGBB`、`0` 到 `255` 之间的数字、`""`，或在 `vars` 中定义的名称。检查变量是否相互引用。 |
| 保存文件后屏幕没有重绘 | 先选择该主题。omp 只监视当前启用的自定义主题。 |
| 分隔符或图标显示为方框 | 你的字体缺少相应字形。将 `symbolPreset` 设为 `unicode` 或 `ascii`，并将 `statusLine.separator` 设为 `slash` 或 `pipe`。 |

## 相关内容

- [设置](/docs/settings)：`config.yml` 的存放位置和编辑方法。
- [使用 omp](/docs/using)：提示词和转录文本中主题颜色的使用方式。
- [键位绑定](/docs/keybindings)：更改 `key.*` 符号所标注的按键。
