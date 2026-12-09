import { createContext, useContext } from 'react';
import { EMPTY_LEGEND, type BubbleType, type LegendMeanings } from './types';

export type ViewMode = 'compact' | 'detailed' | 'full';

export interface ChartContextValue {
  bubbleTypes: BubbleType[];
  view: ViewMode;
  legend: LegendMeanings;
  readingId?: string | null;
}

export const ChartContext = createContext<ChartContextValue>({ bubbleTypes: [], view: 'compact', legend: EMPTY_LEGEND });

export const useChart = () => useContext(ChartContext);
