# AutoLecture 的 DSH 插件

[English](README.md) | 中文

两个 DSH 插件。跟助手说要什么图、什么短视频，它就在你自己的电脑上做出来，存进工作文件夹，并直接显示在对话里。

| 插件 | 做什么 | 适合谁 |
|---|---|---|
| [Stable Diffusion](packages/stable-diffusion/README.zh.md) | 出图、改图、把一张图变成一小段视频。程序和模型由它自己下载，下载前会先问你。 | 有显卡，还什么都没装 |
| [ComfyUI](packages/comfyui/README.zh.md) | 用你已经装好的 ComfyUI 跑工作流。 | 平时就用 ComfyUI |

![助手在 DSH 对话里做出一张图](docs/screenshot.zh.jpg)

*图是真在 RTX 2070 SUPER 上画的，用了 10 秒；助手那句话来自测试脚本。*

## 安装

需要 DSH 0.4（在 0.4.0-rc.1 上测过）。装一个或两个都行，装完重启 DSH：

```sh
dsh plugin --profile web add github:scao7/autolecture-dsh-plugins#path:/packages/stable-diffusion
dsh plugin --profile web add github:scao7/autolecture-dsh-plugins#path:/packages/comfyui
```

`web` 是你启动 DSH 用的 profile 名。装好直接说：「画一张雨夜的书店」。

## 测试

`npm install && npm test`。测试用的是假的 ComfyUI 和假的出图程序，不需要显卡，也不下载模型。

## 关于

[AutoLecture](https://autolecture.ai) 出品，[MIT 许可](LICENSE)。按 DeepSeek Harness（DSH）公开的插件接口编写；不是 DeepSeek、ComfyUI 或 Stability AI 的官方产品，也没有得到它们的背书。
