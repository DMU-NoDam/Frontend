import { describe, expect, it } from 'vitest'
import { AMOUNT_MAX_DIGITS, convertExchangeAmount, toAmountDigits } from './exchange-conversion'

describe('환전 입력 정규화', () => {
  it.each([
    ['', ''],
    ['0', '0'],
    ['000000', '0'],
    ['0012,000', '12000'],
    ['₩ 10,000', '10000'],
    ['JPY 250', '250'],
    [' 1 2 3 ', '123'],
    ['12\n34\t56', '123456'],
    ['abc', ''],
    ['１２３', ''],
    ['1.25', '125'],
    ['-500', '500'],
    ['1e3', '13'],
    ['000000000000123', '123'],
    ['123456789012345', '123456789012'],
  ])('%j 입력은 %j 숫자 문자열이 된다', (input, expected) => {
    expect(toAmountDigits(input)).toBe(expected)
  })

  it('자리 제한은 구분자와 앞자리 0 제거 뒤 적용한다', () => {
    const value = toAmountDigits('000,123,456,789,012,345')
    expect(value).toBe('123456789012')
    expect(value).toHaveLength(AMOUNT_MAX_DIGITS)
  })

  it('이미 정규화한 값을 다시 처리해도 바뀌지 않는다', () => {
    for (const input of ['001,200', '', '0', '999999999999', '금액 10,000원']) {
      const normalized = toAmountDigits(input)
      expect(toAmountDigits(normalized)).toBe(normalized)
    }
  })

  it('화면의 천 단위 표시를 다시 입력받아도 같은 금액이다', () => {
    for (const amount of [0, 1, 999, 1000, 10000, 999999999999]) {
      const display = amount.toLocaleString('ko-KR')
      expect(toAmountDigits(display)).toBe(String(amount))
    }
  })
})

describe('환전 방향과 계산 정밀도', () => {
  it.each([
    { amount: '10000', rate: 0.1, reversed: false, expected: 1000 },
    { amount: '1000', rate: 0.1, reversed: true, expected: 10000 },
    { amount: '', rate: 0.1, reversed: false, expected: 0 },
    { amount: '', rate: 0.1, reversed: true, expected: 0 },
    { amount: '0', rate: 2, reversed: false, expected: 0 },
    { amount: '250', rate: 1, reversed: true, expected: 250 },
  ])('$amount, rate=$rate, reversed=$reversed', ({ amount, rate, reversed, expected }) => {
    expect(convertExchangeAmount(amount, rate, reversed)).toBe(expected)
  })

  it('소수 결과는 표시 함수에 전달하기 전 반올림하지 않는다', () => {
    expect(convertExchangeAmount('1', 0.1234, false)).toBe(0.1234)
    expect(convertExchangeAmount('1', 3, true)).toBeCloseTo(1 / 3, 12)
  })

  it('입력 상한에서도 안전한 정수 원금을 유지한다', () => {
    const amount = toAmountDigits('9999999999999')
    expect(Number.isSafeInteger(Number(amount))).toBe(true)
    expect(convertExchangeAmount(amount, 1, false)).toBe(999999999999)
  })

  it('정방향 결과를 역방향으로 계산하면 원금으로 돌아온다', () => {
    for (const rate of [0.09, 0.11, 1, 15.25]) {
      const exchanged = convertExchangeAmount('12345', rate, false)
      expect(convertExchangeAmount(String(exchanged), rate, true)).toBeCloseTo(12345, 8)
    }
  })
})
