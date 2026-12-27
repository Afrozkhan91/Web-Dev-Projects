import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {split,app} from './server.mjs';

const data = {bill:'100',tip:'0',people:'3'};
test('remainder is distributed without creating money',()=>{
  assert.deepEqual(split(data).shares,[3334,3333,3333]);
});
test('rounds half a paisa up once',()=>{
  assert.deepEqual(split({...data,bill:'0.05',tip:'10'}),{base:5,extra:1,total:6,shares:[2,2,2]});
});
test('all group sizes preserve totals and differ by at most one paisa',()=>{
  for (let n=1;n<=100;n++) {
    for (const bill of ['0.01','2.5','1240','9999999.99']) {
      const {shares,total}=split({bill,tip:'100',people:String(n)});
      assert.equal(shares.length,n);
      assert.equal(shares.reduce((a,b)=>a+b,0),total);
      assert.ok(Math.max(...shares)-Math.min(...shares)<=1);
    }
  }
});
test('rejects malformed numbers and out-of-range values',()=>{
  for (const override of [{bill:'0'},{bill:'-2'},{bill:'1.005'},{bill:'1e3'},{tip:'101'},
    {people:'0'},{people:'1.5'},{people:'101'},{people:3}]) {
    assert.throws(()=>split({...data,...override}));
  }
});
test('local HTTP round trips',async t=>{
  const server = createServer(app);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const post=(body)=>fetch(url+'/api/split',{method:'POST',headers:{'Content-Type':'application/json'},body});
  await t.test('sample page renders',async()=>{
    const html=await (await fetch(url)).text();
    assert.match(html,/₹1,364.00/);
    assert.ok(!html.includes('@@'));
  });
  await t.test('form returns correct payment groups',async()=>{
    const html=await (await fetch(url,{method:'POST',body:new URLSearchParams(data)})).text();
    assert.match(html,/₹33.34/);
    assert.match(html,/₹33.33 each/);
  });
  await t.test('invalid form values are escaped',async()=>{
    const response=await fetch(url,{method:'POST',body:new URLSearchParams({...data,bill:'"><script>'})});
    assert.equal(response.status,422);
    assert.ok(!(await response.text()).includes('<script>'));
  });
  await t.test('JSON returns integer paise',async()=>{
    assert.deepEqual(await (await post(JSON.stringify(data))).json(),split(data));
  });
  await t.test('bad requests and size limit',async()=>{
    assert.equal((await post('{')).status,400);
    assert.equal((await post('null')).status,422);
    assert.equal((await post('x'.repeat(2100))).status,413);
    assert.equal((await fetch(url+'/api/split')).status,405);
    assert.equal((await fetch(url+'/missing')).status,404);
    assert.equal((await fetch(url,{method:'POST',body:'oops'})).status,415);
  });
});
