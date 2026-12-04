/* global Zotero */

var PaperBadge = {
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
   * Parse "Badge: text" or "Badge: text | #rrggbb" from item's Extra field.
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
    pill.className = "paper-badge-pill";
    pill.textContent = badge.text;
    pill.title = `Paper Badge: ${badge.text}`;
    pill.style.backgroundColor = badge.color;
    pill.style.color = this.getContrastColor(badge.color);
    return pill;
  },

  injectStyles(window) {
    const doc = window.document;
    if (doc.getElementById("paper-badge-style")) return;
    const style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
    style.id = "paper-badge-style";
    style.textContent = `
      .paper-badge-pill {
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

      #paper-badge-backdrop {
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(0, 0, 0, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
      }

      #paper-badge-modal {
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

      #paper-badge-modal * {
        box-sizing: border-box;
      }

      #paper-badge-modal .pb-title {
        font-size: 14px;
        font-weight: 700;
        margin: 0 0 14px;
      }

      #paper-badge-modal .pb-row {
        margin-bottom: 14px;
      }

      #paper-badge-modal .pb-label {
        display: block;
        font-weight: 600;
        font-size: 12px;
        margin-bottom: 6px;
      }

      #paper-badge-modal .pb-input {
        width: 100%;
        padding: 7px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 13px;
        background: var(--material-pane, #ffffff);
        color: var(--fill-primary, #111827);
        outline: none;
      }

      #paper-badge-modal .pb-input:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
      }

      #paper-badge-modal .pb-hint {
        font-size: 11px;
        opacity: 0.65;
        margin-top: 4px;
      }

      #paper-badge-modal .pb-swatches {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        align-items: center;
      }

      #paper-badge-modal .pb-swatch {
        width: 22px;
        height: 22px;
        border-radius: 5px;
        cursor: pointer;
        border: 2px solid transparent;
        transition: transform 0.1s;
      }

      #paper-badge-modal .pb-swatch:hover {
        transform: scale(1.1);
      }

      #paper-badge-modal .pb-swatch.active {
        border-color: currentColor;
        box-shadow: 0 0 0 2px #ffffff inset;
      }

      #paper-badge-modal .pb-auto-btn {
        padding: 2px 8px;
        height: 22px;
        border-radius: 5px;
        border: 1px solid #94a3b8;
        background: transparent;
        color: inherit;
        font-size: 11px;
        cursor: pointer;
      }

      #paper-badge-modal .pb-auto-btn.active {
        border-color: #2563eb;
        color: #2563eb;
        font-weight: 600;
      }

      #paper-badge-modal .pb-color-picker {
        width: 24px;
        height: 24px;
        padding: 0;
        border: none;
        background: transparent;
        cursor: pointer;
      }

      #paper-badge-modal .pb-preview {
        display: flex;
        align-items: center;
        padding: 8px 10px;
        border: 1px solid rgba(128, 128, 128, 0.25);
        border-radius: 6px;
        background: rgba(128, 128, 128, 0.07);
        overflow: hidden;
        white-space: nowrap;
      }

      #paper-badge-modal .pb-preview-title {
        font-size: 12px;
        opacity: 0.78;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #paper-badge-modal .pb-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 16px;
      }

      #paper-badge-modal .pb-actions-right {
        display: flex;
        gap: 8px;
      }

      #paper-badge-modal .pb-btn {
        padding: 6px 14px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        border: 1px solid transparent;
      }

      #paper-badge-modal .pb-btn-primary {
        background: #2563eb;
        color: #ffffff;
      }

      #paper-badge-modal .pb-btn-primary:hover {
        background: #1d4ed8;
      }

      #paper-badge-modal .pb-btn-secondary {
        background: transparent;
        color: inherit;
        border-color: rgba(128, 128, 128, 0.4);
      }

      #paper-badge-modal .pb-btn-secondary:hover {
        background: rgba(128, 128, 128, 0.12);
      }

      #paper-badge-modal .pb-btn-danger {
        background: transparent;
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.45);
      }

      #paper-badge-modal .pb-btn-danger:hover {
        background: rgba(220, 38, 38, 0.1);
      }
    `;
    (doc.head || doc.documentElement).appendChild(style);
  },

  patchItemTree(window) {
    const state = this.patchedWindows.get(window) || {};
    if (state.patched) return;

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
      if (itemsView.tree && typeof itemsView.tree.invalidate === "function") {
        itemsView.tree.invalidate();
      }
    } catch (e) {
      Zotero.logError(e);
    }
  },

  addContextMenu(window) {
    const doc = window.document;
    const menu = doc.getElementById("zotero-itemmenu");
    if (!menu || doc.getElementById("paper-badge-menuitem")) return;

    const item = doc.createXULElement("menuitem");
    item.id = "paper-badge-menuitem";
    item.setAttribute("label", "设置论文绰号标记 (Paper Nickname)...");
    item.addEventListener("command", () => {
      this.openBadgeModal(window);
    });

    menu.appendChild(item);

    const onPopupShowing = () => {
      const selected = window.ZoteroPane ? window.ZoteroPane.getSelectedItems() : [];
      const hasRegular = selected.some((it) => it.isRegularItem && it.isRegularItem());
      item.hidden = !hasRegular;
    };
    menu.addEventListener("popupshowing", onPopupShowing);

    const state = this.patchedWindows.get(window) || {};
    state.onPopupShowing = onPopupShowing;
    this.patchedWindows.set(window, state);
  },

  removeContextMenu(window) {
    const doc = window.document;
    const menu = doc.getElementById("zotero-itemmenu");
    const item = doc.getElementById("paper-badge-menuitem");
    const state = this.patchedWindows.get(window);
    if (menu && state && state.onPopupShowing) {
      menu.removeEventListener("popupshowing", state.onPopupShowing);
    }
    if (item) item.remove();
    const backdrop = doc.getElementById("paper-badge-backdrop");
    if (backdrop) backdrop.remove();
    const style = doc.getElementById("paper-badge-style");
    if (style) style.remove();
  },

  /**
   * Non-blocking in-window HTML overlay modal (never freezes Zotero).
   */
  openBadgeModal(window) {
    const doc = window.document;
    const old = doc.getElementById("paper-badge-backdrop");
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
    backdrop.id = "paper-badge-backdrop";

    const modal = el("div");
    modal.id = "paper-badge-modal";

    const heading = el(
      "div",
      "pb-title",
      selected.length > 1
        ? `设置论文专属彩色绰号标记（已选 ${selected.length} 篇）`
        : "设置论文专属彩色绰号标记"
    );
    modal.appendChild(heading);

    // Row 1: Badge text input
    const row1 = el("div", "pb-row");
    row1.appendChild(el("label", "pb-label", "论文绰号（建议 2~6 字）"));
    const textInput = el("input", "pb-input");
    textInput.type = "text";
    textInput.placeholder = "例如：嗅觉、压感、sensor code、蒲公英";
    textInput.value = existing ? existing.text : "";
    row1.appendChild(textInput);
    row1.appendChild(
      el("div", "pb-hint", "存储在条目的 Extra 字段（Nickname: ...），不污染原生标签，支持云同步。")
    );
    modal.appendChild(row1);

    // Row 2: Color swatches
    const row2 = el("div", "pb-row");
    row2.appendChild(el("label", "pb-label", "标记颜色"));
    const swatches = el("div", "pb-swatches");

    const autoBtn = el("button", "pb-auto-btn", "自动");
    autoBtn.type = "button";
    autoBtn.title = "根据词语自动配色";
    swatches.appendChild(autoBtn);

    const swatchEls = [];
    for (const hex of this.PALETTE) {
      const sw = el("div", "pb-swatch");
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

    const colorPicker = el("input", "pb-color-picker");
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
    const row3 = el("div", "pb-row");
    row3.appendChild(el("label", "pb-label", "标题前预览效果"));
    const previewBox = el("div", "pb-preview");
    const previewPill = el("span", "paper-badge-pill");
    const previewTitle = el("span", "pb-preview-title", sampleTitle);
    previewBox.appendChild(previewPill);
    previewBox.appendChild(previewTitle);
    row3.appendChild(previewBox);
    modal.appendChild(row3);

    // Row 4: Action buttons
    const actions = el("div", "pb-actions");
    const clearBtn = el("button", "pb-btn pb-btn-danger", "清除绰号");
    clearBtn.type = "button";

    const actionsRight = el("div", "pb-actions-right");
    const cancelBtn = el("button", "pb-btn pb-btn-secondary", "取消");
    cancelBtn.type = "button";
    const saveBtn = el("button", "pb-btn pb-btn-primary", "保存");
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

function startup({ id, version, rootURI }) {
  PaperBadge.init({ id, version, rootURI });
  for (const win of Zotero.getMainWindows()) {
    PaperBadge.onMainWindowLoad(win);
  }
}

function onMainWindowLoad({ window }) {
  PaperBadge.onMainWindowLoad(window);
}

function onMainWindowUnload({ window }) {
  PaperBadge.onMainWindowUnload(window);
}

function shutdown() {
  for (const win of Zotero.getMainWindows()) {
    PaperBadge.onMainWindowUnload(win);
  }
}

function uninstall() {}
