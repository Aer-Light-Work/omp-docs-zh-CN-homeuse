omp 将**由哪个模型处理请求**与**任务如何运行**分开：

- **模型**是一个具体的 `provider/model-id`，例如 `anthropic/claude-opus-5-5` 或 `openai-codex/gpt-6.1-sol`。
- **角色**是一个有名称的路由槽位，例如 `default`、`smol` 或 `slow`，它会解析到一个模型。功能和子智能体都引用角色，因此更改角色会更新使用它的所有功能和子智能体。
- **预设**是角色分配和默认思考级别的命名快照，只需一条命令即可切换。

子智能体在角色的基础上叠加行为、指令和工具限制；有关如何配置专用子智能体，请参阅[子智能体](/docs/subagents)。

无需配置角色即可开始使用。服务提供商通过身份验证后，omp 会自动为未分配的内置角色选择可用模型。如果希望质量、延迟、成本或服务提供商路由可预测，可以为角色固定模型。

## 快捷操作

| 操作 | 在会话中 | 在 shell 中 |
|---|---|---|
| 打开模型中心（模型、角色、轮换顺序、备用选项） | `/model` 或 `Alt+M` | — |
| 仅切换当前会话的模型 | `/switch <model>` 或 `Alt+P` | `omp --model <selector>` |
| 在角色对应的模型间轮换 | `Ctrl+P` / `Shift+Ctrl+P` | — |
| 更改思考强度 | `/effort <level>` 或 `Shift+Tab` | `omp --thinking <level>` |
| 切换到已保存的模型预设 | `/modelpreset switch <name>` | `omp --preset <name>` |

## 在会话中切换模型

使用 `/switch`（或 `Alt+P`）可更改当前对话使用的模型，而不改写已保存的角色分配。`/switch` 接受精确的 `provider/model-id`、类似 `opus` 的模糊名称、类似 `@slow` 的角色别名，以及可选的思考后缀：

```text
/switch openai-codex/gpt-6.1-sol:high
/switch @smol
```

按 `Ctrl+P` 可在快速轮换的角色中前进一位（按 `Shift+Ctrl+P` 则后退一位）。默认轮换顺序为 `smol`、`default`、`slow`，任何没有可用模型的角色都会被跳过。可在 `/model` 的 **Roles** 下更改顺序，也可在 `~/.omp/agent/config.yml` 中更改：

```yaml
cycleOrder:
  - default
  - slow
  - smol
```

要直接在提示词编辑器中为单个委派步骤指定模型或角色，请键入 `^` 打开模型标签补全（例如 `^slow` 或 `^opus:high`）。

如果某个模型支持按需启用更大的上下文窗口，可使用 `/extended-context [on|off|status]` 在当前会话中切换此功能。

## 设置思考强度

对于支持推理的模型，使用 `/effort` 可设置 omp 请求的思考预算，也可使用 `Shift+Tab` 在可用级别间轮换：

```text
/effort high
/effort off
/effort
```

不带参数运行 `/effort` 会在 TUI 中打开思考级别选择器（或打印当前级别和可用选项）。常规级别包括 `off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max` 和 `auto`。如果所选深度不受模型支持，omp 会将其调整为该模型接受的最接近的级别。

对于支持此功能的 Codex 模型，可使用 `/effort persistent` 或 `omp --model openai-codex/gpt-6.3-astra:persistent` 处理长时间运行的任务。Persistent 会要求智能体持续推进工作，直至得到经过验证的结果。主智能体会收到时间提醒，并设有任务截止时间（默认为 24 小时，工作满 12 小时后续期）。这不会延长硬性超时，也不会覆盖停止请求。`max` 和 `auto` 均不会选中 Persistent。

你也可以在每次启动时设置思考强度，或为角色固定思考强度：

- 启动参数：`omp --thinking xhigh`
- 配置默认值：`defaultThinkingLevel`（默认 `high`）
- 角色或选择器后缀：`openai-codex/gpt-6.1-sol:xhigh`

