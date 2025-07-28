import fs from 'fs';
import path from 'path';

const exportedDir = './exported';
const files = fs.readdirSync(exportedDir).filter(f => f.endsWith('.json'));

let allEntries: {group: string, variableName: string, sanitizedVariableName: string, rawValue: string, resolvedValue: string, type: string, scope: string[]}[] = [];

const groups = [
  {file: 'Typography.json', comment: 'typography', modes: 'single', selector: ':root', groupName: 'typography', vars: []},
  {file: 'shadcn_ui.json', comment: 'shadcn', modes: 'light-dark', selectorLight: ':root', selectorDark: '.dark', groupName: 'shadcn', varsLight: [], varsDark: []},
  {file: 'Tailwind Colors.json', comment: 'colors (tailwind)', modes: 'single', selector: ':root', groupName: 'colors-tailwind', vars: []},
  {file: 'Colors.json', comment: 'colors', modes: 'single', selector: ':root', groupName: 'colors', vars: []},
  {file: 'Tailwind Primitives.json', comment: 'primitives (tailwind)', modes: 'single', selector: ':root', groupName: 'primitives-tailwind', vars: []},
  {file: 'Primitives.json', comment: 'primitives', modes: 'single', selector: ':root', groupName: 'primitives', vars: []},
];

for (const file of files) {
  const json = JSON.parse(fs.readFileSync(path.join(exportedDir, file), 'utf8'));
  const modesMap = json.modes
  const modeIds = Object.keys(modesMap)
  const variables = json.variables

  const group = groups.find(g => g.file === file);
  if (!group) continue

  for (const varObj of variables) {
    const rawName = varObj.name;
    const sanitized = '--' + rawName.replace(/[ ,\/:]/g, '-');
    const type = varObj.type;
    const scopes = varObj.scopes || [];

    if (group.modes === 'light-dark') {
      const lightMode = modeIds[0];
      const darkMode = modeIds[1];
      const lightResolved = varObj.resolvedValuesByMode[lightMode];
      if (lightResolved) {
        const lightValue = getValue(type, lightResolved.resolvedValue, scopes);
        if (lightValue) {
          group.varsLight.push({name: sanitized, value: lightValue});
          allEntries.push({
            group: `${group.groupName}-light`,
            variableName: rawName,
            sanitizedVariableName: sanitized,
            rawValue: JSON.stringify(lightResolved.value),
            resolvedValue: lightValue,//JSON.stringify(lightResolved.resolvedValue),
            type,
            scope: scopes
          });
        }
      }
      const darkResolved = varObj.resolvedValuesByMode[darkMode];
      if (darkResolved) {
        const darkValue = getValue(type, darkResolved.resolvedValue, scopes);
        if (darkValue) {
          group.varsDark.push({name: sanitized, value: darkValue});
          allEntries.push({
            group: `${group.groupName}-dark`,
            variableName: rawName,
            sanitizedVariableName: sanitized,
            rawValue: JSON.stringify(darkResolved.value),
            resolvedValue: darkValue,//JSON.stringify(darkResolved.resolvedValue),
            type,
            scope: scopes
          });
        }
      }
    } else {
      const mode = modeIds[0];
      const resolved = varObj.resolvedValuesByMode[mode];
      if (resolved) {
        const value = getValue(type, resolved.resolvedValue, scopes);
        if (value) {
          group.vars.push({name: sanitized, value});
          allEntries.push({
            group: group.groupName,
            variableName: rawName,
            sanitizedVariableName: sanitized,
            rawValue: JSON.stringify(resolved.value),
            resolvedValue: value,//JSON.stringify(resolved.resolvedValue),
            type,
            scope: scopes
          });
        }
      }
    }
  }
}

const sortVars = (vars: {name: string, value: string}[]) => vars.sort((a, b) => a.name.localeCompare(b.name));

groups.forEach(g => {
  if (g.vars) sortVars(g.vars);
  if (g.varsLight) sortVars(g.varsLight);
  if (g.varsDark) sortVars(g.varsDark);
});

const blocks = [];
groups.forEach(g => {
  if (g.modes === 'single') {
    blocks.push(generateBlock(g.comment, g.selector, g.vars));
  } else {
    blocks.push(generateBlock(g.comment, g.selectorLight, g.varsLight));
    blocks.push(generateBlock(g.comment, g.selectorDark, g.varsDark));
  }
});

const output = blocks.join('\n');
// console.log(output);
// console.log(allEntries);
fs.writeFileSync('../../website/src/styles/tokens.generated.scss', output);
fs.writeFileSync('../../website/src/constants/tokens.generated.json', JSON.stringify(allEntries, null, 2));

function getValue(type: string, val: any, scopes: string[]): string | null {
  if (type === 'COLOR') {
    const r255 = Math.round(val.r * 255);
    const g255 = Math.round(val.g * 255);
    const b255 = Math.round(val.b * 255);
    if (val.a === 1) {
      const rHex = r255.toString(16).padStart(2, '0');
      const gHex = g255.toString(16).padStart(2, '0');
      const bHex = b255.toString(16).padStart(2, '0');
      return `#${rHex}${gHex}${bHex}`;
    } else {
      const a = val.a.toFixed(2);
      return `rgba(${r255}, ${g255}, ${b255}, ${a})`;
    }
  } else if (type === 'FLOAT') {
    if (scopes.includes('OPACITY')) {
      return (val / 100).toFixed(2);
    } else if (scopes.includes('FONT_SIZE') || scopes.includes('LINE_HEIGHT') || scopes.includes('CORNER_RADIUS')) {
      return `${val}px`;
    } else {
      return `${val}`;
    }
  } else if (type === 'STRING') {
    return val.includes(' ') ? `"${val}"` : val;
  }
  return null;
}

function generateBlock(comment: string, selector: string, vars: {name: string, value: string}[]): string {
  if (vars.length === 0) return ''
  const lines = vars.map(v => `  ${v.name}: ${v.value};`)
  return `/* ${comment} */
${selector} {
${lines.join('\n')}
}
`
}
