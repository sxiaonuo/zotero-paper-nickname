/* global Zotero, APP_SHUTDOWN */

var PaperNickname = {
  id: null,
  version: null,
  rootURI: null,
  patchedWindows: new WeakMap(),

  PALETTE: [
    "#E11D48", // Rose
    "#EA580C", // Orange
    "#D97706", // Amber
    "#16A34A", // Green
    "#0D9488", // Teal
    "#0284C7", // Sky
    "#2563EB", // Blue
    "#4F46E5", // Indigo
    "#7C3AED", // Violet
    "#C026D3", // Fuchsia
    "#DB2777", // Pink
    "#475569", // Slate
  ],

  init({ id, version, rootURI }) {
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
  },

  /**
   * Parse "Nickname: text" / "Badge: text" (with optional "| #rrggbb") from item's Extra field.
   * Returns { text, color, isAutoColor } or null.
   */
  parseBadge(item) {
    if (!item || typeof item.getField !== "function") return null;
    if (typeof item.isRegularItem === "function" && !item.isRegularItem()) {
      return null;
    }
    let extra = "";
    try {
      extra = item.getField("extra") || "";
    } catch {
      return null;
    }
    if (!extra) return null;

    const lines = extra.split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*(?:Nickname|Badge)\s*[:：]\s*(.+?)\s*$/i);
      if (m) {
        const raw = m[1].trim();
        if (!raw) return null;
        const parts = raw.split(/\s*[|｜]\s*/);
        const text = parts[0].trim();
        if (!text) return null;
        let color = parts[1] ? parts[1].trim() : "";
        let isAutoColor = false;
        if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) {
          color = this.hashColor(text);
          isAutoColor = true;
        }
        return { text, color, isAutoColor };
      }
    }
    return null;
  },

  /**
   * Write or remove the Nickname line in item's Extra field (also cleans legacy Badge: lines).
   */
  async setBadge(item, text, color) {
    if (!item || typeof item.getField !== "function") return;
    const extra = item.getField("extra") || "";
    const lines = extra ? extra.split(/\r?\n/) : [];
    const filtered = lines.filter((l) => !/^\s*(?:Nickname|Badge)\s*[:：]/i.test(l));

    const cleanText = (text || "").trim();
    if (cleanText) {
      const cleanColor =
        color && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color.trim())
          ? color.trim()
          : "";
      const badgeLine = cleanColor
        ? `Nickname: ${cleanText} | ${cleanColor}`
        : `Nickname: ${cleanText}`;
      filtered.unshift(badgeLine);
    }

    item.setField("extra", filtered.join("\n"));
    await item.saveTx();
  },

  hashColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return this.PALETTE[hash % this.PALETTE.length];
  },

  getContrastColor(hex) {
    let c = hex.replace("#", "");
    if (c.length === 3) {
      c = c
        .split("")
        .map((ch) => ch + ch)
        .join("");
    }
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 160 ? "#111827" : "#FFFFFF";
  },

  createBadgeElement(doc, badge) {
    const pill = doc.createElement("span");
    pill.className = "paper-nickname-pill";
    pill.textContent = badge.text;
    pill.title = `Paper Nickname: ${badge.text}`;
    pill.style.backgroundColor = badge.color;
    pill.style.color = this.getContrastColor(badge.color);
    return pill;
  },

  injectStyles(window) {
    const doc = window.document;
    const old = doc.getElementById("paper-nickname-style");
    if (old) old.remove();
    const style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
    style.id = "paper-nickname-style";
    style.textContent = `
      .paper-nickname-pill {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        padding: 0 6px;
        margin-right: 6px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: 600;
        line-height: 16px;
        height: 16px;
        max-width: 140px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        vertical-align: middle;
        letter-spacing: 0.01em;
        box-shadow: 0 1px 1px rgba(0, 0, 0, 0.12);
      }

      #paper-nickname-backdrop {
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(0, 0, 0, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
      }

      #paper-nickname-modal {
        width: 390px;
        background: var(--material-background, #ffffff);
        color: var(--fill-primary, #1f2937);
        border: 1px solid var(--fill-quinary, #d1d5db);
        border-radius: 10px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
        padding: 18px 20px 16px;
        box-sizing: border-box;
        font-size: 13px;
      }

      #paper-nickname-modal * {
        box-sizing: border-box;
      }

      #paper-nickname-modal .pn-title {
        font-size: 14px;
        font-weight: 700;
        margin: 0 0 14px;
      }

      #paper-nickname-modal .pn-row {
        margin-bottom: 14px;
      }

      #paper-nickname-modal .pn-label {
        display: block;
        font-weight: 600;
        font-size: 12px;
        margin-bottom: 6px;
      }

      #paper-nickname-modal .pn-input {
        width: 100%;
        padding: 7px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 13px;
        background: var(--material-pane, #ffffff);
        color: var(--fill-primary, #111827);
        outline: none;
      }

      #paper-nickname-modal .pn-input:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
      }

      #paper-nickname-modal .pn-hint {
        font-size: 11px;
        opacity: 0.65;
        margin-top: 4px;
      }

      #paper-nickname-modal .pn-swatches {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        align-items: center;
      }

      #paper-nickname-modal .pn-swatch {
        width: 22px;
        height: 22px;
        border-radius: 5px;
        cursor: pointer;
        border: 2px solid transparent;
        transition: transform 0.1s;
      }

      #paper-nickname-modal .pn-swatch:hover {
        transform: scale(1.1);
      }

      #paper-nickname-modal .pn-swatch.active {
        border-color: currentColor;
        box-shadow: 0 0 0 2px #ffffff inset;
      }

      #paper-nickname-modal .pn-auto-btn {
        padding: 2px 8px;
        height: 22px;
        border-radius: 5px;
        border: 1px solid #94a3b8;
        background: transparent;
        color: inherit;
        font-size: 11px;
        cursor: pointer;
      }

      #paper-nickname-modal .pn-auto-btn.active {
        border-color: #2563eb;
        color: #2563eb;
        font-weight: 600;
      }

      #paper-nickname-modal .pn-color-picker {
        width: 24px;
        height: 24px;
        padding: 0;
        border: none;
        background: transparent;
        cursor: pointer;
      }

      #paper-nickname-modal .pn-preview {
        display: flex;
        align-items: center;
        padding: 8px 10px;
        border: 1px solid rgba(128, 128, 128, 0.25);
        border-radius: 6px;
        background: rgba(128, 128, 128, 0.07);
        overflow: hidden;
        white-space: nowrap;
      }

      #paper-nickname-modal .pn-preview-title {
        font-size: 12px;
        opacity: 0.78;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #paper-nickname-modal .pn-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 16px;
      }

      #paper-nickname-modal .pn-actions-right {
        display: flex;
        gap: 8px;
      }

      #paper-nickname-modal .pn-btn {
        padding: 6px 14px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        border: 1px solid transparent;
      }

      #paper-nickname-modal .pn-btn-primary {
        background: #2563eb;
        color: #ffffff;
      }

      #paper-nickname-modal .pn-btn-primary:hover {
        background: #1d4ed8;
      }

      #paper-nickname-modal .pn-btn-secondary {
        background: transparent;
        color: inherit;
        border-color: rgba(128, 128, 128, 0.4);
      }

      #paper-nickname-modal .pn-btn-secondary:hover {
        background: rgba(128, 128, 128, 0.12);
      }

      #paper-nickname-modal .pn-btn-danger {
        background: transparent;
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.45);
      }

      #paper-nickname-modal .pn-btn-danger:hover {
        background: rgba(220, 38, 38, 0.1);
      }
    `;
    (doc.head || doc.documentElement).appendChild(style);
  },

  patchItemTree(window) {
    const state = this.patchedWindows.get(window) || {};
    if (state.patched) {
      this.refreshTree(window);
      return;
    }

    const self = this;

    // Primary hook: ZoteroItemTreeRow.prototype.renderPrimaryCell (Zotero 7-10+)
    try {
      const itemTreeRowMod = window.require && window.require("zotero/itemTreeRow");
      const ZoteroItemTreeRow = itemTreeRowMod && itemTreeRowMod.ZoteroItemTreeRow;
      if (ZoteroItemTreeRow && ZoteroItemTreeRow.prototype.renderPrimaryCell) {
        const origRenderPrimaryCell = ZoteroItemTreeRow.prototype.renderPrimaryCell;
        state.ZoteroItemTreeRow = ZoteroItemTreeRow;
        state.origRenderPrimaryCell = origRenderPrimaryCell;

        ZoteroItemTreeRow.prototype.renderPrimaryCell = function (index, data, column) {
          const cell = origRenderPrimaryCell.apply(this, arguments);
          try {
            const badge = self.parseBadge(this.ref);
            if (badge && cell) {
              const doc = cell.ownerDocument || window.document;
              const pill = self.createBadgeElement(doc, badge);
              const textSpan = cell.querySelector(".cell-text");
              if (textSpan) {
                cell.insertBefore(pill, textSpan);
              } else {
                cell.prepend(pill);
              }
            }
          } catch (e) {
            Zotero.logError(e);
          }
          return cell;
        };

        state.patched = true;
        this.patchedWindows.set(window, state);
        this.refreshTree(window);
        return;
      }
    } catch (e) {
      Zotero.logError(e);
    }

    // Fallback hook: ItemTree.prototype._renderCell
    try {
      const itemsView = window.ZoteroPane && window.ZoteroPane.itemsView;
      const proto = itemsView && Object.getPrototypeOf(itemsView);
      if (proto && proto._renderCell) {
        const origRenderCell = proto._renderCell;
        state.itemTreeProto = proto;
        state.origRenderCell = origRenderCell;

        proto._renderCell = function (index, data, column, isFirstColumn) {
          const cell = origRenderCell.apply(this, arguments);
          try {
            if (column && (column.primary || column.dataKey === "title") && cell) {
              const row = this.getRow && this.getRow(index);
              const badge = row && self.parseBadge(row.ref);
              if (badge) {
                const doc = cell.ownerDocument || window.document;
                const pill = self.createBadgeElement(doc, badge);
                const textSpan = cell.querySelector(".cell-text");
                if (textSpan) {
                  cell.insertBefore(pill, textSpan);
                } else {
                  cell.prepend(pill);
                }
              }
            }
          } catch (e) {
            Zotero.logError(e);
          }
          return cell;
        };

        state.patched = true;
        this.patchedWindows.set(window, state);
        this.refreshTree(window);
      }
    } catch (e) {
      Zotero.logError(e);
    }
  },

  unpatchItemTree(window) {
    const state = this.patchedWindows.get(window);
    if (!state) return;
    if (state.ZoteroItemTreeRow && state.origRenderPrimaryCell) {
      state.ZoteroItemTreeRow.prototype.renderPrimaryCell = state.origRenderPrimaryCell;
    }
    if (state.itemTreeProto && state.origRenderCell) {
      state.itemTreeProto._renderCell = state.origRenderCell;
    }
    this.patchedWindows.delete(window);
    this.refreshTree(window);
  },

  refreshTree(window, itemIDs) {
    try {
      const itemsView = window.ZoteroPane && window.ZoteroPane.itemsView;
      if (!itemsView) return;
      if (typeof itemsView.invalidateRowCache === "function") {
        itemsView.invalidateRowCache(itemIDs || true);
      }
      if (itemsView.tree) {
        if (typeof itemsView.tree.invalidate === "function") {
          itemsView.tree.invalidate();
        }
        if (typeof itemsView.tree.render === "function") {
          itemsView.tree.render();
        }
      }
    } catch (e) {
      Zotero.logError(e);
    }
  },

  addContextMenu(window) {
    const doc = window.document;
    const menu = doc.getElementById("zotero-itemmenu");
    if (!menu) return;

    const existing = doc.getElementById("paper-nickname-menuitem");
    if (existing) existing.remove();

    const item = doc.createXULElement("menuitem");
    item.id = "paper-nickname-menuitem";
    item.setAttribute("label", "设置论文绰号标记 (Paper Nickname)...");
    item.addEventListener("command", () => {
      this.openBadgeModal(window);
    });

    menu.appendChild(item);

    const state = this.patchedWindows.get(window) || {};
    if (state.onPopupShowing) {
      menu.removeEventListener("popupshowing", state.onPopupShowing);
    }

    const onPopupShowing = () => {
      const selected = window.ZoteroPane ? window.ZoteroPane.getSelectedItems() : [];
      const hasRegular = selected.some((it) => it.isRegularItem && it.isRegularItem());
      item.hidden = !hasRegular;
    };
    menu.addEventListener("popupshowing", onPopupShowing);

    state.onPopupShowing = onPopupShowing;
    this.patchedWindows.set(window, state);
  },

  removeContextMenu(window) {
    const doc = window.document;
    const menu = doc.getElementById("zotero-itemmenu");
    const item = doc.getElementById("paper-nickname-menuitem");
    const state = this.patchedWindows.get(window);
    if (menu && state && state.onPopupShowing) {
      menu.removeEventListener("popupshowing", state.onPopupShowing);
    }
    if (item) item.remove();
    const backdrop = doc.getElementById("paper-nickname-backdrop");
    if (backdrop) backdrop.remove();
    const style = doc.getElementById("paper-nickname-style");
    if (style) style.remove();
  },

  openBadgeModal(window) {
    const doc = window.document;
    const old = doc.getElementById("paper-nickname-backdrop");
    if (old) old.remove();

    const selected = window.ZoteroPane
      ? window.ZoteroPane.getSelectedItems().filter((it) => it.isRegularItem && it.isRegularItem())
      : [];
    if (!selected.length) return;

    const existing = selected.length === 1 ? this.parseBadge(selected[0]) : null;
    const sampleTitle =
      (selected[0].getDisplayTitle && selected[0].getDisplayTitle()) ||
      "Sample Paper Title";

    let selectedColor = existing && !existing.isAutoColor ? existing.color : "";
    const HTML_NS = "http://www.w3.org/1999/xhtml";
    const el = (tag, cls, text) => {
      const node = doc.createElementNS(HTML_NS, tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    const backdrop = el("div");
    backdrop.id = "paper-nickname-backdrop";

    const modal = el("div");
    modal.id = "paper-nickname-modal";

    const heading = el(
      "div",
      "pn-title",
      selected.length > 1
        ? `设置论文专属彩色绰号标记（已选 ${selected.length} 篇）`
        : "设置论文专属彩色绰号标记"
    );
    modal.appendChild(heading);

    // Row 1: Nickname text input
    const row1 = el("div", "pn-row");
    row1.appendChild(el("label", "pn-label", "论文绰号（建议 2~6 字）"));
    const textInput = el("input", "pn-input");
    textInput.type = "text";
    textInput.placeholder = "例如：嗅觉、压感、sensor code、蒲公英";
    textInput.value = existing ? existing.text : "";
    row1.appendChild(textInput);
    row1.appendChild(
      el("div", "pn-hint", "存储在条目的 Extra 字段（Nickname: ...），不污染原生标签，支持云同步。")
    );
    modal.appendChild(row1);

    // Row 2: Color swatches
    const row2 = el("div", "pn-row");
    row2.appendChild(el("label", "pn-label", "标记颜色"));
    const swatches = el("div", "pn-swatches");

    const autoBtn = el("button", "pn-auto-btn", "自动");
    autoBtn.type = "button";
    autoBtn.title = "根据词语自动配色";
    swatches.appendChild(autoBtn);

    const swatchEls = [];
    for (const hex of this.PALETTE) {
      const sw = el("div", "pn-swatch");
      sw.style.backgroundColor = hex;
      sw.title = hex;
      sw.addEventListener("click", () => {
        selectedColor = hex;
        colorPicker.value = hex;
        updatePreview();
      });
      swatches.appendChild(sw);
      swatchEls.push({ sw, hex });
    }

    const colorPicker = el("input", "pn-color-picker");
    colorPicker.type = "color";
    colorPicker.title = "自定义颜色";
    colorPicker.value = selectedColor || "#2563eb";
    colorPicker.addEventListener("input", () => {
      selectedColor = colorPicker.value;
      updatePreview();
    });
    swatches.appendChild(colorPicker);

    autoBtn.addEventListener("click", () => {
      selectedColor = "";
      updatePreview();
    });

    row2.appendChild(swatches);
    modal.appendChild(row2);

    // Row 3: Live preview
    const row3 = el("div", "pn-row");
    row3.appendChild(el("label", "pn-label", "标题前预览效果"));
    const previewBox = el("div", "pn-preview");
    const previewPill = el("span", "paper-nickname-pill");
    const previewTitle = el("span", "pn-preview-title", sampleTitle);
    previewBox.appendChild(previewPill);
    previewBox.appendChild(previewTitle);
    row3.appendChild(previewBox);
    modal.appendChild(row3);

    // Row 4: Action buttons
    const actions = el("div", "pn-actions");
    const clearBtn = el("button", "pn-btn pn-btn-danger", "清除绰号");
    clearBtn.type = "button";

    const actionsRight = el("div", "pn-actions-right");
    const cancelBtn = el("button", "pn-btn pn-btn-secondary", "取消");
    cancelBtn.type = "button";
    const saveBtn = el("button", "pn-btn pn-btn-primary", "保存");
    saveBtn.type = "button";

    actionsRight.appendChild(cancelBtn);
    actionsRight.appendChild(saveBtn);
    actions.appendChild(clearBtn);
    actions.appendChild(actionsRight);
    modal.appendChild(actions);

    backdrop.appendChild(modal);

    const updatePreview = () => {
      autoBtn.classList.toggle("active", !selectedColor);
      for (const { sw, hex } of swatchEls) {
        sw.classList.toggle("active", selectedColor.toLowerCase() === hex.toLowerCase());
      }
      const txt = textInput.value.trim();
      if (!txt) {
        previewPill.style.display = "none";
      } else {
        previewPill.style.display = "inline-flex";
        previewPill.textContent = txt;
        const bg = selectedColor || this.hashColor(txt);
        previewPill.style.backgroundColor = bg;
        previewPill.style.color = this.getContrastColor(bg);
      }
    };

    const close = () => {
      window.removeEventListener("keydown", onKeyDown, true);
      backdrop.remove();
    };

    const applyAndClose = async (text, color) => {
      close();
      try {
        const ids = [];
        for (const it of selected) {
          await this.setBadge(it, text, color);
          ids.push(it.id);
        }
        this.refreshTree(window, ids);
      } catch (e) {
        Zotero.logError(e);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "Enter" && doc.activeElement === textInput) {
        e.preventDefault();
        e.stopPropagation();
        applyAndClose(textInput.value.trim(), selectedColor);
      }
    };

    textInput.addEventListener("input", updatePreview);
    saveBtn.addEventListener("click", () => applyAndClose(textInput.value.trim(), selectedColor));
    clearBtn.addEventListener("click", () => applyAndClose("", ""));
    cancelBtn.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    window.addEventListener("keydown", onKeyDown, true);
    doc.documentElement.appendChild(backdrop);

    updatePreview();
    window.setTimeout(() => {
      textInput.focus();
      textInput.select();
    }, 0);
  },

  attachToWindow(window) {
    if (!window || window.closed) return;
    if (window.document && window.document.readyState !== "complete") {
      window.addEventListener(
        "load",
        () => {
          this.onMainWindowLoad(window);
        },
        { once: true }
      );
      return;
    }
    this.onMainWindowLoad(window);
  },

  onMainWindowLoad(window) {
    this.injectStyles(window);
    this.patchItemTree(window);
    this.addContextMenu(window);
  },

  onMainWindowUnload(window) {
    this.removeContextMenu(window);
    this.unpatchItemTree(window);
  },
};

function install() {}

async function startup({ id, version, resourceURI, rootURI }) {
  await Zotero.initializationPromise;
  PaperNickname.init({
    id,
    version,
    rootURI: rootURI || (resourceURI && resourceURI.spec),
  });
  for (const win of Zotero.getMainWindows()) {
    PaperNickname.attachToWindow(win);
  }
}

function onMainWindowLoad({ window }) {
  PaperNickname.attachToWindow(window);
}

function onMainWindowUnload({ window }) {
  PaperNickname.onMainWindowUnload(window);
}

function shutdown(data, reason) {
  if (typeof APP_SHUTDOWN !== "undefined" && reason === APP_SHUTDOWN) {
    return;
  }
  for (const win of Zotero.getMainWindows()) {
    PaperNickname.onMainWindowUnload(win);
  }
}

function uninstall() {}
