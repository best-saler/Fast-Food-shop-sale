import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  CONTACT_CONSTRAINTS,
  SALE_TITLE,
  WHATSAPP_E164_NUMBER,
} from './contact';

test('buildWhatsAppUrl uses default greeting when fields are blank', () => {
  const url = buildWhatsAppUrl('   ', '');
  assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_E164_NUMBER}?text=`));
  assert.equal(
    decodeURIComponent(url.split('?text=')[1]),
    `Hi, I am interested in the ${SALE_TITLE}.`
  );
});

test('buildWhatsAppUrl includes trimmed name and message', () => {
  const url = buildWhatsAppUrl('  Bilal Ahmed  ', '  Price and viewing time?  ');
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.equal(
    decoded,
    `Hi, my name is Bilal Ahmed. Regarding ${SALE_TITLE}: Price and viewing time?`
  );
});

test('buildWhatsAppUrl handles name only or message only', () => {
  const nameOnly = decodeURIComponent(buildWhatsAppUrl('Sara', '').split('?text=')[1]);
  assert.equal(nameOnly, `Hi, my name is Sara. I am interested in the ${SALE_TITLE}.`);

  const msgOnly = decodeURIComponent(buildWhatsAppUrl('', 'Is it available?').split('?text=')[1]);
  assert.equal(msgOnly, `Hi, regarding ${SALE_TITLE}: Is it available?`);
});

test('buildWhatsAppUrl caps name and message length', () => {
  const longName = 'N'.repeat(CONTACT_CONSTRAINTS.NAME_MAX + 50);
  const longMessage = 'M'.repeat(CONTACT_CONSTRAINTS.MESSAGE_MAX + 50);
  const decoded = decodeURIComponent(buildWhatsAppUrl(longName, longMessage).split('?text=')[1]);
  assert.ok(!decoded.includes('N'.repeat(CONTACT_CONSTRAINTS.NAME_MAX + 1)));
  assert.ok(!decoded.includes('M'.repeat(CONTACT_CONSTRAINTS.MESSAGE_MAX + 1)));
});