要在不关闭推理的情况下隐藏会话记录中的思考区块，请传入 `--hide-thinking` 或设置 `hideThinkingBlock: true`。

## 分配内置角色

打开 `/model`（或按 `Alt+M`），然后打开 **Roles**，即可查看你显式设置的分配和 omp 的自动选择。

1. 选择一个角色。
2. 从可用目录中选择一个模型（锁定的服务提供商会启动 `/login`）。
3. 可选择为该角色设置思考级别。

清除显式分配即可让该角色恢复自动选择。默认情况下，更改会全局保存到 `~/.omp/agent/config.yml`。设置 `modelRoleStorage: project` 后，模型中心会在每次更改时询问是全局保存，还是保存到当前项目的 `.omp/config.yml`（项目文件中未列出的角色继承全局分配）。

你也可以直接在 YAML 中编辑 `modelRoles`：

```yaml
modelRoles:
  default: anthropic/claude-opus-5-5
  smol: google-ai-ultra/gemini-3.5-flash-lite
  slow: openai-codex/gpt-6.1-sol:xhigh
  plan: anthropic/claude-opus-5-5:high
  task: "@default"
```

每个角色的值都接受以下形式：

| 形式 | 含义 | 示例 |
|---|---|---|
| 精确选择器 | 在保存的配置中优先使用 `provider/model-id`，确保路由始终一致。 | `anthropic/claude-opus-5-5` |
| 有序列表 | 用逗号分隔的选择器按从左到右的顺序尝试，采用第一个可用的匹配项。 | `anthropic/claude-opus-5-5,openai/gpt-5.5` |
| 角色别名 | 复用另一个角色（`@role`；`*` 表示 `@default`）。 | `commit: "@smol"` |
| 思考后缀 | 每当选中此角色时，使用固定的思考强度。 | `openai-codex/gpt-6.1-sol:high` |

### 覆盖单次启动的角色

CLI 参数和环境变量可覆盖单次运行的角色，而不更改已保存的配置：

| 目标 | 参数 | 环境变量 | 优先级 |
|---|---|---|---|
| 当前会话模型 | `--model <selector>` | — | 启动参数 |
| `smol` | `--smol <selector>` | `PI_SMOL_MODEL` | 参数优先，其次是环境变量，最后是配置或自动选择 |
| `slow` | `--slow <selector>` | `PI_SLOW_MODEL` | 参数优先，其次是环境变量，最后是配置或自动选择 |
| `plan` | `--plan <selector>` | `PI_PLAN_MODEL` | 参数优先，其次是环境变量，最后是配置或自动选择 |

### 所有内置角色

聊天角色为交互式会话、后台辅助任务和子智能体提供路由：

| 角色 | 路由到该角色的任务 |
|---|---|
| `default` | 常规交互轮次，也是主会话的默认角色。 |
| `smol` | 快速、低成本的辅助任务，也是 [Prewalk](/docs/prewalk) 的默认移交目标。 |
| `slow` | 可接受较高延迟的复杂推理和审查。 |
| `vision` | 需要视觉模型时的图像检查。 |
| `plan` | [计划模式](/docs/plan)中的架构设计和规划。 |
| `commit` | 生成提交消息。 |
| `tiny` | 生成标题、辅助处理记忆和清理语音内容等极小的后台任务（未分配时沿用 `smol`）。 |
| `memory` | 辅助提取和整合记忆。 |
| `task` | 智能体未指定其他模型时的常规[子智能体](/docs/subagents)任务。 |
| `advisor` | [顾问](/docs/advisor)使用的独立审查模型（优先寻找另一个能力较强的模型，而不是继承 `default`）。 |
| `widget` | 为长时间运行的后台任务生成实时状态小组件。 |

专用能力角色将任务路由到非聊天模型（接受已通过身份验证的服务提供商所提供的相应类型模型）：

