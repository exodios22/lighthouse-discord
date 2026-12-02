/**
 * @name LighthouseClasses
 * @author Lighthouse
 * @description One-off helper: lists the real Discord class names behind the theme's remaining "class contains…" selectors, so they can be replaced with exact class names (which cost the browser almost nothing). Reads class names from Discord's own stylesheets only: no messages, account data or tokens. Delete it after use.
 * @version 1.0.0
 */

// the word fragments lighthouse.css still matches with [class*='…'] / [class^='…']
const FRAGMENTS = ["name_", "overflow", "text-sm", "iconWrapper_", "avatar", "resizeHandle", "mosaicContainer", "grid", "userPopout",
    "roleCircle", "roleDot", "root_", "backdrop_", "focused", "separator_", "active", "scroller", "card_", "wrapper_",
    "controlSections", "tag_", "selected", "searchResult_", "header_", "username_", "notice_"];

module.exports = class LighthouseClasses {
    start() {
        this.timer = setTimeout(() => this.run(), 8000);
    }

    stop() {
        clearTimeout(this.timer);
    }

    getSettingsPanel() {
        const b = document.createElement("button");
        b.textContent = "Collect the class names again";
        b.style.cssText = "padding:8px 14px;border-radius:8px;border:none;cursor:pointer;font-weight:700;background:var(--brand-500,#5865f2);color:#fff";
        b.onclick = () => this.run();
        return b;
    }

    run() {
        const all = new Set();
        const walk = rules => {
            for (const r of rules) {
                if (r.selectorText) for (const m of r.selectorText.matchAll(/\.((?:\\.|[\w-])+)/g)) all.add(m[1].replace(/\\(.)/g, "$1"));
                if (r.cssRules) walk(r.cssRules);
            }
        };
        let sheets = 0;
        for (const sheet of document.styleSheets) {
            // Discord's own stylesheets only, not themes or plugins
            if (!sheet.href || !/^https:\/\/(canary\.|ptb\.)?discord\.com\/assets\//.test(sheet.href)) continue;
            try { walk(sheet.cssRules); sheets++; } catch (e) { /* unreadable sheet: skip */ }
        }

        const classes = {};
        for (const f of FRAGMENTS) classes[f] = [...all].filter(c => c.includes(f)).sort();
        const build = (() => { try { return window.GLOBAL_ENV && {release: window.GLOBAL_ENV.RELEASE_CHANNEL, version: window.GLOBAL_ENV.VERSION_HASH}; } catch (e) { return null; } })();
        const json = JSON.stringify({savedAt: new Date().toISOString(), build, sheets, total: all.size, classes}, null, 1);

        const fs = require("fs"), path = require("path");
        const base = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || "", "AppData", "Local");
        const out = path.join(base, "Discord", "lighthouse-re");
        fs.mkdirSync(out, {recursive: true});
        const file = path.join(out, "classes.json");
        fs.writeFileSync(file, json);
        BdApi.UI.showToast(`Lighthouse: saved ${all.size} class names from ${sheets} stylesheets to ${file}. You can turn this plugin off now.`, {type: "success", timeout: 10000});
    }
};
