from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json,sqlite3,os,time,re,shutil,uuid,sys,threading,webbrowser,mimetypes,subprocess as sp
from contextlib import contextmanager
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
import wan,hashlib
pack=json.load(open('pack.json'));roles={r['id']:r for r in pack['roles']}
mode='wan' if os.getenv('WAN_LOCAL')=='1' else 'local'
edition=pack['id']
if pack.get('currency')!='USD' or pack.get('unit')!='cent' or pack.get('testOnly') is not True or any(type(r['price'])!=int or r['price']!=900 for r in roles.values()):
 raise ValueError('Only USD 900 cents simulated orders are supported')
work=Path(os.getenv('WORLD_STATE','run'));work.mkdir(parents=True,exist_ok=True)
executor=ThreadPoolExecutor(max_workers=1)
def now():return round(time.time(),3)
@contextmanager
def db():
 c=sqlite3.connect(work/'orders.sqlite',timeout=10);c.row_factory=sqlite3.Row
 try:
  c.execute('BEGIN IMMEDIATE');yield c;c.commit()
 except: c.rollback();raise
 finally:c.close()
def settle(j,ok,broken=False):
 with db() as c:
  p=c.execute('SELECT * FROM jobs WHERE id=?',(j,)).fetchone()
  if not p or p['status']=='failed' or (p['status']=='ready' and not broken):return
  if not ok:
   c.execute('UPDATE wallet SET balance=balance+?',(p['price'],))
   c.execute('INSERT INTO ledger VALUES(?,?,?)',(j,p['price'],now()))
  c.execute('UPDATE jobs SET status=?, ended=? WHERE id=?',('ready' if ok else 'failed',now(),j))
def init():
 with db() as c:
  c.executescript('''CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, role TEXT, edition TEXT, price INTEGER CHECK(price=900), currency TEXT CHECK(currency='USD'), source TEXT, status TEXT, created REAL, ended REAL);
  CREATE TABLE IF NOT EXISTS keys(key TEXT PRIMARY KEY, job TEXT);
  CREATE TABLE IF NOT EXISTS wallet(balance INTEGER CHECK(balance>=0));
  CREATE TABLE IF NOT EXISTS ledger(job TEXT, change INTEGER, t REAL, UNIQUE(job,change));''')
  if not c.execute('SELECT * FROM wallet').fetchone():c.execute('INSERT INTO wallet VALUES(?)',(int(os.getenv('TEST_CENTS','2700')),))
  interrupted=list(c.execute("SELECT id FROM jobs WHERE status NOT IN ('ready','failed')"))
 for p in interrupted:settle(p[0],False)
