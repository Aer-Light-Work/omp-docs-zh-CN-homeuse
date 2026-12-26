omp 以预构建的独立二进制文件形式分发，也可通过 Homebrew、Bun、Nix 和 mise 安装。默认使用独立二进制文件安装，因为这种方式会使用 SHA-256 校验和验证下载内容，并通过二进制增量补丁自行更新。

## 支持的平台

- **macOS：** Apple Silicon（`arm64`）和 Intel（`x86_64`）
- **Linux：** `x86_64` 和 `arm64`，均支持 glibc 和 musl（Alpine）
- **Windows：** `x86_64` 和 `arm64`，需要 Windows PowerShell 5.1 或 PowerShell 7+
- **Bun / 源码安装：** 需要 Bun 1.4.4 或更高版本

**注意：** 在 Alpine Linux 或其他使用 musl 的发行版上，预构建的 musl 二进制文件会动态链接 `libstdc++` 和 `libgcc`。请在运行 omp 前安装它们：`apk add libstdc++ libgcc`。

## 安装 omp

### 独立二进制文件（推荐）

在 macOS 或 Linux 上：

```sh
curl -fsSL https://omp.sh/install | sh
```

在 Windows 上（PowerShell）：

```powershell
irm https://omp.sh/install.ps1 | iex
```

安装程序会将 `omp` 放入 macOS 和 Linux 上的 `~/.local/bin/omp`（在 Windows 上则放入 `%LOCALAPPDATA%\omp\omp.exe`，并将该目录添加到你的用户 `PATH` 中）。如需安装到其他目录，请设置 `PI_INSTALL_DIR`。

安装程序只会安装构建清单由 Stencil 的发布密钥签名的版本，并根据该清单验证二进制文件；在 macOS 和 Linux 上，此验证需要 `openssl`。

如需固定到指定的发布标签（19.4.11 或更高版本；更早的版本没有签名的清单）：

```sh
# macOS / Linux
curl -fsSL https://omp.sh/install | sh -s -- --binary --ref v19.4.11
```

```powershell
# Windows (PowerShell)
& ([scriptblock]::Create((irm https://omp.sh/install.ps1))) -Binary -Ref v19.4.11
```

如需改用 Bun 从源码安装（必要时安装 Bun，并支持使用分支或提交引用）：

```sh
curl -fsSL https://omp.sh/install | sh -s -- --source
```

```powershell
& ([scriptblock]::Create((irm https://omp.sh/install.ps1))) -Source
```

### 软件包管理器

**Homebrew（macOS 和 Linux）：**

```sh
brew install can1357/tap/omp
```

**Bun（全局软件包）：**

```sh
bun install -g @oh-my-pi/pi-coding-agent
```

**Nix：**

```sh
# Run the prebuilt release on Linux or macOS (x86_64 and ARM64)
nix run github:can1357/oh-my-pi/nix-release

# Install into your active profile (Nix < 2.30: nix profile install)
nix profile add github:can1357/oh-my-pi/nix-release

# Compile from source instead. Replace main with a beta tag or commit to pin it.
nix run github:can1357/oh-my-pi/main
```

如需跟踪稳定版本，请将此输入添加到你的 flake：

```nix
inputs.omp.url = "github:can1357/oh-my-pi/nix-release";
```

提交你的 `flake.lock`，以便在不同机器上使用同一版本。运行 `nix flake update omp` 即可升级，无需修改 URL。

发布版和源码版的 flake 均提供 `packages.<system>.omp`、`overlays.default`、`nixosModules.default` 和 `homeManagerModules.default`（后者提供 `programs.omp.enable` 和 `programs.omp.settings`）。

**mise（固定版本）：**

```sh
mise use -g github:can1357/oh-my-pi
```

### 验证安装

```sh
omp --version
```

如果 shell 提示找不到 `omp`，请运行安装程序输出的 `PATH` 命令，打开新的终端，然后再次运行 `omp --version`。

### Shell 补全

omp 直接根据当前的命令元数据为 `zsh`、`bash` 和 `fish` 生成补全项，其中包括模型目录中的名称，以及供 `--resume` 使用的磁盘上保存的会话：

```sh
# zsh — add to ~/.zshrc
eval "$(omp completions zsh)"

# bash — add to ~/.bashrc
eval "$(omp completions bash)"

# fish
omp completions fish > ~/.config/fish/completions/omp.fish
```

## 首次运行设置

首次在交互式终端中运行 `omp` 时，将启动包含六个步骤的设置向导：

1. **登录服务提供商** — 连接一个或多个支持 OAuth 或订阅的服务提供商；如果使用 API 密钥环境变量，请按 `Esc`。
2. **选择默认模型** — 确认自动选中的模型，或搜索其他模型。
3. **选择字形模式** — 根据终端的显示效果选择 **Nerd Font**、**Unicode** 或 **ASCII**。
4. **选择输入区布局** — 选择提示词输入区和状态行的布局。
5. **选择主题** — 预览并保存配色主题（**Match terminal**、**Titanium**、**Light**、**Colorblind colors**、**ANSI-safe** 或 **Browse all…**）。
6. **让 omp 保持最新** — 选择 **Update automatically** 或 **Notify me**。

你可以随时在 shell 中使用 `omp setup`，或在会话中使用 `/setup`，重新运行向导。

如需安装 Python `eval` 内核或本地语音功能所需的可选依赖，请运行：

```sh
omp setup python
omp setup speech
```

添加 `--check`（或 `--json`）可查看依赖状态而不执行安装。

## 更新 omp

