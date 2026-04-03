// Practice problems with comprehensive test cases
export const leetcodeStyleProblems = [
  {
    _id: 'lc001',
    title: 'Two Sum',
    difficulty: 'Easy',
    description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.`,
    
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
      },
      {
        input: 'nums = [3,2,4], target = 6',
        output: '[1,2]',
        explanation: 'Because nums[1] + nums[2] == 6, we return [1, 2].'
      },
      {
        input: 'nums = [3,3], target = 6',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 6, we return [0, 1].'
      }
    ],
    
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.'
    ],
    
    hints: [
      'A really brute force way would be to search for all possible pairs of numbers but that would be too slow.',
      'Use a hash table to store the numbers you have seen so far.',
      'For each number, check if target - number exists in the hash table.'
    ],
    
    topics: ['Array', 'Hash Table'],
    companyTags: ['Google', 'Amazon', 'Microsoft', 'Facebook', 'Apple'],
    
    testCases: [
      // Visible test cases
      { input: '[2,7,11,15]\n9', output: '[0,1]', isHidden: false },
      { input: '[3,2,4]\n6', output: '[1,2]', isHidden: false },
      { input: '[3,3]\n6', output: '[0,1]', isHidden: false },
      
      // Hidden test cases
      { input: '[1,2,3,4,5]\n9', output: '[3,4]', isHidden: true },
      { input: '[-1,-2,-3,-4,-5]\n-8', output: '[2,4]', isHidden: true },
      { input: '[0,4,3,0]\n0', output: '[0,3]', isHidden: true },
      { input: '[1000000,2000000,3000000]\n5000000', output: '[1,2]', isHidden: true },
      { input: '[1,2]\n3', output: '[0,1]', isHidden: true },
      { input: '[5,5,5,5]\n10', output: '[0,1]', isHidden: true },
      { input: '[-3,4,3,90]\n0', output: '[0,2]', isHidden: true }
    ],
    
    starterCode: {
      javascript: `function twoSum(nums, target) {
    // Write your code here
    
}`,
      python: `def twoSum(nums, target):
    # Write your code here
    pass`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your code here
        
    }
}`,
      cpp: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // Write your code here
        
    }
};`,
      c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    // Write your code here
    
}`
    },
    
    xpReward: 10,
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  
  {
    _id: 'lc002',
    title: 'Reverse Integer',
    difficulty: 'Medium',
    description: `Given a signed 32-bit integer x, return x with its digits reversed. If reversing x causes the value to go outside the signed 32-bit integer range [-2^31, 2^31 - 1], then return 0.

Assume the environment does not allow you to store 64-bit integers (signed or unsigned).`,
    
    examples: [
      {
        input: 'x = 123',
        output: '321',
        explanation: ''
      },
      {
        input: 'x = -123',
        output: '-321',
        explanation: ''
      },
      {
        input: 'x = 120',
        output: '21',
        explanation: ''
      }
    ],
    
    constraints: [
      '-2^31 <= x <= 2^31 - 1'
    ],
    
    hints: [
      'Think about the modulo operator and how it can help extract digits.',
      'Be careful about integer overflow.',
      'Check if the reversed integer exceeds 32-bit range before returning.'
    ],
    
    topics: ['Math'],
    companyTags: ['Amazon', 'Apple', 'Bloomberg'],
    
    testCases: [
      // Visible
      { input: '123', output: '321', isHidden: false },
      { input: '-123', output: '-321', isHidden: false },
      { input: '120', output: '21', isHidden: false },
      
      // Hidden
      { input: '0', output: '0', isHidden: true },
      { input: '1534236469', output: '0', isHidden: true }, // Overflow
      { input: '-2147483648', output: '0', isHidden: true }, // Overflow
      { input: '1463847412', output: '2147483641', isHidden: true },
      { input: '-1463847412', output: '-2147483641', isHidden: true },
      { input: '9', output: '9', isHidden: true },
      { input: '-9', output: '-9', isHidden: true }
    ],
    
    starterCode: {
      javascript: `function reverse(x) {
    // Write your code here
    
}`,
      python: `def reverse(x):
    # Write your code here
    pass`,
      java: `class Solution {
    public int reverse(int x) {
        // Write your code here
        
    }
}`,
      cpp: `class Solution {
public:
    int reverse(int x) {
        // Write your code here
        
    }
};`,
      c: `int reverse(int x) {
    // Write your code here
    
}`
    },
    
    xpReward: 25,
    timeComplexity: 'O(log(x))',
    spaceComplexity: 'O(1)'
  },
  
  {
    _id: 'lc003',
    title: 'Palindrome Number',
    difficulty: 'Easy',
    description: `Given an integer x, return true if x is a palindrome, and false otherwise.

An integer is a palindrome when it reads the same forward and backward.

For example, 121 is a palindrome while 123 is not.`,
    
    examples: [
      {
        input: 'x = 121',
        output: 'true',
        explanation: '121 reads as 121 from left to right and from right to left.'
      },
      {
        input: 'x = -121',
        output: 'false',
        explanation: 'From left to right, it reads -121. From right to left, it becomes 121-. Therefore it is not a palindrome.'
      },
      {
        input: 'x = 10',
        output: 'false',
        explanation: 'Reads 01 from right to left. Therefore it is not a palindrome.'
      }
    ],
    
    constraints: [
      '-2^31 <= x <= 2^31 - 1'
    ],
    
    hints: [
      'Negative numbers are not palindromes.',
      'Could you solve it without converting the integer to a string?',
      'Try reversing half of the number.'
    ],
    
    topics: ['Math'],
    companyTags: ['Amazon', 'Microsoft', 'Apple'],
    
    testCases: [
      // Visible
      { input: '121', output: 'true', isHidden: false },
      { input: '-121', output: 'false', isHidden: false },
      { input: '10', output: 'false', isHidden: false },
      
      // Hidden
      { input: '0', output: 'true', isHidden: true },
      { input: '12321', output: 'true', isHidden: true },
      { input: '12345', output: 'false', isHidden: true },
      { input: '1', output: 'true', isHidden: true },
      { input: '1000021', output: 'false', isHidden: true },
      { input: '9999999', output: 'true', isHidden: true },
      { input: '-1', output: 'false', isHidden: true }
    ],
    
    starterCode: {
      javascript: `function isPalindrome(x) {
    // Write your code here
    
}`,
      python: `def isPalindrome(x):
    # Write your code here
    pass`,
      java: `class Solution {
    public boolean isPalindrome(int x) {
        // Write your code here
        
    }
}`,
      cpp: `class Solution {
public:
    bool isPalindrome(int x) {
        // Write your code here
        
    }
};`,
      c: `bool isPalindrome(int x) {
    // Write your code here
    
}`
    },
    
    xpReward: 10,
    timeComplexity: 'O(log(x))',
    spaceComplexity: 'O(1)'
  },
  
  {
    _id: 'lc004',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    description: `Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
    
    examples: [
      {
        input: 's = "()"',
        output: 'true',
        explanation: ''
      },
      {
        input: 's = "()[]{}"',
        output: 'true',
        explanation: ''
      },
      {
        input: 's = "(]"',
        output: 'false',
        explanation: ''
      }
    ],
    
    constraints: [
      '1 <= s.length <= 10^4',
      's consists of parentheses only \'()[]{}\'.'
    ],
    
    hints: [
      'Use a stack data structure.',
      'When you encounter an opening bracket, push it to the stack.',
      'When you encounter a closing bracket, check if it matches the top of the stack.'
    ],
    
    topics: ['String', 'Stack'],
    companyTags: ['Amazon', 'Facebook', 'Microsoft', 'Google'],
    
    testCases: [
      // Visible
      { input: '()', output: 'true', isHidden: false },
      { input: '()[]{}', output: 'true', isHidden: false },
      { input: '(]', output: 'false', isHidden: false },
      
      // Hidden
      { input: '([)]', output: 'false', isHidden: true },
      { input: '{[]}', output: 'true', isHidden: true },
      { input: '', output: 'true', isHidden: true },
      { input: '((', output: 'false', isHidden: true },
      { input: '))', output: 'false', isHidden: true },
      { input: '((((()))))', output: 'true', isHidden: true },
      { input: '(){}}{', output: 'false', isHidden: true }
    ],
    
    starterCode: {
      javascript: `function isValid(s) {
    // Write your code here
    
}`,
      python: `def isValid(s):
    # Write your code here
    pass`,
      java: `class Solution {
    public boolean isValid(String s) {
        // Write your code here
        
    }
}`,
      cpp: `class Solution {
public:
    bool isValid(string s) {
        // Write your code here
        
    }
};`,
      c: `bool isValid(char* s) {
    // Write your code here
    
}`
    },
    
    xpReward: 10,
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  
  {
    _id: 'lc005',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    description: `Given an integer array nums, find the subarray with the largest sum, and return its sum.

A subarray is a contiguous non-empty sequence of elements within an array.`,
    
    examples: [
      {
        input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]',
        output: '6',
        explanation: 'The subarray [4,-1,2,1] has the largest sum 6.'
      },
      {
        input: 'nums = [1]',
        output: '1',
        explanation: 'The subarray [1] has the largest sum 1.'
      },
      {
        input: 'nums = [5,4,-1,7,8]',
        output: '23',
        explanation: 'The subarray [5,4,-1,7,8] has the largest sum 23.'
      }
    ],
    
    constraints: [
      '1 <= nums.length <= 10^5',
      '-10^4 <= nums[i] <= 10^4'
    ],
    
    hints: [
      'Try using Kadane\'s algorithm.',
      'Keep track of the maximum sum ending at the current position.',
      'Update the global maximum as you iterate through the array.'
    ],
    
    topics: ['Array', 'Dynamic Programming', 'Divide and Conquer'],
    companyTags: ['Amazon', 'Microsoft', 'Google', 'Apple', 'Bloomberg'],
    
    testCases: [
      // Visible
      { input: '[-2,1,-3,4,-1,2,1,-5,4]', output: '6', isHidden: false },
      { input: '[1]', output: '1', isHidden: false },
      { input: '[5,4,-1,7,8]', output: '23', isHidden: false },
      
      // Hidden
      { input: '[-1]', output: '-1', isHidden: true },
      { input: '[-2,-1]', output: '-1', isHidden: true },
      { input: '[1,2,3,4,5]', output: '15', isHidden: true },
      { input: '[-1,-2,-3,-4]', output: '-1', isHidden: true },
      { input: '[8,-19,5,-4,20]', output: '21', isHidden: true },
      { input: '[1,2,-1,-2,2,1,-2,1]', output: '3', isHidden: true },
      { input: '[100,-1,100]', output: '199', isHidden: true }
    ],
    
    starterCode: {
      javascript: `function maxSubArray(nums) {
    // Write your code here
    
}`,
      python: `def maxSubArray(nums):
    # Write your code here
    pass`,
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        // Write your code here
        
    }
}`,
      cpp: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        // Write your code here
        
    }
};`,
      c: `int maxSubArray(int* nums, int numsSize) {
    // Write your code here
    
}`
    },
    
    xpReward: 25,
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  }
];
