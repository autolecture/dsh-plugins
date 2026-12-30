// One ComfyUI server, spoken to over its own HTTP API. Its WebSocket is only used for step progress.
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { HarnessError } from '@deepseek-ai/dsh-error'

/** `code` is COMFYUI_UNREACHABLE, COMFYUI_BAD_WORKFLOW, COMFYUI_FAILED, COMFYUI_NOT_FOUND or COMFYUI_ERROR. */
export class ComfyError extends HarnessError {
  constructor(message, code, options) { super(message, code, options); this.name = 'ComfyError' }
}

const KINDS = { image: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'], video: ['mp4', 'webm', 'mov', 'mkv', 'm4v', 'avi'], audio: ['flac', 'mp3', 'wav', 'ogg', 'opus', 'm4a'] }
export const kindOf = name => Object.keys(KINDS).find(k => KINDS[k].includes(name.split('.').pop().toLowerCase())) ?? 'other'

/** Put values into an API-format workflow. Keys are "<node id>.<input name>"; ComfyUI ignores a misspelled input without a word, so it is refused here. */
export function fill(workflow, inputs = {}) {
  if (!workflow || typeof workflow !== 'object' || Array.isArray(workflow)) throw new ComfyError('The workflow must be a JSON object in ComfyUI\'s API format.', 'COMFYUI_BAD_WORKFLOW')
  if (Array.isArray(workflow.nodes)) throw new ComfyError('This is the workflow format of the ComfyUI editor, which cannot be submitted. Ask the user to open it in ComfyUI and choose Workflow > Export (API), then use that file.', 'COMFYUI_BAD_WORKFLOW')
  const out = structuredClone(workflow)
  for (const [key, value] of Object.entries(inputs)) {
    const dot = key.indexOf('.'), id = key.slice(0, dot), input = key.slice(dot + 1), node = Object.hasOwn(out, id) ? out[id] : undefined
    if (dot < 1 || !node) throw new ComfyError(`No node for "${key}". Use "<node id>.<input name>". Nodes: ${Object.entries(out).map(([i, n]) => `${i} (${n?.class_type})`).join(', ')}`, 'COMFYUI_BAD_WORKFLOW')
    if (!Object.hasOwn(node.inputs ?? {}, input)) throw new ComfyError(`Node ${id} (${node.class_type}) has no input "${input}". It has: ${Object.keys(node.inputs ?? {}).join(', ')}`, 'COMFYUI_BAD_WORKFLOW')
    node.inputs[input] = value
  }
  return out
}

/** Long lists of choices (every checkpoint on the disk) are cut: the model only needs to see what is there. */
const shorten = (v, max = 60) => Array.isArray(v)
  ? [...v.slice(0, max).map(x => shorten(x, max)), ...v.length > max ? [`… ${v.length - max} more`] : []]
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'tooltip').map(([k, x]) => [k, shorten(x, max)])) : v

export class Comfy {
  #address; #client = randomUUID(); #socket; #progress = new Map()

  /** @param address - returns the address in the settings; read at every call, so a change there applies at once. */
  constructor(address) { this.#address = address }

  get base() {
    const url = URL.parse(this.#address())
    if (!url || !/^https?:$/.test(url.protocol)) throw new ComfyError(`The ComfyUI address in the settings is not a web address: "${this.#address()}". It looks like http://127.0.0.1:8188`, 'COMFYUI_UNREACHABLE')
    return url.href.replace(/\/+$/, '')
  }

  async #ask(path, { signal, ...init } = {}) {
    const base = this.base
    let res
    try { res = await fetch(base + path, { ...init, signal }) } catch (error) {
      signal?.throwIfAborted()
      throw new ComfyError(`ComfyUI does not answer at ${base}. Tell the user: open ComfyUI and wait until its canvas shows, then try again. If it is open, its address is different: ComfyUI shows it when it starts (often port 8188, or 8000 for the desktop app), and it is set in Plugins > ComfyUI by AutoLecture.`, 'COMFYUI_UNREACHABLE', { cause: error })
    }
    return res
  }

  async #json(path, init) {
    const res = await this.#ask(path, init)
    if (!res.ok) throw new ComfyError(`ComfyUI answered ${res.status} to ${path}`, 'COMFYUI_ERROR')
    try { return await res.json() } catch (error) {
      init?.signal?.throwIfAborted()
      throw new ComfyError(`What answers at ${this.base} is not ComfyUI. Check the address in Plugins > ComfyUI by AutoLecture.`, 'COMFYUI_UNREACHABLE', { cause: error })
    }
  }

