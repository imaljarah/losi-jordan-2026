import os
import re
import json
import zipfile
import xml.etree.ElementTree as ET

BASE_DIR = '/Users/ibrahimaljarah/.gemini/antigravity/scratch/losi-jordan-2026'
UPLOAD_DIR = '/Users/ibrahimaljarah/.gemini/antigravity/brain/c2586e85-4c49-4e70-8ede-7294a00f069f/.user_uploaded'
OUT_DIR = os.path.join(BASE_DIR, 'data')
os.makedirs(OUT_DIR, exist_ok=True)

# 1. Parse Excel: LOSI_Jordan_2026.xlsx
excel_file = os.path.join(UPLOAD_DIR, 'media_1795250538225_5a2a3656.xlsx')
questions_data = []

with zipfile.ZipFile(excel_file) as z:
    shared_strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        tree = ET.fromstring(z.read('xl/sharedStrings.xml'))
        ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        for si in tree.findall('s:si', ns):
            t_texts = [t.text or '' for t in si.findall('.//s:t', ns)]
            shared_strings.append(''.join(t_texts))
    
    tree = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    rows = []
    for r in tree.findall('.//s:row', ns):
        row_data = {}
        for c in r.findall('s:c', ns):
            ref = c.get('r')
            t = c.get('t')
            v = c.find('s:v', ns)
            val = ''
            if v is not None and v.text is not None:
                if t == 's':
                    val = shared_strings[int(v.text)]
                else:
                    val = v.text
            col = ''.join([ch for ch in ref if ch.isalpha()])
            row_data[col] = val
        rows.append(row_data)

header = rows[0]
print("Excel Header:", header)

category_counts = {}
order_index = 1

for r in rows[1:]:
    q_text = r.get('B', '').strip()
    guide = r.get('C', '').strip()
    cat = r.get('G', '').strip()
    
    if not q_text:
        continue
    
    # Extract indicator code, e.g. #201, #225a, #269b, #408
    code_match = re.match(r'^(#\d+[a-z]?)\s*(.*)', q_text, re.DOTALL)
    if code_match:
        code = code_match.group(1).strip()
        clean_question = code_match.group(2).strip()
    else:
        code = f"#{order_index}"
        clean_question = q_text

    item = {
        "order_index": order_index,
        "indicator_code": code,
        "raw_question": q_text,
        "question_text": clean_question if clean_question else q_text,
        "scoring_guide": guide,
        "category": cat,
        "max_score": 1,
        "binary_scoring": True
    }
    questions_data.append(item)
    category_counts[cat] = category_counts.get(cat, 0) + 1
    order_index += 1

print(f"Extracted {len(questions_data)} questions.")
print("Category Breakdown:", json.dumps(category_counts, indent=2))

with open(os.path.join(OUT_DIR, 'questions.json'), 'w', encoding='utf-8') as f:
    json.dump(questions_data, f, ensure_ascii=False, indent=2)

# 2. Parse Municipalities DOCX: List Of Jordanian Cities (Municipalities) Websites_3.docx
mun_file = os.path.join(UPLOAD_DIR, 'media_1795250538225_7c90ea62.docx')
def parse_docx_tables(fp):
    with zipfile.ZipFile(fp) as z:
        tree = ET.fromstring(z.read('word/document.xml'))
        ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        tables_data = []
        for tbl in tree.findall('.//w:tbl', ns):
            table = []
            for tr in tbl.findall('.//w:tr', ns):
                row = []
                for tc in tr.findall('.//w:tc', ns):
                    texts = [t.text or '' for t in tc.findall('.//w:t', ns)]
                    row.append(''.join(texts).strip())
                table.append(row)
            tables_data.append(table)
        return tables_data

