// [INPUT] 罗盘角度数值 (0-360)
// [OUTPUT] 方向枚举字符串
// [POS] 工具层，将设备陀螺仪角度转换为后端 API 所需的方向枚举

import type { Direction } from '../api/backend';

/**
 * 将罗盘角度转换为 API 方向枚举
 *
 * 角度范围与方向对应关系：
 * - N  (北):  337.5° - 22.5°
 * - NE (东北): 22.5° - 67.5°
 * - E  (东):  67.5° - 112.5°
 * - SE (东南): 112.5° - 157.5°
 * - S  (南):  157.5° - 202.5°
 * - SW (西南): 202.5° - 247.5°
 * - W  (西):  247.5° - 292.5°
 * - NW (西北): 292.5° - 337.5°
 */
export function degreesToDirection(degrees: number): Direction {
  const normalized = ((degrees % 360) + 360) % 360;

  if (normalized >= 337.5 || normalized < 22.5) return 'N';
  if (normalized >= 22.5 && normalized < 67.5) return 'NE';
  if (normalized >= 67.5 && normalized < 112.5) return 'E';
  if (normalized >= 112.5 && normalized < 157.5) return 'SE';
  if (normalized >= 157.5 && normalized < 202.5) return 'S';
  if (normalized >= 202.5 && normalized < 247.5) return 'SW';
  if (normalized >= 247.5 && normalized < 292.5) return 'W';
  return 'NW';
}

/**
 * 获取方向的中文名称
 */
export function getDirectionName(direction: Direction): string {
  const names: Record<Direction, string> = {
    N: '北',
    NE: '东北',
    E: '东',
    SE: '东南',
    S: '南',
    SW: '西南',
    W: '西',
    NW: '西北',
  };
  return names[direction];
}
