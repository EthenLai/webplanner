declare module 'lunar-javascript' {
  export interface Lunar {
    getMonthInChinese(): string;
    getDayInChinese(): string;
    getMonth(): number;
    getDay(): number;
    getYear(): number;
    getJieQi(): string;
    getFestivals(): string[];
    getOtherFestivals(): string[];
    getSolar(): Solar;
  }
  export interface Solar {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getLunar(): Lunar;
    getFestivals(): string[];
    getOtherFestivals(): string[];
    toYmd(): string;
  }
  export const Solar: {
    fromYmd(year: number, month: number, day: number): Solar;
  };
  export const Lunar: {
    fromYmd(year: number, month: number, day: number): Lunar;
  };
}
