"""
Build visually polished EN + AR PowerPoints with cropped screenshots.
"""
from __future__ import annotations

from pathlib import Path

import arabic_reshaper
from bidi.algorithm import get_display
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt
from lxml import etree

ROOT = Path(__file__).resolve().parent
CROPS = ROOT / "screenshots" / "crops"

# Palette
TEAL = RGBColor(0x1F, 0x5F, 0x5B)
TEAL_DARK = RGBColor(0x14, 0x42, 0x3F)
INK = RGBColor(0x1A, 0x22, 0x1E)
MUTED = RGBColor(0x5A, 0x66, 0x5E)
LINE = RGBColor(0xD0, 0xD7, 0xCE)
BG = RGBColor(0xF4, 0xF6, 0xF2)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
SOFT = RGBColor(0xE4, 0xEE, 0xEB)

PRESENTER = "Mohamed Ilyes Triki"
OWNER = "Mohamed Chahri"

W = Inches(13.333)
H = Inches(7.5)


def ar(text: str) -> str:
    """Fix Arabic shaping + bidi for PowerPoint."""
    return get_display(arabic_reshaper.reshape(text))


def set_run(run, size=16, bold=False, color=INK, rtl=False):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = "Segoe UI"
    # Hint East Asian / complex script font
    rPr = run._r.get_or_add_rPr()
    # remove existing latin/ea/cs if needed — set typeface via a:latin and a:cs
    for tag in ("latin", "ea", "cs"):
        node = rPr.find(qn(f"a:{tag}"))
        if node is not None:
            rPr.remove(node)
    for tag in ("latin", "ea", "cs"):
        el = etree.SubElement(rPr, qn(f"a:{tag}"))
        el.set("typeface", "Segoe UI")


def rtl_frame(tf):
    """Mark text frame paragraphs as RTL."""
    body = tf._txBody
    bodyPr = body.find(qn("a:bodyPr"))
    if bodyPr is None:
        bodyPr = etree.SubElement(body, qn("a:bodyPr"))
    # per-paragraph RTL
    for p in body.findall(qn("a:p")):
        pPr = p.find(qn("a:pPr"))
        if pPr is None:
            pPr = etree.Element(qn("a:pPr"))
            p.insert(0, pPr)
        pPr.set("rtl", "1")
        pPr.set("algn", "r")


def new_prs():
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H
    return prs


def rect(slide, l, t, w, h, fill, line=None):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, l, t, w, h)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(1)
    return sh


def add_bg(slide):
    rect(slide, 0, 0, W, H, BG)


def accent_rail(slide):
    rect(slide, 0, 0, Inches(0.12), H, TEAL)


def footer(slide, label: str, rtl=False):
    rect(slide, 0, Inches(7.15), W, Inches(0.35), TEAL_DARK)
    box = slide.shapes.add_textbox(Inches(0.4), Inches(7.18), Inches(12.5), Inches(0.3))
    tf = box.text_frame
    tf.clear()
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r = p.add_run()
    text = f"{label}  ·  {PRESENTER}  ·  {OWNER}"
    r.text = ar(text) if rtl else text
    set_run(r, 10, False, WHITE, rtl=rtl)
    if rtl:
        rtl_frame(tf)


def heading(slide, title: str, subtitle: str | None, rtl=False):
    box = slide.shapes.add_textbox(Inches(0.45), Inches(0.28), Inches(12.4), Inches(0.95))
    tf = box.text_frame
    tf.word_wrap = True
    tf.clear()
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r = p.add_run()
    r.text = ar(title) if rtl else title
    set_run(r, 26, True, TEAL, rtl=rtl)
    if subtitle:
        p2 = tf.add_paragraph()
        p2.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
        p2.space_before = Pt(4)
        r2 = p2.add_run()
        r2.text = ar(subtitle) if rtl else subtitle
        set_run(r2, 13, False, MUTED, rtl=rtl)
    if rtl:
        rtl_frame(tf)


