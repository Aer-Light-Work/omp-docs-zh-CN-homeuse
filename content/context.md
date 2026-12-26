每个模型的上下文窗口都是有限的。在长会话中，读取的文件、命令输出和对话轮次最终会填满窗口。默认启用自动压缩，因此 omp 无需手动干预即可继续工作。

你可以随时查看当前用量和生效的压缩阈值：

```text
/context
```

如果会话已经进行过压缩，状态栏中的上下文用量指示器也会显示压缩次数。

## 哪些内容会占用上下文

当前上下文窗口包含：

- 系统提示词、已加载的上下文文件（`AGENTS.md`、`CLAUDE.md`），以及已启用的工具和技能列表。
- 对话消息、工具调用和推理块。
- 工具输出——文件内容、命令日志和搜索结果。
- 附加的图像（如果运行过 `snapcompact`，还包括位图归档帧）。

如果服务提供商提供了更大的标称上下文窗口（可能需要支付更高费用），可切换 `/extended-context [on|off|status]` 或设置 `extendedContext: true`（默认值为 `false`）来启用。

## 自动压缩的工作原理

在调用压缩方法前，omp 会自动裁剪重复读取的文件的旧副本（`compaction.supersedeReads`，默认值为 `true`），并省略已处理且没有有用内容的结果，例如空搜索结果或等待超时的结果（`compaction.dropUseless`，默认值为 `true`）。

如果用量仍超过触发阈值，omp 会按顺序尝试 `compaction.methodOrder` 中的方法；如果某个方法不可用或执行失败，就尝试下一个。默认顺序为：

1. `remote`：当前路由支持时，使用服务提供商原生的服务端压缩。
2. `handoff`：在后台利用已预热的提示词缓存，生成结构化的续接简报，涵盖目标、决策、进展和后续步骤。
3. `snapcompact`：在本地将较早的历史记录归档为高密度位图，供支持视觉的模型使用，无需发起摘要请求。
4. `shake`：不调用模型，将符合条件的大体积工具输出和大型内容块替换为简短、可恢复的 `local://N.log` 转存引用。
5. `soft`：在本地使用模型总结较早的历史记录。

无论哪种方法成功，omp 都会原样保留最近的轮次（目标保留量由 `compaction.keepRecentTokens` 指定，默认值为 `20000`），仅替换模型当前上下文窗口中较早的历史记录。常规压缩绝不会删除已保存的会话历史记录——仍可在[会话树](/docs/session-tree)中浏览较早的轮次。

### 当前触发规则

- **默认规则（`thresholdPercent: -1`、`thresholdTokens: -1`）**：omp 在用量达到**当前模型的上下文窗口容量减去预留量所得的阈值（上限为 690,000 个 token）**时进行压缩。因此，对于上下文窗口容量为 100 万个 token 的模型，默认在 69 万个 token 时就会压缩，而不会等到 100 万。
- **预留量**：未设置 `compaction.reserveTokens` 时，omp 按 16,384 个 token 和窗口容量的 15% 中较大的一项预留空间（较小的窗口按比例预留）。
- **显式覆盖**：`compaction.thresholdTokens`（固定 token 数）优先于 `compaction.thresholdPercent`。`compaction.modelThresholds` 中的模型专属条目（也可在 `/models` 中编辑）在精确匹配 `provider/model-id` 或匹配 `provider/*` 前缀时覆盖全局阈值。
- **检查时机**：某个轮次使用量超过阈值后、长时间工具循环中的安全轮次内边界处（`compaction.midTurnEnabled: true`）、从上下文溢出或输出不完整中恢复时（随后自动重试），也可选择在空闲时检查（`compaction.idleEnabled: false`）。

默认情况下，`compaction.asyncEnabled: true` 会在用量即将达到阈值时提前准备符合条件的摘要，以缩短暂停时间；`compaction.autoContinue: true` 则会在轮次结束后因达到阈值而执行的压缩完成时自动继续。

### 屏幕上会显示什么

压缩期间，omp 会显示状态指示器；按 `Escape` 可取消压缩。完成后，对话记录中会出现一条细分隔线（例如 `soft-compacted`、`remote-compacted` 或 `handed-off`），并显示减少的 token 数。压缩前的轮次默认折叠在分隔线后（`display.collapseCompacted: true`）；按 `Ctrl+O` 可展开并阅读摘要。

## 手动恢复：`/compact`、`/handoff` 和 `/shake`

根据遇到的问题，选择影响最小的命令：

