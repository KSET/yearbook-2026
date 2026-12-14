"""Builds the 2025 yearbook data from the raw photo folder and the Jirbuk spreadsheet.

Input (raw/2025):
  <Section>_<First>_<Last>.jpg                 front of a member's card
  <Section>_<First>_<Last>_druga_strana.pdf    back of the card (leksikon)
  <Section>_Sekcijska.jpg                      section group photo (no back)

Spreadsheet (sheet "FINALNO ..."): column A marks where each section starts (emoji),
rows give the order, B is the real name (matches the file name), G the name to show,
H the quote shown under the photo.

Run render-pdfs.ps1 first to turn every PDF into a PNG, then:
  python scripts/2025/import_2025.py raw/2025 <folder with rendered PNGs> <yearbook.xlsx>

Writes public/static/photos/2025/<section>/*.jpg and public/static/json/2025/<section>.json.
"""
import json
import re
import shutil
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image

# file prefix -> (url slug, group photo label)
SECTIONS = {
    'bajk': ('bike', 'Bike'),
    'comp': ('racunarska', 'Računarska'),
    'disco': ('disco', 'Disco'),
    'dramska': ('dramska', 'Dramska'),
    'foto': ('foto', 'Foto'),
    'glazbena': ('glazbena', 'Glazbena'),
    'media': ('media', 'Media'),
    'pi': ('pijandure', 'Pijandure'),
    'tech': ('tehnicka', 'Tehnička'),
    'video': ('video', 'Video'),
}
# spreadsheet column A marker -> url slug
SHEET_SECTIONS = {
    '🚲': 'bike', '💿': 'disco', '🎭': 'dramska', '📷': 'foto', '🎸': 'glazbena',
    '🎨': 'media', '⛰': 'pijandure', '💻': 'racunarska', '🔨': 'tehnicka', '🎥': 'video',
}
# spreadsheet name (column B) -> file name, where they differ
NAME_ALIASES = {'lucija_iz_marketinga_kordic': 'lucija_kordic'}
BACK_SUFFIX = '_druga_strana'
BACK_HEIGHT = 2048


def ascii_key(name: str) -> str:
    """'Matej Božac' == 'Matej_Bozac', 'Vedran_Delic_01' == 'Vedran Delić'."""
    name = unicodedata.normalize('NFKD', name.replace('đ', 'd').replace('Đ', 'D'))
    name = ''.join(c for c in name if not unicodedata.combining(c)).lower()
    name = re.sub(r'[^a-z0-9]+', '_', name).strip('_')
    return re.sub(r'_\d+$', '', name)


# --- minimal .xlsx reader (no openpyxl needed) ---
NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def read_sheet(path: Path, name_contains: str) -> list[list[str]]:
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            shared.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    for sheet in ET.fromstring(z.read('xl/workbook.xml')).find('m:sheets', NS):
        if name_contains not in sheet.get('name'):
            continue
        target = rels[sheet.get('{%s}id' % NS['r'])].lstrip('/')
        target = target if target.startswith('xl/') else 'xl/' + target
        rows = []
        for row in ET.fromstring(z.read(target)).iter('{%s}row' % NS['m']):
            cells = {}
            for c in row.findall('m:c', NS):
                col = 0
                for ch in re.match(r'[A-Z]+', c.get('r')).group():
                    col = col * 26 + ord(ch) - 64
                v = c.find('m:v', NS)
                if c.get('t') == 'inlineStr':
                    cells[col - 1] = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
                elif v is not None:
                    cells[col - 1] = shared[int(v.text)] if c.get('t') == 's' else v.text
            rows.append([cells.get(i, '') for i in range(max(cells, default=-1) + 1)])
        return rows
    raise SystemExit(f'No sheet containing "{name_contains}" in {path}')


def read_order(xlsx: Path) -> dict[str, list[dict]]:
    """section slug -> [{key, name, quote}] in yearbook order."""
    order = {slug: [] for slug in SHEET_SECTIONS.values()}
    section = None
    for row in read_sheet(xlsx, 'FINALNO')[1:]:
        row = row + [''] * 8
        marker = row[0].replace('️', '').strip()
        if marker in SHEET_SECTIONS:
            section = SHEET_SECTIONS[marker]
            continue
        if marker or not section or not row[1].strip():
            continue  # header/total rows
        key = ascii_key(row[1])
        order[section].append({
            'key': NAME_ALIASES.get(key, key),
            'name': row[6].strip() or row[1].strip(),
            'quote': row[7].strip(),
        })
    return order


def main(raw_dir: Path, png_dir: Path, xlsx: Path) -> None:
    client = Path(__file__).resolve().parents[2]
    photos_out = client / 'public' / 'static' / 'photos' / '2025'
    json_out = client / 'public' / 'static' / 'json' / '2025'
    for d in (photos_out, json_out):
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)

    order = read_order(xlsx)
    backs = {ascii_key(p.stem[: -len(BACK_SUFFIX)]): p for p in png_dir.glob(f'*{BACK_SUFFIX}.png')}
    used_backs = set()
    data = {slug: {'group': None, 'members': {}} for slug, _ in SECTIONS.values()}

    for front in sorted(raw_dir.glob('*.jpg')):
        prefix, _, rest = front.stem.partition('_')
        slug, label = SECTIONS[prefix.lower()]
        out_dir = photos_out / slug
        out_dir.mkdir(exist_ok=True)
        safe = ascii_key(front.stem)  # lowercase ascii file names for URLs
        shutil.copyfile(front, out_dir / f'{safe}.jpg')
        url = f'/static/photos/2025/{slug}/{safe}'

        if rest.lower() == 'sekcijska':
            data[slug]['group'] = {
                'firstName': label, 'lastName': 'sekcija',
                'photo': f'{url}.jpg', 'anchorHolder': f'{slug}-sekcija',
            }
            continue

        parts = re.sub(r'_\d+$', '', rest).split('_')
        member = {'firstName': parts[0], 'lastName': ' '.join(parts[1:])}
        back = backs.get(safe)
        if back:
            used_backs.add(safe)
            img = Image.open(back).convert('RGB')
            if img.height > BACK_HEIGHT:
                img = img.resize((round(img.width * BACK_HEIGHT / img.height), BACK_HEIGHT), Image.LANCZOS)
            img.save(out_dir / f'{safe}_back.jpg', quality=85, optimize=True)
            member.update(photo1=f'{url}.jpg', photo2=f'{url}_back.jpg')
        else:
            print(f'WARNING: no back side for {front.name}')
            member['photo'] = f'{url}.jpg'
        data[slug]['members'][ascii_key(rest)] = member

    for key in sorted(set(backs) - used_backs):
        print(f'WARNING: back side without a front photo: {backs[key].name}')

    for slug, entry in data.items():
        members = entry['members']
        ordered = []
        for row in order[slug]:
            member = members.pop(row['key'], None)
            if member is None:
                print(f'WARNING: {slug}: "{row["name"]}" is in the spreadsheet but has no photo')
                continue
            member['displayName'] = row['name']
            member['quote'] = row['quote']
            ordered.append(member)
        for key, member in sorted(members.items()):
            print(f'WARNING: {slug}: {key} has a photo but is not in the spreadsheet (added at the end)')
            ordered.append(member)
        items = ([entry['group']] if entry['group'] else []) + ordered
        (json_out / f'{slug}.json').write_text(json.dumps(items, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'{slug}: {len(ordered)} members' + (' + group photo' if entry['group'] else ''))


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
