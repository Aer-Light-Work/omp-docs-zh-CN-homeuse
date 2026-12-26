工具审批介于模型提出工具调用与 omp 使用你的用户账户权限运行该调用之间。它控制文件读写、shell 命令、代码求值、浏览器和桌面控制、MCP 工具以及子智能体。

审批是一道确认边界，**不是**操作系统沙箱。一旦你批准某条 shell 命令或某个脚本，它就会使用你的账户通常拥有的文件系统和网络访问权限运行。

内置默认模式为 **`yolo`**（自动批准所有能力层级）。若要在运行 shell 命令和执行其他广泛操作前要求确认，请切换到 **`write`**（若还要对文件读写要求确认，请切换到 **`always-ask-cached`**）：

```yaml
# ~/.omp/agent/config.yml
tools:
  approvalMode: write
```

你也可以在 `/settings` 中更改 **Tool Approval**，或在不编辑配置的情况下仅为本次启动覆盖该设置：

```sh
omp --approval-mode write
omp --approval-mode always-ask-cached
omp --approval-mode always-ask
omp --yolo "apply the reviewed migration"   # alias for --auto-approve
```

## 选择审批模式

每次工具调用都属于一个能力层级：`read`（检查文件或元数据）、`write`（编辑工作区或会话状态）或 `exec`（运行 shell 命令、执行代码、操作浏览器或桌面，或运行子智能体）。未声明层级的自定义工具默认为 `exec`，MCP 服务器工具默认为 `write`。

| 模式 | 设置标签 | 自动运行 | 要求确认 |
|---|---|---|---|
| `always-ask` | **Always ask** | `read` 调用 | `write` 和 `exec` 调用 |
| `always-ask-cached` | **Ask and remember** | 不指定文件目标的 `read` 调用，以及针对已记住授权的文件和文件夹的此类调用 | 读取未记住授权的文件，以及 `write` 和 `exec` 调用 |
| `write` | **Write** | `read` 和 `write` 调用 | `exec` 调用（`bash`、`eval`、`browser`、`task` 等） |
| `yolo`（默认） | **Yolo** | `read`、`write` 和 `exec` 调用 | 不会仅因层级而要求确认（显式 `prompt` 规则、受限文件夹和安全检查仍会要求确认） |

## 询问并记住授权（`always-ask-cached`）

`always-ask-cached` 会在读写你尚未授权的文件前要求确认，并允许你记住授权，这样就不必在每个轮次都确认。

每条针对文件目标的审批提示都会在三个选项上方显示一个 **Remember across sessions** 开关：

- **Approve Directory: `<folder>`** — 授权访问该文件夹直属的文件（不包括任何子文件夹）。
- **Approve File**（目标为目录或 URL 时则为 **Approve**）— 仅授权访问指定目标。
- **Approve Once** — 仅批准本次调用。

关闭 **Remember across sessions** 时，授权只保留在内存中，仅对当前对话有效。开启时，授权保存到 `~/.omp/agent/approval-cache.db` 中，并适用于后续会话。

需要了解的关键行为：

- `write` 授权也涵盖对同一目标的 `read` 调用；`read` 授权则不涵盖写入或执行。
- 公开的 Web URL 无需审批；`localhost`、私有 IP、环回 IP、链路本地 IP、`.local`/`.internal` 名称和内部 URL（例如 `local://…`）与文件一样需要审批。
- 递归搜索（`grep`、`glob`、`ast_grep`、`find`）会深入子文件夹，因此会单独请求对整个目录树的授权。
- 由 `tools.approval.<tool>: prompt` 规则、受限文件夹、关键 bash 检查或服务提供商安全检查强制触发的审批提示，均不会提供授权选项。

你可以随时使用以下命令清除所有已记住的文件和文件夹授权（包括内存和 `approval-cache.db` 中的授权）：

```text
/forget-approvals
```

## 为单独的工具和 bash 设置规则

`tools.approval` 会针对单个工具覆盖当前模式。每条配置的值均为 `allow`、`prompt` 或 `deny`，并在**所有**模式下生效，因此你可以在 `yolo` 中阻止危险工具，或在 `write` 中自动放行可信工具：

