omp 可以与两类开发工具交互：

- **语言服务器**（LSP）告诉 omp 符号的含义：它在哪里定义、哪些地方引用了它、文件中有哪些错误，以及哪些修复有效。可用它们进行重命名、影响分析和诊断。
- **调试适配器**（DAP）让 omp 运行实际程序或附加到程序上，使程序暂停并查看实时值。当答案取决于运行时状态时，可使用它们。

两者默认均已启用，通常无需配置 omp。omp 不会替你安装服务器或调试器，而是使用在项目中或你的 `PATH` 上找到的工具。

## 启用语言服务器

1. 在项目中或全局安装适用于你的语言的语言服务器。例如：`typescript-language-server`、`rust-analyzer`、`gopls`、`pyright`、`clangd`。
2. 在包含项目标记（如 `package.json`、`Cargo.toml` 或 `go.mod`）的文件夹中启动 omp。
3. 提出你的需求：

```text
Rename issueToken to mintToken across the project. Show me the affected files first.
```

运行 `/session` 查看 omp 找到了哪些服务器。**LSP Servers** 部分列出了每个服务器、它支持的文件类型及以下状态之一：

| 状态 | 含义 |
|---|---|
| `available` | 已找到。omp 首次需要时会启动它。 |
| `connecting` | 正在启动。 |
| `ready` | 正在运行。 |
| `error` | 启动失败。状态后会显示原因。 |

## 语言服务器提供的功能

| 让 omp 执行的操作 | 执行结果 |
|---|---|
| 显示定义、类型或实现 | omp 会查询服务器，而不是根据文本猜测。 |
| 在修改前查找所有引用 | 你会得到一份涵盖整个项目的影响清单。 |
| 重命名符号 | 服务器会计算需要进行的修改。同名但无关的代码不会被修改；导入和重新导出会更新。 |
| 移动或重命名文件 | 文件会被移动，指向该文件的导入会被重写。 |
| 解释文件为何无法编译 | omp 会读取服务器针对单个文件、glob 模式匹配的文件或整个工作区给出的诊断信息。 |
| 应用快速修复 | omp 会列出服务器提供的代码操作，并应用你选中的操作，例如添加缺失的导入。 |
| 搜索符号 | 可按文件搜索，也可在整个工作区中搜索。 |

在 omp 编辑时，语言服务器也会在后台工作：

- omp 写入文件后会收到该文件的诊断信息，因此能发现刚刚引入的类型错误。
- 启用 `lsp.formatOnWrite` 后，每次写入文件后，都会由对应的服务器对文件进行格式化。

语言服务器无法识别动态字符串查找、注释或工作区之外的代码。大范围修改后，也应让 omp 运行编译器和测试。

### 如何查找服务器

omp 内置了 50 多种服务器的定义，涵盖 TypeScript 和 JavaScript、Python、Rust、Go、C 和 C++、Java、Kotlin、C#、Swift、Ruby、PHP、Elixir、Zig、Lua、Dart、Terraform、YAML、JSON、HTML、CSS 等语言和格式，还包括 `eslint`、`biome` 和 `ruff` 等代码检查工具。只有同时满足以下两个条件，才会使用某个服务器：

1. 该服务器的某个项目标记直接位于 omp 启动时所在的文件夹内。不会搜索父文件夹。
2. 其可执行文件位于项目本地的 bin 目录中（例如 `node_modules/.bin` 或 Python 虚拟环境中的 bin 目录），或可在你的 `PATH` 中找到。优先使用项目本地的可执行文件。

服务器在首次使用时启动，同一项目中的 omp 实例会让服务器保持运行，供彼此使用。

### 修改或添加服务器

将覆盖配置写入项目中的 `.omp/lsp.json`，或写入适用于所有项目的 `~/.omp/agent/lsp.json`。也支持 YAML（`lsp.yaml`）。配置条目会按服务器名称与内置定义合并，因此只需填写有变化的内容。

```json
{
  "servers": {
    "eslint": { "disabled": true },
    "gopls": {
      "settings": { "gopls": { "staticcheck": true } }
    },
    "my-language-server": {
      "command": "my-language-server",
      "args": ["--stdio"],
      "fileTypes": [".xyz"],
      "rootMarkers": [".xyz-project"]
    }
  }
}
```

