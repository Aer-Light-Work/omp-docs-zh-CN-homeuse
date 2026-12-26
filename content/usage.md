omp 让你直接控制服务提供商处理请求的速度、订阅配额的消耗方式以及会话费用。速度切换会立即对当前会话生效；持久化服务层级设置、账号轮换和支出上限在交互式使用和自动化运行中均有效。

可以立即运行的常用命令：

```text
/fast            # toggle faster priority serving for the active model
/slow            # toggle lower-cost flex serving (or Anthropic low priority)
/usage           # view current plan limits and reset timers
```

在 Shell 中：

```sh
omp usage
omp --warn-cost 5 --max-cost 15 "Refactor the test suite"
```

## 使用 `/fast`、`/ultrafast` 和 `/slow` 更改速度

速度命令可切换当前会话的服务提供商服务层级，不会更改已保存的设置。不带参数运行任一命令即可切换模式；传入 `on` 或 `off` 可显式设置模式（`/slow` 也接受 `status`）。

| 命令 | 通俗说明 | 支持的服务提供商 |
|---|---|---|
| `/fast [on\|off]` | 请求使用服务提供商的优先或快速通道。响应更快，但 token 单价更高或套餐配额消耗更快。 | OpenAI / Codex（`priority`）、直连 Anthropic（支持的 Claude 模型使用 `speed: "fast"`；在 Bedrock/Vertex 上会忽略此设置）、Google Gemini API 和 Vertex（`priority`）、Devin 快速通道 |
| `/ultrafast [on\|off]` | 在服务提供商明确提供最低延迟服务层级时请求使用该层级。旧版 `/fast ultra` 也可启用此模式。 | 支持此模式的 OpenAI API 预览模型和 Codex/中继模型 |
| `/slow [on\|off\|status]` | 以更高的延迟换取更低的费用或更长的可用时间。 | OpenAI 和 Google（`flex` 层级：更便宜，但更慢）；Anthropic 订阅（达到会话上限后，如果 Anthropic 提供低优先级通道，则通过该通道继续运行） |

如果处理某个轮次的 OpenAI/Codex 账号拒绝使用更快的服务层级，omp 会以标准速度重试该轮次，而不是直接失败。

### 服务层级通俗说明

你可以在 `/settings` 或 `~/.omp/agent/config.yml` 中为每个服务提供商系列设置默认服务层级，让新会话自动使用该层级：

| 层级值 | 含义 | 适用范围 |
|---|---|---|
| `none` | 省略服务层级参数（采用服务提供商的标准行为）。 | 所有系列（默认） |
| `auto` | 由服务提供商选择其默认层级。 | OpenAI |
| `default` | 按标准优先级处理。 | OpenAI |
| `flex` | 在有闲置容量时以更低费用处理，但延迟更高。 | OpenAI、Google |
| `scale` | 有可用的 OpenAI Scale Tier 额度时使用该额度。 | OpenAI |
| `priority` | 处理速度更快，但费用更高或配额消耗更快。 | OpenAI、Anthropic、Google、Devin |
| `ultrafast` | 在可用时以最低延迟处理请求。 | OpenAI |

配置示例：

```yaml
tier:
  openai: priority
  google: flex
  subagent: inherit   # tracks the main session's live /fast state
  advisor: none       # keep advisor calls on standard speed
```

如果只想在本次启动时为 OpenAI 模型设置服务层级，请传入 `--service-tier <value>`（例如 `omp --service-tier flex`）。

### Anthropic 慢速模式

使用 Claude 订阅时，`/slow on` 会设置 `providers.anthropic.slowMode: auto`。当会话达到 5 小时上限且 Anthropic 提供低优先级通道时，omp 会在短暂的收尾宽限期（如有）结束后自动切换到该通道。每周上限仍然适用，等待闲置容量期间，响应可能会暂停。运行 `/slow off` 可恢复标准行为。

## 查看用量限制和历史记录

在会话中运行 `/usage`（或 `/usage show`），可查看所有已通过身份验证的账号当前的配额窗口、剩余配额、套餐层级和重置倒计时（例如 Claude 的 5 小时／每周／额外用量计量项、ChatGPT/Codex 的 5 小时／每周／Spark 计量项、Kiro 的每月／奖励／附加额度、ClinePass 的配额窗口，以及 GitHub Copilot 和 LiteLLM 的用量信息）。

