"""Typeset the operator’s guide from the simulator's three running cards.

See docs/through-service.md for prerequisites. Coordinates are points from the
upper left, including baselines. Layout errors abort publication.
"""
from pypdf import PdfReader
from pathlib import Path
import json
from argparse import ArgumentParser
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as col
from reportlab.lib.utils import ImageReader
from reportlab.lib.utils import simpleSplit
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
import reportlab
root = Path(__file__).resolve().parents[1]
P = root / 'captures/guide'
args = ArgumentParser(description='Lay out the Waypoint operator guides from the current running cards.')
args.add_argument('--manhattan', action='store_true', help='Print the compact eight-page driver edition')
compact = args.parse_args().manhattan
issue = 'Manhattan Duty' if compact else 'Through Service'
pages = 8 if compact else 12
pdf = P / (issue.lower().replace(' ', '-') + '-field-guide.pdf')
routes = json.loads((P / 'routes.json').read_text())
W, H = (540, 720)
c = Canvas(str(pdf), pagesize=(W, H), pageCompression=1, invariant=1)
c.setTitle('Waypoint  /  ' + issue + '  /  Operator’s field guide')
c.setAuthor('Ael')
c.setSubject('Cab controls, three running cards and field notes for the browser game')
font = Path(reportlab.__file__).resolve().parent / 'fonts'
for name, ttf in [('R', 'Vera.ttf'), ('B', 'VeraBd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(font / ttf)))
for name, ttf in [('S', 'Georgia.ttf'), ('D', 'Georgia Bold.ttf'), ('I', 'Georgia Italic.ttf'), ('M', 'Courier New Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('/System/Library/Fonts/Supplemental') / ttf)))
ink = '#271B20'
teal = '#28534D'
blue = '#50405E'
red = '#8B312E'
paper = '#FBF5E8'
quiet = '#604D4B'
amber = '#F7D99C'
gold = '#B67C38'
thin = '#C9B7A4'
tint = '#F0E5D1'
white = '#FFFFFF'
play = 'https://0xaell.github.io/Waypoint/'
repo = 'https://github.com/0xAell/Waypoint/blob/main/game/docs/'
tints = [teal, red, blue]
n = 0


def rect(x, y, w, h, f):
    c.setFillColor(col(f))
    c.rect(x, H - y - h, w, h, stroke=0, fill=1)


def line(x, y, a, b, f=thin, pt=0.7):
    c.setLineWidth(pt)
    c.setStrokeColor(col(f))
    c.line(x, H - y, a, H - b)


def dot(x, y, r, f, edge=None, pt=1):
    c.setFillColor(col(f))
    c.setStrokeColor(col(edge or f))
    c.setLineWidth(pt)
    c.circle(x, H - y, r, stroke=int(bool(edge)), fill=1)


def tx(x, y, text, size=10, font='R', color=ink, align='left', maxw=0):
    text = str(text)
    w = pdfmetrics.stringWidth(text, font, size)
    if maxw and w > maxw:
        raise ValueError(('Overflow', n, text, round(w, 1), maxw))
    if align == 'center':
        x -= w / 2
    if align == 'right':
        x -= w
    assert x >= 0 and x + w <= 541 and (0 < y <= 720), (text, x, y, w)
    c.setFillColor(col(color))
    c.setFont(font, size)
    c.drawString(x, H - y, text)
    return w


def para(x, y, text, w, size=10.2, leading=15, font='R', color=ink):
    for t in simpleSplit(text, font, size, w):
        tx(x, y, t, size, font, color, maxw=w + 0.2)
        y += leading
    return y


def hit(x, y, w, h, link):
    c.linkURL(link, (x, H - y - h, x + w, H - y), relative=0, thickness=0)


def manual(x, y, w, link, caption, tone=teal):
    rect(x, y, w, 26, tone)
    line(x + 3, y + 2, x + w - 3, y + 2, amber, .35)
    line(x + 3, y + 24, x + w - 3, y + 24, amber, .35)
    tx(x + w / 2, y + 16.8, caption, 9, 'B', white, 'center', w - 10)
    hit(x, y, w, 26, link)


def pic(p, x, y, w):
    name = str(p if isinstance(p, Path) else root / 'docs/media' / (p + '.jpg'))
    orig = ImageReader(name)
    a, b = orig.getSize()
    h = b * w / a
    c.drawImage(name, x, H - y - h, width=w, height=h, mask='auto')
    return h


def crest(x, y, g=red):
    # A vector version of the destination sign, legible at ticket size.
    points = [(0, 0), (6, 11), (11, 3), (16, 11), (22, 0)]
    c.saveState()
    c.setLineCap(1)
    for (a, b), (d, e) in zip(points, points[1:]):
        line(x+a, y+b, x+d, y+e, g, 1.5)
    for offset in (0, 22):
        dot(x+offset, y, 1.65, g)
    path = c.beginPath()
    path.moveTo(x+11, H-y)
    for a, b in ((13.5, 3), (11, 6), (8.5, 3)):
        path.lineTo(x+a, H-y-b)
    path.close()
    c.setFillColor(col(gold))
    c.setLineWidth(.6)
    c.setStrokeColor(col(paper))
    c.drawPath(path, fill=1, stroke=1)
    c.restoreState()


def start(title, small, tone=red):
    global n
    n += 1
    tag = 'p' + str(n)
    c.bookmarkPage(tag)
    c.addOutlineEntry(title, tag)
    rect(0, 0, W, H, paper)
    rect(0, 0, W, 6, tone)
    line(0, 7.6, W, 7.6, gold, .7)
    crest(30, 24, tone)
    tx(63, 34, 'WAYPOINT     /     LINE 13', 8.4, 'B', ink)
    tx(512, 34, small.upper(), 8.3, 'B', tone, 'right')
    line(28, 49, 512, 49)
    hit(27, 16, 190, 28, play)


def foot(label='Waypoint     /     ' + issue, link=play):
    line(28, 675, 512, 675)
    tx(28, 694, label, 8.3, 'B', teal)
    hit(27, 681, 385, 19, link)
    tx(512, 694, '%02d   /   %02d' % (n, pages), 9, 'M', quiet, 'right')
    c.showPage()


def title(name, descr, tone=quiet):
    tx(28, 91, name, 28.5, 'D', ink, maxw=484)
    tx(29, 113, descr, 10.3, 'R', tone, maxw=483)


def qrCode(x, y, w, d):
    box = qr.QrCodeWidget(d, barWidth=w, barHeight=w, barLevel='M', barBorder=4, barFillColor=col(ink))
    obj = Drawing(w, w)
    obj.add(box)
    rect(x, y, w, w, white)
    renderPDF.draw(obj, c, x, H - y - w)
    hit(x, y, w, w, d)

start(issue, 'Field guide   /   0.1.1229')
tx(26, 108, issue, 44, 'D', ink)
tx(29, 136, 'Three routes. Two avenues. One very long aisle.', 16, 'I', red)
pic('manhattan-met-bus' if compact else 'through/pod', 0, 159, 540)
rect(0, 462.75, 540, 4, gold)
tx(28, 497, 'YOUR RUNNING CARDS', 9, 'B', quiet)
tx(509, 497, 'TAP A LINE TO DRIVE', 9, 'B', quiet, 'right')
for i, s in enumerate(routes):
    y = 510 + 34 * i
    k = tints[i]
    rect(28, y, 47, 24, k)
    tx(51.5, y + 16.3, s['code'], 12, 'B', white, 'center')
    tx(87, y + 17, s['name'], 13.6, 'D', ink)
    tx(333, y + 16, 'E ' + str(s['north']) + ' to E ' + str(s['south']), 10, 'R', quiet, 'right')
    tx(425, y + 16, '%0.2f mi' % (s['len'] / 1609.344), 10.4, 'B', ink, 'right')
    tx(510, y + 16, 'P. 0' + str(i + 4), 10.2, 'M', k, 'right')
    hit(26, y, 488, 25, play + '#' + s['code'])
line(28, 614, 512, 614)
para(28, 637, 'Choose a run and sign on as Evelyn Price. The streets follow the east edge of Central Park. The stops and times in this guide belong to the game.', 480, 10.6, 15, 'R', ink)
foot('Open the depot     /     0xaell.github.io/Waypoint')

start('Working the coach', 'Cab reference')
title('Working the coach', 'Try 13M on a dry afternoon with both driving aids switched on.')
pic('manhattan-operator' if compact else 'through/dash', 28, 129, 484)
rect(28, 401.25, 484, 3, gold)
for i, (lab, body) in enumerate([('01    Sign on', 'Choose Pre-trip to test the lamps, doors and air before the clock starts. Press E to board and E again to close when the aisle clears.'), ('02    Take the lane', 'Hold W with the pedal coach on. Use X to take over the pedals. Ease off early and brake with S. Watch both the signal and the crosswalk.'), ('03    Work the curb', 'Line up both doors and stop fully. Let riders leave. Wait with doors open if you are early. Finish after the last passenger gets off.')]):
    x = 28 + i * 166
    tx(x, 431, lab, 12.1, 'D', teal, maxw=156)
    end = para(x, 452, body, 151, 9.25, 13.1)
    assert end < 551, (end, lab)
line(28, 546, 512, 546)
left = [('W / S', 'Drive / service brake'), ('A / D', 'Steer left / right'), ('[ / ]', 'Check left / right'), ('SPACE', 'Emergency brake'), ('1 / 2', 'Signal left / right'), ('T', 'Parking brake at rest')]
right = [('G / X', 'Wheel assist / pedal coach'), ('C / V', 'Change camera / hide overlay'), ('B / J', 'Swap driver / read papers'), ('F', 'Remind a rider when prompted'), ('P', 'Pause, running sheet and CSV'), ('M', 'Mute sound')]
for x, group in [(28, left), (277, right)]:
    for i, (key, word) in enumerate(group):
        y = 565 + 18 * i
        tx(x, y, key, 10.3, 'M', red)
        tx(x + 52, y, word, 9.5, 'R', ink, maxw=182)
foot('Read the full operator’s handbook', repo + 'driver.md')

start('Two avenues', 'Route diagram')
title('Two avenues', 'Follow Fifth downtown. Turn east, go up Madison and turn west to return.')
rect(28, 131, 484, 31, ink)
for x, name in [(131, 'FIFTH   /   DOWNTOWN'), (407, 'MADISON   /   UPTOWN')]:
    tx(x, 151, name, 9.3, 'B', paper, 'center')
top, btm = (182, 582)


def row(st):
    return top + (96 - st) * (btm - top) / 37
x1, x2 = (213, 327)
rect(226, top, 88, btm - top, '#EEEADA')
for k in (96, 79, 59):
    y = row(k)
    line(x1, y, x2, y, blue, 2)
    rect(244, y - 9, 52, 18, ink)
    tx(270, y + 3, 'E ' + str(k), 9.3, 'B', paper, 'center')
for x in (x1, x2):
    line(x, top, x, row(79), teal, 3.5)
    line(x, row(79), x, btm, red, 3.5)
for i, s in enumerate(routes[2]['stops'][:-1]):
    k = s['cross']
    forward = not s['up']
    x = x1 if forward else x2
    color = teal if k > 79 else red
    y = row(k)
    dot(x, y, 4.6, paper, color, 2)
    tx(x - 13 if forward else x + 13, y + 3.2, k, 10, 'M', color, 'right' if forward else 'left')
    tx(x - 40 if forward else x + 40, y + 3.2, s['name'], 10.2, 'B' if k in [89, 82, 70, 60, 75, 78] else 'R', ink, 'right' if forward else 'left', 143)
for i, s in enumerate(routes[:2]):
    y = (row(s['north']) + row(s['south'])) / 2
    tx(270, y - 9, s['code'], 16, 'B', tints[i], 'center')
    tx(270, y + 8, str(len(s['calls'])) + ' stops', 9, 'R', ink, 'center')
    tx(270, y + 23, '+ return', 8.4, 'R', quiet, 'center')
    hit(234, y - 29, 72, 59, play + '#' + s['code'])
rect(28, 607, 484, 44, tint)
rect(28, 607, 48, 44, blue)
tx(52, 635, '13L', 13, 'B', white, 'center')
tx(89, 624, 'Through service continues past East 79th.', 10.6, 'B', blue)
tx(89, 640, 'Numbers at the stops are East cross streets. North is up.', 9.7, 'R', quiet)
hit(28, 607, 484, 44, play + '#13L')
foot('Survey and landmark references     /     Fictional game services', repo + 'manhattan.md')


def mm(t):
    return '%02d:%02d' % (t // 60, t % 60)
for i, s in enumerate(routes):
    tone = tints[i]
    long = i == 2
    start(s['code'] + '   ' + s['name'], 'Running card   /   ' + str(i + 1) + ' of 3', tone)
    rect(28, 64, 72, 35, tone)
    tx(64, 89, s['code'], 20, 'B', white, 'center')
    tx(113, 90, s['name'], 25.8, 'D')
    tx(512, 86, mm(s['stops'][-1]['due']), 17, 'M', tone, 'right')
    tx(512, 99, 'SCHEDULED', 7, 'B', quiet, 'right')
    tx(28, 122, '%0.2f mi    /    %s stops + return    /    %s signals    /    East %s to East %s and back' % (s['len'] / 1609.344, len(s['calls']), s['lights'], s['north'], s['south']), 10.4, 'R', ink, maxw=485)
    if not long:
        pic((['manhattan-guggenheim', 'manhattan-dusk'] if compact else ['through/rotunda', 'through/rain'])[i], 28, 139, 249)
        x = 295
        tx(x, 157, ['The museum stretch', 'Back past the park'][i], 14.6, 'D', tone, maxw=215)
        end = para(x, 181, ['Look for the white spiral at 89th and the steps at 82nd. Start slowing before the museum crowd. Turn across 79th and come back up Madison.', 'Keep the park on your right. The Frick marks 70th. Ease into the turn at the Plaza and look for the Breuer Building on your way uptown.'][i], 213, 10.1, 14, 'R', ink)
        assert end < 262, end
        manual(x, 253, 132, play + '#' + s['code'], 'Drive ' + s['code'], tone)
    y = 149 if long else 299
    h = 18.25 if long else 23
    rect(28, y, 484, 23, tone)
    for x, lab in [(39, 'NO.'), (80, 'AVE.'), (155, 'CROSS ST.'), (237, 'STOP'), (451, 'DUE  +')]:
        tx(x, y + 15, lab, 8.2, 'B', white)
    y += 23
    for j, v in enumerate(s['stops']):
        if j % 2 == 0:
            rect(28, y, 484, h, tint)
        cy = y + h * 0.5 + 3.1
        tx(39, cy, '%02d' % (j + 1), 10.2, 'M', quiet)
        tx(80, cy, 'Madison' if v['up'] else 'Fifth', 9.2, 'B', tone, maxw=68)
        tx(155, cy, 'E ' + str(v['cross']) + ' St', 9.4, 'R', quiet)
        tx(237, cy, v['name'] + ('  /  return' if j == len(s['stops']) - 1 else ''), 9.8, 'B' if j in [0, len(s['stops']) - 1] else 'R', ink, maxw=204)
        tx(491, cy, mm(v['due']), 11.4, 'M', ink, 'right')
        y += h
    line(28, y, 512, y)
    assert y <= 625, y
    tx(28, 644, 'Due times are minutes and seconds from the start of duty.', 10, 'B', ink, maxw=484)
    tx(28, 660, 'Hold the doors if over 35 seconds early. Arrive within 80 seconds after the target.', 9.6, 'R', quiet, maxw=482)
    foot('Open ' + s['code'] + '     /     ' + s['name'], play + '#' + s['code'])


if not compact:
    # Four field exercises use actual frames from the game. Every button works
    # in the digital copy, and every destination is named for printed copies.
    def field(name, small, deck, photo, columns, task, link, action, bottom, tone=teal, film=None):
        start(name, small, tone)
        title(name, deck)
        h = pic('through/' + photo, 28, 131, 484)
        assert abs(h - 272.25) < 0.25
        rect(28, 131 + h, 484, 3, gold)
        for i, (label, body) in enumerate(columns):
            x = 28 + i * 252
            tx(x, 438, label, 14, 'D', tone, maxw=232)
            end = para(x, 461, body, 231, 10.1, 14.5)
            assert end < 565, (n, end, label)
        line(28, 566, 512, 566)
        tx(28, 591, 'TRY THIS', 8.5, 'B', red)
        end = para(28, 611, task, 295, 10.1, 14.5)
        assert end < 666, (n, end)
        manual(342, 584 if film else 600, 170, play + link, action, tone)
        if film:
            manual(342, 616, 170, play + film, 'Watch the turn   /   0:27', red)
            hit(28, 131, 484, h, play + film)
        foot(bottom[0], repo + bottom[1])


    field('Hands on the wheel', 'At the controls   /   01',
          'Start at the curb. Watch how each hand finds the rim again as the wheel turns.',
          'bend', [
              ('Follow the rim', 'Press G to switch off wheel assist. Use A and D, or put a finger or mouse on the left of the rim. Pull down for a left turn. Follow the curve for fine control. A sideways drag makes a quicker correction.'),
              ('Keep the road in view', 'Open P, then Keys and Seat & mirrors. Try Full wheel for both hands and the instruments. Road ahead puts more of the windscreen in frame. Adjust the side mirrors and choose Apply & drive.')
          ], 'Parked drill. Pull left to 90°, return to centre, then try the right. Press the W for the horn. Choose Road to drive.',
          '#wheel', 'Try the wheel drill', ('Pedals, wheel setup and cab adjustments', 'operator.md'), film='cab/')

    field('Your relief driver', 'On the coach   /   02',
          'Silas March remembers the route. The passengers have their own opinions about him.',
          'handover', [
              ('Give March the seat', 'Press B to stand up. March takes the wheel, works the doors and keeps time. Move with W A S D and drag to look around. E takes a free seat. Press B to drive again from aboard the coach.'),
              ('Listen to the back row', 'Press F near a rider to greet them. The regulars have stories of their own. Watch for a sketchbook, a recorder or a key ring. Their conversations carry forward to the cab.')
          ], 'Try a window seat on the right for a southbound view of the park. When you hear the brakes release, look back at the driver.',
          '#ride/13M/local', 'Ride with March', ('Meet Vera, Leon, June, Kit, Inez and Frank', 'company.md'), blue)

    field('A walk across Fifth', 'Manhattan on foot   /   03',
          'Start 13M at Reservoir walk. You can take your time once you step off the coach.',
          'enter', [
              ('Find the Sand Inn', 'Press Z, search for Sand Inn and choose Pin walk. Press Q to get off. March waits at the curb. The service clock holds while cars keep moving. Use the crossing at East 95th and look both ways.'),
              ('Call at the desk', 'Walk through the hotel doors. Use E to talk to Ray, then look for a tray of postcards by the luggage rack. Inspect it and return to the desk. Elsewhere, F can break a fixture. E can mend it.')
          ], 'Press R to walk back. Beside the front steps, press E to board, then B to resume your shift.',
          '#13M/local', 'Start at Reservoir walk', ('Street guide, neighbourhood errands and repairs', 'borough.md'), red)

    field('Five places on one ticket', 'Grand tour   /   04',
          'The street can change between two stops. The same passengers still need a ride home.',
          'orison', [
              ('Follow the route', 'From Fifth Avenue in 1936, head for the snow above Lake Vesper. On Orison, watch a rover lower its drill. Leave room to slow when the water rises on Pelagos. The last stretch visits the gardens of 2316.'),
              ('Back on the avenue', 'The city returns for the final approach. Keep the doors open until the aisle clears. Look at the places stamped on your ticket. The ordinary timetable might give you an entire day close to home.')
          ], 'Choose a side for the 13L Limited. Use / to frame a photograph. In the cab, keep an eye on the next traffic signal through the weather.',
          '#ride/13L/tour/limited', 'Ride the Grand tour', ('Five landscapes, seasons and moving subjects', 'elsewhere.md'))

start('Behind the driver', 'Passenger notes', red)
title('Behind the driver', 'One arm reaches for a fare. Another leaves a slip of paper behind.')
pic('manhattan-passenger' if compact else 'through/regulars', 28, 131, 484)
tx(28, 435, 'A request for a reminder', 15, 'D', ink)
para(28, 457, 'Look for a reminder near the stop. Press F when the passenger’s destination comes up. A quiet trip can be a good day’s work.', 224, 10.2, 14.7)
tx(282, 435, 'A paper in the tray', 15, 'D', ink)
para(282, 457, 'Park and let everyone settle, then press J. The Gazette clipping, three timecards and a clockmaker’s note belong to one case. It can wait until after work.', 229, 10.2, 14.7)
line(28, 532, 512, 532)
pic('aisle', 28, 549, 196)
tx(241, 565, 'Walk back with Pip', 14.9, 'D', teal)
end = para(241, 587, 'Press Y to visit the Long Aisle. March keeps driving while you explore. Back to cab returns to the route. Open Start story at the depot for the full adventure.', 265, 10, 14)
assert end < 662, end
foot('Read the story guide and passenger notes', repo + 'long-aisle.md')

start('After hours', 'Alderwick   /   Night 1', red)
title('After hours', 'The original Night shift follows a separate 11-stop circuit in Alderwick.')
pic(root / 'captures/guide/map.png', 28, 135, 217)
tx(264, 156, 'Nell’s first night', 16, 'D', red)
para(264, 181, 'Open the depot and choose Night shift. Work the doors, keep an eye on each ticket and decide whom to pick up. A mood of 80% or higher earns a stamp.', 242, 10.4, 15)
para(264, 258, 'Below, the solid dot marks boarding. The open dot marks the destination. Save a copy of your own roster from the duty book.', 242, 10.4, 15)
manual(264, 316, 130, play, 'Open the depot', red)
line(28, 364, 512, 364)
pic(root / 'captures/guide/duty-01.jpg', 28, 381, 363)
qrCode(407, 392, 105, play)
tx(459, 515, 'PLAY ONLINE', 9, 'B', red, 'center')
tx(459, 543, 'Waypoint', 12.9, 'D', ink, 'center')
tx(459, 561, 'Edition 0.1.1229', 9.1, 'R', quiet, 'center')
tx(459, 589, 'WebGL 2', 9.7, 'B', ink, 'center')
tx(459, 605, 'Keyboard or', 8.9, 'R', quiet, 'center')
tx(459, 618, 'touch controls', 8.9, 'R', quiet, 'center')
hit(28, 381, 363, 272, play)
foot('0xaell.github.io/Waypoint     /     Fictional transit for a browser game')
c.save()
doc = PdfReader(pdf)
assert len(doc.pages) == len(doc.outline) == pages
assert all((len(p.extract_text()) > 145 and len(p.get('/Annots', [])) for p in doc.pages))
for i, s in enumerate(routes):
    string = doc.pages[3 + i].extract_text()
    assert all((mm(st['due']) in string for st in s['stops']))
    assert all((st['name'] in string for st in s['stops']))
print('Verified card stops, times, bookmarks and links', len(doc.pages), pdf.stat().st_size)
