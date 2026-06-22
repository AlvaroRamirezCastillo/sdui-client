import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { defineCustomElements } from 'stl-components/loader';
import { App } from './app/app';

async function start(): Promise<void> {
  await defineCustomElements();
  await bootstrapApplication(App, appConfig);
}

start().catch((error: unknown) => console.error(error));
