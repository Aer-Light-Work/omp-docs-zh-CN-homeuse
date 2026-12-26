快捷键取决于当前焦点所在位置：提示词框、记录、选择器或对话框。本页按所在位置列出默认快捷键，然后介绍如何更改它们。

在会话中，`/hotkeys` 会显示同一份列表，并应用你设置的快捷键映射和你平台上的按键名称。

## 首先要记住的快捷键

| 按键 | 功能 |
|---|---|
| `Enter` | 发送提示词。 |
| `Shift+Enter`、`Ctrl+J`、`Alt+Enter` | 插入新行。 |
| `Esc` | 关闭菜单，或在 omp 工作时中断它。 |
| `Ctrl+Q`、`Ctrl+Enter` | 将后续消息排入队列，待当前轮次结束后发送。 |
| `Ctrl+O` | 展开或折叠工具输出。 |
| `Ctrl+R` | 搜索提示词历史记录。 |
| `Shift+Tab` | 循环切换思考级别。 |
| `Ctrl+P` | 在你的角色模型之间循环切换。 |
| `Ctrl+C` | 清除提示词。再次按下即可退出。 |
| `Ctrl+D` | 提示词为空时退出。 |

## 提示词框

**ID** 列显示用于重新映射快捷键的名称。标记为 *固定* 的行无法重新映射。

### 发送和引导

| 按键 | 功能 | ID |
|---|---|---|
| `Enter` | 发送提示词。 | *固定* |
| `Shift+Enter`、`Ctrl+J` | 插入新行。`Alt+Enter` 也可使用，且为固定快捷键。 | `tui.input.newLine` |
| `Ctrl+Q`、`Ctrl+Enter` | 将后续消息排入队列。 | `app.message.followUp` |
| `Alt+Up`、`Shift+Up` | 将队列中的上一条消息取回提示词框。 | `app.message.dequeue` |
| `Esc` | 关闭自动补全，或中断正在运行的轮次。 | `app.interrupt` |
| `Esc` `Esc` | 提示词为空时，回退到较早的消息。可通过 `doubleEscapeAction` 设置（`rewind`、`tree` 或 `none`）更改此行为。 | *固定* |
| `F5`、`Alt+R` | 重试上一个失败的轮次。 | `app.retry` |
| `Ctrl+C` | 清除提示词；再次按下即可退出。清除后按 `Up` 可恢复草稿。 | `app.clear` |
| `Ctrl+D` | 提示词为空时退出。提示词中有文本时，则删除下一个字符。 | `app.exit` |
| `Ctrl+Z` | 将 omp 挂起到后台。按 `fg` 恢复。 | `app.suspend` |

### 编辑文本

| 按键 | 功能 | ID |
|---|---|---|
| `Up`、`Down` | 移动光标。提示词为空时，浏览较早的提示词。 | `tui.editor.cursorUp`、`tui.editor.cursorDown` |
| `Left`、`Right`（`Ctrl+B`、`Ctrl+F`） | 移动一个字符。 | `tui.editor.cursorLeft`、`tui.editor.cursorRight` |
| `Alt+Left`、`Alt+Right`（`Ctrl+Left`、`Ctrl+Right`、`Alt+B`、`Alt+F`） | 移动一个单词。 | `tui.editor.cursorWordLeft`、`tui.editor.cursorWordRight` |
| `Home`、`Ctrl+A` | 移到行首。 | `tui.editor.cursorLineStart` |
| `End`、`Ctrl+E` | 移到行尾。 | `tui.editor.cursorLineEnd` |
| `Ctrl+W`、`Alt+Backspace`、`Ctrl+Backspace` | 删除前一个单词。 | `tui.editor.deleteWordBackward` |
| `Alt+D`、`Alt+Delete`、`Ctrl+Delete` | 删除后一个单词。 | `tui.editor.deleteWordForward` |
| `Ctrl+U` | 删除到行首。 | `tui.editor.deleteToLineStart` |
| `Ctrl+K` | 删除到行尾。 | `tui.editor.deleteToLineEnd` |
| `Ctrl+Y` | 粘贴回上次删除的文本。`Alt+Y` 可循环切换到更早删除的文本。 | `tui.editor.yank`、`tui.editor.yankPop` |
| `Ctrl+-` | 撤销。 | `tui.editor.undo` |
| `Ctrl+]` | 向前跳到你键入的下一个字符。`Ctrl+Alt+]` 向后跳。 | `tui.editor.jumpForward`、`tui.editor.jumpBackward` |
| `Ctrl+.` | 显示拼写建议。 | `tui.editor.spellingSuggestions` |
| `Tab` | 补全路径或接受高亮显示的建议。 | `tui.input.tab` |
| `Ctrl+G` | 在 `$VISUAL` 或 `$EDITOR` 中编辑草稿。 | `app.editor.external` |
| `Ctrl+R` | 搜索提示词历史记录。 | `app.history.search` |

