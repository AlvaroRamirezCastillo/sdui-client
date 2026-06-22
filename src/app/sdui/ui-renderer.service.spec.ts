import { TestBed } from '@angular/core/testing';
import { UiMetadata } from './ui-metadata.model';
import { UiRendererService } from './ui-renderer.service';

describe('UiRendererService', () => {
  let service: UiRendererService;

  beforeAll(() => {
    if (!customElements.get('event-button')) {
      customElements.define('event-button', class extends HTMLElement {});
    }
  });

  beforeEach(() => {
    service = TestBed.inject(UiRendererService);
  });

  it('emits the configured action when the component event occurs', () => {
    const container = document.createElement('div');
    const metadata: UiMetadata = {
      schemaVersion: '1.1',
      layout: { type: 'grid', columns: 1, rows: 1 },
      dataContext: {},
      components: [
        {
          id: 'save',
          tag: 'event-button',
          layout: { column: 1, row: 1, columnSpan: 1, rowSpan: 1 },
          props: [{ name: 'label', value: 'Guardar' }],
          events: {
            click: { action: 'save-profile', method: 'POST' },
          },
        },
      ],
    };
    let action = '';

    container.addEventListener('sdui-action', (event) => {
      action = (event as CustomEvent).detail.action;
    });

    service.render(metadata, container);
    container.querySelector('event-button')?.dispatchEvent(new Event('click'));

    expect(action).toBe('save-profile');
  });

  it('uses value as fallback when a binding cannot be resolved', () => {
    const container = document.createElement('div');
    const metadata: UiMetadata = {
      schemaVersion: '1.1',
      layout: { type: 'grid', columns: 1, rows: 1 },
      dataContext: {},
      components: [
        {
          id: 'fallback',
          tag: 'event-button',
          layout: { column: 1, row: 1, columnSpan: 1, rowSpan: 1 },
          props: [
            {
              name: 'label',
              binding: '$dataContext.button.label',
              value: 'Guardar',
            },
          ],
        },
      ],
    };

    service.render(metadata, container);

    const button = container.querySelector('event-button') as HTMLElement & {
      label: string;
    };
    expect(button.label).toBe('Guardar');
  });
});
