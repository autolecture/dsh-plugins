# Third-party software and models / 第三方软件和模型

This repository contains no third-party code or model files. The plugins talk to, install or download the following; each keeps its own licence.

本仓库里没有第三方的代码和模型文件。插件会用到、安装或下载下面这些，各自按自己的许可。

| Name | Used by | Licence | Source |
|---|---|---|---|
| ComfyUI | dsh-comfyui; the user's own installation, over HTTP | GPL-3.0 | https://github.com/Comfy-Org/ComfyUI |
| schemastery | both; npm dependency | MIT | https://www.npmjs.com/package/@deepseek-ai/schemastery |
| stable-diffusion.cpp | dsh-stable-diffusion; downloaded | MIT | https://github.com/leejet/stable-diffusion.cpp |
| NVIDIA CUDA runtime libraries | dsh-stable-diffusion; downloaded on computers with an NVIDIA card, from the stable-diffusion.cpp releases | NVIDIA CUDA Toolkit EULA | https://docs.nvidia.com/cuda/eula/ |
| FLUX.2 klein 4B | dsh-stable-diffusion; downloaded | Apache-2.0 | https://huggingface.co/black-forest-labs/FLUX.2-klein-4B, GGUF: https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF |
| FLUX.2 small decoder | dsh-stable-diffusion; downloaded | Apache-2.0 | https://huggingface.co/black-forest-labs/FLUX.2-small-decoder |
| Qwen3 4B | dsh-stable-diffusion; downloaded | Apache-2.0 | https://huggingface.co/Qwen/Qwen3-4B, GGUF: https://huggingface.co/unsloth/Qwen3-4B-GGUF |
| FastWan2.2 TI2V 5B | dsh-stable-diffusion; downloaded | Apache-2.0 | https://huggingface.co/FastVideo/FastWan2.2-TI2V-5B-FullAttn-Diffusers, GGUF: https://huggingface.co/Green-Sky/FastWan2.2-TI2V-5B-FullAttn-GGUF |
| UMT5-XXL | dsh-stable-diffusion; downloaded | Apache-2.0 | https://huggingface.co/google/umt5-xxl, GGUF: https://huggingface.co/city96/umt5-xxl-encoder-gguf |
| TAEHV (taew2_2) | dsh-stable-diffusion; downloaded | MIT | https://github.com/madebyollin/taehv |

The exact files, versions and checksums are in [downloads.json](packages/dsh-stable-diffusion/downloads.json). 具体文件、版本和校验值在 [downloads.json](packages/dsh-stable-diffusion/downloads.json)。
