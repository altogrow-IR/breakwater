// Read only the comparable counters. Frame timing on the cloud's software
// device depends on scheduler load and should never be used as a GPU result.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const names=['霧島港','白峰レーダー基地','星川駅前','汐見海峡']
const levels=['軽量','標準','高画質','最高画質']
const sizes=[[440,247],[736,414],[960,540],[1088,612]]
const format=n=>n.toLocaleString('en-US')
const getData=path=>JSON.parse(readFileSync(path,'utf8'))
function counter(data,level,map){
 const test=data.find(e=>e.map===map&&e.quality===level)
 assert.ok(test,'Missing '+level+'/'+map)
 assert.deepEqual(test.size,sizes[level])
 assert.ok(test.renderer)
 const frames=test.frames.spawn
 assert.equal(frames.length,4)
 const final=frames.at(-1)
 for(const key of ['calls','tri'])assert(final[key]>0)
 return final
}

function compare(base,release){
 const calls=[],triangles=[]
 for(let map=0;map<names.length;map++){
  const row=[names[map]],faces=[names[map]]
  for(let i=0;i<levels.length;i++){
   const rc=counter(release,i,map)
   const previous=i<3?counter(base,i,map):null
   if(previous){
    const delta=Math.round((rc.calls/previous.calls-1)*100)
    row.push(previous.calls+' → '+rc.calls+'（'+(delta>0?'+':'')+delta+'%）')
    faces.push(format(previous.tri)+' → '+format(rc.tri))
   }else{
    row.push(String(rc.calls))
    faces.push(format(rc.tri))
   }
  }
  calls.push('| '+row.join(' | ')+' |')
  triangles.push('| '+faces.join(' | ')+' |')
 }
 const header=['| 戦場 | '+levels.map((level,i)=>level+' '+sizes[i].join('×')).join(' | ')+' |',
  '| --- | ---: | ---: | ---: | ---: |']
 return ['#### 1フレームの描画回数（1.0 → 2.0）','',...header,...calls,'',
  '#### 1フレームに処理した三角形数（1.0 → 2.0）','',...header,...triangles,'',
  '最高画質の列は2.0のみを計測しています。サイズは3Dの内部解像度です。'].join('\n')
}

const [oldFile,newFile]=process.argv.slice(2)
if(!newFile)throw Error('Supply the old and new metrics.json paths')
console.log(compare(getData(oldFile),getData(newFile)))
