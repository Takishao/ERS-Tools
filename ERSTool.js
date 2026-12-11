// ==UserScript==
// @name         ERS Tool
// @namespace    TUP
// @version      1.0
// @description  A lightweight userscript that helps view grades hidden from the main ERS Grades page by providing quick access to their available grades slip on both desktop and mobile devices.
// @match        https://ers.tup.edu.ph/aims/students/grades.php*
// @updateURL    https://raw.githubusercontent.com/Takishao/ERS-Tool/main/grades-viewer.user.js
// @downloadURL  https://raw.githubusercontent.com/Takishao/ERS-Tool/main/grades-viewer.user.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    "use strict";

    if (!location.pathname.endsWith("/grades.php")) return;

    const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;

    // iPads report themselves as Macs, hence the touch check
    const isPhoneOrTablet =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const icon = `
        <svg viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="56" fill="white" opacity=".06"/>
            <circle cx="60" cy="60" r="43" fill="white" opacity=".08"/>
            <g stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M37 33H72L86 47V91H37Z"/>
                <path d="M72 33V47H86"/>
                <path d="M47 58H75M47 68H75M47 78H64"/>
                <path d="M20 24L43 14L66 24L43 34Z"/>
                <path d="M28 28V38Q43 47 58 38V28"/>
                <path d="M66 24V38"/>
            </g>
        </svg>`;

    const shield = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
            <path d="m9 12 2 2 4-4"/>
        </svg>`;

    const css = `
        #tup-overlay {
            --bg: #fff;
            --text: #18181b;
            --muted: #71717a;
            --border: #e4e4e7;
            --accent: #800e20;

            position: fixed;
            inset: 0;
            z-index: 2147483647;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(15, 10, 12, .48);
            backdrop-filter: blur(7px);
            -webkit-backdrop-filter: blur(7px);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
            animation: tup-fade .2s ease;
        }
        #tup-overlay, #tup-overlay * { box-sizing: border-box; }

        .tup-modal {
            position: relative;
            width: 100%;
            max-width: 640px;
            display: grid;
            grid-template-columns: 210px minmax(0, 1fr);
            background: var(--bg);
            color: var(--text);
            border: 1px solid var(--border);
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 24px 80px rgba(0,0,0,.24);
            animation: tup-enter .3s cubic-bezier(.2,.8,.2,1);
        }

        /* red side panel (desktop only) */
        .tup-side {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 28px;
            color: white;
            background: linear-gradient(145deg, #a1263b, #620b1a);
        }
        .tup-side strong { font-size: 13px; letter-spacing: 2px; }
        .tup-side svg { width: 100%; height: auto; margin: 25px 0; }
        .tup-side span { font-size: 12px; line-height: 1.5; opacity: .85; }

        .tup-body { padding: 32px; text-align: left; }
        .tup-label {
            color: var(--accent);
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.8px;
            margin-bottom: 20px;
        }
        #tup-title {
            margin: 0 0 12px;
            color: var(--text);
            font-size: 29px;
            font-weight: 700;
            letter-spacing: -.9px;
            line-height: 1.2;
        }
        #tup-desc {
            margin: 0 0 22px;
            color: var(--muted);
            font-size: 14px;
            line-height: 1.65;
        }
        .tup-note {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 24px;
            color: var(--muted);
            font-size: 11px;
        }
        .tup-note svg { width: 16px; height: 16px; flex-shrink: 0; }

        .tup-btn {
            display: block;
            width: 100%;
            min-height: 46px;
            padding: 12px 16px;
            border: 0;
            border-radius: 10px;
            font-family: inherit;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background .18s, transform .18s;
        }
        .tup-ok { background: #800e20; color: white; }
        .tup-ok:hover { background: #a1263b; transform: translateY(-1px); }
        .tup-ok:active { transform: scale(.98); }
        .tup-later { margin-top: 8px; background: transparent; color: var(--muted); }
        .tup-later:hover { background: rgba(128,128,128,.08); }

        .tup-x {
            position: absolute;
            top: 14px;
            right: 14px;
            width: 30px;
            height: 30px;
            border: 0;
            border-radius: 8px;
            background: transparent;
            color: var(--muted);
            font-size: 21px;
            cursor: pointer;
        }
        .tup-x:hover { background: rgba(128,128,128,.1); }
        #tup-overlay button:focus-visible { outline: 3px solid #b96b78; outline-offset: 3px; }

        .tup-footer {
            grid-column: 1 / -1;
            display: flex;
            justify-content: space-between;
            padding: 14px 22px;
            border-top: 1px solid var(--border);
            color: var(--muted);
            font-size: 11px;
        }
        .tup-icon { display: none; }

        /* phones, tablets and narrow windows */
        #tup-overlay.small .tup-modal { display: block; max-width: 370px; }
        #tup-overlay.small .tup-side,
        #tup-overlay.small .tup-label { display: none; }
        #tup-overlay.small .tup-body { padding: 30px 24px 18px; text-align: center; }
        #tup-overlay.small #tup-title { font-size: 24px; }
        #tup-overlay.small .tup-note { justify-content: center; }
        #tup-overlay.small .tup-btn { min-height: 48px; }
        #tup-overlay.small .tup-footer { padding: 14px 18px; font-size: 10px; }
        #tup-overlay.small .tup-icon {
            display: flex;
            justify-content: center;
            align-items: center;
            width: 76px;
            height: 76px;
            margin: 0 auto 20px;
            border-radius: 22px;
            background: #800e20;
            color: white;
        }
        #tup-overlay.small .tup-icon svg { width: 62px; height: 62px; }

        #tup-reopen {
            position: fixed;
            right: 20px;
            bottom: max(24px, env(safe-area-inset-bottom));
            z-index: 2147483646;
            padding: 13px 20px;
            border: 0;
            border-radius: 50px;
            background: #800e20;
            color: white;
            font: 600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
            box-shadow: 0 5px 20px rgba(128,14,32,.3);
            cursor: pointer;
        }

        @keyframes tup-fade { from { opacity: 0; } }
        @keyframes tup-enter { from { opacity: 0; transform: translateY(12px) scale(.97); } }

        @media (prefers-color-scheme: dark) {
            #tup-overlay {
                --bg: #1c1c20;
                --text: #f4f4f5;
                --muted: #a1a1aa;
                --border: #333338;
                --accent: #ff9b9b;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            #tup-overlay, .tup-modal { animation: none; }
            .tup-btn { transition: none; }
        }
    `;

    // Pull what openslip() needs from the page
    function readPage() {
        const text = document.body.innerText;
        return {
            studentId: text.match(/TUPM-\d{2}-\d+/)?.[0],
            year: text.match(/SCHOOL YEAR\s+(\d{4})/i)?.[1],
            openslip: page.openslip
        };
    }

    function isReady({ studentId, year, openslip }) {
        return studentId && year && typeof openslip === "function";
    }

    function openSlip() {
        try {
            const data = readPage();
            if (!isReady(data)) {
                throw new Error("The ERS grades slip function is not ready. Please try again.");
            }

            data.openslip.call(page, data.studentId, data.year, "A", "Manila");
            addReopenButton();
        } catch (err) {
            showModal({
                title: "Unable to open grades slip",
                message: err.message,
                okText: "Try Again",
                onOk: askToView
            });
        }
    }

    function addReopenButton() {
        if (document.getElementById("tup-reopen")) return;

        const btn = document.createElement("button");
        btn.id = "tup-reopen";
        btn.type = "button";
        btn.textContent = "View Grades Slip";
        btn.onclick = () => {
            btn.remove();
            askToView();
        };
        document.body.appendChild(btn);
    }

    // Pass an empty laterText to hide the second button
    function showModal({ title, message, okText, laterText = "Maybe Later", onOk }) {
        document.getElementById("tup-overlay")?.remove();

        const lastFocused = document.activeElement;
        const oldOverflow = document.body.style.overflow;

        const overlay = document.createElement("div");
        overlay.id = "tup-overlay";
        if (isPhoneOrTablet || window.innerWidth < 760) {
            overlay.className = "small";
        }

        overlay.innerHTML = `
            <div class="tup-modal" role="dialog" aria-modal="true"
                 aria-labelledby="tup-title" aria-describedby="tup-desc">
                <aside class="tup-side" aria-hidden="true">
                    <strong>TUP / ERS</strong>
                    ${icon}
                    <span>Student Grades Viewer</span>
                </aside>

                <div class="tup-body">
                    <button type="button" class="tup-x" aria-label="Close">&times;</button>
                    <div class="tup-icon" aria-hidden="true">${icon}</div>
                    <div class="tup-label">ACADEMIC RECORDS</div>
                    <h2 id="tup-title"></h2>
                    <p id="tup-desc"></p>
                    <div class="tup-note">${shield} Uses your existing ERS session.</div>
                    <button type="button" class="tup-btn tup-ok"></button>
                    <button type="button" class="tup-btn tup-later"></button>
                </div>

                <div class="tup-footer">
                    <span>TUP Grades Viewer</span>
                    <span>Version 1.0</span>
                </div>
            </div>`;

        const find = (selector) => overlay.querySelector(selector);
        const ok = find(".tup-ok");
        const later = find(".tup-later");

        // textContent so error messages are never parsed as HTML
        find("#tup-title").textContent = title;
        find("#tup-desc").textContent = message;
        ok.textContent = okText;

        if (laterText) later.textContent = laterText;
        else later.remove();

        function close() {
            overlay.remove();
            document.body.style.overflow = oldOverflow;
            document.removeEventListener("keydown", onKey);
            if (lastFocused?.isConnected) lastFocused.focus();
        }

        function dismiss() {
            close();
            addReopenButton();
        }

        function onKey(e) {
            if (e.key === "Escape") {
                e.preventDefault();
                dismiss();
                return;
            }
            if (e.key !== "Tab") return;

            // keep keyboard focus inside the popup
            const buttons = overlay.querySelectorAll("button");
            const first = buttons[0];
            const last = buttons[buttons.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }

        ok.onclick = () => {
            close();
            onOk();
        };
        later.onclick = dismiss;
        find(".tup-x").onclick = dismiss;
        overlay.onclick = (e) => {
            if (e.target === overlay) dismiss();
        };

        document.addEventListener("keydown", onKey);
        document.body.appendChild(overlay);
        document.body.style.overflow = "hidden";
        ok.focus({ preventScroll: true });
    }

    function askToView() {
        showModal({
            title: "View your grades slip?",
            message: "Access your academic grades slip for the current school year.",
            okText: "View Grades Slip",
            onOk: openSlip
        });
    }

    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    // openslip() may load late, so check every 500ms for up to 30s
    let tries = 0;
    const timer = setInterval(() => {
        tries++;

        if (isReady(readPage())) {
            clearInterval(timer);
            askToView();
        } else if (tries >= 60) {
            clearInterval(timer);
            showModal({
                title: "Unable to load grades slip",
                message: "Please refresh the Grades page and try again.",
                okText: "Okay",
                laterText: "",
                onOk: addReopenButton
            });
        }
    }, 500);
})();