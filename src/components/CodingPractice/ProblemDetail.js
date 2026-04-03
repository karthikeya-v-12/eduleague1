import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Play, CheckCircle } from 'lucide-react';
import Editor from '@monaco-editor/react';
import { submissionsAPI, problemsAPI } from '../../services/api';

const LANGUAGE_LABELS = {
  javascript: 'JavaScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  sql: 'SQL'
};

const DEFAULT_TEMPLATES = {
  javascript: 'function solve() {\n  // Write your solution here\n}\n',
  python: 'def solve():\n    # Write your solution here\n    pass\n',
  java: 'class Solution {\n    // Write your solution here\n}\n',
  cpp: 'class Solution {\npublic:\n    // Write your solution here\n};\n',
  sql: 'SELECT *\nFROM your_table\nWHERE condition;\n'
};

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
    const num = Number(value);
    return Number.isSafeInteger(num) && Math.abs(num) <= 2147483647 ? 'int' : 'long';
  }
  if (/^-?\d*\.\d+$/.test(value)) return 'double';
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
    const itemType = inferTypeFromToken(items[0]);
    if (itemType.endsWith('[]')) return `${itemType}[]`;
    if (['boolean', 'int', 'long', 'double', 'string'].includes(itemType)) return `${itemType}[]`;
    return 'object[]';
  }

  return inferPrimitiveType(value);
};

const getInputTokens = (problem) => {
  const raw = String(problem?.testCases?.[0]?.input || '').trim();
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
    .filter(Boolean)
    .slice(0, 4);

  if (!words.length) return 'solve';

  const out = words
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0 ? lower : `${lower.charAt(0).toUpperCase()}${lower.slice(1)}`;
    })
    .join('');

  return /^[a-zA-Z_$]/.test(out) ? out : `solve${out}`;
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

const toJavaType = (type = 'object') => {
  const map = {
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
    'int[][]': 'int[][]',
    'long[][]': 'long[][]',
    'double[][]': 'double[][]',
    'string[][]': 'String[][]',
    'boolean[][]': 'boolean[][]'
  };
  return map[type] || 'String';
};

const toCppType = (type = 'object') => {
  const map = {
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
    'int[][]': 'vector<vector<int>>',
    'long[][]': 'vector<vector<long long>>',
    'double[][]': 'vector<vector<double>>',
    'string[][]': 'vector<vector<string>>',
    'boolean[][]': 'vector<vector<bool>>'
  };
  return map[type] || 'string';
};

const inferReturnType = (problem) => {
  const output = problem?.testCases?.[0]?.output;
  if (output === undefined || output === null) return 'string';
  return inferTypeFromToken(String(output));
};

const buildTypedTemplate = (problem, lang) => {
  const fnName = toFunctionName(problem?.title || 'solve');
  const inputTokens = getInputTokens(problem);
  const argCount = Math.max(1, inputTokens.length || 1);
  const argTypes = Array.from({ length: argCount }, (_, i) => inferTypeFromToken(inputTokens[i] || ''));
  const argNames = inferArgNames(fnName, argTypes);
  const returnType = inferReturnType(problem);

  if (lang === 'java') {
    const args = argNames.map((name, i) => `${toJavaType(argTypes[i])} ${name}`).join(', ');
    const javaReturn = toJavaType(returnType);
    const javaDefault = javaReturn === 'boolean' ? 'false' : ['int', 'long', 'double'].includes(javaReturn) ? '0' : 'null';
    return `class Solution {\n    public ${javaReturn} ${fnName}(${args}) {\n        // Write your code here\n        return ${javaDefault};\n    }\n}`;
  }

  if (lang === 'cpp') {
    const args = argNames.map((name, i) => `${toCppType(argTypes[i])} ${name}`).join(', ');
    const cppReturn = toCppType(returnType);
    const cppDefault = cppReturn === 'bool'
      ? 'false'
      : ['int', 'long long', 'double'].includes(cppReturn)
        ? '0'
        : cppReturn === 'string'
          ? '""'
          : '{}';
    return `class Solution {\npublic:\n    ${cppReturn} ${fnName}(${args}) {\n        // Write your code here\n        return ${cppDefault};\n    }\n};`;
  }

  return DEFAULT_TEMPLATES[lang] || '';
};

