// 원화·엔화 입력은 정수 문자열로 유지한다. 천 단위 구분자는 화면에서만 붙인다.
export const AMOUNT_MAX_DIGITS = 12

export function toAmountDigits(value: string): string {
  return value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, AMOUNT_MAX_DIGITS)
}

// rate는 원화 1단위당 여행지 통화다. 표시 반올림은 formatMoney가 담당한다.
export function convertExchangeAmount(amount: string, rate: number, reversed: boolean): number {
  const value = Number(amount || '0')
  return reversed ? value / rate : value * rate
}
