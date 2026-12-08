export function getDraggedSheetHeight(
  startHeight: number,
  startY: number,
  currentY: number,
  containerHeight: number,
  collapsed: number,
  expanded: number,
): number {
  // 숨겨진 컨테이너는 높이가 0일 수 있다. 0으로 나눈 NaN을 motion 값에 전달하지 않는다.
  const delta = containerHeight > 0 ? ((startY - currentY) / containerHeight) * 100 : 0
  return Math.max(collapsed, Math.min(expanded, startHeight + delta))
}

export function getSheetSnapTarget(height: number, collapsed: number, expanded: number): number {
  return height >= (collapsed + expanded) / 2 ? expanded : collapsed
}
