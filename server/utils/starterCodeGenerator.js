const splitTopLevelArgs = (raw = '') => {
  const out = [];
  let current = '';
  let depth = 0;
  let inQuote = false;
  let quoteChar = '';

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const prev = i > 0 ? raw[i - 1] : '';

    if ((ch === '"' || ch === "'") && prev !== '\\') {
      if (!inQuote) {
        inQuote = true;
        quoteChar = ch;
      } else if (quoteChar === ch) {
        inQuote = false;
        quoteChar = '';
      }
      current += ch;
      continue;
    }

    if (!inQuote) {
      if (ch === '[' || ch === '{' || ch === '(') depth += 1;
      if (ch === ']' || ch === '}' || ch === ')') depth = Math.max(0, depth - 1);

      if (ch === ',' && depth === 0) {
        if (current.trim()) out.push(current.trim());
        current = '';
        continue;
      }
    }

    current += ch;
  }

  if (current.trim()) out.push(current.trim());
  return out;
};

const inferPrimitiveType = (token = '') => {
  const value = String(token).trim();
  if (!value) return 'string';

  if (/^(true|false)$/i.test(value)) return 'boolean';
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return 'string';
  }

  if (/^-?\d+$/.test(value)) {
    const asNumber = Number(value);
    return Number.isSafeInteger(asNumber) && Math.abs(asNumber) <= 2147483647 ? 'int' : 'long';
  }

  if (/^-?\d*\.\d+$/.test(value)) return 'double';

  if (/^-?\d+(\s+-?\d+)+$/.test(value)) return 'int[]';
  if (/^(true|false)(\s+(true|false))+$/i.test(value)) return 'boolean[]';

  if (/[a-zA-Z]/.test(value)) return 'string';

  return 'string';
};

const inferTypeFromToken = (token = '') => {
  const value = String(token).trim();
  if (!value) return 'string';

  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return 'int[]';

    const items = splitTopLevelArgs(inner);
    const inferredItemType = inferTypeFromToken(items[0]);

    if (inferredItemType.endsWith('[]')) return `${inferredItemType}[]`;
    if (['boolean', 'int', 'long', 'double', 'string'].includes(inferredItemType)) return `${inferredItemType}[]`;
    return 'object[]';
  }

  return inferPrimitiveType(value);
};

const mapToJavaType = (type = 'object') => {
  const mapping = {
    boolean: 'boolean',
    int: 'int',
    long: 'long',
    double: 'double',
    string: 'String',
    'boolean[]': 'boolean[]',
    'int[]': 'int[]',
    'long[]': 'long[]',
    'double[]': 'double[]',
    'string[]': 'String[]',
    'boolean[][]': 'boolean[][]',
    'int[][]': 'int[][]',
    'long[][]': 'long[][]',
    'double[][]': 'double[][]',
    'string[][]': 'String[][]'
  };

  return mapping[type] || 'String';
};

const mapToCppType = (type = 'object') => {
  const mapping = {
    boolean: 'bool',
    int: 'int',
    long: 'long long',
    double: 'double',
    string: 'string',
    'boolean[]': 'vector<bool>',
    'int[]': 'vector<int>',
    'long[]': 'vector<long long>',
    'double[]': 'vector<double>',
    'string[]': 'vector<string>',
    'boolean[][]': 'vector<vector<bool>>',
    'int[][]': 'vector<vector<int>>',
    'long[][]': 'vector<vector<long long>>',
    'double[][]': 'vector<vector<double>>',
    'string[][]': 'vector<vector<string>>'
  };

  return mapping[type] || 'string';
};

const getFirstInputTokens = (testCases = []) => {
  const first = testCases[0] && testCases[0].input;
  if (!first) return [];

  const raw = String(first).trim();
  if (!raw) return [];

  const lines = raw.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length > 1) return lines;

  return splitTopLevelArgs(raw);
};

const toFunctionName = (title = '') => {
  const words = String(title)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return 'solve';

  const normalized = words
    .slice(0, 4)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');

  return /^[a-zA-Z_$]/.test(normalized) ? normalized : `solve${normalized}`;
};