def run(j,r):
 def progress(stage):
  with db() as c:c.execute("UPDATE jobs SET status=? WHERE id=? AND status NOT IN ('failed','ready')",(stage,j))
 dest=work/(j+'.tmp.mp4')
 try:
  progress('checking')
  if mode=='wan':wan.generate(roles[r],j,dest,progress)
  else:
   if os.getenv('TEST_FAIL_FIRST')==r and not (work/'failed_once').exists():
    (work/'failed_once').touch();raise ValueError('test failure')
   shutil.copyfile('site/media/'+r+'.mp4',dest)
   if hashlib.sha256(dest.read_bytes()).hexdigest()!=roles[r]['sha256']:raise ValueError('damaged preview')
  progress('verifying')
  if shutil.which('ffmpeg'):
   sp.run(['ffmpeg','-v','error','-xerror','-i',str(dest),'-map','0:v','-map','0:a','-f','null','-'],check=True,timeout=50)
  if shutil.which('ffprobe'):
   frames=int(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',str(dest)],timeout=20))
   if frames!=pack['frames']:raise ValueError('duration')
  if dest.stat().st_size<10000:raise ValueError('invalid media')
  dest.replace(work/(j+'.mp4'));settle(j,True)
 except Exception as exc:
  print('failure',j,type(exc).__name__,flush=True);dest.unlink(missing_ok=True);settle(j,False)
def latest(c,r):
 return c.execute('SELECT * FROM jobs WHERE role=? AND edition=? ORDER BY rowid DESC LIMIT 1',(r,edition)).fetchone()
def order(data):
 r=data.get('role');key=data.get('key')
 if not isinstance(r,str) or r not in roles or not isinstance(key,str) or not re.fullmatch('[0-9a-f-]{32,36}',key) or data.get('confirm') is not True:raise ValueError()
 price=roles[r]['price']
 if type(data.get('price'))!=int or price!=900 or price!=data['price'] or data.get('currency')!='USD' or data.get('version')!=edition:return 409,{'error':'报价已变动，请刷新。'}
 with db() as c:
  old=c.execute('SELECT jobs.* FROM jobs JOIN keys ON keys.job=id WHERE keys.key=?',(key,)).fetchone()
  if old:
   if old['role']!=r or old['edition']!=edition:return 409,{'error':'请求编号冲突'}
   return 200,dict(old)
  prev=latest(c,r)
  if prev and prev['status']!='failed':
   c.execute('INSERT INTO keys VALUES(?,?)',(key,prev['id']));return 200,dict(prev)
  if not c.execute('UPDATE wallet SET balance=balance-? WHERE balance>=?',(price,price)).rowcount:return 402,{'error':'测试余额不足，未扣款。'}
  j=uuid.uuid4().hex
  c.execute("INSERT INTO jobs VALUES(?,?,?,?,'USD',?,'queued',?,NULL)",(j,r,edition,price,mode,now()))
  c.execute('INSERT INTO ledger VALUES(?,?,?)',(j,-price,now()));c.execute('INSERT INTO keys VALUES(?,?)',(key,j))
  item=dict(latest(c,r))
 executor.submit(run,j,r)
 return 202,item
def state():
 with db() as c:
  a=[{**{i:r[i] for i in ('name','job','id','hook','price','anchor')},'order':dict(latest(c,k) or {})} for k,r in roles.items()]
  return dict(roles=a,mode=mode,version=edition,currency='USD',testOnly=True,balance=c.execute('SELECT balance FROM wallet').fetchone()[0])
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def answer(self,status,body):
  data=json.dumps(body,ensure_ascii=False).encode()
  self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):
  if self.path!='/api/order' or self.headers.get('Host')!=host or self.headers.get('Origin')!='http://'+host or self.headers.get_content_type()!='application/json':return self.send_error(403)
  try:
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<4096:raise ValueError()
   data=json.loads(self.rfile.read(n))
   if type(data)!=dict:raise ValueError()
   status,result=order(data)
  except (ValueError,TypeError,AssertionError):status,result=400,{'error':'请检查角色并确认测试金额。'}
  self.answer(status,result)
 def do_GET(self):
  if self.headers.get('Host')!=host:return self.send_error(403)
  p=urlsplit(self.path).path
  if p=='/api/state':return self.answer(200,state())
  if p=='/':p='/index.html'
  if p in ['/index.html','/app.js','/style.css','/media/intro.mp4','/media/empty.jpg','/media/cover.jpg']:f=Path('site'+p)
  elif re.fullmatch('/play/[0-9a-f]{32}.mp4',p):
   with db() as c:
    job=c.execute("SELECT * FROM jobs WHERE id=? AND status='ready' AND edition=?",(p[6:-4],edition)).fetchone()
    if not job:return self.send_error(404)
   f=work/p[6:]
   try:
    broken=not f.is_file() or f.stat().st_size<10000 or (job['source']=='local' and hashlib.sha256(f.read_bytes()).hexdigest()!=roles[job['role']]['sha256'])
   except OSError:broken=True
   if broken:
    settle(job['id'],False,broken=True)
    return self.send_error(410)
  else:return self.send_error(404)
  if not f.is_file():return self.send_error(404)
  size=f.stat().st_size;start=0;end=size-1;ran=self.headers.get('Range')
  if ran:
   m=re.fullmatch('bytes=([0-9]+)-([0-9]*)',ran)
   if not m:return self.send_error(416)
   start=int(m[1]);end=min(end,int(m[2] or end))
   if start>end:return self.send_error(416)
  self.send_response(206 if ran else 200)
  if ran:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
  self.send_header('Content-Type',mimetypes.guess_type(f.name)[0]);self.send_header('Accept-Ranges','bytes');self.send_header('Content-Length',str(end-start+1));self.send_header('X-Frame-Options','DENY');self.send_header('Cache-Control','no-store');self.send_header('Cross-Origin-Resource-Policy','same-origin');self.end_headers()
  with f.open('rb') as fd:
   fd.seek(start)
   try:
    while start<=end:
     chunk=fd.read(min(end-start+1,131072))
     if not chunk:break
     self.wfile.write(chunk);start+=len(chunk)
   except (ConnectionResetError,BrokenPipeError):pass
if __name__=='__main__':
 import fcntl
 lock=(work/'server.lock').open('a+')
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:
  port=lock.read().strip()
  if '--open' in sys.argv and port.isdigit():webbrowser.open('http://127.0.0.1:'+port)
  sys.exit(0)
 server=ThreadingHTTPServer(('127.0.0.1',int(os.getenv('PORT','0'))),Handler);host='127.0.0.1:'+str(server.server_port)
 lock.seek(0);lock.truncate();lock.write(str(server.server_port));lock.flush()
 init();print('http://'+host,mode,flush=True)
 if '--open' in sys.argv:webbrowser.open('http://'+host)
 try:server.serve_forever()
 except KeyboardInterrupt:pass
