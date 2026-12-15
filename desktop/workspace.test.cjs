const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {project}=require('./files.cjs')
function lab(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'synapse-case-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 return project(root)
}
test('nested create and compare before write',t=>{
 const p=lab(t);p.write('a/index.js','one',null)
 assert.throws(()=>p.write('a/index.js','two',null))
 assert.throws(()=>p.write('a/index.js','two','stale'))
 assert.equal(p.read('a/index.js'),'one')
 p.write('a/index.js','two','one')
 assert.equal(p.read('a/index.js'),'two')
})
test('no parent paths, absolute paths, git internals or filesystem aliases',t=>{
 const p=lab(t)
 for(const name of ['../file','./test','/tmp/test','sub/../../file','C:/data','x\\..\\f','.git/config','a/NUL.txt','x:stuff'])assert.throws(()=>p.resolve(name,true))
 p.write('x','source',null)
 fs.linkSync(path.join(p.root,'x'),path.join(p.root,'y'))
 assert.throws(()=>p.read('y'))
})
test('project search returns source lines without dependency trees',async t=>{
 const p=lab(t)
 p.write('lib/a.js','// one\nconst a = 42',null)
 p.write('node_modules/ignored.js','42',null)
 const results=await require('./search.cjs')(p,'42')
 assert.deepEqual(results,[{path:'lib/a.js',line:2,text:'const a = 42'}])
})
test('SQLite checkpoints and thread metadata are project scoped',{skip:Number(process.versions.node.split('.')[0])<22},()=>{
 const db=require('./store.cjs')(':memory:')
 db.set('a',[1]);assert.deepEqual(db.get('a'),[1]);assert.deepEqual(db.get('b',[]),[])
 db.remember('a','file','previous','current')
 const {id}=db.checkpoints('a')[0]
 assert.equal(db.snapshot('a',id).after,'previous')
 assert.equal(db.snapshot('b',id),undefined)
})