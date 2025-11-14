// Core application types
export interface UserPreferences {
  user_id: string;
  display_mode: 'enlarged' | 'voice' | 'both';
  voice_enabled: boolean;
  enlarged_content: boolean;
  voice_speed: number;
  gesture_sensitivity: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  displayLink: string;
  formattedUrl: string;
}

export interface SearchResponse {
  items: SearchResult[];
  searchInformation: {
    totalResults: string;
    searchTime: number;
  };
}

export interface VoiceCommand {
  id?: string;
  user_id?: string;
  command_text: string;
  action_type: 'search' | 'navigate' | 'click' | 'fill_form' | 'scroll' | 'read' | 'summarize';
  success?: boolean;
  timestamp?: Date;
}

export interface AIProcessingRequest {
  content: string;
  action: 'summarize' | 'extract_forms' | 'detect_links' | 'process_voice_command';
  context?: any;
}

export interface AIProcessingResponse {
  result: any;
  confidence: number;
  processing_time: number;
}

export interface WebsiteContent {
  url: string;
  title: string;
  content: string;
  forms: FormElement[];
  links: LinkElement[];
  images: ImageElement[];
  accessibility_score: number;
}

export interface FormElement {
  id: string;
  type: 'text' | 'email' | 'password' | 'search' | 'submit' | 'checkbox' | 'radio' | 'select';
  name: string;
  placeholder?: string;
  required: boolean;
  label?: string;
  selector: string;
}

export interface LinkElement {
  text: string;
  href: string;
  selector: string;
  isInternal: boolean;
}

export interface ImageElement {
  src: string;
  alt?: string;
  selector: string;
}

export interface GestureEvent {
  type: 'double_tap' | 'swipe_up' | 'swipe_down' | 'long_press';
  coordinates: { x: number; y: number };
  timestamp: number;
}

export interface VoiceRecognitionState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  confidence: number;
  error?: string;
}

export interface TextToSpeechState {
  isSpeaking: boolean;
  isSupported: boolean;
  voice?: SpeechSynthesisVoice;
  rate: number;
  pitch: number;
  volume: number;
}

export interface NavigationCommand {
  action: 'go_to' | 'click' | 'scroll' | 'back' | 'forward' | 'refresh';
  target?: string;
  selector?: string;
  direction?: 'up' | 'down' | 'left' | 'right';
  amount?: number;
}

export interface FormFillCommand {
  formSelector: string;
  fields: Array<{
    selector: string;
    value: string;
    type: string;
  }>;
  submit: boolean;
}

export interface AccessibilityEnhancements {
  fontSize: number;
  contrast: 'normal' | 'high' | 'inverted';
  focusIndicator: boolean;
  reduceMotion: boolean;
  screenReader: boolean;
}

export interface CatalystResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  execution_time?: number;
}