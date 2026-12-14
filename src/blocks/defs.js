// Tinkercad-style blocks for Blockly: same wording and colour families as Tinkercad Circuits code blocks.
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';

Blockly.setLocale(En);

export const CAT = {
  output: '#2b8fe0',
  input: '#a05ad8',
  control: '#f0a52b',
  math: '#3fb950',
  variables: '#e0566a',
};

const DIGITAL = Array.from({ length: 14 }, (_, i) => [String(i), String(i)]);
const PWM = ['3', '5', '6', '9', '10', '11'].map((p) => [p, p]);
const ANALOG = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map((p) => [p, p]);

const defs = [
  // ---------- Output ----------
  { type: 'tc_set_pin', message0: 'set pin %1 to %2', args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL }, { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] }], previousStatement: null, nextStatement: null, style: 'output_blocks', tooltip: 'Make a digital pin 5 V (HIGH) or 0 V (LOW)' },
  {
    type: 'tc_set_rgb',
    message0: 'set RGB LED on pins red %1 green %2 blue %3 to %4',
    args0: [
      { type: 'field_dropdown', name: 'R', options: PWM },
      { type: 'field_dropdown', name: 'G', options: PWM },
      { type: 'field_dropdown', name: 'B', options: PWM },
      { type: 'field_dropdown', name: 'COLOR', options: [['Red', 'red'], ['Green', 'green'], ['Blue', 'blue'], ['Yellow', 'yellow'], ['Purple', 'purple'], ['White', 'white'], ['Off', 'off']] },
    ],
    previousStatement: null,
    nextStatement: null,
    style: 'output_blocks',
    tooltip: 'Mix a colour on an RGB LED',
  },
  { type: 'tc_servo', message0: 'rotate servo on pin %1 to %2 degrees', args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL }, { type: 'input_value', name: 'ANGLE', check: 'Number' }], inputsInline: true, previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_speaker', message0: 'play speaker on pin %1 with tone %2 Hz', args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL }, { type: 'input_value', name: 'TONE', check: 'Number' }], inputsInline: true, previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_speaker_off', message0: 'turn off speaker on pin %1', args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL }], previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_print_serial', message0: 'print to serial monitor %1 with %2', args0: [{ type: 'input_value', name: 'TEXT' }, { type: 'field_dropdown', name: 'NL', options: [['newline', 'newline'], ['no newline', 'none']] }], inputsInline: true, previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_lcd_pos', message0: 'set position on LCD 1 to column %1 row %2', args0: [{ type: 'field_number', name: 'COL', value: 0, min: 0, max: 15, precision: 1 }, { type: 'field_number', name: 'ROW', value: 0, min: 0, max: 1, precision: 1 }], previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_lcd_print', message0: 'print to LCD 1 %1', args0: [{ type: 'input_value', name: 'TEXT' }], inputsInline: true, previousStatement: null, nextStatement: null, style: 'output_blocks' },
  { type: 'tc_lcd_clear', message0: 'clear LCD 1', previousStatement: null, nextStatement: null, style: 'output_blocks' },

  // ---------- Input ----------
  { type: 'tc_read_digital', message0: 'read digital pin %1', args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL }], output: 'Number', style: 'input_blocks' },
  { type: 'tc_read_analog', message0: 'read analog pin %1', args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG }], output: 'Number', style: 'input_blocks' },
  {
    type: 'tc_read_ultrasonic',
    message0: 'read ultrasonic distance sensor',
    message1: 'on trigger pin %1 echo pin %2 in units %3',
    args1: [{ type: 'field_dropdown', name: 'TRIG', options: DIGITAL }, { type: 'field_dropdown', name: 'ECHO', options: DIGITAL }, { type: 'field_dropdown', name: 'UNIT', options: [['cm', 'cm'], ['inch', 'inch']] }],
    output: 'Number',
    style: 'input_blocks',
  },

  // ---------- Control ----------
  { type: 'tc_wait', message0: 'wait %1 %2', args0: [{ type: 'field_number', name: 'TIME', value: 1, min: 0 }, { type: 'field_dropdown', name: 'UNIT', options: [['secs', 'secs'], ['millisecs', 'millisecs']] }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'tc_repeat', message0: 'repeat %1 times', args0: [{ type: 'field_number', name: 'TIMES', value: 10, min: 0, precision: 1 }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'tc_repeat_while', message0: 'repeat while %1', args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'tc_if', message0: 'if %1 then', args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'tc_if_else', message0: 'if %1 then', args0: [{ type: 'input_value', name: 'COND', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], message2: 'else', message3: '%1', args3: [{ type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },

  // ---------- Math ----------
  { type: 'tc_compare', message0: '%1 %2 %3', args0: [{ type: 'input_value', name: 'A' }, { type: 'field_dropdown', name: 'OP', options: [['=', 'EQ'], ['≠', 'NEQ'], ['<', 'LT'], ['≤', 'LTE'], ['>', 'GT'], ['≥', 'GTE']] }, { type: 'input_value', name: 'B' }], inputsInline: true, output: 'Boolean', style: 'math_blocks' },
  { type: 'tc_logic', message0: '%1 %2 %3', args0: [{ type: 'input_value', name: 'A', check: 'Boolean' }, { type: 'field_dropdown', name: 'OP', options: [['and', 'AND'], ['or', 'OR']] }, { type: 'input_value', name: 'B', check: 'Boolean' }], inputsInline: true, output: 'Boolean', style: 'math_blocks' },
  { type: 'tc_arith', message0: '%1 %2 %3', args0: [{ type: 'input_value', name: 'A', check: 'Number' }, { type: 'field_dropdown', name: 'OP', options: [['+', 'ADD'], ['-', 'MINUS'], ['×', 'MULTIPLY'], ['÷', 'DIVIDE']] }, { type: 'input_value', name: 'B', check: 'Number' }], inputsInline: true, output: 'Number', style: 'math_blocks' },
  { type: 'tc_number', message0: '%1', args0: [{ type: 'field_number', name: 'NUM', value: 0 }], output: 'Number', style: 'math_blocks' },
  { type: 'tc_text', message0: '"%1"', args0: [{ type: 'field_input', name: 'TEXT', text: 'hello world' }], output: 'String', style: 'math_blocks' },
  { type: 'tc_highlow', message0: '%1', args0: [{ type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] }], output: 'Number', style: 'math_blocks' },

  // ---------- Variables ----------
  { type: 'tc_set_var', message0: 'set %1 to %2', args0: [{ type: 'field_variable', name: 'VAR', variable: 'item' }, { type: 'input_value', name: 'VALUE' }], inputsInline: true, previousStatement: null, nextStatement: null, style: 'variable_blocks' },
  { type: 'tc_get_var', message0: '%1', args0: [{ type: 'field_variable', name: 'VAR', variable: 'item' }], output: null, style: 'variable_blocks' },
];

let done = false;
export function registerBlocks() {
  if (done) return;
  done = true;
  Blockly.common.defineBlocks(Blockly.common.createBlockDefinitionsFromJsonArray(defs));
}

const shadowNum = (n) => ({ shadow: { type: 'tc_number', fields: { NUM: n } } });
const shadowTxt = (t) => ({ shadow: { type: 'tc_text', fields: { TEXT: t } } });

export const TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category', name: 'Output', colour: CAT.output, contents: [
        { kind: 'block', type: 'tc_set_pin', fields: { PIN: '13', STATE: 'HIGH' } },
        { kind: 'block', type: 'tc_set_rgb', fields: { R: '9', G: '10', B: '11', COLOR: 'red' } },
        { kind: 'block', type: 'tc_servo', fields: { PIN: '9' }, inputs: { ANGLE: shadowNum(90) } },
        { kind: 'block', type: 'tc_speaker', fields: { PIN: '8' }, inputs: { TONE: shadowNum(1000) } },
        { kind: 'block', type: 'tc_speaker_off', fields: { PIN: '8' } },
        { kind: 'block', type: 'tc_print_serial', inputs: { TEXT: shadowTxt('hello world') } },
        { kind: 'block', type: 'tc_lcd_pos' },
        { kind: 'block', type: 'tc_lcd_print', inputs: { TEXT: shadowTxt('hello world') } },
        { kind: 'block', type: 'tc_lcd_clear' },
      ],
    },
    {
      kind: 'category', name: 'Input', colour: CAT.input, contents: [
        { kind: 'block', type: 'tc_read_digital', fields: { PIN: '2' } },
        { kind: 'block', type: 'tc_read_analog', fields: { PIN: 'A0' } },
        { kind: 'block', type: 'tc_read_ultrasonic', fields: { TRIG: '9', ECHO: '10', UNIT: 'cm' } },
      ],
    },
    {
      kind: 'category', name: 'Control', colour: CAT.control, contents: [
        { kind: 'block', type: 'tc_wait', fields: { TIME: 1, UNIT: 'secs' } },
        { kind: 'block', type: 'tc_repeat', fields: { TIMES: 3 } },
        { kind: 'block', type: 'tc_repeat_while' },
        { kind: 'block', type: 'tc_if' },
        { kind: 'block', type: 'tc_if_else' },
      ],
    },
    {
      kind: 'category', name: 'Math', colour: CAT.math, contents: [
        { kind: 'block', type: 'tc_compare', fields: { OP: 'EQ' }, inputs: { A: shadowNum(0), B: shadowNum(0) } },
        { kind: 'block', type: 'tc_logic' },
        { kind: 'block', type: 'tc_arith', inputs: { A: shadowNum(0), B: shadowNum(0) } },
        { kind: 'block', type: 'tc_number' },
        { kind: 'block', type: 'tc_text' },
        { kind: 'block', type: 'tc_highlow' },
      ],
    },
    { kind: 'category', name: 'Variables', colour: CAT.variables, custom: 'TC_VARIABLES' },
  ],
};

