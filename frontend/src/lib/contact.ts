/** WhatsApp hides some customers' numbers and gives only an internal ID, which means nothing to a reader. */
export function displayPhone(contact?: string): string | undefined {
  return contact?.endsWith("@lid") ? "Number hidden by WhatsApp" : contact;
}
