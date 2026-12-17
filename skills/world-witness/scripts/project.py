import argparse,json,re
from pathlib import Path
def project(p,key,t):
 roles={r['id']:r for r in p['roles']}
 if len(roles)!=len(p['roles']) or not re.fullmatch('[a-z][a-z0-9_]*',key) or key not in roles or not 1<=t<=p['frames']:raise ValueError('role or frame')
 obs={}
 for e in p['events']:
  if e['to']=='*' or isinstance(e['to'],list) and key in e['to']:
   if e['id'] in obs:raise ValueError('duplicate event')
   obs[e['id']]={k:e[k] for k in ('id','text','frame')}
 result=[];last=0
 for start,end,ev,s in roles[key]['lines']:
  if ev not in obs or not (last<start<=end<=p['frames'] and start>=obs[ev]['frame']):raise ValueError('unauthorized, early or overlapping line')
  if start<=t:result.append([start,min(end,t),ev,s])
  last=end
 return dict(version=p['id'],role=key,time=p['time'],fps=p['fps'],frame=t,observations=sorted([e for e in obs.values() if e['frame']<=t],key=lambda e:e['frame']),lines=result)
def srt(d):
 def ts(n):
  m,ms=divmod(round(n*1000/d['fps']),1000);m,s=divmod(m,60);h,m=divmod(m,60)
  return f'{h:02}:{m:02}:{s:02},{ms:03}'
 return ''.join(f'{i}\n{ts(x-1)} --> {ts(y)}\n{s}\n\n' for i,(x,y,k,s) in enumerate(d['lines'],1))
if __name__=='__main__':
 parser=argparse.ArgumentParser()
 for name in ['pack','role','out']:parser.add_argument(name)
 parser.add_argument('--frame',type=int);a=parser.parse_args()
 p=json.load(open(a.pack));d=project(p,a.role,p['frames'] if a.frame is None else a.frame)
 output=Path(a.out);output.mkdir(parents=True,exist_ok=True)
 (output/(a.role+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2))
 (output/(a.role+'.srt')).write_text(srt(d))
