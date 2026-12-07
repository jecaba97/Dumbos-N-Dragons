import type { SubclassDefinition } from '../types/dnd';

/**
 * 1 Subclase SRD 2024 funcional por cada una de las 12 clases base.
 * Nivel de desbloqueo en reglas D&D 2024: Nivel 3.
 */
export const SRD_SUBCLASSES: SubclassDefinition[] = [
  // 1. BÁRBARO — Senda del Berserker
  {
    id: 'barbaro-berserker',
    classId: 'barbaro',
    name: 'Senda del Berserker',
    description:
      'Canalizas tu Furia en una violencia pura e imparable que desata golpes devastadores e inmunidad al miedo.',
    featuresByLevel: {
      3: [
        {
          name: 'Frenesí',
          description:
            'Si usas Ataque Temerario estando en Furia, el primer impacto en tu turno con un arma de FUE inflige dados d6 adicionales iguales a tu bonificador de daño de Furia.',
        },
      ],
      6: [
        {
          name: 'Furia Insensata',
          description:
            'Mientras estás en Furia, eres inmune a las condiciones Hechizado y Asustado (y las suspendes si ya las sufrías).',
        },
      ],
      10: [
        {
          name: 'Represalia',
          description:
            'Cuando sufres daño de una criatura a 5 pies, puedes usar tu reacción para realizar un ataque cuerpo a cuerpo contra ella.',
        },
      ],
      14: [
        {
          name: 'Presencia Intimidante',
          description:
            'Como acción adicional, los enemigos en una emanación de 30 pies deben superar una salvación de SAB (CD 8 + BC + mod. FUE) o quedar Asustados durante 1 minuto (1/DL o gastando una Furia).',
        },
      ],
    },
  },

  // 2. BARDO — Colegio del Conocimiento
  {
    id: 'bardo-conocimiento',
    classId: 'bardo',
    name: 'Colegio del Conocimiento',
    description:
      'Eruditos, cronistas y maestros de la palabra aguda que combinan sabiduría arcana con réplicas desconcertantes.',
    featuresByLevel: {
      3: [
        {
          name: 'Competencias Adicionales',
          description: 'Obtienes competencia en tres habilidades cualesquiera de tu elección.',
        },
        {
          name: 'Palabras Cortantes',
          description:
            'Reacción: cuando una criatura a 60 pies tira daño, ataque o prueba de característica, gasta un dado de Inspiración Bárdica y réstalo de su resultado.',
        },
      ],
      6: [
        {
          name: 'Descubrimientos Mágicos',
          description:
            'Aprendes dos conjuros de tu elección de las listas de Clérigo, Druida o Mago que cuentan como conjuros de Bardo siempre preparados.',
        },
      ],
      14: [
        {
          name: 'Habilidad Inigualable',
          description:
            'Cuando fallas una prueba de característica o tirada de ataque, puedes tirar un dado de Inspiración Bárdica y sumarlo (solo se gasta si logras el éxito).',
        },
      ],
    },
    modifiers: {
      extraSkillProficiencies: 3,
    },
  },

  // 3. BRUJO — Patrón Infernal
  {
    id: 'brujo-infernal',
    classId: 'brujo',
    name: 'Patrón Infernal',
    description:
      'Has sellado un pacto con un señor de los Nueve Infiernos o el Abismo, obteniendo llamas destructivas y vigor oscuro.',
    featuresByLevel: {
      3: [
        {
          name: 'Bendición del Oscuro',
          description:
            'Cuando reduces a 0 PG a un enemigo (o alguien lo hace a 10 pies de ti), ganas PG temporales iguales a tu mod. CAR + tu nivel de Brujo.',
        },
        {
          name: 'Conjuros Infernales',
          description: 'Tienes siempre preparados conjuros otorgados por tu Patrón Infernal al alcanzar cada nivel.',
        },
      ],
      6: [
        {
          name: 'Suerte del Oscuro',
          description:
            'Al realizar una prueba de característica o tirada de salvación, añade 1d10 al resultado (usos = mod. CAR/DL).',
        },
      ],
      10: [
        {
          name: 'Resistencia Infernal',
          description:
            'Tras un Descanso Corto o Largo, eliges un tipo de daño (excepto fuerza) para ganar Resistencia hasta cambiarlo.',
        },
      ],
      14: [
        {
          name: 'Arrojar a través del Infierno',
          description:
            'Al impactar con un ataque, el objetivo hace una salvación de CAR o es desterrado a los planos inferiores sufriendo 8d10 de daño psíquico (1/DL o gastando espacio de Pacto).',
        },
      ],
    },
    alwaysPreparedSpells: {
      3: ['manos-ardientes', 'orden-imperiosa'],
      5: ['bola-fuego', 'reprension-infernal'],
      7: ['muro-fuego'],
      9: ['cono-frio'],
    },
  },

  // 4. CLÉRIGO — Dominio de la Vida
  {
    id: 'clerigo-vida',
    classId: 'clerigo',
    name: 'Dominio de la Vida',
    description:
      'Canalizas la energía positiva primordial que sostiene la existencia, potenciando tus conjuros curativos al máximo.',
    featuresByLevel: {
      3: [
        {
          name: 'Discípulo de la Vida',
          description:
            'Cuando lanzas un conjuro con un espacio que restaura PG, el objetivo recupera 2 + nivel del espacio de PG adicionales.',
        },
        {
          name: 'Preservar la Vida (Canalizar Divinidad)',
          description:
            'Acción mágica: repartes hasta 5 × tu nivel de Clérigo en PG entre criaturas ensangrentadas a 30 pies (hasta la mitad de sus PG máximos).',
        },
      ],
      6: [
        {
          name: 'Sanador Bendito',
          description:
            'Cuando lanzas un conjuro de curación con espacio sobre otra criatura, tú también recuperas 2 + nivel del espacio PG.',
        },
      ],
      17: [
        {
          name: 'Curación Suprema',
          description:
            'En lugar de tirar dados para restaurar PG con un conjuro, utilizas el valor máximo posible de cada dado.',
        },
      ],
    },
    alwaysPreparedSpells: {
      3: ['bendicion', 'curar-heridas', 'ayuda', 'restablecimiento-menor'],
      5: ['revivificar'],
      9: ['curar-heridas-masa'],
    },
  },

  // 5. DRUIDA — Círculo de la Tierra
  {
    id: 'druida-tierra',
    classId: 'druida',
    name: 'Círculo de la Tierra',
    description:
      'Místico guardián de las tierras antiguas que vincula su magia a biomas áridos, polares, templados o tropicales.',
    featuresByLevel: {
      3: [
        {
          name: 'Conjuros del Círculo',
          description:
            'Tras cada Descanso Largo eliges un tipo de tierra (Árida, Polar, Templada o Tropical) cuyos conjuros quedan siempre preparados.',
        },
        {
          name: 'Ayuda de la Tierra',
          description:
            'Acción mágica (gastando Forma Salvaje): flores y espinas brotan en una esfera de 10 pies a 60 pies, infligiendo 2d6 necrótico (Salv. CON) a enemigos y curando 2d6 a un aliado.',
        },
      ],
      6: [
        {
          name: 'Recuperación Natural',
          description:
            'Lanzas uno de tus conjuros de Círculo sin espacio (1/DL) y en un Descanso Corto recuperas espacios cuya suma sea la mitad de tu nivel.',
        },
      ],
      10: [
        {
          name: 'Guardián de la Naturaleza',
          description:
            'Inmune a Envenenado y ganas Resistencia al tipo de daño asociado a la tierra elegida.',
        },
      ],
      14: [
        {
          name: 'Santuario de la Naturaleza',
          description:
            'Gastas Forma Salvaje para crear un cubo espectral de 15 pies que otorga cobertura media y tu resistencia elemental a los aliados.',
        },
      ],
    },
    alwaysPreparedSpells: {
      3: ['paso-brumoso', 'pasar-sin-rastro'],
      5: ['bola-fuego'],
      7: ['polimorfar'],
      9: ['cono-frio'],
    },
  },

  // 6. EXPLORADOR — Cazador
  {
    id: 'explorador-cazador',
    classId: 'explorador',
    name: 'Cazador',
    description:
      'Especialista en abatir monstruos y presas peligrosas con precisión letal y tácticas defensivas adaptables.',
    featuresByLevel: {
      3: [
        {
          name: 'Sabiduría del Cazador',
          description:
            'Al marcar a una criatura con Marca del Cazador, conoces al instante sus inmunidades, resistencias y vulnerabilidades.',
        },
        {
          name: 'Presa del Cazador',
          description:
            'Elige tras cada Descanso Corto/Largo: Asesino de Colosos (+1d8 daño 1/turno a objetivos heridos) o Rompedor de Hordas (ataque extra a otro enemigo adyacente).',
        },
      ],
      7: [
        {
          name: 'Tácticas Defensivas',
          description:
            'Elige tras cada Descanso Corto/Largo: Escapar de la Horda (desventaja en ataques de oportunidad contra ti) o Defensa contra Multiataque (+4 CA tras recibir un impacto).',
        },
      ],
      11: [
        {
          name: 'Presa Superior del Cazador',
          description:
            'Una vez por turno, al infligir daño adicional con Marca del Cazador, otra criatura a 30 pies sufre el mismo daño.',
        },
      ],
      15: [
        {
          name: 'Defensa Superior del Cazador',
          description:
            'Cuando recibes daño, usas tu reacción para ganar Resistencia a ese daño y a todos los daños del mismo tipo hasta el final del turno.',
        },
      ],
    },
  },

  // 7. GUERRERO — Campeón
  {
    id: 'guerrero-campeon',
    classId: 'guerrero',
    name: 'Campeón',
    description:
      'Perfección marcial pura: golpes críticos ampliados, atletismo sobresaliente y tenacidad heroica en combate.',
    featuresByLevel: {
      3: [
        {
          name: 'Crítico Mejorado',
          description: 'Tus tiradas de ataque con armas y golpes desarmados logran un golpe crítico con un 19 o 20 natural.',
        },
        {
          name: 'Atleta Extraordinario',
          description:
            'Tienes Ventaja en tiradas de Iniciativa y pruebas de Atletismo. Tras lograr un crítico puedes moverte hasta la mitad de tu velocidad sin provocar ataques de oportunidad.',
        },
      ],
      7: [
        {
          name: 'Estilo de Combate Adicional',
          description: 'Obtienes una segunda dote de Estilo de Combate de tu elección.',
        },
      ],
      10: [
        {
          name: 'Guerrero Heroico',
          description: 'Al comienzo de cada uno de tus turnos en combate, si no tienes Inspiración Heroica, la obtienes.',
        },
      ],
      15: [
        {
          name: 'Crítico Superior',
          description: 'Tus ataques con armas y golpes desarmados logran un golpe crítico con un 18, 19 o 20 natural.',
        },
      ],
      18: [
        {
          name: 'Superviviente',
          description:
            'Tienes Ventaja en salvaciones contra la muerte (un 18-20 cuenta como 20) y recuperas 5 + mod. CON PG al inicio de tu turno si estás ensangrentado.',
        },
      ],
    },
  },

  // 8. HECHICERO — Hechicería Dracónica
  {
    id: 'hechicero-draconico',
    classId: 'hechicero',
    name: 'Hechicería Dracónica',
    description:
      'La magia ancestral de los dragones corre por tus venas, endureciendo tu piel y potenciando tus conjuros elementales.',
    featuresByLevel: {
      3: [
        {
          name: 'Resistencia Dracónica',
          description:
            'Tus PG máximos aumentan en +1 por nivel de Hechicero (aplicado automáticamente) y sin armadura tu CA base es 10 + mod. DES + mod. CAR.',
        },
        {
          name: 'Conjuros Dracónicos',
          description: 'Siempre tienes preparados los conjuros de tu herencia dracónica al alcanzar cada nivel.',
        },
      ],
      6: [
        {
          name: 'Afinidad Elemental',
          description:
            'Elige un tipo de daño dracónico (Ácido, Frío, Fuego, Relámpago o Veneno): ganas Resistencia y sumas tu mod. CAR al daño de conjuros de ese tipo.',
        },
      ],
      14: [
        {
          name: 'Alas de Dragón',
          description:
            'Acción adicional: despliegas alas espectrales durante 1 hora con velocidad de vuelo de 60 pies (1/DL o 3 Puntos de Hechicería).',
        },
      ],
      18: [
        {
          name: 'Compañero Dragón',
          description:
            'Lanzas Invocar Dragón sin componente material ni concentración (duración 1 minuto) una vez gratis por Descanso Largo.',
        },
      ],
    },
    alwaysPreparedSpells: {
      3: ['manos-ardientes', 'aliento-dragon'],
      5: ['volar'],
      9: ['cono-frio'],
    },
    modifiers: {
      hpPerLevel: 1,
    },
  },

  // 9. MAGO — Evocador
  {
    id: 'mago-evocador',
    classId: 'mago',
    name: 'Evocador',
    description:
      'Maestro de las energías elementales explosivas capaz de esculpir sus conjuros de área para proteger a sus aliados.',
    featuresByLevel: {
      3: [
        {
          name: 'Erudito de la Evocación',
          description: 'Añades dos conjuros de Evocación gratis a tu libro de conjuros (y uno extra al desbloquear nuevos niveles de conjuro).',
        },
        {
          name: 'Truco Potente',
          description:
            'Cuando una criatura supera la salvación contra uno de tus trucos o fallas el ataque, aun así sufre la mitad del daño del truco.',
        },
      ],
      6: [
        {
          name: 'Esculpir Conjuros',
          description:
            'Al lanzar un conjuro de Evocación, eliges hasta 1 + nivel del conjuro criaturas que superan automáticamente la salvación y no reciben daño.',
        },
      ],
      10: [
        {
          name: 'Evocación Potenciada',
          description: 'Añades tu modificador de Inteligencia a una tirada de daño de cualquier conjuro de Evocación de Mago que lances.',
        },
      ],
      14: [
        {
          name: 'Sobrecanalizar',
          description:
            'Al lanzar un conjuro de Mago de nivel 1 a 5 que inflija daño, puedes causar el daño máximo posible (el primer uso por DL es gratuito).',
        },
      ],
    },
  },

  // 10. MONJE — Guerrero de la Mano Abierta
  {
    id: 'monje-mano-abierta',
    classId: 'monje',
    name: 'Guerrero de la Mano Abierta',
    description:
      'Maestro absoluto del combate sin armas capaz de derribar, empujar y sanar su propio cuerpo mediante disciplina.',
    featuresByLevel: {
      3: [
        {
          name: 'Técnica de la Mano Abierta',
          description:
            'Al impactar con Ráfaga de Golpes puedes: Aturdir reacciones (Adición), Empujar 15 pies (Salv. FUE) o Derribar (Salv. DES).',
        },
      ],
      6: [
        {
          name: 'Plenitud del Cuerpo',
          description:
            'Como acción adicional, tiras tu dado de Artes Marciales + mod. SAB para recuperar PG (usos = mod. SAB/DL).',
        },
      ],
      11: [
        {
          name: 'Paso de Flota',
          description:
            'Cuando usas una acción adicional distinta de Paso del Viento, también puedes usar Paso del Viento gratis.',
        },
      ],
      17: [
        {
          name: 'Palma Vibratoria',
          description:
            'Gastas 4 Puntos de Concentración al impactar para implantar vibraciones letales (10d12 fuerza en Salv. CON fallida).',
        },
      ],
    },
  },

  // 11. PALADÍN — Juramento de Devoción
  {
    id: 'paladin-devocion',
    classId: 'paladin',
    name: 'Juramento de Devoción',
    description:
      'Caballero de luz y honor inquebrantable que imbuye su arma con esplendor sagrado y protege a los inocentes.',
    featuresByLevel: {
      3: [
        {
          name: 'Arma Sagrada (Canalizar Divinidad)',
          description:
            'Cuando realizas la acción de Atacar, imbuyes un arma durante 10 minutos sumando tu mod. CAR (mín. +1) a las tiradas de ataque y emitiendo luz brillante.',
        },
        {
          name: 'Conjuros de Juramento',
          description: 'Tienes siempre preparados los conjuros sagrados del Juramento de Devoción.',
        },
      ],
      7: [
        {
          name: 'Aura de Devoción',
          description: 'Tú y tus aliados dentro de tu Aura de Protección sois inmunes a la condición Hechizado.',
        },
      ],
      15: [
        {
          name: 'Castigo de Protección',
          description:
            'Tu Castigo Divino envuelve a ti y a tus aliados a 30 pies en cobertura media (+2 CA) hasta el inicio de tu siguiente turno.',
        },
      ],
      20: [
        {
          name: 'Halo Sagrado',
          description:
            'Acción adicional (10 min, 1/DL): irradias luz solar de 30 pies infligiendo daño radiante a enemigos y otorgando ventaja contra conjuros de infernales y muertos vivientes.',
        },
      ],
    },
    alwaysPreparedSpells: {
      3: ['proteccion-bien-mal', 'escudo'],
      5: ['ayuda', 'zona-verdad'],
      9: ['disipar-magia'],
    },
  },

  // 12. PÍCARO — Ladrón
  {
    id: 'picaro-ladron',
    classId: 'picaro',
    name: 'Ladrón',
    description:
      'Acróbata veloz y experto en artilugios capaz de usar objetos mágicos y escalar cualquier obstáculo sin esfuerzo.',
    featuresByLevel: {
      3: [
        {
          name: 'Manos Rápidas',
          description:
            'Puedes usar tu Acción Astuta para hacer pruebas de Juego de Manos (forzar cerraduras/desactivar trampas) o realizar la acción Utilizar / Magia con objetos.',
        },
        {
          name: 'Trabajo en Alturas',
          description:
            'Obtienes velocidad de trepar igual a tu velocidad y determinas tu distancia de salto usando Destreza.',
        },
      ],
      9: [
        {
          name: 'Sigilo Supremo',
          description:
            'Ganas una opción de Golpe Astuto (Ataque Furtivo Sigiloso: cuesta 1d6) para permanecer oculto tras atacar si acabas detrás de cobertura.',
        },
      ],
      13: [
        {
          name: 'Usar Objeto Mágico',
          description:
            'Puedes sintonizar hasta 4 objetos mágicos, lanzar pergaminos de conjuro y conservar cargas al usar objetos con 1d6 (con un 6 no gasta carga).',
        },
      ],
      17: [
        {
          name: 'Reflejos de Ladrón',
          description: 'Tienes dos turnos durante el primer asalto de cualquier combate (el segundo a tu Iniciativa − 10).',
        },
      ],
    },
  },
];
