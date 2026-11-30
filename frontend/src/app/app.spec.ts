import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('should render the "Say hello" button', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.textContent).toContain('Say hello');
  });

  it('should display the welcome message returned by the API', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector('button')!.click();
    httpTesting.expectOne('/api/welcome').flush({ message: 'Welcome!' });
    await fixture.whenStable();

    expect(element.querySelector('.message')?.textContent).toContain('Welcome!');
  });

  it('should display an error when the API is not reachable', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector('button')!.click();
    httpTesting.expectOne('/api/welcome').flush('down', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();

    expect(element.querySelector('.error')?.textContent).toContain('backend could not be reached');
  });
});
