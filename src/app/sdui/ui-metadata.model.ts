export interface UiMetadata {
  schemaVersion: '1.1';
  generatedAt?: string;
  layout: GridLayout;
  dataContext: Record<string, unknown>;
  components: UiComponent[];
}

export interface GridLayout {
  type: 'grid';
  columns: number;
  rows: number;
}

export interface UiComponent {
  id: string;
  tag: string;
  layout: GridPlacement;
  props: ComponentProp[];
  events?: Record<string, EventBinding>;
}

export interface GridPlacement {
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
}

export type ComponentProp = LiteralProp | BoundProp;

export interface LiteralProp {
  name: string;
  value: unknown;
}

export interface BoundProp {
  name: string;
  binding: string;
  value?: unknown;
}

export interface EventBinding {
  action: string;
  [key: string]: unknown;
}

export interface SduiActionDetail {
  action: string;
  binding: EventBinding;
  componentId: string;
  eventName: string;
  sourceEvent: Event;
}
