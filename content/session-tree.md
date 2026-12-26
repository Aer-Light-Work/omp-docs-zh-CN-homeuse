每个 omp 会话都是一棵树，而不是一份线性对话记录。当你退回到较早的消息并尝试另一个方向时，omp 会将原路径完整地保留在新路径旁边，让你可以放心尝试，而不丢失先前的工作。

要查看当前会话文件并跳转到其中的任意位置，请运行：

```text
/tree
```

## 回退、分支、树形导航，还是派生？

根据你想要的是新会话文件还是同一文件内的分支来选择命令：

| 你想要… | 使用 | 结果 |
| --- | --- | --- |
| 在**新会话**中回退到较早的轮次，保持当前会话不变 | `/rewind`（别名 `/branch`），或在输入框为空时按两次 `Escape` | 打开全屏对话记录回退选择器；创建截至所选位置的新会话。如果选中的是用户提示词，则将其恢复到编辑器中，并显示带有 **Undo** 操作的浮动提示。 |
| 在**同一会话文件内**切换路径或尝试其他方向 | `/tree` | 打开树形导航器，在当前会话中移动活动端点，同时将所有分支保留在同一张树形图中。 |
| 立即克隆整个当前会话，作为检查点 | `/fork` | 将当前会话（包括树和制品）复制到新会话，并立即切换过去。 |
| 在新的终端窗格或窗口中并排打开派生会话 | `/fork pane`、`/fork window` 或 `/fork tab` | 派生当前会话，并在终端复用器或 [Tern](/docs/tern) 的新窗格或窗口中打开副本。 |

输入框为空时，按两次 `Escape` 的行为由 `doubleEscapeAction` 决定：`rewind`（默认）、`tree` 或 `none`。可在 `/settings` 的 **Interaction → Input** 下更改此设置。

## 回退对话记录（`/rewind` 或 `/branch`）

运行 `/rewind`（或 `/branch`），或在输入框为空时按两次 `Escape`。回退选择器会用实际的对话记录卡片展示你的分支，让你准确看出是从哪里开始出了问题。

- `Up` / `Down`：逐条浏览用户提示词和助手回复。
- `Left` / `Right`：在用户轮次之间跳转；如果某个轮次存在分叉，则可移入同级分支所在的列。
- `Ctrl+O`：就地展开或折叠工具卡片。
- `f`：按关键词筛选轮次（会加载完整的分支历史）。
- `a`：加载所有更早的历史记录（打开较长的分支时，初始仅加载最近约 600 条条目）。
- `Enter`：从高亮位置创建新会话。

选择一条**用户提示词**会在新会话中保留该提示词**之前**的所有内容，并将该提示词（连同图片附件）恢复到输入框中，以便修改后重新发送。选择一条**助手回复**则会将你定位到该回复之后，输入框保持为空。

如果原会话已保存到磁盘，回退确认的浮动提示会提供 **Undo** 操作，让你直接跳回原会话。之后也可以使用 `/resume` 重新打开原会话。

## 在当前会话中浏览分支（`/tree`）

`/tree` 将整个会话显示为一棵由父子条目组成的树。

```text
• You: Investigate the failing build
  • Assistant: The failure starts in authentication
    ├─ • You: Patch the token refresh path
    │    • Assistant: Tests now pass
    └─ [baseline] You: First check whether the cache is stale
         Assistant: The cache is healthy
```

- **当前活动路径**上的每个条目都用圆点（`•`）标记。
- 标签（`[baseline]`）可用作书签，方便以后跳转。
- 层级很深时会自动压缩缩进，确保消息文本清晰可读。

### 按下 `Enter` 会发生什么

- **用户消息**：将活动端点移到该消息之前，并将其文本和图片附件恢复到空白输入框中。提交后会在原轮次旁创建一个同级分支。
- **助手消息或其他条目**：直接定位到该条目，输入框保持为空，下一条提示词将从这里继续。
- **先前对 `ask` 问题的回答**：重新打开原问题表单；提交新回答会创建一个同级分支，同时保留旧回答。
- **当前端点**：关闭导航器并提示 **Already at this point**（但如果当前叶节点是对 `ask` 问题的回答，仍可重新作答）。

### 切换分支时携带上下文

