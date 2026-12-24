// This code was written by AI (Claude) and is made only for testing and learning how AI works.

// Central list of every tool. Each tool file calls ToolRegistry.register({...}).
//
// Common tool fields:
//   id          unique string
//   name        label shown in the UI
//   group       'top' | 'filter' | 'brush'
//   kind        'mode'   - becomes the active tool (gets mouse/keyboard events)
//               'action' - runs once when clicked (run())
//               'hold'   - active while the button is held (press()/release())
//   icon, order, shortcut, description, section (top bar only)
//   settings    [{ key, label, type: 'range'|'select'|'color'|'checkbox', default, ... }]
//
// Tool files must not touch the DOM or p5 when they load; use init() for that.
const ToolRegistry = {
  tools: new Map(),
  groupSetups: {},

  // A group can add shared behavior to all its tools (e.g. filters get live preview).
  defineGroup(group, setup) {
    this.groupSetups[group] = setup;
  },

  register(def) {
    if (!def || !def.id || !def.group) {
      throw new Error('A tool needs at least an id and a group');
    }
    if (this.tools.has(def.id)) {
      throw new Error(`Tool "${def.id}" is registered twice`);
    }
    const tool = Object.assign(
      { name: def.id, icon: '•', order: 100, kind: 'mode', settings: [] },
      def
    );
    const setup = this.groupSetups[tool.group];
    if (setup) setup(tool);
    this.tools.set(tool.id, tool);
    return tool;
  },

  get(id) {
    return this.tools.get(id);
  },

  all() {
    return [...this.tools.values()];
  },

  byGroup(group) {
    return this.all()
      .filter(t => t.group === group)
      .sort((a, b) => a.order - b.order);
  },

  defaults(tool) {
    const values = {};
    for (const s of tool.settings) values[s.key] = s.default;
    return values;
  },
};
