import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { test } from 'node:test'
import * as plugin from '../index.js'
import { fakeComfy, PNG, WORKFLOW } from './fake.js'

/** The plugin with the DSH services it asks for, over a real temporary folder. */
async function start(t, comfy, address = comfy?.url) {
  const folder = await mkdtemp(join(tmpdir(), 'dsh-comfyui-')), tools = {}, routes = [], offs = []
  const ctx = {
    tools: { register: tool => { tools[tool.name] = tool } },
    effect: (run) => { const off = run(); if (typeof off === 'function') offs.push(off) },
    inject: (_names, run) => run({ effect: run => run(), connection: { fetch: { register: route => { routes.push(route) } } } }),
    get: () => undefined,
    workingDirectory: { ensure: async () => folder },
    fs: {
      resolve: async (path, { cwd }) => isAbsolute(path) ? path : join(cwd, path),
      stat: path => stat(path).catch(() => undefined),
      readBytes: path => readFile(path),
      writeBytes: (path, data) => writeFile(path, data, { flag: 'wx' }),
      processPath: path => path,
    },
  }
  plugin.apply(ctx, { address: { get: () => address } })
  t.after(async () => { offs.forEach(off => off()); await comfy?.close(); await rm(folder, { recursive: true }) })
  const run = (name, args, signal = new AbortController().signal) => tools[name].execute(args, { name, signal, agent: { id: 'a' } })
  return { tools, routes, folder, run }
}

test('runs a workflow with changed inputs, saves the picture and never overwrites', async (t) => {
  const comfy = await fakeComfy({ auto: true }), { run, folder, tools } = await start(t, comfy)
  await writeFile(join(folder, 'flow.json'), JSON.stringify(WORKFLOW))
  const first = await run('comfyui_submit', { workflow_file: 'flow.json', inputs: { '1.width': 32 } })
  assert.equal(first.status, 'done')
  assert.deepEqual(await readFile(first.files[0].path), PNG)
  assert.deepEqual(tools.comfyui_submit.output.presentationMeta({}, first), { from: 'autolecture-comfyui', files: first.files })
  await run('comfyui_submit', { workflow: WORKFLOW })
  assert.deepEqual((await readdir(folder)).sort(), ['flow.json', 'test_00001_-2.png', 'test_00001_.png'])
  await run('comfyui_result', { id: first.id })
  assert.equal((await readdir(folder)).length, 3, 'asking again saves nothing new')
})

test('a file name from the server cannot leave the working folder', async (t) => {
  const comfy = await fakeComfy({ auto: true, files: [{ filename: '..\\..\\evil:x.png', subfolder: '', type: 'output' }] }), { run, folder } = await start(t, comfy)
  const { files } = await run('comfyui_submit', { workflow: WORKFLOW })
  assert.equal(files[0].path, join(folder, 'evil_x.png'))
})

test('follows a long job: queue place, step, then cancelling', async (t) => {
  const comfy = await fakeComfy(), { run } = await start(t, comfy)
  const a = await run('comfyui_submit', { workflow: WORKFLOW, wait_seconds: 0 }), b = await run('comfyui_submit', { workflow: WORKFLOW, wait_seconds: 0 })
  assert.equal(a.status, 'running')
  assert.deepEqual([b.status, b.progress], ['queued', '1 ahead of it'])
  comfy.tell('executing', { node: '1', prompt_id: a.id }); comfy.tell('progress', { value: 3, max: 20, node: '1', prompt_id: a.id })
  let said
  for (let i = 0; i < 100 && !/step/.test(said); i++) said = (await run('comfyui_result', { id: a.id, wait_seconds: 0 })).progress
  assert.equal(said, 'node 1 (EmptyImage), step 3 of 20, 0 of 2 nodes finished')
  assert.equal((await run('comfyui_cancel', { id: b.id })).cancelled, true)
  assert.equal((await run('comfyui_cancel', { id: a.id })).cancelled, true)
  assert.equal(comfy.queue.length, 0)
  assert.equal((await run('comfyui_result', { id: a.id })).status, 'cancelled')
  await assert.rejects(run('comfyui_result', { id: b.id }), { code: 'COMFYUI_NOT_FOUND' })
})

