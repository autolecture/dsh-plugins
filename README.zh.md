# AutoLecture 的 DSH 插件

[English](README.md) | 中文

给 DSH 用的插件。每个插件有自己的仓库，这一页是目录。

| 插件 | 做什么 | 适合谁 |
|---|---|---|
| [Stable Diffusion](https://github.com/autolecture/dsh-stable-diffusion) | 出图、改图、把一张图变成一小段视频。程序和模型它自己下载，下载前先问你。 | 有显卡，还什么都没装 |
| [ComfyUI](https://github.com/autolecture/dsh-comfyui) | 在你已有的 ComfyUI 上跑工作流。 | 已经在用 ComfyUI |

在 DSH 里打开「插件 > 添加插件」，粘贴下面一个地址，点「安装」，再点「立即启用」：

```
github:autolecture/dsh-stable-diffusion#v0.1.0
```

```
github:autolecture/dsh-comfyui#v0.1.0
```

## 搭配使用

别人做的插件，到它自己的仓库里装：

- **[HyperFrames](https://github.com/STARDUSTLC666/dsh-hyperframes)**，作者 STARDUSTLC666，MIT 许可：用网页代码做动画，导出视频。我们给它贡献过[一处改动](https://github.com/STARDUSTLC666/dsh-hyperframes/pull/7)；AutoLecture Studio 用的是[我们精简过的定制版](https://github.com/scao7/dsh-hyperframes/tree/autolecture)。

## 关于

[AutoLecture](https://autolecture.ai) 出品，[MIT 许可](LICENSE)。按 DeepSeek Harness（DSH）公开的插件接口编写；不是 DeepSeek、ComfyUI 或 Stability AI 的官方产品，也没有得到它们的背书。

插件原来就放在这个仓库里。两个标签都留着，旧的安装地址还能用；新版本只在上面各自的仓库里发。