```yaml
tools:
  approvalMode: write
  approval:
    bash: prompt
    read: allow
    eval: deny
    computer: deny
    mcp__filesystem_delete: deny
```

请使用审批提示或[内置工具](/docs/tools)中显示的确切工具名称。对于 MCP 工具，请使用注册名称（`mcp__<server>_<tool>`，如果工具名称已经以 `<server>_` 开头，则省略这个重复的前缀）。

以 bash 命令形式运行的工具（`tools.commands`）在派发时仍会按其自身的工具层级和 `tools.approval.<tool>` 策略接受检查，不会因 `bash` 规则而跳过检查。

### Bash 命令模式

使用按顺序排列的 `bash.patterns` 规则（以首条匹配的规则为准；仅支持 `*` 通配符），可以精细控制 shell 命令：

```yaml
tools:
  approvalMode: yolo
  approval:
    eval: deny          # bash.patterns does not govern shells spawned from eval

bash:
  patterns:
    - match: "git status*"
      approval: allow
    - match: "rm -rf *"
      approval: deny
    - match: "*deploy*"
      approval: prompt
```

- 默认情况下（`bash.allowCompoundCommands: false`），`allow` 规则只匹配独立的非复合命令，而 `deny` 和 `prompt` 规则也会匹配复合命令行中的片段。
- 设置 `bash.allowCompoundCommands: true` 可逐段评估扁平的 POSIX `&&` 命令链（如果任一片段匹配 `deny`，则拒绝整条命令链；如果所有片段都匹配 `allow`，则允许整条命令链）。
- `bash.allowedEnvVars` 列出确切的 `KEY` 名称（不支持通配符），这些名称可作为 `bash.patterns` `allow` 规则中允许出现的前置 `KEY=VALUE` 前缀。切勿列入会改变执行行为的变量，例如 `PATH`、`LD_PRELOAD` 或 `BASH_ENV`。
- 设置 `bash.gitGuard: true` 可在仓库的主检出目录中拒绝破坏性 git 命令（例如 `reset --hard`、`stash`、`rebase` 或 `clean`），但允许在链接的工作树中运行这些命令。

> **警告：**`bash.patterns` 仅管控 `bash` 工具。由于 `eval` 可以启动 shell 子进程，在限制命令时，请在 `tools.approval` 中对 `eval` 单独设置审批限制。

## 使用受限文件夹保护敏感目录

`tools.restrictedFolders` 指定受限文件夹，其中的**每一次**读取、写入、编辑、搜索或在该目录中运行命令的操作，都必须获得明确的交互式批准，无论采用哪种审批模式（包括 `yolo` 和 `--auto-approve`），也无论是否已有记住的授权：

```yaml
tools:
  restrictedFolders:
    - ~/secrets
    - ~/work/production-keys
```

- 受限文件夹不仅保护自身，也保护其下的每个文件和子文件夹。
- 以受限文件夹的上级目录为起点的递归搜索同样会要求确认，因为搜索会进入该文件夹。
- 未指定文件路径的工具（`bash`、`eval`、`browser`、MCP 工具）按其工作目录进行匹配。
- 受限文件夹的审批提示会显示 `Reason: Restricted folder: <folder>`，且只提供 **Approve** 或 **Deny**，不提供会话授权或“Always allow”。在无头运行中，涉及受限文件夹的调用会被拒绝。

## 使用工具拦截器自动阻止调用

**工具拦截器**（`toolInterceptor.enabled: true`，默认关闭）会在审批提示出现*之前*检查工具调用。规则匹配时，omp 会自动阻止该调用，并将你的 `message` 作为指导反馈给模型，让模型自行纠正，而不打断你。

`toolInterceptor.rules` 中的每条规则可通过正则表达式 `pattern`、由你的 `judge` 模型角色判断的自然语言是非条件 `question`（默认概率为 `threshold: 0.7`），或两者结合进行匹配（结合使用时，`pattern` 会在调用判定模型前进行快速预筛选）：

