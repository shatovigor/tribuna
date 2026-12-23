import zipfile
name='Tribuna-Temza-2.5-Windows.zip'
with zipfile.ZipFile(name,'w',zipfile.ZIP_DEFLATED) as z:
 z.write('dist/Tribuna.exe','Tribuna.exe')
 z.write('START-RU.txt')
 z.write('package.py','source/package.py')
 for f in 'Window.cs Tribuna.py Tribuna.spec assemble.py base.html Owner.html ratings.json ages.json temza.json rus.json db.txt world.json verify_v2.cjs window-test.cjs desktop.js engine.js cups.js replay.js integration.js owner_npc.js events_interactive.js district.js Build.ps1 menu.js menu.css development.js tasks.js season24.js preview.js roles.js tournaments.js owners.js friend.html room.py test_room.py test24.cjs v37_skip_preview_test.cjs HANDOFF.md npc-test.cjs v25_systems.js v30_attributes.js v30_tournaments.js v30_personas.js v31_fm_core.js v31_fm_ui.js v36_freepick_lobby.js v36_staff_delegation.js stats33.js periods34.js office35.js people35.js junior35.js ui35.html lower_leagues.json'.split():z.write(f,'source/'+f)
with zipfile.ZipFile(name) as z:
 assert z.testzip() is None
 print('OK',len(z.namelist()))

