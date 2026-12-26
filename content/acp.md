[智能体客户端协议 (ACP)](https://agentclientprotocol.com) 让编辑器可以在自己的面板中运行编程智能体。编辑器会显示对话、差异和权限请求。omp 使用你已在终端中使用的模型、凭据、设置和技能来完成工作。

除了 omp，无需安装任何其他东西。每次打开一个对话线程时，编辑器都会为你在后台启动 omp 进程。你不需要运行服务器或开放端口。

如果你想在编辑器中一边看代码一边使用 omp，就用这种方式。要使用 omp 自带的界面，请在终端中运行 `omp`。要从自己的程序调用 omp，请参阅 [RPC](/docs/rpc)。

## 开始之前

1. 在编辑器运行你的项目的机器上[安装 omp](/docs/install)。
2. 登录模型服务提供商。在终端中运行 `omp`，输入 `/login`，然后完成登录。请参阅[服务提供商](/docs/providers)。
3. 找到 omp 的完整路径。从程序坞或开始菜单启动的编辑器通常无法读取 shell 的 `PATH`。

```sh
command -v omp
```

每个编辑器都需要填写相同的两个值：

| 字段 | 值 |
| --- | --- |
| 命令 | `omp`，或从 `command -v omp` 获取的完整路径 |
| 参数 | `acp` |

## 将 omp 添加到 Zed

1. 打开命令面板并运行 **agent: open settings**。
2. 前往 **External Agents**，点击 **Add Agent**，然后选择 **Add Custom Agent**。Zed 会打开你的设置文件。
3. 在 `agent_servers` 下添加一个 `omp` 条目：

```json
{
  "agent_servers": {
    "omp": {
      "type": "custom",
      "command": "omp",
      "args": ["acp"],
      "env": {}
    }
  }
}
```

4. 打开 Agent Panel，新建一个对话线程，然后选择 **omp**。

如果 Zed 报告找不到命令，请将 `"omp"` 替换为完整路径。若要仅向 omp 传递服务提供商的 API 密钥，请将密钥放在 `env` 中。

## 将 omp 添加到 JetBrains IDE

配备 AI Assistant 的 JetBrains IDE 从 `~/.jetbrains/acp.json` 读取自定义智能体配置。

1. 打开 **AI Chat** 工具窗口。
2. 点击右上角的菜单按钮，然后选择 **Add Custom Agent**。IDE 会创建并打开 `acp.json`。
3. 添加 omp，并使用可执行文件的完整路径：

```json
{
  "agent_servers": {
    "omp": {
      "command": "/full/path/to/omp",
      "args": ["acp"],
      "env": {}
    }
  }
}
```

4. 在 AI Chat 的智能体列表中选择 **omp**。

JetBrains 在[智能体客户端协议 (ACP)](https://www.jetbrains.com/help/ai-assistant/acp.html)中介绍了该文件的其他选项。

## 将 omp 添加到其他编辑器

所有 ACP 客户端的配置方式都相同：添加一个自定义智能体，将命令设为 `omp`，并将 `acp` 设为唯一的参数。协议网站维护着一份[客户端列表](https://agentclientprotocol.com/get-started/clients)。

当编辑器询问如何登录时，omp 会提供两个选项：

- **Use existing local credentials**：使用 omp 已有的登录凭据和 API 密钥。如果你已完成上述步骤，请选择此项。
- **Set up omp in terminal**：在终端中打开 omp 自带的登录流程。仅能启动终端的编辑器会提供此选项。

你为编辑器内置助手配置的模型密钥不会与 omp 共享。omp 使用自己的密钥。

## 在对话线程中工作

像在终端中一样输入请求：

```text
Rename issueToken to mintToken across this project, update every caller, and run the tests for the auth package.
```

omp 会将回复流式输出到面板中。其他行为取决于编辑器支持哪些功能：

| 如果编辑器支持 | omp 的行为 |
| --- | --- |
| 文件访问 | 通过编辑器读取文件，因此能看到未保存的更改；也通过编辑器写入文件，因此你能在打开的缓冲区中看到修改。 |
| 终端 | 在编辑器的终端中运行 shell 命令。 |
| 图像和附加上下文 | 接收你随消息附上的图像和文件。 |
| 会话历史 | 列出你之前的对话线程，并允许你重新打开、派生或关闭它们。 |

如果不支持文件访问，omp 会直接读写磁盘上的文件，因此请先保存缓冲区中的更改。如果不支持终端，omp 会自行运行命令并报告输出。

对话线程就是一个普通的 omp 会话。之后可以在终端中使用 `omp --resume` 继续该会话。请参阅[会话](/docs/sessions)。

### 切换模式、模型和思考级别

omp 为编辑器提供三个控件。它们的位置因编辑器而异。

| 控件 | 选项 |
| --- | --- |
| **Mode** | **Default**，或选择 **Plan**，在更改任何文件之前先调查并拟定计划。 |
| **Model** | 使用当前登录凭据时 omp 可用的所有模型。 |
| **Thinking** | **Off**、**Auto**，或所选模型支持的级别。 |

在模式控件中选择 **Plan**，即可进入计划模式。omp 会向你展示拟定好的计划，并在进行任何修改之前等待你批准。请参阅[计划模式](/docs/plan)。

### 使用斜杠命令

编辑器的命令菜单会列出无需终端界面即可运行的 omp 斜杠命令，例如 `/compact` 和 `/mcp`，以及你的技能和自定义命令。会打开终端界面的命令不会列出，例如 `/login` 和 `/quit`。请改用终端登录。

## 批准 omp 的操作

在编辑器中，omp 执行以下最难撤销的操作前会征求你的批准：

- 运行 shell 命令；
- 删除文件；
- 移动或重命名文件，包括在更大范围的修改中执行这些操作。

编辑器会显示批准请求，并提供四个选项：**Allow once**、**Always allow**、**Reject** 和 **Always reject**。选择带有“始终”的选项只对当前对话线程有效。常规的文件内容修改无需批准。

如果你拒绝请求或关闭提示，或者编辑器无法显示该提示，操作就不会执行。

对于你信任的项目，可主动关闭这些提示。你可以在[设置](/docs/settings)中配置批准模式：

```yaml
tools:
  approvalMode: yolo
```

也可以在编辑器的启动参数中添加一个标志：

```json
{
  "command": "omp",
  "args": ["acp", "--approval-mode", "yolo"]
}
```

如果你在 `tools.approval` 中将某个工具设为 `prompt` 或 `deny`，该工具仍会要求批准或被阻止。

若要让上述列表之外的操作也需要批准，请选择更严格的模式，例如 `always-ask`。这些额外的批准请求要求编辑器能够显示 omp 的批准表单；如果编辑器无法显示表单，工具调用就会被拒绝。请参阅[工具批准](/docs/approvals)。

## 设置和 MCP 服务器

omp 在编辑器中读取的设置与在终端中相同：你的全局设置，以及对话线程所在文件夹的项目设置。你在 `acp` 之后添加的任何启动标志都会应用于该编辑器中的每个对话线程，例如 `--model` 或 `--config extra.yml`。

MCP 服务器是个例外。在 ACP 对话线程中，编辑器决定向 omp 提供哪些 MCP 服务器，omp 不会从自己的 MCP 配置中加载服务器。请在编辑器的设置中添加服务器，然后新建一个对话线程。请参阅 [MCP 服务器](/docs/mcp)。

## 故障排查

| 症状 | 修复方法 |
| --- | --- |
| 编辑器提示找不到命令 | 使用 `command -v omp` 打印的完整路径作为命令。对于远程项目，请在远程计算机上安装 omp 并登录。 |
| 线程已打开，但没有模型回答 | omp 没有可用的登录状态。在终端中运行 `omp`，输入 `/login`，然后启动新线程。仅在 shell 配置文件中设置的 API 密钥可能无法传递给从程序坞启动的编辑器；请将它们放入智能体的 `env`。 |
| **Model** 中缺少你想要的模型 | 列表仅包含你的登录状态已解锁的模型。登录该服务提供商，然后启动新线程。 |
| omp 看不到未保存的更改 | 编辑器不会向智能体提供文件访问权限。请先保存文件。 |
| 权限提示从未出现，且操作失败 | 编辑器没有响应请求。请更新编辑器，或按上文所示设置审批模式。 |
| 缺少 MCP 工具 | 在编辑器中配置服务器，而不只是配置在 omp 中，然后启动新线程。 |
| 在终端中运行 `omp acp` 会打印 `omp acp: ACP server speaking JSON-RPC over stdio.` 并等待 | 这是正常的。该命令应由编辑器启动，而不是手动启动。按 `Ctrl+C`。 |
| 你需要查看编辑器和 omp 之间的对话 | 在 Zed 中运行 **dev: open acp logs**。omp 会将自己的日志写入 `~/.omp/logs/`。 |

## 面向 ACP 客户端开发者

`omp acp` 通过 stdio 使用 ACP：JSON-RPC，每行一条消息。stdout 仅用于协议，诊断信息从 stderr 读取。`omp --mode acp` 也是同样的东西。

omp 支持创建、列出、加载、恢复、分叉和关闭会话。它接受提示词中的图像和嵌入式上下文，以及通过 stdio、HTTP 和 SSE 连接的 MCP 服务器。当客户端声明具备文件系统和终端能力时，它会使用这些能力，并通过标准权限请求来请求许可。消息架构见 [ACP 规范](https://agentclientprotocol.com)。

## 相关内容

- [工具审批](/docs/approvals)：审批模式和按工具配置的策略
- [计划模式](/docs/plan)：**Plan** 模式的作用
- [服务提供商](/docs/providers)：在首次开启线程前登录
- [RPC](/docs/rpc)：omp 自有协议，适用于非编辑器宿主
