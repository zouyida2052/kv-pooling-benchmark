# KV Cache 池化性能看板

[在线查看](https://zouyida2052.github.io/kv-pooling-benchmark/) · [贡献数据](https://github.com/zouyida2052/kv-pooling-benchmark/issues/new?template=benchmark.yml)

## 提交测试结果

1. 登录 GitHub，点击看板右上角的「贡献数据」，填写测试配置和各场景实测值。一个配置填一份表单，多轮可分行填写。只填已测试的场景。
2. 提交后内容会立即公开。请只提供获准公开的数据，勿附内部链接、账号、路径、凭据或原始日志。
3. 维护者核对后录入 data.js，提交到 main，Pages 发布后看板更新。Issue 不会自动写入看板。

熟悉 GitHub 的贡献者也可以 Fork 仓库，按下方说明编辑 data.js，本地检查后提交 Pull Request。维护者可用新的 batch 区分独立贡献，在 PR 中记录来源 Issue，核对基线、卡数、命中率和数据集条数后合并。

下载仓库 ZIP，解压后双击 index.html。无须安装、构建或联网。请仅在授权范围内分享仓库及导出的文件。

## 使用

顶部切换产品形态和并发等条件。点击 8×、5% 或 15% 卡片查看对应基线和实验值，再点一次回到汇总。仅看各项最优会显示当前筛选范围内每个指标最佳值所在配置的并集。导出 CSV 保存当前汇总表。原始测试数据按筛选条件和场景展开，保留所有轮次。

## 更新数据

日常只编辑 data.js。复制一个对象并修改，在数组内用逗号分隔记录。刷新 index.html 检查结果后提交。新增可选字段写进 details，原始表自动扩列。请勿填入凭据、内部路径或个人信息。

- model、device、network、length、parallel、concurrency、chunk、batch、round 相同的记录配对。batch 区分独立实验，round 默认为 1。相同场景多次测试请分轮，勿重复同一键。
- backend 为实际池化后端，A 和 C 可用 * 供不同后端共用。每种后端的同一配置每轮只填一次各场景。请确保同组部署、数据和测试条件可比。
- input 填总 Input TPS，cards 填实际 P 卡数，确认后设置 cardsVerified 为 true。rate 填目标命中率 0 或 0.9，prefixes 填前缀数。dataset 是数据集条数，应为并发数的四倍，requests 单独记录总请求数。
- E 另填 ssd，例如 0.18 表示 SSD 命中 Token 数占全部命中 Token 数的 18%。缺失、零或超过 0.2 时不入选三级最优。
- 吞吐量统一按 input / cards 计算。表格按整数展示，判定使用完整精度。星号提示需要核对卡数、数据集条数或场景参数。最优实测包含待核实项，不能直接用作正式验收结论。

| case | 配置 | 前缀数 |
|---|---|---|
| A | 关闭池化与 Prefix Cache，0% 命中 | 1 |
| B | 开池化，关闭 Prefix Cache，90% 命中 | 1 |
| C | 开 Prefix Cache，不开池化，HBM 命中 90% | 1 |
| D | 开池化，关闭 Prefix Cache 和 SSD，DRAM 命中 90% | 并发数 |
| E | 开池化与 SSD，关闭 Prefix Cache，混合命中 90% | 并发数 |

首批数据为池化工作表中有 Input TPS 的 15 条记录。A5 暂按 DP8 × TP1 推算 8 张 P 卡，A3 暂按 DP4 × TP1 × PCP4 推算 16 张。原表未单列数据集条数。A3 未提供 Chunk，保留为 —。
