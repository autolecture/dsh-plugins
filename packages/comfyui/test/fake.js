// A ComfyUI that answers like the real one (0.50.0) for the calls this plugin makes. No graphics card, no Python.
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'

export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8Dwn4EIwDiqkL4KAZ1XBAWpEuUsAAAAAElFTkSuQmCC', 'base64')
export const WORKFLOW = { 1: { class_type: 'EmptyImage', inputs: { width: 64, height: 64, batch_size: 1, color: 0 } }, 2: { class_type: 'SaveImage', inputs: { images: ['1', 0], filename_prefix: 'test' } } }

/** Jobs stay in the queue until the test calls `end(id)`; `auto` ends them at once. */
export async function fakeComfy({ auto = false, files = [{ filename: 'test_00001_.png', subfolder: '', type: 'output' }] } = {}) {
  const queue = [], history = {}, uploads = [], sockets = new Set(), seen = []
  let count = 0
  const tell = (type, data) => {
    const body = Buffer.from(JSON.stringify({ type, data }))
    for (const s of sockets) s.write(Buffer.concat([Buffer.from([0x81, body.length]), body])) // one short text frame
  }
  const end = (id, messages = [], status_str = 'success') => {
    queue.splice(queue.findIndex(q => q[1] === id), 1)
    history[id] = { outputs: status_str === 'success' ? { 2: { images: files } } : {}, status: { status_str, completed: status_str === 'success', messages } }
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), chunks = []
    for await (const c of req) chunks.push(c)
    const raw = Buffer.concat(chunks), json = () => JSON.parse(raw)
    const send = (body, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
    seen.push(`${req.method} ${url.pathname}`)
    if (url.pathname === '/system_stats') return send({ system: { comfyui_version: '0.50.0' }, devices: [{ name: 'fake card', vram_total: 8 * 2 ** 30, vram_free: 6 * 2 ** 30 }] })
    if (url.pathname === '/queue' && req.method === 'GET') return send({ queue_running: queue.slice(0, 1), queue_pending: queue.slice(1) })
    if (url.pathname === '/queue') { for (const id of json().delete) queue.splice(queue.findIndex(q => q[1] === id), 1); res.end(); return }
    if (url.pathname === '/interrupt') { end(json().prompt_id, [['execution_interrupted', {}]], 'error'); res.end(); return }
    if (url.pathname === '/models') return send(['checkpoints', 'vae', 'configs'])
    if (url.pathname === '/models/checkpoints') return send(['flux.safetensors', 'sdxl.safetensors'])
    if (url.pathname === '/models/vae') return send(['ae.safetensors'])
    const nodes = { SaveImage: { input: { required: { images: ['IMAGE'], filename_prefix: ['STRING', { default: 'ComfyUI', tooltip: 'long text' }] } }, output: [], display_name: 'Save Image', category: 'image', output_node: true } }
    if (url.pathname === '/object_info') return send(nodes)
    if (url.pathname.startsWith('/object_info/')) { const n = url.pathname.split('/').pop(); return send(nodes[n] ? { [n]: nodes[n] } : {}) }
    if (url.pathname === '/upload/image') { uploads.push(raw); return send({ name: 'photo (1).png', subfolder: '', type: 'input' }) }
    if (url.pathname === '/prompt') {
      const { prompt } = json(), missing = Object.entries(prompt).find(([, n]) => n.class_type === 'Missing')
      if (missing) return send({ error: { message: 'Prompt outputs failed validation', details: '' }, node_errors: { [missing[0]]: { class_type: 'Missing', errors: [{ message: 'Value not in list', details: "ckpt_name: 'x' not in []" }] } } }, 400)
      const id = `job-${++count}`
      queue.push([count, id])
      if (auto) end(id)
      return send({ prompt_id: id, number: count, node_errors: {} })
    }
    if (url.pathname.startsWith('/history/')) { const id = url.pathname.split('/').pop(); return send(history[id] ? { [id]: history[id] } : {}) }
    if (url.pathname === '/view') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(PNG) }
    send({}, 404)
  })
  server.on('upgrade', (req, socket) => {
    const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`)
    sockets.add(socket); socket.on('error', () => {}).on('close', () => sockets.delete(socket)).on('data', () => socket.end())
  })
  await new Promise(ok => server.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${server.address().port}`, queue, uploads, seen, tell, end, close: () => { for (const s of sockets) s.destroy(); server.closeAllConnections(); return new Promise(ok => server.close(ok)) } }
}
