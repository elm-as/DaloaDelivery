/** Lien WhatsApp d'un numéro ivoirien, enregistré avec ou sans l'indicatif 225. */
export function whatsappUrl(phone?: string | null): string | null {
  let digits = (phone ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (digits.length === 13 && digits.startsWith('225')) digits = digits.slice(3);
  return digits.length === 10 ? `https://wa.me/225${digits}` : null;
}
