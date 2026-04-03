const axios = require('axios');
const { VM } = require('vm2');

// Judge0 language IDs
const LANGUAGE_IDS = {
  javascript: 63,
  python: 71,
  java: 62,
  cpp: 54,
  c: 50
};

const getJudge0Headers = () => {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (process.env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
    headers['X-RapidAPI-Host'] = process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com';
  }

  return headers;
};

// Security: Validate code for dangerous patterns
const validateCode = (code) => {
  // Check code length
  if (code.length > 10000) {
    return { valid: false, message: 'Code exceeds maximum length of 10000 characters' };
  }

  // Dangerous patterns to block
  const dangerousPatterns = [
    /require\s*\(\s*['"]child_process['"]\s*\)/gi,
    /require\s*\(\s*['"]fs['"]\s*\)/gi,
    /require\s*\(\s*['"]net['"]\s*\)/gi,
    /require\s*\(\s*['"]http['"]\s*\)/gi,
    /require\s*\(\s*['"]https['"]\s*\)/gi,
    /eval\s*\(/gi,
    /Function\s*\(/gi,
    /process\./gi,
    /__dirname/gi,
    /__filename/gi,
    /import\s+.*\s+from/gi
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(code)) {
      return { valid: false, message: 'Code contains potentially dangerous operations' };
    }
  }

  return { valid: true };
};

// Normalize output for comparison (trim whitespace, normalize line endings)
const normalizeOutput = (output) => {
  if (!output) return '';
  return output
    .toString()
    .trim()
    .replace(/\r\n/g, '\n')
    .replace(/\s+$/gm, '') // Remove trailing whitespace from each line
    .replace(/\n+$/, ''); // Remove trailing newlines
};

const normalizeSql = (query = '') => String(query || '')
  .toLowerCase()
  .replace(/--.*$/gm, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*;\s*$/g, '')
  .trim();

// Compare outputs with strict matching
const compareOutputs = (actual, expected) => {
  const normalizedActual = normalizeOutput(actual);
  const normalizedExpected = normalizeOutput(expected);

  // Numeric values like 2 and 2.0 should be considered equal.
  const actualNum = Number(normalizedActual);
  const expectedNum = Number(normalizedExpected);
  const bothNumeric = Number.isFinite(actualNum) && Number.isFinite(expectedNum);
  if (bothNumeric && Math.abs(actualNum - expectedNum) < 1e-9) {
    return true;
  }

  // Compare JSON structures when both outputs are valid JSON.
  try {
    const parsedActual = JSON.parse(normalizedActual);
    const parsedExpected = JSON.parse(normalizedExpected);
    if (JSON.stringify(parsedActual) === JSON.stringify(parsedExpected)) {
      return true;
    }
  } catch (_) {
    // Ignore JSON parsing failures and use exact string matching fallback.
  }
  
  // Exact match after normalization
  return normalizedActual === normalizedExpected;
};

const stripCodeFences = (code = '') => {
  if (!code) return '';
  return code
    .replace(/^```(?:\w+)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
};

const splitTopLevelArgs = (input) => {
  const args = [];
  let current = '';
  let depth = 0;
  let quote = '';
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (quote) {
      current += ch;
      if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        quote = '';
      }
      continue;
    }

    if (ch === '"' || ch === '\'') {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === '[' || ch === '{' || ch === '(') {
      depth += 1;
      current += ch;
      continue;
    }

    if (ch === ']' || ch === '}' || ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
      continue;
    }

    if (ch === ',' && depth === 0) {
      if (current.trim()) {
        args.push(current.trim());
      }
      current = '';
      continue;
    }

    current += ch;
  }

  if (current.trim()) {
    args.push(current.trim());
  }

  return args;
};

const parseToken = (token) => {
  const value = token.trim();

  if (!value.length) return '';

  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (value === 'undefined') return undefined;

  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return Number(value);
  }

  if (value.startsWith('"') || value.startsWith('[') || value.startsWith('{')) {
    try {
      return JSON.parse(value);
    } catch (_) {
      // Fallback to raw value.
    }
  }

  if (value.startsWith('\'') && value.endsWith('\'')) {
    return value.slice(1, -1);
  }

  return value;
};

const parseInputArgs = (input = '') => {
  const raw = String(input).trim();
  if (!raw) return [];

  const lines = raw.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length > 1) {
    return lines.map(parseToken);
  }

  const parts = splitTopLevelArgs(raw);
  if (parts.length > 1) {
    return parts.map(parseToken);
  }

  return [parseToken(raw)];
};

const extractFunctionCandidates = (code = '') => {
  const candidates = [];
  const push = (name) => {
    if (!name) return;
    if (!candidates.includes(name)) {
      candidates.push(name);
    }
  };

  const functionMatches = code.matchAll(/function\s+([a-zA-Z_$][\w$]*)\s*\(/g);
  for (const match of functionMatches) {
    push(match[1]);
  }

  const arrowMatches = code.matchAll(/(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*(?:async\s*)?\(?[^=]*\)?\s*=>/g);
  for (const match of arrowMatches) {
    push(match[1]);
  }

  return candidates;
};

const detectPythonFunctionName = (code = '') => {
  const match = code.match(/def\s+([a-zA-Z_][\w]*)\s*\(/);
  return match ? match[1] : null;
};

const hasJudge0Main = (code = '', language = 'javascript') => {
  const normalized = code || '';
  if (language === 'javascript') {
    return /process\.stdin|require\(['"]fs['"]\)/.test(normalized);
  }
  if (language === 'python') {
    return /if\s+__name__\s*==\s*['"]__main__['"]\s*:/.test(normalized);
  }
  if (language === 'java') {
    return /class\s+Main|public\s+static\s+void\s+main\s*\(/.test(normalized);
  }
  if (language === 'cpp') {
    return /int\s+main\s*\(/.test(normalized);
  }
  return false;
};

const buildJavaScriptHarness = (code) => {
  const sanitizedCode = stripCodeFences(code);
  const candidateFunctions = extractFunctionCandidates(sanitizedCode);
  const quotedCandidates = JSON.stringify(candidateFunctions);

  return `
const fs = require('fs');
${sanitizedCode}

const __candidateFunctions = ${quotedCandidates};

function __splitTopLevel(input) {
  const args = [];
  let current = '';
  let depth = 0;
  let quote = '';
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (quote) {
      current += ch;
      if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }

    if (ch === '"' || ch === '\\'') {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === '[' || ch === '{' || ch === '(') depth++;
    if (ch === ']' || ch === '}' || ch === ')') depth = Math.max(0, depth - 1);

    if (ch === ',' && depth === 0) {
      if (current.trim()) args.push(current.trim());
      current = '';
      continue;
    }

    current += ch;
  }

  if (current.trim()) args.push(current.trim());
  return args;
}

function __parseToken(token) {
  const value = token.trim();
  if (!value.length) return '';
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (/^-?\\d+(\\.\\d+)?$/.test(value)) return Number(value);
  if (value.startsWith('"') || value.startsWith('[') || value.startsWith('{')) {
    try { return JSON.parse(value); } catch (_) {}
  }
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
  return value;
}

function __parseInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed.length) return [];

  const lines = trimmed.split(/\\r?\\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > 1) return lines.map(__parseToken);

  const parts = __splitTopLevel(trimmed);
  if (parts.length > 1) return parts.map(__parseToken);
  return [__parseToken(trimmed)];
}

function __serialize(value) {
  if (value === undefined) return '';
  if (value === null) return 'null';
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'bigint') return String(value);
  try { return JSON.stringify(value); } catch (_) { return String(value); }
}

const __stdin = fs.readFileSync(0, 'utf8');
const __args = __parseInput(__stdin);
let __fn = null;

function __resolveCallable(name) {
  if (!name) return null;
  try {
    const ref = eval(name);
    if (typeof ref === 'function') return ref;
  } catch (_) {}

  if (typeof globalThis[name] === 'function') {
    return globalThis[name];
  }

  return null;
}

for (const __name of __candidateFunctions) {
  const __resolved = __resolveCallable(__name);
  if (__resolved) {
    __fn = __resolved;
    break;
  }
}

if (!__fn && typeof solve === 'function') {
  __fn = solve;
}

if (!__fn) {
  throw new Error('No callable function found in submission');
}

const __result = __fn(...__args);
if (__result !== undefined) {
  process.stdout.write(__serialize(__result));
}
`;
};

const buildPythonHarness = (code) => {
  const sanitizedCode = stripCodeFences(code);
  const functionName = detectPythonFunctionName(sanitizedCode) || 'solve';

  return `
import ast
import json
import sys

${sanitizedCode}

def __split_top_level(value):
    parts = []
    current = []
    depth = 0
    quote = None
    escaped = False

    for ch in value:
        if escaped:
            current.append(ch)
            escaped = False
            continue

        if quote:
            current.append(ch)
            if ch == '\\\\':
                escaped = True
            elif ch == quote:
                quote = None
            continue

        if ch in ('"', "'"):
            quote = ch
            current.append(ch)
            continue

        if ch in '([{':
            depth += 1
        elif ch in ')]}':
            depth = max(0, depth - 1)

        if ch == ',' and depth == 0:
            token = ''.join(current).strip()
            if token:
                parts.append(token)
            current = []
            continue

        current.append(ch)

    token = ''.join(current).strip()
    if token:
        parts.append(token)
    return parts

def __parse_token(token):
    value = token.strip()
    if not value:
        return ''
    if value == 'true':
        return True
    if value == 'false':
        return False
    if value == 'null':
        return None
    try:
        return ast.literal_eval(value)
    except Exception:
        return value

def __parse_input(raw):
    text = (raw or '').strip()
    if not text:
        return []

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if len(lines) > 1:
        return [__parse_token(line) for line in lines]

    parts = __split_top_level(text)
    if len(parts) > 1:
        return [__parse_token(part) for part in parts]
    return [__parse_token(text)]

def __serialize(value):
    if value is None:
        return 'null'
    if isinstance(value, bool):
        return 'true' if value else 'false'
    if isinstance(value, (list, dict, tuple)):
        return json.dumps(value, separators=(',', ':'))
    return str(value)

__raw = sys.stdin.read()
__args = __parse_input(__raw)
__fn = globals().get('${functionName}')

if not callable(__fn):
    raise Exception('No callable function found in submission')

__result = __fn(*__args)
if __result is not None:
    sys.stdout.write(__serialize(__result))
`;
};

const buildJavaHarness = (code) => {
  const sanitizedCode = stripCodeFences(code);

  return `
import java.io.*;
import java.util.*;
import java.lang.reflect.*;

${sanitizedCode}

public class Main {
    private static List<String> readLines() throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        List<String> lines = new ArrayList<>();
        String line;
        while ((line = br.readLine()) != null) {
            line = line.trim();
            if (!line.isEmpty()) lines.add(line);
        }
        return lines;
    }

    private static String trimQuotes(String value) {
        if (value == null) return "";
        String s = value.trim();
        if (s.length() >= 2 && ((s.charAt(0) == 34 && s.charAt(s.length() - 1) == 34) || (s.charAt(0) == 39 && s.charAt(s.length() - 1) == 39))) {
            return s.substring(1, s.length() - 1);
        }
        return s;
    }

    private static int[] parseIntArray(String raw) {
        String s = raw.trim();
        if (s.length() < 2) return new int[0];
        s = s.substring(1, s.length() - 1).trim();
        if (s.isEmpty()) return new int[0];
        String[] parts = s.split(",");
        int[] arr = new int[parts.length];
        for (int i = 0; i < parts.length; i++) arr[i] = Integer.parseInt(parts[i].trim());
        return arr;
    }

    private static long[] parseLongArray(String raw) {
        String s = raw.trim();
        if (s.length() < 2) return new long[0];
        s = s.substring(1, s.length() - 1).trim();
        if (s.isEmpty()) return new long[0];
        String[] parts = s.split(",");
        long[] arr = new long[parts.length];
        for (int i = 0; i < parts.length; i++) arr[i] = Long.parseLong(parts[i].trim());
        return arr;
    }

    private static String[] parseStringArray(String raw) {
        String s = raw.trim();
        if (s.length() < 2) return new String[0];
        s = s.substring(1, s.length() - 1).trim();
        if (s.isEmpty()) return new String[0];
        List<String> out = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuote = false;
        char quote = '\\0';
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (inQuote) {
                if (ch == quote) inQuote = false;
                else current.append(ch);
            } else if (ch == 34 || ch == 39) {
                inQuote = true;
                quote = ch;
            } else if (ch == ',') {
                out.add(current.toString().trim());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        out.add(current.toString().trim());
        return out.toArray(new String[0]);
    }

    private static Object convertArg(String raw, Class<?> type) {
        String value = raw == null ? "" : raw.trim();
        if (type == int.class || type == Integer.class) return Integer.parseInt(value);
        if (type == long.class || type == Long.class) return Long.parseLong(value);
        if (type == double.class || type == Double.class) return Double.parseDouble(value);
        if (type == boolean.class || type == Boolean.class) return value.equalsIgnoreCase("true");
        if (type == String.class) return trimQuotes(value);

        if (type.isArray()) {
            Class<?> component = type.getComponentType();
            if (component == int.class) return parseIntArray(value);
            if (component == long.class) return parseLongArray(value);
            if (component == String.class) return parseStringArray(value);
        }

        return value;
    }

    private static String serialize(Object value) {
        if (value == null) return "null";
        if (value instanceof Boolean) return ((Boolean) value) ? "true" : "false";
        if (value instanceof String) return (String) value;
        if (value instanceof int[]) {
            int[] arr = (int[]) value;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                if (i > 0) sb.append(',');
                sb.append(arr[i]);
            }
            return sb.append(']').toString();
        }
        if (value instanceof long[]) {
            long[] arr = (long[]) value;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                if (i > 0) sb.append(',');
                sb.append(arr[i]);
            }
            return sb.append(']').toString();
        }
        if (value instanceof String[]) {
            String[] arr = (String[]) value;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                if (i > 0) sb.append(',');
                sb.append('"').append(arr[i]).append('"');
            }
            return sb.append(']').toString();
        }
        if (value.getClass().isArray()) return Arrays.deepToString((Object[]) value).replace(" ", "");
        if (value instanceof Collection<?>) return value.toString().replace(" ", "");
        return String.valueOf(value);
    }

    public static void main(String[] args) throws Exception {
        List<String> lines = readLines();
        Solution solution = new Solution();
        Method target = null;

      for (Method method : Solution.class.getDeclaredMethods()) {
        if (!method.getName().equals("main") && !Modifier.isStatic(method.getModifiers()) && Modifier.isPublic(method.getModifiers())) {
          target = method;
          break;
        }
      }

      if (target == null) {
        for (Method method : Solution.class.getDeclaredMethods()) {
          if (!method.getName().equals("main") && !Modifier.isStatic(method.getModifiers())) {
            target = method;
            break;
          }
        }
        }

        if (target == null) {
            throw new RuntimeException("No callable method found in Solution class");
        }

        Class<?>[] paramTypes = target.getParameterTypes();
        if (paramTypes.length != lines.size()) {
            throw new RuntimeException("Input argument count does not match function signature");
        }

        Object[] invokeArgs = new Object[paramTypes.length];
        for (int i = 0; i < paramTypes.length; i++) {
            invokeArgs[i] = convertArg(lines.get(i), paramTypes[i]);
        }

        Object result = target.invoke(solution, invokeArgs);
        if (result != null) {
            System.out.print(serialize(result));
        }
    }
}
`;
};

const normalizeCppType = (value = '') => value
  .replace(/const\s+/g, '')
  .replace(/\s*&/g, '')
  .replace(/\s+/g, '')
  .replace(/longlong/g, 'long long')
  .trim();

const buildCppHarness = (code) => {
  const sanitizedCode = stripCodeFences(code);
  const signatureMatch = sanitizedCode.match(/(?:^|[;{\n\r])\s*(?:public\s*:\s*)?([a-zA-Z_][\w:<>,\s&*]*)\s+([a-zA-Z_][\w]*)\s*\(([^)]*)\)\s*\{/m);
  if (!signatureMatch) return sanitizedCode;

  const returnTypeRaw = signatureMatch[1].replace(/^(?:public|private|protected)\s*:\s*/i, '').trim();
  const methodName = signatureMatch[2].trim();
  const paramsRaw = signatureMatch[3].trim();

  const paramItems = paramsRaw
    ? paramsRaw.split(',').map((item) => item.trim()).filter(Boolean)
    : [];

  const parsedParams = [];
  for (let i = 0; i < paramItems.length; i++) {
    const part = paramItems[i];
    const pm = part.match(/(.+)\s+([a-zA-Z_][\w]*)$/);
    if (!pm) return sanitizedCode;
    parsedParams.push({ type: normalizeCppType(pm[1]), name: pm[2] });
  }

  const supportedTypes = new Set([
    'int',
    'long long',
    'double',
    'bool',
    'string',
    'vector<int>',
    'vector<long long>',
    'vector<double>',
    'vector<string>',
    'vector<vector<int>>'
  ]);

  const returnType = normalizeCppType(returnTypeRaw);
  if (!supportedTypes.has(returnType) && returnType !== 'void') return sanitizedCode;
  if (parsedParams.some((p) => !supportedTypes.has(p.type))) return sanitizedCode;

  const parseExpr = (type, rawName) => {
    const arg = `__raw_${rawName}`;
    if (type === 'int') return `parseInt(${arg})`;
    if (type === 'long long') return `parseLongLong(${arg})`;
    if (type === 'double') return `parseDouble(${arg})`;
    if (type === 'bool') return `parseBool(${arg})`;
    if (type === 'string') return `parseString(${arg})`;
    if (type === 'vector<int>') return `parseIntVector(${arg})`;
    if (type === 'vector<long long>') return `parseLongVector(${arg})`;
    if (type === 'vector<double>') return `parseDoubleVector(${arg})`;
    if (type === 'vector<string>') return `parseStringVector(${arg})`;
    if (type === 'vector<vector<int>>') return `parseIntMatrix(${arg})`;
    return arg;
  };

  const serializeExpr = (type, value) => {
    if (type === 'void') return '""';
    if (type === 'bool') return `((${value}) ? "true" : "false")`;
    if (type === 'string') return value;
    if (type === 'int' || type === 'long long' || type === 'double') return `to_string(${value})`;
    if (type === 'vector<int>') return `serializeIntVector(${value})`;
    if (type === 'vector<long long>') return `serializeLongVector(${value})`;
    if (type === 'vector<double>') return `serializeDoubleVector(${value})`;
    if (type === 'vector<string>') return `serializeStringVector(${value})`;
    if (type === 'vector<vector<int>>') return `serializeIntMatrix(${value})`;
    return `""`;
  };

  const argReaders = parsedParams.map((p, idx) => `
    string __raw_${p.name};
    if (!getline(cin, __raw_${p.name})) {
      throw runtime_error("Input argument count does not match function signature");
    }
    ${p.type} ${p.name} = ${parseExpr(p.type, p.name)};`).join('\n');

  const argNames = parsedParams.map((p) => p.name).join(', ');

  const resultCall = returnType === 'void'
    ? `solution.${methodName}(${argNames});\n    string __output = \"\";`
    : `${returnType} __result = solution.${methodName}(${argNames});\n    string __output = ${serializeExpr(returnType, '__result')};`;

  return `
#include <bits/stdc++.h>
using namespace std;

${sanitizedCode}

static string trim(const string& s) {
  size_t start = 0;
  while (start < s.size() && isspace(static_cast<unsigned char>(s[start]))) start++;
  if (start >= s.size()) return "";
  size_t end = s.size() - 1;
  while (end > start && isspace(static_cast<unsigned char>(s[end]))) end--;
    return s.substr(start, end - start + 1);
}

static string stripQuotes(const string& s) {
    string t = trim(s);
  if (t.size() >= 2 && ((t.front() == 34 && t.back() == 34) || (t.front() == 39 && t.back() == 39))) {
        return t.substr(1, t.size() - 2);
    }
    return t;
}

static int parseInt(const string& s) { return stoi(trim(s)); }
static long long parseLongLong(const string& s) { return stoll(trim(s)); }
static double parseDouble(const string& s) { return stod(trim(s)); }
static bool parseBool(const string& s) { return trim(s) == "true"; }
static string parseString(const string& s) { return stripQuotes(s); }

template <typename T, typename F>
static vector<T> parseVector(const string& raw, F converter) {
    string s = trim(raw);
    if (s.size() < 2) return {};
    s = trim(s.substr(1, s.size() - 2));
    if (s.empty()) return {};

    vector<T> out;
    string current;
    int depth = 0;
    bool inQuote = false;
    char quote = '\\0';

    for (char ch : s) {
      if (inQuote) {
        current.push_back(ch);
        if (ch == quote) inQuote = false;
        continue;
      }
      if (ch == 34 || ch == 39) {
        inQuote = true;
        quote = ch;
        current.push_back(ch);
        continue;
      }
      if (ch == '[' || ch == '{' || ch == '(') depth++;
      if (ch == ']' || ch == '}' || ch == ')') depth--;
      if (ch == ',' && depth == 0) {
        out.push_back(converter(current));
        current.clear();
      } else {
        current.push_back(ch);
      }
    }
    if (!trim(current).empty()) out.push_back(converter(current));
    return out;
}

static vector<int> parseIntVector(const string& s) { return parseVector<int>(s, [](const string& v){ return parseInt(v); }); }
static vector<long long> parseLongVector(const string& s) { return parseVector<long long>(s, [](const string& v){ return parseLongLong(v); }); }
static vector<double> parseDoubleVector(const string& s) { return parseVector<double>(s, [](const string& v){ return parseDouble(v); }); }
static vector<string> parseStringVector(const string& s) { return parseVector<string>(s, [](const string& v){ return parseString(v); }); }
static vector<vector<int>> parseIntMatrix(const string& s) { return parseVector<vector<int>>(s, [](const string& v){ return parseIntVector(v); }); }

static string serializeIntVector(const vector<int>& arr) {
    string out = "[";
    for (size_t i = 0; i < arr.size(); i++) {
        if (i) out += ",";
    out += to_string(arr[i]);
    }
    out += "]";
    return out;
}

static string serializeLongVector(const vector<long long>& arr) {
  string out = "[";
  for (size_t i = 0; i < arr.size(); i++) {
    if (i) out += ",";
    out += to_string(arr[i]);
  }
  out += "]";
  return out;
}
static string serializeDoubleVector(const vector<double>& arr) {
    string out = "[";
    for (size_t i = 0; i < arr.size(); i++) {
        if (i) out += ",";
        ostringstream os;
        os << arr[i];
        out += os.str();
    }
    out += "]";
    return out;
}
static string serializeStringVector(const vector<string>& arr) {
    string out = "[";
    for (size_t i = 0; i < arr.size(); i++) {
        if (i) out += ",";
        out += "\"" + arr[i] + "\"";
    }
    out += "]";
    return out;
}
static string serializeIntMatrix(const vector<vector<int>>& matrix) {
    string out = "[";
    for (size_t i = 0; i < matrix.size(); i++) {
        if (i) out += ",";
        out += serializeIntVector(matrix[i]);
    }
    out += "]";
    return out;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    Solution solution;
${argReaders}
    ${resultCall}
    cout << __output;
    return 0;
}
`;
};

const buildJudge0FunctionHarness = (code, language) => {
  const sanitizedCode = stripCodeFences(code);
  if (hasJudge0Main(sanitizedCode, language)) return sanitizedCode;

  if (language === 'javascript') return buildJavaScriptHarness(sanitizedCode);
  if (language === 'python') return buildPythonHarness(sanitizedCode);
  if (language === 'java') return buildJavaHarness(sanitizedCode);
  if (language === 'cpp') return buildCppHarness(sanitizedCode);
  return sanitizedCode;
};

// Execute JavaScript code locally using VM2 (secure sandbox)
const executeJavaScriptLocally = async (code, input) => {
  try {
    const sanitizedCode = stripCodeFences(code);
    const validation = validateCode(sanitizedCode);
    if (!validation.valid) {
      return {
        success: false,
        message: validation.message,
        statusId: 11 // Compilation Error
      };
    }

    const inputArgs = parseInputArgs(input);
    const candidateFunctions = extractFunctionCandidates(sanitizedCode);

    const vm = new VM({
      timeout: 5000, // 5 second timeout
      sandbox: {
        __inputArgs: inputArgs,
        __candidateFunctions: candidateFunctions,
        output: ''
      }
    });

    // Wrap code to capture console.log output and evaluate a callable solution.
    const wrappedCode = `
      let __output = [];
      const console = {
        log: (...args) => {
          __output.push(args.map(a => String(a)).join(' '));
        }
      };

      const __serialize = (value) => {
        if (value === undefined) return '';
        if (value === null) return 'null';
        if (typeof value === 'string') return value;
        if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
          return String(value);
        }

        try {
          return JSON.stringify(value);
        } catch (_) {
          return String(value);
        }
      };
      
      ${sanitizedCode}

      let __fn = null;
      for (const __name of __candidateFunctions) {
        if (typeof globalThis[__name] === 'function') {
          __fn = globalThis[__name];
          break;
        }
      }

      if (!__fn && typeof solve === 'function') {
        __fn = solve;
      }

      if (__fn) {
        const __result = __fn(...__inputArgs);
        if (__result !== undefined) {
          __output.push(__serialize(__result));
        }
      }
      
      __output.join('\\n');
    `;

    const output = vm.run(wrappedCode);

    return {
      success: true,
      status: 'Accepted',
      statusId: 3,
      output: output || '',
      error: '',
      time: null,
      memory: null
    };
  } catch (error) {
    return {
      success: false,
      status: error.message.includes('Script execution timed out') ? 'Time Limit Exceeded' : 'Runtime Error',
      statusId: error.message.includes('Script execution timed out') ? 5 : 12,
      output: '',
      error: error.message,
      time: null,
      memory: null
    };
  }
};

// Execute code using Judge0 API
const executeWithJudge0 = async (code, language, input = '', expectedOutput = '') => {
  try {
    const compiledSourceCode = buildJudge0FunctionHarness(code, language);
    const languageId = LANGUAGE_IDS[language];
    if (!languageId) {
      return {
        success: false,
        message: 'Unsupported language'
      };
    }

    // Submit code to Judge0
    const submissionResponse = await axios.post(
      `${process.env.JUDGE0_API_URL}/submissions?base64_encoded=true`,
      {
        source_code: Buffer.from(compiledSourceCode).toString('base64'),
        language_id: languageId,
        stdin: Buffer.from(input).toString('base64'),
        expected_output: expectedOutput ? Buffer.from(expectedOutput).toString('base64') : null
      },
      {
        headers: getJudge0Headers(),
        timeout: 10000
      }
    );

    const token = submissionResponse.data.token;

    // Poll for result
    let result;
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const resultResponse = await axios.get(
        `${process.env.JUDGE0_API_URL}/submissions/${token}?base64_encoded=true`,
        {
          headers: getJudge0Headers(),
          timeout: 5000
        }
      );

      result = resultResponse.data;

      if (result.status.id > 2) {
        break;
      }

      attempts++;
    }

    if (!result || result.status.id <= 2) {
      return {
        success: false,
        message: 'Execution timeout'
      };
    }

    return {
      success: true,
      status: result.status.description,
      statusId: result.status.id,
      output: result.stdout ? Buffer.from(result.stdout, 'base64').toString() : '',
      error: result.stderr ? Buffer.from(result.stderr, 'base64').toString() : '',
      compileOutput: result.compile_output ? Buffer.from(result.compile_output, 'base64').toString() : '',
      time: result.time,
      memory: result.memory,
      passed: result.status.id === 3
    };
  } catch (error) {
    console.error('Judge0 execution error:', error.message);
    throw error;
  }
};

// Execute code using appropriate method
exports.executeCode = async (code, language, input = '', expectedOutput = '') => {
  try {
    if (language === 'sql') {
      const normalizedSubmitted = normalizeSql(code);
      const normalizedExpected = normalizeSql(expectedOutput);
      const passed = normalizedExpected ? normalizedSubmitted === normalizedExpected : Boolean(normalizedSubmitted);

      return {
        success: true,
        status: passed ? 'Accepted' : 'Wrong Answer',
        statusId: passed ? 3 : 4,
        output: code || '',
        error: '',
        time: null,
        memory: null,
        passed
      };
    }

    // Validate code first
    const validation = validateCode(code);
    if (!validation.valid) {
      return {
        success: false,
        message: validation.message,
        statusId: 11,
        status: 'Compilation Error',
        output: '',
        error: validation.message,
        passed: false
      };
    }

    let result;

    // Prefer Judge0 for all supported languages when enabled.
    if (process.env.ENABLE_CODE_EXECUTION === 'true' && process.env.JUDGE0_API_URL) {
      result = await executeWithJudge0(code, language, input, expectedOutput);
    } else if (language === 'javascript') {
      // Local JS fallback is only used when Judge0 is not available.
      result = await executeJavaScriptLocally(code, input);
    } else {
      return {
        success: false,
        message: 'Code execution is disabled. Please configure JUDGE0_API_URL or enable local JavaScript execution.',
        statusId: 0,
        status: 'Disabled',
        output: '',
        error: 'Code execution is disabled',
        passed: false
      };
    }

    // Compare output only for successfully accepted execution statuses.
    if (result.success && result.statusId === 3 && expectedOutput !== undefined && expectedOutput !== null) {
      const passed = compareOutputs(result.output, expectedOutput);
      result.passed = passed;
      if (!passed) {
        result.status = 'Wrong Answer';
        result.statusId = 4;
      }
    }

    return result;
  } catch (error) {
    console.error('Code execution error:', error);
    return {
      success: false,
      message: error.message || 'Code execution failed',
      statusId: 13,
      status: 'Internal Error',
      output: '',
      error: error.message,
      passed: false
    };
  }
};

// Execute code with test cases
exports.executeWithTestCases = async (code, language, testCases, options = {}) => {
  const { stopOnFirstFailure = false } = options;

  if (!testCases || testCases.length === 0) {
    return {
      success: false,
      message: 'No test cases provided',
      allPassed: false,
      passedCount: 0,
      totalCount: 0,
      results: []
    };
  }

  const results = [];

  for (const testCase of testCases) {
    const result = await exports.executeCode(
      code,
      language,
      testCase.input || '',
      testCase.output || ''
    );

    const testResult = {
      input: testCase.input || '',
      expectedOutput: testCase.output || '',
      actualOutput: result.output || '',
      passed: result.passed || false,
      status: result.status || 'Unknown',
      time: result.time,
      memory: result.memory,
      error: result.error || result.compileOutput || ''
    };

    results.push(testResult);

    // Stop on compiler/runtime failures or first failed test when requested.
    if (result.statusId === 6 || result.statusId === 11 || result.statusId === 12 || result.statusId === 13) {
      break;
    }

    if (stopOnFirstFailure && !testResult.passed) {
      break;
    }
  }

  const allPassed = results.length === testCases.length && results.every(r => r.passed);
  const passedCount = results.filter(r => r.passed).length;

  return {
    success: true,
    allPassed,
    passedCount,
    totalCount: testCases.length,
    results
  };
};

module.exports = exports;
