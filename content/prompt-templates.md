提示词模板是一种会成为斜杠命令的 Markdown 文件。输入命令后，文件中的文本会在填入参数后作为你的消息发送。你可以为反复提出的请求编写模板，例如审查清单、发布摘要或测试计划。

魔法关键词是内置词，例如 `ultrathink`，它会改变 omp 处理该词所在消息的方式。关键词不需要你定义，直接输入即可。

两者都只在你输入时生效。如果你希望模型自行采用某些指令，请编写[技能](/docs/skills)。

## 创建模板

在项目中创建 `.omp/prompts/review-change.md`：

```md
---
description: Review one area of the project for correctness
---

Review the code related to $1.

Focus on: $@[2:]

List concrete findings first, with file and line references. Then list
remaining risks and missing tests. Do not change files.
```

在该项目中启动新会话，然后输入：

```text
/review-change authentication "error handling" tests
```

文件名会成为命令 `/review-change`。omp 会将 `$1` 替换为 `authentication`，将 `$@[2:]` 替换为 `error handling tests`，然后将结果作为你的消息发送。当你输入 `/` 时，`description` 会显示在命令旁边。

## 模板的存放位置

| 作用域 | 位置 |
|---|---|
| 项目 | 启动 omp 的目录中的 `.omp/prompts/` |
| 用户 | `~/.omp/agent/prompts/` |

这些文件夹或其子文件夹中的任何 `.md` 文件都会成为命令。只有文件名起作用：`prompts/frontend/review.md` 和 `prompts/backend/review.md` 都会定义 `/review`，因此请为每个文件使用唯一的名称。

如果文件没有 `description`，omp 就会显示正文的第一行。

模板在会话启动时加载。添加或编辑模板后，请启动新会话。

## 传递参数

命令名后的文本按空格拆分为参数。引号会将多个词保留在同一个参数中，而引号本身会被移除。

以 `/review-change payments "retry behavior" tests` 为例：

| 占位符 | 替换结果 |
|---|---|
| `$1`、`$2`、`$3` | `payments`、`retry behavior`、`tests` |
| `$@` 或 `$ARGUMENTS` | `payments retry behavior tests` |
| `$@[2:]` | 从第二个参数开始的所有内容：`retry behavior tests` |
| `$@[2:1]` | 从第二个参数开始，只取一个参数：`retry behavior` |

位置从 1 开始编号。没有对应参数的占位符会变为空。

如果模板完全没有参数占位符，omp 会在提示词末尾空一行，再附上你在命令后输入的所有内容。即使模板只有 `Summarize the requested part of this project.`，运行 `/summarize src/auth` 时也仍会收到 `src/auth`。

词内的撇号会原样保留，例如 `don't` 中的撇号。不支持反斜杠转义；要传递含有一种引号的参数，请用另一种引号将它括起来。

## 添加默认值和条件

除了简单替换，模板还支持 Jinja 风格的标签。可以使用以下值：

| 值 | 包含的内容 |
|---|---|
| `args` | 参数列表。`args[0]` 是第一个参数。 |
| `arguments` | 用空格连接起来的所有参数。`ARGUMENTS` 与之相同。 |

```md
---
description: Draft a test plan for a feature
---

Draft a test plan for {{ args[0] | default("the current change") }}.

{% if args %}
Cover these areas:
{% for area in args %}
- {{ area }}
{% endfor %}
{% endif %}
```

| 语法 | 作用 |
|---|---|
| `{{ value }}` | 插入一个值。 |
| `{{ value \| default("text") }}` | 在值缺失或为空时插入文本。 |
| `{{ args \| join(", ") }}` | 用分隔符连接列表中的各项。 |
| `{{ args \| length }}` | 统计列表中的项数。 |
| `{% if args %}`、`{% else %}`、`{% endif %}` | 仅在条件成立时包含某一部分。 |
| `{% for a in args %}`、`{% endfor %}` | 对每一项重复某一部分。 |
| `{# note #}` | 不会包含在提示词中的注释。 |

注意这两种编号方式：`$1` 表示第一个参数，`args[0]` 也是。

模板以前使用 Handlebars 语法。`{{#if args}}` 这样的块已不再有效，会导致命令报错并停止。请按以下方式改写：

| 旧语法 | 新语法 |
|---|---|
| `{{#if a}}` ... `{{else}}` ... `{{/if}}` | `{% if a %}` ... `{% else %}` ... `{% endif %}` |
| `{{#unless a}}` ... `{{/unless}}` | `{% if not a %}` ... `{% endif %}` |
| `{{#each xs}}` ... `{{/each}}` | `{% for x in xs %}` ... `{% endfor %}` |
| `{{arg 1}}` | `{{ args[0] }}` 或 `$1` |

## 改用 commands 文件夹

omp 也会将 `commands` 文件夹中的 Markdown 文件转换为斜杠命令。这些文件使用相同的占位符和标签。如果你需要以下任一功能，可以选择这个文件夹：

| 功能 | `prompts/` | `commands/` |
|---|---|---|
| 位置 | `.omp/prompts/`、`~/.omp/agent/prompts/` | `.omp/commands/`、`~/.omp/agent/commands/` |
| 子文件夹 | 扫描 | 不扫描 |
| 项目文件夹和用户文件夹中存在同名文件 | 用户文件优先 | 项目文件优先 |
| 在命令名后显示提示 | 否 | 在前置元数据中使用 `argument-hint` |
| 作为旁支问题运行 | 否 | 在前置元数据中使用 `side: true` |
| 无需启动新会话即可识别新文件 | 否 | 是，使用 `/reload keep` |