当 `branchSummary.enabled` 为 `true`（默认值为 `false`）时，在 `/tree` 中按下 `Enter` 会询问如何处理即将离开的路径：

- **No summary**：仅使用所选路径上的上下文继续。
- **Summarize**：生成即将离开的路径的摘要，并附到新分支上。
- **Summarize with custom prompt**：告诉 omp 摘要应保留哪些内容。

按 `Shift+Enter` 可直接生成摘要并切换，无需等待询问（即使 `branchSummary.enabled` 为 `false` 也有效）。在生成摘要期间按 `Escape` 可取消并返回树状视图。

### 树形导航按键和筛选器

| 按键 | 作用 |
| --- | --- |
| `Up` / `Down` | 移动一个可见行（到达首尾后循环）。 |
| `Alt+Up` / `Alt+Down` | 跳转到上一个或下一个用户或助手轮次。 |
| `PageUp` / `PageDown`，或 `Left` / `Right` | 翻动一页。 |
| `Home` / `End` | 跳转到第一个或最后一个可见行。 |
| 输入文本（`Backspace` 用于删除） | 对可见的消息、标签、角色和工具片段执行模糊搜索。 |
| `Enter` | 切换到高亮条目。 |
| `Shift+Enter` | 为即将离开的路径生成摘要，然后切换。 |
| `Shift+L` | 为高亮条目添加、编辑或清除标签（搜索框为空时）。 |
| `Ctrl+O` / `Ctrl+Shift+O` | 向前或向后循环切换筛选器。 |
| `Alt+D`、`Alt+T`、`Alt+U`、`Alt+L`、`Alt+A` | 分别直接跳转到 `default`、`no-tools`、`user-only`、`labeled-only` 或 `all`。 |
| `Escape` / `Ctrl+C` | 如果有正在进行的搜索，先清除搜索；否则关闭 `/tree`。 |

你也可以在 `keybindings.yml` 中绑定 `app.tree.previousBranch` 和 `app.tree.nextBranch`（默认未绑定），以便在可见分支之间直接跳转。使用 `treeFilterMode` 设置初始筛选器（默认值为 `default`）。

## 派生为独立会话（`/fork`）

运行 `/fork` 会将整个当前会话（包括树、历史记录和制品）复制为一个新保存的会话，并立即切换过去。与 `/rewind` 不同，`/fork` 不会要求你选择较早的轮次，而是直接为当前位置创建快照。

- `/fork`：克隆会话并在当前终端中切换过去。
- `/fork pane`：克隆会话并在新窗格中打开。
- `/fork window`（或 `/fork tab`）：克隆会话并在新窗口或标签页中打开。
- `omp --fork <session-id-or-jsonl>`：在 shell 中将已保存的会话派生到当前项目。

`/fork` 要求会话已保存（使用 `--no-session` 时不可用），且无法在回复正在流式输出时运行。

## 压缩与误操作恢复

[压缩](/docs/context)会对一条路径上发送给模型的内容生成摘要，不会将树展平，也不会删除原有轮次。跳转到压缩边界之前的位置，即可从未经压缩的历史记录继续。

如果在 `/tree` 中跳错了位置，不会丢失任何内容：

1. 再次运行 `/tree`。
2. 搜索易于辨认的文本，或按 `Alt+L` 跳转到先前设置的标签。
3. 高亮原路径的端点，然后按 `Enter`。

## 设置

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `doubleEscapeAction` | `rewind` | 在空白输入框中按两次 `Escape` 时打开的内容：`rewind`、`tree` 或 `none`。 |
| `treeFilterMode` | `default` | 打开 `/tree` 时的初始筛选条件（`default`、`no-tools`、`user-only`、`labeled-only`、`all`）。 |
| `branchSummary.enabled` | `false` | 在 `/tree` 中使用 `Enter` 切换分支时，询问是否总结被放弃的分支。 |

## 相关内容

- [会话](/docs/sessions)：恢复、重命名、置顶、移动、导出和分享已保存的会话。
- [上下文与压缩](/docs/context)：压缩摘要与分支摘要的区别。
- [使用 omp](/docs/using)：日常引导、排队和提问插话。
- [键位绑定](/docs/keybindings)：绑定 `app.tree.previousBranch`、`app.tree.nextBranch` 和会话快捷键。
