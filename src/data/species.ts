import type { SpeciesDefinition } from '../types/dnd';

export const SRD_SPECIES: SpeciesDefinition[] = [
  {
    id: 'humano',
    name: 'Humano',
    size: 'Pequeño o Mediano',
    speed: 30,
    darkvision: 0,
    description: 'Versátiles, ambiciosos y resilientes, los humanos se adaptan a cualquier senda aventurera.',
    extraOriginFeat: true,
    traits: [
      {
        name: 'Ingenioso',
        description: 'Obtienes Inspiración Heroica siempre que terminas un Descanso Largo.',
      },
      {
        name: 'Habilidoso',
        description: 'Obtienes competencia en una habilidad de tu elección.',
      },
      {
        name: 'Versátil',
        description: 'Obtienes una Dote de Origen adicional de tu elección.',
      },
    ],
    modifiers: {
      extraSkillProficiencies: 1,
    },
  },
  {
    id: 'elfo',
    name: 'Elfo',
    size: 'Mediano',
    speed: 30,
    darkvision: 60,
    description: 'Seres gráciles de larga vida conectados con la magia de los planos feéricos.',
    traits: [
      {
        name: 'Visión en la Oscuridad (60 pies)',
        description: 'Ves en luz tenue como si fuera brillante y en oscuridad como luz tenue hasta 60 pies.',
      },
      {
        name: 'Ascendencia Feérica',
        description: 'Tienes Ventaja en tiradas de salvación para evitar o terminar la condición Hechizado.',
      },
      {
        name: 'Sentidos Agudos',
        description: 'Competencia en Perspicacia, Percepción o Supervivencia.',
      },
      {
        name: 'Trance',
        description: 'No necesitas dormir y la magia no puede dormirte. Terminas un Descanso Largo en 4 horas de meditación.',
      },
    ],
    lineages: [
      {
        id: 'alto-elfo',
        name: 'Alto Elfo',
        description: 'Herederos de antiguas tradiciones arcanas; dominan trucos versátiles y teletransporte feérico.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'prestidigitacion' },
          { unlockLevel: 3, spellNameOrId: 'detectar-magia' },
          { unlockLevel: 5, spellNameOrId: 'paso-brumoso' },
        ],
        features: [
          {
            name: 'Linaje Alto Elfo',
            description: 'Puedes cambiar el truco de Prestidigitación por cualquier otro truco de Mago tras un Descanso Largo.',
          },
        ],
      },
      {
        id: 'elfo-bosque',
        name: 'Elfo del Bosque',
        description: 'Rápidos y sigilosos guardianes de los bosques primigenios con velocidad aumentada.',
        speedOverride: 35,
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'druidicismo' },
          { unlockLevel: 3, spellNameOrId: 'paso-largo' },
          { unlockLevel: 5, spellNameOrId: 'pasar-sin-rastro' },
        ],
        features: [
          {
            name: 'Pies Ligeros (35 pies)',
            description: 'Tu velocidad base caminando aumenta a 35 pies.',
          },
        ],
      },
      {
        id: 'drow',
        name: 'Drow',
        description: 'Elfos de la Infraoscuridad con visión superior en las tinieblas y magia sombría.',
        darkvisionOverride: 120,
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'luces-danzantes' },
          { unlockLevel: 3, spellNameOrId: 'fuego-feerico' },
          { unlockLevel: 5, spellNameOrId: 'oscuridad' },
        ],
        features: [
          {
            name: 'Visión en la Oscuridad Superior (120 pies)',
            description: 'Tu alcance de Visión en la Oscuridad aumenta a 120 pies.',
          },
        ],
      },
    ],
  },
  {
    id: 'enano',
    name: 'Enano',
    size: 'Mediano',
    speed: 30,
    darkvision: 120,
    description: 'Forjados en la piedra y la resistencia, los enanos destacan por su vigor inquebrantable.',
    traits: [
      {
        name: 'Visión en la Oscuridad (120 pies)',
        description: 'Ves en la oscuridad hasta 120 pies.',
      },
      {
        name: 'Resistencia Enana',
        description: 'Resistencia al daño de veneno y Ventaja en salvaciones contra la condición Envenenado.',
      },
      {
        name: 'Dureza Enana',
        description: 'Tus PG máximos aumentan en 1 por cada nivel que tengas (aplicado automáticamente).',
      },
      {
        name: 'Afinidad con la Piedra',
        description: 'Como acción adicional, ganas Sentido de la Vibración a 60 pies sobre piedra durante 10 minutos (BC usos/DL).',
      },
    ],
    modifiers: {
      hpPerLevel: 1,
    },
  },
  {
    id: 'mediano',
    name: 'Mediano',
    size: 'Pequeño',
    speed: 30,
    darkvision: 0,
    description: 'Ágiles, afortunados y valientes pese a su estatura, salen ilesos de los mayores apuros.',
    traits: [
      {
        name: 'Valiente',
        description: 'Tienes Ventaja en tiradas de salvación para evitar o terminar la condición Asustado.',
      },
      {
        name: 'Agilidad de Mediano',
        description: 'Puedes moverte a través del espacio de cualquier criatura que sea al menos un tamaño mayor que tú.',
      },
      {
        name: 'Afortunado',
        description: 'Cuando sacas un 1 natural en un d20 de prueba, puedes volver a tirar y usar el nuevo resultado.',
      },
      {
        name: 'Sigiloso por Naturaleza',
        description: 'Puedes intentar Esconderte incluso cuando solo te oculta una criatura al menos un tamaño mayor que tú.',
      },
    ],
  },
  {
    id: 'draconido',
    name: 'Dracónido',
    size: 'Mediano',
    speed: 30,
    darkvision: 60,
    description: 'Herederos de la sangre de dragones antiguos, portadores de un temible aliento elemental.',
    traits: [
      {
        name: 'Ascendencia Dracónica',
        description: 'Elige un tipo de dragón (Rojo, Azul, Blanco, Negro, Verde, Oro, Plata, etc.) para definir tu tipo de daño.',
      },
      {
        name: 'Arma de Aliento',
        description: 'Reemplaza un ataque para exhalar energía en cono de 15 pies o línea de 30 pies (1d10 escalando, salvación DES). Usos = BC/DL.',
      },
      {
        name: 'Resistencia al Daño',
        description: 'Tienes Resistencia al tipo de daño asociado a tu Ascendencia Dracónica.',
      },
      {
        name: 'Vuelo Dracónico (Nivel 5)',
        description: 'A partir de nivel 5, invocas alas espectrales durante 10 minutos con velocidad de vuelo igual a tu velocidad (1/DL).',
      },
    ],
  },
  {
    id: 'gnomo',
    name: 'Gnomo',
    size: 'Pequeño',
    speed: 30,
    darkvision: 60,
    description: 'Inventivos y curiosos, con mentes afiladas difíciles de doblegar mediante la magia.',
    traits: [
      {
        name: 'Visión en la Oscuridad (60 pies)',
        description: 'Ves en la oscuridad hasta 60 pies.',
      },
      {
        name: 'Astucia Gnoma',
        description: 'Tienes Ventaja en las tiradas de salvación de Inteligencia, Sabiduría y Carisma.',
      },
    ],
    lineages: [
      {
        id: 'gnomo-bosques',
        name: 'Gnomo de los Bosques',
        description: 'Ilusionistas naturales en armonía con las criaturas pequeñas del bosque.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'ilusion-menor' },
          { unlockLevel: 1, spellNameOrId: 'hablar-con-animales' },
        ],
        features: [
          {
            name: 'Afinidad Silvestre',
            description: 'Puedes lanzar Hablar con Animales sin gastar espacio un número de veces igual a tu BC por Descanso Largo.',
          },
        ],
      },
      {
        id: 'gnomo-rocas',
        name: 'Gnomo de las Rocas',
        description: 'Ingenieros incansables capaces de ensamblar pequeños mecanismos de relojería.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'remendar' },
          { unlockLevel: 1, spellNameOrId: 'prestidigitacion' },
        ],
        features: [
          {
            name: 'Artilugios de Relojería',
            description: 'En 10 minutos y gastando 10 PO puedes crear un pequeño dispositivo mecánico que produce un efecto de Prestidigitación.',
          },
        ],
      },
    ],
  },
  {
    id: 'goliat',
    name: 'Goliat',
    size: 'Mediano',
    speed: 35,
    darkvision: 0,
    description: 'Descendientes de gigantes de enorme porte y resistencia sobrehumana.',
    traits: [
      {
        name: 'Ascendencia Gigante',
        description: 'Elige un linaje (Nube, Fuego, Escarcha, Colina, Piedra o Tormenta) con un don sobrenatural (BC usos/DL).',
      },
      {
        name: 'Forma Grande (Nivel 5)',
        description: 'A nivel 5 puedes aumentar a tamaño Grande durante 10 minutos, ganando Ventaja en pruebas de FUE y +10 pies de velocidad (1/DL).',
      },
      {
        name: 'Constitución Poderosa',
        description: 'Ventaja en pruebas para escapar de un agarre y cuentas como un tamaño mayor para capacidad de carga.',
      },
    ],
  },
  {
    id: 'orco',
    name: 'Orco',
    size: 'Mediano',
    speed: 30,
    darkvision: 120,
    description: 'Guerreros tenaces impulsados por una determinación feroz que desafía incluso a la muerte.',
    traits: [
      {
        name: 'Visión en la Oscuridad (120 pies)',
        description: 'Ves en la oscuridad hasta 120 pies.',
      },
      {
        name: 'Descarga de Adrenalina',
        description: 'Puedes usar Correr como acción adicional y ganar PG temporales iguales a tu BC (BC usos/DC o DL).',
      },
      {
        name: 'Resistencia Implacable',
        description: 'Cuando caes a 0 PG sin morir al instante, puedes quedar a 1 PG en su lugar (1/DL).',
      },
    ],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    size: 'Pequeño o Mediano',
    speed: 30,
    darkvision: 60,
    description: 'Tocados por planos inferiores, los tieflings canalizan poderes infernales, abisales o ctónicos.',
    traits: [
      {
        name: 'Visión en la Oscuridad (60 pies)',
        description: 'Ves en la oscuridad hasta 60 pies.',
      },
      {
        name: 'Presencia de Otro Mundo',
        description: 'Conoces el truco Taumaturgia.',
      },
    ],
    lineages: [
      {
        id: 'abisal',
        name: 'Legado Abisal',
        description: 'Vínculo con el caos del Abismo; resistencia al veneno y magia corrosiva.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'taumaturgia' },
          { unlockLevel: 1, spellNameOrId: 'rociada-venenosa' },
          { unlockLevel: 3, spellNameOrId: 'rayo-enfermizo' },
          { unlockLevel: 5, spellNameOrId: 'inmovilizar-persona' },
        ],
        features: [
          {
            name: 'Resistencia Abisal',
            description: 'Tienes Resistencia al daño de veneno.',
          },
        ],
      },
      {
        id: 'ctonico',
        name: 'Legado Ctónico',
        description: 'Tocados por los planos sombríos de Carceri o Hades; resistencia necrótica.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'taumaturgia' },
          { unlockLevel: 1, spellNameOrId: 'toque-helado' },
          { unlockLevel: 3, spellNameOrId: 'vida-falsa' },
          { unlockLevel: 5, spellNameOrId: 'rayo-debilidad' },
        ],
        features: [
          {
            name: 'Resistencia Ctónica',
            description: 'Tienes Resistencia al daño necrótico.',
          },
        ],
      },
      {
        id: 'infernal',
        name: 'Legado Infernal',
        description: 'Herederos del fuego de los Nueve Infiernos; resistencia ígnea y llamas punitivas.',
        innateSpells: [
          { unlockLevel: 1, spellNameOrId: 'taumaturgia' },
          { unlockLevel: 1, spellNameOrId: 'descarga-fuego' },
          { unlockLevel: 3, spellNameOrId: 'reprension-infernal' },
          { unlockLevel: 5, spellNameOrId: 'oscuridad' },
        ],
        features: [
          {
            name: 'Resistencia Infernal',
            description: 'Tienes Resistencia al daño de fuego.',
          },
        ],
      },
    ],
  },
];
