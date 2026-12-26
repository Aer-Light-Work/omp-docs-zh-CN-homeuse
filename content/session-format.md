omp 将每个会话保存为 JSONL 文件：每行一个 JSON 对象。本页面面向围绕这些文件编写工具的人，例如导出器、审计工具、迁移脚本和仪表板。如果你只想恢复、重命名或分享会话，请参阅[会话](/docs/sessions)。

会话文件包含模型看到和生成的所有内容：你的提示词、文件内容、命令输出、图像和推理。请将其视为敏感数据。在将文件复制到任何地方之前，请先阅读关于[迁移](#move-a-session-to-another-machine)和[编辑敏感信息](#redact-a-session-before-you-share-it)的两个部分。

## 有现成命令时请使用命令

大多数工作不需要你解析文件。

| 你想要 | 运行 |
| --- | --- |
| 将会话连同其图像和工件一起迁移到另一台机器 | `omp session pack <session> <out.tar>`，然后 `omp session unpack <archive.tar> --cwd <dir>` |
| 创建可附加到错误报告的副本 | `omp anonymize <session> -o <dir>` |
| 通过链接分享只读视图 | `omp share <session>` |
| 将会话导出为 HTML 页面 | `omp --export <session.jsonl>` |
| 重命名或移动项目文件夹，并保留其中的会话 | `omp mv <old-dir> <new-dir>` |
| 检查正在运行的 omp 是否正在写入会话 | `omp session lease --json -- <session-id>` |

`<session>` 是文件路径或会话 ID 的开头。

## 查找和读取会话文件

会话位于 omp 数据目录下，并按项目分组：

```text
~/.omp/agent/sessions/<project>/<timestamp>_<session-id>.jsonl
```

```sh
find ~/.omp/agent/sessions -name '*.jsonl'
jq -c . ~/.omp/agent/sessions/<project>/<file>.jsonl | head
```

`<project>` 文件夹名称根据项目路径生成。不要自行构造它；请改为搜索文件。配置文件或自定义配置目录会改变根目录，而 `--session-dir` 会将会话放到你指定的位置。

还有三个位置属于某个会话：

| 路径 | 内容 |
| --- | --- |
| 与文件同名、但去掉 `.jsonl` 后缀的旁边文件夹 | 会话的工件：已保存的工具输出、子智能体会话和草稿。 |
| `~/.omp/agent/blobs/<sha256>` | 从 JSONL 中移出的图像数据。由所有会话共享。 |
| `~/.omp/agent/archive/sessions/` | 旧会话，`omp gc` 已将其压缩为 `.jsonl.gz`。解压其中一个即可获得原始 JSONL。 |

**读取正在运行的会话。** 会话运行时，omp 会向文件追加内容。你可以随时读取，无需锁定。最后一行有时可能不完整；跳过它，稍后再读。

**不要写入 omp 已打开的会话。** omp 是它预期的唯一写入者。迁移或修复期间，它可能会重写整个文件，并会就地更新第一行。如果你的工具必须更改会话，请先关闭 omp，然后在副本上操作。

## 将会话迁移到另一台机器

使用 `omp session pack`。它会将 JSONL、工件文件夹以及会话引用的每张图像收集到一个归档文件中，而 `unpack` 会在另一端将它们放到正确的位置：

```sh
# On the old machine
omp session pack ~/.omp/agent/sessions/<project>/<file>.jsonl /tmp/session.tar

# On the new machine; prints the new session file path
omp session unpack /tmp/session.tar --cwd ~/src/project
```

如果新机器上已经有该会话，且那里的副本已发生更改，`unpack` 会保留两个副本，并将传入的副本作为分支添加。迁移后，`omp session moved <session> --to <label>` 会将旧副本标记为过期，因此之后恢复它时会启动一个分支，而不是继续原会话。

如果你改为手动复制文件，请复制全部三部分：

1. 停止打开该会话的 omp 进程。
2. 复制 `.jsonl` 文件，不要重新排序或重新格式化其中的行。
3. 复制它旁边的工件文件夹。
4. 复制文件引用的每个 blob。运行以下命令列出它们：

```sh
grep -o 'blob:sha256:[a-f0-9]\{64\}' session.jsonl | sort -u
```

只复制 JSONL 而不复制其 blob，文件仍然可以解析，但其中的图像会丢失。

标头中存储了绝对路径：`cwd`、`additionalDirectories`、`parentSession` 和 `previousSessionFiles`。复制文件时，这些路径不会被重写。如果会话的 `cwd` 已不存在，omp 会从你启动它的目录中打开该会话，并将其他三个路径视为历史记录。

## 分享会话前编辑敏感信息

从 `omp anonymize` 开始。它会写入会话及其子智能体会话的副本，其中消息内容已编辑敏感信息，结构和元数据得以保留，路径和字面值则替换为一致的占位符标记：

```sh
omp anonymize 01a0285c -o ./bug-report
```

如果你手动编辑敏感信息，请注意敏感数据存在于可见对话之外的许多位置：

| 位置 | 可能包含的内容 |
| --- | --- |
| `message` 条目 | 提示词、文件内容、命令输出、工具参数、图像。 |
| Assistant `thinking` 和 `redactedThinking` 块 | 模型推理，有时经过加密，但仍与您的账户关联。 |
| `session_init` 条目 | 子智能体的完整系统提示词和任务。 |
| `custom` 和 `custom_message` 条目 | 扩展存储的任何内容。 |
| `model_usage` 条目 | 来自标题生成等旁路调用的简短提示词和回复。 |
| 标头和 `title_change` 条目 | 绝对路径和会话标题。 |
| `credential_pin` 条目 | 为会话提供服务的账户哈希值。它不是秘密，但可以与已知账户匹配。 |
| Blob 和工件文件夹 | 图像和完整的工具输出。 |

编辑消息内容会产生副作用。这会使已签名的推理块失效，因此某些服务提供商会拒绝继续该会话。删除工具调用但不删除其结果，或反过来删除，会导致对话不平衡。如果接收者只需要阅读会话，请分享 HTML 导出文件或匿名化副本。如果他们需要恢复会话，请保留所有 `id` 和 `parentId`，并将工具调用及其结果一并删除。

## 格式参考

### 文件布局

当前版本的 omp 写入的文件按顺序包含：

1. 一条 `title` 记录，包括换行符在内正好 256 字节；
2. 一个 `session` 标头；
3. 任意数量的条目。

较旧的文件直接以标头开头。空行不属于该格式。omp 会跳过无法解析的行，并在下次重写文件时丢弃该行，因此请在副本上修复损坏的文件。

### 标题记录

第一行在固定宽度的槽位中保存当前标题，因此 omp 无需重写文件即可重命名会话。这里缩短了 `pad` 值。

```json
{"type":"title","v":1,"title":"refactor importer","source":"user","updatedAt":"2026-05-14T10:14:22.000Z","pad":"          "}
```

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `type` | `"title"` | 标记标题槽位。 |
| `v` | `1` | 标题记录的版本，与会话版本分开。 |
| `title` | 字符串 | 当前标题。可以为空，并会截断以适应槽位。 |
| `source` | `"auto"` 或 `"user"` | 标题的选择者。可选。 |
| `updatedAt` | 字符串 | 最后更改时间，采用 ISO 8601 格式。 |
| `pad` | 字符串 | 用于使该行达到 256 字节的空格。忽略它。 |

通过 `type: "title"` 和 `v: 1` 识别该记录，将其从条目流中移除，并使用其中的 `title` 和 `source` 替代标头中的对应值。不要假设第一行就是标头。

### 会话标头

```json
{"type":"session","version":3,"id":"019700f1-1a2b-7c3d-8e4f-aabbccddeeff","timestamp":"2026-05-14T10:12:03.000Z","cwd":"/Users/me/src/api","additionalDirectories":["/Users/me/src/shared"],"title":"refactor importer","titleSource":"user"}
```

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `type` | `"session"` | 标记文件头。 |
| `version` | number | 格式版本。当前文件使用 `3`。缺省时表示版本 1。 |
| `id` | string | 会话 ID。将其视为不透明值。 |
| `timestamp` | string | ISO 8601 格式的创建时间。 |
| `cwd` | string | 保存会话时工作目录的绝对路径。 |
| `additionalDirectories` | string[] | 额外的工作区目录。可选。 |
| `title`, `titleSource` | string | 标题以及选定该标题的人。标题记录会覆盖这两个字段。可选。 |
| `parentSession` | string | 此会话的来源：派生会话的来源会话 ID，或复制到新文件的分支的来源文件路径。可选。 |
| `continuationOf` | string | 如果 omp 无法继续写入原文件，此文件接续同一对话时，将此字段设为 `parentSession` 的 ID。可选。 |
| `previousSessionFiles` | string[] | 此文件先前的绝对路径，在文件移动时记录。可选。 |
| `origin` | string | 会话由终端以外的客户端启动时设置。可选。 |
| `providerPromptCacheKey`, `taskPromptCacheKey` | string | 不透明的缓存标识。请保留，不要读取或编造。可选。 |
| `inheritedThroughEntryId`, `forkBaseline` | string, object | 派生会话的费用核算信息。请保留。可选。 |

`parentSession` 用于关联文件，但不保证另一个文件仍然存在。

### 条目与树

文件头之后的每一行都是一条条目。所有条目都具有以下字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `type` | string | 条目的类型。 |
| `id` | string | 条目 ID。通常由 8 个十六进制字符组成，但应将其视为不透明的非空字符串。 |
| `parentId` | string 或 `null` | 当前条目所接续的条目。`null` 表示当前条目是新的根节点。 |
| `timestamp` | string | 条目保存时的时间，采用 ISO 8601 格式。 |
| `runtime` | object | 写入此条目的 omp 构建信息：`version`，有时还包括 `commit`、`branch`、`label`。可选。 |
| `activeLeafId` | string 或 `null` | 见下文。可选。 |

该文件是日志，而不是线性对话记录。条目通过 `parentId` 组成一棵树。一段对话对应一条链：从叶节点出发，沿 `parentId` 回溯至 `null`，然后将所得顺序反转。具有同一父节点的两个条目分属两个分支。[会话树](/docs/session-tree) 介绍了用户如何创建分支。

要确定 omp 恢复会话时使用的分支，请查看文件中的最后一个条目：

- 如果该条目没有 `activeLeafId`，它本身就是叶节点。
- 如果该条目有 `activeLeafId`，叶节点就是具有该 ID 的条目。omp 将条目写入用户当时所在分支之外的分支时，会设置此字段，例如记录延迟完成的后台调用的用量时。`null` 表示没有叶节点。
- 如果文件中不存在该 ID，则使用最新的、不含 `activeLeafId` 的条目。

如果用户选中了某个分支，却从未向其中添加条目，则不会记录这次选择。由于最后一行决定叶节点，重写文件时请保持行的顺序。

健壮的读取程序会检查是否有重复的 ID、不存在的父节点以及环路。

### 消息条目

一个 `message` 条目封装一条消息：

```json
{"type":"message","id":"1f9d2a0b","parentId":null,"timestamp":"2026-05-14T10:12:05.000Z","message":{"role":"user","content":[{"type":"text","text":"refactor the importer to stream"}],"timestamp":1778753525000}}
{"type":"message","id":"1f9d2b0c","parentId":"1f9d2a0b","timestamp":"2026-05-14T10:12:06.000Z","message":{"role":"assistant","content":[{"type":"text","text":"Reading the file first."},{"type":"toolCall","id":"toolu_01","name":"read","arguments":{"path":"src/importer.ts"}}],"api":"anthropic-messages","provider":"anthropic","model":"claude-sonnet-4-5","usage":{"input":1200,"output":45,"cacheRead":0,"cacheWrite":0,"totalTokens":1245,"cost":{"input":0.01,"output":0.01,"cacheRead":0,"cacheWrite":0,"total":0.02}},"stopReason":"toolUse","timestamp":1778753526000}}
{"type":"message","id":"1f9d2c0d","parentId":"1f9d2b0c","timestamp":"2026-05-14T10:12:07.000Z","message":{"role":"toolResult","toolCallId":"toolu_01","toolName":"read","content":[{"type":"text","text":"file contents"}],"isError":false,"timestamp":1778753527000}}
```

条目的 `timestamp` 是 ISO 格式的字符串。消息自身的 `timestamp` 是以毫秒为单位的 Unix 时间戳。

角色名采用 camelCase（小驼峰命名法），必须精确匹配。不存在 `tool_result` 角色。

| `message.role` | 主要字段 |
| --- | --- |
| `user` | `content`：字符串，或由 `text` 和 `image` 块组成的列表。 |
| `developer` | 结构与 `user` 相同。表示一个指令轮次。 |
| `assistant` | `content`：块列表。另有 `api`、`provider`、`model`、`usage` 和 `stopReason`。 |
| `toolResult` | `toolCallId`、`toolName`、`content`、`isError`。`details` 可选。 |
| `bashExecution` | 用户直接运行的 shell 命令：`command`、`output`、`exitCode`、`cancelled`、`truncated`。 |
| `pythonExecution` | 用户直接运行的 Python 代码片段：`code`、`output`、`exitCode`、`cancelled`、`truncated`。 |
| `fileMention` | 用户附加的文件：`files`，每项都有 `path` 和 `content`。 |
| `custom` | 来自扩展或 omp 本身的消息：`customType`、`content`、`display`。 |

`stopReason` 的值为 `stop`、`length`、`toolUse`、`error` 或 `aborted`。

内容块：

| 块的 `type` | 出现位置 | 主要字段 |
| --- | --- | --- |
| `text` | 任何消息 | `text` |
| `image` | 任何消息 | `data`（base64 编码或 `blob:sha256:` 引用）和 `mimeType` |
| `thinking` | 助手 | `thinking`；不透明的 `thinkingSignature` |
| `redactedThinking` | 助手 | 不透明的 `data` |
| `toolCall` | 助手 | `id`、`name`、`arguments` |

工具调用是助手消息中的一个块，并非独立消息。将 `toolResult` 与调用配对时，其 `toolCallId` 必须等于调用块的 `id`。不要依赖两者相邻。没有结果的调用可能仍在运行，也可能是所在轮次被中断，或者结果记录在另一个分支上。

助手消息和工具结果还包含更多字段，服务提供商也会添加各自的块类型。请保留所有无法识别的内容。

### 其他条目类型

| `type` | 字段 | 含义 |
| --- | --- | --- |
| `model_change` | `model`（值为 `provider/id`）、`role?` | 模型已切换。缺少 `role` 时表示 `default`。角色 `fallback`、`prewalk` 和 `temporary` 标记并非由任何已配置角色发起的切换。 |
| `thinking_level_change` | `thinkingLevel?`、`configured?` | 思考级别已更改。 |
| `service_tier_change` | `serviceTier` | 快速或慢速模式发生变化。其值为以模型系列为键的对象，或 `null`。 |
| `mode_change` | `mode`、`data?` | 启用了某种模式，例如计划模式。`none` 表示该模式已结束。 |
| `compaction` | `summary`、`firstKeptEntryId`、`tokensBefore`、`shortSummary?`、`tokensAfter?`、`method?` | 上下文已压缩。较早的条目仍保留在文件中；模型现在看到的是摘要和从 `firstKeptEntryId` 开始的全部内容。 |
| `branch_summary` | `fromId`、`summary` | 用户离开的分支的摘要，保存在新分支上。 |
| `reset_boundary` | 无 | 由 `/clear` 写入。模型看不到此条目之前的内容。较早的条目仍保留在文件中。 |
| `label` | `targetId`、`label?` | 指向另一个条目的书签。缺少 `label` 表示移除该书签。按文件中的顺序应用标签。 |
| `title_change` | `title`、`previousTitle?`、`source`、`trigger?` | 一次重命名的记录。标题记录保存当前标题。 |
| `model_usage` | `purpose`、`provider`、`model`、`usage`、`stopReason`、`role?`、`duration?` | 不属于对话的模型调用（例如生成标题）所消耗的令牌。将其计入费用，但不要显示为一个轮次。 |
| `ttsr_injection` | `injectedRules` | 已注入的流规则的名称。 |
| `credential_pin` | `provider`、`hash` | 为此会话提供服务的账号，以哈希值表示。 |
| `session_init` | `systemPrompt`、`task`、`tools` 等 | 子智能体会话的启动方式。 |

只有部分条目会改变模型看到的内容：消息、`custom_message`、两种摘要类型、`reset_boundary`，以及模型、模式和思考级别的变更。其余条目仅用于记录。

### 扩展写入的条目

扩展使用两种条目类型存储数据：

```json
{"type":"custom","id":"a1b2c3d4","parentId":"1f9d2c0d","timestamp":"2026-05-14T10:12:08.000Z","customType":"com.example.review-state","data":{"approved":true}}
{"type":"custom_message","id":"b2c3d4e5","parentId":"a1b2c3d4","timestamp":"2026-05-14T10:12:09.000Z","customType":"com.example.policy","content":"Use the approved migration plan.","display":true,"details":{"policyVersion":2}}
```

| `type` | 发送给模型 | 字段 |
| --- | --- | --- |
| `custom` | 否 | `customType`, `data?` |
| `custom_message` | 是，除非 `excludeFromContext` 为 `true` | `customType`, `content`, `display`, `details?`, `attribution?`, `excludeFromContext?` |

`display` 表示终端 UI 是否显示该消息。如果你编写扩展，请为你的 `customType` 添加命名空间，在 `data` 或 `details` 中放入版本号，并忽略你不理解的版本。请参阅[编写扩展](/docs/extension-authoring)。

### 大小限制和二进制数据

保存的内容并不总是与模型看到的内容逐字节一致：

- 超过 500,000 个字符的字符串会被截断，并以 `[Session persistence truncated large content]` 结尾。已签名和已加密的服务提供商数据绝不会被截断。
- 长度达到 1,024 个字符或以上的图像数据会移至二进制数据存储区。此时 `data` 字段保存 `blob:sha256:`，后跟 64 个小写十六进制字符；这些字符是原始图像字节的 SHA-256，也是 `~/.omp/agent/blobs/` 下文件的名称。

如果二进制数据引用不符合该模式，则将其拒绝。绝不要将其后缀用作路径。

### 版本

| 版本 | 变更内容 |
| --- | --- |
| 1 | 没有 `version` 字段。条目没有 `id` 或 `parentId`；文件是单行结构。 |
| 2 | 条目构成一棵树。 |
| 3 | 消息角色 `hookMessage` 改为 `custom`。当前版本。 |

omp 打开旧文件时会在内存中升级该文件，并在下次保存时写入升级后的格式。因此，即使没有发生其他变化，恢复会话后文件也可能发生变化。如果遇到比你了解的更新版本，请保留你不理解的字段和条目类型，而不要将其删除。

## 验证会话文件

报告问题；不要悄悄修复。

1. 每个非空行都能解析为 JSON 对象。
2. 如果第一个对象包含 `type: "title"`，它也包含 `v: 1`。
3. 下一个对象包含 `type: "session"`，且 `id` 是字符串。
4. `version` 缺失，或为 1、2、3。
5. 每个后续对象都包含字符串 `type`、`id` 和 `timestamp`，且 `parentId` 是字符串或 `null`。
6. 条目 ID 唯一，且每个非空的 `parentId` 都存在。
7. 从任意条目沿着 `parentId` 查找，最终都会到达 `null`，且不会形成循环。
8. 每个 `firstKeptEntryId`、`targetId` 和 `toolCallId` 都指向一个存在的对象。
9. 每个二进制数据引用在二进制数据存储区中都有对应文件。

```sh
# Count entries by type
jq -r '.type' session.jsonl | sort | uniq -c

# The tree, in file order
jq -c 'select(.id and has("parentId")) | {type, id, parentId}' session.jsonl

# The text of the conversation in file order, all branches
jq -r 'select(.type == "message") | .message
       | "\(.role): \([.content] | flatten | map(select(type == "string" or .type == "text") | (.text? // .)) | join(" "))"' session.jsonl
```

## 文件不包含的内容

- 仍在流式传输的输出。消息完成后才会写入。
- 用户选择但尚未添加内容的分支。
- 凭据。登录信息和 API 密钥存储在其他位置；请参阅[凭据与机密](/docs/secrets)。
- 你的设置、扩展和工具实现。在另一台机器上恢复的会话将使用那台机器的配置运行。
- 提示词历史记录和空闲回顾摘要，这些内容由 omp 保存在单独的数据库中。
- 发送给模型的确切上下文。omp 每次都会根据条目重建上下文，而且规则可能会随版本变化。

## 故障排除

| 症状 | 解决方法 |
| --- | --- |
| `jq` 在正在运行的会话的最后一行失败 | 该行仍在写入。跳过它或重试。 |
| 会话在意外的分支上打开 | 检查文件的最后一行及其 `activeLeafId`；它决定叶节点。 |
| 复制会话后图像丢失 | 复制所引用的二进制数据，或使用 `omp session pack`。 |
| 恢复会话后，文件大小或第一行发生变化 | omp 升级了旧格式或更新了标题记录。这是正常现象。 |
| 恢复的会话旁边出现了一个带有新会话 ID 的第二个文件 | 另一个 omp 进程正在写入该会话，因此此进程继续写入一个新文件。新标头中的 `parentSession` 指向原始文件。 |
| 服务提供商在你编辑会话后拒绝了该会话 | 已签名的推理块不再匹配。恢复原始内容，或使用其他模型继续。 |

## 相关内容

- [会话](/docs/sessions)：从 UI 恢复、命名、移动和共享会话
- [会话树](/docs/session-tree)：分支的创建和导航方式
- [哪些内容会离开你的机器](/docs/privacy)：会话数据会发送到哪里
- [RPC](/docs/rpc)：通过协议读取实时会话的消息和条目
