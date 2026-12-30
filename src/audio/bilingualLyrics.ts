export interface BilingualLyricCue {
  start: number;
  end: number;
  zh: string;
  en: string;
}

/**
 * Beat-synchronized Chinese & English bilingual lyrics for:
 * 《我们都有光明的未来》（把回忆拼好给你 DJ Remix · 02:46.12）
 */
export const BGM_LYRICS: BilingualLyricCue[] = [
  // Verse 1 (00:00.0 - 00:34.5)
  { start: 0.0, end: 4.4, zh: '希望我们有光明的未来', en: 'May a bright future await us both' },
  { start: 4.4, end: 8.7, zh: '还有能够装下星空的期待', en: 'And hopes vast enough to hold the starry sky' },
  { start: 8.7, end: 13.0, zh: '可现实为何让我感到如此懈怠', en: 'Yet why does reality leave me feeling so weary' },
  { start: 13.0, end: 17.3, zh: '总怀念相遇时我们无视落叶和人海', en: 'Missing how we ignored falling leaves and the crowd when we met' },
  { start: 17.3, end: 21.6, zh: '是你让我勇敢不再像颗尘埃', en: 'You gave me the courage to no longer feel like dust' },
  { start: 21.6, end: 25.9, zh: '是你常帮我照料装着梦的盆栽', en: 'You always tended the potted plant holding my dreams' },
  { start: 25.9, end: 30.2, zh: '每一天我们都是如此愉快', en: 'Every single day with you was filled with such joy' },
  { start: 30.2, end: 34.5, zh: '一直到天色渐晚看着落日无奈离开', en: 'Until twilight fell and we watched the sunset softly fade away' },

  // Verse 2 & Pre-Chorus (00:34.5 - 01:08.9)
  { start: 34.5, end: 38.8, zh: '我知道你爱集邮爱笑甚至爱发呆', en: 'I know you love collecting stamps, smiling, even daydreaming' },
  { start: 38.8, end: 43.1, zh: '我知道你怕草虫还有夜晚的妖怪', en: 'I know you fear little bugs and the monsters of the night' },
  { start: 43.1, end: 47.4, zh: '我喜欢你有一点心不在焉的状态', en: 'I love that softly absent-minded look in your eyes' },
  { start: 47.4, end: 51.7, zh: '看起来像个回到七岁时候的小孩', en: 'Like a little child transported back to age seven' },
  { start: 51.7, end: 56.0, zh: '该如何将我这份感情向你告白', en: 'How could I ever confess this feeling in my heart to you' },
  { start: 56.0, end: 60.3, zh: '喜欢却又不敢爱', en: 'Loving you deeply, yet too afraid to speak it aloud' },
  { start: 60.3, end: 64.6, zh: '直到整个宇宙在为我焦虑失神慌张之中醒来', en: 'Until the whole universe awakens from my breathless wonder' },
  { start: 64.6, end: 68.9, zh: '就像是黑暗过后黎明盛开', en: 'Just like dawn blossoming after the darkest night' },

  // Chorus 1 (01:08.9 - 01:40.2)
  { start: 68.9, end: 72.5, zh: '我们之间的回忆', en: 'Every memory we shared together' },
  { start: 72.5, end: 76.2, zh: '全部都小心地收集', en: 'I gather and treasure with utmost care' },
  { start: 76.2, end: 80.3, zh: '我总是偷偷地哭泣', en: 'Quietly shedding tears when no one sees' },
  { start: 80.3, end: 84.7, zh: '像倦鸟失了归期', en: 'Like a weary bird that lost its way home' },
  { start: 84.7, end: 89.0, zh: '但愿我相信的爱情', en: 'May the love I still believe in' },
  { start: 89.0, end: 93.4, zh: '结局紧握在我手心', en: 'Hold its ending safely in my hands' },
  { start: 93.4, end: 100.2, zh: '时光匆匆却没有遗失过去', en: 'Time hurries on, yet never steals away our past' },

  // Verse 2 & Pre-Chorus Repeat (01:40.3 - 02:14.7)
  { start: 100.3, end: 104.6, zh: '我知道你爱集邮爱笑甚至爱发呆', en: 'I know you love collecting stamps, smiling, even daydreaming' },
  { start: 104.6, end: 108.9, zh: '我知道你怕草虫还有夜晚的妖怪', en: 'I know you fear little bugs and the monsters of the night' },
  { start: 108.9, end: 113.2, zh: '我喜欢你有一点心不在焉的状态', en: 'I love that softly absent-minded look in your eyes' },
  { start: 113.2, end: 117.5, zh: '看起来像个回到七岁时候的小孩', en: 'Like a little child transported back to age seven' },
  { start: 117.5, end: 121.8, zh: '该如何将我这份感情向你告白', en: 'How could I ever confess this feeling in my heart to you' },
  { start: 121.8, end: 126.1, zh: '喜欢却又不敢爱', en: 'Loving you deeply, yet too afraid to speak it aloud' },
  { start: 126.1, end: 130.4, zh: '直到整个宇宙在为我焦虑失神慌张之中醒来', en: 'Until the whole universe awakens from my breathless wonder' },
  { start: 130.4, end: 134.7, zh: '就像是黑暗过后黎明盛开', en: 'Just like dawn blossoming after the darkest night' },

  // Chorus 2 (02:14.7 - 02:46.1)
  { start: 134.7, end: 138.3, zh: '我们之间的回忆', en: 'Every memory we shared together' },
  { start: 138.3, end: 142.0, zh: '全部都小心地收集', en: 'I gather and treasure with utmost care' },
  { start: 142.0, end: 146.1, zh: '我总是偷偷地哭泣', en: 'Quietly shedding tears when no one sees' },
  { start: 146.1, end: 150.5, zh: '像倦鸟失了归期', en: 'Like a weary bird that lost its way home' },
  { start: 150.5, end: 154.8, zh: '但愿我相信的爱情', en: 'May the love I still believe in' },
  { start: 154.8, end: 159.2, zh: '结局紧握在我手心', en: 'Hold its ending safely in my hands' },
  { start: 159.2, end: 168.0, zh: '时光匆匆却没有遗失过去', en: 'Time hurries on, yet never steals away our past' },
];

export function getLyricCueIndex(timeSec: number): number {
  for (let i = 0; i < BGM_LYRICS.length; i++) {
    const c = BGM_LYRICS[i];
    if (timeSec >= c.start && timeSec < c.end) return i;
  }
  return -1;
}
