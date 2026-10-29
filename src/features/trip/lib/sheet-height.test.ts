import { describe, expect, it } from 'vitest'
import { getDraggedSheetHeight, getSheetSnapTarget } from './sheet-height'

describe('sheet drag height', () => {
  it('위로 움직이면 높이가 늘고 아래로 움직이면 줄어든다', () => {
    expect(getDraggedSheetHeight(60, 300, 200, 500, 44, 90)).toBe(80)
    expect(getDraggedSheetHeight(80, 200, 300, 500, 44, 90)).toBe(60)
  })

  it('서로 다른 화면 높이에서도 같은 비율의 이동을 적용한다', () => {
    expect(getDraggedSheetHeight(50, 200, 150, 500, 44, 90)).toBe(60)
    expect(getDraggedSheetHeight(50, 400, 300, 1000, 44, 90)).toBe(60)
  })

  it('최대·최소 높이를 넘어 드래그해도 범위를 벗어나지 않는다', () => {
    expect(getDraggedSheetHeight(60, 1000, 0, 500, 44, 90)).toBe(90)
    expect(getDraggedSheetHeight(60, 0, 1000, 500, 44, 90)).toBe(44)
  })

  it('픽셀보다 작은 이동도 반올림하지 않는다', () => {
    expect(getDraggedSheetHeight(50, 100, 99.5, 500, 44, 90)).toBeCloseTo(50.1)
  })

  it('컨테이너가 숨겨져 높이가 0이면 현재 높이를 보존한다', () => {
    expect(getDraggedSheetHeight(60, 100, 100, 0, 44, 90)).toBe(60)
    expect(getDraggedSheetHeight(60, 100, 200, 0, 44, 90)).toBe(60)
  })

  it('사용자 지정 접힘·펼침 범위를 적용한다', () => {
    expect(getDraggedSheetHeight(20, 400, 200, 500, 20, 75)).toBe(60)
    expect(getDraggedSheetHeight(20, 400, 0, 500, 20, 75)).toBe(75)
    expect(getDraggedSheetHeight(20, 0, 400, 500, 20, 75)).toBe(20)
  })
})

describe('sheet snap destination', () => {
  it.each([[44, 44], [66.999, 44], [67, 90], [90, 90]])('높이 %f는 %f로 이동한다', (height, target) => {
    expect(getSheetSnapTarget(height, 44, 90)).toBe(target)
  })

  it('고정된 중간값 대신 전달된 범위의 중간값으로 결정한다', () => {
    expect(getSheetSnapTarget(47.49, 20, 75)).toBe(20)
    expect(getSheetSnapTarget(47.5, 20, 75)).toBe(75)
  })
})
