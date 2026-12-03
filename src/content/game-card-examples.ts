// The three example cards in the game's own data shape (show_card() in Jutsu/Technique.dm and Jutsu/Perk.dm,
// get_character_card_payload() in UI/CharacterCard.dm). public/game-cards/examples.js holds the same objects for
// the card pages; e2e/game-cards.unit.spec.ts fails if the two drift apart.
export const EXAMPLES = {
  "technique": {
    "name": "Katon: Gouka Mekkyaku",
    "nameEnglish": "Fire Release: Great Fire Annihilation",
    "rank": "S",
    "power": "A+",
    "speed": "A+",
    "range": "31",
    "drain": "6",
    "drainResource": "Chakra",
    "drainRate": "",
    "drainEvery": 1,
    "canDrain": true,
    "cooldown": "6",
    "blindness": 0,
    "handseals": "19",
    "aoeShapes": [
      "Square"
    ],
    "requirements": "Katon Training, Uchiha Clan, A- control",
    "element": "Katon",
    "accentColor": "#C0392B",
    "elementIconUrl": "img/katon.png",
    "rulingsIconUrl": "img/rulings.png",
    "videoUrl": "https://res.cloudinary.com/f1n3zdmk/video/upload/v1795879004/KatonGoukaMekakkyu.mp4",
    "description": "The pinnacle of Uchiha Fire Release techniques. Chakra kneaded inside the body is converted into fire, then expelled from the mouth and shaped into a literal sea of flames that also covers a wide range. This makes the technique extremely difficult to either avoid or contain.",
    "sections": [
      {
        "title": "Further Details",
        "locked": false,
        "teaser": "",
        "blocks": [
          {
            "type": "prose",
            "content": "- This technique fires a gigantic flamethrower of flames that swallows a huge area approximately [u]thirty-one[/u] tiles in size. It travels across the battlefield as a scorching wave of flames that incinerates anyone caught within.\n\n- This technique is a [databook=Wave][color=yellow]wave[/color][/databook] and has a large area of effect. Anyone clashing it protects only a specific area around themselves, equal to the area of effect of the clashing technique, and the rest continues unobstructed.\n\n- This wave property makes the technique exceptionally well suited for dealing with multiple opponents and even armies."
          }
        ]
      }
    ]
  },
  "perk": {
    "name": "Mastery of Body",
    "accentColor": "#C0392B",
    "clanIconUrl": "img/uchiha.png",
    "chips": [],
    "description": "This character has unlocked the great chakra of the Uchiha, their extensive training with their sharingan and Uchiha techniques allowing them improved chakra control and as a result, greater reserves than the average clan member.",
    "notes": "This characters chakra drains are reduced by one third. This character takes one step additional [databook=Injuries][color=red]injury grade[/color][/databook] whenever they take injury. This means if they would take [databook=Light Injury][color=orange]Light Injury[/color][/databook] they take [databook=Moderate Injury][color=red]moderate injury[/color][/databook] instead.",
    "isUltimate": false,
    "effect": ""
  },
  "shinobi": {
    "name": "Yasiu",
    "clan": "None",
    "village": "Kirigakure",
    "age": "16",
    "classname": "Civilian",
    "grade": "S",
    "moniker": "N/A",
    "techniques": 1,
    "missions": {
      "S": 0,
      "A": 0,
      "B": 0,
      "C": 0,
      "D": 0
    },
    "stats": [
      [
        "Strength",
        46
      ],
      [
        "Endurance",
        5
      ],
      [
        "Agility",
        7
      ],
      [
        "Speed",
        4
      ],
      [
        "Stamina",
        11
      ],
      [
        "Control",
        3
      ]
    ],
    "statCap": 48,
    "style": {
      "layout": "minimal",
      "frame": "seal",
      "ground": "#7a1f24",
      "accent": "",
      "dark": 1,
      "texture": "none",
      "stats": "radar",
      "crop": "bust",
      "psize": "m",
      "emblem": "none",
      "mark": "none",
      "fx": "holo",
      "fxFrame": "none"
    }
  }
} as const;

export type TechniqueData = Record<string, unknown> & { name: string; rank: string; element: string };
export type PerkData = Record<string, unknown> & { name: string };
