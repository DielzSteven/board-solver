"""Tries the app on a simulated phone that has thousands of screenshots. Run by .github/workflows/android.yml"""
import json, os, re, subprocess, sys, time, urllib.request
import websocket
PKG, OUT, HERE = 'io.github.dielzsteven.boardsolver.beta', sys.argv[2], os.path.dirname(os.path.abspath(__file__))
ACT, SHOTS = PKG + '/io.github.dielzsteven.boardsolver.MainActivity', '/sdcard/Pictures/Screenshots'
os.makedirs(OUT, exist_ok=True)
log, bad = [], []
def say(*a):
    s = ' '.join(map(str, a)); print(s, flush=True); log.append(s)
def check(name, ok, *more):
    say('PASS' if ok else 'FAIL', name, *more)
    if not ok: bad.append(name)
def adb(*a, **k): return subprocess.run(['adb', *a], capture_output=True, text=True, timeout=k.get('t', 120)).stdout
def sh(c, **k): return adb('shell', c, **k)
def snap(n): open(f'{OUT}/{n}.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
def js(code, wait=20):
    """runs code inside the app's page"""
    end = time.time() + wait; err = None
    while time.time() < end:
        try:
            pid = sh(f'pidof {PKG}').split()[0]
            adb('forward', 'tcp:9333', f'localabstract:webview_devtools_remote_{pid}')
            page = [p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json', timeout=5)) if p['type'] == 'page'][0]
            ws = websocket.create_connection(page['webSocketDebuggerUrl'], timeout=15, suppress_origin=True)
            ws.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': code, 'returnByValue': True, 'awaitPromise': True, 'userGesture': True}}))
            while True:
                m = json.loads(ws.recv())
                if m.get('id') == 1: break
            ws.close()
            if 'exceptionDetails' in m['result']: raise RuntimeError(m['result']['exceptionDetails'].get('exception', {}).get('description', 'error'))
            return m['result']['result'].get('value')
        except Exception as e: err = e; time.sleep(.4)
    raise RuntimeError(f'{code[:80]}: {err}')
def until(code, wait=20):
    t = time.time()
    while time.time() - t < wait:
        if js(code): return time.time() - t
        time.sleep(.15)
    return None
def tap_text(*words):
    """taps a button in a system window"""
    for _ in range(15):
        sh('uiautomator dump /sdcard/w.xml'); x = sh('cat /sdcard/w.xml')
        for w in ('Wait', *words) if "isn't responding" in x else words:
            m = re.search(r'text="' + w + r'"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x, re.I)
            if m:
                a, b, c, d = map(int, m.groups()); sh(f'input tap {(a+c)//2} {(b+d)//2}'); time.sleep(1)
                if w in words: return w
                break
        time.sleep(1)
    return None
def add(local, name):
    os.utime(f'{HERE}/{local}')  # taken now, not when the file was downloaded
    # copied on the phone itself: a file pushed straight into the folder stays marked as still being saved on Android 11
    adb('push', f'{HERE}/{local}', '/data/local/tmp/new.jpg'); f = f'/storage/emulated/0/Pictures/Screenshots/{name}'
    sh(f'cp /data/local/tmp/new.jpg {f}'); sh(f'content call --uri content://media --method scan_file --arg {f}'); sh(f'am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file://{f}')
VIS = "(document.getElementById('shots').open&&!document.getElementById('sone').hidden)"
READ = "/^Read \\d/.test(document.getElementById('scst').textContent)"
text = lambda i: js(f"document.getElementById('{i}').innerText")
click = lambda i: js(f"document.getElementById('{i}').click()")
try:
    say('phone: Android', sh('getprop ro.build.version.release').strip(), '| web view', (re.findall(r'\(com[^)]*webview[^)]*\)', sh('dumpsys webviewupdate')) or ['?'])[0])
    n = int(sys.argv[3]); os.makedirs('/tmp/many/Screenshots', exist_ok=True)
    from PIL import Image
    Image.new('RGB', (540, 1170), (90, 90, 110)).save('/tmp/one.jpg', quality=40); one = open('/tmp/one.jpg', 'rb').read()
    for i in range(n): open(f'/tmp/many/Screenshots/Screenshot_2025{1 + i % 12:02d}{1 + i % 28:02d}-{i:06d}.jpg', 'wb').write(one)
    sh('mkdir -p /sdcard/Pictures'); adb('push', '/tmp/many/Screenshots', '/sdcard/Pictures/', t=900)
    sh('content call --uri content://media --method scan_volume --arg external_primary', t=900)
    say('screenshots on the phone:', sh(f'ls {SHOTS} | wc -l').strip()); sh('settings put global hide_error_dialogs 1'); time.sleep(20); sh('logcat -c')
    say(adb('install', '-r', sys.argv[1]).strip())
    perms = sh(f'dumpsys package {PKG}'); check('no internet permission', 'android.permission.INTERNET' not in perms)
    say('start:', re.findall(r'TotalTime: \d+', sh(f'am start -W -n {ACT}')))
    check('asks for screenshots first', until("!document.getElementById('folder').hidden") is not None, '|', text('foldert'))
    time.sleep(6); snap('1-first-open'); check('the example is solved', 'highest' in text('wbst'), text('wbst'))
    click('pickdir'); time.sleep(2); snap('2-permission'); say('tapped:', tap_text('Allow all', 'Allow')); time.sleep(1.5)
    check('full access', js('BoardApp.access()') == 'full'); check('the newest button shows', until("!document.getElementById('latest').hidden") is not None)
    until(VIS, 5); js("document.getElementById('shots').close()")
    say('asking for the newest 12 took', js("(()=>{const t=performance.now(),n=JSON.parse(BoardApp.recent(12)).length;return n+' found in '+Math.round(performance.now()-t)+' ms'})()"))
    add('board1.jpg', 'Screenshot_20261217-080000.jpg'); t = until(VIS, 15)
    if t is None:
        say('phone time', sh('date +%s').strip()); q = 'content query --uri content://media/external/images/media --projection _id:_display_name:date_added:date_modified:relative_path:is_pending --where '
        say(sh(q + "\"_display_name LIKE 'Screenshot_2026%'\"")); say(sh(q + '"_id>0" --sort "date_added DESC" | head -4')); say(js('BoardApp.recent(3)'))
    check('a new screenshot pops up while the app is open', t is not None, f'{t or 0:.1f}s'); time.sleep(2.5); snap('3-popup')
    js("document.getElementById('scst').textContent=''"); click('suse'); t = until(READ, 30); check('board, score and letters read exactly', '65 letters' in text('scst') and '319 to 257' in text('scst') and 'THVHUSA' in text('scst'), f'{t or 0:.1f}s after the tap |', text('scst'))
    ok = until("/points|Swap/.test(document.getElementById('smart').innerText)&&!/Looking/.test(document.getElementById('smart').innerText)", 40); time.sleep(1); snap('4-solved')
    check('right letters', js("JSON.parse(localStorage.getItem('board-solver')).r") == 'THVHUSA'); say('smart pick after', f'{ok or 0:.1f}s |', text('smart').replace('\n', ' | '))
    sh('input keyevent 3'); time.sleep(1); add('board2.jpg', 'Screenshot_20261217-081000.jpg'); time.sleep(1); sh(f'am start -n {ACT}'); t = until(VIS, 15)
    check('pops up when you come back', t is not None, f'{t or 0:.1f}s'); click('sother'); time.sleep(3); snap('5-others')
    check('others show', js("document.querySelectorAll('#sgrid img').length") == 12); check('small pictures load', js("[...document.querySelectorAll('#sgrid img')].slice(0,3).every(i=>i.naturalWidth>0)"))
    js("document.getElementById('scst').textContent=''"); js("document.querySelectorAll('#sgrid button')[1].click()"); until(READ, 30); check('an older one can be picked', '319 to 257' in text('scst'), text('scst'))
    click('latest'); until(VIS); sh('input keyevent 4'); time.sleep(1); check('Back closes the popup', not js("document.getElementById('shots').open"))
    sh('input keyevent 3'); time.sleep(1); sh(f'am start -n {ACT}'); time.sleep(3); check('nothing new, no popup', not js("document.getElementById('shots').open"))
    sh('input keyevent 120'); t = until(VIS, 20); check("the phone's own screenshot button works", t is not None, f'{t or 0:.1f}s'); js("document.getElementById('shots').close()")
    add('board3.jpg', 'shared-picture.jpg'); i = re.findall(r'_id=(\d+)', sh("content query --uri content://media/external/images/media --projection _id:_display_name --where \"_display_name='shared-picture.jpg'\""))
    js("document.getElementById('shots').close();document.getElementById('scst').textContent=''"); sh(f'am start -a android.intent.action.SEND -t image/jpeg --grant-read-uri-permission --eu android.intent.extra.STREAM content://media/external/images/media/{i[0]} -n {ACT}')
    until(READ, 30); check('a shared picture is solved', all(x in text('scst') for x in ('35 letters', '144 to 138', '?RSAERH')), text('scst'))
    js("window.scrollTo(0,0)"); box = js("(()=>{const r=document.getElementById('drop').getBoundingClientRect();return[(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio]})()")
    top = int((re.findall(r'statusBars[^\n]*?frame=\[0,0\]\[\d+,(\d+)\]', sh('dumpsys window')) or re.findall(r'mStable=\[0,(\d+)\]', sh('dumpsys window')) or ['63'])[0]); sh(f'input tap {int(box[0])} {int(box[1]) + top}'); time.sleep(3); w = sh('dumpsys window | grep mCurrentFocus'); snap('6-picker'); check('Choose a screenshot opens the picker', PKG not in w, w.strip()); sh('input keyevent 4'); time.sleep(1)
    say('memory:', (re.findall(r'TOTAL PSS:\s+\d+', sh(f'dumpsys meminfo {PKG}')) or ['?'])[0], 'KB')
    if int(sh('getprop ro.build.version.sdk')) < 34: raise StopIteration  # older Android can't allow only some photos
    sh(f'am force-stop {PKG}'); sh(f'pm revoke {PKG} android.permission.READ_MEDIA_IMAGES'); sh(f'pm grant {PKG} android.permission.READ_MEDIA_VISUAL_USER_SELECTED'); sh(f'am start -n {ACT}')
    until("!document.getElementById('folder').hidden"); check('only some photos allowed: says so', 'One more step' in text('foldert'), js('BoardApp.access()')); time.sleep(2); snap('7-some-photos')
    click('pickdir'); time.sleep(2); check('and opens the settings', 'settings' in sh('dumpsys window | grep mCurrentFocus').lower())
except StopIteration: pass
except Exception as e:
    check('ran to the end', False, repr(e)); snap('error')
l = sh('logcat -d'); hits = [x for x in l.splitlines() if 'ANR in ' + PKG in x or ('FATAL EXCEPTION' in x) or ('chromium' in x and 'Uncaught' in x)]
check('never stopped responding or crashed', not [h for h in hits if PKG in h or 'Uncaught' in h], hits[:5])
open(f'{OUT}/app-log.txt', 'w').write('\n'.join(x for x in l.splitlines() if re.search(r'chromium|AndroidRuntime|ANR|boardsolver', x))[-60000:])
say('RESULT:', 'all passed' if not bad else 'failed: ' + ', '.join(bad)); open(f'{OUT}/report.txt', 'w').write('\n'.join(log)); sys.exit(1 if bad else 0)