// Which toolbox category holds a block type (the hand guide opens it)
export const CATEGORY_OF = {};
for (const cat of TOOLBOX.contents) for (const b of cat.contents || []) CATEGORY_OF[b.type] = cat.name;
CATEGORY_OF.tc_set_var = 'Variables';
CATEGORY_OF.tc_get_var = 'Variables';

// primary = block, secondary = shadow blocks, tertiary = empty slots and outlines (light, like Tinkercad)
const style = (p, s2, t) => ({ colourPrimary: p, colourSecondary: s2, colourTertiary: t });
export const THEME_DEF = {
  base: Blockly.Themes.Classic,
  blockStyles: {
    output_blocks: style(CAT.output, '#7bbdf2', '#d8ebfb'),
    input_blocks: style(CAT.input, '#c39be8', '#efe3fa'),
    control_blocks: style(CAT.control, '#f6c86f', '#fdf1d9'),
    math_blocks: style(CAT.math, '#82d48f', '#e0f5e4'),
    variable_blocks: style(CAT.variables, '#ee8f9d', '#fbe2e6'),
  },
  componentStyles: {
    workspaceBackgroundColour: '#0a1918',
    toolboxBackgroundColour: '#0c201e',
    toolboxForegroundColour: '#e9f1ec',
    flyoutBackgroundColour: '#102927',
    flyoutForegroundColour: '#e9f1ec',
    flyoutOpacity: 0.97,
    scrollbarColour: '#2d5953',
    insertionMarkerColour: '#c8ff5a',
    insertionMarkerOpacity: 0.5,
    cursorColour: '#c8ff5a',
  },
  fontStyle: { family: 'Barlow, sans-serif', weight: '600', size: 12.5 },
  startHats: false,
};

export { Blockly };
