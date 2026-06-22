import { UiMetadata } from './ui-metadata.model';

const BINDING_PATTERN = /^\$dataContext\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export class MetadataValidationError extends Error {
  constructor(readonly errors: string[]) {
    super(`Metadata inválido: ${errors.join('; ')}`);
    this.name = 'MetadataValidationError';
  }
}

export function parseUiMetadata(value: unknown): UiMetadata {
  const errors: string[] = [];

  if (!isObject(value)) {
    throw new MetadataValidationError(['la raíz debe ser un objeto']);
  }

  checkKeys(
    value,
    ['schemaVersion', 'generatedAt', 'layout', 'dataContext', 'components'],
    '$',
    errors,
  );

  if (value['schemaVersion'] !== '1.1') {
    errors.push('$.schemaVersion debe ser "1.1"');
  }

  if (
    value['generatedAt'] !== undefined &&
    (typeof value['generatedAt'] !== 'string' || !DATE_TIME_PATTERN.test(value['generatedAt']))
  ) {
    errors.push('$.generatedAt debe ser una fecha ISO 8601 con zona horaria');
  }

  validateLayout(value['layout'], '$.layout', errors);

  if (!isObject(value['dataContext'])) {
    errors.push('$.dataContext debe ser un objeto');
  }

  const components = value['components'];
  if (!Array.isArray(components)) {
    errors.push('$.components debe ser un arreglo');
  } else {
    const ids = new Set<string>();
    components.forEach((component, index) => {
      validateComponent(component, `$.components[${index}]`, errors);
      if (isObject(component) && typeof component['id'] === 'string') {
        if (ids.has(component['id'])) {
          errors.push(`$.components[${index}].id está duplicado`);
        }
        ids.add(component['id']);
      }
    });
  }

  if (errors.length > 0) {
    throw new MetadataValidationError(errors);
  }

  return value as unknown as UiMetadata;
}

function validateLayout(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path} debe ser un objeto`);
    return;
  }

  checkKeys(value, ['type', 'columns', 'rows'], path, errors);
  if (value['type'] !== 'grid') {
    errors.push(`${path}.type debe ser "grid"`);
  }
  validatePositiveInteger(value['columns'], `${path}.columns`, errors);
  validatePositiveInteger(value['rows'], `${path}.rows`, errors);
}

function validateComponent(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path} debe ser un objeto`);
    return;
  }

  checkKeys(value, ['id', 'tag', 'layout', 'props', 'events'], path, errors);
  validateNonEmptyString(value['id'], `${path}.id`, errors);
  validateNonEmptyString(value['tag'], `${path}.tag`, errors);
  validatePlacement(value['layout'], `${path}.layout`, errors);

  const props = value['props'];
  if (!Array.isArray(props)) {
    errors.push(`${path}.props debe ser un arreglo`);
  } else {
    props.forEach((prop, index) => validateProp(prop, `${path}.props[${index}]`, errors));
  }

  const events = value['events'];
  if (events !== undefined) {
    if (!isObject(events)) {
      errors.push(`${path}.events debe ser un objeto`);
    } else {
      Object.entries(events).forEach(([eventName, binding]) => {
        if (eventName.length === 0) {
          errors.push(`${path}.events no admite nombres vacíos`);
        }
        validateEvent(binding, `${path}.events.${eventName}`, errors);
      });
    }
  }
}

function validatePlacement(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path} debe ser un objeto`);
    return;
  }

  checkKeys(value, ['column', 'row', 'columnSpan', 'rowSpan'], path, errors);
  validatePositiveInteger(value['column'], `${path}.column`, errors);
  validatePositiveInteger(value['row'], `${path}.row`, errors);
  validatePositiveInteger(value['columnSpan'], `${path}.columnSpan`, errors);
  validatePositiveInteger(value['rowSpan'], `${path}.rowSpan`, errors);
}

function validateProp(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path} debe ser un objeto`);
    return;
  }

  const hasValue = Object.prototype.hasOwnProperty.call(value, 'value');
  const hasBinding = Object.prototype.hasOwnProperty.call(value, 'binding');

  if (!hasValue && !hasBinding) {
    errors.push(`${path} debe contener value o binding`);
    return;
  }

  const allowedKeys = hasBinding
    ? hasValue
      ? ['name', 'binding', 'value']
      : ['name', 'binding']
    : ['name', 'value'];

  checkKeys(value, allowedKeys, path, errors);
  validateNonEmptyString(value['name'], `${path}.name`, errors);

  if (
    hasBinding &&
    (typeof value['binding'] !== 'string' || !BINDING_PATTERN.test(value['binding']))
  ) {
    errors.push(`${path}.binding debe comenzar con "$dataContext." y contener una ruta válida`);
  }
}

function validateEvent(value: unknown, path: string, errors: string[]): void {
  if (!isObject(value)) {
    errors.push(`${path} debe ser un objeto`);
    return;
  }
  validateNonEmptyString(value['action'], `${path}.action`, errors);
}

function validatePositiveInteger(value: unknown, path: string, errors: string[]): void {
  if (!Number.isInteger(value) || (value as number) < 1) {
    errors.push(`${path} debe ser un entero mayor o igual a 1`);
  }
}

function validateNonEmptyString(value: unknown, path: string, errors: string[]): void {
  if (typeof value !== 'string' || value.length === 0) {
    errors.push(`${path} debe ser un string no vacío`);
  }
}

function checkKeys(
  value: Record<string, unknown>,
  allowedKeys: string[],
  path: string,
  errors: string[],
): void {
  const allowed = new Set(allowedKeys);
  Object.keys(value)
    .filter((key) => !allowed.has(key))
    .forEach((key) => errors.push(`${path}.${key} no está permitido`));

  allowedKeys
    .filter((key) => key !== 'generatedAt' && key !== 'events')
    .filter((key) => !Object.prototype.hasOwnProperty.call(value, key))
    .forEach((key) => errors.push(`${path}.${key} es requerido`));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
