// Import the 'expect' function from the Chai assertion library
const { expect } = require('chai');

// Import the function we want to test
const { generateUniqueCode } = require('../utils/codeGenerator');

// 'describe' creates a test suite, a container for a group of related tests.
describe('Code Generator Utility', () => {

  // 'it' defines an individual test case. The string describes what the test should do.
  it('should return a string of exactly 8 characters', () => {
    // 1. Call the function to get its output
    const code = generateUniqueCode();

    // 2. Use 'expect' to make an assertion about the output
    // We expect the 'length' property of the 'code' variable to be equal to 8.
    expect(code).to.have.lengthOf(8);
  });

  it('should return a string containing only uppercase letters and numbers', () => {
    // 1. Call the function
    const code = generateUniqueCode();

    // 2. Use a regular expression to define the pattern of valid characters
    // ^[A-Z0-9]+$ means the string must start (^) and end ($) with one or more (+)
    // characters from the set of A-Z and 0-9.
    const validPattern = /^[A-Z0-9]+$/;

    // 3. Make the assertion
    // We expect the 'code' variable to match the 'validPattern'.
    expect(code).to.match(validPattern);
  });

});