  async status(signal) {
    const [stats, queue] = await Promise.all([this.#json('/system_stats', { signal }), this.#json('/queue', { signal })])
    return { address: this.base, version: stats.system?.comfyui_version ?? 'unknown', running: queue.queue_running.length, waiting: queue.queue_pending.length,
      devices: (stats.devices ?? []).map(d => ({ name: d.name, vram_free_gb: +(d.vram_free / 2 ** 30).toFixed(1), vram_total_gb: +(d.vram_total / 2 ** 30).toFixed(1) })) }
  }

  /** Model files by folder. With `search`, only names that contain it. */
  async models(search = '', signal) {
    const folders = (await this.#json('/models', { signal })).filter(f => !['configs', 'custom_nodes'].includes(f))
    const lists = await Promise.all(folders.map(f => this.#json(`/models/${encodeURIComponent(f)}`, { signal })))
    return Object.fromEntries(folders.map((f, i) => [f, shorten(lists[i].filter(n => String(n).toLowerCase().includes(search.toLowerCase())))]).filter(([, l]) => l.length))
  }

  async findNodes(search, signal) {
    const all = Object.entries(await this.#json('/object_info', { signal }))
    return shorten(all.filter(([name, n]) => `${name} ${n.display_name} ${n.category}`.toLowerCase().includes(search.toLowerCase())).map(([name, n]) => `${name} (${n.display_name || name})`))
  }

  async nodes(names, signal) {
    const found = await Promise.all(names.map(n => this.#json(`/object_info/${encodeURIComponent(n)}`, { signal })))
    return Object.fromEntries(names.map((n, i) => [n, found[i][n] ? { inputs: shorten(found[i][n].input), outputs: found[i][n].output_name ?? found[i][n].output, output_node: !!found[i][n].output_node } : 'not installed']))
  }

  /** @returns the name to write into a LoadImage node; ComfyUI renames a file whose name is taken. */
  async upload(name, bytes, signal) {
    const body = new FormData()
    body.set('image', new Blob([bytes]), name); body.set('type', 'input')
    const { name: saved, subfolder } = await this.#json('/upload/image', { method: 'POST', body, signal })
    return subfolder ? `${subfolder}/${saved}` : saved
  }

  async submit(workflow, signal) {
    await this.#listen()
    const res = await this.#ask('/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: workflow, client_id: this.#client }), signal })
    const body = await res.json().catch(() => ({}))
    if (!res.ok || !body.prompt_id) {
      const nodes = Object.entries(body.node_errors ?? {}).flatMap(([id, n]) => n.errors.map(e => `node ${id} (${n.class_type}): ${e.message}: ${e.details}`))
      throw new ComfyError(`ComfyUI refused the workflow. ${[body.error?.message, body.error?.details, ...nodes].filter(Boolean).join('\n') || `It answered ${res.status}.`}`, 'COMFYUI_BAD_WORKFLOW')
    }
    this.#progress.set(body.prompt_id, { workflow, done: new Set() })
    return body.prompt_id
  }

  /** `{ status: 'done' | 'cancelled', files }`, `{ status: 'running' | 'queued', progress }`; a failed or unknown job throws. */
  async state(id, signal) {
    const finished = async () => (await this.#json(`/history/${encodeURIComponent(id)}`, { signal }))[id]
    let entry = await finished()
    if (!entry) {
      const { queue_running, queue_pending } = await this.#json('/queue', { signal })
      if (queue_running.some(q => q[1] === id)) return { status: 'running', progress: this.#say(id) }
      const before = queue_pending.sort((a, b) => a[0] - b[0]).findIndex(q => q[1] === id)
      if (before >= 0) return { status: 'queued', progress: `${before + queue_running.length} ahead of it` }
      entry = await finished() // it may have ended between the two questions
    }
    if (!entry) throw new ComfyError(`ComfyUI has no job ${id}. It was cancelled before it started, or ComfyUI was restarted since.`, 'COMFYUI_NOT_FOUND')
    this.#progress.delete(id)
    const said = Object.fromEntries(entry.status?.messages ?? [])
    if (said.execution_interrupted) return { status: 'cancelled', files: [] }
    if (entry.status?.status_str === 'error') {
      const e = said.execution_error ?? {}
      throw new ComfyError(`The workflow failed in ComfyUI${e.node_id ? ` at node ${e.node_id} (${e.node_type})` : ''}: ${e.exception_message?.trim() || 'no reason given; see the ComfyUI window'}`, 'COMFYUI_FAILED')
    }
    const all = Object.values(entry.outputs ?? {}).flatMap(o => Object.values(o)).filter(Array.isArray).flat().filter(f => f?.filename)
    const saved = all.filter(f => f.type === 'output')
    return { status: 'done', files: saved.length ? saved : all } // only previews: better those than nothing
  }

  async wait(id, seconds, signal) {
    for (const end = Date.now() + seconds * 1000; ;) {
      const s = await this.state(id, signal)
      if (!['running', 'queued'].includes(s.status) || Date.now() >= end) return s
      await sleep(Math.min(1000, Math.max(0, end - Date.now())), undefined, { signal })
    }
  }

  async download({ filename, subfolder = '', type }, signal) {
    const res = await this.#ask(`/view?${new URLSearchParams({ filename, subfolder, type })}`, { signal })
    if (!res.ok) throw new ComfyError(`ComfyUI made ${filename} but answered ${res.status} when asked for it.`, 'COMFYUI_ERROR')
    return new Uint8Array(await res.arrayBuffer())
  }

  async cancel(id, signal) {
    const { status } = await this.state(id, signal)
    const post = (path, body) => this.#ask(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
    if (status === 'queued') await post('/queue', { delete: [id] })
    if (status === 'running') await post('/interrupt', { prompt_id: id })
    return status === 'queued' || status === 'running'
  }

  close() { this.#socket?.close(); this.#socket = undefined }

  /** Without the socket everything still works, there is just no step count. */
  #listen() {
    const at = `${this.base.replace(/^http/, 'ws')}/ws?clientId=${this.#client}`
    if (this.#socket?.url === at && this.#socket.readyState <= WebSocket.OPEN) return
    this.close()
    const socket = this.#socket = new WebSocket(at)
    socket.onmessage = ({ data }) => {
      if (typeof data !== 'string') return // preview pictures
      const { type, data: d } = JSON.parse(data), p = this.#progress.get(d?.prompt_id)
      if (!p) return
      if (type === 'executing' && d.node) { if (p.node && p.node !== d.node) p.done.add(p.node); p.node = d.node; p.step = '' }
      if (type === 'execution_cached') for (const n of d.nodes) p.done.add(n)
      if (type === 'progress') p.step = `step ${d.value} of ${d.max}`
    }
    return new Promise(ok => { socket.onopen = socket.onerror = ok })
  }

  #say(id) {
    const p = this.#progress.get(id)
    if (!p?.node) return 'started'
    return [`node ${p.node} (${p.workflow[p.node]?.class_type ?? 'part of a group'})`, p.step, `${p.done.size} of ${Object.keys(p.workflow).length} nodes finished`].filter(Boolean).join(', ')
  }
}
