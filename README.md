# AutoLecture DSH plugins

English | [中文](README.zh.md)

Plugins for DSH. Each one has its own repository; this page is the list.

| Plugin | What it does | For whom |
|---|---|---|
| [Stable Diffusion](https://github.com/autolecture/dsh-stable-diffusion) | Makes pictures, changes pictures, turns a picture into a short video. Downloads the engine and the models itself, after asking you. | You have a graphics card and nothing set up yet |
| [ComfyUI](https://github.com/autolecture/dsh-comfyui) | Runs workflows on the ComfyUI you already have. | You use ComfyUI |

In DSH open **Plugins > Add plugin**, paste one of these addresses and press **Install**, then **Enable now**:

```
github:autolecture/dsh-stable-diffusion#v0.1.0
```

```
github:autolecture/dsh-comfyui#v0.1.0
```

## Works well with

Made by others, installed from their own repository:

- **[HyperFrames](https://github.com/STARDUSTLC666/dsh-hyperframes)** by STARDUSTLC666, MIT licence: makes animations from web code and exports video. We contributed [a change](https://github.com/STARDUSTLC666/dsh-hyperframes/pull/7) to it; AutoLecture Studio uses [its own trimmed version](https://github.com/scao7/dsh-hyperframes/tree/autolecture).

## About

Made by [AutoLecture](https://autolecture.ai), [MIT licence](LICENSE). Built for DeepSeek Harness (DSH) with its public plugin interfaces; not made or endorsed by DeepSeek, ComfyUI or Stability AI.

The plugins used to be in this repository. Its two tags stay, so the old install addresses still work; new versions appear only in the repositories above.
