// Exercise the app with a small in-memory DOM and storage double.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('index.html', import.meta.url), 'utf8')
  .split('<script type="module">')[1].split('</script>')[0];
const data = new Map();
function boot() {
  const nodes = new Map();
  const element = () => ({
    children: [], value: '',
    get childElementCount() { return this.children.length; },
    append(...items) { this.children.push(...items); },
    replaceChildren() { this.children = []; },
    setAttribute() {}, add() {}, showModal() {}, close() {}
  });
  function get(selector) {
    if (!nodes.has(selector)) nodes.set(selector, element());
    return nodes.get(selector);
  }
  get('form').elements = { company: {}, role: {}, date: {}, stage: element() };
  runInNewContext(source, {
    document: { querySelector: get, createElement: element },
    localStorage: { getItem: key => data.get(key), setItem: (key, v) => data.set(key,v) },
    Option: class {}, confirm: () => true,
    FormData: function(form) {
      return Object.entries(form.elements).map(([key, field]) => [key, field.value]);
    }
  });
  return get;
}
let get = boot();
const submit = () => get('form').onsubmit({ preventDefault() {} });
assert.equal(get('#jobs').childElementCount, 4);
get('#clear').onclick();
get('#add').onclick();
get('form').elements.company.value = 'Test Co';
get('form').elements.role.value = 'Developer';
submit();
get = boot();
assert.equal(get('#note').textContent, '1 of 1 shown');
get('#jobs').children[0].children.at(-1).onclick();
get('form').elements.stage.value = 'Interview';
submit();
get('#filter').value = 'Applied';
get('#filter').onchange();
assert.equal(get('#note').textContent, '0 of 1 shown');
get('#filter').value = 'Interview';
get('#search').value = 'unmatched';
get('#search').oninput();
assert.equal(get('#note').textContent, '0 of 1 shown');
get('#search').value = 'TEST CO';
get('#search').oninput();
assert.equal(get('#note').textContent, '1 of 1 shown');
get('#jobs').children[0].children.at(-1).onclick();
get('#remove').onclick();
assert.equal(boot()('#note').textContent, '0 of 0 shown');
data.set('shortlist.v1', 'broken');
assert.equal(boot()('#add').disabled, true);
console.log('All 7 logic checks passed');
