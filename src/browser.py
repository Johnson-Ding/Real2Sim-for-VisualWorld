from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import subprocess as sp,os,json,tempfile,sys,sqlite3,base64,time
mobile='mobile' in sys.argv
file='file' in sys.argv
record='record' in sys.argv
refund='refund' in sys.argv
ident=('mobile' if mobile else 'desktop')+('-file' if file else '')
size=(390,844) if mobile else (1366,840)
with tempfile.TemporaryDirectory(dir='logs') as wd, sync_playwright() as p:
 proc=None
 if file:url=Path('十七号·选择视角.html').resolve().as_uri()
 else:
  proc=sp.Popen(['python3','-B','skills/world-screen/scripts/server.py'],stdout=sp.PIPE,env=dict(os.environ,WORLD_STATE=wd,TEST_FAIL_FIRST='lin' if refund else ''))
  url=proc.stdout.readline().decode().split()[0]
 try:
  browser=p.chromium.launch(channel='chrome',headless=True)
  ctx=browser.new_context(viewport=dict(zip(['width','height'],size)),is_mobile=mobile,has_touch=mobile)
  page=ctx.new_page();errors=[];requests=[]
  page.on('pageerror',lambda x:errors.append(str(x)))
  page.on('request',lambda req:requests.append(req.url[:65]) if req.url.startswith('http') else None)
  page.set_default_timeout(7000)
  def snap(n):page.screenshot(path=f'review/{ident}-{n}.jpg',quality=93,full_page=True)
  def click(sel):page.locator(sel).first.click()
  def wait(t=300):page.wait_for_timeout(t)
  def money(amount):
   a=page.evaluate('localState().balance') if file else page.request.get(url+'/api/state').json()['balance']
   assert a==amount,(a,amount)
  def play():
   page.wait_for_function('film.currentTime>.15 && !film.paused')
   assert page.evaluate('film.videoWidth===576 && film.duration===30')
  if record:
   frames=Path('logs/screen');frames.mkdir(exist_ok=True)
   for f in frames.glob('*.jpg'):f.unlink()
   cdp=ctx.new_cdp_session(page)
   def image(ev):
    t=ev['metadata']['timestamp'];(frames/(str(t)+'.jpg')).write_bytes(base64.b64decode(ev['data']))
    cdp.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']})
   cdp.on('Page.screencastFrame',image)
   page.add_init_script("""window.marks=[];for(let type of ['playing','pause','ended']) document.addEventListener(type,e=>{if(e.target.id)marks.push([Date.now()/1000,e.target.id,type,e.target.currentTime])},true)""")
  page.goto(url);wait(400);snap('cover')
  if record:cdp.send('Page.startScreencast',{'format':'jpeg','quality':91,'everyNthFrame':1})
  if not file:
   for route in ['media/lin.mp4','media/qiao.mp4','media/xu.mp4','guide/lin.mp4','pack.json','media/wan_lin.mp4','play/'+'1'*32+'.mp4']:
    assert page.request.get(url+'/'+route).status==404
   assert 'thought' not in page.request.get(url+'/api/state').text()
  assert not page.locator('.spot,.row').count()
  wait(1150 if record else 100);click('#start')
  page.wait_for_function('intro.currentTime>4.5');snap('cloud')
  if mobile:
   click('#pause');wait();assert page.evaluate('intro.paused');click('#pause')
  page.wait_for_function('intro.currentTime>9.2');snap('gather')
  page.wait_for_function('intro.currentTime>14.62')
  print('before end',page.evaluate('[intro.currentTime,intro.ended,document.querySelectorAll(".spot,.row").length]'),flush=True)
  assert not page.locator('.spot,.row').count();snap('landing')
  page.locator('.spot').first.wait_for();wait(750)
  assert page.evaluate('intro.ended && intro.duration===15')
  snap('choice');money(2700)
  print('choice',page.evaluate('[innerWidth,innerHeight,document.body.scrollWidth,document.body.scrollHeight]'),flush=True)
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  assert page.locator('.spot').count()==3
  if mobile:assert page.locator('.row:visible').count()==3
  else:assert page.locator('.row:visible').count()==0
  if record:wait(1600)
  click('.spot[data-id=xu]');wait(1200 if record else 200);snap('cancel')
  assert 'US$9' in page.locator('#bill').inner_text()
  click('#cancel');money(2700);wait(650 if record else 200)
  for i,k in enumerate(['lin','xu','qiao']):
   b=('.row' if mobile else '.spot')+'[data-id='+k+']'
   click(b);wait(1200 if record else 150);snap('bill-'+k)
   assert 'US$9' in page.locator('#pay').inner_text()
   money(2700-i*900)
   if refund and i==0:
    click('#pay');expect(page.locator('#status')).to_contain_text('已退回');money(2700);snap('refund')
   page.locator('#pay').evaluate('el=>{el.click();el.click()}')
   play();money(1800-i*900);wait(1550 if record else 700);snap(k)
   if record:wait(1750)
   click('#back');wait(1000 if record else 180)
   assert page.locator('.spot').filter(has_text='免费回看').count()==i+1
   if record and i==0:
    click(b);wait(1000);click('#pay');play();wait(1700);click('#back');wait(900);money(1800)
  snap('owned')
  if record:
   wait(1050);cdp.send('Page.stopScreencast')
   Path('logs/marks.json').write_text(json.dumps(dict(events=page.evaluate('marks'),end=time.time())))
  page.reload();page.locator('.spot').first.wait_for();wait(650);snap('reload')
  for k in ['lin','xu','qiao']:
   click('.spot[data-id='+k+']');expect(page.locator('#pay')).to_contain_text('免费回看')
   click('#pay');play();money(0);click('#back')
  click('#again');page.wait_for_function('intro.currentTime>.1')
  assert page.locator('.spot,.row').count()==0
  assert not errors,errors
  if file:assert not requests,requests
  else:
   assert all(r.startswith(url+'/') for r in requests)
   with sqlite3.connect(wd+'/orders.sqlite') as c:
    changes=c.execute('select change from ledger order by t').fetchall()
    assert changes==([(-900,),(900,)] if refund else [])+[(-900,)]*3
    print('ledger',changes)
  print(ident,'PASS', 'cancel, double clicks, three purchases, refresh, three replays, hide on re-entry, no external HTTP',flush=True)
  browser.close()
 finally:
  if proc:proc.terminate();proc.wait()
