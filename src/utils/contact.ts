export const CONTACT_CONSTRAINTS = {
  NAME_MAX: 100,
  MESSAGE_MAX: 2000,
} as const;

export const WHATSAPP_DISPLAY_NUMBER = '03020207999';
export const WHATSAPP_E164_NUMBER = '923020207999';
export const SALE_TITLE = 'Flavorist Fast Food Setup Sale';

export function buildWhatsAppUrl(name: string, message: string): string {
  const cleanName = name.trim().slice(0, CONTACT_CONSTRAINTS.NAME_MAX);
  const cleanMessage = message.trim().slice(0, CONTACT_CONSTRAINTS.MESSAGE_MAX);

  let text = `Hi, I am interested in the ${SALE_TITLE}.`;
  if (cleanName && cleanMessage) {
    text = `Hi, my name is ${cleanName}. Regarding ${SALE_TITLE}: ${cleanMessage}`;
  } else if (cleanName) {
    text = `Hi, my name is ${cleanName}. I am interested in the ${SALE_TITLE}.`;
  } else if (cleanMessage) {
    text = `Hi, regarding ${SALE_TITLE}: ${cleanMessage}`;
  }

  return `https://wa.me/${WHATSAPP_E164_NUMBER}?text=${encodeURIComponent(text)}`;
}
