/**
 * Laravel Profiler Toolbar - Symfony-style Web Component
 * Faithful reproduction of the Symfony Web Debug Toolbar UX.
 */
class ProfilerToolbar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._collapsed = false;
    this._subRequests = [];
    this._data = null;
  }

  connectedCallback() {
    this._render();
    this._fetchData();
    this._interceptRequests();
  }

  async _fetchData() {
    const apiUrl = window.__PROFILER_API_URL__;
    if (!apiUrl) return;

    try {
      const res = await fetch(apiUrl, {
        headers: { "X-Profiler-Internal": "1" },
      });
      if (!res.ok) return;
      this._data = await res.json();
      this._updateDisplay();
    } catch (e) {
      // Silently fail - toolbar is non-critical
    }
  }

  _interceptRequests() {
    const self = this;
    const basePath = window.__PROFILER_BASE_PATH__ || "/_profiler";

    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      const response = await originalFetch.apply(this, args);
      try {
        const token = response.headers.get("X-Debug-Token");
        const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        if (token && !url.includes(basePath)) {
          self._addSubRequest(token, url, response.status);
        }
      } catch (e) {
        /* ignore */
      }
      return response;
    };

    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this._profilerUrl = url;
      return originalOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      this.addEventListener("load", function () {
        try {
          const token = this.getResponseHeader("X-Debug-Token");
          if (token && !this._profilerUrl?.includes(basePath)) {
            self._addSubRequest(token, this._profilerUrl, this.status);
          }
        } catch (e) {
          /* ignore */
        }
      });
      return originalSend.apply(this, args);
    };
  }

  _addSubRequest(token, url, status) {
    this._subRequests.unshift({ token, url, status, time: new Date() });
    if (this._subRequests.length > 10) this._subRequests.pop();
    this._updateSubRequests();
  }

  _updateSubRequests() {
    const container = this.shadowRoot.querySelector(
      ".sf-toolbar-ajax-requests",
    );
    if (!container) return;

    const badge = this.shadowRoot.querySelector(".sf-toolbar-ajax-badge");
    if (badge) {
      badge.textContent = this._subRequests.length;
      badge.style.display =
        this._subRequests.length > 0 ? "inline-flex" : "none";
    }

    if (this._subRequests.length === 0) {
      container.innerHTML =
        '<div class="sf-toolbar-info-piece"><span class="sf-toolbar-info-muted">No AJAX requests</span></div>';
      return;
    }

    container.innerHTML = this._subRequests
      .map(
        (r) => `
      <a href="${window.__PROFILER_BASE_PATH__}/${this._esc(r.token)}" target="_blank" class="sf-toolbar-ajax-item">
        <span class="sf-toolbar-status sf-toolbar-status-${Math.floor(r.status / 100)}xx">${r.status}</span>
        <span class="sf-toolbar-ajax-url">${this._esc(this._truncate(r.url, 50))}</span>
      </a>
    `,
      )
      .join("");
  }

  _esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  _updateAll(selector, updater) {
    this.shadowRoot.querySelectorAll(selector).forEach(updater);
  }

  _updateDisplay() {
    if (!this._data) return;
    const d = this._data;
    const c = d.collectors || {};

    // Status code
    const code = d.status_code || 200;
    const statusClass =
      "sf-toolbar-status sf-toolbar-status-" + Math.floor(code / 100) + "xx";
    this._updateAll('[data-sf="status"]', (el) => {
      el.textContent = code;
      if (el.classList.contains("sf-toolbar-status")) {
        el.className = statusClass;
      }
    });

    // Method
    this._updateAll('[data-sf="method"]', (el) => {
      el.textContent = d.method || "GET";
    });

    // Route
    this._updateAll('[data-sf="route"]', (el) => {
      const routeName = c.route?.name || c.request?.route?.name || "";
      el.textContent = routeName || this._truncate(d.url || "", 40);
    });

    // Time
    if (c.time) {
      const ms = c.time.duration_ms ?? c.time.duration ?? 0;
      this._updateAll('[data-sf="time-val"]', (el) => {
        el.textContent = ms.toFixed(0);
        const block = el.closest(".sf-toolbar-block");
        if (block) {
          block.classList.toggle("sf-toolbar-status-yellow", ms > 1000);
          block.classList.toggle("sf-toolbar-status-red", ms > 3000);
        }
      });
    }

    // Memory
    if (c.memory) {
      const bytes = c.memory.peak_memory_bytes || c.memory.peak_usage || 0;
      const mb = bytes / 1024 / 1024;
      this._updateAll('[data-sf="mem-val"]', (el) => {
        el.textContent = mb.toFixed(1);
        const block = el.closest(".sf-toolbar-block");
        if (block) {
          block.classList.toggle("sf-toolbar-status-yellow", mb > 50);
          block.classList.toggle("sf-toolbar-status-red", mb > 128);
        }
      });
    }

    // Queries
    if (c.query) {
      const count = c.query.total_count ?? c.query.count ?? 0;
      const slow = c.query.slow_count ?? 0;
      const dupes = c.query.duplicate_count ?? 0;
      this._updateAll('[data-sf="query-val"]', (el) => {
        el.textContent = count;
        const block = el.closest(".sf-toolbar-block");
        if (block) {
          block.classList.toggle(
            "sf-toolbar-status-yellow",
            slow > 0 || dupes > 0,
          );
          block.classList.toggle("sf-toolbar-status-red", slow > 5);
        }
      });

      const ms = c.query.total_time_ms ?? 0;
      this._updateAll('[data-sf="query-time"]', (el) => {
        el.textContent = ms.toFixed(1);
      });
    }

    // Logs
    if (c.log) {
      const count = c.log.total_count ?? c.log.count ?? 0;
      const errors = c.log.error_count ?? 0;
      this._updateAll('[data-sf="log-val"]', (el) => {
        el.textContent = count;
        const block = el.closest(".sf-toolbar-block");
        if (block) {
          block.classList.toggle("sf-toolbar-status-red", errors > 0);
          block.classList.toggle(
            "sf-toolbar-status-yellow",
            errors === 0 && count > 20,
          );
        }
      });

      this._updateAll('[data-sf="log-errors"]', (el) => {
        el.textContent = errors;
        el.style.display = errors > 0 ? "inline" : "none";
      });
    }
  }

  _truncate(str, len) {
    return str.length > len ? str.substring(0, len) + "\u2026" : str;
  }

  _render() {
    const token = window.__PROFILER_TOKEN__ || "";
    const profileUrl = window.__PROFILER_URL__ || "#";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          all: initial;
          display: block;
          position: fixed;
          bottom: 0; left: 0; right: 0;
          z-index: 99999;
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          font-size: 11px;
          line-height: 36px;
          direction: ltr;
        }

        /* ─── Color tokens ─── */
        :host {
          --sf-bg: #262626;
          --sf-bg-hover: #333;
          --sf-border: #171717;
          --sf-text: #e5e5e5;
          --sf-text-muted: #a3a3a3;
          --sf-green: #5eb43f;
          --sf-red: #e1244b;
          --sf-yellow: #fcd55f;
          --sf-yellow-text: #413101;
          --sf-link: #7eb8f7;
        }

        /* ─── Mini toolbar (collapsed state) ─── */
        .sf-minitoolbar {
          display: none;
          position: fixed;
          bottom: 4px;
          right: 4px;
          z-index: 100000;
          background: var(--sf-bg);
          border-radius: 4px;
          height: 34px;
          width: 34px;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 1px 4px rgba(0,0,0,0.4);
          transition: opacity 0.2s;
        }
        .sf-minitoolbar:hover {
          opacity: 0.9;
        }
        .sf-minitoolbar svg {
          width: 22px;
          height: 22px;
        }
        .sf-minitoolbar.visible {
          display: flex;
        }

        /* ─── Main toolbar ─── */
        .sf-toolbar {
          display: flex;
          align-items: center;
          background: var(--sf-bg);
          color: var(--sf-text);
          height: 36px;
          padding: 0;
          box-shadow: 0 -1px 0 var(--sf-border);
          position: relative;
        }
        .sf-toolbar.hidden {
          display: none;
        }

        /* ─── Toolbar blocks ─── */
        .sf-toolbar-block {
          display: flex;
          align-items: center;
          height: 36px;
          padding: 0 10px;
          gap: 5px;
          white-space: nowrap;
          position: relative;
          cursor: default;
          border-right: 1px solid rgba(255,255,255,0.06);
          transition: background 0.15s;
        }
        .sf-toolbar-block:hover {
          background: var(--sf-bg-hover);
        }

        /* Color status on blocks */
        .sf-toolbar-block.sf-toolbar-status-yellow {
          background: rgba(252,213,95,0.12);
        }
        .sf-toolbar-block.sf-toolbar-status-red {
          background: rgba(225,36,75,0.12);
        }

        /* ─── Toolbar elements ─── */
        .sf-toolbar-icon {
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .sf-toolbar-icon svg {
          width: 16px;
          height: 16px;
          opacity: 0.7;
        }

        .sf-toolbar-value {
          color: var(--sf-text);
          font-size: 12px;
          font-weight: 600;
        }

        .sf-toolbar-label {
          color: var(--sf-text-muted);
          font-size: 10px;
          margin-left: 1px;
        }

        /* ─── Status badges ─── */
        .sf-toolbar-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 1px 5px;
          border-radius: 3px;
          font-weight: 700;
          font-size: 11px;
          line-height: 16px;
          min-width: 20px;
          text-align: center;
        }
        .sf-toolbar-status-2xx { background: var(--sf-green); color: #fff; }
        .sf-toolbar-status-3xx { background: #6366f1; color: #fff; }
        .sf-toolbar-status-4xx { background: var(--sf-yellow); color: var(--sf-yellow-text); }
        .sf-toolbar-status-5xx { background: var(--sf-red); color: #fff; }

        /* ─── Block info dropdowns ─── */
        .sf-toolbar-info {
          display: none;
          position: absolute;
          bottom: 38px;
          left: 0;
          min-width: 220px;
          background: #1a1a1a;
          border: 1px solid #333;
          border-radius: 4px;
          box-shadow: 0 -4px 16px rgba(0,0,0,0.5);
          padding: 8px 0;
          z-index: 100001;
          font-size: 12px;
          line-height: 1.6;
        }
        .sf-toolbar-block:hover .sf-toolbar-info {
          display: block;
        }

        .sf-toolbar-info-piece {
          display: flex;
          justify-content: space-between;
          padding: 2px 12px;
          gap: 16px;
        }
        .sf-toolbar-info-piece b {
          color: var(--sf-text-muted);
          font-weight: 500;
          font-size: 11px;
        }
        .sf-toolbar-info-piece span {
          color: var(--sf-text);
          font-weight: 600;
          font-size: 11px;
          font-family: SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .sf-toolbar-info-muted {
          color: var(--sf-text-muted) !important;
          font-weight: 400 !important;
          font-style: italic;
        }

        /* ─── AJAX panel ─── */
        .sf-toolbar-ajax-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 3px 12px;
          text-decoration: none;
          color: var(--sf-text);
          transition: background 0.1s;
        }
        .sf-toolbar-ajax-item:hover {
          background: var(--sf-bg-hover);
        }
        .sf-toolbar-ajax-url {
          color: var(--sf-text-muted);
          font-size: 11px;
          font-family: SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .sf-toolbar-ajax-requests {
          max-height: 200px;
          overflow-y: auto;
        }

        .sf-toolbar-ajax-badge {
          display: none;
          align-items: center;
          justify-content: center;
          background: var(--sf-link);
          color: #000;
          border-radius: 8px;
          font-size: 9px;
          font-weight: 700;
          min-width: 14px;
          height: 14px;
          padding: 0 3px;
          line-height: 1;
        }

        /* ─── Right-side controls ─── */
        .sf-toolbar-right {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 0;
          height: 36px;
        }

        .sf-toolbar-link {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 0 12px;
          height: 36px;
          color: var(--sf-link);
          text-decoration: none;
          font-size: 11px;
          font-weight: 600;
          transition: background 0.15s;
        }
        .sf-toolbar-link:hover {
          background: var(--sf-bg-hover);
        }
        .sf-toolbar-link svg {
          width: 14px;
          height: 14px;
        }

        .sf-toolbar-close {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          background: none;
          border: none;
          color: var(--sf-text-muted);
          cursor: pointer;
          padding: 0;
          transition: background 0.15s, color 0.15s;
        }
        .sf-toolbar-close:hover {
          background: var(--sf-bg-hover);
          color: var(--sf-text);
        }
        .sf-toolbar-close svg {
          width: 14px;
          height: 14px;
        }
      </style>

      <!-- Mini toolbar: shown when collapsed (bottom-right icon) -->
      <div class="sf-minitoolbar" id="sfMini">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--sf-green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="M8 12h8M12 8v8"/>
        </svg>
      </div>

      <!-- Main toolbar -->
      <div class="sf-toolbar" id="sfToolbar">

        <!-- Status + Method -->
        <div class="sf-toolbar-block">
          <div class="sf-toolbar-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            <span class="sf-toolbar-status" data-sf="status">\u2026</span>
            <span class="sf-toolbar-value" data-sf="method">\u2026</span>
            <span class="sf-toolbar-ajax-badge">0</span>
          </div>
          <div class="sf-toolbar-info">
            <div class="sf-toolbar-info-piece">
              <b>Status</b>
              <span data-sf="status">\u2026</span>
            </div>
            <div class="sf-toolbar-info-piece">
              <b>Route</b>
              <span data-sf="route">\u2026</span>
            </div>
            <div class="sf-toolbar-ajax-requests" style="border-top: 1px solid #333; margin-top: 4px; padding-top: 4px;">
              <div class="sf-toolbar-info-piece"><span class="sf-toolbar-info-muted">No AJAX requests</span></div>
            </div>
          </div>
        </div>

        <!-- Time -->
        <div class="sf-toolbar-block">
          <div class="sf-toolbar-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span class="sf-toolbar-value" data-sf="time-val">\u2026</span>
            <span class="sf-toolbar-label">ms</span>
          </div>
          <div class="sf-toolbar-info">
            <div class="sf-toolbar-info-piece">
              <b>Total time</b>
              <span data-sf="time-val">\u2026</span>
            </div>
          </div>
        </div>

        <!-- Memory -->
        <div class="sf-toolbar-block">
          <div class="sf-toolbar-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M15 4v16M4 9h16M4 15h16"/></svg>
            <span class="sf-toolbar-value" data-sf="mem-val">\u2026</span>
            <span class="sf-toolbar-label">MiB</span>
          </div>
          <div class="sf-toolbar-info">
            <div class="sf-toolbar-info-piece">
              <b>Peak memory</b>
              <span data-sf="mem-val">\u2026</span>
            </div>
          </div>
        </div>

        <!-- Queries -->
        <div class="sf-toolbar-block">
          <div class="sf-toolbar-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
            <span class="sf-toolbar-value" data-sf="query-val">\u2026</span>
            <span class="sf-toolbar-label">in</span>
            <span class="sf-toolbar-value" data-sf="query-time">\u2026</span>
            <span class="sf-toolbar-label">ms</span>
          </div>
          <div class="sf-toolbar-info">
            <div class="sf-toolbar-info-piece">
              <b>DB queries</b>
              <span data-sf="query-val">\u2026</span>
            </div>
            <div class="sf-toolbar-info-piece">
              <b>Query time</b>
              <span data-sf="query-time">\u2026</span>
            </div>
          </div>
        </div>

        <!-- Logs -->
        <div class="sf-toolbar-block">
          <div class="sf-toolbar-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            <span class="sf-toolbar-value" data-sf="log-val">\u2026</span>
            <span class="sf-toolbar-label">logs</span>
            <span class="sf-toolbar-status sf-toolbar-status-5xx" data-sf="log-errors" style="display:none;font-size:10px"></span>
          </div>
          <div class="sf-toolbar-info">
            <div class="sf-toolbar-info-piece">
              <b>Log messages</b>
              <span data-sf="log-val">\u2026</span>
            </div>
            <div class="sf-toolbar-info-piece">
              <b>Errors</b>
              <span data-sf="log-errors">0</span>
            </div>
          </div>
        </div>

        <!-- Right side -->
        <div class="sf-toolbar-right">
          <a href="${this._esc(profileUrl)}" target="_blank" class="sf-toolbar-link" title="Open profiler">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            ${token.substring(0, 6)}
          </a>
          <button class="sf-toolbar-close" id="sfClose" title="Close toolbar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    `;

    const toolbar = this.shadowRoot.getElementById("sfToolbar");
    const mini = this.shadowRoot.getElementById("sfMini");
    const closeBtn = this.shadowRoot.getElementById("sfClose");

    // Close → show mini icon
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toolbar.classList.add("hidden");
      mini.classList.add("visible");
    });

    // Mini click → restore toolbar
    mini.addEventListener("click", () => {
      mini.classList.remove("visible");
      toolbar.classList.remove("hidden");
    });
  }
}

if (!customElements.get("profiler-toolbar")) {
  customElements.define("profiler-toolbar", ProfilerToolbar);
}