### 复制和粘贴

| 按键 | 功能 | ID |
|---|---|---|
| `Ctrl+V` | 从剪贴板粘贴。如果是图像，则添加为附件；否则粘贴文本。在 macOS 上也可使用 `Cmd+V`，在 Windows 上也可使用 `Alt+V`。 | `app.clipboard.pasteImage` |
| `Ctrl+Shift+V`、`Alt+Shift+V` | 原样粘贴文本，不折叠大量粘贴的内容。 | `app.clipboard.pasteTextRaw` |
| `Alt+Shift+L` | 复制提示词当前所在行。 | `app.clipboard.copyLine` |
| `Alt+Shift+C` | 复制整个提示词。 | `app.clipboard.copyPrompt` |

### 用于启动操作的字符

以下字符需作为提示词的首字符输入，或在注明的位置内联输入。

| 输入 | 功能 |
|---|---|
| `/` | 打开[斜杠命令](/docs/slash)菜单。 |
| `!` | 运行 shell 命令。`!!` 运行命令时不会将输出添加到对话中。 |
| `$` | 在共享内核中运行 Python。`$$` 运行代码时不会将输出添加到对话中。 |
| `#` | 打开提示词操作：复制、撤销或移动光标。 |
| `#123` | 通过编号引用 GitHub issue 或拉取请求。 |

## 模型、思考和模式

| 按键 | 功能 | ID |
|---|---|---|
| `Ctrl+P` | 在你的角色模型（`slow`、`default`、`smol`）中向前循环切换。 | `app.model.cycleForward` |
| `Shift+Ctrl+P` | 向后循环切换。 | `app.model.cycleBackward` |
| `Alt+P` | 仅为此会话选择模型。 | `app.model.selectTemporary` |
| `Alt+M` | 打开模型选择器并分配角色。 | `app.model.select` |
| `Shift+Tab` | 循环切换思考级别。 | `app.thinking.cycle` |
| `Ctrl+T` | 显示或隐藏思考块。 | `app.thinking.toggle` |
| `Alt+Shift+P` | 切换计划模式。 | `app.plan.toggle` |

## 记录

| 按键 | 功能 | ID |
|---|---|---|
| `Ctrl+O` | 展开或折叠工具输出。 | `app.tools.expand` |
| `Ctrl+Shift+O` | 循环切换显示的工具活动详细程度：详细、简洁、隐藏。 | `app.tools.toggleVisibility` |
| `Alt+O` | 为屏幕上的链接添加标签，以便输入标签来选择链接。再次按下可浏览记录中的所有链接。 | `app.links.hint` |
| `Alt+L` | 重绘屏幕。 | `app.display.reset` |

以下按键在全屏模式（`tui.screen: fullscreen`）下有效。在默认的内联模式下，终端会滚动记录，而这些按键会转到提示词框。