| 情况 | 命令 | 执行结果 |
| --- | --- | --- |
| 你想腾出更多空间，或想引导压缩保留哪些内容 | `/compact [focus]` | 使用 `compaction.methodOrder` 压缩较早的上下文（必要时回退到 `soft`），插入分隔线，并等待你的下一条提示词。 |
| 你想为本次压缩指定一种方法 | `/compact <soft\|remote\|snapcompact\|handoff> [focus]` | 运行该方法一次，不更改已保存的设置（`snapcompact` 不接受重点说明）。 |
| 你即将进入新阶段，需要一份结构化简报 | `/handoff [focus]` | `/compact handoff` 的别名：在后台生成结构化的续接简报，并**就地压缩当前会话**。 |
| 体积过大的命令日志、图像或推理内容挤占了窗口空间 | `/shake [elide\|images\|thinking]` | 就地移除选定的大体积内容，不总结对话。 |
| 你想在同一会话中从空白上下文重新开始 | `/clear` | 就地清除当前对话上下文，同时保留会话 ID 和会话文件。 |

轮次正在流式输出时，可以用后续消息快捷键（`Ctrl+Q` 或 `Ctrl+Enter`）将 `/compact` 加入队列，以便在智能体交还控制权后立即运行压缩。即使 `compaction.enabled` 为 `false`，也可以手动使用 `/compact`、`/handoff` 和 `/shake`。

### 用重点说明引导压缩

如果某条线索比其他内容更重要，可在 `/compact` 或 `/handoff` 后添加自然语言说明：

```text
/compact Preserve the API decisions, unresolved test failure, and exact next steps. Treat benchmark runs as disposable.
```

### 使用 `/handoff` 创建结构化检查点

如果你需要一份面向任务的简报（目标、已完成的工作、关键决策、约束和后续步骤），可在自然的阶段交界处使用 `/handoff`，例如从调查转入实现时，或暂停后回来继续时：

```text
/handoff Preserve the failing test output, hypotheses ruled out, and the next two files to update.
```

> **注意：** 尽管名称如此，`/handoff` 实际上会**就地压缩当前会话**。会话 ID、标题和分支保持不变；它不会打开新会话，默认也不会保存 Markdown 文件（`compaction.handoffSaveToDisk: true` 仅在*自动*交接时保存 Markdown 产物）。如需启动独立会话，请使用 `/fork`，或在[会话](/docs/sessions)中使用 `/new`。

由于 `/handoff` 在后台准备摘要，因此不会突然中断正在进行的轮次。生成期间按 `Escape` 可取消操作，而不修改上下文。

### 移除大体积内容而不生成摘要（`/shake`）

清理操作只会改变模型收到的内容，不会改变你在对话中看到的内容。会话会将删减记录追加到当前分支，并显示一条压缩分隔线。恢复该分支时会沿用这些删减；从清理前的节点创建分支时则不会继承这些删减。

| 命令 | 从模型上下文中排除的内容 | 原始内容保留在何处 |
| --- | --- | --- |
| `/shake` 或 `/shake elide` | 符合条件的工具输出、大型围栏块或 XML 块，以及较早轮次中的推理块 | 在持久化会话中保存到可恢复的 `local://N.log` 转存文件。 |
| `/shake images` | 当前上下文中的图像块 | 保留在原始会话消息中；无转存文件。 |
| `/shake thinking` | 服务提供商原生重放不需要的推理块 | 保留在原始会话消息中；无转存文件。 |

如果 `/shake elide` 移除的结果后来变得重要，请让 omp 从其占位符处读取 `local://N.log` 引用。

## 配置压缩

大多数会话使用默认设置效果良好。要调整阈值或启用空闲压缩，请使用 **Context → Compaction** 下的 `/settings`、`omp config set` 或 `config.yml`：

