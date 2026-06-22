import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { SduiActionDetail } from './sdui/ui-metadata.model';
import { UiMetadataService } from './sdui/ui-metadata.service';
import { UiRendererService } from './sdui/ui-renderer.service';

type ViewState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  @ViewChild('surface', { static: true })
  private readonly surface!: ElementRef<HTMLElement>;

  protected readonly state = signal<ViewState>('loading');
  protected readonly errorMessage = signal('');

  private readonly metadataService = inject(UiMetadataService);
  private readonly renderer = inject(UiRendererService);
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.loadMetadata();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  protected retry(): void {
    this.loadMetadata();
  }

  protected handleAction(event: Event): void {
    const actionEvent = event as CustomEvent<SduiActionDetail>;
    console.info('[SDUI action]', actionEvent.detail);
  }

  private loadMetadata(): void {
    this.state.set('loading');
    this.errorMessage.set('');

    this.metadataService
      .load()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (metadata) => {
          try {
            this.renderer.render(metadata, this.surface.nativeElement);
            this.state.set('ready');
          } catch (error) {
            this.showError(error);
          }
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  private showError(error: unknown): void {
    console.error('[SDUI error]', error);
    this.errorMessage.set(
      error instanceof Error ? error.message : 'No se pudo cargar la interfaz.',
    );
    this.state.set('error');
  }
}
