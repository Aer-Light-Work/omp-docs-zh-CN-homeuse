安全扫描是一种仅查找漏洞的审查：攻击者可控制的输入、攻击者可以利用的路径，以及攻击者可以造成的损害。它作为后台任务运行，绝不会编辑你的代码，并会保存扫描结果，方便你之后查看和比较。

在发布前、身份验证或权限发生更改后，或者在解析不可信输入的代码上运行安全扫描。对于一般代码质量，请改用[代码审查](/docs/review)。扫描结果干净并不能证明代码是安全的。

## 开始之前

安全扫描默认关闭，因为扫描会将代码仓库内容发送给你的模型服务提供商，并消耗你的配额。启用扫描：

```sh
omp config set security.enabled true
```

扫描还需要满足三项条件：

- **Git 代码仓库。** 在代码仓库内运行 omp。
- **活动模型。** 扫描使用你的会话当前选定的模型。
- **登录账号，而非 API 密钥。** 模型的服务提供商必须通过 `/login` 使用账号登录进行连接。不接受 API 密钥。例如，ChatGPT 订阅可通过 `openai-codex` 服务提供商使用；使用 API 密钥的 `openai` 服务提供商则不行。

如果你在该服务提供商处有多个账号，请在扫描前运行 `/session pin`，选择扫描要使用的账号。

## 运行扫描

扫描整个代码仓库：

```text
/security scan
```

omp 会返回扫描 ID 和操作 ID：

```text
Security scan secscan_… started as <operation-id>.
```

扫描会在后台运行。等待扫描期间，可以继续在会话中工作。

你也可以用自然语言提出请求：“扫描 `src/auth` 的安全性，并在扫描完成时告诉我。”

## 指定扫描范围

向 `/security scan` 添加选项，以审查整个代码仓库以外的范围。所有路径都相对于代码仓库根目录，即使你是在子文件夹中启动 omp。

| 你要审查的内容 | 命令 |
| --- | --- |
| 整个代码仓库 | `/security scan` |
| 某些文件夹或文件 | `/security scan --path src/auth --path src/session` |
| 除某些路径外的所有内容 | `/security scan --exclude vendor --exclude dist` |
| 两个修订版本之间的更改 | `/security scan --diff origin/main HEAD` |
| 当前检出内容，包括未提交和未跟踪的文件 | `/security scan --working-tree` |

`--path` 和 `--exclude` 可以重复使用，也可以进一步缩小 `--diff` 或 `--working-tree` 扫描的范围。排除项优先于包含项。

| 选项 | 作用 |
| --- | --- |
| `--path <path>` | 仅审查此文件或文件夹。 |
| `--exclude <path>` | 不审查此文件或文件夹。 |
| `--diff <base> <head>` | 审查从 `<base>` 到 `<head>` 的更改。 |
| `--working-tree` | 审查当前检出内容。 |
| `--knowledge-base <file>` | 提供威胁模型、安全策略或架构说明供审查者阅读。可重复使用。 |
| `--output <dir>` | 也将结果写入此文件夹。此文件夹必须为空，且位于代码仓库之外。 |
| `--archive-existing` | 与 `--output` 一起使用时，将已有的非空文件夹移到一旁，而不是报错退出。 |

> **注意：** 范围选项只限制审查和报告的内容，并非隐私边界。审查者可能会读取附近的代码以追踪调用路径，因此不要扫描包含你不希望服务提供商看到的材料的检出内容。

### 开始前检查范围

`/security plan` 接受相同的选项，但不会启动审查。它会检查范围并将其固定下来：

```text
/security plan --path src/auth --knowledge-base SECURITY.md
```

```text
Security plan secplan_… is ready. Fingerprint: ….
```

稍后使用计划的 ID 启动完全相同的计划：

```text
/security scan secplan_…
```

计划会固定文件、模型以及创建计划时所用的账号。如果其中任何一项自创建计划后发生变化，计划就会过期，omp 将拒绝启动该计划。请创建新计划。

## 跟踪正在运行的扫描

| 命令 | 作用 |
| --- | --- |
| `/security status` | 显示 omp 知道的所有扫描操作 |
| `/security status <operation-id>` | 显示一个操作的阶段、时间、当前发现数以及任何错误 |
| `/security cancel <operation-id>` | 请求停止正在运行的扫描 |

扫描会依次经过 `queued`、`preparing`、`reviewing` 和 `publishing` 阶段，最终结束于 `completed`、`partial`、`cancelled` 或 `failed`。`partial` 扫描在发布完整结果前就已结束；不要将其视为干净的扫描结果。

取消需要一点时间。持续检查 `/security status`，直到阶段显示为 `cancelled`。

## 查看结果

结果按项目保存。列出扫描，然后打开其中一个：

```text
/security scans
/security show <scan-id>
```

`/security scans` 每个扫描显示一行，其中包含其 ID、状态和发现数量。接着打开所需内容：

| 命令 | 显示内容 |
| --- | --- |
| `/security show security://scans/<scan-id>/findings` | 所有发现及其严重级别和标题 |
| `/security show security://scans/<scan-id>/findings/<finding-id>` | 一个发现的所在位置、证据以及修复方法 |
| `/security show security://scans/<scan-id>/report` | 完整书面报告 |
| `/security show security://scans/<scan-id>/coverage` | 已审查内容、已跳过内容以及待解决问题 |