const inferArgNames = (fnName, argTypes = []) => {
  const lowerName = String(fnName || '').toLowerCase();
  const count = argTypes.length;

  if (count === 2 && argTypes[0] === 'string' && argTypes[1] === 'string') {
    if (lowerName.includes('anagram') || lowerName.includes('isomorphic')) return ['s', 't'];
    return ['first', 'second'];
  }

  if (count === 2 && argTypes[0] === 'int[]' && ['int', 'long', 'double'].includes(argTypes[1])) {
    if (lowerName.includes('two') && lowerName.includes('sum')) return ['nums', 'target'];
    return ['nums', 'target'];
  }

  if (count === 1) {
    const type = argTypes[0];
    if (type === 'int[]') return ['nums'];
    if (type === 'string') return ['s'];
    if (type === 'string[]') return ['strs'];
    if (type === 'boolean[]') return ['flags'];
    return ['input'];
  }

  return Array.from({ length: count }, (_, i) => `input${i + 1}`);
};

const inferReturnType = (testCases = []) => {
  const firstOutput = testCases[0] && testCases[0].output;
  if (firstOutput === undefined || firstOutput === null) return 'string';
  return inferTypeFromToken(String(firstOutput));
};

const buildStarterCode = (problem = {}) => {
  const topicsLower = (problem.topics || []).map((topic) => String(topic).toLowerCase());
  const isSqlProblem = topicsLower.some((topic) =>
    topic.includes('sql') ||
    topic.includes('join') ||
    topic.includes('subquer') ||
    topic.includes('normalization') ||
    topic.includes('query')
  );

  if (isSqlProblem) {
    return {
      sql: `${problem.solution || 'SELECT *\nFROM your_table\nWHERE condition;'}`
    };
  }

  const fnName = toFunctionName(problem.title);
  const inputTokens = getFirstInputTokens(problem.testCases || []);
  const argCount = Math.max(1, inputTokens.length || 1);
  const inferredArgTypes = Array.from({ length: argCount }, (_, i) => inferTypeFromToken(inputTokens[i] || ''));
  const argNames = inferArgNames(fnName, inferredArgTypes);
  const args = argNames.join(', ');
  const javaArgs = argNames
    .map((name, i) => `${mapToJavaType(inferredArgTypes[i])} ${name}`)
    .join(', ');
  const cppArgs = argNames
    .map((name, i) => `${mapToCppType(inferredArgTypes[i])} ${name}`)
    .join(', ');

  const returnType = inferReturnType(problem.testCases || []);
  const javaReturnType = mapToJavaType(returnType);
  const cppReturnType = mapToCppType(returnType);
  const javaDefaultReturn = javaReturnType === 'boolean'
    ? 'false'
    : javaReturnType === 'int' || javaReturnType === 'long' || javaReturnType === 'double'
      ? '0'
      : 'null';
  const cppDefaultReturn = cppReturnType === 'bool'
    ? 'false'
    : cppReturnType === 'int' || cppReturnType === 'long long' || cppReturnType === 'double'
      ? '0'
      : cppReturnType === 'string'
        ? '""'
        : '{}';

  return {
    javascript: `function ${fnName}(${args}) {\n  // Write your code here\n\n}`,
    python: `def ${fnName}(${args}):\n    # Write your code here\n    pass`,
    java: `class Solution {\n    public ${javaReturnType} ${fnName}(${javaArgs}) {\n        // Write your code here\n        return ${javaDefaultReturn};\n    }\n}`,
    cpp: `class Solution {\npublic:\n    ${cppReturnType} ${fnName}(${cppArgs}) {\n        // Write your code here\n        return ${cppDefaultReturn};\n    }\n};`
  };
};

const isGenericTemplate = (lang, code = '') => {
  if (!code) return true;
  if (/\barg\d+\b/.test(code)) return true;
  if (lang === 'java') return /public\s+Object\s+\w+\(|\(Object\s+arg\d+/m.test(code);
  if (lang === 'cpp') return /\bstring\s+\w+\(string\s+arg\d+/m.test(code);
  return false;
};

const withFixedStarterCode = (problem = {}) => {
  const generated = buildStarterCode(problem);
  const existing = problem.starterCode || {};

  const starterCode = { ...existing };
  Object.keys(generated).forEach((lang) => {
    if (!existing[lang] || isGenericTemplate(lang, existing[lang])) {
      starterCode[lang] = generated[lang];
    }
  });

  return {
    ...problem,
    starterCode
  };
};

module.exports = {
  buildStarterCode,
  withFixedStarterCode,
  isGenericTemplate
};