| 角色 | 路由到该角色的任务 |
|---|---|
| `image` | 图像生成模型。 |
| `web` | 网页搜索引擎和支持搜索的模型。 |
| `speech` | 文本转语音（`tts`）模型。 |
| `dictation` | 语音转文本（`stt`）模型。 |
| `judge` | 供 `find`、工具拦截器规则以及 `eval` `judge()` 使用的快速是非判断模型。 |

扩展和自定义子智能体也可以引入自定义角色名称。一旦在 `modelRoles`、`cycleOrder` 或 `modelTags` 中引用自定义角色，该角色就会出现在 `/model` 中。

## 保存和切换模型预设

**模型预设**将完整的 `modelRoles` 映射和 `defaultThinkingLevel` 保存到同一个名称下，便于在高推理强度的配置、快速低成本的配置或工作与个人用途分别使用不同服务提供商的配置之间切换。

保存当前配置：

```text
/modelpreset save deep
```

在会话中切换预设（或不带参数运行 `/modelpreset`，从列表中选择）：

```text
/modelpreset switch deep
/modelpreset list
/modelpreset delete deep
```

若要在不修改已保存配置的情况下，使用某个预设启动一个会话，请传入 `--preset`：

```sh
omp --preset deep "Audit the migration script"
```

预设名称必须以字母开头，且只能包含字母、数字、`-` 或 `_`。`/modelpreset save` 会将内容写入全局 `~/.omp/agent/config.yml` 中的 `modelPresets`；项目配置也可以为该仓库定义预设。

## 配置重试回退链

角色分配用于选择你偏好的模型。**重试回退链**会指定在请求失败或触及配额限制时，omp 接下来尝试哪个模型。

在 `/model` 的 **Roles** 下配置（在角色下添加回退行，或选择 **New fallback**），也可以在 `~/.omp/agent/config.yml` 中配置：

```yaml
retry:
  modelFallback: true
  fallbackOn: any
  fallbackRevertPolicy: cooldown-expiry
  fallbackChains:
    default:
      - openai-codex/gpt-6.1-sol
      - google-ai-ultra/gemini-4-neon
    "google-ai-ultra/*":
      - google/*
      - google-vertex/*
```

条目按从上到下的顺序尝试；没有有效凭据或目录匹配项的条目会被跳过。`default` 链也适用于没有自有链的其他角色。

| 模式 | 作为链键 | 作为回退条目 |
|---|---|---|
| 角色名称（`default`、`vision`） | 保护该角色选定的模型。 | 作为条目无效；请指定具体模型或通配符。 |
| `provider/model-id` | 无论角色如何，都保护该确切模型。 | 切换到该确切模型；可选的 `:level` 后缀用于设置推理强度（省略时沿用当前轮次的推理强度）。 |
| `provider/*` | 保护该服务提供商的任意模型。 | 保留失败模型 ID，并在指定的服务提供商上尝试该模型。 |
| `provider/prefix/*` | 保护该服务提供商侧前缀下的 ID。 | 为不带前缀的模型 ID 添加前缀（例如将 `google/gemini-4-neon` 改为 `openrouter/google/gemini-4-neon`）。 |

