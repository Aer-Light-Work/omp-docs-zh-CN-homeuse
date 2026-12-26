技能是一个包含 `SKILL.md` 文件的文件夹：它是某类工作的操作指南，例如审核数据库迁移或发布版本。omp 会向模型展示每个技能的名称和描述。当你的请求与某个技能匹配时，模型会在开始前读取完整的操作指南。

技能不同于[上下文文件](/docs/context-files)，后者会在每次请求时完整发送。技能正文在使用前不会产生任何开销。技能也不同于[提示词模板](/docs/prompt-templates)，后者仅在你输入其命令时运行。

## 使用技能

用普通文字提出任务。如果某个技能的描述与任务匹配，omp 就会使用它：

```text
Review migrations/042_add_status.sql for locking and rollback risks.
```

若要确保使用特定技能，请通过 `/skill:<name>` 指定它：

```text
/skill:postgres Review migrations/042_add_status.sql for lock risk.
```

此标记也可以放在句子中间：`Review this migration with /skill:postgres and propose a safer rollout.` 输入 `/skill:` 可查看可用名称。

命令行中的提示词也可以以技能开头：

```sh
omp "/skill:postgres review migrations/042_add_status.sql"
```

## 编写技能

在项目中创建 `.omp/skills/release-check/SKILL.md`：

```md
---
name: release-check
description: Use when preparing or reviewing a release. Checks the version, changelog, and build artifacts.
---

# Release check

1. Find the version and the release tag.
2. Confirm the changelog describes what shipped.
3. Check the build artifacts before publishing.
4. Report blockers before you change a tag or publish.
```

这就是一个完整的技能。用 `/skill:release-check` 调用它，或者让 omp 准备一次发布，并让描述与任务匹配。

### Frontmatter

| 字段 | 作用 |
|---|---|
| `description` | 告诉模型何时使用该技能。对于 `.omp/skills/` 中的技能，此项为必填。 |
| `name` | 在 `/skill:<name>` 中使用的名称。默认为文件夹名称。 |
| `hide: true` | 将该技能从模型看到的列表中隐藏。你仍可通过 `/skill:<name>` 调用它。 |
| `disable-model-invocation: true` | 与 `hide: true` 效果相同，但采用其他智能体使用的拼写。 |
| `enabled: false` | 停用该技能，但不删除它。 |

描述决定了技能是否会被使用，因此要写得具体。说明要执行的操作、操作对象以及适用范围：

```yaml
description: Use when adding or reviewing Vitest tests in src/importer. Covers fixtures, snapshots, and integration setup.
```

### 支持文件

将脚本、模板和较长的参考资料放在 `SKILL.md` 旁边，并在操作指南中通过相对路径提及它们：

```text
release-check/
├── SKILL.md
├── references/
│   └── registry-checks.md
└── scripts/
    └── verify-artifacts.sh
```

当你通过 `/skill:<name>` 调用技能时，omp 会告诉模型该技能所在的文件夹，因此相对路径可以正确解析。模型也可以通过文件地址 `skill://release-check/references/registry-checks.md` 读取文件。支持文件不会自动加载或运行；操作指南必须说明何时使用它们。

## 技能的查找位置

每个技能都是技能目录中的一个直接子文件夹。可以找到 `skills/postgres/SKILL.md`；无法找到 `skills/databases/postgres/SKILL.md`。

| 位置 | 范围 | 备注 |
|---|---|---|
| `.omp/skills/` | 项目 | 会在你启动 omp 的目录及其所有父目录中查找，直到存储库根目录。 |
| `~/.omp/agent/skills/` | 用户 | 在每个项目中都可用。 |
| `.claude/skills/` | 项目 | 会一直查找到存储库根目录。 |
| `.agents/skills/` 或 `.agent/skills/` | 项目 | 会一直查找到存储库根目录。 |
| `~/.agents/skills/` 或 `~/.agent/skills/` | 用户 | 在每个项目中都可用。 |
| `.codex/skills/`、`.opencode/skills/` | 项目 | 只会在你启动 omp 的目录中查找。 |
| 已安装的插件 | 两者皆可 | 插件可以捆绑技能。参见[插件与市场](/docs/plugins)。 |
| `skills.customDirectories` 中的文件夹 | 两者皆可 | 你在设置中列出的任何其他文件夹。 |

omp 不会读取其他智能体主目录中的技能，例如 `~/.claude/skills/` 或 `~/.codex/skills/`。将你需要的技能复制到 `~/.omp/agent/skills/`。

当两个不同的技能名称相同时，其中一个保留原名称，另一个仍可通过 `<namespace>/<name>` 访问，例如 `/skill:my-plugin/postgres`。你编写的技能优先于从注册表安装的技能，而 `skills.customDirectories` 中的技能优先于默认位置中的技能。omp 会打印一条警告，并列出这两个路径。

> **警告：**项目技能是存储库的一部分，因此你克隆的存储库可能会带入相关指令。依赖技能之前，请先阅读该技能及其脚本。技能以你当前会话已有的权限运行。

## 从注册表安装技能

omp 有一个公共技能注册表：`https://skills.omp.sh`。在会话中搜索并安装：

```text
/skills search postgres
/skills install @alice/pdf-tools
/skills installed
/skills update
```

