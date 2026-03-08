export interface Scenario {
  id: string;
  title: string;
  description: string;
  emoji: string;
}

export const scenarios: Scenario[] = [
  {
    id: "otsuya",
    title: "お通夜",
    description:
      "厳粛なお通夜の場で、あちらが緊張のあまり暴走。焼香をふりかけにしようとする。",
    emoji: "🕯️",
  },
  {
    id: "nyuushashiki",
    title: "入社式の挨拶",
    description:
      "社長の前で緊張がピークに。あちらが社歌をラップで歌い出す。",
    emoji: "🏢",
  },
  {
    id: "conveni",
    title: "コンビニバイト初日",
    description:
      "初めてのアルバイトで、あちらがレジ操作を完全に間違え続ける。",
    emoji: "🏪",
  },
  {
    id: "omiai",
    title: "お見合い",
    description:
      "お見合いの席で、あちらが自分を良く見せようとして嘘が雪だるま式に膨らむ。",
    emoji: "💍",
  },
  {
    id: "alien",
    title: "宇宙人が東京観光",
    description:
      "地球に初めて来た宇宙人のあちらが、東京の常識をことごとく勘違い。",
    emoji: "👽",
  },
  {
    id: "pet",
    title: "ペットショップ",
    description:
      "ペットを飼いたいあちらが、とんでもない生き物を次々とリクエスト。",
    emoji: "🐾",
  },
];

export const gifts: { id: string; name: string; emoji: string; weight: number }[] = [
  { id: "rose", name: "バラ", emoji: "🌹", weight: 1 },
  { id: "tomato", name: "トマト", emoji: "🍅", weight: 2 },
  { id: "star", name: "スター", emoji: "⭐", weight: 1 },
  { id: "fish", name: "魚", emoji: "🐟", weight: 3 },
  { id: "gift", name: "プレゼント", emoji: "🎁", weight: 4 },
  { id: "tsukemono", name: "漬物石", emoji: "🪨", weight: 5 },
];
