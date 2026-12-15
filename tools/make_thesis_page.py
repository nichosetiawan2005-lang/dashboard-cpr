# Builds skripsi/index.html from test/index.html:
# the same dashboard, with its own saved data, and KA names hidden as KA-A, KA-B, ... (as in the thesis).
# Run again after test/index.html changes:  python3 tools/make_thesis_page.py
import os

page = open("test/index.html", encoding="utf-8").read()
anon = open("tools/anon.js", encoding="utf-8").read()
local_db = open("tools/local_db.js", encoding="utf-8").read()


def change(old, new):
    global page
    if page.count(old) != 1:
        raise SystemExit("Text not found exactly once: " + old[:60])
    page = page.replace(old, new)


# 1. own saved data and a banner
change('const STORE_PREFIX = "test/";', 'const STORE_PREFIX = "skripsi/";')
change('b.innerHTML = "<b>TEST VERSION</b> · separate from the live dashboard";',
       'b.innerHTML = "<b>THESIS VERSION</b> · the dashboard as discussed in the thesis · KA names are hidden (KA-A, KA-B, …) · no sign-in: uploaded data stays in this browser only";')

# no sign-in: the page does not use the online database; data is kept in this browser
change('const SB = !!(CONFIG.supabaseUrl && CONFIG.supabaseKey);', 'const SB = false;   // thesis version: no sign-in and no online database')
change("""  if (SB) {
    loadCode(); await checkAccess();
    DB = makeSupabaseDb(); renderAuth();
  } else {
    DB = null;
  }""", """  DB = await makeLocalDb();   // thesis version: data kept in this browser
  ACCESS = "admin"; IS_ADMIN = true;""")
# first visit (nothing stored yet): show the upload steps instead of "No data available yet"
change('if (!m) { renderSavedInfo(); renderQuality(); renderKa(); setStatus(""); return; }',
       'if (!m) { renderSavedInfo(); renderQuality(); renderKa(); setStatus(""); try { renderAll(); } catch (e) {} try { renderPicControl(); } catch (e) {} return; }')
change('document.title = "[TEST] " + document.title;', 'document.title = "[THESIS] " + document.title;')

# 2. every KA name shown on the page becomes its code
change('const kaLabel = (u) => (META.kaLabel && META.kaLabel[u]) || u || "–";',
       'const kaLabelReal = (u) => (META.kaLabel && META.kaLabel[u]) || u || "–";\n'
       'const kaLabel = (u) => (u ? anonKa(u) : "–");')
change('const av = el("span", { class: "avatar" }, name.charAt(0).toUpperCase());',
       'const av = el("span", { class: "avatar" }, name.split("-").pop().charAt(0).toUpperCase());')

# the two senders of a rework are shown together, as in the thesis
change('tile("Sent back by", "", "", `Purchasing Head HO ${fmtInt(list.reduce((a, r) => a + r.byH, 0))}× · Purchasing Director ${fmtInt(list.reduce((a, r) => a + r.byD, 0))}×`),',
       'tile("Sent back by", "", "", `HO Procurement Leadership ${fmtInt(list.reduce((a, r) => a + r.byH + r.byD, 0))}×`),')

# 3. approval steps: people become KA codes or "Approver", notes are not shown
change('async function loadSteps(cpr) {', 'async function loadStepsReal(cpr) {')
change('// run async jobs a few at a time',
       'async function loadSteps(cpr) {\n'
       '  const rows = await loadStepsReal(cpr);\n'
       '  return rows ? rows.map((x) => [x[0], x[1], anonPerson(x[2]), x[3], x[4], anonPerson(x[5]), anonPerson(x[6]), null, x[8] && /^\\s*\\[reject/i.test(x[8]) ? "[Reject]" : null, null]) : rows;\n'
       '}\n'
       '// run async jobs a few at a time')

# 4. the name-hiding code, placed just before the KA label so it is ready when the page starts
change('const kaLabelReal = ', anon + '\n' + local_db + '\nconst kaLabelReal = ')

os.makedirs("skripsi", exist_ok=True)
open("skripsi/index.html", "w", encoding="utf-8").write(page)
print("skripsi/index.html written")
