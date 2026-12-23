from unittest.mock import patch
import room,subprocess,json
from http.server import ThreadingHTTPServer
def node(arg):
 r=subprocess.run(['node','test32net.cjs'],input=json.dumps(arg).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=110)
 if r.returncode:raise RuntimeError(r.stderr.decode('utf8')[:400])
 return r.stdout
cmd=node({})
print('host payload bytes',len(cmd),flush=True)
with patch.object(room,'ThreadingHTTPServer',lambda addr,handler:ThreadingHTTPServer(('127.0.0.1',0),handler)):
 try:
  r=room.room(json.loads(cmd))
  for sid,club in enumerate([10,25,380],1):
   print(node(dict(port=room.SERVER.server_port,slotId=sid,id=club,code=r['code'])).decode(),flush=True)
  print(node(dict(commits=room.room({'op':'poll'})['commits'])).decode())
 finally:room.room(dict(op='close'))