在 Shell 中，`omp usage` 会输出相同的明细，并提供额外的报告选项：

```sh
omp usage                         # live breakdown across all providers
omp usage --provider anthropic    # filter to one provider
omp usage --redact                # shorten emails/IDs for sharing screenshots
omp usage --json                  # machine-readable output
omp usage --history --days 30     # recorded hourly usage-limit snapshots
omp usage clients --days 30       # per-machine / per-app token burn (broker/gateway)
omp usage accounts                # OAuth identity keys for account pools (no tokens)
omp usage invalidate              # clear cached usage reports
```

> **注意：** 用量报告取决于各服务提供商公开的信息。对于不公布配额数值的服务提供商，例如使用按量付费 API 密钥的服务提供商，不会在 `/usage` 中显示。

## 使用已保存的速率限制重置额度

如果你的 ChatGPT（Codex）或 Claude 订阅有已保存的速率限制重置额度，可以在会话或 Shell 中列出或兑换这些额度：

```sh
omp usage reset                # list saved resets with each account's <provider>/<id>
omp usage reset codex/3        # spend one saved reset on account 3
```

在会话中，运行 `/usage reset` 可打开选择器，运行 `/usage reset <provider>/active` 可为当前账号使用一次重置额度。

你也可以让 omp 在账号受限且需要长时间等待时自动兑换已保存的重置额度，或在额度即将过期时及时使用。Codex（`codexResets.*`）和 Claude（`claudeResets.*`）分别配置，每个窗口（`autoRedeem5h`、`autoRedeemWeekly`，以及 `claudeResets.autoRedeemFable`）均默认为 `unset`：

- `unset` — 使用前以交互方式询问；无头运行时从不使用。
- `yes` — 自动使用符合条件的重置额度，无需询问。
- `no` — 从不为该窗口使用重置额度。

## 在多个账号间轮换

如果你在同一家服务提供商有多个订阅、组织或工作区，例如同时拥有个人 Claude Max 账号和一个 Team 席位，或拥有两个 ChatGPT 工作区，请再次运行 `/login <provider>`，并逐一登录。

omp 会自动：

- 将需要特定套餐的模型（例如 Pro 套餐中的 Codex `-spark` 模型）路由到符合条件的账号；
- 按剩余配额在各账号间分配负载；
- 在某个账号达到速率限制时轮换到下一个可正常使用的账号。

要在达到硬性上限*之前*切换账号（随后再切换到已配置的备用模型），请启用基于用量的回退：

```yaml
retry:
  usageAwareFallback: true
  usageReservePct: 10
  usageReservePolicy: confirm   # confirm | auto | fail-closed
```

如果希望特定子智能体仅使用部分 OAuth 账号，请在 `task.agentAccountPools` 中列出这些账号的身份键（从 `omp usage accounts` 获取）：

```yaml
task:
  agentAccountPools:
    reviewer:
      anthropic:
        - "email:you@company.com|org:org-team"
```

使用账号池的服务提供商只会为该智能体使用列出的账号，绝不会回退到 API 密钥。

## 跟踪费用并设置上限

omp 会跟踪主会话及其子智能体的 token 用量和计量费用：

- **状态栏：** 内置的 `cost` 区段显示当前会话的累计支出（已包含在默认状态栏预设中；如需自定义区段，请参阅[主题与状态栏](/docs/themes)）。
- **Agent Hub（`Alt+A`）：** 显示各子智能体的 token 用量、请求次数、活跃时长和计量费用。
- **本地统计仪表板：** 在会话中运行 `/stats`（或在 Shell 中运行 `omp stats`），可打开本地网页仪表板，查看已保存会话的 token 用量和费用汇总。
- **支出上限：** 传入 `--warn-cost <usd>` 可在会话总支出（包括子智能体）达到阈值时发出一次警告；传入 `--max-cost <usd>` 可在达到上限后停止发送新的模型请求（已发出的请求会继续完成；`--print` 模式会以退出码 `3` 退出）。

```sh
omp --print --warn-cost 2 --max-cost 5 "Update the API client and run tests"
```

### 提示词缓存和缓存预热

提示词缓存可以降低长会话的延迟和 token 费用。以下两项设置控制 omp 如何管理受支持的服务提供商（Anthropic、Bedrock、OpenRouter、OpenAI）上的缓存有效期：