```yaml
compaction:
  enabled: true
  idleEnabled: true
  idleThresholdTokens: 200000
  idleTimeoutSeconds: 300
  modelThresholds:
    anthropic/claude-opus-*: 500000
```

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `compaction.enabled` | `true` | 启用自动上下文维护。即使 `false`，手动命令仍然有效。 |
| `compaction.methodOrder` | `[remote, handoff, snapcompact, shake, soft]` | 自动维护的有序回退列表。 |
| `compaction.thresholdPercent` | `-1` | 以百分比触发（1–99）。`-1` 使用窗口减去预留量后的值，最高为 690K 个 token。 |
| `compaction.thresholdTokens` | `-1` | 大于 0 时使用固定 token 触发阈值；覆盖 `thresholdPercent`。 |
| `compaction.modelThresholds` | `{}` | 按模型映射 `provider/model-id` 或 `provider/*` 到 token 基数（`500000`）、固定触发阈值（`"f500000"`）或百分比（`"80%"`）。 |
| `compaction.reserveTokens` | 未设置 | 基于预留量计算大小时使用的余量（默认值：16,384 与窗口的 15% 中较大者）。 |
| `compaction.summaryMaxTokens` | 未设置 | 生成摘要的输出 token 上限（未设置时上限为 `min(0.8 * reserve, 16384)`）。 |
| `compaction.keepRecentTokens` | `20000` | 压缩后原样保留的近期对话的大致长度。 |
| `compaction.midTurnEnabled` | `true` | 在长工具循环期间，于安全边界处检查阈值。 |
| `compaction.asyncEnabled` | `true` | 在达到阈值前不久，推测性地准备符合条件的摘要。 |
| `compaction.autoContinue` | `true` | 轮次结束后的阈值维护完成后自动继续。 |
| `compaction.idleEnabled` | `false` | 空闲时在上下文超过 `idleThresholdTokens` 后进行压缩。 |
| `compaction.idleThresholdTokens` | `200000` | 空闲压缩的最小上下文大小。 |
| `compaction.idleTimeoutSeconds` | `300` | 压缩前的空闲延迟（对于 1 小时的提示词缓存，会在缓存到期前立即压缩）。 |
| `compaction.supersedeReads` | `true` | 文件再次读取后，清除该文件较早的副本。 |
| `compaction.dropUseless` | `true` | 省略已消费且标记为无事件的工具结果（空搜索、超时等待）。 |
| `compaction.handoffSaveToDisk` | `false` | 将 Markdown 交接文件保存到会话产物中，用于*自动*交接。 |
| `compaction.handoffTimeoutSeconds` | `0` | 生成交接内容的墙钟超时时间（秒）（`0` 表示禁用）。 |
| `contextPromotion.enabled` | `false` | 溢出时先提升到模型更大的上下文目标，再进行压缩。 |
| `extendedContext` | `false` | 在支持的情况下使用宣传的更大上下文窗口（可能产生额外费用）。 |
| `display.collapseCompacted` | `true` | 在实时记录中，将压缩前的历史记录折叠到分隔线后。 |

## 保持会话精简

- **为无关工作启动 `/new` 或 `/clear`。** 与其压缩无关的历史记录，不如使用全新上下文；这样更快、更省，也更精准。
- **不要让旁支话题占据主线程。** 快速的旁支问题使用 `?`（`/btw`），离题的修复工作使用 `/tan`。
- **避免向模型展示本地检查结果。** 仅为自己查看而运行命令时，使用 `!!` 和 `$$`。
- **委派冗杂的调查工作。** 子智能体会处理大量搜索和测试日志，只返回简洁摘要。
- **压缩前先摇一摇。** 当唯一的问题是一份巨大的构建日志时，`/shake` 可以释放空间，而不会总结对话。
- **在阶段边界进行交接。** 在探索和实现之间运行 `/handoff <focus>`，让决策保持清晰。
- **保持常驻指令简短。** 将偶尔使用的工作流程放入 [技能](/docs/skills)，而不是把所有内容都塞进 `AGENTS.md`。

## 故障排除

| 症状 | 解决方法 |
| --- | --- |
| 未触发自动压缩 | 运行 `/context`，将估算用量与解析后的阈值进行比较，并确认 `compaction.enabled` 为 `true`。请记住，`compaction.idleEnabled` 的默认值为 `false`。 |
| `/compact` 提示会话太小或已压缩 | 最新边界之后没有足够的较早历史记录。继续工作，之后再压缩。 |
| `snapcompact` 失败 | Snapcompact 需要支持视觉的模型和包含相关文本字形的字体。改为运行 `/compact soft` 或 `/compact remote`。 |
| 压缩后上下文仍几乎已满 | 运行 `/shake` 清除臃肿的输出或图像，调低 `compaction.keepRecentTokens`，或围绕明确的重点运行 `/compact soft`。 |
| 之前的重要细节丢失了 | 按 `Ctrl+O` 查看压缩分隔线上的摘要，或打开 `/tree` 查看完整的压缩前历史记录。 |
| `/handoff` 失败或超时 | 阅读报告的服务提供商错误；原始上下文仍然完好。凭据或网络恢复后重试一次，或增大 `compaction.handoffTimeoutSeconds`。 |

## 相关内容

- [会话](/docs/sessions)：开始新会话、分叉、导出并清理已保存的历史记录。
- [会话树](/docs/session-tree)：查看压缩边界之前的轮次或切换分支。
- [记忆](/docs/memory)：在不同会话之间存储持久信息。
- [上下文文件](/docs/context-files)：保持 `AGENTS.md` 和常驻指令精简。
