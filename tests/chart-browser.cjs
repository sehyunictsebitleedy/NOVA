const {chromium,expect}=require('@playwright/test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.NOVA_TEST_URL||'http://127.0.0.1:4000',artifacts=path.resolve('test-artifacts/chart');fs.mkdirSync(artifacts,{recursive:true});
const types=[['라인','line'],['스플라인','spline'],['스텝','step'],['영역','area'],['범위 영역','area-range'],['누적 영역','stack-area'],['누적 영역 100%','stack-area-100'],['막대','bar'],['범위 막대','bar-range'],['누적 막대','stack-bar'],['누적 막대 100%','stack-bar-100'],['도넛','donut'],['파이','pie'],['상태 도넛','status-donut'],['게이지','gauge'],['산점도','scatter'],['버블','bubble'],['트레이딩 라인','equity']];
(async()=>{const browser=await chromium.launch(process.env.NOVA_BROWSER_CHANNEL?{channel:process.env.NOVA_BROWSER_CHANNEL}:{});try{
 const page=await browser.newPage({viewport:{width:1500,height:1100},acceptDownloads:true}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(/Hydration|\[ECharts\]/.test(message.text()))errors.push(message.text())});
 const svg=()=>page.locator('.cp-card .nova-chart-canvas svg'),toggle=label=>page.locator('.cp-toggles button').filter({hasText:new RegExp(`^${label}$`)});
 await page.goto(base+'/chart');await page.waitForLoadState('networkidle');
 await expect(page.locator('#chart-main h1')).toHaveText('데이터를 읽는 차트',{timeout:120000});await expect(svg()).toBeVisible();
 for(const [title,type] of types){await page.locator('#chart-sidebar nav').getByRole('button',{name:title,exact:true}).click();await expect(page).toHaveURL(new RegExp(`type=${type}$`));await expect(page.locator('.cp-feature h2')).toHaveText(`${title} 차트`);await expect(svg().locator('path').first()).toBeAttached();await expect(page.locator('.nova-chart-error')).toHaveCount(0)}
 console.log('PASS: 18 chart types render from the sidebar with shareable ?type= URLs');
 await page.goto(base+'/chart?type=line');await expect(svg()).toBeVisible();
 await expect(svg()).not.toContainText('월 목표');await toggle('기준선').click();await expect(toggle('기준선')).toHaveAttribute('aria-pressed','true');await expect(svg()).toContainText('월 목표 260만');
 await toggle('가로형').click();await expect(toggle('가로형')).toHaveAttribute('aria-pressed','true');await expect(svg()).toContainText('월 목표 260만');await expect(page.locator('.cp-contract')).toContainText('켜진 옵션 9');
 await page.getByRole('button',{name:'기본값으로',exact:true}).click();await expect(toggle('기준선')).toHaveAttribute('aria-pressed','false');await expect(toggle('가로형')).toHaveAttribute('aria-pressed','false');await expect(page.locator('.cp-contract')).toContainText('켜진 옵션 7');
 await page.getByRole('radio',{name:/NOVA/}).click();await expect(page.getByRole('radio',{name:/NOVA/})).toHaveAttribute('aria-checked','true');
 await page.getByRole('button',{name:'데이터 표',exact:true}).click();await expect(page.locator('.cp-table tbody tr')).toHaveCount(12);
 for(const ext of ['png','svg']){const pending=page.waitForEvent('download');await page.getByRole('button',{name:`${ext.toUpperCase()} 저장`,exact:true}).click();const download=await pending;assert.equal(download.suggestedFilename(),`nova-chart-line.${ext}`);const file=path.join(artifacts,`line.${ext}`);await download.saveAs(file);assert.ok(fs.statSync(file).size>2000);if(ext==='svg'){const parseError=await page.evaluate(text=>new DOMParser().parseFromString(text,'image/svg+xml').querySelector('parsererror')?.textContent??'',fs.readFileSync(file,'utf8'));assert.equal(parseError,'','Exported SVG must be valid XML')}}
 console.log('PASS: reference line toggle, rotate, reset, palette, data table, PNG/SVG export');
 await page.goto(base+'/chart?type=bar');await expect(svg()).toBeVisible();const canvasBox=page.locator('.cp-card .nova-chart-canvas');
 await page.locator('.cp-workbench select').selectOption('canvas');await expect(canvasBox.locator('canvas')).toBeAttached();await expect(svg()).toHaveCount(0);await expect(page.getByRole('button',{name:'SVG 저장',exact:true})).toBeDisabled();
 const bbox=await canvasBox.boundingBox();await expect.poll(async()=>{for(const fx of [0.12,0.2,0.28,0.36,0.44,0.52,0.6,0.68,0.76,0.84]){await page.mouse.click(bbox.x+bbox.width*fx,bbox.y+bbox.height*0.82);if(/^선택:/.test(await page.locator('.cp-message').innerText()))return true}return false},{timeout:10000}).toBe(true);
 await page.getByRole('tab',{name:'사용 코드',exact:true}).click();await expect(page.locator('.cp-doc:visible pre').first()).toContainText('renderer="canvas"');await page.getByRole('tab',{name:'미리보기',exact:true}).click();
 await page.locator('.cp-workbench select').selectOption('svg');await expect(svg()).toBeVisible();await expect(page.getByRole('button',{name:'SVG 저장',exact:true})).toBeEnabled();
 await page.goto(base+'/chart?type=status-donut');await expect(svg()).toContainText('실패 · 위험');await expect(page.locator('.cp-segments')).toHaveCount(0);
 console.log('PASS: SVG/Canvas renderer switch keeps @select, canvas disables SVG export, status donut labels');
 await page.goto(base+'/chart?type=equity');await expect(svg()).toContainText('원금');await expect(page.locator('#chart-sidebar nav section').filter({hasText:'NOVA 차별화'})).toContainText('트레이딩 라인');
 const box=await page.locator('.cp-card .nova-chart-canvas').boundingBox();await expect.poll(async()=>{await page.mouse.move(box.x+box.width*0.7,box.y+box.height*0.45);await page.mouse.move(box.x+box.width*0.72,box.y+box.height*0.5);return await page.locator('body > div').filter({hasText:/(이익|손실) [+-]/}).count()},{timeout:10000}).toBeGreaterThan(0);
 await toggle('기준선').click();await expect(svg()).not.toContainText('원금');
 await page.getByRole('tab',{name:'사용 코드',exact:true}).click();await expect(page.locator('.cp-doc:visible pre').first()).toContainText('"type": "equity"');await expect(page.locator('.cp-engine:visible')).toContainText('colorStops');
 await page.getByRole('tab',{name:'API · 구현 범위',exact:true}).click();await expect(page.locator('.cp-doc:visible')).toContainText('registerChartType');await expect(page.locator('.cp-doc:visible')).toContainText('config.extend');await page.getByRole('tab',{name:'미리보기',exact:true}).click();
 console.log('PASS: trading line baseline, P&L tooltip, code/API tabs with registry and extend');
 await page.getByLabel('차트 검색',{exact:true}).fill('없는차트');await expect(page.locator('#chart-sidebar')).toContainText('검색 결과가 없습니다.');await page.getByLabel('차트 검색',{exact:true}).fill('누적');await expect(page.locator('#chart-sidebar nav button')).toHaveCount(4);await page.getByLabel('차트 검색',{exact:true}).fill('');
 for(const width of [360,390,768,1024,1280,1500]){await page.setViewportSize({width,height:1000});await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),{message:'viewport overflow '+width}).toBe(true)}
 await page.screenshot({path:path.join(artifacts,'desktop.png'),fullPage:true,animations:'disabled'});await page.getByRole('button',{name:'라이트 모드로 변경',exact:true}).click();await expect(svg()).toBeVisible();await page.screenshot({path:path.join(artifacts,'light.png'),fullPage:true,animations:'disabled'});await page.getByRole('button',{name:'다크 모드로 변경',exact:true}).click();
 await page.setViewportSize({width:390,height:850});await page.getByRole('button',{name:'차트 목록',exact:true}).click();await expect(page.locator('#chart-sidebar')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#chart-sidebar')).toBeHidden();await page.screenshot({path:path.join(artifacts,'mobile.png'),fullPage:true,animations:'disabled'});
 await page.goto(base+'/');await expect(page.locator('a[href="/chart"]').first()).toBeAttached();await page.goto(base+'/grid');await expect(page.locator('#grid-main h1')).toContainText('데이터 업무');assert.deepEqual(errors,[]);
 console.log('PASS: search, six responsive widths, light/dark, mobile navigation, home/Grid links; no runtime or hydration errors');
}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1});
