import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  let http: HttpTestingController;

  beforeAll(() => {
    if (!customElements.get('test-card')) {
      customElements.define('test-card', class extends HTMLElement {});
    }
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads and renders metadata on init', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    http.expectOne('http://localhost:3000/api/metadata').flush({
      schemaVersion: '1.1',
      layout: { type: 'grid', columns: 2, rows: 1 },
      dataContext: { profile: { heading: 'Perfil' } },
      components: [
        {
          id: 'profile',
          tag: 'test-card',
          layout: { column: 1, row: 1, columnSpan: 2, rowSpan: 1 },
          props: [
            {
              name: 'heading',
              binding: '$dataContext.profile.heading',
              value: 'Fallback',
            },
          ],
        },
      ],
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const surface = fixture.nativeElement.querySelector('.sdui-grid') as HTMLElement;
    const card = surface.querySelector('test-card') as HTMLElement & {
      heading: string;
    };

    expect(surface.style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
    expect(card.id).toBe('profile');
    expect(card.heading).toBe('Perfil');
    expect(card.style.gridColumn).toBe('1 / span 2');
  });

  it('shows an error when metadata is invalid', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    http.expectOne('http://localhost:3000/api/metadata').flush({
      schemaVersion: '1.0',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });
});
