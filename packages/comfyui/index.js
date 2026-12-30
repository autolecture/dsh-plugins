// DSH tools for the user's own ComfyUI. See README.md.
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'
import { Comfy, ComfyError, fill, kindOf } from './comfy.js'
import { read, save } from './files.js'

export const name = 'autolecture-comfyui'
export const inject = ['tools', 'fs', 'workingDirectory']
export const Config = z.object({
  address: z.string().default('http://127.0.0.1:8188').volatile().description('Address of your ComfyUI. ComfyUI 的地址。'),
})

/** The "Test connection" button of the settings page asks here. */
export const TEST_PATH = '/api/autolecture-comfyui/test'

const text = (_args, value) => [{ type: 'text', text: JSON.stringify(value) }]
const wait = { type: 'number', description: 'How long to wait for the end before reporting progress: 0 to 600 seconds, 60 by default.' }

export function apply(ctx, config) {
  const comfy = new Comfy(() => config.address.get())
  ctx.effect(() => () => comfy.close(), 'autolecture-comfyui: progress socket')
  const kept = new Map() // finished job -> its saved files, so asking twice does not save twice

  /** Wait for a job and bring its files into the working folder. */
  async function finish(exec, id, seconds = 60) {
    if (!(seconds >= 0 && seconds <= 600)) throw new ToolArgsError(['wait_seconds must be from 0 to 600'])
    if (kept.has(id)) return kept.get(id)
    const { files, ...state } = await comfy.wait(id, seconds, exec.signal)
    if (state.status !== 'done') return { id, ...state }
    const saved = []
    for (const f of files) saved.push({ path: await save(ctx, exec, f.filename, await comfy.download(f, exec.signal)), kind: kindOf(f.filename) })
    const result = { id, status: 'done', files: saved, ...saved.length ? {} : { note: 'The workflow finished without an output file. ComfyUI skips everything when nothing changed since the last run: change the seed, or check that the workflow has a save node.' } }
    kept.set(id, result)
    return result
  }

  const withFiles = { schema: { type: 'json' }, render: text, presentationMeta: (_args, value) => ({ from: name, files: value.files ?? [] }) }
  const plain = { schema: { type: 'json' }, render: text }

  ctx.tools.register(defineTool({
    name: 'comfyui_info',
    description: 'Look at the user\'s own ComfyUI: version, graphics memory, queue, and which model files are installed. `search` narrows the models and also finds node types; `nodes` returns the inputs and outputs of the node types you name. Look here before writing or changing a workflow: use only models and nodes that are installed.',
    parameters: {
      search: { type: 'string', description: 'Part of a model file or node name.' },
      nodes: { type: 'array', items: { type: 'string' }, description: 'Exact node types, such as ["KSampler"].' },
    },
    output: plain,
    async execute({ search, nodes }, { signal }) {
      if (nodes?.length) return { nodes: await comfy.nodes(nodes, signal) }
      const [status, models, found] = await Promise.all([comfy.status(signal), comfy.models(search, signal), search ? comfy.findNodes(search, signal) : undefined])
      return { ...status, models, ...found ? { nodes: found } : {} }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'comfyui_upload',
    description: 'Copy a picture, video or sound from the working folder into ComfyUI\'s input folder. Returns the name to put into the input of a loading node, such as `image` of LoadImage.',
    parameters: { path: { type: 'string', required: true, description: 'File path, relative to the working folder or absolute.' } },
    output: plain,
    async execute({ path }, exec) {
      const file = await read(ctx, exec, path)
      return { name: await comfy.upload(file.name, file.bytes, exec.signal) }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'comfyui_submit',
    description: 'Run a workflow on the user\'s ComfyUI. Pass it in ComfyUI\'s API format, as `workflow` or as a JSON file the user exported with Workflow > Export (API). Set prompts, seeds, sizes and uploaded files with `inputs` instead of rewriting the workflow. Finished pictures and videos are saved into the working folder and shown to the user. A job that takes longer than `wait_seconds` goes on in ComfyUI: follow it with comfyui_result.',
    parameters: {
      workflow: { type: 'json', description: 'The workflow object: {"<node id>": {"class_type": "...", "inputs": {...}}}.' },
      workflow_file: { type: 'string', description: 'Path of a workflow JSON file, instead of `workflow`.' },
      inputs: { type: 'object', additionalProperties: true, description: 'Values to set, by "<node id>.<input name>", such as {"6.text": "a red bicycle", "3.seed": 7}.' },
      wait_seconds: wait,
    },
    output: withFiles,
    async execute({ workflow, workflow_file, inputs, wait_seconds }, exec) {
      if ((workflow === undefined) === (workflow_file === undefined)) throw new ToolArgsError(['give either workflow or workflow_file'])
      if (workflow_file !== undefined) {
        const { bytes } = await read(ctx, exec, workflow_file)
        try { workflow = JSON.parse(new TextDecoder().decode(bytes)) } catch (error) { throw new ComfyError(`${workflow_file} is not a JSON file.`, 'COMFYUI_BAD_WORKFLOW', { cause: error }) }
      }
      const id = await comfy.submit(fill(workflow, inputs), exec.signal)
      try { return await finish(exec, id, wait_seconds) } catch (error) {
        // The user pressed stop: their graphics card should stop too. The call is over, so a failure here has nobody to go to.
        if (exec.signal.aborted) await comfy.cancel(id, AbortSignal.timeout(5000)).catch(() => {})
        throw error
      }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'comfyui_result',
    description: 'Follow a job started with comfyui_submit: its progress while it runs, its files once it is finished. The files are saved into the working folder and shown to the user.',
    parameters: { id: { type: 'string', required: true, description: 'The id comfyui_submit returned.' }, wait_seconds: wait },
    output: withFiles,
    execute: ({ id, wait_seconds }, exec) => finish(exec, id, wait_seconds),
  }))

  ctx.tools.register(defineTool({
    name: 'comfyui_cancel',
    description: 'Stop a job started with comfyui_submit, whether it is waiting or running.',
    parameters: { id: { type: 'string', required: true, description: 'The id comfyui_submit returned.' } },
    output: plain,
    async execute({ id }, { signal }) {
      return { id, cancelled: await comfy.cancel(id, signal) }
    },
  }))

  ctx.inject(['connection'], (page) => {
    page.effect(() => page.connection.fetch.register({
      path: TEST_PATH, methods: ['POST'], requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const { address, version, devices } = await comfy.status(AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]))
          return Response.json({ ok: true, address, version, device: devices[0]?.name ?? '' })
        } catch (error) {
          return Response.json({ ok: false, address: config.address.get(), code: error.code ?? 'COMFYUI_UNREACHABLE' })
        }
      },
    }), 'autolecture-comfyui: connection test')
  })
}