| 按键 | 功能 | ID |
|---|---|---|
| `PageUp`、`PageDown` | 滚动一页。 | `app.transcript.pageUp`、`app.transcript.pageDown` |
| `Ctrl+Up`、`Ctrl+Down` | 滚动一行。`Ctrl+Shift+Up` 和 `Ctrl+Shift+Down` 也可使用。 | `app.transcript.lineUp`、`app.transcript.lineDown` |
| `Ctrl+Home`、`Ctrl+End` | 跳到开头，或跳到结尾并跟随新的输出。 | `app.transcript.top`、`app.transcript.bottom` |
| `Alt+PageUp`、`Alt+PageDown` | 跳到你发送的上一条或下一条提示词。 | `app.transcript.previousPrompt`、`app.transcript.nextPrompt` |
| `Alt+/` | 查找记录中的文本。 | `app.transcript.search` |
| `Alt+C`、`Ctrl+Shift+C`、`Cmd+C` | 复制所选文本。 | `app.transcript.copySelection` |

## 选择器和菜单

所有列表都使用相同的按键：命令菜单、模型选择器、设置和对话框。

| 按键 | 功能 | ID |
|---|---|---|
| `Up`、`Down` | 移动所选项。 | `tui.select.up`、`tui.select.down` |
| `PageUp`、`PageDown` | 移动一页。 | `tui.select.pageUp`、`tui.select.pageDown` |
| `Enter` | 确认。 | `tui.select.confirm` |
| `Esc`、`Ctrl+C` | 取消。 | `tui.select.cancel` |

输入文本可筛选大多数列表。

## 恢复会话选择器

这些按键适用于由 `/resume` 和 `omp --resume` 打开的会话列表。

| 按键 | 功能 | ID |
|---|---|---|
| `Enter` | 打开所选会话。 | `tui.select.confirm` |
| `Tab` | 在当前文件夹的会话和所有项目之间切换。 | *固定* |
| `F2` | 重命名所选会话。 | *固定* |
| `Alt+K` | 将所选会话固定到顶部。 | `app.session.pin` |
| `Alt+Shift+K` | 取消固定。 | `app.session.unpin` |
| `Backspace`、`Delete` | 删除所选会话，删除前会要求确认。正在输入搜索内容时，`Backspace` 会编辑搜索内容。 | `app.session.delete` |
| `Esc` | 关闭选择器。 | `app.interrupt` |

在会话树（`/tree`）中，`Alt+Up` 和 `Alt+Down` 可在轮次之间跳转，`Ctrl+O` 可循环切换筛选条件。参见[会话树](/docs/session-tree)。

## 问题和批准

| 按键 | 功能 | ID |
|---|---|---|
| `Ctrl+Enter`, `Ctrl+Q` | 批准待处理的工具调用。`Esc` 则拒绝该调用。 | `app.approval.approve` |
| `Alt+H` | 将 omp 中待回答的问题折叠为一行，或重新展开。 | `app.ask.hide` |
| `N`, `Alt+N` | 为高亮显示的回答添加备注。 | `app.ask.note` |

## 智能体

| 按键 | 功能 | ID |
|---|---|---|
| `Alt+A`, `Ctrl+S` | 打开 Agent Hub，也就是查看子智能体的界面。 | `app.agents.hub`, `app.session.observe` |
| `Left` `Left` | 提示词为空时，也会打开 Agent Hub。 | *固定* |
| `Alt+G` | 从当前会话的 `local://` 临时文件中选取一个，并在编辑器中打开。 | `app.local.open` |
| `Alt+I` | 将 `/btw` 回答中建议的后续问题发送到主会话。需要 `btw.inject` 设置。 | `app.btw.inject` |
| `Alt+S` | 将最新的轮次中插话（在 Tern 中则为 `/btw` 备注）折叠为一行，或重新展开。 | `app.btw.fold` |

## 语音

| 按键 | 功能 | ID |
|---|---|---|
| 按住 `Space` | 按住时录音，松开时转写。`stt.enabled` 开启时可用。轻按仍会输入一个空格。 | `app.stt.pushToTalk` |
| 未绑定 | 按一下即可开始或停止听写。 | `app.stt.toggle` |
| `Ctrl+L` | 启动或停止实时语音模式，效果与 `/live` 相同。 | `app.live.toggle` |

参见[语音](/docs/voice)。

## 更改快捷键

快捷键保存在单独的文件中，而不是设置文件中：

```text
~/.omp/agent/keybindings.yml
```