test('stopping the call stops the job in ComfyUI', async (t) => {
  const comfy = await fakeComfy(), { run } = await start(t, comfy), stop = new AbortController()
  const call = run('comfyui_submit', { workflow: WORKFLOW }, stop.signal)
  while (!comfy.queue.length) await new Promise(ok => setTimeout(ok, 5))
  setTimeout(() => stop.abort(), 50)
  await assert.rejects(call, { name: 'AbortError' })
  assert.equal(comfy.queue.length, 0)
})

test('says what is wrong with a workflow', async (t) => {
  const comfy = await fakeComfy(), { run } = await start(t, comfy), bad = { code: 'COMFYUI_BAD_WORKFLOW' }
  await assert.rejects(run('comfyui_submit', { workflow: { nodes: [], links: [] } }), { ...bad, message: /Export \(API\)/ })
  await assert.rejects(run('comfyui_submit', { workflow: WORKFLOW, inputs: { '9.text': 'x' } }), { ...bad, message: /1 \(EmptyImage\), 2 \(SaveImage\)/ })
  await assert.rejects(run('comfyui_submit', { workflow: WORKFLOW, inputs: { '1.widht': 1 } }), { ...bad, message: /width, height/ })
  await assert.rejects(run('comfyui_submit', { workflow: { 5: { class_type: 'Missing', inputs: {} } } }), { ...bad, message: /node 5 \(Missing\): Value not in list/ })
  await assert.rejects(run('comfyui_submit', {}), { code: 'INVALID_ARGS' })
  const { id } = await run('comfyui_submit', { workflow: WORKFLOW, wait_seconds: 0 })
  comfy.end(id, [['execution_error', { node_id: '1', node_type: 'EmptyImage', exception_message: 'out of memory\n' }]], 'error')
  await assert.rejects(run('comfyui_result', { id }), { code: 'COMFYUI_FAILED', message: /node 1 \(EmptyImage\): out of memory$/ })
})

test('lists models and nodes, uploads a picture', async (t) => {
  const comfy = await fakeComfy(), { run, folder } = await start(t, comfy)
  const all = await run('comfyui_info', {})
  assert.deepEqual(all.models, { checkpoints: ['flux.safetensors', 'sdxl.safetensors'], vae: ['ae.safetensors'] })
  assert.equal(all.devices[0].vram_free_gb, 6)
  const found = await run('comfyui_info', { search: 'SAVE' })
  assert.deepEqual([found.models, found.nodes], [{}, ['SaveImage (Save Image)']])
  const { nodes } = await run('comfyui_info', { nodes: ['SaveImage', 'Nope'] })
  assert.deepEqual([nodes.SaveImage.inputs.required.filename_prefix, nodes.Nope], [['STRING', { default: 'ComfyUI' }], 'not installed'])
  await writeFile(join(folder, 'photo.png'), PNG)
  assert.equal((await run('comfyui_upload', { path: 'photo.png' })).name, 'photo (1).png')
  assert.ok(comfy.uploads[0].includes(PNG))
})

test('says in plain words that ComfyUI is not there, to the model and to the settings page', async (t) => {
  const gone = await fakeComfy(); await gone.close()
  const { run, routes } = await start(t, undefined, gone.url)
  await assert.rejects(run('comfyui_info', {}), { code: 'COMFYUI_UNREACHABLE', message: /open ComfyUI/ })
  const ask = async r => (await r.fetch(new Request('http://x', { method: 'POST' }))).json()
  assert.deepEqual(await ask(routes[0]), { ok: false, address: gone.url, code: 'COMFYUI_UNREACHABLE' })
  const { run: other } = await start(t, undefined, 'my computer')
  await assert.rejects(other('comfyui_info', {}), { code: 'COMFYUI_UNREACHABLE', message: /not a web address/ })
  const comfy = await fakeComfy(), up = await start(t, comfy)
  assert.deepEqual(await ask(up.routes[0]), { ok: true, address: comfy.url, version: '0.50.0', device: 'fake card' })
})

