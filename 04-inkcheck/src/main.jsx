import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {normalize, contrast, grades, suggest} from './color.mjs';
import './style.css';

const samples = [
  ['Orchard','#263D30','#E3EDAA'], ['Sunset','#B15444','#FFB596'],
  ['Midnight','#BCCBFF','#192149'], ['Clay','#7C3025','#F7E6D3']
];

function ColorField({label,raw,change,id}) {
  const hex = normalize(raw);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="pair">
      <input type="color" value={hex ?? '#000000'} aria-label={label+' picker'}
        onChange={event=>change(event.target.value.toUpperCase())}/>
      <input id={id} value={raw} spellCheck="false" autoComplete="off"
        aria-invalid={!hex} aria-describedby={!hex ? id+'-error' : undefined}
        onChange={event=>change(event.target.value)}/>
    </div>
    {!hex && <small id={id+'-error'} role="alert">Enter 3 or 6 hex digits, like #3B6.</small>}
  </div>;
}

function Poster({ink,paper}) {
  return <section className="poster" aria-label="Sample poster" style={{color:ink,background:paper}}>
    <div className="row caps"><span>Field Notes</span><span>Issue 04</span></div>
    <svg viewBox="0 0 240 240" aria-hidden="true" fill="currentColor">
      {Array.from({length:12},(_,i)=><ellipse key={i} cx="120" cy="64" rx="23" ry="54"
        transform={'rotate('+i*30+' 120 120)'}/>)}
      <circle cx="120" cy="120" r="33" fill={paper}/>
      <circle cx="120" cy="120" r="24"/>
    </svg>
    <h2>In bloom</h2><p>A pocket guide to the wildflowers of Willow Valley.</p>
  </section>;
}

function App() {
  const [[fg,bg],setPair] = useState(samples[0].slice(1));
  const ink = normalize(fg), paper = normalize(bg);
  const valid = ink && paper;
  const ratio = valid ? contrast(ink,paper) : null;
  const fix = valid && ratio < 4.5 ? suggest(ink,paper) : null;
  return <main>
    <header className="row"><strong>◐ Inkcheck</strong><a href="https://www.w3.org/TR/WCAG22/#contrast-minimum">WCAG 2.2 guide ↗</a></header>
    <h1>Color contrast studio</h1>
    <p>Check a color pair, preview it in type and take the CSS with you.</p>
    <div className="studio">
      <section className="panel" aria-label="Contrast controls">
        <div className="controls">
          <ColorField id="ink" label="Text" raw={fg} change={v=>setPair([v,bg])}/>
          <button className="swap" aria-label="Swap colors" onClick={()=>setPair([bg,fg])}>⇄</button>
          <ColorField id="paper" label="Background" raw={bg} change={v=>setPair([fg,v])}/>
        </div>
        <div className="summary" role="status">
          {valid ? <><b>{(Math.floor(ratio*100)/100).toFixed(2)}:1</b>
          <span>{ratio>=4.5?'AA pass':'AA fail'} · Regular text</span></> : 'Correct both colors to check contrast.'}
        </div>
        {valid && <>
          <ul>{grades(ratio).map(({label,level,target,pass})=>
            <li key={label+level}><span>{label} · {level}</span><span>{target}:1</span>
            <strong className={pass?'pass':'fail'}>{pass?'✓ Pass':'× Fail'}</strong></li>)}</ul>
          <p className="hint">Large text starts at 18 pt, or 14 pt for bold type.</p>
          {fix && <button className="fix" onClick={()=>setPair([fix,bg])}>Use {fix} for AA regular text</button>}
        </>}
      </section>
      {valid ? <Poster ink={ink} paper={paper}/> : <div className="panel">Preview paused until both colors are valid.</div>}
    </div>
    <section className="bottom"><div><h2>Try a palette</h2>
      <div className="presets">{samples.map(([name,a,b])=>
        <button key={name} aria-pressed={a===ink && b===paper} onClick={()=>setPair([a,b])}>
          <i aria-hidden="true" style={{background:'linear-gradient(90deg,'+a+' 50%,'+b+' 50%)'}}/>{name}
        </button>)}</div></div>
      {valid && <label>CSS declarations
        <textarea readOnly rows="2" onFocus={e=>e.target.select()}
          value={'color: '+ink+';\nbackground-color: '+paper+';'}/>
      </label>}
    </section>
    <footer>Opaque sRGB colors only. Results use full precision. The displayed ratio is truncated to two decimals.</footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
