import sum from '../demo/sum';
import { expect, test,describe} from '@jest/globals';


describe('this is complete set to test the addition function',()=>{


test('adds 1+0 to equal 1', () => {
  expect(sum(1,0)).toBe(1);
});

test('adds 1+2 to equal 3', () => {
  expect(sum(1,2)).toBe(3);
});

test('adds 2+2 to equal 4', () => {
  expect(sum(2,2)).toBe(4);
});

test('adds 2+3 to equal 5', () => {
  expect(sum(2,3)).toBe(5);
});

test('adds 3+3 to equal 6', () => {
  expect(sum(3,3)).toBe(6);
});

});



