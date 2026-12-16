# @sinogate/dsh-plugin-shenkongdu

**深空渡（[shenkongdu.com](https://shenkongdu.com)）** 的 [DeepSeek Harness (`dsh`)](https://github.com/deepseek-ai/deepseek-harness) 官方插件。

装完即在 DSH 里拥有**独立模型提供商卡片** + **生图/改图、生视频、实时余额与多模型对比工具**：

- **一套 Key 调齐国产旗舰**：预置 `DeepSeek-V4.1-Flash`、`DeepSeek-V4-Pro`、`Qwen4-Max`、`Qwen3.8-Max`、`Qwen3.6-Flash`、`GLM-5.4`、`Kimi-K3.1-Pro`、`MiniMax-M2.5`、`Xing4.1-Preview (Free)`，完整支持多模态视觉输入。
- **优于官价 + 多上游防限流**：长期享官方牌价折扣，透传上游闲时与上下文缓存优惠，支持微信 / 支付宝充值与企业对公发票。
- **内置 6 个 Agent 工具（v0.2.0）**：
  - `shenkongdu_list_models`：实时查询深空渡在线对话、生图与生视频模型目录
  - `shenkongdu_generate_image`：调用 Seedream 5.5 / Qwen-Image 3.0 文生图，传入 `image_url` 自动走参考图编辑
  - `shenkongdu_generate_video`：调用 Seedance 2.0 / 2.5、Wan 3.0 文生视频或首帧图生视频，默认自动等待成片返回 MP4 链接
  - `shenkongdu_check_video_status`：查询或继续等待视频任务进度并获取 MP4 链接
  - `shenkongdu_get_balance`：实时查询可用余额、体验券余额与当前 Key 累计消费/上限
  - `shenkongdu_compare_models`：同一提示词并发对比 2–4 个国产旗舰模型

## 快速安装

```bash
dsh plugin --profile web add @sinogate/dsh-plugin-shenkongdu
```

或在 DSH 的 **插件 → 发现 → 添加索引源** 中填入官方索引：

```text
https://shenkongdu.com/dsh/index.json
```

## 配置 API Key

1. 前往 [深空渡控制台](https://shenkongdu.com/app/keys) 创建 API Key（新注册赠 ¥1 体验券）。
2. 在 DSH 的 **设置 → 模型 → 深空渡 Shenkongdu** 卡片中粘贴密钥并保存（或设置环境变量 `SHENKONGDU_API_KEY`）。
3. 直接在模型选择器切换任意国产旗舰模型即可开始使用。

## 文档与支持

- 接入文档：[https://shenkongdu.com/docs/use-cases/deepseek-harness](https://shenkongdu.com/docs/use-cases/deepseek-harness)
- 模型广场：[https://shenkongdu.com/models](https://shenkongdu.com/models)
- License: MIT
