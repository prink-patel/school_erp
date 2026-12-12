export function normalizeIndianE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }
  throw new Error('INVALID_INDIAN_PHONE_FOR_MSG91');
}

export function buildMsg91FlowPayload(params: {
  templateId: string;
  phone: string;
  variables: Record<string, string>;
}) {
  return {
    template_id: params.templateId,
    short_url: '0',
    recipients: [
      {
        mobiles: normalizeIndianE164(params.phone),
        ...params.variables,
      },
    ],
  };
}
