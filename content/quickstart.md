本指南将带你从新打开的终端开始，完成并验证一次代码变更。开始时无需配置文件。

## 1. 安装 omp

在 macOS 或 Linux 上：

```sh
curl -fsSL https://omp.sh/install | sh
```

在 Windows（PowerShell）上：

```powershell
irm https://omp.sh/install.ps1 | iex
```

检查该命令是否在你的 `PATH` 中：

```sh
omp --version
```

你应该会看到已安装的版本号。如果 shell 找不到 `omp`，请运行安装程序输出的 `PATH` 那一行，然后打开一个新终端。对于通过 Homebrew、Bun、Nix 或 mise 进行的安装，请参阅[安装与更新](/docs/install)。

## 2. 打开项目并启动 omp

切换到一个你熟悉的代码仓库。启动 `omp` 时所在的目录将成为该会话的项目根目录。

```sh
cd ~/code/my-project
```

如果你打算使用 API 密钥而不是通过浏览器登录，请在启动前先在当前 shell 中导出密钥：

```sh
export ANTHROPIC_API_KEY=sk-ant-...
```

启动交互式应用：

```sh
omp
```

## 3. 登录并选择模型

首次以交互模式启动时，会打开包含六个步骤的设置向导：

1. **登录服务提供商：** 选择一个订阅或 OAuth 服务提供商并按 `Enter`，在浏览器中完成登录，然后返回终端。列表下方应显示 **Signed in to `<provider>`**。你可以连接多个服务提供商；完成后按 `Esc`（如果已导出 API 密钥，可直接按此键）。
2. **Choose your default model：** 登录后，omp 会发现该服务提供商的模型，并在尚未设置默认模型时自动选择一个。按 `Enter` 确认当前高亮的选项，或键入内容进行搜索，为新会话选择其他模型。
3. **Choose glyph mode：** 根据哪一行预览显示正常，选择 **Nerd Font**、**Unicode** 或 **ASCII**。
4. **Choose composer shape：** 选择提示词输入区和状态行的布局。
5. **选择主题：** 在列表中移动以实时预览主题，然后按 `Enter` 保存。
6. **让 omp 保持最新：** 选择 **Update automatically**（在后台更新，下次启动时应用）或 **Notify me**（仅在启动时通知）。

**注意：** 如果你之前运行 omp 时启用了其他智能体主目录中的配置（例如 `~/.claude`、`~/.codex` 或 `~/.config/opencode`），omp 会显示一次性提示，让你选择以 **Keep, symlinked**、**Keep, copied** 或 **Don't keep** 的方式处理这些文件在 `~/.omp/agent` 中的保留，因为 omp 现在只读取其他智能体的项目级文件。

向导结束后，提示词输入区会在项目目录中打开，状态行会显示当前使用的模型和 git 分支。之后启动时会直接进入输入区。使用 `/login` 添加服务提供商，使用 `/model` 更改默认模型，或使用 `/setup` 重新运行向导。

## 4. 运行第一个任务

输入一项具体的请求，并明确如何验证结果：

```text
Inspect this project for one small bug or inconsistency that can be verified locally. Explain what you found, make the smallest safe fix, and run the most relevant check.
```

按 `Enter`。omp 执行任务时，你会看到：

- **工具卡片**，显示文件读取、搜索、编辑和 shell 命令。按 `Ctrl+O` 展开或折叠完整的工具输出和差异，或按 `Ctrl+Shift+O` 在详细、简洁（每次调用一行）和隐藏三种工具显示模式间循环切换。
- **流式推理和最终摘要**，说明做了哪些更改以及检查结果。

如果 omp 在轮次进行中开始偏离方向，可以按 `Esc` 停止该轮次并发送纠正消息，或输入消息后按 `Enter` 进行引导。

## 5. 审查变更

接受编辑前，请在同一会话中检查变更。

- 运行 `/git` 打开全屏 git 视图，其中支持并排查看差异和按差异块暂存。
- 或用自然语言提出请求：

```text
Show me the diff and explain each changed file. Do not make more changes.
```

确认变更无误后，可以让 omp 再验证一次，或运行 `/commit`，仅提交 omp 修改过的文件，不影响工作树中无关的编辑。

## 6. 退出并稍后恢复

按 `Ctrl+D` 或输入 `/exit`（也可在空会话中键入 `exit`、`quit` 或 `q`）退出。omp 会自动将每个会话保存在本地。

要在同一项目目录中继续最近一次会话：

```sh
omp --continue
```

会话记录和模型会恢复到你离开时的状态。如果想从近期会话中选择，请运行以下命令；在选择器中按 `Tab` 还可查看所有项目的会话：

```sh
omp --resume
```

## 故障排除

| 现象 | 解决方法 |
|---|---|
| **Choose your default model** 中没有显示任何模型 | 按 `Esc` 完成设置，然后运行 `/login` 登录，或导出服务提供商的 API 密钥并重启 `omp` |
| 图标显示为方框或问号 | 运行 `/setup`，将 **Choose glyph mode** 切换为 **Unicode** 或 **ASCII** |
| 按 `Shift+Enter` 会发送消息而不是插入换行 | 在无法区分 `Shift+Enter` 的终端中，使用 `Ctrl+J` 或 `Alt+Enter` |

## 相关内容

- [使用 omp](/docs/using)：掌握输入区、引导、后续消息队列和 shell 快捷键的用法。
- [omp 的工作原理](/docs/how-it-works)：了解会话、工具、审批、压缩和子智能体。
- [服务提供商](/docs/providers)：连接更多 OAuth 账户、API 密钥和本地端点。
- [最佳实践](/docs/best-practices)：编写清晰的提示词，在进行重大变更前做好规划，并保持会话精简。
