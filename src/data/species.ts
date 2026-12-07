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
        name: 'Linaje Élfico',
        description: 'Elige Drow, Alto Elfo o Elfo de los Bosques; obtienes un truco y conjuros innatos a niveles 3 y 5.',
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
      {
        name: 'Linaje Gnomo',
        description: 'Elige Gnomo de los Bosques (Ilusión Menor + Hablar con Animales) o Gnomo de las Rocas (Remendar + Prestidigitación + artilugios).',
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
        name: 'Legado Infernal',
        description: 'Elige Abisal, Ctónico o Infernal: obtienes resistencia elemental, un truco y conjuros a niveles 3 y 5.',
      },
      {
        name: 'Presencia de Otro Mundo',
        description: 'Conoces el truco Taumaturgia.',
      },
    ],
  },
];
