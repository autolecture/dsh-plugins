# AutoLecture DSH plugins

English | [中文](README.zh.md)

Two plugins for DSH. Ask the assistant for a picture or a short video; it is made on your own computer, saved in your working folder and shown in the conversation.

| Plugin | What it does | For whom |
|---|---|---|
| [Stable Diffusion](packages/dsh-stable-diffusion/README.md) | Makes pictures, changes pictures, turns a picture into a short video. Downloads the engine and the models itself, after asking you. | You have a graphics card and nothing set up yet |
| [ComfyUI](packages/dsh-comfyui/README.md) | Runs workflows on the ComfyUI you already have. | You use ComfyUI |

![The assistant made a picture in a DSH conversation](packages/dsh-stable-diffusion/docs/screenshot.jpg)

*A real picture, made in 11 seconds on an RTX 2070 SUPER. The assistant's sentence comes from a test script.*

## Install

Needs DSH 0.4 (tested with 0.4.0-rc.1). Each plugin is installed on its own. In DSH open **Plugins > Add plugin**, paste one of these addresses and press **Install**, then **Enable now**:

```
github:scao7/autolecture-dsh-plugins#dsh-stable-diffusion-v0.1.0&path:/packages/dsh-stable-diffusion
```

```
github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui
```

Or on the command line (keep the quotes), then restart DSH:

```sh
dsh plugin --profile web add "github:scao7/autolecture-dsh-plugins#dsh-stable-diffusion-v0.1.0&path:/packages/dsh-stable-diffusion"
dsh plugin --profile web add "github:scao7/autolecture-dsh-plugins#dsh-comfyui-v0.1.0&path:/packages/dsh-comfyui"
```

The command line cannot change the desktop app (`--profile desktop` is refused by DSH); use the Plugins page there.

Then just ask: “Make a picture of a bookshop on a rainy evening.”

## Works well with

Made by others, installed from their own repository:

- **[HyperFrames](https://github.com/STARDUSTLC666/dsh-hyperframes)** by STARDUSTLC666, MIT licence: makes animations from web code and exports video. We contributed [a change](https://github.com/STARDUSTLC666/dsh-hyperframes/pull/7) to it; AutoLecture Studio uses [its own trimmed version](https://github.com/scao7/dsh-hyperframes/tree/autolecture).

## Tests

`npm install && npm test`. The tests use stand-ins for ComfyUI and for the engine, so they need neither a graphics card nor a download.

## About

Made by [AutoLecture](https://autolecture.ai), [MIT licence](LICENSE); what the plugins use and download is listed in [THIRD_PARTY.md](THIRD_PARTY.md). Built for DeepSeek Harness (DSH) with its public plugin interfaces; not made or endorsed by DeepSeek, ComfyUI or Stability AI.
