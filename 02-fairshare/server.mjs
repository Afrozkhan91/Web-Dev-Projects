import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';

const template = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const sample = {bill:'1240.00', tip:'10', people:'3'};
const currency = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'});
const money = paise => currency.format(paise / 100);

export function split({bill, tip, people}) {
  if (typeof bill !== 'string' || !/^\d{1,7}(\.\d{1,2})?$/.test(bill))
    throw Error('Enter a positive bill up to ₹99,99,999.99 with at most two decimal places.');
  if (typeof tip !== 'string' || !/^(100|[0-9]{1,2})$/.test(tip))
    throw Error('Enter a whole tip percentage from 0 to 100.');
  if (typeof people !== 'string' || !/^([1-9]|[1-9][0-9]|100)$/.test(people))
    throw Error('Enter a group size from 1 to 100.');
  const [whole, fraction=''] = bill.split('.');
  const base = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
  if (!base) throw Error('The bill must be greater than zero.');
  const extra = Math.floor((base*Number(tip)+50)/100);
  const total = base + extra;
  const count = Number(people);
  const each = Math.floor(total/count);
  const remainder = total % count;
  const shares = Array.from({length:count}, (_,i) => each + Number(i < remainder));
  return {base, extra, total, shares};
}

function receipt({base,extra,total,shares}) {
  const groups = new Map();
  for (const value of shares) groups.set(value, (groups.get(value) || 0)+1);
  const rows = Array.from(groups, ([amount,n]) =>
    '<li><span>'+n+(n===1?' person':' people')+'</span><b>'+money(amount)+(n>1?' each':'')+'</b></li>');
  return '<h2>Payment plan</h2><ul>'+rows.join('')+'</ul>'+
    (groups.size>1?'<p>The first group pays one paisa more per person to cover the remainder.</p>':'')+
    '<dl><dt>Bill</dt><dd>'+money(base)+'</dd><dt>Tip</dt><dd>'+money(extra)+'</dd>'+
    '<dt>Total</dt><dd>'+money(total)+'</dd></dl>';
}
const safe = value => String(value).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
function page(values, result) {
  return template.replace(/@@(bill|tip|people|result)@@/g, (_,key) =>
    key==='result' ? result : safe(values[key] ?? ''));
}
export function app(req,res) {
  const send = (status, data, type='text/plain') => {
    res.writeHead(status, {'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(data);
  };
  const api = req.url === '/api/split';
  if (!api && req.url !== '/') return send(404,'Not found');
  if (!api && req.method==='GET') return send(200,page(sample,receipt(split(sample))),'text/html');
  if (req.method!=='POST') return send(405,'Method not allowed');
  const expected = api ? 'application/json' : 'application/x-www-form-urlencoded';
  if (req.headers['content-type']?.split(';')[0] !== expected) return send(415,'Unsupported format');
  let body = '';
  req.setEncoding('utf8');
  req.on('data', chunk => { if (body.length <= 2048) body += chunk; });
  req.on('end', () => {
    if (body.length>2048) return send(413,'Request too large');
    let fields;
    try {
      fields = api ? JSON.parse(body) : Object.fromEntries(new URLSearchParams(body));
    } catch { return send(400,JSON.stringify({error:'Invalid JSON'}),'application/json'); }
    try {
      const result = split(fields ?? {});
      if (api) return send(200,JSON.stringify(result),'application/json');
      send(200,page(fields,receipt(result)),'text/html');
    } catch (err) {
      if (api) return send(422,JSON.stringify({error:err.message}),'application/json');
      send(422,page(fields,'<h2 role="alert">Check the inputs</h2><p>'+safe(err.message)+'</p>'),'text/html');
    }
  });
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  createServer(app).listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'));
}
