// [INPUT] 角度值 (0-360)
// [OUTPUT] 8方向字符串
// [POS] 工具函数，将角度转换为8方向

import type { Direction } from '../api/backend';

/**
 * 将角度转换为8方向
 * 0° = N (北), 45° = NE (东北), 90° = E (东), ...
 *
 * @param degrees 角度值 (0-360)
 * @returns 8方向字符串
 */
export function degreesToDirection(degrees: number): Direction {
  // 标准化角度到 0-360 范围
  const normalized = ((degrees % 360) + 360) % 360;

  // 每个方向占 45 度，偏移 22.5 度使 0° 在 N 的中心
  // N: 337.5° ~ 22.5° (包含 0°)
  // NE: 22.5° ~ 67.5°
  // E: 67.5° ~ 112.5°
  // SE: 112.5° ~ 157.5°
  // S: 157.5° ~ 202.5°
  // SW: 202.5° ~ 247.5°
  // W: 247.5° ~ 292.5°
  // NW: 292.5° ~ 337.5°

  const directions: Direction[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(normalized / 45) % 8;

  return directions[index];
}

/**
 * 获取方向的中文名称
 *
 * @param direction 8方向字符串
 * @returns 中文名称
 */
export function directionToChineseName(direction: Direction): string {
  const names: Record<Direction, string> = {
    'N': '北',
    'NE': '东北',
    'E': '东',
    'SE': '东南',
    'S': '南',
    'SW': '西南',
    'W': '西',
    'NW': '西北',
  };

  return names[direction];
}
