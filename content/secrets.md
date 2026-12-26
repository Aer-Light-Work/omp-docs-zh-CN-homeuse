本页介绍 omp 如何存储、加密、选择、传输和代理**服务提供商凭据**（OAuth 登录和 API 密钥）。如果你想在提示词和工具结果发送给模型服务提供商之前遮盖其中的机密信息，请参阅[哪些数据会离开你的机器](/docs/privacy#redact-secrets-before-they-leave-your-machine)。

建议在会话中使用 `/login` 登录（或在 shell 中使用 `omp login`）。这样可以避免密钥进入 shell 历史记录，还能自动刷新 OAuth 令牌，并让你在同一菜单中查看或移除账号：

```text
/login
/login anthropic
/logout anthropic
```

只将 API 密钥或回调 URL 粘贴到 omp 的登录提示中，切勿粘贴到聊天消息中。omp 不会将 `/login <callback-or-code>` 命令写入编辑器历史记录。

## 凭据的存储位置与静态加密

未配置身份验证代理时，凭据存储在以下位置的 SQLite 数据库中：

```text
~/.omp/agent/agent.db
```

命名配置档（`--profile`）、`PI_CODING_AGENT_DIR` 和 XDG 数据目录都可能改变此文件的位置；`/login` 会在保存后输出当前使用的路径。在 POSIX 系统上，omp 以权限模式 `0700` 创建目录，并以权限模式 `0600` 创建数据库。请使用相同的权限保护 `agent.db-wal`、`agent.db-shm` 和备份。

### 使用操作系统凭据库加密凭据（`auth.encrypt`）

omp 可以使用保存在操作系统凭据库中的 32 字节主密钥，对 `agent.db` 中的凭据行进行 AES-256-GCM 加密。支持的凭据库包括 macOS 钥匙串、Windows 凭据管理器和 Linux Secret Service 密钥环。

未设置 `auth.encrypt` 时（默认）：

- 已有的未加密存储保持不加密；
- 已有的加密存储保持加密；以及
- 如果操作系统凭据库无需提示用户即可响应，新建的存储会自动加密。无头主机（SSH 会话、CI、无显示环境的 Linux）绝不会自动访问凭据库。

要显式控制加密，请在全局 `~/.omp/agent/config.yml` 中设置 `auth.encrypt`（项目配置无法更改此设置），或导出 `OMP_AUTH_ENCRYPT`：

```yaml
# ~/.omp/agent/config.yml
auth:
  encrypt: true   # or OMP_AUTH_ENCRYPT=1
```

设置 `auth.encrypt: false`（或 `OMP_AUTH_ENCRYPT=0`）后，omp 会在下次启动时解密已加密的凭据行（最后读取一次凭据库），之后不再使用操作系统凭据库。

要备份主密钥或将其复制到另一台机器：

```sh
omp auth key                           # print the base64 master key (keep secret)
omp auth key | ssh host omp auth key - # install on another machine and re-encrypt its agent.db
```

> **注意：** Google AI Ultra 登录绑定到设备专用密钥，即使你复制数据库或配置身份验证代理，登录凭据也仍保留在该机器的 `agent.db` 中。请在每台机器上分别登录。

## 优先使用哪项凭据

同一服务提供商存在多项凭据时，omp 按以下顺序选用第一项匹配的凭据：

| 优先级 | 来源 | 说明 |
|---|---|---|
| 1 | `omp --api-key <key>` | 仅在本次运行中覆盖所选模型的服务提供商凭据。请避免在共享主机上使用（在 shell 历史记录和进程列表中可见）。 |
| 2 | `models.yml` 中的 `providers.<id>.apiKey` | 显式覆盖服务提供商凭据，通常用于自定义 `baseUrl` 或网关。其优先级特意设为高于已存储的 OAuth 登录。 |
| 3 | 已存储的 OAuth 登录 | 自动刷新，并在多个账号之间轮换使用。 |
| 4 | 通过 `/login` 保存的 API 密钥 | 通过交互式 `/login` 保存的密钥优先于环境变量。 |
| 5 | 扩展服务提供商的 `apiKey` 后备凭据 | 当扩展同时注册了 `apiKey` 引用和登录流程时使用。 |
| 6 | 服务提供商环境变量 | 包括从 `.env` 文件加载的值（例如 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`GEMINI_API_KEY`）。 |
| 7 | 其他已存储的静态 API 密钥 | 例如迁移到身份验证代理的密钥。 |

由于已存储的 `/login` 凭据优先于环境变量，导出 `ANTHROPIC_API_KEY` **不会**覆盖现有的 `/login anthropic` 会话。请先运行 `/logout anthropic`，或在 `models.yml` 中固定使用该密钥。

## 如何加载 `.env` 文件

查找服务提供商环境变量之前，omp 会按以下顺序加载 `.env` 文件。对每个变量，采用第一个**非空**值：

1. 进程环境中已有的非空值
2. `<project>/.env`
3. `~/.omp/agent/.env`（当前智能体目录）
4. `~/.omp/.env`（当前配置根目录）
5. `~/.env`

进程环境中的空变量可以由 `.env` 文件填充。在同一文件中，`OMP_*` 键的值也会同步给对应的 `PI_*` 名称。切勿将含有机密信息的 `.env` 文件提交到版本控制系统。

## 管理多个账号和退出登录

再次运行 `/login <provider>` 可添加另一个账号、组织或工作区（例如个人 Claude Max 套餐和一个 Team 席位，或多个 ChatGPT 工作区）。omp 会自动轮换使用已存储的账号；请参阅[速度、用量与费用](/docs/usage#rotate-across-multiple-accounts)。

运行 `/logout`（或 `/logout <provider>`）可移除选中的**一个**已存储账号。`/logout` 不会取消设置环境变量、移除 `models.yml` 密钥或清除 `--api-key`；移除凭据后，如果仍有其他来源生效，omp 会告知你。

删除本地凭据行不会在服务提供商端撤销令牌。如果机器丢失或密钥泄露：

1. 在服务提供商的安全控制台中撤销 OAuth 授权或 API 密钥（对于 Google AI Ultra，`/logout google-ai-ultra` 还在 `F5` 上提供 **Disconnect Google Account** 选项）。
2. 使用 `/logout` 移除本地条目。
3. 重新登录或更换密钥，并在 `/login` 中验证。

## 在机器之间复制凭据（`omp auth`）

使用 `omp auth export` 和 `omp auth import`，可将本地存储的凭据从一台机器的 `agent.db` 转移到另一台机器：

```sh
# Export to a file (keep it secret and delete after import)
omp auth export > credentials.json
omp auth import credentials.json

# Or copy directly over SSH without writing a file
omp auth export | ssh devbox omp auth import -
```

`omp auth import` 会将凭据合并到目标存储中：导入的 OAuth 登录会替换同一账号的现有登录，导入的 API 密钥会替换该服务提供商已存储的 API 密钥，其他凭据保持不变。这两个命令仅操作本地 `agent.db`，如果配置了身份验证代理，就会拒绝运行。

> **警告：** `omp auth export` 会输出仍然有效的机密信息，包括 OAuth 刷新令牌。如果服务提供商在使用刷新令牌时会轮换该令牌，就只接受最新的令牌。一旦第二台机器刷新令牌，原来的机器可能会退出登录。要在多台机器之间共享有效的 OAuth 账号而不发生令牌冲突，请改用身份验证代理。

## 跨机器共享凭据（`omp auth-broker`）

如果多台受信任的机器需要共享同一账号池，并将 OAuth 刷新令牌保留在一台主机上，请使用 `omp auth-broker`。

在身份验证代理主机上：

```sh
omp auth-broker login anthropic
omp auth-broker serve                # default bind: 127.0.0.1:8765
omp auth-broker token                # print the bearer token
```

如果身份验证代理位于远程主机，而 OAuth 浏览器回调必须到达你的笔记本电脑，请通过 SSH 隧道转发回调：

```sh
omp auth-broker login anthropic --via=user@broker
```

身份验证代理使用明文 HTTP，因此请仅通过私有网络（如 Tailscale 或 WireGuard）访问它，或将其置于终止 TLS 的反向代理之后。

在每台客户端机器上，通过环境变量或全局 `~/.omp/agent/config.yml` 将 omp 指向身份验证代理（项目配置绝不能重定向凭据）：

```sh
export OMP_AUTH_BROKER_URL="https://auth.example.internal"
export OMP_AUTH_BROKER_TOKEN="<broker-token>"
omp auth-broker status
```

身份验证代理的主要行为：

- **信任边界：**客户端会收到 API 密钥和 OAuth **访问**令牌，以便直接调用服务提供商；OAuth **刷新**令牌则保留在认证代理上。客户端在 `~/.omp/cache/auth-broker-snapshot.enc` 缓存一份短时有效的加密快照。
- **失败时关闭：**如果设置了 `auth.broker.url` 却未提供令牌，启动将失败，而不会静默回退到本地 `agent.db`。
- **迁移与轮换：**使用 `omp auth-broker migrate --from-local` 上传现有的本地凭据（按需添加 `--include-oauth` 或 `--include-env`）。使用 `omp auth-broker token --regenerate` 轮换认证代理的持有者令牌，然后重启认证代理并更新客户端。

## 在不共享令牌的情况下代理请求（`omp auth-gateway`）

当可信度较低的客户端（容器、CI 运行器、辅助工具）需要调用模型，但不能接收服务提供商的 API 密钥或 OAuth 令牌时，请使用 `omp auth-gateway`。

### 网络网关（`serve`）

网络网关位于认证代理之前，提供 OpenAI、Anthropic、Responses、pi-native、图像、语音、转录、嵌入、重排序和 Spotlight 路由：

```sh
omp auth-gateway serve               # default bind: 127.0.0.1:4000
omp auth-gateway token               # print or --regenerate the gateway bearer
omp auth-gateway check               # verify broker credentials
```

要为特定工具或 CI 作业签发受限令牌，请传入 `--clients=<file>`，其中包含 SHA-256 令牌摘要（`tokenSha256`）、允许的 `models`，以及可选的 `accounts`（来自 `omp usage accounts` 的身份键）：

```json
{
  "ci": {
    "tokenSha256": "<hex-sha256-of-client-token>",
    "models": ["anthropic/claude-opus-5-5", "openai-codex/*"],
    "accounts": {
      "anthropic": ["email:ci@example.com|org:org-team"]
    }
  }
}
```

客户端令牌无法查询 `/v1/usage`，也无法使用未列出的模型或账户。令牌每 10 秒重新加载一次，无需重启网关。

### 本地父进程网关（`stdio`）

对于单个受信任的本地父进程（编辑器、脚本或辅助工具），请运行：

```sh
omp auth-gateway stdio
```

`stdio` 无需端口、持有者令牌或认证代理——它从 `stdin` 读取逐行 JSON 请求，并使用 omp 自身的凭据、`models.yml` 和模型角色（包括 `@role` 选择器和 `retry.fallbackChains`）。

## 设置

| 设置 | 默认值 | 作用 |
|---|---|---|
| `auth.encrypt` | 未设置 | 强制使用操作系统的凭据库（`true`、`false` 或 `OMP_AUTH_ENCRYPT`）对 `agent.db` 凭据进行 AES-256-GCM 加密。仅限全局设置。 |
| `auth.broker.url` | 未设置 | 共享 `omp auth-broker serve` 实例的 URL（`OMP_AUTH_BROKER_URL`）。仅限全局设置。 |
| `auth.broker.token` | 未设置 | 认证代理的持有者令牌（`OMP_AUTH_BROKER_TOKEN`）。仅限全局设置。 |
| `auth.unpausedProviders` | `[]` | 重新启用因账户风险而暂停的服务提供商。仅限全局设置。 |

## 故障排查

| 现象 | 解决方法 |
|---|---|
| 导出的 API 密钥被忽略 | 已存储的 `/login` 账户、`models.yml` 密钥或 `--api-key` 的优先级高于环境变量。运行 `/logout <provider>` 或检查 `/login`，查看当前使用的是哪个来源。 |
| 执行 `/logout` 后，服务提供商仍处于已认证状态 | 你还有另一个已存储的账户、已导出的环境变量、`.env` 条目或 `models.yml` 密钥。查看 `/logout` 执行后的消息，确认剩余的凭据来源。 |
| `omp auth export` 拒绝运行 | 已配置认证代理；凭据位于认证代理主机上，而不在本地 `agent.db` 中。请在认证代理主机上运行 `omp auth export`，或清除 `auth.broker.url`。 |
| 远程计算机上的浏览器 OAuth 回调失败 | 使用服务提供商的设备授权流程（例如 `/login openai-codex-device`），在提示时粘贴回调 URL 或代码，或使用 `omp auth-broker login <provider> --via=user@host`。 |
| 认证代理客户端无法启动 | 运行 `omp auth-broker status`。确认 URL 可访问，并且 `OMP_AUTH_BROKER_TOKEN` 与正在运行的认证代理匹配（执行 `--regenerate` 后重启认证代理）。 |

## 相关内容

- [服务提供商](/docs/providers)：各服务提供商的登录步骤、套餐路由和注意事项。
- [哪些信息会离开你的计算机](/docs/privacy)：敏感信息脱敏（`secrets.yml`）和出站网络流量。
- [环境变量](/docs/env)：各服务提供商和认证设置对应的确切环境变量名称。
- [速度、用量与成本](/docs/usage)：账户轮换、用量限制和 `omp usage accounts`。
