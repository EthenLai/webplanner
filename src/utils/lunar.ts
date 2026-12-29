import { Solar, Lunar } from 'lunar-javascript';

export interface LunarInfo {
  label: string;
  fullLabel: string;
  isSpecial: boolean;
}

export function getLunarInfo(date: Date): LunarInfo {
  try {
    const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
    const lunar = solar.getLunar();
    const festivals = lunar.getFestivals();
    const solarFestivals = solar.getFestivals();
    const jieQi = lunar.getJieQi();

    let label = lunar.getDayInChinese();
    let isSpecial = false;

    if (festivals.length > 0) {
      label = festivals[0];
      isSpecial = true;
    } else if (jieQi) {
      label = jieQi;
      isSpecial = true;
    } else if (solarFestivals.length > 0 && ['元旦节', '劳动节', '国庆节', '圣诞节'].includes(solarFestivals[0])) {
      label = solarFestivals[0];
      isSpecial = true;
    } else if (lunar.getDay() === 1) {
      label = `${lunar.getMonthInChinese()}月`;
    }

    return {
      label,
      fullLabel: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}${jieQi ? ` · ${jieQi}` : ''}`,
      isSpecial,
    };
  } catch {
    return { label: '', fullLabel: '', isSpecial: false };
  }
}

export function lunarToNextSolarYmd(targetYmd: string): string {
  try {
    const [, m, d] = targetYmd.split('-').map(Number);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const curYear = today.getFullYear();

    for (const y of [curYear, curYear + 1]) {
      const l = Lunar.fromYmd(y, m, d);
      const s = l.getSolar();
      const candidate = new Date(s.getYear(), s.getMonth() - 1, s.getDay());
      if (candidate.getTime() >= today.getTime()) {
        return s.toYmd();
      }
    }
    return targetYmd;
  } catch {
    return targetYmd;
  }
}
