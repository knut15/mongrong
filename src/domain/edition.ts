// 판(edition)마다 화면에서 숨길 필름·프레임(free-v1 REQ-001). 효과 자체는 남기고 목록에서만 뺀다.

import type { FrameStyle } from './frame';
import type { PresetId } from './preset';

export type Edition = { readonly hiddenPresets: readonly PresetId[]; readonly hiddenFrames: readonly FrameStyle[] };

export const FULL_EDITION: Edition = { hiddenPresets: [], hiddenFrames: [] };

export const FREE_EDITION: Edition = { hiddenPresets: ['toyColor', 'toyMono', 'toyCross'], hiddenFrames: ['wide', 'strip'] };
