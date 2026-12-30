# ComfyUI by AutoLecture

English | [中文](README.zh.md)

Lets the DSH assistant use your own ComfyUI: it looks up your models and nodes, fills in a workflow, runs it, tells you how far it is, and puts the result into your working folder and into the conversation.

## Install

```sh
dsh plugin --profile web add github:scao7/autolecture-dsh-plugins#path:/packages/comfyui
```

Restart DSH and open ComfyUI. If its address is not `http://127.0.0.1:8188`, set it in **Plugins > ComfyUI by AutoLecture** and press **Test connection**.

## Use

In ComfyUI choose **Workflow > Export (API)** and put the file into your working folder. Then ask, for example: “Run portrait.json with the prompt ‘a red bicycle in the rain’, three different seeds.”

| Tool | |
|---|---|
| `comfyui_info` | version, graphics memory, queue, models, what a node needs |
| `comfyui_upload` | send a picture from the working folder |
| `comfyui_submit` | fill in values and run a workflow |
| `comfyui_result` | wait for it, or see how far it is |
| `comfyui_cancel` | stop it |

It needs no Python and no custom node, and it changes nothing in ComfyUI's settings. Files with the same name are never overwritten.

## What it does not do

It has no panel, no workflow library and no node editor. If you want those, look at [dsh-comfyui](https://github.com/fandc520/dsh-comfyui). It only reads the API format, not the editor's own workflow format.

Tested on Windows with ComfyUI 0.13.0. MIT licence. Not an official ComfyUI or DeepSeek product.