新服务器需要 `command`、`fileTypes` 和 `rootMarkers`。像 `settings` 这样的对象会整体替换内置值，因此请写入所有要保留的内容。修改文件或安装服务器后，请让 omp 重新加载语言服务器，或启动新会话。

## 调试正在运行的程序

如果仅靠阅读代码无法解决问题，就使用调试器：例如，某个值意外变化、某个分支只在一种输入下执行、进程卡住，或线程相互干扰。

```text
Debug etl/transform.py with sample.csv. Break on line 58 when i == 3,
show the locals and the running total, and explain where the bad value comes from.
```

omp 根据文件类型和项目标记选择适配器，启动程序并控制其执行。调试活动会以调试卡片的形式显示在会话记录中，其中包括适配器、状态、暂停原因、当前栈帧和源代码位置。

### omp 在调试会话中能做什么

| 类别 | 操作 |
|---|---|
| 启动 | 带参数启动程序，或按进程 ID 或主机和端口附加到程序 |
| 断点 | 设置和移除行断点和函数断点（可带条件），以及指令断点和数据断点 |
| 控制 | 继续、暂停、单步跳过、单步进入、单步跳出、终止 |
| 检查 | 查看线程、堆栈跟踪、作用域、变量、程序输出、已加载的模块和源文件 |
| 求值 | 在暂停时的栈帧中对表达式求值 |
| 底层操作 | 反汇编、读取和写入内存 |

同一时间只能有一个活动的调试会话。程序停下时确实处于暂停状态：它会继续持有已获取的锁，并且不再处理请求，直到 omp 恢复执行或终止程序。对表达式求值可能会调用代码并改变状态，因此在需要避免这种情况时，请明确说“检查但不求值”。

给 omp 提供路径，而不是 shell 命令。如果目标需要构建，请让它先构建：

```text
Build the server, then launch build/server with --config test/fixtures/dev.toml.
Stop in parseConfig and show the arguments.
```

```text
Attach lldb-dap to PID 48120. Pause it, list all threads, and tell me which one is blocking shutdown.
```

### 安装调试适配器

适配器是需要单独安装的程序。omp 能启动以下适配器：

| 语言 | 适配器名称 | 所需工具 |
|---|---|---|
| C、C++、Rust | `gdb` | `PATH` 上支持 DAP 的 `gdb` |
| C、C++、Objective-C、Swift、Rust、Zig | `lldb-dap` | `lldb-dap`（位于 `PATH` 上） |
| C、C++、Rust、Zig | `codelldb` | `codelldb`（位于 `PATH` 上） |
| Python | `debugpy` | `python`（位于 `PATH` 上），且已安装 `debugpy` 包 |
| Go | `dlv` | `go install github.com/go-delve/delve/cmd/dlv@latest` |
| Ruby | `rdbg` | `gem install debug` |
| JavaScript、TypeScript | `js-debug-adapter` | vscode-js-debug 服务器；见下文 |
| C#、F# | `netcoredbg` | `netcoredbg`（位于 `PATH` 上） |
| Kotlin | `kotlin-debug-adapter` | `kotlin-debug-adapter`（位于 `PATH` 上） |
| PHP | `php-debug-adapter` | `php-debug-adapter`（位于 `PATH` 上） |
| Bash | `bash-debug-adapter` | `bash-debug-adapter`（位于 `PATH` 上） |
| Dart、Flutter | `dart-debug-adapter`、`flutter-debug-adapter` | Dart SDK（`dart` 位于 `PATH` 上） |
| Elixir | `elixir-ls-debugger` | `elixir-ls-debugger`（位于 `PATH` 上） |

在请求中指定适配器名称，即可覆盖自动选择结果。对于没有文件扩展名的原生可执行文件，omp 会先尝试 `gdb`，再尝试 `lldb-dap`。Go 可以调试包目录；其他适配器需要指定文件。

