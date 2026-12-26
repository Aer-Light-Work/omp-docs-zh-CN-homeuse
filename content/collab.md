omp 有三种方式向其他人展示会话。它们在谁能操作以及哪些内容会离开你的计算机方面有所不同。

| 你想要 | 使用 |
|---|---|
| 一起处理一个会话。队友可以发送提示词并中断。 | `/collab` |
| 让其他人旁观会话，而不触碰会话。 | `/collab view` |
| 向观众直播你的终端，并提供聊天功能。 | `omp stream` |
| 录制会话，以便稍后回放或发布。 | `/record`，然后使用 `omp play` 或 `omp clip` |

若要发送对话快照而不是实时视图，请使用 `/share`。请参阅[会话](/docs/sessions)。

## 分享实时会话

在你想要分享的会话中，运行：

```text
/collab
```

omp 会输出两种加入方式，以及浏览器链接的二维码：

```text
Collab session started!
 • Join from another terminal: omp join "mgAYTZwEnpRQtca0CTgn-Q.gdJUbTovD94ofDaa8YvhY0-ty16w4fn8PgB6PLnoA30"
 • or any web browser: my.omp.sh/#mgAYTZwEnpRQtca0CTgn-Q.gdJUbTovD94ofDaa8YvhY0-ty16w4fn8PgB6PLnoA30
```

将其中一种方式发送给队友。他们可以通过三种方式加入：

- **从 shell 中：** `omp join "<link>"`
- **从正在运行的 omp 会话中：** `/join <link>`
- **从浏览器中：** 打开网页链接。无需安装 omp。

omp 中的访客会在自己的终端中看到同一个会话，包括实时输出、工具调用和状态行。智能体和所有工具仍在你的计算机上运行。当访客运行 `/leave`，或你停止分享时，他们之前的会话会恢复。

若要停止，请运行 `/collab stop`。

## 选择访客可以执行的操作

链接决定访问权限级别。

| 链接来源 | 访客可以 |
|---|---|
| `/collab` | 阅读整个会话、发送提示词、使用 `Esc` 中断智能体、回答智能体提出的问题，以及在 Agent Hub 中引导、终止或恢复你的子智能体。 |
| `/collab view` | 实时阅读所有内容，包括子智能体的转录记录。他们不能发送提示词、中断或控制智能体。 |

访客发送的提示词会连同他们的名字一起出现在所有人的转录记录中。使用 `collab.displayName` 设置你的名字；默认值是你的 OS 用户名。

访客不能更改模型、执行压缩、恢复会话，或在你的计算机上运行 shell 命令。这些操作由主机保留。尝试操作只读链接的访客会看到 **This collab link is read-only**。

只读房间处于活动状态时运行 `/collab`，会将其替换为完全控制房间。使用旧链接的访客需要新的链接。

## 协作命令

| 命令 | 作用 |
|---|---|
| `/collab` | 以完全控制权限开始分享，或再次显示当前链接。 |
| `/collab view` | 开始只读分享，或输出当前房间的只读链接。 |
| `/collab <relay>` | 通过指定的中继开始分享。 |
| `/collab status` | 显示链接和已连接人员。 |
| `/collab list` | 列出此计算机上所有正在分享的 omp 会话。不显示链接。 |
| `/collab stop` | 停止分享。 |
| `/join <link>` | 以访客身份加入共享会话。 |
| `/leave` | 以访客身份离开，或以主机身份停止分享。 |

一个链接对应一个会话。如果你运行 `/new`、`/resume` 或 `/fork`，房间会关闭，访客会断开连接。他们绝不会通过旧链接看到其他会话。

## 自动分享每个会话

将 `collab.autoStart` 设为在每个交互式会话启动时托管该会话，无需运行 `/collab`：

| 值 | 效果 |
|---|---|
| `off`（默认） | 仅在你运行 `/collab` 时分享。 |
| `view` | 托管每个会话。只能发放只读链接。 |
| `control` | 托管每个会话。可以发放能向会话发送提示词的链接。 |

若要获取自动启动会话的链接，请在该会话中运行 `/collab`，或从另一个终端请求链接：

```sh
omp collab list
omp collab link <instanceId>
omp collab link <instanceId> --view
```

`omp collab list` 会显示每个分享会话的实例 ID、PID、目录和模型。`omp collab link` 会输出其中一个会话的浏览器链接；`--view` 会请求只读链接。两者都接受 `--json`。

## 直播你的终端

`omp stream` 会将你的 omp 会话直播到 `live.omp.sh/<username>` 上的公共页面，并附带聊天栏。观众能看到终端显示的内容，但不能在会话中输入。

直播需要 Stencil 账户，且仅限受邀用户注册。登录一次即可：在 omp 中运行 `/login` 并选择 **Stencil**。你的 Stencil 用户名就是你的频道。

1. 在你的项目目录中，启动直播：

   ```sh
   omp stream --title "Refactoring the parser"
   ```

2. 在另一个终端中，于同一目录下启动 `omp`。直播期间启动的每个交互式会话都会作为独立窗格加入直播。它的状态行会显示 **● LIVE** 和观众人数。

3. 在直播终端中按 `Ctrl+C` 下播。

启动 `omp stream` 时已经在运行的会话不会接入直播。请重新启动它们。

直播终端是一个聊天控制台。输入消息并按 `Enter`，即可作为频道所有者聊天。`/title <text>` 可更改标题，`/quit` 可停止直播。