```yaml
toolInterceptor:
  enabled: true
  rules:
    - tools: bash
      pattern: "\\bcurl\\b.*\\|\\s*(sh|bash)\\b"
      message: "Do not pipe remote scripts directly into a shell. Download and inspect the file first."
    - tools: ["bash", "eval"]
      pattern: "prod|production"
      question: "Does this command mutate production data or infrastructure?"
      threshold: 0.7
      message: "Refusing production mutation; prepare a dry-run or migration file instead."
```

规则还接受 `tools`（可为单个名称、名称数组或 `*` 通配符，省略时匹配所有工具）、`flags`（用于指定正则表达式标志）、`suggestedTool`（仅在该替代工具处于启用状态时触发）以及 `whenPolicy`（`allow` 或 `prompt`）。

## 在审批提示中回应或引导

在交互式会话中，待处理的审批提示固定在输入框上方，并显示实际执行时将使用的确切参数（如有扩展钩子，则在钩子运行之后显示）：

| 控件 | 操作 |
|---|---|
| `Up` / `Down`, `Enter` | 选择 **Approve**、**Approve `<tool>` for this session** 或 **Deny** |
| `Ctrl+Enter` 或 `Ctrl+Q` | 立即批准此次调用 |
| `Esc` | 拒绝此次调用 |
| `Ctrl+O` | 展开工具调用的完整详情（用 `PgUp` / `PgDn` 滚动） |
| 输入消息并按 `Enter` | 将 **Deny** 改为 **Deny and send message**，拒绝待批准的请求，并用你的指令引导智能体 |

**Approve `<tool>` for this session** 仅在审批模式触发的提示中出现；由显式 `prompt` 策略、关键 bash 安全覆盖规则、受限文件夹或服务提供商安全检查触发的提示绝不会显示此选项。

## omp 如何作出审批决定

对于每次工具调用，omp 都会按以下顺序根据最终参数评估策略：

1. 工具声明的 `deny` 始终会阻止调用。
2. 接下来由你的 `tools.approval.<tool>: deny` 阻止调用。
3. 匹配 `tools.restrictedFolders` 时，强制显示普通的交互式提示（无法通过 `yolo` 或授权绕过）。
4. 在非 `yolo` 模式下，工具安全覆盖规则（例如 `rm -rf /` 或从远程获取内容后立即执行这类具有严重破坏性的 `bash` 形式）会强制显示提示，除非工具明确允许该调用。在 `yolo` 模式下，仅有安全覆盖规则时会跳过该规则，但工具或用户显式设置的 `prompt` 和 `deny` 策略仍然适用。
5. 先检查工具显式设置的 `allow`/`prompt`，再检查你的 `tools.approval.<tool>` `allow`/`prompt`。
6. 否则，当前审批模式会根据工具级别作出判断（在 `always-ask-cached` 中还会考虑已记住的授权）。
7. 如果 `toolInterceptor.enabled` 为 `true`，则在显示任何交互式提示之前运行拦截规则。

此外，桌面控制（`computer`）有两道严格的审批关卡：除非将 `tools.approval["computer.control"]` 显式设为 `allow` 或 `deny`，否则 `computer.control.acquire` 在任何模式下都会要求确认；由服务提供商发起的计算机安全检查**始终**要求交互式确认（即使在 `yolo` 中或启用了 `computer: allow`），在无头运行中则会拒绝调用。

## 无头运行、子智能体和 ACP

- **无头 / CI（`--print`）：** 没有用户可以回应提示，因此任何判定结果为 `prompt` 的调用都会被拒绝，并返回 `requires approval but no interactive UI available`。将 `tools.approvalMode: yolo` 与显式的 `deny` 条目配合使用，为任务不应使用的工具设置规则，并在隔离的账户或容器中运行。
- **子智能体：** 以无头方式运行，常规工具级别的审批判定采用 `yolo`，因为对父级 `task` 调用的批准就是其授权边界。子智能体仍会继承 `tools.approval`（`deny` 会阻止调用；`prompt` 会在无法确认时拒绝调用）和 `tools.restrictedFolders`。
- **ACP 编辑器（`omp acp`）：** 共用相同的全局、项目和 `--config` 设置。不过，即使配置架构的默认值为 `yolo`，未*显式*启用 `yolo` 的 ACP 会话仍会通过编辑器的权限提示来审批未匹配规则的 `bash` 调用和破坏性文件操作（`delete`、`move`、`edit` 中的文件删除或重命名）。对于无人值守的 ACP 会话，请传入 `omp acp --yolo`（或在配置中显式设置 `tools.approvalMode: yolo`）。参见[编辑器（ACP）](/docs/acp)。

