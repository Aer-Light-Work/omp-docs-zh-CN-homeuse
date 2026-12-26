插件是一种软件包，可一次性向 omp 添加多项内容：技能、斜杠命令、子智能体、规则、钩子、工具，以及 MCP 或语言服务器配置。如果你想要一组由他人维护的相关行为，可以安装插件。

市场是插件目录，通常是 Git 仓库。添加一次市场后，即可通过短名称安装其中的插件。omp 读取与 Claude Code 相同的目录格式，因此 Claude Code 市场可以直接使用。

> **警告：** 插件是受信任的代码。插件可以使用你的权限运行命令、读取文件和访问网络。omp 不会审核或隔离插件。只从你信任的发布者处安装。

## 安装你的第一个插件

在会话中，添加市场、浏览并安装插件：

```text
/marketplace add anthropics/claude-plugins-official
/marketplace
```

`/marketplace` 会打开浏览器，显示你添加的目录中的所有插件。选择一个即可安装。

也可以按名称安装：

```text
/marketplace install code-review@claude-plugins-official
/reload keep
```

插件名称始终为 `name@marketplace`。执行 `/reload keep` 后，该插件的技能和命令即可在当前会话中使用。

也可以在 shell 中执行相同步骤：

```sh
omp plugin marketplace add anthropics/claude-plugins-official
omp plugin discover claude-plugins-official
omp plugin install code-review@claude-plugins-official
```

## 选择插件的适用范围

| 范围 | 标志 | 适用范围 |
|---|---|---|
| 用户 | `--scope user` | 所有项目。这是默认范围。 |
| 项目 | `--scope project` | 仅当前项目。 |

```text
/marketplace install --scope project code-review@claude-plugins-official
```

如果插件在两个范围内都已安装，omp 会加载项目范围的副本。已禁用的项目范围副本不会隐藏用户范围的副本。如果两个副本都存在，请传入 `--scope`，指定要启用、禁用、升级或卸载的副本。

项目范围控制插件的加载位置，不会限制插件可以执行的操作。

## 添加市场

`/marketplace add` 接受以下来源：

| 来源 | 示例 |
|---|---|
| GitHub 仓库 | `anthropics/claude-plugins-official` |
| Git URL | `https://github.com/org/repo` 或 `git@github.com:org/repo.git` |
| 以 `.json` 结尾的目录 URL | `https://plugins.example.com/marketplace.json` |
| 本地目录 | `./my-marketplace`、`~/my-marketplace` 或绝对路径 |

添加市场只会获取其目录。只有安装插件时才会安装插件。

| 命令 | 作用 |
|---|---|
| `/marketplace list` | 列出你添加的市场。 |
| `/marketplace discover [marketplace]` | 列出可用插件，可选仅显示某个市场中的插件。 |
| `/marketplace update [name]` | 获取某个市场或所有市场的最新目录。 |
| `/marketplace remove <name>` | 移除市场。已从该市场安装的插件会保留。 |

omp 没有中央商店。`/marketplace discover` 只会搜索你添加的目录。请从发布者自己的站点或仓库获取市场来源。

## 从 npm、Git 或本地文件夹安装

插件不一定要来自市场。在 shell 中：

```sh
omp plugin install @scope/plugin@1.2.3
omp plugin install 'github:org/repo#v1.4.0'
omp plugin install 'https://github.com/org/repo.git#v1.4.0'
omp plugin install ./path/to/plugin
```

`gitlab:`、`bitbucket:`、`codeberg:` 和 `sourcehut:` 前缀的用法与 `github:` 相同。本地路径会建立链接，而非复制，因此文件夹中的编辑会在下次重新加载时生效。`omp plugin link <path>` 的作用相同。

这些插件始终为所有项目安装。`--scope` 仅适用于市场插件。

添加 `--dry-run` 可查看安装将执行的操作，而不做任何更改。`omp install <source>` 是 `omp plugin install` 的简写形式。

## 查看已安装的插件

```text
/plugins
```

`/plugins` 会列出所有已安装插件及其版本、范围和是否已禁用。`/extensions` 会打开一个仪表板，显示 omp 发现的内容，例如技能、钩子、MCP 服务器和上下文文件，并列出每项内容的来源，还提供关闭开关。

在 shell 中，`omp plugin list` 会打印相同的列表。添加 `--json` 可供脚本使用。

## 关闭和启用插件

禁用插件可在不删除其文件或设置的情况下停止加载：

```text
/plugins disable code-review@claude-plugins-official
/plugins enable code-review@claude-plugins-official
```

这两个命令都会刷新当前会话。在 shell 中，使用 `omp plugin disable <plugin>` 和 `omp plugin enable <plugin>`。

