import { CannotRead, read, type Sheet } from './reading'

export type Answer = { sheets: Sheet[] } | { why: string }
const answer = (message: Answer) => (self as unknown as Worker).postMessage(message)
self.onmessage = async (event: MessageEvent<File>) => {
  try { answer({ sheets: await read(event.data.name, new Uint8Array(await event.data.arrayBuffer())) }) }
  catch (error) { answer({ why: error instanceof CannotRead ? error.message : 'This file is damaged and can’t be read. Open it in Excel, save a new copy and try that.' }) }
}
