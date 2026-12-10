/**
 * Everything on the public website that points somewhere else, or that Legal must fill in, lives here.
 * Search the project for "[" to find a placeholder that still needs a real value.
 */

/** The EasyEats WhatsApp number in international format, digits only, for example 27821234567. */
export const WHATSAPP_NUMBER = '27670912772';

export const whatsappUrl = (number: string = WHATSAPP_NUMBER, text = 'Hi') => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
export const WHATSAPP_URL = whatsappUrl();

/** The iPhone picture of the EasyEats chat shown in the "Hungry?" panel. */
export const HUNGRY_PHONE_IMG = 'https://res.cloudinary.com/dfxorvtuc/image/upload/v1796931049/Iphone_14_-_4_1_pzebbx.png';

export const SOCIAL = [
  { name: 'Facebook', href: 'https://www.facebook.com/' },
  { name: 'X', href: 'https://x.com/' },
  { name: 'Instagram', href: 'https://www.instagram.com/' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/' },
] as const;

/** The responsible party under POPIA. Legal fills these in before the privacy policy goes live. */
export const LEGAL = {
  companyName: '[Registered company name]',
  registrationNumber: '[Company registration number]',
  address: '[Registered address]',
  informationOfficer: '[Information Officer name]',
  privacyEmail: '[privacy email address]',
  lastUpdated: '[Date]',
} as const;
