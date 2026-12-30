# AutoLecture 的 DSH 插件

[English](README.md) | 中文

两个 DSH 插件。跟助手说要什么图、什么短视频，它就在你自己的电脑上做出来，存进工作文件夹，并直接显示在对话里。

| 插件 | 做什么 | 适合谁 |
|---|---|---|
| [Stable Diffusion](packages/dsh-stable-diffusion/README.zh.md) | 出图、改图、把一张图变成一小段视频。程序和模型由它自己下载，下载前会先问你。 | 有显卡，还什么都没装 |
| [ComfyUI](packages/dsh-comfyui/README.zh.md) | 用你已经装好的 ComfyUI 跑工作流。 | 平时就用 ComfyUI |

![助手在 DSH 对话里做出一张图](packages/dsh-stable-diffusion/docs/screenshot.zh.jpg)

*图是真在 RTX 2070 SUPER 上画的，用了 10 秒；助手那句话来自测试脚本。*

## 安装

需要 DSH 0.4（在 0.4.0-rc.1 上测过）。每个插件单独装。在 DSH 里打开「插件 > 添加插件」，粘贴下面一个地址，点「安装」，再点「立即启用」：

```
github:scao7/autolecture-dsh-plugins#dsh-stable-diffusion-v0.1.0&path:/packages/dsh-stable-diffusion
```

```
github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui
```

也可以用命令行（引号要留着），装完重启 DSH：

```sh
dsh plugin --profile web add "github:scao7/autolecture-dsh-plugins#dsh-stable-diffusion-v0.1.0&path:/packages/dsh-stable-diffusion"
dsh plugin --profile web add "github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui"
```

命令行改不了桌面版（DSH 会拒绝 `--profile desktop`），桌面版请用插件页面装。

装好直接说：「画一张雨夜的书店」。

## 搭配使用

别人做的插件，到它自己的仓库里装：

- **[HyperFrames](https://github.com/STARDUSTLC666/dsh-hyperframes)**，作者 STARDUSTLC666，MIT 许可：用网页代码做动画，导出视频。我们给它贡献过[一处改动](https://github.com/STARDUSTLC666/dsh-hyperframes/pull/7)；AutoLecture Studio 用的是[我们精简过的定制版](https://github.com/scao7/dsh-hyperframes/tree/autolecture)。

## 测试

`npm install && npm test`。测试用的是假的 ComfyUI 和假的出图程序，不需要显卡，也不下载模型。

## 关于

[AutoLecture](https://autolecture.ai) 出品，[MIT 许可](LICENSE)；插件用到和下载的东西列在 [THIRD_PARTY.md](THIRD_PARTY.md)。按 DeepSeek Harness（DSH）公开的插件接口编写；不是 DeepSeek、ComfyUI 或 Stability AI 的官方产品，也没有得到它们的背书。
