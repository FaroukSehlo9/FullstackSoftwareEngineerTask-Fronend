import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { environment } from '../../../../environments/environment';
import { DspsPageComponent } from './dsps-page.component';

describe('DspsPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DspsPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG({ theme: { preset: Aura } }),
        MessageService,
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render DSPs and Reference Enums after loading', async () => {
    const fixture = TestBed.createComponent(DspsPageComponent);
    fixture.detectChanges();

    const dspsReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Dsps`);
    const enumsReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums`);

    dspsReq.flush({
      success: true,
      message: 'DSPs retrieved.',
      status: 200,
      resource: [
        { id: '30000000-0000-0000-0000-000000000001', name: 'Spotify' },
        { id: '30000000-0000-0000-0000-000000000002', name: 'Apple Music' },
      ],
      resourceCount: 2,
      pagination: { page: 1, pageSize: 20, totalCount: 2, totalPages: 1 },
    });

    enumsReq.flush({
      success: true,
      message: 'Enums retrieved.',
      status: 200,
      resource: [
        {
          enumName: 'TrackStatus',
          values: [
            { name: 'Draft', value: 0 },
            { name: 'Submitted', value: 1 },
            { name: 'Distributed', value: 2 },
          ],
        },
        {
          enumName: 'DistributionStatus',
          values: [
            { name: 'Pending', value: 0 },
            { name: 'Live', value: 1 },
            { name: 'Rejected', value: 2 },
          ],
        },
      ],
      resourceCount: 2,
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('Spotify');
    expect(text).toContain('Apple Music');
    expect(text).toContain('Track Status');
    expect(text).toContain('Distribution Status');
    expect(text).toContain('Draft');
    expect(text).toContain('Live');
    expect(text).not.toContain('/api/');
    expect(text).not.toContain('30000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('30000000-0000-0000-0000-000000000002');

    const searchInput = el.querySelector('input[type="search"]') as HTMLInputElement;
    const searchIcon = el.querySelector('i.pi-search') as HTMLElement;
    expect(searchInput).toBeTruthy();
    expect(searchInput.placeholder).toBe('Filter DSPs by name...');
    expect(searchInput.classList.contains('!ps-10')).toBe(true);
    expect(searchInput.style.paddingInlineStart).toBe('2.5rem');
    expect(searchIcon.classList.contains('pointer-events-none')).toBe(true);
    expect(searchIcon.style.insetInlineStart).toBe('0.875rem');

    searchInput.value = '30000000-0000-0000-0000-000000000001';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.textContent).toContain('No matching DSPs');

    searchInput.value = 'spot';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Spotify');
    expect(el.textContent).not.toContain('Apple Music');
  });

  it('should render inline error state when DSP request fails', async () => {
    const fixture = TestBed.createComponent(DspsPageComponent);
    fixture.detectChanges();

    const dspsReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Dsps`);
    const enumsReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums`);

    dspsReq.flush(
      { success: false, message: 'Server error loading DSPs', status: 500, resource: [] },
      { status: 500, statusText: 'Internal Server Error' },
    );
    enumsReq.flush({
      success: true,
      message: 'Enums retrieved.',
      status: 200,
      resource: [],
      resourceCount: 0,
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Could not load DSP providers');
    expect(text).toContain('Server error loading DSPs');
  });
});
