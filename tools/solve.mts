import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validate } from '../packages/schema/index.ts'
import { solve } from '../packages/adventure-core/solver.ts'

const base=process.argv[2] ?? 'content/chapters/zap-test'
const raw:unknown=JSON.parse(readFileSync(join(base,'chapter.json'),'utf8'))
const chapter=validate(raw,p=>existsSync(join(base,p)))
const result=solve(chapter)
console.log(JSON.stringify(result,null,2))
if (!result.complete || !result.solution || result.deadEnds>0) process.exitCode=1
