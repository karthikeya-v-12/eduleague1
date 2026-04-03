jest.mock('axios', () => ({
  post: jest.fn(),
  get: jest.fn()
}));

const axios = require('axios');
const { executeCode } = require('../utils/codeExecutor');

describe('codeExecutor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ENABLE_CODE_EXECUTION = 'true';
    process.env.JUDGE0_API_URL = 'https://judge0.test';
    process.env.JUDGE0_API_KEY = 'test-key';
  });

  test('returns unsupported language for unknown language key', async () => {
    const result = await executeCode('print(1)', 'ruby', '', '');
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Unsupported language/i);
  });

  test('returns passed true only when Judge0 status is Accepted (3) and output matches expected', async () => {
    axios.post.mockResolvedValueOnce({ data: { token: 'token-1' } });
    axios.get.mockResolvedValueOnce({
      data: {
        status: { id: 3, description: 'Accepted' },
        stdout: Buffer.from('ok').toString('base64'),
        stderr: null,
        compile_output: null,
        time: '0.01',
        memory: 1234
      }
    });

    const result = await executeCode('code', 'javascript', 'in', 'ok');
    expect(result.success).toBe(true);
    expect(result.passed).toBe(true);
  });

  test('returns passed false for non-accepted status', async () => {
    axios.post.mockResolvedValueOnce({ data: { token: 'token-2' } });
    axios.get.mockResolvedValueOnce({
      data: {
        status: { id: 4, description: 'Wrong Answer' },
        stdout: Buffer.from('wrong').toString('base64'),
        stderr: null,
        compile_output: null,
        time: '0.01',
        memory: 1200
      }
    });

    const result = await executeCode('code', 'javascript', 'in', 'out');
    expect(result.success).toBe(true);
    expect(result.passed).toBe(false);
  });

  test('returns passed false when expected output is empty but actual output is not empty', async () => {
    axios.post.mockResolvedValueOnce({ data: { token: 'token-3' } });
    axios.get.mockResolvedValueOnce({
      data: {
        status: { id: 3, description: 'Accepted' },
        stdout: Buffer.from('something').toString('base64'),
        stderr: null,
        compile_output: null,
        time: '0.01',
        memory: 1200
      }
    });

    const result = await executeCode('code', 'javascript', 'in', '');
    expect(result.success).toBe(true);
    expect(result.passed).toBe(false);
    expect(result.status).toBe('Wrong Answer');
  });
});
