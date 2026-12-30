/** The names the rules use. They know nothing about screens, sound or input. */
/** The Ravener, the Bearer, the Lacuna, the Prism, the Warden, the Gambit (D, for their dice), the Surety (U), the Lull (Q, for quiet) and the Heir. */
export type HeroId = 'R' | 'B' | 'L' | 'P' | 'W' | 'D' | 'U' | 'Q' | 'H';
/** The three gods whose shrines are open on the first night. */
export type FirstGod = 'V' | 'A' | 'I';
/** Maren (G, for her glass), Bram (K, for his keys), Tamsin, Oswin, Nora and Simeon. */
export type GodId = FirstGod | 'G' | 'K' | 'T' | 'O' | 'N' | 'S';
/** What the later gods take instead of a year. */
export type Price = 'shadow' | 'nerve' | 'luck' | 'word' | 'hour' | 'strength';
/** The Famine Spoon, the Plague Doctor's Glove (G), Marrow's Blank Page (P), Keld's Cold Lens (E, for eye), Holst's Master Key, Orlo's Six-Sided Bone, Rell's Split Tally, Senn's Stopped Watch and Varr's Plumb-Crown. */
export type RelicId = 'S' | 'G' | 'P' | 'E' | 'K' | 'B' | 'T' | 'W' | 'C';
export type GiftId = GodId | `${GodId}2` | `${GodId}3`;
export type OmenId = 'slow' | 'restless' | 'dark' | 'tide' | 'singing' | 'jealous';
export type Kind = 'plain' | 'quiet' | 'risky';
