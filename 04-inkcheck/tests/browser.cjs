// Run against npm start in a separate terminal.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(4000);
    await page.goto('http://127.0.0.1:8000');
    await page.getByRole('heading',{name:'In bloom'}).waitFor();
    for(const width of [1280,900,768,390,320]){
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.CAPTURE && width===1280) await page.screenshot({path:process.env.CAPTURE});
      await page.getByText('Sunset',{exact:true}).click();
      await page.getByText(/AA fail/).waitFor();
      await page.getByRole('button',{name:/Use #/}).click();
      await page.getByText(/AA pass/).waitFor();
      const ink = page.locator('#ink');
      const paper = page.locator('#paper');
      const before = await ink.inputValue();
      await page.getByRole('button',{name:'Swap colors'}).click();
      assert.equal(await paper.inputValue(),before);
      await ink.fill('#XY');
      await page.getByRole('alert').waitFor();
      assert.equal(await page.locator('textarea').count(),0);
      await ink.fill('000');
      await paper.fill('#fff');
      await page.getByText('21.00:1',{exact:true}).waitFor();
      assert.equal(await page.locator('textarea').inputValue(),'color: #000000;\nbackground-color: #FFFFFF;');
      await page.getByText('Orchard',{exact:true}).click();
      console.log(width,'px OK');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
