import json,sys,re
def check(p):
 assert p['version']==1 and p['fps']>0 and p['frames']>0 and p['time']
 assert p['currency']=='USD' and p['unit']=='cent' and p['testOnly'] is True
 assert p['opening']==dict(fps=24,frames=360,skipFirst=False)
 r=p['roles']; ids={a['id'] for a in r}; assert len(ids)==len(r)>0
 cams=[p['empty']]+list(ids)+[c['id'] for c in p['captures']]
 assert len(set(cams))==len(cams) and all(re.fullmatch('[a-z][a-z0-9_]*',k) for k in cams)
 assert {x['split'] for x in p['captures']}=={'train','test'}
 events={e['id']:e for e in p['events']};assert len(events)==len(p['events'])
 for e in events.values():
  assert 0<e['frame']<=p['frames'] and (e['to']=='*' or isinstance(e['to'],list) and set(e['to'])<=ids and e['to'])
 for a in r:
  assert a['name'] and a['job'] and a['look'] and a['age']>=18 and type(a['price'])==int and a['price']==900 and a['hook'] and re.fullmatch('[a-f0-9]{64}',a['sha256']) and isinstance(a['seed'],int)
  assert len(a['anchor'])==2 and all(0<=q<=1 for q in a['anchor'])
  last=0
  for i,j,k,t in a['lines']:
   e=events[k]; assert last<i<=j<=p['frames'] and i>=e['frame'] and (e['to']=='*' or a['id'] in e['to']) and t
   last=j
  assert last
if __name__=='__main__':
 p=json.load(open(sys.argv[1])); check(p); print(p['id'],'PASS',p['fps'],p['frames'])