部分 npm 插件包含可单独切换的可选功能：

```sh
omp plugin features @scope/plugin
omp plugin features @scope/plugin --enable search,web
omp plugin features @scope/plugin --disable web
```

要在安装时选择功能，请将它们放在方括号中并给参数加引号：`omp plugin install '@scope/plugin[search,web]'`。使用 `[*]` 选择所有功能，使用 `[]` 不选择任何功能。

声明了设置的插件会将设置存储在 `omp plugin config` 中：

```sh
omp plugin config list @scope/plugin
omp plugin config set @scope/plugin apiKey sk-example
```

## 更新插件

更新市场和升级插件是两个独立步骤。前者会获取目录，后者会替换已安装的代码。

```text
/marketplace update
/marketplace upgrade
/reload keep
```

`/marketplace upgrade` 会升级目录中有更新版本的所有市场插件。传入 `name@marketplace` 可升级单个插件。在 shell 中，`omp update --plugins` 的作用相同，`omp update --plugins --check` 会列出将要发生的更改。

对于 npm 和 Git 插件，可按软件包名称升级，或安装特定版本：

```sh
omp plugin upgrade @scope/plugin
omp plugin install @scope/plugin@1.3.0
```

`upgrade` 会将 npm 插件更新到最新发布版本，并按你安装时使用的引用重新获取 Git 插件。

omp 还会在启动时检查插件更新：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `marketplace.autoUpdate` | `notify` | `off` 不会进行检查。`notify` 会在启动时刷新目录，但不会安装任何内容；运行 `/marketplace upgrade` 以应用更新。`auto` 会检查并安装更新。 |

如果你想在运行前查看每项更改，请使用 `off`。`auto` 允许发布者在不提示你的情况下向你推送新代码。

## 移除插件

```text
/marketplace uninstall code-review@claude-plugins-official
```

不带名称运行 `/marketplace uninstall` 会打开选择器。在 shell 中：

```sh
omp plugin uninstall code-review@claude-plugins-official
omp plugin uninstall @scope/plugin
```

移除市场不会卸载其中的插件。如果你不再信任该来源，请先卸载这些插件。

## 重新加载或重启

对插件所做的更改不一定会应用到正在运行的会话。

| 你更改了 | 操作 |
|---|---|
| 技能、斜杠命令、子智能体或 MCP 服务器 | 运行 `/reload keep`。 |
| 钩子、自定义工具或扩展代码 | 重启 omp。 |
| 任何内容，且从 shell 操作 | 在打开的会话中运行 `/reload keep`，或重启这些会话。 |

`/reload keep` 会重新加载技能、斜杠命令、任务智能体和 MCP 服务器，而不会破坏提示词缓存；模型会在下次提示词刷新时看到更改，或通过 `/reload` 立即看到更改。扩展钩子和工具只有在重启 omp 后才会更改。不确定时，请重启。

## 安装前检查插件

- 确认仓库或域名属于你预期的发布者。
- 阅读市场的目录文件，并检查每个插件的来源。你信任的目录也可能指向他人的仓库。
- 查看插件的钩子、服务器命令和扩展代码。
- 先在项目范围内试用。

## 故障排除

| 症状 | 修复方法 |
|---|---|
| 添加了市场，但没有出现任何插件 | 运行 `/marketplace update <name>`，然后运行 `/marketplace discover <name>`。使用目录中声明的名称，该名称可能与仓库名称不同。 |
| 找不到目录 | 仓库根目录需要有 `.omp-plugin/marketplace.json` 或 `.claude-plugin/marketplace.json`。相对本地路径请以 `./` 开头。 |
| 已安装的插件没有任何作用 | 运行 `/marketplace installed` 确认名称和作用范围，然后运行 `/reload keep`。如果插件添加了钩子或工具，请重启 omp。 |
| `/marketplace update` 没有更改插件 | 它只会获取目录。请运行 `/marketplace upgrade name@marketplace`。 |
| `omp plugin install name@marketplace` 会查找 npm 包 | 先使用 `omp plugin marketplace add` 添加市场。使用 `omp plugin marketplace list` 检查名称。 |
| npm 插件加载失败 | 运行 `omp plugin doctor` 检查插件目录和已安装的包。添加 `--fix`，让它修复能够修复的问题。 |

## 相关内容

- [扩展 omp 的方式](/docs/extend)：决定使用插件、技能、MCP 服务器还是扩展。
- [技能](/docs/skills)：大多数插件会附带的操作手册。
- [MCP 服务器](/docs/mcp)：插件可以添加的服务器。
- [编写扩展](/docs/extension-authoring)：构建并发布你自己的插件或市场。