运行 `omp update` 检查并安装最新版本：

```sh
omp update
```

`omp update` 会检测当前运行的可执行文件是如何安装的，并通过相同的方式更新：独立二进制文件使用二进制增量补丁，通过软件包管理器安装的版本则使用 `brew`、`mise`、`bun` 或 `npm`。通过 Nix 安装的版本和检出的源码则分别通过 Nix 或 git 更新。

| 命令 | 作用 |
|---|---|
| `omp update` | 安装当前频道的最新版本 |
| `omp update --check`（`-c`） | 检查是否有更新的版本，但不安装 |
| `omp update --force`（`-f`） | 即使已是最新版本也重新安装 |
| `omp update --plugins`（`-l`） | 更新已安装的插件（可结合 `--check` 试运行） |
| `omp update --canary` | 切换到 `canary` 频道并更新 |
| `omp update --stable` | 切换回 `stable` 频道并更新 |

### 自动更新设置

在 `/settings` 的 **Startup & Updates** 下或在 `~/.omp/agent/config.yml` 中配置更新行为：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `startup.checkUpdate` | `true` | 启动时检查是否有更新的 omp 版本，有则显示通知 |
| `update.auto` | `false` | 启动时在后台下载并安装更新；下次启动时运行新版本 |
| `update.channel` | `stable` | 发布频道（`stable` 或 `canary`） |
| `marketplace.autoUpdate` | `notify` | 启动时检查插件更新（`off`、`notify` 或 `auto`） |
| `startup.changelogMode` | `summary` | 更新后显示发行说明的方式（`summary`、`expanded` 或 `hidden`） |

## 卸载 omp

运行安装脚本时传入 `--uninstall`（macOS/Linux）或 `-Uninstall`（Windows）：

```sh
curl -fsSL https://omp.sh/install | sh -s -- --uninstall
```

```powershell
& ([scriptblock]::Create((irm https://omp.sh/install.ps1))) -Uninstall
```

卸载程序会移除独立二进制文件（`~/.local/bin/omp` 或 `$PI_INSTALL_DIR/omp`；在 Windows 上则移除 `%LOCALAPPDATA%\omp\omp.exe` 和安装程序添加的用户 `PATH` 条目），也会移除通过 Bun 或 npm 全局安装的 `@oh-my-pi/pi-coding-agent`。如果你是通过 Homebrew 安装的，请运行 `brew uninstall omp`。

omp 将会话、设置、凭据、缓存和已创建的工作树存储在 `~/.omp` 中（或 `$HOME/$PI_CONFIG_DIR`；如果运行过 `omp config init-xdg`，还包括 `$XDG_*_HOME/omp`）。卸载默认保留这些状态数据：交互式运行时会在删除前询问，而 `curl ... | sh` 本身绝不会删除状态数据。传入 `--purge`（PowerShell：`-Purge`）可卸载并删除 omp 的所有状态数据，无需确认。

## 终端要求

- **颜色：** 任何支持 24 位色（真彩色）的终端都能完整呈现主题。使用基本终端时，可以在主题选择步骤中或在 `/settings` 中选择 **ANSI-safe**。
- **字体：** Nerd Font 可显示文件图标和边框字形。如果字形显示异常，请在 `omp setup` 或 `/settings` 中切换到 **Unicode** 或 **ASCII**。
- **键盘快捷键：** 能够转发带修饰键的 Enter 按键事件的终端（Kitty、Ghostty、WezTerm、iTerm2、Tern）支持使用 `Shift+Enter` 换行，并使用 `Ctrl+Enter` 发送后续消息或确认批准。如果终端无法区分这些组合键，请使用以下内置替代快捷键：
  - 换行：`Ctrl+J` 或 `Alt+Enter`
  - 发送后续消息或批准待处理的工具调用（Windows Terminal）：`Ctrl+Q`
  - 将消息移出队列（在 macOS Terminal.app 中，Option 键用于组合输入字符）：`Shift+Up`
  - 在 Windows 上，如果 `Ctrl+V` 被拦截，则使用以下快捷键粘贴剪贴板图像：`Alt+V`
- **原生界面功能：** 在 [Tern](/docs/tern) 中运行 omp 可使用实时子智能体卡片、行内计划评论，以及在分割窗格中创建会话分支。

## 故障排查

| 症状 | 解决方法 |
|---|---|
| 安装后出现 `omp: command not found` | 使用安装程序输出的那一行，将 `~/.local/bin`（或 `$PI_INSTALL_DIR`）添加到 `PATH`，然后打开一个新的 shell |
| 在 Alpine 上，独立二进制文件因缺少 `libstdc++` 或 `libgcc` 而退出 | 运行 `apk add libstdc++ libgcc`，然后重新启动 `omp` |
| `PATH` 中的另一个 `omp` 二进制文件优先于新安装的版本被找到 | 运行 `which -a omp`（macOS/Linux）或 `where.exe omp`（Windows），移除旧版本，或将 `~/.local/bin` 在 `PATH` 中的位置提前 |
| `omp update` 提示无法自行更新 | 通过管理此次安装的软件包管理器更新（`nix`、`brew`，或在从源码检出安装时使用 `git pull`） |

## 相关内容

- [快速入门](/docs/quickstart)：登录、选择模型并完成第一个任务。
- [服务提供商](/docs/providers)：连接 OAuth 账户、API 密钥和本地模型服务器。
- [键位绑定](/docs/keybindings)：查看所有默认快捷键，并为终端重新绑定组合键。
- [Tern](/docs/tern)：使用 omp 的原生终端查看实时卡片和窗格。