**JavaScript 和 TypeScript。** `js-debug-adapter` 不是 npm 包。请从 [vscode-js-debug 发布页面](https://github.com/microsoft/vscode-js-debug/releases)下载 `js-debug-dap` 归档文件并解压，确保存在以下文件：

```text
~/.local/opt/js-debug/src/dapDebugServer.js
```

通过 Neovim 的 Mason 安装的 `js-debug-adapter` 也能被找到。如果安装在其他位置，请在启动 omp 前将 `JS_DEBUG_DAP_SERVER` 设置为 `dapDebugServer.js` 的路径。

### 修改或添加适配器

将覆盖配置写入项目中的 `.omp/dap.json`，或写入适用于所有项目的 `~/.omp/agent/dap.json`。配置条目会按名称与内置适配器定义合并。以下配置让 Python 使用项目的虚拟环境：

```json
{
  "adapters": {
    "debugpy": {
      "command": ".venv/bin/python",
      "launchDefaults": { "justMyCode": true }
    }
  }
}
```

`launchDefaults` 和 `attachDefaults` 用于存放提示词无法表达的适配器专用选项，例如源映射设置或主类。新适配器至少需要一个 `command`；如果希望 omp 自动选择它，还需要 `fileTypes` 和 `rootMarkers`。

> **注意：** `/debug` 和 `omp debug` 的用途不同：它们收集有关 omp 本身的诊断信息。参见[故障排除](/docs/troubleshooting)。

## 设置

| 设置 | 默认值 | 作用 |
|---|---|---|
| `lsp.enabled` | `true` | 启用或禁用语言服务器支持，包括查找、诊断和格式化。 |
| `lsp.lazy` | `true` | 在首次使用时启动服务器，而不是在会话开始时启动。 |
| `lsp.shared` | `true` | 允许同一项目中的 omp 实例复用已启动的服务器。 |
| `lsp.diagnosticsOnWrite` | `true` | 在 omp 写入文件后返回诊断信息。 |
| `lsp.diagnosticsOnEdit` | `false` | 在每次定向编辑后也返回诊断信息。 |
| `lsp.diagnosticsDeduplicate` | `true` | 隐藏 omp 已经看到过的该文件的诊断信息。 |
| `lsp.formatOnWrite` | `false` | 写入文件后，使用对应的服务器格式化文件。 |
| `lsp.requestTimeout` | `10` | 等待服务器响应的秒数。如果服务器启动较慢，请调高此值。 |
| `debug.enabled` | `true` | 让 omp 可以使用调试器。 |

可在 `/settings` 的 **Files → LSP** 和 **Tools → Available Tools** 下更改这些设置，也可在配置文件中更改。参见[设置](/docs/settings)。若要仅在本次运行中关闭语言服务器：

```sh
omp --no-lsp
```

## 故障排除

| 现象 | 解决办法 |
|---|---|
| `/session` 中未列出任何服务器 | 在包含项目标记的文件夹中启动 omp；omp 不会搜索父文件夹。检查服务器能否从 shell 启动，例如运行 `command -v rust-analyzer`。 |
| 服务器一直处于 `available` 状态 | 这是正常现象。服务器会在 omp 首次需要它时启动。若要在会话开始时启动服务器，请将 `lsp.lazy` 设为 `false`。 |
| 服务器显示 `error` | 在 shell 中运行该服务器的命令，查看失败原因，然后让 omp 重新加载语言服务器。 |
| 大型项目的诊断信息迟迟不返回，甚至完全不返回 | 服务器仍在建立索引。请调高 `lsp.requestTimeout`。 |
| 使用了错误的 Python 或 JavaScript 服务器 | 系统中安装了多个服务器。请在 `.omp/lsp.json` 中禁用不需要的服务器。 |
| 重命名时遗漏了字符串键或注释 | 语言服务器只会重命名代码符号。让 omp 搜索剩余文本。 |
| **adapter 'debugpy' is not available: python not found in PATH** | 将 `python` 加入 `PATH`，或在 `.omp/dap.json` 中设置适配器的 `command`。 |
| **adapter '…' is not available: configured command '…' did not resolve** | 你的 `dap.json` 中的 `command` 不存在。请修正路径。 |
| 断点始终未命中 | 检查路径和行号是否对应实际运行的代码。使用调试符号重新构建；如果是生成的 JavaScript，请检查源映射。 |
| omp 无法启动第二个调试会话 | 同一时间只能有一个调试会话处于活动状态。先让 omp 终止当前会话。 |

## 相关内容

- [编辑代码](/docs/editing)：无需语言服务器的定向编辑和代码转换
- [文件与 shell](/docs/files)：文本搜索和语义搜索
- [设置](/docs/settings)：配置文件的位置及其合并方式
- [内置工具](/docs/tools)：启用或禁用 `lsp` 和 `debug` 工具