严重级别为 `critical`、`high`、`medium`、`low` 或 `informational` 之一。

除了发现之外，也要查看覆盖范围。发现很少且覆盖范围有限的扫描，能告诉你的内容也很有限。

你也可以询问 omp 扫描结果：“解释上次安全扫描中的发现 `<finding-id>`，并向我展示相关代码。”

## 检查和跟踪发现

发现是模型提出的一项结论。采取行动前，请先检查它。

`/security validate` 会让你当前的会话重新阅读所引用的代码，而不做任何更改，并记录该发现是否成立：

```text
/security validate <scan-id> <finding-id>
```

随后，该发现会被标记为 `validated`、`rejected` 或 `partial`；如果检查本身失败，则会标记为 `error`。尚未经过任何人检查的发现标记为 `unvalidated`。

使用 `/security disposition` 记录你决定如何处理某项发现：

```text
/security disposition <scan-id> <finding-id> false_positive "Input cannot cross the authenticated boundary"
/security disposition <scan-id> <finding-id> fixed "Patched in the archive extraction path"
```

处理状态包括 `open`、`false_positive`、`accepted_risk`、`fixed` 和 `wont_fix`。除 `open` 外，每种状态都需要填写原因。

修复问题后，对相同范围再次运行扫描并进行比较：

```text
/security compare <before-scan-id> <after-scan-id>
```

比较结果会列出哪些发现未发生变化、哪些是新的，以及哪些已解决。

## 导出和导入

导出扫描结果以便分享或交给其他工具处理：

```text
/security export <scan-id> --output artifacts/results.sarif --format sarif
/security export <scan-id> --output artifacts/security-report.md --format report
```

| 格式 | 内容 |
| --- | --- |
| `bundle`（默认） | 将所有内容保存在一个 JSON 文件中 |
| `sarif` | SARIF，供代码扫描工具使用 |
| `report` | Markdown 格式的书面报告 |

从其他扫描器导入结果，以便将其与自己的结果一并保存：

```text
/security import artifacts/results.sarif
```

`/security import` 接受 SARIF 文件或 Codex Security 结果文件夹。

## 使用 Codex Security 云端扫描

如果你的 ChatGPT 账号拥有 Codex Security，omp 可以启动其云端扫描，并将扫描发现导入同一存储区。这是一项独立服务，拥有自己的配额。omp 绝不会在两者之间自动切换。

| 命令 | 作用 |
| --- | --- |
| `/security cloud scans` | 列出你账号的云端扫描配置 |
| `/security cloud start --repo-id <id> --repo-url <url> --environment <id> --lookback <days>` | 启动云端扫描。此操作会消耗你的云端扫描配额。 |
| `/security cloud status <configuration-id>` | 显示扫描进度 |
| `/security cloud pull <configuration-id>` | 将扫描发现导入此项目 |

`--lookback all` 会扫描完整历史记录。只有当检出内容中的 `origin` 远程仓库与云端扫描的代码仓库匹配时，才能拉取扫描结果。

## 扫描能够做什么以及不能做什么

- **它只读取，不写入。** 扫描会话只能搜索和读取代码仓库，不能做其他操作。它不会运行 shell 命令、加载扩展或 MCP 服务器，也不会编辑文件。
- **它始终使用同一个模型和同一个账户。** 如果某个模型或账户不可用，扫描不会切换到其他模型或账户，而是直接失败。
- **重启后无法继续。** 如果扫描运行期间 omp 退出，扫描会被标记为 `failed`。请重新启动扫描。
- **发现结果属于敏感信息。** 报告描述了如何攻击你的代码。请保护导出的文件，并记住，关闭 `security.enabled` 不会删除已存储的扫描结果。

## 故障排除

| 症状 | 解决方法 |
| --- | --- |
| **安全功能已禁用。使用 /security 前，请启用 security.enabled。** | 运行 `omp config set security.enabled true`。 |
| `Security: Security scans require a Git repository` | 在 Git 代码仓库内启动 omp。 |
| `Security: Security scan preflight requires an active model` | 使用 `/model` 选择模型。 |
| `Security: Security scans require a stored OAuth account for <provider>` | 使用 `/login` 登录该服务提供商。仅有 API 密钥是不够的。或者切换到你已登录的服务提供商提供的模型。 |
| `Security: Security output directory must be outside the scanned repository` | 将 `--output` 指向代码仓库之外的文件夹。 |
| 无法启动计划 | 规划完成后，文件、模型或账户发生了变化。请重新运行 `/security plan`。 |
| **此项目没有存储任何安全扫描。** | 此处尚未完成或导入任何扫描。请检查 `/security status`，查看是否有正在运行的扫描。 |

## 相关内容

- [代码审查](/docs/review)：检查更改的正确性和质量
- [哪些内容会离开你的设备](/docs/privacy)：扫描会向你的服务提供商发送哪些内容
- [服务提供商](/docs/providers)：登录服务提供商
- [工具审批](/docs/approvals)：控制 omp 在常规会话中可以运行什么工具
