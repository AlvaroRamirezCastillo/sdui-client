import { Injectable } from '@angular/core';
import { ComponentProp, SduiActionDetail, UiMetadata } from './ui-metadata.model';

@Injectable({ providedIn: 'root' })
export class UiRendererService {
  render(metadata: UiMetadata, container: HTMLElement): void {
    const fragment = document.createDocumentFragment();

    container.replaceChildren();
    container.style.gridTemplateColumns = `repeat(${metadata.layout.columns}, minmax(0, 1fr))`;
    container.style.gridTemplateRows = `repeat(${metadata.layout.rows}, minmax(0, auto))`;

    for (const definition of metadata.components) {
      this.assertRenderableTag(definition.tag);

      const element = document.createElement(definition.tag);
      element.id = definition.id;
      element.dataset['sduiComponentId'] = definition.id;
      element.style.gridColumn = `${definition.layout.column} / span ${definition.layout.columnSpan}`;
      element.style.gridRow = `${definition.layout.row} / span ${definition.layout.rowSpan}`;
      element.style.minWidth = '0';

      for (const prop of definition.props) {
        this.setProperty(element, prop, metadata.dataContext);
      }

      for (const [eventName, binding] of Object.entries(definition.events ?? {})) {
        element.addEventListener(eventName, (sourceEvent) => {
          const detail: SduiActionDetail = {
            action: binding.action,
            binding,
            componentId: definition.id,
            eventName,
            sourceEvent,
          };
          container.dispatchEvent(
            new CustomEvent<SduiActionDetail>('sdui-action', {
              bubbles: true,
              composed: true,
              detail,
            }),
          );
        });
      }

      fragment.append(element);
    }

    container.append(fragment);
  }

  private setProperty(
    element: HTMLElement,
    prop: ComponentProp,
    dataContext: Record<string, unknown>,
  ): void {
    const value =
      'binding' in prop ? this.resolveBinding(prop.binding, dataContext, prop.value) : prop.value;

    (element as unknown as Record<string, unknown>)[prop.name] = value;
  }

  private resolveBinding(
    binding: string,
    dataContext: Record<string, unknown>,
    fallback?: unknown,
  ): unknown {
    const segments = binding.replace('$dataContext.', '').split('.');
    let current: unknown = dataContext;

    for (const segment of segments) {
      if (
        typeof current !== 'object' ||
        current === null ||
        !Object.prototype.hasOwnProperty.call(current, segment)
      ) {
        if (fallback !== undefined) {
          return fallback;
        }
        throw new Error(`No se pudo resolver el binding "${binding}"`);
      }
      current = (current as Record<string, unknown>)[segment];
    }

    return current;
  }

  private assertRenderableTag(tag: string): void {
    if (!tag.includes('-') || customElements.get(tag) === undefined) {
      throw new Error(`El custom element "${tag}" no está registrado y no puede renderizarse`);
    }
  }
}