mun_raw = parse_docx_tables(mun_file)[0]
municipalities = []
# header is row 0: ['Number', 'City', 'Website', '', 'Included in 2022 study']
arabic_names = {
    "As-Salt": "السلط",
    "Irbid": "إربد",
    "Jerash": "جرش",
    "Al-Jeeza": "الجيزة",
    "Madaba": "مأدبا",
    "Muwaqqar": "الموقر",
    "Al-Russifah": "الرصيفة",
    "Ainalbasha": "عين الباشا",
    "Amman": "أمانة عمان الكبرى",
    "Al-Dolail": "الظليل",
    "Dhiban": "ذيبان",
    "Al-Fuhays": "الفحيص",
    "Ma'an": "معان",
    "Petra Development and Tourism Region Authority": "سلطة إقليم البترا التنموي السياحي",
    "Aqaba Special Economic Zone Authority": "سلطة منطقة العقبة الاقتصادية الخاصة"
}

m_idx = 1
for row in mun_raw[1:]:
    # columns may be: ['', city, url, '', included] or [num, city, url, '', included]
    cells = [c for c in row if c != '']
    if len(cells) >= 3:
        city = cells[0]
        url = cells[1]
        included = cells[2]
    elif len(row) >= 5:
        city = row[1]
        url = row[2]
        included = row[4]
    else:
        continue
    
    is_2022 = 'yes' in included.lower()
    municipalities.append({
        "id": f"mun-{m_idx:02d}",
        "name_en": city,
        "name_ar": arabic_names.get(city, city),
        "website_url": url,
        "included_in_2022": is_2022,
        "status_2022": "Yes" if is_2022 else "New",
        "entity_type": "Authority" if "Authority" in city else "Municipality",
        "active": True
    })
    m_idx += 1

print(f"Extracted {len(municipalities)} municipalities.")
with open(os.path.join(OUT_DIR, 'municipalities.json'), 'w', encoding='utf-8') as f:
    json.dump(municipalities, f, ensure_ascii=False, indent=2)

# 3. Parse Assessors DOCX: List of Accessors_contact details.docx
acc_file = os.path.join(UPLOAD_DIR, 'media_1795250538225_76ae09de.docx')
acc_raw = parse_docx_tables(acc_file)[0]
# header: ['الرقم', 'الاسم', 'البريد الإلكتروني', 'رقم الهاتف']
assessors = []
a_idx = 1
email_regex = re.compile(r'^[\w\.-]+@[\w\.-]+\.\w+$')

for row in acc_raw[1:]:
    # Find name, email, phone
    # Row might have ['', name, email, phone]
    name = ''
    email = ''
    phone = ''
    non_empty = [c for c in row if c]
    if len(row) >= 4:
        name = row[1].strip()
        email = row[2].strip()
        phone = row[3].strip()
    elif len(non_empty) == 3:
        name = non_empty[0]
        email = non_empty[1]
        phone = non_empty[2]
    elif len(non_empty) == 2:
        name = non_empty[0]
        # check if 2nd is email or phone
        if '@' in non_empty[1]:
            email = non_empty[1]
        else:
            phone = non_empty[1]
    
    if not name:
        continue
    
    is_valid_email = bool(email and email_regex.match(email.strip()))
    needs_review = not is_valid_email
    
    assessors.append({
        "id": f"eval-{a_idx:02d}",
        "name": name,
        "email": email.strip() if email else None,
        "phone": phone.strip() if phone else None,
        "is_email_valid": is_valid_email,
        "needs_review": needs_review,
        "review_reason": "Missing or malformed email address; requires administrator review before invitation" if needs_review else None,
        "account_status": "Pending Invitation" if not needs_review else "Action Required",
        "role": "evaluator"
    })
    a_idx += 1

print(f"Extracted {len(assessors)} assessors. Flagged missing/invalid emails: {sum(1 for a in assessors if a['needs_review'])}")
with open(os.path.join(OUT_DIR, 'assessors.json'), 'w', encoding='utf-8') as f:
    json.dump(assessors, f, ensure_ascii=False, indent=2)

print("\nData extraction completed successfully!")