def body_bullets(slide, lines, left, top, width, height, rtl=False, size=15):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    tf.clear()
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
        p.space_after = Pt(8)
        r = p.add_run()
        if rtl:
            r.text = ar(f"{line}  •")
        else:
            r.text = f"•  {line}"
        set_run(r, size, False, INK, rtl=rtl)
    if rtl:
        rtl_frame(tf)


def picture(slide, name: str, left, top, max_w, max_h):
    path = CROPS / name
    if not path.exists():
        print("missing crop", name)
        return
    # white card behind
    from PIL import Image

    im = Image.open(path)
    iw, ih = im.size
    # fit inside max box
    scale = min(max_w / iw, max_h / ih)
    w = int(iw * scale)
    h = int(ih * scale)
    # center in box if needed — place at left/top given
    card = rect(
        slide,
        left - Inches(0.04),
        top - Inches(0.04),
        Emu(w) + Inches(0.08),
        Emu(h) + Inches(0.08),
        WHITE,
        LINE,
    )
    slide.shapes.add_picture(str(path), left, top, width=Emu(w), height=Emu(h))


def picture_fit(slide, name, left, top, width, height):
    """Place image fitted into fixed box (may letterbox via card)."""
    path = CROPS / name
    if not path.exists():
        print("missing crop", name)
        return
    from PIL import Image

    im = Image.open(path)
    iw, ih = im.size
    box_w = int(width)
    box_h = int(height)
    scale = min(box_w / iw, box_h / ih)
    w = int(iw * scale)
    h = int(ih * scale)
    # center inside the reserved box
    ox = left + Emu((box_w - w) // 2)
    oy = top + Emu((box_h - h) // 2)
    rect(slide, left, top, width, height, WHITE, LINE)
    slide.shapes.add_picture(str(path), ox, oy, width=Emu(w), height=Emu(h))


def split_slide(prs, title, subtitle, lines, image, rtl, footer_label, image_right=True):
    """Text + one cropped image."""
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    accent_rail(s)
    heading(s, title, subtitle, rtl=rtl)

    text_w = Inches(4.6)
    img_w = Inches(7.6)
    img_h = Inches(5.2)
    top = Inches(1.35)

    if rtl:
        # text on right, image on left
        body_bullets(s, lines, Inches(8.2), top, text_w, Inches(5.2), rtl=True, size=14)
        picture_fit(s, image, Inches(0.4), top, img_w, img_h)
    else:
        body_bullets(s, lines, Inches(0.4), top, text_w, Inches(5.2), rtl=False, size=14)
        picture_fit(s, image, Inches(5.3), top, img_w, img_h)

    footer(s, footer_label, rtl=rtl)
    return s


def dual_image_slide(prs, title, subtitle, lines, img_a, img_b, rtl, footer_label):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    accent_rail(s)
    heading(s, title, subtitle, rtl=rtl)
    top = Inches(1.3)
    if rtl:
        body_bullets(s, lines, Inches(0.4), top, Inches(12.5), Inches(1.0), rtl=True, size=14)
        picture_fit(s, img_a, Inches(0.4), Inches(2.4), Inches(6.1), Inches(4.3))
        picture_fit(s, img_b, Inches(6.8), Inches(2.4), Inches(6.1), Inches(4.3))
    else:
        body_bullets(s, lines, Inches(0.4), top, Inches(12.5), Inches(1.0), rtl=False, size=14)
        picture_fit(s, img_a, Inches(0.4), Inches(2.4), Inches(6.1), Inches(4.3))
        picture_fit(s, img_b, Inches(6.8), Inches(2.4), Inches(6.1), Inches(4.3))
    footer(s, footer_label, rtl=rtl)


def hero_image_slide(prs, title, subtitle, image, caption, rtl, footer_label):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    accent_rail(s)
    heading(s, title, subtitle, rtl=rtl)
    picture_fit(s, image, Inches(0.5), Inches(1.35), Inches(12.3), Inches(5.2))
    # caption strip
    rect(s, Inches(0.5), Inches(6.55), Inches(12.3), Inches(0.42), SOFT)
    box = s.shapes.add_textbox(Inches(0.65), Inches(6.58), Inches(12), Inches(0.35))
    tf = box.text_frame
    tf.clear()
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r = p.add_run()
    r.text = ar(caption) if rtl else caption
    set_run(r, 12, False, TEAL_DARK, rtl=rtl)
    if rtl:
        rtl_frame(tf)
    footer(s, footer_label, rtl=rtl)


def text_only(prs, title, subtitle, lines, rtl, footer_label):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    accent_rail(s)
    # soft panel
    rect(s, Inches(0.4), Inches(1.35), Inches(12.5), Inches(5.4), WHITE, LINE)
    heading(s, title, subtitle, rtl=rtl)
    body_bullets(s, lines, Inches(0.75), Inches(1.7), Inches(11.8), Inches(4.8), rtl=rtl, size=16)
    footer(s, footer_label, rtl=rtl)


def build(lang: str):
    rtl = lang == "ar"
    prs = new_prs()

    if lang == "en":
        t = {
            "foot": "GIS Admin Prototype",
            "title": "GIS Admin Prototype",
            "tag": "View · Manage · Log · Keep every variation",
            "by": f"Presented by {PRESENTER}",
            "own": f"Project owner: {OWNER}",
            "meta": "Interview demo · PostGIS + Next.js + Grafana · 2026",
            "need_t": "The need",
            "need_s": "Why this platform exists",
            "need": [
                "Client spatial data changes dynamically over time",
                "The company stores each delivery manually",
                "Must view, manage, log, and keep every variation",
                "Domain: drone survey footprints + laser/LiDAR-style layers",
            ],
            "approach_t": "Approach",
            "approach_s": "Web platform on a real spatial database",
            "approach": [
                "PostgreSQL + PostGIS as the system of record",
                "Next.js admin for map, history, and table operations",
                "Grafana optional for ops metrics on the same DB",
                "Honest fit: strong web skills, learning GIS hands-on",
            ],
            "arch_t": "Architecture",
            "arch_s": "One database · two interfaces",
            "arch": [
                "Client update → manual store → PostGIS",
                "Admin app (:3000): map + versions + DB browser",
                "Grafana (:3003): KPIs, deletes, added points, trends",
                "Docker Compose keeps the stack reproducible",
            ],
            "data_t": "Data model",
            "data_s": "How rows are stored in PostGIS",
            "data": [
                "survey_features — live geometries + attributes",
                "survey_variations — each manual store header",
                "survey_feature_versions — full historic snapshots",
                "change_events — what / where / when",
            ],
            "stats_t": "Dashboard · live stats",
            "stats_s": "Operational overview from PostGIS",
            "stats": [
                "Survey sites (footprints), scan points, open issues",
                "Latest variation number and timestamp",
                "Numbers update when data changes in the database",
            ],
            "map_t": "Dashboard · spatial view",
            "map_s": "Leaflet map on live GeoJSON from PostGIS",
            "map": [
                "Polygons = drone flight footprints",
                "Points = laser scan samples",
                "Colors encode workflow status",
            ],
            "feed_t": "Dashboard · change feed",
            "feed_s": "What changed · where · when",
            "feed": [
                "Every store appends a log entry",
                "Tracks adds, deletes, reshapes, attribute updates",
                "Same events power Grafana delete/add trackers",
            ],
            "hist_t": "Variation history",
            "hist_s": "Open an old store — the map shows that snapshot",
            "hist": [
                "No silent overwrite of previous states",
                "Historic mode loads survey_feature_versions",
                "Back to live returns to current survey_features",
            ],
            "sim_t": "Simulate client update",
            "sim_s": "Realistic mutations written into PostGIS",
            "sim": [
                "Randomly adds polygons or scan points",
                "Can delete features or reshape footprints",
                "Always creates a new variation + change event",
            ],
            "db_t": "Database tables",
            "db_s": "Browse and edit real PostGIS rows",
            "db": [
                "Switch tables: features, variations, versions, events",
                "Edit / Delete actions hit the database immediately",
                "Geometry edited as WKT text",
            ],
            "add_t": "Manual insert",
            "add_s": "Add row form for hands-on data entry",
            "add": [
                "Insert new features with attributes + WKT",
                "Useful to prove understanding of storage format",
                "Dashboard map refreshes from the same table",
            ],
            "g_kpi_t": "Grafana · KPIs",
            "g_kpi_s": "Same PostGIS, ops-focused numbers",
            "g_kpi": [
                "Polygon count, scan points, delete events, added points",
                "Refreshes every 10 seconds",
                "Complements — does not replace — the admin map",
            ],
            "g_fs_t": "Grafana · feature status",
            "g_fs_s": "Status breakdown as a clear bar chart",
            "g_fs": [
                "ready / processing / review / issue",
                "Built from survey_features SQL",
                "Easy to explain in an interview walkthrough",
            ],
            "g_del_t": "Grafana · deleted rows tracker",
            "g_del_s": "Audit trail of deletions from change_events",
            "g_del": [
                "Filters log lines containing Deleted",
                "Shows time, description, location, feature id",
                "Pairs with Simulate delete actions",
            ],
            "g_add_t": "Grafana · added points tracker",
            "g_add_s": "New scan points over time",
            "g_add": [
                "Tracks Added scan point events",
                "Confirms growth of laser sample coverage",
            ],
            "g_ds_t": "Grafana ↔ PostGIS connection",
            "g_ds_s": "PostgreSQL datasource on the Docker network",
            "g_ds": [
                "Host: postgis:5432",
                "Database: survey_gis",
                "Same credentials used by the Next.js API",
            ],
            "stack_t": "Stack",
            "stack_s": "What powers the demo",
            "stack": [
                "Next.js · React · TypeScript · Leaflet · Recharts",
                "PostgreSQL 16 + PostGIS (Docker)",
                "Grafana OSS (Docker) on port 3003",
                "docker compose up -d && npm run dev",
            ],
            "next_t": "Next steps in production",
            "next_s": "Beyond the interview prototype",
            "next": [
                "Authentication and operator roles",
                "Import UI for client file deliveries",
                "Stronger versioning policy + spatial indexes",
                "Keep Grafana for ops; use specialized viewers for heavy imagery",
            ],
            "close_t": "Thank you",
            "close": (
                "A local web platform on PostGIS that views, manages, logs, "
                "and keeps every variation — with room to grow GIS depth on the job."
            ),
            "close_sub": f"{PRESENTER}  ·  Owner: {OWNER}",
        }
    else:
        def A(s):  # identity — ar() applied at render
            return s

        t = {
            "foot": "نموذج إدارة GIS",
            "title": "نموذج أولي لإدارة نظم المعلومات الجغرافية",
            "tag": "عرض · إدارة · تسجيل · الاحتفاظ بكل نسخة",
            "by": f"تقديم: {PRESENTER}",
            "own": f"صاحب المشروع: {OWNER}",
            "meta": "عرض مقابلة · PostGIS + Next.js + Grafana · 2026",
            "need_t": "الاحتياج",
            "need_s": "لماذا نبني هذه المنصة",
            "need": [
                "بيانات العميل المكانية تتغير باستمرار",
                "الشركة تخزّن كل تسليم يدوياً",
                "يجب العرض والإدارة والتسجيل والاحتفاظ بكل نسخة",
                "السياق: مسارات درون + طبقات ليزر / شبيهة بـ LiDAR",
            ],
            "approach_t": "المنهجية",
            "approach_s": "منصة ويب فوق قاعدة مكانية حقيقية",
            "approach": [
                "PostgreSQL + PostGIS كمصدر الحقيقة",
                "واجهة Next.js للخريطة والتاريخ والجداول",
                "Grafana اختياري لمؤشرات التشغيل",
                "ملاءمة صادقة: قوة في الويب وتعلّم GIS عملياً",
            ],
            "arch_t": "البنية",
            "arch_s": "قاعدة واحدة · واجهتان",
            "arch": [
                "تحديث العميل → تخزين يدوي → PostGIS",
                "التطبيق (:3000): خريطة ونسخ ومتصفح جداول",
                "Grafana (:3003): مؤشرات وحذف وإضافات",
                "Docker Compose لبيئة قابلة للتكرار",
            ],
            "data_t": "نموذج البيانات",
            "data_s": "كيف تُخزَّن الصفوف في PostGIS",
            "data": [
                "survey_features — الأشكال الحية والسمات",
                "survey_variations — رأس كل تخزين يدوي",
                "survey_feature_versions — لقطات تاريخية كاملة",
                "change_events — ماذا / أين / متى",
            ],
            "stats_t": "لوحة التحكم · الإحصاءات",
            "stats_s": "نظرة تشغيلية من PostGIS",
            "stats": [
                "مواقع المسح ونقاط الليزر والمشكلات المفتوحة",
                "رقم آخر نسخة ووقتها",
                "الأرقام تتحدث مع تغيّر البيانات",
            ],
            "map_t": "لوحة التحكم · العرض المكاني",
            "map_s": "خريطة Leaflet من GeoJSON عبر PostGIS",
            "map": [
                "المضلعات = مسارات تحليق الدرون",
                "النقاط = عينات المسح بالليزر",
                "الألوان تمثّل حالة سير العمل",
            ],
            "feed_t": "لوحة التحكم · سجل التغييرات",
            "feed_s": "ماذا تغيّر · أين · ومتى",
            "feed": [
                "كل تخزين يضيف سطراً في السجل",
                "يتتبع الإضافة والحذف وإعادة التشكيل والتحديث",
                "نفس الأحداث تغذي متتبعات Grafana",
            ],
            "hist_t": "تاريخ النسخ",
            "hist_s": "افتح تخزيناً قديماً — الخريطة تعرض تلك اللقطة",
            "hist": [
                "لا استبدال صامت للحالات السابقة",
                "الوضع التاريخي يحمّل survey_feature_versions",
                "العودة للحي تعيد survey_features الحالي",
            ],
            "sim_t": "محاكاة تحديث العميل",
            "sim_s": "تغييرات واقعية تُكتب في PostGIS",
            "sim": [
                "إضافة مضلعات أو نقاط مسح عشوائياً",
                "حذف معالم أو تحريك المسارات",
                "دائماً نسخة جديدة + حدث تغيير",
            ],
            "db_t": "جداول قاعدة البيانات",
            "db_s": "تصفح وتعديل صفوف PostGIS الحقيقية",
            "db": [
                "التنقل بين الجداول الأربعة",
                "تعديل/حذف يصل فوراً لقاعدة البيانات",
                "الهندسة بصيغة WKT",
            ],
            "add_t": "إدراج يدوي",
            "add_s": "نموذج إضافة صف لإدخال البيانات",
            "add": [
                "إدراج معلم جديد مع السمات وWKT",
                "يثبت فهم طريقة التخزين",
                "الخريطة تتحدث من نفس الجدول",
            ],
            "g_kpi_t": "Grafana · المؤشرات",
            "g_kpi_s": "نفس PostGIS بأرقام تشغيلية",
            "g_kpi": [
                "عدد المضلعات والنقاط وأحداث الحذف والإضافة",
                "تحديث كل 10 ثوانٍ",
                "يكمل لوحة الإدارة ولا يستبدل الخريطة",
            ],
            "g_fs_t": "Grafana · حالة المعالم",
            "g_fs_s": "توزيع الحالات بمخطط أعمدة واضح",
            "g_fs": [
                "ready / processing / review / issue",
                "استعلام SQL من survey_features",
                "سهل الشرح أثناء المقابلة",
            ],
            "g_del_t": "Grafana · متتبع الصفوف المحذوفة",
            "g_del_s": "أثر تدقيقي للحذف من change_events",
            "g_del": [
                "تصفية السطور التي تحتوي Deleted",
                "يعرض الوقت والوصف والموقع والمعرّف",
                "يتوافق مع عمليات الحذف في المحاكاة",
            ],
            "g_add_t": "Grafana · متتبع النقاط المضافة",
            "g_add_s": "نقاط المسح الجديدة عبر الزمن",
            "g_add": [
                "يتتبع أحداث Added scan point",
                "يؤكد توسّع تغطية عينات الليزر",
            ],
            "g_ds_t": "ربط Grafana ↔ PostGIS",
            "g_ds_s": "مصدر PostgreSQL على شبكة Docker",
            "g_ds": [
                "المضيف: postgis:5432",
                "القاعدة: survey_gis",
                "نفس بيانات اعتماد واجهة Next.js",
            ],
            "stack_t": "المكدس التقني",
            "stack_s": "ما يشغّل العرض",
            "stack": [
                "Next.js · React · TypeScript · Leaflet · Recharts",
                "PostgreSQL 16 + PostGIS (Docker)",
                "Grafana OSS على المنفذ 3003",
                "docker compose up -d && npm run dev",
            ],
            "next_t": "الخطوات التالية في الإنتاج",
            "next_s": "ما بعد نموذج المقابلة",
            "next": [
                "مصادقة وأدوار للمشغّلين",
                "واجهة استيراد لملفات العميل",
                "سياسة إصدارات أوضح وفهارس مكانية",
                "Grafana للتشغيل · عارضات متخصصة للصور الثقيلة",
            ],
            "close_t": "شكراً لكم",
            "close": (
                "منصة ويب محلية على PostGIS للعرض والإدارة والتسجيل "
                "والاحتفاظ بكل نسخة — مع استعداد لتعميق مهارات GIS في العمل."
            ),
            "close_sub": f"{PRESENTER}  ·  صاحب المشروع: {OWNER}",
        }

    # ---- Title ----
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    rect(s, 0, 0, W, Inches(0.18), TEAL)
    rect(s, Inches(0.8), Inches(2.0), Inches(0.18), Inches(3.2), TEAL)
    box = s.shapes.add_textbox(Inches(1.3), Inches(2.1), Inches(10.5), Inches(3.5))
    tf = box.text_frame
    tf.word_wrap = True
    tf.clear()
    for i, (txt, size, bold, col) in enumerate(
        [
            (t["title"], 34, True, TEAL),
            (t["tag"], 18, False, INK),
            (t["by"], 15, False, MUTED),
            (t["own"], 15, False, MUTED),
            (t["meta"], 13, False, MUTED),
        ]
    ):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
        if i > 0:
            p.space_before = Pt(8 if i > 1 else 14)
        r = p.add_run()
        r.text = ar(txt) if rtl else txt
        set_run(r, size, bold, col, rtl=rtl)
    if rtl:
        rtl_frame(tf)
    footer(s, t["foot"], rtl=rtl)

    # ---- Text chapters ----
    text_only(prs, t["need_t"], t["need_s"], t["need"], rtl, t["foot"])
    text_only(prs, t["approach_t"], t["approach_s"], t["approach"], rtl, t["foot"])
    text_only(prs, t["arch_t"], t["arch_s"], t["arch"], rtl, t["foot"])
    text_only(prs, t["data_t"], t["data_s"], t["data"], rtl, t["foot"])

    # ---- App demo with crops ----
    split_slide(prs, t["stats_t"], t["stats_s"], t["stats"], "app-stats.png", rtl, t["foot"])
    split_slide(prs, t["map_t"], t["map_s"], t["map"], "app-map.png", rtl, t["foot"])
    split_slide(prs, t["feed_t"], t["feed_s"], t["feed"], "app-change-feed.png", rtl, t["foot"])
    dual_image_slide(
        prs,
        t["hist_t"],
        t["hist_s"],
        t["hist"],
        "app-historic-map.png",
        "app-variations-panel.png",
        rtl,
        t["foot"],
    )
    hero_image_slide(prs, t["sim_t"], t["sim_s"], "app-simulate-result.png", t["sim"][2], rtl, t["foot"])
    split_slide(prs, t["db_t"], t["db_s"], t["db"], "app-db-table.png", rtl, t["foot"])
    split_slide(prs, t["add_t"], t["add_s"], t["add"], "app-db-add-form.png", rtl, t["foot"])
    dual_image_slide(
        prs,
        "In-app charts" if not rtl else "المخططات داخل التطبيق",
        "Status breakdown + variations over time"
        if not rtl
        else "توزيع الحالات وتطور النسخ عبر الزمن",
        [
            "Status mix of footprints and scan points"
            if not rtl
            else "توزيع حالات المسارات ونقاط المسح",
            "Feature count grows with each stored variation"
            if not rtl
            else "عدد المعالم ينمو مع كل نسخة مخزّنة",
        ],
        "app-status-chart.png",
        "app-variations-chart.png",
        rtl,
        t["foot"],
    )

    # ---- Grafana ----
    split_slide(prs, t["g_kpi_t"], t["g_kpi_s"], t["g_kpi"], "grafana-kpis.png", rtl, t["foot"])
    split_slide(prs, t["g_fs_t"], t["g_fs_s"], t["g_fs"], "grafana-feature-status.png", rtl, t["foot"])
    dual_image_slide(
        prs,
        t["g_del_t"],
        t["g_del_s"],
        t["g_del"],
        "grafana-fs-delete-count.png",
        "grafana-fs-deleted-rows.png",
        rtl,
        t["foot"],
    )
    split_slide(prs, t["g_add_t"], t["g_add_s"], t["g_add"], "grafana-added-table.png", rtl, t["foot"])
    split_slide(prs, t["g_ds_t"], t["g_ds_s"], t["g_ds"], "grafana-datasource.png", rtl, t["foot"])

    text_only(prs, t["stack_t"], t["stack_s"], t["stack"], rtl, t["foot"])
    text_only(prs, t["next_t"], t["next_s"], t["next"], rtl, t["foot"])

    # Close
    s = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(s)
    rect(s, 0, 0, W, Inches(0.18), TEAL)
    rect(s, Inches(0.8), Inches(2.2), Inches(0.18), Inches(2.8), TEAL)
    box = s.shapes.add_textbox(Inches(1.3), Inches(2.3), Inches(10.5), Inches(3.2))
    tf = box.text_frame
    tf.word_wrap = True
    tf.clear()
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r = p.add_run()
    r.text = ar(t["close_t"]) if rtl else t["close_t"]
    set_run(r, 32, True, TEAL, rtl=rtl)
    p2 = tf.add_paragraph()
    p2.space_before = Pt(16)
    p2.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r2 = p2.add_run()
    r2.text = ar(t["close"]) if rtl else t["close"]
    set_run(r2, 17, False, INK, rtl=rtl)
    p3 = tf.add_paragraph()
    p3.space_before = Pt(18)
    p3.alignment = PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT
    r3 = p3.add_run()
    r3.text = ar(t["close_sub"]) if rtl else t["close_sub"]
    set_run(r3, 14, False, MUTED, rtl=rtl)
    if rtl:
        rtl_frame(tf)
    footer(s, t["foot"], rtl=rtl)

    name = (
        "GIS_Admin_Prototype_EN_FINAL.pptx"
        if lang == "en"
        else "GIS_Admin_Prototype_AR_FINAL.pptx"
    )
    out = ROOT / name
    prs.save(out)
    print("Wrote", out)
    return out


if __name__ == "__main__":
    build("en")
    build("ar")
