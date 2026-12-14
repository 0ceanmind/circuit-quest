// Blockly workspace dressed as Tinkercad's code panel.
import { Blockly, registerBlocks, TOOLBOX, THEME_DEF, CAT } from './defs.js';

let theme = null;

export class BlockEditor {
  constructor(host, { readOnly = false, toolbox = true, scale = 0.82 } = {}) {
    registerBlocks();
    if (!theme) theme = Blockly.Theme.defineTheme('circuitcity', THEME_DEF);
    this.host = host;
    this.ws = Blockly.inject(host, {
      toolbox: toolbox ? TOOLBOX : undefined,
      renderer: 'zelos',
      theme,
      readOnly,
      trashcan: !readOnly,
      sounds: false,
      zoom: { controls: true, startScale: scale, wheel: true, minScale: 0.4, maxScale: 1.6 },
      move: { scrollbars: true, drag: true, wheel: false },
      grid: { spacing: 26, length: 2, colour: '#17413c', snap: false },
    });
    if (toolbox) {
      this.ws.registerToolboxCategoryCallback('TC_VARIABLES', (ws) => {
        const out = [{ kind: 'button', text: 'Create variable', callbackKey: 'TC_NEW_VAR' }];
        const all = ws.getVariableMap ? ws.getVariableMap().getAllVariables() : ws.getAllVariables();
        for (const v of all) {
          out.push({ kind: 'block', type: 'tc_set_var', fields: { VAR: { id: v.getId() } }, inputs: { VALUE: { shadow: { type: 'tc_number', fields: { NUM: 0 } } } } });
          out.push({ kind: 'block', type: 'tc_get_var', fields: { VAR: { id: v.getId() } } });
        }
        return out;
      });
      this.ws.registerButtonCallback('TC_NEW_VAR', (b) => Blockly.Variables.createVariableButtonHandler(b.getTargetWorkspace(), null, ''));
    }
  }

  load(json) {
    Blockly.Events.disable();
    try {
      Blockly.serialization.workspaces.load(json, this.ws);
    } finally {
      Blockly.Events.enable();
    }
  }

  save() {
    return Blockly.serialization.workspaces.save(this.ws);
  }

  clear() {
    Blockly.Events.disable();
    this.ws.clear();
    Blockly.Events.enable();
  }

  highlight(id) {
    if (this._hl === id) return;
    this._hl = id;
    this.ws.highlightBlock(id || null);
  }

  resize() {
    Blockly.svgResize(this.ws);
  }

  category(name) {
    return this.ws.getToolbox()?.getToolboxItems().find((it) => it.getName && it.getName() === name);
  }

  openCategory(name) {
    const it = this.category(name);
    if (it) this.ws.getToolbox().setSelectedItem(it);
  }

  closeFlyout() {
    this.ws.getToolbox()?.clearSelection();
  }

  categoryPoint(name) {
    const it = this.category(name);
    const el = it?.getDiv?.();
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + Math.min(60, r.width / 2), y: r.top + r.height / 2 };
  }

  flyoutBlockPoint(type) {
    const fw = this.ws.getFlyout()?.getWorkspace();
    const b = fw?.getTopBlocks(false).find((x) => x.type === type);
    if (!b) return null;
    const r = b.getSvgRoot().getBoundingClientRect();
    return { x: r.left + 22, y: r.top + 16 };
  }

  // Screen point of the connection where a new block will attach.
  connectionPoint(parentId, rel) {
    if (!parentId) {
      // where guided programs start (see clearOfDrawer in the mission view)
      const p = Blockly.utils.svgMath.wsToScreenCoordinates(this.ws, new Blockly.utils.Coordinate(470, 40));
      return { x: p.x + 30, y: p.y + 14 };
    }
    const b = this.ws.getBlockById(parentId);
    if (!b) return null;
    const conn = rel === 'next' ? b.nextConnection : b.getInput(rel)?.connection;
    if (!conn) return null;
    const p = Blockly.utils.svgMath.wsToScreenCoordinates(this.ws, new Blockly.utils.Coordinate(conn.x, conn.y));
    return { x: p.x + 18, y: p.y + 10 };
  }

  blockRect(id) {
    const b = this.ws.getBlockById(id);
    return b ? b.getSvgRoot().getBoundingClientRect() : null;
  }

  // Inline SVG copy of the blocks, for the printed report
  exportSvg() {
    const canvas = this.ws.getCanvas();
    const bbox = canvas.getBBox();
    const svg = this.ws.getParentSvg().cloneNode(false);
    const defs = this.ws.getParentSvg().querySelector('defs')?.cloneNode(true);
    const c = canvas.cloneNode(true);
    c.removeAttribute('transform');
    // Bake the computed look into the copy so it renders the same outside the workspace.
    const src = canvas.querySelectorAll('*');
    const dst = c.querySelectorAll('*');
    src.forEach((el, i) => {
      const d = dst[i];
      if (!d || !(el instanceof SVGElement)) return;
      const cs = getComputedStyle(el);
      for (const p of ['fill', 'stroke', 'stroke-width', 'fill-opacity', 'opacity']) d.style.setProperty(p, cs.getPropertyValue(p));
      if (el.tagName === 'text' || el.tagName === 'tspan') for (const p of ['font-family', 'font-size', 'font-weight']) d.style.setProperty(p, cs.getPropertyValue(p));
    });
    if (defs) svg.appendChild(defs);
    svg.appendChild(c);
    svg.setAttribute('viewBox', `${bbox.x - 10} ${bbox.y - 10} ${bbox.width + 20} ${bbox.height + 20}`);
    svg.setAttribute('width', Math.round(bbox.width + 20));
    svg.setAttribute('height', Math.round(bbox.height + 20));
    svg.style.cssText = 'display:block;max-width:100%;height:auto;background:#0a1918';
    // Blockly's stylesheet targets .injectionDiv .blocklySvg, so keep that wrapper for field colours.
    return `<div class="injectionDiv blockexport">${svg.outerHTML}</div>`;
  }

  onChange(fn) {
    this.ws.addChangeListener(fn);
  }

  dispose() {
    this.ws.dispose();
  }
}

export { Blockly, CAT };
