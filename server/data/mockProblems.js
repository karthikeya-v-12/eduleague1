module.exports = [
  {
    title: 'Two Sum',
    difficulty: 'Easy',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers that add up to target.',
    topics: ['Array', 'Hash Table'],
    companyTags: ['Google', 'Amazon'],
    starterCode: {
      javascript: 'function twoSum(nums, target) {\n  // Write your solution here\n}\n',
      python: 'def two_sum(nums, target):\n    # Write your solution here\n    pass\n',
      java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your solution here\n        return new int[]{};\n    }\n}\n',
      cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};\n'
    },
    solution: 'Use a hash map to store value -> index while iterating once.',
    testCases: [
      { input: '[2,7,11,15], 9', output: '[0,1]', isHidden: false },
      { input: '[3,2,4], 6', output: '[1,2]', isHidden: false },
      { input: '[3,3], 6', output: '[0,1]', isHidden: true }
    ],
    xpReward: 10,
    isActive: true
  },
  {
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    description: 'Given a string containing brackets, determine if the input is valid.',
    topics: ['String', 'Stack'],
    companyTags: ['Amazon', 'Facebook'],
    starterCode: {
      javascript: 'function isValid(s) {\n  // Write your solution here\n}\n',
      python: 'def is_valid(s):\n    # Write your solution here\n    pass\n',
      java: 'class Solution {\n    public boolean isValid(String s) {\n        // Write your solution here\n        return false;\n    }\n}\n',
      cpp: 'class Solution {\npublic:\n    bool isValid(string s) {\n        // Write your solution here\n        return false;\n    }\n};\n'
    },
    solution: 'Use a stack and match closing brackets with latest opening bracket.',
    testCases: [
      { input: '"()[]{}"', output: 'true', isHidden: false },
      { input: '"(]"', output: 'false', isHidden: false },
      { input: '"([)]"', output: 'false', isHidden: true }
    ],
    xpReward: 10,
    isActive: true
  },
  {
    title: 'Reverse Integer',
    difficulty: 'Medium',
    description: 'Reverse digits of a signed 32-bit integer. Return 0 when overflow occurs.',
    topics: ['Math'],
    companyTags: ['Amazon', 'Apple'],
    starterCode: {
      javascript: 'function reverse(x) {\n  // Write your solution here\n}\n',
      python: 'def reverse(x):\n    # Write your solution here\n    pass\n',
      java: 'class Solution {\n    public int reverse(int x) {\n        // Write your solution here\n        return 0;\n    }\n}\n',
      cpp: 'class Solution {\npublic:\n    int reverse(int x) {\n        // Write your solution here\n        return 0;\n    }\n};\n'
    },
    solution: 'Pop and push digits while checking 32-bit overflow before each multiplication/addition.',
    testCases: [
      { input: '123', output: '321', isHidden: false },
      { input: '-120', output: '-21', isHidden: false },
      { input: '1534236469', output: '0', isHidden: true }
    ],
    xpReward: 25,
    isActive: true
  },
  {
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    description: 'Find the contiguous subarray with the largest sum.',
    topics: ['Array', 'Dynamic Programming'],
    companyTags: ['Microsoft', 'Amazon'],
    starterCode: {
      javascript: 'function maxSubArray(nums) {\n  // Write your solution here\n}\n',
      python: 'def max_sub_array(nums):\n    # Write your solution here\n    pass\n',
      java: 'class Solution {\n    public int maxSubArray(int[] nums) {\n        // Write your solution here\n        return 0;\n    }\n}\n',
      cpp: 'class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // Write your solution here\n        return 0;\n    }\n};\n'
    },
    solution: 'Use Kadane\'s algorithm to keep best ending-here and global best.',
    testCases: [
      { input: '[-2,1,-3,4,-1,2,1,-5,4]', output: '6', isHidden: false },
      { input: '[1]', output: '1', isHidden: false },
      { input: '[5,4,-1,7,8]', output: '23', isHidden: true }
    ],
    xpReward: 25,
    isActive: true
  },
  {
    title: 'Merge Two Sorted Lists',
    difficulty: 'Easy',
    description: 'Merge two sorted linked lists and return a sorted merged list.',
    topics: ['Linked List', 'Recursion'],
    companyTags: ['Google', 'Microsoft'],
    starterCode: {
      javascript: 'function mergeTwoLists(list1, list2) {\n  // Write your solution here\n}\n',
      python: 'def merge_two_lists(list1, list2):\n    # Write your solution here\n    pass\n',
      java: 'class Solution {\n    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {\n        // Write your solution here\n        return null;\n    }\n}\n',
      cpp: 'class Solution {\npublic:\n    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {\n        // Write your solution here\n        return nullptr;\n    }\n};\n'
    },
    solution: 'Use iterative pointer merge or recursion to stitch lower head first.',
    testCases: [
      { input: '[1,2,4], [1,3,4]', output: '[1,1,2,3,4,4]', isHidden: false },
      { input: '[], []', output: '[]', isHidden: false },
      { input: '[], [0]', output: '[0]', isHidden: true }
    ],
    xpReward: 10,
    isActive: true
  }
];