omp 也会读取其他智能体使用的命令文件：启动 omp 的目录中的 `.claude/commands/` 和 `.opencode/commands/`，以及项目目录或主目录中的 `.agents/commands/`。插件也可以打包提供命令。

带有 `side: true` 的命令会作为旁支问题得到回答。回答不会写入会话记录，而且你可以在某个轮次进行期间运行该命令，而不引导该轮次。它适用于有关当前会话的只读问题：

```md
---
description: Situation report for this session
argument-hint: "[focus]"
side: true
---

Give a situation report. Focus on $ARGUMENTS if given, otherwise the whole session.
```

当多个来源使用同一命令名时，omp 按以下顺序选用：内置命令、扩展添加的命令、`commands` 中的文件，最后是 `prompts` 中的文件。

## 魔法关键词

在提示词的任意位置输入下列任一词。omp 会为该消息添加隐藏指令，而该词仍会显示在你发送的内容中。

| 关键词 | 作用 |
|---|---|
| `ultrathink` | 要求仔细地逐步推理。开启自动思考时，还会将该轮次的思考级别调至模型支持的最高级别。 |
| `chillax` | 要求简短推理。如果模型支持按消息设置思考级别，还会将其调至模型支持的最低级别。 |
| `orchestrate` | 指示 omp 确定整个任务的范围，将相互独立的部分交给子智能体并行处理，检查每个阶段，并持续执行直到完成请求。 |
| `workflowz` | 指示 omp 用代码编写多智能体工作流。适合大范围调研、审查和迁移。 |
| `jevify` | 指示 omp 用一个固定问题对长列表进行单批次分类，然后仅读取被标记的条目。适合提交审计和日志初筛。 |

```text
ultrathink about the failure modes before changing this API
chillax, the fix is a one-line config change
orchestrate the migration described in docs/plan.md
workflowz an adversarial review of the authentication changes
jevify the last 200 commits for changes unrelated to the refactor
```

输入关键词时，提示词编辑器会为该词显示动画，让你知道它已被识别。

关键词仅对包含它的消息生效，不影响后续消息。有一个例外：如果你设置了固定的思考级别，`chillax` 会将其调低，直到你再次更改。若在同一条消息中同时使用 `ultrathink` 和 `chillax`，则由 `chillax` 决定思考级别。

### 关键词何时生效

匹配规则很严格，以免代码和文件名意外触发关键词。

- 使用完全一致的小写拼写。`Ultrathink` 不生效。
- 关键词必须是独立的词。标点符号和引号可以紧挨着它：`orchestrate,` 会生效。`orchestrated`、`orchestrate.ts` 和 `orchestrate()` 不会生效。
- 行内代码、围栏代码块或 HTML 标签中的关键词会被忽略。
- 提示词模板中的关键词会生效，因为 omp 检查的是展开后的提示词。
- `orchestrate` 需要子智能体，`jevify` 需要 eval 工具，`workflowz` 两者都需要。如果关键词所需的工具未启用，该关键词不会生效。

### 关闭关键词

打开 `/settings`，进入 **Interaction**，然后选择 **Magic Keywords**。也可以使用 shell：

```sh
omp config set magicKeywords.enabled false      # all keywords
omp config set magicKeywords.ultrathink false   # one keyword
```

| 设置项 | 默认值 | 作用 |
|---|---|---|
| `magicKeywords.enabled` | `true` | 开启或关闭所有关键字。 |
| `magicKeywords.ultrathink` | `true` | 开启或关闭 `ultrathink`。 |
| `magicKeywords.chillax` | `true` | 开启或关闭 `chillax`。 |
| `magicKeywords.orchestrate` | `true` | 开启或关闭 `orchestrate`。 |
| `magicKeywords.workflow` | `true` | 开启或关闭 `workflowz`。请注意，该键没有 `z`。 |
| `magicKeywords.jevify` | `true` | 开启或关闭 `jevify`。 |

## 故障排查

| 症状 | 解决方法 |
|---|---|
| 输入 `/` 时模板没有出现。 | 检查文件是否以 `.md` 结尾，且位于你启动 omp 的目录的 `.omp/prompts/` 中，或位于 `~/.omp/agent/prompts/` 中。然后启动新会话。 |
| 另一个命令隐藏了模板。 | 内置命令、扩展命令或 `commands` 文件使用了相同名称。重命名模板。 |
| 项目模板没有覆盖你的用户模板。 | 在 `prompts/` 中，用户文件优先。重命名其中一个，或将项目文件移至 `.omp/commands/`，此时项目文件优先。 |
| 运行模板失败，并显示 **不再支持 Handlebars 语法**。 | 将块标签替换为上表中的 Jinja 风格形式。 |
| 包含空格的参数被拆分。 | 将其用引号括起来：`/review-change auth "error handling"`。 |
| `$@` 重复了第一个参数。 | `$@` 表示所有参数。其余参数请使用 `$@[2:]`。 |
| 关键字不起作用。 | 检查拼写，并确认它单独出现。检查 `magicKeywords.enabled` 和关键字自身的设置是否均为 `true`。 |

## 相关内容

- [技能](/docs/skills)：模型会自行加载的操作手册
- [斜杠命令](/docs/slash)：内置命令
- [编写扩展](/docs/extension-authoring)：运行代码而不是发送提示词的命令
- [子智能体](/docs/subagents)：`orchestrate` 会委派任务的对象
