# AgentArts 工作流

这里收录了 2026 年 12 月 13 日导出的 TripGuard 多智能体及五份工作流。

| 文件前缀 | 用途 |
| --- | --- |
| `Multi-agent_TripGuard` | 多智能体应用和关联资源 |
| `workflow_TG_Entry` | 解析原始描述并组装行程请求 |
| `workflow_TG_Supervisor` | 调度感知、重规划与校验 |
| `workflow_TG_Perception` | 获取地点、路线与天气信息 |
| `workflow_TG_Replanner` | 生成和调整候选行程 |
| `workflow_TG_Validator` | 校验时间约束并为候选行程评分 |

可先在 AgentArts 导入多智能体导出。单独的工作流文件可用于查看或补充导入。导出中使用 `REPLACE_WITH_AMAP_WEB_SERVICE_KEY` 和 `REPLACE_WITH_QWEATHER_API_KEY` 代表接口凭据。导入后在 AgentArts 配置自己的 Key，重新绑定目标工作空间中的模型授权，并检查主工作流引用的子工作流版本，再试运行和部署。
