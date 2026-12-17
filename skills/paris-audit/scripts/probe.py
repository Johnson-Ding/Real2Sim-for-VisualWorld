"""Read-only evidence summary. Never dump payloads or query observation texts."""
import sys,subprocess as sp,hashlib,json,sqlite3,csv,statistics
from pathlib import Path
p=Path(sys.argv[1]).resolve()
d={}
for name in ['film/premiere/见证巴黎-十二句雨果-高清外发版.mp4','film/premiere/Paris-Temoin-quotes-share.mp4','foule/Paris-POV.mp4','film/duo/Paris-Sync.mp4','film/wan/recover/HappyWan.mp4','film/sprint/HappyWan-Duo-15.mp4','walk-v2/r17/Tour.mp4']:
 f=p/name
 if f.exists():
  d[name]=json.loads(sp.check_output(['ffprobe','-v','error','-of','json','-show_entries','stream=codec_name,width,height,nb_frames,r_frame_rate,duration,sample_rate,bit_rate',f]))
  d[name]['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
for n in ['wan','wan/recover','sprint/Javert','sprint/Gavroche']:
 f=p/'film'/n/'request.json';s=json.load(f.open())
 d[n]={k:s.get(k) for k in ['resolution','seed','audio']};d[n].update({k:len(s[k]) for k in ['reference_image_urls','reference_audio_urls']})
c=sqlite3.connect((p/'history.sqlite').as_uri()+'?immutable=1&mode=ro',uri=True)
d['rows']={t:c.execute('select count(*) from "'+t+'"').fetchone()[0] for t, in c.execute("select name from sqlite_master where type='table'") if t.isidentifier()}
a=[int(row[3]) for row in list(csv.reader((p/'foule/visible.csv').open()))[1:]]
d['100px']=[len(a),min(a),statistics.mean(a),max(a)]
for n in ['quartier/000-README.TXT','world/director.py','film/premiere/Paris-Temoin-quotes-sources.md','walk-v2/RESULTS.md','foule/v13/finish.py','film/premiere/见证巴黎-三平台发布指南.md','walk-v2/r17/stats.json','walk-v2/r21/stats.json']:
 d[n]=hashlib.sha256((p/n).read_bytes()).hexdigest()
print(json.dumps(d,ensure_ascii=False,indent=2))
