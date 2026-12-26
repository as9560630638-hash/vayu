"""Scroll down past the hero and screenshot the racing scene."""
import sys
from playwright.sync_api import sync_playwright
from PIL import Image

URL = "http://localhost:3456"
sys.stdout.reconfigure(encoding="utf-8")

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(f"PageError: {exc}"))
    page.on("console", lambda msg:
            errors.append(f"[{msg.type}] {msg.text}") if msg.type == "error" else None)
    print("> Nav", URL)
    page.goto(URL, wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(2500)

    # Scroll down past the 100vh hero to land on Panel 1 of the racing section
    page.evaluate("window.scrollTo(0, window.innerHeight * 1.2)")
    page.wait_for_timeout(3000)
    page.screenshot(path="C:/pb projects/capsoft/vayudrifters/portal/racing_panel1.png", full_page=False)

    # Scroll to Panel 2
    page.evaluate("window.scrollTo(0, window.innerHeight * 2.2)")
    page.wait_for_timeout(3000)
    page.screenshot(path="C:/pb projects/capsoft/vayudrifters/portal/racing_panel2.png", full_page=False)

    # Scroll to Panel 3
    page.evaluate("window.scrollTo(0, window.innerHeight * 3.2)")
    page.wait_for_timeout(3000)
    page.screenshot(path="C:/pb projects/capsoft/vayudrifters/portal/racing_panel3.png", full_page=False)

    # Debug: get the sticky canvas position and panel 2 rect at the panel-2 scroll
    page.evaluate("window.scrollTo(0, window.innerHeight * 2.2)")
    page.wait_for_timeout(1000)
    info = page.evaluate("""
      () => {
        const canvas = document.querySelector('canvas');
        const panels = Array.from(document.querySelectorAll('[data-panel-idx]')).map(el => {
          const r = el.getBoundingClientRect();
          return { idx: el.dataset.panelIdx, top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) };
        });
        const canvasRect = canvas ? canvas.getBoundingClientRect() : null;
        const canvasInfo = canvas ? { top: Math.round(canvasRect.top), bottom: Math.round(canvasRect.bottom), w: Math.round(canvasRect.width), h: Math.round(canvasRect.height) } : null;
        return { panels, canvas: canvasInfo, scrollY: Math.round(window.scrollY) };
      }
    """)
    print("DBG", info)

    if errors:
        print("\n=== CONSOLE/PAGE ERRORS ===")
        for e in errors[:15]:
            print(" ", e)
    else:
        print("(no console errors)")

    browser.close()

for name in ("racing_panel1", "racing_panel2", "racing_panel3"):
    full = f"C:/pb projects/capsoft/vayudrifters/portal/{name}.png"
    prev = f"C:/pb projects/capsoft/vayudrifters/portal/{name}_preview.png"
    img = Image.open(full)
    img.resize((900, img.size[1] * 900 // img.size[0]), Image.LANCZOS).save(prev)
    print(f"Saved {name}.png + {name}_preview.png")
