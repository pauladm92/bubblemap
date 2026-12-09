import { createContext, useContext } from 'react';
import type { BubbleType } from './types';

export type ViewMode = 'compact' | 'detailed';

export interface ChartContextValue {
  bubbleTypes: BubbleType[];
  view: ViewMode;
}

export const ChartContext = createContext<ChartContextValue>({ bubbleTypes: [], view: 'compact' });

export const useChart = () => useContext(ChartContext);
