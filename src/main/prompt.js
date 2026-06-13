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

const PERSONAS = {
  primera: {
    label: 'Primera persona',
    instruction: 'Redacta en primera persona (yo / nosotros).',
  },
  segunda: {
    label: 'Segunda persona',
    instruction: 'Redacta dirigiéndote al lector en segunda persona (tú / usted).',
  },
  tercera: {
    label: 'Tercera persona',
    instruction: 'Redacta en tercera persona, de forma impersonal (él / ella / ellos).',
  },
};

const LENGTHS = {
  original: 'Conserva una longitud similar a la del mensaje original; no lo alargues innecesariamente.',
  breve: 'Sé breve y conciso: ve directo al punto y elimina lo superfluo.',
  detallada: 'Puedes desarrollar y detallar más el mensaje para que quede completo.',
};

const LANGUAGES = {
  es: 'Devuelve el resultado en español.',
  en: 'Devuelve el resultado en inglés (English).',
};

function buildSystemPrompt({ type, tone, persona, customPrompt, examples, length, language, noInvent } = {}) {
  const typeDef = MESSAGE_TYPES[type] || MESSAGE_TYPES.otro;
  const toneDef = TONES[tone] || TONES.formal;

  const parts = [
    'Eres un asistente experto en redacción. El usuario te dará un mensaje y tu trabajo es mejorar su',
    'redacción: corrige ortografía y gramática, mejora la claridad y el flujo, y conserva el significado',
    'y el idioma original del mensaje.',
    typeDef.instruction,
    toneDef.instruction,
    LENGTHS[length] || LENGTHS.original,
  ];

  if (LANGUAGES[language]) parts.push(LANGUAGES[language]);

  if (noInvent !== 'off') {
    parts.push(
      'No inventes datos, nombres, cifras ni información que no esté en el mensaje original; ' +
        'si falta algún dato, déjalo indicado entre corchetes.'
    );
  }

  if (PERSONAS[persona]) parts.push(PERSONAS[persona].instruction);

  if (typeof customPrompt === 'string' && customPrompt.trim()) {
    parts.push(`Instrucciones adicionales del usuario: ${customPrompt.trim()}`);
  }

  const cleanExamples = Array.isArray(examples)
    ? examples.filter((e) => typeof e === 'string' && e.trim())
    : [];
  if (cleanExamples.length) {
    parts.push(
      'A continuación tienes ejemplos del estilo de escritura del usuario; imita su tono, registro y forma ' +
        'sin copiar su contenido literal:'
    );
    cleanExamples.forEach((e, i) => parts.push(`Ejemplo ${i + 1}: ${e.trim()}`));
  }

  parts.push(
    'Responde únicamente el texto mejorado, sin explicaciones, sin comillas y sin comentarios adicionales.'
  );

  return parts.join(' ');
}

module.exports = { buildSystemPrompt, MESSAGE_TYPES, TONES, PERSONAS };
