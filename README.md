# AutoLecture DSH plugins

English | [中文](README.zh.md)

Two plugins for DSH. Ask the assistant for a picture or a short video; it is made on your own computer, saved in your working folder and shown in the conversation.

| Plugin | What it does | For whom |
|---|---|---|
| [Stable Diffusion](packages/stable-diffusion/README.md) | Makes pictures, changes pictures, turns a picture into a short video. Downloads the engine and the models itself, after asking you. | You have a graphics card and nothing set up yet |
| [ComfyUI](packages/comfyui/README.md) | Runs workflows on the ComfyUI you already have. | You use ComfyUI |

![The assistant made a picture in a DSH conversation](docs/screenshot.jpg)

*A real picture, made in 11 seconds on an RTX 2070 SUPER. The assistant's sentence comes from a test script.*

## Install

Needs DSH 0.4 (tested with 0.4.0-rc.1). Install one or both, then restart DSH:

```sh
dsh plugin --profile web add github:scao7/autolecture-dsh-plugins#path:/packages/stable-diffusion
dsh plugin --profile web add github:scao7/autolecture-dsh-plugins#path:/packages/comfyui
```

`web` is the name of the profile you start DSH with. Then just ask: “Make a picture of a bookshop on a rainy evening.”

## Tests

`npm install && npm test`. The tests use stand-ins for ComfyUI and for the engine, so they need neither a graphics card nor a download.

## About

Made by [AutoLecture](https://autolecture.ai), [MIT licence](LICENSE). Built for DeepSeek Harness (DSH) with its public plugin interfaces; not made or endorsed by DeepSeek, ComfyUI or Stability AI.
