---
case_id: METHOD-0008
category: methods
repository_review: approved
redaction_review: approved
website_review: approved
reviewed_on: 2026-12-22
---

# 不用 GitHub Actions，如何实现纯源码 ZIP 交付？

> Git 应用子树快照交付（Git Subtree Snapshot Delivery）：利用 Git 原生对象机制与 GitHub 原生 Archive 服务，将完整工程仓库中的应用目录独立交付。

## 一、为什么不直接使用 Download ZIP？

AI Coding 工程仓库通常同时保存源码、产品文档、协作规则、测试证据和历史版本。默认 Download ZIP 导出整个指定版本，而使用者可能只需要应用源码。独立应用快照让工程事实源与交付目录解耦，不必另建仓库、手工上传 ZIP 或为源码归档专门运行 CI。

## 二、核心原理

以虚构目录 app/ 为例：完整仓库 → 提取 app/ 对应的 Tree → 创建以该 Tree 为根的独立 Commit → 推送独立交付 Ref → GitHub 原生 ZIP 下载。

Git 已存储文件内容和目录树，不需要逐个复制文件。若研发提交发生变化而应用 Tree 不变，既有源码快照仍可复用。交付分支与研发主分支独立，不改变主分支历史。

## 三、相关名词

| 名词 | 含义 |
|---|---|
| Blob | Git 存储文件内容的对象 |
| Tree | 记录目录、文件名、模式及对象引用的目录树 |
| Commit | 指向根 Tree 并记录提交信息及父提交的对象 |
| HEAD | 当前工作区所指向的版本位置 |
| SHA | Git 对象的哈希标识 |
| Ref | 指向 Git 对象的命名引用 |
| Orphan Commit | 无父提交的独立提交 |
| Git Plumbing | Git 底层对象操作命令 |
| Git Porcelain | 面向日常操作的高级 Git 命令 |
| Archive | 将指定版本导出为 ZIP 或 TAR |
| Source Snapshot | 特定版本的源码快照 |
| Content-addressed Storage | 基于内容哈希寻址的存储机制 |
| SOURCE_MANIFEST | 记录源码来源与校验信息的清单 |
| SHA-256 | 可用于校验实际下载文件完整性的哈希算法 |

## 四、操作示例

以下为合成示例，要求工作区已有经过验收的提交、Git 身份配置和目标仓库写权限。先确认应用目录自包含且无敏感内容。

```bash
set -e
SOURCE_HEAD=$(git rev-parse HEAD)
APP_TREE=$(git rev-parse "$SOURCE_HEAD:app")
SNAPSHOT=$(git commit-tree "$APP_TREE" -m "Application source snapshot")
test "$(git rev-parse "$SNAPSHOT^{tree}")" = "$APP_TREE"
git push origin "$SNAPSHOT:refs/heads/delivery/app-v1"
```

下载地址格式（使用 HTTPS 协议）：`github.com/OWNER/REPO/archive/COMMIT_SHA.zip`。将 COMMIT_SHA 替换为完整快照提交标识。私有仓库仍需访问权限。使用固定提交而不是可变分支；保留交付引用，避免对象失去可达性。新版本使用新的交付引用，不强制覆盖旧版本。

受限 Agent 环境也可考虑 Git Database API，但须确认接口是否支持无父提交；不能假定所有连接器都具备此能力。

## 五、验证与边界

记录研发 HEAD、应用 Tree、快照 Commit 和实际下载 ZIP 的 SHA-256；核对解压文件、运行入口和依赖完整性。Tree SHA 证明 Git 文件树一致，不代表重新生成的 ZIP 字节永久一致。归档可能受 export-ignore、Git LFS、子模块等因素影响，必须检查实际产物。未提交文件不属于快照。源码归档不等于编译产物、运行验证或生产上线。

## 六、工程价值

- 纯源码归档无需专门的 GitHub Actions 构建任务。
- 无需额外上传 ZIP，复用原生归档服务。
- 研发与交付解耦，治理文档变化不必重新生成应用快照。
- 固定提交与 Tree 关联，使交付可追溯。

对于 OPC、AI Coding 团队及产品经理主导的产品工程，关键是利用已有基础设施减少不必要的交付环节，而不是省略安全检查、测试和验收。

## 七、经验结论

研发仓库是完整的工程事实源，交付包是经过验证的应用快照。两者不必具有相同目录结构或版本生命周期。能够用 Git 原生机制解决的源码归档问题，不必额外引入复杂 CI/CD。

## 审核说明

本文为通用方法，目录、命令参数和下载地址均为合成示例，不披露真实项目、私有源码、业务数据或内部版本。Git Subtree Snapshot Delivery 是本文的方法名称，不是 Git 官方独立功能。示例未在本次发布中执行，不宣称新的运行验收结果。