const isGenericTemplate = (lang, code = '') => {
  if (!code) return true;
  if (/\barg\d+\b/.test(code)) return true;
  if (lang === 'java') {
    return /public\s+Object\s+\w+\(|\(Object\s+arg\d+/m.test(code);
  }
  if (lang === 'cpp') {
    return /\bstring\s+\w+\(string\s+arg\d+/m.test(code);
  }
  return false;
};

const getTemplateForLanguage = (problem, lang) => {
  const existing = problem?.starterCode?.[lang];
  if (existing && !isGenericTemplate(lang, existing)) return existing;
  return buildTypedTemplate(problem, lang);
};

const statusBadgeClass = (status = '', darkMode = false) => {
  if (status === 'Accepted') return 'bg-green-100 text-green-800';
  if (status.includes('Runtime')) return 'bg-red-100 text-red-800';
  if (status.includes('Compilation')) return 'bg-orange-100 text-orange-800';
  if (status.includes('Time Limit')) return 'bg-yellow-100 text-yellow-800';
  return darkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200 text-gray-700';
};

const ProblemDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, updateUser, darkMode } = useAuth();

  const [problem, setProblem] = useState(null);
  const [isLoadingProblem, setIsLoadingProblem] = useState(true);
  const [problemLoadError, setProblemLoadError] = useState('');

  const [language, setLanguage] = useState('javascript');
  const [codeByLanguage, setCodeByLanguage] = useState({});
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [customExpectedOutput, setCustomExpectedOutput] = useState('');
  const [lastVerdict, setLastVerdict] = useState('');
  const [lastExecutionResult, setLastExecutionResult] = useState(null);
  const [submissionHistory, setSubmissionHistory] = useState([]);

  const visibleTestCases = (problem?.testCases || []).filter((testCase) => !testCase.isHidden).slice(0, 3);
  const availableLanguages = Object.keys(problem?.starterCode || DEFAULT_TEMPLATES)
    .filter((lang) => LANGUAGE_LABELS[lang]);
  const activeCode = codeByLanguage[language] || getTemplateForLanguage(problem, language) || DEFAULT_TEMPLATES[language] || '';

  const loadSubmissionHistory = React.useCallback(async () => {
    const problemKey = String(problem?._id || id || '').trim();
    if (!problemKey) {
      setSubmissionHistory([]);
      return;
    }
    try {
      const response = await submissionsAPI.getByProblem(problemKey);
      setSubmissionHistory(response.data?.submissions || []);
    } catch (_) {
      setSubmissionHistory([]);
    }
  }, [problem?._id, id]);

  React.useEffect(() => {
    const loadProblem = async () => {
      setIsLoadingProblem(true);
      setProblemLoadError('');

      try {
        const response = await problemsAPI.getById(id);
        setProblem(response.data?.problem || null);
      } catch (error) {
        setProblem(null);
        setProblemLoadError(error?.response?.data?.message || 'Problem not found.');
      } finally {
        setIsLoadingProblem(false);
      }
    };

    loadProblem();
  }, [id]);

  React.useEffect(() => {
    if (!problem) return;

    const initialLanguage = availableLanguages[0] || 'javascript';
    const initialCode = {};
    availableLanguages.forEach((lang) => {
      initialCode[lang] = getTemplateForLanguage(problem, lang) || DEFAULT_TEMPLATES[lang] || '';
    });

    setLanguage(initialLanguage);
    setCodeByLanguage(initialCode);
    setOutput('');
    setLastVerdict('');
    setLastExecutionResult(null);
  }, [problem]);

  React.useEffect(() => {
    loadSubmissionHistory();
  }, [loadSubmissionHistory]);

  // Check if problem is solved on mount and when currentUser changes
  React.useEffect(() => {
    if (problem) {
      const problemKey = String(problem._id || id || '');
      const solved = (currentUser?.completedProblems || []).some((item) => {
        if (!item) return false;
        if (typeof item === 'string') return item === problem._id;
        if (typeof item === 'object' && item._id) return item._id === problem._id;
        return String(item) === String(problem._id);
      }) || (currentUser?.completedProblemKeys || []).some((item) => String(item) === problemKey);
      setIsSolved(solved);
    }
  }, [currentUser, problem, id]);

  if (isLoadingProblem) {
    return <div className="text-center py-12">Loading problem...</div>;
  }

  if (!problem) {
    return <div>{problemLoadError || 'Problem not found'}</div>;
  }

  const acceptedCount = submissionHistory.filter((item) => item.status === 'Accepted').length;
  const averageRuntime = submissionHistory.length
    ? Math.round(
        submissionHistory.reduce((sum, item) => sum + Number(item.runtime || 0), 0) / submissionHistory.length
      )
    : 0;
  const averageMemory = submissionHistory.length
    ? Math.round(
        submissionHistory.reduce((sum, item) => sum + Number(item.memory || 0), 0) / submissionHistory.length
      )
    : 0;

  const formatExecutionOutput = (executionResult) => {
    if (!executionResult?.results?.length) {
      return 'No execution result available.';
    }

    const lines = executionResult.results.map((result, index) => {
      const actual = (result.actualOutput || '').trim();
      const expected = (result.expectedOutput || '').trim();
      return [
        `Test Case ${index + 1}:`,
        `Input: ${result.input || ''}`,
        `Expected: ${expected}`,
        `Actual: ${actual}`,
        result.passed ? 'Status: Passed' : 'Status: Failed',
        result.error ? `Error: ${result.error}` : null
      ].filter(Boolean).join('\n');
    });

    lines.push(`\nPassed ${executionResult.passedCount}/${executionResult.totalCount} test cases`);
    return lines.join('\n\n');
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput('Running code...\n\n');

    try {
      const response = await submissionsAPI.run(problem._id, activeCode, language, {
        testCases: problem.testCases || [],
        customInput: customInput.trim(),
        customExpectedOutput: customExpectedOutput.trim()
      });
      const executionResult = response.data.executionResult;
      setLastExecutionResult(executionResult);
      setLastVerdict(executionResult?.allPassed ? 'Accepted' : 'Run Finished');
      setOutput(formatExecutionOutput(executionResult));
    } catch (error) {
      setLastVerdict('Run Error');
      setOutput(error.response?.data?.message || 'Failed to run code.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    setIsRunning(true);

    try {
      const response = await submissionsAPI.submit(problem._id, activeCode, language, {
        testCases: problem.testCases || [],
        xpReward: problem.xpReward || 0,
        problemTitle: problem.title
      });
      const { submission, executionResult, xpEarned, userProgress } = response.data;
      const isAccepted = submission?.status === 'Accepted';
      setLastExecutionResult(executionResult);
      setLastVerdict(submission?.status || 'Wrong Answer');

      if (isAccepted) {
        setIsSolved(true);

        if (userProgress) {
          updateUser({
            completedProblems: userProgress.completedProblems || currentUser?.completedProblems || [],
            completedProblemKeys: userProgress.completedProblemKeys || currentUser?.completedProblemKeys || [],
            xp: userProgress.xp ?? currentUser?.xp ?? 0,
            streak: userProgress.streak ?? currentUser?.streak ?? 0
          });
        } else if (xpEarned > 0) {
          const completedSet = new Set([...(currentUser?.completedProblems || []), problem._id]);
          const completedKeySet = new Set([...(currentUser?.completedProblemKeys || []), String(problem._id || id || '')]);
          updateUser({
            completedProblems: Array.from(completedSet),
            completedProblemKeys: Array.from(completedKeySet),
            xp: (currentUser?.xp || 0) + xpEarned
          });
        }
      }

      const summary = isAccepted
        ? `Accepted. XP earned: ${xpEarned || 0}`
        : `Result: ${submission?.status || 'Wrong Answer'}`;

      setOutput(`${summary}\n\n${formatExecutionOutput(executionResult)}`);
      loadSubmissionHistory();
    } catch (error) {
      setLastVerdict('Submission Error');
      setOutput(error.response?.data?.message || 'Failed to submit code.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/coding-practice')}
          className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
        >
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold">{problem.title}</h1>
            {isSolved && <CheckCircle className="text-green-500" size={24} />}
          </div>
          <div className="flex items-center space-x-4 mt-2">
            <span className={`badge badge-${problem.difficulty.toLowerCase()}`}>
              {problem.difficulty}
            </span>
            <span className="text-sm text-gray-500">+{problem.xpReward} XP</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Problem Description */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 space-y-6`}>
          <div>
            <h2 className="text-xl font-bold mb-3">Description</h2>
            <p className={`${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              {problem.description}
            </p>
          </div>

          {!!problem.examples?.length && (
            <div>
              <h3 className="font-bold mb-3">Examples</h3>
              <div className="space-y-3">
                {problem.examples.map((example, index) => (
                  <div key={index} className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <p className="text-sm font-medium mb-1">Example {index + 1}</p>
                    <p className="text-sm"><span className="text-gray-500">Input:</span> {example.input}</p>
                    <p className="text-sm"><span className="text-gray-500">Output:</span> {example.output}</p>
                    {example.explanation && (
                      <p className="text-sm"><span className="text-gray-500">Explanation:</span> {example.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!!problem.constraints?.length && (
            <div>
              <h3 className="font-bold mb-2">Constraints</h3>
              {Array.isArray(problem.constraints) ? (
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {problem.constraints.map((constraint, index) => (
                    <li key={index}>{constraint}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm">{problem.constraints}</p>
              )}
            </div>
          )}

          <div>
            <h3 className="font-bold mb-2">Topics</h3>
            <div className="flex flex-wrap gap-2">
              {problem.topics.map((topic, i) => (
                <span
                  key={i}
                  className={`px-3 py-1 rounded-full text-sm ${
                    darkMode ? 'bg-gray-700' : 'bg-gray-200'
                  }`}
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-2">Companies</h3>
            <div className="flex flex-wrap gap-2">
              {problem.companyTags.map((company, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                >
                  {company}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-3">Sample Test Cases</h3>
            <div className="space-y-3">
              {visibleTestCases.map((testCase, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}
                >
                  <p className="text-sm font-medium mb-1">Test Case {i + 1}</p>
                  <p className="text-sm">
                    <span className="text-gray-500">Input:</span> {String(testCase?.input || '').trim() || 'Sample input'}
                  </p>
                  <p className="text-sm">
                    <span className="text-gray-500">Output:</span> {String(testCase?.output || '').trim() || 'Sample output'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Intentionally hide editorial solutions to avoid exposing answers during practice */}
        </div>

        {/* Code Editor */}
        <div className="space-y-4">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg overflow-hidden`}>
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <select
                value={language}
                onChange={(e) => {
                  const nextLanguage = e.target.value;
                  setLanguage(nextLanguage);
                }}
                className={`px-3 py-2 rounded-lg border ${
                  darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'
                }`}
              >
                {availableLanguages.map((lang) => (
                  <option key={lang} value={lang}>{LANGUAGE_LABELS[lang]}</option>
                ))}
              </select>

              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    const template = getTemplateForLanguage(problem, language) || DEFAULT_TEMPLATES[language] || '';
                    setCodeByLanguage((prev) => ({ ...prev, [language]: template }));
                  }}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm"
                >
                  Reset Code
                </button>
                {lastVerdict && (
                  <span className={`px-3 py-2 rounded-lg text-sm font-semibold ${statusBadgeClass(lastVerdict, darkMode)}`}>
                    {lastVerdict}
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex space-x-2">
                  <button
                    onClick={handleRunCode}
                    disabled={isRunning}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center space-x-2"
                  >
                    <Play size={16} />
                    <span>Run Code</span>
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isRunning}
                    className="btn-primary disabled:opacity-50"
                  >
                    Submit Solution
                  </button>
                </div>
              </div>

              <h3 className="font-semibold mb-2">Custom Input (Run only)</h3>
              <textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                rows={3}
                placeholder={'Example:\n[2,7,11,15], 9'}
              />
              <input
                type="text"
                value={customExpectedOutput}
                onChange={(e) => setCustomExpectedOutput(e.target.value)}
                className={`w-full mt-2 px-3 py-2 border rounded-lg text-sm ${darkMode ? 'bg-gray-700 border-gray-600' : 'border-gray-300'}`}
                placeholder="Optional expected output (for custom run verdict)"
              />
              <div className={`text-sm p-3 mt-2 rounded-lg ${darkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-50 text-gray-700'}`}>
                Submit checks hidden + visible test cases and saves this attempt in history for this question.
              </div>
            </div>

            <div className="h-96">
              <Editor
                height="100%"
                language={language}
                value={activeCode}
                onChange={(value) => {
                  setCodeByLanguage((prev) => ({ ...prev, [language]: value || '' }));
                }}
                theme={darkMode ? 'vs-dark' : 'light'}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true
                }}
              />
            </div>
          </div>

          {/* Output */}
          {output && (
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-4`}>
              <h3 className="font-bold mb-3">Execution Output</h3>
              {lastExecutionResult && (
                <div className="grid grid-cols-3 gap-2 mb-3 text-sm">
                  <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    Passed: {lastExecutionResult.passedCount || 0}/{lastExecutionResult.totalCount || 0}
                  </div>
                  <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    Runtime: {lastExecutionResult.results?.[0]?.time || 'N/A'}
                  </div>
                  <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                    Memory: {lastExecutionResult.results?.[0]?.memory || 'N/A'}
                  </div>
                </div>
              )}
              <div className={`p-4 rounded-lg ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <pre className="text-sm whitespace-pre-wrap">{output}</pre>
              </div>
            </div>
          )}

          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-4`}>
            <h3 className="font-bold mb-3">Submission History</h3>
            <div className="grid grid-cols-3 gap-2 text-sm mb-3">
              <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                Total: {submissionHistory.length}
              </div>
              <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                Accepted: {acceptedCount}
              </div>
              <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                Acceptance: {submissionHistory.length ? Math.round((acceptedCount / submissionHistory.length) * 100) : 0}%
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm mb-3">
              <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                Avg Runtime: {averageRuntime || 'N/A'}
              </div>
              <div className={`p-2 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                Avg Memory: {averageMemory || 'N/A'}
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-2">
              {submissionHistory.length === 0 ? (
                <p className="text-sm text-gray-500">No submissions yet for this problem.</p>
              ) : (
                submissionHistory.map((item) => (
                  <div
                    key={item._id}
                    className={`p-2 rounded border ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'} flex items-center justify-between`}
                  >
                    <div>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${statusBadgeClass(item.status, darkMode)}`}>
                        {item.status}
                      </span>
                      <p className="text-xs mt-1 text-gray-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-xs text-right text-gray-500">
                      <p>{item.testCasesPassed}/{item.totalTestCases} passed</p>
                      <p>R: {item.runtime || 'N/A'} | M: {item.memory || 'N/A'}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProblemDetail;