| 标志 | 默认值 | 作用 |
|---|---|---|
| `--title <text>` | 目录名称 | 直播标题，最多 120 个字符。 |
| `--server <url>` | `stream.serverUrl` | 要使用的直播服务器。 |
| `--no-tui` | 关闭 | 使用普通行日志，而不是全屏控制台。 |

## 录制并回放会话

在任意交互式会话中运行 `/record`，即可开始录制屏幕。状态行会显示 **● REC**。再次运行 `/record` 即可停止。omp 会输出文件的保存位置：

```text
Saved 4m12s recording to /tmp/omp-recordings/2026-09-22T10-00-00-1a2b3c4d.ompcast · replay: omp play · share: omp clip
```

录制文件保存在系统临时目录中的 `omp-recordings` 文件夹内。录制无需账户，且可与直播同时进行。

在终端中回放：

```sh
omp play                      # newest recording
omp play <file> -s 2 -i 1     # 2x speed, pauses capped at 1 second
```

播放期间，`Space` 可暂停和继续播放。按 `q`、`Esc` 或 `Ctrl+C` 退出。

将录制内容作为片段发布到 `live.omp.sh`：

```sh
omp clip -t "Streaming the lexer" -d "Rewrote the tokenizer live"
```

`omp clip` 会上传最新录制内容，或你指定的文件，并输出片段页面。它需要与 `omp stream` 相同的 Stencil 登录状态。

## 隐私

**协作。** 会话数据在你的计算机上加密后才会发送。中继会在你和访客之间转发消息，但无法读取消息。密钥是链接的一部分，因此链接是保护会话的唯一屏障：

- 任何拥有完整链接的人都可以阅读会话并操控你的智能体，而智能体会在你的计算机上运行工具。请像保护密码一样保护该链接。
- 任何拥有只读链接的人都可以阅读会话中的所有内容，包括智能体显示的文件内容。
- 访客加入时会收到之前的对话，而不仅仅是之后发生的内容。
- 顾问转录记录不会发送给访客。

**直播和录制。** 观众看到的是渲染后的屏幕，而不是会话数据。每行内容离开会话前，omp 都会使用 `••••••` 遮蔽机密信息：

- 名称看起来像机密信息的环境变量值，以及该目录的 `.env` 文件中的所有值；
- `.omp/secrets.yml` 和 `~/.omp/agent/secrets.yml` 中的条目；
- 常见凭据格式，例如服务提供商 API 密钥、JWT 和私钥块；
- 任何匹配你添加到 `stream.redactPatterns` 中的模式的内容。

> **警告：**脱敏功能只能识别 omp 知道的机密。omp 从未见过的特殊格式令牌会显示出来。流是公开的，已发送的行无法撤回。你在流控制台中输入的聊天消息不会脱敏。

屏幕上的其他所有内容对观看者都可见：你的提示词、文件内容、命令输出和路径。录制内容在捕获时也会以相同方式脱敏，因此片段上传的内容与录制文件中的内容完全一致。

请参阅[哪些内容会离开你的计算机](/docs/privacy)。

## 设置

| 设置 | 默认值 | 功能 |
|---|---|---|
| `collab.relayUrl` | `wss://my.omp.sh` | 未传入中继时，`/collab` 使用的中继。 |
| `collab.webUrl` | 空 | `/collab` 链接中使用的浏览器页面。留空时根据中继推导。 |
| `collab.displayName` | OS 用户名 | 向其他参与者显示的名称。 |
| `collab.autoStart` | `off` | 承载每个交互式会话的主机：`off`、`view` 或 `control`。 |
| `stream.serverUrl` | `https://live.omp.sh` | `omp stream` 和 `omp clip` 使用的服务器。 |
| `stream.redactPatterns` | 空 | 要在流和录制内容中遮盖的额外正则表达式。 |

## 故障排除

| 现象 | 解决方法 |
|---|---|
| **此协作链接为只读** | 你使用的是仅供查看的链接。请让主机运行 `/collab` 并发送完整链接。 |
| **协作已结束：…** | 中继关闭了房间，或连接落后太多。再次运行 `/collab` 并将新链接发送给访客。启用 `collab.autoStart` 后，omp 会自动承载一个替代房间。 |
| 访客的链接无法继续使用。 | 主机切换了会话或停止了共享。链接不会沿用到其他会话。 |
| `omp collab link` 因 `stale_generation` 而失败。 | 自你列出会话后，该会话启动了一个新房间。再次运行 `omp collab list`。 |
| **stream: a stencil.so account is required: run omp and use /login → Stencil, sign in to Stencil in Tern, or set STENCIL_API_KEY** | 使用 `/login` 登录并选择 **Stencil**。 |
| 会话没有显示在流中。 | 它是在 `omp stream` 之前启动的，或是在其他目录中启动的。请在流所在目录中重新启动。 |
| **no recordings in …; start one with /record** | `omp play` 和 `omp clip` 没有找到可用内容。请先录制一个会话，或传入文件路径。 |
| **omp play needs an interactive terminal** | 请直接在终端中运行 `omp play`，不要通过管道运行。 |

## 相关内容

- [会话](/docs/sessions)：将已完成的对话作为链接分享或导出
- [哪些内容会离开你的计算机](/docs/privacy)：omp 发送的内容及其去向的完整说明
- [子智能体](/docs/subagents)：协作访客可使用的 Agent Hub
- [CLI 参考](/docs/cli)：`omp join`、`omp collab`、`omp stream`、`omp play` 和 `omp clip` 的所有标志
