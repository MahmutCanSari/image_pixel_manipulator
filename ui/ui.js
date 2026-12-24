// Builds the top bar, the tool lists and the settings panel from the registry.
// Nothing here knows about specific tools.
const UI = {
  buttons: new Map(), // tool id -> button element

  // Top bar sections, left to right.
  topSections: ['file', 'history', 'view'],

  init() {
    for (const tool of ToolRegistry.all()) {
      if (tool.init) tool.init();
    }
    this.buildTopBar();
    this.buildToolList('filter', document.getElementById('filter-list'));
    this.buildToolList('brush', document.getElementById('brush-list'));
    this.buildSettingsPanel();

    App.on('tool', () => {
      this.refreshActive();
      this.buildSettingsPanel();
    });
    App.on('panel', () => this.refreshPanelDynamic());
    App.on('history', () => this.refreshEnabled());
    App.on('image', () => {
      this.refreshEnabled();
      this.refreshPanelDynamic();
    });
    App.on('view', () => this.refreshZoomLabel());
    this.refreshEnabled();
    this.refreshZoomLabel();
  },

  title(tool) {
    return tool.shortcut ? `${tool.name} (${tool.shortcut})` : tool.name;
  },

  makeToolButton(tool, withLabel) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.title = this.title(tool);
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<span class="icon">${tool.icon}</span>` +
      (withLabel ? `<span class="label">${tool.name}</span>` : '');

    if (tool.kind === 'action') {
      btn.addEventListener('click', () => tool.run());
    } else if (tool.kind === 'hold') {
      const release = () => {
        if (btn.classList.contains('held')) {
          btn.classList.remove('held');
          tool.release();
        }
      };
      btn.addEventListener('pointerdown', e => {
        if (btn.disabled) return;
        e.preventDefault();
        btn.classList.add('held');
        tool.press();
      });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
    } else {
      btn.addEventListener('click', () => {
        // Clicking the active tool again goes back to the default tool.
        App.setTool(App.activeTool === tool ? App.defaultTool : tool.id);
      });
    }
    this.buttons.set(tool.id, btn);
    return btn;
  },

  buildTopBar() {
    const bar = document.getElementById('topbar');
    bar.innerHTML = '<div class="brand">Pixel Manipulator</div>';
    const tools = ToolRegistry.byGroup('top');
    const sections = [...this.topSections];
    for (const t of tools) if (!sections.includes(t.section)) sections.push(t.section);

    for (const name of sections) {
      const group = tools.filter(t => (t.section || 'view') === name);
      if (!group.length) continue;
      const sec = document.createElement('div');
      sec.className = 'top-section';
      for (const tool of group) {
        sec.appendChild(this.makeToolButton(tool, tool.showLabel));
        if (tool.id === 'zoom-out') sec.appendChild(this.makeZoomLabel());
      }
      bar.appendChild(sec);
    }
  },

  makeZoomLabel() {
    const z = document.createElement('button');
    z.id = 'zoom-label';
    z.className = 'zoom-label';
    z.title = 'Fit to screen';
    z.addEventListener('click', () => App.fitView());
    return z;
  },

  refreshZoomLabel() {
    const z = document.getElementById('zoom-label');
    if (z) z.textContent = App.hasImage() ? Math.round(View.zoom * 100) + '%' : '–';
  },

  buildToolList(group, container) {
    container.innerHTML = '';
    const tools = ToolRegistry.byGroup(group);
    if (!tools.length) {
      container.innerHTML = '<div class="empty">No tools yet</div>';
      return;
    }
    for (const tool of tools) container.appendChild(this.makeToolButton(tool, true));
  },

  refreshActive() {
    for (const [id, btn] of this.buttons) {
      btn.classList.toggle('active', App.activeTool && App.activeTool.id === id);
    }
  },

  // Tools can define enabled() -> bool; otherwise they need an image (except upload).
  refreshEnabled() {
    for (const [id, btn] of this.buttons) {
      const tool = ToolRegistry.get(id);
      const ok = tool.enabled ? tool.enabled() : App.hasImage();
      btn.disabled = !ok;
    }
  },

  // ---------- settings panel ----------
  buildSettingsPanel() {
    const panel = document.getElementById('settings-panel');
    const tool = App.activeTool;
    panel.innerHTML = '';
    if (!tool) return;

    const h = document.createElement('h2');
    h.textContent = tool.name;
    panel.appendChild(h);

    if (tool.description) {
      const d = document.createElement('p');
      d.className = 'description';
      d.textContent = tool.description;
      panel.appendChild(d);
    }

    const values = App.getSettings(tool.id);
    this.settingRows = [];
    for (const s of tool.settings) {
      const row = this.makeControl(tool, s, values);
      this.settingRows.push({ owner: tool, setting: s, row });
      panel.appendChild(row);
    }

    // A tool can show another tool's settings too (the filter brush shows its filter's).
    const linked = tool.linkedTool ? tool.linkedTool() : null;
    if (linked && linked.settings.length) {
      const sub = document.createElement('h3');
      sub.className = 'subheading';
      sub.textContent = `${linked.name} settings`;
      panel.appendChild(sub);
      const linkedValues = App.getSettings(linked.id);
      for (const s of linked.settings) {
        const row = this.makeControl(linked, s, linkedValues);
        this.settingRows.push({ owner: linked, setting: s, row });
        panel.appendChild(row);
      }
    }
    this.refreshVisibility();

    const info = document.createElement('p');
    info.className = 'info';
    info.id = 'panel-info';
    panel.appendChild(info);

    if (tool.panelButtons && tool.panelButtons.length) {
      const row = document.createElement('div');
      row.className = 'panel-buttons';
      this.panelButtonEls = tool.panelButtons.map(b => {
        const btn = document.createElement('button');
        btn.textContent = b.label;
        if (b.primary) btn.classList.add('primary');
        btn.addEventListener('click', () => b.run());
        row.appendChild(btn);
        return { def: b, el: btn };
      });
      panel.appendChild(row);
    } else {
      this.panelButtonEls = [];
    }
    this.refreshPanelDynamic();
  },

  // A setting can have showIf(values) -> bool, e.g. options for one brush mode only.
  // Each row is checked against the values of the tool it belongs to
  // (the active tool, or a linked tool such as the filter brush's filter).
  refreshVisibility() {
    for (const { owner, setting, row } of this.settingRows || []) {
      row.hidden = setting.showIf ? !setting.showIf(App.getSettings(owner.id)) : false;
    }
  },

  refreshPanelDynamic() {
    const tool = App.activeTool;
    const info = document.getElementById('panel-info');
    if (info) {
      const text = tool && tool.info ? tool.info() : '';
      info.textContent = text || '';
      info.hidden = !text;
    }
    for (const { def, el } of this.panelButtonEls || []) {
      el.disabled = def.enabled ? !def.enabled() : false;
    }
  },

  makeControl(tool, s, values) {
    const row = document.createElement('label');
    row.className = 'setting';
    const head = document.createElement('div');
    head.className = 'setting-head';
    head.innerHTML = `<span>${s.label || s.key}</span>`;
    row.appendChild(head);

    const set = v => {
      App.setSetting(tool.id, s.key, v);
      // rebuildPanel: the panel's contents depend on this setting.
      if (s.rebuildPanel) this.buildSettingsPanel();
      else this.refreshVisibility();
    };
    let input;

    if (s.type === 'range') {
      const out = document.createElement('span');
      out.className = 'value';
      const fmt = v => (s.unit ? v + s.unit : String(v));
      out.textContent = fmt(values[s.key]);
      head.appendChild(out);
      input = document.createElement('input');
      input.type = 'range';
      input.min = s.min;
      input.max = s.max;
      input.step = s.step || 1;
      input.value = values[s.key];
      input.addEventListener('input', () => {
        const v = Number(input.value);
        out.textContent = fmt(v);
        set(v);
      });
      // Double-click resets to default.
      input.addEventListener('dblclick', () => {
        input.value = s.default;
        out.textContent = fmt(s.default);
        set(s.default);
      });
    } else if (s.type === 'select') {
      input = document.createElement('select');
      // options can be a list or a function returning one (e.g. all registered filters).
      const options = typeof s.options === 'function' ? s.options() : s.options;
      for (const opt of options) {
        const o = document.createElement('option');
        const value = typeof opt === 'object' ? opt.value : opt;
        o.value = value;
        o.textContent = typeof opt === 'object' ? opt.label : opt;
        input.appendChild(o);
      }
      input.value = values[s.key];
      input.addEventListener('change', () => set(input.value));
    } else if (s.type === 'color') {
      input = document.createElement('input');
      input.type = 'color';
      input.value = values[s.key];
      input.addEventListener('input', () => set(input.value));
    } else if (s.type === 'checkbox') {
      row.classList.add('checkbox');
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!values[s.key];
      input.addEventListener('change', () => set(input.checked));
      head.prepend(input);
      return row;
    } else {
      throw new Error(`Unknown setting type "${s.type}" in tool "${tool.id}"`);
    }
    row.appendChild(input);
    return row;
  },
};
