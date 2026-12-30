import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize, contrast, grades, suggest} from '../src/color.mjs';

test('normalizes short and mixed-case values',()=>{
  assert.equal(normalize('  #a2F '),'#AA22FF');
  assert.equal(normalize('ffee00'),'#FFEE00');
});
test('rejects alpha, malformed and incomplete colors',()=>{
  for (const value of ['','#xy1','1234','#ffffffff','red','##fff','12 3456']) {
    assert.equal(normalize(value),null);
    assert.throws(()=>contrast(value,'fff'),TypeError);
  }
});
test('identity, symmetry and extremes',()=>{
  assert.equal(contrast('abc','abc'),1);
  assert.equal(contrast('000','fff'),21);
  assert.equal(contrast('F09','987'),contrast('987','F09'));
});
test('red on white reference value',()=>{
  assert.ok(Math.abs(contrast('f00','fff')-3.99847677)<1e-7);
});
test('thresholds use unrounded values',()=>{
  for(const [ratio,expected] of [[2.9999,0],[3,1],[4.49999,1],[4.5,3],[7,4]]) {
    assert.equal(grades(ratio).filter(g=>g.pass).length,expected);
  }
});
test('similar grays straddle AA',()=>{
  assert.ok(contrast('777','fff')<4.5);
  assert.ok(contrast('767676','fff')>4.5);
});
test('suggestions leave passing colors intact',()=>{
  assert.equal(suggest('000','fff'),'#000000');
});
test('all 256 gray backgrounds get a passing text suggestion',()=>{
  for(let i=0;i<256;i++){
    const gray = i.toString(16).padStart(2,'0').repeat(3);
    assert.ok(contrast(suggest(gray,gray),gray)>=4.5);
  }
});
