/**
 * 计算当前学习工作区对应的滚动视图键。
 * 首页选课页与课程内各模式共用 `/` 路由，需要通过视图键区分状态切换。
 */
export function getStudyScrollViewKey({
  active,
  inSquare,
  showLoginScreen,
  hasUser,
  hydrated,
  selectedSubject,
  hasActiveQuizSession,
  currentMode,
}) {
  if (!active || inSquare || !hydrated || (!hasUser && showLoginScreen)) {
    return null;
  }
  if (!selectedSubject && !hasActiveQuizSession) {
    return 'home';
  }
  return `subject:${selectedSubject || ''}:${currentMode || 'dashboard'}`;
}

/**
 * 根据前后视图键决定 `#root` 的滚动行为：
 * - 进入课程页、切换课程或切换课程内模式时回到顶部；
 * - 从课程页返回首页时恢复之前保存的首页滚动位置；
 * - 跨路由回到首页（previousKey === null）交由全局 useRouteScroll 处理。
 */
export function resolveStudyScrollAction(previousKey, nextKey, savedHomeScrollTop = 0) {
  if (!nextKey || previousKey === nextKey) {
    return { type: 'none' };
  }
  if (nextKey === 'home') {
    if (previousKey === null) {
      return { type: 'none' };
    }
    const numericTop = Number(savedHomeScrollTop);
    return {
      type: 'restore-home',
      top: Number.isFinite(numericTop) && numericTop > 0 ? numericTop : 0,
    };
  }
  return {
    type: 'scroll-top',
    top: 0,
    enforceAfterRouteScroll: previousKey === null,
  };
}
