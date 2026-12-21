import { existsSync, readFileSync } from 'node:fs'
import { validate } from '../packages/schema/index.ts'

const path = 'content/chapters/zap-test/'
export function reference() {
  const data:unknown = JSON.parse(readFileSync(path+'chapter.json','utf8'))
  return validate(data, file=>existsSync(path+file))
}
