import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UiMetadata } from './ui-metadata.model';
import { parseUiMetadata } from './ui-metadata.validator';

@Injectable({ providedIn: 'root' })
export class UiMetadataService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'http://localhost:3000/api/metadata';

  load(): Observable<UiMetadata> {
    return this.http.get<unknown>(this.endpoint).pipe(map((response) => parseUiMetadata(response)));
  }
}
