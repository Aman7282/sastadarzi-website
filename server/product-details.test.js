import assert from 'node:assert/strict';
import test from 'node:test';

process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_USER ||= 'test';
process.env.DB_NAME ||= 'test';
process.env.JWT_SECRET ||= 'test-secret-with-at-least-thirty-two-characters';

const { details } = await import('./cms.js');

test('product metadata keeps options and manual FAQs', () => {
  const saved = JSON.parse(details({
    details: {
      options: ['custom', 'rtw', 'rts'],
      faqs: [{ question: 'Can I request a different sleeve?', answer: 'Yes, ask us on WhatsApp.' }],
    },
  }));

  assert.deepEqual(saved.options, ['custom', 'rtw', 'rts']);
  assert.deepEqual(saved.faqs, [
    { question: 'Can I request a different sleeve?', answer: 'Yes, ask us on WhatsApp.' },
  ]);
});

test('product metadata rejects unknown options and incomplete FAQs', () => {
  assert.throws(
    () => details({ details: { options: ['made-up-option'] } }),
    /Choose valid product options/,
  );
  assert.throws(
    () => details({ details: { faqs: [{ question: 'Shipping?' }] } }),
    /Complete each FAQ/,
  );
});
