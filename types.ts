
export interface GroundingSource {
  web?: {
    uri: string;
    title: string;
  };
}

export interface MaintenanceDiagnosis {
  summary: string;
  causes: string[];
  solutions: {
    difficulty: string;
    cost: string;
    steps: string;
  }[];
  proTip: string;
  sources: GroundingSource[];
  isSafetyWarning: boolean;
  rawText: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  diagnosis?: MaintenanceDiagnosis;
  timestamp: Date;
}
