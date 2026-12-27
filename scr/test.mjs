// Chạy bằng "node test.mjs". Chỉ dùng cơ sở dữ liệu tạm.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {database} from './server.mjs';
import {notebookAPI} from './api.mjs';
const root = existsSync('web/index.html')?'web/':'';
const code = names => names.map(name=>readFileSync(root+'js/'+name+'.js','utf8')).join('\n');
const {emptyBook,validBook,careersData,quizQuestions,resultFor,taskKeys}=runInNewContext(
  code(['data','schema','quiz'])+'\n;({emptyBook,validBook,careersData,quizQuestions,resultFor,taskKeys})');
assert.equal(careersData.length,11);
assert.equal(new Set(careersData.map(c=>c.category)).size,4);
assert.equal(quizQuestions.length,6);
const test = JSON.parse(JSON.stringify(emptyBook()));
test.target='pr_specialist';
test.favorites=['pr_specialist','social_work_ngo'];
test.notes.pr_specialist='Đọc sách về truyền thông & công tác xã hội';
test.updated = new Date().toISOString();
test.draft={index:2,answers:['thau_hieu','giao_tiep']};
test.history=[{at:test.updated,answers:Array.from(quizQuestions,q=>q.options[2].trait)}];
for (const c of careersData) {
  assert.equal(taskKeys(c).length,16);
  test.tasks[c.id]=Array.from(taskKeys(c));
}
assert(validBook(test));
assert(!validBook({...test,history:[{at:test.updated,answers:[]}]}));
assert(!validBook({...test,notes:{pr_specialist:'a'.repeat(2001)}}));
assert(!validBook({...test,tasks:{pr_specialist:['p0_t0','p0_t0']}}));
assert(!validBook({...test,draft:{index:4,answers:[]}}));
for(let i=0;i<4096;i++) {
  const answers = quizQuestions.map((q,j)=>q.options[(i>>(2*j))%4].trait);
  const {jobs,traits}=resultFor(answers);
  assert.equal(traits.reduce((s,t)=>s+t.count,0),6);
  assert(jobs.every((x,j)=>x.points>=0 && x.points<=18 && (j===0||jobs[j-1].points>=x.points)));
}
console.log('Đạt kiểm tra 11 nghề, 176 nhiệm vụ, 4.096 cách trả lời và định dạng dữ liệu.');
const folder=mkdtempSync(join(tmpdir(),'xhnv-'));
const file=join(folder,'test.sqlite');
let db=database(file);
try {
  const call=(owner,input)=>notebookAPI(new Request('http://localhost/api/notebook',input?
    {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{}),db,owner,validBook);
  const data={scope:'demo1',revision:0,book:test};
  assert.equal((await call('')).status,401);
  assert.equal((await call('demo1',data)).status,200);
  assert.equal((await call('demo1',data)).status,409);
  assert.equal((await call('demo2',data)).status,403);
  assert.equal((await (await call('demo2')).json()).book,null);
  assert.equal((await call('demo1',{...data,revision:1,book:{...test,target:'abc'}})).status,400);
  db.close(); db=database(file);
  assert.deepEqual((await (await call('demo1')).json()).book,test);
  data.revision=1;
  data.book.tasks.pr_specialist=[];
  assert.equal((await call('demo1',data)).status,200);
  assert.equal((await call('demo1',data)).status,409);
  const updated=await (await call('demo1')).json();
  assert.equal(updated.revision,2);
  assert.deepEqual(updated.book,test);
  console.log('Đạt kiểm tra lưu, mở lại SQLite, cập nhật, tách chủ sở hữu và chống ghi đè.');
  if(existsSync('dist/server/index.js')){
    const worker=(await import('./dist/server/index.js')).default;
    const fetchSite=(path,init)=>worker.fetch(new Request('https://example.org'+path,init),{DB:db});
    const home=await (await fetchSite('/')).text();
    assert(home.includes('data-store="cloud"'));
    for (const match of home.matchAll(/(?:src|href)="((?:assets|css|js)\/[\w.-]+)"/g)){
      const res=await fetchSite('/'+match[1]);
      assert.equal(res.status,200);
      assert(Buffer.from(await res.arrayBuffer()).equals(readFileSync('web/'+match[1])));
    }
    assert.equal((await fetchSite('/api/notebook')).status,401);
    const headers={'oai-authenticated-user-id':'demo1','Content-Type':'application/json'};
    const res=await fetchSite('/api/notebook',{headers});
    assert.deepEqual((await res.json()).book,test);
    data.revision=2;
    const put=await fetchSite('/api/notebook',{headers,method:'PUT',body:JSON.stringify(data)});
    assert.equal(put.status,200);
    console.log('Đạt kiểm tra Worker, tệp tĩnh và API đọc ghi có xác thực trên DB thử.');
  }
} finally {
  db.close();rmSync(folder,{recursive:true,force:true});
}