默认情况下，omp 会在任何服务提供商错误（`retry.fallbackOn: any`）时切换，并在冷却时间到期后返回主模型（`retry.fallbackRevertPolicy: cooldown-expiry`）。如果你希望 omp 在触及订阅硬性上限前切换，请启用 `retry.usageAwareFallback: true`（参见[速度、用量与费用](/docs/usage#rotate-across-multiple-accounts)）。

## 设置

| 设置 | 默认值 | 作用 |
|---|---|---|
| `modelRoles` | `{}` | 将角色名称映射到模型选择器、逗号分隔列表或 `@role` 别名。 |
| `modelRoleStorage` | `global` | `global` 会将控制中心中的编辑保存到当前配置文件；`project` 会在全局配置与 `.omp/config.yml` 之间提示选择；`session` 会将角色编辑和预设切换保留在当前会话中。 |
| `defaultThinkingLevel` | `high` | 默认推理强度（`off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`、`persistent`、`auto`）。 |
| `cycleOrder` | `[smol, default, slow]` | `Ctrl+P` / `Shift+Ctrl+P` 的角色顺序。 |
| `modelPresets` | `{}` | `modelRoles` 和 `defaultThinkingLevel` 的命名快照，由 `/modelpreset` 管理。 |
| `modelTags` | `{}` | 内置或自定义角色的显示元数据（`name`、`color`、`hidden`）。 |
| `modelProviderOrder` | `[]` | 当多个服务提供商上都存在不带前缀的模型 ID 时，用于打破平局的首选服务提供商顺序。 |
| `enabledModels` | `[]` | 模型允许列表（支持按路径限定的条目）。 |
| `retry.modelFallback` | `true` | 允许重试恢复沿 `retry.fallbackChains` 移动。 |
| `retry.fallbackChains` | `{}` | 按角色、模型或服务提供商通配符指定有序回退目标。 |
| `retry.fallbackOn` | `any` | 触发回退的失败类型：`any`、`usage-limit` 或 `except-usage-limit`。 |
| `retry.fallbackRevertPolicy` | `cooldown-expiry` | `cooldown-expiry` 会在冷却后返回主模型；`never` 会继续使用回退模型。 |
| `retry.rateLimitWalksChain` | `false` | 当 `true` 时，即使轮次包含由模型签名的思考块，遇到速率限制也会立即沿回退链继续尝试。 |
| `retry.waitForUsageReset` | `false` | 当 `true` 时，对于报告的配额重置时间，会等待超过 `retry.maxDelayMs`（无人值守运行时请关闭）。 |
| `retry.usageAwareFallback` | `false` | 当编程套餐接近限制时，主动切换账户或回退模型。 |
| `retry.usageReservePct` | `10` | 启用 `usageAwareFallback` 时，作为储备余量的套餐剩余比例。 |
| `retry.usageReservePolicy` | `confirm` | 储备余量内的操作：`confirm`、`auto` 或 `fail-closed`。 |
| `providers.anthropic.serverSideFallback` | `false` | 选择启用 Anthropic 针对受支持 Claude 模型的服务器端回退。 |

## 故障排除

| 症状 | 解决方法 |
|---|---|
| `Ctrl+P` 显示只有一个角色模型可用 | 打开 `/model` → **Roles**，并确保 `cycleOrder` 中至少有两个角色解析到已验证身份的模型。 |
| 某个角色解析到与 `default` 相同的模型 | 未分配的角色通常会自动继承 `default`。如果你想为该角色指定独立模型，请在 `/model` → **Roles** 中明确固定该角色。 |
| 回退链从未触发 | 确认 `retry.modelFallback` 为 `true`，检查 `retry.fallbackOn`，确认键与当前角色或 `provider/model-id` 匹配，并确认回退服务提供商具有有效凭据。 |
| 切换或启动时出现 `Unknown model` | 运行 `omp models find <name>` 查看确切可用的 `provider/model-id` 选择器，或运行 `omp models refresh` 获取新发布的模型。 |
| 图像检查报告没有视觉模型 | 将 `modelRoles.vision` 分配给支持图像输入的模型；分配仅支持文本的模型不会启用视觉能力。 |
| 在另一个仓库中角色更改消失 | 检查 `modelRoleStorage`。使用 `project` 时，保存到 `.omp/config.yml` 的分配仅在该仓库内生效。 |

## 相关内容

- [服务提供商](/docs/providers)：登录服务提供商并检查可用模型。
- [速度、用量与费用](/docs/usage)：快速/超快速/慢速模式、用量计量、账户轮换和费用控制。
- [预先漫步](/docs/prewalk)：使用强力模型制定计划，并在首次编辑时自动交接给更快的模型。
- [子智能体](/docs/subagents)：配置专用智能体和每个智能体的模型覆盖项。