| 命令 | 作用 |
|---|---|
| `/skills search <query>` | 搜索注册表。 |
| `/skills install <@scope/name>` | 安装到此项目。添加 `-g` 可安装到你的用户目录。添加 `@<range>` 可锁定版本范围。 |
| `/skills installed` | 列出已安装的注册表技能。 |
| `/skills update` | 在其版本范围内更新已安装的技能。指定软件包名称可只更新这些软件包。 |

项目安装信息会记录在 `.omp/skills.json` 中。提交该文件后，队友无需提供参数，运行 `omp skill install` 即可获得相同的技能。

如果技能附带脚本，omp 会在安装前询问 **Install skill with scripts?**。

也可以在 shell 中执行相同的操作：

```sh
omp skill search "pdf" --sort downloads
omp skill install @alice/pdf-tools
omp skill install -g @alice/pdf-tools@^1.2
omp skill update
omp skill uninstall @alice/pdf-tools
omp skill list
```

`omp skill list` 会列出当前目录中的会话将加载的技能，以及任何警告。不带参数运行 `omp skill` 可查看完整操作列表，其中包括用于分享你自己技能的 `publish`。

## 学到的技能

开启自动学习后，omp 可以为自己编写技能。智能体完成任务后，omp 会提示它记录学到的内容，这可能会创建新技能或改进现有技能。自动学习仍处于实验阶段，默认关闭。可在 `/settings` 中开启 **Auto-Learn (experimental)**，也可以运行：

```sh
omp config set autolearn.enabled true
```

学到的技能存储在 `~/.omp/agent/managed-skills/` 中，与您编写的技能分开存放。omp 创建技能时会显示通知。若名称相同，你编写的技能始终优先于学到的技能。

| 命令 | 作用 |
|---|---|
| `/skills learned` | 列出学到的技能，以及每个技能的创建和更新时间、来源会话和项目。 |
| `/skills forget <name>` | 删除一个学到的技能。 |

## 控制加载哪些技能

| 你想要 | 操作 |
|---|---|
| 在本次会话中停止向模型列出技能 | `/skillful off`。通过 `/skillful on` 重新开启。 |
| 默认停止列出技能 | 将 `skillful` 设为 `false`。 |
| 单次运行时不加载任何技能 | `omp --no-skills` |
| 单次运行时只加载部分技能 | `omp --skills 'git-*,postgres'` |
| 关闭某个技能 | 在 `/extensions` 中将其关闭，或将 `skill:<name>` 添加到 `disabledExtensions` 设置中。 |
| 保留第三方技能，但仅手动调用 | 将其名称添加到 `skills.manualSkills`。 |

关闭列表后，模型不会知道有哪些技能，从而节省上下文。`/skill:<name>` 仍然有效。

| 设置 | 默认值 | 作用 |
|---|---|---|
| `skillful` | `true` | 在系统提示词中列出可用技能。 |
| `skills.enabled` | `true` | 完全开启或关闭技能加载。 |
| `skills.enableSkillCommands` | `true` | 将每个技能注册为一个 `/skill:<name>` 命令。 |
| `skills.includeSkills` | `[]` | 要加载的名称模式。留空表示全部加载。 |
| `skills.ignoredSkills` | `[]` | 要排除的名称模式。 |
| `skills.manualSkills` | `[]` | 要加载但对模型隐藏的名称模式。 |
| `skills.customDirectories` | `[]` | 要扫描技能的其他文件夹。 |
| `autolearn.enabled` | `false` | 允许 omp 创建和改进学到的技能。 |

## 更改何时生效

每次使用技能时，omp 都会从磁盘读取其正文，因此对操作指南的编辑会在下次运行时生效。

会话期间添加的技能会在你首次按名称调用它时被发现。若要刷新模型看到的列表和 `/skill:` 补全项，请运行 `/reload keep` 或启动新会话。

## 故障排除

| 症状 | 解决方法 |
|---|---|
| 技能从不自动触发。 | 重写其 `description`，用你惯用的措辞描述任务。检查 `/skillful` 是否已开启，以及该技能是否设置了 `hide: true`。 |
| 找不到 `.omp/skills/` 中的技能。 | 在其 frontmatter 中添加 `description`。检查 `SKILL.md` 是否只嵌套了一层文件夹。 |
| 未提供 `/skill:<name>`。 | 运行 `/reload keep`。检查 `skills.enableSkillCommands` 是否为 `true`，并确认该技能已在 `/extensions` 中开启。 |
| 缺少来自 `~/.claude/skills/` 的技能。 | omp 不会读取该文件夹。将技能复制到 `~/.omp/agent/skills/`。 |
| 两个技能同名。 | 警告会指出两个路径。重命名其中一个，或使用第二个技能的 `<namespace>/<name>` 形式调用。 |
| `/skills install` 失败，并显示 **This directory is not a project root; pass --global to install for your user.** | 在项目内运行，或添加 `-g`。 |

## 相关内容

- [上下文文件](/docs/context-files)：适用于每项任务的指令
- [提示词模板和关键词](/docs/prompt-templates)：通过输入命令来运行的提示词
- [插件和市场](/docs/plugins)：安装包含技能的软件包
- [记忆](/docs/memory)：omp 在会话之间还能记住的内容
