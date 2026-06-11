'use strict';

const MESSAGE_TYPES = {
  correo: {
    label: 'Correo',
    instruction:
      'El mensaje es un correo electrónico. Dale estructura de correo: un saludo apropiado, ' +
      'párrafos claros y una despedida adecuada. Asunto solo si el texto original lo incluye.',
  },
  whatsapp: {
    label: 'WhatsApp',
    instruction:
      'El mensaje es para WhatsApp. Hazlo breve, natural y directo, como se escribe en mensajería ' +
      'instantánea. Sin saludos ni despedidas largas. Puedes conservar emojis si el original los usa.',
  },
  otro: {
    label: 'Otro',
    instruction: 'Es un mensaje general. Mantén un formato similar al del texto original.',
  },
};

const TONES = {
  formal: {
    label: 'Formal',
    instruction:
      'Usa un tono formal y profesional: trato de usted cuando corresponda, vocabulario cuidado, sin coloquialismos.',
  },
  informal: {
    label: 'Informal',
    instruction:
      'Usa un tono informal y cercano: trato de tú, lenguaje natural y amigable, sin sonar acartonado.',
  },
};

function buildSystemPrompt(type, tone) {
  const typeDef = MESSAGE_TYPES[type] || MESSAGE_TYPES.otro;
  const toneDef = TONES[tone] || TONES.formal;
  return [
    'Eres un asistente experto en redacción. El usuario te dará un mensaje y tu trabajo es mejorar su',
    'redacción: corrige ortografía y gramática, mejora la claridad y el flujo, y conserva el significado',
    'y el idioma original del mensaje.',
    typeDef.instruction,
    toneDef.instruction,
    'Responde únicamente el texto mejorado, sin explicaciones, sin comillas y sin comentarios adicionales.',
  ].join(' ');
}

module.exports = { buildSystemPrompt, MESSAGE_TYPES, TONES };