每行将上表中的一个 ID 映射到一个按键、一个按键列表或一个空列表：

```yaml
# One key
app.plan.toggle: f7

# Several keys
app.message.followUp: [ctrl+q, f6]

# Turn a shortcut off
app.history.search: []
```

重启 omp，然后运行 `/hotkeys` 检查结果。

- **重新映射会替换默认绑定。** 请列出要保留的所有按键。
- **按键名称不区分大小写。** 用 `+` 连接按键：`ctrl+p`、`alt+shift+p`、`shift+enter`。修饰键的顺序不影响结果。
- **修饰键**有 `ctrl`、`shift`、`alt` 和 `super`。在 macOS 上，`alt` 对应 Option，`super` 对应 Command。
- **命名按键**包括 `enter`、`escape`、`tab`、`space`、`backspace`、`delete`、`home`、`end`、`pageUp`、`pageDown`，方向键 `up` `down` `left` `right`，以及 `f1` 到 `f12`。`esc` 和 `return` 也可用。
- **不支持按键序列。** 一个快捷键由一次按键及其修饰键组成。
- **命名配置**先读取默认配置的文件，再读取自己的文件，后者逐行覆盖前者。

### 没有默认按键的快捷键

为这些操作绑定按键后，才能通过快捷键触发它们。

| ID | 功能 |
|---|---|
| `app.session.new` | 开始新会话。 |
| `app.session.resume` | 打开用于恢复会话的选择器。 |
| `app.session.tree` | 打开会话树。 |
| `app.session.fork` | 从当前会话创建分支。 |
| `app.tree.previousBranch`, `app.tree.nextBranch` | 在 `/tree` 中的分支之间跳转。 |
| `app.stt.toggle` | 开始或停止听写。 |
| `app.transcript.halfPageUp`, `app.transcript.halfPageDown` | 将全屏会话记录滚动半页。 |
| `app.transcript.selectLeft`, `selectRight`, `selectUp`, `selectDown`, `selectLineStart`, `selectLineEnd`, `clearSelection` | 使用键盘更改或清除全屏文本选区。每个 ID 都以 `app.transcript.` 开头。 |

示例：按键切换听写，而不是按住 `Space`。

```yaml
app.stt.pushToTalk: []
app.stt.toggle: ctrl+shift+s
```

## 在提示词中使用 Vim 按键

Vim 编辑默认关闭。在 `/settings` 中开启 **Vim Editing Mode**，或设置 `tui.vimMode: true`。之后，提示词输入区初始处于插入模式，按 `Esc` 可切换到普通模式。`Ctrl` 快捷键、`Enter` 和 `Tab` 在所有模式下仍然可用。

## 排查快捷键失效问题

| 现象 | 解决方法 |
|---|---|
| 按 `Shift+Enter` 会发送而不是换行 | 你的终端没有上报该按键。请使用 `Ctrl+J` 或 `Alt+Enter`。 |
| 在 Windows Terminal 中按 `Ctrl+Enter` 没有反应 | 请使用 `Ctrl+Q`。 |
| 在 Windows 上按 `Ctrl+V` 无法粘贴图片 | 终端拦截了该按键。请使用 `Alt+V`。 |
| 在 macOS 的“终端”中按 `Alt+Up` 没有反应 | “终端”使用 Option 键输入特殊字符。请使用 `Shift+Up`。 |
| 重新映射未生效 | 确认 `keybindings.yml` 文件位于 `~/.omp/agent` 中、ID 与上表中的条目完全一致，并且已重启 omp。 |
| 按键触发了其他操作 | 焦点在其他界面上。按 `Esc` 关闭该界面后重试。 |
| omp 始终收不到按键 | 该按键被终端、终端复用器或桌面环境占用。请更改那里的绑定，或在 omp 中改用其他按键。 |

## 相关内容

- [斜杠命令](/docs/slash)：用于执行相同操作的命令
- [使用 omp](/docs/using)：提示词、会话记录和引导轮次
- [设置](/docs/settings)：本文提到的设置，例如 `tui.screen` 和 `tui.vimMode`
- [语音](/docs/voice)：设置听写和实时语音
