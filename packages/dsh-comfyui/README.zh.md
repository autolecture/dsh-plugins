# ComfyUI（AutoLecture）

[English](README.md) | 中文

让 DSH 助手用你自己的 ComfyUI：查你有哪些模型和节点，填好工作流，跑起来，告诉你做到哪了，再把结果存进工作文件夹、显示在对话里。

## 安装

在 DSH 里打开「插件 > 添加插件」，粘贴这个地址，点「安装」，再点「立即启用」：

```
github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui
```

或者用命令行（桌面版只能用上面的办法），装完重启 DSH：

```sh
dsh plugin --profile web add "github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui"
```

打开 ComfyUI。如果它的地址不是 `http://127.0.0.1:8188`，在「插件 > ComfyUI（AutoLecture）」里改，再点「测试连接」。

## 使用

在 ComfyUI 里选「工作流 > 导出 (API)」，把文件放进工作文件夹。然后说，比如：「用 portrait.json 画『雨里的一辆红色自行车』，换三个种子各来一张。」

| 工具 | |
|---|---|
| `comfyui_info` | 版本、显存、队列、模型，某个节点要填什么 |
| `comfyui_upload` | 把工作文件夹里的图片传过去 |
| `comfyui_submit` | 填好数值，跑一个工作流 |
| `comfyui_result` | 等结果，或者看做到哪了 |
| `comfyui_cancel` | 停掉 |

不需要 Python，不用装自定义节点，也不改 ComfyUI 的设置。遇到同名文件不会覆盖。

## 从外面预设

`$DSH_HOME/cordis.patch.yml`，或者别的组合包的 patch，都可以设地址：

```yaml
- id: autolecture-comfyui
  config:
    address: http://127.0.0.1:8000
```

## 它不做什么

没有面板、工作流库和节点编辑器。想要这些，可以看 [dsh-comfyui](https://github.com/fandc520/dsh-comfyui)。它只认 API 格式，不认编辑器自己保存的工作流格式。

在 Windows、ComfyUI 0.13.0 上测过。MIT 许可。不是 ComfyUI 或 DeepSeek 的官方产品。