## 设置

配置层按优先级从高到低依次为：运行时标志（`--approval-mode`、`--auto-approve`、`--yolo`）→ `--config` 覆盖层 → 项目 `.omp/config.yml` → 全局 `~/.omp/agent/config.yml` → 默认值。`tools.approval` 映射会深度合并；`bash.patterns` 和 `toolInterceptor.rules` 会将高优先级层的条目放到低优先级层的条目前面；`tools.restrictedFolders` 则由高优先级层整体替换。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `tools.approvalMode` | `yolo` | 默认模式：`always-ask`、`always-ask-cached`、`write` 或 `yolo`。 |
| `tools.approval` | `{}` | 按工具设置的策略映射（`allow`、`prompt` 或 `deny`），在所有模式下均生效。 |
| `tools.restrictedFolders` | `[]` | 其中的任何操作都必须获得明确批准的文件夹（及其子树）。 |
| `toolInterceptor.enabled` | `false` | 在提示用户审批前评估 `toolInterceptor.rules`。 |
| `toolInterceptor.rules` | 内置默认值 | 按顺序执行的正则表达式和/或判定器拦截规则（支持限定路径范围的条目）。 |
| `bash.patterns` | `[]` | 用于 `bash` 的有序 `match` / `approval` 通配符规则。 |
| `bash.allowCompoundCommands` | `false` | 对照 `bash.patterns` 逐段评估扁平的 POSIX `&&` 命令链。 |
| `bash.allowedEnvVars` | `[]` | `bash.patterns` `allow` 规则允许出现在命令开头的 `KEY=VALUE` 环境变量。 |
| `bash.gitGuard` | `false` | 拒绝在仓库的主检出目录中执行破坏性的 git 命令。 |

## 故障排查

| 现象 | 解决方法 |
|---|---|
| 调用失败并返回 `requires approval but no interactive UI available` | 你正在以无头方式运行（`--print` 或子智能体），且有一次调用的判定结果为 `prompt`。使用 `omp config get tools.approvalMode` 和 `omp config get tools.approval` 进行审查，然后设置 `yolo` 并配置范围明确的 `allow`/`deny` 规则，或改用交互式运行。 |
| 即使在 `yolo` 中，调用仍会触发提示 | 检查 `tools.restrictedFolders`、显式设置的 `tools.approval.<tool>: prompt`、`bash.patterns` `prompt` 规则、`computer.control`，或 ACP 针对 `bash`/破坏性编辑的默认审批关卡。 |
| `bash.patterns` 未阻止某条命令 | 检查规则顺序（以首条匹配规则为准），并确认模型是否通过 `eval` 而非 `bash` 执行了命令。在 `tools.approval` 中对 `eval` 设置审批限制。 |
| Ask and remember 一直询问是否批准已批准过的文件夹 | 文件夹授权仅涵盖直接子项，不涵盖子文件夹内的内容；递归搜索需要目录树授权。如果想从头开始，请运行 `/forget-approvals`。 |

## 相关内容

- [哪些数据会离开你的设备](/docs/privacy)：出站网络流量、机密信息脱敏和 `--offline` 模式。
- [凭据与机密信息](/docs/secrets)：如何存储服务提供商密钥和 OAuth 令牌，以及如何限定它们的适用范围。
- [内置工具](/docs/tools)：`tools.approval` 策略所用的确切工具名称。
- [编辑器（ACP）](/docs/acp)：编辑器的权限提示如何与审批模式配合。
