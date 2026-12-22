exec(open('update24.py',encoding='utf8').read().split("edit('base.html'")[0])
edit('Tribuna.py',("        if self.path == '/ai-config':\n            try:", """        if self.path == '/room':
            if origin and origin not in ('http://127.0.0.1:18746','http://localhost:18746'):
                return self.send({},403)
            try:
                from room import room
                return self.send(room(self._read_json(16000)))
            except Exception:
                return self.send({},400)

        if self.path == '/ai-config':
            try:"""))
edit('Tribuna.spec',("datas=[('Owner.html', '.')]", "datas=[('Owner.html', '.'),('friend.html','.')]"))
edit('package.py',('tournaments.js HANDOFF','tournaments.js owners.js friend.html room.py HANDOFF'))
edit('menu.js',("function enterHub(){","function enterHub(){\n if(session24)closeRoom()"))
edit('engine.js',('lineup(c,c===mine()&&s.plan&&!cup?s.plan:localPlan(c,i?A:B))','lineup(c,c===mine()&&s.plan&&!cup?s.plan:c.i===s.second?.id&&s.second.move?.formation?s.second.move:localPlan(c,i?A:B))'))
edit('assemble.py',("read('tournaments.js')","read('owners.js')+'\\n'+read('tournaments.js')"),("h = h.replace('</script></html>', read('desktop.js')", """h=h.replace('weekDesk()+dashboard()', 'ownerDesk()+weekDesk()+dashboard()').replace('const gateInfo=fixture()', 'const secondMatch=s.second?otherPair():null;prepareSecond();const gateInfo=fixture()').replace('s.week++;progressRound()', 's.week++;settleSecond(secondMatch);progressRound()')
h=h.replace('if(s.done){s.year++;seasonProgression();season();page=0;render();return}', 'if(s.done){s.year++;seasonProgression();season();page=0;render();if(session24)openRoom(false);return}')
h = h.replace('</script></html>', read('desktop.js')"""))
edit('preview.js',(' if(s.done||!fixture()){advance();return}',""" if(!s.done&&s.second&&!s.second.ready&&s.second.mode!=='ai'){
   if(['net','shared'].includes(s.second.mode))return openRoom()
   return localTurn()
 }
 if(s.done){advance();return}
 if(!fixture()){beginFixtures();return}"""),(" if(!s.done&&s.last&&s.autoLive!==false)liveMatch(true)",""" if(session24&&!s.done)openRoom(false)
 if(!s.done&&s.last?.round===s.week&&s.autoLive!==false)liveMatch(true)"""),("if(panel)panel.innerHTML=practice()","if(panel)panel.innerHTML=practice()") if False else (" if(pending||roundFlow||D.open)return"," if(pending||roundFlow||D.open)return"))
edit('season24.js',("const panel=document.getElementById('practiceModal')||document.getElementById('practice')\n if(panel)panel.innerHTML=practice()","for(const id of ['practiceModal','practice']){const panel=document.getElementById(id);if(panel)panel.innerHTML=practice()}"))
