import { answerQuestion } from './helpChat';

const idFor = async (q) => {
  const topic = await answerQuestion(q);
  return topic ? topic.id : null;
};

test('include-word questions reach the include answer', async () => {
  expect(await idFor('How do include words work?')).toBe('includes');
  expect(await idFor('can I make it only show listings with "sp" in them')).toBe('includes');
  expect(await idFor('a listing must mention a word')).toBe('includes');
});

test('"what does Pro include" is NOT captured by the include answer', async () => {
  expect(await idFor('What does Pro include?')).not.toBe('includes');
  expect(await idFor('does basic include facebook')).not.toBe('includes');
});

test('exclusion questions still reach the exclusion answer', async () => {
  expect(await idFor('How do excluded words work?')).toBe('exclusions');
});
