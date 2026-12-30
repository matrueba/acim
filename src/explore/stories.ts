/** What story mode tells about each place. The keys are the ids in sitios.json. */
export interface Story {
  /** The screen says so for as long as the content is not real. */
  sample?: boolean
  /** The card on the left. */
  facts: [label: string, value: string][]
  /** The opening sentence, in large type. */
  lead: string
  body: Block[]
}

/** A paragraph, a heading or a row of photos. */
export type Block = string | { heading: string } | { photos: Photo[] }

export interface Photo {
  /** Path inside public/stories/. */
  file: string
  /** What it shows, for those who cannot see it. */
  alt: string
  caption: string
}

const stories: Record<string, Story> = {
  iglesia: {
    sample: true,
    facts: [
      ['Tipo', 'Iglesia parroquial'],
      ['Época', 'Siglo XVI'],
      ['Estilo', 'Gótico tardío'],
      ['Materiales', 'Mampostería y granito'],
      ['Dedicada a', 'Santa Marina'],
      ['Fiesta', '18 de julio'],
      ['Visitas', 'Domingos, de 12:00 a 13:00'],
    ],
    lead: 'Quien llega a la plaza la ve antes que nada: un muro largo de piedra parda, casi sin ventanas, y una puerta pequeña para tanta pared.',
    body: [
      {
        photos: [
          {
            file: 'church/square.webp',
            alt: 'La iglesia vista desde la plaza, con la fuente y la farola de cuatro brazos delante',
            caption: 'La iglesia desde la plaza',
          },
        ],
      },
      { heading: 'La piedra que había a mano' },
      'Los vecinos empezaron a levantarla en el siglo XVI con lo que daba el terreno. El granito, más caro de labrar, se guardó para las esquinas, los arcos y las ventanas. Lo demás es piedra recogida en las fincas de alrededor y asentada con barro y cal.',
      'Primero se terminó la cabecera, de sillares bien cortados. La nave tuvo que esperar: las obras se pararon dos veces, una por una mala cosecha y otra porque el cantero se marchó a trabajar a Coria.',
      {
        photos: [
          {
            file: 'church/doorway.webp',
            alt: 'Puerta de madera bajo un arco de granito, en el muro de mampostería',
            caption: 'La puerta que da a la plaza',
          },
          {
            file: 'church/apse.webp',
            alt: 'Cabecera de sillería de la iglesia, entre los tejados del pueblo',
            caption: 'La cabecera, entre los tejados',
          },
        ],
      },
      { heading: 'El centro del pueblo' },
      'Durante siglos todo pasó delante de esta puerta. Aquí se leían los bandos, se cerraban los tratos y se esperaba a la sombra a que saliera la gente de misa.',
      'Cada 18 de julio la imagen de Santa Marina sale en procesión, da la vuelta a la plaza y vuelve a entrar antes de que empiece la música.',
    ],
  },
}

export const storyOf = (placeId: string | null) =>
  placeId !== null && Object.hasOwn(stories, placeId) ? stories[placeId] : undefined