- `providers.cacheRetention`（`auto` 默认、`short`、`long`、`none`）：`auto` 使用服务提供商默认值（Anthropic OAuth 订阅为 1 小时，API 密钥为 5 分钟）；`long` 在支持的情况下请求更长的 TTL；`none` 禁用提示词缓存。
- `providers.cacheWarming`（`idle` 默认、`streaming`、`off`）：在暖提示词前缀过期前不久刷新它，这样多步工具运行或短暂暂停就不必再次支付完整的缓存写入成本。如果你不希望轮次之间发送后台保活请求，请设为 `off`。

## 设置

| 设置 | 默认值 | 功能 |
|---|---|---|
| `tier.openai` | `none` | 默认 OpenAI / Codex 服务层级（`none`、`auto`、`default`、`flex`、`scale`、`priority`、`ultrafast`）。 |
| `tier.anthropic` | `none` | 默认直连 Anthropic 层级（`none`、`priority`）。 |
| `tier.google` | `none` | 默认 Gemini API / Vertex 层级（`none`、`flex`、`priority`）。 |
| `tier.devin` | `none` | 默认 Devin 层级（`none`、`priority`）。 |
| `tier.subagent` | `inherit` | 子智能体的服务层级（`inherit` 跟随主会话的实时层级）。 |
| `tier.advisor` | `none` | 顾问模型的服务层级。 |
| `providers.anthropic.slowMode` | `off` | `auto` 会在会话限制时启用 Anthropic 低优先级续接（由 `/slow` 切换）。 |
| `codexResets.autoRedeem5h` / `autoRedeemWeekly` | `unset` | 自动兑换已保存 Codex 重置的许可（`unset`、`yes`、`no`）。 |
| `codexResets.minBlockedMinutes` | `60` | 自动兑换 Codex 重置前的最短等待时间。 |
| `codexResets.keepCredits` | `0` | 保留备用的已保存 Codex 重置数量下限。 |
| `codexResets.expirySalvage` | `true` | 在 Codex 重置失效前使用它们（在 `codexResets.salvageHorizonHours` 内，默认 `12`）。 |
| `claudeResets.autoRedeem5h` / `autoRedeemWeekly` / `autoRedeemFable` | `unset` | 自动兑换已保存 Claude 重置的许可（`unset`、`yes`、`no`）。 |
| `claudeResets.minBlockedMinutes` | `60` | 自动兑换 Claude 重置前的最短等待时间。 |
| `claudeResets.keepCredits` | `0` | 保留备用的已保存 Claude 重置数量下限（挽救期限 `claudeResets.salvageHorizonHours`，默认 `12`）。 |
| `providers.cacheRetention` | `auto` | 提示词缓存保留策略（`auto`、`short`、`long`、`none`）。 |
| `providers.cacheWarming` | `idle` | 后台提示词缓存刷新模式（`idle`、`streaming`、`off`）。 |
| `task.agentAccountPools` | `{}` | 将具名子智能体限制为特定 OAuth 账户身份密钥。 |

## 故障排除

| 现象 | 解决方法 |
|---|---|
| `Fast mode is unavailable for the current model.` | 当前模型或服务提供商路由不支持优先/快速服务（例如在 Bedrock 或 Vertex 上使用 Claude）。切换模型或以标准速度运行。 |
| `/usage` 未显示你已登录的某个服务提供商 | 该服务提供商未提供配额 API（例如标准按量付费 API 密钥）。如果受支持的服务提供商显示的数据已过时，请运行 `omp usage invalidate`。 |
| 某个模型的费用显示为 `$0` | 标记为 **included** 的订阅方案或没有定价元数据的自定义模型不会报告按 token 计的美元费用。 |
| `omp --max-cost` 完成时略微超出上限 | 超出限制时已在进行中的请求会先完成，然后 omp 才停止发送新请求。 |

## 相关内容

- [模型和角色](/docs/roles)：配置回退链和 `retry.usageAwareFallback`。
- [服务提供商](/docs/providers)：连接多个账户并查看服务提供商特定的方案限制。
- [凭据和密钥](/docs/secrets)：管理已保存的账户，并通过身份验证代理集中跟踪用量。
- [主题和状态行](/docs/themes)：在页脚中显示或隐藏 `cost` 和 `usage` 部分。
